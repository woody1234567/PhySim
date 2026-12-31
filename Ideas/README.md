# PhySim 模擬題材企劃總覽

這個資料夾整理了 PhySim 專案的物理模擬題材企劃，依領域分資料夾存放，每個主題皆為獨立的 Markdown 文件。

## 規劃方向

- **第一階段（12/12 已完成）**：補齊電磁感應與靜電場、波動光學、波動疊加、原子光譜與進階力學，全部已實作並整合至 PhySim 首頁與搜尋系統。
- **第二階段 — 高中核心優先（15 個新企劃）**：依高中物理（108 課綱必修／選修）範圍編排於 `01`–`07` 各領域資料夾，優先涵蓋段考、學測與分科核心觀念。
- **進階與延伸主題（6 個企劃）**：將偏大學普物或跨領域延伸的題目獨立整理至 [`08-advanced-topics`](./08-advanced-topics/README.md)，待高中核心主題完成後再行實作。

## 章節清單

1. [01 - 電磁學（Electromagnetism）](./01-electromagnetism/README.md)
   - [x] [帶電粒子在磁場／電場中的運動（勞倫茲力）](./01-electromagnetism/01-lorentz-force.md) — 已實作：[`LorentzForce.vue`](../app/pages/Chapter/LorentzForce.vue)
   - [x] [電磁感應（法拉第定律／冷次定律）](./01-electromagnetism/02-electromagnetic-induction.md) — 已實作：[`ElectromagneticInduction.vue`](../app/pages/Chapter/ElectromagneticInduction.vue)
   - [x] [點電荷電場線與等位線](./01-electromagnetism/03-point-charge-electric-field.md) — 已實作：[`ElectricField.vue`](../app/pages/Chapter/ElectricField.vue)
   - [x] [載流導線與螺線管磁場（安培右手定則）](./01-electromagnetism/04-magnetic-field-of-currents.md) — 已實作：[`MagneticFieldOfCurrents.vue`](../app/pages/Chapter/MagneticFieldOfCurrents.vue)
   - [x] [直流電路與串並聯（歐姆定律／電功率）](./01-electromagnetism/05-ohms-law-circuits.md) — 已實作：[`OhmsLawCircuits.vue`](../app/pages/Chapter/OhmsLawCircuits.vue)
   - [x] [RLC 交流串聯共振與阻抗](./01-electromagnetism/06-rlc-ac-resonance.md) — 已實作：[`RlcAcResonance.vue`](../app/pages/Chapter/RlcAcResonance.vue)
   - [x] [平行板電容器與帶電粒子偏轉（示波器原理）](./01-electromagnetism/07-parallel-plate-capacitor.md) — 已實作：[`ParallelPlateCapacitor.vue`](../app/pages/Chapter/ParallelPlateCapacitor.vue)
2. [02 - 光學（Optics）](./02-optics/README.md)
   - [x] [折射定律與全反射（斯乃爾定律）](./02-optics/01-snells-law.md) — 已實作：[`SnellsLaw.vue`](../app/pages/Chapter/SnellsLaw.vue)
   - [x] [薄透鏡與面鏡成像](./02-optics/02-thin-lens.md) — 已實作：[`ThinLens.vue`](../app/pages/Chapter/ThinLens.vue)
   - [x] [楊氏雙狹縫干涉](./02-optics/03-double-slit-interference.md) — 已實作：[`DoubleSlitInterference.vue`](../app/pages/Chapter/DoubleSlitInterference.vue)
   - [x] [單狹縫繞射與繞射光柵](./02-optics/04-single-slit-diffraction.md) — 已實作：[`SingleSlitDiffraction.vue`](../app/pages/Chapter/SingleSlitDiffraction.vue)
   - [x] [三稜鏡色散與彩虹成因](./02-optics/05-prism-dispersion-rainbow.md) — 已實作：[`PrismDispersionRainbow.vue`](../app/pages/Chapter/PrismDispersionRainbow.vue)
   - [ ] [光學儀器：顯微鏡與天文望遠鏡光路](./02-optics/06-microscope-telescope.md)
3. [03 - 波動與聲學（Waves & Sound）](./03-waves-and-sound/README.md)
   - [x] [波的疊加與駐波（弦振動／氣柱共鳴）](./03-waves-and-sound/01-standing-waves.md) — 已實作：[`StandingWaves.vue`](../app/pages/Chapter/StandingWaves.vue)
   - [x] [雙波源干涉（水波槽）](./03-waves-and-sound/02-two-source-interference.md) — 已實作：[`TwoSourceInterference.vue`](../app/pages/Chapter/TwoSourceInterference.vue)
   - [x] [受迫振動與共振](./03-waves-and-sound/03-forced-oscillation-resonance.md) — 已實作：[`ForcedOscillationResonance.vue`](../app/pages/Chapter/ForcedOscillationResonance.vue)
   - [x] [繩波的反射與透射（固定端／自由端／疏密介質）](./03-waves-and-sound/04-wave-reflection-transmission.md) — 已實作：[`WaveReflectionTransmission.vue`](../app/pages/Chapter/WaveReflectionTransmission.vue)
   - [ ] [簡諧運動與等速圓周運動的投影關係](./03-waves-and-sound/05-shm-circular-projection.md)
   - [ ] [音爆與馬赫錐（超音速都卜勒）](./03-waves-and-sound/06-mach-cone-sonic-boom.md)
4. [04 - 近代物理（Modern Physics）](./04-modern-physics/README.md)
   - [x] [光電效應](./04-modern-physics/01-photoelectric-effect.md) — 已實作：[`PhotoelectricEffect.vue`](../app/pages/Chapter/PhotoelectricEffect.vue)
   - [x] [波耳氫原子能階躍遷](./04-modern-physics/02-bohr-hydrogen-atom.md) — 已實作：[`BohrHydrogenAtom.vue`](../app/pages/Chapter/BohrHydrogenAtom.vue)
   - [x] [狹義相對論：光鐘、時間膨脹與長度收縮](./04-modern-physics/03-special-relativity-light-clock.md) — 已實作：[`SpecialRelativityLightClock.vue`](../app/pages/Chapter/SpecialRelativityLightClock.vue)
   - [x] [物質波與電子雙狹縫干涉（德布羅意波長）](./04-modern-physics/04-matter-wave-double-slit.md) — 已實作：[`MatterWaveDoubleSlit.vue`](../app/pages/Chapter/MatterWaveDoubleSlit.vue)
   - [x] [康普頓散射（光子的粒子性與動量）](./04-modern-physics/05-compton-scattering.md) — 已實作：[`ComptonScattering.vue`](../app/pages/Chapter/ComptonScattering.vue)
   - [x] [黑體輻射與維恩位移定律](./04-modern-physics/06-blackbody-radiation-wien.md) — 已實作：[`BlackbodyRadiation.vue`](../app/pages/Chapter/BlackbodyRadiation.vue)
5. [05 - 國中力學基礎與進階（Mechanics）](./05-mechanics/README.md)
   - [x] [力矩與槓桿平衡（翹翹板）](./05-mechanics/01-torque-and-lever.md) — 已實作：[`TorqueLever.vue`](../app/pages/Chapter/TorqueLever.vue)
   - [x] [垂直圓周運動（雲霄飛車／繩繫小球）](./05-mechanics/02-vertical-circular-motion.md) — 已實作：[`VerticalCircularMotion.vue`](../app/pages/Chapter/VerticalCircularMotion.vue)
   - [x] [轉動慣量與斜面滾動賽跑](./05-mechanics/03-rolling-moment-of-inertia.md) — 已實作：[`RollingMomentOfInertia.vue`](../app/pages/Chapter/RollingMomentOfInertia.vue)
   - [x] [角動量守恆（旋轉圓盤與滑冰者效應）](./05-mechanics/04-angular-momentum-conservation.md) — 已實作：[`AngularMomentumConservation.vue`](../app/pages/Chapter/AngularMomentumConservation.vue)
   - [x] [滑輪系統與阿特伍德機（張力與加速度）](./05-mechanics/05-atwood-machine-pulleys.md) — 已實作：[`AtwoodMachinePulleys.vue`](../app/pages/Chapter/AtwoodMachinePulleys.vue)
   - [x] [等速圓周運動：錐動擺與傾斜彎道](./05-mechanics/06-conical-pendulum-banked-curve.md) — 已實作：[`ConicalPendulumBankedCurve.vue`](../app/pages/Chapter/ConicalPendulumBankedCurve.vue)
   - [x] [電梯視重與非慣性座標系（假想力）](./05-mechanics/07-elevator-apparent-weight.md) — 已實作：[`ElevatorApparentWeight.vue`](../app/pages/Chapter/ElevatorApparentWeight.vue)
   - [x] [靜力平衡：梯子靠牆與摩擦臨界傾角](./05-mechanics/08-static-equilibrium-ladder.md) — 已實作：[`StaticEquilibriumLadder.vue`](../app/pages/Chapter/StaticEquilibriumLadder.vue)
   - [x] [功能定理與彈簧高低軌道](./05-mechanics/09-work-energy-spring-track.md) — 已實作：[`WorkEnergySpringTrack.vue`](../app/pages/Chapter/WorkEnergySpringTrack.vue)
6. [06 - 流體與熱力學（Fluids & Thermodynamics）](./06-fluids-and-thermodynamics/README.md)
   - [x] [熱平衡、比熱與相變化（加熱曲線）](./06-fluids-and-thermodynamics/01-heat-equilibrium-specific-heat.md) — 已實作：[`HeatEquilibriumSpecificHeat.vue`](../app/pages/Chapter/HeatEquilibriumSpecificHeat.vue)
   - [x] [卡諾熱機與 PV 循環圖](./06-fluids-and-thermodynamics/02-carnot-heat-engine.md) — 已實作：[`CarnotHeatEngine.vue`](../app/pages/Chapter/CarnotHeatEngine.vue)
   - [ ] [帕斯卡原理與液壓千斤頂](./06-fluids-and-thermodynamics/03-pascals-principle-hydraulic-press.md)
7. [07 - 重力與天文（Gravity & Astronomy）](./07-gravity-and-astronomy/README.md)
   - [x] [克卜勒三大定律（橢圓軌道與等面積速率）](./07-gravity-and-astronomy/01-keplers-laws.md) — 已實作：[`KeplersLaws.vue`](../app/pages/Chapter/KeplersLaws.vue)
   - [x] [雙星系統與共同質心軌道](./07-gravity-and-astronomy/02-binary-stars-barycenter.md) — 已實作：[`BinaryStarsBarycenter.vue`](../app/pages/Chapter/BinaryStarsBarycenter.md)
   - [x] [逃脫速率與衛星變軌（霍曼轉移軌道）](./07-gravity-and-astronomy/03-escape-velocity-hohmann-transfer.md) — 已實作：[`EscapeVelocityHohmann.vue`](../app/pages/Chapter/EscapeVelocityHohmann.vue)
   - [x] [地球自轉與緯度重力／科氏力](./07-gravity-and-astronomy/04-earth-rotation-coriolis.md) — 已實作：[`EarthRotationCoriolis.vue`](../app/pages/Chapter/EarthRotationCoriolis.vue)
8. [08 - 進階與延伸主題（Advanced Topics）](./08-advanced-topics/README.md)
   - [ ] [RC 電路充放電與時間常數](./08-advanced-topics/05-rc-circuit.md)
   - [x] [偏振與馬呂斯定律（三偏振片悖論）](./08-advanced-topics/04-polarization-malus.md) — 已實作：[`PolarizationMalus.vue`](../app/pages/Chapter/PolarizationMalus.vue)
   - [x] [薄膜干涉（肥皂膜與牛頓環）](./08-advanced-topics/05-thin-film-interference.md) — 已實作：[`ThinFilmInterference.vue`](../app/pages/Chapter/ThinFilmInterference.vue)
   - [ ] [拍頻與聲波差頻干涉](./08-advanced-topics/04-beats-superposition.md)
   - [ ] [放射性衰變與半衰期（蒙地卡羅模擬）](./08-advanced-topics/04-radioactive-decay.md)
   - [ ] [伯努利定律與文氏管（流線與壓差）](./08-advanced-topics/01-bernoulli-venturi.md)

## 企劃統計

目前 8 大分類、共 **47 項企劃**：

- 已實作：**39** 項
- 待實作（高中核心）：**4** 項（`01`–`07` 新企劃）
- 待實作（進階延伸）：**4** 項（`08-advanced-topics`）
