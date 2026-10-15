import re

with open('frontend/app.js', 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update STATIC_DOMAINS to have empty icons
content = re.sub(r'icon:\s*["\'][^"\']+["\'](?=,\s*description:)', 'icon: ""', content)

# 2. Update DEV_STEP_META to have empty icons
content = content.replace("{ key: 'alias_normalise',       label: 'Alias normalisation',    icon: '🔤' }", "{ key: 'alias_normalise',       label: 'Alias normalisation',    icon: '' }")
content = content.replace("{ key: 'prompt_assembly',       label: 'Prompt assembly',        icon: '📝' }", "{ key: 'prompt_assembly',       label: 'Prompt assembly',        icon: '' }")
content = content.replace("{ key: 'llm_inference',         label: 'LLM inference (SQL)',    icon: '🤖' }", "{ key: 'llm_inference',         label: 'LLM inference (SQL)',    icon: '' }")
content = content.replace("{ key: 'sql_cleaning',          label: 'SQL cleaning',           icon: '🧹' }", "{ key: 'sql_cleaning',          label: 'SQL cleaning',           icon: '' }")
content = content.replace("{ key: 'result_classification', label: 'Result classification',  icon: '🔍' }", "{ key: 'result_classification', label: 'Result classification',  icon: '' }")
content = content.replace("{ key: 'validate_sql',          label: 'SQL validation (AST)',   icon: '✅' }", "{ key: 'validate_sql',          label: 'SQL validation (AST)',   icon: '' }")
content = content.replace("{ key: 'execute_sql',           label: 'DB execution',           icon: '🗄️' }", "{ key: 'execute_sql',           label: 'DB execution',           icon: '' }")
content = content.replace("{ key: 'narrate',               label: 'Answer narration',       icon: '💬' }", "{ key: 'narrate',               label: 'Answer narration',       icon: '' }")

# 3. Cancelled messages
content = content.replace("⏹️ Cancelled by user", "Cancelled by user")
content = content.replace("<span>⏹️</span> Query execution stopped by user.", "Query execution stopped by user.")
content = content.replace('<div class="status-icon">⏹️</div>', '<div class="status-icon"></div>')

# 4. Avatar and domain badge
content = content.replace("avatarEl.textContent = isDev ? '⚙️' : '👤';", "// avatar handled via clean SVG")
content = content.replace("${isSelected ? '✓ Selected' : 'Select'}", "${isSelected ? 'Selected' : 'Select'}")
content = content.replace("🎯 Domain Focus (Optional)", "Domain Focus (Optional)")
content = content.replace('<div class="empty-icon">⚙️</div>', '<div class="empty-icon"></div>')
content = content.replace("labels = { groq: '☁️ Groq Cloud', ollama: '🖥️ Local Ollama', compare: '⚖️ Compare Both' };", "labels = { groq: 'Groq Cloud', ollama: 'Local Ollama', compare: 'Compare Both' };")
content = content.replace("⏭️ Skip", "Skip")

# 5. Results & Visualizations
content = content.replace("⚠️ <strong>Data Sent to Cloud AI:</strong>", "<strong>Data Sent to Cloud AI:</strong>")
content = content.replace("🔒 <strong>Zero Data Exposure Protected:</strong>", "<strong>Zero Data Exposure Protected:</strong>")
content = content.replace("📊 Visualizations & Insights", "Visualizations & Insights")
content = content.replace("<span>🔲</span> Standard Grid", "<span>Standard Grid</span>")
content = content.replace("<span>📊</span> Bar Chart", "<span>Bar Chart</span>")
content = content.replace("<span>🍩</span> Donut Share", "<span>Donut Share</span>")
content = content.replace("<span>📶</span> Column", "<span>Column</span>")
content = content.replace("<span>📈</span> Trend", "<span>Trend</span>")
content = content.replace("<span>🎛️</span> Executive Dashboard & Slicers", "<span>Executive Dashboard & Slicers</span>")
content = content.replace("📊 Not enough data variety", "Not enough data variety")
content = content.replace('${aiExposed ? "🤖 AI Summary" : "🔒 Privacy Protected Result"}', '${aiExposed ? "AI Summary" : "Privacy Protected Result"}')
content = content.replace('${aiExposed ? "⚠️ Cloud AI summary" : "🔒 Zero Data Exposure (Local Only)"}', '${aiExposed ? "Cloud AI summary" : "Zero Data Exposure (Local Only)"}')
content = content.replace("🧠 SQL Gen", "SQL Gen")
content = content.replace("🗄 DB Query", "DB Query")
content = content.replace("💬 NL Answer", "NL Answer")
content = content.replace("⚡ Total", "Total")
content = content.replace("📄 SQL Query", "SQL Query")
content = content.replace("📋 Raw Data", "Raw Data")
content = content.replace("⚡ ${elapsed}s", "${elapsed}s")
content = content.replace("✓ ${rowCount} rows", "${rowCount} rows")
content = content.replace("⚠ Failed", "Failed")

# 6. Dev Trace & Compare
content = content.replace("🎛️ Executive SAP Analytics Dashboard", "Executive SAP Analytics Dashboard")
content = content.replace("📥 Export CSV", "Export CSV")
content = content.replace("icon: '🗄️'", "icon: ''")
content = content.replace("⚙️ Execution Pipeline", "Execution Pipeline")
content = content.replace('<div class="status-icon">⚠️</div>', '<div class="status-icon"></div>')
content = content.replace("🕐 <strong>${timeStr}</strong>", "Time: <strong>${timeStr}</strong>")
content = content.replace("⚡ <strong>${currentEngine}</strong>", "Engine: <strong>${currentEngine}</strong>")
content = content.replace("✅ Valid:", "Valid:")
content = content.replace("📊 Rows:", "Rows:")
content = content.replace("⏱ Total:", "Total:")
content = content.replace("🛡️ AST Query Validation & Security", "AST Query Validation & Security")
content = content.replace("🗄️ Database Execution & Telemetry", "Database Execution & Telemetry")
content = content.replace("⏱️ Detailed Pipeline Step Breakdown", "Detailed Pipeline Step Breakdown")
content = content.replace("🔍 Raw Backend Response (JSON)", "Raw Backend Response (JSON)")
content = content.replace("<span>☁️ Groq Cloud</span>", "<span>Groq Cloud</span>")
content = content.replace("<span>🖥️ Local Ollama</span>", "<span>Local Ollama</span>")
content = content.replace('<div class="status-icon">❌</div>', '<div class="status-icon"></div>')
content = content.replace('<div class="status-icon">🔌</div>', '<div class="status-icon"></div>')
content = content.replace("🏆 FASTER", "FASTER")
content = content.replace("icon: '⏳'", "icon: ''")
content = content.replace("icon: '📦'", "icon: ''")
content = content.replace("icon: '🔍'", "icon: ''")
content = content.replace("icon: '🔌'", "icon: ''")
content = content.replace("icon: '⏱️'", "icon: ''")
content = content.replace("icon: '📂'", "icon: ''")
content = content.replace("icon: '❌'", "icon: ''")

# Also ensure cdb-status and msg-domain-tag don't print empty icon gap
content = content.replace("${activeMeta.icon} ${escHtml(activeMeta.label)}", "${escHtml(activeMeta.label)}")
content = content.replace('<span class="cdc-icon">${d.icon}</span>', '')
content = content.replace('<span class="cdb-chip-icon">${d.icon}</span> ', '')
content = content.replace('${domainInfo.icon}', '')

with open('frontend/app.js', 'w', encoding='utf-8') as f:
    f.write(content)

print("Updated emojis in app.js successfully.")
