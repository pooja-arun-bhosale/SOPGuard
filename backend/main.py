"""SOPGuard FastAPI backend."""
from datetime import date
from io import BytesIO
import zipfile

from fastapi import BackgroundTasks, Depends, FastAPI, Form, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from sqlalchemy import func
from sqlmodel import Session, select

from models import (
    Administrator,
    Audit,
    AuditEnriched,
    AuditRead,
    AuditResult,
    AuditResultRead,
    Client,
    Employee,
    ProfileUpdate,
    SopDocument,
    SopDocumentRead,
    get_db,
)
from seed import seed
from evaluate import run_evaluation

app = FastAPI(title="SOPGuard API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type"],
)

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB per file

# Allowed MIME types for SOP documents
SOP_MIME_TYPES = {
    "application/pdf": "pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "application/msword": "docx",
}

# Allowed extensions / MIME types for employee work files
WORK_FILE_EXTENSIONS = {".csv", ".xlsx", ".xls", ".pdf"}
WORK_FILE_MIME_TYPES = {
    "text/csv",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/pdf",
}


@app.on_event("startup")
def on_startup():
    seed()


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _get_admin(db: Session) -> Administrator:
    admin = db.exec(select(Administrator)).first()
    if not admin:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Administrator not found.")
    return admin


def _next_sop_id(db: Session) -> str:
    """Generate the next SOP ID using a MAX query instead of a full table scan."""
    row = db.exec(select(func.max(SopDocument.sop_id))).first()
    if row:
        try:
            n = int(row.split("-")[1]) + 1
        except (IndexError, ValueError, AttributeError):
            n = 1
    else:
        n = 1
    return f"SOP-{n:03d}"


def _resolve_sop_file_type(filename: str, content_type: str) -> str:
    """Return 'pdf' or 'docx', or raise if unsupported."""
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext == "pdf":
        return "pdf"
    if ext in ("docx", "doc"):
        return "docx"
    mapped = SOP_MIME_TYPES.get(content_type)
    if mapped:
        return mapped
    raise HTTPException(
        status.HTTP_422_UNPROCESSABLE_ENTITY,
        "Only PDF and DOCX files are allowed for SOP documents.",
    )


def _validate_work_file(file: UploadFile) -> None:
    """Raise if the work file is not an allowed type."""
    ext = ("." + file.filename.rsplit(".", 1)[-1].lower()) if "." in file.filename else ""
    mime_ok = (file.content_type or "") in WORK_FILE_MIME_TYPES
    ext_ok  = ext in WORK_FILE_EXTENSIONS
    if not (mime_ok or ext_ok):
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            f"'{file.filename}' is not an allowed format. Only CSV, XLSX and PDF are accepted.",
        )


def _enrich_audit(a: Audit, client_map: dict, employee_map: dict, score_map: dict) -> AuditEnriched:
    return AuditEnriched(
        id=a.id,
        audit_id=a.audit_id,
        client_id=a.client_id,
        client_name=client_map.get(a.client_id, "Unknown client"),
        employee_id=a.employee_id,
        employee_name=employee_map.get(a.employee_id, "Unknown employee"),
        category=a.category,
        sop_document_id=a.sop_document_id,
        audit_date=a.audit_date,
        status=a.status,
        file_names=a.file_names,
        reviewer=a.reviewer,
        score=score_map.get(a.id),
    )


# ---------------------------------------------------------------------------
# Profile
# ---------------------------------------------------------------------------

@app.get("/api/profile", response_model=Administrator)
def get_profile(db: Session = Depends(get_db)):
    return _get_admin(db)


@app.patch("/api/profile", response_model=Administrator)
def update_profile(payload: ProfileUpdate, db: Session = Depends(get_db)):
    try:
        clean = payload.clean()
    except ValueError as exc:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, str(exc)) from exc

    admin = _get_admin(db)
    admin.name = clean.name
    admin.email = clean.email
    db.add(admin)
    db.commit()
    db.refresh(admin)
    return admin


# ---------------------------------------------------------------------------
# Clients
# ---------------------------------------------------------------------------

@app.get("/api/clients", response_model=list[Client])
def get_clients(db: Session = Depends(get_db)):
    return db.exec(
        select(Client).where(Client.is_active == True).order_by(Client.name)
    ).all()


# ---------------------------------------------------------------------------
# Employees
# ---------------------------------------------------------------------------

@app.get("/api/employees", response_model=list[Employee])
def get_employees(client_id: int | None = None, db: Session = Depends(get_db)):
    q = select(Employee).where(Employee.is_active == True)
    if client_id is not None:
        q = q.where(Employee.client_id == client_id)
    return db.exec(q.order_by(Employee.name)).all()


# ---------------------------------------------------------------------------
# SOP Documents
# ---------------------------------------------------------------------------

@app.get("/api/sops", response_model=list[SopDocumentRead])
def list_sops(db: Session = Depends(get_db)):
    return db.exec(select(SopDocument).order_by(SopDocument.uploaded_on.desc())).all()


@app.get("/api/sops/match", response_model=SopDocumentRead)
def match_sop(client_id: int, category: str, db: Session = Depends(get_db)):
    """Return the first Active SOP for a given client + category, or 404."""
    doc = db.exec(
        select(SopDocument)
        .where(
            SopDocument.client_id == client_id,
            SopDocument.category  == category,
            SopDocument.status    == "Active",
        )
        .order_by(SopDocument.uploaded_on.desc())
    ).first()
    if not doc:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            "No active SOP found for this client and category.",
        )
    return doc


@app.post("/api/sops", response_model=SopDocumentRead, status_code=status.HTTP_201_CREATED)
async def upload_sop(
    client_id: int    = Form(...),
    name:      str    = Form(...),
    category:  str    = Form(...),
    version:   str    = Form("1.0"),
    file:      UploadFile = None,
    db: Session = Depends(get_db),
):
    if file is None:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "A file is required.")

    file_type = _resolve_sop_file_type(file.filename, file.content_type or "")

    data = await file.read()
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            f"File exceeds the 10 MB limit ({len(data) // (1024*1024)} MB uploaded).",
        )
    if len(data) == 0:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Uploaded file is empty.")

    client = db.get(Client, client_id)
    if not client:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Client not found.")

    doc = SopDocument(
        sop_id=_next_sop_id(db),
        client_id=client_id,
        name=name.strip(),
        category=category.strip(),
        version=version.strip() or "1.0",
        file_name=file.filename,
        file_type=file_type,
        uploaded_on=date.today(),
        status="Active",
        file_data=data,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc


@app.get("/api/sops/{sop_id}/download")
def download_sop(sop_id: str, db: Session = Depends(get_db)):
    doc = db.exec(select(SopDocument).where(SopDocument.sop_id == sop_id)).first()
    if not doc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "SOP document not found.")

    media_type = (
        "application/pdf"
        if doc.file_type == "pdf"
        else "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    )
    return Response(
        content=doc.file_data,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{doc.file_name}"'},
    )


@app.patch("/api/sops/{sop_id}/status", response_model=SopDocumentRead)
def update_sop_status(sop_id: str, db: Session = Depends(get_db)):
    """Toggle between Active and Archived."""
    doc = db.exec(select(SopDocument).where(SopDocument.sop_id == sop_id)).first()
    if not doc:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "SOP document not found.")

    doc.status = "Archived" if doc.status == "Active" else "Active"
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc


# ---------------------------------------------------------------------------
# Audits
# ---------------------------------------------------------------------------

def _next_audit_id(db: Session) -> str:
    """Generate the next audit ID for the current year using a MAX query."""
    year   = date.today().year
    prefix = f"AUD-{year}-"
    row    = db.exec(
        select(func.max(Audit.audit_id)).where(Audit.audit_id.startswith(prefix))
    ).first()
    if row:
        try:
            n = int(row.split("-")[2]) + 1
        except (IndexError, ValueError, AttributeError):
            n = 1
    else:
        n = 1
    return f"{prefix}{n:04d}"


@app.get("/api/audits", response_model=list[AuditEnriched])
def list_audits(db: Session = Depends(get_db)):
    audits       = db.exec(select(Audit).order_by(Audit.audit_date.desc(), Audit.id.desc())).all()
    client_map   = {c.id: c.name for c in db.exec(select(Client)).all()}
    employee_map = {e.id: e.name for e in db.exec(select(Employee)).all()}
    # Fetch only the two columns needed — avoids loading JSONB findings blobs
    score_map: dict[int, int | None] = {
        r.audit_id: r.score
        for r in db.exec(
            select(AuditResult.audit_id, AuditResult.score).where(
                AuditResult.error_message.is_(None)
            )
        ).all()
    }
    return [_enrich_audit(a, client_map, employee_map, score_map) for a in audits]


@app.post("/api/audits", response_model=AuditRead, status_code=status.HTTP_201_CREATED)
async def create_audit(
    background_tasks: BackgroundTasks,
    client_id:        int              = Form(...),
    employee_id:      int              = Form(...),
    category:         str              = Form(...),
    sop_document_id:  int              = Form(...),
    reviewer:         str              = Form(""),
    files:            list[UploadFile] = None,
    db: Session = Depends(get_db),
):
    if not files:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Upload at least one work file.")

    # Validate client
    client = db.get(Client, client_id)
    if not client:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Client not found.")

    # Validate employee and client membership
    employee = db.get(Employee, employee_id)
    if not employee:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Employee not found.")
    if employee.client_id != client_id:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Employee does not belong to the selected client.",
        )

    # Validate SOP
    sop = db.get(SopDocument, sop_document_id)
    if not sop:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "SOP document not found.")
    if sop.status != "Active":
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "The referenced SOP is not active.")
    if sop.client_id != client_id:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "SOP does not belong to the selected client.")
    if sop.category != category:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "SOP category does not match the selected work category.")

    # Read and validate every uploaded file
    file_names_list: list[str] = []
    file_buffers:    list[bytes] = []

    for upload in files:
        _validate_work_file(upload)
        data = await upload.read()
        if len(data) == 0:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, f"'{upload.filename}' is empty.")
        if len(data) > MAX_UPLOAD_BYTES:
            raise HTTPException(
                status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                f"'{upload.filename}' exceeds the 10 MB limit.",
            )
        file_names_list.append(upload.filename)
        file_buffers.append(data)

    # Pack all files into a single ZIP stored in work_file_data
    zip_buffer = BytesIO()
    with zipfile.ZipFile(zip_buffer, mode="w", compression=zipfile.ZIP_DEFLATED) as zf:
        for name, data in zip(file_names_list, file_buffers):
            zf.writestr(name, data)
    work_file_data = zip_buffer.getvalue()

    audit = Audit(
        audit_id=_next_audit_id(db),
        client_id=client_id,
        employee_id=employee_id,
        category=category,
        sop_document_id=sop_document_id,
        audit_date=date.today(),
        status="Pending Review",
        file_names=",".join(file_names_list),
        reviewer=reviewer.strip(),
        work_file_data=work_file_data,
    )
    db.add(audit)
    db.commit()
    db.refresh(audit)

    # Trigger evaluation in the background — does not block the HTTP response
    audit_pk = audit.id
    background_tasks.add_task(run_evaluation, audit_pk)

    return audit


@app.get("/api/audits/{audit_id}/result", response_model=AuditResultRead)
def get_audit_result(audit_id: str, db: Session = Depends(get_db)):
    """Return the evaluation result for a completed audit."""
    audit = db.exec(select(Audit).where(Audit.audit_id == audit_id)).first()
    if not audit:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Audit not found.")

    result = db.exec(
        select(AuditResult).where(AuditResult.audit_id == audit.id)
    ).first()
    if not result:
        raise HTTPException(
            status.HTTP_404_NOT_FOUND,
            "Evaluation result not yet available. The audit may still be processing.",
        )
    return result


@app.get("/api/audits/{audit_id}/download")
def download_audit_files(audit_id: str, db: Session = Depends(get_db)):
    """Download all work files for an audit as a ZIP archive."""
    audit = db.exec(select(Audit).where(Audit.audit_id == audit_id)).first()
    if not audit:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Audit not found.")
    if not audit.work_file_data:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No work files stored for this audit.")

    return Response(
        content=audit.work_file_data,
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{audit_id}-work-files.zip"'},
    )
