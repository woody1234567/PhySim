<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Heat Engine Cylinder & Piston Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[290px] max-h-[450px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#0c1424]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
      ></canvas>

      <!-- SSR / Asset Loading Overlay -->
      <div
        v-if="!isClient || isLoadingAssets"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#0c1424]/90 text-slate-200 backdrop-blur-sm"
      >
        <span class="loading loading-spinner loading-md text-rose-400 mr-2"></span>
        <span class="text-xs sm:text-sm">{{ !isClient ? ui.loadingEnv : ui.loadingAssets }}</span>
      </div>

      <!-- Unified Top Overlay Bar: Compact Thermodynamic HUD + Quick Actions -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD -->
        <div
          class="rounded-xl bg-slate-900/84 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[252px]"
        >
          <div
            class="font-bold text-rose-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon name="lucide:gauge" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4 items-center">
            <span class="text-slate-300">{{ ui.hudStroke }}</span>
            <span
              class="font-bold px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] whitespace-nowrap"
              :class="strokeBadge.className"
            >
              {{ strokeBadge.label }}
            </span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4 text-amber-300">
            <span>P / V</span>
            <span class="font-bold">{{ currentP.toFixed(1) }} kPa · {{ currentV.toFixed(2) }} L</span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4 text-orange-300">
            <span>T {{ ui.hudGas }}</span>
            <span class="font-bold">{{ currentT.toFixed(0) }} K</span>
          </div>

          <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
            <div class="flex justify-between gap-4 text-emerald-300">
              <span>{{ isReverse ? 'COP' : 'η' }} ({{ ui.hudActual }})</span>
              <span class="font-bold">
                {{ isReverse ? actualCOP.toFixed(2) : `${(actualEfficiency * 100).toFixed(1)}%` }}
              </span>
            </div>
            <div class="flex justify-between gap-4 text-sky-300">
              <span>{{ isReverse ? 'COP_C' : 'η_Carnot' }}</span>
              <span>
                {{ isReverse ? carnotCOP.toFixed(2) : `${(carnotEfficiency * 100).toFixed(1)}%` }}
              </span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>W_net / cycle</span>
              <span>{{ (cycleWorkJ / 1000).toFixed(2) }} kJ</span>
            </div>
          </div>
        </div>

        <!-- Quick Action Pills -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[38%] sm:max-w-none"
        >
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              isPaused
                ? 'btn-warning border-warning'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="isPaused ? ui.resume : ui.pause"
            @click="togglePause"
          >
            <Icon
              :name="isPaused ? 'lucide:play' : 'lucide:pause'"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
            <span class="hidden sm:inline">{{ isPaused ? ui.resumeShort : ui.pauseShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border bg-sky-600/90 text-white border-sky-400/50 hover:bg-sky-500"
            :title="ui.stepStrokeTitle"
            @click="stepOneStroke"
          >
            <Icon name="lucide:step-forward" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.stepStrokeShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/78 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.resetCameraTitle"
            @click="resetCameraView"
          >
            <Icon name="lucide:camera" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/78 text-sky-300 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.helpTitle"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:help-circle" class="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
      </div>

      <!-- Unified Bottom Overlay Bar: Reservoir Status + Temperature Color Legend -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <div class="flex flex-col gap-1 max-w-full sm:max-w-md">
          <div
            v-if="assetFallbackNotice"
            class="pointer-events-auto flex items-center gap-1.5 rounded-xl bg-slate-900/85 text-amber-200 backdrop-blur-sm px-2.5 py-1 text-[10px] sm:text-xs border border-amber-400/30 shadow"
          >
            <Icon name="lucide:info" class="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span>{{ assetFallbackNotice }}</span>
          </div>

          <div
            class="flex items-center gap-1.5 rounded-xl backdrop-blur-sm px-2.5 py-1.5 text-[10px] sm:text-xs font-mono border shadow-lg"
            :class="reservoirBanner.className"
          >
            <Icon :name="reservoirBanner.icon" class="h-3.5 w-3.5 shrink-0" />
            <span>{{ reservoirBanner.text }}</span>
          </div>
        </div>

        <!-- Gas Temperature Legend -->
        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] font-mono shadow border border-white/10"
        >
          <div class="flex items-center justify-between gap-3 mb-1 text-slate-300">
            <span>{{ ui.legendTemp }}</span>
            <span>{{ tempCold }} K → {{ tempHot }} K</span>
          </div>
          <div
            class="h-1.5 sm:h-2 w-32 sm:w-40 rounded-full"
            style="
              background: linear-gradient(
                90deg,
                #38bdf8 0%,
                #34d399 42%,
                #fbbf24 72%,
                #ef4444 100%
              );
            "
          ></div>
          <div class="flex justify-between text-[9px] text-slate-400 mt-0.5">
            <span>T_C</span>
            <span>{{ currentT.toFixed(0) }} K</span>
            <span>T_H</span>
          </div>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog class="modal" :class="{ 'modal-open': showHelpModal }">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6">
          <div class="flex items-center justify-between gap-2 mb-3">
            <h3 class="text-base sm:text-lg font-bold flex items-center gap-2">
              <Icon name="lucide:book-open" class="h-5 w-5 text-rose-500" />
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
            <p class="text-base-content/85">{{ ui.helpIntro }}</p>

            <div class="rounded-xl bg-base-200/80 p-3 border border-base-300 space-y-2">
              <div class="font-bold text-primary">{{ ui.helpEq1Title }}</div>
              <div class="overflow-x-auto">
                <MathLatex
                  :formula="'\\eta_{\\text{Carnot}} = 1 - \\frac{T_C}{T_H}, \\qquad W = \\oint P\\,dV = Q_H - |Q_C|'"
                  :inline="false"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpEq1Desc }}</p>
            </div>

            <div class="rounded-xl bg-base-200/80 p-3 border border-base-300 space-y-2">
              <div class="font-bold text-secondary">{{ ui.helpEq2Title }}</div>
              <div class="overflow-x-auto">
                <MathLatex
                  :formula="'\\text{Isothermal: } PV = nRT, \\qquad \\text{Adiabatic: } PV^{\\gamma} = \\text{const}'"
                  :inline="false"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpEq2Desc }}</p>
            </div>

            <div class="rounded-xl bg-base-200/80 p-3 border border-base-300 space-y-2">
              <div class="font-bold text-accent">{{ ui.helpEq3Title }}</div>
              <div class="overflow-x-auto">
                <MathLatex
                  :formula="'\\text{COP}_{\\text{ref}} = \\frac{|Q_C|}{|W|} \\le \\frac{T_C}{T_H - T_C}'"
                  :inline="false"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpEq3Desc }}</p>
            </div>

            <div class="space-y-1.5">
              <div class="font-bold">{{ ui.helpControlsTitle }}</div>
              <ul class="list-disc pl-5 space-y-1 text-xs text-base-content/80">
                <li>{{ ui.helpCtrl1 }}</li>
                <li>{{ ui.helpCtrl2 }}</li>
                <li>{{ ui.helpCtrl3 }}</li>
              </ul>
            </div>

            <div class="rounded-xl bg-base-200/60 p-3 border border-base-300 text-xs space-y-1">
              <div class="font-bold">{{ ui.creditsTitle }}</div>
              <p class="text-base-content/70">{{ ui.creditsDesc }}</p>
              <ul class="list-disc pl-5 text-base-content/70 space-y-0.5">
                <li>
                  Lab Floor Tile, Lab Bench, Lab Stool, Oscilloscope Bench Station, Gauge &amp; Valve Panel, Medical Gas Cylinder, Teaching Board, Globe Lamp —
                  <a
                    href="https://polyfork.dev"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link link-primary"
                    >Polyfork Catalog</a
                  >
                  (CC BY 4.0)
                </li>
              </ul>
            </div>
          </div>

          <div class="modal-action mt-4">
            <button type="button" class="btn btn-primary btn-sm" @click="showHelpModal = false">
              {{ ui.closeBtn }}
            </button>
          </div>
        </div>
        <form method="dialog" class="modal-backdrop" @click="showHelpModal = false">
          <button type="button">close</button>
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
      <div
        class="px-3 py-2.5 bg-base-100 border-b border-base-300 flex items-center justify-between gap-2 shrink-0"
      >
        <div class="flex items-center gap-2 min-w-0">
          <Icon name="lucide:cog" class="h-4 w-4 text-rose-500 shrink-0" />
          <h2 class="font-bold text-sm truncate">{{ ui.sidebarTitle }}</h2>
        </div>
        <span class="badge badge-sm badge-outline font-mono shrink-0">
          {{ isReverse ? `COP ${actualCOP.toFixed(2)}` : `η ${(actualEfficiency * 100).toFixed(1)}%` }}
        </span>
      </div>

      <!-- Mobile Tab Bar (< lg) -->
      <div
        role="tablist"
        class="grid grid-cols-3 lg:hidden bg-base-100 border-b border-base-300 px-2 pt-2 gap-1 shrink-0"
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

      <!-- Collapsible Panels Container -->
      <div class="flex-grow lg:overflow-y-auto p-2 sm:p-3 lg:p-2 space-y-2">
        <!-- PANEL 1: Control Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'control' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Cycle Type Selector -->
            <div class="form-control w-full">
              <label class="label py-0.5">
                <span class="label-text text-xs font-semibold">{{ ui.cycleTypeLabel }}</span>
              </label>
              <select
                v-model="cycleType"
                class="select select-bordered select-sm lg:select-xs w-full"
                @change="onParamChange"
              >
                <option value="carnot">{{ ui.cycleCarnot }}</option>
                <option value="otto">{{ ui.cycleOtto }}</option>
                <option value="rectangular">{{ ui.cycleRect }}</option>
              </select>
            </div>

            <!-- Heat Engine vs Refrigerator Toggle -->
            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                class="btn btn-sm lg:btn-xs gap-1"
                :class="!isReverse ? 'btn-primary' : 'btn-outline'"
                @click="setReverseMode(false)"
              >
                <Icon name="lucide:flame" class="h-3.5 w-3.5" />
                <span class="truncate">{{ ui.modeEngine }}</span>
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs gap-1"
                :class="isReverse ? 'btn-info' : 'btn-outline'"
                @click="setReverseMode(true)"
              >
                <Icon name="lucide:snowflake" class="h-3.5 w-3.5" />
                <span class="truncate">{{ ui.modeRefrig }}</span>
              </button>
            </div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-1.5">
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
                :class="isPaused ? 'btn-warning' : 'btn-outline'"
                @click="togglePause"
              >
                <Icon
                  :name="isPaused ? 'lucide:play' : 'lucide:pause'"
                  class="h-3.5 w-3.5"
                />
                {{ isPaused ? ui.resume : ui.pause }}
              </button>
            </div>

            <!-- 4-Stroke Single-Step Selector -->
            <div class="space-y-1">
              <div class="text-xs font-semibold text-base-content/75 flex items-center justify-between">
                <span>{{ ui.strokeJumpLabel }}</span>
                <button
                  type="button"
                  class="btn btn-ghost btn-xs h-5 min-h-0 px-1.5 text-[10px] text-primary"
                  @click="stepOneStroke"
                >
                  {{ ui.nextStroke }} →
                </button>
              </div>
              <div class="grid grid-cols-4 gap-1">
                <button
                  v-for="sIdx in [0, 1, 2, 3]"
                  :key="sIdx"
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 px-1 text-[10px] font-mono"
                  :class="activeStrokeIdx === sIdx ? 'btn-secondary' : 'btn-outline'"
                  @click="jumpToStroke(sIdx)"
                >
                  {{ sIdx + 1 }}: {{ strokeShortTag(sIdx) }}
                </button>
              </div>
            </div>

            <div class="divider my-0"></div>

            <!-- Hot Reservoir T_H -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-rose-500">{{ ui.tempHotLabel }} (T_H)</span>
                <span class="font-mono text-[11px] font-bold">{{ tempHot.toFixed(0) }} K</span>
              </div>
              <input
                v-model.number="tempHot"
                type="range"
                :min="Math.max(400, tempCold + 80)"
                max="1200"
                step="10"
                class="range range-error range-sm lg:range-xs w-full"
                @input="onParamChange"
              />
            </div>

            <!-- Cold Reservoir T_C -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-sky-500">{{ ui.tempColdLabel }} (T_C)</span>
                <span class="font-mono text-[11px] font-bold">{{ tempCold.toFixed(0) }} K</span>
              </div>
              <input
                v-model.number="tempCold"
                type="range"
                min="150"
                :max="Math.min(550, tempHot - 80)"
                step="10"
                class="range range-info range-sm lg:range-xs w-full"
                @input="onParamChange"
              />
            </div>

            <!-- Gas Atomicity (gamma = 5/3 vs 7/5) -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold">{{ ui.gammaLabel }} (γ)</span>
                <span class="font-mono text-[11px] font-bold text-primary">
                  {{ gammaMode === 'monatomic' ? '5/3 (1.67)' : '7/5 (1.40)' }}
                </span>
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="gammaMode === 'monatomic' ? 'btn-accent' : 'btn-outline'"
                  @click="setGammaMode('monatomic')"
                >
                  {{ ui.gammaMono }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="gammaMode === 'diatomic' ? 'btn-accent' : 'btn-outline'"
                  @click="setGammaMode('diatomic')"
                >
                  {{ ui.gammaDi }}
                </button>
              </div>
            </div>

            <!-- Expansion / Compression Ratio -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold">
                  {{ cycleType === 'carnot' ? ui.isoRatioLabel : ui.compRatioLabel }}
                </span>
                <span class="font-mono text-[11px] font-bold">{{ effectiveRatioDisplay }}</span>
              </div>
              <input
                v-model.number="isoRatio"
                type="range"
                min="1.4"
                max="3.5"
                step="0.1"
                class="range range-secondary range-sm lg:range-xs w-full"
                @input="onParamChange"
              />
            </div>

            <!-- Cycle Speed -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold">{{ ui.cycleSpeedLabel }}</span>
                <span class="font-mono text-[11px] font-bold">{{ cycleSpeed.toFixed(1) }}×</span>
              </div>
              <input
                v-model.number="cycleSpeed"
                type="range"
                min="0.2"
                max="3.0"
                step="0.2"
                class="range range-warning range-sm lg:range-xs w-full"
              />
            </div>
          </div>
        </div>

        <!-- PANEL 2: Analysis Charts (P-V Diagram, T-S Diagram, Energy Flow) -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'chart' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:line-chart" class="h-4 w-4 text-secondary" />
            {{ ui.chartPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <div class="form-control w-full">
              <label class="label py-0.5">
                <span class="label-text text-xs font-medium">{{ ui.plotTypeLabel }}</span>
              </label>
              <select
                v-model="selectedChartMode"
                class="select select-bordered select-sm lg:select-xs w-full"
                @change="onChartModeChange"
              >
                <option value="pv">{{ ui.chartOptPV }}</option>
                <option value="ts">{{ ui.chartOptTS }}</option>
                <option value="energy">{{ ui.chartOptEnergy }}</option>
              </select>
            </div>

            <div class="h-60 sm:h-64 lg:h-52 w-full rounded-lg border border-base-300 bg-base-200/50 p-2">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <!-- Energy Flow Schematic Bar (Q_H -> W + Q_C) -->
            <div class="rounded-lg bg-base-200/75 p-2 border border-base-300 space-y-1 text-[11px]">
              <div class="flex justify-between font-semibold">
                <span class="text-rose-500">Q_H: {{ (cycleQH_J / 1000).toFixed(2) }} kJ</span>
                <span class="text-emerald-500">W: {{ (cycleWorkJ / 1000).toFixed(2) }} kJ</span>
                <span class="text-sky-500">Q_C: {{ (cycleQC_J / 1000).toFixed(2) }} kJ</span>
              </div>
              <div class="w-full h-2.5 rounded-full overflow-hidden flex bg-base-300">
                <div
                  class="bg-emerald-500 transition-all duration-150"
                  :style="{ width: `${Math.min(100, Math.max(0, workSharePct))}%` }"
                  title="Net Work W"
                ></div>
                <div
                  class="bg-sky-500 transition-all duration-150"
                  :style="{ width: `${Math.min(100, Math.max(0, 100 - workSharePct))}%` }"
                  title="Cold Exhaust Q_C"
                ></div>
              </div>
              <div class="text-[10px] text-base-content/65 text-center font-mono">
                {{ isReverse ? 'Q_C + |W| → Q_H' : 'Q_H → W_net + |Q_C|' }}
              </div>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-sm lg:btn-xs w-full gap-1.5"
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
          :class="activeMobileTab === 'data' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.liveDataPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <div class="grid grid-cols-2 gap-1.5 text-xs font-mono">
              <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataPressure }}</div>
                <div class="font-bold text-amber-500">{{ currentP.toFixed(1) }} kPa</div>
              </div>
              <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataVolume }}</div>
                <div class="font-bold text-sky-500">{{ currentV.toFixed(2) }} L</div>
              </div>
              <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataTemp }}</div>
                <div class="font-bold text-orange-500">{{ currentT.toFixed(1) }} K</div>
              </div>
              <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">
                  {{ isReverse ? ui.dataActualCOP : ui.dataActualEff }}
                </div>
                <div class="font-bold text-emerald-500">
                  {{ isReverse ? actualCOP.toFixed(2) : `${(actualEfficiency * 100).toFixed(2)}%` }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">
                  {{ isReverse ? ui.dataCarnotCOP : ui.dataCarnotEff }}
                </div>
                <div class="font-bold">{{ isReverse ? carnotCOP.toFixed(2) : `${(carnotEfficiency * 100).toFixed(2)}%` }}</div>
              </div>
              <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataNetWork }}</div>
                <div class="font-bold">{{ (cycleWorkJ / 1000).toFixed(3) }} kJ</div>
              </div>
              <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataCycles }}</div>
                <div class="font-bold">{{ completedCycles }}</div>
              </div>
              <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataTime }}</div>
                <div class="font-bold">{{ simTime.toFixed(1) }} s</div>
              </div>
            </div>

            <button
              type="button"
              class="btn btn-primary btn-outline btn-sm lg:btn-xs w-full gap-1.5"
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
import Chart, { type ChartConfiguration } from "chart.js/auto";
import {
  usePolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

// =========================================================================
// Types & Constants
// =========================================================================
type CycleType = "carnot" | "otto" | "rectangular";
type GammaMode = "monatomic" | "diatomic";
type ChartMode = "pv" | "ts" | "energy";
type MobilePanelTab = "control" | "chart" | "data";
type ReservoirState = "hot" | "adiabatic" | "cold";

interface CycleStatePoint {
  V: number; // Liters (dm^3)
  P: number; // kPa
  T: number; // K
  S: number; // J / (mol * K) relative to State A
  strokeIdx: number; // 0..3
  reservoir: ReservoirState;
}

interface StrokeSummary {
  strokeIdx: number;
  points: CycleStatePoint[];
  reservoir: ReservoirState;
}

interface LogSample {
  t: number;
  cycle: CycleType;
  reverse: boolean;
  stroke: number;
  V_L: number;
  P_kPa: number;
  T_K: number;
  S_J_K: number;
  W_cycle_kJ: number;
  eta: number;
}

const R_GAS = 8.31446; // J / (mol * K)
const N_MOLES = 1.0;
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const MAX_LOG_SAMPLES = 4000;
const POINTS_PER_STROKE = 45;

// =========================================================================
// i18n
// =========================================================================
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        loadingEnv: "正在初始化熱力學引擎...",
        loadingAssets: "正在載入實驗室 3D 模型...",
        assetFallback: "部分 3D 模型載入失敗，已自動切換為幾何替代模型。",
        hudTitle: "卡諾熱機與循環實驗室",
        hudStroke: "目前衝程",
        hudGas: "氣體溫度",
        hudActual: "循環",
        pause: "暫停模擬",
        resume: "繼續模擬",
        pauseShort: "暫停",
        resumeShort: "繼續",
        stepStrokeTitle: "單步前進一個衝程",
        stepStrokeShort: "單步衝程",
        resetCameraTitle: "重設視角",
        helpTitle: "熱力學循環與操作說明",
        legendTemp: "氣體溫度色階",
        sidebarTitle: "卡諾熱機與 PV 圖",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "循環參數控制",
        cycleTypeLabel: "熱機循環類型",
        cycleCarnot: "卡諾循環 (等溫 + 絕熱)",
        cycleOtto: "奧圖循環 (汽油引擎: 絕熱 + 等容)",
        cycleRect: "矩形循環 (等壓 + 等容)",
        modeEngine: "正循環 (熱機)",
        modeRefrig: "逆循環 (冷凍機)",
        restartBtn: "重置循環",
        strokeJumpLabel: "四衝程單步切換",
        nextStroke: "下一衝程",
        tempHotLabel: "高溫熱庫",
        tempColdLabel: "低溫熱庫",
        gammaLabel: "氣體比熱比",
        gammaMono: "單原子 γ = 5/3",
        gammaDi: "雙原子 γ = 7/5",
        isoRatioLabel: "等溫膨脹比 V₂/V₁",
        compRatioLabel: "壓縮比 / 尺度比",
        cycleSpeedLabel: "循環轉速",
        chartPanel: "PV / TS 與能量流分析",
        plotTypeLabel: "圖表模式",
        chartOptPV: "P-V 循環圖 (面積 = W)",
        chartOptTS: "T-S 溫熵圖 (卡諾為矩形)",
        chartOptEnergy: "能量流 Q_H vs W vs Q_C",
        exportChartCsv: "匯出圖表數據 (CSV)",
        liveDataPanel: "即時熱力學數據",
        dataPressure: "氣缸壓力 P",
        dataVolume: "氣缸體積 V",
        dataTemp: "氣體溫度 T",
        dataActualEff: "實際效率 η",
        dataCarnotEff: "卡諾極限 η_C",
        dataActualCOP: "冷凍效能 COP",
        dataCarnotCOP: "卡諾極限 COP_C",
        dataNetWork: "每循環淨功 W",
        dataCycles: "已完成循環數",
        dataTime: "模擬時間 t",
        exportSimCsv: "匯出模擬日誌 (CSV)",
        dragResizeTitle: "拖曳調整側欄寬度",
        helpModalTitle: "卡諾熱機、熱力學第一／第二定律解說",
        helpIntro:
          "本模擬將 3D 氣缸活塞運動、微觀氣體分子速率與即時 P-V / T-S 循環圖同步，直觀呈現熱機作功與卡諾效率極限。",
        helpEq1Title: "1. 熱機淨功與卡諾效率極限",
        helpEq1Desc:
          "P-V 圖封閉曲線所圍面積即為每循環淨功 W。在相同高／低溫熱庫 T_H 與 T_C 之間，任何可逆或不可逆循環的效率皆無法超越卡諾熱機。",
        helpEq2Title: "2. 等溫過程與絕熱過程",
        helpEq2Desc:
          "等溫時內能不變（Q = W）；絕熱時無熱交換（Q = 0），PV^γ 維持定值，膨脹作功使氣體降溫、壓縮使氣體升溫。",
        helpEq3Title: "3. 逆循環（冷凍機／熱泵）",
        helpEq3Desc:
          "切換至逆循環時，逆時針繞行 P-V 圖：消耗外界輸入功 |W|，從低溫庫抽取熱量 Q_C 並排向高溫庫 Q_H。",
        helpControlsTitle: "互動觀察建議",
        helpCtrl1: "比較相同 T_H、T_C 下的「卡諾循環」與「奧圖／矩形循環」，驗證 η ≤ η_Carnot。",
        helpCtrl2: "觀察氣缸底部如何依衝程自動切換高溫熱庫（紅箭頭）、絕熱保溫罩與低溫熱庫（藍箭頭）。",
        helpCtrl3: "切換「T-S 溫熵圖」可看到卡諾循環呈現完美的矩形。",
        creditsTitle: "3D 模型授權資訊 (CC BY 4.0)",
        creditsDesc: "實驗室環境低多邊形 3D 資產來自 Polyfork（CC BY 4.0）：",
        closeBtn: "關閉",
        resHotAbsorb: "接觸高溫熱庫 T_H — 吸熱中 (Q_H > 0)",
        resHotReject: "接觸高溫熱庫 T_H — 排熱中 (Q_H < 0)",
        resAdiabatic: "絕熱保溫層鎖定 — 無熱交換 (Q = 0)",
        resColdReject: "接觸低溫熱庫 T_C — 放熱中 (Q_C < 0)",
        resColdAbsorb: "接觸低溫熱庫 T_C — 吸熱製冷 (Q_C > 0)",
        strokeCarnot0: "1. 等溫膨脹 (T_H)",
        strokeCarnot1: "2. 絕熱膨脹",
        strokeCarnot2: "3. 等溫壓縮 (T_C)",
        strokeCarnot3: "4. 絕熱壓縮",
        strokeOtto0: "1. 絕熱壓縮",
        strokeOtto1: "2. 等容加熱 (Q_H)",
        strokeOtto2: "3. 絕熱膨脹",
        strokeOtto3: "4. 等容排熱 (Q_C)",
        strokeRect0: "1. 等壓膨脹",
        strokeRect1: "2. 等容降溫",
        strokeRect2: "3. 等壓壓縮",
        strokeRect3: "4. 等容升溫",
        axisV: "體積 V (L)",
        axisP: "壓力 P (kPa)",
        axisS: "相對熵 ΔS (J/K)",
        axisT: "溫度 T (K)",
        axisKJ: "每循環能量 (kJ)",
        labelCurrentPt: "即時狀態點",
        labelStroke1: "衝程 1",
        labelStroke2: "衝程 2",
        labelStroke3: "衝程 3",
        labelStroke4: "衝程 4",
        barQH: "高溫熱量 Q_H",
        barW: "淨功 |W|",
        barQC: "低溫熱量 Q_C",
      }
    : {
        loadingEnv: "Initializing thermodynamic engine...",
        loadingAssets: "Loading 3D laboratory assets...",
        assetFallback: "Some 3D models failed to load; geometric fallbacks are active.",
        hudTitle: "Carnot Heat Engine",
        hudStroke: "Active Stroke",
        hudGas: "Gas Temp",
        hudActual: "Cycle",
        pause: "Pause Simulation",
        resume: "Resume Simulation",
        pauseShort: "Pause",
        resumeShort: "Resume",
        stepStrokeTitle: "Step Forward One Stroke",
        stepStrokeShort: "Step",
        resetCameraTitle: "Reset Camera View",
        helpTitle: "Thermodynamics Guide & Controls",
        legendTemp: "Gas Temp Scale",
        sidebarTitle: "Carnot Engine & PV Cycle",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Cycle Parameters",
        cycleTypeLabel: "Thermodynamic Cycle",
        cycleCarnot: "Carnot Cycle (Isothermal + Adiabatic)",
        cycleOtto: "Otto Cycle (Adiabatic + Isochoric)",
        cycleRect: "Rectangular Cycle (Isobaric + Isochoric)",
        modeEngine: "Heat Engine",
        modeRefrig: "Refrigerator",
        restartBtn: "Restart",
        strokeJumpLabel: "4-Stroke Stepper",
        nextStroke: "Next Stroke",
        tempHotLabel: "Hot Reservoir",
        tempColdLabel: "Cold Reservoir",
        gammaLabel: "Heat Capacity Ratio",
        gammaMono: "Monatomic γ = 5/3",
        gammaDi: "Diatomic γ = 7/5",
        isoRatioLabel: "Isothermal Ratio V₂/V₁",
        compRatioLabel: "Compression Ratio",
        cycleSpeedLabel: "Cycle Speed",
        chartPanel: "PV / TS & Energy Flow",
        plotTypeLabel: "Chart Mode",
        chartOptPV: "P-V Diagram (Area = W)",
        chartOptTS: "T-S Diagram (Carnot = Box)",
        chartOptEnergy: "Energy Split Q_H, W, Q_C",
        exportChartCsv: "Export Chart Data (CSV)",
        liveDataPanel: "Live Data",
        dataPressure: "Pressure P",
        dataVolume: "Volume V",
        dataTemp: "Temperature T",
        dataActualEff: "Actual Efficiency η",
        dataCarnotEff: "Carnot Limit η_C",
        dataActualCOP: "Actual COP",
        dataCarnotCOP: "Carnot COP_C",
        dataNetWork: "Net Work W / cycle",
        dataCycles: "Completed Cycles",
        dataTime: "Sim Time t",
        exportSimCsv: "Export Full Log (CSV)",
        dragResizeTitle: "Drag to resize sidebar",
        helpModalTitle: "Carnot Heat Engine & Thermodynamic Cycles",
        helpIntro:
          "Synchronizes a 3D piston-cylinder gas assembly and microscopic particle velocities with real-time P-V and T-S diagrams.",
        helpEq1Title: "1. Net Work & Carnot Efficiency Limit",
        helpEq1Desc:
          "The enclosed loop area on the P-V diagram equals net work W per cycle. No engine between T_H and T_C can exceed Carnot efficiency.",
        helpEq2Title: "2. Isothermal vs Adiabatic Processes",
        helpEq2Desc:
          "Isothermal strokes hold T constant (Q = W); adiabatic strokes exchange zero heat (Q = 0) and satisfy PV^γ = const.",
        helpEq3Title: "3. Reverse Cycle (Refrigerator / Heat Pump)",
        helpEq3Desc:
          "Running counter-clockwise consumes external work |W| to extract Q_C from the cold reservoir and exhaust Q_H to the hot reservoir.",
        helpControlsTitle: "Exploration Tips",
        helpCtrl1: "Compare Carnot, Otto, and Rectangular cycles at identical T_H and T_C to verify η ≤ η_Carnot.",
        helpCtrl2: "Watch the cylinder base switch between Hot Reservoir, Adiabatic Shield, and Cold Reservoir.",
        helpCtrl3: "Switch to the T-S Diagram to observe how a Carnot cycle forms a clean rectangle.",
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsDesc: "Low-poly laboratory environment props from Polyfork (CC BY 4.0):",
        closeBtn: "Close",
        resHotAbsorb: "Hot Reservoir T_H Contact — Absorbing Q_H",
        resHotReject: "Hot Reservoir T_H Contact — Exhausting Q_H",
        resAdiabatic: "Adiabatic Insulation Active — Q = 0",
        resColdReject: "Cold Reservoir T_C Contact — Rejecting Q_C",
        resColdAbsorb: "Cold Reservoir T_C Contact — Cooling Q_C",
        strokeCarnot0: "1. Isothermal Exp (T_H)",
        strokeCarnot1: "2. Adiabatic Expansion",
        strokeCarnot2: "3. Isothermal Comp (T_C)",
        strokeCarnot3: "4. Adiabatic Compression",
        strokeOtto0: "1. Adiabatic Comp",
        strokeOtto1: "2. Isochoric Heat (Q_H)",
        strokeOtto2: "3. Adiabatic Exp",
        strokeOtto3: "4. Isochoric Cool (Q_C)",
        strokeRect0: "1. Isobaric Expansion",
        strokeRect1: "2. Isochoric Cooling",
        strokeRect2: "3. Isobaric Compression",
        strokeRect3: "4. Isochoric Heating",
        axisV: "Volume V (L)",
        axisP: "Pressure P (kPa)",
        axisS: "Entropy ΔS (J/K)",
        axisT: "Temperature T (K)",
        axisKJ: "Energy / Cycle (kJ)",
        labelCurrentPt: "Current State",
        labelStroke1: "Stroke 1",
        labelStroke2: "Stroke 2",
        labelStroke3: "Stroke 3",
        labelStroke4: "Stroke 4",
        barQH: "Hot Q_H",
        barW: "Work |W|",
        barQC: "Cold Q_C",
      },
);

// =========================================================================
// Reactive Parameters & Thermodynamic Cycle Model
// =========================================================================
const isClient = ref(false);
const isLoadingAssets = ref(true);
const assetFallbackNotice = ref("");
const showHelpModal = ref(false);
const isPaused = ref(false);

const sidebarWidth = ref(350);
const activeMobileTab = ref<MobilePanelTab>("control");

const cycleType = ref<CycleType>("carnot");
const isReverse = ref(false);
const gammaMode = ref<GammaMode>("monatomic");
const tempHot = ref(800);
const tempCold = ref(300);
const isoRatio = ref(2.2);
const cycleSpeed = ref(1.0);
const selectedChartMode = ref<ChartMode>("pv");

// Cycle progress u in [0, 4): 0..1 stroke0, 1..2 stroke1, 2..3 stroke2, 3..4 stroke3
const cyclePhase = ref(0);
const simTime = ref(0);
const completedCycles = ref(0);
let stepStopTargetPhase: number | null = null;

const gamma = computed(() => (gammaMode.value === "monatomic" ? 5 / 3 : 7 / 5));
const Cv = computed(() => R_GAS / (gamma.value - 1));
const Cp = computed(() => Cv.value + R_GAS);

const effectiveRatioDisplay = computed(() => {
  if (cycleType.value === "carnot") return `${isoRatio.value.toFixed(1)}×`;
  if (cycleType.value === "otto") {
    const maxR = Math.pow(tempHot.value / tempCold.value, 1 / (gamma.value - 1)) * 0.85;
    const rc = Math.min(Math.max(1.3, isoRatio.value * 1.6), Math.max(1.35, maxR));
    return `r = ${rc.toFixed(2)}`;
  }
  return `${Math.sqrt(tempHot.value / tempCold.value).toFixed(2)}×`;
});

/** Precompute exact 4-stroke vertices & curves for the active cycle. */
const cycleGeometry = computed(() => {
  const TH = tempHot.value;
  const TC = tempCold.value;
  const g = gamma.value;
  const cv = Cv.value;
  const cp = Cp.value;
  const V1 = 1.0; // 1.0 L = 0.001 m^3

  const strokes: StrokeSummary[] = [];
  let qH_J = 0;
  let qC_J = 0;
  let wNet_J = 0;

  if (cycleType.value === "carnot") {
    const r = isoRatio.value;
    const V2 = V1 * r;
    const adRatio = Math.pow(TH / TC, 1 / (g - 1));
    const V3 = V2 * adRatio;
    const V4 = V1 * adRatio;

    const pFromVT = (V: number, T: number) => (N_MOLES * R_GAS * T) / V; // since V in L (0.001 m^3) and P in kPa, nRT/V_L = kPa!
    const sMax = N_MOLES * R_GAS * Math.log(r);

    // 0: Isothermal expansion at TH (V1 -> V2)
    const s0: CycleStatePoint[] = [];
    for (let i = 0; i <= POINTS_PER_STROKE; i++) {
      const f = i / POINTS_PER_STROKE;
      const V = V1 * Math.pow(r, f);
      s0.push({ V, P: pFromVT(V, TH), T: TH, S: N_MOLES * R_GAS * Math.log(V / V1), strokeIdx: 0, reservoir: "hot" });
    }
    // 1: Adiabatic expansion (V2 -> V3, TH -> TC)
    const s1: CycleStatePoint[] = [];
    for (let i = 0; i <= POINTS_PER_STROKE; i++) {
      const f = i / POINTS_PER_STROKE;
      const V = V2 * Math.pow(adRatio, f);
      const T = TH * Math.pow(V2 / V, g - 1);
      s1.push({ V, P: pFromVT(V, T), T, S: sMax, strokeIdx: 1, reservoir: "adiabatic" });
    }
    // 2: Isothermal compression at TC (V3 -> V4)
    const s2: CycleStatePoint[] = [];
    for (let i = 0; i <= POINTS_PER_STROKE; i++) {
      const f = i / POINTS_PER_STROKE;
      const V = V3 * Math.pow(1 / r, f);
      s2.push({ V, P: pFromVT(V, TC), T: TC, S: sMax * (1 - f), strokeIdx: 2, reservoir: "cold" });
    }
    // 3: Adiabatic compression (V4 -> V1, TC -> TH)
    const s3: CycleStatePoint[] = [];
    for (let i = 0; i <= POINTS_PER_STROKE; i++) {
      const f = i / POINTS_PER_STROKE;
      const V = V4 * Math.pow(1 / adRatio, f);
      const T = TC * Math.pow(V4 / V, g - 1);
      s3.push({ V, P: pFromVT(V, T), T, S: 0, strokeIdx: 3, reservoir: "adiabatic" });
    }

    strokes.push(
      { strokeIdx: 0, points: s0, reservoir: "hot" },
      { strokeIdx: 1, points: s1, reservoir: "adiabatic" },
      { strokeIdx: 2, points: s2, reservoir: "cold" },
      { strokeIdx: 3, points: s3, reservoir: "adiabatic" },
    );

    qH_J = N_MOLES * R_GAS * TH * Math.log(r);
    qC_J = N_MOLES * R_GAS * TC * Math.log(r);
    wNet_J = qH_J - qC_J;
  } else if (cycleType.value === "otto") {
    const maxR = Math.pow(TH / TC, 1 / (g - 1)) * 0.86;
    const rc = Math.min(Math.max(1.3, isoRatio.value * 1.6), Math.max(1.35, maxR));
    const Vmax = V1 * rc;
    const Vmin = V1;
    const TA = TC;
    const TB = TC * Math.pow(rc, g - 1);
    const TC_peak = TH;
    const TD = TH / Math.pow(rc, g - 1);

    const pFromVT = (V: number, T: number) => (N_MOLES * R_GAS * T) / V;
    const sHeat = N_MOLES * cv * Math.log(TC_peak / TB);

    // 0: Adiabatic compression (Vmax -> Vmin, TA -> TB)
    const s0: CycleStatePoint[] = [];
    for (let i = 0; i <= POINTS_PER_STROKE; i++) {
      const f = i / POINTS_PER_STROKE;
      const V = Vmax * Math.pow(1 / rc, f);
      const T = TA * Math.pow(Vmax / V, g - 1);
      s0.push({ V, P: pFromVT(V, T), T, S: 0, strokeIdx: 0, reservoir: "adiabatic" });
    }
    // 1: Isochoric heat addition (Vmin, TB -> TC_peak)
    const s1: CycleStatePoint[] = [];
    for (let i = 0; i <= POINTS_PER_STROKE; i++) {
      const f = i / POINTS_PER_STROKE;
      const T = TB + (TC_peak - TB) * f;
      s1.push({ V: Vmin, P: pFromVT(Vmin, T), T, S: N_MOLES * cv * Math.log(T / TB), strokeIdx: 1, reservoir: "hot" });
    }
    // 2: Adiabatic expansion (Vmin -> Vmax, TC_peak -> TD)
    const s2: CycleStatePoint[] = [];
    for (let i = 0; i <= POINTS_PER_STROKE; i++) {
      const f = i / POINTS_PER_STROKE;
      const V = Vmin * Math.pow(rc, f);
      const T = TC_peak * Math.pow(Vmin / V, g - 1);
      s2.push({ V, P: pFromVT(V, T), T, S: sHeat, strokeIdx: 2, reservoir: "adiabatic" });
    }
    // 3: Isochoric heat rejection (Vmax, TD -> TA)
    const s3: CycleStatePoint[] = [];
    for (let i = 0; i <= POINTS_PER_STROKE; i++) {
      const f = i / POINTS_PER_STROKE;
      const T = TD + (TA - TD) * f;
      s3.push({ V: Vmax, P: pFromVT(Vmax, T), T, S: N_MOLES * cv * Math.log(T / TA), strokeIdx: 3, reservoir: "cold" });
    }

    strokes.push(
      { strokeIdx: 0, points: s0, reservoir: "adiabatic" },
      { strokeIdx: 1, points: s1, reservoir: "hot" },
      { strokeIdx: 2, points: s2, reservoir: "adiabatic" },
      { strokeIdx: 3, points: s3, reservoir: "cold" },
    );

    qH_J = N_MOLES * cv * (TC_peak - TB);
    qC_J = N_MOLES * cv * (TD - TA);
    wNet_J = qH_J - qC_J;
  } else {
    // Rectangular Cycle (Isobaric + Isochoric) spanning [TC, TH]
    const spanR = Math.sqrt(TH / TC);
    const V2 = V1 * spanR;
    const Plow = (N_MOLES * R_GAS * TC) / V1;
    const Phigh = Plow * spanR;
    const Tmid = Math.sqrt(TH * TC);

    const tFromPV = (P: number, V: number) => (P * V) / (N_MOLES * R_GAS);

    // 0: Isobaric expansion at Phigh (V1 -> V2, Tmid -> TH)
    const s0: CycleStatePoint[] = [];
    for (let i = 0; i <= POINTS_PER_STROKE; i++) {
      const f = i / POINTS_PER_STROKE;
      const V = V1 + (V2 - V1) * f;
      const T = tFromPV(Phigh, V);
      const S = N_MOLES * cv * Math.log(T / TC) + N_MOLES * R_GAS * Math.log(V / V1);
      s0.push({ V, P: Phigh, T, S, strokeIdx: 0, reservoir: "hot" });
    }
    // 1: Isochoric cooling at V2 (Phigh -> Plow, TH -> Tmid)
    const s1: CycleStatePoint[] = [];
    for (let i = 0; i <= POINTS_PER_STROKE; i++) {
      const f = i / POINTS_PER_STROKE;
      const P = Phigh + (Plow - Phigh) * f;
      const T = tFromPV(P, V2);
      const S = N_MOLES * cv * Math.log(T / TC) + N_MOLES * R_GAS * Math.log(V2 / V1);
      s1.push({ V: V2, P, T, S, strokeIdx: 1, reservoir: "cold" });
    }
    // 2: Isobaric compression at Plow (V2 -> V1, Tmid -> TC)
    const s2: CycleStatePoint[] = [];
    for (let i = 0; i <= POINTS_PER_STROKE; i++) {
      const f = i / POINTS_PER_STROKE;
      const V = V2 + (V1 - V2) * f;
      const T = tFromPV(Plow, V);
      const S = N_MOLES * cv * Math.log(T / TC) + N_MOLES * R_GAS * Math.log(V / V1);
      s2.push({ V, P: Plow, T, S, strokeIdx: 2, reservoir: "cold" });
    }
    // 3: Isochoric heating at V1 (Plow -> Phigh, TC -> Tmid)
    const s3: CycleStatePoint[] = [];
    for (let i = 0; i <= POINTS_PER_STROKE; i++) {
      const f = i / POINTS_PER_STROKE;
      const P = Plow + (Phigh - Plow) * f;
      const T = tFromPV(P, V1);
      const S = N_MOLES * cv * Math.log(T / TC);
      s3.push({ V: V1, P, T, S, strokeIdx: 3, reservoir: "hot" });
    }

    strokes.push(
      { strokeIdx: 0, points: s0, reservoir: "hot" },
      { strokeIdx: 1, points: s1, reservoir: "cold" },
      { strokeIdx: 2, points: s2, reservoir: "cold" },
      { strokeIdx: 3, points: s3, reservoir: "hot" },
    );

    qH_J = N_MOLES * cp * (TH - Tmid) + N_MOLES * cv * (Tmid - TC);
    qC_J = N_MOLES * cv * (TH - Tmid) + N_MOLES * cp * (Tmid - TC);
    wNet_J = qH_J - qC_J;
  }

  let vMin = Infinity;
  let vMax = -Infinity;
  let pMax = -Infinity;
  for (const st of strokes) {
    for (const pt of st.points) {
      if (pt.V < vMin) vMin = pt.V;
      if (pt.V > vMax) vMax = pt.V;
      if (pt.P > pMax) pMax = pt.P;
    }
  }

  return {
    strokes,
    vMin,
    vMax,
    pMax,
    qH_J,
    qC_J,
    wNet_J,
  };
});

// Active state interpolated from cyclePhase
const activeState = computed<CycleStatePoint>(() => {
  const geom = cycleGeometry.value;
  const u = ((cyclePhase.value % 4) + 4) % 4;
  const sIdx = Math.min(3, Math.floor(u));
  const frac = u - sIdx;
  const stroke = geom.strokes[sIdx]!;
  const pts = stroke.points;
  const exactIdx = frac * (pts.length - 1);
  const i0 = Math.floor(exactIdx);
  const i1 = Math.min(pts.length - 1, i0 + 1);
  const alpha = exactIdx - i0;
  const p0 = pts[i0]!;
  const p1 = pts[i1]!;
  return {
    V: p0.V + (p1.V - p0.V) * alpha,
    P: p0.P + (p1.P - p0.P) * alpha,
    T: p0.T + (p1.T - p0.T) * alpha,
    S: p0.S + (p1.S - p0.S) * alpha,
    strokeIdx: sIdx,
    reservoir: stroke.reservoir,
  };
});

const currentV = computed(() => activeState.value.V);
const currentP = computed(() => activeState.value.P);
const currentT = computed(() => activeState.value.T);
const activeStrokeIdx = computed(() => activeState.value.strokeIdx);

const cycleQH_J = computed(() => cycleGeometry.value.qH_J);
const cycleQC_J = computed(() => cycleGeometry.value.qC_J);
const cycleWorkJ = computed(() => cycleGeometry.value.wNet_J);

const carnotEfficiency = computed(() => Math.max(0.01, 1 - tempCold.value / tempHot.value));
const actualEfficiency = computed(() =>
  cycleQH_J.value > 0 ? Math.max(0, cycleWorkJ.value / cycleQH_J.value) : 0,
);
const carnotCOP = computed(() => tempCold.value / Math.max(1, tempHot.value - tempCold.value));
const actualCOP = computed(() =>
  cycleWorkJ.value > 0 ? cycleQC_J.value / cycleWorkJ.value : 0,
);
const workSharePct = computed(() =>
  cycleQH_J.value > 0 ? (cycleWorkJ.value / cycleQH_J.value) * 100 : 0,
);

const strokeBadge = computed(() => {
  const s = activeStrokeIdx.value;
  const keys =
    cycleType.value === "carnot"
      ? [ui.value.strokeCarnot0, ui.value.strokeCarnot1, ui.value.strokeCarnot2, ui.value.strokeCarnot3]
      : cycleType.value === "otto"
        ? [ui.value.strokeOtto0, ui.value.strokeOtto1, ui.value.strokeOtto2, ui.value.strokeOtto3]
        : [ui.value.strokeRect0, ui.value.strokeRect1, ui.value.strokeRect2, ui.value.strokeRect3];
  const res = activeState.value.reservoir;
  const className =
    res === "hot"
      ? "bg-rose-500/25 text-rose-200 border border-rose-400/45"
      : res === "cold"
        ? "bg-sky-500/25 text-sky-200 border border-sky-400/45"
        : "bg-amber-500/25 text-amber-200 border border-amber-400/45";
  return { label: keys[s] || "", className };
});

const reservoirBanner = computed(() => {
  const res = activeState.value.reservoir;
  if (res === "hot") {
    return {
      icon: "lucide:flame",
      text: isReverse.value ? ui.value.resHotReject : ui.value.resHotAbsorb,
      className: "bg-rose-950/90 text-rose-200 border-rose-400/50",
    };
  }
  if (res === "cold") {
    return {
      icon: "lucide:snowflake",
      text: isReverse.value ? ui.value.resColdAbsorb : ui.value.resColdReject,
      className: "bg-sky-950/90 text-sky-200 border-sky-400/50",
    };
  }
  return {
    icon: "lucide:shield",
    text: ui.value.resAdiabatic,
    className: "bg-amber-950/90 text-amber-200 border-amber-400/50",
  };
});

function strokeShortTag(idx: number): string {
  if (cycleType.value === "carnot") return ["T_H", "Q=0", "T_C", "Q=0"][idx]!;
  if (cycleType.value === "otto") return ["Q=0", "V=c", "Q=0", "V=c"][idx]!;
  return ["P=c", "V=c", "P=c", "V=c"][idx]!;
}

// =========================================================================
// Three.js & Cannon-es References
// =========================================================================
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let chartInstance: Chart | null = null;
let animFrameId: number | null = null;

// Cannon-es world for piston & gas molecules
let world: CANNON.World | null = null;
let pistonCannonBody: CANNON.Body | null = null;
const GAS_PARTICLE_COUNT = 84;
const gasParticles: Array<{
  pos: THREE.Vector3;
  dir: THREE.Vector3;
}> = [];
let gasInstanced: THREE.InstancedMesh | null = null;

// Engine geometry coordinates (mounted on central lab bench)
let benchTopY = 1.85;
const CYL_INNER_R = 1.05;
const CYL_HEIGHT = 2.85;
const PISTON_MIN_LOCAL_Y = 0.72; // relative to engineGroup base
const PISTON_MAX_LOCAL_Y = 2.95;

let engineGroup: THREE.Group | null = null;
let pistonMesh: THREE.Mesh | null = null;
let rodMesh: THREE.Mesh | null = null;
let flywheelGroup: THREE.Group | null = null;
let crankPinMesh: THREE.Mesh | null = null;
let hotReservoirGroup: THREE.Group | null = null;
let coldReservoirGroup: THREE.Group | null = null;
let adiabaticShieldGroup: THREE.Group | null = null;
let heatArrowGroup: THREE.Group | null = null;
let heatArrowMat: THREE.MeshStandardMaterial | null = null;
let gasVolumeGlowMat: THREE.MeshBasicMaterial | null = null;
let gasVolumeGlowMesh: THREE.Mesh | null = null;
let pressureGaugeCanvas: HTMLCanvasElement | null = null;
let pressureGaugeCtx: CanvasRenderingContext2D | null = null;
let pressureGaugeTexture: THREE.CanvasTexture | null = null;

// Resource tracking
const loadedPolyforkModels: NormalizedPolyforkModel[] = [];
const disposableGeometries: THREE.BufferGeometry[] = [];
const disposableMaterials: THREE.Material[] = [];
const disposableTextures: THREE.Texture[] = [];

const logs: LogSample[] = [];
let frameCounter = 0;
let isResizing = false;
let flywheelAngle = 0;

const dummyMatrix = new THREE.Matrix4();
const dummyQuat = new THREE.Quaternion();
const dummyScale = new THREE.Vector3(1, 1, 1);
const tmpColor = new THREE.Color();

const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

// =========================================================================
// Helpers: Color & Gauge
// =========================================================================
function tempToGasColor(T: number): THREE.Color {
  const frac = Math.min(1, Math.max(0, (T - tempCold.value) / Math.max(1, tempHot.value - tempCold.value)));
  if (frac < 0.45) {
    const k = frac / 0.45;
    tmpColor.setRGB(0.18 + 0.12 * k, 0.72 + 0.12 * k, 0.98 - 0.35 * k);
  } else if (frac < 0.75) {
    const k = (frac - 0.45) / 0.3;
    tmpColor.setRGB(0.3 + 0.68 * k, 0.84 - 0.2 * k, 0.63 - 0.5 * k);
  } else {
    const k = (frac - 0.75) / 0.25;
    tmpColor.setRGB(0.98, 0.64 - 0.42 * k, 0.13 - 0.05 * k);
  }
  return tmpColor;
}

function drawEngineDial(P: number, pMax: number, T: number) {
  if (!pressureGaugeCtx || !pressureGaugeCanvas || !pressureGaugeTexture) return;
  const ctx = pressureGaugeCtx;
  const w = pressureGaugeCanvas.width;
  const h = pressureGaugeCanvas.height;
  const cx = w / 2;
  const cy = h * 0.54;
  const r = w * 0.38;

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "#f8fafc";
  ctx.fill();
  ctx.strokeStyle = "#64748b";
  ctx.lineWidth = 7;
  ctx.stroke();

  const startA = Math.PI * 0.75;
  const spanA = Math.PI * 1.5;
  const frac = Math.min(1, Math.max(0, P / Math.max(10, pMax)));
  const ang = startA + spanA * frac;

  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(ang) * r * 0.74, cy + Math.sin(ang) * r * 0.74);
  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fillStyle = "#0f172a";
  ctx.fill();

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 21px monospace";
  ctx.textAlign = "center";
  ctx.fillText(`${P.toFixed(0)} kPa`, cx, cy + r * 0.45);
  ctx.fillStyle = "#475569";
  ctx.font = "bold 15px monospace";
  ctx.fillText(`${T.toFixed(0)} K`, cx, cy - r * 0.35);

  pressureGaugeTexture.needsUpdate = true;
}

// =========================================================================
// Three.js Scene & Heat Engine Assembly
// =========================================================================
function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c1424);
  scene.fog = new THREE.FogExp2(0x0c1424, 0.017);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 140);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 3.5;
  controls.maxDistance = 22;
  controls.maxPolarAngle = Math.PI * 0.485;

  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.15);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.0);
  keyLight.position.set(7, 15, 10);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 42;
  keyLight.shadow.camera.left = -12;
  keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -12;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.7);
  rimLight.position.set(-9, 8, -8);
  scene.add(rimLight);

  const floorGeo = new THREE.PlaneGeometry(80, 80);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x162033,
    roughness: 0.88,
    metalness: 0.08,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.01;
  floor.receiveShadow = true;
  scene.add(floor);
  disposableGeometries.push(floorGeo);
  disposableMaterials.push(floorMat);

  engineGroup = new THREE.Group();
  engineGroup.position.set(0, benchTopY, 0);
  scene.add(engineGroup);

  buildEngineMeshes();
  resetCameraView();
}

function buildEngineMeshes() {
  if (!engineGroup) return;

  // 1. Engine Base Frame & Support Columns
  const basePlateGeo = new THREE.BoxGeometry(3.2, 0.22, 2.6);
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.4,
    metalness: 0.72,
  });
  const basePlate = new THREE.Mesh(basePlateGeo, steelMat);
  basePlate.position.y = 0.11;
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  engineGroup.add(basePlate);

  // Cylinder base platform (raised so reservoirs slide underneath at y = 0.22..0.46)
  const cylBaseY = 0.5;
  const cylCollarGeo = new THREE.CylinderGeometry(CYL_INNER_R + 0.14, CYL_INNER_R + 0.14, 0.1, 36);
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.35,
    metalness: 0.75,
  });
  const bottomCollar = new THREE.Mesh(cylCollarGeo, collarMat);
  bottomCollar.position.y = cylBaseY;
  engineGroup.add(bottomCollar);

  const topCollar = new THREE.Mesh(cylCollarGeo, collarMat);
  topCollar.position.y = cylBaseY + CYL_HEIGHT;
  engineGroup.add(topCollar);

  // Two side guide pillars supporting upper flywheel frame
  const pillarGeo = new THREE.CylinderGeometry(0.07, 0.07, CYL_HEIGHT + 1.5, 12);
  for (const px of [-1.35, 1.35]) {
    const pillar = new THREE.Mesh(pillarGeo, steelMat);
    pillar.position.set(px, cylBaseY + (CYL_HEIGHT + 1.5) / 2 - 0.2, 0);
    pillar.castShadow = true;
    engineGroup.add(pillar);
  }
  const topBeamGeo = new THREE.BoxGeometry(3.0, 0.16, 0.42);
  const topBeam = new THREE.Mesh(topBeamGeo, steelMat);
  topBeam.position.set(0, cylBaseY + CYL_HEIGHT + 1.25, 0);
  engineGroup.add(topBeam);

  // 2. Transparent Glass Cylinder Wall
  const glassGeo = new THREE.CylinderGeometry(CYL_INNER_R + 0.05, CYL_INNER_R + 0.05, CYL_HEIGHT, 40, 1, true);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.18,
    roughness: 0.08,
    metalness: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const glassWall = new THREE.Mesh(glassGeo, glassMat);
  glassWall.position.y = cylBaseY + CYL_HEIGHT / 2;
  engineGroup.add(glassWall);

  // Subtle tinted gas volume inside cylinder
  const gasVolGeo = new THREE.CylinderGeometry(CYL_INNER_R - 0.02, CYL_INNER_R - 0.02, 1.0, 32);
  gasVolumeGlowMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  gasVolumeGlowMesh = new THREE.Mesh(gasVolGeo, gasVolumeGlowMat);
  gasVolumeGlowMesh.position.y = cylBaseY + 0.5;
  engineGroup.add(gasVolumeGlowMesh);

  // 3. Microscopic Gas Molecules (InstancedMesh)
  const molGeo = new THREE.SphereGeometry(0.055, 10, 8);
  const molMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.1,
  });
  gasInstanced = new THREE.InstancedMesh(molGeo, molMat, GAS_PARTICLE_COUNT);
  gasInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  engineGroup.add(gasInstanced);

  gasParticles.length = 0;
  for (let i = 0; i < GAS_PARTICLE_COUNT; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * (CYL_INNER_R - 0.12);
    const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    gasParticles.push({
      pos: new THREE.Vector3(Math.cos(ang) * rad, cylBaseY + 0.2 + Math.random() * 1.4, Math.sin(ang) * rad),
      dir,
    });
  }

  // 4. Metallic Piston Head + Connecting Rod + Flywheel
  const pistonGeo = new THREE.CylinderGeometry(CYL_INNER_R - 0.02, CYL_INNER_R - 0.02, 0.24, 36);
  const pistonMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.85,
  });
  pistonMesh = new THREE.Mesh(pistonGeo, pistonMat);
  pistonMesh.position.y = 1.6;
  pistonMesh.castShadow = true;
  engineGroup.add(pistonMesh);

  const rodGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.0, 12);
  rodMesh = new THREE.Mesh(rodGeo, collarMat);
  rodMesh.castShadow = true;
  engineGroup.add(rodMesh);

  flywheelGroup = new THREE.Group();
  flywheelGroup.position.set(0, cylBaseY + CYL_HEIGHT + 1.25, 0.32);
  const fwRimGeo = new THREE.TorusGeometry(0.68, 0.07, 12, 36);
  const fwRimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.3,
    metalness: 0.78,
  });
  const fwRim = new THREE.Mesh(fwRimGeo, fwRimMat);
  flywheelGroup.add(fwRim);

  const fwSpokeGeo = new THREE.BoxGeometry(1.3, 0.07, 0.05);
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(fwSpokeGeo, collarMat);
    sp.rotation.z = (i * Math.PI) / 3;
    flywheelGroup.add(sp);
  }
  const pinGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.16, 12);
  pinGeo.rotateX(Math.PI / 2);
  crankPinMesh = new THREE.Mesh(pinGeo, fwRimMat);
  crankPinMesh.position.set(0.42, 0, 0);
  flywheelGroup.add(crankPinMesh);
  engineGroup.add(flywheelGroup);

  // 5. Thermal Reservoir Modules Under Cylinder Base (Hot, Adiabatic, Cold)
  hotReservoirGroup = new THREE.Group();
  const hotSlabGeo = new THREE.CylinderGeometry(CYL_INNER_R + 0.04, CYL_INNER_R + 0.08, 0.22, 32);
  const hotSlabMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  const hotSlab = new THREE.Mesh(hotSlabGeo, hotSlabMat);
  hotSlab.position.y = 0.33;
  hotReservoirGroup.add(hotSlab);
  engineGroup.add(hotReservoirGroup);

  coldReservoirGroup = new THREE.Group();
  const coldSlabMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });
  const coldSlab = new THREE.Mesh(hotSlabGeo, coldSlabMat);
  coldSlab.position.y = 0.33;
  coldReservoirGroup.add(coldSlab);
  engineGroup.add(coldReservoirGroup);

  adiabaticShieldGroup = new THREE.Group();
  const shieldMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.85,
    metalness: 0.15,
  });
  const shield = new THREE.Mesh(hotSlabGeo, shieldMat);
  shield.position.y = 0.33;
  const ringGeo = new THREE.TorusGeometry(CYL_INNER_R + 0.09, 0.045, 10, 32);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 0.33;
  adiabaticShieldGroup.add(shield, ring);
  engineGroup.add(adiabaticShieldGroup);

  // Heat-Flow Arrows beneath base
  heatArrowGroup = new THREE.Group();
  heatArrowMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.8,
  });
  const shaftGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.32, 10);
  const headGeo = new THREE.ConeGeometry(0.11, 0.18, 12);
  for (const ax of [-0.55, 0, 0.55]) {
    const arr = new THREE.Group();
    const shaft = new THREE.Mesh(shaftGeo, heatArrowMat);
    shaft.position.y = -0.06;
    const head = new THREE.Mesh(headGeo, heatArrowMat);
    head.position.y = 0.16;
    arr.add(shaft, head);
    arr.position.set(ax, 0.28, CYL_INNER_R + 0.34);
    heatArrowGroup.add(arr);
  }
  engineGroup.add(heatArrowGroup);

  // 6. Live Analog Pressure/Temp Dial on Side Stand
  pressureGaugeCanvas = document.createElement("canvas");
  pressureGaugeCanvas.width = 256;
  pressureGaugeCanvas.height = 256;
  pressureGaugeCtx = pressureGaugeCanvas.getContext("2d");
  pressureGaugeTexture = new THREE.CanvasTexture(pressureGaugeCanvas);
  pressureGaugeTexture.colorSpace = THREE.SRGBColorSpace;
  disposableTextures.push(pressureGaugeTexture);

  const dialGeo = new THREE.PlaneGeometry(1.15, 1.15);
  const dialMat = new THREE.MeshStandardMaterial({
    map: pressureGaugeTexture,
    roughness: 0.3,
  });
  const dialMesh = new THREE.Mesh(dialGeo, dialMat);
  dialMesh.position.set(-1.95, 1.45, 0.35);
  dialMesh.rotation.y = 0.25;
  engineGroup.add(dialMesh);

  disposableGeometries.push(
    basePlateGeo,
    cylCollarGeo,
    pillarGeo,
    topBeamGeo,
    glassGeo,
    gasVolGeo,
    molGeo,
    pistonGeo,
    rodGeo,
    fwRimGeo,
    fwSpokeGeo,
    pinGeo,
    hotSlabGeo,
    ringGeo,
    shaftGeo,
    headGeo,
    dialGeo,
  );
  disposableMaterials.push(
    steelMat,
    collarMat,
    glassMat,
    gasVolumeGlowMat,
    molMat,
    pistonMat,
    fwRimMat,
    hotSlabMat,
    coldSlabMat,
    shieldMat,
    ringMat,
    heatArrowMat,
    dialMat,
  );
}

// =========================================================================
// Polyfork Lab Environment Loader
// =========================================================================
async function loadPolyforkAssets() {
  isLoadingAssets.value = true;
  assetFallbackNotice.value = "";

  const jobs = await Promise.allSettled([
    loadPolyforkModel("/models/polyfork/lab-floor-tile.glb", { targetLength: 4.5, alignBottomToZero: true }),
    loadPolyforkModel("/models/polyfork/lab-bench.glb", { targetLength: 6.4, alignBottomToZero: true }),
    loadPolyforkModel("/models/polyfork/lab-stool.glb", { targetHeight: 1.85, alignBottomToZero: true }),
    loadPolyforkModel("/models/polyfork/oscilloscope-bench-station.glb", { targetLength: 1.8, alignBottomToZero: true }),
    loadPolyforkModel("/models/polyfork/gauge-and-valve-panel.glb", { targetLength: 2.6, alignBottomToZero: true }),
    loadPolyforkModel("/models/polyfork/medical-gas-cylinder.glb", { targetHeight: 2.9, alignBottomToZero: true }),
    loadPolyforkModel("/models/polyfork/teaching-board.glb", { targetLength: 7.4, alignBottomToZero: true }),
    loadPolyforkModel("/models/polyfork/globe-lamp.glb", { targetHeight: 6.5, alignBottomToZero: true }),
  ]);

  if (!scene) {
    isLoadingAssets.value = false;
    return;
  }

  let anyFailed = false;
  const pick = (idx: number, fb: [number, number, number, number]): NormalizedPolyforkModel => {
    const res = jobs[idx];
    if (res && res.status === "fulfilled") {
      loadedPolyforkModels.push(res.value);
      return res.value;
    }
    anyFailed = true;
    const fallback = createFallbackModel(...fb, true);
    loadedPolyforkModels.push(fallback);
    return fallback;
  };

  const floorTile = pick(0, [4.5, 0.2, 4.5, 0x334155]);
  const labBench = pick(1, [6.4, 1.85, 2.4, 0x475569]);
  const labStool = pick(2, [1.1, 1.85, 1.1, 0x64748b]);
  const oscilloscope = pick(3, [1.8, 0.85, 0.7, 0x0ea5e9]);
  const gaugePanel = pick(4, [2.6, 1.8, 0.8, 0x64748b]);
  const gasCylinder = pick(5, [0.85, 2.9, 0.85, 0x10b981]);
  const teachingBoard = pick(6, [7.4, 3.2, 0.4, 0x1e3a5f]);
  const globeLamp = pick(7, [1.3, 6.5, 1.3, 0xfef3c7]);

  if (anyFailed) assetFallbackNotice.value = ui.value.assetFallback;

  const tileY = floorTile.size.y;
  const tileSpan = Math.max(floorTile.size.x, floorTile.size.z);
  for (let gx = -2; gx <= 2; gx++) {
    for (let gz = -2; gz <= 2; gz++) {
      const tile = floorTile.object.clone();
      tile.position.set(gx * tileSpan, 0, gz * tileSpan);
      scene.add(tile);
    }
  }

  labBench.object.position.set(0, tileY, 0);
  scene.add(labBench.object);
  labBench.object.updateMatrixWorld(true);

  const rc = new THREE.Raycaster(new THREE.Vector3(0, tileY + labBench.size.y + 1.0, 0), new THREE.Vector3(0, -1, 0));
  const hits = rc.intersectObject(labBench.object, true);
  benchTopY = hits.length > 0 && hits[0] ? hits[0].point.y : tileY + labBench.size.y;
  if (engineGroup) engineGroup.position.set(0, benchTopY, 0);

  // Oscilloscope on right side of bench
  const rightRc = new THREE.Raycaster(new THREE.Vector3(2.25, tileY + labBench.size.y + 1.0, 0.1), new THREE.Vector3(0, -1, 0));
  const rHits = rightRc.intersectObject(labBench.object, true);
  const scopeY = rHits.length > 0 && rHits[0] ? rHits[0].point.y : benchTopY;
  oscilloscope.object.position.set(2.25, scopeY, 0.1);
  oscilloscope.object.rotation.y = -Math.PI * 0.22;
  scene.add(oscilloscope.object);

  // Surroundings
  teachingBoard.object.position.set(0, tileY, -5.4);
  scene.add(teachingBoard.object);

  labStool.object.position.set(2.4, tileY, 2.2);
  scene.add(labStool.object);

  gaugePanel.object.position.set(-4.8, tileY + 1.1, -2.5);
  gaugePanel.object.rotation.y = Math.PI * 0.28;
  scene.add(gaugePanel.object);

  for (const cx of [-4.2, -3.3]) {
    const cyl = gasCylinder.object.clone();
    cyl.position.set(cx, tileY, -3.8);
    scene.add(cyl);
  }

  for (const lx of [-6.0, 6.0]) {
    const lamp = globeLamp.object.clone();
    lamp.position.set(lx, tileY, -4.6);
    scene.add(lamp);
  }

  syncVisuals(0);
  isLoadingAssets.value = false;
}

// =========================================================================
// Cannon-es Physics & Simulation Stepping
// =========================================================================
function initPhysics() {
  world = new CANNON.World();
  world.gravity.set(0, 0, 0);
  world.broadphase = new CANNON.SAPBroadphase(world);

  // Kinematic piston rigid body synced to thermodynamic volume V(t)
  pistonCannonBody = new CANNON.Body({
    mass: 0,
    type: CANNON.Body.KINEMATIC,
    shape: new CANNON.Cylinder(CYL_INNER_R - 0.02, CYL_INNER_R - 0.02, 0.24, 16),
  });
  pistonCannonBody.position.set(0, 1.5, 0);
  world.addBody(pistonCannonBody);
}

function resetSimulation() {
  cyclePhase.value = 0;
  simTime.value = 0;
  completedCycles.value = 0;
  stepStopTargetPhase = null;
  frameCounter = 0;
  clearLogs();
  logFrame();
  syncVisuals(0);
  initChart();
}

function stepSimulation(dtFrame: number) {
  if (!world) return;
  const dir = isReverse.value ? -1 : 1;
  const dPhase = dir * cycleSpeed.value * 0.65 * dtFrame;
  const prevPhase = cyclePhase.value;
  let nextPhase = prevPhase + dPhase;

  if (stepStopTargetPhase !== null) {
    if ((dir > 0 && nextPhase >= stepStopTargetPhase) || (dir < 0 && nextPhase <= stepStopTargetPhase)) {
      nextPhase = ((stepStopTargetPhase % 4) + 4) % 4;
      stepStopTargetPhase = null;
      isPaused.value = true;
    }
  }

  if (dir > 0 && Math.floor(nextPhase / 4) > Math.floor(prevPhase / 4)) {
    completedCycles.value += 1;
  } else if (dir < 0 && Math.floor(nextPhase / 4) < Math.floor(prevPhase / 4)) {
    completedCycles.value += 1;
  }

  cyclePhase.value = ((nextPhase % 4) + 4) % 4;
  simTime.value += dtFrame;

  // Step Cannon-es world
  world.step(1 / 60, dtFrame, 2);
  syncVisuals(dtFrame);
}

// =========================================================================
// 3D Visual Synchronization
// =========================================================================
function syncVisuals(dtFrame: number) {
  const geom = cycleGeometry.value;
  const st = activeState.value;
  const cylBaseY = 0.5;

  const vSpan = Math.max(0.01, geom.vMax - geom.vMin);
  const vNorm = (st.V - geom.vMin) / vSpan;
  const pistonY = PISTON_MIN_LOCAL_Y + vNorm * (PISTON_MAX_LOCAL_Y - PISTON_MIN_LOCAL_Y);

  if (pistonMesh) {
    pistonMesh.position.y = pistonY;
  }
  if (pistonCannonBody) {
    pistonCannonBody.position.set(0, pistonY, 0);
  }

  // Flywheel & connecting rod kinematics
  const dir = isReverse.value ? -1 : 1;
  if (!isPaused.value) {
    flywheelAngle += dir * cycleSpeed.value * 2.4 * dtFrame;
  }
  if (flywheelGroup) {
    flywheelGroup.rotation.z = flywheelAngle;
  }
  if (rodMesh && flywheelGroup) {
    const fwY = flywheelGroup.position.y;
    const crankPinY = fwY + Math.sin(flywheelAngle) * 0.42;
    const pTopY = pistonY + 0.12;
    const rodLen = Math.max(0.2, crankPinY - pTopY);
    rodMesh.scale.set(1, rodLen, 1);
    rodMesh.position.set(0, pTopY + rodLen / 2, 0);
  }

  // Gas tint & molecular kinetic motion
  const gasCol = tempToGasColor(st.T);
  const chamberGasH = Math.max(0.18, pistonY - 0.12 - cylBaseY);
  if (gasVolumeGlowMesh && gasVolumeGlowMat) {
    gasVolumeGlowMesh.scale.set(1, chamberGasH, 1);
    gasVolumeGlowMesh.position.y = cylBaseY + chamberGasH / 2;
    gasVolumeGlowMat.color.copy(gasCol);
  }

  // Microscopic gas molecules inside [cylBaseY + 0.08, pistonY - 0.18]
  if (gasInstanced) {
    const speedMag = 1.6 * Math.sqrt(st.T / 300);
    const minY = cylBaseY + 0.08;
    const maxY = Math.max(minY + 0.12, pistonY - 0.18);
    const maxR = CYL_INNER_R - 0.1;

    for (let i = 0; i < GAS_PARTICLE_COUNT; i++) {
      const m = gasParticles[i]!;
      if (!isPaused.value) {
        m.pos.addScaledVector(m.dir, speedMag * dtFrame);
      }
      if (m.pos.y < minY) {
        m.pos.y = minY;
        m.dir.y = Math.abs(m.dir.y);
      } else if (m.pos.y > maxY) {
        m.pos.y = maxY;
        m.dir.y = -Math.abs(m.dir.y);
      }
      const rSq = m.pos.x * m.pos.x + m.pos.z * m.pos.z;
      if (rSq > maxR * maxR) {
        const r = Math.sqrt(rSq);
        const nx = m.pos.x / r;
        const nz = m.pos.z / r;
        m.pos.x = nx * maxR;
        m.pos.z = nz * maxR;
        const dot = m.dir.x * nx + m.dir.z * nz;
        if (dot > 0) {
          m.dir.x -= 2 * dot * nx;
          m.dir.z -= 2 * dot * nz;
        }
      }
      dummyMatrix.compose(m.pos, dummyQuat, dummyScale);
      gasInstanced.setMatrixAt(i, dummyMatrix);
      gasInstanced.setColorAt(i, gasCol);
    }
    gasInstanced.instanceMatrix.needsUpdate = true;
    if (gasInstanced.instanceColor) gasInstanced.instanceColor.needsUpdate = true;
  }

  // Thermal Reservoir Contact Switcher under cylinder
  if (hotReservoirGroup && coldReservoirGroup && adiabaticShieldGroup && heatArrowGroup && heatArrowMat) {
    hotReservoirGroup.visible = st.reservoir === "hot";
    coldReservoirGroup.visible = st.reservoir === "cold";
    adiabaticShieldGroup.visible = st.reservoir === "adiabatic";
    heatArrowGroup.visible = st.reservoir !== "adiabatic";

    if (st.reservoir === "hot") {
      heatArrowMat.color.setHex(0xef4444);
      heatArrowMat.emissive.setHex(0xef4444);
      // Engine absorbs Q_H (arrows up); Refrigerator exhausts Q_H (arrows down)
      heatArrowGroup.rotation.z = isReverse.value ? Math.PI : 0;
    } else if (st.reservoir === "cold") {
      heatArrowMat.color.setHex(0x38bdf8);
      heatArrowMat.emissive.setHex(0x38bdf8);
      // Engine rejects Q_C (arrows down); Refrigerator extracts Q_C (arrows up)
      heatArrowGroup.rotation.z = isReverse.value ? 0 : Math.PI;
    }
  }

  drawEngineDial(st.P, geom.pMax, st.T);
}

// =========================================================================
// Controls & Stepper Handlers
// =========================================================================
function setReverseMode(next: boolean) {
  isReverse.value = next;
  stepStopTargetPhase = null;
}

function setGammaMode(next: GammaMode) {
  gammaMode.value = next;
  onParamChange();
}

function onParamChange() {
  if (tempCold.value > tempHot.value - 80) {
    tempCold.value = Math.max(150, tempHot.value - 80);
  }
  stepStopTargetPhase = null;
  initChart();
  syncVisuals(0);
}

function jumpToStroke(sIdx: number) {
  stepStopTargetPhase = null;
  cyclePhase.value = sIdx;
  syncVisuals(0);
  updateChart();
}

function stepOneStroke() {
  const dir = isReverse.value ? -1 : 1;
  const u = cyclePhase.value;
  if (dir > 0) {
    const nextInt = Math.floor(u + 0.02) + 1;
    stepStopTargetPhase = nextInt;
  } else {
    const prevInt = Math.ceil(u - 0.02) - 1;
    stepStopTargetPhase = prevInt;
  }
  isPaused.value = false;
}

function togglePause() {
  isPaused.value = !isPaused.value;
  if (isPaused.value) updateChart();
}

function onChartModeChange() {
  initChart();
}

// =========================================================================
// Logging & CSV Export
// =========================================================================
function clearLogs() {
  logs.length = 0;
}

function logFrame() {
  if (logs.length >= MAX_LOG_SAMPLES) return;
  const st = activeState.value;
  logs.push({
    t: simTime.value,
    cycle: cycleType.value,
    reverse: isReverse.value,
    stroke: st.strokeIdx + 1,
    V_L: st.V,
    P_kPa: st.P,
    T_K: st.T,
    S_J_K: st.S,
    W_cycle_kJ: cycleWorkJ.value / 1000,
    eta: actualEfficiency.value,
  });
}

function downloadCSV(filename: string, header: string[], rows: string[][]) {
  const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportLogsToCSV() {
  const header = [
    "time_s",
    "cycle_type",
    "reverse_mode",
    "stroke",
    "V_L",
    "P_kPa",
    "T_K",
    "deltaS_J_K",
    "W_net_kJ",
    "efficiency",
  ];
  const rows = logs.map((r) => [
    r.t.toFixed(3),
    r.cycle,
    String(r.reverse),
    String(r.stroke),
    r.V_L.toFixed(4),
    r.P_kPa.toFixed(3),
    r.T_K.toFixed(2),
    r.S_J_K.toFixed(4),
    r.W_cycle_kJ.toFixed(4),
    r.eta.toFixed(4),
  ]);
  downloadCSV("carnot-heat-engine-logs.csv", header, rows);
}

function exportChartToCSV() {
  const geom = cycleGeometry.value;
  if (selectedChartMode.value === "pv" || selectedChartMode.value === "ts") {
    const header = ["stroke", "V_L", "P_kPa", "T_K", "deltaS_J_K"];
    const rows: string[][] = [];
    for (const st of geom.strokes) {
      for (const pt of st.points) {
        rows.push([
          String(st.strokeIdx + 1),
          pt.V.toFixed(4),
          pt.P.toFixed(3),
          pt.T.toFixed(2),
          pt.S.toFixed(4),
        ]);
      }
    }
    downloadCSV(
      selectedChartMode.value === "pv" ? "carnot-pv-cycle.csv" : "carnot-ts-diagram.csv",
      header,
      rows,
    );
  } else {
    downloadCSV(
      "carnot-energy-flow.csv",
      ["term", "kJ_per_cycle"],
      [
        ["Q_H", (cycleQH_J.value / 1000).toFixed(4)],
        ["W_net", (cycleWorkJ.value / 1000).toFixed(4)],
        ["Q_C", (cycleQC_J.value / 1000).toFixed(4)],
      ],
    );
  }
}

// =========================================================================
// Chart.js Setup & Real-Time Marker Tracking
// =========================================================================
function initChart() {
  if (!chartCanvasRef.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  const geom = cycleGeometry.value;
  const strokeColors = ["#ef4444", "#f59e0b", "#0ea5e9", "#8b5cf6"];

  let cfg: ChartConfiguration;

  if (selectedChartMode.value === "pv" || selectedChartMode.value === "ts") {
    const isPV = selectedChartMode.value === "pv";
    const datasets = geom.strokes.map((st, idx) => ({
      label: `${ui.value[`labelStroke${idx + 1}` as keyof typeof ui.value]}`,
      data: st.points.map((pt) => ({
        x: isPV ? pt.V : pt.S,
        y: isPV ? pt.P : pt.T,
      })),
      borderColor: strokeColors[idx],
      backgroundColor: "rgba(249, 115, 22, 0.08)",
      borderWidth: 2.3,
      pointRadius: 0,
      tension: 0,
    }));

    const cur = activeState.value;
    datasets.push({
      label: ui.value.labelCurrentPt,
      data: [{ x: isPV ? cur.V : cur.S, y: isPV ? cur.P : cur.T }],
      borderColor: "#ffffff",
      backgroundColor: "#facc15",
      borderWidth: 2,
      pointRadius: 6,
      tension: 0,
    });

    cfg = {
      type: "line",
      data: { datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        scales: {
          x: {
            type: "linear",
            title: { display: true, text: isPV ? ui.value.axisV : ui.value.axisS, font: { size: 10 } },
            ticks: { maxTicksLimit: 6, font: { size: 10 } },
          },
          y: {
            beginAtZero: isPV,
            title: { display: true, text: isPV ? ui.value.axisP : ui.value.axisT, font: { size: 10 } },
            ticks: { font: { size: 10 } },
          },
        },
        plugins: {
          legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 9 } } },
        },
      },
    };
  } else {
    cfg = {
      type: "bar",
      data: {
        labels: [ui.value.barQH, ui.value.barW, ui.value.barQC],
        datasets: [
          {
            label: ui.value.axisKJ,
            data: [
              Number((cycleQH_J.value / 1000).toFixed(3)),
              Number((cycleWorkJ.value / 1000).toFixed(3)),
              Number((cycleQC_J.value / 1000).toFixed(3)),
            ],
            backgroundColor: ["#ef4444", "#10b981", "#0ea5e9"],
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        scales: {
          y: {
            beginAtZero: true,
            title: { display: true, text: ui.value.axisKJ, font: { size: 10 } },
            ticks: { font: { size: 10 } },
          },
          x: { ticks: { font: { size: 10 } } },
        },
        plugins: { legend: { display: false } },
      },
    };
  }

  chartInstance = new Chart(chartCanvasRef.value, cfg);
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;
  if (selectedChartMode.value === "pv" || selectedChartMode.value === "ts") {
    const isPV = selectedChartMode.value === "pv";
    const cur = activeState.value;
    const markerDs = chartInstance.data.datasets[4];
    if (markerDs) {
      markerDs.data = [{ x: isPV ? cur.V : cur.S, y: isPV ? cur.P : cur.T }];
    }
  } else {
    chartInstance.data.datasets[0]!.data = [
      Number((cycleQH_J.value / 1000).toFixed(3)),
      Number((cycleWorkJ.value / 1000).toFixed(3)),
      Number((cycleQC_J.value / 1000).toFixed(3)),
    ];
  }
  chartInstance.update("none");
}

// =========================================================================
// Animation Loop, Camera, Sidebar Resize & Cleanup
// =========================================================================
function animate() {
  animFrameId = requestAnimationFrame(animate);
  if (!renderer || !scene || !camera) return;

  if (!isPaused.value) {
    stepSimulation(1 / 60);
    frameCounter += 1;
    if (frameCounter % 3 === 0) logFrame();
    if (frameCounter % 3 === 0) updateChart();
  }

  controls?.update();
  renderer.render(scene, camera);
}

function resetCameraView() {
  if (!camera || !controls) return;
  const targetY = benchTopY + 2.1;
  controls.target.set(0, targetY, 0);
  const aspect = camera.aspect || 1;
  const aspectScale = aspect < 1.2 ? Math.min(2.1, 1.2 / Math.max(0.45, aspect)) : 1;
  const finalZ = Math.min(controls.maxDistance * 0.9, 6.4 * aspectScale);
  camera.position.set(1.8, targetY + 1.35, finalZ);
  controls.update();
}

function clampSidebarWidth(raw: number): number {
  if (!import.meta.client) return raw;
  const dynamicMax = Math.max(
    MIN_SIDEBAR_WIDTH,
    Math.min(MAX_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH),
  );
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(dynamicMax, raw));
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

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

watch(locale, () => {
  initChart();
});

onMounted(async () => {
  isClient.value = true;
  await nextTick();
  initThree();
  initPhysics();
  resetSimulation();
  await loadPolyforkAssets();
  resetCameraView();
  window.addEventListener("resize", handleWindowResize);
  animate();
});

onBeforeUnmount(() => {
  if (animFrameId !== null) cancelAnimationFrame(animFrameId);
  stopResize();
  window.removeEventListener("resize", handleWindowResize);

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  for (const m of loadedPolyforkModels) m.dispose();
  for (const g of disposableGeometries) g.dispose();
  for (const mat of disposableMaterials) mat.dispose();
  for (const t of disposableTextures) t.dispose();

  controls?.dispose();
  renderer?.dispose();
});
</script>

<style scoped>
::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.35);
  border-radius: 9999px;
}
</style>
