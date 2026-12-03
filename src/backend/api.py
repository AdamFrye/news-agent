from fastapi import FastAPI, HTTPException

from .publisher import getSummary, listSummaries

app = FastAPI(title="News Agent API")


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


# --- quick run: python -m src.backend.api ---
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
