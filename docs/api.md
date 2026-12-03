# News Agent API

Base URL: `http://localhost:8000/api`

All responses are JSON unless noted.

---

## `GET /api/articles`

Returns the list of all available article file names, newest first.

### Response `200 OK`

```json
{
  "articles": [
    "2026-07-13",
    "2026-07-12",
    "2026-07-10"
  ]
}
```

### Fields

| Field | Type | Description |
|-------|------|-------------|
| `articles` | `string[]` | Article identifiers (the `YYYY-MM-DD` portion of the filename), sorted descending. |

### Errors

| Status | Meaning |
|--------|---------|
| `500` | Internal server error (e.g. storage directory unreadable) |

---

## `GET /api/articles/{name}`

Returns the markdown content of a single article.

### Path Parameters

| Name | Type | Example | Description |
|------|------|---------|-------------|
| `name` | `string` | `2026-07-13` | The article identifier (filename without `.md`). Must match `^\d{4}-\d{2}-\d{2}$`. |

### Response `200 OK`

```json
{
  "name": "2026-07-13",
  "markdown": "# Daily Summary\n\n## Top Stories\n\n- ..."
}
```

### Fields

| Field | Type | Description |
|-------|------|-------------|
| `name` | `string` | The article identifier (echoed back) |
| `markdown` | `string` | The full markdown body of the article |

### Errors

| Status | Meaning |
|--------|---------|
| `404` | No article with that name exists |
| `422` | `name` does not match the expected date format |
| `500` | Internal server error |

---

## Running the API

```bash
# start
.venv/bin/python -m src.backend.api

# stop (Ctrl+C, or by port if backgrounded)
kill $(lsof -t -i:8000)
```

## Frontend Integration Notes

- The frontend is served from the same origin (FastAPI static file serving or a reverse proxy), so relative paths like `/api/articles` work without CORS.
- The sidebar renders the `articles` array from the catalog endpoint; clicking an item fetches `/api/articles/{name}` and renders the `markdown` field with a markdown renderer (e.g. `react-markdown`).
- Article names are immutable — once written by the publisher, they don't change. Safe to cache client-side for the session.
