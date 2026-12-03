import os
import sqlite3
from datetime import datetime

DB_PATH = os.environ.get('NEWS_DB_PATH', '/data/news.db')


def _getConn():
    """Return a connection with WAL mode for safe concurrent reads."""
    conn = sqlite3.connect(DB_PATH)
    conn.execute('PRAGMA journal_mode=WAL')
    conn.execute(
        'CREATE TABLE IF NOT EXISTS summaries (' 
        '  id INTEGER PRIMARY KEY AUTOINCREMENT, '
        '  date TEXT NOT NULL UNIQUE, '
        '  content TEXT NOT NULL, '
        '  created_at TEXT NOT NULL DEFAULT (datetime(\'now\')) '
        ')'
    )
    conn.commit()
    return conn


def publishSummary(summary):
    """Persist today's summary into the SQLite database.

    Upserts on the date column so re-running on the same day overwrites
    the previous entry rather than duplicating it.
    """
    today = datetime.now().strftime('%Y-%m-%d')
    conn = _getConn()
    try:
        conn.execute(
            'INSERT INTO summaries (date, content) VALUES (?, ?) '
            'ON CONFLICT(date) DO UPDATE SET content=excluded.content, '
            'created_at=datetime(\'now\')',
            (today, summary),
        )
        conn.commit()
        print(f'Summary for {today} saved to {DB_PATH}')
    finally:
        conn.close()


def listSummaries(limit=30):
    """Return the most recent summaries (newest first)."""
    conn = _getConn()
    try:
        rows = conn.execute(
            'SELECT date FROM summaries '
            'ORDER BY date DESC LIMIT ?',
            (limit,),
        ).fetchall()
    finally:
        conn.close()
    return [r[0] for r in rows]


def getSummary(date):
    """Return the summary content for a given date, or None if not found."""
    conn = _getConn()
    try:
        row = conn.execute(
            'SELECT content FROM summaries '
            'WHERE date=?',
            (date,),
        ).fetchone()
    finally:
        conn.close()
    return row[0] if row else None
