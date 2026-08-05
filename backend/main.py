import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import nodes, paths, search, categories, user

DEFAULT_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:3000",
    "https://checkmystats.onrender.com",
]

# Comma-separated list, e.g. "https://checkmystats.vercel.app,https://checkmystats.com"
extra_origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "").split(",") if o.strip()]

app = FastAPI(
    title="CheckMyStats API",
    description="STEM skill-mapping API — prerequisite graph, pathfinding, and progress tracking",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=DEFAULT_ORIGINS + extra_origins,
    # Vercel preview deployments get a new subdomain per commit
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(nodes.router)
app.include_router(paths.router)
app.include_router(search.router)
app.include_router(categories.router)
app.include_router(user.router)


@app.get("/")
def root():
    return {"status": "ok", "message": "CheckMyStats API v2 is running", "docs": "/docs"}


@app.get("/health")
def health():
    return {"status": "healthy"}
