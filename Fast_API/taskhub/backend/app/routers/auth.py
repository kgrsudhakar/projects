import logging

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..deps import get_current_user
from ..security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["Auth"])
log = logging.getLogger("app")


def send_welcome_email(email: str):
    log.info("Sending welcome email to %s", email)  # replace with SMTP / SES


@router.post("/register", response_model=schemas.UserOut, status_code=201)
def register(data: schemas.UserCreate, bg: BackgroundTasks, db: Session = Depends(get_db)):
    if db.scalar(select(models.User).where(models.User.email == data.email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered")
    # first user becomes admin (demo convenience)
    first = db.scalar(select(models.User).limit(1)) is None
    user = models.User(email=data.email, hashed_password=hash_password(data.password),
                       role="admin" if first else "user")
    db.add(user)
    db.commit()
    db.refresh(user)
    bg.add_task(send_welcome_email, user.email)
    return user


@router.post("/login", response_model=schemas.Token)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.scalar(select(models.User).where(models.User.email == form.username))
    if not user or not verify_password(form.password, user.hashed_password):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Wrong email or password")
    return {"access_token": create_access_token(user.id)}


@router.get("/me", response_model=schemas.UserOut)
def me(user: models.User = Depends(get_current_user)):
    return user
