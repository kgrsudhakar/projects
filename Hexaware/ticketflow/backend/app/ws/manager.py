"""WebSocket connection registry + Redis -> WebSocket fan-out."""
import asyncio
import json
import logging
from dataclasses import dataclass

from fastapi import WebSocket

from app.core.redis import get_redis
from app.services.events import CHANNEL

log = logging.getLogger(__name__)
AI_FIELDS = ("ai_category", "ai_priority", "ai_reply")


@dataclass(eq=False)
class Connection:
    ws: WebSocket
    user_id: int
    is_staff: bool

    def can_see(self, event: dict) -> bool:
        return self.is_staff or event.get("creator_id") == self.user_id

    def view(self, event: dict) -> dict:
        """Customers must never receive AI suggestions or internal fields."""
        if self.is_staff or not event["type"].startswith("ticket."):
            return event
        payload = {k: (None if k in AI_FIELDS else v) for k, v in event["payload"].items()}
        return {**event, "payload": payload}


class ConnectionManager:
    def __init__(self) -> None:
        self.connections: set[Connection] = set()

    def add(self, conn: Connection) -> None:
        self.connections.add(conn)

    def remove(self, conn: Connection) -> None:
        self.connections.discard(conn)

    async def broadcast(self, event: dict) -> None:
        dead = []
        for conn in list(self.connections):
            if not conn.can_see(event):
                continue
            try:
                await conn.ws.send_json(conn.view(event))
            except Exception:
                dead.append(conn)
        for conn in dead:
            self.remove(conn)


manager = ConnectionManager()


async def redis_listener() -> None:
    """Subscribe to Redis and forward every event to local sockets. Auto-reconnects."""
    redis = get_redis()
    while True:
        try:
            pubsub = redis.pubsub()
            await pubsub.subscribe(CHANNEL)
            async for message in pubsub.listen():
                if message["type"] == "message":
                    await manager.broadcast(json.loads(message["data"]))
        except asyncio.CancelledError:
            await redis.aclose()
            raise
        except Exception:
            log.exception("Redis listener crashed, retrying in 1s")
            await asyncio.sleep(1)
