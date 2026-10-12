import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowUp, ArrowUpRight, ArrowRight, BarChart3, Box, ChevronDown, CircleHelp, Cloud, Code2, Database, Layers3, Menu, Monitor, Moon, Scale, ShieldCheck, Sparkles, Sun, Trash2, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({ meta: [
    { title: "SAP SQL Agent | Company data workspace" },
    { name: "description", content: "Explore your SAP data with Groq Cloud and Local Ollama in a company-branded SQL intelligence workspace." },
    { property: "og:title", content: "SAP SQL Agent | Company data workspace" },
    { property: "og:description", content: "A unified workspace for SAP questions, SQL, data, and execution insights." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
});

function invoke(name: string, ...args: unknown[]) {
  const fn = (window as unknown as Record<string, unknown>)[name];
  if (typeof fn === "function") fn(...args);
}
const queries = ["Who are our top customers?", "Show low stock materials", "Which deliveries are delayed?", "Who owes us money?", "Monthly sales trend this year", "Overdue purchase orders", "Which plant produces the most?", "Compare sales 2025 vs 2026"] as const;
const engines = [
  { key: "groq", name: "Groq Cloud", description: "~2–4s · Smart prompt", badge: "FAST", icon: Zap },
  { key: "ollama", name: "Local Ollama", description: "~90s · Full privacy", badge: "PRIVATE", icon: Monitor },
  { key: "compare", name: "Compare Both", description: "Side-by-side execution", badge: "COMPARE", icon: Scale },
];
function Index() {
  const [theme, setTheme] = useState("dark");
  const [engine, setEngine] = useState("groq");
  const [menuOpen, setMenuOpen] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem("sap-theme");
    if (saved === "light" || saved === "dark") setTheme(saved);
    const script = document.createElement("script");
    script.src = "/static/app.js";
    script.onload = () => setReady(true);
    document.body.appendChild(script);
    return () => script.remove();
  }, []);
  useEffect(() => {
    document.documentElement.dataset["theme"] = theme;
    localStorage.setItem("sap-theme", theme);
  }, [theme]);
  function chooseQuery(text: string) {
    invoke("useQuick", { textContent: text });
    setMenuOpen(false);
  }
  return (
    <div className={`app ${menuOpen ? "menu-open" : ""}`}>
      <aside className="sidebar" aria-label="Workspace navigation">
        <div className="company-brand">
          <div className="logo-card">
            <img
              src="/company-logo.png"
              alt="Automatic - 20 Years of Excellence"
              className="company-logo-img"
            />
          </div>
        </div>
        <div className="workspace-brand"><span className="brand-symbol"><Layers3 size={21} /></span><div><strong>SAP SQL Agent</strong><span>DATA INTELLIGENCE</span></div><span className="version">v1.0</span></div>
        <div className="sidebar-section"><div className="section-label">EXECUTION ENGINE <span>03</span></div>
          <div className="engine-cards">{engines.map(item => <Button key={item.key} variant="engine" id={`engine${item.key.charAt(0).toUpperCase()}${item.key.slice(1)}`} className={`engine-${item.key} ${engine === item.key ? "active" : ""}`} aria-pressed={engine === item.key} disabled={!ready} onClick={() => { setEngine(item.key); invoke("selectEngine", item.key); }}>
            <span className="engine-icon"><item.icon size={19} /></span><span className="engine-info"><span className="engine-name">{item.name}</span><span className="engine-desc">{item.description}</span></span><span className="engine-badge">{item.badge}</span>
          </Button>)}</div>
        </div>
        <div className="sidebar-section quick-section"><div className="section-label">QUICK QUERIES <Sparkles size={12} /></div><div className="quick-list">{queries.map((query, i) => <Button variant="query" className={`quick-item category-${i % 4}`} key={query} onClick={() => chooseQuery(query)} disabled={!ready}><span className="query-dot" /><span>{query}</span><ArrowRight size={13} /></Button>)}</div></div>
        <div className="sidebar-footer"><div className="privacy-note"><ShieldCheck size={15} /><span>Your workspace. Your data.</span></div><div className="theme-row"><span>Appearance</span><div className="theme-selector" aria-label="Appearance"><Button variant="theme" size="icon" title="Light theme" aria-label="Light theme" aria-pressed={theme === "light"} onClick={() => setTheme("light")}><Sun /></Button><Button variant="theme" size="icon" title="Dark theme" aria-label="Dark theme" aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}><Moon /></Button></div></div><div className="profile"><span className="avatar">SP</span><div><strong>Shiv Prasad</strong><span>Company workspace</span></div><ChevronDown size={15} /></div></div>
      </aside>
      <main className="main">
        <header className="chat-header"><div className="header-title"><Button variant="ghost" size="icon" className="mobile-menu" aria-label="Toggle navigation" onClick={() => setMenuOpen(!menuOpen)}><Menu /></Button><span className="header-icon"><Database size={18} /></span><span>SAP workspace <span className="breadcrumb">/</span> <strong>SQL Agent</strong></span></div><div className="header-actions"><span className="engine-pill" id="enginePill">Groq Cloud</span><span className="header-divider" /><Button variant="ghost" size="icon" aria-label="Clear chat" title="Clear chat" onClick={() => invoke("clearChat")}><Trash2 size={16} /></Button></div></header>
        <div className="chat-body" id="chatBody" aria-live="polite">
          <div className="welcome">
            <div className="welcome-art"><div className="art-frame"><Database size={55} strokeWidth={1.25} /></div><span className="art-spark spark-one"><Sparkles size={17} /></span><span className="art-spark spark-two"><Code2 size={17} /></span><span className="art-label"><span className="status-dot" /> SAP INTELLIGENCE</span></div>
            <div className="welcome-eyebrow">YOUR DATA, A CONVERSATION AWAY</div><h1 className="welcome-title">SAP SQL Agent<span className="title-dot">.</span></h1><p className="welcome-sub">Less querying. More clarity.</p><p className="welcome-description">What would you like to explore in your SAP data?</p>
            <div className="suggestions">{[
              { icon: BarChart3, label: "Sales & customers", text: queries[0], color: "sales" },
              { icon: Box, label: "Inventory", text: queries[1], color: "inventory" },
              { icon: Cloud, label: "Deliveries", text: queries[2], color: "delivery" },
              { icon: Scale, label: "Finance", text: queries[3], color: "finance" },
            ].map(item => <Button variant="query" className={`suggestion ${item.color}`} key={item.label} onClick={() => chooseQuery(item.text)} disabled={!ready}><span className="suggestion-top"><span className="suggestion-icon"><item.icon size={18} /></span><ArrowUpRight size={15} /></span><strong>{item.label}</strong><span>{item.text}</span></Button>)}</div>
            <div className="welcome-foot"><ShieldCheck size={13} /><span>SQL validation built into every query</span><span className="foot-separator">·</span><span>Powered by your chosen engine</span></div>
          </div>
        </div>
        <div className="chat-input-wrap"><div className="composer"><div className="composer-top"><Sparkles size={18} /><textarea id="questionInput" className="chat-textarea" aria-label="Question about your SAP data" placeholder="Ask a question about your SAP data…" rows={2} onKeyDown={event => invoke("handleKey", event)} onInput={event => invoke("autoResize", event.currentTarget)} /><Button variant="send" size="icon" id="sendBtn" disabled={!ready} aria-label="Send question" title="Send question" onClick={() => invoke("submitQuestion")}><span id="sendIcon"><ArrowUp size={21} /></span></Button></div><div className="composer-bottom"><span><Zap size={12} />{engines.find(e => e.key === engine)?.name}<ChevronDown size={12} /></span><span className="keyboard-hint">Enter <span>↵</span></span></div></div><div className="input-foot"><span>AI-generated results. Always verify critical data.</span><span><ShieldCheck size={12} /> Read-only queries</span></div></div>
      </main>
    </div>
  );
}
