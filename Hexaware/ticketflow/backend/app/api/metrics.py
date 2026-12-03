from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import require_staff
from app.core.db import get_db
from app.models.models import Ticket, User
from app.schemas.schemas import AgentCount, MetricsOut

router = APIRouter(prefix="/metrics", tags=["metrics"])


@router.get("", response_model=MetricsOut)
async def metrics(_: User = Depends(require_staff), db: AsyncSession = Depends(get_db)):
    counts = dict((await db.execute(select(Ticket.status, func.count()).group_by(Ticket.status))).all())

    avg = (
        await db.execute(
            select(func.avg(func.extract("epoch", Ticket.first_response_at - Ticket.created_at))).where(
                Ticket.first_response_at.is_not(None)
            )
        )
    ).scalar()

    per_agent = (
        await db.execute(
            select(User.email, func.count(Ticket.id))
            .join(Ticket, Ticket.assignee_id == User.id)
            .where(Ticket.status != "resolved")
            .group_by(User.email)
            .order_by(func.count(Ticket.id).desc())
        )
    ).all()

    return MetricsOut(
        open=counts.get("open", 0),
        in_progress=counts.get("in_progress", 0),
        resolved=counts.get("resolved", 0),
        avg_first_response_seconds=float(avg) if avg is not None else None,
        per_agent=[AgentCount(agent=a, count=c) for a, c in per_agent],
    )
