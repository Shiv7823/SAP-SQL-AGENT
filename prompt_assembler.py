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


def filter_schema_by_tables(
    schema_text: str, 
    allowed_tables: list
) -> str:
    """
    Extract only the relevant table sections from 
    schema_context.txt / schema_context_short.txt for the given list of table names.
    """
    lines = schema_text.splitlines()
    result = []
    
    in_table_block = False
    current_table_allowed = False
    
    for line in lines:
        # Header/comment lines — always include
        if line.startswith('#') or line.startswith('━') or not line.strip():
            result.append(line)
            in_table_block = False
            current_table_allowed = False
            continue
        
        # Check if this line starts a table definition
        table_match = re.match(r'^([A-Z][A-Za-z]+)\s*$|^([A-Z][A-Za-z]+)\s*:', line)
        if not table_match:
            word = line.split()[0] if line.split() else ''
            if word and word[0].isupper() and word in allowed_tables:
                in_table_block = True
                current_table_allowed = True
                result.append(line)
                continue
            elif word and word[0].isupper() and len(word) > 3:
                in_table_block = True
                current_table_allowed = False
        else:
            tbl_name = table_match.group(1) or table_match.group(2)
            in_table_block = True
            current_table_allowed = (tbl_name in allowed_tables)
            if current_table_allowed:
                result.append(line)
            continue
        
        # Indented lines belong to the current table block
        if line.startswith('  ') or line.startswith('\t'):
            if current_table_allowed:
                result.append(line)
            continue
        
        # Non-indented, non-table line
        if current_table_allowed:
            result.append(line)
    
    # Always append the KEY JOINS section filtered to only relevant tables
    joins_section = extract_joins_for_tables(schema_text, allowed_tables)
    if joins_section:
        result.append('')
        result.extend(joins_section)
    
    return '\n'.join(result)


def extract_joins_for_tables(schema_text: str, allowed_tables: list) -> list:
    """Extract only the JOIN lines relevant to allowed tables."""
    lines = schema_text.splitlines()
    in_joins = False
    result = []
    
    for line in lines:
        if 'KEY JOIN' in line or 'KEY JOINS' in line:
            in_joins = True
            result.append(line)
            continue
        if in_joins:
            if not line.strip():
                continue
            # Include join line if any allowed table is mentioned
            if any(t in line for t in allowed_tables):
                result.append(line)
    
    return result


def build_prompt_short(question: str, domain_key: str = "all") -> str:
    """
    Compact prompt for Groq — stays under 4000 tokens.
    Uses short schema + relevant few-shot examples + domain filter.
    """
    from prompts.domains import get_domain_tables, get_domain_label

    normalised = normalise_question(question)
    few_shot_short = select_few_shot_examples(question, count=15)
    allowed_tables = get_domain_tables(domain_key)

    if allowed_tables:
        schema = filter_schema_by_tables(
            _STATIC['schema_short'], allowed_tables
        )
        domain_note = (
            f"DOMAIN FOCUS: {get_domain_label(domain_key)}\n"
            f"Available tables: {', '.join(allowed_tables)}\n"
            f"Only use these tables. Do not reference any other table.\n\n"
        )
    else:
        schema = _STATIC['schema_short']
        domain_note = ""

    prompt = f"""{_STATIC['system']}

{domain_note}=== DATABASE SCHEMA ===
{schema}

=== VERIFIED EXAMPLES ===
{few_shot_short}

=== QUESTION ===
Original: {question}
Normalised: {normalised}

SQL:"""

    return prompt


def build_prompt(question: str, domain_key: str = "all") -> str:
    """
    Full prompt for Ollama fallback.
    Uses full schema + all few-shot examples + domain filter.
    """
    from prompts.domains import get_domain_tables, get_domain_label

    normalised = normalise_question(question)
    allowed_tables = get_domain_tables(domain_key)

    if allowed_tables:
        schema = filter_schema_by_tables(
            _STATIC['schema'], allowed_tables
        )
        domain_note = (
            f"DOMAIN FOCUS: {get_domain_label(domain_key)}\n"
            f"Available tables: {', '.join(allowed_tables)}\n"
            f"Only use these tables. Do not reference any other table.\n\n"
        )
    else:
        schema = _STATIC['schema']
        domain_note = ""

    prompt = f"""{_STATIC['system']}

{domain_note}=== DATABASE SCHEMA ===
{schema}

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
