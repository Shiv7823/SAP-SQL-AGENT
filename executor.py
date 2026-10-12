import os
import sys
import re
import sqlite3
import time
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
if hasattr(sys.stderr, "reconfigure"):
    try:
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

DB_PATH = Path(__file__).resolve().parent / "data.db"

def execute_sql(sql: str, db_path: str = None) -> dict:
    t_start = time.perf_counter()
    target_db = DB_PATH
    if db_path:
        target_db = Path(db_path) if os.path.isabs(db_path) else Path(__file__).resolve().parent / db_path

    # Double check that query is SELECT only
    tokens = sql.strip().split()
    if not tokens or tokens[0].upper() != "SELECT":
        total_ms = (time.perf_counter() - t_start) * 1000
        print(f"[TIMER] ■ executor FAILED: {total_ms:.0f}ms | error: Only SELECT queries are allowed")
        return {
            "rows": [],
            "columns": [],
            "row_count": 0,
            "success": False,
            "execution_success": False,
            "error": "Only SELECT queries are allowed for execution.",
            "timing_ms": {
                "executor_total_ms": round(total_ms, 2)
            }
        }

    # Ensure LIMIT 500 if not present
    clean_sql = sql.strip().rstrip(";").strip()
    if not re.search(r"\bLIMIT\b", clean_sql, re.IGNORECASE):
        clean_sql += " LIMIT 500"

    try:
        conn = sqlite3.connect(str(target_db))
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()

        t_query_start = time.perf_counter()
        cursor.execute(clean_sql)
        rows = cursor.fetchall()
        t_query_end = time.perf_counter()

        conn.close()

        result_rows = [dict(row) for row in rows]
        columns = list(result_rows[0].keys()) if result_rows else []

        total_ms = (time.perf_counter() - t_start) * 1000
        query_ms = (t_query_end - t_query_start) * 1000

        print(f"[TIMER] ■ DB connect+execute: {query_ms:.0f}ms | rows returned: {len(result_rows)}")
        print(f"[TIMER] ■ executor total:     {total_ms:.0f}ms")

        return {
            "rows": result_rows,
            "columns": columns,
            "row_count": len(result_rows),
            "success": True,
            "execution_success": True,
            "timing_ms": {
                "db_query_ms": round(query_ms, 2),
                "executor_total_ms": round(total_ms, 2)
            }
        }

    except Exception as e:
        total_ms = (time.perf_counter() - t_start) * 1000
        print(f"[TIMER] ■ executor FAILED: {total_ms:.0f}ms | error: {e}")
        return {
            "rows": [],
            "columns": [],
            "row_count": 0,
            "success": False,
            "execution_success": False,
            "error": str(e),
            "timing_ms": {
                "executor_total_ms": round(total_ms, 2)
            }
        }

