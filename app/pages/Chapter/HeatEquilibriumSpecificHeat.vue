<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Calorimetry & Phase Change Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[290px] max-h-[450px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#0e1626]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
      ></canvas>

      <!-- SSR / Asset Loading Overlay -->
      <div
        v-if="!isClient || isLoadingAssets"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#0e1626]/90 text-slate-200 backdrop-blur-sm"
      >
        <span class="loading loading-spinner loading-md text-amber-400 mr-2"></span>
        <span class="text-xs sm:text-sm">{{ !isClient ? ui.loadingEnv : ui.loadingAssets }}</span>
      </div>

      <!-- Unified Top Overlay Bar: Compact HUD + Quick Actions -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact Thermal HUD -->
        <div
          class="rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[250px]"
        >
          <div
            class="font-bold text-amber-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon name="lucide:flame" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4 items-center">
            <span class="text-slate-300">{{ ui.hudState }}</span>
            <span
              class="font-bold px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] whitespace-nowrap"
              :class="phaseBadge.className"
            >
              {{ phaseBadge.label }}
            </span>
          </div>

          <template v-if="simMode === 'heating'">
            <div class="flex justify-between gap-2 sm:gap-4 text-orange-300">
              <span>{{ ui.hudTemp }}</span>
              <span class="font-bold">{{ currentTemp.toFixed(1) }} °C</span>
            </div>
            <div class="flex justify-between gap-2 sm:gap-4 text-sky-300">
              <span>{{ ui.hudHeat }}</span>
              <span>{{ (heatAddedJ / 1000).toFixed(2) }} kJ</span>
            </div>
            <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
              <div class="flex justify-between gap-4 text-cyan-200">
                <span>{{ ui.hudSolidFrac }}</span>
                <span>{{ (solidFrac * 100).toFixed(0) }}%</span>
              </div>
              <div class="flex justify-between gap-4 text-blue-200">
                <span>{{ ui.hudLiquidFrac }}</span>
                <span>{{ (liquidFrac * 100).toFixed(0) }}%</span>
              </div>
              <div class="flex justify-between gap-4 text-slate-300">
                <span>{{ ui.hudGasFrac }}</span>
                <span>{{ (gasFrac * 100).toFixed(0) }}%</span>
              </div>
            </div>
          </template>

          <template v-else>
            <div class="flex justify-between gap-2 sm:gap-4 text-orange-300">
              <span>T<sub>1</sub> ({{ metalLabel }})</span>
              <span class="font-bold">{{ blockTemp.toFixed(1) }} °C</span>
            </div>
            <div class="flex justify-between gap-2 sm:gap-4 text-sky-300">
              <span>T<sub>2</sub> ({{ bathLabel }})</span>
              <span class="font-bold">{{ bathTemp.toFixed(1) }} °C</span>
            </div>
            <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
              <div class="flex justify-between gap-4 text-emerald-300">
                <span>T<sub>eq</sub> ({{ ui.hudTheory }})</span>
                <span class="font-bold">{{ theoreticalTeq.toFixed(1) }} °C</span>
              </div>
              <div class="flex justify-between gap-4 text-rose-200">
                <span>Q<sub>{{ ui.hudLost }}</sub> / Q<sub>{{ ui.hudGained }}</sub></span>
                <span>{{ (heatLostJ / 1000).toFixed(2) }} / {{ (heatGainedJ / 1000).toFixed(2) }} kJ</span>
              </div>
            </div>
          </template>
        </div>

        <!-- Quick Actions -->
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
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border bg-amber-600/90 text-white border-amber-400/50 hover:bg-amber-500"
            :title="ui.restartTitle"
            @click="resetSimulation"
          >
            <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.resetShort }}</span>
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

      <!-- Unified Bottom Overlay Bar: Fallback Notice + Status Banner + Temperature Legend -->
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
            v-if="isCompleted"
            class="flex items-center gap-1.5 rounded-xl bg-emerald-950/90 text-emerald-200 backdrop-blur-sm px-2.5 py-1.5 text-[10px] sm:text-xs font-mono border border-emerald-400/50 shadow-lg"
          >
            <Icon name="lucide:check-circle-2" class="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>{{ simMode === 'heating' ? ui.heatingCompleteBanner : ui.equilibriumReachedBanner }}</span>
          </div>
          <div
            v-else-if="simMode === 'heating' && (isMeltingPlateau || isBoilingPlateau)"
            class="flex items-center gap-1.5 rounded-xl bg-amber-950/90 text-amber-200 backdrop-blur-sm px-2.5 py-1.5 text-[10px] sm:text-xs font-mono border border-amber-400/50 shadow-lg"
          >
            <Icon name="lucide:thermometer" class="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span>{{ isMeltingPlateau ? ui.meltingPlateauBanner : ui.boilingPlateauBanner }}</span>
          </div>
        </div>

        <!-- Thermal Color Legend -->
        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/78 text-slate-100 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] font-mono shadow border border-white/10"
        >
          <div class="flex items-center justify-between gap-3 mb-1 text-slate-300">
            <span>{{ ui.legendTemp }}</span>
            <span>{{ simMode === 'heating' ? `${currentTemp.toFixed(0)} °C` : `${blockTemp.toFixed(0)} → ${bathTemp.toFixed(0)} °C` }}</span>
          </div>
          <div
            class="h-1.5 sm:h-2 w-32 sm:w-40 rounded-full"
            style="
              background: linear-gradient(
                90deg,
                #38bdf8 0%,
                #22d3ee 28%,
                #34d399 52%,
                #f59e0b 76%,
                #ef4444 100%
              );
            "
          ></div>
          <div class="flex justify-between text-[9px] text-slate-400 mt-0.5">
            <span>{{ ui.legendCold }}</span>
            <span>{{ ui.legendWarm }}</span>
            <span>{{ ui.legendHot }}</span>
          </div>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog class="modal" :class="{ 'modal-open': showHelpModal }">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6">
          <div class="flex items-center justify-between gap-2 mb-3">
            <h3 class="text-base sm:text-lg font-bold flex items-center gap-2">
              <Icon name="lucide:book-open" class="h-5 w-5 text-amber-500" />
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
                  :formula="'Q = m \\cdot s \\cdot \\Delta T, \\qquad \\frac{dT}{dQ} = \\frac{1}{m s}'"
                  :inline="false"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpEq1Desc }}</p>
            </div>

            <div class="rounded-xl bg-base-200/80 p-3 border border-base-300 space-y-2">
              <div class="font-bold text-secondary">{{ ui.helpEq2Title }}</div>
              <div class="overflow-x-auto">
                <MathLatex
                  :formula="'Q = m \\cdot L_f \\; (0^\\circ\\text{C}), \\qquad Q = m \\cdot L_v \\; (100^\\circ\\text{C})'"
                  :inline="false"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpEq2Desc }}</p>
            </div>

            <div class="rounded-xl bg-base-200/80 p-3 border border-base-300 space-y-2">
              <div class="font-bold text-accent">{{ ui.helpEq3Title }}</div>
              <div class="overflow-x-auto">
                <MathLatex
                  :formula="'\\sum Q_{\\text{abs}} = \\sum Q_{\\text{rel}} \\implies m_1 s_1 (T_{1,0} - T_{\\text{eq}}) = m_2 s_2 (T_{\\text{eq}} - T_{2,0})'"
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
                  Lab Floor Tile, Lab Bench, Lab Stool, Oscilloscope Bench Station, Gauge &amp; Valve Panel, Teaching Board, Globe Lamp —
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
          <Icon name="lucide:thermometer" class="h-4 w-4 text-amber-500 shrink-0" />
          <h2 class="font-bold text-sm truncate">{{ ui.sidebarTitle }}</h2>
        </div>
        <span class="badge badge-sm badge-outline font-mono shrink-0">
          {{ simMode === 'heating' ? `${currentTemp.toFixed(1)}°C` : `Tₑq ${theoreticalTeq.toFixed(1)}°C` }}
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
            <!-- Mode Selector -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/75">{{ ui.modeSelectLabel }}</div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs gap-1"
                  :class="simMode === 'heating' ? 'btn-primary' : 'btn-outline'"
                  @click="setMode('heating')"
                >
                  <Icon name="lucide:flame" class="h-3.5 w-3.5" />
                  <span class="truncate">{{ ui.modeHeating }}</span>
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs gap-1"
                  :class="simMode === 'equilibrium' ? 'btn-primary' : 'btn-outline'"
                  @click="setMode('equilibrium')"
                >
                  <Icon name="lucide:scale" class="h-3.5 w-3.5" />
                  <span class="truncate">{{ ui.modeEquilibrium }}</span>
                </button>
              </div>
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

            <!-- HEATING MODE CONTROLS -->
            <template v-if="simMode === 'heating'">
              <!-- Quick Phase Jumps -->
              <div class="space-y-1.5">
                <div class="text-xs font-semibold text-base-content/75 flex items-center gap-1">
                  <Icon name="lucide:fast-forward" class="h-3.5 w-3.5 text-amber-500" />
                  {{ ui.phaseJumpLabel }}
                </div>
                <div class="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    class="btn btn-outline btn-xs h-7 lg:h-6 min-h-0 px-1.5 text-[10px] truncate"
                    @click="jumpToPhase('melting')"
                  >
                    {{ ui.jumpMelting }} ({{ activeSubstance.meltT.toFixed(0) }}°C)
                  </button>
                  <button
                    type="button"
                    class="btn btn-outline btn-xs h-7 lg:h-6 min-h-0 px-1.5 text-[10px] truncate"
                    @click="jumpToPhase('boiling')"
                  >
                    {{ ui.jumpBoiling }} ({{ activeSubstance.boilT.toFixed(0) }}°C)
                  </button>
                </div>
              </div>

              <div class="divider my-0"></div>

              <!-- Substance Selector -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-semibold">{{ ui.substanceLabel }}</span>
                  <span class="label-text-alt font-mono text-[10px] text-primary">
                    s = {{ activeSubstance.sLiquid.toFixed(2) }} J/(g·°C)
                  </span>
                </label>
                <select
                  v-model="heatingSubstanceId"
                  class="select select-bordered select-sm lg:select-xs w-full"
                  @change="onHeatingSubstanceChange"
                >
                  <option v-for="sub in substanceOptions" :key="sub.id" :value="sub.id">
                    {{ isZh ? sub.nameZh : sub.nameEn }}
                  </option>
                </select>
              </div>

              <!-- Mass m -->
              <div class="space-y-1">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold">{{ ui.massLabel }} (m)</span>
                  <span class="font-mono text-[11px] font-bold">{{ heatingMassG.toFixed(0) }} g</span>
                </div>
                <input
                  v-model.number="heatingMassG"
                  type="range"
                  min="50"
                  max="500"
                  step="10"
                  class="range range-info range-sm lg:range-xs w-full"
                  @input="onHeatingParamChange"
                />
              </div>

              <!-- Initial Temperature T0 -->
              <div class="space-y-1">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold">{{ ui.initialTempLabel }} (T₀)</span>
                  <span class="font-mono text-[11px] font-bold">{{ heatingInitT.toFixed(0) }} °C</span>
                </div>
                <input
                  v-model.number="heatingInitT"
                  type="range"
                  :min="initTMin"
                  :max="initTMax"
                  step="5"
                  class="range range-secondary range-sm lg:range-xs w-full"
                  @input="onHeatingParamChange"
                />
              </div>

              <!-- Heating Power P -->
              <div class="space-y-1">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold text-amber-600 dark:text-amber-400">{{ ui.powerLabel }} (P)</span>
                  <span class="font-mono text-[11px] font-bold">{{ heatingPowerW.toFixed(0) }} W</span>
                </div>
                <input
                  v-model.number="heatingPowerW"
                  type="range"
                  min="100"
                  max="2000"
                  step="50"
                  class="range range-warning range-sm lg:range-xs w-full"
                />
              </div>

              <!-- Time Speed Multiplier -->
              <div class="space-y-1">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold">{{ ui.timeScaleLabel }}</span>
                  <span class="font-mono text-[11px] font-bold">{{ timeScale.toFixed(0) }}×</span>
                </div>
                <input
                  v-model.number="timeScale"
                  type="range"
                  min="1"
                  max="40"
                  step="1"
                  class="range range-accent range-sm lg:range-xs w-full"
                />
              </div>
            </template>

            <!-- EQUILIBRIUM MODE CONTROLS -->
            <template v-else>
              <!-- Presets -->
              <div class="space-y-1.5">
                <div class="text-xs font-semibold text-base-content/75 flex items-center gap-1">
                  <Icon name="lucide:sparkles" class="h-3.5 w-3.5 text-amber-500" />
                  {{ ui.presetsLabel }}
                </div>
                <div class="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    class="btn btn-outline btn-xs h-7 lg:h-6 min-h-0 px-1.5 text-[10px] truncate"
                    @click="applyEquilibriumPreset('copperWater')"
                  >
                    {{ ui.presetCuWater }}
                  </button>
                  <button
                    type="button"
                    class="btn btn-outline btn-xs h-7 lg:h-6 min-h-0 px-1.5 text-[10px] truncate"
                    @click="applyEquilibriumPreset('alWater')"
                  >
                    {{ ui.presetAlWater }}
                  </button>
                </div>
              </div>

              <div class="divider my-0"></div>

              <!-- Object 1: Hot Metal Block -->
              <div class="rounded-lg bg-base-200/75 p-2 border border-base-300 space-y-2">
                <div class="text-xs font-bold text-orange-500 flex items-center justify-between">
                  <span>{{ ui.object1Title }}</span>
                  <span class="font-mono text-[10px]">s₁ = {{ metalSpec.sSolid.toFixed(3) }} J/(g·°C)</span>
                </div>
                <select
                  v-model="metalId"
                  class="select select-bordered select-sm lg:select-xs w-full"
                  @change="resetSimulation"
                >
                  <option value="copper">{{ isZh ? '銅塊 (Copper)' : 'Copper Block' }}</option>
                  <option value="iron">{{ isZh ? '鐵塊 (Iron)' : 'Iron Block' }}</option>
                  <option value="aluminum">{{ isZh ? '鋁塊 (Aluminum)' : 'Aluminum Block' }}</option>
                </select>
                <div class="space-y-0.5">
                  <div class="flex justify-between text-[11px] font-mono">
                    <span>m₁</span>
                    <span class="font-bold">{{ metalMassG.toFixed(0) }} g</span>
                  </div>
                  <input
                    v-model.number="metalMassG"
                    type="range"
                    min="50"
                    max="500"
                    step="10"
                    class="range range-warning range-sm lg:range-xs w-full"
                    @input="resetSimulation"
                  />
                </div>
                <div class="space-y-0.5">
                  <div class="flex justify-between text-[11px] font-mono">
                    <span>T₁,₀</span>
                    <span class="font-bold">{{ metalInitT.toFixed(0) }} °C</span>
                  </div>
                  <input
                    v-model.number="metalInitT"
                    type="range"
                    min="30"
                    max="350"
                    step="5"
                    class="range range-error range-sm lg:range-xs w-full"
                    @input="resetSimulation"
                  />
                </div>
              </div>

              <!-- Object 2: Liquid Bath in Beaker -->
              <div class="rounded-lg bg-base-200/75 p-2 border border-base-300 space-y-2">
                <div class="text-xs font-bold text-sky-500 flex items-center justify-between">
                  <span>{{ ui.object2Title }}</span>
                  <span class="font-mono text-[10px]">s₂ = {{ bathSpec.sLiquid.toFixed(3) }} J/(g·°C)</span>
                </div>
                <select
                  v-model="bathId"
                  class="select select-bordered select-sm lg:select-xs w-full"
                  @change="resetSimulation"
                >
                  <option value="water">{{ isZh ? '水 (Water)' : 'Water' }}</option>
                  <option value="ethanol">{{ isZh ? '酒精 (Ethanol)' : 'Ethanol' }}</option>
                </select>
                <div class="space-y-0.5">
                  <div class="flex justify-between text-[11px] font-mono">
                    <span>m₂</span>
                    <span class="font-bold">{{ bathMassG.toFixed(0) }} g</span>
                  </div>
                  <input
                    v-model.number="bathMassG"
                    type="range"
                    min="50"
                    max="500"
                    step="10"
                    class="range range-info range-sm lg:range-xs w-full"
                    @input="resetSimulation"
                  />
                </div>
                <div class="space-y-0.5">
                  <div class="flex justify-between text-[11px] font-mono">
                    <span>T₂,₀</span>
                    <span class="font-bold">{{ bathInitT.toFixed(0) }} °C</span>
                  </div>
                  <input
                    v-model.number="bathInitT"
                    type="range"
                    min="0"
                    max="70"
                    step="1"
                    class="range range-info range-sm lg:range-xs w-full"
                    @input="resetSimulation"
                  />
                </div>
              </div>

              <!-- Heat Transfer Rate -->
              <div class="space-y-1">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold">{{ ui.transferRateLabel }}</span>
                  <span class="font-mono text-[11px] font-bold">{{ heatConductance.toFixed(0) }} W/K</span>
                </div>
                <input
                  v-model.number="heatConductance"
                  type="range"
                  min="15"
                  max="120"
                  step="5"
                  class="range range-accent range-sm lg:range-xs w-full"
                />
              </div>
            </template>
          </div>
        </div>

        <!-- PANEL 2: Analysis Charts (Live Real-Time) -->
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
                <template v-if="simMode === 'heating'">
                  <option value="TvsQ">{{ ui.chartOptTvsQ }}</option>
                  <option value="TvsT">{{ ui.chartOptTvsTime }}</option>
                  <option value="phaseFrac">{{ ui.chartOptPhase }}</option>
                </template>
                <template v-else>
                  <option value="eqTemp">{{ ui.chartOptEqTemp }}</option>
                  <option value="eqHeat">{{ ui.chartOptEqHeat }}</option>
                </template>
              </select>
            </div>

            <div class="h-60 sm:h-64 lg:h-52 w-full rounded-lg border border-base-300 bg-base-200/50 p-2">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <p class="text-[11px] text-base-content/65 leading-snug">
              {{ chartDescription }}
            </p>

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
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataTime }}</div>
                <div class="font-bold">{{ simTime.toFixed(1) }} s</div>
              </div>

              <template v-if="simMode === 'heating'">
                <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                  <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataTemp }}</div>
                  <div class="font-bold text-orange-500">{{ currentTemp.toFixed(2) }} °C</div>
                </div>
                <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                  <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataTotalQ }}</div>
                  <div class="font-bold text-sky-500">{{ (heatAddedJ / 1000).toFixed(2) }} kJ</div>
                </div>
                <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                  <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataPower }}</div>
                  <div class="font-bold text-amber-500">{{ heatingPowerW.toFixed(0) }} W</div>
                </div>
                <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                  <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataSensibleQ }}</div>
                  <div class="font-bold">{{ (sensibleHeatJ / 1000).toFixed(2) }} kJ</div>
                </div>
                <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                  <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataLatentQ }}</div>
                  <div class="font-bold">{{ (latentHeatJ / 1000).toFixed(2) }} kJ</div>
                </div>
              </template>

              <template v-else>
                <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                  <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataTeq }}</div>
                  <div class="font-bold text-emerald-500">{{ theoreticalTeq.toFixed(2) }} °C</div>
                </div>
                <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                  <div class="text-[10px] text-base-content/60 font-sans">T₁ ({{ metalLabel }})</div>
                  <div class="font-bold text-orange-500">{{ blockTemp.toFixed(2) }} °C</div>
                </div>
                <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                  <div class="text-[10px] text-base-content/60 font-sans">T₂ ({{ bathLabel }})</div>
                  <div class="font-bold text-sky-500">{{ bathTemp.toFixed(2) }} °C</div>
                </div>
                <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                  <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataQlost }}</div>
                  <div class="font-bold text-rose-500">{{ (heatLostJ / 1000).toFixed(3) }} kJ</div>
                </div>
                <div class="rounded-lg bg-base-200/75 p-2 border border-base-300">
                  <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataQgained }}</div>
                  <div class="font-bold text-emerald-500">{{ (heatGainedJ / 1000).toFixed(3) }} kJ</div>
                </div>
              </template>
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
// Types & Substance Data
// =========================================================================
type SimMode = "heating" | "equilibrium";
type MobilePanelTab = "control" | "chart" | "data";
type SubstanceId = "water" | "ethanol" | "aluminum" | "iron" | "copper";
type MetalId = "copper" | "iron" | "aluminum";
type BathId = "water" | "ethanol";
type ChartMode = "TvsQ" | "TvsT" | "phaseFrac" | "eqTemp" | "eqHeat";

interface SubstanceSpec {
  id: SubstanceId;
  nameEn: string;
  nameZh: string;
  sSolid: number; // J / (g * °C)
  sLiquid: number;
  sGas: number;
  meltT: number; // °C
  boilT: number; // °C
  Lf: number; // J / g
  Lv: number; // J / g
  defaultInitT: number;
  maxTargetT: number;
  liquidColor: number;
  solidColor: number;
}

interface CurvePoint {
  t: number;
  qKJ: number;
  temp: number;
  temp2: number;
  qLostKJ: number;
  qGainedKJ: number;
}

interface LogSample {
  t: number;
  mode: SimMode;
  temp1: number;
  temp2: number;
  qAddedKJ: number;
  qLostKJ: number;
  qGainedKJ: number;
  solidFrac: number;
  liquidFrac: number;
  gasFrac: number;
  phase: string;
}

const SUBSTANCES: Record<SubstanceId, SubstanceSpec> = {
  water: {
    id: "water",
    nameEn: "Water (H₂O)",
    nameZh: "水 (H₂O)",
    sSolid: 2.09,
    sLiquid: 4.184,
    sGas: 2.01,
    meltT: 0,
    boilT: 100,
    Lf: 334,
    Lv: 2260,
    defaultInitT: -20,
    maxTargetT: 140,
    liquidColor: 0x38bdf8,
    solidColor: 0xdbeafe,
  },
  ethanol: {
    id: "ethanol",
    nameEn: "Ethanol (C₂H₅OH)",
    nameZh: "酒精 (C₂H₅OH)",
    sSolid: 1.6,
    sLiquid: 2.44,
    sGas: 1.43,
    meltT: -114,
    boilT: 78.4,
    Lf: 109,
    Lv: 841,
    defaultInitT: -10,
    maxTargetT: 115,
    liquidColor: 0xa5f3fc,
    solidColor: 0xe0f2fe,
  },
  aluminum: {
    id: "aluminum",
    nameEn: "Aluminum (Al)",
    nameZh: "鋁 (Al)",
    sSolid: 0.897,
    sLiquid: 1.18,
    sGas: 0.77,
    meltT: 660,
    boilT: 2470,
    Lf: 397,
    Lv: 10870,
    defaultInitT: 25,
    maxTargetT: 780,
    liquidColor: 0xe2e8f0,
    solidColor: 0xcbd5e1,
  },
  iron: {
    id: "iron",
    nameEn: "Iron (Fe)",
    nameZh: "鐵 (Fe)",
    sSolid: 0.449,
    sLiquid: 0.82,
    sGas: 0.45,
    meltT: 1538,
    boilT: 2862,
    Lf: 247,
    Lv: 6090,
    defaultInitT: 25,
    maxTargetT: 1660,
    liquidColor: 0xfb923c,
    solidColor: 0x64748b,
  },
  copper: {
    id: "copper",
    nameEn: "Copper (Cu)",
    nameZh: "銅 (Cu)",
    sSolid: 0.385,
    sLiquid: 0.49,
    sGas: 0.39,
    meltT: 1085,
    boilT: 2562,
    Lf: 205,
    Lv: 4730,
    defaultInitT: 25,
    maxTargetT: 1200,
    liquidColor: 0xf97316,
    solidColor: 0xd97706,
  },
};

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const MAX_CHART_POINTS = 480;
const MAX_LOG_SAMPLES = 4000;

// =========================================================================
// i18n
// =========================================================================
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        loadingEnv: "正在初始化物理引擎...",
        loadingAssets: "正在載入實驗室 3D 模型...",
        assetFallback: "部分 3D 模型載入失敗，已自動切換為幾何替代模型。",
        hudTitle: "熱學實驗室",
        hudState: "目前狀態",
        hudTemp: "溫度 T",
        hudHeat: "累積吸熱 Q",
        hudSolidFrac: "固相比例",
        hudLiquidFrac: "液相比例",
        hudGasFrac: "氣相比例",
        hudTheory: "理論平衡",
        hudLost: "放",
        hudGained: "吸",
        pause: "暫停模擬",
        resume: "繼續模擬",
        pauseShort: "暫停",
        resumeShort: "繼續",
        restartTitle: "重置並重新開始",
        resetShort: "重置",
        resetCameraTitle: "重設視角",
        helpTitle: "物理解說與操作說明",
        heatingCompleteBanner: "已完成設定溫度區間加熱曲線！",
        equilibriumReachedBanner: "已達熱平衡！兩物體溫度一致且 ΣQ吸 = ΣQ放。",
        meltingPlateauBanner: "熔化潛熱平台：吸熱用於打斷晶格鍵結，溫度維持固定！",
        boilingPlateauBanner: "汽化潛熱平台：持續加熱使液體轉為氣體，溫度維持沸點不變！",
        legendTemp: "溫度色階",
        legendCold: "低溫",
        legendWarm: "溫熱",
        legendHot: "高溫",
        sidebarTitle: "熱平衡與相變化",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "實驗控制面板",
        modeSelectLabel: "模擬模式",
        modeHeating: "定功率加熱",
        modeEquilibrium: "混合熱平衡",
        restartBtn: "重新開始",
        phaseJumpLabel: "一鍵跳轉相變觀察",
        jumpMelting: "冰水共存",
        jumpBoiling: "沸騰汽化",
        substanceLabel: "加熱物質",
        massLabel: "物質質量",
        initialTempLabel: "初始溫度",
        powerLabel: "加熱功率",
        timeScaleLabel: "時間加速倍率",
        presetsLabel: "經典題型預設",
        presetCuWater: "200°C 銅塊入水",
        presetAlWater: "250°C 鋁塊入水",
        object1Title: "高溫金屬塊 (物體 1)",
        object2Title: "冷液體槽 (物體 2)",
        transferRateLabel: "熱交換導熱係數",
        chartPanel: "即時分析圖表",
        plotTypeLabel: "圖表類型",
        chartOptTvsQ: "五段式加熱曲線 T(Q)",
        chartOptTvsTime: "溫度-時間曲線 T(t)",
        chartOptPhase: "三相質量比例 (%)",
        chartOptEqTemp: "雙物體溫度收斂曲線 T(t)",
        chartOptEqHeat: "吸熱與放熱累積 Q(t)",
        exportChartCsv: "匯出圖表數據 (CSV)",
        liveDataPanel: "即時物理數據",
        dataTime: "模擬時間 t",
        dataTemp: "當前溫度 T",
        dataTotalQ: "總吸熱量 Q",
        dataPower: "加熱功率 P",
        dataSensibleQ: "顯熱 Q = msΔT",
        dataLatentQ: "潛熱 Q = mL",
        dataTeq: "理論平衡溫度 Tₑq",
        dataQlost: "金屬放熱 Q放",
        dataQgained: "液體吸熱 Q吸",
        exportSimCsv: "匯出完整模擬日誌 (CSV)",
        dragResizeTitle: "拖曳調整側欄寬度",
        helpModalTitle: "熱平衡、比熱與相變化原理解說",
        helpIntro:
          "本模擬結合 3D 燒杯實驗、Cannon-es 物理浮力與即時圖表，協助釐清「吸熱」與「升溫」的區別，並驗證熱量交換平衡。",
        helpEq1Title: "1. 顯熱與比熱（斜率段）",
        helpEq1Desc:
          "單一物相升溫時溫度隨熱量線性上升；斜率 1/(ms) 越小，代表物質比熱越大（例如水比金屬更難升溫）。",
        helpEq2Title: "2. 潛熱與相變（水平平台段）",
        helpEq2Desc:
          "在熔點與沸點時，輸入的熱能全部用於克服分子間作用力改變物相（熔化熱 Lf 與汽化熱 Lv），因此溫度計讀數保持不變。",
        helpEq3Title: "3. 絕熱混合熱平衡",
        helpEq3Desc:
          "高溫金屬塊投入冷水中後，熱量自高溫流向低溫直到兩者同溫，滿足能量守恆 ΣQ吸 = ΣQ放。",
        helpControlsTitle: "操作小提示",
        helpCtrl1: "在「定功率加熱」中點擊「冰水共存」或「沸騰汽化」，可直接觀察潛熱平台與氣泡／冰塊變化。",
        helpCtrl2: "調整加熱功率 P 時，T(t) 時間斜率會變陡，但 T(Q) 圖的各階段所需總熱量完全不變。",
        helpCtrl3: "拖曳 3D 畫面可旋轉觀察側面溫度計液柱高度與燒杯內浮冰／沸騰現象。",
        creditsTitle: "3D 模型授權資訊 (CC BY 4.0)",
        creditsDesc: "實驗室環境低多邊形 3D 資產來自 Polyfork（CC BY 4.0）：",
        closeBtn: "關閉",
        phaseSolid: "固態",
        phaseMelting: "固液共存 (熔化)",
        phaseLiquid: "液態",
        phaseBoiling: "液氣共存 (沸騰)",
        phaseGas: "氣態",
        phaseTransferring: "熱傳遞中",
        phaseEquilibrium: "已達熱平衡",
        axisQ: "累積熱量 Q (kJ)",
        axisTime: "時間 t (s)",
        axisTemp: "溫度 T (°C)",
        axisPct: "質量比例 (%)",
        labelLiveCurve: "即時加熱曲線 T(Q)",
        labelRefCurve: "理論五段曲線",
        labelTempTime: "溫度 T(t)",
        labelT1: "金屬 T₁(t)",
        labelT2: "液體 T₂(t)",
        labelTeqLine: "平衡溫度 Tₑq",
        labelQLost: "金屬放熱 Q放 (kJ)",
        labelQGained: "液體吸熱 Q吸 (kJ)",
        chartDescHeatingQ: "實線為即時追蹤溫度；斜率 = 1/(ms)，水平平台寬度 = mL。",
        chartDescHeatingT: "提高功率 P 會加速升溫（斜率變大），但不改變相變所需的總熱量 Q。",
        chartDescPhase: "即時顯示燒杯內固相、液相與氣相的質量百分比。",
        chartDescEqT: "高溫金屬與冷液體依牛頓熱交換曲線收斂至共同平衡溫度 Tₑq。",
        chartDescEqQ: "在理想絕熱卡計中，高溫物體放出的總熱量等於低溫物體吸收的總熱量。",
      }
    : {
        loadingEnv: "Initializing physics engine...",
        loadingAssets: "Loading 3D laboratory assets...",
        assetFallback: "Some 3D models failed to load; geometric fallbacks are active.",
        hudTitle: "Thermal Lab",
        hudState: "State",
        hudTemp: "Temp T",
        hudHeat: "Heat Q",
        hudSolidFrac: "Solid",
        hudLiquidFrac: "Liquid",
        hudGasFrac: "Gas / Vapor",
        hudTheory: "Theory",
        hudLost: "rel",
        hudGained: "abs",
        pause: "Pause Simulation",
        resume: "Resume Simulation",
        pauseShort: "Pause",
        resumeShort: "Resume",
        restartTitle: "Reset and Restart",
        resetShort: "Reset",
        resetCameraTitle: "Reset Camera View",
        helpTitle: "Physics Guide & Controls",
        heatingCompleteBanner: "Target heating curve range completed!",
        equilibriumReachedBanner: "Thermal equilibrium reached! T₁ = T₂ and ΣQ_abs = ΣQ_rel.",
        meltingPlateauBanner: "Latent heat of fusion: added heat breaks lattice bonds at constant T!",
        boilingPlateauBanner: "Latent heat of vaporization: boiling converts liquid to vapor at constant T!",
        legendTemp: "Temp Scale",
        legendCold: "Cold",
        legendWarm: "Warm",
        legendHot: "Hot",
        sidebarTitle: "Heat & Phase Change",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        modeSelectLabel: "Simulation Mode",
        modeHeating: "Heating Curve",
        modeEquilibrium: "Calorimetry",
        restartBtn: "Restart",
        phaseJumpLabel: "Jump to Phase Transition",
        jumpMelting: "Melting",
        jumpBoiling: "Boiling",
        substanceLabel: "Substance",
        massLabel: "Mass",
        initialTempLabel: "Initial Temp",
        powerLabel: "Heater Power",
        timeScaleLabel: "Time Speed",
        presetsLabel: "Classic Presets",
        presetCuWater: "200°C Cu → Water",
        presetAlWater: "250°C Al → Water",
        object1Title: "Hot Metal Block (Body 1)",
        object2Title: "Coolant Bath (Body 2)",
        transferRateLabel: "Heat Exchange Rate",
        chartPanel: "Analysis Charts",
        plotTypeLabel: "Plot Variable",
        chartOptTvsQ: "5-Stage Heating Curve T(Q)",
        chartOptTvsTime: "Temperature vs Time T(t)",
        chartOptPhase: "Phase Mass Fractions (%)",
        chartOptEqTemp: "Convergence T₁(t) & T₂(t)",
        chartOptEqHeat: "Heat Lost vs Gained Q(t)",
        exportChartCsv: "Export Chart Data (CSV)",
        liveDataPanel: "Live Data",
        dataTime: "Sim Time t",
        dataTemp: "Current Temp T",
        dataTotalQ: "Total Heat Q",
        dataPower: "Heater Power P",
        dataSensibleQ: "Sensible msΔT",
        dataLatentQ: "Latent mL",
        dataTeq: "Equilibrium Tₑq",
        dataQlost: "Heat Released",
        dataQgained: "Heat Absorbed",
        exportSimCsv: "Export Full Log (CSV)",
        dragResizeTitle: "Drag to resize sidebar",
        helpModalTitle: "Specific Heat, Phase Change & Thermal Equilibrium",
        helpIntro:
          "This simulation pairs a 3D calorimeter beaker, Cannon-es buoyancy physics, and real-time plots to distinguish temperature rise from latent phase transitions.",
        helpEq1Title: "1. Sensible Heat & Specific Heat (Sloped Segments)",
        helpEq1Desc:
          "Within a single phase, temperature rises linearly with added heat. A larger specific heat s yields a gentler slope 1/(ms).",
        helpEq2Title: "2. Latent Heat & Phase Plateaus (Flat Segments)",
        helpEq2Desc:
          "At the melting and boiling points, energy breaks intermolecular bonds (Lf, Lv) while temperature remains constant.",
        helpEq3Title: "3. Calorimetry & Thermal Equilibrium",
        helpEq3Desc:
          "When a hot block enters a cooler liquid, heat flows until T₁ = T₂ = Tₑq, conserving total thermal energy.",
        helpControlsTitle: "Interaction Tips",
        helpCtrl1: "Use the Melting / Boiling quick-jump buttons in Heating Curve mode to inspect latent heat plateaus.",
        helpCtrl2: "Changing power P alters T(t) speed, while the T(Q) curve energy milestones remain invariant.",
        helpCtrl3: "Orbit the 3D scene to inspect the thermometer column, shrinking ice cubes, boiling bubbles, and rising vapor.",
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsDesc: "Low-poly laboratory environment props from Polyfork (CC BY 4.0):",
        closeBtn: "Close",
        phaseSolid: "Solid",
        phaseMelting: "Melting Coexistence",
        phaseLiquid: "Liquid",
        phaseBoiling: "Boiling Coexistence",
        phaseGas: "Gas / Vapor",
        phaseTransferring: "Heat Exchanging",
        phaseEquilibrium: "Equilibrium Reached",
        axisQ: "Heat Added Q (kJ)",
        axisTime: "Time t (s)",
        axisTemp: "Temperature T (°C)",
        axisPct: "Mass Fraction (%)",
        labelLiveCurve: "Live Heating Curve T(Q)",
        labelRefCurve: "Theoretical 5-Stage",
        labelTempTime: "Temperature T(t)",
        labelT1: "Metal T₁(t)",
        labelT2: "Liquid T₂(t)",
        labelTeqLine: "Equilibrium Tₑq",
        labelQLost: "Heat Released Q_rel (kJ)",
        labelQGained: "Heat Absorbed Q_abs (kJ)",
        chartDescHeatingQ: "Solid curve tracks live T(Q); slopes equal 1/(ms) and flat plateaus span mL.",
        chartDescHeatingT: "Higher power P steepens T(t), but total heat Q needed for each phase stays unchanged.",
        chartDescPhase: "Live breakdown of solid, liquid, and vapor mass percentages inside the beaker.",
        chartDescEqT: "Temperatures converge exponentially toward the exact calorimetry equilibrium Tₑq.",
        chartDescEqQ: "In an insulated calorimeter, heat released by the metal equals heat absorbed by the bath.",
      },
);

// =========================================================================
// Reactive Simulation Parameters & State
// =========================================================================
const isClient = ref(false);
const isLoadingAssets = ref(true);
const assetFallbackNotice = ref("");
const showHelpModal = ref(false);
const isPaused = ref(false);
const isCompleted = ref(false);

const sidebarWidth = ref(350);
const activeMobileTab = ref<MobilePanelTab>("control");

const simMode = ref<SimMode>("heating");
const heatingSubstanceId = ref<SubstanceId>("water");
const heatingMassG = ref(100);
const heatingInitT = ref(-20);
const heatingPowerW = ref(500);
const timeScale = ref(16);

const metalId = ref<MetalId>("copper");
const metalMassG = ref(200);
const metalInitT = ref(200);
const bathId = ref<BathId>("water");
const bathMassG = ref(200);
const bathInitT = ref(20);
const heatConductance = ref(45);

const selectedChartMode = ref<ChartMode>("TvsQ");

// Live state refs
const simTime = ref(0);
const currentTemp = ref(-20);
const heatAddedJ = ref(0);
const sensibleHeatJ = ref(0);
const latentHeatJ = ref(0);
const solidFrac = ref(1);
const liquidFrac = ref(0);
const gasFrac = ref(0);

const blockTemp = ref(200);
const bathTemp = ref(20);
const heatLostJ = ref(0);
const heatGainedJ = ref(0);

// Internal enthalpy state (relative to solid at meltT)
let currentEnthalpyJ = 0;
let initialEnthalpyJ = 0;
let blockEnthalpyJ = 0;
let blockInitEnthalpyJ = 0;
let bathEnthalpyJ = 0;
let bathInitEnthalpyJ = 0;

// Computed specs
const substanceOptions = Object.values(SUBSTANCES);
const activeSubstance = computed(() => SUBSTANCES[heatingSubstanceId.value]);
const metalSpec = computed(() => SUBSTANCES[metalId.value]);
const bathSpec = computed(() => SUBSTANCES[bathId.value]);

const initTMin = computed(() => (heatingSubstanceId.value === "ethanol" ? -130 : -40));
const initTMax = computed(() => (heatingSubstanceId.value === "water" ? 110 : 100));

const metalLabel = computed(() => (isZh.value ? metalSpec.value.nameZh.split(" ")[0] : metalSpec.value.id));
const bathLabel = computed(() => (isZh.value ? bathSpec.value.nameZh.split(" ")[0] : bathSpec.value.id));

const isMeltingPlateau = computed(
  () =>
    simMode.value === "heating" &&
    solidFrac.value > 0.005 &&
    liquidFrac.value > 0.005 &&
    gasFrac.value < 0.005,
);

const isBoilingPlateau = computed(
  () =>
    simMode.value === "heating" &&
    liquidFrac.value > 0.005 &&
    gasFrac.value > 0.005,
);

const theoreticalTeq = computed(() => {
  const hTotal =
    enthalpyFromTemp(metalSpec.value, metalMassG.value, metalInitT.value) +
    enthalpyFromTemp(bathSpec.value, bathMassG.value, bathInitT.value);
  // Solve iteratively since total enthalpy increases monotonically with T
  let lo = Math.min(metalInitT.value, bathInitT.value) - 1;
  let hi = Math.max(metalInitT.value, bathInitT.value) + 1;
  for (let i = 0; i < 40; i++) {
    const mid = 0.5 * (lo + hi);
    const hMid =
      enthalpyFromTemp(metalSpec.value, metalMassG.value, mid) +
      enthalpyFromTemp(bathSpec.value, bathMassG.value, mid);
    if (hMid < hTotal) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
});

const phaseBadge = computed(() => {
  if (simMode.value === "equilibrium") {
    if (isCompleted.value) {
      return { label: ui.value.phaseEquilibrium, className: "bg-emerald-500/25 text-emerald-300 border border-emerald-400/40" };
    }
    return { label: ui.value.phaseTransferring, className: "bg-amber-500/25 text-amber-300 border border-amber-400/40" };
  }
  if (isMeltingPlateau.value) {
    return { label: ui.value.phaseMelting, className: "bg-cyan-500/25 text-cyan-200 border border-cyan-400/40" };
  }
  if (isBoilingPlateau.value) {
    return { label: ui.value.phaseBoiling, className: "bg-orange-500/25 text-orange-200 border border-orange-400/40" };
  }
  if (solidFrac.value >= 0.995) {
    return { label: ui.value.phaseSolid, className: "bg-sky-500/25 text-sky-200 border border-sky-400/40" };
  }
  if (gasFrac.value >= 0.995) {
    return { label: ui.value.phaseGas, className: "bg-rose-500/25 text-rose-200 border border-rose-400/40" };
  }
  return { label: ui.value.phaseLiquid, className: "bg-blue-500/25 text-blue-200 border border-blue-400/40" };
});

const chartDescription = computed(() => {
  if (selectedChartMode.value === "TvsQ") return ui.value.chartDescHeatingQ;
  if (selectedChartMode.value === "TvsT") return ui.value.chartDescHeatingT;
  if (selectedChartMode.value === "phaseFrac") return ui.value.chartDescPhase;
  if (selectedChartMode.value === "eqTemp") return ui.value.chartDescEqT;
  return ui.value.chartDescEqQ;
});

// =========================================================================
// Thermodynamics Helpers
// =========================================================================
/** Enthalpy H(T) in Joules relative to pure solid at meltT. */
function enthalpyFromTemp(spec: SubstanceSpec, massG: number, tempC: number): number {
  if (tempC < spec.meltT) {
    return massG * spec.sSolid * (tempC - spec.meltT);
  }
  const hMeltEnd = massG * spec.Lf;
  if (tempC < spec.boilT) {
    return hMeltEnd + massG * spec.sLiquid * (tempC - spec.meltT);
  }
  const hBoilStart = hMeltEnd + massG * spec.sLiquid * (spec.boilT - spec.meltT);
  const hBoilEnd = hBoilStart + massG * spec.Lv;
  return hBoilEnd + massG * spec.sGas * (tempC - spec.boilT);
}

interface PhaseState {
  tempC: number;
  solidFrac: number;
  liquidFrac: number;
  gasFrac: number;
  sensibleJ: number;
  latentJ: number;
}

function stateFromEnthalpy(
  spec: SubstanceSpec,
  massG: number,
  enthalpyJ: number,
  initEnthalpy: number,
): PhaseState {
  const hMeltEnd = massG * spec.Lf;
  const hBoilStart = hMeltEnd + massG * spec.sLiquid * (spec.boilT - spec.meltT);
  const hBoilEnd = hBoilStart + massG * spec.Lv;

  let tempC = spec.meltT;
  let sF = 0;
  let lF = 0;
  let gF = 0;
  let totalLatent = 0;

  if (enthalpyJ <= 0) {
    tempC = spec.meltT + enthalpyJ / (massG * spec.sSolid);
    sF = 1;
  } else if (enthalpyJ < hMeltEnd) {
    tempC = spec.meltT;
    lF = enthalpyJ / hMeltEnd;
    sF = 1 - lF;
    totalLatent = enthalpyJ;
  } else if (enthalpyJ < hBoilStart) {
    tempC = spec.meltT + (enthalpyJ - hMeltEnd) / (massG * spec.sLiquid);
    lF = 1;
    totalLatent = hMeltEnd;
  } else if (enthalpyJ < hBoilEnd) {
    tempC = spec.boilT;
    gF = (enthalpyJ - hBoilStart) / (massG * spec.Lv);
    lF = 1 - gF;
    totalLatent = hMeltEnd + (enthalpyJ - hBoilStart);
  } else {
    tempC = spec.boilT + (enthalpyJ - hBoilEnd) / (massG * spec.sGas);
    gF = 1;
    totalLatent = hMeltEnd + massG * spec.Lv;
  }

  const initLatent =
    initEnthalpy <= 0
      ? 0
      : initEnthalpy < hMeltEnd
        ? initEnthalpy
        : initEnthalpy < hBoilStart
          ? hMeltEnd
          : initEnthalpy < hBoilEnd
            ? hMeltEnd + (initEnthalpy - hBoilStart)
            : hMeltEnd + massG * spec.Lv;

  const qTotal = Math.max(0, enthalpyJ - initEnthalpy);
  const latentDelta = Math.max(0, totalLatent - initLatent);
  const sensibleDelta = Math.max(0, qTotal - latentDelta);

  return {
    tempC,
    solidFrac: sF,
    liquidFrac: lF,
    gasFrac: gF,
    sensibleJ: sensibleDelta,
    latentJ: latentDelta,
  };
}

function buildTheoreticalCurvePoints(): Array<{ x: number; y: number }> {
  const spec = activeSubstance.value;
  const m = heatingMassG.value;
  const t0 = heatingInitT.value;
  const tMax = spec.maxTargetT;
  const h0 = enthalpyFromTemp(spec, m, t0);
  const hEnd = enthalpyFromTemp(spec, m, tMax);
  const milestones = new Set<number>([h0, hEnd]);

  const candidates = [
    0,
    m * spec.Lf,
    m * spec.Lf + m * spec.sLiquid * (spec.boilT - spec.meltT),
    m * spec.Lf + m * spec.sLiquid * (spec.boilT - spec.meltT) + m * spec.Lv,
  ];
  for (const h of candidates) {
    if (h > h0 && h < hEnd) milestones.add(h);
  }

  return Array.from(milestones)
    .sort((a, b) => a - b)
    .map((h) => ({
      x: Number(((h - h0) / 1000).toFixed(3)),
      y: Number(stateFromEnthalpy(spec, m, h, h0).tempC.toFixed(2)),
    }));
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

// Cannon-es world & rigid bodies
let world: CANNON.World | null = null;
let beakerFloorBody: CANNON.Body | null = null;
let metalCannonBody: CANNON.Body | null = null;
const iceCannonBodies: CANNON.Body[] = [];

// Apparatus meshes
const BEAKER_CENTER_X = 0;
const BEAKER_CENTER_Z = 0;
const BEAKER_RADIUS = 1.15;
const BEAKER_HEIGHT = 2.45;
let benchTopY = 1.85; // calibrated after lab-bench loads

let apparatusGroup: THREE.Group | null = null;
let liquidMesh: THREE.Mesh | null = null;
let liquidMat: THREE.MeshPhysicalMaterial | null = null;
let moltenMesh: THREE.Mesh | null = null;
let moltenMat: THREE.MeshStandardMaterial | null = null;
let iceCubeMeshes: THREE.Mesh[] = [];
let hotMetalMesh: THREE.Mesh | null = null;
let hotMetalMat: THREE.MeshStandardMaterial | null = null;
let flameGroup: THREE.Group | null = null;
let outerFlameMesh: THREE.Mesh | null = null;
let innerFlameMesh: THREE.Mesh | null = null;
let coilGlowMat: THREE.MeshStandardMaterial | null = null;
let calorimeterJacketMesh: THREE.Mesh | null = null;
let mercuryColumnMesh: THREE.Mesh | null = null;
let mercuryColumnMat: THREE.MeshStandardMaterial | null = null;
let thermBulbMat: THREE.MeshStandardMaterial | null = null;

// Thermometer Canvas Readout
let thermCanvas: HTMLCanvasElement | null = null;
let thermCtx: CanvasRenderingContext2D | null = null;
let thermTexture: THREE.CanvasTexture | null = null;
let thermSignMesh: THREE.Mesh | null = null;

// Bubbles & Steam instanced particles
const BUBBLE_COUNT = 70;
const STEAM_COUNT = 80;
let bubbleInstanced: THREE.InstancedMesh | null = null;
let steamInstanced: THREE.InstancedMesh | null = null;
const bubbleData: Array<{ x: number; y: number; z: number; speed: number; r: number }> = [];
const steamData: Array<{ x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number }> = [];

// Resource tracking
const loadedPolyforkModels: NormalizedPolyforkModel[] = [];
const disposableGeometries: THREE.BufferGeometry[] = [];
const disposableMaterials: THREE.Material[] = [];
const disposableTextures: THREE.Texture[] = [];

const logs: LogSample[] = [];
const curveSeries: CurvePoint[] = [];
let frameCounter = 0;
let isResizing = false;
const dummyMatrix = new THREE.Matrix4();
const dummyPos = new THREE.Vector3();
const dummyQuat = new THREE.Quaternion();
const dummyScale = new THREE.Vector3();
const tmpColor = new THREE.Color();

const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

// =========================================================================
// Procedural Textures & Color Utilities
// =========================================================================
function tempToColor(tempC: number, minT = -20, maxT = 200): THREE.Color {
  const t = Math.min(1, Math.max(0, (tempC - minT) / Math.max(1, maxT - minT)));
  if (t < 0.35) {
    const k = t / 0.35;
    tmpColor.setRGB(0.22 + 0.05 * k, 0.74 + 0.14 * k, 0.97 - 0.12 * k);
  } else if (t < 0.68) {
    const k = (t - 0.35) / 0.33;
    tmpColor.setRGB(0.27 + 0.69 * k, 0.88 - 0.25 * k, 0.85 - 0.72 * k);
  } else {
    const k = (t - 0.68) / 0.32;
    tmpColor.setRGB(0.96, 0.63 - 0.42 * k, 0.13 - 0.05 * k);
  }
  return tmpColor;
}

function createBeakerGradTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 512, 512);

  ctx.strokeStyle = "rgba(226, 232, 240, 0.8)";
  ctx.fillStyle = "rgba(226, 232, 240, 0.9)";
  ctx.font = "bold 22px monospace";
  ctx.textAlign = "left";

  const marks = [100, 200, 300, 400, 500];
  for (let i = 0; i < marks.length; i++) {
    const y = 430 - i * 76;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(210, y);
    ctx.lineTo(270, y);
    ctx.stroke();
    ctx.fillText(`${marks[i]} mL`, 280, y + 7);

    if (i < marks.length - 1) {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(228, y - 38);
      ctx.lineTo(260, y - 38);
      ctx.stroke();
    }
  }
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("BOROSILICATE 3.3", 170, 58);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  disposableTextures.push(tex);
  return tex;
}

function updateThermometerDisplay(tempC: number, badgeText: string) {
  if (!thermCtx || !thermCanvas || !thermTexture) return;
  const ctx = thermCtx;
  const w = thermCanvas.width;
  const h = thermCanvas.height;

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 22px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(simMode.value === "heating" ? "THERMOMETER" : "CALORIMETER T₂", w / 2, 40);

  const c = tempToColor(tempC, -20, 140);
  ctx.fillStyle = `rgb(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)})`;
  ctx.font = "bold 54px monospace";
  ctx.fillText(`${tempC.toFixed(1)}°C`, w / 2, 108);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText(badgeText, w / 2, 154);

  thermTexture.needsUpdate = true;
}

// =========================================================================
// Three.js Scene & Apparatus Builder
// =========================================================================
function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0e1626);
  scene.fog = new THREE.FogExp2(0x0e1626, 0.018);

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
  controls.minDistance = 3.2;
  controls.maxDistance = 22;
  controls.maxPolarAngle = Math.PI * 0.485;

  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 1.15);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.0);
  keyLight.position.set(7, 14, 10);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 42;
  keyLight.shadow.camera.left = -12;
  keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -12;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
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

  apparatusGroup = new THREE.Group();
  apparatusGroup.position.set(BEAKER_CENTER_X, benchTopY, BEAKER_CENTER_Z);
  scene.add(apparatusGroup);

  buildApparatusMeshes();
  resetCameraView();
}

function buildApparatusMeshes() {
  if (!apparatusGroup) return;

  // 1. Heating Stand / Hotplate Base
  const baseGeo = new THREE.CylinderGeometry(1.45, 1.55, 0.28, 32);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.65,
  });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = 0.14;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  apparatusGroup.add(baseMesh);

  // Glowing electric heating coil / ceramic plate
  const coilGeo = new THREE.CylinderGeometry(1.08, 1.08, 0.06, 32);
  coilGlowMat = new THREE.MeshStandardMaterial({
    color: 0x9a3412,
    emissive: 0xf97316,
    emissiveIntensity: 0.8,
    roughness: 0.35,
    metalness: 0.3,
  });
  const coilMesh = new THREE.Mesh(coilGeo, coilGlowMat);
  coilMesh.position.y = 0.31;
  apparatusGroup.add(coilMesh);

  // Bunsen / Burner flame cones beneath ceramic grid
  flameGroup = new THREE.Group();
  flameGroup.position.y = 0.34;
  const outerFlameGeo = new THREE.ConeGeometry(0.45, 0.32, 20, 1, true);
  const outerFlameMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });
  outerFlameMesh = new THREE.Mesh(outerFlameGeo, outerFlameMat);
  outerFlameMesh.position.y = 0.14;

  const innerFlameGeo = new THREE.ConeGeometry(0.24, 0.22, 16, 1, true);
  const innerFlameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
  });
  innerFlameMesh = new THREE.Mesh(innerFlameGeo, innerFlameMat);
  innerFlameMesh.position.y = 0.1;

  flameGroup.add(outerFlameMesh, innerFlameMesh);
  apparatusGroup.add(flameGroup);

  // Insulated Calorimeter Sleeve (visible in equilibrium mode)
  const jacketGeo = new THREE.CylinderGeometry(1.32, 1.32, 1.25, 32, 1, true);
  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.7,
    metalness: 0.2,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
  });
  calorimeterJacketMesh = new THREE.Mesh(jacketGeo, jacketMat);
  calorimeterJacketMesh.position.y = 0.34 + 0.625;
  calorimeterJacketMesh.visible = false;
  apparatusGroup.add(calorimeterJacketMesh);

  // 2. Transparent Glass Beaker (sits at y = 0.34 relative to apparatusGroup)
  const beakerBaseY = 0.34;
  const wallGeo = new THREE.CylinderGeometry(BEAKER_RADIUS, BEAKER_RADIUS, BEAKER_HEIGHT, 40, 1, true);
  const wallMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.2,
    roughness: 0.08,
    metalness: 0.05,
    transmission: 0.5,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beakerWall = new THREE.Mesh(wallGeo, wallMat);
  beakerWall.position.y = beakerBaseY + BEAKER_HEIGHT / 2;
  apparatusGroup.add(beakerWall);

  // Graduated markings sleeve slightly outside glass
  const gradGeo = new THREE.CylinderGeometry(
    BEAKER_RADIUS + 0.008,
    BEAKER_RADIUS + 0.008,
    BEAKER_HEIGHT * 0.9,
    36,
    1,
    true,
    -Math.PI * 0.42,
    Math.PI * 0.84,
  );
  const gradTex = createBeakerGradTexture();
  const gradMat = new THREE.MeshBasicMaterial({
    map: gradTex,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const gradMesh = new THREE.Mesh(gradGeo, gradMat);
  gradMesh.position.y = beakerBaseY + BEAKER_HEIGHT * 0.48;
  apparatusGroup.add(gradMesh);

  // Glass bottom & rim lip
  const bottomGeo = new THREE.CylinderGeometry(BEAKER_RADIUS, BEAKER_RADIUS, 0.05, 36);
  const bottomMesh = new THREE.Mesh(bottomGeo, wallMat);
  bottomMesh.position.y = beakerBaseY + 0.025;
  apparatusGroup.add(bottomMesh);

  const lipGeo = new THREE.TorusGeometry(BEAKER_RADIUS, 0.032, 10, 40);
  lipGeo.rotateX(Math.PI / 2);
  const lipMesh = new THREE.Mesh(lipGeo, wallMat);
  lipMesh.position.y = beakerBaseY + BEAKER_HEIGHT;
  apparatusGroup.add(lipMesh);

  // 3. Liquid Volume Inside Beaker
  const liqGeo = new THREE.CylinderGeometry(BEAKER_RADIUS - 0.05, BEAKER_RADIUS - 0.05, 1.0, 32);
  liquidMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.56,
    roughness: 0.15,
    metalness: 0.05,
    depthWrite: false,
  });
  liquidMesh = new THREE.Mesh(liqGeo, liquidMat);
  liquidMesh.position.y = beakerBaseY + 0.55;
  apparatusGroup.add(liquidMesh);

  // Solid metal ingot / molten pool for metal substances in heating mode
  const moltenGeo = new THREE.BoxGeometry(1.15, 0.55, 1.15);
  moltenMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.35,
    metalness: 0.72,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  moltenMesh = new THREE.Mesh(moltenGeo, moltenMat);
  moltenMesh.position.y = beakerBaseY + 0.33;
  moltenMesh.castShadow = true;
  moltenMesh.visible = false;
  apparatusGroup.add(moltenMesh);

  // 4. Floating Ice Cubes (3 rigid-body synced cubes)
  const iceGeo = new THREE.BoxGeometry(0.46, 0.46, 0.46);
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.84,
    roughness: 0.12,
    metalness: 0.05,
  });
  iceCubeMeshes = [];
  for (let i = 0; i < 3; i++) {
    const ice = new THREE.Mesh(iceGeo, iceMat);
    ice.castShadow = true;
    apparatusGroup.add(ice);
    iceCubeMeshes.push(ice);
  }

  // 5. Hot Metal Block for Equilibrium Mode
  const metalGeo = new THREE.BoxGeometry(0.68, 0.68, 0.68);
  hotMetalMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.3,
    metalness: 0.78,
    emissive: 0xff4500,
    emissiveIntensity: 0.8,
  });
  hotMetalMesh = new THREE.Mesh(metalGeo, hotMetalMat);
  hotMetalMesh.castShadow = true;
  hotMetalMesh.visible = false;
  apparatusGroup.add(hotMetalMesh);

  // 6. Side Retort Stand & Thermometer with Live Mercury Column
  const standPoleGeo = new THREE.CylinderGeometry(0.045, 0.045, 3.6, 12);
  const metalStandMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.3,
    metalness: 0.8,
  });
  const standPole = new THREE.Mesh(standPoleGeo, metalStandMat);
  standPole.position.set(1.75, 1.85, -0.2);
  standPole.castShadow = true;
  apparatusGroup.add(standPole);

  const clampArmGeo = new THREE.BoxGeometry(0.95, 0.05, 0.07);
  const clampArm = new THREE.Mesh(clampArmGeo, metalStandMat);
  clampArm.position.set(1.25, 2.9, -0.1);
  apparatusGroup.add(clampArm);

  // Thermometer outer glass tube dipping into beaker
  const thermX = 0.82;
  const thermZ = 0.0;
  const thermTubeGeo = new THREE.CylinderGeometry(0.065, 0.065, 2.45, 16);
  const thermGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.38,
    roughness: 0.08,
  });
  const thermTube = new THREE.Mesh(thermTubeGeo, thermGlassMat);
  thermTube.position.set(thermX, 1.95, thermZ);
  apparatusGroup.add(thermTube);

  const thermBulbGeo = new THREE.SphereGeometry(0.11, 16, 16);
  thermBulbMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.4,
    roughness: 0.2,
  });
  const thermBulb = new THREE.Mesh(thermBulbGeo, thermBulbMat);
  thermBulb.position.set(thermX, 0.72, thermZ);
  apparatusGroup.add(thermBulb);

  const mercuryGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.0, 12);
  mercuryColumnMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.5,
    roughness: 0.2,
  });
  mercuryColumnMesh = new THREE.Mesh(mercuryGeo, mercuryColumnMat);
  mercuryColumnMesh.position.set(thermX, 0.78, thermZ);
  apparatusGroup.add(mercuryColumnMesh);

  // Live Thermometer Sign Board attached to stand pole
  thermCanvas = document.createElement("canvas");
  thermCanvas.width = 360;
  thermCanvas.height = 190;
  thermCtx = thermCanvas.getContext("2d");
  thermTexture = new THREE.CanvasTexture(thermCanvas);
  thermTexture.colorSpace = THREE.SRGBColorSpace;
  disposableTextures.push(thermTexture);

  const signGeo = new THREE.PlaneGeometry(1.55, 0.82);
  const signMat = new THREE.MeshStandardMaterial({
    map: thermTexture,
    roughness: 0.35,
    metalness: 0.1,
  });
  thermSignMesh = new THREE.Mesh(signGeo, signMat);
  thermSignMesh.position.set(2.05, 3.15, 0.05);
  apparatusGroup.add(thermSignMesh);

  // 7. Instanced Boiling Bubbles & Rising Steam Particles
  const bubbleGeo = new THREE.SphereGeometry(0.035, 8, 8);
  const bubbleMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.75,
  });
  bubbleInstanced = new THREE.InstancedMesh(bubbleGeo, bubbleMat, BUBBLE_COUNT);
  bubbleInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  apparatusGroup.add(bubbleInstanced);

  for (let i = 0; i < BUBBLE_COUNT; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.sqrt(Math.random()) * (BEAKER_RADIUS - 0.18);
    bubbleData.push({
      x: Math.cos(ang) * rad,
      y: beakerBaseY + 0.08 + Math.random() * 1.1,
      z: Math.sin(ang) * rad,
      speed: 0.9 + Math.random() * 1.4,
      r: 0.5 + Math.random() * 0.9,
    });
  }

  const steamGeo = new THREE.SphereGeometry(0.11, 10, 8);
  const steamMat = new THREE.MeshBasicMaterial({
    color: 0xf1f5f9,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  steamInstanced = new THREE.InstancedMesh(steamGeo, steamMat, STEAM_COUNT);
  steamInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  apparatusGroup.add(steamInstanced);

  for (let i = 0; i < STEAM_COUNT; i++) {
    steamData.push({
      x: (Math.random() - 0.5) * 0.9,
      y: beakerBaseY + 1.5 + Math.random() * 2.2,
      z: (Math.random() - 0.5) * 0.9,
      vx: (Math.random() - 0.5) * 0.25,
      vy: 0.65 + Math.random() * 0.85,
      vz: (Math.random() - 0.5) * 0.25,
      age: Math.random() * 2.5,
      life: 1.8 + Math.random() * 1.2,
    });
  }

  disposableGeometries.push(
    baseGeo,
    coilGeo,
    outerFlameGeo,
    innerFlameGeo,
    jacketGeo,
    wallGeo,
    gradGeo,
    bottomGeo,
    lipGeo,
    liqGeo,
    moltenGeo,
    iceGeo,
    metalGeo,
    standPoleGeo,
    clampArmGeo,
    thermTubeGeo,
    thermBulbGeo,
    mercuryGeo,
    signGeo,
    bubbleGeo,
    steamGeo,
  );
  disposableMaterials.push(
    baseMat,
    coilGlowMat,
    outerFlameMat,
    innerFlameMat,
    jacketMat,
    wallMat,
    gradMat,
    liquidMat,
    moltenMat,
    iceMat,
    hotMetalMat,
    metalStandMat,
    thermGlassMat,
    thermBulbMat,
    mercuryColumnMat,
    signMat,
    bubbleMat,
    steamMat,
  );
}

// =========================================================================
// Polyfork Lab Environment Loader
// =========================================================================
async function loadPolyforkAssets() {
  isLoadingAssets.value = true;
  assetFallbackNotice.value = "";

  const jobs = await Promise.allSettled([
    loadPolyforkModel("/models/polyfork/lab-floor-tile.glb", {
      targetLength: 4.5,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/lab-bench.glb", {
      targetLength: 6.2,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/lab-stool.glb", {
      targetHeight: 1.85,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/oscilloscope-bench-station.glb", {
      targetLength: 1.85,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/teaching-board.glb", {
      targetLength: 7.2,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/globe-lamp.glb", {
      targetHeight: 6.4,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/gauge-and-valve-panel.glb", {
      targetLength: 2.6,
      alignBottomToZero: true,
    }),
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
  const labBench = pick(1, [6.2, 1.85, 2.4, 0x475569]);
  const labStool = pick(2, [1.1, 1.85, 1.1, 0x64748b]);
  const oscilloscope = pick(3, [1.85, 0.85, 0.7, 0x0ea5e9]);
  const teachingBoard = pick(4, [7.2, 3.2, 0.4, 0x1e3a5f]);
  const globeLamp = pick(5, [1.3, 6.4, 1.3, 0xfef3c7]);
  const gaugePanel = pick(6, [2.6, 1.8, 0.8, 0x64748b]);

  if (anyFailed) {
    assetFallbackNotice.value = ui.value.assetFallback;
  }

  // 1. Tiled Lab Floor (5 x 5)
  const tileY = floorTile.size.y;
  const tileSpan = Math.max(floorTile.size.x, floorTile.size.z);
  for (let gx = -2; gx <= 2; gx++) {
    for (let gz = -2; gz <= 2; gz++) {
      const tile = floorTile.object.clone();
      tile.position.set(gx * tileSpan, 0, gz * tileSpan);
      scene.add(tile);
    }
  }

  // 2. Central Lab Bench supporting the calorimeter beaker
  labBench.object.position.set(0, tileY, 0);
  scene.add(labBench.object);
  labBench.object.updateMatrixWorld(true);

  // Calibrate exact countertop height with downward raycast
  const rc = new THREE.Raycaster(new THREE.Vector3(0, tileY + labBench.size.y + 1.0, 0), new THREE.Vector3(0, -1, 0));
  const hits = rc.intersectObject(labBench.object, true);
  benchTopY = hits.length > 0 && hits[0] ? hits[0].point.y : tileY + labBench.size.y;
  if (apparatusGroup) {
    apparatusGroup.position.set(BEAKER_CENTER_X, benchTopY, BEAKER_CENTER_Z);
  }

  // Place oscilloscope cleanly on the left side of the bench
  const leftRc = new THREE.Raycaster(new THREE.Vector3(-2.05, tileY + labBench.size.y + 1.0, 0.1), new THREE.Vector3(0, -1, 0));
  const leftHits = leftRc.intersectObject(labBench.object, true);
  const scopeY = leftHits.length > 0 && leftHits[0] ? leftHits[0].point.y : benchTopY;
  oscilloscope.object.position.set(-2.05, scopeY, 0.1);
  oscilloscope.object.rotation.y = Math.PI * 0.18;
  scene.add(oscilloscope.object);

  // 3. Teaching Board, Stool, Gauge Panel & Globe Lamps
  teachingBoard.object.position.set(0, tileY, -5.2);
  scene.add(teachingBoard.object);

  labStool.object.position.set(-2.3, tileY, 2.2);
  scene.add(labStool.object);

  gaugePanel.object.position.set(-4.6, tileY + 1.1, -2.5);
  gaugePanel.object.rotation.y = Math.PI * 0.25;
  scene.add(gaugePanel.object);

  for (const lx of [-5.8, 5.8]) {
    const lamp = globeLamp.object.clone();
    lamp.position.set(lx, tileY, -4.6);
    scene.add(lamp);
  }

  syncApparatusVisuals(0);
  isLoadingAssets.value = false;
}

// =========================================================================
// Cannon-es Physics Initialization & Stepping
// =========================================================================
function initPhysics() {
  world = new CANNON.World();
  world.gravity.set(0, -9.81, 0);
  world.broadphase = new CANNON.SAPBroadphase(world);

  // Static beaker floor inside local apparatus coordinates (y = 0.365)
  beakerFloorBody = new CANNON.Body({
    mass: 0,
    shape: new CANNON.Plane(),
  });
  beakerFloorBody.position.set(0, 0.365, 0);
  beakerFloorBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(beakerFloorBody);

  // 3 Ice Cube rigid bodies (floating in water with buoyancy + drag)
  iceCannonBodies.length = 0;
  const iceOffsets: Array<[number, number]> = [
    [-0.36, 0.22],
    [0.34, 0.18],
    [-0.04, -0.38],
  ];
  for (let i = 0; i < 3; i++) {
    const body = new CANNON.Body({
      mass: 0.9,
      shape: new CANNON.Box(new CANNON.Vec3(0.22, 0.22, 0.22)),
      linearDamping: 0.55,
      angularDamping: 0.65,
    });
    const off = iceOffsets[i]!;
    body.position.set(off[0], 1.1 + i * 0.18, off[1]);
    body.quaternion.setFromEuler(i * 0.4, i * 0.9, i * 0.25);
    world.addBody(body);
    iceCannonBodies.push(body);
  }

  // Hot metal block rigid body for equilibrium mode
  metalCannonBody = new CANNON.Body({
    mass: 3.5,
    shape: new CANNON.Box(new CANNON.Vec3(0.34, 0.34, 0.34)),
    linearDamping: 0.25,
    angularDamping: 0.45,
  });
  metalCannonBody.position.set(-0.18, 3.25, 0.05);
  world.addBody(metalCannonBody);
}

function clearLogs() {
  logs.length = 0;
  curveSeries.length = 0;
}

function resetSimulation() {
  simTime.value = 0;
  isCompleted.value = false;
  frameCounter = 0;
  clearLogs();

  if (simMode.value === "heating") {
    const spec = activeSubstance.value;
    initialEnthalpyJ = enthalpyFromTemp(spec, heatingMassG.value, heatingInitT.value);
    currentEnthalpyJ = initialEnthalpyJ;
    const st = stateFromEnthalpy(spec, heatingMassG.value, currentEnthalpyJ, initialEnthalpyJ);
    currentTemp.value = st.tempC;
    heatAddedJ.value = 0;
    sensibleHeatJ.value = 0;
    latentHeatJ.value = 0;
    solidFrac.value = st.solidFrac;
    liquidFrac.value = st.liquidFrac;
    gasFrac.value = st.gasFrac;

    // Reset ice positions
    const iceOffsets: Array<[number, number]> = [
      [-0.36, 0.22],
      [0.34, 0.18],
      [-0.04, -0.38],
    ];
    iceCannonBodies.forEach((b, idx) => {
      const off = iceOffsets[idx]!;
      b.position.set(off[0], 0.8 + idx * 0.14, off[1]);
      b.velocity.set(0, 0, 0);
      b.angularVelocity.set(0, 0, 0);
      b.quaternion.setFromEuler(idx * 0.4, idx * 0.9, idx * 0.25);
    });
  } else {
    blockInitEnthalpyJ = enthalpyFromTemp(metalSpec.value, metalMassG.value, metalInitT.value);
    blockEnthalpyJ = blockInitEnthalpyJ;
    bathInitEnthalpyJ = enthalpyFromTemp(bathSpec.value, bathMassG.value, bathInitT.value);
    bathEnthalpyJ = bathInitEnthalpyJ;

    blockTemp.value = metalInitT.value;
    bathTemp.value = bathInitT.value;
    heatLostJ.value = 0;
    heatGainedJ.value = 0;

    if (metalCannonBody) {
      metalCannonBody.position.set(-0.2, 3.15, 0.05);
      metalCannonBody.velocity.set(0, 0, 0);
      metalCannonBody.angularVelocity.set(0.15, 0.25, -0.1);
      metalCannonBody.quaternion.setFromEuler(0.1, 0.3, 0.05);
    }
  }

  recordCurvePoint();
  logFrame();
  syncApparatusVisuals(0);
  initChart();
}

function stepSimulation(dtFrame: number) {
  if (!world) return;

  if (simMode.value === "heating") {
    const spec = activeSubstance.value;
    const dtPhys = dtFrame * timeScale.value;

    if (!isCompleted.value) {
      currentEnthalpyJ += heatingPowerW.value * dtPhys;
      simTime.value += dtPhys;

      const st = stateFromEnthalpy(spec, heatingMassG.value, currentEnthalpyJ, initialEnthalpyJ);
      currentTemp.value = st.tempC;
      heatAddedJ.value = currentEnthalpyJ - initialEnthalpyJ;
      sensibleHeatJ.value = st.sensibleJ;
      latentHeatJ.value = st.latentJ;
      solidFrac.value = st.solidFrac;
      liquidFrac.value = st.liquidFrac;
      gasFrac.value = st.gasFrac;

      if (st.tempC >= spec.maxTargetT) {
        isCompleted.value = true;
        updateChart();
      }
    }

    // Cannon-es buoyancy for floating ice cubes
    const waterSurfaceY = 0.365 + 1.25 * Math.max(0.05, liquidFrac.value + solidFrac.value * 0.9);
    for (let i = 0; i < iceCannonBodies.length; i++) {
      const b = iceCannonBodies[i]!;
      const scale = Math.max(0.01, Math.cbrt(solidFrac.value));
      const halfH = 0.22 * scale;
      const submergedDepth = Math.min(2 * halfH, Math.max(0, waterSurfaceY - (b.position.y - halfH)));
      const subFrac = submergedDepth / (2 * halfH);

      if (liquidFrac.value > 0.02 && subFrac > 0) {
        // Ice floats (rho_ice / rho_water ≈ 0.917 -> upward buoyancy = 1.09 * weight when fully submerged)
        const buoyForce = b.mass * 9.81 * 1.12 * subFrac;
        b.applyForce(new CANNON.Vec3(0, buoyForce, 0), b.position);
        b.velocity.scale(0.95, b.velocity);
      }

      // Keep inside beaker radius
      const rSq = b.position.x * b.position.x + b.position.z * b.position.z;
      const maxR = BEAKER_RADIUS - 0.34;
      if (rSq > maxR * maxR) {
        const r = Math.sqrt(rSq);
        b.position.x = (b.position.x / r) * maxR;
        b.position.z = (b.position.z / r) * maxR;
        b.velocity.x *= -0.4;
        b.velocity.z *= -0.4;
      }
    }

    world.step(1 / 60, dtFrame, 3);
  } else {
    // Equilibrium mode: drop hot metal block into liquid bath via Cannon-es
    const liquidTopY = 0.365 + 1.38;
    let immersionFrac = 0;

    if (metalCannonBody) {
      const blockBottom = metalCannonBody.position.y - 0.34;
      const sub = Math.min(0.68, Math.max(0, liquidTopY - blockBottom));
      immersionFrac = sub / 0.68;
      if (immersionFrac > 0) {
        // Metal density > water -> sinks, with Archimedes buoyancy (~1/8.9 for Cu) + fluid drag
        const buoy = metalCannonBody.mass * 9.81 * 0.14 * immersionFrac;
        metalCannonBody.applyForce(new CANNON.Vec3(0, buoy, 0), metalCannonBody.position);
        metalCannonBody.velocity.scale(0.92, metalCannonBody.velocity);
      }
      // Constrain gently within beaker walls
      const rSq = metalCannonBody.position.x * metalCannonBody.position.x + metalCannonBody.position.z * metalCannonBody.position.z;
      if (rSq > 0.45 * 0.45) {
        const r = Math.sqrt(rSq);
        metalCannonBody.position.x = (metalCannonBody.position.x / r) * 0.45;
        metalCannonBody.position.z = (metalCannonBody.position.z / r) * 0.45;
      }
    }

    world.step(1 / 60, dtFrame, 3);

    // Thermal exchange once immersed
    if (!isCompleted.value) {
      const dtThermal = dtFrame * 2.5;
      simTime.value += dtThermal;

      const dT = blockTemp.value - bathTemp.value;
      if (immersionFrac > 0.05 && Math.abs(dT) > 0.04) {
        const dQ = heatConductance.value * immersionFrac * dT * dtThermal;
        blockEnthalpyJ -= dQ;
        bathEnthalpyJ += dQ;

        const st1 = stateFromEnthalpy(metalSpec.value, metalMassG.value, blockEnthalpyJ, blockInitEnthalpyJ);
        const st2 = stateFromEnthalpy(bathSpec.value, bathMassG.value, bathEnthalpyJ, bathInitEnthalpyJ);
        blockTemp.value = st1.tempC;
        bathTemp.value = st2.tempC;
        heatLostJ.value = Math.max(0, blockInitEnthalpyJ - blockEnthalpyJ);
        heatGainedJ.value = Math.max(0, bathEnthalpyJ - bathInitEnthalpyJ);
      } else if (immersionFrac > 0.05 && Math.abs(dT) <= 0.04) {
        blockTemp.value = theoreticalTeq.value;
        bathTemp.value = theoreticalTeq.value;
        isCompleted.value = true;
        updateChart();
      }
    }
  }

  syncApparatusVisuals(dtFrame);
}

// =========================================================================
// 3D Visual Synchronization
// =========================================================================
function syncApparatusVisuals(dtFrame: number) {
  const beakerBaseY = 0.34;
  const spec = activeSubstance.value;
  const isIceLiquidType = heatingSubstanceId.value === "water" || heatingSubstanceId.value === "ethanol";

  if (simMode.value === "heating") {
    if (calorimeterJacketMesh) calorimeterJacketMesh.visible = false;
    if (hotMetalMesh) hotMetalMesh.visible = false;
    if (flameGroup) flameGroup.visible = true;

    // Burner flame & coil intensity scale with power P
    const pRatio = heatingPowerW.value / 1000;
    if (coilGlowMat) {
      coilGlowMat.emissiveIntensity = 0.35 + pRatio * 0.9;
    }
    if (outerFlameMesh && innerFlameMesh) {
      const flicker = 0.92 + 0.14 * Math.sin(performance.now() * 0.025);
      outerFlameMesh.scale.set(0.75 + pRatio * 0.35, (0.65 + pRatio * 0.55) * flicker, 0.75 + pRatio * 0.35);
      innerFlameMesh.scale.set(0.75 + pRatio * 0.3, (0.7 + pRatio * 0.5) * flicker, 0.75 + pRatio * 0.3);
    }

    if (isIceLiquidType) {
      if (moltenMesh) moltenMesh.visible = false;

      // Liquid pool height tracks liquidFrac + melted portion
      const liqVolFrac = Math.max(0.02, liquidFrac.value + solidFrac.value * 0.15);
      if (liquidMesh && liquidMat) {
        liquidMesh.visible = liquidFrac.value > 0.01 || solidFrac.value > 0.01;
        const h = 1.38 * liqVolFrac;
        liquidMesh.scale.set(1, h, 1);
        liquidMesh.position.y = beakerBaseY + 0.05 + h / 2;
        liquidMat.color.setHex(spec.liquidColor);
        liquidMat.opacity = liquidFrac.value > 0.02 ? 0.56 : 0.18;
      }

      // Ice cubes shrink & float
      const iceScale = Math.cbrt(Math.max(0, solidFrac.value));
      iceCubeMeshes.forEach((mesh, idx) => {
        const b = iceCannonBodies[idx];
        if (!b || iceScale < 0.06) {
          mesh.visible = false;
          return;
        }
        mesh.visible = true;
        mesh.scale.setScalar(iceScale);
        mesh.position.set(b.position.x, b.position.y, b.position.z);
        mesh.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
      });
    } else {
      // Metal heating in crucible/beaker
      iceCubeMeshes.forEach((m) => (m.visible = false));
      if (liquidMesh) liquidMesh.visible = liquidFrac.value > 0.25;
      if (liquidMat && liquidMesh && liquidMesh.visible) {
        const h = 0.55 * liquidFrac.value;
        liquidMesh.scale.set(1, Math.max(0.05, h), 1);
        liquidMesh.position.y = beakerBaseY + 0.05 + Math.max(0.05, h) / 2;
        liquidMat.color.setHex(spec.liquidColor);
        liquidMat.opacity = 0.85;
      }
      if (moltenMesh && moltenMat) {
        moltenMesh.visible = solidFrac.value > 0.02;
        const s = Math.cbrt(Math.max(0.05, solidFrac.value));
        moltenMesh.scale.set(s, s, s);
        moltenMesh.position.y = beakerBaseY + 0.05 + 0.27 * s;
        moltenMat.color.setHex(spec.solidColor);
        const glow = Math.max(0, (currentTemp.value - 350) / 900);
        moltenMat.emissive.setHex(0xff4500);
        moltenMat.emissiveIntensity = glow * 1.4;
      }
    }

    // Thermometer column & readout
    updateThermometerVisuals(currentTemp.value, spec.meltT - 30, spec.maxTargetT, phaseBadge.value.label);
    updateBubblesAndSteam(dtFrame, currentTemp.value, spec.boilT, liquidFrac.value, gasFrac.value);
  } else {
    // Equilibrium Mode
    if (flameGroup) flameGroup.visible = false;
    if (coilGlowMat) coilGlowMat.emissiveIntensity = 0;
    if (calorimeterJacketMesh) calorimeterJacketMesh.visible = true;
    if (moltenMesh) moltenMesh.visible = false;
    iceCubeMeshes.forEach((m) => (m.visible = false));

    if (liquidMesh && liquidMat) {
      liquidMesh.visible = true;
      liquidMesh.scale.set(1, 1.38, 1);
      liquidMesh.position.y = beakerBaseY + 0.05 + 1.38 / 2;
      liquidMat.color.copy(tempToColor(bathTemp.value, 0, 100));
      liquidMat.opacity = 0.56;
    }

    if (hotMetalMesh && hotMetalMat && metalCannonBody) {
      hotMetalMesh.visible = true;
      hotMetalMesh.position.set(
        metalCannonBody.position.x,
        metalCannonBody.position.y,
        metalCannonBody.position.z,
      );
      hotMetalMesh.quaternion.set(
        metalCannonBody.quaternion.x,
        metalCannonBody.quaternion.y,
        metalCannonBody.quaternion.z,
        metalCannonBody.quaternion.w,
      );
      hotMetalMat.color.setHex(metalSpec.value.solidColor);
      const hotGlow = Math.max(0, (blockTemp.value - 70) / 220);
      hotMetalMat.emissive.setHex(0xff4d00);
      hotMetalMat.emissiveIntensity = hotGlow * 1.6;
    }

    updateThermometerVisuals(bathTemp.value, 0, 110, phaseBadge.value.label);
    const nearBoil = bathTemp.value > bathSpec.value.boilT - 15 ? 0.35 : 0;
    updateBubblesAndSteam(dtFrame, bathTemp.value, bathSpec.value.boilT, 1.0, nearBoil);
  }
}

function updateThermometerVisuals(tempC: number, minScaleT: number, maxScaleT: number, badge: string) {
  const frac = Math.min(1, Math.max(0.05, (tempC - minScaleT) / Math.max(1, maxScaleT - minScaleT)));
  const colHeight = 0.25 + frac * 1.95;
  if (mercuryColumnMesh && mercuryColumnMat && thermBulbMat) {
    mercuryColumnMesh.scale.set(1, colHeight, 1);
    mercuryColumnMesh.position.y = 0.72 + colHeight / 2;
    const c = tempToColor(tempC, minScaleT, maxScaleT);
    mercuryColumnMat.color.copy(c);
    mercuryColumnMat.emissive.copy(c);
    thermBulbMat.color.copy(c);
    thermBulbMat.emissive.copy(c);
  }
  updateThermometerDisplay(tempC, badge);
}

function updateBubblesAndSteam(
  dtFrame: number,
  tempC: number,
  boilT: number,
  liqF: number,
  gF: number,
) {
  const beakerBaseY = 0.34;
  const liqTopY = beakerBaseY + 0.05 + 1.38 * Math.max(0.1, liqF);
  const boilIntensity =
    liqF > 0.04 ? Math.min(1, Math.max(0, (tempC - (boilT - 16)) / 16)) : 0;

  if (bubbleInstanced) {
    const activeCount = Math.floor(BUBBLE_COUNT * boilIntensity);
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      const b = bubbleData[i]!;
      if (i < activeCount) {
        b.y += b.speed * (0.5 + boilIntensity) * dtFrame;
        if (b.y > liqTopY - 0.04) {
          b.y = beakerBaseY + 0.07;
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.sqrt(Math.random()) * (BEAKER_RADIUS - 0.22);
          b.x = Math.cos(ang) * rad;
          b.z = Math.sin(ang) * rad;
        }
        dummyPos.set(b.x, b.y, b.z);
        dummyScale.setScalar(b.r);
      } else {
        dummyPos.set(0, -50, 0);
        dummyScale.setScalar(0.001);
      }
      dummyMatrix.compose(dummyPos, dummyQuat, dummyScale);
      bubbleInstanced.setMatrixAt(i, dummyMatrix);
    }
    bubbleInstanced.instanceMatrix.needsUpdate = true;
  }

  const steamIntensity = Math.min(1, boilIntensity * 0.6 + gF * 0.9);
  if (steamInstanced) {
    const activeSteam = Math.floor(STEAM_COUNT * steamIntensity);
    for (let i = 0; i < STEAM_COUNT; i++) {
      const s = steamData[i]!;
      if (i < activeSteam) {
        s.age += dtFrame;
        s.x += s.vx * dtFrame;
        s.y += s.vy * dtFrame;
        s.z += s.vz * dtFrame;
        if (s.age > s.life) {
          s.age = 0;
          s.x = (Math.random() - 0.5) * 1.1;
          s.y = Math.max(beakerBaseY + 0.9, liqTopY);
          s.z = (Math.random() - 0.5) * 1.1;
        }
        const fadeScale = Math.sin((s.age / s.life) * Math.PI) * 1.2;
        dummyPos.set(s.x, s.y, s.z);
        dummyScale.setScalar(Math.max(0.01, fadeScale));
      } else {
        dummyPos.set(0, -50, 0);
        dummyScale.setScalar(0.001);
      }
      dummyMatrix.compose(dummyPos, dummyQuat, dummyScale);
      steamInstanced.setMatrixAt(i, dummyMatrix);
    }
    steamInstanced.instanceMatrix.needsUpdate = true;
  }
}

// =========================================================================
// Mode Switches, Jumps & Parameter Handlers
// =========================================================================
function setMode(next: SimMode) {
  simMode.value = next;
  selectedChartMode.value = next === "heating" ? "TvsQ" : "eqTemp";
  resetSimulation();
}

function onHeatingSubstanceChange() {
  heatingInitT.value = activeSubstance.value.defaultInitT;
  resetSimulation();
}

function onHeatingParamChange() {
  resetSimulation();
}

function jumpToPhase(target: "melting" | "boiling") {
  if (simMode.value !== "heating") setMode("heating");
  // Ensure substance supports clear melt/boil observation (Water or Ethanol)
  if (heatingSubstanceId.value !== "water" && heatingSubstanceId.value !== "ethanol") {
    heatingSubstanceId.value = "water";
    heatingInitT.value = -20;
  }
  const spec = activeSubstance.value;
  const m = heatingMassG.value;
  initialEnthalpyJ = enthalpyFromTemp(spec, m, heatingInitT.value);

  const targetH =
    target === "melting"
      ? m * spec.Lf * 0.25
      : m * spec.Lf + m * spec.sLiquid * (spec.boilT - spec.meltT) + m * spec.Lv * 0.15;

  const finalH = Math.max(initialEnthalpyJ, targetH);
  currentEnthalpyJ = finalH;
  simTime.value = (finalH - initialEnthalpyJ) / heatingPowerW.value;
  isCompleted.value = false;

  // Backfill curve points from initialEnthalpyJ up to finalH so T(Q) curve is visible immediately
  curveSeries.length = 0;
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const h = initialEnthalpyJ + ((finalH - initialEnthalpyJ) * i) / steps;
    const st = stateFromEnthalpy(spec, m, h, initialEnthalpyJ);
    const qKJ = (h - initialEnthalpyJ) / 1000;
    curveSeries.push({
      t: (h - initialEnthalpyJ) / heatingPowerW.value,
      qKJ,
      temp: st.tempC,
      temp2: st.tempC,
      qLostKJ: 0,
      qGainedKJ: 0,
    });
  }

  const st = stateFromEnthalpy(spec, m, finalH, initialEnthalpyJ);
  currentTemp.value = st.tempC;
  heatAddedJ.value = finalH - initialEnthalpyJ;
  sensibleHeatJ.value = st.sensibleJ;
  latentHeatJ.value = st.latentJ;
  solidFrac.value = st.solidFrac;
  liquidFrac.value = st.liquidFrac;
  gasFrac.value = st.gasFrac;

  isPaused.value = false;
  syncApparatusVisuals(0);
  updateChart();
}

function applyEquilibriumPreset(preset: "copperWater" | "alWater") {
  simMode.value = "equilibrium";
  selectedChartMode.value = "eqTemp";
  if (preset === "copperWater") {
    metalId.value = "copper";
    metalMassG.value = 250;
    metalInitT.value = 200;
    bathId.value = "water";
    bathMassG.value = 200;
    bathInitT.value = 20;
  } else {
    metalId.value = "aluminum";
    metalMassG.value = 180;
    metalInitT.value = 250;
    bathId.value = "water";
    bathMassG.value = 250;
    bathInitT.value = 22;
  }
  resetSimulation();
}

function togglePause() {
  isPaused.value = !isPaused.value;
  if (isPaused.value) updateChart();
}

function onChartModeChange() {
  initChart();
}

// =========================================================================
// Data Logging & CSV Export
// =========================================================================
function logFrame() {
  if (logs.length >= MAX_LOG_SAMPLES) return;
  logs.push({
    t: simTime.value,
    mode: simMode.value,
    temp1: simMode.value === "heating" ? currentTemp.value : blockTemp.value,
    temp2: simMode.value === "heating" ? currentTemp.value : bathTemp.value,
    qAddedKJ: heatAddedJ.value / 1000,
    qLostKJ: heatLostJ.value / 1000,
    qGainedKJ: heatGainedJ.value / 1000,
    solidFrac: solidFrac.value,
    liquidFrac: liquidFrac.value,
    gasFrac: gasFrac.value,
    phase: phaseBadge.value.label,
  });
}

function recordCurvePoint() {
  curveSeries.push({
    t: simTime.value,
    qKJ: heatAddedJ.value / 1000,
    temp: simMode.value === "heating" ? currentTemp.value : blockTemp.value,
    temp2: bathTemp.value,
    qLostKJ: heatLostJ.value / 1000,
    qGainedKJ: heatGainedJ.value / 1000,
  });
  if (curveSeries.length > MAX_CHART_POINTS) curveSeries.shift();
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
    "mode",
    "temp1_C",
    "temp2_C",
    "q_added_kJ",
    "q_lost_kJ",
    "q_gained_kJ",
    "solid_frac",
    "liquid_frac",
    "gas_frac",
    "phase_state",
  ];
  const rows = logs.map((r) => [
    r.t.toFixed(3),
    r.mode,
    r.temp1.toFixed(3),
    r.temp2.toFixed(3),
    r.qAddedKJ.toFixed(4),
    r.qLostKJ.toFixed(4),
    r.qGainedKJ.toFixed(4),
    r.solidFrac.toFixed(4),
    r.liquidFrac.toFixed(4),
    r.gasFrac.toFixed(4),
    `"${r.phase.replace(/"/g, '""')}"`,
  ]);
  downloadCSV("heat-equilibrium-logs.csv", header, rows);
}

function exportChartToCSV() {
  if (selectedChartMode.value === "TvsQ") {
    downloadCSV(
      "heating-curve-T-vs-Q.csv",
      ["heat_kJ", "temperature_C"],
      curveSeries.map((p) => [p.qKJ.toFixed(4), p.temp.toFixed(3)]),
    );
  } else if (selectedChartMode.value === "TvsT") {
    downloadCSV(
      "heating-curve-T-vs-t.csv",
      ["time_s", "temperature_C"],
      curveSeries.map((p) => [p.t.toFixed(3), p.temp.toFixed(3)]),
    );
  } else if (selectedChartMode.value === "phaseFrac") {
    downloadCSV(
      "phase-fractions.csv",
      ["phase", "percent"],
      [
        ["solid", (solidFrac.value * 100).toFixed(2)],
        ["liquid", (liquidFrac.value * 100).toFixed(2)],
        ["gas", (gasFrac.value * 100).toFixed(2)],
      ],
    );
  } else if (selectedChartMode.value === "eqTemp") {
    downloadCSV(
      "equilibrium-T-convergence.csv",
      ["time_s", "T1_metal_C", "T2_bath_C", "Teq_C"],
      curveSeries.map((p) => [
        p.t.toFixed(3),
        p.temp.toFixed(3),
        p.temp2.toFixed(3),
        theoreticalTeq.value.toFixed(3),
      ]),
    );
  } else {
    downloadCSV(
      "equilibrium-heat-exchange.csv",
      ["time_s", "Q_released_kJ", "Q_absorbed_kJ"],
      curveSeries.map((p) => [
        p.t.toFixed(3),
        p.qLostKJ.toFixed(4),
        p.qGainedKJ.toFixed(4),
      ]),
    );
  }
}

// =========================================================================
// Chart.js Setup & Real-Time Update
// =========================================================================
function initChart() {
  if (!chartCanvasRef.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  let cfg: ChartConfiguration;

  if (selectedChartMode.value === "TvsQ") {
    cfg = {
      type: "line",
      data: {
        datasets: [
          {
            label: ui.value.labelRefCurve,
            data: buildTheoreticalCurvePoints(),
            borderColor: "rgba(148, 163, 184, 0.45)",
            borderDash: [5, 5],
            borderWidth: 1.8,
            pointRadius: 0,
            tension: 0,
          },
          {
            label: ui.value.labelLiveCurve,
            data: [],
            borderColor: "#f97316",
            backgroundColor: "#f97316",
            borderWidth: 2.6,
            pointRadius: 0,
            tension: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        scales: {
          x: {
            type: "linear",
            min: 0,
            title: { display: true, text: ui.value.axisQ, font: { size: 10 } },
            ticks: { maxTicksLimit: 6, font: { size: 10 } },
          },
          y: {
            title: { display: true, text: ui.value.axisTemp, font: { size: 10 } },
            ticks: { font: { size: 10 } },
          },
        },
        plugins: {
          legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 10 } } },
        },
      },
    };
  } else if (selectedChartMode.value === "TvsT") {
    cfg = {
      type: "line",
      data: {
        datasets: [
          {
            label: ui.value.labelTempTime,
            data: [],
            borderColor: "#f59e0b",
            borderWidth: 2.4,
            pointRadius: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        scales: {
          x: {
            type: "linear",
            min: 0,
            title: { display: true, text: ui.value.axisTime, font: { size: 10 } },
            ticks: { maxTicksLimit: 6, font: { size: 10 } },
          },
          y: {
            title: { display: true, text: ui.value.axisTemp, font: { size: 10 } },
            ticks: { font: { size: 10 } },
          },
        },
        plugins: {
          legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 10 } } },
        },
      },
    };
  } else if (selectedChartMode.value === "phaseFrac") {
    cfg = {
      type: "bar",
      data: {
        labels: [ui.value.phaseSolid, ui.value.phaseLiquid, ui.value.phaseGas],
        datasets: [
          {
            label: ui.value.axisPct,
            data: [100, 0, 0],
            backgroundColor: ["#7dd3fc", "#3b82f6", "#fb923c"],
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        scales: {
          y: {
            min: 0,
            max: 100,
            title: { display: true, text: ui.value.axisPct, font: { size: 10 } },
            ticks: { font: { size: 10 } },
          },
          x: { ticks: { font: { size: 10 } } },
        },
        plugins: { legend: { display: false } },
      },
    };
  } else if (selectedChartMode.value === "eqTemp") {
    cfg = {
      type: "line",
      data: {
        datasets: [
          {
            label: ui.value.labelT1,
            data: [],
            borderColor: "#f97316",
            borderWidth: 2.4,
            pointRadius: 0,
          },
          {
            label: ui.value.labelT2,
            data: [],
            borderColor: "#0ea5e9",
            borderWidth: 2.4,
            pointRadius: 0,
          },
          {
            label: ui.value.labelTeqLine,
            data: [],
            borderColor: "#10b981",
            borderDash: [5, 4],
            borderWidth: 1.6,
            pointRadius: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        scales: {
          x: {
            type: "linear",
            min: 0,
            title: { display: true, text: ui.value.axisTime, font: { size: 10 } },
            ticks: { maxTicksLimit: 6, font: { size: 10 } },
          },
          y: {
            title: { display: true, text: ui.value.axisTemp, font: { size: 10 } },
            ticks: { font: { size: 10 } },
          },
        },
        plugins: {
          legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 10 } } },
        },
      },
    };
  } else {
    cfg = {
      type: "line",
      data: {
        datasets: [
          {
            label: ui.value.labelQLost,
            data: [],
            borderColor: "#f43f5e",
            borderWidth: 2.4,
            pointRadius: 0,
          },
          {
            label: ui.value.labelQGained,
            data: [],
            borderColor: "#10b981",
            borderDash: [4, 4],
            borderWidth: 2.2,
            pointRadius: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        scales: {
          x: {
            type: "linear",
            min: 0,
            title: { display: true, text: ui.value.axisTime, font: { size: 10 } },
            ticks: { maxTicksLimit: 6, font: { size: 10 } },
          },
          y: {
            beginAtZero: true,
            title: { display: true, text: ui.value.axisQ, font: { size: 10 } },
            ticks: { font: { size: 10 } },
          },
        },
        plugins: {
          legend: { position: "bottom", labels: { boxWidth: 10, font: { size: 10 } } },
        },
      },
    };
  }

  chartInstance = new Chart(chartCanvasRef.value, cfg);
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;

  if (selectedChartMode.value === "TvsQ") {
    chartInstance.data.datasets[0]!.data = buildTheoreticalCurvePoints();
    chartInstance.data.datasets[1]!.data = curveSeries.map((p) => ({
      x: p.qKJ,
      y: p.temp,
    }));
  } else if (selectedChartMode.value === "TvsT") {
    chartInstance.data.datasets[0]!.data = curveSeries.map((p) => ({
      x: p.t,
      y: p.temp,
    }));
  } else if (selectedChartMode.value === "phaseFrac") {
    chartInstance.data.datasets[0]!.data = [
      Number((solidFrac.value * 100).toFixed(1)),
      Number((liquidFrac.value * 100).toFixed(1)),
      Number((gasFrac.value * 100).toFixed(1)),
    ];
  } else if (selectedChartMode.value === "eqTemp") {
    const tMax = Math.max(1, simTime.value);
    chartInstance.data.datasets[0]!.data = curveSeries.map((p) => ({ x: p.t, y: p.temp }));
    chartInstance.data.datasets[1]!.data = curveSeries.map((p) => ({ x: p.t, y: p.temp2 }));
    chartInstance.data.datasets[2]!.data = [
      { x: 0, y: theoreticalTeq.value },
      { x: tMax, y: theoreticalTeq.value },
    ];
  } else {
    chartInstance.data.datasets[0]!.data = curveSeries.map((p) => ({ x: p.t, y: p.qLostKJ }));
    chartInstance.data.datasets[1]!.data = curveSeries.map((p) => ({ x: p.t, y: p.qGainedKJ }));
  }

  chartInstance.update("none");
}

// =========================================================================
// Animation Loop, Camera, Sidebar Resize & Lifecycle
// =========================================================================
function animate() {
  animFrameId = requestAnimationFrame(animate);
  if (!renderer || !scene || !camera) return;

  if (!isPaused.value) {
    stepSimulation(1 / 60);
    frameCounter += 1;
    if (frameCounter % 3 === 0) logFrame();
    if (frameCounter % 4 === 0) {
      if (!isCompleted.value) recordCurvePoint();
      updateChart();
    }
  }

  controls?.update();
  renderer.render(scene, camera);
}

function resetCameraView() {
  if (!camera || !controls) return;
  const targetY = benchTopY + 1.65;
  controls.target.set(0.35, targetY, 0);
  const aspect = camera.aspect || 1;
  const aspectScale = aspect < 1.2 ? Math.min(2.1, 1.2 / Math.max(0.45, aspect)) : 1;
  const finalZ = Math.min(controls.maxDistance * 0.9, 5.6 * aspectScale);
  camera.position.set(2.2, targetY + 1.45, finalZ);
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
  syncApparatusVisuals(0);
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
