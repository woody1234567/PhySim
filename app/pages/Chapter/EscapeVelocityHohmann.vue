<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Orbital Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#040814]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none cursor-grab active:cursor-grabbing"
      ></canvas>

      <!-- Loading Indicator -->
      <div
        v-if="!isClient || isLoadingAssets"
        class="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm"
      >
        <div
          class="flex items-center gap-3 rounded-xl bg-slate-900 px-5 py-3 text-slate-100 shadow-xl border border-slate-700"
        >
          <span class="loading loading-spinner loading-md text-sky-400"></span>
          <span class="text-xs sm:text-sm font-medium">{{ ui.loadingAssets }}</span>
        </div>
      </div>

      <!-- Top Overlay Bar (Anti-Overlap Flex Container) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD -->
        <div
          class="rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[248px]"
        >
          <div
            class="font-bold text-sky-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon name="lucide:rocket" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudOrbit }}</span>
            <span class="font-semibold" :class="orbitClassColor">{{ orbitTypeLabel }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">r / R<sub>E</sub></span>
            <span class="text-cyan-300 font-semibold">{{ telemetry.rRe.toFixed(2) }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">v</span>
            <span class="text-emerald-300 font-semibold">{{ telemetry.speedKms.toFixed(2) }} km/s</span>
          </div>
          <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
            <div class="flex justify-between gap-4 text-amber-200">
              <span>e</span>
              <span>{{ telemetry.eccentricity.toFixed(3) }}</span>
            </div>
            <div class="flex justify-between gap-4" :class="telemetry.energyMJ >= 0 ? 'text-rose-300' : 'text-sky-200'">
              <span>ε = K + U</span>
              <span>{{ telemetry.energyMJ.toFixed(2) }} MJ/kg</span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>v<sub>esc</sub>(r)</span>
              <span>{{ telemetry.vEscLocal.toFixed(2) }} km/s</span>
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[40%] sm:max-w-none"
        >
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showVectors
                ? 'btn-primary border-primary'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleVectorsTitle"
            @click="showVectors = !showVectors"
          >
            <Icon name="lucide:move-up-right" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.toggleVectors }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showMarkers
                ? 'btn-accent border-accent'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleMarkersTitle"
            @click="showMarkers = !showMarkers"
          >
            <Icon name="lucide:flag" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.toggleMarkers }}</span>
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
            <Icon name="lucide:help-circle" class="h-4 w-4 sm:h-4 sm:w-4" />
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <!-- Fallback Notice -->
        <div
          v-if="assetFallbackUsed"
          class="pointer-events-auto badge badge-warning gap-1.5 py-2.5 px-3 shadow text-[10px] sm:text-xs"
        >
          <Icon name="lucide:alert-triangle" class="h-3.5 w-3.5 shrink-0" />
          <span>{{ ui.assetFallbackNotice }}</span>
        </div>

        <!-- Status / Energy Classification Pill -->
        <div
          v-if="showEnergyHints || hasCrashed || hasEscaped || hohmannPhase !== 'idle'"
          class="sm:mx-auto rounded-full bg-slate-900/82 text-slate-100 border backdrop-blur-sm px-3 py-1 text-[10px] sm:text-xs font-medium shadow-lg flex items-center gap-1.5 max-w-full truncate"
          :class="statusBadgeBorder"
        >
          <Icon :name="statusIcon" class="h-3.5 w-3.5 shrink-0" :class="statusTextColor" />
          <span class="truncate">{{ statusBannerText }}</span>
        </div>

        <!-- Legend -->
        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-slate-100 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-xs border border-white/10 shadow flex flex-wrap items-center gap-2.5 sm:gap-3"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-sky-400"></span>
            {{ ui.legendStart }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-emerald-400"></span>
            {{ ui.legendTarget }}
          </span>
          <span class="hidden sm:flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-amber-400"></span>
            {{ ui.legendTransfer }}
          </span>
          <span class="hidden sm:flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-orange-400"></span>
            {{ ui.legendGravity }}
          </span>
        </div>
      </div>

      <!-- Help & Physics Modal -->
      <dialog :class="['modal', { 'modal-open': showHelpModal }]">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6">
          <div class="flex items-center justify-between border-b border-base-300 pb-3 mb-3">
            <h3 class="font-bold text-lg sm:text-xl flex items-center gap-2">
              <Icon name="lucide:rocket" class="h-5 w-5 text-primary" />
              <span>{{ ui.helpModalTitle }}</span>
            </h3>
            <button
              type="button"
              class="btn btn-sm btn-circle btn-ghost"
              @click="showHelpModal = false"
            >
              <Icon name="lucide:x" class="h-4 w-4" />
            </button>
          </div>

          <div class="overflow-y-auto max-h-[68dvh] pr-2 space-y-4 text-sm leading-relaxed">
            <p class="opacity-90">{{ ui.helpIntro }}</p>

            <div class="bg-base-200 rounded-xl p-3 space-y-2 border border-base-300">
              <div class="font-semibold text-primary">{{ ui.helpCosmicTitle }}</div>
              <div class="overflow-x-auto py-1">
                <MathLatex formula="v_1 = \sqrt{\frac{GM}{r}}, \qquad v_2 = \sqrt{\frac{2GM}{r}} = \sqrt{2}\,v_1" display />
              </div>
              <p class="text-xs opacity-80">{{ ui.helpCosmicDesc }}</p>
            </div>

            <div class="bg-base-200 rounded-xl p-3 space-y-2 border border-base-300">
              <div class="font-semibold text-secondary">{{ ui.helpEnergyTitle }}</div>
              <div class="overflow-x-auto py-1">
                <MathLatex formula="\varepsilon = \frac{E}{m} = \frac{1}{2}v^2 - \frac{GM}{r} = -\frac{GM}{2a}" display />
              </div>
              <ul class="text-xs space-y-1 opacity-85 list-disc pl-5">
                <li>{{ ui.helpBound }}</li>
                <li>{{ ui.helpParabolic }}</li>
                <li>{{ ui.helpHyperbolic }}</li>
              </ul>
            </div>

            <div class="bg-base-200 rounded-xl p-3 space-y-2 border border-base-300">
              <div class="font-semibold text-accent">{{ ui.helpHohmannTitle }}</div>
              <div class="overflow-x-auto py-1">
                <MathLatex
                  formula="\Delta v_1 = \sqrt{\frac{GM}{r_1}}\!\left(\sqrt{\frac{2r_2}{r_1+r_2}}-1\right), \quad \Delta v_2 = \sqrt{\frac{GM}{r_2}}\!\left(1-\sqrt{\frac{2r_1}{r_1+r_2}}\right)"
                  display
                />
              </div>
              <div class="overflow-x-auto py-1">
                <MathLatex formula="t_H = \pi\sqrt{\frac{(r_1+r_2)^3}{8GM}}" display />
              </div>
              <p class="text-xs opacity-80">{{ ui.helpHohmannDesc }}</p>
            </div>

            <div class="text-xs opacity-80 border-t border-base-300 pt-3">
              <div class="font-semibold mb-1">{{ ui.creditsTitle }}</div>
              <p>
                {{ ui.creditsDesc }}
                <a
                  href="https://polyfork.dev/asset/comm-satellite-fdc2cd"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link link-primary"
                >Comm Satellite (comm-satellite.glb)</a>
                — CC BY 4.0.
              </p>
            </div>
          </div>

          <div class="modal-action mt-4">
            <button type="button" class="btn btn-primary btn-sm" @click="showHelpModal = false">
              {{ ui.close }}
            </button>
          </div>
        </div>
        <form method="dialog" class="modal-backdrop">
          <button type="button" @click="showHelpModal = false">close</button>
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
      <!-- Sidebar Title -->
      <div class="hidden lg:flex items-center justify-between px-3 py-2.5 bg-base-100 border-b border-base-300">
        <div class="flex items-center gap-2 min-w-0">
          <Icon name="lucide:orbit" class="h-4 w-4 text-primary shrink-0" />
          <span class="font-bold text-sm truncate">{{ ui.pageTitle }}</span>
        </div>
        <span class="badge badge-xs badge-primary font-mono">GM/r</span>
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
            <!-- Quick Launch / Transfer Presets -->
            <div>
              <div class="text-xs font-semibold opacity-75 mb-1.5">{{ ui.presetLabel }}</div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="activePreset === 'circular' ? 'btn-info' : 'btn-outline'"
                  @click="launchPreset('circular')"
                >
                  {{ ui.presetCircular }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="activePreset === 'hohmann' ? 'btn-warning' : 'btn-outline'"
                  @click="launchPreset('hohmann')"
                >
                  {{ ui.presetHohmann }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="activePreset === 'parabolic' ? 'btn-secondary' : 'btn-outline'"
                  @click="launchPreset('parabolic')"
                >
                  {{ ui.presetParabolic }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="activePreset === 'hyperbolic' ? 'btn-error' : 'btn-outline'"
                  @click="launchPreset('hyperbolic')"
                >
                  {{ ui.presetHyperbolic }}
                </button>
              </div>
            </div>

            <!-- Initial Orbit Altitude -->
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.initialAltLabel }}</span>
                <span class="font-mono text-sky-500 font-semibold">{{ initialAltKm }} km</span>
              </div>
              <input
                v-model.number="initialAltKm"
                type="range"
                min="400"
                max="3000"
                step="100"
                class="range range-info range-sm lg:range-xs w-full"
                @change="onOrbitConfigChanged"
              />
            </div>

            <!-- Target Orbit Altitude -->
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.targetAltLabel }}</span>
                <span class="font-mono text-emerald-500 font-semibold">{{ targetAltKm.toLocaleString() }} km</span>
              </div>
              <input
                v-model.number="targetAltKm"
                type="range"
                min="6000"
                max="42000"
                step="500"
                class="range range-success range-sm lg:range-xs w-full"
                @input="onTargetAltChanged"
              />
              <div class="flex gap-1 pt-0.5">
                <button type="button" class="btn btn-ghost btn-xs h-5 min-h-0 px-1.5 text-[10px]" @click="setTargetAlt(12000)">
                  MEO 12k
                </button>
                <button type="button" class="btn btn-ghost btn-xs h-5 min-h-0 px-1.5 text-[10px]" @click="setTargetAlt(20200)">
                  GPS 20.2k
                </button>
                <button type="button" class="btn btn-ghost btn-xs h-5 min-h-0 px-1.5 text-[10px]" @click="setTargetAlt(35786)">
                  GEO 35.8k
                </button>
              </div>
            </div>

            <!-- Manual Tangential Delta-v Impulse -->
            <div class="rounded-lg bg-base-200/80 border border-base-300 p-2.5 space-y-2">
              <div class="flex justify-between text-xs">
                <span class="font-semibold">{{ ui.manualBurnLabel }}</span>
                <span
                  class="font-mono font-bold"
                  :class="manualDeltaV >= 0 ? 'text-amber-500' : 'text-rose-500'"
                >
                  {{ manualDeltaV >= 0 ? '+' : '' }}{{ manualDeltaV.toFixed(2) }} km/s
                </span>
              </div>
              <input
                v-model.number="manualDeltaV"
                type="range"
                min="-3.5"
                max="5.0"
                step="0.05"
                class="range range-warning range-sm lg:range-xs w-full"
              />
              <button
                type="button"
                class="btn btn-warning btn-sm lg:btn-xs w-full gap-1.5"
                :disabled="hasCrashed"
                @click="applyManualBurn"
              >
                <Icon name="lucide:flame" class="h-3.5 w-3.5" />
                {{ ui.fireBurnBtn }}
              </button>
              <div class="flex justify-between text-[10px] font-mono opacity-70">
                <span>Δv₁ (Hohmann): +{{ hohmannPlan.dv1.toFixed(2) }}</span>
                <span>Δv₂: +{{ hohmannPlan.dv2.toFixed(2) }} km/s</span>
              </div>
            </div>

            <!-- Simulation Time Scale -->
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.timeWarpLabel }}</span>
                <span class="font-mono font-semibold">{{ timeWarp }}×</span>
              </div>
              <input
                v-model.number="timeWarp"
                type="range"
                min="200"
                max="3600"
                step="100"
                class="range range-primary range-sm lg:range-xs w-full"
              />
            </div>

            <!-- Visibility Toggles -->
            <div class="grid grid-cols-2 gap-1.5 text-xs">
              <label class="label cursor-pointer justify-start gap-2 py-0.5">
                <input v-model="showEnergyHints" type="checkbox" class="toggle toggle-xs toggle-primary" />
                <span class="text-[11px]">{{ ui.showEnergyHintLabel }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-0.5">
                <input v-model="showConicPreview" type="checkbox" class="toggle toggle-xs toggle-secondary" />
                <span class="text-[11px]">{{ ui.showConicLabel }}</span>
              </label>
            </div>

            <!-- Primary Playback Controls -->
            <div class="grid grid-cols-2 gap-2 pt-1">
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
                :class="isPaused ? 'btn-success' : 'btn-outline'"
                @click="togglePause"
              >
                <Icon :name="isPaused ? 'lucide:play' : 'lucide:pause'" class="h-3.5 w-3.5" />
                {{ isPaused ? ui.resumeBtn : ui.pauseBtn }}
              </button>
            </div>
          </div>
        </div>

        <!-- PANEL 2: Chart Panel -->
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
              <option value="energyVsR">{{ ui.chartEnergyVsR }}</option>
              <option value="energyVsTime">{{ ui.chartEnergyVsTime }}</option>
              <option value="speedVsTime">{{ ui.chartSpeedVsTime }}</option>
            </select>

            <div class="h-60 sm:h-64 lg:h-52 w-full">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-secondary btn-sm lg:btn-xs w-full gap-1.5"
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
            <div class="overflow-x-auto">
              <table class="table table-xs font-mono">
                <tbody>
                  <tr>
                    <td class="font-sans opacity-75">{{ ui.dataOrbitType }}</td>
                    <td class="text-right font-bold" :class="orbitClassColor">{{ orbitTypeLabel }}</td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">{{ ui.dataTime }}</td>
                    <td class="text-right">{{ (telemetry.timeS / 60).toFixed(1) }} min</td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">{{ ui.dataAltitude }}</td>
                    <td class="text-right">{{ telemetry.altitudeKm.toFixed(0) }} km</td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">{{ ui.dataRadius }}</td>
                    <td class="text-right">{{ telemetry.rRe.toFixed(3) }} R<sub>E</sub></td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">{{ ui.dataSpeed }}</td>
                    <td class="text-right text-emerald-500 font-semibold">{{ telemetry.speedKms.toFixed(3) }} km/s</td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">v₁ / v₂ (r)</td>
                    <td class="text-right">{{ telemetry.vCircLocal.toFixed(2) }} / {{ telemetry.vEscLocal.toFixed(2) }}</td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">{{ ui.dataEccentricity }}</td>
                    <td class="text-right text-amber-500 font-semibold">{{ telemetry.eccentricity.toFixed(4) }}</td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">{{ ui.dataSemiMajor }}</td>
                    <td class="text-right">{{ telemetry.semiMajorRe === null ? '∞' : telemetry.semiMajorRe.toFixed(3) + ' Rₑ' }}</td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">r<sub>p</sub> / r<sub>a</sub></td>
                    <td class="text-right">
                      {{ telemetry.rpRe.toFixed(2) }} / {{ telemetry.raRe === null ? '∞' : telemetry.raRe.toFixed(2) }} R<sub>E</sub>
                    </td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">K / U (MJ/kg)</td>
                    <td class="text-right">{{ telemetry.keMJ.toFixed(2) }} / {{ telemetry.peMJ.toFixed(2) }}</td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">ε = K + U</td>
                    <td class="text-right font-bold" :class="telemetry.energyMJ >= 0 ? 'text-rose-500' : 'text-sky-500'">
                      {{ telemetry.energyMJ.toFixed(2) }} MJ/kg
                    </td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">{{ ui.dataHohmannTime }}</td>
                    <td class="text-right">{{ (hohmannPlan.transferTimeS / 60).toFixed(1) }} min</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full gap-1.5"
              @click="exportLogsToCSV"
            >
              <Icon name="lucide:file-spreadsheet" class="h-3.5 w-3.5" />
              {{ ui.exportLogsCsv }} ({{ logCount }})
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as CANNON from "cannon-es";
import Chart from "chart.js/auto";
import {
  usePolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

type MobilePanelTab = "control" | "chart" | "data";
type OrbitPreset = "circular" | "hohmann" | "parabolic" | "hyperbolic";
type OrbitCategory = "circular" | "elliptical" | "parabolic" | "hyperbolic";
type ChartMode = "energyVsR" | "energyVsTime" | "speedVsTime";

interface TelemetryState {
  timeS: number;
  rKm: number;
  rRe: number;
  altitudeKm: number;
  speedKms: number;
  vCircLocal: number;
  vEscLocal: number;
  eccentricity: number;
  semiMajorRe: number | null;
  rpRe: number;
  raRe: number | null;
  keMJ: number;
  peMJ: number;
  energyMJ: number;
  category: OrbitCategory;
}

interface LogEntry {
  tMin: number;
  rRe: number;
  altKm: number;
  vKms: number;
  vCircKms: number;
  vEscKms: number;
  e: number;
  keMJ: number;
  peMJ: number;
  totalEMJ: number;
  category: OrbitCategory;
}

// Physical constants (Earth)
const MU = 398600.4418; // km^3 / s^2
const R_EARTH = 6371; // km
const SCENE_EARTH_RADIUS = 1.6;
const KM_TO_SCENE = SCENE_EARTH_RADIUS / R_EARTH;
const FIXED_DT = 1 / 60;
const MAX_LOGS = 2400;
const MAX_TRAIL_POINTS = 520;
const ESCAPE_STOP_RE = 13.5;

// Responsive constants
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");
const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "逃脫速率與霍曼變軌",
        hudTitle: "軌道能量監控",
        hudOrbit: "軌道類型",
        loadingAssets: "正在初始化地球與衛星場景...",
        assetFallbackNotice: "衛星模型改用幾何備援外觀",
        toggleVectors: "向量",
        toggleVectorsTitle: "顯示／隱藏速度與重力向量",
        toggleMarkers: "拱點",
        toggleMarkersTitle: "顯示／隱藏近地點與遠地點標記",
        resetCameraTitle: "重設視角",
        helpTitle: "物理原理說明",
        legendStart: "初始軌道",
        legendTarget: "目標軌道",
        legendTransfer: "軌跡 / 變軌",
        legendGravity: "重力向量",
        dragResizeTitle: "拖曳調整側邊欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        presetLabel: "一鍵發射／變軌預設",
        presetCircular: "近地圓軌道 (v₁)",
        presetHohmann: "霍曼轉移變軌",
        presetParabolic: "逃脫拋物線 (v₂)",
        presetHyperbolic: "雙曲線逃脫 (>v₂)",
        initialAltLabel: "初始軌道高度 h₁",
        targetAltLabel: "目標軌道高度 h₂",
        manualBurnLabel: "手動切線點火 Δv",
        fireBurnBtn: "立即點火脈衝",
        timeWarpLabel: "時間加速倍率",
        showEnergyHintLabel: "能量分類提示",
        showConicLabel: "預測軌道曲線",
        restartBtn: "重設軌道",
        pauseBtn: "暫停",
        resumeBtn: "繼續",
        chartEnergyVsR: "能量–距離曲線 (K, U, ε vs r)",
        chartEnergyVsTime: "能量–時間曲線 (K, U, ε vs t)",
        chartSpeedVsTime: "速率與逃脫速率 (v vs t)",
        exportChartCsv: "匯出圖表 CSV",
        exportLogsCsv: "匯出完整模擬數據 CSV",
        dataOrbitType: "軌道分類",
        dataTime: "模擬時間",
        dataAltitude: "離地高度 h",
        dataRadius: "地心距 r",
        dataSpeed: "瞬時速率 v",
        dataEccentricity: "離心率 e",
        dataSemiMajor: "半長軸 a",
        dataHohmannTime: "霍曼轉移半週期",
        orbitCircular: "圓軌道 (束縛)",
        orbitElliptical: "橢圓軌道 (束縛)",
        orbitParabolic: "拋物線 (臨界逃脫)",
        orbitHyperbolic: "雙曲線 (自由逃脫)",
        statusBoundNeg: "ε < 0：束縛軌道 — 衛星受重力井限制",
        statusParabolicZero: "ε ≈ 0：第二宇宙速率 — 剛好逃脫至無窮遠",
        statusHyperbolicPos: "ε > 0：正能量 — 仍具剩餘速率飛離地球",
        statusHohmannCoast: "霍曼轉移滑行中 — 抵達遠地點後將自動二次點火",
        statusHohmannDone: "已完成霍曼轉移！進入目標圓軌道",
        statusEscaped: "已脫離地心引力範圍（按「重設軌道」重新發射）",
        statusCrashed: "衛星墜回大氣層／地表（按「重設軌道」重新發射）",
        helpModalTitle: "逃脫速率與霍曼轉移軌道原理",
        helpIntro:
          "在萬有引力場中，衛星的軌道形狀完全由單位質量總力學能 ε = K + U 與離心率 e 決定。透過在切線方向施加瞬間速度增量 Δv，即可改變軌道半長軸、執行最省燃料的霍曼轉移，或突破逃脫速率離開地球重力井。",
        helpCosmicTitle: "1. 第一與第二宇宙速率",
        helpCosmicDesc:
          "v₁ 為維持半徑 r 圓軌道所需的切線速率；v₂ = √2 v₁ 為讓總力學能恰好為零、飛向無窮遠處的逃脫速率。",
        helpEnergyTitle: "2. 能量與軌道形狀",
        helpBound: "ε < 0 (0 ≤ e < 1)：束縛軌道，圓形 (e = 0) 或橢圓形 (0 < e < 1)。",
        helpParabolic: "ε = 0 (e = 1)：拋物線臨界逃脫，r → ∞ 時速率趨近 0。",
        helpHyperbolic: "ε > 0 (e > 1)：雙曲線逃脫，r → ∞ 時仍保有正的剩餘速率。",
        helpHohmannTitle: "3. 霍曼轉移軌道（雙脈衝變軌）",
        helpHohmannDesc:
          "從內圓軌道 r₁ 轉移至外圓軌道 r₂ 時，先於近地點加速 Δv₁ 進入相切的轉移橢圓；飛行半個週期 t_H 到達遠地點後，再加速 Δv₂ 完成圓軌道化。",
        creditsTitle: "3D 模型授權 (CC BY 4.0)",
        creditsDesc: "本模擬使用的衛星網格來自 Polyfork：",
        close: "關閉",
        axisRadius: "地心距 r (Rₑ)",
        axisEnergy: "單位質量能量 (MJ/kg)",
        axisTime: "時間 t (min)",
        axisSpeed: "速率 (km/s)",
        dsKE: "動能 K",
        dsPE: "位能 U",
        dsTotalE: "總能 ε",
        dsCurrent: "目前衛星位置",
        dsSpeed: "衛星速率 v",
        dsVesc: "局部逃脫速率 v₂(r)",
      }
    : {
        pageTitle: "Escape Velocity & Hohmann",
        hudTitle: "Orbital Energy Monitor",
        hudOrbit: "Orbit",
        loadingAssets: "Initializing Earth & spacecraft scene...",
        assetFallbackNotice: "Using geometric fallback spacecraft mesh",
        toggleVectors: "Vectors",
        toggleVectorsTitle: "Toggle velocity and gravity vectors",
        toggleMarkers: "Apsides",
        toggleMarkersTitle: "Toggle periapsis and apoapsis markers",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Physics guide",
        legendStart: "Start Orbit",
        legendTarget: "Target Orbit",
        legendTransfer: "Trail / Burn",
        legendGravity: "Gravity",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        presetLabel: "Launch / Transfer Presets",
        presetCircular: "Circular Orbit (v₁)",
        presetHohmann: "Hohmann Transfer",
        presetParabolic: "Escape Parabola (v₂)",
        presetHyperbolic: "Hyperbolic (>v₂)",
        initialAltLabel: "Initial Altitude h₁",
        targetAltLabel: "Target Altitude h₂",
        manualBurnLabel: "Manual Tangential Δv",
        fireBurnBtn: "Fire Impulse Burn",
        timeWarpLabel: "Time Warp",
        showEnergyHintLabel: "Energy Hints",
        showConicLabel: "Predicted Orbit",
        restartBtn: "Reset Orbit",
        pauseBtn: "Pause",
        resumeBtn: "Resume",
        chartEnergyVsR: "Energy vs Radius (K, U, ε vs r)",
        chartEnergyVsTime: "Energy vs Time (K, U, ε vs t)",
        chartSpeedVsTime: "Speed vs Escape (v vs t)",
        exportChartCsv: "Export Chart CSV",
        exportLogsCsv: "Export Simulation Data CSV",
        dataOrbitType: "Orbit Class",
        dataTime: "Elapsed Time",
        dataAltitude: "Altitude h",
        dataRadius: "Radius r",
        dataSpeed: "Speed v",
        dataEccentricity: "Eccentricity e",
        dataSemiMajor: "Semi-major axis a",
        dataHohmannTime: "Hohmann Half-Period",
        orbitCircular: "Circular (Bound)",
        orbitElliptical: "Elliptical (Bound)",
        orbitParabolic: "Parabolic (Escape)",
        orbitHyperbolic: "Hyperbolic (Unbound)",
        statusBoundNeg: "ε < 0: Bound orbit — trapped in Earth's gravity well",
        statusParabolicZero: "ε ≈ 0: Escape velocity — just reaches infinity",
        statusHyperbolicPos: "ε > 0: Unbound — escapes with excess speed",
        statusHohmannCoast: "Hohmann transfer coasting — burn 2 scheduled at apoapsis",
        statusHohmannDone: "Hohmann transfer complete! Circularized at target orbit",
        statusEscaped: "Escaped beyond view range — reset to relaunch",
        statusCrashed: "Re-entered Earth's atmosphere — reset to relaunch",
        helpModalTitle: "Escape Velocity & Hohmann Transfer Physics",
        helpIntro:
          "In an inverse-square gravitational field, an orbit's conic section is completely governed by specific mechanical energy ε = K + U and eccentricity e. Applying tangential velocity impulses Δv reshapes the orbit, performs minimum-energy Hohmann transfers, or breaks free of Earth's gravity well.",
        helpCosmicTitle: "1. Circular & Escape Velocities",
        helpCosmicDesc:
          "v₁ sustains a circular orbit at radius r, while v₂ = √2 v₁ gives zero total energy so the spacecraft coasts to infinity.",
        helpEnergyTitle: "2. Energy & Conic Classification",
        helpBound: "ε < 0 (0 ≤ e < 1): Bound orbit — circle (e = 0) or ellipse (0 < e < 1).",
        helpParabolic: "ε = 0 (e = 1): Parabolic escape — speed approaches 0 as r → ∞.",
        helpHyperbolic: "ε > 0 (e > 1): Hyperbolic escape — retains positive speed as r → ∞.",
        helpHohmannTitle: "3. Hohmann Transfer (Two-Impulse Maneuver)",
        helpHohmannDesc:
          "To climb from circular orbit r₁ to r₂, fire Δv₁ at periapsis into a tangent transfer ellipse, coast half a period t_H to apoapsis, then fire Δv₂ to circularize.",
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsDesc: "Spacecraft mesh sourced from Polyfork:",
        close: "Close",
        axisRadius: "Radius r (Rₑ)",
        axisEnergy: "Specific Energy (MJ/kg)",
        axisTime: "Time t (min)",
        axisSpeed: "Speed (km/s)",
        dsKE: "Kinetic K",
        dsPE: "Potential U",
        dsTotalE: "Total ε",
        dsCurrent: "Current Position",
        dsSpeed: "Speed v",
        dsVesc: "Escape v₂(r)",
      },
);

// Reactive UI state
const isClient = ref(false);
const isLoadingAssets = ref(true);
const assetFallbackUsed = ref(false);
const showHelpModal = ref(false);
const activeMobileTab = ref<MobilePanelTab>("control");
const sidebarWidth = ref(340);

const activePreset = ref<OrbitPreset>("hohmann");
const initialAltKm = ref(1200);
const targetAltKm = ref(24000);
const manualDeltaV = ref(1.0);
const timeWarp = ref(1200);
const showVectors = ref(true);
const showMarkers = ref(true);
const showEnergyHints = ref(true);
const showConicPreview = ref(true);
const isPaused = ref(false);
const hasCrashed = ref(false);
const hasEscaped = ref(false);
const selectedChartMode = ref<ChartMode>("energyVsR");

// Hohmann autopilot state
const hohmannPhase = ref<"idle" | "coasting" | "completed">("idle");
let hohmannBurn2Timer = 0;

// Telemetry reactive snapshot
const telemetry = ref<TelemetryState>({
  timeS: 0,
  rKm: R_EARTH + 1200,
  rRe: (R_EARTH + 1200) / R_EARTH,
  altitudeKm: 1200,
  speedKms: Math.sqrt(MU / (R_EARTH + 1200)),
  vCircLocal: Math.sqrt(MU / (R_EARTH + 1200)),
  vEscLocal: Math.sqrt((2 * MU) / (R_EARTH + 1200)),
  eccentricity: 0,
  semiMajorRe: (R_EARTH + 1200) / R_EARTH,
  rpRe: (R_EARTH + 1200) / R_EARTH,
  raRe: (R_EARTH + 1200) / R_EARTH,
  keMJ: 0,
  peMJ: 0,
  energyMJ: 0,
  category: "circular",
});

const logs: LogEntry[] = [];
const logCount = ref(0);

const hohmannPlan = computed(() => {
  const r1 = R_EARTH + initialAltKm.value;
  const r2 = Math.max(r1 + 1000, R_EARTH + targetAltKm.value);
  const v1 = Math.sqrt(MU / r1);
  const v2 = Math.sqrt(MU / r2);
  const dv1 = v1 * (Math.sqrt((2 * r2) / (r1 + r2)) - 1);
  const dv2 = v2 * (1 - Math.sqrt((2 * r1) / (r1 + r2)));
  const transferTimeS = Math.PI * Math.sqrt(Math.pow(r1 + r2, 3) / (8 * MU));
  return { r1, r2, v1, v2, dv1, dv2, transferTimeS };
});

const orbitTypeLabel = computed(() => {
  switch (telemetry.value.category) {
    case "circular":
      return ui.value.orbitCircular;
    case "elliptical":
      return ui.value.orbitElliptical;
    case "parabolic":
      return ui.value.orbitParabolic;
    case "hyperbolic":
      return ui.value.orbitHyperbolic;
  }
});

const orbitClassColor = computed(() => {
  switch (telemetry.value.category) {
    case "circular":
      return "text-cyan-400";
    case "elliptical":
      return "text-amber-400";
    case "parabolic":
      return "text-violet-400";
    case "hyperbolic":
      return "text-rose-400";
  }
});

const statusBannerText = computed(() => {
  if (hasCrashed.value) return ui.value.statusCrashed;
  if (hasEscaped.value) return ui.value.statusEscaped;
  if (hohmannPhase.value === "coasting") return ui.value.statusHohmannCoast;
  if (hohmannPhase.value === "completed") return ui.value.statusHohmannDone;
  if (telemetry.value.category === "parabolic") return ui.value.statusParabolicZero;
  if (telemetry.value.category === "hyperbolic") return ui.value.statusHyperbolicPos;
  return ui.value.statusBoundNeg;
});

const statusBadgeBorder = computed(() => {
  if (hasCrashed.value) return "border-rose-500/50";
  if (hasEscaped.value || telemetry.value.category === "hyperbolic") return "border-rose-400/40";
  if (hohmannPhase.value === "coasting") return "border-amber-400/40";
  if (hohmannPhase.value === "completed") return "border-emerald-400/40";
  if (telemetry.value.category === "parabolic") return "border-violet-400/40";
  return "border-sky-400/35";
});

const statusTextColor = computed(() => {
  if (hasCrashed.value || hasEscaped.value || telemetry.value.category === "hyperbolic") {
    return "text-rose-400";
  }
  if (hohmannPhase.value === "coasting") return "text-amber-300";
  if (hohmannPhase.value === "completed") return "text-emerald-300";
  if (telemetry.value.category === "parabolic") return "text-violet-300";
  return "text-sky-300";
});

const statusIcon = computed(() => {
  if (hasCrashed.value) return "lucide:alert-octagon";
  if (hasEscaped.value || telemetry.value.category === "hyperbolic") return "lucide:arrow-up-right";
  if (hohmannPhase.value === "coasting") return "lucide:navigation";
  if (hohmannPhase.value === "completed") return "lucide:check-circle-2";
  if (telemetry.value.category === "parabolic") return "lucide:infinity";
  return "lucide:orbit";
});

// Template refs
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

// Non-reactive simulation state
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let earthMesh: THREE.Mesh;
let satGroup: THREE.Group;
let satModel: NormalizedPolyforkModel | null = null;
let thrusterGroup: THREE.Group;
let startOrbitRing: THREE.LineLoop;
let targetOrbitRing: THREE.LineLoop;
let conicPreviewLine: THREE.Line;
let trailLine: THREE.Line;
let velArrow: THREE.ArrowHelper;
let gravArrow: THREE.ArrowHelper;
let periMarker: THREE.Mesh;
let apoMarker: THREE.Mesh;
let burnPulseMesh: THREE.Mesh;
let burnPulseTimer = 0;
let thrusterTimer = 0;

// Cannon-es world (keeps rigid satellite body synchronized with orbital state)
let physicsWorld: CANNON.World;
let satBody: CANNON.Body;

// Orbital state in km & km/s (XZ plane, +Y orbit normal for CCW prograde)
let px = R_EARTH + 1200;
let pz = 0;
let vx = 0;
let vz = -Math.sqrt(MU / (R_EARTH + 1200));
let simTimeS = 0;
let frameCounter = 0;
let rafId: number | null = null;
let chartInstance: Chart | null = null;
let resizing = false;

const trailPoints: THREE.Vector3[] = [];
const trailColors: number[] = [];

// Generate procedural Earth texture on offscreen canvas
function createEarthTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  const oceanGrad = ctx.createLinearGradient(0, 0, 0, 512);
  oceanGrad.addColorStop(0, "#103b66");
  oceanGrad.addColorStop(0.5, "#0d4f8b");
  oceanGrad.addColorStop(1, "#0b2e52");
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle stylized continents
  const landmasses = [
    // Americas
    { x: 245, y: 155, rx: 78, ry: 55, rot: -0.25, color: "#2d7d46" },
    { x: 295, y: 235, rx: 32, ry: 22, rot: 0.4, color: "#3d8b40" },
    { x: 335, y: 335, rx: 46, ry: 72, rot: 0.15, color: "#2f7a44" },
    // Europe / Africa
    { x: 545, y: 145, rx: 56, ry: 34, rot: 0.1, color: "#3b8447" },
    { x: 558, y: 268, rx: 64, ry: 76, rot: 0.05, color: "#b79958" },
    { x: 562, y: 318, rx: 42, ry: 44, rot: -0.1, color: "#337c42" },
    // Asia / Australia
    { x: 705, y: 158, rx: 128, ry: 60, rot: -0.08, color: "#357c45" },
    { x: 678, y: 186, rx: 68, ry: 28, rot: 0.1, color: "#a99259" },
    { x: 830, y: 348, rx: 52, ry: 34, rot: 0.12, color: "#a67642" },
  ];

  for (const m of landmasses) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.rot);
    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, m.rx, m.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Polar ice caps
  ctx.fillStyle = "rgba(226, 238, 250, 0.88)";
  ctx.fillRect(0, 0, 1024, 34);
  ctx.fillRect(0, 474, 1024, 38);

  // Subtle lat/lon grid lines
  ctx.strokeStyle = "rgba(186, 230, 253, 0.16)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1024; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 64; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCircleLine(radiusScene: number, color: number, opacity: number): THREE.LineLoop {
  const pts: THREE.Vector3[] = [];
  const segs = 128;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * radiusScene, 0, Math.sin(a) * radiusScene));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity,
  });
  return new THREE.LineLoop(geo, mat);
}

function updateOrbitRingGeometry(line: THREE.LineLoop, radiusScene: number) {
  const segs = 128;
  const pos = line.geometry.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pos.setXYZ(i, Math.cos(a) * radiusScene, 0, Math.sin(a) * radiusScene);
  }
  pos.needsUpdate = true;
}

function initPhysics() {
  physicsWorld = new CANNON.World({
    gravity: new CANNON.Vec3(0, 0, 0),
  });
  satBody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Sphere(0.18),
    position: new CANNON.Vec3(px * KM_TO_SCENE, 0, pz * KM_TO_SCENE),
  });
  physicsWorld.addBody(satBody);
}

function initOrbitControls() {
  if (!camera || !renderer) return;
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 3.2;
  controls.maxDistance = 42;
  controls.target.set(0, 0, 0);
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale = aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const baseDist = Math.max(15.5, (R_EARTH + targetAltKm.value) * KM_TO_SCENE * 2.55);
  const finalDist = Math.min(controls.maxDistance * 0.9, baseDist * aspectScale);
  camera.position.set(finalDist * 0.28, finalDist * 0.72, finalDist * 0.68);
  controls.target.set(0, 0, 0);
  controls.update();
}

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040814);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 200);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  initOrbitControls();

  // Lighting
  const hemi = new THREE.HemisphereLight(0x9ec5ff, 0x101828, 0.9);
  scene.add(hemi);
  const sunLight = new THREE.DirectionalLight(0xfff5e0, 2.2);
  sunLight.position.set(18, 12, 14);
  scene.add(sunLight);

  // Starfield
  const starGeo = new THREE.BufferGeometry();
  const starCount = 1000;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 65 + Math.random() * 55;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xdbeafe,
    size: 0.22,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.78,
  });
  scene.add(new THREE.Points(starGeo, starMat));

  // Earth sphere + subtle atmosphere shell
  const earthGeo = new THREE.SphereGeometry(SCENE_EARTH_RADIUS, 48, 32);
  const earthMat = new THREE.MeshStandardMaterial({
    map: createEarthTexture(),
    roughness: 0.78,
    metalness: 0.08,
  });
  earthMesh = new THREE.Mesh(earthGeo, earthMat);
  scene.add(earthMesh);

  const atmoGeo = new THREE.SphereGeometry(SCENE_EARTH_RADIUS * 1.045, 40, 28);
  const atmoMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.16,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  scene.add(new THREE.Mesh(atmoGeo, atmoMat));

  // Equatorial reference polar grid (very subtle)
  const polarGrid = new THREE.PolarGridHelper(16, 8, 8, 64, 0x334155, 0x1e293b);
  polarGrid.position.y = -0.02;
  scene.add(polarGrid);

  // Orbit rings (initial & target)
  startOrbitRing = makeCircleLine((R_EARTH + initialAltKm.value) * KM_TO_SCENE, 0x38bdf8, 0.55);
  targetOrbitRing = makeCircleLine((R_EARTH + targetAltKm.value) * KM_TO_SCENE, 0x34d399, 0.5);
  scene.add(startOrbitRing, targetOrbitRing);

  // Predicted conic curve line
  const conicGeo = new THREE.BufferGeometry();
  conicGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(260 * 3), 3));
  const conicMat = new THREE.LineDashedMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.42,
    dashSize: 0.35,
    gapSize: 0.22,
  });
  conicPreviewLine = new THREE.Line(conicGeo, conicMat);
  scene.add(conicPreviewLine);

  // Actual trail with vertex colors
  const trailGeo = new THREE.BufferGeometry();
  const maxVerts = MAX_TRAIL_POINTS;
  trailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(maxVerts * 3), 3));
  trailGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(maxVerts * 3), 3));
  trailGeo.setDrawRange(0, 0);
  const trailMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.95,
  });
  trailLine = new THREE.Line(trailGeo, trailMat);
  scene.add(trailLine);

  // Spacecraft group + thruster plume
  satGroup = new THREE.Group();
  thrusterGroup = new THREE.Group();
  const plumeGeo = new THREE.ConeGeometry(0.16, 0.95, 16);
  plumeGeo.rotateX(Math.PI / 2);
  plumeGeo.translate(0, 0, -0.58);
  const plumeMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const plumeMesh = new THREE.Mesh(plumeGeo, plumeMat);
  const coreGeo = new THREE.ConeGeometry(0.08, 0.65, 12);
  coreGeo.rotateX(Math.PI / 2);
  coreGeo.translate(0, 0, -0.44);
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  thrusterGroup.add(plumeMesh, new THREE.Mesh(coreGeo, coreMat));
  thrusterGroup.visible = false;
  satGroup.add(thrusterGroup);
  scene.add(satGroup);

  // Velocity & Gravity vectors
  velArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 0, -1), new THREE.Vector3(), 1.4, 0x34d399, 0.34, 0.2);
  gravArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 1.1, 0xfb923c, 0.3, 0.18);
  scene.add(velArrow, gravArrow);

  // Periapsis & Apoapsis markers
  const mGeo = new THREE.OctahedronGeometry(0.16, 0);
  periMarker = new THREE.Mesh(mGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
  apoMarker = new THREE.Mesh(mGeo.clone(), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
  scene.add(periMarker, apoMarker);

  // Burn pulse ring
  const pulseGeo = new THREE.RingGeometry(0.22, 0.32, 32);
  pulseGeo.rotateX(-Math.PI / 2);
  burnPulseMesh = new THREE.Mesh(
    pulseGeo,
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  burnPulseMesh.visible = false;
  scene.add(burnPulseMesh);

  resetCameraView();
}

async function loadPolyforkAssets() {
  isLoadingAssets.value = true;
  const results = await Promise.allSettled([
    loadPolyforkModel("/models/polyfork/comm-satellite.glb", {
      targetLength: 0.72,
      alignBottomToZero: false,
    }),
  ]);
  const res = results[0];
  if (res && res.status === "fulfilled") {
    satModel = res.value;
    assetFallbackUsed.value = false;
  } else {
    satModel = createFallbackModel(0.45, 0.22, 0.3, 0x94a3b8, false);
    assetFallbackUsed.value = true;
  }
  if (satGroup && satModel) {
    satGroup.add(satModel.object);
  }
  isLoadingAssets.value = false;
}

function computeTelemetry(): TelemetryState {
  const rKm = Math.hypot(px, pz);
  const v2 = vx * vx + vz * vz;
  const speedKms = Math.sqrt(v2);
  const keMJ = 0.5 * v2; // (km/s)^2 == MJ/kg
  const peMJ = -MU / rKm;
  const energyMJ = keMJ + peMJ;
  const vCircLocal = Math.sqrt(MU / rKm);
  const vEscLocal = Math.sqrt((2 * MU) / rKm);

  const h = pz * vx - px * vz;
  const hMag = Math.abs(h);
  const rdotv = px * vx + pz * vz;
  const c = v2 - MU / rKm;
  const ex = (c * px - rdotv * vx) / MU;
  const ez = (c * pz - rdotv * vz) / MU;
  const eccentricity = Math.hypot(ex, ez);

  let category: OrbitCategory = "elliptical";
  if (Math.abs(energyMJ) / (MU / rKm) < 0.008 || (eccentricity >= 0.992 && eccentricity <= 1.008)) {
    category = "parabolic";
  } else if (energyMJ > 0) {
    category = "hyperbolic";
  } else if (eccentricity < 0.015) {
    category = "circular";
  }

  const p = (hMag * hMag) / MU;
  const rpKm = p / (1 + eccentricity);
  const raKm = category === "circular" || category === "elliptical" ? p / Math.max(1e-6, 1 - eccentricity) : null;
  const semiMajorKm = category === "circular" || category === "elliptical" ? -MU / (2 * energyMJ) : null;

  return {
    timeS: simTimeS,
    rKm,
    rRe: rKm / R_EARTH,
    altitudeKm: rKm - R_EARTH,
    speedKms,
    vCircLocal,
    vEscLocal,
    eccentricity,
    semiMajorRe: semiMajorKm === null ? null : semiMajorKm / R_EARTH,
    rpRe: rpKm / R_EARTH,
    raRe: raKm === null ? null : raKm / R_EARTH,
    keMJ,
    peMJ,
    energyMJ,
    category,
  };
}

function getCategoryColor(cat: OrbitCategory): THREE.Color {
  switch (cat) {
    case "circular":
      return new THREE.Color(0x38bdf8);
    case "elliptical":
      return new THREE.Color(0xfbbf24);
    case "parabolic":
      return new THREE.Color(0xa78bfa);
    case "hyperbolic":
      return new THREE.Color(0xfb7185);
  }
}

function updateConicPreview() {
  if (!conicPreviewLine) return;
  conicPreviewLine.visible = showConicPreview.value;
  if (!showConicPreview.value) return;

  const rKm = Math.hypot(px, pz);
  const v2 = vx * vx + vz * vz;
  const hMag = Math.abs(pz * vx - px * vz);
  const p = (hMag * hMag) / MU;
  const rdotv = px * vx + pz * vz;
  const c = v2 - MU / rKm;
  const ex = (c * px - rdotv * vx) / MU;
  const ez = (c * pz - rdotv * vz) / MU;
  const e = Math.hypot(ex, ez);
  const thetaP = e > 1e-4 ? Math.atan2(ez, ex) : Math.atan2(pz, px);

  const posAttr = conicPreviewLine.geometry.getAttribute("position") as THREE.BufferAttribute;
  const count = 260;

  let nuStart = 0;
  let nuEnd = Math.PI * 2;
  if (e >= 0.992) {
    const nuAsym = e > 1.0001 ? Math.acos(-1 / e) - 0.08 : Math.PI - 0.25;
    nuStart = -nuAsym;
    nuEnd = nuAsym;
  }

  let validCount = 0;
  const maxSceneR = 16;
  for (let i = 0; i < count; i++) {
    const nu = nuStart + (i / (count - 1)) * (nuEnd - nuStart);
    const denom = 1 + e * Math.cos(nu);
    if (denom <= 0.01) continue;
    const rScene = (p / denom) * KM_TO_SCENE;
    if (rScene > maxSceneR || rScene < 0.2) continue;
    const ang = thetaP + nu;
    posAttr.setXYZ(validCount, Math.cos(ang) * rScene, 0, Math.sin(ang) * rScene);
    validCount++;
  }
  posAttr.needsUpdate = true;
  conicPreviewLine.geometry.setDrawRange(0, validCount);
  conicPreviewLine.computeLineDistances();

  const col = getCategoryColor(telemetry.value.category);
  (conicPreviewLine.material as THREE.LineDashedMaterial).color.copy(col);

  // Periapsis & Apoapsis markers
  if (showMarkers.value && p > 0) {
    const rpScene = (p / (1 + e)) * KM_TO_SCENE;
    periMarker.position.set(Math.cos(thetaP) * rpScene, 0, Math.sin(thetaP) * rpScene);
    periMarker.visible = rpScene <= maxSceneR && rpScene >= SCENE_EARTH_RADIUS * 0.98;
    if (e < 0.992) {
      const raScene = (p / (1 - e)) * KM_TO_SCENE;
      const apoAng = thetaP + Math.PI;
      apoMarker.position.set(Math.cos(apoAng) * raScene, 0, Math.sin(apoAng) * raScene);
      apoMarker.visible = raScene <= maxSceneR;
    } else {
      apoMarker.visible = false;
    }
  } else {
    periMarker.visible = false;
    apoMarker.visible = false;
  }
}

function triggerBurnVisual(isPrograde: boolean) {
  thrusterTimer = 1.35;
  burnPulseTimer = 1.1;
  if (burnPulseMesh) {
    burnPulseMesh.position.set(px * KM_TO_SCENE, 0.02, pz * KM_TO_SCENE);
    burnPulseMesh.scale.set(1, 1, 1);
    burnPulseMesh.visible = true;
    const mat = burnPulseMesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(isPrograde ? 0xfbbf24 : 0xfb7185);
    mat.opacity = 0.85;
  }
}

function appendTrailPoint(cat: OrbitCategory) {
  const pt = new THREE.Vector3(px * KM_TO_SCENE, 0, pz * KM_TO_SCENE);
  if (trailPoints.length > 0 && pt.distanceTo(trailPoints[trailPoints.length - 1]!) < 0.06) {
    return;
  }
  const c = getCategoryColor(cat);
  trailPoints.push(pt);
  trailColors.push(c.r, c.g, c.b);
  if (trailPoints.length > MAX_TRAIL_POINTS) {
    trailPoints.shift();
    trailColors.splice(0, 3);
  }
  if (!trailLine) return;
  const posAttr = trailLine.geometry.getAttribute("position") as THREE.BufferAttribute;
  const colAttr = trailLine.geometry.getAttribute("color") as THREE.BufferAttribute;
  for (let i = 0; i < trailPoints.length; i++) {
    const p = trailPoints[i]!;
    posAttr.setXYZ(i, p.x, p.y, p.z);
    colAttr.setXYZ(i, trailColors[i * 3]!, trailColors[i * 3 + 1]!, trailColors[i * 3 + 2]!);
  }
  posAttr.needsUpdate = true;
  colAttr.needsUpdate = true;
  trailLine.geometry.setDrawRange(0, trailPoints.length);
}

function clearTrail() {
  trailPoints.length = 0;
  trailColors.length = 0;
  if (trailLine) trailLine.geometry.setDrawRange(0, 0);
}

function logFrame(state: TelemetryState) {
  if (logs.length >= MAX_LOGS) logs.shift();
  logs.push({
    tMin: state.timeS / 60,
    rRe: state.rRe,
    altKm: state.altitudeKm,
    vKms: state.speedKms,
    vCircKms: state.vCircLocal,
    vEscKms: state.vEscLocal,
    e: state.eccentricity,
    keMJ: state.keMJ,
    peMJ: state.peMJ,
    totalEMJ: state.energyMJ,
    category: state.category,
  });
  logCount.value = logs.length;
}

function clearLogs() {
  logs.length = 0;
  logCount.value = 0;
}

function syncVisuals() {
  if (!satGroup) return;
  const sx = px * KM_TO_SCENE;
  const sz = pz * KM_TO_SCENE;
  satGroup.position.set(sx, 0, sz);

  const speed = Math.hypot(vx, vz);
  if (speed > 1e-6) {
    satGroup.lookAt(sx + vx / speed, 0, sz + vz / speed);
  }

  // Update vectors
  const rKm = Math.hypot(px, pz);
  velArrow.visible = showVectors.value && speed > 1e-5;
  gravArrow.visible = showVectors.value && rKm > 1e-5;
  if (showVectors.value) {
    velArrow.position.set(sx, 0, sz);
    const vDir = new THREE.Vector3(vx / speed, 0, vz / speed);
    velArrow.setDirection(vDir);
    velArrow.setLength(Math.min(2.4, Math.max(0.6, speed * 0.17)), 0.28, 0.16);

    gravArrow.position.set(sx, 0, sz);
    const gDir = new THREE.Vector3(-px / rKm, 0, -pz / rKm);
    gravArrow.setDirection(gDir);
    const gRel = Math.pow(R_EARTH / rKm, 2);
    gravArrow.setLength(Math.min(1.6, Math.max(0.45, 1.35 * gRel)), 0.24, 0.14);
  }

  // Update thruster & pulse
  if (thrusterTimer > 0) {
    thrusterTimer = Math.max(0, thrusterTimer - FIXED_DT);
    thrusterGroup.visible = true;
    const flick = 0.85 + Math.random() * 0.3;
    const fade = Math.min(1, thrusterTimer / 0.5);
    thrusterGroup.scale.set(fade, fade, flick * fade);
  } else {
    thrusterGroup.visible = false;
  }

  if (burnPulseTimer > 0 && burnPulseMesh) {
    burnPulseTimer = Math.max(0, burnPulseTimer - FIXED_DT);
    const progress = 1 - burnPulseTimer / 1.1;
    const s = 1 + progress * 3.8;
    burnPulseMesh.scale.set(s, s, s);
    (burnPulseMesh.material as THREE.MeshBasicMaterial).opacity = (1 - progress) * 0.78;
    if (burnPulseTimer === 0) burnPulseMesh.visible = false;
  }
}

function stepVerlet(dt: number) {
  const r2 = px * px + pz * pz;
  const r = Math.sqrt(r2);
  const invR3 = -MU / (r2 * r);
  const ax = invR3 * px;
  const az = invR3 * pz;

  const npx = px + vx * dt + 0.5 * ax * dt * dt;
  const npz = pz + vz * dt + 0.5 * az * dt * dt;

  const nr2 = npx * npx + npz * npz;
  const nr = Math.sqrt(nr2);
  const nInvR3 = -MU / (nr2 * nr);
  const nax = nInvR3 * npx;
  const naz = nInvR3 * npz;

  px = npx;
  pz = npz;
  vx += 0.5 * (ax + nax) * dt;
  vz += 0.5 * (az + naz) * dt;
  simTimeS += dt;
}

function stepSimulation() {
  if (isPaused.value || hasCrashed.value || hasEscaped.value) return;

  let remainingDt = FIXED_DT * timeWarp.value;
  // Cap substep so Hohmann apoapsis burn fires at the exact transfer time
  const maxStep = 6;
  while (remainingDt > 1e-6) {
    let dt = Math.min(maxStep, remainingDt);
    let triggerBurn2 = false;
    if (hohmannPhase.value === "coasting") {
      const timeToBurn2 = hohmannPlan.value.transferTimeS - hohmannBurn2Timer;
      if (timeToBurn2 <= dt) {
        dt = Math.max(1e-4, timeToBurn2);
        triggerBurn2 = true;
      }
      hohmannBurn2Timer += dt;
    }

    stepVerlet(dt);
    remainingDt -= dt;

    if (triggerBurn2) {
      const speed = Math.hypot(vx, vz);
      if (speed > 1e-6) {
        const dv2 = hohmannPlan.value.dv2;
        vx += (vx / speed) * dv2;
        vz += (vz / speed) * dv2;
      }
      hohmannPhase.value = "completed";
      triggerBurnVisual(true);
      updateConicPreview();
    }

    const rNow = Math.hypot(px, pz);
    if (rNow <= R_EARTH) {
      hasCrashed.value = true;
      break;
    }
    if (rNow >= ESCAPE_STOP_RE * R_EARTH) {
      hasEscaped.value = true;
      break;
    }
  }

  // Sync cannon-es rigid body state
  if (satBody && physicsWorld) {
    satBody.position.set(px * KM_TO_SCENE, 0, pz * KM_TO_SCENE);
    satBody.velocity.set(vx * KM_TO_SCENE, 0, vz * KM_TO_SCENE);
    physicsWorld.step(FIXED_DT);
  }

  const state = computeTelemetry();
  telemetry.value = state;
  appendTrailPoint(state.category);
  syncVisuals();
  logFrame(state);

  frameCounter++;
  if (frameCounter % 4 === 0 || hasCrashed.value || hasEscaped.value) {
    updateConicPreview();
    updateChart();
  }
}

function resetSimulation() {
  const r1 = R_EARTH + initialAltKm.value;
  const v1 = Math.sqrt(MU / r1);
  px = r1;
  pz = 0;
  vx = 0;
  simTimeS = 0;
  frameCounter = 0;
  hasCrashed.value = false;
  hasEscaped.value = false;
  isPaused.value = false;
  hohmannPhase.value = "idle";
  hohmannBurn2Timer = 0;
  thrusterTimer = 0;
  burnPulseTimer = 0;

  if (activePreset.value === "circular") {
    vz = -v1;
  } else if (activePreset.value === "hohmann") {
    vz = -(v1 + hohmannPlan.value.dv1);
    hohmannPhase.value = "coasting";
    triggerBurnVisual(true);
  } else if (activePreset.value === "parabolic") {
    vz = -v1 * Math.SQRT2;
    triggerBurnVisual(true);
  } else {
    vz = -v1 * Math.SQRT2 * 1.2;
    triggerBurnVisual(true);
  }

  if (startOrbitRing) updateOrbitRingGeometry(startOrbitRing, r1 * KM_TO_SCENE);
  if (targetOrbitRing) updateOrbitRingGeometry(targetOrbitRing, hohmannPlan.value.r2 * KM_TO_SCENE);

  clearTrail();
  clearLogs();
  const state = computeTelemetry();
  telemetry.value = state;
  appendTrailPoint(state.category);
  logFrame(state);
  syncVisuals();
  updateConicPreview();
  updateChart();
}

function launchPreset(preset: OrbitPreset) {
  activePreset.value = preset;
  resetSimulation();
}

function onOrbitConfigChanged() {
  if (targetAltKm.value < initialAltKm.value + 1500) {
    targetAltKm.value = initialAltKm.value + 1500;
  }
  resetSimulation();
}

function onTargetAltChanged() {
  if (targetAltKm.value < initialAltKm.value + 1500) {
    targetAltKm.value = initialAltKm.value + 1500;
  }
  if (targetOrbitRing) {
    updateOrbitRingGeometry(targetOrbitRing, hohmannPlan.value.r2 * KM_TO_SCENE);
  }
  if (activePreset.value === "hohmann") {
    resetSimulation();
  }
}

function setTargetAlt(alt: number) {
  targetAltKm.value = alt;
  onTargetAltChanged();
}

function applyManualBurn() {
  if (hasCrashed.value || hasEscaped.value) return;
  const speed = Math.hypot(vx, vz);
  if (speed < 1e-6) return;
  const newSpeed = Math.max(0.5, speed + manualDeltaV.value);
  vx = (vx / speed) * newSpeed;
  vz = (vz / speed) * newSpeed;
  hohmannPhase.value = "idle";
  triggerBurnVisual(manualDeltaV.value >= 0);
  const state = computeTelemetry();
  telemetry.value = state;
  logFrame(state);
  updateConicPreview();
  updateChart();
}

function togglePause() {
  isPaused.value = !isPaused.value;
  if (isPaused.value) updateChart();
}

// Chart.js setup & update
function initChart() {
  if (!chartCanvasRef.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  chartInstance = new Chart(chartCanvasRef.value, {
    type: "line",
    data: { datasets: [] },
    options: {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "nearest", intersect: false },
      plugins: {
        legend: {
          labels: { boxWidth: 10, font: { size: 10 } },
        },
        tooltip: {
          enabled: true,
        },
      },
      scales: {
        x: {
          type: "linear",
          title: { display: true, text: "", font: { size: 10 } },
          ticks: { font: { size: 9 } },
        },
        y: {
          title: { display: true, text: "", font: { size: 10 } },
          ticks: { font: { size: 9 } },
        },
      },
    },
  });
  updateChart();
}

function buildEnergyVsRData() {
  const maxR = Math.max(8, Math.ceil(telemetry.value.rRe * 1.25));
  const uCurve: { x: number; y: number }[] = [];
  const eLine: { x: number; y: number }[] = [];
  const kCurve: { x: number; y: number }[] = [];
  const curE = telemetry.value.energyMJ;
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const rRe = 1 + (i / steps) * (maxR - 1);
    const u = -MU / (rRe * R_EARTH);
    const k = Math.max(0, curE - u);
    uCurve.push({ x: Number(rRe.toFixed(2)), y: Number(u.toFixed(2)) });
    eLine.push({ x: Number(rRe.toFixed(2)), y: Number(curE.toFixed(2)) });
    if (curE >= u - 0.1) {
      kCurve.push({ x: Number(rRe.toFixed(2)), y: Number(k.toFixed(2)) });
    }
  }
  return { uCurve, eLine, kCurve, maxR };
}

function updateChart() {
  if (!chartInstance) return;
  const mode = selectedChartMode.value;
  const opts = chartInstance.options;

  if (mode === "energyVsR") {
    const { uCurve, eLine, kCurve, maxR } = buildEnergyVsRData();
    const curR = Number(telemetry.value.rRe.toFixed(3));
    chartInstance.data.datasets = [
      {
        label: ui.value.dsPE,
        data: uCurve,
        borderColor: "#38bdf8",
        backgroundColor: "#38bdf8",
        borderWidth: 2,
        pointRadius: 0,
      },
      {
        label: ui.value.dsKE,
        data: kCurve,
        borderColor: "#34d399",
        backgroundColor: "#34d399",
        borderWidth: 2,
        pointRadius: 0,
      },
      {
        label: ui.value.dsTotalE,
        data: eLine,
        borderColor: telemetry.value.energyMJ >= 0 ? "#fb7185" : "#fbbf24",
        borderDash: [5, 4],
        borderWidth: 2,
        pointRadius: 0,
      },
      {
        label: ui.value.dsCurrent,
        data: [
          { x: curR, y: Number(telemetry.value.peMJ.toFixed(2)) },
          { x: curR, y: Number(telemetry.value.keMJ.toFixed(2)) },
          { x: curR, y: Number(telemetry.value.energyMJ.toFixed(2)) },
        ],
        showLine: false,
        borderColor: "#f8fafc",
        backgroundColor: "#f8fafc",
        pointRadius: 4.5,
      },
    ];
    if (opts.scales?.x) {
      opts.scales.x.min = 1;
      opts.scales.x.max = maxR;
      (opts.scales.x as any).title.text = ui.value.axisRadius;
    }
    if (opts.scales?.y) {
      opts.scales.y.min = -70;
      opts.scales.y.max = Math.max(70, Math.ceil(telemetry.value.keMJ * 1.15));
      (opts.scales.y as any).title.text = ui.value.axisEnergy;
    }
  } else if (mode === "energyVsTime") {
    const stride = Math.max(1, Math.floor(logs.length / 180));
    const sampled = logs.filter((_, i) => i % stride === 0 || i === logs.length - 1);
    chartInstance.data.datasets = [
      {
        label: ui.value.dsKE,
        data: sampled.map((d) => ({ x: d.tMin, y: d.keMJ })),
        borderColor: "#34d399",
        borderWidth: 2,
        pointRadius: 0,
      },
      {
        label: ui.value.dsPE,
        data: sampled.map((d) => ({ x: d.tMin, y: d.peMJ })),
        borderColor: "#38bdf8",
        borderWidth: 2,
        pointRadius: 0,
      },
      {
        label: ui.value.dsTotalE,
        data: sampled.map((d) => ({ x: d.tMin, y: d.totalEMJ })),
        borderColor: "#fbbf24",
        borderWidth: 2,
        pointRadius: 0,
      },
    ];
    if (opts.scales?.x) {
      opts.scales.x.min = undefined;
      opts.scales.x.max = undefined;
      (opts.scales.x as any).title.text = ui.value.axisTime;
    }
    if (opts.scales?.y) {
      opts.scales.y.min = undefined;
      opts.scales.y.max = undefined;
      (opts.scales.y as any).title.text = ui.value.axisEnergy;
    }
  } else {
    const stride = Math.max(1, Math.floor(logs.length / 180));
    const sampled = logs.filter((_, i) => i % stride === 0 || i === logs.length - 1);
    chartInstance.data.datasets = [
      {
        label: ui.value.dsSpeed,
        data: sampled.map((d) => ({ x: d.tMin, y: d.vKms })),
        borderColor: "#34d399",
        borderWidth: 2,
        pointRadius: 0,
      },
      {
        label: ui.value.dsVesc,
        data: sampled.map((d) => ({ x: d.tMin, y: d.vEscKms })),
        borderColor: "#fb7185",
        borderDash: [5, 4],
        borderWidth: 2,
        pointRadius: 0,
      },
    ];
    if (opts.scales?.x) {
      opts.scales.x.min = undefined;
      opts.scales.x.max = undefined;
      (opts.scales.x as any).title.text = ui.value.axisTime;
    }
    if (opts.scales?.y) {
      opts.scales.y.min = 0;
      opts.scales.y.max = undefined;
      (opts.scales.y as any).title.text = ui.value.axisSpeed;
    }
  }

  chartInstance.update("none");
}

function downloadCSV(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportLogsToCSV() {
  const header = "time_min,r_Re,altitude_km,v_kms,v_circ_kms,v_esc_kms,eccentricity,K_MJkg,U_MJkg,E_total_MJkg,orbit_type\n";
  const rows = logs.map((d) =>
    [
      d.tMin.toFixed(3),
      d.rRe.toFixed(4),
      d.altKm.toFixed(1),
      d.vKms.toFixed(4),
      d.vCircKms.toFixed(4),
      d.vEscKms.toFixed(4),
      d.e.toFixed(5),
      d.keMJ.toFixed(4),
      d.peMJ.toFixed(4),
      d.totalEMJ.toFixed(4),
      d.category,
    ].join(","),
  );
  downloadCSV("escape-velocity-hohmann-log.csv", header + rows.join("\n"));
}

function exportChartToCSV() {
  if (selectedChartMode.value === "energyVsR") {
    const { uCurve, eLine, kCurve } = buildEnergyVsRData();
    const header = "r_Re,U_MJkg,K_MJkg,E_total_MJkg\n";
    const rows = uCurve.map((pt, i) => `${pt.x},${pt.y},${kCurve[i]?.y ?? ""},${eLine[i]?.y ?? ""}`);
    downloadCSV("energy-vs-radius.csv", header + rows.join("\n"));
  } else if (selectedChartMode.value === "energyVsTime") {
    const header = "time_min,K_MJkg,U_MJkg,E_total_MJkg\n";
    const rows = logs.map((d) => `${d.tMin.toFixed(3)},${d.keMJ.toFixed(4)},${d.peMJ.toFixed(4)},${d.totalEMJ.toFixed(4)}`);
    downloadCSV("energy-vs-time.csv", header + rows.join("\n"));
  } else {
    const header = "time_min,v_kms,v_esc_kms\n";
    const rows = logs.map((d) => `${d.tMin.toFixed(3)},${d.vKms.toFixed(4)},${d.vEscKms.toFixed(4)}`);
    downloadCSV("speed-vs-escape.csv", header + rows.join("\n"));
  }
}

// Render loop
function animate() {
  rafId = requestAnimationFrame(animate);
  stepSimulation();
  if (earthMesh && !isPaused.value) {
    earthMesh.rotation.y += 0.0012;
  }
  if (controls) controls.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// Sidebar resizing logic
function clampSidebarWidth(width: number): number {
  const dynamicMax = Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH);
  return Math.min(Math.max(width, MIN_SIDEBAR_WIDTH), Math.min(MAX_SIDEBAR_WIDTH, dynamicMax));
}

function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  resizing = true;
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
  window.addEventListener("mousemove", onResize);
  window.addEventListener("mouseup", stopResize);
}

function onResize(e: MouseEvent) {
  if (!resizing) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleWindowResize();
}

function stopResize() {
  resizing = false;
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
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

// Watchers
watch(selectedChartMode, () => updateChart());
watch(locale, () => updateChart());
watch([showVectors, showMarkers, showConicPreview], () => {
  syncVisuals();
  updateConicPreview();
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
  initPhysics();
  initThree();
  initChart();
  resetSimulation();
  window.addEventListener("resize", handleWindowResize);
  animate();
  await loadPolyforkAssets();
});

onBeforeUnmount(() => {
  if (rafId !== null) cancelAnimationFrame(rafId);
  stopResize();
  window.removeEventListener("resize", handleWindowResize);
  if (satModel) {
    satModel.dispose();
    satModel = null;
  }
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  if (controls) controls.dispose();
  if (scene) {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && "map" in m && (m as THREE.MeshStandardMaterial).map) {
            (m as THREE.MeshStandardMaterial).map?.dispose();
          }
          m?.dispose();
        }
      }
    });
  }
  if (renderer) renderer.dispose();
});
</script>

<style scoped>
.collapse-content {
  overflow-x: hidden;
}
</style>
