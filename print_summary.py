import sqlite3

conn = sqlite3.connect("data.db")
cur = conn.cursor()
tables = sorted([r[0] for r in cur.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()])

print("=" * 65)
print(f"{'#':<4} | {'Table Name':<38} | {'Row Count':>12}")
print("-" * 65)
total_rows = 0
for idx, t in enumerate(tables, 1):
    cnt = cur.execute(f'SELECT COUNT(*) FROM "{t}"').fetchone()[0]
    total_rows += cnt
    print(f"{idx:<4} | {t:<38} | {cnt:>12,}")
print("=" * 65)
print(f"Total Tables Loaded : {len(tables)}")
print(f"Total Rows Loaded   : {total_rows:,}")
print("=" * 65)
