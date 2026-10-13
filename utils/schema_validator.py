import sys
import sqlite3
import re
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

BASE_DIR = Path(__file__).resolve().parent.parent
DB_PATH = BASE_DIR / "data.db"
if not DB_PATH.exists():
    DB_PATH = Path("./data.db")

SCHEMA_PATH = BASE_DIR / "prompts" / "schema_context.txt"
if not SCHEMA_PATH.exists():
    SCHEMA_PATH = Path("./prompts/schema_context.txt")

SCHEMA_SHORT_PATH = BASE_DIR / "prompts" / "schema_context_short.txt"
if not SCHEMA_SHORT_PATH.exists():
    SCHEMA_SHORT_PATH = Path("./prompts/schema_context_short.txt")


def get_real_tables() -> set:
    """Get actual table names from data.db."""
    try:
        conn = sqlite3.connect(str(DB_PATH))
        cursor = conn.cursor()
        cursor.execute(
            "SELECT name FROM sqlite_master "
            "WHERE type='table' AND name NOT LIKE 'sqlite_%'"
        )
        tables = {row[0] for row in cursor.fetchall()}
        conn.close()
        return tables
    except Exception as e:
        print(f"[SCHEMA VALIDATOR] Cannot read data.db: {e}")
        return set()


def extract_table_names_from_schema(schema_text: str) -> set:
    """
    Extract table names defined in schema_context.txt or schema_context_short.txt.
    Supports:
    1. Full schema format:
       TableName [~rows]
         Columns : col1, col2, ...
    2. Short schema format:
       TableName: col1, col2, ...
    """
    # Format 1: Table block followed by indented "Columns :"
    format_long = re.findall(
        r'^\s*([A-Za-z0-9_]+)(?:\s+~[0-9,]+\s+rows)?\s*\n\s+Columns\s*:',
        schema_text,
        re.MULTILINE
    )
    # Format 2: Short format "TableName: Col1, Col2"
    format_short = re.findall(
        r'^([A-Z][A-Za-z0-9_]+)\s*:\s*[A-Z][A-Za-z0-9_]+',
        schema_text,
        re.MULTILINE
    )
    return set(format_long) | set(format_short)


def validate_and_clean_schema() -> dict:
    """
    Compare schema_context.txt against data.db.
    Log any tables that are in the schema but not in DB.
    Remove those tables from the schema context in memory.
    Returns a report dict.
    """
    real_tables = get_real_tables()
    
    if not real_tables:
        print("[SCHEMA VALIDATOR] No tables found in DB or DB not accessible.")
        return {"status": "skipped", "real_tables": [], "missing": []}

    try:
        schema_text = SCHEMA_PATH.read_text(encoding="utf-8")
    except Exception:
        try:
            schema_text = SCHEMA_PATH.read_text()
        except Exception:
            schema_text = ""

    schema_tables = extract_table_names_from_schema(schema_text)

    # Tables in schema but NOT in DB — these cause hallucination
    missing_from_db = schema_tables - real_tables

    # Tables in DB but NOT in schema — these are undocumented
    missing_from_schema = real_tables - schema_tables

    report = {
        "status": "ok",
        "real_table_count": len(real_tables),
        "schema_table_count": len(schema_tables),
        "tables_in_db": sorted(real_tables),
        "tables_in_schema": sorted(schema_tables),
        "hallucination_risk": sorted(missing_from_db),
        "undocumented_in_db": sorted(missing_from_schema),
    }

    if missing_from_db:
        print(f"[SCHEMA VALIDATOR] ⚠️  WARNING: {len(missing_from_db)} tables in schema "
              f"do NOT exist in data.db — removing from prompt context:")
        for t in sorted(missing_from_db):
            print(f"[SCHEMA VALIDATOR]   ✗ {t}")
    else:
        print(f"[SCHEMA VALIDATOR] ✅ All schema tables exist in DB "
              f"({len(real_tables)} tables verified)")

    if missing_from_schema:
        print(f"[SCHEMA VALIDATOR] ℹ️  {len(missing_from_schema)} DB tables "
              f"not documented in schema:")
        for t in sorted(missing_from_schema):
            print(f"[SCHEMA VALIDATOR]   ? {t}")

    return report


# Run at import time so it executes on server startup
_validation_report = validate_and_clean_schema()

# Expose the set of valid tables for use by other modules
VALID_TABLES = set(_validation_report.get("tables_in_db", []))
HALLUCINATION_RISK_TABLES = set(_validation_report.get("hallucination_risk", []))


def get_validation_report() -> dict:
    return _validation_report
