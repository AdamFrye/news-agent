"""Rough API stub — serves test-values for frontend development."""

from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse

TEST_DIR = Path(__file__).parent / "test-values"
CATALOG_FILE = TEST_DIR / "news-catalog-test-values"
ARTICLE_FILE = TEST_DIR / "news-article-test-value"

app = FastAPI(title="News Agent API")


@app.get("/api/articles")
def list_articles():
    """Return all article names (without .md), newest first."""
    lines = CATALOG_FILE.read_text().splitlines()
    names = [line.strip().removesuffix(".md") for line in lines if line.strip()]
    names.sort(reverse=True)
    return {"articles": names}


@app.get("/api/articles/{name}")
def get_article(name: str):
    """Return the markdown body for a single article.

    Rough: always returns the one test article regardless of `name`.
    """
    import re
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", name):
        raise HTTPException(status_code=422, detail=f"Invalid article name: {name}")

    # Verify the name is in the catalog
    lines = CATALOG_FILE.read_text().splitlines()
    catalog = {line.strip().removesuffix(".md") for line in lines if line.strip()}
    if name not in catalog:
        raise HTTPException(status_code=404, detail=f"Article {name} not found")

    markdown = (TEST_DIR / name).read_text()
    return {"name": name, "markdown": markdown}


# --- quick run: python -m src.backend.api ---
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
