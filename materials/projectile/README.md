# 斜拋運動探究式物理講義（台灣高中版・LaTeX）

本資料夾包含搭配 PhySim **斜拋運動**模擬（`/Chapter/Projectile`）使用的**台灣高中物理（選修物理 I／高二程度）**探究式教學講義。

## 檔案清單

| 檔案 | 說明 |
| :--- | :--- |
| `projectile_student.tex` | **學生版探究學習單**：使用 $v$-$t$ 圖斜率與面積推導（不需微積分），包含介面與 CSV 匯出指南、4 大探究任務（運動獨立性、仰角／初速／重力線性化、力學能守恆 $E_k+U_g$、空氣阻力觀察與比較）、空白手繪座標格、定律比較卡、選做延伸挑戰（$F_d/|v|^2$ 比值檢驗與高台砲擊）及試算表小幫手。 |
| `projectile_teacher.tex` | **教師手冊與參考解答**：含 2 節／3 節教學進度建議、高中常見迷思診斷、與模擬程式碼（`Projectile.vue`）對齊的驗證數據表、PGFPlots 向量參考圖表、完整解答與評量規準（Rubric）。 |

## 編譯方式

兩份 `.tex` 檔皆**不依賴外部圖片**，請使用 **XeLaTeX** 編譯兩次：

### Overleaf（推薦）
1. 上傳 `.tex` 檔至 Overleaf 專案。
2. 左上角 **Menu → Compiler** 選擇 **XeLaTeX**。
3. 點擊 **Recompile** 即可產出繁體中文 PDF。

### 本機 TeX Live
```bash
xelatex projectile_student.tex && xelatex projectile_student.tex
xelatex projectile_teacher.tex && xelatex projectile_teacher.tex
```

> **字型備註**：預設使用 `Noto Serif CJK TC`、`Noto Sans CJK TC` 與 `Noto Sans Mono CJK TC`（Linux 與 Overleaf 皆內建）。Windows／macOS 使用者若缺字型，可替換為 `Microsoft JhengHei` / `PingFang TC`。

## 排版防溢出設計

- 版面採用 A4、`left=15mm, right=15mm`（內文寬度 `18.0 cm`）。
- 所有表格一律使用 `tabularx{\linewidth}{...}` 自動換行與分配欄寬。
- 並排空白座標格（`\drawgrid`）將軸標籤收進座標框下方／左側，雙欄總寬嚴格小於 `17.0 cm`。
- 教師版並排 `pgfplots` 圖表皆置於 `0.485\textwidth` 的 `minipage` 中並使用 `width=0.95\linewidth`。
- 方框內長填空一律使用 `\fillblank` 或 `\writeLines{...}` 自動貼齊右邊界，避免文字或底線超出方框。
