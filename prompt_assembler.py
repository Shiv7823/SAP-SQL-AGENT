import json
import re
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
PROMPTS_DIR = BASE_DIR / "prompts"


def load_static_files():
    return {
        "system": (PROMPTS_DIR / "system_prompt.txt").read_text(encoding="utf-8"),
        "schema": (PROMPTS_DIR / "schema_context.txt").read_text(encoding="utf-8"),
        "schema_short": (PROMPTS_DIR / "schema_context_short.txt").read_text(encoding="utf-8"),
        "few_shot": (PROMPTS_DIR / "few_shot_examples.txt").read_text(encoding="utf-8"),
        "alias_map": json.loads(
            (PROMPTS_DIR / "alias_map.json").read_text(encoding="utf-8")
        ),
    }


_STATIC = load_static_files()


def load_alias_map() -> dict:
    if "_STATIC" in globals() and "alias_map" in _STATIC:
        return _STATIC["alias_map"]
    alias_path = PROMPTS_DIR / "alias_map.json"
    if not alias_path.exists():
        raise FileNotFoundError(f"Alias map not found at {alias_path}")
    with open(alias_path, "r", encoding="utf-8") as f:
        return json.load(f)


def normalise_question(question: str) -> str:
    alias_map = load_alias_map()
    # Sort keys by length descending to prevent partial match collisions
    sorted_keys = sorted(alias_map.keys(), key=len, reverse=True)
    normalised = question
    for key in sorted_keys:
        value = alias_map[key]
        pattern = re.compile(r"\b" + re.escape(key) + r"\b", re.IGNORECASE)
        normalised = pattern.sub(value, normalised)
    return normalised


def select_few_shot_examples(question: str, count: int = 15) -> str:
    """
    Select the most relevant few-shot examples for the question to stay under 4000 tokens.
    Ranks by keyword overlap, falling back to baseline examples.
    """
    chunks = [c.strip() for c in _STATIC["few_shot"].split("---") if c.strip()]
    if not chunks:
        return ""

    norm_q = normalise_question(question).lower()
    words = set(re.findall(r"\b[a-zA-Z0-9_]{3,}\b", norm_q))
    stop = {"show", "give", "tell", "what", "which", "where", "how", "many", "much", "the", "and", "for", "from", "with", "all"}
    m_words = words - stop

    def score_chunk(c: str) -> int:
        c_lower = c.lower()
        score = 0
        for w in m_words:
            if w in c_lower:
                score += 3
        for w in words:
            if w in c_lower:
                score += 1
        return score

    scored = [(score_chunk(c), idx, c) for idx, c in enumerate(chunks)]
    relevant = [item for item in scored if item[0] > 0]
    relevant.sort(key=lambda x: x[0], reverse=True)

    selected = [item[2] for item in relevant[:count]]

    if len(selected) < count:
        seen = set(selected)
        for _, _, c in scored:
            if c not in seen:
                selected.append(c)
                seen.add(c)
                if len(selected) >= count:
                    break

    return "\n---\n".join(selected)


def build_prompt_short(question: str) -> str:
    """
    Compact prompt for Groq — stays under 4000 tokens.
    Uses short schema + relevant few-shot examples.
    """
    normalised = normalise_question(question)
    few_shot_short = select_few_shot_examples(question, count=15)

    prompt = f"""{_STATIC['system']}

=== DATABASE SCHEMA ===
{_STATIC['schema_short']}

=== VERIFIED EXAMPLES ===
{few_shot_short}

=== QUESTION ===
Original: {question}
Normalised: {normalised}

SQL:"""

    return prompt


def build_prompt(question: str) -> str:
    """
    Full prompt for Ollama fallback.
    Uses full schema + all few-shot examples.
    """
    normalised = normalise_question(question)

    prompt = f"""{_STATIC['system']}

=== DATABASE SCHEMA ===
{_STATIC['schema']}

=== VERIFIED EXAMPLES ===
{_STATIC['few_shot']}

=== QUESTION ===
Original: {question}
Normalised: {normalised}

SQL:"""

    return prompt


def assemble_prompt(question: str) -> list:
    norm_question = normalise_question(question)

    user_content = (
        _STATIC["schema"]
        + "\n\n"
        + _STATIC["few_shot"]
        + "\n\n"
        + "Question: "
        + norm_question
    )

    return [
        {"role": "system", "content": _STATIC["system"]},
        {"role": "user", "content": user_content}
    ]


if __name__ == "__main__":
    test_question = "Give me a quick view of our business."
    print("Normalised:", normalise_question(test_question))
    short_p = build_prompt_short(test_question)
    full_p = build_prompt(test_question)
    print("Short prompt len chars:", len(short_p), "words approx:", len(short_p.split()))
    print("Full prompt len chars:", len(full_p), "words approx:", len(full_p.split()))
