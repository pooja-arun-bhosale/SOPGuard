"""SOPGuard FastAPI backend."""
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, select

from models import Administrator, Client, ProfileUpdate, get_db
from seed import seed

app = FastAPI(title="SOPGuard API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["GET", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.on_event("startup")
def on_startup():
    seed()


def _get_admin(db: Session) -> Administrator:
    admin = db.exec(select(Administrator)).first()
    if not admin:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Administrator not found.")
    return admin


@app.get("/api/clients", response_model=list[Client])
def get_clients(db: Session = Depends(get_db)):
    return db.exec(select(Client).where(Client.is_active == True).order_by(Client.name)).all()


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
