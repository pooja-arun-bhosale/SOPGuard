import os
from datetime import date, datetime
from typing import Any, Optional

from dotenv import load_dotenv
from sqlalchemy import Column, DateTime, Integer, LargeBinary, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlmodel import Field, Session, SQLModel, create_engine

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable is not set.")

engine = create_engine(DATABASE_URL, pool_pre_ping=True)


def get_db():
    with Session(engine) as session:
        yield session


# ---------------------------------------------------------------------------
# Core domain tables
# ---------------------------------------------------------------------------

class Client(SQLModel, table=True):
    id:        int | None = Field(default=None, primary_key=True)
    name:      str        = Field(max_length=160, unique=True)
    is_active: bool       = Field(default=True)


class Administrator(SQLModel, table=True):
    id:    int | None = Field(default=None, primary_key=True)
    name:  str        = Field(max_length=120)
    email: str        = Field(max_length=254, unique=True)
    title: str        = Field(default="QC Manager", max_length=80)


class ProfileUpdate(SQLModel):
    name:  str
    email: str

    def clean(self) -> "ProfileUpdate":
        name = self.name.strip()
        if not name or len(name) > 120:
            raise ValueError("Name must be 1–120 characters.")
        if "@" not in self.email or "." not in self.email.split("@")[-1]:
            raise ValueError("Enter a valid email address.")
        return ProfileUpdate(name=name, email=self.email.strip().lower())


class Employee(SQLModel, table=True):
    id:        int | None = Field(default=None, primary_key=True)
    name:      str        = Field(max_length=120)
    client_id: int        = Field(foreign_key="client.id", index=True)
    is_active: bool       = Field(default=True)


class SopDocument(SQLModel, table=True):
    __tablename__ = "sop_documents"

    id:          int | None      = Field(default=None, primary_key=True)
    sop_id:      str             = Field(max_length=20, unique=True, index=True)
    client_id:   int             = Field(foreign_key="client.id", index=True)
    name:        str             = Field(max_length=200)
    category:    str             = Field(max_length=100)
    version:     str             = Field(default="1.0", max_length=20)
    file_name:   str             = Field(max_length=255)
    file_type:   str             = Field(max_length=10)   # "pdf" or "docx"
    uploaded_on: date            = Field(default_factory=date.today)
    status:      str             = Field(default="Active", max_length=20)
    file_data:   Optional[bytes] = Field(default=None, sa_column=Column(LargeBinary, nullable=False))


# Response model — never includes the binary blob
class SopDocumentRead(SQLModel):
    id:          int
    sop_id:      str
    client_id:   int
    name:        str
    category:    str
    version:     str
    file_name:   str
    file_type:   str
    uploaded_on: date
    status:      str


# ---------------------------------------------------------------------------
# Audit tables
# ---------------------------------------------------------------------------

class Audit(SQLModel, table=True):
    __tablename__ = "audits"

    id:              int | None      = Field(default=None, primary_key=True)
    audit_id:        str             = Field(max_length=20, unique=True, index=True)
    client_id:       int             = Field(foreign_key="client.id", index=True)
    employee_id:     int             = Field(foreign_key="employee.id", index=True)
    category:        str             = Field(max_length=100)
    sop_document_id: int             = Field(foreign_key="sop_documents.id")
    audit_date:      date            = Field(default_factory=date.today)
    status:          str             = Field(default="Pending Review", max_length=30)
    file_names:      str             = Field(default="")   # comma-separated original filenames
    reviewer:        str             = Field(default="", max_length=120)
    work_file_data:  Optional[bytes] = Field(
        default=None,
        sa_column=Column("work_file_data", LargeBinary, nullable=True),
    )


class AuditResult(SQLModel, table=True):
    """One row per evaluated audit. Created/updated by the evaluation engine."""
    __tablename__ = "audit_results"

    id:            int | None      = Field(default=None, primary_key=True)
    audit_id:      int             = Field(foreign_key="audits.id", index=True, unique=True)
    score:         int             = Field(sa_column=Column(Integer, nullable=False))
    total_checks:  int             = Field(sa_column=Column(Integer, nullable=False))
    passed_checks: int             = Field(sa_column=Column(Integer, nullable=False))
    failed_checks: int             = Field(sa_column=Column(Integer, nullable=False))
    # List[FindingDict] stored as JSONB
    findings:      list[Any]       = Field(
        default_factory=list,
        sa_column=Column(JSONB, nullable=False, server_default="'[]'"),
    )
    error_message: Optional[str]   = Field(
        default=None,
        sa_column=Column(Text, nullable=True),
    )
    evaluated_at:  Optional[datetime] = Field(
        default=None,
        sa_column=Column(DateTime(timezone=True), nullable=True),
    )


# ---------------------------------------------------------------------------
# Request / response schemas
# ---------------------------------------------------------------------------

class AuditRead(SQLModel):
    id:              int
    audit_id:        str
    client_id:       int
    employee_id:     int
    category:        str
    sop_document_id: int
    audit_date:      date
    status:          str
    file_names:      str
    reviewer:        str


# Enriched read model — includes resolved names and evaluation score for the frontend
class AuditEnriched(SQLModel):
    id:              int
    audit_id:        str
    client_id:       int
    client_name:     str
    employee_id:     int
    employee_name:   str
    category:        str
    sop_document_id: int
    audit_date:      date
    status:          str
    file_names:      str        # comma-separated original filenames
    reviewer:        str
    score:           int | None  # None while Pending Review


class AuditResultRead(SQLModel):
    """Full evaluation result returned by GET /api/audits/{audit_id}/result."""
    id:            int
    audit_id:      int
    score:         int
    total_checks:  int
    passed_checks: int
    failed_checks: int
    findings:      list[Any]
    error_message: Optional[str]
    evaluated_at:  Optional[datetime]
