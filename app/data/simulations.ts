import type { LocalizedText } from "~/composables/useI18n";

export type SimulationCategoryId =
  | "mechanics"
  | "oscillations-waves"
  | "gravity-astronomy"
  | "fluids-thermodynamics"
  | "electromagnetism"
  | "optics"
  | "modern-physics";

export interface SimulationCategory {
  id: SimulationCategoryId;
  title: LocalizedText;
  description: LocalizedText;
  icon: string;
}

export interface SimulationItem {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  image: string;
  to: string;
  icon: string;
  category: SimulationCategoryId;
  keywords: string[];
}

export const SIM_CATEGORIES: SimulationCategory[] = [
  {
    id: "mechanics",
    title: {
      en: "Classical Mechanics",
      "zh-TW": "古典力學",
    },
    description: {
      en: "Motion, forces, energy, momentum, friction, and rigid-body collisions.",
      "zh-TW": "運動學、力、能量、動量守恆、摩擦力與碰撞模擬。",
    },
    icon: "lucide:move-up-right",
  },
  {
    id: "oscillations-waves",
    title: {
      en: "Oscillations & Waves",
      "zh-TW": "振動與波動",
    },
    description: {
      en: "Periodic motion, harmonic oscillators, damping, and acoustic wave shifts.",
      "zh-TW": "週期運動、簡諧振動、阻尼效應與聲波頻率變化。",
    },
    icon: "lucide:waves",
  },
  {
    id: "gravity-astronomy",
    title: {
      en: "Gravity & Astronomy",
      "zh-TW": "重力與天文",
    },
    description: {
      en: "Planetary orbits, gravitational force vectors, and multi-body chaos.",
      "zh-TW": "行星軌道、萬有引力向量與多體混沌系統。",
    },
    icon: "lucide:orbit",
  },
  {
    id: "fluids-thermodynamics",
    title: {
      en: "Fluids & Thermodynamics",
      "zh-TW": "流體與熱力學",
    },
    description: {
      en: "Buoyancy, density balance, gas particle collisions, and state equations.",
      "zh-TW": "浮力與密度平衡、氣體分子碰撞與熱力學狀態變化。",
    },
    icon: "lucide:droplets",
  },
  {
    id: "electromagnetism",
    title: {
      en: "Electromagnetism",
      "zh-TW": "電磁學",
    },
    description: {
      en: "Charged particle motion, electric and magnetic fields, and Lorentz forces.",
      "zh-TW": "帶電粒子在電場與磁場中的運動、羅侖茲力與漂移現象。",
    },
    icon: "lucide:magnet",
  },
  {
    id: "optics",
    title: {
      en: "Optics",
      "zh-TW": "光學",
    },
    description: {
      en: "Light refraction, reflection, total internal reflection, dispersion, and optical imaging.",
      "zh-TW": "光的折射與反射、全反射、色散現象與幾何光學成像。",
    },
    icon: "lucide:sun-medium",
  },
  {
    id: "modern-physics",
    title: {
      en: "Modern & Atomic Physics",
      "zh-TW": "近代與原子物理",
    },
    description: {
      en: "Atomic structure, quantum light emission, and charged-particle scattering.",
      "zh-TW": "原子核結構、量子光電效應與庫侖斥力作用下的帶電粒子散射。",
    },
    icon: "lucide:atom",
  },
];

export const SIMULATIONS: SimulationItem[] = [
  // Classical Mechanics (6)
  {
    id: "projectile",
    title: {
      en: "Projectile Motion",
      "zh-TW": "斜拋運動",
    },
    description: {
      en: "Analyze projectile motion and trajectories. Experiment with launch angle and initial velocity.",
      "zh-TW": "分析拋體運動與軌跡，調整發射角度與初速度觀察射程與高度變化。",
    },
    image: "/images/sims/projectile.svg",
    to: "/Chapter/Projectile",
    icon: "lucide:move-up-right",
    category: "mechanics",
    keywords: ["projectile", "trajectory", "parabola", "拋體", "斜拋", "軌跡"],
  },
  {
    id: "kinetics",
    title: {
      en: "Kinetics & Trajectory",
      "zh-TW": "運動學與軌跡分析",
    },
    description: {
      en: "Analyze projectile velocity decomposition, flight time, and parabolic trajectories with interactive physics controls.",
      "zh-TW": "透過互動控制分析速度分量拆解、飛行時間與拋物線軌跡。",
    },
    image: "/images/sims/kinetics.svg",
    to: "/Chapter/Kinetics",
    icon: "lucide:trending-up",
    category: "mechanics",
    keywords: ["kinetics", "kinematics", "velocity", "運動學", "速度", "軌跡"],
  },
  {
    id: "incline",
    title: {
      en: "Incline Plane",
      "zh-TW": "斜面運動",
    },
    description: {
      en: "Study forces on an inclined plane. Observe how friction and angle affect the motion of a block.",
      "zh-TW": "研究斜面上的受力分析，觀察摩擦係數與傾角如何影響滑塊運動。",
    },
    image: "/images/sims/incline.svg",
    to: "/Chapter/Incline",
    icon: "lucide:triangle",
    category: "mechanics",
    keywords: ["incline", "slope", "friction", "force", "斜面", "摩擦力", "力"],
  },
  {
    id: "stopping-distance",
    title: {
      en: "Stopping Distance",
      "zh-TW": "煞車停止距離",
    },
    description: {
      en: "Visualize and inspect raw data about the stopping distance of a vehicle.",
      "zh-TW": "視覺化呈現車輛煞車停止距離與相關物理數據。",
    },
    image: "/images/sims/stopping-distance.svg",
    to: "/Chapter/StoppingDistanceSim",
    icon: "lucide:car",
    category: "mechanics",
    keywords: [
      "stopping",
      "braking",
      "distance",
      "car",
      "vehicle",
      "煞車",
      "停止距離",
      "反應時間",
    ],
  },
  {
    id: "collision",
    title: {
      en: "3D Collision Lab",
      "zh-TW": "3D 碰撞實驗室",
    },
    description: {
      en: "Explore elastic and inelastic 3D collisions. Track momentum conservation, restitution, impulse, and center of mass motion.",
      "zh-TW": "探索彈性與非彈性 3D 碰撞，追蹤動量守恆、恢復係數、衝量與質心運動。",
    },
    image: "/images/sims/collision.svg",
    to: "/Chapter/collision",
    icon: "lucide:zap",
    category: "mechanics",
    keywords: [
      "collision",
      "momentum",
      "elastic",
      "impulse",
      "碰撞",
      "動量",
      "彈性",
      "質心",
    ],
  },
  {
    id: "bowl",
    title: {
      en: "Parabolic Bowl Lab",
      "zh-TW": "拋物面碗模擬",
    },
    description: {
      en: "Simulate a particle sliding inside a 3D parabolic bowl. Track normal force, orbital speed, and energy conservation.",
      "zh-TW": "模擬質點在 3D 拋物面碗內滑動，觀察正向力、軌道速率與能量守恆。",
    },
    image: "/images/sims/bowl.svg",
    to: "/Chapter/BowlSimulation",
    icon: "lucide:circle-dashed",
    category: "mechanics",
    keywords: [
      "bowl",
      "parabolic",
      "normal force",
      "energy",
      "拋物面",
      "正向力",
      "能量守恆",
    ],
  },

  // Oscillations & Waves (4)
  {
    id: "pendulum",
    title: {
      en: "Pendulum",
      "zh-TW": "單擺",
    },
    description: {
      en: "Explore the physics of a simple pendulum. Adjust length and gravity to see how the period changes.",
      "zh-TW": "探索單擺的物理特性，調整擺長與重力加速度觀察週期變化。",
    },
    image: "/images/sims/pendulum.svg",
    to: "/Chapter/Pendulum",
    icon: "lucide:timer",
    category: "oscillations-waves",
    keywords: ["pendulum", "period", "gravity", "單擺", "週期", "擺長"],
  },
  {
    id: "shm",
    title: {
      en: "Simple Harmonic Motion",
      "zh-TW": "簡諧運動",
    },
    description: {
      en: "Explore mass–spring oscillations, damping regimes, mechanical energy exchange, and phase-space trajectories.",
      "zh-TW": "探索彈簧質塊振盪、阻尼狀態、力學能轉換與相空間軌跡。",
    },
    image: "/images/sims/shm.svg",
    to: "/Chapter/SimpleHarmonicMotion",
    icon: "lucide:activity",
    category: "oscillations-waves",
    keywords: [
      "shm",
      "spring",
      "oscillation",
      "damping",
      "harmonic",
      "簡諧",
      "彈簧",
      "阻尼",
      "振動",
    ],
  },
  {
    id: "doppler",
    title: {
      en: "Doppler Effect",
      "zh-TW": "都卜勒效應",
    },
    description: {
      en: "Explore the Doppler effect in sound waves. Adjust velocity and observe how the frequency changes.",
      "zh-TW": "探索聲波中的都卜勒效應，調整波源速度觀察頻率變化。",
    },
    image: "/images/sims/doppler.svg",
    to: "/Chapter/PhysicsDoppler",
    icon: "lucide:waves",
    category: "oscillations-waves",
    keywords: ["doppler", "sound", "wave", "frequency", "都卜勒", "聲波", "頻率"],
  },
  {
    id: "standing-waves",
    title: {
      en: "Wave Superposition & Standing Waves",
      "zh-TW": "波的疊加與駐波",
    },
    description: {
      en: "Decompose standing waves into opposing traveling waves across fixed strings, open pipes, and closed pipes with Web Audio pitch synthesis.",
      "zh-TW": "拆解反向行進波疊加形成駐波的過程，支援兩端固定弦、開管與閉管氣柱共鳴，並提供 Web Audio 即時音高播放。",
    },
    image: "/images/sims/standing-waves.svg",
    to: "/Chapter/StandingWaves",
    icon: "lucide:audio-waveform",
    category: "oscillations-waves",
    keywords: [
      "standing wave",
      "superposition",
      "harmonic",
      "overtone",
      "resonance",
      "string vibration",
      "air column",
      "open pipe",
      "closed pipe",
      "node",
      "antinode",
      "sound",
      "駐波",
      "波的疊加",
      "諧波",
      "泛音",
      "基頻",
      "氣柱共鳴",
      "弦振動",
      "開管",
      "閉管",
      "波節",
      "波腹",
      "聲波",
    ],
  },

  // Gravity & Astronomy (2)
  {
    id: "earth-orbit",
    title: {
      en: "Earth Orbit Simulation",
      "zh-TW": "地球軌道模擬",
    },
    description: {
      en: "Visualize gravitational orbital motion with adjustable time and speed scales and interactive force vectors.",
      "zh-TW": "視覺化萬有引力軌道運動，可調整時間與速度倍率並觀察受力向量。",
    },
    image: "/images/sims/earth-orbit.svg",
    to: "/Chapter/EarthOrbitSimulation",
    icon: "lucide:globe",
    category: "gravity-astronomy",
    keywords: [
      "orbit",
      "earth",
      "gravity",
      "satellite",
      "planet",
      "軌道",
      "地球",
      "萬有引力",
      "衛星",
    ],
  },
  {
    id: "three-body",
    title: {
      en: "Three Body Simulation",
      "zh-TW": "三體運動模擬",
    },
    description: {
      en: "Observe the complex gravitational interactions between three bodies. Adjust masses and watch the chaotic orbits unfold.",
      "zh-TW": "觀察三個天體間複雜的重力交互作用，調整質量欣賞混沌軌道。",
    },
    image: "/images/sims/three-body.svg",
    to: "/Chapter/ThreeBodySimulation",
    icon: "lucide:orbit",
    category: "gravity-astronomy",
    keywords: [
      "three body",
      "chaos",
      "gravity",
      "orbit",
      "astronomy",
      "三體",
      "混沌",
      "引力",
      "天文",
    ],
  },

  // Fluids & Thermodynamics (2)
  {
    id: "buoyancy",
    title: {
      en: "Buoyancy & Archimedes Lab",
      "zh-TW": "浮力與阿基米德實驗室",
    },
    description: {
      en: "Explore floating, neutral, and sinking regimes. Adjust object and fluid densities to observe Archimedes' principle.",
      "zh-TW": "探索浮起、懸浮與下沉狀態，調整物體與液體密度觀察阿基米德原理。",
    },
    image: "/images/sims/buoyancy.svg",
    to: "/Chapter/Buoyancy",
    icon: "lucide:droplets",
    category: "fluids-thermodynamics",
    keywords: [
      "buoyancy",
      "archimedes",
      "density",
      "fluid",
      "浮力",
      "阿基米德",
      "密度",
      "流體",
    ],
  },
  {
    id: "ideal-gas",
    title: {
      en: "Ideal Gas Lab",
      "zh-TW": "理想氣體實驗室",
    },
    description: {
      en: "Explore microscopic gas particle collisions, pressure, temperature, RMS speed, and thermodynamic processes.",
      "zh-TW": "探索微觀氣體分子碰撞、壓力、溫度、方均根速率與熱力學過程。",
    },
    image: "/images/sims/ideal-gas.svg",
    to: "/Chapter/IdealGasSimulation",
    icon: "lucide:wind",
    category: "fluids-thermodynamics",
    keywords: [
      "ideal gas",
      "pressure",
      "temperature",
      "thermo",
      "理想氣體",
      "壓力",
      "溫度",
      "熱力學",
    ],
  },

  // Electromagnetism (3)
  {
    id: "lorentz-force",
    title: {
      en: "Lorentz Force Lab",
      "zh-TW": "羅侖茲力實驗室",
    },
    description: {
      en: "Explore charged particle trajectories in uniform electric and magnetic fields. Observe cyclotron orbits, helices, E × B drift, and velocity selectors.",
      "zh-TW": "探索帶電粒子在均勻電場與磁場中的軌跡，觀察迴旋圓周、螺旋線、E × B 漂移與速度選擇器。",
    },
    image: "/images/sims/lorentz-force.svg",
    to: "/Chapter/LorentzForce",
    icon: "lucide:magnet",
    category: "electromagnetism",
    keywords: [
      "lorentz",
      "electromagnetism",
      "magnetic field",
      "electric field",
      "cyclotron",
      "helix",
      "drift",
      "velocity selector",
      "larmor",
      "charge",
      "羅侖茲力",
      "勞侖茲力",
      "電磁學",
      "磁場",
      "電場",
      "迴旋",
      "螺旋",
      "漂移",
      "速度選擇器",
      "帶電粒子",
    ],
  },
  {
    id: "electromagnetic-induction",
    title: {
      en: "Electromagnetic Induction",
      "zh-TW": "電磁感應（法拉第／冷次定律）",
    },
    description: {
      en: "Drag a 3D bar magnet through a solenoid coil to explore Faraday's law, Lenz's law opposing force, induced current flow, and galvanometer deflection.",
      "zh-TW": "親手拖曳 3D 條形磁鐵進出線圈，即時觀察磁通量變化、感應電動勢、冷次定律阻力、電流方向與檢流計指針偏轉。",
    },
    image: "/images/sims/electromagnetic-induction.svg",
    to: "/Chapter/ElectromagneticInduction",
    icon: "lucide:zap",
    category: "electromagnetism",
    keywords: [
      "electromagnetic induction",
      "faraday",
      "lenz",
      "magnetic flux",
      "emf",
      "solenoid",
      "coil",
      "magnet",
      "galvanometer",
      "induced current",
      "electron flow",
      "電磁感應",
      "法拉第",
      "冷次定律",
      "磁通量",
      "感應電動勢",
      "感應電流",
      "線圈",
      "螺線管",
      "磁鐵",
      "檢流計",
      "電磁學",
    ],
  },
  {
    id: "electric-field",
    title: {
      en: "Point Charge Electric Field",
      "zh-TW": "點電荷電場線與等位線",
    },
    description: {
      en: "Add and drag positive/negative point charges in 3D to explore field lines, vector arrows, equipotential contours, potential terrain, and test charge trajectories.",
      "zh-TW": "在 3D 空間自由新增與拖曳正負點電荷，即時觀察電力線、電場向量場、彩色等位線、3D 電位地形與測試電荷軌跡。",
    },
    image: "/images/sims/electric-field.svg",
    to: "/Chapter/ElectricField",
    icon: "lucide:sparkles",
    category: "electromagnetism",
    keywords: [
      "electric field",
      "point charge",
      "equipotential",
      "potential",
      "voltage",
      "coulomb",
      "dipole",
      "quadrupole",
      "parallel plates",
      "test charge",
      "electrostatics",
      "field lines",
      "電場",
      "點電荷",
      "電力線",
      "電場線",
      "等位線",
      "等位面",
      "電位",
      "電位能",
      "庫侖定律",
      "電偶極",
      "四極",
      "平行帶電板",
      "測試電荷",
      "靜電學",
      "電磁學",
    ],
  },

  // Optics (3)
  {
    id: "snells-law",
    title: {
      en: "Snell's Law & Total Internal Reflection",
      "zh-TW": "折射定律與全反射（斯乃爾定律）",
    },
    description: {
      en: "Drag the 3D laser to explore Snell's law, critical angles, total internal reflection, Fresnel reflectance, Brewster's angle, and white light dispersion.",
      "zh-TW": "拖曳 3D 雷射探索斯乃爾定律、臨界角、全反射、菲涅爾反射率、布魯斯特角與白光色散。",
    },
    image: "/images/sims/snells-law.svg",
    to: "/Chapter/SnellsLaw",
    icon: "lucide:sun-medium",
    category: "optics",
    keywords: [
      "snell",
      "optics",
      "refraction",
      "reflection",
      "total internal reflection",
      "tir",
      "critical angle",
      "brewster",
      "fresnel",
      "dispersion",
      "prism",
      "light",
      "laser",
      "折射",
      "反射",
      "全反射",
      "斯乃爾",
      "臨界角",
      "光學",
      "色散",
      "布魯斯特角",
      "菲涅爾",
    ],
  },
  {
    id: "thin-lens",
    title: {
      en: "Thin Lens & Mirror Imaging",
      "zh-TW": "薄透鏡與面鏡成像",
    },
    description: {
      en: "Drag a candle or arrow along a 3D optical bench to trace principal rays through convex/concave lenses and mirrors, observing real and virtual images.",
      "zh-TW": "在 3D 光學實驗台拖曳蠟燭或箭頭，即時追蹤凸／凹透鏡與面鏡的三條特殊光線、實像與虛像變化。",
    },
    image: "/images/sims/thin-lens.svg",
    to: "/Chapter/ThinLens",
    icon: "lucide:focus",
    category: "optics",
    keywords: [
      "lens",
      "thin lens",
      "mirror",
      "convex",
      "concave",
      "focal length",
      "magnification",
      "real image",
      "virtual image",
      "ray tracing",
      "optics",
      "imaging",
      "透鏡",
      "薄透鏡",
      "凸透鏡",
      "凹透鏡",
      "面鏡",
      "凹面鏡",
      "凸面鏡",
      "焦距",
      "成像",
      "放大率",
      "實像",
      "虛像",
      "光學",
    ],
  },
  {
    id: "double-slit-interference",
    title: {
      en: "Young's Double-Slit Interference",
      "zh-TW": "楊氏雙狹縫干涉",
    },
    description: {
      en: "Explore coherent wavefront superposition, wavelength RGB colors, single-slit diffraction envelopes, white-light fringes, and path differences on an interactive 3D optical bench.",
      "zh-TW": "在 3D 光學實驗台觀察同心圓波前疊加、波長 RGB 顏色、單狹縫繞射包絡線、白光彩色條紋與光程差變化。",
    },
    image: "/images/sims/double-slit-interference.svg",
    to: "/Chapter/DoubleSlitInterference",
    icon: "lucide:columns-2",
    category: "optics",
    keywords: [
      "double slit",
      "young",
      "interference",
      "diffraction",
      "single slit",
      "wavelength",
      "fringe",
      "path difference",
      "envelope",
      "sinc",
      "white light",
      "optics",
      "wave optics",
      "楊氏",
      "雙狹縫",
      "單狹縫",
      "干涉",
      "繞射",
      "條紋",
      "波長",
      "光程差",
      "包絡線",
      "波動光學",
      "光學",
    ],
  },

  // Modern & Atomic Physics (2)
  {
    id: "photoelectric-effect",
    title: {
      en: "Photoelectric Effect",
      "zh-TW": "光電效應",
    },
    description: {
      en: "Explore photon emission, work functions, stopping potential, and live I-V and Kmax-f curves in a 3D quartz phototube.",
      "zh-TW": "在 3D 石英真空光電管中調整波長、光強度、金屬功函數與偏壓，觀察光子撞擊、截止電壓與即時 I-V / Kmax-f 曲線。",
    },
    image: "/images/sims/photoelectric-effect.svg",
    to: "/Chapter/PhotoelectricEffect",
    icon: "lucide:zap",
    category: "modern-physics",
    keywords: [
      "photoelectric",
      "photon",
      "electron",
      "work function",
      "stopping potential",
      "einstein",
      "planck",
      "quantum",
      "uv",
      "threshold",
      "光電效應",
      "光子",
      "光電子",
      "功函數",
      "截止電壓",
      "截止頻率",
      "愛因斯坦",
      "普朗克",
      "近代物理",
      "紫外光",
    ],
  },
  {
    id: "rutherford",
    title: {
      en: "Rutherford Scattering",
      "zh-TW": "拉塞福散射",
    },
    description: {
      en: "Simulate alpha particle scattering by a nucleus. Adjust impact parameter and velocity to observe Coulomb repulsion.",
      "zh-TW": "模擬 α 粒子受原子核散射的過程，調整撞擊參數與速度觀察庫侖斥力。",
    },
    image: "/images/sims/rutherford.svg",
    to: "/Chapter/RutherfordScattering",
    icon: "lucide:atom",
    category: "modern-physics",
    keywords: [
      "rutherford",
      "scattering",
      "alpha",
      "nucleus",
      "coulomb",
      "atom",
      "拉塞福",
      "散射",
      "原子核",
      "庫侖",
    ],
  },
];

export function getSimulationsByCategory(categoryId: SimulationCategoryId) {
  return SIMULATIONS.filter((sim) => sim.category === categoryId);
}
