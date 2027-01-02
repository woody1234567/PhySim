# 斜拋運動探究式物理講義（LaTeX）

本資料夾包含搭配 PhySim **斜拋運動**模擬（`/Chapter/Projectile`）使用的探究式教學講義，讓學生透過「**預測 → 操作模擬 → 匯出 CSV → 繪圖線性化 → 推導物理法則 → 誤差反思**」的完整科學探究流程學習拋體運動。

## 檔案清單

| 檔案 | 說明 |
| :--- | :--- |
| `projectile_student.tex` | **學生版探究學習單**：含介面與 CSV 匯出指南、4 大探究任務（運動獨立性、角度／初速／重力線性化、力學能守恆、二次空氣阻力反推定律）、空白數據表、手繪座標格、定律摘要卡、延伸挑戰與試算表／Python 參考碼。 |
| `projectile_teacher.tex` | **教師手冊與參考解答**：含 2 節／3 節教學進度建議、迷思概念診斷、與模擬程式碼（`Projectile.vue`）完全對齊的驗證數據表、純 PGFPlots 向量參考圖表、完整推導解答、數值誤差解析與評量規準（Rubric）。 |

## 編譯方式

兩份 `.tex` 檔皆**不依賴外部圖片**（圖表與座標格皆由 TikZ / PGFPlots 原生繪製），請使用 **XeLaTeX** 編譯兩次以更新頁碼與交叉參照：

### 方式一：Overleaf（最方便）
1. 將 `.tex` 檔上傳至新的 Overleaf 專案。
2. 點選左上角 **Menu → Compiler**，改為 **XeLaTeX**。
3. 點擊 **Recompile** 即可產出繁體中文 PDF。

### 方式二：本機 TeX Live
```bash
xelatex projectile_student.tex && xelatex projectile_student.tex
xelatex projectile_teacher.tex && xelatex projectile_teacher.tex
```

> **字型備註**：預設使用 `Noto Serif CJK TC`、`Noto Sans CJK TC` 與 `Noto Sans Mono CJK TC`（Linux 與 Overleaf 皆內建）。若在 macOS 或 Windows 缺少這些字型，可將 `\setCJKmainfont` 等行改為系統既有字型（如 `PingFang TC` / `Microsoft JhengHei` / `PMingLiU`）。

## 對應模擬與 CSV 欄位

模擬路由：`/Chapter/Projectile`（原始碼：[`app/pages/Chapter/Projectile.vue`](../../app/pages/Chapter/Projectile.vue)）

- **匯出模擬數據 (CSV)**（`projectile_simulation_*.csv`）：包含全部 16 欄：  
  `time_s`, `range_dx_m`, `x_m`, `y_m`, `z_m`, `vx_m_s`, `vy_m_s`, `vz_m_s`, `speed_m_s`, `ax_m_s2`, `ay_m_s2`, `az_m_s2`, `drag_force_N`, `ke_J`, `pe_J`, `total_energy_J`
- **匯出圖表資料 (CSV)**（`projectile_chart_<mode>_*.csv`）：依當前所選圖表模式（`trajectory` / `position` / `velocity` / `energy` / `acceleration`）匯出精簡欄位。

## 講義中的物理真實性設計

本講義的參考數值直接與模擬器的實際幾何及積分設定對齊：
- 砲彈由**砲口**發射，因此即使 `h₀ = 0`，初始高度仍約 `1.66 ~ 2.75 m`（且隨仰角微變）。
- 著地條件為球底觸地（球心高度 `y = r = 0.32 m`），因此實驗 2A 會觀察到最大射程仰角略小於 `45°`（約 `44°`），且互餘角（如 `30°` vs `60°`）射程略有差異。
- `cannon-es` 使用固定步長 `Δt = 1/60 s` 半隱式 Euler 法，真空條件下總力學能會有約 `0.9% ~ 1.0%` 的微小數值漂移，適合作為「數值模型與誤差反思」的課堂討論素材。
