"""
QC Evaluation Engine
====================
Responsibility split:
  Gemini  — read the SOP PDF and return structured validation rules as JSON.
  Python  — read the work files, apply each rule row-by-row, compute the score.
"""
from __future__ import annotations

import io
import json
import logging
import os
import re
import zipfile
from datetime import datetime, timezone
from typing import Any

import pandas as pd
import pdfplumber
from sqlmodel import Session, select

from models import Audit, AuditResult, SopDocument, engine

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Gemini client — created once at module load, reused for every evaluation
# ---------------------------------------------------------------------------

_GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
_GEMINI_AVAILABLE = bool(
    _GEMINI_API_KEY and _GEMINI_API_KEY != "your-gemini-api-key-here"
)
_MODEL_NAME = "gemini-2.5-flash"

_gemini_client: Any = None   # lazy-initialised on first evaluation call

def _get_gemini_client() -> Any:
    global _gemini_client
    if _gemini_client is None:
        from google import genai
        _gemini_client = genai.Client(api_key=_GEMINI_API_KEY)
    return _gemini_client


# ---------------------------------------------------------------------------
# Type aliases
# ---------------------------------------------------------------------------

RulesPayload = list[dict[str, Any]]
Finding      = dict[str, Any]


# ---------------------------------------------------------------------------
# Step 1 — Extract SOP text from PDF
# ---------------------------------------------------------------------------

def _extract_pdf_text(pdf_bytes: bytes) -> str:
    pages: list[str] = []
    with pdfplumber.open(io.BytesIO(pdf_bytes)) as pdf:
        for page in pdf.pages:
            text = page.extract_text() or ""
            if text.strip():
                pages.append(text.strip())
    return "\n\n".join(pages)


# ---------------------------------------------------------------------------
# Step 2 — Ask Gemini for structured rules
# ---------------------------------------------------------------------------

# Prompt is split into prefix + suffix and assembled by concatenation so that
# curly braces inside the SOP text (e.g. email examples) never interact with
# Python's str.format().
_PROMPT_PREFIX = """\
You are a quality-control analyst. Read the Standard Operating Procedure (SOP) \
document below and extract every validation rule that applies to employee work \
records (rows in a spreadsheet or CSV).

Return a JSON array — nothing else, no markdown fences, no commentary.
Each element must be a JSON object with these exact keys:

  "rule_id"      - short snake_case identifier, e.g. "r1_order_id"
  "rule_ref"     - the rule ID from the SOP itself, e.g. "R1" (use "" if none stated)
  "field"        - the column header as it appears in CSV/spreadsheet: lowercased,
                   spaces replaced by underscores.
                   Examples: "Order ID" -> "order_id", "Customer email" -> "customer_email",
                   "Shipping address" -> "shipping_address"
  "description"  - ONLY the validation requirement text, never the rule name or field label.
                   For "R2 Customer email Must not be blank and must have a valid email format"
                   the description is "Must not be blank and must have a valid email format."
  "rule_type"    - one of: "not_blank", "allowed_values", "min_value", "max_value",
                   "regex", "date_format", "boolean_flag"
  "params"       - rule-specific parameters:
      not_blank      -> {}
      allowed_values -> {"values": ["Approved"]}
      min_value      -> {"min": 1}
      max_value      -> {"max": 100}
      regex          -> {"pattern": "[^@]+@[^@]+\\.[^@]+"}
      date_format    -> {"format": "%Y-%m-%d"}
      boolean_flag   -> {"true_values": ["Yes"], "false_values": ["No"]}

Rule type selection guide:
- "must not be blank"                           -> "not_blank"
- "must not be blank AND must have valid email" -> "regex", pattern "[^@]+@[^@]+\\.[^@]+"
- "must be a whole number greater than zero"    -> "min_value", min=1
- "must be [one specific value]"                -> "allowed_values"
- date/format constraint                        -> "date_format" or "regex"

Output rules in the same order they appear in the SOP.

SOP TEXT:
\"\"\"
"""

_PROMPT_SUFFIX = '\n\"\"\"\n'

# Regex that strips a leading "FIELD_LABEL RULE_REF " prefix Gemini sometimes
# prepends to descriptions, e.g. "Order ID R1 Must not be blank." -> "Must not be blank."
_DESC_PREFIX_RE = re.compile(
    r"^(?:[A-Z][A-Za-z0-9 ]+\s+)?(?:[A-Z][0-9]+\s+)",
)


def _clean_description(desc: str, rule_ref: str, field: str) -> str:
    """Remove field-name / rule-ref prefixes Gemini sometimes prepends to descriptions."""
    if not desc:
        return desc

    # Build candidate prefixes (title-cased field + optional rule_ref variants)
    field_human = field.replace("_", " ")   # "order_id" -> "order id"
    candidates  = [
        f"{field_human} {rule_ref} ",
        f"{rule_ref} {field_human} ",
        f"{field_human} ",
        f"{rule_ref} ",
    ]

    desc_lower = desc.lower()
    for prefix in candidates:
        if not prefix.strip():
            continue
        if desc_lower.startswith(prefix.lower()):
            return desc[len(prefix):]

    # Regex fallback: strip any leading "Title Case Words RuleRef " pattern
    return _DESC_PREFIX_RE.sub("", desc) if _DESC_PREFIX_RE.match(desc) else desc


def _extract_rules_via_gemini(sop_text: str) -> RulesPayload:
    if not _GEMINI_AVAILABLE:
        raise RuntimeError(
            "GEMINI_API_KEY is not configured. "
            "Add it to backend/.env to enable automated QC evaluation."
        )

    prompt   = _PROMPT_PREFIX + sop_text[:40_000] + _PROMPT_SUFFIX
    response = _get_gemini_client().models.generate_content(
        model=_MODEL_NAME, contents=prompt
    )
    raw = response.text.strip()

    # Strip optional markdown fences
    raw = re.sub(r"^```(?:json)?\s*", "", raw)
    raw = re.sub(r"\s*```$", "", raw.strip())

    try:
        rules = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise ValueError(
            f"Gemini returned non-JSON output. First 400 chars: {raw[:400]}"
        ) from exc

    if not isinstance(rules, list):
        raise ValueError(
            f"Expected a JSON array from Gemini, got: {type(rules).__name__}"
        )

    for rule in rules:
        rule["description"] = _clean_description(
            rule.get("description", ""),
            rule.get("rule_ref", ""),
            rule.get("field", ""),
        )

    logger.info("Gemini extracted %d rules from SOP", len(rules))
    return rules


# ---------------------------------------------------------------------------
# Step 3 — Read work files from ZIP
# ---------------------------------------------------------------------------

def _read_work_files(zip_bytes: bytes) -> pd.DataFrame:
    """Return a single DataFrame from all CSV/XLSX files in the ZIP."""
    frames: list[pd.DataFrame] = []

    with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
        for name in zf.namelist():
            lower = name.lower()
            raw   = zf.read(name)
            try:
                if lower.endswith(".csv"):
                    df = pd.read_csv(io.BytesIO(raw), dtype=str, keep_default_na=False)
                elif lower.endswith((".xlsx", ".xls")):
                    df = pd.read_excel(io.BytesIO(raw), dtype=str, keep_default_na=False)
                else:
                    continue   # PDF / other — skip
            except Exception as exc:
                raise ValueError(f"Could not parse '{name}': {exc}") from exc

            df.columns = [str(c).strip().lower() for c in df.columns]
            frames.append(df)
            logger.info("Loaded '%s' — %d rows, %d cols", name, len(df), len(df.columns))

    if not frames:
        raise ValueError(
            "No CSV or XLSX files found in the uploaded work files. "
            "Please include at least one tabular data file."
        )

    return pd.concat(frames, ignore_index=True)


# ---------------------------------------------------------------------------
# Step 4 — Column resolution and rule checking
# ---------------------------------------------------------------------------

def _find_column(df: pd.DataFrame, field: str) -> str | None:
    """
    Resolve a SOP field name to the best-matching DataFrame column.

    Priority:
      1. Exact match after lowercasing + underscoring
      2. Underscore-normalised match
      3. Substring match (token must be ≥ 4 chars to avoid "id" matching everything)
    """
    target = field.strip().lower().replace(" ", "_")

    for col in df.columns:
        if col == target:
            return col
    for col in df.columns:
        if col.replace(" ", "_") == target:
            return col
    if len(target) >= 4:
        for col in df.columns:
            if target in col or col in target:
                return col
    return None


_BLANK_SENTINELS = frozenset({"", "nan", "none", "null", "n/a", "na", "nil", "-"})


def _is_blank(v: str) -> bool:
    return v.strip().lower() in _BLANK_SENTINELS


def _check_rule(value: str, rule: dict[str, Any]) -> tuple[bool, str]:
    """
    Apply one rule to one cell value.
    Returns (passed, failure_reason).  reason is "" on pass.
    """
    rule_type = rule.get("rule_type", "")
    params    = rule.get("params") or {}
    v         = str(value).strip()

    if rule_type == "not_blank":
        return (False, "Value is blank or missing.") if _is_blank(v) else (True, "")

    if rule_type == "regex":
        if _is_blank(v):
            return False, "Value is blank or missing."
        pattern = params.get("pattern", "")
        try:
            if not re.fullmatch(pattern, v):
                return False, f"'{v}' is not a valid format (expected: {pattern})."
        except re.error as exc:
            return False, f"Invalid regex pattern '{pattern}': {exc}."
        return True, ""

    if rule_type == "allowed_values":
        allowed = params.get("values", [])
        if v.lower() not in {str(a).strip().lower() for a in allowed}:
            quoted = ", ".join(f"'{a}'" for a in allowed)
            return False, f"'{v}' is not an allowed value. Expected one of: {quoted}."
        return True, ""

    if rule_type in ("min_value", "max_value"):
        if _is_blank(v):
            return False, "Value is blank or missing."
        try:
            num = float(v)
        except ValueError:
            return False, f"'{v}' is not a number."
        if rule_type == "min_value":
            mn = float(params.get("min", 0))
            if num < mn:
                return False, f"{v} is below the required minimum of {mn:g}."
        else:
            mx = float(params.get("max", 0))
            if num > mx:
                return False, f"{v} exceeds the maximum of {mx:g}."
        return True, ""

    if rule_type == "date_format":
        if _is_blank(v):
            return False, "Value is blank or missing."
        fmt = params.get("format", "%Y-%m-%d")
        try:
            datetime.strptime(v, fmt)
        except ValueError:
            return False, f"'{v}' is not a valid date (expected format: {fmt})."
        return True, ""

    if rule_type == "boolean_flag":
        true_v  = [str(x).strip().lower() for x in params.get("true_values",  [])]
        false_v = [str(x).strip().lower() for x in params.get("false_values", [])]
        all_v   = true_v + false_v
        if v.lower() not in all_v:
            quoted = ", ".join(f"'{x}'" for x in all_v)
            return False, f"'{v}' is not a recognised boolean. Expected one of: {quoted}."
        return True, ""

    return True, ""   # unknown type — pass to avoid penalising Gemini ambiguity


def _apply_rules(
    df: pd.DataFrame, rules: RulesPayload
) -> tuple[int, int, int, list[Finding]]:
    """
    Run every rule against every row.
    Iterates column-by-column (not row-by-row) for better performance.
    Returns (total_checks, passed_checks, failed_checks, findings).
    """
    total = passed = failed = 0
    findings: list[Finding] = []

    for rule in rules:
        col = _find_column(df, rule.get("field", ""))
        if col is None:
            logger.debug(
                "Rule '%s': column '%s' not found in work file — skipped",
                rule.get("rule_id"), rule.get("field"),
            )
            continue

        rule_id  = rule.get("rule_id", "unknown")
        rule_ref = rule.get("rule_ref", "")
        desc     = rule.get("description", "")

        for row_idx, cell_value in df[col].items():
            ok, reason = _check_rule(str(cell_value), rule)
            total += 1
            if ok:
                passed += 1
            else:
                failed += 1
                findings.append({
                    "row":             int(row_idx) + 2,  # +1 for 0-based, +1 for header
                    "rule_id":         rule_id,
                    "rule_ref":        rule_ref,
                    "field":           col,
                    "sop_requirement": desc,
                    "actual_value":    str(cell_value),
                    "explanation":     reason,
                })

    logger.info(
        "Evaluation complete — %d total, %d passed, %d failed",
        total, passed, failed,
    )
    return total, passed, failed, findings


# ---------------------------------------------------------------------------
# Step 5 — Score
# ---------------------------------------------------------------------------

def _compute_score(total: int, passed: int) -> int:
    """Quality score = (passed / total) × 100, rounded. Zero checks → 100."""
    return 100 if total == 0 else round((passed / total) * 100)


# ---------------------------------------------------------------------------
# DB helpers — shared between _evaluate and _write_error
# ---------------------------------------------------------------------------

def _upsert_result(
    db: Session,
    audit: Audit,
    *,
    score: int,
    total: int,
    passed: int,
    failed: int,
    findings: list[Finding],
    error_message: str | None,
) -> None:
    """Create or update the AuditResult row for this audit."""
    now      = datetime.now(timezone.utc)
    existing = db.exec(
        select(AuditResult).where(AuditResult.audit_id == audit.id)
    ).first()

    if existing:
        existing.score         = score
        existing.total_checks  = total
        existing.passed_checks = passed
        existing.failed_checks = failed
        existing.findings      = findings
        existing.error_message = error_message
        existing.evaluated_at  = now
        db.add(existing)
    else:
        db.add(AuditResult(
            audit_id      = audit.id,
            score         = score,
            total_checks  = total,
            passed_checks = passed,
            failed_checks = failed,
            findings      = findings,
            error_message = error_message,
            evaluated_at  = now,
        ))


# ---------------------------------------------------------------------------
# Public entry point
# ---------------------------------------------------------------------------

def run_evaluation(audit_db_id: int) -> None:
    """
    Full pipeline for one audit.  Called as a FastAPI BackgroundTask.
    Never raises — errors are stored in audit_results and audit.status = Failed.
    """
    with Session(engine) as db:
        audit = db.get(Audit, audit_db_id)
        if audit is None:
            logger.warning("run_evaluation: audit id=%d not found", audit_db_id)
            return

        try:
            _evaluate(audit, db)
        except Exception as exc:
            logger.exception("Evaluation failed for audit id=%d: %s", audit_db_id, exc)
            _write_error(audit, db, str(exc))


def _evaluate(audit: Audit, db: Session) -> None:
    # 1. Fetch the linked SOP (exact FK on this audit row)
    sop = db.get(SopDocument, audit.sop_document_id)
    if sop is None:
        raise ValueError(f"SOP document id={audit.sop_document_id} not found.")
    if not sop.file_data:
        raise ValueError("SOP document has no file data stored.")
    if sop.file_type != "pdf":
        raise ValueError(
            f"SOP file type '{sop.file_type}' is not supported for automated rule extraction. "
            "Re-upload the SOP as a PDF to enable evaluation."
        )

    # 2. Extract text
    sop_text = _extract_pdf_text(sop.file_data)
    if not sop_text.strip():
        raise ValueError(
            "Could not extract any text from the SOP PDF. "
            "If it is a scanned image, replace it with a text-based PDF."
        )
    logger.info("SOP '%s' — extracted %d chars", sop.sop_id, len(sop_text))

    # 3. Gemini rule extraction
    rules = _extract_rules_via_gemini(sop_text)

    # 4. Read work files
    if not audit.work_file_data:
        raise ValueError("Audit has no work file data stored.")
    df = _read_work_files(audit.work_file_data)

    # 5. Apply rules
    total, passed, failed, findings = _apply_rules(df, rules)

    # 6. Score + outcome
    score      = _compute_score(total, passed)
    new_status = "Passed" if score >= 70 else "Failed"
    logger.info("Audit '%s' — score %d (%d/%d) → %s", audit.audit_id, score, passed, total, new_status)

    # 7. Persist
    _upsert_result(
        db, audit,
        score=score, total=total, passed=passed, failed=failed,
        findings=findings, error_message=None,
    )
    audit.status = new_status
    db.add(audit)
    db.commit()


def _write_error(audit: Audit, db: Session, message: str) -> None:
    """Record the error and mark audit Failed without losing the audit row."""
    try:
        _upsert_result(
            db, audit,
            score=0, total=0, passed=0, failed=0,
            findings=[], error_message=message,
        )
        audit.status = "Failed"
        db.add(audit)
        db.commit()
    except Exception as inner:
        logger.exception("_write_error itself failed: %s", inner)
        try:
            db.rollback()
            audit.status = "Failed"
            db.add(audit)
            db.commit()
        except Exception:
            pass
