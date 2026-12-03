import os
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from .publisher import getSummary, listSummaries

app = FastAPI(title="News Agent API")

STATIC_DIR = Path(__file__).parent.parent / "static"


@app.get("/api/articles")
def list_articles():
    """Return all available dates, newest first."""
    return {"articles": listSummaries()}


@app.get("/api/articles/{name}")
def get_article(name: str):
    """Return the summary content for a given date."""
    content = getSummary(name)
    if content is None:
        raise HTTPException(status_code=404, detail=f"No summary for {name}")
    return {"name": name, "markdown": content}


# --- SPA fallback: serve the React build for any non-API path ---
if STATIC_DIR.is_dir():
    app.mount("/assets", StaticFiles(directory=STATIC_DIR / "assets"), name="assets")

    @app.get("/{path:path}")
    def spa_fallback(path: str):
        """Serve index.html for any route that isn't an API call."""
        file = STATIC_DIR / path
        if file.is_file():
            return FileResponse(file)
        return FileResponse(STATIC_DIR / "index.html")


# --- quick run: python -m src.backend.api ---
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8080)
