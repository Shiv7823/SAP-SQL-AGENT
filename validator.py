import sqlite3
from pathlib import Path
import sqlglot
from sqlglot import exp

BASE_DIR = Path(__file__).resolve().parent

_SCHEMA_CACHE = {}


def get_real_schema(db_path: str = "data.db") -> dict:
    path = Path(db_path)
    if not path.is_absolute():
        path = BASE_DIR / db_path
    path_key = str(path.resolve())
    if path_key in _SCHEMA_CACHE:
        return _SCHEMA_CACHE[path_key]

    if not path.exists():
        return {}

    conn = sqlite3.connect(path)
    cursor = conn.cursor()
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
    tables = [row[0] for row in cursor.fetchall()]

    schema = {}
    for table_name in tables:
        cursor.execute(f'PRAGMA table_info("{table_name}")')
        cols = {col[1].lower(): col[1] for col in cursor.fetchall()}
        schema[table_name.lower()] = {
            "canonical_name": table_name,
            "columns": cols
        }
    conn.close()
    _SCHEMA_CACHE[path_key] = schema
    return schema


def get_real_tables(db_path: str = "data.db") -> set:
    schema = get_real_schema(db_path)
    return set(schema.keys())


def validate_sql(sql: str, db_path: str = "data.db", allowed_tables: list = None) -> dict:
    if not sql or sql.strip() == "CANNOT_GENERATE":
        return {"valid": False, "reason": "LLM could not generate SQL for this question", "sql": sql}

    if sql.strip() == "ERROR":
        return {"valid": False, "reason": "LLM API call failed", "sql": sql}

    # 3. Use sqlglot to parse the SQL
    try:
        parsed = sqlglot.parse(sql, read="sqlite")
        if not parsed or not parsed[0]:
            return {"valid": False, "reason": "SQL syntax error: Empty or invalid expression", "sql": sql}
        expression = parsed[0]
    except Exception as e:
        return {"valid": False, "reason": f"SQL syntax error: {str(e)}", "sql": sql}

    # 4. Check statement type. Must be SELECT or UNION (read-only query).
    if not isinstance(expression, (exp.Select, exp.Union)):
        return {"valid": False, "reason": "Only SELECT statements are allowed", "sql": sql}

    if any(expression.find_all(exp.Insert, exp.Update, exp.Delete, exp.Drop, exp.Alter)):
        return {"valid": False, "reason": "Modifying statements are not allowed", "sql": sql}

    # 5. Extract all table names from parsed AST
    real_schema = get_real_schema(db_path)
    if not real_schema:
        return {"valid": False, "reason": "Database schema could not be loaded", "sql": sql}

    used_tables = [table.name for table in expression.find_all(exp.Table)]
    unknown_tables = []
    for t in used_tables:
        if t.lower() not in real_schema:
            unknown_tables.append(t)

    if unknown_tables:
        return {"valid": False, "reason": f"Unknown table(s): {', '.join(unknown_tables)}", "sql": sql}

    # Domain restriction check
    if allowed_tables:
        allowed_set = {tbl.lower() for tbl in allowed_tables}
        disallowed = [t for t in used_tables if t.lower() not in allowed_set]
        if disallowed:
            return {
                "valid": False,
                "reason": f"Table(s) '{', '.join(disallowed)}' are outside the selected domain scope",
                "sql": sql
            }

    # Build alias and table map: alias / table (lowercase) -> canonical table name
    table_alias_map = {}
    used_table_names = []
    for tbl in expression.find_all(exp.Table):
        t_lower = tbl.name.lower()
        if t_lower in real_schema:
            canonical_name = real_schema[t_lower]["canonical_name"]
            used_table_names.append(canonical_name)
            table_alias_map[t_lower] = canonical_name
            if tbl.alias:
                table_alias_map[tbl.alias.lower()] = canonical_name

    # Collect column aliases created in SELECT (e.g. SUM(...) AS TotalNetValue)
    defined_aliases = {alias.alias.lower() for alias in expression.find_all(exp.Alias)}

    # Check each column referenced in AST against table schema
    for col in expression.find_all(exp.Column):
        col_name = col.name
        if not col_name or col_name == "*":
            continue

        col_table = col.table  # alias or table name if qualified

        if col_table:
            # Case A: column is qualified (e.g. poh.InvoiceDate)
            tbl_ref = col_table.lower()
            if tbl_ref in table_alias_map:
                tbl_canonical = table_alias_map[tbl_ref]
                table_cols = real_schema[tbl_canonical.lower()]["columns"]
                if col_name.lower() not in table_cols:
                    return {
                        "valid": False,
                        "reason": f"Column {col_name} does not exist in table {tbl_canonical}",
                        "sql": sql
                    }
        else:
            # Case B: unqualified column
            if col_name.lower() in defined_aliases:
                continue

            unique_tables = list(dict.fromkeys(used_table_names))
            if len(unique_tables) == 1:
                tbl_canonical = unique_tables[0]
                table_cols = real_schema[tbl_canonical.lower()]["columns"]
                if col_name.lower() not in table_cols:
                    return {
                        "valid": False,
                        "reason": f"Column {col_name} does not exist in table {tbl_canonical}",
                        "sql": sql
                    }
            elif len(unique_tables) > 1:
                exists_in_any = any(
                    col_name.lower() in real_schema[t.lower()]["columns"]
                    for t in unique_tables
                )
                if not exists_in_any:
                    return {
                        "valid": False,
                        "reason": f"Column {col_name} does not exist in tables {', '.join(unique_tables)}",
                        "sql": sql
                    }

    # 6. All checks pass
    return {"valid": True, "reason": "OK", "sql": sql}


if __name__ == "__main__":
    t1 = validate_sql("SELECT * FROM SalesOrderHeader LIMIT 5")
    t2 = validate_sql("SELECT poh.InvoiceDate FROM PurchaseOrderHeader poh")
    t3 = validate_sql("DROP TABLE SalesOrderHeader")
    print("Test 1:", t1)
    print("Test 2 (hallucinated col):", t2)
    print("Test 3:", t3)
