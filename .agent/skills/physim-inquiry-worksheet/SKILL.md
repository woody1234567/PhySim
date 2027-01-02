---
name: physim-inquiry-worksheet
description: >-
  Generate Traditional Chinese (zh-TW) XeLaTeX inquiry-based teaching materials
  (student worksheet + teacher guide + verified PDFs) paired with any PhySim
  simulation under app/pages/Chapter/. Designed specifically for Taiwan's high
  school physics and mathematics curriculum (108 課綱高中物理・選修物理 I–V),
  guiding students to operate the simulation, export CSV data, plot graphs,
  discover patterns, and derive physical laws.
---

# PhySim Inquiry Worksheet Generator（台灣高中版 LaTeX 探究講義）

Use this skill whenever the user asks to create teaching materials, handouts,
worksheets, or LaTeX PDFs paired with a PhySim simulation chapter under
`app/pages/Chapter/<Sim>.vue`.

Reference implementation:
- [`materials/projectile/projectile_student.tex`](../../../materials/projectile/projectile_student.tex)
- [`materials/projectile/projectile_teacher.tex`](../../../materials/projectile/projectile_teacher.tex)
- [`materials/projectile/README.md`](../../../materials/projectile/README.md)

---

## Target Audience & Difficulty Guardrails（台灣高中課綱）

All materials **must** match **Taiwan high school physics & math (108 課綱)**:

- **Allowed math tools**:
  - Algebra, linear/quadratic functions, slope & intercept of graphs, area under $v$-$t$ / $F$-$x$ / $a$-$t$ graphs
  - Trigonometry ($\sin, \cos, \tan$, double-angle identity $\sin 2\theta = 2\sin\theta\cos\theta$), vector components
  - **Linearization** by plotting transformed axes (e.g., $R$ vs. $v_0^2$, $R$ vs. $1/g$, $T^2$ vs. $L$, $F$ vs. $\Delta x$)
  - Simple spreadsheet helpers (`=SLOPE(...)`, `=INTERCEPT(...)`)
- **Avoid in mandatory tasks** (keep strictly out, or move a simplified version to an optional challenge):
  - Calculus (derivatives / integrals), differential equations
  - Mandatory $\ln$–$\ln$ log-log regression or heavy Python scripts (`pandas`/`numpy.polyfit`)
  - Deep numerical-analysis jargon (explain fixed time-step discretization in plain language, e.g.,「電腦每隔 $1/60$ 秒一步一步計算位置與速度」)
- **Use Taiwan high-school physics symbols** and map them explicitly to the simulator's CSV column names (e.g., 動能 $E_k$ ↔ `ke_J`, 重力位能 $U_g$ ↔ `pe_J`, 總力學能 $E$ ↔ `total_energy_J`).

---

## End-to-End Workflow

### Step 1: Audit the Target Simulation Source Code
Read the full `app/pages/Chapter/<Sim>.vue` (and check `app/data/simulations.ts` for route/title) to extract:
1. Exact **route** (e.g., `/Chapter/Projectile`) and **controls** (parameter name, unit, min/max/step, default value, preset buttons, toggle switches).
2. Exact **CSV export buttons, filename patterns, and column headers** (both full simulation log CSV and per-chart CSV if present).
3. **Physics model & geometry quirks** that cause tiny differences from textbook ideal formulas (e.g., non-zero launch muzzle height $y_0(\theta)$, ball radius landing offset, fixed time step `FIXED_TIME_STEP = 1/60`, damping/drag force formula).
   - Turn real-simulator differences into a friendly **「小提醒」 box** for students and an insightful **formula-condition discussion** (e.g., 「原來公式需要同高前提！」).

### Step 2: Compute Exact Reference Data
Write a short one-off Python script (in scratch or inline via `python3 - << 'EOF'`) mirroring the simulation's **exact equations, constants, and time-stepping method** (e.g., semi-implicit Euler if using `cannon-es`) to generate verified numbers for:
- Every teacher-guide reference table
- Every PGFPlots curve coordinate in the teacher guide
- Any subtle discrepancy noted between the simulator and ideal textbook equations

### Step 3: Design the Inquiry Arc (`materials/<sim>/`)
Create a folder `materials/<sim>/` containing:
1. **`<sim>_student.tex`** — **學生版探究學習單**（**彈性 4–8 頁**，視章節內容決定，建議湊成**偶數頁**方便雙面列印，避免出現僅數行的零星溢頁）：
   - Cover header (class/seat/name/date, simulation route, suggested class periods) + compact TikZ 5-step inquiry flow diagram (`先猜猜看 → 操作模擬 → 匯出 CSV → 畫圖分析 → 推導公式`) + 學習目標 (`goalbox`)
   - **準備**：介面參數表（與 `.vue` 100% 一致）、CSV 匯出按鈕與實際欄位對照、`warnbox` 模擬器真實小細節
   - **3–4 core inquiry tasks** following **POE (Predict → Operate & Export → Plot/Linearize → Derive → Reflect)**:
     - Include blank recording tables (`tabularx{\linewidth}{...}` with `\hline` row rules)
     - Include blank TikZ hand-drawing coordinate grids (`\drawgrid`) for classes without spreadsheet plotting
     - Include `derivebox` scaffolded derivations using high-school math
   - **總結**：比較卡／定律摘要卡（含 `\hline` 書寫線）
   - **選做延伸挑戰**：1–2 optional deeper inquiries + 2-line Google Sheets / Excel tip
   - **學習反思**：1–2 lines summarizing the most surprising finding
2. **`<sim>_teacher.tex`** — **教師手冊與參考解答**（緊湊 balanced 頁數，通常 **2–4 頁**）：
   - 2-period compact / 3-period full lesson plan table
   - Common Taiwan high-school misconceptions & guided questions (`teachbox`)
   - Exact simulator specification notes (`errbox`)
   - Verified reference tables + pure **PGFPlots** vector charts (no external image files!)
   - Complete derivations & answers for every task and optional challenge
   - 4-level grading Rubric table
3. **`README.md`** — file list, XeLaTeX / Overleaf compile instructions, CJK font fallback notes, and pagination notes.

---

## XeLaTeX Layout & Anti-Overflow Rules (Mandatory)

Follow these battle-tested rules to prevent box overflows, collisions, and compile errors:

1. **Page geometry**: A4 with `left=15mm, right=15mm` (`\textwidth = 18.0cm`), `top=15mm, bottom=12mm–14mm, headheight=13pt, headsep=4mm` so running headers never clip.
2. **Fonts (`xeCJK`)**: Use `Noto Serif CJK TC`, `Noto Sans CJK TC`, `Noto Sans Mono CJK TC` (available on Linux and Overleaf). Avoid `\textit{...}` on Chinese text (triggers missing-italic warnings); use color (`\color{physSlate!80}`) instead.
3. **Never write `title=#1` in `\newtcolorbox`**: Always write **`title={#1}`** so titles containing `=` (like `$y_0 = r$`) do not crash `pgfkeys`.
4. **Prevent left-edge label overflow in `tcolorbox` lists**: For Chinese `enumerate` labels (e.g., `步驟 1.`, `挑戰 1.`), always pass `leftmargin=*, align=left`.
5. **Prevent right-edge overflow in boxes**:
   - Never use long fixed `\blank[5cm+]` after inline text — use `\fillblank` (`\leavevmode\leaders\hrule height 0.45pt\hfill\kern0pt`) or `\writeLines{n}`.
   - Add `\raggedright` to lists containing long `\texttt{csv\_column\_names}`.
6. **Tables**: Always use `tabularx{\linewidth}{...}` (never plain `tabular`), with `C`/`L` wrapping columns and explicit `\setlength{\tabcolsep}{2.5pt–4pt}`. Add `\hline` between blank student writing rows.
7. **Side-by-side `\drawgrid` macro**:
   - Put title at `(0, #2+0.52)`, Y-axis arrow to `#2+0.28`, Y-axis label at `(0.10, #2+0.08)` (`anchor=south west`), and X-axis label at `(#1, -0.08)` (`anchor=north east`). This prevents title/Y-label collisions and guarantees total width stays `< 17.0cm` for two `8.0cm` grids.
8. **Side-by-side `pgfplots` (teacher guide)**:
   - Wrap each axis in `\begin{minipage}{0.485\textwidth}` with `width=0.95\linewidth`.
   - Never use `legend pos=south` or `legend pos=north` (invalid in PGFPlots!). Use `legend style={at={(0.5,0.05)},anchor=south,fill=white,fill opacity=0.92}`.
9. **No stray backticks / unescaped `%` / unescaped `_`**: Escape `%` as `\%` in text, and `_` as `\_` inside `\texttt{...}`.

---

## Step 4: Verify Syntax, Compile with XeLaTeX & Visually Inspect Every Page

Use the bundled helper script [`scripts/verify_latex.py`](./scripts/verify_latex.py):

```bash
# 1. Static syntax & overflow-risk audit
python3 .agent/skills/physim-inquiry-worksheet/scripts/verify_latex.py audit materials/<sim>

# 2. Double-pass xelatex compile + log check + PNG render + copy final PDFs into materials/<sim>/
python3 .agent/skills/physim-inquiry-worksheet/scripts/verify_latex.py compile materials/<sim> --copy-pdf
```

If `xelatex` is not installed locally, check `~/.local/bin/xelatex` or `~/.TinyTeX/bin/x86_64-linux/xelatex`. On Ubuntu without `sudo`, TinyTeX (`curl -sSL https://yihui.org/tinytex/install-bin-unix.sh | sh`) installs cleanly in user space (~187 MB) and required packages can be added with `tlmgr install xecjk ctex fontspec tcolorbox pgfplots pgf enumitem fancyhdr environ trimspaces pdfcol tikzfill booktabs listingsutf8 listings`.

After compiling:
1. Confirm **zero** `!` errors, **zero** `Overfull \hbox`, **zero** `Missing character`, and no stray sparse orphan pages (1–3 lines alone on a page).
2. Open **every rendered PNG page** using `read_file` and visually check margins, running headers, `\drawgrid` labels, `tcolorbox` borders, tables, and `pgfplots` legends.
3. Fix any visual flaw, re-run `verify_latex.py compile --copy-pdf`, and re-inspect the affected pages before finishing.
