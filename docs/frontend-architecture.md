# News Agent — Frontend & Storage Architecture

> Goal: a self-contained web app (frontend + API + local storage) with **no GitHub dependency**.

---

## 1. Current State

```
FreshRSS ──► Ollama (rank + summarize) ──► publisher.py ──► git push ──► GitHub repo
```

- `main.py` runs an APScheduler cron job that calls `runService(config)`.
- `publisher.py` clones/pulls a GitHub repo, writes `YYYY-MM-DD.md`, commits, pushes.
- There is **no HTTP server**, no API, no persistent local database.
- The GitHub repo is the de-facto storage and the only way to read past summaries.

**Problems this creates for a frontend:**
- Reading summaries requires GitHub API + a PAT (if private).
- No way to trigger a run or observe progress from a browser.
- Two external services (FreshRSS + GitHub) in the critical path.
- The container's `/data/news` volume is a throwaway working copy, not a real store.

---

## 2. Target State

```
Browser  ◄──►  FastAPI  ◄──►  SQLite (summaries, runs, config)
                │
                ├──► FreshRSS (fetch)
                └──► Ollama (rank + summarize)
```

- **One container, one process.** FastAPI serves both the API and the static frontend.
- **SQLite** (or a simple JSON-on-disk layer) replaces the git repo as the source of truth.
- **GitHub is gone** from the runtime path. You can still `git push` as an optional backup/sync step, but it's no longer required.
- The scheduler moves from `BlockingScheduler` to `AsyncIOScheduler` so it shares the event loop with the API.

---

## 3. Phased Rollout

### Phase 1 — Read-only frontend (no backend changes)

*Purpose: get something in a browser this week.*

| Piece | Detail |
|---|---|
| **Stack** | Vite + Svelte (or React — your call). Single page, no router needed initially. |
| **Data source** | `GET https://api.github.com/repos/{owner}/{repo}/contents/` → filter `YYYY-MM-DD.md` files. `GET https://raw.githubusercontent.com/.../{date}.md` for content. |
| **Markdown** | `marked` (vanilla) or `svelte-markdown` / `react-markdown`. |
| **Layout** | Date list (newest first) in a sidebar; summary body in the main pane. One CSS file or Tailwind. |
| **Deploy** | `npm run build` → static host (Netlify / Cloudflare Pages / any nginx). |

**Effort:** ~half a day.
**Limitation:** read-only, depends on GitHub, no trigger.

> This phase is optional if you jump straight to Phase 2. It's useful as a design sandbox for the UI.

---

### Phase 2 — FastAPI + SQLite (kill the GitHub dependency)

*This is the main event.*

#### 2a. Storage layer

Replace `publisher.py`'s git logic with a small data-access module.

```python
# src/backend/store.py
import sqlite3, json
from pathlib import Path

DB_PATH = Path(os.environ.get('NEWS_DB', '/data/news.db'))

def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def save_summary(date: str, markdown: str):
    with get_conn() as conn:
        conn.execute(
            "INSERT OR REPLACE INTO summaries (date, body) VALUES (?, ?)",
            (date, markdown),
        )

def list_summaries():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT date, length(body) AS length FROM summaries ORDER BY date DESC"
        ).fetchall()
    return [dict(r) for r in rows]

def get_summary(date: str):
    with get_conn() as conn:
        row = conn.execute(
            "SELECT body FROM summaries WHERE date = ?", (date,)
        ).fetchone()
    return row['body'] if row else None

def init_db():
    with get_conn() as conn:
        conn.execute(
            "CREATE TABLE IF NOT EXISTS summaries (" "date TEXT PRIMARY KEY, body TEXT NOT NULL)"
        )
```

Schema is intentionally tiny — one table, one row per day. You can add a `runs` table later for job tracking.

**Migration:** one-off script that reads every `*.md` from the current git working copy (or the GitHub repo) and inserts them into the DB. After that, delete the git logic from `publisher.py`.

#### 2b. API layer

```python
# src/backend/api.py
from fastapi import FastAPI, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .config import loadConfig
from .service import runService
from .store import init_db, list_summaries, get_summary

app = FastAPI(title="News Agent")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"])

init_db()
config = loadConfig()

@app.get("/api/summaries")
def summaries():
    return list_summaries()

@app.get("/api/summaries/{date}")
def summary(date: str):
    body = get_summary(date)
    if body is None:
        raise HTTPException(404, "No summary for that date")
    return {"date": date, "markdown": body}

@app.post("/api/trigger")
def trigger(background: BackgroundTasks):
    background.add_task(_run)
    return {"status": "started"}

def _run():
    runService(config)   # existing pipeline, unchanged
```

`runService` already writes via `publisher.py`. You swap `publisher.publishSummary` to call `store.save_summary` instead of git. The rest of the pipeline (fetch → rank → summarize) is untouched.

#### 2c. Scheduler in the same process

```python
# src/backend/main.py  (revised)
import uvicorn
from apscheduler.schedulers.asyncio import AsyncIOScheduler

from .api import app
from .config import loadConfig
from .service import runService

config = loadConfig()
hour, minute = config['runTime'].split(':')

scheduler = AsyncIOScheduler()
scheduler.add_job(runService, 'cron', args=[config],
                  hour=int(hour), minute=int(minute))
scheduler.start()

if __name__ == '__main__':
    uvicorn.run(app, host='0.0.0.0', port=8000)
```

One process, one container. The scheduler and the API share the event loop.

#### 2d. Dockerfile / compose changes

```dockerfile
# entrypoint becomes:
CMD ["python", "-m", "uvicorn", "backend.api:app", "--host", "0.0.0.0", "--port", "8000"]
```

```yaml
# docker-compose.yaml
services:
  news-agent:
    build: .
    ports:
      - "8000:8000"
    volumes:
      - news-data:/data        # SQLite lives here
    environment:
      - NEWS_DB=/data/news.db
volumes:
  news-data:
```

Drop `GITHUB_PERSONAL_ACCESS_TOKEN` from the env if you're fully committed.

#### 2e. Frontend talks to the API

Same SPA as Phase 1, but swap the fetch layer:

```js
// Phase 1 (GitHub)
fetch(`https://api.github.com/repos/.../contents/`)

// Phase 2 (local API)
fetch('/api/summaries')
fetch(`/api/summaries/${date}`)
fetch('/api/trigger', { method: 'POST' })
```

In dev, Vite proxies `/api` → `localhost:8000`. In prod, the FastAPI app serves the built static files directly (mount `StaticFiles` or a catch-all route), so it's a single-origin deployment with no CORS needed.

---

### Phase 3 — Polish & extras (when you want them)

| Feature | How |
|---|---|
| **Run history / status** | Add a `runs` table (`id, started_at, finished_at, status, article_count`). The API exposes `GET /api/runs`, `GET /api/runs/{id}`. Frontend shows a small activity log. |
| **Live progress** | WebSocket or SSE endpoint that streams "Summarizing article 3/12" as the pipeline runs. The `processor.py` loop already prints these — pipe them into the socket. |
| **Config editing** | `GET /api/config`, `PUT /api/config` → update `config.yaml` on disk. Frontend form for feed list, limits, model names. |
| **Auth** | If the container is exposed beyond localhost, add a simple token or OAuth proxy in front. FastAPI's `Depends` makes this a 10-line change. |
| **Backup** | Optional nightly `sqlite3 news.db .backup` to a local path or S3. Git push becomes a *backup*, not a dependency. |
| **RSS of the summaries** | `GET /api/feed.xml` that renders the latest N summaries as an RSS/Atom feed. |

---

## 4. File Layout (after Phase 2)

```
news-agent/
├── src/
│   ├── __init__.py
│   └── backend/
│       ├── __init__.py
│       ├── main.py          # uvicorn entry + scheduler
│       ├── api.py           # FastAPI app, routes
│       ├── config.py        # loadConfig (unchanged)
│       ├── fetcher.py       # FreshRSS + trafilatura (unchanged)
│       ├── processor.py     # Ollama rank + summarize (unchanged)
│       ├── service.py       # runService pipeline (minor: calls store, not git)
│       ├── publisher.py     # → rewritten as store.py (or deleted, logic moved)
│       └── store.py         # SQLite CRUD
├── frontend/                # Vite + Svelte/React
│   ├── src/
│   │   ├── App.svelte
│   │   ├── components/
│   │   │   ├── SummaryList.svelte
│   │   │   ├── SummaryView.svelte
│   │   │   └── TriggerButton.svelte
│   │   └── lib/
│   │       └── api.js       # fetch wrappers
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── docs/
│   └── frontend-architecture.md   ← this file
├── config.yaml
├── requirements.txt         # + fastapi, uvicorn[standard], apscheduler
├── Dockerfile
└── docker-compose.yaml
```

---

## 5. Key Decisions & Trade-offs

| Decision | Rationale |
|---|---|
| **SQLite over Postgres** | One container, one user, ~365 rows/year. Zero ops. If you ever need multi-writer, the `store.py` interface is the only thing that changes. |
| **FastAPI over Flask** | Async-native (matches Ollama/FreshRSS HTTP calls), built-in OpenAPI docs, first-class WebSocket/SSE support for Phase 3. |
| **Single process (API + scheduler)** | Simpler to deploy, one health check, shared config object. `AsyncIOScheduler` is well-supported. |
| **Static frontend served by FastAPI** | One origin, no CORS, one container, one port. If you prefer separate deploys, the Vite build is still fully static — just serve it from nginx/CDN and point at the API. |
| **Keep `runService` as the unit of work** | The pipeline is already clean. The API just calls it in a background task. Minimal diff. |

---

## 6. What Stays the Same

- `fetcher.py` — FreshRSS + trafilatura logic. Untouched.
- `processor.py` — Ollama ranking + summarization. Untouched.
- `service.py` — the orchestration loop. Only the final `publishSummary` call changes target (store instead of git).
- `config.yaml` — same fields, same shape. You may add an `ollamaHost` / `dbPath` key.
- The Ollama and FreshRSS sidecars — no change.

---

## 7. Suggested Order of Work

1. **Scaffold the Vite frontend** in `frontend/`. Hard-code a sample markdown string, render it, style it. Get the UI right first.
2. **Write `store.py`** + the migration script. Test `save_summary` / `get_summary` with a quick `python -c` script.
3. **Write `api.py`**. Point the frontend at it via Vite proxy. Replace the hard-coded string with real fetches.
4. **Swap `publisher.py` → `store.py`** in `service.py`. Remove git imports.
5. **Rewrite `main.py`** for uvicorn + AsyncIOScheduler.
6. **Update Dockerfile / compose.** Test `docker compose up`.
7. **Run a full cycle** (`POST /api/trigger`), verify the summary appears in the UI and in SQLite.
8. **Delete the GitHub PAT** from `.env` and `config.yaml` if you're fully done with it.

---

*Last updated: 2025-12-01*
