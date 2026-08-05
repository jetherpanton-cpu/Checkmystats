# CheckMyStats

> A visual knowledge map connecting academic skills to career outcomes.

CheckMyStats shows students exactly where they are in their learning journey,
where they can go, and the precise path to get there.

## Stack

- **Frontend**: React + Vite + Tailwind CSS — self-contained, no runtime services
- **Data**: the skill taxonomy ships with the bundle (`frontend/src/data/`)
- **User progress**: the visitor's browser (localStorage), per local profile
- **Deployment**: Vercel (static)

The app runs entirely in the browser. There is no database, no API, and no
third-party auth — nothing to provision and no keys to manage.

## Quick Start

```bash
cd frontend
npm install
npm run dev
```

Visit http://localhost:5173

## The data

196 skills, 467 prerequisite edges and 16 subject categories live in
`frontend/src/data/` as JSON. They are **generated**, not hand-written — the
SQL migrations under `supabase/migrations/` remain the source of record:

```bash
python3 scripts/generate-data.py
```

Edit the migrations, re-run that, and commit the regenerated JSON. The script
also re-applies two corrections to migration `009_add_degree_level.sql`, whose
`WHERE tier = 3` clause targeted the credential hubs instead of the careers it
was written for:

- credential hubs get their real level (the PhD hub is no longer labelled `bs`)
- careers, which live at tier 4, get the intended `bs` default

### Tiers

| Tier | Meaning | Count |
|------|---------|-------|
| 0 | Foundation (elementary → high school) | 27 |
| 1 | Advanced / domain | 94 |
| 2 | Specialization | 15 |
| 3 | Credential (BS, MS, PhD, PE, cert) | 5 |
| 4 | Career | 55 |

## Local profiles

The sign-in screen creates a **local profile** — a name and optional email kept
in localStorage. It is not authentication: there is no password, no server, and
no protection on the data. It exists so progress persists between visits and so
two people sharing a browser keep separate progress. Entering the same email
again restores that profile.

## Deploying to Vercel

`vercel.json` at the repo root points Vercel at the `frontend/` workspace, so
import this repo with the **root directory left as-is** — do not set it to
`frontend/`, or the config will be ignored.

**No environment variables are required.** Build and deploy is the whole setup.

## Project Structure

```
checkmystats/
├── frontend/
│   └── src/
│       ├── data/          # Generated taxonomy: nodes, edges, categories
│       ├── components/    # UI (MapCanvas, Sidebar, Header, …)
│       ├── hooks/         # useGraph, useSkillStatus, useCareerPaths, …
│       ├── services/      # platform.js (data access), storage.js (localStorage)
│       ├── contexts/      # AuthContext (local profile)
│       └── utils/         # graph.js, layout.js, constants.js
├── scripts/
│   └── generate-data.py   # migrations → frontend/src/data/*.json
├── supabase/
│   └── migrations/        # Source of record for the taxonomy
├── backend/               # Unused by the app (see below)
└── docker-compose.yml
```

## What is no longer wired up

The `backend/` FastAPI service and `supabase/functions/` edge functions are
retained for reference but **nothing in the app calls them**. The frontend reads
its own bundled data instead.

Two things would need building out before the assessment feature could ship:
`assessment_questions` was never seeded, so the `asmt_count` shown on each skill
(5–20 questions) currently describes questions that do not exist anywhere in
this repo. Delete `backend/` and `supabase/functions/` if you don't intend to
revive them.

## Team

Built by Howard University's team for the Bank of America Codeathon.
