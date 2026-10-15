"""
visualizer.py
Auto-detects the best chart type from SQL result data and
generates up to 2 interactive Plotly charts.
Light-theme styled (clean white background matching modern business UI).
No AI involved — pure data analysis and visualization.
"""

import plotly.graph_objects as go
import plotly.express as px
import pandas as pd
import json
import warnings
from typing import Optional, Dict, Any, List

warnings.filterwarnings("ignore", category=UserWarning)

# ── Plotly light theme config (Clean Notion / Business UI) ────
LAYOUT_BASE = dict(
    paper_bgcolor="rgba(0,0,0,0)",
    plot_bgcolor="rgba(0,0,0,0)",
    font=dict(
        family="Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        color="#1A1A18",
        size=12
    ),
    margin=dict(l=60, r=25, t=45, b=45),
    legend=dict(
        bgcolor="rgba(0,0,0,0)",
        font=dict(size=11, color="#1A1A18")
    ),
    xaxis=dict(
        gridcolor="#E5E5E3",
        linecolor="#D1D1CE",
        zerolinecolor="#E5E5E3",
        tickfont=dict(size=10, color="#6B6B68"),
        title_font=dict(size=11, color="#1A1A18")
    ),
    yaxis=dict(
        gridcolor="#E5E5E3",
        linecolor="#D1D1CE",
        zerolinecolor="#E5E5E3",
        tickfont=dict(size=10, color="#6B6B68"),
        title_font=dict(size=11, color="#1A1A18")
    ),
    colorway=[
        "#00897B", "#2563EB", "#7C3AED", "#D97706",
        "#DC2626", "#059669", "#0891B2", "#F97316"
    ],
)

CHART_HEIGHT = 340


def _fmt_compact(v):
    """Format numbers into compact human-readable strings (e.g. 2.46B, 150.90, 1.5K)."""
    try:
        val = float(v)
        if abs(val) >= 1_000_000_000:
            return f"{val/1_000_000_000:.2f}B"
        if abs(val) >= 1_000_000:
            return f"{val/1_000_000:.2f}M"
        if abs(val) >= 1_000:
            return f"{val/1_000:.1f}K"
        if val == int(val):
            return f"{int(val):,}"
        return f"{val:,.2f}"
    except Exception:
        return str(v)


def _to_output(fig, chart_type: str = "bar", title: str = "") -> dict:
    """Convert Plotly figure to structured JSON spec with chart_type metadata."""
    try:
        spec = json.loads(fig.to_json())
    except Exception:
        spec = {"data": [], "layout": {}}

    html = fig.to_html(
        full_html=False,
        include_plotlyjs=False,
        config={"displayModeBar": False, "responsive": True},
    )

    return {
        "type": chart_type,
        "title": title or spec.get("layout", {}).get("title", {}).get("text", "Chart"),
        "html": html,
        "data": spec.get("data", []),
        "layout": spec.get("layout", {})
    }


def _is_id_col(col: str) -> bool:
    """Heuristic: column is an identifier/code rather than a business measure."""
    c = col.lower().strip()
    id_tokens = [
        "id", "party", "kunnr", "lifnr", "matnr", "vbeln", "ebeln", 
        "code", "number", "num", "key", "zip", "soldto", "shipto", "billto", "posnr"
    ]
    return any(tok in c for tok in id_tokens)


def _is_date_col(df: pd.DataFrame, col: str) -> bool:
    """Heuristic: column name contains date keyword OR values parse cleanly as dates."""
    col_lower = col.lower()
    date_keywords = [
        "date", "datum", "month", "monat", "year", "jahr", 
        "period", "day", "tag", "week", "woche", "timestamp", "erdat", "aedat", "budat", "bldat"
    ]
    if any(k in col_lower for k in date_keywords):
        return True

    # Numeric columns (int, float) are NOT dates unless column name explicitly says so
    if pd.api.types.is_numeric_dtype(df[col]):
        return False

    # Avoid treating ID/code columns as dates
    if _is_id_col(col):
        return False

    try:
        sample = df[col].dropna().head(5)
        if sample.empty:
            return False
        # Avoid parsing short strings or names as dates
        first_val = str(sample.iloc[0]).strip()
        if len(first_val) < 6 or not any(char.isdigit() for char in first_val):
            return False
        pd.to_datetime(sample, errors="raise", format="mixed")
        return True
    except Exception:
        return False


def _col_types(df: pd.DataFrame):
    """Classify columns into text, numeric, and date buckets with measure/id separation."""
    text_cols = [c for c in df.columns
                 if (pd.api.types.is_string_dtype(df[c]) or df[c].dtype == object)
                 and not _is_date_col(df, c)]
    date_cols = [c for c in df.columns if _is_date_col(df, c)]
    num_cols  = [c for c in df.columns
                 if pd.api.types.is_numeric_dtype(df[c])]

    # Separate measures (amounts, quantities, counts) from ID columns
    measure_cols = [c for c in num_cols if not _is_id_col(c)]
    if not measure_cols and num_cols:
        measure_cols = num_cols

    # Prefer descriptive names (CUSTOMERNAME, MATERIAL_DESC) over IDs for categories
    pref_text_cols = [c for c in text_cols if not _is_id_col(c)]
    if not pref_text_cols and text_cols:
        pref_text_cols = text_cols

    return pref_text_cols, date_cols, measure_cols


def _make_bar(df: pd.DataFrame, x_col: str, y_col: str,
              title: str) -> Optional[dict]:
    """Horizontal bar chart with dynamic margins and human-friendly compact metrics."""
    try:
        plot_df = df[[x_col, y_col]].dropna().copy()
        plot_df[y_col] = pd.to_numeric(plot_df[y_col], errors="coerce")
        plot_df = plot_df.dropna().sort_values(y_col, ascending=True).tail(12)
        if plot_df.empty:
            return None

        # Calculate dynamic left margin so long company/product names don't overlap
        max_len = max([len(str(v)) for v in plot_df[x_col]], default=10)
        left_margin = min(220, max(135, int(max_len * 6.8)))

        fig = go.Figure(go.Bar(
            x=plot_df[y_col],
            y=plot_df[x_col].astype(str),
            orientation="h",
            marker=dict(
                color="#00897B",
                line=dict(color="#00695C", width=1),
                opacity=0.92
            ),
            text=plot_df[y_col].apply(_fmt_compact),
            textposition="outside",
            cliponaxis=False,
            hovertemplate="<b>%{y}</b><br>" + y_col + ": <b>%{x:,.2f}</b><extra></extra>"
        ))
        layout = dict(**LAYOUT_BASE)
        layout["margin"] = dict(l=left_margin, r=40, t=40, b=35)
        fig.update_layout(
            title=dict(text=title, font=dict(size=13, color="#1A1A18", family="Inter, sans-serif")),
            height=CHART_HEIGHT,
            bargap=0.3,
            **layout
        )
        fig.update_xaxes(title_text=y_col, tickformat="~s")
        fig.update_yaxes(title_text="", tickfont=dict(size=10, color="#4B5563"))
        return _to_output(fig, chart_type="bar", title=title)
    except Exception:
        return None


def _make_column(df: pd.DataFrame, x_col: str, y_col: str,
                 title: str) -> Optional[dict]:
    """Vertical column chart for side-by-side comparison."""
    try:
        plot_df = df[[x_col, y_col]].dropna().copy()
        plot_df[y_col] = pd.to_numeric(plot_df[y_col], errors="coerce")
        plot_df = plot_df.dropna().sort_values(y_col, ascending=False).head(10)
        if plot_df.empty:
            return None

        short_labels = [str(x) if len(str(x)) <= 18 else str(x)[:16] + "..." for x in plot_df[x_col]]

        fig = go.Figure(go.Bar(
            x=short_labels,
            y=plot_df[y_col],
            marker=dict(
                color="#2563EB",
                line=dict(color="#1D4ED8", width=1),
                opacity=0.9
            ),
            text=plot_df[y_col].apply(_fmt_compact),
            textposition="outside",
            cliponaxis=False,
            customdata=plot_df[x_col].astype(str),
            hovertemplate="<b>%{customdata}</b><br>" + y_col + ": <b>%{y:,.2f}</b><extra></extra>"
        ))
        layout = dict(**LAYOUT_BASE)
        layout["margin"] = dict(l=55, r=25, t=40, b=65)
        fig.update_layout(
            title=dict(text=title, font=dict(size=13, color="#1A1A18", family="Inter, sans-serif")),
            height=CHART_HEIGHT,
            bargap=0.35,
            **layout
        )
        fig.update_xaxes(title_text="", tickangle=-25, tickfont=dict(size=9.5, color="#4B5563"))
        fig.update_yaxes(title_text=y_col, tickformat="~s")
        return _to_output(fig, chart_type="column", title=title)
    except Exception:
        return None


def _make_line(df: pd.DataFrame, x_col: str, y_cols: list,
               title: str) -> Optional[dict]:
    """Line chart for date/period vs one or more numeric columns."""
    try:
        plot_df = df.copy()
        plot_df[x_col] = pd.to_datetime(plot_df[x_col], errors="coerce")
        plot_df = plot_df.dropna(subset=[x_col]).sort_values(x_col)
        if plot_df.empty:
            return None
        fig = go.Figure()
        colors = LAYOUT_BASE["colorway"]
        for i, y_col in enumerate(y_cols[:3]):
            plot_df[y_col] = pd.to_numeric(plot_df[y_col], errors="coerce")
            fig.add_trace(go.Scatter(
                x=plot_df[x_col], y=plot_df[y_col],
                mode="lines+markers", name=y_col,
                line=dict(color=colors[i % len(colors)], width=2.5),
                marker=dict(size=6),
                hovertemplate="<b>" + y_col + "</b>: %{y:,.2f}<extra></extra>"
            ))
        layout = dict(**LAYOUT_BASE)
        layout["margin"] = dict(l=55, r=25, t=40, b=45)
        fig.update_layout(
            title=dict(text=title, font=dict(size=13, color="#1A1A18", family="Inter, sans-serif")),
            height=CHART_HEIGHT,
            **layout
        )
        fig.update_xaxes(title_text="")
        fig.update_yaxes(tickformat="~s")
        return _to_output(fig, chart_type="line", title=title)
    except Exception:
        return None


def _make_pie(df: pd.DataFrame, label_col: str, value_col: str,
              title: str) -> Optional[dict]:
    """Donut chart with dedicated pie domain and clean side legend to eliminate overlap."""
    try:
        plot_df = df[[label_col, value_col]].dropna().copy()
        plot_df[value_col] = pd.to_numeric(plot_df[value_col], errors="coerce")
        plot_df = plot_df.dropna().sort_values(value_col, ascending=False).head(7)
        if plot_df.empty or len(plot_df) < 2:
            return None

        # Clean shortened labels for legend so it never wraps or overlaps
        clean_labels = [str(lbl) if len(str(lbl)) <= 22 else str(lbl)[:20] + "..." for lbl in plot_df[label_col]]

        fig = go.Figure(go.Pie(
            labels=clean_labels,
            values=plot_df[value_col],
            hole=0.55,
            textinfo="percent",
            textfont=dict(size=11, color="#FFFFFF", family="Inter, sans-serif"),
            marker=dict(
                colors=LAYOUT_BASE["colorway"],
                line=dict(color="#FFFFFF", width=2)
            ),
            domain=dict(x=[0.0, 0.52]),
            customdata=plot_df[label_col].astype(str),
            hovertemplate="<b>%{customdata}</b><br>Share: <b>%{percent}</b><br>Value: <b>%{value:,.2f}</b><extra></extra>"
        ))
        pie_layout = dict(
            paper_bgcolor=LAYOUT_BASE["paper_bgcolor"],
            plot_bgcolor=LAYOUT_BASE["plot_bgcolor"],
            font=LAYOUT_BASE["font"],
            margin=dict(l=15, r=15, t=40, b=30),
            colorway=LAYOUT_BASE["colorway"],
            title=dict(text=title, font=dict(size=13, color="#1A1A18", family="Inter, sans-serif")),
            height=CHART_HEIGHT,
            legend=dict(
                orientation="v",
                x=0.56,
                y=0.5,
                yanchor="middle",
                font=dict(size=10, color="#4B5563"),
                bgcolor="rgba(0,0,0,0)"
            )
        )
        fig.update_layout(**pie_layout)
        return _to_output(fig, chart_type="donut", title=title)
    except Exception:
        return None


def _make_scatter(df: pd.DataFrame, x_col: str, y_col: str,
                  color_col: Optional[str], title: str) -> Optional[dict]:
    """Scatter chart for two numeric columns."""
    try:
        plot_df = df.copy()
        plot_df[x_col] = pd.to_numeric(plot_df[x_col], errors="coerce")
        plot_df[y_col] = pd.to_numeric(plot_df[y_col], errors="coerce")
        plot_df = plot_df.dropna(subset=[x_col, y_col])
        if plot_df.empty:
            return None
        fig = go.Figure(go.Scatter(
            x=plot_df[x_col], y=plot_df[y_col],
            mode="markers",
            marker=dict(color="#00897B", size=8, opacity=0.8),
            text=plot_df[color_col].astype(str) if color_col else None,
            hovertemplate="<b>%{text}</b><br>" + x_col + ": %{x:,.2f}<br>" + y_col + ": %{y:,.2f}<extra></extra>"
        ))
        layout = dict(**LAYOUT_BASE)
        layout["margin"] = dict(l=55, r=25, t=40, b=45)
        fig.update_layout(
            title=dict(text=title, font=dict(size=13, color="#1A1A18", family="Inter, sans-serif")),
            height=CHART_HEIGHT,
            **layout
        )
        fig.update_xaxes(title_text=x_col, tickformat="~s")
        fig.update_yaxes(title_text=y_col, tickformat="~s")
        return _to_output(fig, chart_type="scatter", title=title)
    except Exception:
        return None


def extract_metrics(rows: list, columns: list) -> list:
    """
    Extract key business metrics from SQL result rows.
    Returns list of {label, value} dicts shown in the metrics bar.
    No AI involved — pure pandas computation.
    """
    if not rows or not columns:
        return [{"label": "Rows Returned", "value": "0"}]

    df = pd.DataFrame(rows, columns=columns)
    metrics = [{"label": "Rows Returned", "value": f"{len(df):,}"}]

    num_cols = [c for c in df.columns
                if pd.api.types.is_numeric_dtype(df[c]) and not _is_id_col(c)]
    if not num_cols:
        num_cols = [c for c in df.columns if pd.api.types.is_numeric_dtype(df[c])]

    for col in num_cols[:3]:  # at most 3 numeric metrics
        series = df[col].dropna()
        if series.empty:
            continue
        total = series.sum()
        avg   = series.mean()
        def fmt(v):
            if abs(v) >= 1_000_000_000:
                return f"{v/1_000_000_000:.2f}B"
            if abs(v) >= 1_000_000:
                return f"{v/1_000_000:.2f}M"
            if abs(v) >= 1_000:
                return f"{v/1_000:.1f}K"
            return f"{v:,.2f}"

        metrics.append({"label": f"Total {col}", "value": fmt(total)})
        if len(series) > 1:
            metrics.append({"label": f"Avg {col}", "value": fmt(avg)})

    return metrics[:6]


def generate_charts(rows: list, columns: list,
                    question: str = "") -> list:
    """
    Auto-detect the best chart type(s) from SQL result data.
    Returns list of up to 2 chart spec dicts {"html": ..., "data": [...], "layout": {...}}.
    No AI involved.
    """
    if not rows or not columns:
        return []

    df = pd.DataFrame(rows, columns=columns)
    text_cols, date_cols, num_cols = _col_types(df)
    charts = []
    q_lower = question.lower()

    # Priority 1: Time series
    if date_cols and num_cols:
        x = date_cols[0]
        ys = num_cols[:2]
        title = f"{', '.join(ys)} over time"
        chart = _make_line(df, x, ys, title)
        if chart:
            charts.append(chart)
        if len(ys) == 1 and text_cols and len(charts) < 2:
            chart2 = _make_bar(df, text_cols[0], ys[0],
                                f"{ys[0]} by {text_cols[0]}")
            if chart2:
                charts.append(chart2)
        return charts[:2]

    # Priority 2: Category + numeric
    if text_cols and num_cols:
        # Prioritize revenue/sales/amount first, then counts/quantities
        y = num_cols[0]
        sales_keywords = ['sale', 'revenue', 'amount', 'total', 'net', 'gross', 'value', 'price']
        found = False
        for col in num_cols:
            if any(sk in col.lower() for sk in sales_keywords):
                y = col
                found = True
                break
        if not found:
            count_keywords = ['count', 'qty', 'quantity', 'volume']
            for col in num_cols:
                if any(ck in col.lower() for ck in count_keywords):
                    y = col
                    break

        x = text_cols[0]
        bar = _make_bar(df, x, y, f"{y} by {x}")
        if bar:
            charts.append(bar)
        pie = _make_pie(df, x, y, f"{y} Share by {x}")
        if pie:
            charts.append(pie)
        col_chart = _make_column(df, x, y, f"{y} Comparison by {x}")
        if col_chart:
            charts.append(col_chart)
        return charts[:3]

    # Priority 3: Two numeric columns → scatter
    if len(num_cols) >= 2:
        label_col = text_cols[0] if text_cols else None
        scatter = _make_scatter(df, num_cols[0], num_cols[1],
                                label_col,
                                f"{num_cols[0]} vs {num_cols[1]}")
        if scatter:
            charts.append(scatter)
        return charts[:2]

    # Priority 4: Text col only → count bar
    if text_cols and not num_cols:
        col = text_cols[0]
        count_df = df[col].value_counts().reset_index()
        count_df.columns = [col, "Count"]
        bar = _make_bar(count_df, col, "Count", f"Count by {col}")
        if bar:
            charts.append(bar)
        return charts[:2]

    return []
