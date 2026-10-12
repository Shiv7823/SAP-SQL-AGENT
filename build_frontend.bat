@echo off
echo Building React frontend...
cd /d "Z:\Personal_Data\projects\SQL\sap-sql-agent-with-api-key\lovable-frontend"
call "C:\Users\Shivprasad.Vanshete\.bun\bin\bun.exe" run build
if %ERRORLEVEL% NEQ 0 (
    echo Build failed!
    exit /b %ERRORLEVEL%
)

echo Generating dist and copying to backend...
cd /d "Z:\Personal_Data\projects\SQL\sap-sql-agent-with-api-key"
venv\Scripts\python.exe -c "import subprocess, time, httpx, shutil; from pathlib import Path; bun = r'C:\Users\Shivprasad.Vanshete\.bun\bin\bun.exe'; srv = r'Z:\Personal_Data\projects\SQL\sap-sql-agent-with-api-key\lovable-frontend\.output\server\index.mjs'; dist = Path(r'Z:\Personal_Data\projects\SQL\sap-sql-agent-with-api-key\lovable-frontend\dist'); pub = Path(r'Z:\Personal_Data\projects\SQL\sap-sql-agent-with-api-key\lovable-frontend\.output\public'); react_build = Path(r'Z:\Personal_Data\projects\SQL\sap-sql-agent-with-api-key\frontend_react'); p = subprocess.Popen([bun, srv]); time.sleep(2); r = httpx.get('http://localhost:3000', timeout=10); p.kill(); shutil.rmtree(dist, ignore_errors=True); dist.mkdir(parents=True, exist_ok=True); (dist / 'index.html').write_text(r.text, encoding='utf-8'); [shutil.copytree(i, dist / i.name, dirs_exist_ok=True) if i.is_dir() else shutil.copy2(i, dist / i.name) for i in pub.iterdir() if i.name != 'index.html']; shutil.rmtree(react_build, ignore_errors=True); shutil.copytree(dist, react_build); print('Successfully copied to frontend_react!')"

echo Done. Restart FastAPI to serve updated frontend.
