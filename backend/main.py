"""SOPGuard FastAPI backend."""
from datetime import date

from fastapi import Depends, FastAPI, Form, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from sqlmodel import Session, select

from models import (
    Administrator,
    Audit,
    AuditCreate,
    AuditEnriched,
    AuditRead,
    Client,
    Employee,
    ProfileUpdate,
    SopDocument,
    SopDocumentRead,
    get_db,
)
from seed import seed

app = FastAPI(title="SOPGuard API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["GET", "POST", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type"],
)

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_MIME_TYPES = {
    "application/pdf": "pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "application/msword": "docx",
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
    rows = db.exec(select(SopDocument.sop_id)).all()
    nums = []
    for sid in rows:
        try:
            nums.append(int(sid.split("-")[1]))
        except (IndexError, ValueError):
            pass
    n = max(nums, default=0) + 1
    return f"SOP-{n:03d}"


def _resolve_file_type(filename: str, content_type: str) -> str:
    """Return 'pdf' or 'docx', or raise if unsupported."""
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext in ("pdf",):
        return "pdf"
    if ext in ("docx", "doc"):
        return "docx"
    # fall back to MIME
    mapped = ALLOWED_MIME_TYPES.get(content_type)
    if mapped:
        return mapped
    raise HTTPException(
        status.HTTP_422_UNPROCESSABLE_ENTITY,
        "Only PDF and DOCX files are allowed.",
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

    file_type = _resolve_file_type(file.filename, file.content_type or "")

    data = await file.read()
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            f"File exceeds the 10 MB limit ({len(data) // (1024*1024)} MB uploaded).",
        )
    if len(data) == 0:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Uploaded file is empty.")

    # Validate client exists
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
    year = date.today().year
    rows = db.exec(select(Audit.audit_id).where(Audit.audit_id.startswith(f"AUD-{year}"))).all()
    nums = []
    for aid in rows:
        try:
            nums.append(int(aid.split("-")[2]))
        except (IndexError, ValueError):
            pass
    n = max(nums, default=0) + 1
    return f"AUD-{year}-{n:04d}"


@app.get("/api/audits", response_model=list[AuditEnriched])
def list_audits(db: Session = Depends(get_db)):
    audits = db.exec(select(Audit).order_by(Audit.audit_date.desc(), Audit.id.desc())).all()
    # Build lookup maps to avoid N+1 queries
    client_map   = {c.id: c.name for c in db.exec(select(Client)).all()}
    employee_map = {e.id: e.name for e in db.exec(select(Employee)).all()}
    return [
        AuditEnriched(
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
            score=a.score,
            summary=a.summary,
        )
        for a in audits
    ]

@app.post("/api/audits", response_model=AuditRead, status_code=status.HTTP_201_CREATED)
def create_audit(payload: AuditCreate, db: Session = Depends(get_db)):
    # Validate client exists
    client = db.get(Client, payload.client_id)
    if not client:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Client not found.")

    # Validate employee exists and belongs to client
    employee = db.get(Employee, payload.employee_id)
    if not employee:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Employee not found.")
    if employee.client_id != payload.client_id:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "Employee does not belong to the selected client.",
        )

    # Validate SOP exists and is Active
    sop = db.get(SopDocument, payload.sop_document_id)
    if not sop:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "SOP document not found.")
    if sop.status != "Active":
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "The referenced SOP is not active.",
        )
    if sop.client_id != payload.client_id:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "SOP does not belong to the selected client.",
        )
    if sop.category != payload.category:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_ENTITY,
            "SOP category does not match the selected work category.",
        )

    audit = Audit(
        audit_id=_next_audit_id(db),
        client_id=payload.client_id,
        employee_id=payload.employee_id,
        category=payload.category,
        sop_document_id=payload.sop_document_id,
        audit_date=date.today(),
        status="Pending Review",
        file_names=",".join(payload.file_names),
        reviewer=payload.reviewer,
        summary="Submitted for QC review against the assigned client SOP.",
    )
    db.add(audit)
    db.commit()
    db.refresh(audit)
    return audit
