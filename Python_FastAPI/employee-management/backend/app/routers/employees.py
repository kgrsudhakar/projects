from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Employee
from app.schemas import EmployeeCreate, EmployeeResponse, EmployeeUpdate

router = APIRouter(prefix="/api/employees", tags=["Employees"])


@router.get("")
def list_employees(
    search: str = "",
    department: str = "",
    active: bool | None = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    sort_by: str = "id",
    order: str = "asc",
    db: Session = Depends(get_db),
):
    query = select(Employee)

    if search.strip():
        term = f"%{search.strip()}%"
        query = query.where(
            or_(
                Employee.name.ilike(term),
                Employee.email.ilike(term),
            )
        )

    if department:
        query = query.where(Employee.department == department)

    if active is not None:
        query = query.where(Employee.active == active)

    total = db.scalar(
        select(func.count()).select_from(query.subquery())
    ) or 0

    sortable_columns = {
        "id": Employee.id,
        "name": Employee.name,
        "email": Employee.email,
        "department": Employee.department,
        "designation": Employee.designation,
    }
    column = sortable_columns.get(sort_by, Employee.id)
    query = query.order_by(
        column.desc() if order.lower() == "desc" else column.asc(),
        Employee.id.asc(),
    )

    employees = db.scalars(
        query.offset((page - 1) * page_size).limit(page_size)
    ).all()

    return {
        "items": [
            EmployeeResponse.model_validate(e).model_dump(mode="json")
            for e in employees
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size,
    }


@router.get("/{employee_id}", response_model=EmployeeResponse)
def get_employee(employee_id: int, db: Session = Depends(get_db)):
    employee = db.get(Employee, employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.post("", response_model=EmployeeResponse, status_code=201)
def create_employee(data: EmployeeCreate, db: Session = Depends(get_db)):
    email = str(data.email).lower()
    existing = db.scalar(
        select(Employee).where(func.lower(Employee.email) == email)
    )
    if existing:
        raise HTTPException(status_code=409, detail="Email already exists")

    employee = Employee(**data.model_dump(exclude={"email"}), email=email)
    db.add(employee)
    try:
        db.commit()
        db.refresh(employee)
    except Exception:
        db.rollback()
        raise
    return employee


@router.put("/{employee_id}", response_model=EmployeeResponse)
def update_employee(
    employee_id: int,
    data: EmployeeUpdate,
    db: Session = Depends(get_db),
):
    employee = db.get(Employee, employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    email = str(data.email).lower()
    duplicate = db.scalar(
        select(Employee).where(
            func.lower(Employee.email) == email,
            Employee.id != employee_id,
        )
    )
    if duplicate:
        raise HTTPException(status_code=409, detail="Email already exists")

    for key, value in data.model_dump(exclude={"email"}).items():
        setattr(employee, key, value)
    employee.email = email

    try:
        db.commit()
        db.refresh(employee)
    except Exception:
        db.rollback()
        raise
    return employee


@router.delete("/{employee_id}", status_code=204)
def delete_employee(employee_id: int, db: Session = Depends(get_db)):
    employee = db.get(Employee, employee_id)
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    db.delete(employee)
    db.commit()
    return Response(status_code=204)