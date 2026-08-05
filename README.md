# CheckMyStats

> A visual knowledge map connecting academic skills to career outcomes.

CheckMyStats shows students exactly where they are in their learning journey,
where they can go, and the precise path to get there.

## Stack

- **Frontend**: React + Vite + Tailwind CSS
- **Backend**: Python + FastAPI + Supabase Python client
- **Auth / DB**: Supabase (auth, Postgres, migrations, edge functions)
- **Containers**: Docker + Docker Compose
- **Deployment**: Vercel (frontend), Render.com (backend — webhook not yet configured)

## Quick Start

```bash
# 1. Copy env files
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Fill in your Supabase credentials in both files

# 2. Start containers
docker-compose up --build

# 3. Seed the database (first run only)
docker-compose exec backend python -m seed.seed_taxonomy
```

Visit http://localhost:5173
API docs: http://localhost:8000/docs

## Deploying the frontend to Vercel

`vercel.json` at the repo root already points Vercel at the `frontend/`
workspace, so import this repo with the **root directory left as-is** — do not
set it to `frontend/`, or the config will be ignored.

Set these environment variables in the Vercel project (Settings → Environment
Variables), for Production **and** Preview:

| Variable | Value |
|----------|-------|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon (publishable) key |
| `VITE_API_URL` | Public URL of the deployed FastAPI backend |

`VITE_*` values are baked in at build time, so change one and you must redeploy.

The backend is **not** deployed by Vercel — host it separately (Render, Fly,
Railway, …). Once it's up, set `ALLOWED_ORIGINS` on the backend to your Vercel
domain (comma-separated for multiple), e.g.
`ALLOWED_ORIGINS=https://checkmystats.vercel.app`. Any `*.vercel.app` preview
URL is already permitted by CORS.

Until `VITE_API_URL` points at a live backend, the sign-in page and Supabase
auth work, but graph/skill data requests will fail.

## Project Structure

```
checkmystats/
├── backend/
│   ├── main.py            # FastAPI app + CORS
│   ├── auth.py            # JWT middleware
│   ├── database.py        # SQLAlchemy setup
│   ├── schemas.py         # Pydantic models
│   ├── routes/
│   │   ├── nodes.py       # GET /nodes
│   │   ├── paths.py       # GET /paths
│   │   ├── search.py      # GET /search
│   │   ├── categories.py  # GET /categories
│   │   └── user.py        # /user/skills, /user/careers
│   └── seed/
│       └── seed_taxonomy.py
├── frontend/
│   └── src/
│       ├── components/    # UI (MapCanvas, Sidebar, Header, …)
│       ├── hooks/         # useGraph, useSkillStatus, useCareerPaths, …
│       ├── services/      # api.js (JWT interceptor), supabase.js
│       ├── contexts/      # AuthContext
│       └── utils/         # graph.js, layout.js, constants.js
├── supabase/
│   ├── migrations/        # SQL schema + seed migrations
│   └── functions/         # Edge functions (assessment, resume export)
└── docker-compose.yml
```

## API Routes

| Method | Path | Description |
|--------|------|-------------|
| GET | `/nodes` | All skill nodes |
| GET | `/paths` | Prerequisite edges |
| GET | `/search` | Search nodes |
| GET | `/categories` | Subject categories |
| GET | `/user/skills` | Authenticated user's skill progress |
| GET/POST | `/user/careers` | Authenticated user's saved careers |

## Team

Built by Howard University's team for the Bank of America Codeathon.
