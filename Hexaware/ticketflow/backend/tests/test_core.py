import asyncio

from app.core.security import create_token, decode_token, hash_password, verify_password
from app.services.ai_triage import heuristic
from app.ws.manager import Connection


def test_token_roundtrip():
    assert decode_token(create_token(42, "agent")) == 42


def test_bad_token_rejected():
    assert decode_token("not-a-jwt") is None


def test_password_hashing():
    hashed = asyncio.run(hash_password("secret123"))
    assert hashed != "secret123"
    assert asyncio.run(verify_password("secret123", hashed))
    assert not asyncio.run(verify_password("wrong", hashed))


def test_heuristic_triage():
    t = heuristic("Refund please", "I was charged twice on my invoice")
    assert t.category == "billing"
    t = heuristic("Site down", "Total outage, urgent")
    assert t.priority == "urgent"


def test_customer_view_strips_ai_fields():
    conn = Connection(ws=None, user_id=1, is_staff=False)  # type: ignore[arg-type]
    event = {"type": "ticket.updated", "creator_id": 1, "payload": {"id": 5, "ai_reply": "secret draft"}}
    assert conn.view(event)["payload"]["ai_reply"] is None
    assert conn.can_see(event)
    assert not conn.can_see({**event, "creator_id": 2})


def test_staff_sees_everything():
    conn = Connection(ws=None, user_id=9, is_staff=True)  # type: ignore[arg-type]
    event = {"type": "ticket.updated", "creator_id": 1, "payload": {"ai_reply": "draft"}}
    assert conn.can_see(event)
    assert conn.view(event)["payload"]["ai_reply"] == "draft"
