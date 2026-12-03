# TicketFlow: real-time support tickets with AI triage

React + FastAPI + PostgreSQL + Redis. Tickets update live over WebSockets;
a background worker asks Claude to suggest category, priority and a draft reply.

## Run with Docker
    cp .env.example .env
    docker compose up --build
Open http://localhost:8080 (API docs: http://localhost:8000/docs).
Log in as the demo agent `agent@example.com / agent123`, and register a customer in a second browser window to watch updates sync live.

## Run locally
    # infra
    docker compose up db redis -d
    # backend
    cd backend && python -m venv .venv && source .venv/bin/activate
    pip install -r requirements.txt
    uvicorn app.main:app --reload
    arq app.worker.WorkerSettings        # second terminal
    # frontend
    cd frontend && npm install && npm run dev   # http://localhost:5173

## Tests
    cd backend && pytest -q
    cd frontend && npm run build

## Production TODOs
Alembic migrations (replace create_all), rate limiting on /auth, httpOnly-cookie auth,
refresh tokens, pagination, structured logging, and integration tests with a real Postgres.
