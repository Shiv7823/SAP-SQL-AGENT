/* =========================================================
   SAP SQL Agent — app.js
   Calls FastAPI backend at http://localhost:8000
   Exposes window globals used by the React shell:
     submitQuestion(), selectEngine(), useQuick(),
     clearChat(), handleKey(), autoResize(),
     switchTab(), copySql(), copyAnswer(), setAppTheme()
   ========================================================= */

const API_BASE = "http://localhost:8000";

// ── State ──────────────────────────────────────────────────
let currentEngine = "groq"; // groq | ollama | compare
let isLoading = false;
let chatHistory = [];

// ── Engine Selection ───────────────────────────────────────
window.selectEngine = function (key) {
  currentEngine = key;
  const pill = document.getElementById("enginePill");
  if (pill) {
    const labels = { groq: "Groq Cloud", ollama: "Local Ollama", compare: "Compare Both" };
    pill.textContent = labels[key] || key;
  }
};

// ── Quick Query ────────────────────────────────────────────
window.useQuick = function (el) {
  const text = typeof el === "string" ? el : el?.textContent;
  if (!text) return;
  const input = document.getElementById("questionInput");
  if (input) {
    input.value = text;
    input.dispatchEvent(new Event("input"));
    input.focus();
  }
};

// ── Auto Resize Textarea ───────────────────────────────────
window.autoResize = function (el) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = Math.min(el.scrollHeight, 180) + "px";
};

// ── Handle Enter Key ──────────────────────────────────────
window.handleKey = function (e) {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    window.submitQuestion();
  }
};

// ── Clear Chat ─────────────────────────────────────────────
window.clearChat = function () {
  chatHistory = [];
  const body = document.getElementById("chatBody");
  if (!body) return;
  body.innerHTML = `
    <div class="welcome" style="text-align:center;padding:3rem 1rem;color:var(--text3)">
      <p style="font-size:1.1rem;margin-bottom:0.5rem;font-weight:600;color:var(--foreground)">Chat Cleared</p>
      <p style="font-size:0.85rem">Ask a question about your SAP data to begin analysis.</p>
    </div>`;
};

// ── Submit Question ────────────────────────────────────────
window.submitQuestion = async function () {
  if (isLoading) return;
  const input = document.getElementById("questionInput");
  const question = input?.value?.trim();
  if (!question) return;

  input.value = "";
  if (input.style) input.style.height = "auto";

  isLoading = true;
  setSendLoading(true);

  // Remove welcome screen on first message
  const welcome = document.querySelector(".welcome");
  if (welcome) welcome.remove();

  appendMessage("user", question);

  if (currentEngine === "compare") {
    await runCompare(question);
  } else {
    await runSingle(question, currentEngine);
  }

  isLoading = false;
  setSendLoading(false);
};

// ── Single Engine Run ──────────────────────────────────────
async function runSingle(question, engine) {
  const thinkingId = appendThinking(engine);
  const startTime = Date.now();

  try {
    const res = await fetch(`${API_BASE}/answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, engine }),
    });

    if (!res.ok) throw new Error(`Server error: ${res.status}`);
    const data = await res.json();
    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
    removeThinking(thinkingId);
    appendResult(data, elapsed, engine);
  } catch (err) {
    removeThinking(thinkingId);
    appendError(err.message, engine);
  }
}

// ── Compare Both Engines ───────────────────────────────────
async function runCompare(question) {
  const thinkingId = appendThinking("compare");
  const startTime = Date.now();

  try {
    const [groqRes, ollamaRes] = await Promise.allSettled([
      fetch(`${API_BASE}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, engine: "groq" }),
      }).then(r => r.json()),
      fetch(`${API_BASE}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, engine: "ollama" }),
      }).then(r => r.json()),
    ]);

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
    removeThinking(thinkingId);
    appendCompareResult(
      groqRes.status === "fulfilled" ? groqRes.value : null,
      ollamaRes.status === "fulfilled" ? ollamaRes.value : null,
      elapsed
    );
  } catch (err) {
    removeThinking(thinkingId);
    appendError(err.message, "compare");
  }
}

// ── DOM Helpers ────────────────────────────────────────────
function getBody() {
  return document.getElementById("chatBody");
}

function appendMessage(role, text) {
  const body = getBody();
  if (!body) return;
  const div = document.createElement("div");
  div.className = `chat-message role-${role}`;
  div.innerHTML = `
    <div class="user-bubble">
      <div class="user-bubble-header">
        <span class="user-bubble-role">YOU</span>
      </div>
      <p class="user-bubble-text">${escapeHtml(text)}</p>
    </div>`;
  body.appendChild(div);
  div.scrollIntoView({ behavior: "smooth", block: "end" });
  return div;
}

function appendThinking(engine) {
  const body = getBody();
  if (!body) return null;
  const id = "thinking-" + Date.now();
  const label = engine === "compare"
    ? "Executing on Groq Cloud & Local Ollama simultaneously…"
    : engine === "groq"
      ? "Groq Cloud reasoning & generating SQL…"
      : "Local Ollama executing privately…";

  const div = document.createElement("div");
  div.className = "chat-message role-agent thinking-message";
  div.id = id;
  div.innerHTML = `
    <div class="thinking-card">
      <div class="thinking-spinner"></div>
      <div class="thinking-meta">
        <span class="thinking-title">${label}</span>
        <span class="thinking-sub">Synthesizing SAP schema context and generating query plan</span>
      </div>
    </div>`;
  body.appendChild(div);
  div.scrollIntoView({ behavior: "smooth", block: "end" });
  return id;
}

function removeThinking(id) {
  if (!id) return;
  document.getElementById(id)?.remove();
}

function formatMarkdown(text) {
  if (!text) return "";
  let html = escapeHtml(text);
  // Bold: **text**
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  // Inline code: `code`
  html = html.replace(/`([^`]+)`/g, "<code>$1</code>");

  const lines = html.split("\n");
  let inList = false;
  let inNumList = false;
  let result = [];

  for (let line of lines) {
    line = line.trim();
    if (!line) {
      if (inList) { result.push("</ul>"); inList = false; }
      if (inNumList) { result.push("</ol>"); inNumList = false; }
      continue;
    }
    // Bullet list: - item or * item
    if (line.match(/^[\-\*]\s+(.+)/)) {
      if (!inList) {
        if (inNumList) { result.push("</ol>"); inNumList = false; }
        result.push('<ul class="ans-list">');
        inList = true;
      }
      result.push(`<li>${line.replace(/^[\-\*]\s+/, "")}</li>`);
      continue;
    }
    // Numbered list: 1. item
    if (line.match(/^\d+\.\s+(.+)/)) {
      if (!inNumList) {
        if (inList) { result.push("</ul>"); inList = false; }
        result.push('<ol class="ans-num-list">');
        inNumList = true;
      }
      result.push(`<li>${line.replace(/^\d+\.\s+/, "")}</li>`);
      continue;
    }
    // Normal paragraph
    if (inList) { result.push("</ul>"); inList = false; }
    if (inNumList) { result.push("</ol>"); inNumList = false; }
    result.push(`<p class="ans-p">${line}</p>`);
  }
  if (inList) result.push("</ul>");
  if (inNumList) result.push("</ol>");
  return result.join("");
}

// ── Append Result (Structured LLM Reply + Phase Timing) ─────
function appendResult(data, elapsed, engine) {
  const body = getBody();
  if (!body) return;

  const engineName = engine === "groq" ? "Groq Cloud" : "Local Ollama";
  const engineIcon = engine === "groq" ? "⚡" : "🖥";
  const success = data.execution_success;
  const answer = data.answer || "No answer generated.";
  const sql = data.sql || "";
  const rowCount = data.row_count || 0;
  const rows = data.rows || [];
  const columns = data.columns || [];

  // Phase timings in seconds
  const sqlGen = Number(data.time_sql_generation || 0).toFixed(2);
  const dbExec = Number(data.time_sql_execution || 0).toFixed(2);
  const nlAns = Number(data.time_nl_answer || 0).toFixed(2);
  const totalSec = Number(data.time_total || elapsed).toFixed(2);

  // Compute percentages for visual timeline bar
  const totalNum = Math.max(0.01, parseFloat(totalSec));
  const sqlPct = Math.min(100, Math.max(4, Math.round((parseFloat(sqlGen) / totalNum) * 100)));
  const dbPct = Math.min(100, Math.max(4, Math.round((parseFloat(dbExec) / totalNum) * 100)));
  const nlPct = Math.min(100, Math.max(4, Math.round((parseFloat(nlAns) / totalNum) * 100)));

  const uid = Date.now();
  const div = document.createElement("div");
  div.className = "chat-message role-agent";
  div.innerHTML = `
    <div class="result-bubble">
      <!-- 1. Header Bar -->
      <div class="result-header">
        <div class="result-header-left">
          <span class="engine-tag engine-${engine}">
            <span class="engine-tag-icon">${engineIcon}</span> ${engineName}
          </span>
          ${success
            ? `<span class="status-badge status-ok">✓ ${rowCount} Rows Retrieved</span>`
            : `<span class="status-badge status-fail">⚠ Query Issue</span>`}
          <span class="total-latency-pill">⏱ ${totalSec}s Latency</span>
        </div>
        <div class="result-header-actions">
          <button class="action-btn" onclick="copyAnswer(this)" title="Copy Executive Summary">
            <span>📋 Copy Answer</span>
          </button>
        </div>
      </div>

      <!-- 2. Structured Executive Answer Section -->
      <div class="response-section">
        <div class="section-title">
          <span class="section-indicator">✦</span>
          <span>EXECUTIVE SUMMARY &amp; INSIGHTS</span>
        </div>
        <div class="result-answer-card">
          ${formatMarkdown(answer)}
        </div>
      </div>

      <!-- 3. Phase-Wise Execution Breakdown (User Request) -->
      <div class="response-section phase-breakdown-section">
        <div class="section-title phase-section-title">
          <span class="section-indicator">⚡</span>
          <span>PHASE-WISE EXECUTION BREAKDOWN</span>
          <span class="phase-total-tag">Total Pipeline: <strong>${totalSec}s</strong></span>
        </div>

        <!-- Proportional Execution Timeline Bar -->
        <div class="pipeline-timeline">
          <div class="timeline-bar">
            <div class="timeline-seg seg-sql" style="width: ${sqlPct}%" title="Phase 1: SQL Generation ${sqlGen}s (${sqlPct}%)"></div>
            <div class="timeline-seg seg-db" style="width: ${dbPct}%" title="Phase 2: DB Query ${dbExec}s (${dbPct}%)"></div>
            <div class="timeline-seg seg-nl" style="width: ${nlPct}%" title="Phase 3: NL Narration ${nlAns}s (${nlPct}%)"></div>
          </div>
        </div>

        <!-- 4-Metric Grid -->
        <div class="phase-grid">
          <div class="phase-card phase-sql-card">
            <div class="phase-card-top">
              <span class="phase-icon">🧠</span>
              <span class="phase-badge">${sqlPct}%</span>
            </div>
            <div class="phase-label">1. SQL Generation</div>
            <div class="phase-time">${sqlGen}s</div>
            <div class="phase-desc">Prompt &amp; LLM reasoning</div>
          </div>

          <div class="phase-card phase-db-card">
            <div class="phase-card-top">
              <span class="phase-icon">💾</span>
              <span class="phase-badge">${dbPct}%</span>
            </div>
            <div class="phase-label">2. Database Query</div>
            <div class="phase-time">${dbExec}s</div>
            <div class="phase-desc">SAP SQLite execution</div>
          </div>

          <div class="phase-card phase-nl-card">
            <div class="phase-card-top">
              <span class="phase-icon">💬</span>
              <span class="phase-badge">${nlPct}%</span>
            </div>
            <div class="phase-label">3. NL Synthesis</div>
            <div class="phase-time">${nlAns}s</div>
            <div class="phase-desc">Executive narration</div>
          </div>

          <div class="phase-card phase-total-card">
            <div class="phase-card-top">
              <span class="phase-icon">⚡</span>
              <span class="phase-badge">100%</span>
            </div>
            <div class="phase-label">Total Pipeline</div>
            <div class="phase-time">${totalSec}s</div>
            <div class="phase-desc">End-to-end response</div>
          </div>
        </div>
      </div>

      <!-- 4. Query Data & SQL Explorer Tabs -->
      <div class="explorer-section">
        <div class="explorer-tabs">
          <button class="etab ${rowCount > 0 ? 'active' : ''}" onclick="switchTab(this, 'data-${uid}', 'data')">
            📊 Query Records <span class="tab-count">${rowCount}</span>
          </button>
          <button class="etab ${rowCount === 0 ? 'active' : ''}" onclick="switchTab(this, 'sql-${uid}', 'sql')">
            💻 Generated SQL
          </button>
        </div>

        <div class="etab-panel etab-data ${rowCount > 0 ? 'active' : ''}" style="${rowCount > 0 ? '' : 'display:none;'}">
          <div class="table-toolbar">
            <span class="table-stat">Showing ${Math.min(50, rowCount)} of ${rowCount} records from database</span>
          </div>
          <div class="table-container">
            ${renderTable(rows, columns)}
          </div>
        </div>

        <div class="etab-panel etab-sql ${rowCount === 0 ? 'active' : ''}" style="${rowCount === 0 ? '' : 'display:none;'}">
          <div class="sql-toolbar">
            <span class="sql-dialect">SQLite / SAP ECC &amp; S/4HANA</span>
            <button class="copy-sql-btn" onclick="copySql(this)">
              <span>📋 Copy SQL</span>
            </button>
          </div>
          <pre class="sql-code-block">${escapeHtml(sql)}</pre>
        </div>
      </div>
    </div>`;

  body.appendChild(div);
  div.scrollIntoView({ behavior: "smooth", block: "end" });
}

// ── Append Compare Result ──────────────────────────────────
function appendCompareResult(groqData, ollamaData, elapsed) {
  const body = getBody();
  if (!body) return;
  const div = document.createElement("div");
  div.className = "chat-message role-agent compare-message";

  const groqSec = groqData?.time_total || "-";
  const ollamaSec = ollamaData?.time_total || "-";

  div.innerHTML = `
    <div class="result-bubble compare-bubble">
      <div class="result-header">
        <div class="result-header-left">
          <span class="engine-tag engine-compare">
            <span class="engine-tag-icon">⚖</span> Engine Comparison
          </span>
          <span class="total-latency-pill">⚡ ${elapsed}s Parallel Execution</span>
        </div>
      </div>

      <div class="compare-grid">
        <!-- Groq Column -->
        <div class="compare-col groq-col">
          <div class="compare-col-header">
            <div class="compare-col-title">
              <span>⚡ Groq Cloud (Llama 3.3)</span>
              <span class="compare-col-time">${groqSec}s</span>
            </div>
            <span class="status-badge status-ok">✓ ${groqData?.row_count || 0} rows</span>
          </div>

          <div class="compare-col-body">
            <div class="compare-answer-box">
              ${formatMarkdown(groqData?.answer || "Failed to generate answer.")}
            </div>
            <div class="phase-mini-row">
              <span>🧠 Gen: ${groqData?.time_sql_generation || 0}s</span>
              <span>💾 DB: ${groqData?.time_sql_execution || 0}s</span>
              <span>💬 NL: ${groqData?.time_nl_answer || 0}s</span>
            </div>
            <pre class="sql-code-block small">${escapeHtml(groqData?.sql || "")}</pre>
          </div>
        </div>

        <!-- Ollama Column -->
        <div class="compare-col ollama-col">
          <div class="compare-col-header">
            <div class="compare-col-title">
              <span>🖥 Local Ollama</span>
              <span class="compare-col-time">${ollamaSec}s</span>
            </div>
            <span class="status-badge status-ok">✓ ${ollamaData?.row_count || 0} rows</span>
          </div>

          <div class="compare-col-body">
            <div class="compare-answer-box">
              ${formatMarkdown(ollamaData?.answer || "Failed to generate answer.")}
            </div>
            <div class="phase-mini-row">
              <span>🧠 Gen: ${ollamaData?.time_sql_generation || 0}s</span>
              <span>💾 DB: ${ollamaData?.time_sql_execution || 0}s</span>
              <span>💬 NL: ${ollamaData?.time_nl_answer || 0}s</span>
            </div>
            <pre class="sql-code-block small">${escapeHtml(ollamaData?.sql || "")}</pre>
          </div>
        </div>
      </div>
    </div>`;

  body.appendChild(div);
  div.scrollIntoView({ behavior: "smooth", block: "end" });
}

function appendError(msg, engine) {
  const body = getBody();
  if (!body) return;
  const div = document.createElement("div");
  div.className = "chat-message role-agent";
  div.innerHTML = `
    <div class="result-bubble error-bubble">
      <div class="result-header">
        <span class="engine-tag engine-compare">⚠ Connection Error</span>
      </div>
      <p style="margin:0;font-size:0.9rem;line-height:1.5;">Could not complete query via <strong>${escapeHtml(engine)}</strong>: ${escapeHtml(msg)}</p>
    </div>`;
  body.appendChild(div);
  div.scrollIntoView({ behavior: "smooth", block: "end" });
}

function renderTable(rows, columns) {
  if (!rows || !rows.length) {
    return `<div class="table-empty">No records returned for this query.</div>`;
  }
  const head = columns.map(c => `<th>${escapeHtml(String(c))}</th>`).join("");
  const body = rows.slice(0, 50).map(row =>
    `<tr>${columns.map(c => `<td>${escapeHtml(String(row[c] ?? ""))}</td>`).join("")}</tr>`
  ).join("");
  return `<table class="sap-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

// ── Tab Switching ──────────────────────────────────────────
window.switchTab = function (btn, _id, type) {
  const bubble = btn.closest(".result-bubble");
  if (!bubble) return;
  bubble.querySelectorAll(".etab").forEach(t => t.classList.remove("active"));
  bubble.querySelectorAll(".etab-panel").forEach(p => {
    p.style.display = "none";
    p.classList.remove("active");
  });
  btn.classList.add("active");
  const panel = bubble.querySelector(`.etab-${type}`);
  if (panel) {
    panel.style.display = "block";
    panel.classList.add("active");
  }
};

// ── Copy Helpers ───────────────────────────────────────────
window.copySql = function (btn) {
  const pre = btn.closest(".etab-sql, .compare-col")?.querySelector(".sql-code-block");
  if (!pre) return;
  navigator.clipboard.writeText(pre.textContent || "").then(() => {
    const orig = btn.innerHTML;
    btn.innerHTML = "<span>✓ Copied!</span>";
    setTimeout(() => { btn.innerHTML = orig; }, 2000);
  });
};

window.copyAnswer = function (btn) {
  const bubble = btn.closest(".result-bubble");
  const card = bubble?.querySelector(".result-answer-card");
  if (!card) return;
  navigator.clipboard.writeText(card.innerText || "").then(() => {
    const orig = btn.innerHTML;
    btn.innerHTML = "<span>✓ Copied!</span>";
    setTimeout(() => { btn.innerHTML = orig; }, 2000);
  });
};

function setSendLoading(on) {
  const btn = document.getElementById("sendBtn");
  const icon = document.getElementById("sendIcon");
  if (btn) btn.disabled = on;
  if (icon) {
    icon.innerHTML = on
      ? `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="spin-icon"><circle cx="12" cy="12" r="10" stroke-dasharray="32" stroke-dashoffset="12"/></svg>`
      : `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/></svg>`;
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ── Injected Enhanced Chat Styles ──────────────────────────
const style = document.createElement("style");
style.textContent = `
  /* Message Container */
  .chat-message { display:flex; margin:1.25rem 0; animation:fadeUp 0.25s ease-out; width:100%; }
  .role-user { justify-content:flex-end; }
  .role-agent { justify-content:flex-start; }
  @keyframes fadeUp { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
  .spin-icon { animation:spin 1s linear infinite; }
  @keyframes spin { 100%{transform:rotate(360deg)} }

  /* User Message Bubble */
  .user-bubble {
    max-width:76%;
    padding:0.9rem 1.25rem;
    border-radius:14px 14px 3px 14px;
    background:linear-gradient(135deg, #1E60B5 0%, #154689 100%);
    color:#ffffff;
    box-shadow:0 4px 16px rgba(30, 96, 181, 0.28);
    border:1px solid rgba(255, 255, 255, 0.15);
  }
  .user-bubble-header { display:flex; align-items:center; gap:6px; margin-bottom:4px; }
  .user-bubble-role { font-size:9px; font-weight:800; letter-spacing:0.08em; color:rgba(255, 255, 255, 0.75); }
  .user-bubble-text { font-size:13.5px; line-height:1.5; margin:0; word-break:break-word; }

  /* Thinking Indicator */
  .thinking-card {
    display:flex;
    align-items:center;
    gap:12px;
    padding:1rem 1.3rem;
    background:var(--card);
    border:1px solid var(--border);
    border-radius:12px;
    box-shadow:0 4px 18px var(--shadow);
  }
  .thinking-spinner {
    width:20px;
    height:20px;
    border:2.5px solid rgba(37, 99, 235, 0.2);
    border-top-color:var(--primary);
    border-radius:50%;
    animation:spin 0.8s linear infinite;
    flex-shrink:0;
  }
  .thinking-meta { display:flex; flex-direction:column; gap:2px; }
  .thinking-title { font-size:12px; font-weight:600; color:var(--foreground); }
  .thinking-sub { font-size:10px; color:var(--text3); }

  /* Agent Result Bubble Container */
  .result-bubble {
    width:100%;
    max-width:820px;
    background:var(--card);
    border:1px solid var(--border);
    border-radius:12px;
    padding:1.25rem 1.4rem;
    box-shadow:0 6px 24px var(--shadow);
    display:flex;
    flex-direction:column;
    gap:1.2rem;
  }

  /* Result Header Bar */
  .result-header {
    display:flex;
    align-items:center;
    justify-content:space-between;
    flex-wrap:wrap;
    gap:10px;
    padding-bottom:0.85rem;
    border-bottom:1px solid var(--border);
  }
  .result-header-left { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
  .engine-tag {
    display:inline-flex;
    align-items:center;
    gap:5px;
    font-size:11px;
    font-weight:700;
    padding:4px 9px;
    border-radius:6px;
    letter-spacing:0.02em;
  }
  .engine-groq { background:rgba(37, 99, 235, 0.1); color:#3B82F6; border:1px solid rgba(37, 99, 235, 0.3); }
  .engine-ollama { background:rgba(16, 185, 129, 0.1); color:#10B981; border:1px solid rgba(16, 185, 129, 0.3); }
  .engine-compare { background:rgba(239, 68, 68, 0.1); color:#EF4444; border:1px solid rgba(239, 68, 68, 0.3); }
  .status-badge {
    font-size:10px;
    font-weight:700;
    padding:4px 8px;
    border-radius:6px;
  }
  .status-ok { background:rgba(16, 185, 129, 0.12); color:#10B981; border:1px solid rgba(16, 185, 129, 0.25); }
  .status-fail { background:rgba(239, 68, 68, 0.12); color:#EF4444; border:1px solid rgba(239, 68, 68, 0.25); }
  .total-latency-pill {
    font-size:10px;
    font-weight:600;
    font-family:var(--font-mono);
    color:var(--text2);
    padding:4px 8px;
    border-radius:6px;
    background:var(--surface);
    border:1px solid var(--border);
  }
  .action-btn {
    background:var(--surface);
    border:1px solid var(--border);
    color:var(--text2);
    font-size:10px;
    font-weight:600;
    padding:5px 9px;
    border-radius:6px;
    cursor:pointer;
    transition:all 0.15s;
  }
  .action-btn:hover { color:var(--foreground); border-color:var(--primary); }

  /* Section Headings */
  .section-title {
    display:flex;
    align-items:center;
    gap:6px;
    font-size:10px;
    font-weight:700;
    color:var(--text3);
    letter-spacing:0.06em;
    margin-bottom:0.6rem;
  }
  .section-indicator { color:var(--primary); font-size:12px; }

  /* Executive Answer Box */
  .result-answer-card {
    background:rgba(37, 99, 235, 0.04);
    border:1px solid rgba(37, 99, 235, 0.18);
    border-left:4px solid var(--primary);
    border-radius:8px;
    padding:1rem 1.2rem;
    font-size:13px;
    line-height:1.65;
    color:var(--foreground);
  }
  [data-theme="light"] .result-answer-card {
    background:rgba(30, 96, 181, 0.03);
    border-color:rgba(30, 96, 181, 0.2);
  }
  .ans-p { margin:0 0 0.65rem 0; }
  .ans-p:last-child { margin-bottom:0; }
  .ans-list, .ans-num-list { margin:0.4rem 0 0.65rem 1.4rem; padding:0; }
  .ans-list li, .ans-num-list li { margin-bottom:0.3rem; }
  .result-answer-card strong { color:var(--foreground); font-weight:700; }
  .result-answer-card code { font-family:var(--font-mono); font-size:11px; padding:1px 4px; background:var(--surface); border-radius:3px; }

  /* Phase-Wise Execution Timing Grid & Timeline (User Request) */
  .phase-breakdown-section {
    background:var(--surface);
    border:1px solid var(--border);
    border-radius:10px;
    padding:1rem 1.15rem;
  }
  .phase-section-title { justify-content:space-between; margin-bottom:0.75rem; }
  .phase-total-tag {
    font-family:var(--font-mono);
    font-size:10px;
    color:var(--text2);
    font-weight:500;
  }
  .phase-total-tag strong { color:var(--primary); }

  /* Stacked Timeline Bar */
  .pipeline-timeline {
    width:100%;
    margin-bottom:0.85rem;
  }
  .timeline-bar {
    width:100%;
    height:6px;
    background:var(--card);
    border-radius:4px;
    overflow:hidden;
    display:flex;
  }
  .timeline-seg { height:100%; transition:width 0.4s ease; }
  .seg-sql { background:#3B82F6; }
  .seg-db { background:#10B981; }
  .seg-nl { background:#F59E0B; }

  /* 4-Metric Grid */
  .phase-grid {
    display:grid;
    grid-template-columns:repeat(4, minmax(0, 1fr));
    gap:8px;
  }
  .phase-card {
    background:var(--card);
    border:1px solid var(--border);
    border-radius:8px;
    padding:8px 10px;
    display:flex;
    flex-direction:column;
    gap:3px;
    transition:border-color 0.15s;
  }
  .phase-card:hover { border-color:var(--primary); }
  .phase-card-top {
    display:flex;
    align-items:center;
    justify-content:space-between;
  }
  .phase-icon { font-size:14px; }
  .phase-badge {
    font-size:8px;
    font-weight:700;
    font-family:var(--font-mono);
    color:var(--text3);
    padding:1px 4px;
    background:var(--surface);
    border-radius:3px;
  }
  .phase-label { font-size:9.5px; font-weight:700; color:var(--text2); letter-spacing:0.02em; }
  .phase-time { font-size:14px; font-weight:800; font-family:var(--font-mono); color:var(--foreground); }
  .phase-desc { font-size:8px; color:var(--text3); }

  .phase-sql-card .phase-time { color:#3B82F6; }
  .phase-db-card .phase-time { color:#10B981; }
  .phase-nl-card .phase-time { color:#F59E0B; }
  .phase-total-card .phase-time { color:var(--foreground); }

  /* Query Records & SQL Explorer Tabs */
  .explorer-section {
    border-top:1px solid var(--border);
    padding-top:0.85rem;
  }
  .explorer-tabs {
    display:flex;
    gap:6px;
    margin-bottom:0.75rem;
  }
  .etab {
    background:var(--surface);
    border:1px solid var(--border);
    color:var(--text2);
    font-size:11px;
    font-weight:600;
    padding:6px 12px;
    border-radius:6px;
    cursor:pointer;
    display:inline-flex;
    align-items:center;
    gap:6px;
    transition:all 0.15s;
  }
  .etab:hover { color:var(--foreground); border-color:var(--primary); }
  .etab.active {
    background:var(--primary);
    border-color:var(--primary);
    color:#ffffff;
    box-shadow:0 2px 8px rgba(37, 99, 235, 0.25);
  }
  .tab-count {
    font-size:9px;
    font-family:var(--font-mono);
    padding:1px 5px;
    background:rgba(0, 0, 0, 0.2);
    border-radius:10px;
  }
  .etab.active .tab-count { background:rgba(255, 255, 255, 0.25); }

  /* Data Table */
  .table-toolbar {
    display:flex;
    justify-content:space-between;
    align-items:center;
    margin-bottom:6px;
  }
  .table-stat { font-size:10px; color:var(--text3); font-family:var(--font-mono); }
  .table-container {
    max-height:300px;
    overflow:auto;
    border:1px solid var(--border);
    border-radius:8px;
  }
  .sap-table {
    width:100%;
    border-collapse:collapse;
    font-size:11.5px;
    text-align:left;
  }
  .sap-table th {
    position:sticky;
    top:0;
    background:var(--surface);
    color:var(--text2);
    font-size:10px;
    font-weight:700;
    text-transform:uppercase;
    letter-spacing:0.04em;
    padding:9px 12px;
    border-bottom:1px solid var(--border);
    white-space:nowrap;
    z-index:2;
  }
  .sap-table td {
    padding:8px 12px;
    border-bottom:1px solid var(--border);
    color:var(--foreground);
    white-space:nowrap;
  }
  .sap-table tr:nth-child(even) { background:rgba(255, 255, 255, 0.015); }
  [data-theme="light"] .sap-table tr:nth-child(even) { background:rgba(0, 0, 0, 0.015); }
  .sap-table tr:hover { background:rgba(37, 99, 235, 0.05); }
  .table-empty { padding:1.5rem; text-align:center; color:var(--text3); font-size:12px; }

  /* SQL Block */
  .sql-toolbar {
    display:flex;
    justify-content:space-between;
    align-items:center;
    margin-bottom:6px;
  }
  .sql-dialect { font-size:9.5px; font-weight:700; color:var(--text3); letter-spacing:0.04em; }
  .copy-sql-btn {
    background:var(--surface);
    border:1px solid var(--border);
    color:var(--text2);
    font-size:10px;
    font-weight:600;
    padding:4px 8px;
    border-radius:5px;
    cursor:pointer;
    transition:all 0.15s;
  }
  .copy-sql-btn:hover { color:var(--foreground); border-color:var(--primary); }
  .sql-code-block {
    background:#080C14;
    border:1px solid var(--border);
    border-left:3px solid var(--primary);
    border-radius:8px;
    padding:1rem 1.1rem;
    color:#93C5FD;
    font-family:var(--font-mono);
    font-size:12px;
    line-height:1.6;
    margin:0;
    white-space:pre-wrap;
    word-break:break-word;
    overflow-x:auto;
  }
  [data-theme="light"] .sql-code-block {
    background:#0F172A;
    color:#BAE6FD;
  }
  .sql-code-block.small { font-size:11px; max-height:140px; overflow-y:auto; margin-top:8px; }

  /* Compare Mode Grid */
  .compare-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:6px; }
  .compare-col {
    background:var(--surface);
    border:1px solid var(--border);
    border-radius:10px;
    overflow:hidden;
    display:flex;
    flex-direction:column;
  }
  .compare-col-header {
    display:flex;
    justify-content:space-between;
    align-items:center;
    padding:10px 12px;
    background:rgba(0, 0, 0, 0.1);
    border-bottom:1px solid var(--border);
  }
  .compare-col-title { display:flex; align-items:center; gap:8px; font-size:11px; font-weight:700; color:var(--foreground); }
  .compare-col-time { font-family:var(--font-mono); font-size:10px; color:var(--text3); }
  .compare-col-body { padding:12px; display:flex; flex-direction:column; gap:8px; }
  .compare-answer-box { font-size:12px; line-height:1.55; }
  .phase-mini-row {
    display:flex;
    justify-content:space-between;
    font-size:9.5px;
    font-family:var(--font-mono);
    color:var(--text3);
    padding:4px 6px;
    background:var(--card);
    border-radius:4px;
    border:1px solid var(--border);
  }

  /* Responsive Rules */
  @media(max-width:768px) {
    .phase-grid { grid-template-columns:repeat(2, 1fr); gap:6px; }
    .compare-grid { grid-template-columns:1fr; }
    .user-bubble { max-width:90%; }
    .result-bubble { padding:1rem; }
  }
`;
document.head.appendChild(style);

// ── Theme Switcher ─────────────────────────────────────────
window.setAppTheme = function(theme) {
  document.documentElement.dataset["theme"] = theme;
  localStorage.setItem("sap-theme", theme);
  const lightBtn = document.querySelector('button[title="Light theme"]');
  const darkBtn = document.querySelector('button[title="Dark theme"]');
  if (lightBtn) lightBtn.setAttribute('aria-pressed', theme === 'light');
  if (darkBtn) darkBtn.setAttribute('aria-pressed', theme === 'dark');
};

function initTheme() {
  const saved = localStorage.getItem("sap-theme") || "dark";
  window.setAppTheme(saved);
  const lightBtn = document.querySelector('button[title="Light theme"]');
  const darkBtn = document.querySelector('button[title="Dark theme"]');
  if (lightBtn) lightBtn.onclick = () => window.setAppTheme("light");
  if (darkBtn) darkBtn.onclick = () => window.setAppTheme("dark");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initTheme);
} else {
  initTheme();
}

console.log("[SAP SQL Agent] app.js initialized with Royal Blue theme, executive response styling, and phase-wise execution breakdown.");
