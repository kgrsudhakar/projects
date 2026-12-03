"""Background worker (ARQ). Run with:  arq app.worker.WorkerSettings

Keeps slow AI calls out of the request path: the API enqueues a job and returns
immediately; the worker enriches the ticket and publishes a live update.
"""
from arq.connections import RedisSettings
from sqlalchemy import select

from app.core.config import settings
from app.core.db import SessionLocal
from app.core.redis import get_redis
from app.models.models import Ticket
from app.schemas.schemas import TicketOut
from app.services.ai_triage import triage
from app.services.events import publish


async def triage_ticket(ctx: dict, ticket_id: int) -> None:
    async with SessionLocal() as db:
        ticket = await db.get(Ticket, ticket_id)
        if ticket is None:
            return
        result = await triage(ticket.title, ticket.description)
        ticket.ai_category = result.category
        ticket.ai_priority = result.priority
        ticket.ai_reply = result.reply
        await db.commit()

        fresh = (
            await db.execute(select(Ticket).where(Ticket.id == ticket_id).execution_options(populate_existing=True))
        ).scalar_one()
        payload = TicketOut.model_validate(fresh).model_dump(mode="json")

    redis = get_redis()
    try:
        await publish(redis, "ticket.updated", payload, fresh.creator_id)
    finally:
        await redis.aclose()


class WorkerSettings:
    functions = [triage_ticket]
    redis_settings = RedisSettings.from_dsn(settings.redis_url)
    max_tries = 3
    job_timeout = 60
