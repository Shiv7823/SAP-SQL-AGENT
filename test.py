import time
from agent import generate_sql

questions = [
    "show all plants and their cities",
    "how many sales orders were created in 2025?",
    "show purchase orders with vendor names",
]

for q in questions:
    start = time.time()
    result = generate_sql(q)
    elapsed = round(time.time() - start, 2)
    print(f"Q: {q}")
    print(f"SQL: {result.get('sql', 'ERROR')}")
    print(f"Time: {elapsed}s")
    print()