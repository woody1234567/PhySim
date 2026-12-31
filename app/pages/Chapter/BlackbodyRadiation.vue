<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Blackbody Star Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[290px] max-h-[450px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#04070f]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none cursor-grab active:cursor-grabbing"
      ></canvas>

      <!-- Loading Overlay -->
      <div
        v-if="!isClient || isLoadingAssets"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#04070f]/90 text-slate-200 backdrop-blur-xs"
      >
        <span class="loading loading-spinner loading-md text-amber-400 mr-2"></span>
        <span class="text-xs sm:text-sm font-medium">{{ ui.loadingEnv }}</span>
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD -->
        <div
          class="rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[244px]"
        >
          <div
            class="font-bold tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm"
            :style="{ color: blackbodyColorHex }"
          >
            <Icon name="lucide:flame" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">T</span>
            <span class="font-bold text-amber-300">{{ temperatureK.toLocaleString() }} K</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">λ<sub>max</sub></span>
            <span class="font-bold text-cyan-300">
              {{ physics.lambdaMaxNm.toFixed(0) }} nm ({{ peakBandLabel }})
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">P / P<sub>☉</sub></span>
            <span class="font-semibold text-rose-300">{{ physics.relativePowerSun.toFixed(3) }}×</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-emerald-300">
              <span>j* = σT⁴</span>
              <span>{{ physics.totalFluxMWm2.toFixed(2) }} MW/m²</span>
            </div>
            <div class="flex justify-between gap-4 text-violet-300">
              <span>E<sub>peak</sub></span>
              <span>{{ physics.peakPhotonEv.toFixed(2) }} eV</span>
            </div>
            <div class="flex justify-between gap-4 items-center text-slate-300">
              <span>{{ ui.hudColor }}</span>
              <span class="inline-flex items-center gap-1.5">
                <span
                  class="h-2.5 w-2.5 rounded-full border border-white/40"
                  :style="{ backgroundColor: blackbodyColorHex }"
                ></span>
                {{ blackbodyColorHex.toUpperCase() }}
              </span>
            </div>
            <div
              v-if="assetFallbackUsed"
              class="flex items-center gap-1 text-amber-300/90 text-[10px] pt-0.5"
            >
              <Icon name="lucide:info" class="h-3 w-3 shrink-0" />
              <span>{{ ui.assetFallbackNotice }}</span>
            </div>
          </div>
        </div>

        <!-- Top Right Quick Actions -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[38%] sm:max-w-none"
        >
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showRayleighJeans
                ? 'btn-error border-error'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleRjTitle"
            @click="showRayleighJeans = !showRayleighJeans"
          >
            <Icon name="lucide:trending-up" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.rjShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              isPlaying
                ? 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
                : 'btn-warning border-warning'
            "
            :title="isPlaying ? ui.pause : ui.resume"
            @click="togglePause"
          >
            <Icon :name="isPlaying ? 'lucide:pause' : 'lucide:play'" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ isPlaying ? ui.pause : ui.resume }}</span>
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/75 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.resetCameraTitle"
            @click="resetCameraView"
          >
            <Icon name="lucide:video" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/75 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.helpTitle"
            @click="openHelpModal"
          >
            <Icon name="lucide:help-circle" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <div
          class="inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 text-slate-100 border border-white/10 backdrop-blur-sm px-2.5 py-1 text-[10px] sm:text-xs font-medium self-start"
        >
          <span
            class="h-2.5 w-2.5 rounded-full border border-white/40"
            :style="{ backgroundColor: blackbodyColorHex }"
          ></span>
          <span>{{ presetDescriptor }}</span>
        </div>

        <div
          class="rounded-xl bg-slate-900/75 text-slate-200 border border-white/10 backdrop-blur-sm px-2.5 py-1.5 text-[10px] sm:text-[11px] flex flex-wrap items-center gap-x-3 gap-y-1 self-start sm:self-end"
        >
          <span class="inline-flex items-center gap-1">
            <span class="h-2 w-2 rounded-full bg-cyan-400"></span>
            {{ ui.legendPlanck }}
          </span>
          <span v-if="showRayleighJeans" class="inline-flex items-center gap-1">
            <span class="h-0.5 w-3 border-t-2 border-dashed border-rose-400"></span>
            {{ ui.legendRj }}
          </span>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog ref="helpModalRef" class="modal">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6">
          <div class="flex items-center justify-between border-b border-base-300 pb-3 mb-3">
            <h3 class="font-bold text-base sm:text-lg flex items-center gap-2">
              <Icon name="lucide:flame" class="h-5 w-5 text-amber-500" />
              {{ ui.helpModalTitle }}
            </h3>
            <form method="dialog">
              <button class="btn btn-sm btn-circle btn-ghost" :aria-label="ui.close">
                <Icon name="lucide:x" class="h-4 w-4" />
              </button>
            </form>
          </div>
          <div class="overflow-y-auto max-h-[68dvh] pr-2 space-y-4 text-xs sm:text-sm leading-relaxed">
            <p>{{ ui.helpIntro }}</p>

            <div class="bg-base-200 rounded-xl p-3 border border-base-300 overflow-x-auto">
              <MathLatex
                :inline="false"
                formula="B(\lambda, T) = \frac{2hc^2}{\lambda^5} \frac{1}{e^{hc/(\lambda k_B T)} - 1}"
              />
              <MathLatex
                :inline="false"
                formula="\lambda_{\max} T = b \approx 2.898 \times 10^{-3}\ \text{m}\cdot\text{K}, \qquad j^* = \sigma T^4"
              />
              <MathLatex
                :inline="false"
                formula="B_{\text{RJ}}(\lambda, T) = \frac{2 c k_B T}{\lambda^4}"
              />
            </div>

            <ul class="list-disc list-inside space-y-1">
              <li>{{ ui.helpBullet1 }}</li>
              <li>{{ ui.helpBullet2 }}</li>
              <li>{{ ui.helpBullet3 }}</li>
            </ul>

            <div class="pt-2 border-t border-base-300 text-[11px] opacity-80 space-y-1">
              <div class="font-semibold">{{ ui.creditsTitle }}</div>
              <p>
                {{ ui.creditsDesc }}
                <a
                  href="https://polyfork.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link link-primary"
                >Polyfork</a>
                (<code>comm-satellite.glb</code>, <code>celestial-beacon.glb</code>,
                <code>nav-beacon.glb</code>, <code>small-asteroid.glb</code>).
              </p>
            </div>
          </div>
          <div class="modal-action mt-3">
            <form method="dialog">
              <button class="btn btn-sm btn-primary">{{ ui.close }}</button>
            </form>
          </div>
        </div>
        <form method="dialog" class="modal-backdrop">
          <button>{{ ui.close }}</button>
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
      <!-- Sidebar Title Header (Desktop) -->
      <div
        class="hidden lg:flex items-center justify-between px-3 py-2.5 bg-base-100 border-b border-base-300 shrink-0"
      >
        <div class="flex items-center gap-2 min-w-0">
          <Icon name="lucide:flame" class="h-4 w-4 text-amber-500 shrink-0" />
          <h1 class="font-bold text-sm truncate">{{ ui.sidebarTitle }}</h1>
        </div>
        <span class="badge badge-sm badge-warning badge-outline font-mono shrink-0">Wien</span>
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
        <!-- PANEL 1: Control Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'control' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Object / Star Presets -->
            <div>
              <div class="text-xs font-semibold text-base-content/70 mb-1.5">
                {{ ui.presetsLabel }}
              </div>
              <div class="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="temperatureK === 3000 ? 'btn-warning' : 'btn-outline'"
                  @click="applyPreset(3000)"
                >
                  {{ ui.presetFilament }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="temperatureK === 5778 ? 'btn-primary' : 'btn-outline'"
                  @click="applyPreset(5778)"
                >
                  {{ ui.presetSun }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="temperatureK === 9940 ? 'btn-info' : 'btn-outline'"
                  @click="applyPreset(9940)"
                >
                  {{ ui.presetSirius }}
                </button>
              </div>
            </div>

            <!-- Temperature Slider -->
            <label class="block space-y-1">
              <div class="flex justify-between text-xs items-center">
                <span class="font-medium">{{ ui.temperatureLabel }}</span>
                <span class="inline-flex items-center gap-1.5 font-mono font-bold">
                  <span
                    class="h-2.5 w-2.5 rounded-full border border-base-content/20"
                    :style="{ backgroundColor: blackbodyColorHex }"
                  ></span>
                  {{ temperatureK.toLocaleString() }} K
                </span>
              </div>
              <input
                v-model.number="temperatureK"
                type="range"
                min="2000"
                max="12000"
                step="20"
                class="range range-sm lg:range-xs range-warning w-full"
                @input="onTempChange"
              />
              <div class="flex justify-between text-[10px] opacity-60 font-mono">
                <span>2000 K</span>
                <span>5778 K (☉)</span>
                <span>12000 K</span>
              </div>
            </label>

            <!-- Toggles -->
            <div class="grid grid-cols-1 gap-1.5 pt-1 border-t border-base-300">
              <label class="flex items-center justify-between cursor-pointer text-xs">
                <span>{{ ui.showRjLabel }}</span>
                <input v-model="showRayleighJeans" type="checkbox" class="toggle toggle-xs toggle-error" />
              </label>
              <label class="flex items-center justify-between cursor-pointer text-xs">
                <span>{{ ui.showVisibleBandLabel }}</span>
                <input v-model="showVisibleBand" type="checkbox" class="toggle toggle-xs toggle-info" />
              </label>
              <label class="flex items-center justify-between cursor-pointer text-xs">
                <span>{{ ui.showPeakMarkerLabel }}</span>
                <input v-model="showPeakMarker" type="checkbox" class="toggle toggle-xs toggle-warning" />
              </label>
              <label class="flex items-center justify-between cursor-pointer text-xs">
                <span>{{ ui.showParticlesLabel }}</span>
                <input v-model="showParticles" type="checkbox" class="toggle toggle-xs toggle-primary" />
              </label>
            </div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                class="btn btn-primary btn-sm lg:btn-xs gap-1"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                {{ ui.restartBtn }}
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs gap-1"
                :class="isPlaying ? 'btn-outline' : 'btn-warning'"
                @click="togglePause"
              >
                <Icon :name="isPlaying ? 'lucide:pause' : 'lucide:play'" class="h-3.5 w-3.5" />
                {{ isPlaying ? ui.pause : ui.resume }}
              </button>
            </div>
          </div>
        </div>

        <!-- PANEL 2: Analysis Chart Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'chart' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:line-chart" class="h-4 w-4 text-secondary" />
            {{ ui.chartPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <select
              v-model="selectedChartMode"
              class="select select-bordered select-sm lg:select-xs w-full"
            >
              <option value="spectrum">{{ ui.chartOptionSpectrum }}</option>
              <option value="stefan">{{ ui.chartOptionStefan }}</option>
            </select>

            <div class="h-60 sm:h-64 lg:h-52 w-full relative">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-secondary btn-sm lg:btn-xs w-full gap-1"
              @click="exportChartToCSV"
            >
              <Icon name="lucide:download" class="h-3.5 w-3.5" />
              {{ ui.exportChartCsv }}
            </button>
          </div>
        </div>

        <!-- PANEL 3: Live Data Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'data' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.dataPanel }}
          </div>
          <div class="collapse-content space-y-2 pt-3 lg:pt-1">
            <div class="grid grid-cols-2 gap-1.5 text-[11px]">
              <div class="bg-base-200 rounded-lg p-2">
                <div class="opacity-65">{{ ui.dataTemp }}</div>
                <div class="font-mono font-bold text-amber-500">{{ temperatureK.toLocaleString() }} K</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="opacity-65">{{ ui.dataLambdaMax }}</div>
                <div class="font-mono font-bold text-cyan-500">{{ physics.lambdaMaxNm.toFixed(1) }} nm</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="opacity-65">{{ ui.dataBand }}</div>
                <div class="font-mono font-bold">{{ peakBandLabel }}</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="opacity-65">{{ ui.dataPeakEv }}</div>
                <div class="font-mono font-bold text-violet-500">{{ physics.peakPhotonEv.toFixed(2) }} eV</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="opacity-65">{{ ui.dataFlux }}</div>
                <div class="font-mono font-bold text-emerald-500">{{ physics.totalFluxMWm2.toFixed(2) }} MW/m²</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="opacity-65">{{ ui.dataRelSun }}</div>
                <div class="font-mono font-bold text-rose-500">{{ physics.relativePowerSun.toFixed(3) }}×</div>
              </div>
            </div>

            <div class="bg-base-200 rounded-lg p-2 flex items-center justify-between text-[11px]">
              <span class="opacity-75">{{ ui.dataColorLabel }}</span>
              <span class="inline-flex items-center gap-2 font-mono font-bold">
                <span
                  class="h-4 w-8 rounded border border-base-content/20 shadow-inner"
                  :style="{ backgroundColor: blackbodyColorHex }"
                ></span>
                {{ blackbodyColorHex.toUpperCase() }}
              </span>
            </div>

            <div class="bg-base-200 rounded-lg p-2 text-[10px] sm:text-[11px] font-mono flex justify-between">
              <span>λ<sub>max</sub>·T</span>
              <span class="text-cyan-500 font-bold">2.898 × 10⁻³ m·K</span>
            </div>

            <div class="flex items-center justify-between text-[11px] opacity-70 px-0.5">
              <span>{{ ui.loggedFrames }}</span>
              <span class="font-mono">{{ simLogs.length }}</span>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full gap-1"
              @click="exportLogsToCSV"
            >
              <Icon name="lucide:file-spreadsheet" class="h-3.5 w-3.5" />
              {{ ui.exportSimCsv }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as CANNON from "cannon-es";
import Chart, { type Plugin } from "chart.js/auto";
import {
  createFallbackModel,
  loadPolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

type MobilePanelTab = "control" | "chart" | "data";
type ChartMode = "spectrum" | "stefan";

interface BlackbodyLogEntry {
  timeS: number;
  temperatureK: number;
  lambdaMaxNm: number;
  peakPhotonEv: number;
  totalFluxMWm2: number;
  relativePowerSun: number;
  colorHex: string;
}

// Physical constants (SI)
const H_PLANCK = 6.62607015e-34; // J*s
const C_LIGHT = 2.99792458e8; // m/s
const K_BOLTZMANN = 1.380649e-23; // J/K
const SIGMA_SB = 5.670374419e-8; // W/(m^2*K^4)
const WIEN_B_M_K = 2.897771955e-3; // m*K
const EV_TO_J = 1.60217663e-19; // J/eV
const T_SUN = 5778;

// Layout constants
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const FIXED_DT = 1 / 60;

// i18n
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "黑體輻射與維恩位移定律 | PhySim",
        pageDesc:
          "互動式 3D 黑體輻射模擬：調整色溫即時改變恆星發光顏色，比較普朗克曲線與瑞利–金斯紫外災變、可見光色帶與史蒂芬–波茲曼定律。",
        sidebarTitle: "黑體輻射與維恩位移",
        hudTitle: "黑體輻射",
        hudColor: "黑體色溫光色",
        loadingEnv: "正在載入太空觀測場景…",
        assetFallbackNotice: "部分 3D 模型改以幾何替代顯示",
        dragResizeTitle: "拖曳調整側欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        presetsLabel: "天體／發熱體預設",
        presetFilament: "燈絲 3000K",
        presetSun: "太陽 5778K",
        presetSirius: "天狼星 9940K",
        temperatureLabel: "黑體溫度 T",
        showRjLabel: "顯示瑞利–金斯古典預測（紫外災變）",
        showVisibleBandLabel: "顯示可見光光譜色帶 (380–750 nm)",
        showPeakMarkerLabel: "標記峰值波長 λmax",
        showParticlesLabel: "顯示熱輻射光子微粒",
        restartBtn: "重設",
        pause: "暫停",
        resume: "繼續",
        rjShort: "紫外災變",
        toggleRjTitle: "切換瑞利–金斯古典曲線",
        resetCameraTitle: "重設視角",
        helpTitle: "物理原理說明",
        helpModalTitle: "黑體輻射、維恩位移與量子論起點",
        helpIntro:
          "1900 年普朗克為了解決古典瑞利–金斯定律在短波長處發散的「紫外災變」，大膽提出電磁輻射能量只能以最小單位 hν（能量子）發射與吸收，成功寫出符合實驗的黑體輻射光譜公式，開啟了量子物理時代。",
        helpBullet1: "維恩位移定律：溫度 T 越高，輻射峰值波長 λmax 越往短波長（藍光／紫外光）偏移。",
        helpBullet2: "史蒂芬–波茲曼定律：單位面積總輻射功率與絕對溫度四次方 T⁴ 成正比，高溫恆星亮得驚人。",
        helpBullet3: "紅色虛線為古典瑞利–金斯公式，在長波長與普朗克曲線吻合，但進入可見光與紫外區後急遽發散。",
        creditsTitle: "3D 模型來源（CC BY 4.0）",
        creditsDesc: "太空觀測站與小行星低面數模型來自",
        close: "關閉",
        legendPlanck: "普朗克量子曲線",
        legendRj: "瑞利–金斯古典預測",
        chartOptionSpectrum: "輻射光譜強度 B(λ, T)",
        chartOptionStefan: "總輻射功率 P/P☉ vs T",
        chartSpecAxisX: "波長 λ (nm)",
        chartSpecAxisY: "相對輻射亮度 (arb. / kW·m⁻²·sr⁻¹·nm⁻¹)",
        chartSpecPlanck: "普朗克定律 B(λ, T)",
        chartSpecRj: "瑞利–金斯（古典）",
        chartSpecPeak: "峰值 λmax",
        chartStefanAxisX: "溫度 T (K)",
        chartStefanAxisY: "相對太陽功率 (T / 5778)⁴",
        chartStefanSeries: "史蒂芬–波茲曼定律",
        chartStefanMarker: "目前溫度",
        exportChartCsv: "匯出光譜 CSV",
        exportSimCsv: "匯出模擬紀錄 CSV",
        dataTemp: "溫度 T",
        dataLambdaMax: "峰值波長 λmax",
        dataBand: "峰值波段",
        dataPeakEv: "峰值光子能量",
        dataFlux: "總輻射通量 j*",
        dataRelSun: "相對太陽功率",
        dataColorLabel: "黑體近似光色",
        loggedFrames: "已記錄影格數",
        bandIr: "紅外線 IR",
        bandVis: "可見光",
        bandUv: "紫外線 UV",
        descFilament: "鎢絲燈泡（偏紅橙）",
        descSun: "太陽表面光球（黃白）",
        descSirius: "天狼星 A（藍白高溫）",
        descCustom: "自訂黑體溫度",
      }
    : {
        pageTitle: "Blackbody Radiation & Wien's Law | PhySim",
        pageDesc:
          "Interactive 3D blackbody radiation simulation comparing Planck's quantum spectrum against the classical Rayleigh-Jeans UV catastrophe with real-time color temperature.",
        sidebarTitle: "Blackbody & Wien's Law",
        hudTitle: "Blackbody Radiation",
        hudColor: "Color Temp",
        loadingEnv: "Loading space observatory scene…",
        assetFallbackNotice: "Some 3D props use fallback geometry",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        presetsLabel: "Object / Star Presets",
        presetFilament: "Filament 3000K",
        presetSun: "Sun 5778K",
        presetSirius: "Sirius 9940K",
        temperatureLabel: "Temperature T",
        showRjLabel: "Show Rayleigh–Jeans (UV Catastrophe)",
        showVisibleBandLabel: "Show Visible Spectrum (380–750 nm)",
        showPeakMarkerLabel: "Mark Peak Wavelength λmax",
        showParticlesLabel: "Show Thermal Photon Particles",
        restartBtn: "Reset",
        pause: "Pause",
        resume: "Resume",
        rjShort: "UV Catastrophe",
        toggleRjTitle: "Toggle Classical Rayleigh-Jeans Curve",
        resetCameraTitle: "Reset Camera",
        helpTitle: "Physics Guide",
        helpModalTitle: "Blackbody Radiation & Wien's Law",
        helpIntro:
          "In 1900, Max Planck resolved the classical Rayleigh–Jeans 'ultraviolet catastrophe' by proposing that radiant energy is quantized in discrete packets of hν. This yielded the exact blackbody spectrum and launched quantum physics.",
        helpBullet1:
          "Wien's Displacement Law: raising temperature T shifts the emission peak λmax toward shorter, bluer wavelengths.",
        helpBullet2:
          "Stefan–Boltzmann Law: total radiated power per unit area scales as T⁴, so hotter stars shine vastly brighter.",
        helpBullet3:
          "The dashed classical Rayleigh–Jeans curve agrees at long wavelengths but diverges dramatically in the UV region.",
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsDesc: "Low-poly observatory & asteroid models sourced from",
        close: "Close",
        legendPlanck: "Planck Quantum Curve",
        legendRj: "Rayleigh–Jeans (Classical)",
        chartOptionSpectrum: "Spectral Radiance B(λ, T)",
        chartOptionStefan: "Total Power P/P☉ vs T",
        chartSpecAxisX: "Wavelength λ (nm)",
        chartSpecAxisY: "Radiance (kW·m⁻²·sr⁻¹·nm⁻¹)",
        chartSpecPlanck: "Planck Law B(λ, T)",
        chartSpecRj: "Rayleigh–Jeans (Classical)",
        chartSpecPeak: "Peak λmax",
        chartStefanAxisX: "Temperature T (K)",
        chartStefanAxisY: "Relative Solar Power (T / 5778)⁴",
        chartStefanSeries: "Stefan–Boltzmann Law",
        chartStefanMarker: "Current T",
        exportChartCsv: "Export Spectrum CSV",
        exportSimCsv: "Export Simulation CSV",
        dataTemp: "Temperature T",
        dataLambdaMax: "Peak λmax",
        dataBand: "Peak Band",
        dataPeakEv: "Peak Photon E",
        dataFlux: "Radiant Flux j*",
        dataRelSun: "Relative to Sun",
        dataColorLabel: "Blackbody sRGB",
        loggedFrames: "Logged frames",
        bandIr: "Infrared (IR)",
        bandVis: "Visible",
        bandUv: "Ultraviolet (UV)",
        descFilament: "Incandescent Filament (Warm Red-Orange)",
        descSun: "Solar Photosphere (Yellow-White)",
        descSirius: "Sirius A (Hot Blue-White)",
        descCustom: "Custom Blackbody Temperature",
      },
);

useHead(() => ({
  title: ui.value.pageTitle,
  meta: [{ name: "description", content: ui.value.pageDesc }],
}));

// Reactive state
const isClient = ref(false);
const isLoadingAssets = ref(true);
const assetFallbackUsed = ref(false);

const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);
const helpModalRef = ref<HTMLDialogElement | null>(null);

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const selectedChartMode = ref<ChartMode>("spectrum");

const temperatureK = ref(5778);
const showRayleighJeans = ref(true);
const showVisibleBand = ref(true);
const showPeakMarker = ref(true);
const showParticles = ref(true);
const isPlaying = ref(true);
const simLogs = ref<BlackbodyLogEntry[]>([]);

/** Tanner Helland approximation: blackbody Kelvin (1000–40000) to sRGB hex. */
function kelvinToRGB(tempK: number): { r: number; g: number; b: number; hex: string } {
  const t = THREE.MathUtils.clamp(tempK, 1000, 40000) / 100;
  let r: number;
  let g: number;
  let b: number;

  if (t <= 66) {
    r = 255;
    g = 99.4708025861 * Math.log(t) - 161.1195681661;
    b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  } else {
    r = 329.698727446 * Math.pow(t - 60, -0.1332047592);
    g = 288.1221695283 * Math.pow(t - 60, -0.0755148492);
    b = 255;
  }

  const rc = Math.round(THREE.MathUtils.clamp(r, 0, 255));
  const gc = Math.round(THREE.MathUtils.clamp(g, 0, 255));
  const bc = Math.round(THREE.MathUtils.clamp(b, 0, 255));
  const hex = `#${[rc, gc, bc].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  return { r: rc / 255, g: gc / 255, b: bc / 255, hex };
}

/** Planck spectral radiance B(λ, T) in kW / (m^2 * sr * nm). */
function planckRadiance(lambdaNm: number, tempK: number): number {
  const lam = lambdaNm * 1e-9;
  const expArg = (H_PLANCK * C_LIGHT) / (lam * K_BOLTZMANN * tempK);
  if (expArg > 700) return 0;
  const valSI = (2 * H_PLANCK * C_LIGHT * C_LIGHT) / (Math.pow(lam, 5) * (Math.exp(expArg) - 1));
  return valSI * 1e-12; // W/m^2/sr/m -> kW/m^2/sr/nm
}

/** Rayleigh-Jeans classical radiance B_RJ(λ, T) in kW / (m^2 * sr * nm). */
function rayleighJeansRadiance(lambdaNm: number, tempK: number): number {
  const lam = lambdaNm * 1e-9;
  const valSI = (2 * C_LIGHT * K_BOLTZMANN * tempK) / Math.pow(lam, 4);
  return valSI * 1e-12;
}

const physics = computed(() => {
  const T = Math.max(100, temperatureK.value);
  const lambdaMaxNm = (WIEN_B_M_K / T) * 1e9;
  const peakPhotonEv = (H_PLANCK * C_LIGHT) / ((lambdaMaxNm * 1e-9) * EV_TO_J);
  const totalFluxWm2 = SIGMA_SB * Math.pow(T, 4);
  const totalFluxMWm2 = totalFluxWm2 / 1e6;
  const relativePowerSun = Math.pow(T / T_SUN, 4);
  const peakRadiance = planckRadiance(lambdaMaxNm, T);
  return { lambdaMaxNm, peakPhotonEv, totalFluxMWm2, relativePowerSun, peakRadiance };
});

const blackbodyColorHex = computed(() => kelvinToRGB(temperatureK.value).hex);

const peakBandLabel = computed(() => {
  const l = physics.value.lambdaMaxNm;
  if (l < 380) return ui.value.bandUv;
  if (l <= 750) return ui.value.bandVis;
  return ui.value.bandIr;
});

const presetDescriptor = computed(() => {
  if (temperatureK.value === 3000) return ui.value.descFilament;
  if (temperatureK.value === 5778) return ui.value.descSun;
  if (temperatureK.value === 9940) return ui.value.descSirius;
  return ui.value.descCustom;
});

// Three.js & Cannon-es handles
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let world: CANNON.World | null = null;
let chartInstance: Chart | null = null;
let animationFrameId: number | null = null;
const loadedModels: NormalizedPolyforkModel[] = [];

// Hero blackbody visuals
let starMesh: THREE.Mesh | null = null;
let coronaInner: THREE.Mesh | null = null;
let coronaOuter: THREE.Mesh | null = null;
let starPointLight: THREE.PointLight | null = null;
let satelliteGroup: THREE.Group | null = null;
let asteroidGroup: THREE.Group | null = null;
let photonPoints: THREE.Points | null = null;
let photonVelocities: Float32Array | null = null;
let totalTime = 0;
let frameCounter = 0;
let isResizing = false;

const PHOTON_COUNT = 240;

function createGranulationTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 650; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 4 + Math.random() * 18;
    const alpha = 0.06 + Math.random() * 0.14;
    const bright = Math.random() > 0.45;
    ctx.fillStyle = bright ? `rgba(255,255,255,${alpha})` : `rgba(110,95,85,${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function updateStarAppearance() {
  const rgb = kelvinToRGB(temperatureK.value);
  const color = new THREE.Color(rgb.r, rgb.g, rgb.b);
  const glowScale = THREE.MathUtils.clamp(Math.pow(temperatureK.value / T_SUN, 0.28), 0.78, 1.38);

  if (starMesh) {
    const mat = starMesh.material as THREE.MeshStandardMaterial;
    mat.color.copy(color).lerp(new THREE.Color(0xffffff), 0.25);
    mat.emissive.copy(color);
    mat.emissiveIntensity = THREE.MathUtils.clamp(1.1 + (temperatureK.value - 2000) / 5500, 0.9, 2.8);
  }
  if (coronaInner) {
    (coronaInner.material as THREE.MeshBasicMaterial).color.copy(color);
    coronaInner.scale.setScalar(1.22 * glowScale);
  }
  if (coronaOuter) {
    (coronaOuter.material as THREE.MeshBasicMaterial).color.copy(color);
    coronaOuter.scale.setScalar(1.62 * glowScale);
  }
  if (starPointLight) {
    starPointLight.color.copy(color);
    starPointLight.intensity = THREE.MathUtils.clamp(2.2 + (temperatureK.value - 2000) / 2200, 1.8, 6.5);
  }
  if (photonPoints) {
    (photonPoints.material as THREE.PointsMaterial).color.copy(color);
  }
}

function buildStarfieldAndHero() {
  if (!scene) return;

  // Starfield backdrop
  const starCount = 700;
  const pos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 32 + Math.random() * 40;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.cos(ph);
    pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const sMat = new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.14, transparent: true, opacity: 0.72 });
  scene.add(new THREE.Points(sGeo, sMat));

  // Hero Blackbody Sphere
  const granTex = createGranulationTexture();
  const sphereGeo = new THREE.SphereGeometry(2.15, 48, 48);
  const sphereMat = new THREE.MeshStandardMaterial({
    map: granTex,
    emissiveMap: granTex,
    roughness: 0.65,
    metalness: 0.0,
  });
  starMesh = new THREE.Mesh(sphereGeo, sphereMat);
  scene.add(starMesh);

  // Inner & outer glow shells (additive halo)
  coronaInner = new THREE.Mesh(
    new THREE.SphereGeometry(2.15, 32, 32),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.BackSide,
    }),
  );
  scene.add(coronaInner);

  coronaOuter = new THREE.Mesh(
    new THREE.SphereGeometry(2.15, 32, 32),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.BackSide,
    }),
  );
  scene.add(coronaOuter);

  // Orbiting thermal photon particles
  const pPos = new Float32Array(PHOTON_COUNT * 3);
  photonVelocities = new Float32Array(PHOTON_COUNT * 3);
  for (let i = 0; i < PHOTON_COUNT; i++) {
    const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    const r = 2.3 + Math.random() * 5.2;
    pPos[i * 3] = dir.x * r;
    pPos[i * 3 + 1] = dir.y * r;
    pPos[i * 3 + 2] = dir.z * r;
    const speed = 1.1 + Math.random() * 1.4;
    photonVelocities[i * 3] = dir.x * speed;
    photonVelocities[i * 3 + 1] = dir.y * speed;
    photonVelocities[i * 3 + 2] = dir.z * speed;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    size: 0.16,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  photonPoints = new THREE.Points(pGeo, pMat);
  scene.add(photonPoints);

  // Subtle orbital ring guide for spectrometer satellite
  const orbitPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    orbitPts.push(new THREE.Vector3(Math.cos(a) * 5.4, 0, Math.sin(a) * 5.4));
  }
  const orbitGeo = new THREE.BufferGeometry().setFromPoints(orbitPts);
  const orbitMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.25 });
  scene.add(new THREE.Line(orbitGeo, orbitMat));

  updateStarAppearance();
}

async function loadPolyforkAssets() {
  if (!scene) return;
  isLoadingAssets.value = true;

  satelliteGroup = new THREE.Group();
  asteroidGroup = new THREE.Group();
  scene.add(satelliteGroup);
  scene.add(asteroidGroup);

  const specs = [
    { key: "sat", url: "/models/polyfork/comm-satellite.glb", opts: { targetLength: 1.5, alignBottomToZero: false } },
    { key: "beacon", url: "/models/polyfork/celestial-beacon.glb", opts: { targetHeight: 1.3, alignBottomToZero: false } },
    { key: "nav", url: "/models/polyfork/nav-beacon.glb", opts: { targetHeight: 1.0, alignBottomToZero: false } },
    { key: "rock", url: "/models/polyfork/small-asteroid.glb", opts: { targetLength: 0.9, alignBottomToZero: false } },
  ];

  const results = await Promise.allSettled(specs.map((s) => loadPolyforkModel(s.url, s.opts)));
  const map: Record<string, NormalizedPolyforkModel> = {};
  let fallbackCount = 0;

  results.forEach((res, idx) => {
    const key = specs[idx]!.key;
    if (res.status === "fulfilled") {
      map[key] = res.value;
      loadedModels.push(res.value);
    } else {
      fallbackCount++;
      const fb = createFallbackModel({ width: 0.7, height: 0.7, depth: 0.7, color: 0x64748b });
      map[key] = fb;
      loadedModels.push(fb);
    }
  });

  if (fallbackCount > 0) assetFallbackUsed.value = true;

  if (map.sat) {
    const sat = map.sat.object.clone();
    sat.position.set(5.4, 0, 0);
    satelliteGroup.add(sat);
  }
  if (map.beacon) {
    const beacon = map.beacon.object.clone();
    beacon.position.set(-5.8, 1.4, -2.5);
    asteroidGroup.add(beacon);
  }
  if (map.nav) {
    const nav = map.nav.object.clone();
    nav.position.set(3.8, -1.8, -4.2);
    asteroidGroup.add(nav);
  }
  if (map.rock) {
    for (let i = 0; i < 3; i++) {
      const rock = map.rock.object.clone();
      const angle = i * 2.1 + 0.6;
      rock.position.set(Math.cos(angle) * 7.6, (i - 1) * 1.3, Math.sin(angle) * 7.6);
      asteroidGroup.add(rock);
    }
  }

  isLoadingAssets.value = false;
}

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color("#04070f");
  scene.fog = new THREE.FogExp2("#04070f", 0.018);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 140);
  camera.position.set(0, 3.2, 11.8);

  renderer = new THREE.WebGLRenderer({ canvas: canvasRef.value, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 4.2;
  controls.maxDistance = 26;

  // Lighting: ambient cool space + dynamic starlight PointLight
  scene.add(new THREE.HemisphereLight(0x94a3b8, 0x0f172a, 0.55));
  starPointLight = new THREE.PointLight(0xfff4e0, 3.8, 40, 1.1);
  starPointLight.position.set(0, 0, 0);
  scene.add(starPointLight);

  buildStarfieldAndHero();
  resetCameraView();
}

function initPhysics() {
  world = new CANNON.World({ gravity: new CANNON.Vec3(0, 0, 0) });
}

function clearLogs() {
  simLogs.value = [];
}

function logFrame() {
  const p = physics.value;
  simLogs.value.push({
    timeS: Number(totalTime.toFixed(3)),
    temperatureK: temperatureK.value,
    lambdaMaxNm: Number(p.lambdaMaxNm.toFixed(2)),
    peakPhotonEv: Number(p.peakPhotonEv.toFixed(3)),
    totalFluxMWm2: Number(p.totalFluxMWm2.toFixed(3)),
    relativePowerSun: Number(p.relativePowerSun.toFixed(4)),
    colorHex: blackbodyColorHex.value,
  });
  if (simLogs.value.length > 1500) simLogs.value.shift();
}

function stepSimulation(dt: number) {
  if (!isPlaying.value) return;
  totalTime += dt;
  frameCounter++;

  if (world) world.step(FIXED_DT);

  if (starMesh) {
    starMesh.rotation.y += dt * 0.14;
    starMesh.rotation.x = Math.sin(totalTime * 0.3) * 0.05;
  }

  if (satelliteGroup) {
    satelliteGroup.rotation.y += dt * 0.22;
  }

  if (photonPoints && photonVelocities) {
    photonPoints.visible = showParticles.value;
    if (showParticles.value) {
      const speedMul = THREE.MathUtils.clamp(temperatureK.value / T_SUN, 0.45, 2.2);
      const attr = photonPoints.geometry.getAttribute("position") as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < PHOTON_COUNT; i++) {
        let x = arr[i * 3]! + photonVelocities[i * 3]! * dt * speedMul;
        let y = arr[i * 3 + 1]! + photonVelocities[i * 3 + 1]! * dt * speedMul;
        let z = arr[i * 3 + 2]! + photonVelocities[i * 3 + 2]! * dt * speedMul;
        const dist = Math.hypot(x, y, z);
        if (dist > 7.8) {
          const scale = 2.25 / dist;
          x *= scale;
          y *= scale;
          z *= scale;
        }
        arr[i * 3] = x;
        arr[i * 3 + 1] = y;
        arr[i * 3 + 2] = z;
      }
      attr.needsUpdate = true;
    }
  }

  if (frameCounter % 15 === 0) {
    logFrame();
  }
}

function animate() {
  animationFrameId = requestAnimationFrame(animate);
  stepSimulation(FIXED_DT);
  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// Custom Chart.js plugin to draw the visible light spectrum band (380-750 nm)
const visibleSpectrumPlugin: Plugin = {
  id: "visibleSpectrumBand",
  beforeDatasetsDraw(chart) {
    if (selectedChartMode.value !== "spectrum" || !showVisibleBand.value) return;
    const { ctx, chartArea, scales } = chart;
    if (!chartArea || !scales.x) return;
    const xStart = scales.x.getPixelForValue(380);
    const xEnd = scales.x.getPixelForValue(750);
    if (xEnd <= xStart) return;

    ctx.save();
    const grad = ctx.createLinearGradient(xStart, 0, xEnd, 0);
    grad.addColorStop(0.0, "rgba(139, 92, 246, 0.25)"); // 380 nm violet
    grad.addColorStop(0.18, "rgba(59, 130, 246, 0.25)"); // 450 nm blue
    grad.addColorStop(0.38, "rgba(6, 182, 212, 0.24)"); // 500 nm cyan
    grad.addColorStop(0.55, "rgba(34, 197, 94, 0.24)"); // 550 nm green
    grad.addColorStop(0.72, "rgba(234, 179, 8, 0.26)"); // 600 nm yellow
    grad.addColorStop(0.86, "rgba(249, 115, 22, 0.26)"); // 650 nm orange
    grad.addColorStop(1.0, "rgba(239, 68, 68, 0.24)"); // 750 nm red
    ctx.fillStyle = grad;
    ctx.fillRect(xStart, chartArea.top, xEnd - xStart, chartArea.bottom - chartArea.top);
    ctx.restore();
  },
};

function initChart() {
  if (!chartCanvasRef.value) return;
  const ctx = chartCanvasRef.value.getContext("2d");
  if (!ctx) return;

  chartInstance = new Chart(ctx, {
    type: "scatter",
    data: { datasets: [] },
    plugins: [visibleSpectrumPlugin],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 10, font: { size: 10 } },
        },
      },
      scales: {
        x: { type: "linear", title: { display: true, text: "", font: { size: 10 } }, ticks: { font: { size: 9 } } },
        y: { min: 0, title: { display: true, text: "", font: { size: 10 } }, ticks: { font: { size: 9 } } },
      },
    },
  });
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;
  const T = temperatureK.value;
  const p = physics.value;

  if (selectedChartMode.value === "spectrum") {
    const planckPts: { x: number; y: number }[] = [];
    const rjPts: { x: number; y: number }[] = [];
    const yCap = Math.max(0.05, p.peakRadiance * 1.28);

    for (let lam = 100; lam <= 2500; lam += 25) {
      planckPts.push({ x: lam, y: planckRadiance(lam, T) });
      const rj = rayleighJeansRadiance(lam, T);
      if (rj <= yCap * 1.05) {
        rjPts.push({ x: lam, y: rj });
      }
    }

    const datasets = [
      {
        label: ui.value.chartSpecPlanck,
        data: planckPts,
        showLine: true,
        borderColor: blackbodyColorHex.value === "#ffffff" ? "#38bdf8" : blackbodyColorHex.value,
        backgroundColor: "rgba(56, 189, 248, 0.14)",
        fill: true,
        borderWidth: 2.2,
        pointRadius: 0,
      },
    ];

    if (showRayleighJeans.value) {
      datasets.push({
        label: ui.value.chartSpecRj,
        data: rjPts,
        showLine: true,
        borderColor: "#f43f5e",
        backgroundColor: "transparent",
        fill: false,
        borderWidth: 1.8,
        pointRadius: 0,
        borderDash: [5, 4],
      } as (typeof datasets)[number]);
    }

    if (showPeakMarker.value && p.lambdaMaxNm <= 2500) {
      datasets.push({
        label: ui.value.chartSpecPeak,
        data: [{ x: p.lambdaMaxNm, y: p.peakRadiance }],
        showLine: false,
        borderColor: "#22d3ee",
        backgroundColor: "#22d3ee",
        fill: false,
        borderWidth: 2,
        pointRadius: 5,
      });
    }

    chartInstance.data = { datasets };
    chartInstance.options.scales = {
      x: {
        type: "linear",
        min: 100,
        max: 2500,
        title: { display: true, text: ui.value.chartSpecAxisX, font: { size: 10 } },
        ticks: { stepSize: 400, font: { size: 9 } },
      },
      y: {
        min: 0,
        max: Number(yCap.toPrecision(3)),
        title: { display: true, text: ui.value.chartSpecAxisY, font: { size: 9 } },
        ticks: { font: { size: 9 } },
      },
    };
  } else {
    const pts: { x: number; y: number }[] = [];
    for (let temp = 2000; temp <= 12000; temp += 250) {
      pts.push({ x: temp, y: Number(Math.pow(temp / T_SUN, 4).toFixed(3)) });
    }
    chartInstance.data = {
      datasets: [
        {
          label: ui.value.chartStefanSeries,
          data: pts,
          showLine: true,
          borderColor: "#f59e0b",
          backgroundColor: "rgba(245, 158, 11, 0.14)",
          fill: true,
          borderWidth: 2,
          pointRadius: 0,
        },
        {
          label: ui.value.chartStefanMarker,
          data: [{ x: T, y: Number(p.relativePowerSun.toFixed(3)) }],
          showLine: false,
          borderColor: "#06b6d4",
          backgroundColor: "#06b6d4",
          pointRadius: 6,
        },
      ],
    };
    chartInstance.options.scales = {
      x: {
        type: "linear",
        min: 2000,
        max: 12000,
        title: { display: true, text: ui.value.chartStefanAxisX, font: { size: 10 } },
        ticks: { stepSize: 2000, font: { size: 9 } },
      },
      y: {
        min: 0,
        title: { display: true, text: ui.value.chartStefanAxisY, font: { size: 10 } },
        ticks: { font: { size: 9 } },
      },
    };
  }

  chartInstance.update();
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportLogsToCSV() {
  const headers = [
    "time_s",
    "temperature_K",
    "lambda_max_nm",
    "peak_photon_eV",
    "total_flux_MW_m2",
    "relative_power_sun",
    "color_hex",
  ];
  const rows = simLogs.value.map((r) => [
    r.timeS,
    r.temperatureK,
    r.lambdaMaxNm,
    r.peakPhotonEv,
    r.totalFluxMWm2,
    r.relativePowerSun,
    r.colorHex,
  ]);
  downloadCsv("blackbody-radiation-sim.csv", headers, rows);
}

function exportChartToCSV() {
  const T = temperatureK.value;
  if (selectedChartMode.value === "spectrum") {
    const headers = ["wavelength_nm", "planck_kW_m2_sr_nm", "rayleigh_jeans_kW_m2_sr_nm"];
    const rows: (string | number)[][] = [];
    for (let lam = 100; lam <= 2500; lam += 20) {
      rows.push([lam, planckRadiance(lam, T).toExponential(4), rayleighJeansRadiance(lam, T).toExponential(4)]);
    }
    downloadCsv(`blackbody-spectrum-${T}K.csv`, headers, rows);
  } else {
    const headers = ["temperature_K", "relative_power_sun", "total_flux_MW_m2"];
    const rows: (string | number)[][] = [];
    for (let temp = 2000; temp <= 12000; temp += 250) {
      rows.push([
        temp,
        Math.pow(temp / T_SUN, 4).toFixed(4),
        ((SIGMA_SB * Math.pow(temp, 4)) / 1e6).toFixed(3),
      ]);
    }
    downloadCsv("stefan-boltzmann-curve.csv", headers, rows);
  }
}

// UI actions
function onTempChange() {
  updateStarAppearance();
  updateChart();
}

function applyPreset(tempK: number) {
  temperatureK.value = tempK;
  onTempChange();
}

function resetSimulation() {
  temperatureK.value = 5778;
  totalTime = 0;
  clearLogs();
  updateStarAppearance();
  updateChart();
}

function togglePause() {
  isPlaying.value = !isPlaying.value;
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale = aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const finalZ = Math.min(controls.maxDistance * 0.9, 11.8 * aspectScale);
  camera.position.set(0, 3.2, finalZ);
  controls.target.set(0, 0, 0);
  controls.update();
}

function openHelpModal() {
  helpModalRef.value?.showModal();
}

// Sidebar resize
function clampSidebarWidth(w: number) {
  const maxDynamic = Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH);
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, maxDynamic, w));
}

function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing = true;
  window.addEventListener("mousemove", onResize);
  window.addEventListener("mouseup", stopResize);
}

function onResize(e: MouseEvent) {
  if (!isResizing) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleWindowResize();
}

function stopResize() {
  isResizing = false;
  window.removeEventListener("mousemove", onResize);
  window.removeEventListener("mouseup", stopResize);
}

function handleWindowResize() {
  if (!import.meta.client) return;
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

watch([showRayleighJeans, showVisibleBand, showPeakMarker, selectedChartMode], () => {
  updateChart();
});

watch(locale, () => {
  updateChart();
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

onMounted(async () => {
  isClient.value = true;
  await nextTick();
  initPhysics();
  initThree();
  initChart();
  await loadPolyforkAssets();
  window.addEventListener("resize", handleWindowResize);
  animate();
});

onBeforeUnmount(() => {
  if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
  window.removeEventListener("resize", handleWindowResize);
  stopResize();

  for (const m of loadedModels) m.dispose();
  loadedModels.length = 0;

  controls?.dispose();
  chartInstance?.destroy();
  renderer?.dispose();
});
</script>

<style scoped>
canvas {
  display: block;
}
</style>
