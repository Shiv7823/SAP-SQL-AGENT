let currentRole   = null;   // 'user' | 'developer'
let currentEngine = 'groq';
let currentDomain = 'all';
let isRunning     = false;

const STATIC_DOMAINS = [
  { key: "all",        label: "All Domains",          icon: "🗄️", description: "Search full database — all 48 tables", color: "#6B6B68", table_count: 48 },
  { key: "sales",      label: "Sales & Billing",      icon: "📈", description: "Orders, invoices, customers, revenue",   color: "#7C3AED", table_count: 10 },
  { key: "logistics",  label: "Logistics & Delivery",  icon: "🚚", description: "Deliveries, shipments, freight costs",   color: "#D97706", table_count: 8 },
  { key: "purchasing", label: "Purchasing & Vendors", icon: "🛒", description: "POs, suppliers, vendor invoices",        color: "#059669", table_count: 12 },
  { key: "production", label: "Production & BOM",     icon: "🏭", description: "Manufacturing orders, BOM, scrap",       color: "#2563EB", table_count: 10 },
  { key: "inventory",  label: "Inventory & Stock",    icon: "📦", description: "Stock levels, movements, valuation",     color: "#DC2626", table_count: 9 },
  { key: "finance",    label: "Finance & Accounting", icon: "💰", description: "GL postings, receivables, payables",     color: "#0891B2", table_count: 14 }
];

let domainMeta = {};
STATIC_DOMAINS.forEach(d => { domainMeta[d.key] = d; });

// Isolated chat history per role
let chatHistory = {
  user: '',
  developer: ''
};

// Session stats (dev only)
let sessionStats = { queries: 0, totalMs: 0, success: 0, rows: 0 };

// Abort controller and timers for stop button support
let activeAbortController = null;
let activeTimerInterval = null;
let activePollInterval = null;
let activeCompareTimers = [];
let activeContainer = null;
let countdownInterval = null;

function setButtonState(running) {
  const sendBtn = document.getElementById('sendBtn');
  if (!sendBtn) return;
  if (running) {
    sendBtn.classList.add('stop-mode');
    sendBtn.setAttribute('title', 'Stop generation (Esc)');
    sendBtn.setAttribute('aria-label', 'Stop generation');
    sendBtn.disabled = false;
    sendBtn.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
        <rect x="4" y="4" width="16" height="16" rx="2.5" ry="2.5"></rect>
      </svg>
    `;
  } else {
    sendBtn.classList.remove('stop-mode');
    sendBtn.setAttribute('title', 'Send message (Enter)');
    sendBtn.setAttribute('aria-label', 'Send message');
    sendBtn.disabled = false;
    sendBtn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <line x1="22" y1="2" x2="11" y2="13"></line>
        <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
      </svg>
    `;
  }
}

function stopExecution() {
  if (!isRunning) return;

  // 1. Abort any active HTTP request
  if (activeAbortController) {
    try {
      activeAbortController.abort('User stopped generation');
    } catch (e) {}
    activeAbortController = null;
  }

  // 2. Clear all intervals
  if (activeTimerInterval) { clearInterval(activeTimerInterval); activeTimerInterval = null; }
  if (activePollInterval)  { clearInterval(activePollInterval);  activePollInterval = null; }
  activeCompareTimers.forEach(t => clearInterval(t));
  activeCompareTimers = [];

  // 3. Mark active container UI as stopped
  if (activeContainer) {
    // Dev pipeline UI
    const timerEl = activeContainer.querySelector('.live-timer');
    if (timerEl) {
      timerEl.classList.remove('warn', 'slow');
      timerEl.style.color = 'var(--text3)';
    }
    const pipeTotal = activeContainer.querySelector('#pipeTotal');
    if (pipeTotal) {
      pipeTotal.innerHTML = '<span style="color:#DC2626;font-weight:600">⏹️ Cancelled by user</span>';
    }
    const pipeThinking = activeContainer.querySelector('#pipeThinking');
    if (pipeThinking) pipeThinking.style.display = 'none';

    // Mark running step as error/stopped
    const runningDot = activeContainer.querySelector('.pipe-dot.running');
    if (runningDot) {
      runningDot.className = 'pipe-dot error';
      const stepRow = runningDot.closest('.pipe-step');
      const name = stepRow?.querySelector('.pipe-name');
      if (name) name.className = 'pipe-name';
    }

    // User loading UI
    const userLoading = activeContainer.querySelector('#userLoading');
    if (userLoading) userLoading.style.display = 'none';

    const userResultArea = activeContainer.querySelector('#userResultArea');
    if (userResultArea) {
      userResultArea.style.display = 'block';
      userResultArea.innerHTML = `
        <div class="user-answer">
          <div class="user-answer-text" style="color:var(--text3);font-style:italic;display:flex;align-items:center;gap:6px">
            <span>⏹️</span> Query execution stopped by user.
          </div>
        </div>`;
    }

    // Dev result area if stopped early
    const devResultArea = activeContainer.querySelector('#devResultArea');
    if (devResultArea && (!devResultArea.innerHTML || devResultArea.style.display === 'none')) {
      devResultArea.style.display = 'block';
      devResultArea.innerHTML = `
        <div class="status-msg status-warning" style="margin-top:10px">
          <div class="status-icon">⏹️</div>
          <div>Execution was cancelled by the user.</div>
        </div>`;
    }

    // Compare mode containers
    const cmpGroqBody = activeContainer.querySelector('[id^="gb_"]');
    const cmpOllamaBody = activeContainer.querySelector('[id^="ob_"]');
    if (cmpGroqBody && cmpGroqBody.querySelector('.thinking-wrap')) {
      cmpGroqBody.innerHTML = '<div class="status-msg status-warning"><div class="status-icon">⏹️</div><div>Stopped by user.</div></div>';
    }
    if (cmpOllamaBody && cmpOllamaBody.querySelector('.thinking-wrap')) {
      cmpOllamaBody.innerHTML = '<div class="status-msg status-warning"><div class="status-icon">⏹️</div><div>Stopped by user.</div></div>';
    }
  }

  // 4. Reset state & restore Send button
  isRunning = false;
  setButtonState(false);
  activeContainer = null;

  const input = document.getElementById('questionInput');
  if (input) input.focus();

  scrollBottom();
}

const DEV_STEP_META = [
  { key: 'alias_normalise',       label: 'Alias normalisation',    icon: '🔤' },
  { key: 'prompt_assembly',       label: 'Prompt assembly',        icon: '📝' },
  { key: 'llm_inference',         label: 'LLM inference (SQL)',    icon: '🤖' },
  { key: 'sql_cleaning',          label: 'SQL cleaning',           icon: '🧹' },
  { key: 'result_classification', label: 'Result classification',  icon: '🔍' },
  { key: 'validate_sql',          label: 'SQL validation (AST)',   icon: '✅' },
  { key: 'execute_sql',           label: 'DB execution',           icon: '🗄️' },
  { key: 'narrate',               label: 'Answer narration',       icon: '💬' },
];

// ── Role selection & Session management ─────────────────
function setRole(role) {
  // If role changes, snapshot current chat first
  if (currentRole && currentRole !== role) {
    saveCurrentChat();
  }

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

  // Update role badge above logout
  const nameEl = document.getElementById('userRoleName');
  if (nameEl) nameEl.textContent = isDev ? 'Developer' : 'Business User';
  const avatarEl = document.getElementById('userRoleAvatar');
  if (avatarEl) avatarEl.textContent = isDev ? '⚙️' : '👤';

  // Engine dropdown options: hide Compare Both for Business User
  const compareOpt = document.getElementById('engineOptCompare');
  if (compareOpt) compareOpt.style.display = isDev ? 'block' : 'none';
  if (!isDev && currentEngine === 'compare') {
    selectEngine('groq');
  } else {
    selectEngine(currentEngine);
  }

  // Suggested queries block: HIDE completely for Business User
  const sugg = document.getElementById('suggestedBlock');
  if (sugg) sugg.style.display = isDev ? 'block' : 'none';

  // Dev stats
  const devStats = document.getElementById('devStats');
  if (devStats) devStats.style.display = isDev ? 'block' : 'none';

  // Header subtitle
  const sub = document.getElementById('mainSubtitle');
  if (sub) {
    sub.textContent = isDev
      ? 'Developer console — full pipeline & telemetry'
      : 'Type a question in plain English';
  }

  // Restore or initialise chat body for this role
  restoreRoleChat(role);
}

function switchRole() {
  const target = currentRole === 'developer' ? 'user' : 'developer';
  setRole(target);
}

function logout() {
  if (typeof countdownInterval !== 'undefined' && countdownInterval) {
    clearInterval(countdownInterval);
    countdownInterval = null;
  }

  // Cancel any in-flight requests and clear active timers
  if (activeAbortController) {
    try { activeAbortController.abort(); } catch (e) {}
    activeAbortController = null;
  }
  if (activeTimerInterval) {
    clearInterval(activeTimerInterval);
    activeTimerInterval = null;
  }
  if (activePollInterval) {
    clearInterval(activePollInterval);
    activePollInterval = null;
  }
  if (activeCompareTimers && activeCompareTimers.length) {
    activeCompareTimers.forEach(t => clearInterval(t));
    activeCompareTimers = [];
  }
  setButtonState(false);

  try {
    sessionStorage.removeItem('sapRole');
    sessionStorage.removeItem('sap_chat_user');
    sessionStorage.removeItem('sap_chat_developer');
  } catch (e) {}

  chatHistory = { user: '', developer: '' };
  currentRole = null;
  isRunning = false;
  sessionStats = { queries: 0, totalMs: 0, success: 0, rows: 0 };
  updateDevStats();

  const chatBody = document.getElementById('chatBody');
  if (chatBody) chatBody.innerHTML = '';

  const input = document.getElementById('questionInput');
  if (input) {
    input.value = '';
    input.style.height = 'auto';
  }

  const screen = document.getElementById('roleScreen');
  const app = document.getElementById('appRoot');
  if (screen) screen.style.display = 'flex';
  if (app) app.style.display = 'none';
}

function saveCurrentChat() {
  if (!currentRole) return;
  const chatBody = document.getElementById('chatBody');
  if (chatBody) {
    chatHistory[currentRole] = chatBody.innerHTML;
    try {
      sessionStorage.setItem('sap_chat_' + currentRole, chatBody.innerHTML);
    } catch (e) {}
  }
}

function restoreRoleChat(role) {
  const chatBody = document.getElementById('chatBody');
  if (!chatBody) return;

  const saved = chatHistory[role] || sessionStorage.getItem('sap_chat_' + role);
  if (saved && saved.trim()) {
    chatBody.innerHTML = saved;
    chatHistory[role] = saved;
  } else {
    chatBody.innerHTML = role === 'developer' ? renderDevEmptyState() : renderUserEmptyState();
    chatHistory[role] = chatBody.innerHTML;
  }
  scrollBottom();
}

function renderDomainPickerHtml() {
  const cardsHtml = STATIC_DOMAINS.map(d => {
    const isSelected = d.key === currentDomain;
    return `
      <div class="chat-domain-card ${isSelected ? 'selected' : ''}" 
           id="cdc_${d.key}" 
           onclick="selectDomain('${d.key}')" 
           role="button" 
           tabindex="0"
           title="Focus on ${escHtml(d.label)}">
        <div class="cdc-header">
          <span class="cdc-icon">${d.icon}</span>
          <span class="cdc-count">${d.table_count} tables</span>
        </div>
        <div class="cdc-title">${escHtml(d.label)}</div>
        <div class="cdc-desc">${escHtml(d.description)}</div>
        <div class="cdc-status">${isSelected ? '✓ Selected' : 'Select'}</div>
      </div>
    `;
  }).join('');

  const activeMeta = domainMeta[currentDomain] || STATIC_DOMAINS[0];
  const isAll = currentDomain === 'all';

  return `
    <div class="chat-domain-box" id="chatDomainBox">
      <div class="cdb-header">
        <div class="cdb-badge">🎯 Domain Focus (Optional)</div>
        <div class="cdb-title">Select a business domain to focus AI exploration</div>
        <div class="cdb-sub">Choosing a domain limits queries to relevant tables for 70% faster answers and higher precision. You can skip anytime to explore all tables.</div>
      </div>
      
      <div class="cdb-grid">
        ${cardsHtml}
      </div>

      <div class="cdb-footer">
        <div class="cdb-status">
          ${isAll 
            ? `<span>Status: Exploring <strong>all 48 tables</strong> (full database).</span>`
            : `<span>Status: Exploring <strong>${activeMeta.icon} ${escHtml(activeMeta.label)}</strong> only (${activeMeta.table_count} tables).</span>`}
        </div>
        <div class="cdb-actions">
          ${!isAll ? `<button class="cdb-skip-btn cdb-reset-btn" onclick="selectDomain('all')">Reset to All</button>` : ''}
          <button class="cdb-skip-btn" onclick="skipDomain()">Skip / Ask directly →</button>
        </div>
      </div>
    </div>
  `;
}

function renderUserEmptyState() {
  return `
    <div class="empty-state" id="emptyState">
      <img src="/company-logo.png" alt="Automatic Infotech" style="height:36px;margin-bottom:12px;object-fit:contain"/>
      <div class="empty-title">SAP Business Assistant</div>
      <div class="empty-sub">Ask questions about your SAP data in plain language.<br>Get clear, direct insights without technical complexity.</div>
    </div>`;
}

function renderDevEmptyState() {
  return `
    <div class="empty-state" id="emptyState">
      <div class="empty-icon">⚙️</div>
      <div class="empty-title">Automatic Computing SAP — Developer Console</div>
      <div class="empty-sub">48 tables · Full pipeline visibility · AST SQL validation · Database telemetry</div>

      <div class="empty-chips" style="margin-top:20px">
        <span class="empty-chip" onclick="useQuickDirect('Who are our top customers?')">Top customers</span>
        <span class="empty-chip" onclick="useQuickDirect('Which deliveries are delayed?')">Delayed deliveries</span>
        <span class="empty-chip" onclick="useQuickDirect('Who owes us money?')">Open receivables</span>
        <span class="empty-chip" onclick="useQuickDirect('Show low stock materials')">Low stock</span>
      </div>
    </div>`;
}

// ── Engine selection ────────────────────────────────────
function selectEngine(engine) {
  currentEngine = engine;

  // Update dropdown select
  const select = document.getElementById('engineSelect');
  if (select && select.value !== engine) {
    select.value = engine;
  }

  // Update badge & speed hint
  const badge = document.getElementById('engineBadgePill');
  const hint = document.getElementById('engineSpeedHint');
  if (engine === 'groq') {
    if (badge) { badge.textContent = 'FAST API'; badge.className = 'engine-badge-pill'; }
    if (hint) { hint.textContent = '~1–2s response'; }
  } else if (engine === 'ollama') {
    if (badge) { badge.textContent = 'PRIVATE VM'; badge.className = 'engine-badge-pill engine-badge-green'; }
    if (hint) { hint.textContent = 'Private network'; }
  } else if (engine === 'compare') {
    if (badge) { badge.textContent = 'PRO'; badge.className = 'engine-badge-pill engine-badge-amber'; }
    if (hint) { hint.textContent = 'Side-by-side run'; }
  }

  // Header indicator
  const labels = { groq: '☁️ Groq Cloud', ollama: '🖥️ Local Ollama', compare: '⚖️ Compare Both' };
  const ind = document.getElementById('engineIndicator');
  if (ind) ind.textContent = labels[engine] || '';
}

// ── Input ───────────────────────────────────────────────
function handleKey(e) {
  if (e.key === 'Escape' && isRunning) {
    e.preventDefault();
    stopExecution();
    return;
  }
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    if (isRunning) {
      stopExecution();
    } else {
      submitQuestion();
    }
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

// ── Domain management ──────────────────────────────────
// ── Domain management (Only above user input bar) ────────
function renderDomainChipsBar() {
  const container = document.querySelector('.cdb-chips-scroll');
  if (!container) return;
  const chipsHtml = STATIC_DOMAINS.map(d => {
    const isThis = d.key === currentDomain;
    const isAll = d.key === 'all';
    return `
      <button type="button" class="cdb-chip ${isThis ? 'active' : ''}" id="chip_${d.key}" onclick="selectDomain('${d.key}')" title="${d.label} (${d.table_count} tables)">
        <span class="cdb-chip-icon">${d.icon}</span> ${isAll ? `All (${d.table_count}t)` : `${d.label.split(' ')[0]} (${d.table_count}t)`}
      </button>
    `;
  }).join('') + `
    <button type="button" class="cdb-chip cdb-chip-skip" onclick="skipDomain()" title="Skip domain selection and explore all tables">
      ⏭️ Skip
    </button>
  `;
  container.innerHTML = chipsHtml;
}

async function loadDomains() {
  renderDomainChipsBar();

  try {
    const res = await fetch('/domains');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.domains)) {
        data.domains.forEach(d => { domainMeta[d.key] = d; });
        renderDomainChipsBar();
      }
    }
  } catch (err) {
    // Non-blocking fallback
  }
}

function selectDomain(domainKey) {
  currentDomain = domainKey;

  // Update in-chat quick chips bar
  document.querySelectorAll('.cdb-chip').forEach(el => {
    el.classList.toggle('active', el.id === `chip_${domainKey}`);
  });

  const meta = domainMeta[domainKey] || STATIC_DOMAINS.find(d => d.key === domainKey) || STATIC_DOMAINS[0];

  // Update input placeholder to show active domain
  const input = document.getElementById('questionInput');
  if (input) {
    input.placeholder = domainKey === 'all'
      ? "Ask anything about your SAP data..."
      : `Ask anything about ${meta.label} (${meta.table_count} tables)...`;
  }

  // Update subtitle
  const subtitle = document.getElementById('mainSubtitle');
  if (subtitle && meta) {
    const roleDesc = currentRole === 'developer'
      ? 'Developer console — full pipeline & telemetry'
      : 'Type a question in plain English';
    subtitle.textContent = domainKey === 'all'
      ? roleDesc
      : `${roleDesc} · ${meta.label}`;
  }

  // Update quick queries based on domain
  updateQuickQueriesForDomain(domainKey);
}

function skipDomain() {
  selectDomain('all');
  const input = document.getElementById('questionInput');
  if (input) {
    input.focus();
    input.placeholder = "Ask anything about your SAP data across all 48 tables...";
  }
}

function toggleDomainPicker() {
  const bar = document.getElementById('chatDomainBar');
  if (bar) {
    bar.scrollIntoView({ behavior: 'smooth' });
  }
}

const DOMAIN_QUICK_QUERIES = {
  all: [
    "Who are our top customers?",
    "Which deliveries are delayed?",
    "Who owes us money?",
    "Show low stock materials",
    "Monthly sales trend this year",
    "Overdue purchase orders",
    "Which plant produces the most?",
    "Compare sales 2025 vs 2026",
  ],
  sales: [
    "Who are our top customers by revenue?",
    "What are our biggest sales orders?",
    "Total billing by customer in 2025",
    "Which customers haven't ordered recently?",
    "Monthly sales trend this year",
    "Sales by company code",
    "Top 10 customers by order value",
    "Compare sales 2025 vs 2026",
  ],
  logistics: [
    "Which deliveries are delayed?",
    "Show pending deliveries",
    "Total freight cost per carrier",
    "Which carrier is cheapest?",
    "Deliveries by plant this month",
    "Show shipments over 1000kg",
    "Which customers have most deliveries?",
    "Average delivery weight by route",
  ],
  purchasing: [
    "Who are our biggest suppliers?",
    "Show overdue purchase orders",
    "Total spend per vendor this year",
    "Which POs are not yet received?",
    "Vendor invoices still open",
    "Materials bought from multiple vendors",
    "Purchasing spend by company code",
    "Which vendors supply multiple plants?",
  ],
  production: [
    "Which production orders have problems?",
    "Which plant produces the most?",
    "Actual vs planned production this year",
    "Show released production orders",
    "Total scrap by material",
    "Labor hours by work center",
    "Which materials are overproduced?",
    "Production orders overdue",
  ],
  inventory: [
    "Show low stock materials",
    "Current stock by plant",
    "Which materials have zero stock?",
    "Total inventory value by plant",
    "Recent goods receipts",
    "Materials below safety stock",
    "Stock movements this week",
    "Which storage location has most stock?",
  ],
  finance: [
    "Who owes us money?",
    "Which suppliers haven't been paid?",
    "Overdue customer invoices",
    "Accounts receivable by customer",
    "Accounts payable by vendor",
    "Open items by company code",
    "GL postings this month",
    "Customers with highest outstanding balance",
  ],
};

function updateQuickQueriesForDomain(domainKey) {
  const queries = DOMAIN_QUICK_QUERIES[domainKey] || DOMAIN_QUICK_QUERIES.all;
  const ql = document.querySelector('.quick-list');
  if (!ql) return;
  ql.innerHTML = queries.map(q => 
    `<div class="quick-item" onclick="useQuick(this)">${q}</div>`
  ).join('');
}

// ── Submit ──────────────────────────────────────────────
async function submitQuestion() {
  const input = document.getElementById('questionInput');
  const question = input?.value?.trim();

  // If already running and user clicks the button (or presses Enter), STOP!
  if (isRunning) {
    stopExecution();
    return;
  }

  if (!question) return;

  isRunning = true;
  setButtonState(true);
  activeAbortController = new AbortController();

  input.value = '';
  input.style.height = 'auto';

  // Remove empty state
  const es = document.getElementById('emptyState');
  if (es) es.remove();

  // Append user bubble once
  appendUserMsg(question);

  try {
    if (currentEngine === 'compare' && currentRole === 'developer') {
      await runCompare(question);
    } else {
      await runSingle(question, currentEngine === 'compare' ? 'groq' : currentEngine);
    }
  } catch (err) {
    if (err.name !== 'AbortError' && !activeAbortController?.signal?.aborted) {
      console.error('Submit error:', err);
    }
  } finally {
    saveCurrentChat();
    isRunning = false;
    setButtonState(false);
    activeAbortController = null;
    activeContainer = null;
    scrollBottom();
  }
}

// ── Single run ──────────────────────────────────────────
async function runSingle(question, engine) {
  const isDev = currentRole === 'developer';
  const container = appendAssistantShell(engine, isDev);
  activeContainer = container;

  let timerInterval = null;
  let pollInterval  = null;
  let elapsed = 0;
  let lastSeenSteps = new Set();

  const timerEl = container.querySelector('.live-timer');

  if (isDev && timerEl) {
    // Live timer
    timerInterval = setInterval(() => {
      elapsed += 100;
      const s = (elapsed / 1000).toFixed(1);
      timerEl.textContent = s + 's';
      timerEl.className = 'live-timer' +
        (elapsed > 30000 ? ' slow' : elapsed > 8000 ? ' warn' : '');
    }, 100);
    activeTimerInterval = timerInterval;

    // Poll for completed steps every 500ms
    // and light up each step as it completes
    pollInterval = setInterval(async () => {
      try {
        const r = await fetch('/timing/latest');
        const timing = await r.json();
        const steps = timing.steps || [];

        steps.forEach(step => {
          if (lastSeenSteps.has(step.step)) return;
          lastSeenSteps.add(step.step);

          // Mark previous step as done, this one as running→done
          const el = container.querySelector(`#ps_${step.step}`);
          if (!el) return;

          // Light up this step
          const dot = el.querySelector('.pipe-dot');
          const name = el.querySelector('.pipe-name');
          if (dot) dot.className = 'pipe-dot done';
          if (name) name.className = 'pipe-name done';

          const msLabel = step.duration_ms >= 1000
            ? `${(step.duration_ms/1000).toFixed(1)}s`
            : `${Math.round(step.duration_ms)}ms`;
          const msEl = el.querySelector('.pipe-ms');
          if (msEl) msEl.textContent = msLabel;

          // Find the next step and set it to running
          const allSteps = DEV_STEP_META.map(m => m.key);
          const currentIdx = allSteps.indexOf(step.step);
          const nextKey = allSteps[currentIdx + 1];
          if (nextKey) {
            const nextEl = container.querySelector(`#ps_${nextKey}`);
            if (nextEl) {
              const nextDot = nextEl.querySelector('.pipe-dot');
              const nextName = nextEl.querySelector('.pipe-name');
              if (nextDot) nextDot.className = 'pipe-dot running';
              if (nextName) nextName.className = 'pipe-name running';
            }
          }
        });

        // Show currently running step
        // (the step after the last completed one)
        if (steps.length > 0 && steps.length < DEV_STEP_META.length) {
          const lastDone = steps[steps.length - 1].step;
          const allKeys = DEV_STEP_META.map(m => m.key);
          const nextIdx = allKeys.indexOf(lastDone) + 1;
          if (nextIdx < allKeys.length) {
            const nextKey = allKeys[nextIdx];
            const nextEl = container.querySelector(`#ps_${nextKey}`);
            if (nextEl) {
              const dot = nextEl.querySelector('.pipe-dot');
              const name = nextEl.querySelector('.pipe-name');
              if (dot && dot.className !== 'pipe-dot done') {
                dot.className = 'pipe-dot running';
                if (name) name.className = 'pipe-name running';
              }
            }
          }
        }

        // Always light up first step immediately
        if (steps.length === 0 && elapsed > 200) {
          const firstEl = container.querySelector(
            `#ps_${DEV_STEP_META[0].key}`
          );
          if (firstEl) {
            const dot = firstEl.querySelector('.pipe-dot');
            const name = firstEl.querySelector('.pipe-name');
            if (dot) dot.className = 'pipe-dot running';
            if (name) name.className = 'pipe-name running';
          }
        }

        // Update currently running step label in header
        const runningDot = container.querySelector('.pipe-dot.running');
        if (runningDot) {
          const stepRow = runningDot.closest('.pipe-step');
          const stepName = stepRow?.querySelector('.pipe-name')?.textContent?.trim();
          const labelEl = container.querySelector('#currentStepLabel');
          if (labelEl && stepName) {
            labelEl.textContent = '▶ ' + stepName;
          }
        }

      } catch {}
    }, 500);
    activePollInterval = pollInterval;
  }

  try {
    const res = await fetch('/generate-sql', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        question, engine, domain: currentDomain 
      }),
      signal: activeAbortController?.signal
    });
    const data = await res.json();

    // Stop intervals
    if (timerInterval) clearInterval(timerInterval);
    if (pollInterval)  clearInterval(pollInterval);
    activeTimerInterval = null;
    activePollInterval  = null;

    if (!res.ok) {
      const friendly = getFriendlyError(data.detail || JSON.stringify(data));
      renderError(container, friendly);
      return;
    }

    // Final timing render
    let timing = {};
    try {
      const tr = await fetch('/timing/latest');
      timing = await tr.json();
    } catch {}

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
    if (pollInterval)  clearInterval(pollInterval);
    activeTimerInterval = null;
    activePollInterval  = null;

    if (err.name === 'AbortError' || activeAbortController?.signal?.aborted) {
      // User cancelled; UI state is updated by stopExecution()
      return;
    }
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

  const domainInfo = domainMeta[currentDomain] || { icon: '🗄️', label: 'All Domains' };
  const domainTagHtml = `
    <div class="msg-domain-tag">
      ${domainInfo.icon}
      <span class="domain-tag-pill">${escHtml(domainInfo.label)}</span>
    </div>`;

  if (isDev) {
    div.innerHTML = `
      <div class="assistant-label">
        <div class="${dotCls}"></div>
        ${engineLabel}
      </div>
      ${domainTagHtml}
      <div class="dev-card">
        <div class="dev-card-header">
          <div class="dev-card-title">⚙️ Execution Pipeline</div>
          <div class="dev-card-meta" id="pipeTotal">
            <span id="currentStepLabel">Starting...</span>
          </div>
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
          Processing query & telemetry...
        </div>
      </div>
      <div id="devResultArea" style="margin-top:10px"></div>`;
  } else {
    div.innerHTML = `
      <div class="assistant-label">
        <div class="${dotCls}"></div>
        ${engineLabel}
      </div>
      ${domainTagHtml}
      <div class="user-loading" id="userLoading">
        <div class="user-loading-dots">
          <div class="td"></div>
          <div class="td"></div>
          <div class="td"></div>
        </div>
        <span class="user-loading-text" id="userLoadingText">
          Working on it...
        </span>
      </div>
      <div id="userResultArea" style="margin-top:10px;display:none"></div>`;
  }

  body.appendChild(div);
  scrollBottom();
  return div;
}

// ── Render: user result ─────────────────────────────────
function renderUserResult(container, data) {
  const loading = container.querySelector('#userLoading');
  if (loading) loading.style.display = 'none';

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
          ? 'Could not find matching data in your SAP database. Please try rephrasing your question.'
          : 'No data found for this question.'}
       </div>`;

  const sqlSnippet = data.sql && data.sql !== 'CANNOT_GENERATE' && data.sql !== 'ERROR'
    ? `<div class="details-collapse" id="sqlDetails">
        <div class="sql-wrap">
          <div class="sql-block">${highlightSQL(data.sql)}</div>
        </div>
        <div class="row-count" style="margin-top:8px">${data.row_count || 0} rows found</div>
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
  const traceHtml = buildBackendTrace(data, timing, steps);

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
        <div class="dev-tab" onclick="devTab(this,'trace')">Backend Trace</div>
      </div>
      <div class="dev-panel active" data-panel="answer">${answerHtml}</div>
      <div class="dev-panel" data-panel="sql">${sqlHtml}</div>
      <div class="dev-panel" data-panel="data">${tableHtml}</div>
      <div class="dev-panel" data-panel="perf">${chartHtml}</div>
      <div class="dev-panel" data-panel="trace">${traceHtml}</div>
      ${metaHtml}
    </div>`;
}

function buildBackendTrace(data, timing, steps) {
  const normQ = data.normalised_question || data.question || '—';
  const valReason = data.validation_reason || data.reason || 'Query passed AST security checks & schema validation.';
  const valStatus = data.valid ? '<span class="trace-tag success">PASSED</span>' : '<span class="trace-tag danger">FAILED</span>';
  const execStatus = data.execution_success ? '<span class="trace-tag success">SUCCESS</span>' : '<span class="trace-tag danger">FAILED</span>';

  const rows = steps.map(s => `
    <tr>
      <td>${s.icon} ${escHtml(s.label)}</td>
      <td>${s.ms >= 1000 ? (s.ms/1000).toFixed(2) + 's' : Math.round(s.ms) + 'ms'}</td>
      <td>${(data.timing_ms?.total_api_ms ? (s.ms / data.timing_ms.total_api_ms * 100).toFixed(0) : '—')}%</td>
    </tr>`).join('');

  return `
    <div class="trace-container">
      <div class="trace-section">
        <div class="trace-title">🛡️ AST Query Validation & Security</div>
        <div class="trace-grid">
          <div class="trace-item">
            <span class="trace-lbl">Validation Status</span>
            <span class="trace-val">${valStatus}</span>
          </div>
          <div class="trace-item">
            <span class="trace-lbl">Security Policy</span>
            <span class="trace-val"><span class="trace-tag info">SELECT Only (Read-Only)</span></span>
          </div>
          <div class="trace-item" style="grid-column: 1 / -1;">
            <span class="trace-lbl">Validator Notes</span>
            <span class="trace-val" style="font-size:12px;color:var(--text2)">${escHtml(valReason)}</span>
          </div>
        </div>
      </div>

      <div class="trace-section">
        <div class="trace-title">🗄️ Database Execution & Telemetry</div>
        <div class="trace-grid">
          <div class="trace-item">
            <span class="trace-lbl">Execution Result</span>
            <span class="trace-val">${execStatus}</span>
          </div>
          <div class="trace-item">
            <span class="trace-lbl">Target Database</span>
            <span class="trace-val">SQLite (data.db · 48 SAP tables)</span>
          </div>
          <div class="trace-item">
            <span class="trace-lbl">Returned Rows</span>
            <span class="trace-val">${data.row_count || 0}</span>
          </div>
          <div class="trace-item">
            <span class="trace-lbl">Execution Latency</span>
            <span class="trace-val">${(data.timing_ms?.execute_sql_ms || 0).toFixed(1)} ms</span>
          </div>
          <div class="trace-item" style="grid-column: 1 / -1;">
            <span class="trace-lbl">Normalised Input</span>
            <span class="trace-val" style="font-size:12px;color:var(--text2)">${escHtml(normQ)}</span>
          </div>
        </div>
      </div>

      <div class="trace-section">
        <div class="trace-title">⏱️ Detailed Pipeline Step Breakdown</div>
        <table class="trace-table">
          <thead>
            <tr><th>Pipeline Stage</th><th>Duration</th><th>Share</th></tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>

      <div class="trace-section">
        <details class="trace-json">
          <summary>🔍 Raw Backend Response (JSON)</summary>
          <pre>${escHtml(JSON.stringify(data, null, 2))}</pre>
        </details>
      </div>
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

  const compareId = 'cmp_' + Date.now();
  const groqTimeId = `gt_${compareId}`;
  const groqBodyId = `gb_${compareId}`;
  const ollamaTimeId = `ot_${compareId}`;
  const ollamaBodyId = `ob_${compareId}`;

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
          <span class="compare-time" id="${groqTimeId}">0.0s</span>
        </div>
        <div class="compare-body" id="${groqBodyId}">
          <div class="thinking-wrap">
            <div class="thinking-dots"><div class="td"></div><div class="td"></div><div class="td"></div></div>
            Querying Groq Cloud...
          </div>
        </div>
      </div>
      <div class="compare-col">
        <div class="compare-header">
          <span>🖥️ Local Ollama</span>
          <span class="compare-time" id="${ollamaTimeId}">0.0s</span>
        </div>
        <div class="compare-body" id="${ollamaBodyId}">
          <div class="thinking-wrap">
            <div class="thinking-dots"><div class="td"></div><div class="td"></div><div class="td"></div></div>
            Querying Local Ollama...
          </div>
        </div>
      </div>
    </div>`;
  body.appendChild(wrap);
  scrollBottom();
  activeContainer = wrap;

  // Independent live timers
  let grElapsed = 0;
  let grFinished = false;
  const grTimer = setInterval(() => {
    if (grFinished) return;
    grElapsed += 100;
    const el = document.getElementById(groqTimeId);
    if (el) el.textContent = (grElapsed / 1000).toFixed(1) + 's';
  }, 100);

  let olElapsed = 0;
  let olFinished = false;
  const olTimer = setInterval(() => {
    if (olFinished) return;
    olElapsed += 100;
    const el = document.getElementById(ollamaTimeId);
    if (el) el.textContent = (olElapsed / 1000).toFixed(1) + 's';
  }, 100);

  activeCompareTimers = [grTimer, olTimer];

  // Independent execution
  let grResult = null;
  let olResult = null;

  const runGroq = fetchEngine(question, 'groq')
    .then(data => {
      grFinished = true;
      clearInterval(grTimer);
      grResult = { success: true, data };
      const gb = document.getElementById(groqBodyId);
      const gt = document.getElementById(groqTimeId);
      const ms = data.timing_ms?.total_api_ms || grElapsed;
      if (gt) gt.textContent = `${(ms/1000).toFixed(2)}s`;
      if (gb) gb.innerHTML = renderCompareBody(data);
    })
    .catch(err => {
      grFinished = true;
      clearInterval(grTimer);
      if (err.name === 'AbortError' || activeAbortController?.signal?.aborted) return;
      grResult = { success: false, error: err };
      const gb = document.getElementById(groqBodyId);
      const gt = document.getElementById(groqTimeId);
      if (gt) gt.textContent = 'Failed';
      if (gb) gb.innerHTML = `<div class="status-msg status-error"><div class="status-icon">❌</div><div>${getFriendlyError(err.message).text}</div></div>`;
    });

  const runOllama = fetchEngine(question, 'ollama')
    .then(data => {
      olFinished = true;
      clearInterval(olTimer);
      olResult = { success: true, data };
      const ob = document.getElementById(ollamaBodyId);
      const ot = document.getElementById(ollamaTimeId);
      const ms = data.timing_ms?.total_api_ms || olElapsed;
      if (ot) ot.textContent = `${(ms/1000).toFixed(2)}s`;
      if (ob) ob.innerHTML = renderCompareBody(data);
    })
    .catch(err => {
      olFinished = true;
      clearInterval(olTimer);
      if (err.name === 'AbortError' || activeAbortController?.signal?.aborted) return;
      olResult = { success: false, error: err };
      const ob = document.getElementById(ollamaBodyId);
      const ot = document.getElementById(ollamaTimeId);
      if (ot) ot.textContent = 'Offline / Failed';
      if (ob) ob.innerHTML = `<div class="status-msg status-warning"><div class="status-icon">🔌</div><div>Local Ollama is not responding. Ensure Ollama is running on port 11434 with model <code>qwen2.5-coder:7b</code>.</div></div>`;
    });

  await Promise.allSettled([runGroq, runOllama]);
  activeCompareTimers = [];

  // If both succeeded, badge the winner
  if (grResult?.success && olResult?.success) {
    const grMs = grResult.data.timing_ms?.total_api_ms || grElapsed;
    const olMs = olResult.data.timing_ms?.total_api_ms || olElapsed;
    const gt = document.getElementById(groqTimeId);
    const ot = document.getElementById(ollamaTimeId);
    if (grMs <= olMs) {
      if (gt) gt.innerHTML = `${(grMs/1000).toFixed(2)}s <span class="winner-badge">🏆 FASTER</span>`;
    } else {
      if (ot) ot.innerHTML = `${(olMs/1000).toFixed(2)}s <span class="winner-badge">🏆 FASTER</span>`;
    }
  }

  scrollBottom();
}

async function fetchEngine(question, engine) {
  const res = await fetch('/generate-sql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question, engine, domain: currentDomain }),
    signal: activeAbortController?.signal
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed with status ${res.status}`);
  }
  return res.json();
}

function renderCompareBody(data) {
  const sqlHtml = data.sql && !['ERROR','CANNOT_GENERATE'].includes(data.sql)
    ? `<div class="sql-wrap" style="margin-bottom:8px">
        <div class="sql-block" style="font-size:11px;max-height:110px;overflow-y:auto">${highlightSQL(data.sql)}</div>
        <button class="copy-btn" onclick="copySQL(this)">Copy</button>
       </div>`
    : `<div class="status-msg status-warning" style="margin-bottom:8px"><div class="status-icon">⚠️</div><div>${data.sql || 'No SQL'}</div></div>`;

  const answer = data.answer
    ? `<div style="font-size:13px;color:var(--text);line-height:1.5;margin-bottom:8px">${escHtml(data.answer)}</div>`
    : '';

  const t = data.timing_ms || {};
  const timingDetails = `
    <div style="font-size:11px;color:var(--text3);display:flex;gap:10px;flex-wrap:wrap;border-top:1px solid var(--border);padding-top:6px;margin-top:6px">
      <span>Gen: <strong>${Math.round(t.generate_sql_ms || 0)}ms</strong></span>
      <span>Val: <strong>${Math.round(t.validate_sql_ms || 0)}ms</strong></span>
      <span>DB: <strong>${Math.round(t.execute_sql_ms || 0)}ms</strong></span>
      <span>Narrate: <strong>${Math.round(t.narrate_ms || 0)}ms</strong></span>
      <span>Rows: <strong>${data.row_count || 0}</strong></span>
    </div>`;

  return sqlHtml + answer + timingDetails;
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
  const loading = container.querySelector('#userLoading');
  if (loading) loading.style.display = 'none';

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

function clearChat() {
  if (currentRole) {
    chatHistory[currentRole] = '';
    try {
      sessionStorage.removeItem('sap_chat_' + currentRole);
    } catch (e) {}
  }
  const chatBody = document.getElementById('chatBody');
  if (chatBody) chatBody.innerHTML = '';
}

// Explicit window bindings
window.setRole = setRole;
window.applyRole = applyRole;
window.switchRole = switchRole;
window.logout = logout;
window.handleLogout = logout;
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
window.selectDomain = selectDomain;
window.skipDomain = skipDomain;
window.toggleDomainPicker = toggleDomainPicker;

// Initialize on DOM ready or immediately if already loaded
function initApp() {
  try {
    chatHistory.user = sessionStorage.getItem('sap_chat_user') || '';
    chatHistory.developer = sessionStorage.getItem('sap_chat_developer') || '';
    const savedRole = sessionStorage.getItem('sapRole');
    if (savedRole) {
      setRole(savedRole);
    }
  } catch (e) {}

  loadDomains();

  document.addEventListener('dragover', e => e.preventDefault());
  document.addEventListener('drop', e => e.preventDefault());
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
