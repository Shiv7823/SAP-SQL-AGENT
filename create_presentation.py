import os
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE

def build_deck():
    prs = Presentation()
    # 16:9 widescreen layout
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]

    # Professional Color Palette
    NAVY = RGBColor(15, 23, 42)          # #0F172A Dark Slate/Navy
    SLATE_BG = RGBColor(248, 250, 252)   # #F8FAFC Off-white canvas
    BORDER = RGBColor(226, 232, 240)     # #E2E8F0 Subtle border
    TEXT_MAIN = RGBColor(30, 41, 59)     # #1E293B Primary text
    TEXT_MUTED = RGBColor(100, 116, 139) # #64748B Secondary text
    
    PRIMARY_BLUE = RGBColor(37, 99, 235) # #2563EB Tech Blue
    ACCENT_GREEN = RGBColor(16, 185, 129)# #10B981 Emerald
    ACCENT_RED = RGBColor(220, 38, 38)   # #DC2626 Coral Red
    ACCENT_PURPLE = RGBColor(124, 58, 237)# #7C3AED Indigo/Purple
    ACCENT_AMBER = RGBColor(217, 119, 6) # #D97706 Amber
    WHITE = RGBColor(255, 255, 255)

    user_uploaded_dir = Path(r"C:\Users\Shivprasad.Vanshete\.gemini\antigravity-ide\brain\5920714f-59dd-48e6-bf58-7ba0a048e5c4\.user_uploaded")
    img1 = user_uploaded_dir / "media_1791801615597.png" # All Domains (221.97s)
    img2 = user_uploaded_dir / "media_1791801640310.png" # Purchasing Domain (121.95s)
    img3 = user_uploaded_dir / "media_1791802201382.png" # Compare Both (1.22s vs 110.20s)

    def add_header(slide, title_text, category_tag="SAP AI DATA ASSISTANT"):
        # Category Tag
        cat_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.35), Inches(11.7), Inches(0.3))
        tf_c = cat_box.text_frame
        tf_c.word_wrap = True
        tf_c.margin_left = tf_c.margin_top = tf_c.margin_right = tf_c.margin_bottom = 0
        p_c = tf_c.paragraphs[0]
        p_c.text = category_tag.upper()
        p_c.font.size = Pt(10)
        p_c.font.bold = True
        p_c.font.color.rgb = PRIMARY_BLUE

        # Main Title
        t_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.65), Inches(11.7), Inches(0.55))
        tf = t_box.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        p = tf.paragraphs[0]
        p.text = title_text
        p.font.size = Pt(21)
        p.font.bold = True
        p.font.color.rgb = NAVY

    # ==============================================================
    # SLIDE 1: Title Slide (Executive Dark Theme)
    # ==============================================================
    slide1 = prs.slides.add_slide(blank_layout)
    bg1 = slide1.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(7.5))
    bg1.fill.solid()
    bg1.fill.fore_color.rgb = NAVY
    bg1.line.color.rgb = NAVY

    card_hero = slide1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(1.1), Inches(11.733), Inches(5.3))
    card_hero.fill.solid()
    card_hero.fill.fore_color.rgb = RGBColor(30, 41, 59)
    card_hero.line.color.rgb = RGBColor(51, 65, 85)

    tf_hero = card_hero.text_frame
    tf_hero.word_wrap = True
    tf_hero.margin_left = Inches(0.8)
    tf_hero.margin_right = Inches(0.8)
    tf_hero.margin_top = Inches(0.9)

    p = tf_hero.paragraphs[0]
    p.text = "ENTERPRISE DATA INTELLIGENCE"
    p.font.size = Pt(12)
    p.font.bold = True
    p.font.color.rgb = ACCENT_GREEN
    p.space_after = Pt(14)

    p2 = tf_hero.add_paragraph()
    p2.text = "SAP Text-to-SQL Assistant"
    p2.font.size = Pt(38)
    p2.font.bold = True
    p2.font.color.rgb = WHITE
    p2.space_after = Pt(12)

    p3 = tf_hero.add_paragraph()
    p3.text = "Turning Everyday Business Questions into Instant Database Answers"
    p3.font.size = Pt(18)
    p3.font.color.rgb = RGBColor(203, 213, 225)
    p3.space_after = Pt(26)

    p4 = tf_hero.add_paragraph()
    p4.text = "Project Architecture  •  Domain Speed Optimization (45% Faster)  •  Cloud vs. Local Benchmarks"
    p4.font.size = Pt(13)
    p4.font.color.rgb = RGBColor(148, 163, 184)

    # ==============================================================
    # SLIDE 2: What is This Project? (Problem vs. Solution)
    # ==============================================================
    slide2 = prs.slides.add_slide(blank_layout)
    add_header(slide2, "What is this Project? Simple Answers for Busy Decision Makers", "Project Overview")

    # Left: The Challenge
    c_prob = slide2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(1.5), Inches(5.7), Inches(5.4))
    c_prob.fill.solid()
    c_prob.fill.fore_color.rgb = SLATE_BG
    c_prob.line.color.rgb = BORDER

    tf_p = c_prob.text_frame
    tf_p.word_wrap = True
    tf_p.margin_left = Inches(0.35)
    tf_p.margin_right = Inches(0.35)
    tf_p.margin_top = Inches(0.35)

    p = tf_p.paragraphs[0]
    p.text = "❌  The Traditional Problem"
    p.font.size = Pt(18)
    p.font.bold = True
    p.font.color.rgb = ACCENT_RED
    p.space_after = Pt(16)

    prob_bullets = [
        ("Complex Technical Tables: ", "SAP ERP data is split across 48+ cryptic tables with technical names (like EKKO, BSEG, VBAK) that only specialized developers understand."),
        ("Slow Information Flow: ", "When managers need a simple number or report, they must raise IT tickets or wait days for BI teams to write custom scripts."),
        ("No Self-Service: ", "Non-technical executives cannot write complex SQL database queries on their own."),
        ("Risk of Misinterpretation: ", "Manual SQL queries written under tight deadlines frequently have missing filters, leading to inaccurate numbers.")
    ]
    for title, desc in prob_bullets:
        p = tf_p.add_paragraph()
        r1 = p.add_run()
        r1.text = "• " + title
        r1.font.bold = True
        r1.font.size = Pt(13)
        r1.font.color.rgb = NAVY
        r2 = p.add_run()
        r2.text = desc
        r2.font.size = Pt(12)
        r2.font.color.rgb = TEXT_MUTED
        p.space_after = Pt(10)

    # Right: The Solution
    c_sol = slide2.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(6.8), Inches(1.5), Inches(5.7), Inches(5.4))
    c_sol.fill.solid()
    c_sol.fill.fore_color.rgb = RGBColor(236, 253, 245)
    c_sol.line.color.rgb = RGBColor(167, 243, 208)

    tf_s = c_sol.text_frame
    tf_s.word_wrap = True
    tf_s.margin_left = Inches(0.35)
    tf_s.margin_right = Inches(0.35)
    tf_s.margin_top = Inches(0.35)

    p = tf_s.paragraphs[0]
    p.text = "✅  Our AI Solution"
    p.font.size = Pt(18)
    p.font.bold = True
    p.font.color.rgb = RGBColor(5, 150, 105)
    p.space_after = Pt(16)

    sol_bullets = [
        ("Ask in Plain Everyday Words: ", "Type natural questions like 'Who are our biggest suppliers?' or 'Who owes us money?' directly into a friendly chat window."),
        ("Automated SQL Generation: ", "The AI reads the question, connects the right database tables, and writes the exact query automatically in seconds."),
        ("Guaranteed Safety: ", "Strict 100% read-only security ensures no company data can ever be modified, edited, or deleted."),
        ("Clear Business Summaries: ", "Rather than raw confusing rows, the system provides a clean human-readable narrative with totals, rankings, and currency symbols.")
    ]
    for title, desc in sol_bullets:
        p = tf_s.add_paragraph()
        r1 = p.add_run()
        r1.text = "• " + title
        r1.font.bold = True
        r1.font.size = Pt(13)
        r1.font.color.rgb = NAVY
        r2 = p.add_run()
        r2.text = desc
        r2.font.size = Pt(12)
        r2.font.color.rgb = TEXT_MUTED
        p.space_after = Pt(10)

    # ==============================================================
    # SLIDE 3: Professional Architecture (3-Tier Enterprise Design)
    # ==============================================================
    slide3 = prs.slides.add_slide(blank_layout)
    add_header(slide3, "System Architecture: 3-Tier Enterprise Workflow", "End-to-End Architecture")

    # Tier 1: User Experience Layer
    t1_box = slide3.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(1.4), Inches(11.733), Inches(1.5))
    t1_box.fill.solid()
    t1_box.fill.fore_color.rgb = RGBColor(239, 246, 255) # Light blue
    t1_box.line.color.rgb = RGBColor(191, 219, 254)
    t1_box.line.width = Pt(1.5)

    tf_t1 = t1_box.text_frame
    tf_t1.word_wrap = True
    tf_t1.margin_left = Inches(0.3)
    tf_t1.margin_top = Inches(0.18)

    p = tf_t1.paragraphs[0]
    p.text = "LAYER 1: USER EXPERIENCE (Plain English Web Portal)"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = PRIMARY_BLUE
    p.space_after = Pt(4)

    p2 = tf_t1.add_paragraph()
    r = p2.add_run()
    r.text = "• Business Chat Input: "
    r.font.bold = True
    r.font.color.rgb = NAVY
    r.font.size = Pt(12)
    r2 = p2.add_run()
    r2.text = "Managers enter questions in plain English (e.g., 'Who owes us money?').   |   "
    r2.font.color.rgb = TEXT_MUTED
    r2.font.size = Pt(12)
    r3 = p2.add_run()
    r3.text = "• 1-Click Domain Filter: "
    r3.font.bold = True
    r3.font.color.rgb = NAVY
    r3.font.size = Pt(12)
    r4 = p2.add_run()
    r4.text = "Allows optional instant focus on Sales, Purchasing, Inventory, or Finance."
    r4.font.color.rgb = TEXT_MUTED
    r4.font.size = Pt(12)

    # Connector 1
    arrow1 = slide3.shapes.add_textbox(Inches(6.2), Inches(2.95), Inches(1.0), Inches(0.35))
    tf_a1 = arrow1.text_frame
    p_a1 = tf_a1.paragraphs[0]
    p_a1.alignment = PP_ALIGN.CENTER
    p_a1.text = "▼  Transfers Question & Selected Domain"
    p_a1.font.size = Pt(10)
    p_a1.font.bold = True
    p_a1.font.color.rgb = TEXT_MUTED

    # Tier 2: AI Intelligence & Safety Governance
    t2_box = slide3.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(3.35), Inches(11.733), Inches(1.65))
    t2_box.fill.solid()
    t2_box.fill.fore_color.rgb = RGBColor(245, 243, 255) # Light purple
    t2_box.line.color.rgb = RGBColor(221, 214, 254)
    t2_box.line.width = Pt(1.5)

    tf_t2 = t2_box.text_frame
    tf_t2.word_wrap = True
    tf_t2.margin_left = Inches(0.3)
    tf_t2.margin_top = Inches(0.18)

    p = tf_t2.paragraphs[0]
    p.text = "LAYER 2: AI INTELLIGENCE & SAFETY GOVERNANCE (Backend Engine)"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = ACCENT_PURPLE
    p.space_after = Pt(4)

    p2 = tf_t2.add_paragraph()
    r = p2.add_run()
    r.text = "1. Schema Slicer: "
    r.font.bold = True
    r.font.color.rgb = NAVY
    r.font.size = Pt(12)
    r2 = p2.add_run()
    r2.text = "Selects only the 11 relevant tables instead of loading all 48 tables (75% payload reduction).\n"
    r2.font.color.rgb = TEXT_MUTED
    r2.font.size = Pt(12)

    r3 = p2.add_run()
    r3.text = "2. AI Translator: "
    r3.font.bold = True
    r3.font.color.rgb = NAVY
    r3.font.size = Pt(12)
    r4 = p2.add_run()
    r4.text = "Converts user words into structured SQL syntax using Cloud (Groq) or Private On-Premise (Ollama).\n"
    r4.font.color.rgb = TEXT_MUTED
    r4.font.size = Pt(12)

    r5 = p2.add_run()
    r5.text = "3. Security Guardrail: "
    r5.font.bold = True
    r5.font.color.rgb = NAVY
    r5.font.size = Pt(12)
    r6 = p2.add_run()
    r6.text = "Strict AST validator verifies query is 100% read-only (blocks INSERT, UPDATE, DELETE, DROP)."
    r6.font.color.rgb = TEXT_MUTED
    r6.font.size = Pt(12)

    # Connector 2
    arrow2 = slide3.shapes.add_textbox(Inches(6.2), Inches(5.05), Inches(1.0), Inches(0.35))
    tf_a2 = arrow2.text_frame
    p_a2 = tf_a2.paragraphs[0]
    p_a2.alignment = PP_ALIGN.CENTER
    p_a2.text = "▼  Executes Validated SQL on SAP Database"
    p_a2.font.size = Pt(10)
    p_a2.font.bold = True
    p_a2.font.color.rgb = TEXT_MUTED

    # Tier 3: Database & Human Explanation
    t3_box = slide3.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(5.45), Inches(11.733), Inches(1.5))
    t3_box.fill.solid()
    t3_box.fill.fore_color.rgb = RGBColor(236, 253, 245) # Light green
    t3_box.line.color.rgb = RGBColor(167, 243, 208)
    t3_box.line.width = Pt(1.5)

    tf_t3 = t3_box.text_frame
    tf_t3.word_wrap = True
    tf_t3.margin_left = Inches(0.3)
    tf_t3.margin_top = Inches(0.18)

    p = tf_t3.paragraphs[0]
    p.text = "LAYER 3: DATA RETRIEVAL & NARRATIVE RESPONSE"
    p.font.size = Pt(13)
    p.font.bold = True
    p.font.color.rgb = RGBColor(5, 150, 105)
    p.space_after = Pt(4)

    p2 = tf_t3.add_paragraph()
    r = p2.add_run()
    r.text = "• Lightning Database Run: "
    r.font.bold = True
    r.font.color.rgb = NAVY
    r.font.size = Pt(12)
    r2 = p2.add_run()
    r2.text = "Executes against SAP database in <30 milliseconds with zero system impact.   |   "
    r2.font.color.rgb = TEXT_MUTED
    r2.font.size = Pt(12)
    r3 = p2.add_run()
    r3.text = "• Executive Storyteller: "
    r3.font.bold = True
    r3.font.color.rgb = NAVY
    r3.font.size = Pt(12)
    r4 = p2.add_run()
    r4.text = "Summarizes the output rows into formatted currency, rankings, and actionable insights."
    r4.font.color.rgb = TEXT_MUTED
    r4.font.size = Pt(12)

    # ==============================================================
    # SLIDE 4: Optimization — Domain Filtering
    # ==============================================================
    slide4 = prs.slides.add_slide(blank_layout)
    add_header(slide4, "Major Optimization: Domain Filtering (Speed & Accuracy)", "Performance Breakthrough")

    # Left: Explanation Card
    c_exp = slide4.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(1.5), Inches(5.7), Inches(5.4))
    c_exp.fill.solid()
    c_exp.fill.fore_color.rgb = SLATE_BG
    c_exp.line.color.rgb = BORDER

    tf_e = c_exp.text_frame
    tf_e.word_wrap = True
    tf_e.margin_left = Inches(0.35)
    tf_e.margin_right = Inches(0.35)
    tf_e.margin_top = Inches(0.35)

    p = tf_e.paragraphs[0]
    p.text = "Why Search the Whole Database When You Only Need One Department?"
    p.font.size = Pt(17)
    p.font.bold = True
    p.font.color.rgb = NAVY
    p.space_after = Pt(14)

    opt_points = [
        ("The Problem with 'All Tables': ", "When a user asks about suppliers, sending all 48 SAP tables forces the AI model to read through thousands of irrelevant lines (Sales, HR, Production, Delivery, Finance)."),
        ("The Domain Solution: ", "We divided tables into focused functional domains (Purchasing, Sales, Inventory, Logistics, Production, Finance). Users can pick with 1 click or skip."),
        ("45% Faster Response: ", "Cutting prompt size from 48 tables down to 11 tables reduced processing time from 221.97s down to 121.95s on our private VM — saving 100 seconds per query!"),
        ("Much Higher Accuracy: ", "When the AI only sees Purchasing tables, it cannot mistakenly join unrelated tables. Zero noise = zero confusion.")
    ]
    for opt_t, opt_d in opt_points:
        p = tf_e.add_paragraph()
        r1 = p.add_run()
        r1.text = "• " + opt_t
        r1.font.bold = True
        r1.font.size = Pt(13)
        r1.font.color.rgb = NAVY
        r2 = p.add_run()
        r2.text = opt_d
        r2.font.size = Pt(12)
        r2.font.color.rgb = TEXT_MUTED
        p.space_after = Pt(8)

    # Right: Metric Badges
    c_mb = slide4.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(6.8), Inches(1.5), Inches(5.7), Inches(5.4))
    c_mb.fill.solid()
    c_mb.fill.fore_color.rgb = WHITE
    c_mb.line.color.rgb = BORDER

    tf_mb = c_mb.text_frame
    tf_mb.word_wrap = True
    tf_mb.margin_left = Inches(0.35)
    tf_mb.margin_right = Inches(0.35)
    tf_mb.margin_top = Inches(0.35)

    p = tf_mb.paragraphs[0]
    p.text = "Measured Speed & Accuracy Comparison"
    p.font.size = Pt(17)
    p.font.bold = True
    p.font.color.rgb = PRIMARY_BLUE
    p.space_after = Pt(14)

    # Stat 1
    s1 = slide4.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(7.1), Inches(2.4), Inches(5.1), Inches(1.2))
    s1.fill.solid()
    s1.fill.fore_color.rgb = RGBColor(254, 242, 242)
    s1.line.color.rgb = RGBColor(254, 202, 202)
    tf_s1 = s1.text_frame
    tf_s1.margin_left = Inches(0.25)
    tf_s1.margin_top = Inches(0.18)
    p = tf_s1.paragraphs[0]
    p.text = "BEFORE: SEARCHING ALL TABLES (48 Tables)"
    p.font.size = Pt(11)
    p.font.bold = True
    p.font.color.rgb = ACCENT_RED
    p2 = tf_s1.add_paragraph()
    p2.text = "⏱️  221.97 seconds (~3.7 minutes)  |  Heavy schema load"
    p2.font.size = Pt(13)
    p2.font.color.rgb = NAVY

    # Stat 2
    s2 = slide4.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(7.1), Inches(3.8), Inches(5.1), Inches(1.2))
    s2.fill.solid()
    s2.fill.fore_color.rgb = RGBColor(236, 253, 245)
    s2.line.color.rgb = RGBColor(167, 243, 208)
    tf_s2 = s2.text_frame
    tf_s2.margin_left = Inches(0.25)
    tf_s2.margin_top = Inches(0.18)
    p = tf_s2.paragraphs[0]
    p.text = "AFTER: PURCHASING DOMAIN ONLY (11 Tables)"
    p.font.size = Pt(11)
    p.font.bold = True
    p.font.color.rgb = RGBColor(5, 150, 105)
    p2 = tf_s2.add_paragraph()
    p2.text = "⚡  121.95 seconds (~2.0 minutes)  |  45% Faster & Accurate"
    p2.font.size = Pt(13)
    p2.font.color.rgb = NAVY

    # Stat 3
    s3 = slide4.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(7.1), Inches(5.2), Inches(5.1), Inches(1.2))
    s3.fill.solid()
    s3.fill.fore_color.rgb = RGBColor(239, 246, 255)
    s3.line.color.rgb = RGBColor(191, 219, 254)
    tf_s3 = s3.text_frame
    tf_s3.margin_left = Inches(0.25)
    tf_s3.margin_top = Inches(0.18)
    p = tf_s3.paragraphs[0]
    p.text = "NET GAIN FOR BUSINESS USERS"
    p.font.size = Pt(11)
    p.font.bold = True
    p.font.color.rgb = PRIMARY_BLUE
    p2 = tf_s3.add_paragraph()
    p2.text = "🎯  100 seconds saved per query + Zero table confusion"
    p2.font.size = Pt(13)
    p2.font.color.rgb = NAVY

    # ==============================================================
    # SLIDE 5: DEDICATED FULL SCREENSHOT 1 (All Domains: 221.97s)
    # ==============================================================
    slide5 = prs.slides.add_slide(blank_layout)
    add_header(slide5, "Live Baseline Run: Searching All 48 Tables (221.97s)", "Before Optimization")

    # Top KPI highlight banner
    kpi_bar1 = slide5.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(1.2), Inches(11.733), Inches(0.55))
    kpi_bar1.fill.solid()
    kpi_bar1.fill.fore_color.rgb = RGBColor(254, 242, 242)
    kpi_bar1.line.color.rgb = RGBColor(254, 202, 202)
    tf_kb1 = kpi_bar1.text_frame
    tf_kb1.margin_top = Inches(0.1)
    p = tf_kb1.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r1 = p.add_run()
    r1.text = "🔴 Query: 'Who are our biggest suppliers?'   |   "
    r1.font.bold = True
    r1.font.size = Pt(11)
    r1.font.color.rgb = ACCENT_RED
    r2 = p.add_run()
    r2.text = "Domain: All Tables (48 Tables Loaded)   |   Total Time: 221.97s (Bottleneck: LLM Inference on giant schema)"
    r2.font.size = Pt(11)
    r2.font.color.rgb = NAVY

    # Large full-width image
    if img1.exists():
        slide5.shapes.add_picture(str(img1), Inches(0.8), Inches(1.85), width=Inches(11.733))

    # ==============================================================
    # SLIDE 6: DEDICATED FULL SCREENSHOT 2 (Purchasing Domain: 121.95s)
    # ==============================================================
    slide6 = prs.slides.add_slide(blank_layout)
    add_header(slide6, "Live Optimized Run: Searching Purchasing Domain (121.95s)", "After Optimization (45% Faster)")

    # Top KPI highlight banner
    kpi_bar2 = slide6.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(1.2), Inches(11.733), Inches(0.55))
    kpi_bar2.fill.solid()
    kpi_bar2.fill.fore_color.rgb = RGBColor(236, 253, 245)
    kpi_bar2.line.color.rgb = RGBColor(167, 243, 208)
    tf_kb2 = kpi_bar2.text_frame
    tf_kb2.margin_top = Inches(0.1)
    p = tf_kb2.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r1 = p.add_run()
    r1.text = "🟢 Query: 'Who are our biggest suppliers?'   |   "
    r1.font.bold = True
    r1.font.size = Pt(11)
    r1.font.color.rgb = RGBColor(5, 150, 105)
    r2 = p.add_run()
    r2.text = "Domain: Purchasing & Vendors (11 Tables Only)   |   Total Time: 121.95s (⚡ 100 Seconds Faster / 45% Speedup!)"
    r2.font.size = Pt(11)
    r2.font.color.rgb = NAVY

    # Large full-width image
    if img2.exists():
        slide6.shapes.add_picture(str(img2), Inches(0.8), Inches(1.85), width=Inches(11.733))

    # ==============================================================
    # SLIDE 7: DEDICATED FULL SCREENSHOT 3 (Model Comparison)
    # ==============================================================
    slide7 = prs.slides.add_slide(blank_layout)
    add_header(slide7, "Model Comparison: Cloud Speed (1.22s) vs. Local Privacy (110.20s)", "Engine Benchmark")

    # Top KPI highlight banner
    kpi_bar3 = slide7.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(1.2), Inches(11.733), Inches(0.55))
    kpi_bar3.fill.solid()
    kpi_bar3.fill.fore_color.rgb = RGBColor(239, 246, 255)
    kpi_bar3.line.color.rgb = RGBColor(191, 219, 254)
    tf_kb3 = kpi_bar3.text_frame
    tf_kb3.margin_top = Inches(0.1)
    p = tf_kb3.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r1 = p.add_run()
    r1.text = "⚡ Groq Cloud: 1.22s (Interactive Speed)   |   "
    r1.font.bold = True
    r1.font.size = Pt(11)
    r1.font.color.rgb = PRIMARY_BLUE
    r2 = p.add_run()
    r2.text = "🔒 Local Ollama: 110.20s (100% Private On-Premise)   |   Both models generated identical valid SQL & answers"
    r2.font.size = Pt(11)
    r2.font.color.rgb = NAVY

    # Large full-width image
    if img3.exists():
        slide7.shapes.add_picture(str(img3), Inches(0.8), Inches(1.85), width=Inches(11.733))

    # ==============================================================
    # SLIDE 8: Business Value & Takeaways (No Future Enhancement)
    # ==============================================================
    slide8 = prs.slides.add_slide(blank_layout)
    add_header(slide8, "Business Value: Why This Delivers Immediate Impact", "Strategic Value")

    value_cards = [
        ("⚡ 99% Faster Access to Information", "Managers get answers to urgent business queries in seconds instead of waiting days for IT tickets or custom reports.", PRIMARY_BLUE, RGBColor(239, 246, 255)),
        ("🛡️ Enterprise Safety Guardrails", "Strict automated validation ensures all generated queries are 100% read-only. Database corruption is impossible.", RGBColor(5, 150, 105), RGBColor(236, 253, 245)),
        ("🎯 High Precision, No Guesswork", "Domain filtering guides the AI to the exact relevant tables, delivering reliable numbers with zero table confusion.", ACCENT_PURPLE, RGBColor(245, 243, 255)),
        ("🏢 Complete Deployment Flexibility", "Switch easily between lightning-fast cloud processing (Groq) and 100% private internal on-premise servers (Ollama).", ACCENT_AMBER, RGBColor(254, 243, 199))
    ]

    for idx, (vt, vd, vc, vbg) in enumerate(value_cards):
        row = idx // 2
        col = idx % 2
        vx = Inches(0.8) + col * Inches(6.0)
        vy = Inches(1.5) + row * Inches(2.7)

        c_v = slide8.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, vx, vy, Inches(5.7), Inches(2.4))
        c_v.fill.solid()
        c_v.fill.fore_color.rgb = vbg
        c_v.line.color.rgb = vc
        c_v.line.width = Pt(1.5)

        tf_v = c_v.text_frame
        tf_v.word_wrap = True
        tf_v.margin_left = Inches(0.35)
        tf_v.margin_right = Inches(0.35)
        tf_v.margin_top = Inches(0.3)

        p = tf_v.paragraphs[0]
        p.text = vt
        p.font.size = Pt(16)
        p.font.bold = True
        p.font.color.rgb = vc
        p.space_after = Pt(10)

        p2 = tf_v.add_paragraph()
        p2.text = vd
        p2.font.size = Pt(13)
        p2.font.color.rgb = TEXT_MAIN

    # Save presentation
    output_path = Path("z:/Personal_Data/projects/SQL/sap-sql-agent-with-api-key/SAP_AI_SQL_Agent_Presentation.pptx")
    prs.save(str(output_path))
    print(f"Presentation regenerated successfully at: {output_path}")

if __name__ == "__main__":
    build_deck()
