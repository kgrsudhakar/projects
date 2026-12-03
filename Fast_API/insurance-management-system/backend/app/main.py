from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.db.base import Base
from app.db.session import engine
from app import models  # noqa: F401 - registers ORM models with Base metadata
from app.api import auth, policies, claims, dashboard

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Insurance Management API",
    version="1.0.0",
    description="Learning project: React + FastAPI + PostgreSQL",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(policies.router, prefix="/api")
app.include_router(claims.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")


@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok"}
