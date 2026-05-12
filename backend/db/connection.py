# db/connection.py — PostgreSQL connection pool
# Why psycopg2 over SQLAlchemy: we write targeted queries with window functions.
# SQLAlchemy ORM adds abstraction we don't need at this scale.

import os
import psycopg2
from psycopg2.extras import RealDictCursor
from contextlib import contextmanager

# Read from environment — never hardcode credentials
DB_URL = os.getenv(
    "DATABASE_URL",
    "postgresql://driftwatch:driftwatch@localhost:5432/driftwatch"
)

_pool = None


def get_pool():
    """Lazy-init a simple connection. For production, use psycopg2.pool."""
    global _pool
    if _pool is None:
        _pool = psycopg2.connect(DB_URL)
        _pool.autocommit = False
    return _pool


@contextmanager
def get_db():
    """Context manager — always returns cursor, always commits or rolls back."""
    conn = get_pool()
    cursor = conn.cursor(cursor_factory=RealDictCursor)
    try:
        yield cursor
        conn.commit()
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        cursor.close()


def init_db():
    """Run schema creation SQL on startup. Idempotent (IF NOT EXISTS)."""
    sql_path = os.path.join(os.path.dirname(__file__), "init.sql")
    with open(sql_path, "r") as f:
        schema = f.read()
    conn = get_pool()
    cursor = conn.cursor()
    cursor.execute(schema)
    conn.commit()
    cursor.close()
    print("[DriftWatch] Database initialized.")
