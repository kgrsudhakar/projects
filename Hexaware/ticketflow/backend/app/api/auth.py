from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, require_staff
from app.core.db import get_db
from app.core.security import create_token, hash_password, verify_password
from app.models.models import STAFF_ROLES, User
from app.schemas.schemas import Credentials, TokenOut, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=TokenOut, status_code=201)
async def register(body: Credentials, db: AsyncSession = Depends(get_db)):
    # Role is NEVER taken from the request: public sign-up is always "user".
    hashed = await hash_password(body.password)
    user = User(email=body.email.lower(), hashed_password=hashed, role="user")
    db.add(user)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered") from None
    return TokenOut(access_token=create_token(user.id, user.role), user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenOut)
async def login(body: Credentials, db: AsyncSession = Depends(get_db)):
    user = (await db.execute(select(User).where(User.email == body.email.lower()))).scalar_one_or_none()
    # Same error for unknown email and wrong password (no user enumeration).
    if user is None or not await verify_password(body.password, user.hashed_password):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password")
    return TokenOut(access_token=create_token(user.id, user.role), user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
async def me(user: User = Depends(get_current_user)):
    return user


@router.get("/agents", response_model=list[UserOut])
async def agents(_: User = Depends(require_staff), db: AsyncSession = Depends(get_db)):
    rows = await db.execute(select(User).where(User.role.in_(STAFF_ROLES)).order_by(User.email))
    return rows.scalars().all()
