import asyncio

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.core.db import SessionLocal
from app.core.security import decode_token
from app.models.models import User
from app.ws.manager import Connection, manager

router = APIRouter()


@router.websocket("/ws")
async def websocket_endpoint(ws: WebSocket) -> None:
    await ws.accept()

    # Auth happens via the FIRST MESSAGE, not the URL, so tokens never land in
    # access logs or browser history.
    try:
        first = await asyncio.wait_for(ws.receive_json(), timeout=5)
        user_id = decode_token(first.get("token", "")) if first.get("type") == "auth" else None
        async with SessionLocal() as db:
            user = await db.get(User, user_id) if user_id else None
    except Exception:
        user = None
    if user is None:
        await ws.close(code=4401)
        return

    conn = Connection(ws=ws, user_id=user.id, is_staff=user.is_staff)
    manager.add(conn)
    await ws.send_json({"type": "auth.ok"})
    try:
        while True:
            if await ws.receive_text() == "ping":
                await ws.send_json({"type": "pong"})
    except WebSocketDisconnect:
        pass
    finally:
        manager.remove(conn)
