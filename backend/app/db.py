import re
import threading
from pathlib import Path

import duckdb
import pandas as pd

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
DATA_DIR.mkdir(exist_ok=True)
DB_PATH = DATA_DIR / "warehouse.duckdb"

_conn = duckdb.connect(str(DB_PATH))
_lock = threading.RLock()

_TABLE_NAME_RE = re.compile(r"[^a-zA-Z0-9_]")

_FORBIDDEN_KEYWORDS = (
    "insert", "update", "delete", "drop", "alter", "create", "attach",
    "detach", "copy", "pragma", "export", "import", "call", "vacuum",
    "load", "install", "grant", "revoke", "set", "reset", "truncate",
)


def table_name_from_filename(filename: str) -> str:
    stem = Path(filename).stem
    name = _TABLE_NAME_RE.sub("_", stem).strip("_").lower()
    if not name or not name[0].isalpha():
        name = f"t_{name}"
    return name


def load_dataframe(table_name: str, df: pd.DataFrame) -> None:
    with _lock:
        _conn.register("_incoming_df", df)
        _conn.execute(
            f'CREATE OR REPLACE TABLE "{table_name}" AS SELECT * FROM _incoming_df'
        )
        _conn.unregister("_incoming_df")


def list_tables() -> list[str]:
    with _lock:
        rows = _conn.execute(
            "SELECT table_name FROM information_schema.tables "
            "WHERE table_schema = 'main' ORDER BY table_name"
        ).fetchall()
    return [r[0] for r in rows]


def get_schema() -> dict:
    with _lock:
        tables = list_tables()
        schema = {}
        for t in tables:
            cols = _conn.execute(
                "SELECT column_name, data_type FROM information_schema.columns "
                "WHERE table_schema = 'main' AND table_name = ? ORDER BY ordinal_position",
                [t],
            ).fetchall()
            row_count = _conn.execute(f'SELECT COUNT(*) FROM "{t}"').fetchone()[0]
            schema[t] = {
                "columns": [{"name": c[0], "type": c[1]} for c in cols],
                "row_count": row_count,
            }
    return schema


class UnsafeQueryError(ValueError):
    pass


def validate_readonly_select(sql: str) -> str:
    stripped = sql.strip().rstrip(";").strip()
    if not stripped:
        raise UnsafeQueryError("Query is empty.")
    if ";" in stripped:
        raise UnsafeQueryError("Only a single statement is allowed.")
    lowered = stripped.lower()
    if not (lowered.startswith("select") or lowered.startswith("with")):
        raise UnsafeQueryError("Only read-only SELECT queries are allowed.")
    for kw in _FORBIDDEN_KEYWORDS:
        if re.search(rf"\b{kw}\b", lowered):
            raise UnsafeQueryError(f"Query contains a forbidden keyword: {kw}")
    return stripped


def run_query(sql: str) -> tuple[list[str], list[list]]:
    safe_sql = validate_readonly_select(sql)
    with _lock:
        result = _conn.execute(safe_sql)
        columns = [d[0] for d in result.description]
        rows = result.fetchall()
    return columns, [list(r) for r in rows]
