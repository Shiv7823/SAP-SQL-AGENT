# SAP AI SQL Agent — Enterprise Natural Language Database Assistant

> **Turn everyday business questions into verified SQL queries and executive insights in seconds.**  
> Built for enterprise SAP environments spanning **48 relational tables**, **565 columns**, and **850,000+ business records** across sales, logistics, manufacturing, purchasing, inventory, and finance.

---

## 📑 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Architecture & Execution Pipeline](#-architecture--execution-pipeline)
- [Performance Benchmarks & Optimizations](#-performance-benchmarks--optimizations)
- [Enterprise Data Model & SAP Domains](#-enterprise-data-model--sap-domains)
- [Project Structure](#-project-structure)
- [API Reference](#-api-reference)
- [Installation & Quickstart](#-installation--quickstart)
- [Configuration](#-configuration)
- [Security & Governance](#-security--governance)

---

## 🌟 Overview

The **SAP AI SQL Agent** is a production-grade conversational database assistant designed to solve a fundamental enterprise challenge: **business managers need immediate data insights, but SAP ERP databases are deeply complex, heavily normalized, and protected behind specialized query languages.**

Instead of submitting support tickets or waiting days for business intelligence reports, decision-makers can ask questions in plain English (e.g., *"Who are our biggest suppliers by purchase value?"* or *"Why did sales peak in Q1 2025?"*). The system automatically:

1. Understands the business intent and maps company-specific aliases.
2. Filters schema context down to the relevant business domain (speeding up queries by **45%**).
3. Synthesizes standard SQL using state-of-the-art LLMs (Cloud Groq or Local Ollama).
4. Strictly validates the SQL Abstract Syntax Tree (AST) to prevent syntax errors and prohibit destructive statements.
5. Runs the query safely on the database and explains the tabular results in clear, executive English.

---

## 🚀 Key Features

### 1. Dual-Persona User Experience
- **Business User View**: Sleek, distraction-free interface delivering concise executive answers, formatted data tables, key metrics, and zero technical jargon.
- **Developer View**: Deep diagnostic cockpit offering an 8-stage live pipeline tracker, progressive step polling, AST query inspector, raw SQL generation diffs, and exact execution timings.

### 2. Domain-Specific Schema Filtering (45% Speedup)
- Enterprise databases have dozens of tables. Sending all 48 tables to an LLM overwhelms its context window and causes hallucinations.
- Six curated business domains let users target queries:
  - **Sales & Billing** (10 tables: Orders, Invoices, Pricing, Customers)
  - **Logistics & Delivery** (8 tables: Shipments, Deliveries, Carriers)
  - **Purchasing & Vendors** (12 tables: Purchase Orders, Vendor Invoices, Suppliers)
  - **Production & BOM** (10 tables: Production Orders, BOMs, Operations, Confirmations)
  - **Inventory & Stock** (9 tables: Storage Locations, Goods Movements, Valuation)
  - **Finance & Accounting** (14 tables: GL Postings, Open AR/AP, Financial Clearing)
- Reduces prompt tokens by over 70%, slashing response time from **221.97s down to 121.95s** on local models.

### 3. Hybrid AI Engine & Dual Compare Mode
- **Groq Cloud API**: Ultra-low latency inference (~1.22s response time) using high-speed cloud accelerators.
- **Local Ollama Model**: 100% on-premise, air-gapped data execution for zero cloud data egress and total privacy compliance.
- **Side-by-Side Compare Mode**: Run Groq and Ollama simultaneously on the same question to benchmark SQL accuracy, generated query syntax, and latency differences.

### 4. Analytical "Why" Question Handler
- Standard Text-to-SQL cannot directly answer causal questions (e.g., *"Why did laptop scrap increase in Plant 1100?"*).
- A specialized two-stage analytical handler:
  1. Detects causal query patterns (`why`, `what caused`, `what drove`, `what led to`).
  2. Reformulates the question into an underlying data-retrieval query (`Show scrap quantities and reasons grouped by month and plant`).
  3. Executes the SQL, then passes the multi-dimensional figures to an analytical LLM reasoner to synthesize business drivers.

### 5. AST Validation & Read-Only Safety Guardrails
- Validates all generated SQL via **SQLGlot** before touching the database.
- Prohibits destructive DDL/DML operations (`DROP`, `DELETE`, `UPDATE`, `INSERT`, `ALTER`, `TRUNCATE`).
- Enforces table whitelist checking against verified database catalogs.

### 6. Interactive Chat Bar Stop Button
- Seamlessly morphs the Send button into a ChatGPT/Claude-style **Stop Button** (`⏹️`) during query processing.
- Leverages native browser `AbortController` to immediately terminate in-flight HTTP requests and clear polling intervals when clicked or upon pressing <kbd>Esc</kbd>.

### 7. Zero-Mismatch Startup Schema Validator
- Automatically cross-references schema prompt files against `data.db` upon server boot.
- Eliminates phantom table hallucinations and ensures 100% synchronization between documented schemas and database reality.

---

## 🏗️ Architecture & Execution Pipeline

```mermaid
flowchart TD
    User([Business User / Developer]) -->|Plain English Question| Frontend[Modern Web UI / Chat Interface]
    Frontend -->|HTTP POST /generate-sql| FastAPIServer[FastAPI Backend Server]
    
    subgraph Pipeline [8-Stage Processing Pipeline]
        FastAPIServer --> S1[1. Alias Normalisation]
        S1 --> S2[2. Domain-Filtered Prompt Assembly]
        S2 --> S3[3. LLM Inference Groq Cloud / Local Ollama]
        S3 --> S4[4. SQL Cleaning & Extraction]
        S4 --> S5[5. Result Classification]
        S5 --> S6[6. AST Validation & Whitelist Check]
        S6 --> S7[7. Safe SQLite Database Execution]
        S7 --> S8[8. Executive Answer Narration]
    end
    
    S7 --> DB[(data.db - SAP Database 48 Tables)]
    DB --> S7
    S8 --> Frontend
    Frontend --> User
```

### Detailed Pipeline Stages

| Stage | Name | Description |
| :---: | :--- | :--- |
| **1** | `alias_normalise` | Normalizes user terminology (e.g., *"Pune factory"* → `Plant 1100`, *"US company"* → `CompanyCode 2000`). |
| **2** | `prompt_assembly` | Injects strictly the tables belonging to the active domain, reducing noise and prompt token overhead. |
| **3** | `llm_inference` | Calls Groq Cloud API or Local Ollama instance with zero temperature for deterministic SQL output. |
| **4** | `sql_cleaning` | Strips markdown formatting, comments, backticks, and normalizes spacing. |
| **5** | `result_classification` | Classifies query into categorical groups (aggregation, list, calculation, trend). |
| **6** | `validate_sql` | Parses SQL with SQLGlot AST; verifies syntax, read-only permissions, and table whitelists. |
| **7** | `execute_sql` | Executes query against `data.db` with connection timeouts and row limit caps. |
| **8** | `narrate` | Translates the raw tabular data into an executive summary answering the user's specific business question. |

---

## ⚡ Performance Benchmarks & Optimizations

### 1. Domain-Specific Prompt Optimization
Searching the full 48-table schema versus a focused domain was measured under identical hardware conditions on a private environment:

| Strategy | Tables in Context | LLM Processing Time | Speed Gain | Accuracy |
| :--- | :---: | :---: | :---: | :---: |
| **Full Database Search** | 48 tables | **221.97s** (~3.7 min) | Baseline | Risk of cross-table join confusion |
| **Focused Domain (Purchasing)** | 11 tables | **121.95s** (~2.0 min) | **⚡ 45% Faster (100s saved)** | **100% verified accuracy** |

> **Key Takeaway:** Filtering tables by domain cuts out thousands of lines of irrelevant schema context, eliminating hallucinated foreign keys and speeding up local inference by 100 seconds per query.

### 2. Cloud vs. Local Engine Benchmark

| Metric | Groq Cloud API (`qwen-qwq-32b`) | Local Ollama VM (`qwen2.5-coder:7b`) |
| :--- | :---: | :---: |
| **Inference Time** | **~1.22 seconds** | **~110.20 seconds** |
| **Primary Strength** | Blazing instant speed | 100% on-premise data confidentiality |
| **Network Requirement** | Internet access required | Fully air-gapped / offline capable |
| **Recommended Use** | Real-time executive queries | Highly confidential enterprise deployments |

---

## 🗄️ Enterprise Data Model & SAP Domains

The synthetic enterprise database (`data.db`) models an international laptop manufacturing corporation:
- **3 Manufacturing Plants**: `1100` (Pune, India), `2100` (Austin, USA), `3100` (Leipzig, Germany)
- **3 Company Codes & Currencies**: `1000` (India - INR), `2000` (USA - USD), `3000` (Germany - EUR)
- **Time Horizon**: 2024-01-01 through 2026-09-30
- **Total Scale**: **48 Relational Tables**, **565 Columns**, **853,398 Total Rows**

### Domain Directory

```
📁 SAP Database Modules (48 Tables Total)
├── 🏢 1. Organizational Structure (9 tables)
│   ├── CompanyCode, Plant, SalesOrganization, PurchasingOrganization
│   ├── StorageLocation, CostCenter, ProfitCenter, GLAccountMaster, WorkCenter
├── 📦 2. Master Data (11 tables)
│   ├── MaterialMaster, MaterialPlantData, MaterialValuation, CustomerMaster
│   ├── CustomerCompanyCode, VendorMaster, VendorCompanyCode, PaymentTerms
│   ├── SalesPriceCondition, MovementType, AccountingDocumentType
├── 📈 3. Sales & Distribution [SD] (4 tables)
│   ├── SalesOrderHeader, SalesOrderItem, BillingDocumentHeader, BillingDocumentItem
├── 🚚 4. Logistics & Shipping [LE/SD] (4 tables)
│   ├── DeliveryHeader, DeliveryItem, ShipmentHeader, ShipmentItem
├── 🏭 5. Production Planning [PP] (6 tables)
│   ├── ProductionOrderHeader, ProductionOrderOperation, ProductionOrderComponent
│   ├── ProductionConfirmation, BillOfMaterialHeader, BillOfMaterialItem
├── 🛒 6. Materials Management & Purchasing [MM] (5 tables)
│   ├── PurchaseOrderHeader, PurchaseOrderItem, PurchaseOrderHistory
│   ├── SupplierInvoiceHeader, SupplierInvoiceItem
├── 📊 7. Inventory Management [IM] (3 tables)
│   ├── StockByStorageLocation, MaterialDocumentHeader, MaterialDocumentItem
└── 💰 8. Financial Accounting & Controlling [FI/CO] (6 tables)
    ├── AccountingDocumentHeader, AccountingDocumentLineItem
    ├── CustomerOpenItems, CustomerClearedItems, VendorOpenItems, VendorClearedItems
```

---

## 📂 Project Structure

```
sap-sql-agent-with-api-key/
├── agent.py                     # Core Text-to-SQL agent & LLM invocation
├── api.py                       # FastAPI application & REST route definitions
├── narrator.py                  # Executive answer synthesis & business commentary
├── validator.py                 # SQLGlot AST validation & read-only enforcement
├── dynamic_validator.py         # Dynamic whitelist SQL validator
├── executor.py                  # Safe SQLite execution engine
├── prompt_assembler.py          # Domain-specific prompt builder & alias normalizer
├── timing_logger.py             # Pipeline stage microsecond latency profiler
├── data.db                      # SQLite database (48 tables, 850k+ records)
├── DATABASE_SCHEMA.md           # Exhaustive technical schema reference
├── requirements.txt             # Python dependency manifest
├── .env.example                 # Sample environment configuration
│
├── prompts/
│   ├── domains.py               # Domain table mappings & metadata
│   ├── schema_context.txt       # Full 48-table schema definitions & join paths
│   ├── schema_context_short.txt # Compact single-line schema context
│   ├── system_prompt.txt        # SQL generation instructions & business rules
│   ├── narrator_prompt.txt      # Prompt template for plain English summaries
│   ├── why_handler.py           # Two-stage causal "Why" question reasoner
│   ├── few_shot_examples.txt    # Exemplar query pairings for prompt guidance
│   └── alias_map.json           # Business synonym & plant code mappings
│
├── utils/
│   └── schema_validator.py      # Startup schema validator & consistency checker
│
└── frontend/                    # Modern Vanilla JS/CSS client application
    ├── index.html               # Main application portal
    ├── style.css                # Polished design system (Dark/Light mode)
    ├── app.js                   # Client controller, stop button & timer logic
    ├── company-logo.png         # Brand logo asset
    ├── favicon.png              # Browser favicon
    └── static/                  # Production static assets (app.js, style.css)
```

---

## 📡 API Reference

### 1. `POST /generate-sql`
Translates a business question into SQL, executes it, and returns results with narration and step diagnostics.

**Request Body:**
```json
{
  "question": "What were our top 3 sold laptop models in Germany this year?",
  "domain": "sales",
  "engine": "groq",
  "role": "user"
}
```

**Response Payload:**
```json
{
  "question": "What were our top 3 sold laptop models in Germany this year?",
  "sql": "SELECT MaterialDescription, SUM(OrderQuantity) AS TotalQty FROM SalesOrderItem JOIN MaterialMaster USING (MaterialNumber) JOIN SalesOrderHeader USING (SalesOrderNumber) WHERE CompanyCode = '3000' AND strftime('%Y', OrderDate) = strftime('%Y', 'now') GROUP BY MaterialDescription ORDER BY TotalQty DESC LIMIT 3;",
  "answer": "In Germany for the current year, our top 3 selling models are AC-LAPTOP-PRO (412 units), AC-LAPTOP-AIR (380 units), and AC-WORKSTATION-X (210 units).",
  "data": [
    { "MaterialDescription": "AC-LAPTOP-PRO", "TotalQty": 412 },
    { "MaterialDescription": "AC-LAPTOP-AIR", "TotalQty": 380 },
    { "MaterialDescription": "AC-WORKSTATION-X", "TotalQty": 210 }
  ],
  "steps": [
    { "step": "alias_normalise", "status": "done", "duration_ms": 1.2 },
    { "step": "prompt_assembly", "status": "done", "duration_ms": 2.5 },
    { "step": "llm_inference", "status": "done", "duration_ms": 1120.4 },
    { "step": "validate_sql", "status": "done", "duration_ms": 4.1 },
    { "step": "execute_sql", "status": "done", "duration_ms": 18.2 },
    { "step": "narrate", "status": "done", "duration_ms": 350.6 }
  ],
  "total_duration_ms": 1497.0
}
```

### 2. `GET /schema/validation`
Returns the status of database tables versus documented prompt schema.
```json
{
  "status": "ok",
  "real_table_count": 48,
  "schema_table_count": 48,
  "hallucination_risk": [],
  "undocumented_in_db": []
}
```

### 3. `GET /domains`
Returns the list of domains, icons, colors, descriptions, and table counts for UI chip rendering.

### 4. `GET /timing/latest`
Returns the microsecond execution breakdown of the most recent query for developer analysis.

---

## 🛠️ Installation & Quickstart

### Prerequisites
- Python 3.10 or higher
- SQLite 3 (pre-installed with Python)
- *(Optional)* [Ollama](https://ollama.ai) installed locally for offline privacy mode
- *(Optional)* Free [Groq Cloud API Key](https://console.groq.com) for high-speed cloud inference

### 1. Clone the Repository
```bash
git clone https://github.com/Shiv7823/SAP-SQL-AGENT.git
cd SAP-SQL-AGENT
```

### 2. Create and Activate Virtual Environment
```bash
# Windows
python -m venv venv
.\venv\Scripts\activate

# macOS / Linux
python3 -m venv venv
source venv/bin/activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Configure Environment
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Edit `.env` with your settings:
```ini
# Groq Cloud API Configuration (for sub-2s responses)
GROQ_API_KEY=your_groq_api_key_here
GROQ_MODEL=qwen-qwq-32b

# Local Ollama Configuration (for on-premise privacy mode)
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen2.5-coder:7b
```

### 5. Launch the Application
```bash
uvicorn api:app --reload --port 8000
```
Open your browser and navigate to:
```
http://localhost:8000
```

---

## ⚙️ Configuration

| Variable | Default Value | Description |
| :--- | :--- | :--- |
| `GROQ_API_KEY` | `""` | Groq Cloud API Key. If empty, system automatically routes queries to Ollama. |
| `GROQ_MODEL` | `qwen-qwq-32b` | Model identifier for cloud SQL generation and narration. |
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Endpoint for local or private on-premise Ollama instance. |
| `OLLAMA_MODEL` | `qwen2.5-coder:7b` | Model tag loaded in Ollama. |

---

## 🔒 Security & Governance

1. **Strict Read-Only Execution**: The database connection layer runs SQL under read-only mode. Any query attempting table modifications or schema mutations is intercepted and rejected by the AST validator before execution.
2. **Zero Cloud Egress Option**: For sensitive financial and customer data, selecting the **Local Ollama** engine guarantees that questions, schema fragments, and query results never leave your internal network.
3. **Table Whitelisting**: The agent only generates SQL queries against tables verified in `data.db`. Requests referencing unrecognized tables are caught by schema safety filters.
4. **Denial-of-Service Defense**: In-flight requests can be terminated on-demand by the user using the client **Stop Button**, immediately freeing server and GPU resources.

---

## 📄 License

This project is licensed under the MIT License — see the LICENSE file for details.
