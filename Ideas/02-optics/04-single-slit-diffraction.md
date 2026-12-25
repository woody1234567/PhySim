# 單狹縫繞射與繞射光柵

> **狀態：已實作** — [`app/pages/Chapter/SingleSlitDiffraction.vue`](../../app/pages/Chapter/SingleSlitDiffraction.vue)

- **適用階段**：高中物理（選修物理 III 波動光學）
- **核心概念**：
  $$a \sin\theta = m\lambda \quad (m = \pm 1, \pm 2, \dots \text{，單狹縫暗紋})$$
  $$\Delta y_{\text{中央}} = \frac{2\lambda L}{a} = 2 \Delta y_{\text{其他}}, \qquad I(\theta) = I_0 \left(\frac{\sin\beta}{\beta}\right)^2$$
- **為什麼適合做成模擬**：
  專案現有的 `DoubleSlitInterference.vue` 已涵蓋雙狹縫，但高中課本最常拿「單狹縫繞射 vs 雙狹縫干涉」比較：學生常誤以為狹縫越窄光點越窄，但實際上**狹縫越窄、中央亮帶越寬（寬度是其他亮帶的兩倍）**！再加上繞射光柵的多縫銳利光譜，對比非常強烈。
- **建議互動控制項**：
  - 切換光學元件：單狹縫、雙狹縫（對照比較）、多縫繞射光柵（$N = 3, 5, 10, 50$）
  - 調整縫寬 $a$、縫距 $d$（光柵）、屏幕距離 $L$ 與單色光波長 $\lambda$（同步改變雷射 RGB 顏色）
  - 切換光源為「白光」，觀察光柵把白光色散成多級彩色光譜
  - 一鍵開啟「中央亮帶寬度 $2\lambda L/a$ vs 第一亮帶寬度 $\lambda L/a$」量尺標註
- **視覺化元素**：
  - 3D 光學實驗台：雷射光源、可調寬度狹縫片、光屏與惠更斯子波扇形波前
  - 光屏上真實呈現 $\text{sinc}^2$ 強度分佈與中央超亮寬帶
  - Chart.js 同步繪製相對光強 $I(y)/I_0$ 曲線，並標示暗紋級數 $m = \pm 1, \pm 2, \pm 3$
