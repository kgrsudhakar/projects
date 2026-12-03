# Insurance Management System

A full-stack learning project using React, TypeScript, Tailwind CSS, Redux Toolkit, TanStack Query, FastAPI, SQLAlchemy and PostgreSQL.

## Features

- Register and sign in with JWT authentication
- Protected frontend routes
- Dashboard statistics
- Create, list and search insurance policies
- Create, list and update insurance claims
- PostgreSQL persistence
- Pydantic request/response validation
- SQLAlchemy ORM and database session dependency
- Redux Toolkit for authentication state
- TanStack Query for server state, caching and mutations
- Swagger API documentation

> This is an educational starter application, not a production insurance platform. Before production use, add migrations, refresh-token rotation, role-based authorization, audit trails, stronger operational security, tests, observability and backups.

## Prerequisites

- Python 3.11+
- Node.js 20+
- npm
- Docker Desktop (recommended for PostgreSQL), or a local PostgreSQL server

## 1. Start PostgreSQL

From the project root:

```bash
docker compose up -d db
```

PostgreSQL is exposed on `localhost:5432`.

Database settings are in `backend/.env`. The defaults are:

- database: `insurance_db`
- username: `postgres`
- password: `postgres`

Change these values for your own environment.

## 2. Start the FastAPI backend

Open a terminal:

```bash
cd backend
python -m venv .venv
```

Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

macOS/Linux:

```bash
source .venv/bin/activate
```

Install and run:

```bash
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

For macOS/Linux, use `cp .env.example .env` instead of `copy`.

Backend:
- API: http://localhost:8000
- Swagger: http://localhost:8000/docs
- Health: http://localhost:8000/health

The app creates its tables on startup for learning convenience. For production, use Alembic migrations.

## 3. Start the React frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

## 4. Use the application

1. Register a new account.
2. Sign in.
3. Create an insurance policy.
4. Create a claim against one of your policies.
5. Change a claim status from the Claims page.
6. Return to Dashboard to see updated counts.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login and receive JWT |
| GET | `/api/auth/me` | Current user |
| GET | `/api/dashboard/stats` | Dashboard metrics |
| GET | `/api/policies` | List/search policies |
| POST | `/api/policies` | Create policy |
| GET | `/api/policies/{id}` | Policy detail |
| GET | `/api/claims` | List claims |
| POST | `/api/claims` | Create claim |
| PATCH | `/api/claims/{id}/status` | Update claim status |

All `/api/*` endpoints except registration and login require:

```http
Authorization: Bearer <access_token>
```

## Folder structure

```text
insurance-management-system/
├── docker-compose.yml
├── README.md
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   └── app/
│       ├── main.py
│       ├── core/
│       ├── db/
│       ├── models/
│       ├── schemas/
│       ├── api/
│       └── services/
└── frontend/
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.js
    └── src/
        ├── app/
        ├── components/
        ├── features/
        ├── pages/
        ├── services/
        └── types/
```

## How the frontend state is divided

- Redux Toolkit: logged-in user and access token.
- TanStack Query: policies, claims and dashboard API data.
- React component state: temporary form inputs and UI toggles.

When a mutation succeeds, TanStack Query invalidates the related query key. The affected page then refetches current server data.

## Troubleshooting

**Database connection refused**
- Confirm Docker Desktop is running.
- Run `docker compose ps`.
- Wait until the database container is healthy.

**CORS error**
- The backend allows `http://localhost:5173` by default. Keep the Vite URL consistent or update `BACKEND_CORS_ORIGINS`.

**401 Unauthorized**
- Sign in again. The starter app stores the access token in localStorage for simplicity.
- Clear `localStorage` if you want to reset the browser session.

**Port already in use**
- Change the PostgreSQL host port in `docker-compose.yml`, or stop the process using the port.
