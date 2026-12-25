<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Turntable & Skater Effect Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[290px] max-h-[450px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#0b1220]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
      ></canvas>

      <!-- Client Loading Placeholder -->
      <div
        v-if="!isClient || isLoadingAssets"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#0b1220]/90 text-slate-200 backdrop-blur-sm"
      >
        <span class="loading loading-spinner loading-md text-cyan-400 mr-2"></span>
        <span class="text-xs sm:text-sm">{{ ui.loadingEnv }}</span>
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact Physics HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[244px]"
        >
          <div
            class="font-bold text-cyan-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon
              name="lucide:orbit"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4 items-center">
            <span class="text-slate-300">{{ ui.hudStatus }}</span>
            <span
              class="font-bold px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] whitespace-nowrap"
              :class="conservationBadge.className"
            >
              {{ conservationBadge.label }}
            </span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">I<sub>tot</sub></span>
            <span class="font-bold text-purple-300">
              {{ totalInertia.toFixed(2) }} kg·m²
            </span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">ω</span>
            <span class="font-bold text-sky-300">
              {{ formatSigned(omega, 2) }} rad/s
            </span>
          </div>

          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-amber-300">
              <span>L = Iω</span>
              <span class="font-bold">{{ formatSigned(angularMomentum, 2) }} N·m·s</span>
            </div>
            <div class="flex justify-between gap-4 text-emerald-300">
              <span>K<sub>rot</sub></span>
              <span class="font-bold">{{ rotKineticEnergy.toFixed(2) }} J</span>
            </div>
            <div
              v-if="mode === 'skater'"
              class="flex justify-between gap-4 text-cyan-200"
            >
              <span>W<sub>internal</sub></span>
              <span>{{ formatSigned(internalWork, 2) }} J</span>
            </div>
            <div
              v-else
              class="flex justify-between gap-4 text-rose-300"
            >
              <span>Q<sub>heat</sub></span>
              <span>{{ couplingHeatLoss.toFixed(2) }} J</span>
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
            <span class="hidden sm:inline">{{
              isPaused ? ui.resumeShort : ui.pauseShort
            }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border bg-cyan-600/85 text-white border-cyan-400/50 hover:bg-cyan-500"
            :title="ui.resetTitle"
            @click="resetSimulation"
          >
            <Icon name="lucide:refresh-cw" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.resetShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/78 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.resetCameraTitle"
            @click="resetCameraView"
          >
            <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/78 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.helpTitle"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:help-circle" class="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar (Notices + Vector Legend) -->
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
            v-if="torquePulseRemaining > 0"
            class="flex items-center gap-1.5 rounded-xl bg-rose-950/90 text-rose-200 backdrop-blur-sm px-2.5 py-1.5 text-[10px] sm:text-xs font-mono border border-rose-400/50 shadow-lg"
          >
            <Icon name="lucide:zap" class="h-3.5 w-3.5 text-rose-400 shrink-0" />
            <span>{{ ui.torquePulseBanner(activeExternalTorque) }}</span>
          </div>
          <div
            v-else-if="mode === 'disc-drop' && dropPhase === 'coupling'"
            class="flex items-center gap-1.5 rounded-xl bg-amber-950/90 text-amber-200 backdrop-blur-sm px-2.5 py-1.5 text-[10px] sm:text-xs font-mono border border-amber-400/50 shadow-lg"
          >
            <Icon name="lucide:sparkles" class="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span>{{ ui.couplingBanner }}</span>
          </div>
        </div>

        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/78 text-slate-100 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] font-mono shadow border border-white/10 flex flex-wrap gap-x-2.5 gap-y-0.5 sm:gap-x-3"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-1 rounded bg-amber-400"></span>
            {{ ui.legendL }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-1 rounded bg-sky-400"></span>
            {{ ui.legendOmega }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-1 rounded bg-rose-400"></span>
            {{ ui.legendTorque }}
          </span>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog class="modal" :class="{ 'modal-open': showHelpModal }">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6">
          <div class="flex items-center justify-between gap-2 mb-3">
            <h3 class="text-base sm:text-lg font-bold flex items-center gap-2">
              <Icon name="lucide:book-open" class="h-5 w-5 text-cyan-500" />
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
                  :formula="'\\tau_{\\text{ext}} = \\frac{dL}{dt} = 0 \\implies L = I\\omega = (I_0 + 2mr^2)\\omega = \\text{const}'"
                  :inline="false"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpEq1Desc }}</p>
            </div>

            <div class="rounded-xl bg-base-200/80 p-3 border border-base-300 space-y-2">
              <div class="font-bold text-secondary">{{ ui.helpEq2Title }}</div>
              <div class="overflow-x-auto">
                <MathLatex
                  :formula="'K_{\\text{rot}} = \\frac{1}{2}I\\omega^2 = \\frac{L^2}{2I}, \\qquad W_{\\text{internal}} = \\Delta K_{\\text{rot}} = \\frac{L^2}{2}\\left(\\frac{1}{I_f} - \\frac{1}{I_i}\\right)'"
                  :inline="false"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpEq2Desc }}</p>
            </div>

            <div class="rounded-xl bg-base-200/80 p-3 border border-base-300 space-y-2">
              <div class="font-bold text-accent">{{ ui.helpEq3Title }}</div>
              <div class="overflow-x-auto">
                <MathLatex
                  :formula="'\\omega_f = \\frac{I_1\\omega_1 + I_2\\omega_2}{I_1 + I_2}, \\qquad Q_{\\text{heat}} = \\frac{1}{2}\\frac{I_1 I_2}{I_1 + I_2}(\\omega_1 - \\omega_2)^2'"
                  :inline="false"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpEq3Desc }}</p>
            </div>

            <div class="rounded-xl bg-base-200/60 p-3 border border-base-300 text-xs space-y-1">
              <div class="font-bold flex items-center gap-1.5">
                <Icon name="lucide:box" class="h-3.5 w-3.5 text-cyan-500" />
                {{ ui.creditsTitle }}
              </div>
              <p class="text-base-content/75">{{ ui.creditsDesc }}</p>
              <ul class="list-disc list-inside text-[11px] text-base-content/70 space-y-0.5">
                <li>Display Plinth, Lab Bench, Oscilloscope Station, Teaching Board, Globe Lamp — Polyfork (CC BY 4.0)</li>
              </ul>
            </div>
          </div>

          <div class="modal-action mt-4">
            <button
              type="button"
              class="btn btn-primary btn-sm"
              @click="showHelpModal = false"
            >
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
      <!-- Sidebar Title Header -->
      <div
        class="px-3 py-2.5 bg-base-100 border-b border-base-300 flex items-center justify-between gap-2 shrink-0"
      >
        <div class="flex items-center gap-2 min-w-0">
          <div
            class="h-7 w-7 rounded-lg bg-cyan-500/15 text-cyan-500 flex items-center justify-center shrink-0"
          >
            <Icon name="lucide:orbit" class="h-4 w-4" />
          </div>
          <div class="min-w-0">
            <h1 class="text-sm font-bold leading-tight truncate">
              {{ ui.pageTitle }}
            </h1>
            <p class="text-[11px] text-base-content/60 truncate">
              {{ ui.pageSubtitle }}
            </p>
          </div>
        </div>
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

      <!-- Panels Wrapper -->
      <div class="flex-grow lg:overflow-y-auto p-2 sm:p-3 lg:p-2 space-y-2">
        <!-- 1. CONTROL PANEL -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'control' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div
            class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2"
          >
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Mode Selector -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/75 flex items-center gap-1">
                <Icon name="lucide:layers" class="h-3.5 w-3.5 text-primary" />
                {{ ui.modeLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  class="btn btn-xs h-8 lg:h-7 min-h-0 px-1.5 text-[10px] gap-1"
                  :class="mode === 'skater' ? 'btn-primary' : 'btn-outline'"
                  @click="setMode('skater')"
                >
                  <Icon name="lucide:shrink" class="h-3 w-3 shrink-0" />
                  <span class="truncate">{{ ui.modeSkater }}</span>
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-8 lg:h-7 min-h-0 px-1.5 text-[10px] gap-1"
                  :class="mode === 'disc-drop' ? 'btn-primary' : 'btn-outline'"
                  @click="setMode('disc-drop')"
                >
                  <Icon name="lucide:disc" class="h-3 w-3 shrink-0" />
                  <span class="truncate">{{ ui.modeDiscDrop }}</span>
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
                <Icon name="lucide:refresh-cw" class="h-3.5 w-3.5" />
                {{ ui.resetBtn }}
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

            <!-- MODE A: SKATER EFFECT CONTROLS -->
            <template v-if="mode === 'skater'">
              <div class="rounded-lg bg-base-200/75 p-2.5 border border-base-300 space-y-2">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold text-base-content/85">
                    {{ ui.armRadiusLabel }} (r)
                  </span>
                  <span class="font-mono text-[11px] font-bold text-primary">
                    {{ targetRadius.toFixed(2) }} m
                  </span>
                </div>
                <input
                  v-model.number="targetRadius"
                  type="range"
                  min="0.25"
                  max="2.20"
                  step="0.01"
                  class="range range-primary range-sm lg:range-xs w-full"
                  @input="onRadiusManualChange"
                />
                <div class="grid grid-cols-3 gap-1">
                  <button
                    type="button"
                    class="btn btn-xs h-7 lg:h-6 min-h-0 px-1 text-[10px] btn-outline btn-info"
                    @click="animateArmTo(0.30)"
                  >
                    {{ ui.pullInBtn }}
                  </button>
                  <button
                    type="button"
                    class="btn btn-xs h-7 lg:h-6 min-h-0 px-1 text-[10px] btn-outline"
                    @click="animateArmTo(1.20)"
                  >
                    {{ ui.midArmBtn }}
                  </button>
                  <button
                    type="button"
                    class="btn btn-xs h-7 lg:h-6 min-h-0 px-1 text-[10px] btn-outline btn-secondary"
                    @click="animateArmTo(2.15)"
                  >
                    {{ ui.extendOutBtn }}
                  </button>
                </div>
              </div>

              <div class="space-y-1">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold text-base-content/80">
                    {{ ui.weightMassLabel }} (m)
                  </span>
                  <span class="font-mono text-[11px] font-bold">
                    {{ weightMass.toFixed(1) }} kg (×2)
                  </span>
                </div>
                <input
                  v-model.number="weightMass"
                  type="range"
                  min="0.5"
                  max="10.0"
                  step="0.5"
                  class="range range-sm lg:range-xs w-full"
                />
              </div>

              <div class="space-y-1">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold text-base-content/80">
                    {{ ui.baseInertiaLabel }} (I<sub>0</sub>)
                  </span>
                  <span class="font-mono text-[11px] font-bold">
                    {{ baseInertia.toFixed(1) }} kg·m²
                  </span>
                </div>
                <input
                  v-model.number="baseInertia"
                  type="range"
                  min="1.0"
                  max="10.0"
                  step="0.5"
                  class="range range-sm lg:range-xs w-full"
                />
              </div>
            </template>

            <!-- MODE B: DISC DROP COUPLING CONTROLS -->
            <template v-else>
              <div class="rounded-lg bg-base-200/75 p-2.5 border border-base-300 space-y-2">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs w-full gap-1.5"
                  :class="dropPhase === 'hovering' ? 'btn-accent' : 'btn-outline'"
                  @click="triggerDiscDropOrReset"
                >
                  <Icon
                    :name="dropPhase === 'hovering' ? 'lucide:arrow-down-to-line' : 'lucide:rotate-ccw'"
                    class="h-3.5 w-3.5"
                  />
                  {{ dropPhase === 'hovering' ? ui.dropDiscBtn : ui.rehoverDiscBtn }}
                </button>

                <div class="space-y-1">
                  <div class="flex justify-between text-[11px] font-mono">
                    <span>I<sub>1</sub> ({{ ui.lowerDisc }})</span>
                    <span class="font-bold">{{ baseInertia.toFixed(1) }} kg·m²</span>
                  </div>
                  <input
                    v-model.number="baseInertia"
                    type="range"
                    min="2.0"
                    max="12.0"
                    step="0.5"
                    class="range range-primary range-xs w-full"
                    :disabled="dropPhase !== 'hovering'"
                  />
                </div>

                <div class="space-y-1">
                  <div class="flex justify-between text-[11px] font-mono">
                    <span>I<sub>2</sub> ({{ ui.upperDisc }})</span>
                    <span class="font-bold">{{ upperDiscInertia.toFixed(1) }} kg·m²</span>
                  </div>
                  <input
                    v-model.number="upperDiscInertia"
                    type="range"
                    min="1.0"
                    max="10.0"
                    step="0.5"
                    class="range range-secondary range-xs w-full"
                    :disabled="dropPhase !== 'hovering'"
                  />
                </div>

                <div class="space-y-1">
                  <div class="flex justify-between text-[11px] font-mono">
                    <span>ω<sub>2,0</sub> ({{ ui.upperOmega }})</span>
                    <span class="font-bold">{{ formatSigned(upperInitOmega, 1) }} rad/s</span>
                  </div>
                  <input
                    v-model.number="upperInitOmega"
                    type="range"
                    min="-6.0"
                    max="6.0"
                    step="0.5"
                    class="range range-accent range-xs w-full"
                    :disabled="dropPhase !== 'hovering'"
                  />
                </div>
              </div>
            </template>

            <!-- Initial Omega -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-base-content/80">
                  {{ ui.initOmegaLabel }} (ω<sub>0</sub>)
                </span>
                <span class="font-mono text-[11px] font-bold text-info">
                  {{ initOmega.toFixed(1) }} rad/s
                </span>
              </div>
              <input
                v-model.number="initOmega"
                type="range"
                min="0.5"
                max="8.0"
                step="0.5"
                class="range range-info range-sm lg:range-xs w-full"
                @input="resetSimulation"
              />
            </div>

            <!-- External Torque Pulse -->
            <div class="rounded-lg bg-base-200/75 p-2 border border-base-300 space-y-1.5">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-base-content/80 flex items-center gap-1">
                  <Icon name="lucide:zap" class="h-3.5 w-3.5 text-rose-500" />
                  {{ ui.extTorqueLabel }} (τ<sub>ext</sub>)
                </span>
                <span class="font-mono text-[11px] font-bold text-rose-500">
                  {{ pulseTorqueMag.toFixed(1) }} N·m
                </span>
              </div>
              <input
                v-model.number="pulseTorqueMag"
                type="range"
                min="2.0"
                max="20.0"
                step="1.0"
                class="range range-error range-xs w-full"
              />
              <div class="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 px-1 text-[10px] btn-outline btn-error"
                  @click="applyTorquePulse(1)"
                >
                  +CCW {{ ui.pulseBtn }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 px-1 text-[10px] btn-outline btn-error"
                  @click="applyTorquePulse(-1)"
                >
                  −CW {{ ui.pulseBtn }}
                </button>
              </div>
            </div>

            <!-- Bearing Friction Toggle -->
            <div class="rounded-lg bg-base-200/60 p-2 border border-base-300 space-y-1.5">
              <label class="flex items-center justify-between cursor-pointer text-xs">
                <span class="font-semibold flex items-center gap-1.5">
                  <Icon name="lucide:wind" class="h-3.5 w-3.5 text-base-content/70" />
                  {{ ui.bearingDampingLabel }}
                </span>
                <input
                  v-model="enableBearingFriction"
                  type="checkbox"
                  class="toggle toggle-xs toggle-primary"
                />
              </label>
            </div>

            <div class="divider my-0"></div>

            <!-- Visual Vector Toggles -->
            <div class="grid grid-cols-2 gap-2">
              <label class="flex items-center justify-between gap-1 cursor-pointer">
                <span class="text-[11px] flex items-center gap-1 truncate">
                  <span class="inline-block w-2 h-2 rounded-full bg-amber-400"></span>
                  {{ ui.toggleL }}
                </span>
                <input
                  v-model="showLVec"
                  type="checkbox"
                  class="checkbox checkbox-warning checkbox-xs"
                />
              </label>
              <label class="flex items-center justify-between gap-1 cursor-pointer">
                <span class="text-[11px] flex items-center gap-1 truncate">
                  <span class="inline-block w-2 h-2 rounded-full bg-sky-400"></span>
                  {{ ui.toggleOmega }}
                </span>
                <input
                  v-model="showOmegaVec"
                  type="checkbox"
                  class="checkbox checkbox-info checkbox-xs"
                />
              </label>
            </div>
          </div>
        </div>

        <!-- 2. CHART PANEL -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'chart' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div
            class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2"
          >
            <Icon name="lucide:line-chart" class="h-4 w-4 text-secondary" />
            {{ ui.chartPanel }}
          </div>
          <div class="collapse-content space-y-2 pt-3 lg:pt-1">
            <div class="grid grid-cols-2 gap-1">
              <button
                type="button"
                class="btn btn-xs h-7 lg:h-6 min-h-0 px-1 text-[10px]"
                :class="chartMode === 'momentum-energy' ? 'btn-secondary' : 'btn-outline'"
                @click="chartMode = 'momentum-energy'"
              >
                {{ ui.chartLK }}
              </button>
              <button
                type="button"
                class="btn btn-xs h-7 lg:h-6 min-h-0 px-1 text-[10px]"
                :class="chartMode === 'inertia-omega' ? 'btn-secondary' : 'btn-outline'"
                @click="chartMode = 'inertia-omega'"
              >
                {{ ui.chartIOmega }}
              </button>
            </div>
            <div class="relative h-60 sm:h-64 lg:h-52 w-full">
              <canvas ref="chartCanvasRef"></canvas>
            </div>
            <p class="text-[10px] text-base-content/60 leading-snug">
              {{ chartMode === 'momentum-energy' ? ui.chartLKNote : ui.chartIOmegaNote }}
            </p>
            <button
              type="button"
              class="btn btn-outline btn-secondary btn-sm lg:btn-xs w-full gap-1.5"
              @click="exportChartToCSV"
            >
              <Icon name="lucide:file-spreadsheet" class="h-3.5 w-3.5" />
              {{ ui.exportChartCsv }}
            </button>
          </div>
        </div>

        <!-- 3. LIVE DATA PANEL -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'data' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div
            class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2"
          >
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.dataPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <div class="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataInertia }} (I)
                </div>
                <div class="font-bold text-purple-600 dark:text-purple-400">
                  {{ totalInertia.toFixed(2) }} kg·m²
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataOmega }} (ω)
                </div>
                <div class="font-bold text-sky-600 dark:text-sky-400">
                  {{ formatSigned(omega, 2) }} rad/s
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataL }} (L)
                </div>
                <div class="font-bold text-amber-600 dark:text-amber-400">
                  {{ formatSigned(angularMomentum, 2) }} N·m·s
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataKrot }} (K<sub>rot</sub>)
                </div>
                <div class="font-bold text-emerald-600 dark:text-emerald-400">
                  {{ rotKineticEnergy.toFixed(2) }} J
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ mode === 'skater' ? ui.dataWork : ui.dataHeat }}
                </div>
                <div class="font-bold text-rose-600 dark:text-rose-400">
                  {{
                    mode === 'skater'
                      ? `${formatSigned(internalWork, 2)} J`
                      : `${couplingHeatLoss.toFixed(2)} J`
                  }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataTime }} (t)
                </div>
                <div class="font-bold">
                  {{ simTime.toFixed(2) }} s
                </div>
              </div>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full gap-1.5"
              @click="exportLogsToCSV"
            >
              <Icon name="lucide:download" class="h-3.5 w-3.5" />
              {{ ui.exportCsv }}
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
import type { ChartConfiguration } from "chart.js";
import {
  usePolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

type MobilePanelTab = "control" | "chart" | "data";
type SimMode = "skater" | "disc-drop";
type DropPhase = "hovering" | "falling" | "coupling" | "coupled";
type ChartMode = "momentum-energy" | "inertia-omega";

interface LogSample {
  t: number;
  mode: SimMode;
  I: number;
  omega: number;
  L: number;
  kRot: number;
  r: number;
  tauExt: number;
}

interface TimePoint {
  t: number;
  I: number;
  omega: number;
  L: number;
  kRot: number;
}

// =========================================================================
// Constants
// =========================================================================
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const MAX_CHART_POINTS = 140;
const MAX_LOG_SAMPLES = 5000;
const COUPLING_DURATION = 0.45;

// =========================================================================
// i18n
// =========================================================================
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "角動量守恆模擬",
        pageSubtitle: "滑冰者縮臂效應與旋轉圓盤結合",
        loadingEnv: "正在初始化 3D 旋轉實驗台…",
        hudTitle: "角動量守恆",
        hudStatus: "守恆狀態",
        statusConserved: "L 嚴格守恆",
        statusTorque: "受外力矩作用",
        statusDamping: "有軸承阻尼",
        pause: "暫停",
        resume: "繼續",
        pauseShort: "暫停",
        resumeShort: "繼續",
        resetBtn: "重置",
        resetShort: "重置",
        resetTitle: "重置旋轉系統狀態",
        resetCameraTitle: "重置視角",
        helpTitle: "物理原理與操作說明",
        close: "關閉",
        dragResizeTitle: "拖曳調整側欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        modeLabel: "實驗模式",
        modeSkater: "滑冰者縮臂",
        modeDiscDrop: "雙盤落下結合",
        armRadiusLabel: "配重旋轉半徑",
        pullInBtn: "縮手 (r=0.3)",
        midArmBtn: "中段 (1.2)",
        extendOutBtn: "張臂 (2.15)",
        weightMassLabel: "單側配重質量",
        baseInertiaLabel: "轉盤自身慣量",
        dropDiscBtn: "釋放上方圓盤落下",
        rehoverDiscBtn: "重設上方圓盤懸停",
        lowerDisc: "下盤",
        upperDisc: "上盤",
        upperOmega: "上盤初速",
        initOmegaLabel: "初始角速度",
        extTorqueLabel: "外力矩脈衝",
        pulseBtn: "脈衝",
        bearingDampingLabel: "啟用軸承微阻尼",
        toggleL: "角動量 L",
        toggleOmega: "角速度 ω",
        legendL: "角動量 L",
        legendOmega: "角速度 ω",
        legendTorque: "外力矩 τ_ext",
        torquePulseBanner: (tau: number) =>
          `施加外力矩脈衝 τ_ext = ${tau >= 0 ? "+" : ""}${tau.toFixed(1)} N·m（L 改變中）`,
        couplingBanner: "雙盤接觸摩擦耦合中：L 守恆、動能轉為熱能",
        chartLK: "L 與 K_rot",
        chartIOmega: "I 與 ω",
        chartLKNote:
          "注意無外力矩時 L 維持水平直線！縮臂使 K_rot 激增（內力作正功），落盤結合使 K_rot 下降（熱耗散）。",
        chartIOmegaNote:
          "觀察轉動慣量 I 與角速度 ω 的反比關係：I 減半時，ω 精確加倍。",
        chartAxisTime: "時間 t (s)",
        chartAxisL: "角動量 L (N·m·s)",
        chartAxisK: "轉動動能 K_rot (J)",
        chartAxisI: "轉動慣量 I (kg·m²)",
        chartAxisOmega: "角速度 ω (rad/s)",
        exportChartCsv: "匯出圖表 CSV",
        exportCsv: "匯出完整模擬 CSV",
        dataInertia: "總轉動慣量",
        dataOmega: "角速度",
        dataL: "角動量",
        dataKrot: "轉動動能",
        dataWork: "內力作功 ΔK",
        dataHeat: "耦合熱損耗",
        dataTime: "模擬時間",
        assetFallback: "部分實驗室裝飾模型載入失敗，已自動切換為幾何替代模型。",
        helpModalTitle: "角動量守恆 — 物理說明與常見迷思",
        helpIntro:
          "當系統所受淨外力矩為零時，總角動量 L = Iω 維持守恆。但這不代表轉動動能 K_rot 也守恆！",
        helpEq1Title: "1. 角動量守恆與滑冰者效應",
        helpEq1Desc:
          "縮回雙臂使半徑 r 減小、總轉動慣量 I 降低，為維持 L 不變，角速度 ω 必須等比例飆升。",
        helpEq2Title: "2. 為什麼縮手後轉動動能反而變大？",
        helpEq2Desc:
          "雖然角動量 L 守恆，但縮手時必須向內拉住配重做正功（W_internal > 0），把能量注入系統，使 K_rot = L²/(2I) 顯著上升。",
        helpEq3Title: "3. 雙圓盤非彈性結合（角動量守恆、動能損耗）",
        helpEq3Desc:
          "上方圓盤落到下盤並靠內摩擦力同步旋轉：內力矩總和為零故總角動量不變，但相對滑動摩擦消耗了部分機械能轉為熱能。",
        creditsTitle: "3D 模型授權署名 (CC BY 4.0)",
        creditsDesc:
          "場景輔助道具採用 Polyfork 低多邊形 3D 資產（CC BY 4.0 授權），已於本機託管。",
      }
    : {
        pageTitle: "Angular Momentum Conservation",
        pageSubtitle: "Ice-skater contraction & inelastic disc coupling",
        loadingEnv: "Initializing 3D turntable apparatus…",
        hudTitle: "Angular Momentum",
        hudStatus: "State",
        statusConserved: "L Conserved",
        statusTorque: "External τ",
        statusDamping: "Bearing Drag",
        pause: "Pause",
        resume: "Resume",
        pauseShort: "Pause",
        resumeShort: "Play",
        resetBtn: "Reset",
        resetShort: "Reset",
        resetTitle: "Reset rotational system",
        resetCameraTitle: "Reset camera",
        helpTitle: "Physics & Controls Guide",
        close: "Close",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        modeLabel: "Experiment Mode",
        modeSkater: "Skater Arms",
        modeDiscDrop: "Disc Drop Coupling",
        armRadiusLabel: "Mass Radius",
        pullInBtn: "Pull In (0.3)",
        midArmBtn: "Mid (1.2)",
        extendOutBtn: "Extend (2.15)",
        weightMassLabel: "Arm Mass",
        baseInertiaLabel: "Platform Inertia",
        dropDiscBtn: "Drop Upper Disc",
        rehoverDiscBtn: "Reset Upper Disc",
        lowerDisc: "Lower",
        upperDisc: "Upper",
        upperOmega: "Upper ω₂,₀",
        initOmegaLabel: "Initial Angular Speed",
        extTorqueLabel: "External Torque Pulse",
        pulseBtn: "Pulse",
        bearingDampingLabel: "Bearing Friction Drag",
        toggleL: "Angular Mom. L",
        toggleOmega: "Angular Vel. ω",
        legendL: "Momentum L",
        legendOmega: "Angular Vel. ω",
        legendTorque: "Ext. Torque τ",
        torquePulseBanner: (tau: number) =>
          `Applying external torque τ_ext = ${tau >= 0 ? "+" : ""}${tau.toFixed(1)} N·m`,
        couplingBanner: "Friction coupling in progress: L conserved, K_rot → heat",
        chartLK: "L vs K_rot",
        chartIOmega: "I vs ω",
        chartLKNote:
          "Notice L stays flat when τ_ext = 0! Pulling arms in raises K_rot (internal work > 0), while disc coupling dissipates K_rot as heat.",
        chartIOmegaNote:
          "Observe the inverse relationship I·ω = L: halving I doubles ω instantaneously.",
        chartAxisTime: "Time t (s)",
        chartAxisL: "Angular Momentum L (N·m·s)",
        chartAxisK: "Rotational Energy K_rot (J)",
        chartAxisI: "Moment of Inertia I (kg·m²)",
        chartAxisOmega: "Angular Velocity ω (rad/s)",
        exportChartCsv: "Export Chart CSV",
        exportCsv: "Export Full Simulation CSV",
        dataInertia: "Total Inertia",
        dataOmega: "Angular Vel.",
        dataL: "Angular Mom.",
        dataKrot: "Rotational KE",
        dataWork: "Internal Work ΔK",
        dataHeat: "Heat Loss",
        dataTime: "Time",
        assetFallback: "Some decorative lab props fell back to geometric placeholders.",
        helpModalTitle: "Angular Momentum Conservation — Physics Guide",
        helpIntro:
          "When net external torque is zero, total angular momentum L = Iω is conserved—even as rotational kinetic energy K_rot changes dramatically!",
        helpEq1Title: "1. Conservation of Angular Momentum (Skater Effect)",
        helpEq1Desc:
          "Pulling the masses inward reduces I = I₀ + 2mr². Because L remains constant, angular velocity ω must rise proportionally.",
        helpEq2Title: "2. Why Does Kinetic Energy Increase When Pulling In?",
        helpEq2Desc:
          "Pulling the sliding masses inward against centrifugal inertia requires positive internal work, converting effort directly into higher rotational kinetic energy.",
        helpEq3Title: "3. Inelastic Disc Coupling",
        helpEq3Desc:
          "Dropping an upper disc onto the rotating turntable keeps total L unchanged (only internal friction acts), while friction converts part of K_rot into heat.",
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsDesc:
          "Laboratory environment props are locally hosted CC BY 4.0 low-poly assets from Polyfork.",
      },
);

// =========================================================================
// Reactive State
// =========================================================================
const isClient = ref(false);
const isLoadingAssets = ref(true);
const assetFallbackNotice = ref("");
const showHelpModal = ref(false);
const activeMobileTab = ref<MobilePanelTab>("control");
const sidebarWidth = ref(350);

const isPaused = ref(false);
const simTime = ref(0);
const mode = ref<SimMode>("skater");
const chartMode = ref<ChartMode>("momentum-energy");

// Mode A parameters
const targetRadius = ref(1.85);
const currentRadius = ref(1.85);
const weightMass = ref(2.5);
const baseInertia = ref(4.0);
const initOmega = ref(2.5);

// Mode B parameters
const upperDiscInertia = ref(3.5);
const upperInitOmega = ref(0.0);
const dropPhase = ref<DropPhase>("hovering");
const upperDiscY = ref(1.45);
const upperDiscVy = ref(0);
const upperDiscOmega = ref(0);
const upperDiscTheta = ref(0);
const couplingTimer = ref(0);
const couplingHeatLoss = ref(0);

// Shared dynamic state
const omega = ref(2.5);
const theta = ref(0);
const angularMomentum = ref(0);
const initialKineticEnergy = ref(0);
const enableBearingFriction = ref(false);
const pulseTorqueMag = ref(8.0);
const torquePulseRemaining = ref(0);
const activeExternalTorque = ref(0);

const showLVec = ref(true);
const showOmegaVec = ref(true);

const totalInertia = computed(() => {
  if (mode.value === "skater") {
    return baseInertia.value + 2 * weightMass.value * currentRadius.value * currentRadius.value;
  }
  if (dropPhase.value === "coupling" || dropPhase.value === "coupled") {
    return baseInertia.value + upperDiscInertia.value;
  }
  return baseInertia.value;
});

const rotKineticEnergy = computed(() => {
  if (mode.value === "disc-drop" && (dropPhase.value === "hovering" || dropPhase.value === "falling")) {
    return (
      0.5 * baseInertia.value * omega.value * omega.value +
      0.5 * upperDiscInertia.value * upperDiscOmega.value * upperDiscOmega.value
    );
  }
  return 0.5 * totalInertia.value * omega.value * omega.value;
});

const internalWork = computed(() => rotKineticEnergy.value - initialKineticEnergy.value);

const conservationBadge = computed(() => {
  if (torquePulseRemaining.value > 0) {
    return {
      label: ui.value.statusTorque,
      className: "bg-rose-500/20 text-rose-300 border border-rose-400/40",
    };
  }
  if (enableBearingFriction.value) {
    return {
      label: ui.value.statusDamping,
      className: "bg-amber-500/20 text-amber-300 border border-amber-400/40",
    };
  }
  return {
    label: ui.value.statusConserved,
    className: "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40",
  };
});

// =========================================================================
// Three.js / Cannon-es / Chart.js Handles
// =========================================================================
const canvasContainer = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let animFrameId: number | null = null;
let chartInstance: Chart | null = null;

let world: CANNON.World;
let platformBody: CANNON.Body;

// Turntable visual nodes
let platformSpinGroup: THREE.Group;
let armRailMesh: THREE.Mesh;
let leftWeightGroup: THREE.Group;
let rightWeightGroup: THREE.Group;
let upperDiscGroup: THREE.Group;
let sparkRingMesh: THREE.Mesh;
let arrowL: THREE.ArrowHelper;
let arrowOmega: THREE.ArrowHelper;
let torqueArcGroup: THREE.Group;
let propsGroup: THREE.Group;

// Orbiting motion trail
let trailLine: THREE.Line;
const trailPoints: THREE.Vector3[] = [];
const MAX_TRAIL = 90;

const loadedPolyforkModels: NormalizedPolyforkModel[] = [];
const disposableGeometries: THREE.BufferGeometry[] = [];
const disposableMaterials: THREE.Material[] = [];
const disposableTextures: THREE.Texture[] = [];

const logs: LogSample[] = [];
const timeSeries: TimePoint[] = [];
let frameCounter = 0;
let isResizing = false;

const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

function formatSigned(val: number, decimals = 2): string {
  const fixed = Math.abs(val) < 1e-4 ? (0).toFixed(decimals) : val.toFixed(decimals);
  return val > 1e-4 ? `+${fixed}` : val < -1e-4 ? fixed : fixed;
}

// =========================================================================
// Textures
// =========================================================================
function createTurntableTexture(accentA: string, accentB: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const cx = 256;
  const cy = 256;

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, 512, 512);

  // Alternating sectors so angular speed is unmistakable
  const sectors = 12;
  for (let i = 0; i < sectors; i++) {
    ctx.fillStyle = i % 2 === 0 ? accentA : accentB;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 246, (i * Math.PI * 2) / sectors, ((i + 1) * Math.PI * 2) / sectors);
    ctx.closePath();
    ctx.fill();
  }

  // Concentric radius ruler rings
  ctx.strokeStyle = "rgba(248, 250, 252, 0.35)";
  ctx.lineWidth = 3;
  for (const r of [75, 135, 195, 244]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Hub
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  disposableTextures.push(tex);
  return tex;
}

// =========================================================================
// Initialization
// =========================================================================
function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);
  scene.fog = new THREE.FogExp2(0x0b1220, 0.028);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 120);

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
  controls.maxDistance = 24;
  controls.maxPolarAngle = Math.PI * 0.48;

  // Lighting
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.9);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.8);
  keyLight.position.set(6, 12, 8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 35;
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.camera.top = 8;
  keyLight.shadow.camera.bottom = -8;
  scene.add(keyLight);

  const rim = new THREE.DirectionalLight(0x38bdf8, 0.55);
  rim.position.set(-7, 5, -6);
  scene.add(rim);

  // Floor & Grid
  const floorGeo = new THREE.PlaneGeometry(50, 50);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.85,
    metalness: 0.12,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  disposableGeometries.push(floorGeo);
  disposableMaterials.push(floorMat);

  const grid = new THREE.GridHelper(36, 36, 0x334155, 0x1e293b);
  grid.position.y = 0.004;
  scene.add(grid);

  // Stationary Pedestal & Center Spindle
  const baseGeo = new THREE.CylinderGeometry(1.15, 1.35, 0.42, 40);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.55,
  });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = 0.21;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  scene.add(baseMesh);

  const spindleGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.35, 24);
  const spindleMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.25,
    metalness: 0.85,
  });
  const spindleMesh = new THREE.Mesh(spindleGeo, spindleMat);
  spindleMesh.position.y = 1.2;
  spindleMesh.castShadow = true;
  scene.add(spindleMesh);
  disposableGeometries.push(baseGeo, spindleGeo);
  disposableMaterials.push(baseMat, spindleMat);

  // Rotating Turntable Group
  platformSpinGroup = new THREE.Group();
  platformSpinGroup.position.y = 0.52;
  scene.add(platformSpinGroup);

  const discGeo = new THREE.CylinderGeometry(2.4, 2.4, 0.14, 48);
  const discTex = createTurntableTexture("#1e3a8a", "#0f172a");
  const discSideMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.35,
    metalness: 0.4,
  });
  const discTopMat = new THREE.MeshStandardMaterial({
    map: discTex,
    roughness: 0.42,
    metalness: 0.15,
  });
  const discMesh = new THREE.Mesh(discGeo, [discSideMat, discTopMat, discSideMat]);
  discMesh.castShadow = true;
  discMesh.receiveShadow = true;
  platformSpinGroup.add(discMesh);
  disposableGeometries.push(discGeo);
  disposableMaterials.push(discSideMat, discTopMat);

  // Mode A: Transverse Arm Rail + Two Sliding Weights
  const railGeo = new THREE.BoxGeometry(4.65, 0.09, 0.14);
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.28,
    metalness: 0.78,
  });
  armRailMesh = new THREE.Mesh(railGeo, railMat);
  armRailMesh.position.y = 0.14;
  armRailMesh.castShadow = true;
  platformSpinGroup.add(armRailMesh);
  disposableGeometries.push(railGeo);
  disposableMaterials.push(railMat);

  leftWeightGroup = createWeightUnit();
  rightWeightGroup = createWeightUnit();
  platformSpinGroup.add(leftWeightGroup, rightWeightGroup);

  // Mode B: Upper Drop Disc + Friction Spark Ring
  upperDiscGroup = new THREE.Group();
  upperDiscGroup.position.y = upperDiscY.value;
  scene.add(upperDiscGroup);

  const upperGeo = new THREE.CylinderGeometry(1.75, 1.75, 0.14, 48);
  const upperTex = createTurntableTexture("#b45309", "#451a03");
  const upperSideMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.32,
    metalness: 0.45,
  });
  const upperTopMat = new THREE.MeshStandardMaterial({
    map: upperTex,
    roughness: 0.38,
    metalness: 0.2,
  });
  const upperMesh = new THREE.Mesh(upperGeo, [upperSideMat, upperTopMat, upperSideMat]);
  upperMesh.castShadow = true;
  upperMesh.receiveShadow = true;
  upperDiscGroup.add(upperMesh);
  disposableGeometries.push(upperGeo);
  disposableMaterials.push(upperSideMat, upperTopMat);

  const sparkGeo = new THREE.RingGeometry(0.45, 1.82, 40);
  sparkGeo.rotateX(-Math.PI / 2);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.75,
  });
  sparkRingMesh = new THREE.Mesh(sparkGeo, sparkMat);
  sparkRingMesh.position.y = 0.61;
  sparkRingMesh.visible = false;
  scene.add(sparkRingMesh);
  disposableGeometries.push(sparkGeo);
  disposableMaterials.push(sparkMat);

  // Vector Arrows (Angular Momentum L & Angular Velocity omega)
  arrowL = new THREE.ArrowHelper(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, 0.68, 0),
    1.8,
    0xf59e0b,
    0.32,
    0.16,
  );
  arrowOmega = new THREE.ArrowHelper(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0.28, 0.68, 0),
    1.4,
    0x38bdf8,
    0.28,
    0.14,
  );
  scene.add(arrowL, arrowOmega);

  // External Torque Pulse Visual Arc
  torqueArcGroup = new THREE.Group();
  torqueArcGroup.position.y = 0.65;
  const arcGeo = new THREE.TorusGeometry(2.65, 0.045, 10, 48, Math.PI * 1.4);
  arcGeo.rotateX(Math.PI / 2);
  const arcMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  const arcMesh = new THREE.Mesh(arcGeo, arcMat);
  torqueArcGroup.add(arcMesh);
  torqueArcGroup.visible = false;
  scene.add(torqueArcGroup);
  disposableGeometries.push(arcGeo);
  disposableMaterials.push(arcMat);

  // Rim motion trail
  const trailGeo = new THREE.BufferGeometry();
  const trailMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.6,
  });
  trailLine = new THREE.Line(trailGeo, trailMat);
  scene.add(trailLine);
  disposableGeometries.push(trailGeo);
  disposableMaterials.push(trailMat);

  propsGroup = new THREE.Group();
  scene.add(propsGroup);

  resetCameraView();
}

function createWeightUnit(): THREE.Group {
  const g = new THREE.Group();
  const cylGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.34, 24);
  const cylMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.32,
    metalness: 0.45,
  });
  const mesh = new THREE.Mesh(cylGeo, cylMat);
  mesh.position.y = 0.26;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);

  const collarGeo = new THREE.TorusGeometry(0.27, 0.035, 10, 24);
  collarGeo.rotateX(Math.PI / 2);
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.25,
    metalness: 0.6,
  });
  const collar = new THREE.Mesh(collarGeo, collarMat);
  collar.position.y = 0.26;
  g.add(collar);

  disposableGeometries.push(cylGeo, collarGeo);
  disposableMaterials.push(cylMat, collarMat);
  return g;
}

function initPhysics() {
  world = new CANNON.World();
  world.gravity.set(0, -9.81, 0);
  world.broadphase = new CANNON.SAPBroadphase(world);

  platformBody = new CANNON.Body({
    mass: 10,
    shape: new CANNON.Cylinder(2.4, 2.4, 0.14, 24),
    position: new CANNON.Vec3(0, 0.52, 0),
    type: CANNON.Body.KINEMATIC,
  });
  world.addBody(platformBody);
}

async function loadPolyforkAssets() {
  isLoadingAssets.value = true;
  assetFallbackNotice.value = "";

  const specs = [
    {
      key: "bench",
      url: "/models/polyfork/lab-bench.glb",
      targetLength: 2.8,
      fallback: [2.8, 0.9, 0.9, 0x334155] as const,
    },
    {
      key: "scope",
      url: "/models/polyfork/oscilloscope-bench-station.glb",
      targetHeight: 0.65,
      fallback: [0.8, 0.65, 0.6, 0x475569] as const,
    },
    {
      key: "board",
      url: "/models/polyfork/teaching-board.glb",
      targetHeight: 2.1,
      fallback: [1.8, 2.1, 0.4, 0x1e293b] as const,
    },
    {
      key: "lamp",
      url: "/models/polyfork/globe-lamp.glb",
      targetHeight: 2.2,
      fallback: [0.4, 2.2, 0.4, 0xfef08a] as const,
    },
  ];

  const results = await Promise.allSettled(
    specs.map((s) =>
      loadPolyforkModel(s.url, {
        targetHeight: s.targetHeight,
        targetLength: s.targetLength,
        alignBottomToZero: true,
      }),
    ),
  );

  const map = new Map<string, NormalizedPolyforkModel>();
  let anyFallback = false;

  results.forEach((res, idx) => {
    const spec = specs[idx]!;
    if (res.status === "fulfilled") {
      map.set(spec.key, res.value);
      loadedPolyforkModels.push(res.value);
    } else {
      anyFallback = true;
      const [w, h, d, c] = spec.fallback;
      const fb = createFallbackModel(w, h, d, c, true);
      map.set(spec.key, fb);
      loadedPolyforkModels.push(fb);
    }
  });

  if (anyFallback) {
    assetFallbackNotice.value = ui.value.assetFallback;
  }

  const bench = map.get("bench");
  const scope = map.get("scope");
  const board = map.get("board");
  const lamp = map.get("lamp");

  if (bench) {
    const b = bench.object.clone();
    b.position.set(-4.8, 0, -3.5);
    b.rotation.y = 0.45;
    propsGroup.add(b);
    if (scope) {
      const sc = scope.object.clone();
      sc.position.set(-4.8, bench.size.y, -3.5);
      sc.rotation.y = 0.45;
      propsGroup.add(sc);
    }
  }
  if (board) {
    const bd = board.object.clone();
    bd.position.set(4.5, 0, -3.6);
    bd.rotation.y = -0.4;
    propsGroup.add(bd);
  }
  if (lamp) {
    const l1 = lamp.object.clone();
    l1.position.set(-4.4, 0, 3.6);
    const l2 = lamp.object.clone();
    l2.position.set(4.4, 0, 3.6);
    propsGroup.add(l1, l2);
  }

  isLoadingAssets.value = false;
}

// =========================================================================
// Physics Step & Mode Logic
// =========================================================================
function resetSimulation() {
  simTime.value = 0;
  theta.value = 0;
  omega.value = initOmega.value;
  currentRadius.value = targetRadius.value;
  torquePulseRemaining.value = 0;
  activeExternalTorque.value = 0;

  dropPhase.value = "hovering";
  upperDiscY.value = 1.45;
  upperDiscVy.value = 0;
  upperDiscOmega.value = upperInitOmega.value;
  upperDiscTheta.value = 0;
  couplingTimer.value = 0;
  couplingHeatLoss.value = 0;

  const I0 =
    mode.value === "skater"
      ? baseInertia.value + 2 * weightMass.value * currentRadius.value * currentRadius.value
      : baseInertia.value;

  if (mode.value === "skater") {
    angularMomentum.value = I0 * omega.value;
    initialKineticEnergy.value = 0.5 * I0 * omega.value * omega.value;
  } else {
    angularMomentum.value =
      baseInertia.value * omega.value + upperDiscInertia.value * upperDiscOmega.value;
    initialKineticEnergy.value =
      0.5 * baseInertia.value * omega.value * omega.value +
      0.5 * upperDiscInertia.value * upperDiscOmega.value * upperDiscOmega.value;
  }

  logs.length = 0;
  timeSeries.length = 0;
  trailPoints.length = 0;
  frameCounter = 0;

  syncVisuals();
  recordTimeSeriesPoint();
  updateChart();
}

function setMode(next: SimMode) {
  mode.value = next;
  resetSimulation();
}

function animateArmTo(r: number) {
  targetRadius.value = r;
}

function onRadiusManualChange() {
  // Smoothly interpolated inside stepPhysics toward targetRadius
}

function triggerDiscDropOrReset() {
  if (dropPhase.value === "hovering") {
    dropPhase.value = "falling";
    upperDiscVy.value = 0;
  } else {
    resetSimulation();
  }
}

function applyTorquePulse(dir: 1 | -1) {
  activeExternalTorque.value = dir * pulseTorqueMag.value;
  torquePulseRemaining.value = 0.65;
}

function togglePause() {
  isPaused.value = !isPaused.value;
  if (isPaused.value) updateChart();
}

function stepPhysics(dt: number) {
  simTime.value += dt;

  // External torque pulse & optional bearing drag
  let tauExt = 0;
  if (torquePulseRemaining.value > 0) {
    tauExt += activeExternalTorque.value;
    torquePulseRemaining.value = Math.max(0, torquePulseRemaining.value - dt);
  } else {
    activeExternalTorque.value = 0;
  }

  if (enableBearingFriction.value) {
    tauExt += -0.45 * omega.value;
  }

  if (mode.value === "skater") {
    // Smooth arm slide towards targetRadius
    const diff = targetRadius.value - currentRadius.value;
    const maxRate = 2.6; // m/s
    if (Math.abs(diff) > 1e-4) {
      const step = Math.sign(diff) * Math.min(Math.abs(diff), maxRate * dt);
      currentRadius.value += step;
    }

    const I =
      baseInertia.value + 2 * weightMass.value * currentRadius.value * currentRadius.value;

    angularMomentum.value += tauExt * dt;
    omega.value = angularMomentum.value / Math.max(0.05, I);
    theta.value += omega.value * dt;
  } else {
    // Mode B: Disc Drop & Inelastic Coupling
    const I1 = baseInertia.value;
    const I2 = upperDiscInertia.value;

    if (dropPhase.value === "hovering") {
      const L1 = I1 * omega.value + tauExt * dt;
      omega.value = L1 / I1;
      angularMomentum.value = I1 * omega.value + I2 * upperDiscOmega.value;
      theta.value += omega.value * dt;
      upperDiscTheta.value += upperDiscOmega.value * dt;
    } else if (dropPhase.value === "falling") {
      const L1 = I1 * omega.value + tauExt * dt;
      omega.value = L1 / I1;
      angularMomentum.value = I1 * omega.value + I2 * upperDiscOmega.value;
      theta.value += omega.value * dt;
      upperDiscTheta.value += upperDiscOmega.value * dt;

      upperDiscVy.value -= 9.81 * dt;
      upperDiscY.value += upperDiscVy.value * dt;

      if (upperDiscY.value <= 0.66) {
        upperDiscY.value = 0.66;
        upperDiscVy.value = 0;
        dropPhase.value = "coupling";
        couplingTimer.value = 0;
      }
    } else if (dropPhase.value === "coupling") {
      couplingTimer.value += dt;
      const frac = Math.min(1, couplingTimer.value / COUPLING_DURATION);
      angularMomentum.value += tauExt * dt;
      const omegaFinal = angularMomentum.value / (I1 + I2);

      const omega1Prev = omega.value;
      const omega2Prev = upperDiscOmega.value;
      const kBefore = 0.5 * I1 * omega1Prev * omega1Prev + 0.5 * I2 * omega2Prev * omega2Prev;

      // Exponential / smooth internal torque relaxation conserving I1*w1 + I2*w2 = L
      const blend = Math.min(1, dt * 11);
      omega.value += (omegaFinal - omega.value) * blend;
      upperDiscOmega.value = (angularMomentum.value - I1 * omega.value) / I2;

      const kAfter = 0.5 * I1 * omega.value * omega.value + 0.5 * I2 * upperDiscOmega.value * upperDiscOmega.value;
      if (tauExt === 0) {
        couplingHeatLoss.value += Math.max(0, kBefore - kAfter);
      }

      theta.value += omega.value * dt;
      upperDiscTheta.value += upperDiscOmega.value * dt;

      if (frac >= 1) {
        omega.value = omegaFinal;
        upperDiscOmega.value = omegaFinal;
        dropPhase.value = "coupled";
      }
    } else {
      // Coupled together
      angularMomentum.value += tauExt * dt;
      omega.value = angularMomentum.value / (I1 + I2);
      upperDiscOmega.value = omega.value;
      theta.value += omega.value * dt;
      upperDiscTheta.value = theta.value;
    }
  }

  if (world) {
    platformBody.angularVelocity.set(0, omega.value, 0);
    world.step(1 / 60, dt, 2);
  }
}

function syncVisuals() {
  if (!platformSpinGroup) return;

  platformSpinGroup.rotation.y = theta.value;

  const isSkater = mode.value === "skater";
  armRailMesh.visible = isSkater;
  leftWeightGroup.visible = isSkater;
  rightWeightGroup.visible = isSkater;
  upperDiscGroup.visible = !isSkater;

  if (isSkater) {
    const r = currentRadius.value;
    leftWeightGroup.position.set(-r, 0.14, 0);
    rightWeightGroup.position.set(r, 0.14, 0);

    // Subtle scale cue with mass m
    const mScale = 0.78 + (weightMass.value / 10) * 0.45;
    leftWeightGroup.scale.setScalar(mScale);
    rightWeightGroup.scale.setScalar(mScale);
  } else {
    upperDiscGroup.position.y = upperDiscY.value;
    upperDiscGroup.rotation.y = upperDiscTheta.value;
    const i2Scale = 0.75 + (upperDiscInertia.value / 10) * 0.38;
    upperDiscGroup.scale.set(i2Scale, 1, i2Scale);
    sparkRingMesh.visible = dropPhase.value === "coupling";
  }

  // Vector Arrows (Vertical Y axis for right-hand rule)
  const L = angularMomentum.value;
  if (showLVec.value && Math.abs(L) > 0.05) {
    arrowL.visible = true;
    const dirL = new THREE.Vector3(0, L >= 0 ? 1 : -1, 0);
    arrowL.setDirection(dirL);
    const lenL = Math.min(3.4, 0.45 + Math.abs(L) * 0.065);
    arrowL.setLength(lenL, 0.28, 0.14);
  } else {
    arrowL.visible = false;
  }

  const w = omega.value;
  if (showOmegaVec.value && Math.abs(w) > 0.05) {
    arrowOmega.visible = true;
    const dirW = new THREE.Vector3(0, w >= 0 ? 1 : -1, 0);
    arrowOmega.setDirection(dirW);
    const lenW = Math.min(3.2, 0.4 + Math.abs(w) * 0.22);
    arrowOmega.setLength(lenW, 0.24, 0.12);
  } else {
    arrowOmega.visible = false;
  }

  // External torque pulse arc animation
  if (torquePulseRemaining.value > 0) {
    torqueArcGroup.visible = true;
    torqueArcGroup.rotation.y += (activeExternalTorque.value >= 0 ? 1 : -1) * 0.14;
  } else {
    torqueArcGroup.visible = false;
  }

  // Rim motion trail
  const trailR = isSkater ? currentRadius.value : 2.35;
  const trailY = isSkater ? 0.76 : 0.6;
  const pt = new THREE.Vector3(
    trailR * Math.cos(-theta.value),
    trailY,
    trailR * Math.sin(-theta.value),
  );
  trailPoints.push(pt);
  if (trailPoints.length > MAX_TRAIL) trailPoints.shift();
  trailLine.geometry.setFromPoints(trailPoints);
}

// =========================================================================
// Logging & CSV Export
// =========================================================================
function logFrame() {
  if (logs.length >= MAX_LOG_SAMPLES) return;
  logs.push({
    t: simTime.value,
    mode: mode.value,
    I: totalInertia.value,
    omega: omega.value,
    L: angularMomentum.value,
    kRot: rotKineticEnergy.value,
    r: currentRadius.value,
    tauExt: activeExternalTorque.value,
  });
}

function recordTimeSeriesPoint() {
  timeSeries.push({
    t: simTime.value,
    I: totalInertia.value,
    omega: omega.value,
    L: angularMomentum.value,
    kRot: rotKineticEnergy.value,
  });
  if (timeSeries.length > MAX_CHART_POINTS) timeSeries.shift();
}

function exportLogsToCSV() {
  const header = [
    "time_s",
    "mode",
    "inertia_kg_m2",
    "omega_rad_s",
    "angular_momentum_Nms",
    "k_rot_J",
    "radius_m",
    "ext_torque_Nm",
  ];
  const rows = logs.map((r) => [
    r.t.toFixed(4),
    r.mode,
    r.I.toFixed(4),
    r.omega.toFixed(4),
    r.L.toFixed(4),
    r.kRot.toFixed(4),
    r.r.toFixed(4),
    r.tauExt.toFixed(4),
  ]);
  downloadCSV("angular-momentum-logs.csv", header, rows);
}

function exportChartToCSV() {
  if (chartMode.value === "momentum-energy") {
    const header = ["time_s", "L_Nms", "K_rot_J"];
    const rows = timeSeries.map((pt) => [
      pt.t.toFixed(3),
      pt.L.toFixed(4),
      pt.kRot.toFixed(4),
    ]);
    downloadCSV("angular-momentum-L-Krot.csv", header, rows);
  } else {
    const header = ["time_s", "I_kg_m2", "omega_rad_s"];
    const rows = timeSeries.map((pt) => [
      pt.t.toFixed(3),
      pt.I.toFixed(4),
      pt.omega.toFixed(4),
    ]);
    downloadCSV("angular-momentum-I-omega.csv", header, rows);
  }
}

function downloadCSV(filename: string, header: string[], rows: string[][]) {
  const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

// =========================================================================
// Chart.js Setup & Update
// =========================================================================
function initChart() {
  if (!chartCanvasRef.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  const isLK = chartMode.value === "momentum-energy";

  const config: ChartConfiguration = {
    type: "line",
    data: {
      labels: [],
      datasets: isLK
        ? [
            {
              label: "L (N·m·s)",
              data: [],
              borderColor: "#f59e0b",
              backgroundColor: "#f59e0b",
              borderWidth: 2.5,
              pointRadius: 0,
              yAxisID: "y",
            },
            {
              label: "K_rot (J)",
              data: [],
              borderColor: "#10b981",
              backgroundColor: "#10b981",
              borderWidth: 2,
              pointRadius: 0,
              yAxisID: "y1",
            },
          ]
        : [
            {
              label: "I (kg·m²)",
              data: [],
              borderColor: "#a855f7",
              backgroundColor: "#a855f7",
              borderWidth: 2,
              pointRadius: 0,
              yAxisID: "y",
            },
            {
              label: "ω (rad/s)",
              data: [],
              borderColor: "#38bdf8",
              backgroundColor: "#38bdf8",
              borderWidth: 2.5,
              pointRadius: 0,
              yAxisID: "y1",
            },
          ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      scales: {
        x: {
          title: { display: true, text: ui.value.chartAxisTime, font: { size: 10 } },
          ticks: { maxTicksLimit: 6, font: { size: 10 } },
        },
        y: {
          type: "linear",
          position: "left",
          title: {
            display: true,
            text: isLK ? ui.value.chartAxisL : ui.value.chartAxisI,
            font: { size: 10 },
          },
          ticks: { font: { size: 10 } },
        },
        y1: {
          type: "linear",
          position: "right",
          grid: { drawOnChartArea: false },
          title: {
            display: true,
            text: isLK ? ui.value.chartAxisK : ui.value.chartAxisOmega,
            font: { size: 10 },
          },
          ticks: { font: { size: 10 } },
        },
      },
      plugins: {
        legend: {
          position: "bottom",
          labels: { boxWidth: 10, font: { size: 10 } },
        },
      },
    },
  };

  chartInstance = new Chart(chartCanvasRef.value, config);
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;
  chartInstance.data.labels = timeSeries.map((pt) => pt.t.toFixed(1));
  if (chartMode.value === "momentum-energy") {
    chartInstance.data.datasets[0]!.data = timeSeries.map((pt) => pt.L);
    chartInstance.data.datasets[1]!.data = timeSeries.map((pt) => pt.kRot);
  } else {
    chartInstance.data.datasets[0]!.data = timeSeries.map((pt) => pt.I);
    chartInstance.data.datasets[1]!.data = timeSeries.map((pt) => pt.omega);
  }
  chartInstance.update("none");
}

// =========================================================================
// Main Loop & Camera & Resize
// =========================================================================
function animate() {
  animFrameId = requestAnimationFrame(animate);
  if (!renderer || !scene || !camera) return;

  if (!isPaused.value) {
    stepPhysics(1 / 60);
    syncVisuals();

    frameCounter += 1;
    if (frameCounter % 2 === 0) logFrame();
    if (frameCounter % 4 === 0) {
      recordTimeSeriesPoint();
      updateChart();
    }
  }

  controls?.update();
  renderer.render(scene, camera);
}

function resetCameraView() {
  if (!camera || !controls) return;
  controls.target.set(0, 0.9, 0);
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.1, 1.2 / Math.max(0.45, aspect)) : 1;
  const finalZ = Math.min(controls.maxDistance * 0.9, 7.2 * aspectScale);
  camera.position.set(3.2, 4.4, finalZ);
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

watch(chartMode, async () => {
  await nextTick();
  initChart();
});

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
  initChart();
  await loadPolyforkAssets();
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

  for (const model of loadedPolyforkModels) model.dispose();
  for (const g of disposableGeometries) g.dispose();
  for (const m of disposableMaterials) m.dispose();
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
