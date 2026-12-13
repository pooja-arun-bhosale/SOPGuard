from sqlmodel import Session, select, SQLModel
from models import Administrator, Client, engine

CLIENTS = [
    "Meridian Health Partners",
    "Northstar Logistics",
    "Apex Retail Group",
    "Helios Financial Services",
    "Crestview Insurance Group",
]


def seed():
    SQLModel.metadata.create_all(engine)

    with Session(engine) as db:
        # Administrator
        if not db.exec(select(Administrator)).first():
            db.add(Administrator(name="Elena Vargas", email="elena.vargas@sopguard.com"))

        # Clients — insert only names that don't exist yet
        existing = {c.name for c in db.exec(select(Client)).all()}
        for name in CLIENTS:
            if name not in existing:
                db.add(Client(name=name))

        db.commit()
