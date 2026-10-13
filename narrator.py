import os
import sys
import time
from pathlib import Path
import httpx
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

try:
    import truststore
    truststore.inject_into_ssl()
except Exception:
    pass

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL   = os.getenv("GROQ_MODEL", "qwen/qwen3.8-27b")
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://10.1.200.25:11434")
OLLAMA_MODEL    = os.getenv("OLLAMA_MODEL", "qwen2.5-coder:7b")
from prompts.why_handler import (
    is_why_question,
    build_why_analysis_prompt
)


def call_llm(prompt) -> str:
    """
    Primary: Groq cloud API (fast, free tier)
    Fallback: Ollama local (slow but always available)
    """
    if GROQ_API_KEY:
        return _call_groq(prompt)
    else:
        return _call_ollama(prompt)


def _call_groq(prompt) -> str:
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json"
    }
    messages = prompt if isinstance(prompt, list) else [{"role": "user", "content": str(prompt)}]
    payload = {
        "model": GROQ_MODEL,
        "messages": messages,
        "temperature": 0.3,
        "max_tokens": 500
    }
    try:
        r = httpx.post(url, headers=headers, json=payload, timeout=30.0, verify=False)
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"].strip()
    except Exception as e:
        print(f"[GROQ] Failed: {e} — falling back to Ollama")
        return _call_ollama(prompt)


def _call_ollama(prompt) -> str:
    url = f"{OLLAMA_BASE_URL}/v1/chat/completions"
    messages = prompt if isinstance(prompt, list) else [{"role": "user", "content": str(prompt)}]
    payload = {
        "model": OLLAMA_MODEL,
        "messages": messages,
        "temperature": 0.3,
        "max_tokens": 500,
        "stream": False
    }
    r = httpx.post(url, json=payload, timeout=None)
    r.raise_for_status()
    return r.json()["choices"][0]["message"]["content"].strip()


PROMPT_FILE = Path(__file__).resolve().parent / "prompts" / "narrator_prompt.txt"


class NarratorResponse(dict):
    """
    Dict that returns answer string when converted to str,
    while supporting dict access like response['answer'].
    """
    def __str__(self):
        return self.get("answer", "")


def load_narrator_prompt() -> str:
    if PROMPT_FILE.exists():
        with open(PROMPT_FILE, "r", encoding="utf-8") as f:
            return f.read().strip()
    return (
        "You are a business analyst for Automatic Computing. "
        "Convert raw database query results into a clear, concise business summary in plain English."
    )


def narrate(question: str, rows: list, columns: list = None, sql: str = "") -> dict:
    """
    Convert raw database query results into a plain English business summary.
    """
    t_start = time.perf_counter()

    if isinstance(columns, str) and not sql:
        sql = columns
        columns = None

    if columns is None:
        columns = list(rows[0].keys()) if rows and isinstance(rows[0], dict) else []

    if not rows:
        narrator_ms = (time.perf_counter() - t_start) * 1000
        print(f"[TIMER] ■ narrator total: {narrator_ms:.0f}ms")
        return NarratorResponse({
            "success": True,
            "answer": "No data was found for this query. The database may not contain records matching your criteria."
        })

    # For "why" questions, use analytical reasoning instead of simple narration
    if is_why_question(question) and rows:
        why_prompt = build_why_analysis_prompt(
            original_question=question,
            sql=sql,
            rows=rows,
            columns=columns or (list(rows[0].keys()) if rows and isinstance(rows[0], dict) else [])
        )
        try:
            t_llm_start = time.perf_counter()
            analysis_text = call_llm(why_prompt)
            t_llm_end = time.perf_counter()
            narrator_ms = (time.perf_counter() - t_start) * 1000
            llm_ms = (t_llm_end - t_llm_start) * 1000
            print(f"[TIMER] ■ narrator why-analysis LLM: {llm_ms:.0f}ms")
            print(f"[TIMER] ■ narrator total: {narrator_ms:.0f}ms")
            return NarratorResponse({
                "success": True,
                "answer": analysis_text
            })
        except Exception as e:
            print(f"[NARRATOR] Why analysis error: {e} — falling back to standard narration")
            pass  # Fall through to normal narration

    try:
        system_prompt = load_narrator_prompt()

        # Format table string
        header_line = " | ".join(str(c) for c in columns)
        row_lines = []
        for r in rows[:50]:
            if isinstance(r, dict):
                row_lines.append(" | ".join(str(r.get(c, "")) for c in columns))
            elif isinstance(r, (list, tuple)):
                row_lines.append(" | ".join(str(val) for val in r))
            else:
                row_lines.append(str(r))

        data_str = header_line + "\n" + "\n".join(row_lines)
        if len(rows) > 50:
            data_str += f"\n(showing first 50 of {len(rows)} total rows)"

        user_message = (
            f"Question: {question}\n\n"
            f"Data:\n{data_str}\n\n"
            "Write a plain English business summary of this data."
        )

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_message}
        ]

        t_llm_start = time.perf_counter()
        if GROQ_API_KEY:
            answer = _call_groq(messages)
        else:
            answer = _call_ollama(messages)
        t_llm_end = time.perf_counter()

        narrator_ms = (time.perf_counter() - t_start) * 1000
        llm_ms = (t_llm_end - t_llm_start) * 1000

        print(f"[TIMER] ■ narrator LLM:   {llm_ms:.0f}ms")
        print(f"[TIMER] ■ narrator total: {narrator_ms:.0f}ms")

        return NarratorResponse({
            "success": True,
            "answer": answer
        })

    except Exception as e:
        narrator_ms = (time.perf_counter() - t_start) * 1000
        print(f"[TIMER] ■ narrator FAILED: {narrator_ms:.0f}ms | error: {e}")
        return NarratorResponse({
            "success": False,
            "answer": "Unable to generate a summary at this time.",
            "error": str(e)
        })
