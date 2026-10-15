import os
import sys
import time
from typing import Optional, List, Dict, Any
from pathlib import Path
from dotenv import load_dotenv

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

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from agent import generate_sql, call_llm
from validator import validate_sql
from executor import execute_sql
from narrator import narrate
from visualizer import generate_charts, extract_metrics

from contextlib import asynccontextmanager

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIR = BASE_DIR / "frontend"

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    from utils.schema_validator import (
        get_validation_report, HALLUCINATION_RISK_TABLES
    )
    report = get_validation_report()
    if report.get("hallucination_risk"):
        print(f"\n{'='*50}")
        print("⚠️  SCHEMA MISMATCH DETECTED")
        print(f"These tables are in schema but NOT in DB:")
        for t in report["hallucination_risk"]:
            print(f"  ✗ {t}")
        print("They have been excluded from LLM prompts.")
        print(f"{'='*50}\n")
    yield  # Server runs
    # Shutdown (nothing needed)

app = FastAPI(title="SAP SQL Agent API", lifespan=lifespan)

# Enable CORS for React dev server and all origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "*"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class QuestionRequest(BaseModel):
    question: str
    engine: Optional[str] = "groq"
    domain: Optional[str] = "all"

class SQLResponse(BaseModel):
    question: str
    normalised_question: Optional[str] = ""
    sql: str
    valid: bool
    reason: Optional[str] = ""
    validation_reason: Optional[str] = ""
    rows: Optional[list] = []
    columns: Optional[list] = []
    row_count: Optional[int] = 0
    answer: Optional[str] = ""
    execution_success: Optional[bool] = False
    timing_ms: Optional[dict] = None
    domain: Optional[str] = "all"
    domain_label: Optional[str] = "All Domains"
    is_why_question: Optional[bool] = False
    sql_question: Optional[str] = ""

class ExecuteRequest(BaseModel):
    question: str
    sql: str

class FullAnswerRequest(BaseModel):
    question: str
    engine: Optional[str] = "groq"  # groq | ollama | compare
    domain: Optional[str] = "all"
    include_charts: Optional[bool] = True
    allow_ai_summary: Optional[bool] = False  # Privacy First by default (Zero exposure)

class FullAnswerResponse(BaseModel):
    question: str
    sql: str
    valid: bool
    validation_reason: str
    rows: list
    row_count: int
    columns: list
    answer: str
    execution_success: bool
    time_sql_generation: float = 0.0
    time_sql_execution: float = 0.0
    time_nl_answer: float = 0.0
    time_total: float = 0.0
    # New visualization fields
    metrics: list = []          # key metrics bar data
    charts: list = []           # list of Plotly HTML strings (up to 2)
    ai_summary_exposed: bool = False  # True if data was sent to cloud LLM
    timing_ms: Optional[dict] = None


@app.get("/health")
def health():
    return {
        "status": "ok",
        "model": os.getenv("GROQ_MODEL", os.getenv("OLLAMA_MODEL", "Qwen2.5-Coder-7B")),
        "db": "data.db",
        "endpoints": ["/generate-sql", "/execute", "/answer", "/timing/summary", "/domains"]
    }


@app.get("/domains")
@app.get("/api/domains")
def get_domains():
    from prompts.domains import get_domain_list
    return {"domains": get_domain_list()}


@app.get("/schema/validation")
@app.get("/api/schema/validation")
def schema_validation():
    from utils.schema_validator import get_validation_report
    return get_validation_report()


@app.post("/generate-sql", response_model=SQLResponse)
@app.post("/query/generate-sql", response_model=SQLResponse)
def handle_generate_sql(request: QuestionRequest):
    t_api_start = time.perf_counter()
    print(f"\n[TIMER] ═══ NEW REQUEST ═══")
    print(f"[TIMER] Question: {request.question[:80]}")
    
    try:
        # Step A: SQL generation (includes LLM)
        t_gen_start = time.perf_counter()
        agent_result = generate_sql(
            request.question,
            engine=request.engine or "groq",
            domain=request.domain or "all"
        )
        gen_ms = (time.perf_counter() - t_gen_start) * 1000
        print(f"[TIMER] ■ generate_sql() total: {gen_ms:.0f}ms")

        generated_sql = agent_result.get("sql", "")
        norm_question = agent_result.get("normalised_question", "")

        # Step B: SQL validation
        t_val_start = time.perf_counter()
        from prompts.domains import get_domain_tables
        domain_tables = get_domain_tables(request.domain or "all")
        val_result = validate_sql(generated_sql, allowed_tables=domain_tables)
        val_ms = (time.perf_counter() - t_val_start) * 1000
        print(f"[TIMER] ■ validate_sql() total: {val_ms:.0f}ms")

        # Step C: SQL execution (only if valid)
        exec_result = {"rows": [], "columns": [], "row_count": 0,
                       "execution_success": False}
        exec_ms = 0
        if val_result.get("valid") and generated_sql not in ("ERROR", "CANNOT_GENERATE"):
            t_exec_start = time.perf_counter()
            exec_result = execute_sql(generated_sql)
            exec_ms = (time.perf_counter() - t_exec_start) * 1000
            print(f"[TIMER] ■ execute_sql() total: {exec_ms:.0f}ms")

        # Step D: narration
        t_narr_start = time.perf_counter()
        if not val_result.get("valid"):
            narr_ms = 0
            if generated_sql == "CANNOT_GENERATE":
                answer_str = "I cannot answer this question with the available database schema."
            else:
                answer_str = f"Query validation failed: {val_result.get('reason', 'Invalid query')}"
        elif not exec_result.get("execution_success"):
            narr_ms = 0
            answer_str = f"Query execution failed: {exec_result.get('error', 'Execution error')}"
        else:
            raw_answer = narrate(
                question=request.question,
                rows=exec_result.get("rows", []),
                sql=generated_sql
            )
            narr_ms = (time.perf_counter() - t_narr_start) * 1000
            print(f"[TIMER] ■ narrate() total: {narr_ms:.0f}ms")
            answer_str = raw_answer.get("answer", str(raw_answer)) if isinstance(raw_answer, dict) else str(raw_answer)

        # Total
        total_ms = (time.perf_counter() - t_api_start) * 1000
        print(f"[TIMER] ═══ TOTAL API TIME: {total_ms:.0f}ms ═══\n")

        from prompts.domains import get_domain_label
        return SQLResponse(
            question=request.question,
            normalised_question=norm_question,
            sql=generated_sql,
            valid=val_result.get("valid", False),
            reason=val_result.get("reason", ""),
            validation_reason=val_result.get("reason", ""),
            rows=exec_result.get("rows", []),
            columns=exec_result.get("columns", []),
            row_count=exec_result.get("row_count", 0),
            answer=answer_str,
            execution_success=exec_result.get("execution_success", False),
            timing_ms={
                "generate_sql_ms": round(gen_ms, 2),
                "validate_sql_ms": round(val_ms, 2),
                "execute_sql_ms": round(exec_ms, 2),
                "narrate_ms": round(narr_ms, 2),
                "total_api_ms": round(total_ms, 2)
            },
            domain=request.domain or "all",
            domain_label=get_domain_label(request.domain or "all"),
            is_why_question=agent_result.get("is_why_question", False),
            sql_question=agent_result.get("sql_question", request.question)
        )

    except Exception as e:
        total_ms = (time.perf_counter() - t_api_start) * 1000
        print(f"[TIMER] ═══ FAILED after {total_ms:.0f}ms: {e} ═══\n")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/execute")
def execute_query(req: ExecuteRequest):
    validation = validate_sql(req.sql)
    if not validation["valid"]:
        raise HTTPException(status_code=400, detail=validation["reason"])
    result = execute_sql(req.sql)
    return result


@app.post("/answer")
def full_answer(req: FullAnswerRequest):
    import time
    t0 = time.time()

    # Step 1: Generate SQL
    t1 = time.time()
    gen = generate_sql(req.question, engine=getattr(req, "engine", "groq"), domain=getattr(req, "domain", "all"))
    time_sql_gen = round(time.time() - t1, 2)
    sql = gen.get("sql", "ERROR")

    if sql in ("ERROR", "CANNOT_GENERATE"):
        return FullAnswerResponse(
            question=req.question, sql=sql, valid=False,
            validation_reason=gen.get("error", "Could not generate SQL"),
            rows=[], row_count=0, columns=[],
            answer="I could not understand this question. Please try rephrasing.",
            execution_success=False,
            metrics=[], charts=[], ai_summary_exposed=False,
            time_sql_generation=time_sql_gen,
            time_total=round(time.time() - t0, 2)
        )

    # Step 2: Validate
    val = validate_sql(sql)
    if not val["valid"]:
        return FullAnswerResponse(
            question=req.question, sql=sql, valid=False,
            validation_reason=val["reason"],
            rows=[], row_count=0, columns=[],
            answer="The generated SQL could not be validated. Please try rephrasing.",
            execution_success=False,
            metrics=[], charts=[], ai_summary_exposed=False,
            time_sql_generation=time_sql_gen,
            time_total=round(time.time() - t0, 2)
        )

    # Step 3: Execute SQL
    t2 = time.time()
    exe = execute_sql(sql)
    time_exec = round(time.time() - t2, 2)

    if not exe["success"]:
        return FullAnswerResponse(
            question=req.question, sql=sql, valid=True,
            validation_reason="OK",
            rows=[], row_count=0, columns=[],
            answer="The query ran but encountered a database error.",
            execution_success=False,
            metrics=[], charts=[], ai_summary_exposed=False,
            time_sql_generation=time_sql_gen,
            time_sql_execution=time_exec,
            time_total=round(time.time() - t0, 2)
        )

    rows    = exe["rows"]
    columns = exe["columns"]

    include_charts = getattr(req, "include_charts", True)
    allow_ai_summary = getattr(req, "allow_ai_summary", False)

    # Step 4: Generate metrics and charts (pure Python, NO external AI)
    metrics = extract_metrics(rows, columns) if (include_charts or rows) else []
    charts  = generate_charts(rows, columns, req.question) if include_charts else []

    # Step 5: AI narration (ONLY IF USER EXPLICITLY PERMITS DATA EXPOSURE)
    answer_text = ""
    ai_exposed = False
    time_narr = 0.0

    if not allow_ai_summary:
        # 100% Zero Data Exposure! No data sent to any LLM!
        ai_exposed = False
        time_narr = 0.0
        if rows:
            answer_text = f"Query executed successfully returning {len(rows)} record{'s' if len(rows) != 1 else ''}. Data kept 100% on-premise with zero exposure to external AI."
        else:
            answer_text = "No matching records found in the database."
    else:
        # User explicitly permitted AI summary
        t3 = time.time()
        narr = narrate(req.question, rows, columns)
        time_narr = round(time.time() - t3, 2)
        answer_text = narr.get("answer", str(narr)) if isinstance(narr, dict) else str(narr)
        engine = getattr(req, "engine", "groq") or "groq"
        ai_exposed = (engine == "groq")

    return FullAnswerResponse(
        question=req.question,
        sql=sql,
        valid=True,
        validation_reason="OK",
        rows=rows,
        row_count=exe["row_count"],
        columns=columns,
        answer=answer_text,
        execution_success=True,
        metrics=metrics,
        charts=charts,
        ai_summary_exposed=ai_exposed,
        time_sql_generation=time_sql_gen,
        time_sql_execution=time_exec,
        time_nl_answer=time_narr,
        time_total=round(time.time() - t0, 2)
    )


@app.get("/timing/summary")
def timing_summary():
    """
    Returns timing stats from all recent requests.
    Shows average, min, max per step.
    """
    import json
    from pathlib import Path
    
    log_dir = Path("./timing_logs")
    if not log_dir.exists():
        return {"message": "No timing logs yet. Run some queries first."}
    
    logs = []
    for f in sorted(log_dir.glob("*.json"))[-20:]:  # last 20 requests
        try:
            logs.append(json.loads(f.read_text()))
        except Exception:
            pass
    
    if not logs:
        return {"message": "No timing logs found."}
    
    # Aggregate per step
    step_times = {}
    for log in logs:
        for step in log.get("steps", []):
            name = step["step"]
            ms = step["duration_ms"]
            if name not in step_times:
                step_times[name] = []
            step_times[name].append(ms)
    
    summary = {}
    for step, times in step_times.items():
        summary[step] = {
            "avg_ms": round(sum(times) / len(times), 1),
            "min_ms": round(min(times), 1),
            "max_ms": round(max(times), 1),
            "samples": len(times)
        }
    
    total_times = [log["total_pipeline_ms"] for log in logs]
    
    return {
        "requests_analysed": len(logs),
        "total_pipeline": {
            "avg_ms": round(sum(total_times) / len(total_times), 1),
            "min_ms": round(min(total_times), 1),
            "max_ms": round(max(total_times), 1),
        },
        "per_step": summary,
        "slowest_steps": sorted(
            summary.items(),
            key=lambda x: x[1]["avg_ms"],
            reverse=True
        )[:5]
    }

@app.get("/timing/latest")
def timing_latest():
    from pathlib import Path
    import json
    log_dir = Path("./timing_logs")
    if not log_dir.exists():
        return {}
    files = sorted(log_dir.glob("*.json"))
    if not files:
        return {}
    try:
        return json.loads(files[-1].read_text(encoding="utf-8"))
    except:
        try:
            return json.loads(files[-1].read_text())
        except:
            return {}


# Mount static assets for web frontend
FRONTEND_DIR = os.path.join(os.path.dirname(__file__), "frontend")

# Serve frontend static assets (CSS, JS)
if os.path.exists(os.path.join(FRONTEND_DIR, "static")):
    app.mount("/static", StaticFiles(directory=os.path.join(FRONTEND_DIR, "static")), name="static_app")
elif os.path.exists(FRONTEND_DIR):
    app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static_app")

# Root endpoint: serve frontend index.html
@app.get("/")
def serve_root():
    index_file = os.path.join(FRONTEND_DIR, "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)
    return {"error": "Frontend not found in frontend/ directory."}

# Catch-all: serve static file if it exists, otherwise serve index.html for any non-API route
@app.get("/{full_path:path}")
async def serve_frontend(full_path: str):
    # Don't intercept API routes
    api_routes = ["answer", "generate-sql", "execute", "health", "docs", "openapi.json", "timing", "query", "domains", "api", "schema"]
    if full_path.split("/")[0] in api_routes:
        from fastapi import HTTPException
        raise HTTPException(status_code=404)
    file_path = os.path.join(FRONTEND_DIR, full_path)
    if os.path.isfile(file_path):
        return FileResponse(file_path)
    index_file = os.path.join(FRONTEND_DIR, "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)
    return {"error": "Frontend not found in frontend/ directory."}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("api:app", host="0.0.0.0", port=8000, reload=True)
