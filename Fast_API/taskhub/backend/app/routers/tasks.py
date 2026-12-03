import csv
import io
import shutil
import uuid
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import StreamingResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..deps import get_current_user, require_admin
from .ws import manager

router = APIRouter(prefix="/tasks", tags=["Tasks"])
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)
ALLOWED_TYPES = {"image/png", "image/jpeg", "application/pdf", "text/plain"}


def visible_tasks(user: models.User):
    """Admins see everything, users only their own."""
    q = select(models.Task)
    return q if user.role == "admin" else q.where(models.Task.owner_id == user.id)


def get_task_or_404(task_id: int, db: Session = Depends(get_db),
                    user: models.User = Depends(get_current_user)) -> models.Task:
    task = db.get(models.Task, task_id)
    if not task or (user.role != "admin" and task.owner_id != user.id):
        raise HTTPException(404, "Task not found")
    return task


@router.get("", response_model=schemas.TaskPage)
def list_tasks(page: int = Query(1, ge=1), size: int = Query(8, ge=1, le=50),
               status: schemas.Status | None = None, search: str | None = None,
               db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    q = visible_tasks(user)
    if status:
        q = q.where(models.Task.status == status)
    if search:
        q = q.where(models.Task.title.ilike(f"%{search}%"))
    total = db.scalar(select(func.count()).select_from(q.subquery()))
    items = db.scalars(q.order_by(models.Task.id.desc()).offset((page - 1) * size).limit(size)).all()
    return {"items": items, "total": total, "page": page, "size": size}


@router.get("/export/csv")
def export_csv(db: Session = Depends(get_db), user: models.User = Depends(get_current_user)):
    tasks = db.scalars(visible_tasks(user).order_by(models.Task.id)).all()

    def rows():
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(["id", "title", "status", "created_at"])
        yield buf.getvalue()
        for t in tasks:
            buf.seek(0); buf.truncate()
            writer.writerow([t.id, t.title, t.status, t.created_at.isoformat()])
            yield buf.getvalue()

    return StreamingResponse(rows(), media_type="text/csv",
                             headers={"Content-Disposition": "attachment; filename=tasks.csv"})


@router.get("/stats/all", dependencies=[Depends(require_admin)])
def admin_stats(db: Session = Depends(get_db)):
    """Admin-only endpoint (RBAC example)."""
    rows = db.execute(select(models.Task.status, func.count()).group_by(models.Task.status)).all()
    return {"by_status": dict(rows), "users": db.scalar(select(func.count()).select_from(models.User))}


@router.post("", response_model=schemas.TaskOut, status_code=201)
def create_task(data: schemas.TaskCreate, bg: BackgroundTasks, db: Session = Depends(get_db),
                user: models.User = Depends(get_current_user)):
    task = models.Task(**data.model_dump(), owner_id=user.id)
    db.add(task)
    db.commit()
    db.refresh(task)
    bg.add_task(manager.broadcast, f"{user.email} created task: {task.title}")
    return task


@router.get("/{task_id}", response_model=schemas.TaskOut)
def get_task(task: models.Task = Depends(get_task_or_404)):
    return task


@router.patch("/{task_id}", response_model=schemas.TaskOut)
def update_task(data: schemas.TaskUpdate, task: models.Task = Depends(get_task_or_404),
                db: Session = Depends(get_db)):
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(task, key, value)
    db.commit()
    db.refresh(task)
    return task


@router.delete("/{task_id}", status_code=204)
def delete_task(task: models.Task = Depends(get_task_or_404), db: Session = Depends(get_db)):
    db.delete(task)
    db.commit()


@router.post("/{task_id}/attachment", response_model=schemas.TaskOut)
def upload_attachment(file: UploadFile = File(...), task: models.Task = Depends(get_task_or_404),
                      db: Session = Depends(get_db)):
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(415, f"File type {file.content_type} not allowed")
    name = f"{uuid.uuid4().hex}_{Path(file.filename).name}"
    with open(UPLOAD_DIR / name, "wb") as out:
        shutil.copyfileobj(file.file, out)
    task.attachment = name
    db.commit()
    db.refresh(task)
    return task
