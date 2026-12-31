<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Supersonic Flight Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#071120]"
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
            <Icon name="lucide:plane" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudMach }}</span>
            <span
              class="font-semibold"
              :class="
                machNumber > 1.04
                  ? 'text-rose-300'
                  : machNumber >= 0.96
                    ? 'text-amber-300'
                    : 'text-sky-300'
              "
            >
              M {{ machNumber.toFixed(2) }} ({{ regimeLabel }})
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudAngle }}</span>
            <span class="text-amber-300 font-semibold">
              {{ machAngleDeg !== null ? `${machAngleDeg.toFixed(1)}°` : "—" }}
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">v<sub>s</sub></span>
            <span class="text-emerald-300 font-semibold">
              {{ (machNumber * soundSpeed).toFixed(0) }} m/s
            </span>
          </div>
          <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
            <div class="flex justify-between gap-4 text-slate-300">
              <span>{{ ui.hudDelay }}</span>
              <span class="text-cyan-200">
                {{ boomDelaySec !== null ? `${boomDelaySec.toFixed(2)} s` : "—" }}
              </span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>ΔP</span>
              <span :class="Math.abs(observerPressure) > 0.45 ? 'text-rose-300 font-bold' : 'text-slate-200'">
                {{ observerPressure >= 0 ? "+" : "" }}{{ observerPressure.toFixed(2) }} kPa
              </span>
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
              showMachCone
                ? 'btn-error border-error'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleConeTitle"
            @click="showMachCone = !showMachCone"
          >
            <Icon name="lucide:triangle" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.toggleCone }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showWavefronts
                ? 'btn-info border-info'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleWaveTitle"
            @click="showWavefronts = !showWavefronts"
          >
            <Icon name="lucide:radio" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.toggleWave }}</span>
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
          v-if="boomFlashTimer > 0"
          class="pointer-events-auto rounded-full bg-rose-500/85 text-white border border-rose-200/70 shadow-lg px-3.5 py-1 text-xs font-bold flex items-center gap-1.5 animate-pulse"
        >
          <Icon name="lucide:volume-2" class="h-3.5 w-3.5" />
          <span>{{ ui.boomHeard }}</span>
        </div>

        <div
          class="self-start sm:self-end sm:ml-auto rounded-lg bg-slate-900/75 text-slate-200 backdrop-blur px-2.5 py-1.5 border border-white/10 text-[10px] sm:text-[11px] flex flex-wrap items-center gap-x-3 gap-y-1"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-sky-400"></span>
            {{ ui.legendWave }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-rose-400"></span>
            {{ ui.legendCone }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-amber-400"></span>
            {{ ui.legendObserver }}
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
                  formula="M = \frac{v_s}{v}, \qquad \sin\theta = \frac{v}{v_s} = \frac{1}{M}"
                />
              </div>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="\Delta t_{\text{boom}} = \frac{h \sqrt{M^2 - 1}}{v_s} = \frac{h \cot\theta}{v_s}"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpEquationNote }}</p>
            </div>

            <div class="space-y-1.5">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:activity" class="h-4 w-4 text-secondary" />
                {{ ui.helpRegimesTitle }}
              </h4>
              <ul class="list-disc pl-5 space-y-1 text-base-content/85">
                <li><strong>M &lt; 1 ({{ ui.regimeSubsonic }}):</strong> {{ ui.helpSubDesc }}</li>
                <li><strong>M = 1 ({{ ui.regimeTransonic }}):</strong> {{ ui.helpTransDesc }}</li>
                <li><strong>M &gt; 1 ({{ ui.regimeSupersonic }}):</strong> {{ ui.helpSupDesc }}</li>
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
          <Icon name="lucide:plane" class="h-4 w-4 text-primary shrink-0" />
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
            <!-- Quick Mach Presets -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/80">{{ ui.presetLabel }}</div>
              <div class="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-7 lg:h-6 min-h-0 px-1.5 text-[11px]"
                  :class="Math.abs(machNumber - 0.65) < 0.03 ? 'btn-info' : 'btn-outline border-base-300'"
                  @click="setMachPreset(0.65)"
                >
                  {{ ui.presetSub }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-7 lg:h-6 min-h-0 px-1.5 text-[11px]"
                  :class="Math.abs(machNumber - 1.0) < 0.03 ? 'btn-warning' : 'btn-outline border-base-300'"
                  @click="setMachPreset(1.0)"
                >
                  M = 1.0
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-7 lg:h-6 min-h-0 px-1.5 text-[11px]"
                  :class="Math.abs(machNumber - 2.0) < 0.03 ? 'btn-error' : 'btn-outline border-base-300'"
                  @click="setMachPreset(2.0)"
                >
                  M = 2.0
                </button>
              </div>
            </div>

            <div class="divider my-0"></div>

            <!-- Sliders -->
            <div class="space-y-2.5 text-xs">
              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.machLabel }}</span>
                  <span class="font-mono text-primary font-semibold">M = {{ machNumber.toFixed(2) }}</span>
                </div>
                <input
                  v-model.number="machNumber"
                  type="range"
                  class="range range-primary range-sm lg:range-xs w-full"
                  min="0.5"
                  max="3.0"
                  step="0.05"
                />
              </div>

              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.altitudeLabel }}</span>
                  <span class="font-mono text-info font-semibold">{{ altitude.toFixed(1) }} (×100 m)</span>
                </div>
                <input
                  v-model.number="altitude"
                  type="range"
                  class="range range-info range-sm lg:range-xs w-full"
                  min="2.5"
                  max="9.0"
                  step="0.5"
                />
              </div>

              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.observerXLabel }}</span>
                  <span class="font-mono text-warning font-semibold">{{ observerX.toFixed(1) }}</span>
                </div>
                <input
                  v-model.number="observerX"
                  type="range"
                  class="range range-warning range-sm lg:range-xs w-full"
                  min="-8"
                  max="12"
                  step="0.5"
                />
              </div>

              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.soundSpeedLabel }}</span>
                  <span class="font-mono text-emerald-500 font-semibold">{{ soundSpeed }} m/s</span>
                </div>
                <input
                  v-model.number="soundSpeed"
                  type="range"
                  class="range range-success range-sm lg:range-xs w-full"
                  min="300"
                  max="380"
                  step="5"
                />
              </div>
            </div>

            <div class="divider my-0"></div>

            <!-- Visibility Toggles -->
            <div class="space-y-1.5 text-xs">
              <label class="flex items-center justify-between cursor-pointer">
                <span>{{ ui.showWaveOption }}</span>
                <input v-model="showWavefronts" type="checkbox" class="toggle toggle-info toggle-sm lg:toggle-xs" />
              </label>
              <label class="flex items-center justify-between cursor-pointer">
                <span>{{ ui.showConeOption }}</span>
                <input v-model="showMachCone" type="checkbox" class="toggle toggle-error toggle-sm lg:toggle-xs" />
              </label>
              <label class="flex items-center justify-between cursor-pointer">
                <span>{{ ui.showObserverOption }}</span>
                <input v-model="showObserver" type="checkbox" class="toggle toggle-warning toggle-sm lg:toggle-xs" />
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
            <Icon name="lucide:line-chart" class="h-4 w-4 text-secondary" />
            {{ ui.chartPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <select
              v-model="selectedChart"
              class="select select-bordered select-sm lg:select-xs w-full"
            >
              <option value="pressurePulse">{{ ui.chartPressure }}</option>
              <option value="machAngle">{{ ui.chartAngle }}</option>
              <option value="boomDelay">{{ ui.chartDelay }}</option>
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
                <div class="text-base-content/60">{{ ui.hudMach }}</div>
                <div class="font-mono font-semibold text-primary">M {{ machNumber.toFixed(2) }}</div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-base-content/60">{{ ui.dataSourceSpeed }}</div>
                <div class="font-mono font-semibold">{{ (machNumber * soundSpeed).toFixed(0) }} m/s</div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-base-content/60">{{ ui.hudAngle }}</div>
                <div class="font-mono font-semibold text-amber-500">
                  {{ machAngleDeg !== null ? `${machAngleDeg.toFixed(1)}°` : "—" }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-base-content/60">{{ ui.dataBoomDelay }}</div>
                <div class="font-mono font-semibold text-cyan-500">
                  {{ boomDelaySec !== null ? `${boomDelaySec.toFixed(2)} s` : "—" }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-base-content/60">{{ ui.dataPressure }}</div>
                <div class="font-mono font-semibold text-rose-500">
                  {{ observerPressure >= 0 ? "+" : "" }}{{ observerPressure.toFixed(2) }} kPa
                </div>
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
type ChartMode = "pressurePulse" | "machAngle" | "boomDelay";

interface WavefrontItem {
  mesh: THREE.Mesh;
  emitX: number;
  emitY: number;
  emitTime: number;
}

interface SimLogEntry {
  time: number;
  mach: number;
  aircraftX: number;
  altitude: number;
  machAngleDeg: number | null;
  boomDelaySec: number | null;
  pressureKpa: number;
}

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const FIXED_DT = 1 / 60;
const WORLD_SOUND_SPEED = 4.2; // Visual units per second
const START_X = -15;
const END_X = 22;
const WAVE_EMIT_INTERVAL = 0.28;
const MAX_WAVEFRONTS = 24;

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        title: "音爆與馬赫錐",
        hudTitle: "超音速飛行監測",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        hudMach: "馬赫數",
        hudAngle: "馬赫半角 θ",
        hudDelay: "音爆延遲 Δt",
        toggleCone: "馬赫錐",
        toggleConeTitle: "顯示／隱藏馬赫錐包絡面",
        toggleWave: "球面波",
        toggleWaveTitle: "顯示／隱藏球面聲波前",
        resetCameraTitle: "重設相機視角",
        helpTitle: "物理原理說明",
        dragResizeTitle: "拖曳調整側欄寬度",
        legendWave: "球面聲波前",
        legendCone: "馬赫錐衝擊面",
        legendObserver: "地面觀察者",
        boomHeard: "音爆抵達觀察者！",
        presetLabel: "飛行速度預設",
        presetSub: "次音速",
        machLabel: "馬赫數 M = vₛ / v",
        altitudeLabel: "飛行高度 h",
        observerXLabel: "觀察者水平位置 xₒ",
        soundSpeedLabel: "空氣聲速 v",
        showWaveOption: "顯示球面聲波前",
        showConeOption: "顯示馬赫錐包絡面",
        showObserverOption: "顯示地面觀察者標記",
        restart: "開始 / 重置",
        pause: "暫停",
        resume: "繼續",
        chartPressure: "觀察者壓力脈衝 ΔP(t)",
        chartAngle: "馬赫半角 θ vs 馬赫數 M",
        chartDelay: "音爆延遲 Δt vs 高度 h",
        exportChartCsv: "匯出圖表 CSV",
        exportSimCsv: "匯出模擬數據 CSV",
        dataTime: "模擬時間",
        dataSourceSpeed: "飛行速率 vₛ",
        dataBoomDelay: "音爆延遲 Δt",
        dataPressure: "瞬時壓差 ΔP",
        dataSamples: "記錄筆數",
        close: "關閉",
        regimeSubsonic: "次音速",
        regimeTransonic: "音障臨界",
        regimeSupersonic: "超音速",
        helpModalTitle: "音爆與馬赫錐：超音速都卜勒效應",
        helpIntro:
          "當飛行器速率達到或超過聲速（M ≥ 1）時，前方不斷釋放的球面聲波會彼此重疊相切，在機體側後方堆疊成高壓錐面衝擊波（馬赫錐）。當馬赫錐掃過地面時，觀察者便會聽到尖銳的「N 波」音爆。",
        helpEquationsTitle: "核心公式",
        helpEquationNote:
          "馬赫數越大，馬赫半角 θ 越尖銳（錐體越窄），且飛行器飛過頭頂後，地面觀察者須等待 Δt 才會聽到音爆。",
        helpRegimesTitle: "三種流態特徵",
        helpSubDesc: "聲波跑得比飛行器快，各球面波互不交疊，只產生頻率偏移的都卜勒效應。",
        helpTransDesc: "波前在機鼻前方高度堆疊壓縮，形成垂直機頭的強烈「音障」壓力盤。",
        helpSupDesc: "飛行器超越所有先前的聲波，所有波前的公切面構成半頂角 sinθ = 1/M 的 3D 馬赫錐。",
        helpControlsTitle: "操作提示",
        helpControlsDesc:
          "拖曳滑鼠／手指旋轉 3D 空域、滾輪縮放。調整馬赫數、高度或觀察者位置，觀察馬赫錐角度變化與音爆抵達時間差。",
        chartXTime: "時間 t (s)",
        chartYPress: "壓力脈衝 ΔP (kPa)",
        chartXMach: "馬赫數 M",
        chartYAngle: "馬赫半角 θ (°)",
        chartXAlt: "高度 h (m)",
        chartYDelay: "抵達延遲 Δt (s)",
      }
    : {
        title: "Mach Cone & Sonic Boom",
        hudTitle: "Supersonic Flight",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        hudMach: "Mach",
        hudAngle: "Mach Angle θ",
        hudDelay: "Boom Delay Δt",
        toggleCone: "Cone",
        toggleConeTitle: "Toggle Mach cone envelope",
        toggleWave: "Waves",
        toggleWaveTitle: "Toggle spherical wavefronts",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Physics explanation",
        dragResizeTitle: "Drag to resize sidebar",
        legendWave: "Wavefronts",
        legendCone: "Mach Cone Shock",
        legendObserver: "Ground Observer",
        boomHeard: "SONIC BOOM REACHED OBSERVER!",
        presetLabel: "Speed Regime Presets",
        presetSub: "Subsonic",
        machLabel: "Mach Number M = vₛ / v",
        altitudeLabel: "Flight Altitude h",
        observerXLabel: "Observer Position xₒ",
        soundSpeedLabel: "Sound Speed v",
        showWaveOption: "Show Spherical Wavefronts",
        showConeOption: "Show Mach Cone Envelope",
        showObserverOption: "Show Ground Observer Marker",
        restart: "Start / Restart",
        pause: "Pause",
        resume: "Resume",
        chartPressure: "Observer Pressure ΔP(t)",
        chartAngle: "Mach Angle θ vs Mach M",
        chartDelay: "Boom Delay Δt vs Altitude h",
        exportChartCsv: "Export Chart CSV",
        exportSimCsv: "Export Simulation CSV",
        dataTime: "Simulation Time",
        dataSourceSpeed: "Source Speed vₛ",
        dataBoomDelay: "Boom Delay Δt",
        dataPressure: "Pressure ΔP",
        dataSamples: "Logged Samples",
        close: "Close",
        regimeSubsonic: "Subsonic",
        regimeTransonic: "Transonic",
        regimeSupersonic: "Supersonic",
        helpModalTitle: "Sonic Boom & Mach Cone Physics",
        helpIntro:
          "When a source moves at or above the speed of sound (M ≥ 1), expanding spherical sound waves pile up constructively along a conical shock envelope known as the Mach cone. As this cone sweeps across the ground, an observer hears an intense N-wave sonic boom.",
        helpEquationsTitle: "Core Equations",
        helpEquationNote:
          "Higher Mach numbers produce narrower shock cones (smaller θ). After the aircraft passes directly overhead, the boom arrives after a delay Δt.",
        helpRegimesTitle: "Flight Regimes",
        helpSubDesc: "Wavefronts outrun the aircraft and remain separated, producing standard Doppler shifts.",
        helpTransDesc: "Pressure waves stack directly ahead of the nose, forming the sound barrier shock disc.",
        helpSupDesc: "The aircraft outruns previous waves, forming a 3D tangent cone with half-angle sinθ = 1/M.",
        helpControlsTitle: "Interaction Tips",
        helpControlsDesc:
          "Drag to orbit the 3D airspace and scroll/pinch to zoom. Adjust Mach number, altitude, and observer location to inspect cone geometry and boom timing.",
        chartXTime: "Time t (s)",
        chartYPress: "Pressure ΔP (kPa)",
        chartXMach: "Mach Number M",
        chartYAngle: "Mach Angle θ (°)",
        chartXAlt: "Altitude h (m)",
        chartYDelay: "Boom Delay Δt (s)",
      },
);

useHead(
  computed(() => ({
    title: `${ui.value.title} | PhySim`,
  })),
);

// Reactive parameters
const sidebarWidth = ref(350);
const activeMobileTab = ref<MobilePanelTab>("control");
const showHelpModal = ref(false);
const isPaused = ref(false);

const machNumber = ref(2.0);
const altitude = ref(5.0);
const observerX = ref(4.0);
const soundSpeed = ref(340);

const showWavefronts = ref(true);
const showMachCone = ref(true);
const showObserver = ref(true);
const selectedChart = ref<ChartMode>("pressurePulse");

const simTime = ref(0);
const aircraftX = ref(START_X);
const observerPressure = ref(0);
const boomFlashTimer = ref(0);
const dataLogs = ref<SimLogEntry[]>([]);

let frameCounter = 0;
let lastEmitTime = -10;
let pressureHistory: { t: number; p: number }[] = [];

// Derived physics values
const regimeLabel = computed(() => {
  if (machNumber.value > 1.04) return ui.value.regimeSupersonic;
  if (machNumber.value >= 0.96) return ui.value.regimeTransonic;
  return ui.value.regimeSubsonic;
});

const machAngleDeg = computed(() => {
  if (machNumber.value < 1) return null;
  return (Math.asin(1 / machNumber.value) * 180) / Math.PI;
});

const boomDelaySec = computed(() => {
  if (machNumber.value <= 1) return null;
  const hMeters = altitude.value * 100;
  const vs = machNumber.value * soundSpeed.value;
  return (hMeters * Math.sqrt(machNumber.value * machNumber.value - 1)) / vs;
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
let jetBody: CANNON.Body | null = null;

let jetGroup: THREE.Group | null = null;
let afterburnerMesh: THREE.Mesh | null = null;
let machConeMesh: THREE.Mesh | null = null;
let barrierDiscMesh: THREE.Mesh | null = null;
let groundHyperbolaLine: THREE.Line | null = null;
let observerGroup: THREE.Group | null = null;
let observerShockRing: THREE.Mesh | null = null;
let angleArcLine: THREE.Line | null = null;
let wavefronts: WavefrontItem[] = [];
let sharedSphereGeo: THREE.SphereGeometry | null = null;
let chartInstance: Chart | null = null;

function setMachPreset(m: number) {
  machNumber.value = m;
  resetSimulation();
}

function togglePause() {
  isPaused.value = !isPaused.value;
  if (isPaused.value) updateChart();
}

// Build crisp procedural supersonic delta-wing jet pointing along +X
function createJetMesh(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.28 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.4 });
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    metalness: 0.2,
    roughness: 0.08,
    transparent: true,
    opacity: 0.78,
  });

  // Fuselage
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 2.5, 16), bodyMat);
  fuselage.rotation.z = Math.PI / 2;
  g.add(fuselage);

  // Sharp nose cone
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.35, 16), darkMat);
  nose.rotation.z = -Math.PI / 2;
  nose.position.x = 1.92;
  g.add(nose);

  // Canopy
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), canopyMat);
  canopy.scale.set(2.3, 0.7, 0.8);
  canopy.position.set(0.65, 0.22, 0);
  g.add(canopy);

  // Swept delta wings
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.85, 0);
  wingShape.lineTo(-1.15, 1.55);
  wingShape.lineTo(-1.25, 0.2);
  wingShape.lineTo(-1.15, -1.55);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.06, bevelEnabled: false });
  wingGeo.rotateX(Math.PI / 2);
  const wings = new THREE.Mesh(wingGeo, bodyMat);
  wings.position.y = 0.03;
  g.add(wings);

  // Twin vertical stabilizers
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(-0.75, 0);
  finShape.lineTo(-0.95, 0.78);
  finShape.lineTo(-0.4, 0.72);
  finShape.closePath();
  const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.04, bevelEnabled: false });
  const finL = new THREE.Mesh(finGeo, darkMat);
  finL.position.set(-0.35, 0.12, 0.22);
  finL.rotation.x = 0.15;
  const finR = new THREE.Mesh(finGeo, darkMat);
  finR.position.set(-0.35, 0.12, -0.26);
  finR.rotation.x = -0.15;
  g.add(finL, finR);

  // Afterburner glow cone
  const burnerGeo = new THREE.ConeGeometry(0.19, 1.15, 14);
  const burnerMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.85,
  });
  afterburnerMesh = new THREE.Mesh(burnerGeo, burnerMat);
  afterburnerMesh.rotation.z = Math.PI / 2;
  afterburnerMesh.position.x = -1.82;
  g.add(afterburnerMesh);

  return g;
}

function updateMachConeGeometry() {
  if (!machConeMesh || !barrierDiscMesh || !groundHyperbolaLine || !angleArcLine) return;
  const M = machNumber.value;
  const x = aircraftX.value;
  const y = altitude.value;

  // Transonic condensation vapor disc near M = 1
  barrierDiscMesh.visible = showMachCone.value && M >= 0.94 && M <= 1.08;
  barrierDiscMesh.position.set(x + 1.0, y, 0);
  barrierDiscMesh.rotation.y = Math.PI / 2;

  if (M <= 1.01 || !showMachCone.value) {
    machConeMesh.visible = false;
    groundHyperbolaLine.visible = false;
    angleArcLine.visible = false;
    return;
  }

  const sinTheta = 1 / M;
  const theta = Math.asin(sinTheta);
  const coneLen = 28;
  const coneRadius = coneLen * Math.tan(theta);

  machConeMesh.visible = true;
  machConeMesh.geometry.dispose();
  // Cone tip at origin, opening along -X
  const geo = new THREE.ConeGeometry(coneRadius, coneLen, 48, 1, true);
  geo.translate(0, -coneLen / 2, 0);
  geo.rotateZ(-Math.PI / 2);
  machConeMesh.geometry = geo;
  machConeMesh.position.set(x + 2.55, y, 0);

  // Mach angle arc indicator
  angleArcLine.visible = true;
  const arcR = 4.2;
  const arcPts: THREE.Vector3[] = [];
  const tipX = x + 2.55;
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * theta;
    arcPts.push(new THREE.Vector3(tipX - arcR * Math.cos(a), y - arcR * Math.sin(a), 0));
  }
  angleArcLine.geometry.dispose();
  angleArcLine.geometry = new THREE.BufferGeometry().setFromPoints(arcPts);

  // Ground intersection hyperbola: (tipX - gx)^2 / (y^2 * cot^2(theta)) - z^2 / y^2 = 1
  const cotTheta = Math.sqrt(M * M - 1);
  const gPts: THREE.Vector3[] = [];
  for (let i = -24; i <= 24; i++) {
    const z = (i / 24) * 18;
    const dx = cotTheta * Math.sqrt(y * y + z * z);
    const gx = tipX - dx;
    gPts.push(new THREE.Vector3(gx, 0.06, z));
  }
  groundHyperbolaLine.visible = true;
  groundHyperbolaLine.geometry.dispose();
  groundHyperbolaLine.geometry = new THREE.BufferGeometry().setFromPoints(gPts);
}

function emitWavefront() {
  if (!scene || !sharedSphereGeo) return;
  const mat = new THREE.MeshBasicMaterial({
    color: machNumber.value >= 1 ? 0xfb7185 : 0x38bdf8,
    wireframe: true,
    transparent: true,
    opacity: 0.32,
  });
  const mesh = new THREE.Mesh(sharedSphereGeo, mat);
  mesh.position.set(aircraftX.value + 0.2, altitude.value, 0);
  mesh.scale.setScalar(0.05);
  mesh.visible = showWavefronts.value;
  scene.add(mesh);

  wavefronts.push({
    mesh,
    emitX: aircraftX.value + 0.2,
    emitY: altitude.value,
    emitTime: simTime.value,
  });

  if (wavefronts.length > MAX_WAVEFRONTS) {
    const old = wavefronts.shift();
    if (old) {
      scene.remove(old.mesh);
      (old.mesh.material as THREE.Material).dispose();
    }
  }
}

function clearWavefronts() {
  if (!scene) return;
  wavefronts.forEach((w) => {
    scene!.remove(w.mesh);
    (w.mesh.material as THREE.Material).dispose();
  });
  wavefronts = [];
  lastEmitTime = -10;
}

function computeObserverPressure(): number {
  const M = machNumber.value;
  const tipX = aircraftX.value + 2.55;
  const ox = observerX.value;
  const h = altitude.value;

  if (M > 1.02) {
    const cotTheta = Math.sqrt(M * M - 1);
    const coneGroundX = tipX - h * cotTheta;
    const dist = ox - coneGroundX;
    // Crisp N-wave sonic boom profile as the shock cone sweeps across the observer
    if (Math.abs(dist) < 1.35) {
      const u = dist / 1.35; // -1 to +1
      return Number((-u * 1.45 * Math.min(1.8, 0.7 + M * 0.35)).toFixed(3));
    }
    return Number((0.04 * Math.sin(simTime.value * 8)).toFixed(3));
  }

  // Subsonic / Transonic Doppler pulse signal
  const dx = ox - tipX;
  const r = Math.hypot(dx, h);
  const amp = M >= 0.94 ? 1.15 / (1 + r * 0.14) : 0.48 / (1 + r * 0.16);
  const dopplerFactor = Math.max(0.4, 1 / Math.max(0.2, 1 - M * (dx / Math.max(0.1, r))));
  return Number((amp * Math.sin(simTime.value * 4.5 * Math.min(3.2, dopplerFactor))).toFixed(3));
}

function initPhysics() {
  world = new CANNON.World({ gravity: new CANNON.Vec3(0, 0, 0) });
  jetBody = new CANNON.Body({
    mass: 1,
    position: new CANNON.Vec3(START_X, altitude.value, 0),
    velocity: new CANNON.Vec3(machNumber.value * WORLD_SOUND_SPEED, 0, 0),
  });
  world.addBody(jetBody);
}

function initOrbitControls() {
  if (!camera || !renderer) return;
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 8;
  controls.maxDistance = 58;
  controls.target.set(0, 3.0, 0);
  controls.update();
}

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x071120);
  scene.fog = new THREE.FogExp2(0x071120, 0.012);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 180);

  renderer = new THREE.WebGLRenderer({ canvas: canvasRef.value, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 1.0));
  const sun = new THREE.DirectionalLight(0xffffff, 1.35);
  sun.position.set(16, 24, 18);
  scene.add(sun);

  // Ground plane & grid
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 60),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.92, metalness: 0.05 }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const grid = new THREE.GridHelper(64, 32, 0x334155, 0x1e293b);
  grid.position.y = 0.02;
  scene.add(grid);

  // Subtle flight path guide line
  const pathMat = new THREE.LineDashedMaterial({ color: 0x475569, dashSize: 0.6, gapSize: 0.4 });
  const pathGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-25, altitude.value, 0),
    new THREE.Vector3(25, altitude.value, 0),
  ]);
  const pathLine = new THREE.Line(pathGeo, pathMat);
  pathLine.computeLineDistances();
  scene.add(pathLine);

  // Shared sphere geometry for wavefronts
  sharedSphereGeo = new THREE.SphereGeometry(1, 18, 12);

  // Jet
  jetGroup = createJetMesh();
  jetGroup.position.set(START_X, altitude.value, 0);
  scene.add(jetGroup);

  // Mach cone envelope
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  machConeMesh = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 32, 1, true), coneMat);
  scene.add(machConeMesh);

  // Transonic condensation disc
  const discGeo = new THREE.CylinderGeometry(3.2, 3.2, 0.08, 32);
  const discMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  barrierDiscMesh = new THREE.Mesh(discGeo, discMat);
  barrierDiscMesh.rotation.z = Math.PI / 2;
  barrierDiscMesh.visible = false;
  scene.add(barrierDiscMesh);

  // Ground intersection hyperbola
  groundHyperbolaLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0xfb7185, linewidth: 2 }),
  );
  scene.add(groundHyperbolaLine);

  // Mach angle arc
  angleArcLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0xfbbf24 }),
  );
  scene.add(angleArcLine);

  // Ground observer marker
  observerGroup = new THREE.Group();
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.16, 1.0, 12),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b }),
  );
  mast.position.y = 0.5;
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.8 }),
  );
  beacon.position.y = 1.1;
  observerShockRing = new THREE.Mesh(
    new THREE.RingGeometry(0.6, 0.85, 32),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide, transparent: true, opacity: 0 }),
  );
  observerShockRing.rotation.x = -Math.PI / 2;
  observerShockRing.position.y = 0.08;
  observerGroup.add(mast, beacon, observerShockRing);
  observerGroup.position.set(observerX.value, 0, 0);
  scene.add(observerGroup);

  initOrbitControls();
  resetCameraView();
  updateMachConeGeometry();
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale = aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const baseZ = 24;
  const finalZ = Math.min(controls.maxDistance * 0.9, baseZ * aspectScale);
  camera.position.set(-4, 12.5, finalZ);
  controls.target.set(0, 3.2, 0);
  controls.update();
}

function stepSimulation() {
  if (isPaused.value) return;

  simTime.value += FIXED_DT;

  if (world && jetBody) {
    jetBody.velocity.set(machNumber.value * WORLD_SOUND_SPEED, 0, 0);
    jetBody.position.y = altitude.value;
    world.step(FIXED_DT);
    aircraftX.value = jetBody.position.x;

    if (aircraftX.value > END_X) {
      jetBody.position.x = START_X;
      aircraftX.value = START_X;
      clearWavefronts();
    }
  }

  if (jetGroup) {
    jetGroup.position.set(aircraftX.value, altitude.value, 0);
  }

  if (afterburnerMesh) {
    const pulse = 0.85 + 0.28 * Math.sin(simTime.value * 40);
    const scaleLen = machNumber.value >= 1 ? 1.45 * pulse : 0.75 * pulse;
    afterburnerMesh.scale.set(1, scaleLen, 1);
  }

  if (simTime.value - lastEmitTime >= WAVE_EMIT_INTERVAL) {
    emitWavefront();
    lastEmitTime = simTime.value;
  }

  // Expand spherical wavefronts
  wavefronts.forEach((w) => {
    const age = simTime.value - w.emitTime;
    const radius = Math.max(0.05, age * WORLD_SOUND_SPEED);
    w.mesh.scale.setScalar(radius);
    w.mesh.visible = showWavefronts.value;
    const mat = w.mesh.material as THREE.MeshBasicMaterial;
    mat.opacity = Math.max(0, 0.34 - age * 0.065);
    mat.color.setHex(machNumber.value >= 1 ? 0xfb7185 : 0x38bdf8);
  });

  if (observerGroup) {
    observerGroup.visible = showObserver.value;
    observerGroup.position.set(observerX.value, 0, 0);
  }

  const p = computeObserverPressure();
  observerPressure.value = p;
  if (Math.abs(p) > 0.85 && machNumber.value > 1.02) {
    boomFlashTimer.value = 1.2;
  } else if (boomFlashTimer.value > 0) {
    boomFlashTimer.value = Math.max(0, boomFlashTimer.value - FIXED_DT);
  }

  if (observerShockRing) {
    const ringMat = observerShockRing.material as THREE.MeshBasicMaterial;
    if (boomFlashTimer.value > 0) {
      const progress = 1 - boomFlashTimer.value / 1.2;
      observerShockRing.scale.setScalar(1 + progress * 6.5);
      ringMat.opacity = (1 - progress) * 0.85;
    } else {
      ringMat.opacity = 0;
    }
  }

  updateMachConeGeometry();

  // Pressure history buffer
  pressureHistory.push({ t: simTime.value, p });
  if (pressureHistory.length > 140) pressureHistory.shift();

  logFrame();
  frameCounter++;
  if (frameCounter % 4 === 0) {
    updateChart();
  }
}

function logFrame() {
  if (dataLogs.value.length > 600) dataLogs.value.shift();
  dataLogs.value.push({
    time: Number(simTime.value.toFixed(3)),
    mach: machNumber.value,
    aircraftX: Number(aircraftX.value.toFixed(2)),
    altitude: altitude.value,
    machAngleDeg: machAngleDeg.value,
    boomDelaySec: boomDelaySec.value,
    pressureKpa: observerPressure.value,
  });
}

function clearLogs() {
  dataLogs.value = [];
  pressureHistory = [];
}

function resetSimulation() {
  simTime.value = 0;
  frameCounter = 0;
  boomFlashTimer.value = 0;
  observerPressure.value = 0;
  aircraftX.value = START_X;
  if (jetBody) {
    jetBody.position.set(START_X, altitude.value, 0);
    jetBody.velocity.set(machNumber.value * WORLD_SOUND_SPEED, 0, 0);
  }
  clearWavefronts();
  clearLogs();
  updateMachConeGeometry();
  updateChart();
}

function buildChartConfig() {
  if (selectedChart.value === "pressurePulse") {
    return {
      labels: pressureHistory.map((pt) => pt.t.toFixed(1)),
      datasets: [
        {
          label: isZh.value ? "觀察者壓力脈衝 ΔP(t)" : "Pressure Signal ΔP(t)",
          data: pressureHistory.map((pt) => pt.p),
          borderColor: "#fb7185",
          backgroundColor: "rgba(251,113,133,0.18)",
          fill: true,
          tension: 0.15,
          pointRadius: 0,
          borderWidth: 2,
        },
      ],
      xTitle: ui.value.chartXTime,
      yTitle: ui.value.chartYPress,
    };
  }

  if (selectedChart.value === "machAngle") {
    const xs: string[] = [];
    const ys: number[] = [];
    const curPts: (number | null)[] = [];
    for (let m = 1.0; m <= 3.0 + 1e-6; m += 0.1) {
      xs.push(m.toFixed(1));
      const ang = (Math.asin(1 / m) * 180) / Math.PI;
      ys.push(Number(ang.toFixed(1)));
      curPts.push(machNumber.value >= 1 && Math.abs(m - machNumber.value) < 0.055 ? Number(ang.toFixed(1)) : null);
    }
    return {
      labels: xs,
      datasets: [
        {
          label: "θ = arcsin(1/M)",
          data: ys,
          borderColor: "#38bdf8",
          tension: 0.25,
          pointRadius: 0,
          borderWidth: 2,
        },
        {
          label: isZh.value ? "目前馬赫數" : "Current Mach",
          data: curPts,
          borderColor: "#f59e0b",
          backgroundColor: "#f59e0b",
          pointRadius: 6,
          showLine: false,
        },
      ],
      xTitle: ui.value.chartXMach,
      yTitle: ui.value.chartYAngle,
    };
  }

  // boomDelay vs altitude
  const xs: string[] = [];
  const ys: number[] = [];
  const curPts: (number | null)[] = [];
  const M = Math.max(1.05, machNumber.value);
  const vs = M * soundSpeed.value;
  for (let h = 2.5; h <= 9.0 + 1e-6; h += 0.5) {
    const hm = h * 100;
    xs.push(`${hm}`);
    const dt = (hm * Math.sqrt(M * M - 1)) / vs;
    ys.push(Number(dt.toFixed(2)));
    curPts.push(Math.abs(h - altitude.value) < 0.26 ? Number(dt.toFixed(2)) : null);
  }
  return {
    labels: xs,
    datasets: [
      {
        label: isZh.value ? `延遲 Δt(h) @ M=${M.toFixed(2)}` : `Delay Δt(h) @ M=${M.toFixed(2)}`,
        data: ys,
        borderColor: "#10b981",
        backgroundColor: "rgba(16,185,129,0.18)",
        fill: true,
        pointRadius: 2,
        borderWidth: 2,
      },
      {
        label: isZh.value ? "目前高度" : "Current Alt",
        data: curPts,
        borderColor: "#f59e0b",
        backgroundColor: "#f59e0b",
        pointRadius: 6,
        showLine: false,
      },
    ],
    xTitle: ui.value.chartXAlt,
    yTitle: ui.value.chartYDelay,
  };
}

function initChart() {
  if (!chartCanvasRef.value) return;
  const cfg = buildChartConfig();
  chartInstance = new Chart(chartCanvasRef.value, {
    type: "line",
    data: { labels: cfg.labels, datasets: cfg.datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: { legend: { labels: { boxWidth: 12, font: { size: 10 } } } },
      scales: {
        x: { title: { display: true, text: cfg.xTitle, font: { size: 10 } } },
        y: { title: { display: true, text: cfg.yTitle, font: { size: 10 } } },
      },
    },
  });
}

function updateChart() {
  if (!chartInstance) return;
  const cfg = buildChartConfig();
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
  const header = ["time_s", "mach", "aircraft_x", "altitude_100m", "mach_angle_deg", "boom_delay_s", "pressure_kpa"];
  const rows = dataLogs.value.map((d) => [
    d.time,
    d.mach.toFixed(2),
    d.aircraftX,
    d.altitude,
    d.machAngleDeg !== null ? d.machAngleDeg.toFixed(2) : "",
    d.boomDelaySec !== null ? d.boomDelaySec.toFixed(3) : "",
    d.pressureKpa.toFixed(3),
  ]);
  downloadCsv("mach-cone-sonic-boom-simulation.csv", [header, ...rows]);
}

function exportChartCSV() {
  const cfg = buildChartConfig();
  const header = [cfg.xTitle, ...cfg.datasets.map((d) => d.label)];
  const rows = cfg.labels.map((lbl, idx) => [lbl, ...cfg.datasets.map((d) => d.data[idx] ?? "")]);
  downloadCsv(`mach-cone-${selectedChart.value}.csv`, [header, ...rows]);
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

watch([machNumber, altitude, showMachCone], () => {
  updateMachConeGeometry();
  updateChart();
});

watch(selectedChart, () => updateChart());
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
  initChart();
  window.addEventListener("resize", handleWindowResize);
  animate();
});

onBeforeUnmount(() => {
  if (animFrameId !== null) cancelAnimationFrame(animFrameId);
  stopResize();
  window.removeEventListener("resize", handleWindowResize);
  clearWavefronts();
  sharedSphereGeo?.dispose();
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
