<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Hydraulic Press Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#0d1526]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none cursor-grab active:cursor-grabbing"
      ></canvas>

      <!-- Top Overlay Bar -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD -->
        <div
          class="rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[238px]"
        >
          <div
            class="font-bold text-cyan-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon name="lucide:arrow-up-from-line" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">P</span>
            <span class="text-amber-300 font-semibold">{{ pressureKpa.toFixed(1) }} kPa</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">A₂ / A₁</span>
            <span class="text-sky-300 font-semibold">{{ areaRatio.toFixed(1) }}×</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">F₂ / Mg</span>
            <span
              class="font-semibold"
              :class="outputForce >= loadWeight * 0.99 ? 'text-emerald-300' : 'text-rose-300'"
            >
              {{ outputForce.toFixed(0) }} / {{ loadWeight.toFixed(0) }} N
            </span>
          </div>
          <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
            <div class="flex justify-between gap-4 text-slate-300">
              <span>d₁ / d₂</span>
              <span>{{ d1Meters.toFixed(2) }} / {{ d2Meters.toFixed(3) }} m</span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>W<sub>in</sub> / W<sub>out</sub></span>
              <span class="text-emerald-200">{{ workIn.toFixed(0) }} / {{ workOut.toFixed(0) }} J</span>
            </div>
            <div v-if="mode === 'pump'" class="flex justify-between gap-4 text-violet-300">
              <span>{{ ui.hudStrokes }}</span>
              <span>{{ strokeCount }}</span>
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[38%] sm:max-w-none"
        >
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showPressureColor
                ? 'btn-warning border-warning'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleColorTitle"
            @click="showPressureColor = !showPressureColor"
          >
            <Icon name="lucide:thermometer" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.toggleColor }}</span>
          </button>
          <button
            type="button"
            class="btn btn-circle btn-xs sm:btn-sm bg-slate-900/80 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.resetCameraTitle"
            @click="resetCameraView"
          >
            <Icon name="lucide:video" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            class="btn btn-circle btn-xs sm:btn-sm bg-slate-900/80 text-amber-300 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.helpTitle"
            @click="showHelpModal = true"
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
          class="pointer-events-auto rounded-full bg-slate-900/80 text-slate-100 border border-white/15 backdrop-blur px-3 py-1 text-[10px] sm:text-xs font-medium flex items-center gap-1.5"
        >
          <Icon name="lucide:scale" class="h-3.5 w-3.5 text-cyan-300" />
          <span>{{ balanceStatusText }}</span>
        </div>

        <div
          class="self-start sm:self-end sm:ml-auto rounded-lg bg-slate-900/75 text-slate-200 backdrop-blur px-2.5 py-1.5 border border-white/10 text-[10px] sm:text-[11px] flex flex-wrap items-center gap-x-3 gap-y-1"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-amber-400"></span>
            F₁
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
            F₂
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-rose-400"></span>
            Mg
          </span>
          <span v-if="mode === 'pump'" class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
            {{ ui.legendValve }}
          </span>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog :class="['modal', { 'modal-open': showHelpModal }]">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6 bg-base-100 text-base-content">
          <div class="flex items-center justify-between border-b border-base-300 pb-3 mb-3">
            <h3 class="font-bold text-base sm:text-lg flex items-center gap-2">
              <Icon name="lucide:book-open" class="h-5 w-5 text-primary" />
              {{ ui.helpModalTitle }}
            </h3>
            <button
              type="button"
              class="btn btn-sm btn-circle btn-ghost"
              @click="showHelpModal = false"
            >
              <Icon name="lucide:x" class="h-4 w-4" />
            </button>
          </div>
          <div class="overflow-y-auto max-h-[68dvh] pr-2 space-y-4 text-xs sm:text-sm leading-relaxed">
            <p>{{ ui.helpIntro }}</p>

            <div class="rounded-xl bg-base-200 p-3 sm:p-4 space-y-2">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:sigma" class="h-4 w-4 text-primary" />
                {{ ui.helpEquationsTitle }}
              </h4>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="P = \frac{F_1}{A_1} = \frac{F_2}{A_2} \implies \frac{F_2}{F_1} = \frac{A_2}{A_1} = \left(\frac{r_2}{r_1}\right)^2"
                />
              </div>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="A_1 d_1 = A_2 d_2 \implies W_{\text{in}} = F_1 d_1 = F_2 d_2 = W_{\text{out}}"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpEquationNote }}</p>
            </div>

            <div class="space-y-1.5">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:layers" class="h-4 w-4 text-secondary" />
                {{ ui.helpModesTitle }}
              </h4>
              <ul class="list-disc pl-5 space-y-1 text-base-content/85">
                <li><strong>{{ ui.modeEquilibrium }}:</strong> {{ ui.helpEqDesc }}</li>
                <li><strong>{{ ui.modePump }}:</strong> {{ ui.helpPumpDesc }}</li>
              </ul>
            </div>

            <div class="space-y-1.5">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:mouse-pointer-click" class="h-4 w-4 text-accent" />
                {{ ui.helpControlsTitle }}
              </h4>
              <p class="text-base-content/80">{{ ui.helpControlsDesc }}</p>
            </div>
          </div>
          <div class="modal-action mt-4">
            <button type="button" class="btn btn-primary btn-sm" @click="showHelpModal = false">
              {{ ui.close }}
            </button>
          </div>
        </div>
        <form method="dialog" class="modal-backdrop" @click="showHelpModal = false">
          <button type="button">{{ ui.close }}</button>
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
      <div class="hidden lg:flex items-center justify-between px-3 py-2.5 bg-base-100 border-b border-base-300">
        <div class="flex items-center gap-2 min-w-0">
          <Icon name="lucide:arrow-up-from-line" class="h-4 w-4 text-primary shrink-0" />
          <h2 class="font-bold text-sm truncate">{{ ui.title }}</h2>
        </div>
      </div>

      <!-- Mobile Tab Bar -->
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
          <Icon name="lucide:bar-chart-3" class="h-3.5 w-3.5" />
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
        <!-- Panel 1: Control Panel -->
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
            <!-- Mode Switcher -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/80">{{ ui.modeLabel }}</div>
              <div class="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs justify-start gap-2"
                  :class="mode === 'equilibrium' ? 'btn-primary' : 'btn-outline border-base-300'"
                  @click="setMode('equilibrium')"
                >
                  <Icon name="lucide:scale" class="h-3.5 w-3.5" />
                  <span>{{ ui.modeEquilibrium }}</span>
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs justify-start gap-2"
                  :class="mode === 'pump' ? 'btn-primary' : 'btn-outline border-base-300'"
                  @click="setMode('pump')"
                >
                  <Icon name="lucide:repeat" class="h-3.5 w-3.5" />
                  <span>{{ ui.modePump }}</span>
                </button>
              </div>
            </div>

            <div class="divider my-0"></div>

            <!-- Parameters -->
            <div class="space-y-2.5 text-xs">
              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.ratioLabel }}</span>
                  <span class="font-mono text-primary font-semibold">
                    {{ radiusRatio.toFixed(1) }} (A₂/A₁ = {{ areaRatio.toFixed(1) }}×)
                  </span>
                </div>
                <input
                  v-model.number="radiusRatio"
                  type="range"
                  class="range range-primary range-sm lg:range-xs w-full"
                  min="1.5"
                  max="4.0"
                  step="0.1"
                />
              </div>

              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.massLabel }}</span>
                  <span class="font-mono text-rose-500 font-semibold">{{ loadMassKg }} kg</span>
                </div>
                <input
                  v-model.number="loadMassKg"
                  type="range"
                  class="range range-error range-sm lg:range-xs w-full"
                  min="200"
                  max="2000"
                  step="50"
                />
              </div>

              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.forceLabel }}</span>
                  <span class="font-mono text-amber-500 font-semibold">{{ inputForce }} N</span>
                </div>
                <input
                  v-model.number="inputForce"
                  type="range"
                  class="range range-warning range-sm lg:range-xs w-full"
                  min="100"
                  max="4000"
                  step="50"
                />
                <button
                  type="button"
                  class="btn btn-ghost btn-xs h-7 lg:h-6 min-h-0 mt-1 px-2 text-amber-500"
                  @click="autoBalanceForce"
                >
                  <Icon name="lucide:wand-2" class="h-3 w-3" />
                  <span>{{ ui.autoBalance }} ({{ balanceForceNeeded.toFixed(0) }} N)</span>
                </button>
              </div>

              <div v-if="mode === 'equilibrium'">
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.strokeLabel }}</span>
                  <span class="font-mono text-info font-semibold">{{ manualStroke.toFixed(2) }} m</span>
                </div>
                <input
                  v-model.number="manualStroke"
                  type="range"
                  class="range range-info range-sm lg:range-xs w-full"
                  min="0"
                  max="1.6"
                  step="0.02"
                />
              </div>

              <div v-else class="space-y-1.5">
                <button
                  type="button"
                  class="btn btn-info btn-sm lg:btn-xs w-full gap-1.5"
                  :disabled="pumpPhase !== 'idle'"
                  @click="triggerPumpStroke"
                >
                  <Icon name="lucide:arrow-down-circle" class="h-3.5 w-3.5" />
                  <span>{{ ui.pumpButton }}</span>
                </button>
                <label class="flex items-center justify-between cursor-pointer pt-0.5">
                  <span>{{ ui.autoPumpLabel }}</span>
                  <input v-model="autoPump" type="checkbox" class="toggle toggle-info toggle-sm lg:toggle-xs" />
                </label>
              </div>
            </div>

            <div class="divider my-0"></div>

            <!-- Fluid & Visuals -->
            <div class="space-y-1.5 text-xs">
              <div class="flex justify-between items-center">
                <span>{{ ui.fluidLabel }}</span>
                <select v-model="fluidType" class="select select-bordered select-xs">
                  <option value="oil">{{ ui.fluidOil }}</option>
                  <option value="water">{{ ui.fluidWater }}</option>
                  <option value="mercury">{{ ui.fluidMercury }}</option>
                </select>
              </div>
              <label class="flex items-center justify-between cursor-pointer">
                <span>{{ ui.showColorOption }}</span>
                <input v-model="showPressureColor" type="checkbox" class="toggle toggle-warning toggle-sm lg:toggle-xs" />
              </label>
            </div>

            <div class="divider my-0"></div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                class="btn btn-primary btn-sm lg:btn-xs gap-1.5"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                <span>{{ ui.restart }}</span>
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs gap-1.5"
                :class="isPaused ? 'btn-success' : 'btn-warning'"
                @click="togglePause"
              >
                <Icon :name="isPaused ? 'lucide:play' : 'lucide:pause'" class="h-3.5 w-3.5" />
                <span>{{ isPaused ? ui.resume : ui.pause }}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Panel 2: Analysis Chart Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'chart' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:bar-chart-3" class="h-4 w-4 text-secondary" />
            {{ ui.chartPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <select
              v-model="selectedChart"
              class="select select-bordered select-sm lg:select-xs w-full"
            >
              <option value="comparison">{{ ui.chartComparison }}</option>
              <option value="displacement">{{ ui.chartDisplacement }}</option>
              <option value="pressure">{{ ui.chartPressure }}</option>
            </select>

            <div class="h-60 sm:h-64 lg:h-52 w-full relative">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-secondary btn-sm lg:btn-xs w-full gap-1.5"
              @click="exportChartCSV"
            >
              <Icon name="lucide:download" class="h-3.5 w-3.5" />
              <span>{{ ui.exportChartCsv }}</span>
            </button>
          </div>
        </div>

        <!-- Panel 3: Live Data Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'data' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.dataPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <div class="grid grid-cols-2 gap-1.5 text-[11px]">
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-base-content/60">{{ ui.dataTime }}</div>
                <div class="font-mono font-semibold">{{ simTime.toFixed(2) }} s</div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-base-content/60">{{ ui.dataPressure }}</div>
                <div class="font-mono font-semibold text-amber-500">{{ pressureKpa.toFixed(1) }} kPa</div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-base-content/60">{{ ui.dataForceIn }}</div>
                <div class="font-mono font-semibold">{{ inputForce }} N</div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-base-content/60">{{ ui.dataForceOut }}</div>
                <div class="font-mono font-semibold text-emerald-500">{{ outputForce.toFixed(0) }} N</div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-base-content/60">d₁ / d₂</div>
                <div class="font-mono font-semibold">{{ d1Meters.toFixed(2) }} / {{ d2Meters.toFixed(3) }} m</div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-base-content/60">W<sub>in</sub> / W<sub>out</sub></div>
                <div class="font-mono font-semibold text-cyan-500">{{ workIn.toFixed(0) }} / {{ workOut.toFixed(0) }} J</div>
              </div>
              <div class="col-span-2 rounded-lg bg-base-200 px-2.5 py-1.5 flex items-center justify-between">
                <span class="text-base-content/60">{{ ui.dataSamples }}</span>
                <span class="font-mono font-semibold">{{ dataLogs.length }}</span>
              </div>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full gap-1.5"
              @click="exportLogsToCSV"
            >
              <Icon name="lucide:file-spreadsheet" class="h-3.5 w-3.5" />
              <span>{{ ui.exportSimCsv }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as CANNON from "cannon-es";
import Chart from "chart.js/auto";

type MobilePanelTab = "control" | "chart" | "data";
type PressMode = "equilibrium" | "pump";
type FluidType = "oil" | "water" | "mercury";
type ChartMode = "comparison" | "displacement" | "pressure";
type PumpPhase = "idle" | "downstroke" | "upstroke";

interface SimLogEntry {
  time: number;
  mode: PressMode;
  areaRatio: number;
  f1: number;
  f2: number;
  loadWeight: number;
  pressureKpa: number;
  d1: number;
  d2: number;
  workIn: number;
  workOut: number;
}

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const FIXED_DT = 1 / 60;
const G = 9.81;
const SMALL_PISTON_R = 0.08; // 8 cm physical radius (A1 ≈ 0.0201 m^2)
const A1_AREA = Math.PI * SMALL_PISTON_R * SMALL_PISTON_R;
const PUMP_STROKE_M = 0.9;

const FLUID_PROPS: Record<FluidType, { density: number; baseColor: number }> = {
  oil: { density: 860, baseColor: 0x0ea5e9 },
  water: { density: 1000, baseColor: 0x38bdf8 },
  mercury: { density: 13600, baseColor: 0x94a3b8 },
};

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        title: "帕斯卡原理與液壓千斤頂",
        hudTitle: "液壓傳動即時監測",
        hudStrokes: "累計泵送次數",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        toggleColor: "壓力色階",
        toggleColorTitle: "顯示／隱藏靜水壓力色階",
        resetCameraTitle: "重設相機視角",
        helpTitle: "物理原理說明",
        dragResizeTitle: "拖曳調整側欄寬度",
        legendValve: "單向閥",
        modeLabel: "運作模式",
        modeEquilibrium: "平衡靜態比較",
        modePump: "單向閥循環舉升",
        ratioLabel: "活塞半徑比 r₂ / r₁",
        massLabel: "右端重物質量 M",
        forceLabel: "左端施力 F₁",
        autoBalance: "自動平衡",
        strokeLabel: "小活塞下壓行程 d₁",
        pumpButton: "執行一次下壓泵送",
        autoPumpLabel: "自動循環泵送",
        fluidLabel: "工作流體",
        fluidOil: "液壓油 (860 kg/m³)",
        fluidWater: "水 (1000 kg/m³)",
        fluidMercury: "水銀 (13600 kg/m³)",
        showColorOption: "顯示壓力色階變化",
        restart: "開始 / 重置",
        pause: "暫停",
        resume: "繼續",
        chartComparison: "倍率與作功比較（省力不省功）",
        chartDisplacement: "活塞位移 d₁(t) 與 d₂(t)",
        chartPressure: "內部均勻壓力 P(t)",
        exportChartCsv: "匯出圖表 CSV",
        exportSimCsv: "匯出模擬數據 CSV",
        dataTime: "模擬時間",
        dataPressure: "內部壓力 P",
        dataForceIn: "輸入施力 F₁",
        dataForceOut: "輸出支撐力 F₂",
        dataSamples: "記錄筆數",
        close: "關閉",
        statusLift: "輸出大於重物：舉升中（F₂ > Mg）",
        statusEq: "靜力平衡：P = F₁/A₁ = F₂/A₂",
        statusHeavy: "施力不足：無法舉起重物（F₂ < Mg）",
        helpModalTitle: "帕斯卡原理與液壓千斤頂",
        helpIntro:
          "密閉容器內靜止液體任一點受到的壓力變化，會毫無損失地等值傳遞到液體各處與容器壁面。透過面積比 A₂/A₁ 放大力量時，因為液體不可壓縮，小活塞必須移動更長距離，完美遵守功的守恆（省力不省功）。",
        helpEquationsTitle: "核心公式",
        helpEquationNote:
          "在靜止液體平衡時，兩端液壓幾乎相同（僅差微小高度差 ρgΔh）。循環舉升模式加入兩顆單向閥，示範實際汽車千斤頂如何靠多次短行程抬高重車。",
        helpModesTitle: "模式說明",
        helpEqDesc: "調整 r₂/r₁、重物質量 M 與施力 F₁，觀察壓下 d₁ 與抬升 d₂ 的面積反比關係。",
        helpPumpDesc: "下壓時排液單向閥開啟、進液閥關閉；回升時排液閥鎖定重物不下滑，進液閥補油完成循環。",
        helpControlsTitle: "操作提示",
        helpControlsDesc:
          "拖曳滑鼠／手指旋轉 3D 液壓腔體，滾輪縮放。右側可切換模式與觀察即時長條圖與壓力曲線。",
      }
    : {
        title: "Pascal Hydraulic Press",
        hudTitle: "Hydraulic Telemetry",
        hudStrokes: "Pump Strokes",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        toggleColor: "Pressure",
        toggleColorTitle: "Toggle hydrostatic pressure color scale",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Physics explanation",
        dragResizeTitle: "Drag to resize sidebar",
        legendValve: "Check Valve",
        modeLabel: "Operating Mode",
        modeEquilibrium: "Static Equilibrium",
        modePump: "Cyclic Jack (Check Valves)",
        ratioLabel: "Radius Ratio r₂ / r₁",
        massLabel: "Load Mass M",
        forceLabel: "Input Force F₁",
        autoBalance: "Auto Balance",
        strokeLabel: "Input Stroke d₁",
        pumpButton: "Execute Pump Stroke",
        autoPumpLabel: "Auto Cycle Pump",
        fluidLabel: "Working Fluid",
        fluidOil: "Hydraulic Oil (860 kg/m³)",
        fluidWater: "Water (1000 kg/m³)",
        fluidMercury: "Mercury (13600 kg/m³)",
        showColorOption: "Show Pressure Color Scale",
        restart: "Start / Restart",
        pause: "Pause",
        resume: "Resume",
        chartComparison: "Gain & Work Comparison",
        chartDisplacement: "Displacements d₁(t) & d₂(t)",
        chartPressure: "Uniform Pressure P(t)",
        exportChartCsv: "Export Chart CSV",
        exportSimCsv: "Export Simulation CSV",
        dataTime: "Simulation Time",
        dataPressure: "Pressure P",
        dataForceIn: "Input Force F₁",
        dataForceOut: "Output Force F₂",
        dataSamples: "Logged Samples",
        close: "Close",
        statusLift: "Sufficient force: Lifting load (F₂ > Mg)",
        statusEq: "Equilibrium: P = F₁/A₁ = F₂/A₂",
        statusHeavy: "Insufficient force: Load exceeds F₂ (F₂ < Mg)",
        helpModalTitle: "Pascal's Principle & Hydraulic Press",
        helpIntro:
          "Pressure applied to an enclosed, incompressible fluid is transmitted undiminished to every point in the fluid and the walls of its container. While a larger piston multiplies force by A₂/A₁, volume conservation requires a proportionally longer input stroke—conserving work.",
        helpEquationsTitle: "Core Equations",
        helpEquationNote:
          "Static pressure matches everywhere except for the tiny hydrostatic offset ρgΔh. Cyclic mode adds two one-way ball check valves to demonstrate how a real car jack lifts heavy loads in repeated strokes.",
        helpModesTitle: "Operating Modes",
        helpEqDesc: "Tune r₂/r₁, mass M, and force F₁ to compare stroke lengths d₁ vs d₂ and work W_in vs W_out.",
        helpPumpDesc: "Power stroke closes the inlet valve and opens the lift valve; refill stroke locks the load while refilling.",
        helpControlsTitle: "Interaction Tips",
        helpControlsDesc:
          "Drag to orbit the 3D glass hydraulic press and scroll/pinch to zoom. Switch modes or execute pump strokes on the right.",
      },
);

useHead(
  computed(() => ({
    title: `${ui.value.title} | PhySim`,
  })),
);

// Reactive controls
const sidebarWidth = ref(350);
const activeMobileTab = ref<MobilePanelTab>("control");
const showHelpModal = ref(false);
const isPaused = ref(false);

const mode = ref<PressMode>("equilibrium");
const radiusRatio = ref(2.5);
const loadMassKg = ref(800);
const inputForce = ref(1250);
const manualStroke = ref(0.8);
const fluidType = ref<FluidType>("oil");
const showPressureColor = ref(true);
const autoPump = ref(false);

// Pump runtime state
const pumpPhase = ref<PumpPhase>("idle");
const pumpProgress = ref(0);
const strokeCount = ref(0);
const totalPumpD1 = ref(0);
const totalPumpD2 = ref(0);

const simTime = ref(0);
const dataLogs = ref<SimLogEntry[]>([]);
let frameCounter = 0;

// Derived physics values
const areaRatio = computed(() => radiusRatio.value * radiusRatio.value);
const loadWeight = computed(() => loadMassKg.value * G);
const balanceForceNeeded = computed(() => loadWeight.value / areaRatio.value);
const outputForce = computed(() => inputForce.value * areaRatio.value);
const pressurePa = computed(() => inputForce.value / A1_AREA);
const pressureKpa = computed(() => pressurePa.value / 1000);

const d1Meters = computed(() =>
  mode.value === "equilibrium" ? manualStroke.value : totalPumpD1.value,
);
const d2Meters = computed(() =>
  mode.value === "equilibrium" ? manualStroke.value / areaRatio.value : totalPumpD2.value,
);
const workIn = computed(() => inputForce.value * d1Meters.value);
const workOut = computed(() => outputForce.value * d2Meters.value);

const balanceStatusText = computed(() => {
  const ratio = outputForce.value / Math.max(1, loadWeight.value);
  if (ratio > 1.03) return ui.value.statusLift;
  if (ratio < 0.97) return ui.value.statusHeavy;
  return ui.value.statusEq;
});

// DOM refs
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

// Three.js & Cannon-es handles
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let animFrameId: number | null = null;
let world: CANNON.World | null = null;
let leftPistonBody: CANNON.Body | null = null;
let rightPistonBody: CANNON.Body | null = null;
let chartInstance: Chart | null = null;

// Dynamic 3D scene references
let assemblyGroup: THREE.Group | null = null;
let leftLiquidMesh: THREE.Mesh | null = null;
let rightLiquidMesh: THREE.Mesh | null = null;
let pipeLiquidMesh: THREE.Mesh | null = null;
let leftPistonGroup: THREE.Group | null = null;
let rightPistonGroup: THREE.Group | null = null;
let valveInMesh: THREE.Mesh | null = null;
let valveOutMesh: THREE.Mesh | null = null;
let tracerMeshes: { mesh: THREE.Mesh; u: number }[] = [];
let f1Arrow: THREE.ArrowHelper | null = null;
let f2Arrow: THREE.ArrowHelper | null = null;
let mgArrow: THREE.ArrowHelper | null = null;

const LEFT_X = -3.8;
const RIGHT_X = 3.2;
const BASE_Y = -2.2;
const LEFT_VISUAL_R = 0.85;

function getRightVisualR() {
  return Math.min(2.65, LEFT_VISUAL_R * radiusRatio.value * 0.72);
}

function getPressureColorHex(): number {
  if (!showPressureColor.value) return FLUID_PROPS[fluidType.value].baseColor;
  const t = Math.max(0, Math.min(1, pressureKpa.value / 180));
  const c = new THREE.Color();
  // Smooth cool-blue -> cyan -> amber -> crimson gradient
  c.setHSL(0.56 - t * 0.54, 0.85, 0.52);
  return c.getHex();
}

function setMode(next: PressMode) {
  mode.value = next;
  autoPump.value = false;
  pumpPhase.value = "idle";
  pumpProgress.value = 0;
  resetSimulation();
}

function autoBalanceForce() {
  inputForce.value = Math.round(balanceForceNeeded.value / 10) * 10;
}

function triggerPumpStroke() {
  if (mode.value !== "pump" || pumpPhase.value !== "idle") return;
  pumpPhase.value = "downstroke";
  pumpProgress.value = 0;
}

function togglePause() {
  isPaused.value = !isPaused.value;
  if (isPaused.value) updateChart();
}

function disposeAssembly() {
  if (!assemblyGroup) return;
  assemblyGroup.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => m.dispose());
    }
  });
  assemblyGroup.clear();
  tracerMeshes = [];
  leftLiquidMesh = null;
  rightLiquidMesh = null;
  pipeLiquidMesh = null;
  leftPistonGroup = null;
  rightPistonGroup = null;
  valveInMesh = null;
  valveOutMesh = null;
  f1Arrow = null;
  f2Arrow = null;
  mgArrow = null;
}

function createRulerScale(x: number, height: number, tickCount: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, height, 0.06), mat);
  bar.position.set(x, BASE_Y + height / 2, 0);
  g.add(bar);
  for (let i = 0; i <= tickCount; i++) {
    const y = BASE_Y + (i / tickCount) * height;
    const w = i % 5 === 0 ? 0.36 : 0.2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, 0.04), mat);
    tick.position.set(x + (x < 0 ? 0.18 : -0.18), y, 0);
    g.add(tick);
  }
  return g;
}

function createLoadCarMesh(): THREE.Group {
  const g = new THREE.Group();
  const chassisMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, metalness: 0.45, roughness: 0.32 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.3, roughness: 0.15 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.65, 1.35), chassisMat);
  body.position.y = 0.5;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.5, 1.15), cabinMat);
  cabin.position.set(-0.1, 1.05, 0);
  g.add(body, cabin);

  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.22, 16);
  wheelGeo.rotateX(Math.PI / 2);
  [
    [-0.82, 0.28, 0.65],
    [0.82, 0.28, 0.65],
    [-0.82, 0.28, -0.65],
    [0.82, 0.28, -0.65],
  ].forEach(([wx, wy, wz]) => {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx!, wy!, wz!);
    g.add(w);
  });

  return g;
}

function rebuildHydraulicAssembly() {
  if (!assemblyGroup) return;
  disposeAssembly();

  const rR = getRightVisualR();
  const cylHeight = 5.4;

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbd5e1,
    transparent: true,
    opacity: 0.18,
    roughness: 0.08,
    metalness: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const liquidMat = new THREE.MeshStandardMaterial({
    color: getPressureColorHex(),
    transparent: true,
    opacity: 0.78,
    roughness: 0.22,
    metalness: 0.12,
  });

  const pistonMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.78,
    roughness: 0.24,
  });

  // Left & right transparent glass cylinders
  const leftGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(LEFT_VISUAL_R + 0.06, LEFT_VISUAL_R + 0.06, cylHeight, 32, 1, true),
    glassMat,
  );
  leftGlass.position.set(LEFT_X, BASE_Y + cylHeight / 2, 0);
  const rightGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(rR + 0.06, rR + 0.06, cylHeight, 36, 1, true),
    glassMat,
  );
  rightGlass.position.set(RIGHT_X, BASE_Y + cylHeight / 2, 0);

  // Connecting bridge glass pipe
  const pipeLen = RIGHT_X - LEFT_X;
  const pipeGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, pipeLen, 20, 1, true),
    glassMat,
  );
  pipeGlass.rotation.z = Math.PI / 2;
  pipeGlass.position.set((LEFT_X + RIGHT_X) / 2, BASE_Y + 0.45, 0);

  assemblyGroup.add(leftGlass, rightGlass, pipeGlass);

  // Liquid meshes
  leftLiquidMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(LEFT_VISUAL_R, LEFT_VISUAL_R, 1, 28),
    liquidMat,
  );
  rightLiquidMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(rR, rR, 1, 32),
    liquidMat,
  );
  pipeLiquidMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, pipeLen, 18),
    liquidMat,
  );
  pipeLiquidMesh.rotation.z = Math.PI / 2;
  pipeLiquidMesh.position.set((LEFT_X + RIGHT_X) / 2, BASE_Y + 0.45, 0);

  assemblyGroup.add(leftLiquidMesh, rightLiquidMesh, pipeLiquidMesh);

  // Solid base pedestal
  const basePlate = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 0.4, 5.2),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.5 }),
  );
  basePlate.position.set(-0.3, BASE_Y - 0.2, 0);
  assemblyGroup.add(basePlate);

  // Left piston + rod
  leftPistonGroup = new THREE.Group();
  const lPlate = new THREE.Mesh(new THREE.CylinderGeometry(LEFT_VISUAL_R - 0.02, LEFT_VISUAL_R - 0.02, 0.32, 28), pistonMat);
  lPlate.position.y = 0.16;
  const lRod = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 2.2, 16), pistonMat);
  lRod.position.y = 1.4;
  const lCap = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.16, 24), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.6, roughness: 0.3 }));
  lCap.position.y = 2.5;
  leftPistonGroup.add(lPlate, lRod, lCap);
  leftPistonGroup.position.set(LEFT_X, BASE_Y + 3.0, 0);
  assemblyGroup.add(leftPistonGroup);

  // Right piston + load car
  rightPistonGroup = new THREE.Group();
  const rPlate = new THREE.Mesh(new THREE.CylinderGeometry(rR - 0.02, rR - 0.02, 0.36, 32), pistonMat);
  rPlate.position.y = 0.18;
  const platform = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(2.9, rR * 1.9), 0.18, 1.9),
    new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.4 }),
  );
  platform.position.y = 0.45;
  const car = createLoadCarMesh();
  car.position.y = 0.54;
  const scaleFactor = 0.72 + (loadMassKg.value / 2000) * 0.42;
  car.scale.setScalar(scaleFactor);
  rightPistonGroup.add(rPlate, platform, car);
  rightPistonGroup.position.set(RIGHT_X, BASE_Y + 2.0, 0);
  assemblyGroup.add(rightPistonGroup);

  // One-way check valves (visible in pump mode)
  if (mode.value === "pump") {
    const vGeo = new THREE.SphereGeometry(0.28, 16, 12);
    valveInMesh = new THREE.Mesh(
      vGeo,
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.65 }),
    );
    valveInMesh.position.set(LEFT_X - 1.35, BASE_Y + 0.45, 0);
    valveOutMesh = new THREE.Mesh(
      vGeo,
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.65 }),
    );
    valveOutMesh.position.set((LEFT_X + RIGHT_X) / 2, BASE_Y + 0.45, 0);
    assemblyGroup.add(valveInMesh, valveOutMesh);
  }

  // Fluid tracer spheres inside connecting pipe
  const tracerGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const tracerMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(tracerGeo, tracerMat);
    m.position.set(LEFT_X + (i / 5) * pipeLen, BASE_Y + 0.45, 0);
    assemblyGroup.add(m);
    tracerMeshes.push({ mesh: m, u: i / 6 });
  }

  // Ruler scales beside both cylinders
  assemblyGroup.add(createRulerScale(LEFT_X - LEFT_VISUAL_R - 0.55, cylHeight, 10));
  assemblyGroup.add(createRulerScale(RIGHT_X + rR + 0.55, cylHeight, 10));

  // Force vectors
  f1Arrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(LEFT_X, 3.0, 0), 1.4, 0xfbbf24, 0.35, 0.22);
  f2Arrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(RIGHT_X - 1.4, 0.2, 0), 1.6, 0x34d399, 0.38, 0.24);
  mgArrow = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(RIGHT_X + 1.4, 2.2, 0), 1.6, 0xfb7185, 0.38, 0.24);
  assemblyGroup.add(f1Arrow, f2Arrow, mgArrow);
}

function updateDynamicMeshes(leftH: number, rightH: number) {
  if (leftLiquidMesh) {
    leftLiquidMesh.scale.y = Math.max(0.25, leftH);
    leftLiquidMesh.position.set(LEFT_X, BASE_Y + leftH / 2, 0);
    (leftLiquidMesh.material as THREE.MeshStandardMaterial).color.setHex(getPressureColorHex());
  }
  if (rightLiquidMesh) {
    rightLiquidMesh.scale.y = Math.max(0.25, rightH);
    rightLiquidMesh.position.set(RIGHT_X, BASE_Y + rightH / 2, 0);
  }
  if (leftPistonGroup) {
    leftPistonGroup.position.y = BASE_Y + leftH;
  }
  if (rightPistonGroup) {
    rightPistonGroup.position.y = BASE_Y + rightH;
  }

  if (f1Arrow && leftPistonGroup) {
    const len = 0.7 + Math.min(1.6, inputForce.value / 1500);
    f1Arrow.position.set(LEFT_X, leftPistonGroup.position.y + 2.6 + len, 0);
    f1Arrow.setLength(len, 0.32, 0.22);
  }
  if (f2Arrow && rightPistonGroup) {
    const len = 0.7 + Math.min(2.0, outputForce.value / 10000);
    f2Arrow.position.set(RIGHT_X - 1.1, rightPistonGroup.position.y + 0.55, 0.9);
    f2Arrow.setLength(len, 0.35, 0.24);
  }
  if (mgArrow && rightPistonGroup) {
    const len = 0.7 + Math.min(2.0, loadWeight.value / 10000);
    mgArrow.position.set(RIGHT_X + 1.1, rightPistonGroup.position.y + 1.9 + len * 0.5, 0.9);
    mgArrow.setLength(len, 0.35, 0.24);
  }

  if (mode.value === "pump" && valveInMesh && valveOutMesh) {
    const inMat = valveInMesh.material as THREE.MeshStandardMaterial;
    const outMat = valveOutMesh.material as THREE.MeshStandardMaterial;
    if (pumpPhase.value === "downstroke") {
      inMat.color.setHex(0xf43f5e); // closed
      outMat.color.setHex(0x34d399); // open
      valveOutMesh.position.y = BASE_Y + 0.65;
      valveInMesh.position.y = BASE_Y + 0.45;
    } else if (pumpPhase.value === "upstroke") {
      inMat.color.setHex(0x34d399); // open
      outMat.color.setHex(0xf43f5e); // locked
      valveInMesh.position.y = BASE_Y + 0.65;
      valveOutMesh.position.y = BASE_Y + 0.45;
    } else {
      inMat.color.setHex(0x22d3ee);
      outMat.color.setHex(0x22d3ee);
      valveInMesh.position.y = BASE_Y + 0.45;
      valveOutMesh.position.y = BASE_Y + 0.45;
    }
  }
}

function initPhysics() {
  world = new CANNON.World({ gravity: new CANNON.Vec3(0, 0, 0) });
  leftPistonBody = new CANNON.Body({
    mass: 1,
    position: new CANNON.Vec3(LEFT_X, 3.6, 0),
    linearDamping: 0.92,
  });
  rightPistonBody = new CANNON.Body({
    mass: 5,
    position: new CANNON.Vec3(RIGHT_X, 1.5, 0),
    linearDamping: 0.92,
  });
  world.addBody(leftPistonBody);
  world.addBody(rightPistonBody);
}

function initOrbitControls() {
  if (!camera || !renderer) return;
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 6;
  controls.maxDistance = 34;
  controls.target.set(-0.3, 0.3, 0);
  controls.update();
}

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1526);
  scene.fog = new THREE.FogExp2(0x0d1526, 0.015);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);

  renderer = new THREE.WebGLRenderer({ canvas: canvasRef.value, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 1.0));
  const dir = new THREE.DirectionalLight(0xffffff, 1.3);
  dir.position.set(10, 18, 14);
  scene.add(dir);

  const grid = new THREE.GridHelper(34, 34, 0x334155, 0x1e293b);
  grid.position.y = BASE_Y - 0.42;
  scene.add(grid);

  assemblyGroup = new THREE.Group();
  scene.add(assemblyGroup);

  initOrbitControls();
  resetCameraView();
  rebuildHydraulicAssembly();
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale = aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const baseZ = 15.5;
  const finalZ = Math.min(controls.maxDistance * 0.9, baseZ * aspectScale);
  camera.position.set(-0.3, 2.8, finalZ);
  controls.target.set(-0.3, 0.25, 0);
  controls.update();
}

function stepSimulation() {
  if (isPaused.value) return;
  simTime.value += FIXED_DT;

  let targetLeftH = 3.6;
  let targetRightH = 1.5;

  if (mode.value === "equilibrium") {
    targetLeftH = Math.max(0.9, 3.8 - manualStroke.value * 1.45);
    targetRightH = Math.min(4.6, 1.35 + (manualStroke.value * 1.45) / (areaRatio.value * 0.45));
  } else {
    if (pumpPhase.value === "idle" && autoPump.value && totalPumpD2.value < 1.65) {
      triggerPumpStroke();
    }
    if (pumpPhase.value === "downstroke") {
      pumpProgress.value += FIXED_DT * 1.45;
      if (pumpProgress.value >= 1) {
        pumpProgress.value = 0;
        pumpPhase.value = "upstroke";
        strokeCount.value += 1;
        totalPumpD1.value = Number((totalPumpD1.value + PUMP_STROKE_M).toFixed(2));
        totalPumpD2.value = Number((totalPumpD2.value + PUMP_STROKE_M / areaRatio.value).toFixed(3));
      }
      targetLeftH = 3.8 - pumpProgress.value * 1.9;
    } else if (pumpPhase.value === "upstroke") {
      pumpProgress.value += FIXED_DT * 1.6;
      if (pumpProgress.value >= 1) {
        pumpProgress.value = 0;
        pumpPhase.value = "idle";
      }
      targetLeftH = 1.9 + pumpProgress.value * 1.9;
    } else {
      targetLeftH = 3.8;
    }
    targetRightH = Math.min(4.5, 1.25 + totalPumpD2.value * 2.1);
  }

  // Smooth spring-damped Cannon-es stepping
  if (world && leftPistonBody && rightPistonBody) {
    leftPistonBody.force.set(0, (targetLeftH - leftPistonBody.position.y) * 28, 0);
    rightPistonBody.force.set(0, (targetRightH - rightPistonBody.position.y) * 35, 0);
    world.step(FIXED_DT);
    updateDynamicMeshes(leftPistonBody.position.y, rightPistonBody.position.y);
  }

  // Animate pipe fluid tracers during flow
  const pipeLen = RIGHT_X - LEFT_X;
  const flowing = mode.value === "pump" && pumpPhase.value === "downstroke";
  tracerMeshes.forEach((t) => {
    if (flowing) t.u = (t.u + FIXED_DT * 0.55) % 1;
    t.mesh.position.x = LEFT_X + t.u * pipeLen;
  });

  logFrame();
  frameCounter++;
  if (frameCounter % 5 === 0) {
    updateChart();
  }
}

function logFrame() {
  if (dataLogs.value.length > 600) dataLogs.value.shift();
  dataLogs.value.push({
    time: Number(simTime.value.toFixed(3)),
    mode: mode.value,
    areaRatio: Number(areaRatio.value.toFixed(2)),
    f1: inputForce.value,
    f2: Number(outputForce.value.toFixed(1)),
    loadWeight: Number(loadWeight.value.toFixed(1)),
    pressureKpa: Number(pressureKpa.value.toFixed(2)),
    d1: Number(d1Meters.value.toFixed(3)),
    d2: Number(d2Meters.value.toFixed(3)),
    workIn: Number(workIn.value.toFixed(1)),
    workOut: Number(workOut.value.toFixed(1)),
  });
}

function clearLogs() {
  dataLogs.value = [];
}

function resetSimulation() {
  simTime.value = 0;
  frameCounter = 0;
  pumpPhase.value = "idle";
  pumpProgress.value = 0;
  strokeCount.value = 0;
  totalPumpD1.value = 0;
  totalPumpD2.value = 0;
  if (leftPistonBody && rightPistonBody) {
    leftPistonBody.position.set(LEFT_X, 3.6, 0);
    leftPistonBody.velocity.set(0, 0, 0);
    rightPistonBody.position.set(RIGHT_X, 1.4, 0);
    rightPistonBody.velocity.set(0, 0, 0);
  }
  clearLogs();
  rebuildHydraulicAssembly();
  updateChart();
}

function buildChartConfig() {
  if (selectedChart.value === "comparison") {
    return {
      type: "bar" as const,
      labels: [
        isZh.value ? "力倍率 F₂/F₁" : "Force Gain F₂/F₁",
        isZh.value ? "位移比 d₁/d₂" : "Stroke Ratio d₁/d₂",
        isZh.value ? "輸入功 W_in (÷100J)" : "W_in (÷100J)",
        isZh.value ? "輸出功 W_out (÷100J)" : "W_out (÷100J)",
      ],
      datasets: [
        {
          label: isZh.value ? "數值比較" : "Value",
          data: [
            Number(areaRatio.value.toFixed(2)),
            Number(areaRatio.value.toFixed(2)),
            Number((workIn.value / 100).toFixed(2)),
            Number((workOut.value / 100).toFixed(2)),
          ],
          backgroundColor: ["#34d399", "#38bdf8", "#fbbf24", "#fbbf24"],
        },
      ],
      xTitle: isZh.value ? "物理量" : "Quantity",
      yTitle: isZh.value ? "倍率 / 功" : "Ratio / Work",
    };
  }

  const recent = dataLogs.value.slice(-100);
  if (selectedChart.value === "displacement") {
    return {
      type: "line" as const,
      labels: recent.map((d) => d.time.toFixed(1)),
      datasets: [
        {
          label: "d₁ (m)",
          data: recent.map((d) => d.d1),
          borderColor: "#fbbf24",
          borderWidth: 2,
          pointRadius: 0,
        },
        {
          label: "d₂ (m)",
          data: recent.map((d) => d.d2),
          borderColor: "#34d399",
          borderWidth: 2,
          pointRadius: 0,
        },
      ],
      xTitle: isZh.value ? "時間 t (s)" : "Time t (s)",
      yTitle: isZh.value ? "位移 (m)" : "Displacement (m)",
    };
  }

  return {
    type: "line" as const,
    labels: recent.map((d) => d.time.toFixed(1)),
    datasets: [
      {
        label: isZh.value ? "均勻壓力 P (kPa)" : "Pressure P (kPa)",
        data: recent.map((d) => d.pressureKpa),
        borderColor: "#38bdf8",
        backgroundColor: "rgba(56,189,248,0.18)",
        fill: true,
        borderWidth: 2,
        pointRadius: 0,
      },
    ],
    xTitle: isZh.value ? "時間 t (s)" : "Time t (s)",
    yTitle: "P (kPa)",
  };
}

function recreateChart() {
  if (!chartCanvasRef.value) return;
  chartInstance?.destroy();
  const cfg = buildChartConfig();
  chartInstance = new Chart(chartCanvasRef.value, {
    type: cfg.type,
    data: { labels: cfg.labels, datasets: cfg.datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: { legend: { labels: { boxWidth: 12, font: { size: 10 } } } },
      scales: {
        x: { title: { display: true, text: cfg.xTitle, font: { size: 10 } } },
        y: { title: { display: true, text: cfg.yTitle, font: { size: 10 } }, beginAtZero: true },
      },
    },
  });
}

function updateChart() {
  if (!chartInstance) return;
  const cfg = buildChartConfig();
  if ((chartInstance.config as { type?: string }).type !== cfg.type) {
    recreateChart();
    return;
  }
  chartInstance.data.labels = cfg.labels;
  chartInstance.data.datasets = cfg.datasets as never;
  const scales = chartInstance.options.scales as Record<string, { title?: { text?: string } }>;
  if (scales?.x?.title) scales.x.title.text = cfg.xTitle;
  if (scales?.y?.title) scales.y.title.text = cfg.yTitle;
  chartInstance.update();
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportLogsToCSV() {
  const header = ["time_s", "mode", "area_ratio", "F1_N", "F2_N", "load_weight_N", "pressure_kPa", "d1_m", "d2_m", "W_in_J", "W_out_J"];
  const rows = dataLogs.value.map((d) => [
    d.time,
    d.mode,
    d.areaRatio,
    d.f1,
    d.f2,
    d.loadWeight,
    d.pressureKpa,
    d.d1,
    d.d2,
    d.workIn,
    d.workOut,
  ]);
  downloadCsv("pascal-hydraulic-press-simulation.csv", [header, ...rows]);
}

function exportChartCSV() {
  const cfg = buildChartConfig();
  const header = [cfg.xTitle, ...cfg.datasets.map((d) => d.label)];
  const rows = cfg.labels.map((lbl, idx) => [lbl, ...cfg.datasets.map((d) => d.data[idx] ?? "")]);
  downloadCsv(`pascal-hydraulic-${selectedChart.value}.csv`, [header, ...rows]);
}

// Sidebar resizing (Desktop only)
let isResizing = false;
function clampSidebarWidth(w: number) {
  const dynamicMax = Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH);
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, dynamicMax, w));
}

function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing = true;
  document.body.style.cursor = "col-resize";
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
  document.body.style.cursor = "";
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

function animate() {
  animFrameId = requestAnimationFrame(animate);
  stepSimulation();
  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

watch([radiusRatio, loadMassKg, fluidType], () => {
  rebuildHydraulicAssembly();
  updateChart();
});

watch(selectedChart, () => recreateChart());
watch(locale, () => updateChart());
watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    chartInstance?.resize();
    updateChart();
  }
});

onMounted(() => {
  initPhysics();
  initThree();
  recreateChart();
  window.addEventListener("resize", handleWindowResize);
  animate();
});

onBeforeUnmount(() => {
  if (animFrameId !== null) cancelAnimationFrame(animFrameId);
  stopResize();
  window.removeEventListener("resize", handleWindowResize);
  disposeAssembly();
  controls?.dispose();
  chartInstance?.destroy();
  renderer?.dispose();
});
</script>

<style scoped>
input[type="range"] {
  touch-action: pan-y;
}
</style>
