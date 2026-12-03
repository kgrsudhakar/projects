"""Publishing domain events to Redis pub/sub.

Every API instance subscribes to this channel and forwards events to its own
WebSocket clients, which is what lets the API scale horizontally.
"""
import json

from redis.asyncio import Redis

CHANNEL = "ticket-events"


async def publish(redis: Redis, type_: str, payload: dict, creator_id: int) -> None:
    # creator_id lets the WS layer decide who may see the event.
    await redis.publish(CHANNEL, json.dumps({"type": type_, "creator_id": creator_id, "payload": payload}))
