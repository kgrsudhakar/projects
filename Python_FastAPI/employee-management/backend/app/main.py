from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine
from app import models
from app.routers.employees import router as employee_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Convenient for local learning. Use migrations in production.
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="Employee Management API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(employee_router)


@app.get("/")
def root():
    return {"message": "Employee Management API is running"}


@app.get("/api/dashboard/stats")
def dashboard_stats():
    from sqlalchemy import func, select
    from app.database import SessionLocal
    from app.models import Employee

    with SessionLocal() as db:
        total = db.scalar(select(func.count()).select_from(Employee)) or 0
        active = db.scalar(
            select(func.count()).select_from(Employee).where(
                Employee.active.is_(True)
            )
        ) or 0
        departments = db.execute(
            select(Employee.department, func.count(Employee.id))
            .group_by(Employee.department)
        ).all()

        return {
            "total_employees": total,
            "active_employees": active,
            "departments": [
                {"name": name, "count": count}
                for name, count in departments
            ],
        }