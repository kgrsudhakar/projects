# TaskHub: FastAPI + PostgreSQL + React + Tailwind

## Run backend + database (Docker)
    docker compose up --build
API: http://localhost:8000   Swagger docs: http://localhost:8000/docs

## Run frontend
    cd frontend
    npm install
    npm run dev
App: http://localhost:5173  (the first registered user becomes admin)

## Run backend without Docker
    cd backend
    python -m venv venv && source venv/bin/activate
    pip install -r requirements.txt
    # start Postgres (or: docker compose up db) then:
    uvicorn app.main:app --reload

## Run tests
    cd backend && pytest
