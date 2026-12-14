import os
from datetime import date
from typing import Optional

from dotenv import load_dotenv
from sqlalchemy import Column, LargeBinary
from sqlmodel import Field, Session, SQLModel, create_engine

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable is not set.")

engine = create_engine(DATABASE_URL, pool_pre_ping=True)


def get_db():
    with Session(engine) as session:
        yield session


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

    id:          int | None     = Field(default=None, primary_key=True)
    sop_id:      str            = Field(max_length=20, unique=True, index=True)
    client_id:   int            = Field(foreign_key="client.id", index=True)
    name:        str            = Field(max_length=200)
    category:    str            = Field(max_length=100)
    version:     str            = Field(default="1.0", max_length=20)
    file_name:   str            = Field(max_length=255)
    file_type:   str            = Field(max_length=10)   # "pdf" or "docx"
    uploaded_on: date           = Field(default_factory=date.today)
    status:      str            = Field(default="Active", max_length=20)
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


class Audit(SQLModel, table=True):
    __tablename__ = "audits"

    id:              int | None = Field(default=None, primary_key=True)
    audit_id:        str        = Field(max_length=20, unique=True, index=True)
    client_id:       int        = Field(foreign_key="client.id", index=True)
    employee_id:     int        = Field(foreign_key="employee.id", index=True)
    category:        str        = Field(max_length=100)
    sop_document_id: int        = Field(foreign_key="sop_documents.id")
    audit_date:      date       = Field(default_factory=date.today)
    status:          str        = Field(default="Pending Review", max_length=30)
    file_names:      str        = Field(default="")             # comma-separated filenames
    reviewer:        str        = Field(default="", max_length=120)
    score:           int | None = Field(default=None)
    summary:         str        = Field(default="")


class AuditCreate(SQLModel):
    client_id:       int
    employee_id:     int
    category:        str
    sop_document_id: int
    file_names:      list[str]
    reviewer:        str = ""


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
    score:           int | None
    summary:         str


# Enriched read model — includes resolved names for the frontend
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
    file_names:      str        # comma-separated
    reviewer:        str
    score:           int | None
    summary:         str
