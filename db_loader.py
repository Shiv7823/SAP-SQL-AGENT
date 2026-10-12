import os
import sqlite3
import pandas as pd
from pathlib import Path

# Paths configuration
BASE_DIR = Path(__file__).resolve().parent
WORKSPACE_DIR = BASE_DIR.parent
CSV_DIR = WORKSPACE_DIR / "Database CSVs"
DB_PATH = BASE_DIR / "data.db"

def load_csvs_to_sqlite():
    if not CSV_DIR.exists():
        raise FileNotFoundError(f"CSV directory not found at: {CSV_DIR}")

    csv_files = sorted(list(CSV_DIR.glob("*.csv")))
    if not csv_files:
        raise FileNotFoundError(f"No CSV files found in: {CSV_DIR}")

    print(f"Connecting to database: {DB_PATH}")
    if DB_PATH.exists():
        try:
            DB_PATH.unlink()
        except Exception:
            pass

    conn = sqlite3.connect(DB_PATH)
    # Optimizations for speed and minimal disk temp footprint
    conn.execute("PRAGMA synchronous = OFF;")
    conn.execute("PRAGMA journal_mode = MEMORY;")
    conn.execute("PRAGMA temp_store = MEMORY;")

    summary_records = []
    total_rows = 0

    print(f"Loading {len(csv_files)} CSV files into SQLite...")
    for idx, csv_file in enumerate(csv_files, 1):
        table_name = csv_file.stem
        try:
            df = pd.read_csv(csv_file, low_memory=False)
            df.to_sql(table_name, conn, if_exists="replace", index=False, chunksize=10000)
            conn.commit()
            
            # Verify actual count from SQLite
            cursor = conn.cursor()
            cursor.execute(f'SELECT COUNT(*) FROM "{table_name}"')
            row_count = cursor.fetchone()[0]
            
            summary_records.append((table_name, row_count))
            total_rows += row_count
            print(f"[{idx:02d}/{len(csv_files):02d}] Loaded table '{table_name}': {row_count:,} rows")
        except Exception as e:
            print(f"Error loading {csv_file.name}: {e}")
            conn.close()
            raise e

    conn.close()

    # Print summary table
    print("\n" + "=" * 60)
    print(f"{'#':<4} | {'Table Name':<35} | {'Row Count':>12}")
    print("-" * 60)
    for i, (table, count) in enumerate(summary_records, 1):
        print(f"{i:<4} | {table:<35} | {count:>12,}")
    print("=" * 60)
    print(f"Total Tables Loaded: {len(summary_records)}")
    print(f"Total Rows Loaded  : {total_rows:,}")
    print("=" * 60 + "\n")

if __name__ == "__main__":
    load_csvs_to_sqlite()
