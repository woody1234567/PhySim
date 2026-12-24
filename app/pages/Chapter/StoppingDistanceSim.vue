<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-100 text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Simulation Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-sky-200"
    >
      <canvas ref="canvasRef" class="block h-full w-full outline-none touch-none"></canvas>

      <!-- Loading Indicator -->
      <div
        v-if="isLoadingAssets"
        class="absolute inset-0 z-20 flex items-center justify-center bg-base-100/70 backdrop-blur-sm"
      >
        <div class="flex items-center gap-3 rounded-xl bg-base-100 px-5 py-3 shadow-lg border border-base-300">
          <span class="loading loading-spinner loading-md text-primary"></span>
          <span class="font-medium text-sm">{{ ui.loadingAssets }}</span>
        </div>
      </div>

      <!-- Top Overlay Bar (Anti-Overlap) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact Overlay Info -->
        <div
          class="rounded-xl bg-slate-900/75 text-white backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs md:text-sm shadow-lg border border-white/10 space-y-0.5 max-w-[65%] sm:max-w-none"
        >
          <div class="font-bold text-sky-300 tracking-wide mb-0.5 sm:mb-1 font-sans">
            {{ ui.overlayTitle }}
          </div>
          <div>{{ ui.timeLabel }}: {{ simulationTime.toFixed(2) }} s</div>
          <div>{{ ui.velocityLabel }}: {{ currentVelocity.toFixed(2) }} m/s</div>
          <div>{{ ui.distanceLabel }}: {{ distanceTraveled.toFixed(2) }} m</div>
          <div class="hidden sm:block text-amber-300">
            {{ ui.predictedD }}: {{ theoreticalDistance.toFixed(2) }} m
          </div>
        </div>

        <!-- Top Right Actions -->
        <div class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2">
          <button
            @click="followCamera = !followCamera"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              followCamera
                ? 'btn-primary border-primary'
                : 'bg-base-100/80 border-base-300 hover:bg-base-200'
            "
            :title="ui.toggleFollowCamera"
          >
            <Icon name="lucide:video" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.followCar }}</span>
          </button>
          <button
            @click="showHelpModal = true"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm md:btn-md text-primary-focus bg-base-100/75 backdrop-blur hover:bg-base-200 shadow transition-all"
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
        <!-- Asset Fallback Banner -->
        <div
          v-if="assetLoadError"
          class="pointer-events-auto alert alert-warning py-2 px-3 text-xs max-w-sm shadow"
        >
          <Icon name="lucide:alert-triangle" class="h-4 w-4 shrink-0" />
          <span>{{ ui.assetFallback }}</span>
        </div>
      </div>

      <!-- Physics Help Modal -->
      <dialog class="modal" :class="{ 'modal-open': showHelpModal }">
        <div
          class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6 bg-base-100 border border-base-300 text-base-content"
        >
          <h3 class="font-bold text-xl sm:text-2xl mb-4 flex items-center gap-2">
            <Icon name="heroicons:academic-cap" class="text-primary text-2xl sm:text-3xl shrink-0" />
            {{ ui.helpTitle }}
          </h3>

          <div
            v-if="isZh"
            class="space-y-4 text-sm leading-relaxed overflow-y-auto max-h-[68dvh] pr-2"
          >
            <section>
              <h4 class="font-bold text-lg text-secondary">
                1. 牛頓第二運動定律
              </h4>
              <p>
                煞車時，與運動方向相反的固定煞車力（<MathLatex formula="F" />）會產生減速度（<MathLatex formula="a" />）：
              </p>
              <div
                class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 italic overflow-x-auto"
              >
                <MathLatex formula="a = \frac{F}{m}" :inline="false" />
              </div>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">
                2. 功能定理
              </h4>
              <p>
                將煞車力所作的功與動能變化量相等，即可推導出煞車距離（<MathLatex formula="d" />）：
              </p>
              <div
                class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 italic overflow-x-auto"
              >
                <MathLatex
                  formula="F \cdot d = \frac{1}{2} m v_0^2"
                  :inline="false"
                />
              </div>
              <p>解出 <MathLatex formula="d" />：</p>
              <div
                class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 italic overflow-x-auto"
              >
                <MathLatex formula="d = \frac{m v_0^2}{2 F}" :inline="false" />
              </div>
              <p class="text-xs italic opacity-70">
                注意：煞車距離與初速度的平方成正比！
              </p>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">
                3. 運動學方程式
              </h4>
              <p>也可以利用等加速度運動公式推導：</p>
              <div
                class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 italic overflow-x-auto"
              >
                <MathLatex
                  formula="v_f^2 = v_0^2 + 2 a d"
                  :inline="false"
                />
              </div>
              <p>
                代入末速度 <MathLatex formula="v_f = 0" /> 與減速度 <MathLatex formula="a = -F/m" />，可得到相同的距離公式。
              </p>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">4. 操作說明</h4>
              <ul class="list-disc ml-6 space-y-2">
                <li>
                  <strong>質量 (m)：</strong> 增加質量會增大慣性，在相同煞車力下需要更長的距離才能停下。
                </li>
                <li>
                  <strong>初速度 (v₀)：</strong> 速度加倍時，煞車距離會變為原本的四倍。
                </li>
                <li>
                  <strong>煞車力 (F)：</strong> 煞車力越大，煞車距離與時間越短。
                </li>
                <li>
                  <strong>琥珀色目標標記：</strong> 跑道上的標記顯示由公式計算出的理論煞車距離位置。
                </li>
              </ul>
            </section>

            <section class="pt-3 border-t border-base-300">
              <h4 class="font-bold text-sm text-base-content/80 mb-1 flex items-center gap-1.5">
                <Icon name="lucide:box" class="h-4 w-4 text-primary" />
                3D 素材來源 (CC BY 4.0)
              </h4>
              <p class="text-xs opacity-75">
                低面數模型由
                <a
                  href="https://polyfork.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link link-primary"
                >Polyfork</a>
                以 CC BY 4.0 授權提供：
                <a href="https://polyfork.dev/asset/boxy-sedan-70s-7d55f7" target="_blank" rel="noopener noreferrer" class="link">Boxy-sedan-70s</a>、
                <a href="https://polyfork.dev/asset/traffic-cone-33e81e" target="_blank" rel="noopener noreferrer" class="link">Traffic Cone</a>、
                <a href="https://polyfork.dev/asset/guardrail-d3bd42" target="_blank" rel="noopener noreferrer" class="link">Guardrail</a>、
                <a href="https://polyfork.dev/asset/street-lamp-136745" target="_blank" rel="noopener noreferrer" class="link">Street Lamp</a>、
                <a href="https://polyfork.dev/asset/pine-tree-3ea075" target="_blank" rel="noopener noreferrer" class="link">Pine Tree</a>。
              </p>
            </section>
          </div>
          <div
            v-else
            class="space-y-4 text-sm leading-relaxed overflow-y-auto max-h-[68dvh] pr-2"
          >
            <section>
              <h4 class="font-bold text-lg text-secondary">
                1. Newton's Second Law
              </h4>
              <p>
                When braking, a constant force (<MathLatex formula="F" />) is
                applied opposite to the direction of motion. The resulting
                deceleration (<MathLatex formula="a" />) is given by:
              </p>
              <div
                class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 italic overflow-x-auto"
              >
                <MathLatex formula="a = \frac{F}{m}" :inline="false" />
              </div>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">
                2. Work-Energy Theorem
              </h4>
              <p>
                The stopping distance (<MathLatex formula="d" />) can be derived
                by equating the work done by the braking force to the change in
                kinetic energy:
              </p>
              <div
                class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 italic overflow-x-auto"
              >
                <MathLatex
                  formula="F \cdot d = \frac{1}{2} m v_0^2"
                  :inline="false"
                />
              </div>
              <p>Solving for <MathLatex formula="d" />:</p>
              <div
                class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 italic overflow-x-auto"
              >
                <MathLatex formula="d = \frac{m v_0^2}{2 F}" :inline="false" />
              </div>
              <p class="text-xs italic opacity-70">
                Note: Notice that stopping distance is proportional to the
                square of the initial velocity!
              </p>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">
                3. Kinematic Equations
              </h4>
              <p>Alternatively, using kinematics for constant acceleration:</p>
              <div
                class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 italic overflow-x-auto"
              >
                <MathLatex
                  formula="v_f^2 = v_0^2 + 2 a d"
                  :inline="false"
                />
              </div>
              <p>
                Setting final velocity <MathLatex formula="v_f = 0" /> and
                deceleration <MathLatex formula="a = -F/m" /> yields the same
                distance formula.
              </p>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">4. Controls Guide</h4>
              <ul class="list-disc ml-6 space-y-2">
                <li>
                  <strong>Mass (m):</strong> Increasing mass increases the
                  inertia, requiring more distance to stop for the same force.
                </li>
                <li>
                  <strong>Initial Velocity (v₀):</strong> Doubling the velocity
                  will quadruple the stopping distance.
                </li>
                <li>
                  <strong>Braking Force (F):</strong> A stronger force leads to
                  a shorter stopping distance and time.
                </li>
                <li>
                  <strong>Amber Target Marker:</strong> The glowing marker on
                  the track shows the theoretical stopping distance computed
                  from the formula.
                </li>
              </ul>
            </section>

            <section class="pt-3 border-t border-base-300">
              <h4 class="font-bold text-sm text-base-content/80 mb-1 flex items-center gap-1.5">
                <Icon name="lucide:box" class="h-4 w-4 text-primary" />
                3D Asset Credits (CC BY 4.0)
              </h4>
              <p class="text-xs opacity-75">
                Low-poly models provided by
                <a
                  href="https://polyfork.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link link-primary"
                >Polyfork</a>
                under CC BY 4.0:
                <a href="https://polyfork.dev/asset/boxy-sedan-70s-7d55f7" target="_blank" rel="noopener noreferrer" class="link">Boxy-sedan-70s</a>,
                <a href="https://polyfork.dev/asset/traffic-cone-33e81e" target="_blank" rel="noopener noreferrer" class="link">Traffic Cone</a>,
                <a href="https://polyfork.dev/asset/guardrail-d3bd42" target="_blank" rel="noopener noreferrer" class="link">Guardrail</a>,
                <a href="https://polyfork.dev/asset/street-lamp-136745" target="_blank" rel="noopener noreferrer" class="link">Street Lamp</a>,
                <a href="https://polyfork.dev/asset/pine-tree-3ea075" target="_blank" rel="noopener noreferrer" class="link">Pine Tree</a>.
              </p>
            </section>
          </div>

          <div class="modal-action mt-6">
            <button class="btn btn-primary" @click="showHelpModal = false">
              {{ ui.gotIt }}
            </button>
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
      <div
        class="px-3 py-2.5 lg:p-4 border-b border-base-300 font-bold text-base lg:text-lg bg-base-100 flex justify-between items-center"
      >
        <span>{{ ui.simulationControls }}</span>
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

      <div class="flex-grow lg:overflow-y-auto p-2 sm:p-3 lg:p-2 space-y-2">
        <!-- Panel 1: Control Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'control' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.parameters }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Mass -->
            <div class="form-control w-full">
              <label class="label">
                <span class="label-text">{{ ui.mass }}</span>
                <span class="label-text-alt font-mono">{{ params.mass }}</span>
              </label>
              <input
                type="range"
                min="1"
                max="100"
                step="1"
                v-model.number="params.mass"
                class="range range-sm lg:range-xs range-primary"
                :disabled="isPlaying"
              />
            </div>

            <!-- Initial Velocity -->
            <div class="form-control w-full">
              <label class="label">
                <span class="label-text">{{ ui.initialVelocity }}</span>
                <span class="label-text-alt font-mono">{{
                  params.initialVelocity
                }}</span>
              </label>
              <input
                type="range"
                min="1"
                max="50"
                step="1"
                v-model.number="params.initialVelocity"
                class="range range-sm lg:range-xs range-secondary"
                :disabled="isPlaying"
              />
            </div>

            <!-- Braking Force -->
            <div class="form-control w-full">
              <label class="label">
                <span class="label-text">{{ ui.brakingForce }}</span>
                <span class="label-text-alt font-mono">{{
                  params.brakingForce
                }}</span>
              </label>
              <input
                type="range"
                min="1"
                max="200"
                step="1"
                v-model.number="params.brakingForce"
                class="range range-sm lg:range-xs range-accent"
                :disabled="isPlaying"
              />
            </div>

            <!-- Time Step -->
            <div class="form-control w-full">
              <label class="label">
                <span class="label-text">{{ ui.timeStep }}</span>
                <span class="label-text-alt font-mono">{{
                  params.timeStep
                }}</span>
              </label>
              <select
                class="select select-bordered select-sm lg:select-xs w-full"
                v-model.number="params.timeStep"
                :disabled="isPlaying"
              >
                <option :value="1 / 60">1/60 (60 Hz)</option>
                <option :value="1 / 120">1/120 (120 Hz)</option>
                <option :value="0.01">0.01 (10ms)</option>
              </select>
            </div>

            <!-- Theoretical Preview -->
            <div
              class="rounded-lg bg-base-200 p-2.5 text-xs flex justify-between items-center"
            >
              <span class="opacity-75">{{ ui.theoreticalStoppingD }}</span>
              <span class="font-mono font-bold text-amber-600 dark:text-amber-400">
                {{ theoreticalDistance.toFixed(2) }} m
              </span>
            </div>

            <!-- Action Buttons -->
            <div class="flex gap-2 pt-1">
              <button class="btn btn-primary btn-sm lg:btn-md flex-1" @click="toggleSimulation">
                <Icon
                  :name="
                    isPlaying
                      ? 'lucide:pause'
                      : isFinished
                        ? 'lucide:rotate-ccw'
                        : 'lucide:play'
                  "
                  class="h-4 w-4"
                />
                {{ isPlaying ? ui.pause : isFinished ? ui.restart : ui.start }}
              </button>
              <button
                class="btn btn-outline btn-error btn-sm lg:btn-md"
                @click="resetSimulation"
              >
                {{ ui.reset }}
              </button>
            </div>
          </div>
        </div>

        <!-- Panel 2: Chart Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'chart' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:line-chart" class="h-4 w-4 text-secondary" />
            {{ ui.charts }}
          </div>
          <div class="collapse-content pt-3 lg:pt-1">
            <div
              class="h-60 sm:h-64 lg:h-52 w-full bg-base-100 rounded border border-base-200 p-1 relative"
            >
              <canvas ref="chartCanvasRef"></canvas>
            </div>
            <div class="flex gap-2 mt-2">
              <button
                class="btn btn-sm lg:btn-xs btn-secondary flex-1"
                @click="updateChart"
              >
                {{ ui.plotChart }}
              </button>
              <button
                class="btn btn-sm lg:btn-xs btn-ghost border-base-300 flex-1"
                @click="exportChartCSV"
              >
                {{ ui.exportData }}
              </button>
            </div>
          </div>
        </div>

        <!-- Panel 3: Live Data Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'data' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.liveData }}
          </div>
          <div class="collapse-content pt-3 lg:pt-1">
            <div class="overflow-x-auto">
              <table class="table table-xs w-full">
                <tbody>
                  <tr>
                    <th>{{ ui.timeLabel }}</th>
                    <td class="font-mono">{{ simulationTime.toFixed(3) }} s</td>
                  </tr>
                  <tr>
                    <th>{{ ui.positionX }}</th>
                    <td class="font-mono">
                      {{ currentPosition.toFixed(3) }} m
                    </td>
                  </tr>
                  <tr>
                    <th>{{ ui.distanceTraveled }}</th>
                    <td class="font-mono">
                      {{ distanceTraveled.toFixed(3) }} m
                    </td>
                  </tr>
                  <tr>
                    <th>{{ ui.velocityX }}</th>
                    <td class="font-mono">
                      {{ currentVelocity.toFixed(3) }} m/s
                    </td>
                  </tr>
                  <tr>
                    <th>{{ ui.accelX }}</th>
                    <td class="font-mono">
                      {{ currentAcceleration.toFixed(3) }} m/s²
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="mt-4">
              <button
                class="btn btn-sm lg:btn-xs btn-block btn-ghost border-base-300"
                @click="exportLogsToCSV"
              >
                <Icon name="lucide:download" class="h-4 w-4" />
                {{ ui.exportCsv }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  ref,
  computed,
  onMounted,
  onBeforeUnmount,
  reactive,
  watch,
  nextTick,
} from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as CANNON from "cannon-es";
import Chart from "chart.js/auto";
import {
  usePolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");
const ui = computed(() =>
  isZh.value
    ? {
        loadingAssets: "正在載入低面數 3D 模型素材...",
        assetFallback: "部分 3D 模型載入失敗，已改用替代幾何體顯示。",
        overlayTitle: "煞車距離模擬",
        timeLabel: "時間",
        velocityLabel: "速度",
        distanceLabel: "距離",
        predictedD: "理論預測 d",
        toggleFollowCamera: "切換跟隨視角",
        followCar: "跟隨車輛",
        physicsExplanation: "物理原理說明",
        helpTitle: "物理概念：煞車距離",
        gotIt: "了解了！",
        close: "關閉",
        simulationControls: "模擬控制",
        parameters: "參數設定",
        mass: "質量 (kg)",
        initialVelocity: "初速度 (m/s)",
        brakingForce: "煞車力 (N)",
        timeStep: "時間步長 (s)",
        theoreticalStoppingD: "理論煞車距離 d",
        pause: "暫停",
        restart: "重新開始",
        start: "開始",
        reset: "重設",
        liveData: "即時數據",
        positionX: "位置 X",
        distanceTraveled: "行駛距離",
        velocityX: "速度 X",
        accelX: "加速度 X",
        exportCsv: "匯出 CSV",
        charts: "圖表",
        plotChart: "繪製圖表",
        exportData: "匯出數據",
        chartVelocity: "速度 (m/s)",
        chartDistance: "距離 (m)",
        chartTimeAxis: "時間 (s)",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        dragResizeTitle: "拖曳調整寬度",
      }
    : {
        loadingAssets: "Loading low-poly 3D assets...",
        assetFallback: "Some 3D models failed to load; using fallback geometry.",
        overlayTitle: "Stopping Distance Simulation",
        timeLabel: "Time",
        velocityLabel: "Velocity",
        distanceLabel: "Distance",
        predictedD: "Predicted d",
        toggleFollowCamera: "Toggle Follow Camera",
        followCar: "Follow Car",
        physicsExplanation: "Physics Explanation",
        helpTitle: "Physics Concepts: Stopping Distance",
        gotIt: "Got it!",
        close: "close",
        simulationControls: "Simulation Controls",
        parameters: "Parameters",
        mass: "Mass (kg)",
        initialVelocity: "Initial Velocity (m/s)",
        brakingForce: "Braking Force (N)",
        timeStep: "Time Step (s)",
        theoreticalStoppingD: "Theoretical Stopping d",
        pause: "Pause",
        restart: "Restart",
        start: "Start",
        reset: "Reset",
        liveData: "Live Data",
        positionX: "Position X",
        distanceTraveled: "Distance Traveled",
        velocityX: "Velocity X",
        accelX: "Accel X",
        exportCsv: "Export CSV",
        charts: "Charts",
        plotChart: "Plot Chart",
        exportData: "Export Data",
        chartVelocity: "Velocity (m/s)",
        chartDistance: "Distance (m)",
        chartTimeAxis: "Time (s)",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        dragResizeTitle: "Drag to resize",
      }
);

// --- Constants ---
type MobilePanelTab = "control" | "chart" | "data";

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const START_X = -50;
const CAR_LENGTH = 4.6;
const ROAD_LENGTH = 360;
const ROAD_WIDTH = 11;
const ROAD_CENTER_X = 60;

// --- State & Refs ---
const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

const isLoadingAssets = ref(true);
const assetLoadError = ref(false);
const followCamera = ref(true);

// Simulation Parameters
const params = reactive({
  mass: 10,
  initialVelocity: 20,
  brakingForce: 50,
  timeStep: 1 / 60,
});

// Simulation State
const isPlaying = ref(false);
const isFinished = ref(false);
const simulationTime = ref(0);
const currentPosition = ref(START_X);
const currentVelocity = ref(0);
const currentAcceleration = ref(0);
const showHelpModal = ref(true);

const distanceTraveled = computed(() =>
  Math.max(0, currentPosition.value - START_X)
);
const theoreticalDistance = computed(
  () =>
    (params.mass * params.initialVelocity * params.initialVelocity) /
    (2 * params.brakingForce)
);

// Logging
interface LogEntry {
  t: number;
  x: number;
  v: number;
  a: number;
}
const logs = ref<LogEntry[]>([]);

// Three.js Globals
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let carGroup: THREE.Group;
let brakeLightMesh: THREE.Mesh;
let targetMarkerGroup: THREE.Group;
let skidLeftMesh: THREE.Mesh;
let skidRightMesh: THREE.Mesh;
let animationId: number | null = null;
const loadedModels: NormalizedPolyforkModel[] = [];

// Cannon.js Globals
let world: CANNON.World;
let carBody: CANNON.Body;
let carHalfHeight = 0.9;

// Chart.js Globals
let chartInstance: Chart | null = null;

// --- Lifecycle ---
onMounted(async () => {
  if (!import.meta.client) return;
  initThree();
  initPhysics();
  initChart();
  buildEnvironment();
  updateTargetMarker();
  resetSimulation();
  window.addEventListener("resize", onWindowResize);
  animate();
  await loadPolyforkAssets();
});

onBeforeUnmount(() => {
  if (!import.meta.client) return;
  window.removeEventListener("resize", onWindowResize);
  document.removeEventListener("mousemove", handleResize);
  document.removeEventListener("mouseup", stopResize);
  if (animationId !== null) cancelAnimationFrame(animationId);
  for (const model of loadedModels) {
    model.dispose();
  }
  loadedModels.length = 0;
  controls?.dispose();
  renderer?.dispose();
  chartInstance?.destroy();
});

watch(
  () => [params.mass, params.initialVelocity, params.brakingForce],
  () => {
    updateTargetMarker();
  }
);

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

watch(locale, () => {
  if (!chartInstance) return;
  if (chartInstance.data.datasets[0]) chartInstance.data.datasets[0].label = ui.value.chartVelocity;
  if (chartInstance.data.datasets[1]) chartInstance.data.datasets[1].label = ui.value.chartDistance;
  const scales = chartInstance.options.scales as any;
  if (scales?.x?.title) scales.x.title.text = ui.value.chartTimeAxis;
  if (scales?.y?.title) scales.y.title.text = ui.value.chartVelocity;
  if (scales?.y1?.title) scales.y1.title.text = ui.value.chartDistance;
  chartInstance.update();
});

// --- Three.js Setup ---
function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbfe0f7);
  scene.fog = new THREE.Fog(0xbfe0f7, 85, 320);

  const width = canvasContainer.value.clientWidth;
  const height = canvasContainer.value.clientHeight;

  camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 600);
  camera.position.set(START_X - 10, 7.5, 16);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.minDistance = 6;
  controls.maxDistance = 160;
  controls.target.set(START_X + 6, 1.2, 0);

  // Daylight Lighting
  const hemiLight = new THREE.HemisphereLight(0xdff2ff, 0x5c7c48, 0.9);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff6e5, 1.4);
  sunLight.position.set(20, 45, 30);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 220;
  const d = 95;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Car root container (origin at bottom center of car)
  carGroup = new THREE.Group();
  scene.add(carGroup);

  // Brake light glow strip attached to the rear of the sedan (-X side)
  const brakeMat = new THREE.MeshBasicMaterial({
    color: 0xff2a2a,
    transparent: true,
    opacity: 0,
  });
  brakeLightMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.24, 1.45),
    brakeMat
  );
  brakeLightMesh.position.set(-CAR_LENGTH / 2 - 0.02, 0.78, 0);
  carGroup.add(brakeLightMesh);
}

function buildEnvironment() {
  // Wide grass ground plane
  const grassGeo = new THREE.PlaneGeometry(520, 260);
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x6ea65b,
    roughness: 0.95,
    metalness: 0.0,
  });
  const grass = new THREE.Mesh(grassGeo, grassMat);
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(ROAD_CENTER_X, -0.02, 0);
  grass.receiveShadow = true;
  scene.add(grass);

  // Asphalt road surface
  const roadGeo = new THREE.PlaneGeometry(ROAD_LENGTH, ROAD_WIDTH);
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x3b414a,
    roughness: 0.88,
    metalness: 0.05,
  });
  const road = new THREE.Mesh(roadGeo, roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(ROAD_CENTER_X, 0, 0);
  road.receiveShadow = true;
  scene.add(road);

  // Gravel shoulders on both sides
  const shoulderGeo = new THREE.PlaneGeometry(ROAD_LENGTH, 2.2);
  const shoulderMat = new THREE.MeshStandardMaterial({
    color: 0x8d887d,
    roughness: 0.95,
  });
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Mesh(shoulderGeo, shoulderMat);
    shoulder.rotation.x = -Math.PI / 2;
    shoulder.position.set(ROAD_CENTER_X, -0.005, side * (ROAD_WIDTH / 2 + 1.1));
    shoulder.receiveShadow = true;
    scene.add(shoulder);
  }

  // Painted edge lines
  const edgeGeo = new THREE.PlaneGeometry(ROAD_LENGTH, 0.22);
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xf5f5f5 });
  for (const side of [-1, 1]) {
    const edge = new THREE.Mesh(edgeGeo, edgeMat);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(ROAD_CENTER_X, 0.012, side * (ROAD_WIDTH / 2 - 0.5));
    scene.add(edge);
  }

  // Dashed center line
  const dashGeo = new THREE.PlaneGeometry(3.5, 0.2);
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let x = -110; x <= 230; x += 8) {
    const dash = new THREE.Mesh(dashGeo, dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.012, 0);
    scene.add(dash);
  }

  // Starting line stripe
  const startLine = new THREE.Mesh(
    new THREE.PlaneGeometry(0.6, ROAD_WIDTH - 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  startLine.rotation.x = -Math.PI / 2;
  startLine.position.set(START_X, 0.014, 0);
  scene.add(startLine);

  // Distance tick markers every 10m from START_X
  const tickGeo = new THREE.PlaneGeometry(0.35, 1.4);
  const tickMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (let d = 10; d <= 200; d += 10) {
    const tick = new THREE.Mesh(tickGeo, tickMat);
    tick.rotation.x = -Math.PI / 2;
    tick.position.set(START_X + d, 0.013, ROAD_WIDTH / 2 - 1.2);
    scene.add(tick);
  }

  // Braking skid marks (scaled dynamically along X as the car brakes)
  const skidGeo = new THREE.PlaneGeometry(1, 0.26);
  const skidMat = new THREE.MeshBasicMaterial({
    color: 0x16181d,
    transparent: true,
    opacity: 0.72,
  });
  skidLeftMesh = new THREE.Mesh(skidGeo, skidMat);
  skidLeftMesh.rotation.x = -Math.PI / 2;
  skidLeftMesh.position.set(START_X, 0.016, -0.78);
  skidLeftMesh.visible = false;
  scene.add(skidLeftMesh);

  skidRightMesh = new THREE.Mesh(skidGeo, skidMat);
  skidRightMesh.rotation.x = -Math.PI / 2;
  skidRightMesh.position.set(START_X, 0.016, 0.78);
  skidRightMesh.visible = false;
  scene.add(skidRightMesh);

  // Theoretical stopping distance marker
  targetMarkerGroup = new THREE.Group();
  const strip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.55, ROAD_WIDTH - 0.8),
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.85,
    })
  );
  strip.rotation.x = -Math.PI / 2;
  strip.position.y = 0.02;
  targetMarkerGroup.add(strip);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 4.2, 8),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 })
  );
  pole.position.set(0, 2.1, -ROAD_WIDTH / 2 + 0.3);
  pole.castShadow = true;
  targetMarkerGroup.add(pole);

  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.9, 1.5),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.35,
    })
  );
  flag.position.set(0, 3.8, -ROAD_WIDTH / 2 + 1.05);
  flag.castShadow = true;
  targetMarkerGroup.add(flag);

  scene.add(targetMarkerGroup);
}

function updateTargetMarker() {
  if (!targetMarkerGroup) return;
  const targetX = START_X + theoreticalDistance.value;
  targetMarkerGroup.position.set(targetX, 0, 0);
}

function updateSkidMarks() {
  if (!skidLeftMesh || !skidRightMesh) return;
  const dist = distanceTraveled.value;
  if (dist > 0.2) {
    const centerX = START_X + dist / 2;
    skidLeftMesh.visible = true;
    skidRightMesh.visible = true;
    skidLeftMesh.scale.set(dist, 1, 1);
    skidRightMesh.scale.set(dist, 1, 1);
    skidLeftMesh.position.x = centerX;
    skidRightMesh.position.x = centerX;
  } else {
    skidLeftMesh.visible = false;
    skidRightMesh.visible = false;
  }
}

async function loadPolyforkAssets() {
  const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();
  isLoadingAssets.value = true;
  assetLoadError.value = false;

  try {
    const [sedanResult, coneResult, guardrailResult, lampResult, pineResult] =
      await Promise.allSettled([
        loadPolyforkModel("/models/polyfork/boxy-sedan-70s.glb", {
          targetLength: CAR_LENGTH,
          rotationY: Math.PI / 2,
          alignBottomToZero: true,
        }),
        loadPolyforkModel("/models/polyfork/traffic-cone.glb", {
          targetHeight: 0.85,
          alignBottomToZero: true,
        }),
        loadPolyforkModel("/models/polyfork/guardrail.glb", {
          targetLength: 6.0,
          alignBottomToZero: true,
        }),
        loadPolyforkModel("/models/polyfork/street-lamp.glb", {
          targetHeight: 7.5,
          alignBottomToZero: true,
        }),
        loadPolyforkModel("/models/polyfork/pine-tree.glb", {
          targetHeight: 6.5,
          alignBottomToZero: true,
        }),
      ]);

    // 1. Hero Sedan (or fallback box)
    const sedan =
      sedanResult.status === "fulfilled"
        ? sedanResult.value
        : createFallbackModel(CAR_LENGTH, 1.5, 1.9, 0x3b82f6, true);
    if (sedanResult.status === "rejected") assetLoadError.value = true;
    loadedModels.push(sedan);
    carGroup.add(sedan.object);

    // Align physics body box half-height with actual model height
    carHalfHeight = sedan.halfExtents.y;
    carBody.shapes = [];
    carBody.addShape(
      new CANNON.Box(
        new CANNON.Vec3(
          sedan.halfExtents.x,
          sedan.halfExtents.y,
          sedan.halfExtents.z
        )
      )
    );
    carBody.position.y = carHalfHeight;
    carBody.updateMassProperties();
    brakeLightMesh.position.set(
      -sedan.size.x / 2 - 0.03,
      sedan.size.y * 0.45,
      0
    );

    // 2. Traffic Cones marking the start zone & braking lane shoulders
    if (coneResult.status === "fulfilled") {
      loadedModels.push(coneResult.value);
      const conePositions: Array<[number, number]> = [];
      for (let x = START_X; x <= START_X + 180; x += 20) {
        conePositions.push([x, ROAD_WIDTH / 2 + 0.65]);
        conePositions.push([x, -ROAD_WIDTH / 2 - 0.65]);
      }
      // Extra start gate cluster
      conePositions.push([START_X - 0.8, ROAD_WIDTH / 2 + 0.65]);
      conePositions.push([START_X - 0.8, -ROAD_WIDTH / 2 - 0.65]);

      for (const [cx, cz] of conePositions) {
        const clone = coneResult.value.object.clone();
        clone.position.set(cx, 0, cz);
        scene.add(clone);
      }
    } else {
      assetLoadError.value = true;
    }

    // 3. Guardrails lining both sides of the highway
    if (guardrailResult.status === "fulfilled") {
      loadedModels.push(guardrailResult.value);
      const step = Math.max(4.5, guardrailResult.value.size.x - 0.15);
      for (let x = -90; x <= 210; x += step) {
        for (const side of [-1, 1]) {
          const rail = guardrailResult.value.object.clone();
          rail.position.set(x, 0, side * (ROAD_WIDTH / 2 + 1.9));
          if (side === 1) rail.rotation.y = Math.PI;
          scene.add(rail);
        }
      }
    } else {
      assetLoadError.value = true;
    }

    // 4. Street Lamps along the far edge
    if (lampResult.status === "fulfilled") {
      loadedModels.push(lampResult.value);
      for (let x = -60; x <= 200; x += 26) {
        const lamp = lampResult.value.object.clone();
        lamp.position.set(x, 0, -ROAD_WIDTH / 2 - 3.1);
        scene.add(lamp);
      }
    } else {
      assetLoadError.value = true;
    }

    // 5. Low-poly Pine Trees scattered along the backdrop
    if (pineResult.status === "fulfilled") {
      loadedModels.push(pineResult.value);
      for (let i = 0; i < 42; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const seed = Math.sin(i * 12.9898) * 43758.5453;
        const rand = seed - Math.floor(seed);
        const x = -95 + i * 7.5 + (rand - 0.5) * 4;
        const z = side * (13 + rand * 18);
        const scale = 0.78 + rand * 0.6;
        const tree = pineResult.value.object.clone();
        tree.position.set(x, 0, z);
        tree.rotation.y = rand * Math.PI * 2;
        tree.scale.setScalar(scale);
        scene.add(tree);
      }
    } else {
      assetLoadError.value = true;
    }

    syncCarMesh();
  } catch {
    assetLoadError.value = true;
  } finally {
    isLoadingAssets.value = false;
  }
}

// --- Physics Setup ---
function initPhysics() {
  world = new CANNON.World();
  world.gravity.set(0, -9.81, 0);

  const groundMat = new CANNON.Material("ground");
  const carMat = new CANNON.Material("car");
  const contactMat = new CANNON.ContactMaterial(groundMat, carMat, {
    friction: 0.0,
    restitution: 0.0,
  });
  world.addContactMaterial(contactMat);

  const groundBody = new CANNON.Body({
    mass: 0,
    shape: new CANNON.Plane(),
    material: groundMat,
  });
  groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(groundBody);

  carBody = new CANNON.Body({
    mass: params.mass,
    shape: new CANNON.Box(new CANNON.Vec3(CAR_LENGTH / 2, carHalfHeight, 0.95)),
    material: carMat,
  });
  carBody.linearDamping = 0;
  carBody.angularDamping = 0.9;
  carBody.angularFactor.set(0, 0, 0);
  world.addBody(carBody);
}

function syncCarMesh() {
  // carGroup origin is bottom-center (y = 0); carBody center is at y = carHalfHeight
  carGroup.position.set(
    carBody.position.x,
    Math.max(0, carBody.position.y - carHalfHeight),
    carBody.position.z
  );
  carGroup.quaternion.copy(carBody.quaternion as unknown as THREE.Quaternion);
}

// --- Chart.js Setup ---
function initChart() {
  if (!chartCanvasRef.value) return;
  chartInstance = new Chart(chartCanvasRef.value, {
    type: "line",
    data: {
      labels: [],
      datasets: [
        {
          label: ui.value.chartVelocity,
          data: [],
          borderColor: "rgb(56, 189, 248)",
          tension: 0.1,
          pointRadius: 0,
        },
        {
          label: ui.value.chartDistance,
          data: [],
          borderColor: "rgb(245, 158, 11)",
          tension: 0.1,
          pointRadius: 0,
          yAxisID: "y1",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "index", intersect: false },
      scales: {
        x: { title: { display: true, text: ui.value.chartTimeAxis } },
        y: {
          type: "linear",
          display: true,
          position: "left",
          title: { display: true, text: ui.value.chartVelocity },
        },
        y1: {
          type: "linear",
          display: true,
          position: "right",
          title: { display: true, text: ui.value.chartDistance },
          grid: { drawOnChartArea: false },
        },
      },
    },
  });
}

function updateChart() {
  if (!chartInstance) return;
  chartInstance.data.labels = logs.value.map((l) => l.t.toFixed(2));
  chartInstance.data.datasets[0]!.data = logs.value.map((l) => l.v);
  chartInstance.data.datasets[1]!.data = logs.value.map((l) =>
    Math.max(0, l.x - START_X)
  );
  chartInstance.update();
}

// --- Simulation Controls ---
function resetSimulation() {
  isPlaying.value = false;
  isFinished.value = false;
  simulationTime.value = 0;
  logs.value = [];

  carBody.mass = params.mass;
  carBody.updateMassProperties();
  carBody.position.set(START_X, carHalfHeight, 0);
  carBody.velocity.set(0, 0, 0);
  carBody.angularVelocity.set(0, 0, 0);
  carBody.force.set(0, 0, 0);
  carBody.quaternion.set(0, 0, 0, 1);

  syncCarMesh();
  currentPosition.value = carBody.position.x;
  currentVelocity.value = 0;
  currentAcceleration.value = 0;

  if (brakeLightMesh) {
    (brakeLightMesh.material as THREE.MeshBasicMaterial).opacity = 0;
  }
  updateSkidMarks();
  updateTargetMarker();

  if (followCamera.value && camera && controls) {
    camera.position.set(START_X - 10, 7.5, 16);
    controls.target.set(START_X + 6, 1.2, 0);
  }

  if (chartInstance) {
    chartInstance.data.labels = [];
    chartInstance.data.datasets.forEach((ds) => (ds.data = []));
    chartInstance.update();
  }
  logFrame();
}

function toggleSimulation() {
  if (isFinished.value) {
    resetSimulation();
    setTimeout(() => {
      isPlaying.value = true;
      carBody.velocity.set(params.initialVelocity, 0, 0);
    }, 80);
  } else {
    isPlaying.value = !isPlaying.value;
    if (isPlaying.value && simulationTime.value === 0) {
      carBody.velocity.set(params.initialVelocity, 0, 0);
    }
  }
}

function stepSimulation() {
  if (!isPlaying.value || isFinished.value) return;

  const velX = carBody.velocity.x;
  if (velX > 0.01) {
    carBody.force.set(-params.brakingForce, 0, 0);
    currentAcceleration.value = -params.brakingForce / params.mass;
    if (brakeLightMesh) {
      (brakeLightMesh.material as THREE.MeshBasicMaterial).opacity = 0.95;
    }
  } else {
    carBody.velocity.set(0, 0, 0);
    carBody.force.set(0, 0, 0);
    currentAcceleration.value = 0;
    currentVelocity.value = 0;
    isPlaying.value = false;
    isFinished.value = true;
    if (brakeLightMesh) {
      (brakeLightMesh.material as THREE.MeshBasicMaterial).opacity = 0.25;
    }
    logFrame();
    return;
  }

  world.step(params.timeStep);
  simulationTime.value += params.timeStep;
  syncCarMesh();
  currentPosition.value = carBody.position.x;
  currentVelocity.value = Math.max(0, carBody.velocity.x);
  updateSkidMarks();
  logFrame();
}

function logFrame() {
  logs.value.push({
    t: simulationTime.value,
    x: currentPosition.value,
    v: currentVelocity.value,
    a: currentAcceleration.value,
  });
}

function animate() {
  animationId = requestAnimationFrame(animate);
  stepSimulation();

  if (followCamera.value && isPlaying.value) {
    const desiredTargetX = carBody.position.x + 5;
    const dx = desiredTargetX - controls.target.x;
    controls.target.x += dx * 0.1;
    camera.position.x += dx * 0.1;
  }

  controls.update();
  renderer.render(scene, camera);
}

// --- Sidebar Resize ---
function clampSidebarWidth(raw: number): number {
  const maxDynamic = Math.max(
    MIN_SIDEBAR_WIDTH,
    window.innerWidth - MIN_CANVAS_WIDTH - 8
  );
  return Math.max(
    MIN_SIDEBAR_WIDTH,
    Math.min(Math.min(MAX_SIDEBAR_WIDTH, maxDynamic), raw)
  );
}

let isResizing = false;
function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing = true;
  document.addEventListener("mousemove", handleResize);
  document.addEventListener("mouseup", stopResize);
  document.body.style.cursor = "col-resize";
}
function handleResize(e: MouseEvent) {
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
  document.removeEventListener("mousemove", handleResize);
  document.removeEventListener("mouseup", stopResize);
  document.body.style.cursor = "";
}

function onWindowResize() {
  if (window.innerWidth >= DESKTOP_BREAKPOINT) {
    sidebarWidth.value = clampSidebarWidth(sidebarWidth.value);
  }
  if (!canvasContainer.value || !renderer || !camera) return;
  const width = Math.max(1, canvasContainer.value.clientWidth);
  const height = Math.max(1, canvasContainer.value.clientHeight);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  if (
    chartInstance &&
    (window.innerWidth >= DESKTOP_BREAKPOINT || activeMobileTab.value === "chart")
  ) {
    chartInstance.resize();
  }
}

// --- CSV Export ---
function exportLogsToCSV() {
  const headers = [
    "Time (s)",
    "Position (m)",
    "Distance (m)",
    "Velocity (m/s)",
    "Acceleration (m/s^2)",
  ];
  const rows = logs.value.map((l) => [
    l.t.toFixed(4),
    l.x.toFixed(4),
    Math.max(0, l.x - START_X).toFixed(4),
    l.v.toFixed(4),
    l.a.toFixed(4),
  ]);
  downloadCSV(headers, rows, "stopping_distance_data.csv");
}
function exportChartCSV() {
  exportLogsToCSV();
}

function downloadCSV(headers: string[], rows: string[][], filename: string) {
  const csvContent = [
    headers.join(","),
    ...rows.map((row) => row.join(",")),
  ].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}
</script>

<style scoped>
::-webkit-scrollbar {
  width: 8px;
}
::-webkit-scrollbar-track {
  background: #f1f1f1;
}
::-webkit-scrollbar-thumb {
  background: #888;
  border-radius: 4px;
}
::-webkit-scrollbar-thumb:hover {
  background: #555;
}
</style>
