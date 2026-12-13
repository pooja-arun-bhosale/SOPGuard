from sqlmodel import Session, select, SQLModel
from models import Administrator, engine


def seed():
    SQLModel.metadata.create_all(engine)
    with Session(engine) as db:
        if not db.exec(select(Administrator)).first():
            db.add(Administrator(name="Elena Vargas", email="elena.vargas@sopguard.com"))
            db.commit()
