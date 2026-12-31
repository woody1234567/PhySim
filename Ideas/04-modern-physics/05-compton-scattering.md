# 康普頓散射（光子的粒子性與動量）

> **狀態：已實作**（[`ComptonScattering.vue`](../../app/pages/Chapter/ComptonScattering.vue)）

- **適用階段**：高中選修物理（量子現象與近代物理）
- **核心概念**：
  $$\Delta\lambda = \lambda' - \lambda = \frac{h}{m_e c}(1 - \cos\theta), \qquad \vec{p}_\gamma = \vec{p}'_\gamma + \vec{p}_e$$
- **為什麼適合做成模擬**：
  光電效應證明了光具有「能量量子化」，而康普頓散射進一步證明光子具有「動量 $p = h/\lambda$」。透過 3D 彈性碰撞般的視覺化與同步動量向量三角形，學生能立刻理解為何散射後波長必然變長、且在 $\theta = 180^\circ$ 時變化量最大（$2\lambda_C$）。
- **建議互動控制項**：
  - 調整入射光子波長 $\lambda$（如 X 射線波段與較長波長對比）
  - 自由調整散射角 $\theta$（$0^\circ \sim 180^\circ$）
  - 一鍵切換「擦撞（$30^\circ$）」、「直角散射（$90^\circ$）」、「正面反彈（$180^\circ$）」
- **視覺化元素**：
  - 3D 入射波包（光子）撞擊靜止自由電子後，分裂為波長拉長且顏色偏移的散射光子與反衝電子
  - 即時顯示 3D 動量向量三角形（驗證 $\vec{p}_\gamma = \vec{p}'_\gamma + \vec{p}_e$ 守恆）
  - Chart.js 繪製 $\Delta\lambda(\theta)$ 曲線與碰撞前後能量分配長條圖
