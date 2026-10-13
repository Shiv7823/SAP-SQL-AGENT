from utils.schema_validator import VALID_TABLES
from validator import validate_sql

class DynamicSQLValidator:
    def __init__(self, allowed_tables=None):
        if allowed_tables:
            allowed_set = {t.lower() for t in allowed_tables}
            self.allowed_tables = (allowed_set & {t.lower() for t in VALID_TABLES}) if VALID_TABLES else allowed_set
        else:
            self.allowed_tables = {t.lower() for t in VALID_TABLES}

    def validate(self, sql: str, db_path: str = "data.db") -> dict:
        return validate_sql(sql, db_path=db_path, allowed_tables=list(self.allowed_tables))
