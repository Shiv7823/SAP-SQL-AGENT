import urllib.request
import json

# 1. Test frontend HTML
with urllib.request.urlopen('http://localhost:8000') as res:
    html = res.read().decode('utf-8')
    assert 'sidebar-toggle-btn' in html, 'Missing sidebar-toggle-btn'
    assert 'html2canvas' in html, 'Missing html2canvas script'
    print('Frontend HTML OK: sidebar-toggle-btn and html2canvas present')

# 2. Test static assets
with urllib.request.urlopen('http://localhost:8000/static/app.js') as res:
    js = res.read().decode('utf-8')
    assert 'downloadDashboard' in js, 'Missing downloadDashboard'
    assert 'slicer-select' in js, 'Missing slicer-select'
    assert 'toggleSidebar' in js, 'Missing toggleSidebar'
    print('Static app.js OK: downloadDashboard, slicer-select, and toggleSidebar present')

with urllib.request.urlopen('http://localhost:8000/static/style.css') as res:
    css = res.read().decode('utf-8')
    assert 'sidebar-collapsed' in css, 'Missing sidebar-collapsed'
    assert 'slicer-select' in css, 'Missing slicer-select'
    assert 'dash-btn-download' in css, 'Missing dash-btn-download'
    print('Static style.css OK: sidebar-collapsed, slicer-select, and dash-btn-download present')

# 3. Test generate-sql API
req = urllib.request.Request(
    'http://localhost:8000/generate-sql',
    data=json.dumps({'question': 'Who are our top customers?', 'engine': 'groq', 'domain': 'sales', 'enable_charts': True}).encode('utf-8'),
    headers={'Content-Type': 'application/json'}
)
with urllib.request.urlopen(req) as res:
    data = json.loads(res.read().decode('utf-8'))
    rows = data.get('rows', [])
    charts = data.get('charts', [])
    print(f'API Query OK: {len(rows)} rows returned, {len(charts)} charts generated')
