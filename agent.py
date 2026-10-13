try:
    import truststore
    truststore.inject_into_ssl()
except Exception:
    pass

import os
import re
import httpx
from dotenv import load_dotenv
from prompt_assembler import (
    build_prompt,
    build_prompt_short,
    normalise_question,
    assemble_prompt
)
from validator import validate_sql
from timing_logger import PipelineTimer
from prompts.why_handler import is_why_question, convert_why_to_what

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL   = os.getenv("GROQ_MODEL", "qwen-qwq-32b")
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
OLLAMA_MODEL    = os.getenv("OLLAMA_MODEL", "qwen2.5-coder:7b")


def call_llm(prompt: str) -> str:
    """
    Primary: Groq cloud API (fast, free tier)
    Fallback: Ollama local (slow but always available)
    """
    if GROQ_API_KEY:
        try:
            return _call_groq(prompt)
        except Exception as e:
            print(f"[GROQ] Failed: {e} — falling back to Ollama")
            return _call_ollama(prompt)
    else:
        return _call_ollama(prompt)


def call_llm_smart(full_prompt: str, short_prompt: str) -> str:
    """
    Use Groq with short prompt if API key available.
    Fall back to Ollama with short prompt if Groq fails.
    """
    if GROQ_API_KEY:
        try:
            return _call_groq(short_prompt)
        except Exception as e:
            print(f"[GROQ] Failed: {e} — falling back to Ollama")
            return _call_ollama(short_prompt)
    else:
        return _call_ollama(short_prompt)


def _call_groq(prompt: str) -> str:
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {GROQ_API_KEY}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": GROQ_MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0,
        "max_tokens": 500
    }
    timeout_cfg = httpx.Timeout(45.0, connect=10.0)
    # verify=False prevents SSL failures behind corporate proxies / inspection
    r = httpx.post(url, headers=headers, json=payload, timeout=timeout_cfg, verify=False)
    r.raise_for_status()
    return r.json()["choices"][0]["message"]["content"].strip()


def _call_ollama(prompt: str) -> str:
    url = f"{OLLAMA_BASE_URL}/v1/chat/completions"
    payload = {
        "model": OLLAMA_MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0,
        "max_tokens": 500,
        "stream": False
    }
    # 300s timeout — remote Ollama VM (7B model) can take 2-4 min on large prompts
    timeout_cfg = httpx.Timeout(300.0, connect=10.0)
    r = httpx.post(url, json=payload, timeout=timeout_cfg)
    r.raise_for_status()
    return r.json()["choices"][0]["message"]["content"].strip()


def clean_sql(raw_text: str) -> str:
    text = raw_text.strip()

    # Priority 1: extract from inside a code fence
    # works even if explanation text comes before the fence
    fence_match = re.search(
        r'```(?:sql)?\s*\n?(.*?)```',
        text,
        flags=re.IGNORECASE | re.DOTALL
    )
    if fence_match:
        return fence_match.group(1).strip()

    # Priority 2: no fence — find first SELECT keyword
    # take everything from SELECT to end or semicolon
    select_match = re.search(r'\bSELECT\b', text, re.IGNORECASE)
    if select_match:
        sql = text[select_match.start():].strip()
        if ';' in sql:
            sql = sql[:sql.index(';') + 1]
        return sql

    # Priority 3: CANNOT_GENERATE passthrough
    if 'CANNOT_GENERATE' in text.upper():
        return text

    # Priority 4: return as-is, validator will catch it
    return text


def generate_sql(
    question: str, 
    engine: str = "groq",
    domain: str = "all"
) -> dict:
    timer = PipelineTimer(question=question)

    try:
        timer.start("alias_normalise")
        norm_question = normalise_question(question)
        timer.end("alias_normalise")

        # Convert why questions to answerable what questions
        timer.start("why_detection")
        is_why = is_why_question(question)
        sql_question = convert_why_to_what(question) if is_why else question
        timer.end("why_detection")

        timer.start("prompt_assembly")
        full_prompt = build_prompt(sql_question, domain_key=domain)
        short_prompt = build_prompt_short(sql_question, domain_key=domain)
        timer.end("prompt_assembly")

        timer.start("llm_inference")
        if engine == "ollama":
            raw_output = _call_ollama(short_prompt)
        else:
            raw_output = call_llm_smart(full_prompt, short_prompt)
        timer.end("llm_inference")

        timer.start("sql_cleaning")
        cleaned = clean_sql(raw_output)
        timer.end("sql_cleaning")

        timer.start("result_classification")
        sql_result = "CANNOT_GENERATE" if "CANNOT_GENERATE" in cleaned else cleaned
        timer.end("result_classification")

        timing_report = timer.save()
        return {
            "question": question,
            "sql_question": sql_question,
            "is_why_question": is_why,
            "normalised_question": norm_question,
            "sql": sql_result,
            "domain": domain,
            "timing": timing_report
        }

    except Exception as e:
        timer.save()
        return {
            "question": question,
            "normalised_question": "",
            "sql": "ERROR",
            "domain": domain,
            "error": str(e),
            "timing": timer.report()
        }


if __name__ == "__main__":
    test_q = "how many sales orders were created in 2025?"
    result = generate_sql(test_q)
    print("Result for question:", test_q)
    print(result)
