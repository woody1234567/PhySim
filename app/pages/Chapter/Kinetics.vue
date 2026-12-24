<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Simulation Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] bg-gradient-to-b from-sky-300 to-sky-100 overflow-hidden shrink-0 lg:shrink"
    >
      <!-- Canvas Target -->
      <canvas
        ref="canvasRef"
        class="w-full h-full block outline-none touch-none"
      ></canvas>

      <!-- Top Overlay Bar (Anti-Overlap) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <div
          class="flex flex-col gap-1 sm:gap-2 max-w-[70%] sm:max-w-none"
        >
          <h1
            class="text-base sm:text-xl lg:text-2xl font-bold text-slate-800 drop-shadow-md leading-tight"
          >
            {{ ui.title }}
          </h1>
          <div class="badge badge-primary badge-sm sm:badge-lg shadow-sm font-mono text-[10px] sm:text-xs">
            t: {{ currentTime.toFixed(2) }} s
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="pointer-events-auto flex flex-wrap justify-end gap-1 sm:gap-2">
          <button
            @click="showHelpModal = true"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm md:btn-md text-primary-focus bg-base-100/70 backdrop-blur hover:bg-base-200 shadow transition-all"
            :title="ui.physicsExplanation"
          >
            <Icon name="heroicons:question-mark-circle" class="h-5 w-5 sm:h-6 sm:w-6" />
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <div
          v-if="isFinished"
          class="badge badge-error badge-sm sm:badge-lg animate-pulse shadow-sm self-start sm:mx-auto"
        >
          {{ ui.impactDetected }}
        </div>
      </div>

      <!-- Physics Help Modal -->
      <dialog class="modal" :class="{ 'modal-open': showHelpModal }">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6 bg-base-100 border border-base-300 text-base-content">
          <h3 class="font-bold text-xl sm:text-2xl mb-4 flex items-center gap-2">
            <Icon name="heroicons:academic-cap" class="text-primary text-2xl sm:text-3xl shrink-0" />
            {{ ui.helpTitle }}
          </h3>

          <div v-if="isZh" class="space-y-4 text-sm leading-relaxed overflow-y-auto max-h-[68dvh] pr-2">
            <section>
              <h4 class="font-bold text-lg text-secondary">1. 拋體運動</h4>
              <p>
                球的軌跡由初速度（<MathLatex formula="v_0" />）分解為水平與垂直分量所決定：
              </p>
              <ul class="list-disc ml-6 mt-2 space-y-1">
                <li><strong>水平分量（<MathLatex formula="v_x" />）：</strong> <MathLatex formula="v_0 \cdot \cos(\theta)" /> — 忽略空氣阻力時為等速。</li>
                <li><strong>垂直分量（<MathLatex formula="v_y" />）：</strong> <MathLatex formula="v_0 \cdot \sin(\theta) - g \cdot t" /> — 受重力加速度影響。</li>
              </ul>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">2. 位置方程式</h4>
              <div class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 italic overflow-x-auto">
                <MathLatex formula="x(t) = v_{0x} \cdot t" :inline="false" />
                <MathLatex formula="y(t) = h_0 + v_{0y} \cdot t - \frac{1}{2} g t^2" :inline="false" />
              </div>
              <p>
                其中 <MathLatex formula="h_0" /> 為初始高度，<MathLatex formula="g" /> 為重力加速度。
              </p>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">3. 斜面互動</h4>
              <p>
                地面可依角度（<MathLatex formula="\alpha" />）傾斜，這會改變撞擊表面的法向量，進而影響球的彈跳與滾動方式：
              </p>
              <ul class="list-disc ml-6 space-y-1">
                <li><strong>摩擦力：</strong> 依據正向力分量與摩擦係數（<MathLatex formula="\mu" />）計算。</li>
                <li><strong>撞擊：</strong> 碰撞處理交由 Cannon-es 物理引擎負責，模擬彈性恢復係數。</li>
              </ul>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">4. 參數說明</h4>
              <ul class="list-disc ml-6 space-y-2">
                <li><strong>發射仰角：</strong> 控制初速度方向；在平坦地面上 45° 通常可達最大射程。</li>
                <li><strong>初始高度：</strong> 增加飛行時間與初始位能。</li>
                <li><strong>地面傾角：</strong> 模擬「上坡」（正值）或「下坡」（負值）條件。</li>
              </ul>
            </section>
          </div>
          <div v-else class="space-y-4 text-sm leading-relaxed overflow-y-auto max-h-[68dvh] pr-2">
            <section>
              <h4 class="font-bold text-lg text-secondary">1. Projectile Motion</h4>
              <p>
                The trajectory of the ball is determined by decomposing its initial velocity (<MathLatex formula="v_0" />) into horizontal and vertical components:
              </p>
              <ul class="list-disc ml-6 mt-2 space-y-1">
                <li><strong>Horizontal (<MathLatex formula="v_x" />):</strong> <MathLatex formula="v_0 \cdot \cos(\theta)" /> - Constant (ignoring air resistance).</li>
                <li><strong>Vertical (<MathLatex formula="v_y" />):</strong> <MathLatex formula="v_0 \cdot \sin(\theta) - g \cdot t" /> - Subject to gravitational acceleration.</li>
              </ul>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">2. Position Equations</h4>
              <div class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 italic overflow-x-auto">
                <MathLatex formula="x(t) = v_{0x} \cdot t" :inline="false" />
                <MathLatex formula="y(t) = h_0 + v_{0y} \cdot t - \frac{1}{2} g t^2" :inline="false" />
              </div>
              <p>
                where <MathLatex formula="h_0" /> is the initial height and <MathLatex formula="g" /> is the gravitational acceleration.
              </p>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">3. Slope Interaction</h4>
              <p>
                The ground can be tilted by an angle (<MathLatex formula="\alpha" />). This changes the normal vector of the impact surface, affecting how the ball bounces and rolls:
              </p>
              <ul class="list-disc ml-6 space-y-1">
                <li><strong>Friction:</strong> Calculated based on the normal force component and the friction coefficient (<MathLatex formula="\mu" />).</li>
                <li><strong>Impact:</strong> The collision handling is performed by the Cannon-es physics engine, simulating elastic restitution.</li>
              </ul>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">4. Parameters Guide</h4>
              <ul class="list-disc ml-6 space-y-2">
                <li><strong>Launch Angle:</strong> Controls the direction of initial velocity. 45° typically yields maximum range on flat ground.</li>
                <li><strong>Initial Height:</strong> Increases the time of flight and potential energy.</li>
                <li><strong>Slope Angle:</strong> Simulates "uphill" (positive) or "downhill" (negative) conditions.</li>
              </ul>
            </section>
          </div>

          <div class="modal-action mt-6">
            <button class="btn btn-primary" @click="showHelpModal = false">{{ ui.gotIt }}</button>
          </div>
        </div>
        <form method="dialog" class="modal-backdrop">
          <button @click="showHelpModal = false">{{ ui.close }}</button>
        </form>
      </dialog>
    </div>

    <!-- RESIZER BAR (Desktop only) -->
    <div
      class="hidden lg:flex w-2 h-full cursor-col-resize bg-base-300 hover:bg-primary transition-colors items-center justify-center z-30 select-none shrink-0"
      :title="ui.dragResizeTitle"
      @mousedown="startResize"
    >
      <div class="w-0.5 h-8 bg-base-content/25 rounded-full"></div>
    </div>

    <!-- RIGHT (Desktop) / BOTTOM (Mobile): Sidebar / Tabbed Controls -->
    <div
      class="flex flex-col w-full lg:h-full lg:w-[var(--sidebar-w)] lg:min-w-[260px] bg-base-200 shadow-xl lg:border-l border-t lg:border-t-0 border-base-300 shrink-0 z-20"
      :style="{ '--sidebar-w': sidebarWidth + 'px' }"
    >
      <!-- Sidebar Header -->
      <div class="flex justify-between items-center px-3 py-2.5 lg:p-4 bg-base-100 border-b border-base-300">
        <h2 class="text-base lg:text-lg font-bold flex items-center gap-2">
          <Icon name="lucide:settings" class="h-4 w-4 lg:h-5 lg:w-5 text-primary" />
          <span>{{ ui.configuration }}</span>
        </h2>
        <button
          class="btn btn-ghost btn-xs btn-circle"
          :title="ui.physicsExplanation"
          @click.stop="showHelpModal = true"
        >
          <Icon name="lucide:book-open" class="h-4 w-4" />
        </button>
      </div>

      <!-- Mobile Tab Bar (< lg) -->
      <div
        role="tablist"
        class="grid grid-cols-3 lg:hidden bg-base-100 border-b border-base-300 px-2 pt-2 gap-1"
      >
        <button
          role="tab"
          type="button"
          class="flex items-center justify-center gap-1.5 py-2 text-xs rounded-t-lg transition-colors"
          :class="
            activeMobileTab === 'control'
              ? 'bg-base-200 text-primary font-bold border border-b-0 border-base-300'
              : 'text-base-content/70 hover:text-base-content hover:bg-base-200/50'
          "
          :aria-selected="activeMobileTab === 'control'"
          @click="activeMobileTab = 'control'"
        >
          <Icon name="lucide:sliders-horizontal" class="h-3.5 w-3.5" />
          <span>{{ ui.tabControl }}</span>
        </button>
        <button
          role="tab"
          type="button"
          class="flex items-center justify-center gap-1.5 py-2 text-xs rounded-t-lg transition-colors"
          :class="
            activeMobileTab === 'chart'
              ? 'bg-base-200 text-secondary font-bold border border-b-0 border-base-300'
              : 'text-base-content/70 hover:text-base-content hover:bg-base-200/50'
          "
          :aria-selected="activeMobileTab === 'chart'"
          @click="activeMobileTab = 'chart'"
        >
          <Icon name="lucide:line-chart" class="h-3.5 w-3.5" />
          <span>{{ ui.tabChart }}</span>
        </button>
        <button
          role="tab"
          type="button"
          class="flex items-center justify-center gap-1.5 py-2 text-xs rounded-t-lg transition-colors"
          :class="
            activeMobileTab === 'data'
              ? 'bg-base-200 text-accent font-bold border border-b-0 border-base-300'
              : 'text-base-content/70 hover:text-base-content hover:bg-base-200/50'
          "
          :aria-selected="activeMobileTab === 'data'"
          @click="activeMobileTab = 'data'"
        >
          <Icon name="lucide:activity" class="h-3.5 w-3.5" />
          <span>{{ ui.tabData }}</span>
        </button>
      </div>

      <!-- Panels Wrapper -->
      <div class="flex-grow lg:overflow-y-auto p-2 sm:p-3 lg:p-2 space-y-2">
        <!-- PANEL 1: CONTROLS -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'control' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.parametersAndControl }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Input Grid -->
            <div class="grid grid-cols-2 gap-2">
              <div class="form-control w-full">
                <label class="label"
                  ><span class="label-text-alt">{{ ui.mass }}</span></label
                >
                <input
                  type="number"
                  v-model.number="params.mass"
                  class="input input-bordered input-sm"
                  step="0.1"
                />
              </div>
              <div class="form-control w-full">
                <label class="label"
                  ><span class="label-text-alt">{{ ui.gravity }}</span></label
                >
                <input
                  type="number"
                  v-model.number="params.gravity"
                  class="input input-bordered input-sm"
                  step="0.1"
                />
              </div>
              <div class="form-control w-full">
                <label class="label"
                  ><span class="label-text-alt">{{ ui.initSpeed }}</span></label
                >
                <input
                  type="number"
                  v-model.number="params.initialSpeed"
                  class="input input-bordered input-sm"
                />
              </div>
              <div class="form-control w-full">
                <label class="label"
                  ><span class="label-text-alt"
                    >{{ ui.launchAngle }}</span
                  ></label
                >
                <input
                  type="number"
                  v-model.number="params.launchAngle"
                  class="input input-bordered input-sm"
                />
              </div>
              <div class="form-control w-full">
                <label class="label"
                  ><span class="label-text-alt">{{ ui.initHeight }}</span></label
                >
                <input
                  type="number"
                  v-model.number="params.initialHeight"
                  class="input input-bordered input-sm"
                />
              </div>
              <div class="form-control w-full">
                <label class="label"
                  ><span class="label-text-alt"
                    >{{ ui.slopeAngle }}</span
                  ></label
                >
                <input
                  type="number"
                  v-model.number="params.slopeAngle"
                  class="input input-bordered input-sm"
                />
              </div>
              <div class="form-control w-full col-span-2">
                <label class="label"
                  ><span class="label-text-alt"
                    >{{ ui.frictionCoeff }}</span
                  ></label
                >
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  v-model.number="params.friction"
                  class="range range-sm lg:range-xs range-primary"
                />
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="divider my-1"></div>
            <div class="flex flex-col gap-2">
              <button
                v-if="!isRunning"
                @click="startSimulation"
                class="btn btn-primary btn-sm lg:btn-md w-full"
              >
                {{ currentTime > 0 ? ui.resume : ui.startSimulation }}
              </button>
              <button
                v-else
                @click="pauseSimulation"
                class="btn btn-warning btn-sm lg:btn-md w-full"
              >
                {{ ui.pause }}
              </button>
              <button
                @click="resetSimulation"
                class="btn btn-outline btn-error btn-sm lg:btn-md w-full"
              >
                {{ ui.resetReload }}
              </button>
            </div>
          </div>
        </div>

        <!-- PANEL 2: CHARTS -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'chart' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:line-chart" class="h-4 w-4 text-secondary" />
            {{ ui.analysisCharts }}
          </div>
          <div class="collapse-content pt-3 lg:pt-1">
            <div class="w-full h-60 sm:h-64 lg:h-52 mb-2 bg-white rounded p-2">
              <canvas ref="chartCanvas"></canvas>
            </div>
            <div class="flex gap-2">
              <button @click="updateChart" class="btn btn-sm lg:btn-xs btn-info flex-1">
                {{ ui.plotChart }}
              </button>
            </div>
            <div class="form-control mt-2">
              <label class="label cursor-pointer">
                <span class="label-text text-xs">{{ ui.autoPlotOnFinish }}</span>
                <input
                  type="checkbox"
                  v-model="autoPlot"
                  class="checkbox checkbox-xs"
                />
              </label>
            </div>
          </div>
        </div>

        <!-- PANEL 3: LIVE DATA -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'data' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.liveTelemetry }}
          </div>
          <div class="collapse-content pt-3 lg:pt-1">
            <div class="overflow-x-auto">
              <table class="table table-xs table-zebra w-full font-mono">
                <tbody>
                  <tr>
                    <th>{{ ui.time }}</th>
                    <td>{{ liveData.t }} s</td>
                  </tr>
                  <tr>
                    <th>{{ ui.posX }}</th>
                    <td>{{ liveData.x }} m</td>
                  </tr>
                  <tr>
                    <th>{{ ui.posY }}</th>
                    <td>{{ liveData.y }} m</td>
                  </tr>
                  <tr>
                    <th>{{ ui.posZ }}</th>
                    <td>{{ liveData.z }} m</td>
                  </tr>
                  <tr>
                    <th>{{ ui.vel }}</th>
                    <td>{{ liveData.v }} m/s</td>
                  </tr>
                  <tr>
                    <th>{{ ui.acc }}</th>
                    <td>{{ liveData.a }} m/s²</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <button
              @click="downloadCSV"
              class="btn btn-sm lg:btn-xs btn-ghost w-full mt-2 border border-base-content/20"
            >
              <Icon name="lucide:download" class="h-3.5 w-3.5" />
              {{ ui.exportCsv }}
            </button>
          </div>
        </div>

        <div class="text-xs text-center text-base-content/50 pt-2 pb-1">
          Three.js • Cannon-es • Chart.js
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * PhysicsProjectile.vue
 * A self-contained physics simulation component for Nuxt 4 / Vue 3.
 *
 * Dependencies (ensure these are installed in package.json):
 * - three
 * - cannon-es
 * - chart.js
 */

import { ref, reactive, computed, onMounted, onUnmounted, nextTick, watch } from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as CANNON from "cannon-es";
import { Chart, registerables } from "chart.js";

// Register Chart.js components
Chart.register(...registerables);

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");
const ui = computed(() =>
  isZh.value
    ? {
        title: "物理實驗室",
        impactDetected: "偵測到撞擊",
        physicsExplanation: "物理原理說明",
        helpTitle: "物理概念：動力學與拋體軌跡",
        gotIt: "了解了！",
        close: "關閉",
        configuration: "設定",
        parametersAndControl: "參數與控制",
        mass: "質量 (kg)",
        gravity: "重力加速度 (m/s²)",
        initSpeed: "初速率 (m/s)",
        launchAngle: "發射仰角 (deg)",
        initHeight: "初始高度 (m)",
        slopeAngle: "地面傾角 (deg)",
        frictionCoeff: "摩擦係數 (0-1)",
        resume: "繼續",
        startSimulation: "開始模擬",
        pause: "暫停",
        resetReload: "重設 / 重新載入",
        liveTelemetry: "即時遙測數據",
        time: "時間",
        posX: "位置 X",
        posY: "位置 Y",
        posZ: "位置 Z",
        vel: "速度 |V|",
        acc: "加速度 |A|",
        exportCsv: "匯出 CSV 紀錄",
        analysisCharts: "分析與圖表",
        plotChart: "繪製圖表",
        autoPlotOnFinish: "結束時自動繪圖",
        chartHeight: "高度 (Y)",
        chartVelocity: "速度 (m/s)",
        chartTimeAxis: "時間 (s)",
        chartPositionAxis: "位置 (m)",
        chartVelocityAxis: "速度 (m/s)",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        dragResizeTitle: "拖曳調整寬度",
      }
    : {
        title: "Physics Lab",
        impactDetected: "Impact Detected",
        physicsExplanation: "Physics Explanation",
        helpTitle: "Physics Concepts: Kinetics & Trajectory",
        gotIt: "Got it!",
        close: "close",
        configuration: "Configuration",
        parametersAndControl: "Parameters & Control",
        mass: "Mass (kg)",
        gravity: "Gravity (m/s²)",
        initSpeed: "Init Speed (m/s)",
        launchAngle: "Launch Angle (deg)",
        initHeight: "Init Height (m)",
        slopeAngle: "Slope Angle (deg)",
        frictionCoeff: "Friction Coeff (0-1)",
        resume: "Resume",
        startSimulation: "Start Simulation",
        pause: "Pause",
        resetReload: "Reset / Reload",
        liveTelemetry: "Live Telemetry",
        time: "Time",
        posX: "Pos X",
        posY: "Pos Y",
        posZ: "Pos Z",
        vel: "Vel |V|",
        acc: "Acc |A|",
        exportCsv: "Export CSV Log",
        analysisCharts: "Analysis & Charts",
        plotChart: "Plot Chart",
        autoPlotOnFinish: "Auto-plot on finish",
        chartHeight: "Height (Y)",
        chartVelocity: "Velocity (m/s)",
        chartTimeAxis: "Time (s)",
        chartPositionAxis: "Position (m)",
        chartVelocityAxis: "Velocity (m/s)",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        dragResizeTitle: "Drag to resize",
      }
);

// --- 1. STATE & CONFIGURATION ---

type MobilePanelTab = "control" | "chart" | "data";

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const canvasRef = ref<HTMLCanvasElement | null>(null);
const canvasContainer = ref<HTMLElement | null>(null);
const chartCanvas = ref<HTMLCanvasElement | null>(null);

// Simulation Control Flags
const isRunning = ref(false);
const isFinished = ref(false);
const autoPlot = ref(true);
const currentTime = ref(0);
const showHelpModal = ref(true); // Auto-show on first load

// Physics Parameters
const params = reactive({
  mass: 1.0, // kg
  gravity: 9.81, // m/s^2
  initialSpeed: 15, // m/s
  launchAngle: 45, // degrees (trajectory)
  initialHeight: 2, // meters
  slopeAngle: 0, // degrees (ground incline)
  friction: 0.3, // 0 to 1
  timeStep: 1 / 60,
});

// Live Data for UI
const liveData = reactive({
  t: "0.00",
  x: "0.00",
  y: "0.00",
  z: "0.00",
  v: "0.00",
  a: "0.00",
});

// Data Logging
interface DataPoint {
  t: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  ax: number;
  ay: number;
  az: number;
}
let dataLog: DataPoint[] = [];

// --- 2. ENGINE REFERENCES (Non-reactive for performance) ---

// Three.js
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let ballMesh: THREE.Mesh;
let groundMesh: THREE.Mesh;
let slopeContainer: THREE.Group;
let arrowHelper: THREE.ArrowHelper;

// Cannon.js
let world: CANNON.World;
let ballBody: CANNON.Body;
let groundBody: CANNON.Body;
let physicsMaterial: CANNON.Material;
let physicsContactMaterial: CANNON.ContactMaterial;

// Chart.js
let chartInstance: Chart | null = null;

// Loop ID
let animationFrameId: number | null = null;
let lastCallTime = 0;

// --- 3. INITIALIZATION ---

onMounted(() => {
  if (!import.meta.client) return; // Nuxt safety

  initThree();
  initPhysics();
  initChart();

  // Initial render without running physics
  renderer.render(scene, camera);
  updateVisuals();
});

onUnmounted(() => {
  window.removeEventListener("resize", onWindowResize);
  document.removeEventListener("mousemove", onResize);
  document.removeEventListener("mouseup", stopResize);
  if (animationFrameId) cancelAnimationFrame(animationFrameId);
  if (renderer) renderer.dispose();
  if (chartInstance) chartInstance.destroy();
});

// --- 4. THREE.JS SETUP ---

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  // Scene
  scene = new THREE.Scene();
  scene.background = null; // Let CSS gradient show

  // Camera
  const width = canvasContainer.value.clientWidth;
  const height = canvasContainer.value.clientHeight;
  camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
  camera.position.set(20, 20, 30);
  camera.lookAt(0, 2, 0);

  // Renderer
  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    alpha: true,
  });
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Lighting
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1);
  dirLight.position.set(10, 20, 10);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 2048;
  dirLight.shadow.mapSize.height = 2048;
  dirLight.shadow.camera.near = 0.5;
  dirLight.shadow.camera.far = 50;
  dirLight.shadow.camera.left = -20;
  dirLight.shadow.camera.right = 20;
  dirLight.shadow.camera.top = 20;
  dirLight.shadow.camera.bottom = -20;
  scene.add(dirLight);

  // Container for Rotating Slope
  slopeContainer = new THREE.Group();
  scene.add(slopeContainer);

  // Ground (Visual) - Grid + Plane
  const planeGeo = new THREE.PlaneGeometry(50, 50);
  const planeMat = new THREE.MeshStandardMaterial({
    color: 0xf0f0f0,
    roughness: 0.8,
    side: THREE.DoubleSide,
  });
  groundMesh = new THREE.Mesh(planeGeo, planeMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  slopeContainer.add(groundMesh);

  const gridHelper = new THREE.GridHelper(50, 50, 0x888888, 0xdddddd);
  gridHelper.position.y = 0.01; // slight offset to prevent z-fighting
  slopeContainer.add(gridHelper);

  // Coordinate Axes
  const axesHelper = new THREE.AxesHelper(5);
  slopeContainer.add(axesHelper);

  // Ball (Visual)
  const sphereGeo = new THREE.SphereGeometry(0.5, 32, 32);
  const sphereMat = new THREE.MeshStandardMaterial({
    color: 0xff3e00,
    roughness: 0.4,
  });
  ballMesh = new THREE.Mesh(sphereGeo, sphereMat);
  ballMesh.castShadow = true;
  scene.add(ballMesh); // Ball is in world space, not slope space

  // Velocity Arrow
  arrowHelper = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(0, 0, 0),
    2,
    0x0000ff
  );
  scene.add(arrowHelper);

  // Controls
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;

  // Resize Handler
  window.addEventListener("resize", onWindowResize);
}

function clampSidebarWidth(raw: number): number {
  const maxDynamic = Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH - 8);
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(Math.min(MAX_SIDEBAR_WIDTH, maxDynamic), raw));
}

let isResizing = false;
function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing = true;
  document.addEventListener("mousemove", onResize);
  document.addEventListener("mouseup", stopResize);
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
}

function onResize(e: MouseEvent) {
  if (!isResizing) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  onWindowResize();
}

function stopResize() {
  isResizing = false;
  document.removeEventListener("mousemove", onResize);
  document.removeEventListener("mouseup", stopResize);
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
}

function onWindowResize() {
  if (window.innerWidth >= DESKTOP_BREAKPOINT) {
    sidebarWidth.value = clampSidebarWidth(sidebarWidth.value);
  }
  if (!canvasContainer.value || !renderer || !camera) return;
  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  if (chartInstance && (window.innerWidth >= DESKTOP_BREAKPOINT || activeMobileTab.value === "chart")) {
    chartInstance.resize();
  }
}

// --- 5. PHYSICS SETUP (CANNON) ---

function initPhysics() {
  world = new CANNON.World();
  world.gravity.set(0, -params.gravity, 0);

  // Materials
  physicsMaterial = new CANNON.Material("physics");
  physicsContactMaterial = new CANNON.ContactMaterial(
    physicsMaterial,
    physicsMaterial,
    {
      friction: params.friction,
      restitution: 0.6, // Bounciness
    }
  );
  world.addContactMaterial(physicsContactMaterial);

  // Ground Body (Infinite Plane)
  const groundShape = new CANNON.Plane();
  groundBody = new CANNON.Body({ mass: 0, material: physicsMaterial }); // Static
  groundBody.addShape(groundShape);
  groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(groundBody);

  // Ball Body
  const sphereShape = new CANNON.Sphere(0.5);
  ballBody = new CANNON.Body({
    mass: params.mass,
    material: physicsMaterial,
    shape: sphereShape,
    linearDamping: 0.01,
    angularDamping: 0.01,
  });
  world.addBody(ballBody);

  resetSimulation();
}

// --- 6. SIMULATION CONTROL ---

function resetSimulation() {
  isRunning.value = false;
  isFinished.value = false;
  currentTime.value = 0;
  dataLog = [];

  // 1. Configure World Parameters
  world.gravity.set(0, -params.gravity, 0);
  physicsContactMaterial.friction = params.friction;

  // 2. Configure Slope
  const radSlope = THREE.MathUtils.degToRad(params.slopeAngle);
  const groundQuat = new CANNON.Quaternion();
  groundQuat.setFromEuler(-Math.PI / 2 + radSlope, 0, 0);
  groundBody.quaternion.copy(groundQuat);
  slopeContainer.rotation.x = radSlope;

  // 3. Configure Ball Initial State
  ballBody.position.set(0, params.initialHeight, 0);
  ballBody.velocity.set(0, 0, 0);
  ballBody.angularVelocity.set(0, 0, 0);

  // 4. Calculate Launch Velocity Vector
  const radLaunch = THREE.MathUtils.degToRad(params.launchAngle);
  const vx = params.initialSpeed * Math.cos(radLaunch);
  const vy = params.initialSpeed * Math.sin(radLaunch);
  ballBody.velocity.set(vx, vy, 0);

  updateVisuals();
  updateLiveData();

  if (chartInstance) {
    chartInstance.data.labels = [];
    if (chartInstance.data.datasets[0]) chartInstance.data.datasets[0].data = [];
    if (chartInstance.data.datasets[1]) chartInstance.data.datasets[1].data = [];
    chartInstance.update();
  }
}

function startSimulation() {
  if (isFinished.value) {
    resetSimulation();
  }
  isRunning.value = true;
  lastCallTime = performance.now();
  animate();
}

function pauseSimulation() {
  isRunning.value = false;
  if (animationFrameId) cancelAnimationFrame(animationFrameId);
}

function animate() {
  if (!isRunning.value) return;

  animationFrameId = requestAnimationFrame(animate);

  const now = performance.now();
  const dt = (now - lastCallTime) / 1000;
  lastCallTime = now;

  world.step(params.timeStep, dt, 3);
  currentTime.value += params.timeStep;

  updateVisuals();
  logData();
  updateLiveData();
  checkCollisions();

  controls.update();
  renderer.render(scene, camera);
}

// --- 7. LOGIC & UTILS ---

function updateVisuals() {
  ballMesh.position.copy(ballBody.position as any);
  ballMesh.quaternion.copy(ballBody.quaternion as any);

  const vel = ballBody.velocity;
  const speed = vel.length();
  if (speed > 0.1) {
    arrowHelper.position.copy(ballMesh.position);
    arrowHelper.setDirection(
      new THREE.Vector3(vel.x, vel.y, vel.z).normalize()
    );
    arrowHelper.setLength(Math.min(speed * 0.5, 5));
    arrowHelper.visible = true;
  } else {
    arrowHelper.visible = false;
  }
}

function updateLiveData() {
  liveData.t = currentTime.value.toFixed(2);
  liveData.x = ballBody.position.x.toFixed(2);
  liveData.y = ballBody.position.y.toFixed(2);
  liveData.z = ballBody.position.z.toFixed(2);

  const v = ballBody.velocity.length();
  liveData.v = v.toFixed(2);
  const f = ballBody.force.length();
  liveData.a = (f / params.mass).toFixed(2);
}

function logData() {
  dataLog.push({
    t: currentTime.value,
    x: ballBody.position.x,
    y: ballBody.position.y,
    z: ballBody.position.z,
    vx: ballBody.velocity.x,
    vy: ballBody.velocity.y,
    vz: ballBody.velocity.z,
    ax: ballBody.force.x / params.mass,
    ay: ballBody.force.y / params.mass,
    az: ballBody.force.z / params.mass,
  });
}

function checkCollisions() {
  if (ballBody.position.y < -20) {
    pauseSimulation();
    isFinished.value = true;
    if (autoPlot.value) updateChart();
  }
}

// --- 8. CHARTING ---

function initChart() {
  if (!chartCanvas.value) return;

  chartInstance = new Chart(chartCanvas.value, {
    type: "line",
    data: {
      labels: [],
      datasets: [
        {
          label: ui.value.chartHeight,
          data: [],
          borderColor: "rgb(255, 99, 132)",
          backgroundColor: "rgba(255, 99, 132, 0.5)",
          yAxisID: "y",
          tension: 0.1,
        },
        {
          label: ui.value.chartVelocity,
          data: [],
          borderColor: "rgb(53, 162, 235)",
          backgroundColor: "rgba(53, 162, 235, 0.5)",
          yAxisID: "y1",
          tension: 0.1,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      scales: {
        x: { title: { display: true, text: ui.value.chartTimeAxis } },
        y: {
          type: "linear",
          display: true,
          position: "left",
          title: { display: true, text: ui.value.chartPositionAxis },
        },
        y1: {
          type: "linear",
          display: true,
          position: "right",
          grid: { drawOnChartArea: false },
          title: { display: true, text: ui.value.chartVelocityAxis },
        },
      },
    },
  });
}

function updateChart() {
  if (!chartInstance) return;
  const step = 5;
  const labels = [];
  const dataY = [];
  const dataV = [];
  for (let i = 0; i < dataLog.length; i += step) {
    const p = dataLog[i];
    if (!p) continue;
    labels.push(p.t.toFixed(2));
    dataY.push(p.y);
    dataV.push(Math.sqrt(p.vx * p.vx + p.vy * p.vy + p.vz * p.vz));
  }
  chartInstance.data.labels = labels;
  if (chartInstance.data.datasets[0]) chartInstance.data.datasets[0].data = dataY;
  if (chartInstance.data.datasets[1]) chartInstance.data.datasets[1].data = dataV;
  chartInstance.update();
}

// --- 9. CSV EXPORT ---

function downloadCSV() {
  if (dataLog.length === 0) return;
  let csv = "Time,PosX,PosY,PosZ,VelX,VelY,VelZ,AccX,AccY,AccZ\n";
  dataLog.forEach((row) => {
    csv += `${row.t.toFixed(3)},${row.x.toFixed(3)},${row.y.toFixed(3)},${row.z.toFixed(3)},` +
      `${row.vx.toFixed(3)},${row.vy.toFixed(3)},${row.vz.toFixed(3)},` +
      `${row.ax.toFixed(3)},${row.ay.toFixed(3)},${row.az.toFixed(3)}\n`;
  });
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `physics-sim-${new Date().toISOString()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

watch(params, () => { if (!isRunning.value) resetSimulation(); });

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

watch(locale, () => {
  if (!chartInstance) return;
  if (chartInstance.data.datasets[0]) chartInstance.data.datasets[0].label = ui.value.chartHeight;
  if (chartInstance.data.datasets[1]) chartInstance.data.datasets[1].label = ui.value.chartVelocity;
  const scales = chartInstance.options.scales as any;
  if (scales?.x?.title) scales.x.title.text = ui.value.chartTimeAxis;
  if (scales?.y?.title) scales.y.title.text = ui.value.chartPositionAxis;
  if (scales?.y1?.title) scales.y1.title.text = ui.value.chartVelocityAxis;
  chartInstance.update();
});
</script>

<style scoped>
canvas { display: block; }
</style>
