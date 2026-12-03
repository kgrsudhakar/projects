import asyncio
from contextlib import asynccontextmanager

from arq import create_pool
from arq.connections import RedisSettings
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import select

from app.api import auth, metrics, tickets
from app.core.config import settings
from app.core.db import Base, SessionLocal, engine
from app.core.redis import get_redis
from app.core.security import hash_password
from app.models.models import User
from app.ws import routes as ws_routes
from app.ws.manager import redis_listener


async def seed_agent() -> None:
    """Create a demo agent so you can log in immediately."""
    async with SessionLocal() as db:
        exists = (await db.execute(select(User).where(User.email == settings.seed_agent_email))).scalar_one_or_none()
        if exists is None:
            db.add(
                User(
                    email=settings.seed_agent_email,
                    hashed_password=await hash_password(settings.seed_agent_password),
                    role="agent",
                )
            )
            await db.commit()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Fine for a demo. In production use Alembic migrations instead of create_all.
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await seed_agent()

    app.state.redis = get_redis()
    app.state.arq = await create_pool(RedisSettings.from_dsn(settings.redis_url))
    listener = asyncio.create_task(redis_listener())
    yield
    listener.cancel()
    await app.state.arq.close()
    await app.state.redis.aclose()
    await engine.dispose()


app = FastAPI(title="TicketFlow", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api")
app.include_router(tickets.router, prefix="/api")
app.include_router(metrics.router, prefix="/api")
app.include_router(ws_routes.router)


@app.get("/api/health")
async def health():
    return {"status": "ok"}
