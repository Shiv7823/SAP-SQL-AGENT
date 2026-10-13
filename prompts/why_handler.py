import re

WHY_PATTERNS = [
    r'\bwhy\b',
    r'\bwhat caused\b',
    r'\bwhat is the reason\b',
    r'\bwhy did\b',
    r'\bwhy was\b',
    r'\bwhy is\b',
    r'\bwhy are\b',
    r'\bwhat drove\b',
    r'\bwhat led to\b',
    r'\bwhat contributed\b',
    r'\bhow come\b',
    r'\bwhat made\b',
]

def is_why_question(question: str) -> bool:
    if not question:
        return False
    q = question.lower()
    return any(re.search(p, q) for p in WHY_PATTERNS)


def convert_why_to_what(question: str) -> str:
    """
    Convert a why question into a what/show question
    that can be answered with SQL.

    Examples:
    "Why were sales at peak in Q1 2025?"
    -> "Show total sales by month for 2025 with 
       customer breakdown and top materials"

    "Why is product X the most selling?"
    -> "Show total sales quantity and revenue for 
       all materials ranked by quantity"

    "Why did deliveries spike last month?"
    -> "Show delivery count and weight by week 
       for the last 3 months"
    """
    q = question.lower().strip()

    # Date-related why questions
    if any(w in q for w in ['peak', 'spike', 'high', 'surge', 'increase', 'jump', 'rise']):
        return (
            "Show the trend data that would explain this pattern. "
            "Include totals grouped by month, broken down by "
            "customer, material, or plant as relevant. "
            "Original question: " + question
        )

    # Product/material why questions
    if any(w in q for w in ['product', 'material', 'item', 'selling', 'popular', 'best']):
        return (
            "Show sales quantity and revenue for all materials "
            "ranked by total sales, with customer breakdown. "
            "Original question: " + question
        )

    # Customer why questions
    if any(w in q for w in ['customer', 'client', 'buyer', 'account']):
        return (
            "Show customer purchase history with order count, "
            "total value, and trend by month. "
            "Original question: " + question
        )

    # Vendor/purchasing why questions
    if any(w in q for w in ['vendor', 'supplier', 'purchase', 'procurement']):
        return (
            "Show purchase order trends by vendor with "
            "monthly totals and material breakdown. "
            "Original question: " + question
        )

    # Production why questions
    if any(w in q for w in ['produc', 'manufactur', 'output', 'yield', 'scrap']):
        return (
            "Show production output by material and plant "
            "with planned vs actual comparison and scrap rates. "
            "Original question: " + question
        )

    # Generic fallback
    return (
        "Show the relevant data with trends over time "
        "and breakdown by key dimensions. "
        "Original question: " + question
    )


WHY_ANALYSIS_PROMPT = """You are a senior business analyst for Automatic Computing, 
a laptop manufacturer operating in India, USA, and Germany.

A user asked: "{original_question}"

To answer this, we ran a database query and got the following data:
{data_summary}

The SQL that retrieved this data was:
{sql}

Your task: Write a clear business analysis paragraph (3-5 sentences) that:
1. Directly addresses the "why" or "what caused" part of the question
2. Uses the actual numbers from the data to support your reasoning
3. Identifies the most significant pattern, driver, or factor visible in the data
4. Suggests what the data implies for the business
5. Acknowledges if the data alone cannot fully explain the cause

Be specific with numbers. Use business language. 
Do not mention SQL, tables, or database terms.
Do not say "the data shows" — state insights directly.
Output only the analysis paragraph."""


def build_why_analysis_prompt(
    original_question: str,
    sql: str,
    rows: list,
    columns: list
) -> str:
    """Build the prompt for LLM-based why analysis."""

    # Summarise the data concisely
    if not rows:
        data_summary = "The query returned no data."
    else:
        # Show first 20 rows as a readable summary
        header = " | ".join(columns) if columns else "Data"
        separator = "-" * max(len(header), 10)
        row_lines = []
        for row in rows[:20]:
            if isinstance(row, dict):
                row_lines.append(" | ".join(str(row.get(c, "")) for c in columns))
            else:
                row_lines.append(str(row))
        if len(rows) > 20:
            row_lines.append(f"... and {len(rows) - 20} more rows")
        data_summary = f"{header}\n{separator}\n" + "\n".join(row_lines)

    return WHY_ANALYSIS_PROMPT.format(
        original_question=original_question,
        data_summary=data_summary,
        sql=sql
    )
