import os
from dotenv import load_dotenv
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
