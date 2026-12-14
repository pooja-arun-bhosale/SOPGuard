"""Seed initial data: administrator, clients, and employees."""
from sqlmodel import Session, SQLModel, select

from models import Administrator, Client, Employee, engine


CLIENTS = [
    "Meridian Health Partners",
    "Northstar Logistics",
    "Apex Retail Group",
    "Helios Financial Services",
    "Crestview Insurance Group",
]

# Each tuple: (employee name, client name)
EMPLOYEES = [
    ("Priya Nair",      "Meridian Health Partners"),
    ("James Okafor",    "Meridian Health Partners"),
    ("Luis Herrera",    "Northstar Logistics"),
    ("Sara Kimura",     "Northstar Logistics"),
    ("Omar Haddad",     "Apex Retail Group"),
    ("Nina Vasquez",    "Apex Retail Group"),
    ("Aisha Rahman",    "Helios Financial Services"),
    ("David Chen",      "Helios Financial Services"),
    ("Fatima Al-Amin",  "Crestview Insurance Group"),
    ("Marco Rossi",     "Crestview Insurance Group"),
]


def seed():
    SQLModel.metadata.create_all(engine)

    with Session(engine) as db:
        # Administrator
        if not db.exec(select(Administrator)).first():
            db.add(Administrator(name="Elena Vargas", email="elena.vargas@sopguard.com"))

        # Clients
        existing_clients = {c.name for c in db.exec(select(Client)).all()}
        for name in CLIENTS:
            if name not in existing_clients:
                db.add(Client(name=name))
        db.commit()

        # Reload client map after inserts
        client_map = {c.name: c for c in db.exec(select(Client)).all()}

        # Employees
        existing_employees = {e.name for e in db.exec(select(Employee)).all()}
        for emp_name, client_name in EMPLOYEES:
            if emp_name not in existing_employees:
                client = client_map.get(client_name)
                if client:
                    db.add(Employee(name=emp_name, client_id=client.id))

        db.commit()
