import urllib.request
import json

req = urllib.request.Request(
    'http://localhost:8000/answer',
    data=json.dumps({
        'question': 'Who are our top customers?',
        'engine': 'groq',
        'domain': 'sales',
        'include_charts': True
    }).encode('utf-8'),
    headers={'Content-Type': 'application/json'}
)
with urllib.request.urlopen(req) as res:
    data = json.loads(res.read().decode('utf-8'))
    rows = data.get('rows', [])
    charts = data.get('charts', [])
    metrics = data.get('metrics', [])
    print(f'Rows: {len(rows)}')
    print(f'Metrics: {len(metrics)}')
    print(f'Charts: {len(charts)}')
    for i, c in enumerate(charts):
        print(f'  Chart {i}: type={c.get("type")}')
