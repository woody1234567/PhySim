# PhySim 模擬題材企劃總覽

這個資料夾整理了目前 PhySim 專案的物理模擬題材企劃，依領域分資料夾存放，每個主題皆為獨立的 Markdown 文件。

## 為什麼選擇這些主題？

目前專案已涵蓋經典力學的許多核心題目（單擺、拋體、斜面、碰撞、簡諧運動、煞車距離、三體問題、拋物面碗、浮力、理想氣體、地球軌道、動力學），並已完成企劃清單中全部 **12/12** 個主題（電磁學、光學、波動與聲學、近代物理與進階力學）。

這份企劃原本鎖定的缺口——**電磁感應與靜電場、波動光學、波動疊加、原子光譜與進階力學**——現已全數完成實作並整合至 PhySim 首頁與搜尋系統！

## 章節清單

1. [01 - 電磁學（Electromagnetism）](./01-electromagnetism/README.md)
   - [x] [帶電粒子在磁場／電場中的運動（勞倫茲力）](./01-electromagnetism/01-lorentz-force.md) — 已實作：[`LorentzForce.vue`](../app/pages/Chapter/LorentzForce.vue)
   - [x] [電磁感應（法拉第定律／冷次定律）](./01-electromagnetism/02-electromagnetic-induction.md) — 已實作：[`ElectromagneticInduction.vue`](../app/pages/Chapter/ElectromagneticInduction.vue)
   - [x] [點電荷電場線與等位線](./01-electromagnetism/03-point-charge-electric-field.md) — 已實作：[`ElectricField.vue`](../app/pages/Chapter/ElectricField.vue)
2. [02 - 光學（Optics）](./02-optics/README.md)
   - [x] [折射定律與全反射（斯乃爾定律）](./02-optics/01-snells-law.md) — 已實作：[`SnellsLaw.vue`](../app/pages/Chapter/SnellsLaw.vue)
   - [x] [薄透鏡與面鏡成像](./02-optics/02-thin-lens.md) — 已實作：[`ThinLens.vue`](../app/pages/Chapter/ThinLens.vue)
   - [x] [楊氏雙狹縫干涉](./02-optics/03-double-slit-interference.md) — 已實作：[`DoubleSlitInterference.vue`](../app/pages/Chapter/DoubleSlitInterference.vue)
3. [03 - 波動與聲學（Waves & Sound）](./03-waves-and-sound/README.md)
   - [x] [波的疊加與駐波（弦振動／氣柱共鳴）](./03-waves-and-sound/01-standing-waves.md) — 已實作：[`StandingWaves.vue`](../app/pages/Chapter/StandingWaves.vue)
   - [x] [雙波源干涉（水波槽）](./03-waves-and-sound/02-two-source-interference.md) — 已實作：[`TwoSourceInterference.vue`](../app/pages/Chapter/TwoSourceInterference.vue)
4. [04 - 近代物理（Modern Physics）](./04-modern-physics/README.md)
   - [x] [光電效應](./04-modern-physics/01-photoelectric-effect.md) — 已實作：[`PhotoelectricEffect.vue`](../app/pages/Chapter/PhotoelectricEffect.vue)
   - [x] [波耳氫原子能階躍遷](./04-modern-physics/02-bohr-hydrogen-atom.md) — 已實作：[`BohrHydrogenAtom.vue`](../app/pages/Chapter/BohrHydrogenAtom.vue)
5. [05 - 國中力學基礎與進階（Mechanics）](./05-mechanics/README.md)
   - [x] [力矩與槓桿平衡（翹翹板）](./05-mechanics/01-torque-and-lever.md) — 已實作：[`TorqueLever.vue`](../app/pages/Chapter/TorqueLever.vue)
   - [x] [垂直圓周運動（雲霄飛車／繩繫小球）](./05-mechanics/02-vertical-circular-motion.md) — 已實作：[`VerticalCircularMotion.vue`](../app/pages/Chapter/VerticalCircularMotion.vue)

## 企劃完成狀態

所有 5 大領域、共 **12 / 12** 項模擬企劃均已全數實作完成！

- **最能展現 3D 優勢**：雙波源水波干涉（3D 高度場）✅ 已完成
- **最能突破高中核心迷思**：電磁感應（冷次定律）、光電效應、垂直圓周運動臨界條件 ✅ 已完成
- **最貼合國中段考與直覺互動**：力矩與槓桿平衡、折射與全反射、薄透鏡成像 ✅ 已完成
