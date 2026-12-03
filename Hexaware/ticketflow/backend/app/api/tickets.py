import logging
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.db import get_db
from app.models.models import Comment, Ticket, User
from app.schemas.schemas import CommentCreate, CommentOut, TicketCreate, TicketOut, TicketUpdate
from app.services.events import publish
from app.ws.manager import AI_FIELDS

log = logging.getLogger(__name__)
router = APIRouter(prefix="/tickets", tags=["tickets"])


async def _load(db: AsyncSession, ticket_id: int) -> Ticket | None:
    stmt = select(Ticket).where(Ticket.id == ticket_id).execution_options(populate_existing=True)
    return (await db.execute(stmt)).scalar_one_or_none()


async def _get_visible(db: AsyncSession, ticket_id: int, user: User) -> Ticket:
    ticket = await _load(db, ticket_id)
    # 404 (not 403) for other people's tickets: don't reveal that they exist.
    if ticket is None or not (user.is_staff or ticket.creator_id == user.id):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Ticket not found")
    return ticket


def _out(ticket: Ticket, user: User) -> TicketOut:
    out = TicketOut.model_validate(ticket)
    if not user.is_staff:  # customers never see AI suggestions
        for field in AI_FIELDS:
            setattr(out, field, None)
    return out


async def _emit(request: Request, type_: str, payload: dict, creator_id: int) -> None:
    try:
        await publish(request.app.state.redis, type_, payload, creator_id)
    except Exception:
        log.exception("Failed to publish %s", type_)  # data is saved; live push is best-effort


@router.get("", response_model=list[TicketOut])
async def list_tickets(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    stmt = select(Ticket).order_by(Ticket.created_at.desc()).limit(200)
    if not user.is_staff:
        stmt = stmt.where(Ticket.creator_id == user.id)
    tickets = (await db.execute(stmt)).scalars().unique().all()
    return [_out(t, user) for t in tickets]


@router.post("", response_model=TicketOut, status_code=201)
async def create_ticket(
    body: TicketCreate,
    request: Request,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    ticket = Ticket(title=body.title.strip(), description=body.description.strip(), creator_id=user.id)
    db.add(ticket)
    await db.commit()
    ticket = await _load(db, ticket.id)

    await _emit(request, "ticket.created", TicketOut.model_validate(ticket).model_dump(mode="json"), user.id)
    try:
        await request.app.state.arq.enqueue_job("triage_ticket", ticket.id)
    except Exception:
        log.exception("Could not enqueue AI triage for ticket %s", ticket.id)
    return _out(ticket, user)


@router.get("/{ticket_id}", response_model=TicketOut)
async def get_ticket(ticket_id: int, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    return _out(await _get_visible(db, ticket_id, user), user)


@router.patch("/{ticket_id}", response_model=TicketOut)
async def update_ticket(
    ticket_id: int,
    body: TicketUpdate,
    request: Request,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not user.is_staff:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Agents only")
    ticket = await _get_visible(db, ticket_id, user)

    changes = body.model_dump(exclude_unset=True)  # distinguishes "not sent" from "null"
    if changes.get("assignee_id") is not None:
        assignee = await db.get(User, changes["assignee_id"])
        if assignee is None or not assignee.is_staff:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Assignee must be an agent")
    for key, value in changes.items():
        setattr(ticket, key, value)
    await db.commit()

    ticket = await _load(db, ticket_id)
    await _emit(request, "ticket.updated", TicketOut.model_validate(ticket).model_dump(mode="json"), ticket.creator_id)
    return _out(ticket, user)


@router.get("/{ticket_id}/comments", response_model=list[CommentOut])
async def list_comments(ticket_id: int, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    await _get_visible(db, ticket_id, user)
    rows = await db.execute(select(Comment).where(Comment.ticket_id == ticket_id).order_by(Comment.created_at))
    return rows.scalars().unique().all()


@router.post("/{ticket_id}/comments", response_model=CommentOut, status_code=201)
async def add_comment(
    ticket_id: int,
    body: CommentCreate,
    request: Request,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    ticket = await _get_visible(db, ticket_id, user)
    comment = Comment(ticket_id=ticket_id, author_id=user.id, body=body.body.strip())
    db.add(comment)

    first_reply = user.is_staff and ticket.first_response_at is None
    if first_reply:
        ticket.first_response_at = datetime.now(UTC)  # feeds the response-time metric
    await db.commit()

    row = (
        await db.execute(select(Comment).where(Comment.id == comment.id).execution_options(populate_existing=True))
    ).scalar_one()
    out = CommentOut.model_validate(row)
    await _emit(
        request, "comment.created", {"ticket_id": ticket_id, "comment": out.model_dump(mode="json")}, ticket.creator_id
    )
    if first_reply:
        fresh = await _load(db, ticket_id)
        payload = TicketOut.model_validate(fresh).model_dump(mode="json")
        await _emit(request, "ticket.updated", payload, fresh.creator_id)
    return out
