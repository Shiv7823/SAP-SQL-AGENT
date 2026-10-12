// ── State ───────────────────────────────────────────────
let currentRole   = null;   // 'user' | 'developer'
let currentEngine = 'groq';
let isRunning     = false;

// Session stats (dev only)
let sessionStats = { queries: 0, totalMs: 0, success: 0, rows: 0 };

// Countdown timer ref
let countdownInterval = null;

const USER_STEPS = [
  { key: 'alias_normalise',       label: 'Understanding your question...' },
  { key: 'prompt_assembly',       label: 'Preparing context...' },
  { key: 'llm_inference',         label: 'Writing SQL query...' },
  { key: 'sql_cleaning',          label: 'Checking query...' },
  { key: 'validate_sql',          label: 'Validating...' },
  { key: 'execute_sql',           label: 'Running query on database...' },
  { key: 'narrate',               label: 'Preparing your answer...' },
];

const DEV_STEP_META = [
  { key: 'alias_normalise',       label: 'Alias normalisation',    icon: '🔤' },
  { key: 'prompt_assembly',       label: 'Prompt assembly',        icon: '📝' },
  { key: 'llm_inference',         label: 'LLM inference (SQL)',    icon: '🤖' },
  { key: 'sql_cleaning',          label: 'SQL cleaning',           icon: '🧹' },
  { key: 'result_classification', label: 'Result classification',  icon: '🔍' },
  { key: 'validate_sql',          label: 'SQL validation',         icon: '✅' },
  { key: 'execute_sql',           label: 'DB execution',           icon: '🗄️' },
  { key: 'narrate',               label: 'Answer generation',      icon: '💬' },
];

// ── Role selection ──────────────────────────────────────
function setRole(role) {
  currentRole = role;
  try {
    sessionStorage.setItem('sapRole', role);
  } catch (e) {}

  const screen = document.getElementById('roleScreen');
  const app = document.getElementById('appRoot');
  if (screen) screen.style.display = 'none';
  if (app) app.style.display = 'flex';
  applyRole(role);
}

function applyRole(role) {
  const isDev = role === 'developer';

  // Update pill
  const pillText = document.getElementById('rolePillText');
  if (pillText) pillText.textContent = isDev ? 'Developer' : 'User';

  // Engine UI
  const engUser = document.getElementById('engineToggleUser');
  if (engUser) engUser.style.display = isDev ? 'none' : 'flex';

  const engDev = document.getElementById('engineCardsDev');
  if (engDev) engDev.style.display = isDev ? 'flex' : 'none';

  // Dev stats
  const devStats = document.getElementById('devStats');
  if (devStats) devStats.style.display = isDev ? 'block' : 'none';

  // Header subtitle
  const sub = document.getElementById('mainSubtitle');
  if (sub) {
    sub.textContent = isDev
      ? 'Developer mode — full pipeline visibility'
      : 'Type a question in plain English';
  }
}

function switchRole() {
  const screen = document.getElementById('roleScreen');
  const app = document.getElementById('appRoot');
  if (screen) screen.style.display = 'flex';
  if (app) app.style.display = 'none';
}

// ── Engine selection ────────────────────────────────────
function selectEngine(engine) {
  currentEngine = engine;

  // Update user toggle
  document.querySelectorAll('.etog-btn').forEach(b => b.classList.remove('active'));
  if (engine === 'groq') {
    const b = document.getElementById('etogGroq');
    if (b) b.classList.add('active');
  }
  if (engine === 'ollama') {
    const b = document.getElementById('etogOllama');
    if (b) b.classList.add('active');
  }

  // Update dev cards
  document.querySelectorAll('.ecard').forEach(c => c.classList.remove('active'));
  const devCardMap = { groq: 'ecardGroq', ollama: 'ecardOllama', compare: 'ecardCompare' };
  const cardId = devCardMap[engine];
  if (cardId) {
    const card = document.getElementById(cardId);
    if (card) card.classList.add('active');
  }

  // Indicator
  const labels = { groq: '☁️ Groq', ollama: '🖥️ Ollama', compare: '⚖️ Compare' };
  const ind = document.getElementById('engineIndicator');
  if (ind) ind.textContent = labels[engine] || '';
}

// ── Input ───────────────────────────────────────────────
function handleKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    submitQuestion();
  }
}

function autoResize(el) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 120) + 'px';
}

function useQuick(el) {
  const input = document.getElementById('questionInput');
  if (!input) return;
  input.value = el.textContent.trim();
  input.focus();
  autoResize(input);
}

function useQuickDirect(text) {
  const input = document.getElementById('questionInput');
  if (!input) return;
  input.value = text;
  input.focus();
  autoResize(input);
}

function clearChat() {
  const body = document.getElementById('chatBody');
  if (body) {
    body.innerHTML = `
      <div class="empty-state" id="emptyState">
        <div class="empty-icon">🗄️</div>
        <div class="empty-title">Automatic Computing SAP</div>
        <div class="empty-sub">48 tables · Sales · Finance · Purchasing · Production · Inventory</div>
        <div class="empty-chips">
          <span class="empty-chip" onclick="useQuickDirect('Who are our top customers?')">Top customers</span>
          <span class="empty-chip" onclick="useQuickDirect('Which deliveries are delayed?')">Delayed deliveries</span>
          <span class="empty-chip" onclick="useQuickDirect('Who owes us money?')">Open receivables</span>
          <span class="empty-chip" onclick="useQuickDirect('Show low stock materials')">Low stock</span>
        </div>
      </div>`;
  }
  sessionStats = { queries: 0, totalMs: 0, success: 0, rows: 0 };
  updateDevStats();
}

// ── Submit ──────────────────────────────────────────────
async function submitQuestion() {
  const input = document.getElementById('questionInput');
  const question = input?.value?.trim();
  if (!question || isRunning) return;

  isRunning = true;
  input.value = '';
  input.style.height = 'auto';
  const sendBtn = document.getElementById('sendBtn');
  if (sendBtn) sendBtn.disabled = true;

  // Remove empty state
  const es = document.getElementById('emptyState');
  if (es) es.remove();

  appendUserMsg(question);

  if (currentEngine === 'compare' && currentRole === 'developer') {
    await runCompare(question);
  } else {
    await runSingle(question, currentEngine === 'compare' ? 'groq' : currentEngine);
  }

  isRunning = false;
  if (sendBtn) sendBtn.disabled = false;
  scrollBottom();
}

// ── Single run ──────────────────────────────────────────
async function runSingle(question, engine) {
  const isDev = currentRole === 'developer';
  const container = appendAssistantShell(engine, isDev);

  let timerInterval = null;
  let elapsed = 0;
  const timerEl = container.querySelector('.live-timer');

  if (isDev && timerEl) {
    timerInterval = setInterval(() => {
      elapsed += 100;
      const s = (elapsed / 1000).toFixed(1);
      timerEl.textContent = s + 's';
      timerEl.className = 'live-timer' +
        (elapsed > 30000 ? ' slow' : elapsed > 8000 ? ' warn' : '');
    }, 100);
  }

  // Animate user steps
  let stepAnimInterval = null;
  let stepIdx = 0;
  if (!isDev) {
    const stepEls = container.querySelectorAll('.user-step');
    stepAnimInterval = setInterval(() => {
      stepEls.forEach((el, i) => {
        el.classList.remove('active', 'done');
        if (i < stepIdx) el.classList.add('done');
        if (i === stepIdx) el.classList.add('active');
      });
      stepIdx = Math.min(stepIdx + 1, stepEls.length - 1);
    }, 2000);
  }

  try {
    const res = await fetch('/generate-sql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, engine })
    });
    const data = await res.json();

    if (timerInterval) clearInterval(timerInterval);
    if (stepAnimInterval) clearInterval(stepAnimInterval);

    // Handle rate limit specially
    if (!res.ok) {
      const friendly = getFriendlyError(data.detail || JSON.stringify(data));
      renderError(container, friendly);
      return;
    }

    // Fetch timing
    let timing = {};
    try {
      const tr = await fetch('/timing/latest');
      timing = await tr.json();
    } catch {}

    // Update dev stats
    const totalMs = data.timing_ms?.total_api_ms || 0;
    sessionStats.queries++;
    sessionStats.totalMs += totalMs;
    if (data.valid && data.execution_success) sessionStats.success++;
    sessionStats.rows += data.row_count || 0;
    updateDevStats();

    if (isDev) {
      renderDevResult(container, data, timing);
    } else {
      renderUserResult(container, data);
    }

  } catch (err) {
    if (timerInterval) clearInterval(timerInterval);
    if (stepAnimInterval) clearInterval(stepAnimInterval);
    const friendly = getFriendlyError(err.message);
    renderError(container, friendly);
  }
}

// ── DOM: user message ───────────────────────────────────
function appendUserMsg(text) {
  const body = document.getElementById('chatBody');
  if (!body) return;
  const div = document.createElement('div');
  div.className = 'msg msg-user';
  div.innerHTML = `<div class="user-bubble">${escHtml(text)}</div>`;
  body.appendChild(div);
  scrollBottom();
}

// ── DOM: assistant shell ────────────────────────────────
function appendAssistantShell(engine, isDev) {
  const body = document.getElementById('chatBody');
  const dotCls = engine === 'ollama' ? 'assistant-label-dot ollama' : 'assistant-label-dot';
  const engineLabel = engine === 'groq' ? 'Groq Cloud' : 'Local Ollama';

  const div = document.createElement('div');
  div.className = 'msg msg-assistant';

  if (isDev) {
    div.innerHTML = `
      <div class="assistant-label">
        <div class="${dotCls}"></div>
        ${engineLabel}
      </div>
      <div class="dev-card">
        <div class="dev-card-header">
          <div class="dev-card-title">⚙️ Execution Pipeline</div>
          <div class="dev-card-meta" id="pipeTotal">Running...</div>
        </div>
        <div class="live-timer">0.0s</div>
        <div class="pipeline-steps" id="pipeSteps">
          ${DEV_STEP_META.map(s => `
            <div class="pipe-step" id="ps_${s.key}">
              <div class="pipe-dot"></div>
              <div class="pipe-icon">${s.icon}</div>
              <div class="pipe-name">${s.label}</div>
              <div class="pipe-bar-wrap"><div class="pipe-bar" style="width:0%"></div></div>
              <div class="pipe-ms">—</div>
              <div class="pipe-pct">—</div>
            </div>`).join('')}
        </div>
        <div class="thinking-wrap" id="pipeThinking">
          <div class="thinking-dots">
            <div class="td"></div><div class="td"></div><div class="td"></div>
          </div>
          Waiting for response...
        </div>
      </div>
      <div id="devResultArea" style="margin-top:10px"></div>`;
  } else {
    div.innerHTML = `
      <div class="assistant-label">
        <div class="${dotCls}"></div>
        ${engineLabel}
      </div>
      <div class="user-steps">
        ${USER_STEPS.map((s, i) => `
          <div class="user-step ${i === 0 ? 'active' : ''}" id="us_${s.key}">
            <div class="user-step-dot"></div>
            <span>${s.label}</span>
          </div>`).join('')}
      </div>
      <div id="userResultArea" style="margin-top:10px;display:none"></div>`;
  }

  body.appendChild(div);
  scrollBottom();
  return div;
}

// ── Render: user result ─────────────────────────────────
function renderUserResult(container, data) {
  container.querySelectorAll('.user-step').forEach(el => {
    el.classList.remove('active');
    el.classList.add('done');
  });

  const area = container.querySelector('#userResultArea');
  if (!area) return;
  area.style.display = 'block';

  const hasAnswer = data.answer &&
    !data.answer.includes('could not be validated') &&
    !data.answer.includes('database error');

  const answerHtml = hasAnswer
    ? `<div class="user-answer-text">${escHtml(data.answer)}</div>`
    : `<div class="user-answer-text" style="color:var(--text2)">
        ${data.sql === 'CANNOT_GENERATE'
          ? 'Could not find matching data. Try rephrasing your question.'
          : 'No results found for this query.'}
       </div>`;

  const sqlSnippet = data.sql && data.sql !== 'CANNOT_GENERATE' && data.sql !== 'ERROR'
    ? `<div class="details-collapse" id="sqlDetails">
        <div class="sql-wrap">
          <div class="sql-block">${highlightSQL(data.sql)}</div>
        </div>
        <div class="row-count" style="margin-top:8px">${data.row_count || 0} rows returned</div>
      </div>`
    : '';

  area.innerHTML = `
    <div class="user-answer">
      ${answerHtml}
      ${sqlSnippet
        ? `<button class="view-details-btn" onclick="toggleDetails(this)">
             <span id="detailsIcon">▸</span> View SQL details
           </button>
           ${sqlSnippet}`
        : ''}
    </div>`;
}

function toggleDetails(btn) {
  const details = btn.parentElement.querySelector('.details-collapse');
  if (!details) return;
  const isOpen = details.classList.contains('open');
  details.classList.toggle('open', !isOpen);
  const icon = btn.querySelector('#detailsIcon');
  if (icon) icon.textContent = isOpen ? '▸' : '▾';
}

// ── Render: dev result ──────────────────────────────────
function renderDevResult(container, data, timing) {
  const thinking = container.querySelector('#pipeThinking');
  if (thinking) thinking.style.display = 'none';

  const steps = buildStepList(data, timing);
  const total = steps.reduce((s, x) => s + x.ms, 0);
  const totalEl = container.querySelector('#pipeTotal');
  if (totalEl) totalEl.textContent = `${(total/1000).toFixed(2)}s total`;

  const timerEl = container.querySelector('.live-timer');
  if (timerEl) {
    timerEl.textContent = (total/1000).toFixed(2) + 's';
    timerEl.className = 'live-timer';
  }

  const slowest = steps.reduce((a, b) => a.ms > b.ms ? a : b, { key: '', ms: 0 });

  steps.forEach(step => {
    const el = container.querySelector(`#ps_${step.key}`);
    if (!el) return;
    const pct = total > 0 ? (step.ms / total * 100) : 0;
    const barCls = step.ms > 10000 ? 'bar-red' : step.ms > 1000 ? 'bar-amber' : 'bar-green';
    const msLabel = step.ms >= 1000 ? `${(step.ms/1000).toFixed(1)}s` : `${Math.round(step.ms)}ms`;
    const isBottleneck = step.key === slowest.key && step.ms > 500;

    const dot = el.querySelector('.pipe-dot');
    if (dot) dot.className = 'pipe-dot done';
    const name = el.querySelector('.pipe-name');
    if (name) {
      name.className = 'pipe-name done';
      name.innerHTML = step.label + (isBottleneck ? '<span class="bottleneck-badge">BOTTLENECK</span>' : '');
    }
    const bar = el.querySelector('.pipe-bar');
    if (bar) {
      bar.className = `pipe-bar ${barCls}`;
      bar.style.width = Math.max(2, pct) + '%';
    }
    const ms = el.querySelector('.pipe-ms');
    if (ms) ms.textContent = msLabel;
    const p = el.querySelector('.pipe-pct');
    if (p) p.textContent = pct.toFixed(0) + '%';
  });

  const area = container.querySelector('#devResultArea');
  if (!area) return;

  const hasAnswer = data.answer && !data.answer.includes('could not be validated');
  const hasSql    = data.sql && !['ERROR','CANNOT_GENERATE'].includes(data.sql);
  const hasRows   = data.rows && data.rows.length > 0;

  let answerHtml = hasAnswer
    ? `<div class="answer-text">${escHtml(data.answer)}</div>`
    : `<div class="status-msg status-warning">
        <div class="status-icon">⚠️</div>
        <div>${data.sql === 'CANNOT_GENERATE'
          ? 'Could not generate SQL for this question. Try rephrasing.'
          : data.answer || 'No answer generated.'}</div>
      </div>`;

  const sqlHtml = hasSql
    ? `<div class="sql-wrap">
        <div class="sql-block">${highlightSQL(data.sql)}</div>
        <button class="copy-btn" onclick="copySQL(this)">Copy</button>
      </div>`
    : `<div class="status-msg status-warning"><div class="status-icon">⚠️</div><div>No SQL generated</div></div>`;

  let tableHtml = '<div style="padding:8px 0;font-size:13px;color:var(--text3)">No data returned for this query.</div>';
  if (hasRows) {
    const cols = data.columns || Object.keys(data.rows[0]);
    tableHtml = `
      <div class="table-container">
        <table class="data-table">
          <thead><tr>${cols.map(c => `<th>${escHtml(c)}</th>`).join('')}</tr></thead>
          <tbody>${data.rows.map(row =>
            `<tr>${cols.map(c => `<td>${escHtml(String(row[c] ?? ''))}</td>`).join('')}</tr>`
          ).join('')}</tbody>
        </table>
      </div>
      <div class="row-count">${data.row_count} row${data.row_count !== 1 ? 's' : ''} returned</div>`;
  }

  const chartHtml = buildChart(steps);

  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const metaHtml = `
    <div class="meta-row">
      <div class="meta-item">🕐 <strong>${timeStr}</strong></div>
      <div class="meta-item">⚡ <strong>${currentEngine}</strong></div>
      <div class="meta-item">✅ Valid: <strong>${data.valid ? 'Yes' : 'No'}</strong></div>
      <div class="meta-item">📊 Rows: <strong>${data.row_count || 0}</strong></div>
      <div class="meta-item">⏱ Total: <strong>${(steps.reduce((s,x)=>s+x.ms,0)/1000).toFixed(2)}s</strong></div>
    </div>`;

  area.innerHTML = `
    <div class="dev-card">
      <div class="dev-tabs">
        <div class="dev-tab active" onclick="devTab(this,'answer')">Answer</div>
        <div class="dev-tab" onclick="devTab(this,'sql')">SQL</div>
        <div class="dev-tab" onclick="devTab(this,'data')">Data (${data.row_count || 0})</div>
        <div class="dev-tab" onclick="devTab(this,'perf')">Performance</div>
      </div>
      <div class="dev-panel active" data-panel="answer">${answerHtml}</div>
      <div class="dev-panel" data-panel="sql">${sqlHtml}</div>
      <div class="dev-panel" data-panel="data">${tableHtml}</div>
      <div class="dev-panel" data-panel="perf">${chartHtml}</div>
      ${metaHtml}
    </div>`;
}

function devTab(el, panel) {
  const card = el.closest('.dev-card');
  if (!card) return;
  card.querySelectorAll('.dev-tab').forEach(t => t.classList.remove('active'));
  card.querySelectorAll('.dev-panel').forEach(p => p.classList.remove('active'));
  el.classList.add('active');
  const target = card.querySelector(`[data-panel="${panel}"]`);
  if (target) target.classList.add('active');
}

// ── Performance chart ────────────────────────────────────
function buildChart(steps) {
  if (!steps.length) return '<div style="padding:12px;font-size:13px;color:var(--text3)">No timing data.</div>';

  const maxMs = Math.max(...steps.map(s => s.ms), 1);
  const chartColors = ['#1A1A18','#6B6B68','#9B9B98','#7C3AED','#059669','#D97706','#DC2626','#2563EB'];

  const bars = steps.map((step, i) => {
    const heightPct = (step.ms / maxMs * 100);
    const msLabel = step.ms >= 1000 ? `${(step.ms/1000).toFixed(1)}s` : `${Math.round(step.ms)}ms`;
    const shortLabel = step.label.split(' ')[0].replace('(', '').replace(')', '');
    return `
      <div class="chart-bar-group">
        <div class="chart-bar"
          style="height:${heightPct}%;background:${chartColors[i % chartColors.length]}"
          data-tip="${step.label}: ${msLabel}">
        </div>
        <div class="chart-label">${shortLabel}</div>
      </div>`;
  }).join('');

  return `
    <div style="padding-bottom:4px">
      <div style="font-size:11px;color:var(--text3);margin-bottom:8px;text-transform:uppercase;letter-spacing:0.06em">
        Time per pipeline step
      </div>
      <div class="chart-wrap">${bars}</div>
      <div style="font-size:11px;color:var(--text3);margin-top:4px">Hover bars for exact values · Height = relative time</div>
    </div>`;
}

// ── Compare mode ────────────────────────────────────────
async function runCompare(question) {
  const body = document.getElementById('chatBody');
  if (!body) return;
  appendUserMsg(question);

  const wrap = document.createElement('div');
  wrap.className = 'msg msg-assistant';
  wrap.innerHTML = `
    <div class="assistant-label">
      <div class="assistant-label-dot" style="background:var(--amber)"></div>
      Compare Both
    </div>
    <div class="compare-grid">
      <div class="compare-col">
        <div class="compare-header">
          <span>☁️ Groq Cloud</span>
          <span class="compare-time" id="cmpGroqTime">Running...</span>
        </div>
        <div class="compare-body" id="cmpGroqBody">
          <div class="thinking-wrap">
            <div class="thinking-dots"><div class="td"></div><div class="td"></div><div class="td"></div></div>
            Querying Groq...
          </div>
        </div>
      </div>
      <div class="compare-col">
        <div class="compare-header">
          <span>🖥️ Local Ollama</span>
          <span class="compare-time" id="cmpOllamaTime">Running...</span>
        </div>
        <div class="compare-body" id="cmpOllamaBody">
          <div class="thinking-wrap">
            <div class="thinking-dots"><div class="td"></div><div class="td"></div><div class="td"></div></div>
            Querying Ollama...
          </div>
        </div>
      </div>
    </div>`;
  body.appendChild(wrap);
  scrollBottom();

  const [gr, ol] = await Promise.allSettled([
    fetchEngine(question, 'groq'),
    fetchEngine(question, 'ollama')
  ]);

  const groqMs   = gr.status === 'fulfilled' ? (gr.value.timing_ms?.total_api_ms || 0) : Infinity;
  const ollamaMs = ol.status === 'fulfilled' ? (ol.value.timing_ms?.total_api_ms || 0) : Infinity;
  const groqWins = groqMs <= ollamaMs;

  const gb = document.getElementById('cmpGroqBody');
  const gt = document.getElementById('cmpGroqTime');
  if (gr.status === 'fulfilled') {
    if (gt) gt.innerHTML = `${(groqMs/1000).toFixed(2)}s ${groqWins ? '<span class="winner-badge">🏆 FASTER</span>' : ''}`;
    if (gb) gb.innerHTML = renderCompareBody(gr.value);
  } else {
    if (gt) gt.textContent = 'Failed';
    if (gb) gb.innerHTML = `<div class="status-msg status-error"><div class="status-icon">❌</div><div>${getFriendlyError(gr.reason?.message || '').text}</div></div>`;
  }

  const ob = document.getElementById('cmpOllamaBody');
  const ot = document.getElementById('cmpOllamaTime');
  if (ol.status === 'fulfilled') {
    if (ot) ot.innerHTML = `${(ollamaMs/1000).toFixed(2)}s ${!groqWins ? '<span class="winner-badge">🏆 FASTER</span>' : ''}`;
    if (ob) ob.innerHTML = renderCompareBody(ol.value);
  } else {
    if (ot) ot.textContent = 'Failed';
    if (ob) ob.innerHTML = `<div class="status-msg status-error"><div class="status-icon">❌</div><div>${getFriendlyError(ol.reason?.message || '').text}</div></div>`;
  }

  scrollBottom();
}

async function fetchEngine(question, engine) {
  const res = await fetch('/generate-sql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, engine })
  });
  if (!res.ok) throw new Error((await res.json()).detail || 'Failed');
  return res.json();
}

function renderCompareBody(data) {
  const sqlHtml = data.sql && !['ERROR','CANNOT_GENERATE'].includes(data.sql)
    ? `<div class="sql-block" style="font-size:11px;max-height:100px;overflow-y:auto;margin-bottom:8px">${highlightSQL(data.sql)}</div>`
    : `<div class="status-msg status-warning" style="margin-bottom:8px"><div class="status-icon">⚠️</div><div>${data.sql || 'No SQL'}</div></div>`;

  const answer = data.answer
    ? `<div style="font-size:13px;color:var(--text);line-height:1.5">${escHtml(data.answer)}</div>`
    : '';

  const rows = `<div class="row-count" style="margin-top:6px">${data.row_count || 0} rows</div>`;
  return sqlHtml + answer + rows;
}

// ── Step list builder ────────────────────────────────────
function buildStepList(data, timing) {
  const steps = [];
  const timingSteps = timing.steps || [];
  const apiTiming = data.timing_ms || {};

  DEV_STEP_META.forEach(meta => {
    const ts = timingSteps.find(s => s.step === meta.key);
    let ms = ts ? ts.duration_ms : null;

    if (ms === null) {
      const apiMap = {
        validate_sql:  apiTiming.validate_sql_ms,
        execute_sql:   apiTiming.execute_sql_ms,
        narrate:       apiTiming.narrate_ms,
        llm_inference: apiTiming.generate_sql_ms,
      };
      ms = apiMap[meta.key] || null;
    }

    if (ms !== null) steps.push({ ...meta, ms });
  });

  return steps;
}

// ── Error rendering ─────────────────────────────────────
function renderError(container, friendly) {
  const isDev = currentRole === 'developer';

  container.querySelectorAll('.user-step').forEach(el => el.classList.remove('active'));

  const area = container.querySelector(isDev ? '#devResultArea' : '#userResultArea');
  if (area) {
    area.style.display = 'block';
    area.innerHTML = `<div class="status-msg status-${friendly.type}">
      <div class="status-icon">${friendly.icon}</div>
      <div>
        ${escHtml(friendly.text)}
        ${friendly.countdown ? renderCountdown() : ''}
      </div>
    </div>`;

    if (friendly.countdown) startCountdown(area.querySelector('.countdown-bar'));
  }

  if (isDev) {
    const thinking = container.querySelector('#pipeThinking');
    if (thinking) thinking.style.display = 'none';
    const timerEl = container.querySelector('.live-timer');
    if (timerEl) timerEl.textContent = 'Error';
  }
}

function renderCountdown() {
  return `<div class="countdown-wrap">
    <div class="countdown-text" id="cdText">Resets in 60s</div>
    <div class="countdown-bar-bg">
      <div class="countdown-bar" id="cdBar" style="width:100%"></div>
    </div>
  </div>`;
}

function startCountdown(barEl) {
  let secs = 60;
  if (countdownInterval) clearInterval(countdownInterval);
  countdownInterval = setInterval(() => {
    secs--;
    const cdText = document.getElementById('cdText');
    const cdBar  = document.getElementById('cdBar');
    if (cdText) cdText.textContent = `Resets in ${secs}s`;
    if (cdBar)  cdBar.style.width = (secs / 60 * 100) + '%';
    if (secs <= 0) clearInterval(countdownInterval);
  }, 1000);
}

// ── Error messages ──────────────────────────────────────
function getFriendlyError(msg) {
  const m = (msg || '').toLowerCase();

  if (m.includes('429') || m.includes('rate limit') || m.includes('too many requests')) {
    return {
      type: 'warning', icon: '⏳', countdown: true,
      text: 'Groq rate limit reached. The free tier allows 30 requests per minute. Please wait — your query will work after the limit resets in about 60 seconds.'
    };
  }
  if (m.includes('413') || m.includes('payload too large')) {
    return {
      type: 'warning', icon: '📦',
      text: 'This query requires too much context for Groq\'s free tier. Switching to Local Ollama will work but will be slower (~90 seconds).'
    };
  }
  if (m.includes('cannot_generate') || m.includes('cannot generate')) {
    return {
      type: 'warning', icon: '🔍',
      text: 'Could not find matching tables or columns for this question. Try using more specific terms from your database — for example "sales orders", "billing documents", or "stock levels".'
    };
  }
  if (m.includes('connect') || m.includes('refused') || m.includes('unreachable')) {
    return {
      type: 'error', icon: '🔌',
      text: 'Cannot reach the model server. Make sure Ollama is running on your VM. Run: OLLAMA_HOST=0.0.0.0:11434 ollama serve'
    };
  }
  if (m.includes('timeout')) {
    return {
      type: 'warning', icon: '⏱️',
      text: 'Request timed out. The model is still loading — please try again in 30 seconds.'
    };
  }
  if (m.includes('no schema') || m.includes('session not found')) {
    return {
      type: 'info', icon: '📂',
      text: 'Session expired. Please refresh the page.'
    };
  }
  return {
    type: 'error', icon: '❌',
    text: msg || 'An unexpected error occurred. Please try again.'
  };
}

// ── Session stats ────────────────────────────────────────
function updateDevStats() {
  const q = document.getElementById('statQueries');
  if (q) q.textContent = sessionStats.queries;
  const a = document.getElementById('statAvgTime');
  if (a) a.textContent = sessionStats.queries > 0
    ? (sessionStats.totalMs / sessionStats.queries / 1000).toFixed(1) + 's'
    : '—';
  const s = document.getElementById('statSuccess');
  if (s) s.textContent = sessionStats.queries > 0
    ? Math.round(sessionStats.success / sessionStats.queries * 100) + '%'
    : '—';
  const r = document.getElementById('statRows');
  if (r) r.textContent = sessionStats.rows;
}

// ── SQL highlighting ────────────────────────────────────
function highlightSQL(sql) {
  const keywords = /\b(SELECT|FROM|WHERE|JOIN|LEFT|RIGHT|INNER|OUTER|ON|GROUP BY|ORDER BY|HAVING|LIMIT|AS|AND|OR|NOT|IN|IS|NULL|DISTINCT|COUNT|SUM|AVG|MAX|MIN|CASE|WHEN|THEN|ELSE|END|INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|UNION|BY|WITH|COALESCE|strftime|DATE|CAST|LIKE|BETWEEN|EXISTS)\b/gi;
  const strings  = /'([^']*)'/g;
  const numbers  = /\b(\d+\.?\d*)\b/g;
  const comments = /--.*/g;

  return escHtml(sql)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(comments,  m => `<span class="sql-comment">${m}</span>`)
    .replace(strings,   m => `<span class="sql-string">${m}</span>`)
    .replace(keywords,  m => `<span class="sql-keyword">${m}</span>`)
    .replace(numbers,   m => `<span class="sql-number">${m}</span>`);
}

// ── Utilities ────────────────────────────────────
function copySQL(btn) {
  const block = btn.closest('.sql-wrap')?.querySelector('.sql-block');
  if (!block) return;
  const text = block.innerText;
  navigator.clipboard.writeText(text).then(() => {
    btn.textContent = 'Copied!';
    setTimeout(() => btn.textContent = 'Copy', 2000);
  });
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br>');
}

function scrollBottom() {
  const body = document.getElementById('chatBody');
  if (body) {
    requestAnimationFrame(() => { body.scrollTop = body.scrollHeight; });
  }
}

// Explicit window bindings
window.setRole = setRole;
window.applyRole = applyRole;
window.switchRole = switchRole;
window.selectEngine = selectEngine;
window.handleKey = handleKey;
window.autoResize = autoResize;
window.useQuick = useQuick;
window.useQuickDirect = useQuickDirect;
window.clearChat = clearChat;
window.submitQuestion = submitQuestion;
window.toggleDetails = toggleDetails;
window.devTab = devTab;
window.copySQL = copySQL;

// Initialize on DOM ready or immediately if already loaded
function initApp() {
  try {
    const saved = sessionStorage.getItem('sapRole');
    if (saved) {
      setRole(saved);
    }
  } catch (e) {}

  document.addEventListener('dragover', e => e.preventDefault());
  document.addEventListener('drop', e => e.preventDefault());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
