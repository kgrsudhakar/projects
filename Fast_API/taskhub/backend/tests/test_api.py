from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app

engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
TestingSession = sessionmaker(bind=engine)
Base.metadata.create_all(engine)


def override_db():
    db = TestingSession()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_db  # swap Postgres for SQLite in tests
client = TestClient(app)


def auth_header():
    client.post("/api/v1/auth/register", json={"email": "a@b.com", "password": "secret1"})
    r = client.post("/api/v1/auth/login", data={"username": "a@b.com", "password": "secret1"})
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_task_flow():
    h = auth_header()
    r = client.post("/api/v1/tasks", json={"title": "Write tests"}, headers=h)
    assert r.status_code == 201
    tid = r.json()["id"]
    assert client.patch(f"/api/v1/tasks/{tid}", json={"status": "done"}, headers=h).json()["status"] == "done"
    assert client.get("/api/v1/tasks?status=done", headers=h).json()["total"] == 1
    assert client.delete(f"/api/v1/tasks/{tid}", headers=h).status_code == 204


def test_requires_auth():
    assert client.get("/api/v1/tasks").status_code == 401


def test_validation():
    h = auth_header()
    assert client.post("/api/v1/tasks", json={"title": "x"}, headers=h).status_code == 422
