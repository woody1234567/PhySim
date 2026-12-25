# 垂直圓周運動（雲霄飛車／繩繫小球） ✅ 已完成

> 已實作頁面：[`app/pages/Chapter/VerticalCircularMotion.vue`](../../app/pages/Chapter/VerticalCircularMotion.vue)（路由：`/Chapter/VerticalCircularMotion`）

- **適用階段**：高中物理（圓周運動與能量守恆）
- **核心概念**：
  - 最高點臨界速度：$v_{\text{top}} = \sqrt{gR}$
  - 最低點最小初速：$v_{\text{bottom}} = \sqrt{5gR}$（繩繫）／滑軌條件
- **為什麼適合做成模擬**：
  完美結合「力學能守恆」與「向心力受力分析」，讓學生測試不同初速下，小球會在哪個角度失去張力或脫離軌道。
- **建議互動控制項**：
  - 切換「細繩繫球」與「剛性圓形軌道（雲霄飛車）」
  - 調整底部初速度 $v_0$、軌道半徑 $R$、重力加速度 $g$
  - 慢動作回放與能量長條圖
- **視覺化元素**：
  - 即時速度 $\vec{v}$、重力 $m\vec{g}$、張力/正向力 $\vec{T}$ / $\vec{N}$ 向量
  - 標出臨界點與失去接觸（脫軌）瞬間
