<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Circuit Bench Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#07101f]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
        :class="isHoveringInteractive ? 'cursor-pointer' : 'cursor-default'"
        @pointermove="onCanvasPointerMove"
        @pointerdown="onCanvasPointerDown"
        @pointerup="onCanvasPointerUp"
      ></canvas>

      <!-- SSR / Asset Loading Overlay -->
      <div
        v-if="!isClient || isLoadingAssets"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#07101f]/90 text-slate-200 text-xs sm:text-sm"
      >
        <span class="loading loading-spinner loading-md text-amber-400 mr-2"></span>
        <span>{{ !isClient ? ui.loadingEnv : ui.loadingAssets }}</span>
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[240px]"
        >
          <div
            class="font-bold tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm text-amber-300"
          >
            <Icon name="lucide:zap" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-amber-300">
            <span>I<sub>total</sub></span>
            <span>{{ circuitState.totalCurrent.toFixed(2) }} A</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-sky-300">
            <span>V<sub>term</sub></span>
            <span>{{ circuitState.terminalVoltage.toFixed(2) }} V</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-emerald-300">
            <span>R<sub>eq</sub></span>
            <span>{{ reqDisplay }}</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-yellow-200">
              <span>P<sub>load</sub> / P<sub>r</sub></span>
              <span>
                {{ circuitState.loadPower.toFixed(1) }} W /
                {{ circuitState.internalPower.toFixed(1) }} W
              </span>
            </div>
            <div class="flex justify-between gap-4 text-rose-300">
              <span>V<sub>probe</sub> ({{ probeRedNode }}−{{ probeBlackNode }})</span>
              <span>{{ circuitState.probeVoltage.toFixed(2) }} V</span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>{{ ui.hudMode }}</span>
              <span>{{ currentModeLabel }}</span>
            </div>
          </div>
        </div>

        <!-- Top Right Quick Action Pills -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[40%] sm:max-w-none"
        >
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              currentFlowMode === 'conventional'
                ? 'btn-warning border-warning'
                : 'btn-info border-info'
            "
            :title="ui.toggleFlowTitle"
            @click="
              currentFlowMode =
                currentFlowMode === 'conventional' ? 'electron' : 'conventional'
            "
          >
            <Icon name="lucide:sparkles" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">
              {{ currentFlowMode === "conventional" ? ui.flowConventional : ui.flowElectron }}
            </span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showPotentialBars
                ? 'btn-secondary border-secondary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.togglePotentialTitle"
            @click="showPotentialBars = !showPotentialBars"
          >
            <Icon name="lucide:bar-chart-3" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.layerPotential }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showMeters
                ? 'btn-primary border-primary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleMetersTitle"
            @click="showMeters = !showMeters"
          >
            <Icon name="lucide:gauge" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.layerMeters }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm btn-circle bg-slate-900/75 text-slate-100 border border-white/15 hover:bg-slate-800 shadow backdrop-blur"
            :title="ui.resetCamera"
            @click="resetCameraView"
          >
            <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm btn-circle bg-slate-900/75 text-slate-100 border border-white/15 hover:bg-slate-800 shadow backdrop-blur"
            :title="ui.helpTitle"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:help-circle" class="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar (Status Banner + Asset Notice + Legend) -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <div
          class="rounded-xl backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[10px] sm:text-xs shadow-lg border flex items-center gap-1.5 max-w-full"
          :class="statusBanner.classes"
        >
          <Icon :name="statusBanner.icon" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
          <span class="leading-snug">{{ statusBanner.text }}</span>
        </div>

        <div
          v-if="assetFallbackUsed"
          class="pointer-events-auto text-[10px] sm:text-xs bg-amber-950/85 text-amber-200 border border-amber-500/40 px-2.5 py-1 rounded-lg backdrop-blur sm:mx-auto"
        >
          {{ ui.assetFallback }}
        </div>

        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-2.5 py-1 sm:px-3 sm:py-1.5 border border-white/10 text-[10px] sm:text-[11px] font-mono flex flex-wrap items-center gap-x-2.5 gap-y-0.5"
        >
          <span class="flex items-center gap-1">
            <span
              class="inline-block w-2 h-2 rounded-full"
              :class="currentFlowMode === 'conventional' ? 'bg-amber-400' : 'bg-cyan-400'"
            ></span>
            {{ currentFlowMode === "conventional" ? "I (+)" : "e⁻" }}
          </span>
          <span v-if="showPotentialBars" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-sm bg-rose-400"></span>
            {{ ui.legendHighV }}
          </span>
          <span v-if="showPotentialBars" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-sm bg-sky-500"></span>
            {{ ui.legendLowV }}
          </span>
          <span class="hidden sm:inline text-slate-400">{{ ui.clickSwitchHint }}</span>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog class="modal" :class="{ 'modal-open': showHelpModal }">
        <div
          class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6 bg-base-100 border border-base-300 text-base-content"
        >
          <div class="flex items-center justify-between gap-2 mb-3">
            <h3 class="font-bold text-lg sm:text-xl flex items-center gap-2">
              <Icon name="lucide:graduation-cap" class="h-6 w-6 text-primary shrink-0" />
              {{ ui.modalTitle }}
            </h3>
            <button
              type="button"
              class="btn btn-sm btn-circle btn-ghost"
              :aria-label="ui.close"
              @click="showHelpModal = false"
            >
              <Icon name="lucide:x" class="h-4 w-4" />
            </button>
          </div>

          <div class="overflow-y-auto max-h-[68dvh] pr-2 space-y-4 text-sm leading-relaxed">
            <section>
              <h4 class="font-bold text-secondary mb-1">{{ ui.helpSec1Title }}</h4>
              <p>{{ ui.helpSec1Body }}</p>
              <div class="bg-base-200 rounded-lg p-3 my-2 overflow-x-auto text-center">
                <MathLatex
                  formula="V = I R, \qquad P = I V = I^2 R = \frac{V^2}{R}"
                  :inline="false"
                />
              </div>
              <p class="text-xs opacity-80">{{ ui.helpSec1Note }}</p>
            </section>

            <section>
              <h4 class="font-bold text-secondary mb-1">{{ ui.helpSec2Title }}</h4>
              <p>{{ ui.helpSec2Body }}</p>
              <div class="bg-base-200 rounded-lg p-3 my-2 overflow-x-auto text-center">
                <MathLatex
                  formula="R_{\text{series}} = \sum R_i, \qquad \frac{1}{R_{\text{parallel}}} = \sum \frac{1}{R_i}, \qquad V_{\text{term}} = \varepsilon - I r"
                  :inline="false"
                />
              </div>
              <ul class="list-disc pl-5 space-y-1 text-xs sm:text-sm">
                <li>
                  <strong>{{ ui.helpBulletSeriesTitle }}</strong>
                  {{ ui.helpBulletSeriesBody }}
                </li>
                <li>
                  <strong>{{ ui.helpBulletParallelTitle }}</strong>
                  {{ ui.helpBulletParallelBody }}
                </li>
                <li>
                  <strong>{{ ui.helpBulletInternalTitle }}</strong>
                  {{ ui.helpBulletInternalBody }}
                </li>
                <li>
                  <strong>{{ ui.helpBulletBridgeTitle }}</strong>
                  {{ ui.helpBulletBridgeBody }}
                </li>
              </ul>
            </section>

            <section>
              <h4 class="font-bold text-secondary mb-1">{{ ui.helpSec3Title }}</h4>
              <ul class="list-disc pl-5 space-y-1 text-xs sm:text-sm">
                <li>{{ ui.helpCtrl1 }}</li>
                <li>{{ ui.helpCtrl2 }}</li>
                <li>{{ ui.helpCtrl3 }}</li>
                <li>{{ ui.helpCtrl4 }}</li>
              </ul>
            </section>

            <section class="pt-2 border-t border-base-300">
              <h4 class="font-bold text-secondary mb-1">{{ ui.creditsTitle }}</h4>
              <p class="text-xs opacity-80 mb-1.5">{{ ui.creditsBody }}</p>
              <ul class="list-disc pl-5 text-xs space-y-0.5 opacity-85">
                <li>
                  <a
                    href="https://polyfork.dev/asset/lab-bench-740e7b"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link link-primary"
                  >
                    Lab Bench
                  </a>
                  ·
                  <a
                    href="https://polyfork.dev/asset/oscilloscope-bench-station-495b09"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link link-primary"
                  >
                    Oscilloscope Bench Station
                  </a>
                  ·
                  <a
                    href="https://polyfork.dev/asset/teaching-board-7ba611"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link link-primary"
                  >
                    Teaching Board
                  </a>
                  ·
                  <a
                    href="https://polyfork.dev/asset/globe-lamp-346cb6"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link link-primary"
                  >
                    Globe Lamp
                  </a>
                  ·
                  <a
                    href="https://polyfork.dev/asset/lab-stool-022713"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link link-primary"
                  >
                    Lab Stool
                  </a>
                  (Polyfork, CC BY 4.0)
                </li>
              </ul>
            </section>
          </div>

          <div class="modal-action mt-4">
            <button type="button" class="btn btn-primary btn-sm" @click="showHelpModal = false">
              {{ ui.gotIt }}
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
      <!-- Sidebar Header -->
      <div
        class="px-3 py-2.5 bg-base-100 border-b border-base-300 flex items-center justify-between gap-2"
      >
        <div class="flex items-center gap-2 min-w-0">
          <Icon name="lucide:cpu" class="h-4 w-4 text-primary shrink-0" />
          <h1 class="font-bold text-sm truncate">{{ ui.sidebarTitle }}</h1>
        </div>
        <button
          type="button"
          class="btn btn-ghost btn-xs btn-circle"
          :title="ui.helpTitle"
          @click="showHelpModal = true"
        >
          <Icon name="lucide:help-circle" class="h-4 w-4" />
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

      <!-- Panels Container -->
      <div class="flex-grow lg:overflow-y-auto p-2 sm:p-3 lg:p-2 space-y-2">
        <!-- PANEL 1: Control Panel -->
        <div
          class="collapse lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'control' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Circuit Presets -->
            <div>
              <div class="text-xs font-semibold mb-1.5 opacity-80">{{ ui.presetsLabel }}</div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="preset in presetOptions"
                  :key="preset.key"
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 justify-start text-[11px] font-medium truncate"
                  :class="circuitMode === preset.key ? 'btn-primary' : 'btn-outline border-base-300'"
                  @click="applyPreset(preset.key)"
                >
                  <Icon :name="preset.icon" class="h-3 w-3 shrink-0" />
                  <span class="truncate">{{ preset.label }}</span>
                </button>
              </div>
            </div>

            <!-- Battery EMF & Internal Resistance -->
            <div class="space-y-2 pt-1 border-t border-base-200">
              <div>
                <div class="flex justify-between text-xs mb-1">
                  <span>{{ ui.paramEmf }} (ε)</span>
                  <span class="font-mono font-bold text-amber-500">{{ emfV.toFixed(1) }} V</span>
                </div>
                <input
                  v-model.number="emfV"
                  type="range"
                  min="1.5"
                  max="24"
                  step="0.5"
                  class="range range-warning range-sm lg:range-xs w-full"
                />
              </div>

              <div>
                <div class="flex justify-between text-xs mb-1">
                  <span>{{ ui.paramInternalR }} (r)</span>
                  <span class="font-mono font-bold text-rose-500">{{ internalR.toFixed(1) }} Ω</span>
                </div>
                <input
                  v-model.number="internalR"
                  type="range"
                  min="0"
                  max="5"
                  step="0.1"
                  class="range range-error range-sm lg:range-xs w-full"
                />
              </div>
            </div>

            <!-- Load Resistors -->
            <div class="space-y-2 pt-1 border-t border-base-200">
              <div>
                <div class="flex justify-between text-xs mb-1">
                  <span>{{ ui.paramR1 }}</span>
                  <span class="font-mono font-bold">{{ r1.toFixed(1) }} Ω</span>
                </div>
                <input
                  v-model.number="r1"
                  type="range"
                  min="1"
                  max="30"
                  step="0.5"
                  class="range range-primary range-sm lg:range-xs w-full"
                />
              </div>

              <div>
                <div class="flex justify-between text-xs mb-1">
                  <span>{{ ui.paramR2 }}</span>
                  <span class="font-mono font-bold">{{ r2.toFixed(1) }} Ω</span>
                </div>
                <input
                  v-model.number="r2"
                  type="range"
                  min="1"
                  max="30"
                  step="0.5"
                  class="range range-primary range-sm lg:range-xs w-full"
                />
              </div>

              <div v-if="circuitMode !== 'short'">
                <div class="flex justify-between text-xs mb-1">
                  <span>{{ ui.paramR3 }}</span>
                  <span class="font-mono font-bold">{{ r3.toFixed(1) }} Ω</span>
                </div>
                <input
                  v-model.number="r3"
                  type="range"
                  min="1"
                  max="30"
                  step="0.5"
                  class="range range-primary range-sm lg:range-xs w-full"
                />
              </div>

              <div v-if="circuitMode === 'wheatstone'" class="space-y-2">
                <div>
                  <div class="flex justify-between text-xs mb-1">
                    <span>{{ ui.paramR4 }}</span>
                    <span class="font-mono font-bold">{{ r4.toFixed(1) }} Ω</span>
                  </div>
                  <input
                    v-model.number="r4"
                    type="range"
                    min="1"
                    max="30"
                    step="0.5"
                    class="range range-secondary range-sm lg:range-xs w-full"
                  />
                </div>
                <button
                  type="button"
                  class="btn btn-xs btn-outline btn-secondary w-full h-7 lg:h-6 min-h-0"
                  @click="balanceWheatstone"
                >
                  <Icon name="lucide:scale" class="h-3 w-3" />
                  {{ ui.btnBalanceBridge }}
                </button>
              </div>
            </div>

            <!-- Interactive Switches -->
            <div class="pt-1 border-t border-base-200">
              <div class="text-xs font-semibold mb-1.5 opacity-80 flex items-center justify-between">
                <span>{{ ui.switchesLabel }}</span>
                <span class="text-[10px] opacity-65 font-normal">{{ ui.switchesSub }}</span>
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="sw in activeSwitchDefs"
                  :key="sw.key"
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 justify-between font-mono text-[11px]"
                  :class="
                    switches[sw.key]
                      ? sw.key === 'short'
                        ? 'btn-error'
                        : 'btn-success'
                      : 'btn-outline border-base-300'
                  "
                  @click="toggleSwitch(sw.key)"
                >
                  <span class="truncate">{{ sw.label }}</span>
                  <span>{{ switches[sw.key] ? ui.swClosed : ui.swOpen }}</span>
                </button>
              </div>
            </div>

            <!-- Voltmeter Probe Connections -->
            <div class="pt-1 border-t border-base-200 space-y-1.5">
              <div class="text-xs font-semibold opacity-80">{{ ui.voltmeterProbes }}</div>
              <div class="grid grid-cols-2 gap-1.5">
                <label class="form-control">
                  <span class="text-[10px] text-rose-500 font-semibold mb-0.5">
                    {{ ui.probeRed }}
                  </span>
                  <select
                    v-model="probeRedNode"
                    class="select select-bordered select-sm lg:select-xs w-full"
                  >
                    <option v-for="node in currentNodesList" :key="node.id" :value="node.id">
                      {{ node.label }}
                    </option>
                  </select>
                </label>
                <label class="form-control">
                  <span class="text-[10px] text-sky-500 font-semibold mb-0.5">
                    {{ ui.probeBlack }}
                  </span>
                  <select
                    v-model="probeBlackNode"
                    class="select select-bordered select-sm lg:select-xs w-full"
                  >
                    <option v-for="node in currentNodesList" :key="node.id" :value="node.id">
                      {{ node.label }}
                    </option>
                  </select>
                </label>
              </div>
            </div>

            <!-- Visual Toggles -->
            <div class="pt-1 border-t border-base-200 grid grid-cols-2 gap-1.5 text-xs">
              <label class="flex items-center gap-1.5 cursor-pointer">
                <input
                  v-model="showPotentialBars"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-secondary"
                />
                <span class="truncate">{{ ui.layerPotential }}</span>
              </label>
              <label class="flex items-center gap-1.5 cursor-pointer">
                <input
                  v-model="showMeters"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-primary"
                />
                <span class="truncate">{{ ui.layerMeters }}</span>
              </label>
              <label class="flex items-center gap-1.5 cursor-pointer">
                <input
                  v-model="showLabels"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-accent"
                />
                <span class="truncate">{{ ui.layerLabels }}</span>
              </label>
              <label class="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  :checked="currentFlowMode === 'electron'"
                  class="checkbox checkbox-xs checkbox-info"
                  @change="
                    currentFlowMode =
                      currentFlowMode === 'conventional' ? 'electron' : 'conventional'
                  "
                />
                <span class="truncate">{{ ui.electronToggle }}</span>
              </label>
            </div>

            <!-- Start / Pause Buttons -->
            <div class="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                class="btn btn-primary btn-sm lg:btn-xs gap-1"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                {{ ui.restart }}
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs gap-1"
                :class="isPaused ? 'btn-success' : 'btn-warning'"
                @click="togglePause"
              >
                <Icon :name="isPaused ? 'lucide:play' : 'lucide:pause'" class="h-3.5 w-3.5" />
                {{ isPaused ? ui.resume : ui.pause }}
              </button>
            </div>
          </div>
        </div>

        <!-- PANEL 2: Analysis Chart Panel -->
        <div
          class="collapse lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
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
              <option value="power">{{ ui.chartOptPower }}</option>
              <option value="viCurve">{{ ui.chartOptVICurve }}</option>
              <option value="timeSeries">{{ ui.chartOptTimeSeries }}</option>
            </select>

            <div class="h-60 sm:h-64 lg:h-52 w-full relative">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <p class="text-[11px] opacity-75 leading-snug">
              {{ chartExplanation }}
            </p>

            <button
              type="button"
              class="btn btn-outline btn-sm lg:btn-xs w-full gap-1"
              @click="exportChartToCSV"
            >
              <Icon name="lucide:download" class="h-3.5 w-3.5" />
              {{ ui.exportChartCsv }}
            </button>
          </div>
        </div>

        <!-- PANEL 3: Live Data Panel -->
        <div
          class="collapse lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'data' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.dataPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <!-- Summary Metrics -->
            <div class="overflow-x-auto">
              <table class="table table-xs w-full">
                <tbody>
                  <tr>
                    <td>{{ ui.dataTime }}</td>
                    <td class="font-mono text-right">{{ simTime.toFixed(2) }} s</td>
                  </tr>
                  <tr>
                    <td>{{ ui.dataReq }}</td>
                    <td class="font-mono text-right text-emerald-600 dark:text-emerald-400">
                      {{ reqDisplay }}
                    </td>
                  </tr>
                  <tr>
                    <td>{{ ui.dataTotalI }}</td>
                    <td class="font-mono text-right text-amber-600 dark:text-amber-400 font-bold">
                      {{ circuitState.totalCurrent.toFixed(3) }} A
                    </td>
                  </tr>
                  <tr>
                    <td>{{ ui.dataVTerm }}</td>
                    <td class="font-mono text-right text-sky-600 dark:text-sky-400">
                      {{ circuitState.terminalVoltage.toFixed(3) }} V
                    </td>
                  </tr>
                  <tr>
                    <td>{{ ui.dataLoadPower }}</td>
                    <td class="font-mono text-right">{{ circuitState.loadPower.toFixed(2) }} W</td>
                  </tr>
                  <tr>
                    <td>{{ ui.dataInternalPower }}</td>
                    <td class="font-mono text-right text-rose-500">
                      {{ circuitState.internalPower.toFixed(2) }} W
                    </td>
                  </tr>
                  <tr>
                    <td>{{ ui.dataEfficiency }}</td>
                    <td class="font-mono text-right">{{ efficiencyDisplay }}</td>
                  </tr>
                  <tr>
                    <td>{{ ui.dataProbeV }}</td>
                    <td class="font-mono text-right font-semibold">
                      {{ circuitState.probeVoltage.toFixed(3) }} V
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Per-Resistor Breakdown -->
            <div class="overflow-x-auto rounded-lg border border-base-300">
              <table class="table table-xs w-full font-mono">
                <thead class="bg-base-200/70">
                  <tr>
                    <th>{{ ui.colComp }}</th>
                    <th class="text-right">R (Ω)</th>
                    <th class="text-right">V (V)</th>
                    <th class="text-right">I (A)</th>
                    <th class="text-right">P (W)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="comp in circuitState.resistors" :key="comp.id">
                    <td class="font-bold">{{ comp.label }}</td>
                    <td class="text-right">{{ comp.r.toFixed(1) }}</td>
                    <td class="text-right">{{ comp.v.toFixed(2) }}</td>
                    <td class="text-right">{{ comp.i.toFixed(2) }}</td>
                    <td class="text-right text-amber-600 dark:text-amber-400 font-semibold">
                      {{ comp.p.toFixed(2) }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="text-[11px] opacity-65 flex justify-between">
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
/**
 * DC Circuits & Series/Parallel Simulation (Ohm's Law & Electric Power)
 *
 * Solves arbitrary DC resistor/switch/battery networks using Modified Nodal
 * Analysis (Gaussian elimination) at every physics step, paired with:
 * - Cannon-es 1/60s rigid-body spring-damped analog meter needles & aligned lab assets
 * - 3D interactive knife switches (click directly in 3D or toggle in sidebar)
 * - Continuous bulb filament glow proportional to P = I²R
 * - Animated current carriers (conventional I+ or electron flow e-) scaled by |I|
 * - Node potential elevation columns mapped by voltage V/ε
 * - Movable 3D voltmeter test leads & live Chart.js Power / V-I / Time-Series charts
 */
import {
  ref,
  reactive,
  computed,
  watch,
  nextTick,
  onMounted,
  onBeforeUnmount,
} from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as CANNON from "cannon-es";
import Chart from "chart.js/auto";
import {
  usePolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

type MobilePanelTab = "control" | "chart" | "data";
type ChartMode = "power" | "viCurve" | "timeSeries";
type CircuitMode =
  | "series"
  | "parallel"
  | "mixed"
  | "internal"
  | "wheatstone"
  | "short";
type SwitchKey = "main" | "s1" | "s2" | "s3" | "bypass" | "bridge" | "short";
type FlowMode = "conventional" | "electron";

interface CircuitNodeDef {
  id: string;
  label: string;
  x: number;
  z: number;
  showBar?: boolean;
}

interface CircuitEdgeDef {
  id: string;
  kind: "internal" | "wire" | "switch" | "resistor";
  from: string;
  to: string;
  resistance: number;
  label?: string;
  switchKey?: SwitchKey;
  resistorId?: string;
  isShortWire?: boolean;
  path: [number, number][];
  componentPos?: [number, number];
  switchPos?: [number, number];
  switchRotY?: number;
}

interface ResistorReading {
  id: string;
  label: string;
  r: number;
  v: number;
  i: number;
  p: number;
}

interface SimLogEntry {
  t: number;
  mode: CircuitMode;
  emfV: number;
  internalR: number;
  reqOhm: number;
  totalI: number;
  vTerm: number;
  pLoad: number;
  pInternal: number;
  vProbe: number;
  pR1: number;
  pR2: number;
  pR3: number;
  pExtra: number;
}

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const FIXED_DT = 1 / 60;
const MAX_LOG_FRAMES = 2400;
const BOARD_TOP_Y = 0.1;

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "直流電路與串並聯（歐姆定律／電功率）| PhySim",
        pageDesc:
          "3D 互動直流電路實驗室，支援純串聯、純並聯、混聯、電池內電阻、惠斯同電橋與短路演示，即時觀察燈泡亮度、電流流動、電位高低條與 V-I 曲線。",
        loadingEnv: "正在初始化 3D 電路實驗室...",
        loadingAssets: "正在載入 3D 實驗室器材...",
        assetFallback: "部分 3D 模型未載入，已使用備用幾何體。",
        hudTitle: "直流電路實驗室",
        hudMode: "電路模式",
        toggleFlowTitle: "切換傳統電流 (I+) / 電子流 (e⁻)",
        flowConventional: "傳統電流 I+",
        flowElectron: "電子流 e⁻",
        togglePotentialTitle: "切換各節點電位高低條",
        layerPotential: "電位條",
        toggleMetersTitle: "切換 3D 電表與探棒",
        layerMeters: "電表探棒",
        layerLabels: "元件標籤",
        electronToggle: "顯示電子流",
        resetCamera: "重設 3D 相機視角",
        helpTitle: "物理原理與操作指南",
        dragResizeTitle: "拖曳調整側邊欄寬度",
        sidebarTitle: "直流電路與串並聯",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        presetsLabel: "電路模式預設",
        presetSeries: "純串聯電路",
        presetParallel: "純並聯電路",
        presetMixed: "混聯 (串並聯)",
        presetInternal: "含內電阻電池",
        presetWheatstone: "惠斯同電橋",
        presetShort: "短路演示",
        paramEmf: "電源電動勢",
        paramInternalR: "電池內電阻",
        paramR1: "電阻 / 燈泡 R₁",
        paramR2: "電阻 / 燈泡 R₂",
        paramR3: "電阻 / 燈泡 R₃",
        paramR4: "電阻 / 燈泡 R₄",
        btnBalanceBridge: "一鍵平衡電橋 (R₁R₄ = R₂R₃)",
        switchesLabel: "開關控制",
        switchesSub: "亦可直接點擊 3D 閘刀",
        swClosed: "閉合",
        swOpen: "斷開",
        voltmeterProbes: "伏特計探棒接點",
        probeRed: "紅棒 (+)",
        probeBlack: "黑棒 (−)",
        restart: "重置 / 開始",
        pause: "暫停",
        resume: "繼續",
        chartOptPower: "各電阻消耗功率比較 P (W)",
        chartOptVICurve: "端電壓 V vs 輸出電流 I 特性曲線",
        chartOptTimeSeries: "即時動態時間序列 I, V, P",
        exportChartCsv: "匯出圖表數據 CSV",
        exportSimCsv: "匯出完整模擬數據 CSV",
        loggedFrames: "已記錄幀數",
        dataTime: "模擬時間 t",
        dataReq: "外電路等效電阻 R_eq",
        dataTotalI: "總輸出電流 I_total",
        dataVTerm: "電池端電壓 V_term",
        dataLoadPower: "外電路總功率 P_load",
        dataInternalPower: "電池內耗功率 I²r",
        dataEfficiency: "電源輸出效率 η",
        dataProbeV: "伏特計探棒讀數 ΔV",
        colComp: "元件",
        legendHighV: "高電位",
        legendLowV: "低電位 (0V)",
        clickSwitchHint: "提示：點擊 3D 閘刀可切換開關",
        bannerOpen: "主開關已斷開或外電路開路：無電流通過，所有燈泡熄滅。",
        bannerShort: "警告：發生短路！極低電阻導線使電流暴衝，電池端電壓驟降、燈泡熄滅。",
        bannerBridgeBalanced: "惠斯同電橋已平衡（R₁R₄ = R₂R₃）：V_A = V_B，中央橋接電流 I_g = 0 A。",
        bannerBridgeUnbalanced: "電橋未平衡：節點 A 與 B 存在電位差，電流流經中央檢流燈泡。",
        bannerInternalDrop: "含內電阻電源：並聯支路越多、總電流越大，端電壓 V = ε − Ir 越低，既有燈泡會變暗。",
        bannerNormal: "電路穩定運作中：觀察燈絲亮度（P = I²R）、粒子流速與電位階梯變化。",
        chartDescPower: "比較各燈泡與電池內電阻的即時消耗功率 P（單位：W）；燈泡亮度與 P 直接對應。",
        chartDescVI: "虛線為電源特性線 V_term = ε − Ir（斜率為 −r），橘點為目前工作點，實線軌跡記錄負載變化。",
        chartDescTime: "追蹤每次切換開關或調整電阻時，總電流 I、端電壓 V_term 與外電路總功率 P 的即時躍變。",
        chartAxisComp: "電路元件",
        chartAxisPower: "消耗功率 P (W)",
        chartAxisI: "輸出電流 I (A)",
        chartAxisV: "端電壓 V_term (V)",
        chartAxisT: "時間 t (s)",
        dsPowerBar: "消耗功率 (W)",
        dsLoadLine: "電源特性線 V = ε − Ir",
        dsOperatingPt: "目前工作點",
        dsTotalI: "總電流 I (A)",
        dsTermV: "端電壓 V_term (V)",
        dsTotalP: "總功率 P/10 (×10 W)",
        modalTitle: "物理原理：歐姆定律、串並聯與電池內阻",
        helpSec1Title: "1. 歐姆定律與電功率",
        helpSec1Body: "導體兩端電位差 V、通過電流 I 與電阻 R 滿足歐姆定律，元件消耗功率 P 可寫為：",
        helpSec1Note: "白熾燈泡的發光亮度正比於消耗功率 P。串聯時電流相同，故 P = I²R ∝ R（大電阻較亮）；並聯時電壓相同，故 P = V²/R ∝ 1/R（小電阻較亮）。",
        helpSec2Title: "2. 串聯、並聯與實際電池端電壓",
        helpSec2Body: "考慮電源電動勢 ε 與內電阻 r 時，等效電阻與端電壓關係如下：",
        helpBulletSeriesTitle: "純串聯：",
        helpBulletSeriesBody: "各元件電流相同，總電阻相加；若用旁路開關短路其中一顆燈泡，總電流上升、其餘燈泡變亮。",
        helpBulletParallelTitle: "純並聯：",
        helpBulletParallelBody: "各支路享有相同端電壓；若理想電池 r = 0，增減支路不影響其他燈泡亮度。",
        helpBulletInternalTitle: "電池內電阻迷思：",
        helpBulletInternalBody: "當 r > 0 時，每多並聯一條支路會使 R_eq 下降、I 上升，造成端電壓 V_term = ε − Ir 下降，原本的燈泡反而變暗！",
        helpBulletBridgeTitle: "惠斯同電橋：",
        helpBulletBridgeBody: "當 R₁R₄ = R₂R₃ 時，左右兩分壓點電位相等（V_A = V_B），橋接支路無電流通過。",
        helpSec3Title: "3. 互動操作說明",
        helpCtrl1: "可直接點擊 3D 電路板上的閘刀開關，或透過右側控制面板開關支路。",
        helpCtrl2: "開啟「電位條」可從側面觀察節點電位由 ε 逐步階梯下降至 0 V 的過程。",
        helpCtrl3: "使用「伏特計探棒接點」選擇任意兩節點，3D 紅／黑測試線會即時跨接量測 ΔV。",
        helpCtrl4: "在「分析圖表」切換「端電壓 V vs 電流 I 特性曲線」，可直觀驗證斜率 −r。",
        creditsTitle: "4. 3D 資產致謝 (CC BY 4.0)",
        creditsBody: "本場景重用以下本地託管的 Polyfork 低多邊形免費 3D 資產：",
        gotIt: "開始實驗！",
        close: "關閉",
      }
    : {
        pageTitle: "DC Circuits & Series/Parallel | PhySim",
        pageDesc:
          "Interactive 3D DC circuit lab with series, parallel, mixed, internal resistance, Wheatstone bridge, and short-circuit presets, featuring live bulb brightness, carrier flow, node potential bars, and V-I curves.",
        loadingEnv: "Initializing 3D circuit lab...",
        loadingAssets: "Loading 3D lab equipment...",
        assetFallback: "Some 3D models failed to load; using fallback geometry.",
        hudTitle: "DC Circuit Lab",
        hudMode: "Topology",
        toggleFlowTitle: "Toggle Conventional Current (I+) / Electron Flow (e⁻)",
        flowConventional: "Current I+",
        flowElectron: "Electrons e⁻",
        togglePotentialTitle: "Toggle Node Potential Elevation Bars",
        layerPotential: "Potential",
        toggleMetersTitle: "Toggle 3D Meters & Probes",
        layerMeters: "Meters",
        layerLabels: "Labels",
        electronToggle: "Electron Flow",
        resetCamera: "Reset 3D Camera",
        helpTitle: "Physics Guide & Controls",
        dragResizeTitle: "Drag to resize sidebar",
        sidebarTitle: "DC Circuits & Ohm's Law",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        presetsLabel: "Circuit Presets",
        presetSeries: "Pure Series",
        presetParallel: "Pure Parallel",
        presetMixed: "Series–Parallel",
        presetInternal: "Internal Resistance",
        presetWheatstone: "Wheatstone Bridge",
        presetShort: "Short-Circuit Demo",
        paramEmf: "Battery EMF",
        paramInternalR: "Internal Resistance",
        paramR1: "Bulb / Resistor R₁",
        paramR2: "Bulb / Resistor R₂",
        paramR3: "Bulb / Resistor R₃",
        paramR4: "Bulb / Resistor R₄",
        btnBalanceBridge: "Balance Bridge (R₁R₄ = R₂R₃)",
        switchesLabel: "Switches",
        switchesSub: "Or click 3D knife switches",
        swClosed: "CLOSED",
        swOpen: "OPEN",
        voltmeterProbes: "Voltmeter Probes",
        probeRed: "Red (+)",
        probeBlack: "Black (−)",
        restart: "Reset / Start",
        pause: "Pause",
        resume: "Resume",
        chartOptPower: "Power Dissipation P (W)",
        chartOptVICurve: "Terminal Voltage V vs Current I",
        chartOptTimeSeries: "Live Time Series (I, V, P)",
        exportChartCsv: "Export Chart CSV",
        exportSimCsv: "Export Full Simulation CSV",
        loggedFrames: "Logged Frames",
        dataTime: "Simulation Time t",
        dataReq: "Equivalent Load R_eq",
        dataTotalI: "Total Current I_total",
        dataVTerm: "Terminal Voltage V_term",
        dataLoadPower: "Total Load Power P_load",
        dataInternalPower: "Internal Heat Loss I²r",
        dataEfficiency: "Power Efficiency η",
        dataProbeV: "Voltmeter Probe ΔV",
        colComp: "Part",
        legendHighV: "High V",
        legendLowV: "0 V (GND)",
        clickSwitchHint: "Tip: Click 3D knife switches to toggle",
        bannerOpen: "Main switch open or circuit broken: zero current flows, all bulbs are dark.",
        bannerShort: "SHORT CIRCUIT! Near-zero bypass surges total current, collapsing terminal voltage and extinguishing bulbs.",
        bannerBridgeBalanced: "Wheatstone Bridge Balanced (R₁R₄ = R₂R₃): V_A = V_B, bridge current I_g = 0 A.",
        bannerBridgeUnbalanced: "Bridge Unbalanced: potential difference between A and B drives current through R_g.",
        bannerInternalDrop: "Battery Internal Resistance: adding parallel branches increases I, dropping V_term = ε − Ir so existing bulbs dim.",
        bannerNormal: "Circuit active: compare bulb brightness (P = I²R), charge carrier speed, and node potential steps.",
        chartDescPower: "Compares power dissipated (W) by each resistor and battery internal resistance r; bulb glow tracks P.",
        chartDescVI: "Dashed line shows V_term = ε − Ir (slope −r); amber dot marks the current operating point.",
        chartDescTime: "Tracks real-time jumps in total current I, terminal voltage V_term, and load power P as switches toggle.",
        chartAxisComp: "Component",
        chartAxisPower: "Power P (W)",
        chartAxisI: "Output Current I (A)",
        chartAxisV: "Terminal Voltage V_term (V)",
        chartAxisT: "Time t (s)",
        dsPowerBar: "Power (W)",
        dsLoadLine: "Load Line V = ε − Ir",
        dsOperatingPt: "Operating Point",
        dsTotalI: "Current I (A)",
        dsTermV: "Terminal V (V)",
        dsTotalP: "Power P/10 (×10 W)",
        modalTitle: "Physics Guide: Ohm's Law, Circuits & Internal Resistance",
        helpSec1Title: "1. Ohm's Law & Electric Power",
        helpSec1Body: "Voltage drop V, current I, and resistance R obey Ohm's law, giving electric power P:",
        helpSec1Note: "Bulb brightness scales with dissipated power P. In series (same I), P = I²R so larger R shines brighter; in parallel (same V), P = V²/R so smaller R shines brighter.",
        helpSec2Title: "2. Series, Parallel & Real Battery Terminal Voltage",
        helpSec2Body: "With battery EMF ε and internal resistance r, equivalent resistance and terminal voltage satisfy:",
        helpBulletSeriesTitle: "Pure Series:",
        helpBulletSeriesBody: "Same current through all parts; closing the bypass switch shorts R₃, dropping R_eq and brightening R₁ and R₂.",
        helpBulletParallelTitle: "Pure Parallel:",
        helpBulletParallelBody: "Branches share the terminal voltage; when ideal r = 0, toggling one branch leaves others unchanged.",
        helpBulletInternalTitle: "Internal Resistance Paradox:",
        helpBulletInternalBody: "When r > 0, adding parallel bulbs lowers R_eq, increases total I, and drops V_term = ε − Ir, dimming existing bulbs!",
        helpBulletBridgeTitle: "Wheatstone Bridge:",
        helpBulletBridgeBody: "When R₁R₄ = R₂R₃, nodes A and B sit at identical potential (V_A = V_B), so zero current crosses the bridge.",
        helpSec3Title: "3. Interactive Controls",
        helpCtrl1: "Click any 3D knife switch directly on the board, or use the sidebar switch buttons.",
        helpCtrl2: "Enable Potential Bars to inspect the voltage staircase dropping from ε down to 0 V.",
        helpCtrl3: "Move the 3D Voltmeter Red/Black probes to any two circuit nodes to measure ΔV directly.",
        helpCtrl4: "Select the V vs I Characteristic Curve chart to visualize the slope −r.",
        creditsTitle: "4. 3D Asset Credits (CC BY 4.0)",
        creditsBody: "This lab reuses locally hosted Polyfork low-poly free assets:",
        gotIt: "Start Experimenting!",
        close: "Close",
      },
);

useHead(() => ({
  title: ui.value.pageTitle,
  meta: [{ name: "description", content: ui.value.pageDesc }],
}));

// Reactive UI & Simulation State
const isClient = ref(false);
const isLoadingAssets = ref(true);
const assetFallbackUsed = ref(false);
const showHelpModal = ref(false);
const isPaused = ref(false);
const isHoveringInteractive = ref(false);

const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

const sidebarWidth = ref(350);
const activeMobileTab = ref<MobilePanelTab>("control");
const selectedChartMode = ref<ChartMode>("power");

// Circuit Parameters
const circuitMode = ref<CircuitMode>("series");
const emfV = ref(12.0);
const internalR = ref(0.5);
const r1 = ref(4.0);
const r2 = ref(8.0);
const r3 = ref(12.0);
const r4 = ref(8.0);

const switches = reactive<Record<SwitchKey, boolean>>({
  main: true,
  s1: true,
  s2: true,
  s3: false,
  bypass: false,
  bridge: true,
  short: false,
});

const currentFlowMode = ref<FlowMode>("conventional");
const showPotentialBars = ref(true);
const showMeters = ref(true);
const showLabels = ref(true);

const probeRedNode = ref("pos");
const probeBlackNode = ref("gnd");

const simTime = ref(0);
const simLogs = ref<SimLogEntry[]>([]);
const viHistory = ref<{ x: number; y: number }[]>([]);

const circuitState = reactive({
  totalCurrent: 0,
  terminalVoltage: 12,
  reqOhm: Infinity,
  loadPower: 0,
  internalPower: 0,
  probeVoltage: 12,
  isShorted: false,
  bridgeCurrent: 0,
  nodeVoltages: {} as Record<string, number>,
  edgeCurrents: {} as Record<string, number>,
  resistors: [] as ResistorReading[],
});

const presetOptions = computed(() => [
  { key: "series" as CircuitMode, label: ui.value.presetSeries, icon: "lucide:git-commit-horizontal" },
  { key: "parallel" as CircuitMode, label: ui.value.presetParallel, icon: "lucide:git-fork" },
  { key: "mixed" as CircuitMode, label: ui.value.presetMixed, icon: "lucide:network" },
  { key: "internal" as CircuitMode, label: ui.value.presetInternal, icon: "lucide:battery-charging" },
  { key: "wheatstone" as CircuitMode, label: ui.value.presetWheatstone, icon: "lucide:diamond" },
  { key: "short" as CircuitMode, label: ui.value.presetShort, icon: "lucide:flame" },
]);

const currentModeLabel = computed(() => {
  const found = presetOptions.value.find((p) => p.key === circuitMode.value);
  return found ? found.label : "";
});

const reqDisplay = computed(() => {
  if (!Number.isFinite(circuitState.reqOhm) || circuitState.reqOhm > 9999) return "∞ Ω";
  return `${circuitState.reqOhm.toFixed(2)} Ω`;
});

const efficiencyDisplay = computed(() => {
  const pTot = circuitState.loadPower + circuitState.internalPower;
  if (pTot < 1e-4) return "—";
  return `${((circuitState.loadPower / pTot) * 100).toFixed(1)}%`;
});

const chartExplanation = computed(() => {
  if (selectedChartMode.value === "power") return ui.value.chartDescPower;
  if (selectedChartMode.value === "viCurve") return ui.value.chartDescVI;
  return ui.value.chartDescTime;
});

// Circuit Topology Builder
const getCircuitTopology = (
  mode: CircuitMode,
): { nodes: CircuitNodeDef[]; edges: CircuitEdgeDef[]; switchKeys: SwitchKey[] } => {
  const rIntEff = Math.max(internalR.value, 0.002);

  if (mode === "series") {
    const nodes: CircuitNodeDef[] = [
      { id: "gnd", label: "GND (−)", x: -2.75, z: 1.25, showBar: true },
      { id: "emf", label: "EMF", x: -2.75, z: 0.0, showBar: false },
      { id: "pos", label: "V+ (+)", x: -2.75, z: -1.25, showBar: true },
      { id: "n1", label: "A (Pre-R₁)", x: -0.45, z: -1.55, showBar: true },
      { id: "n2", label: "B (R₁–R₂)", x: 1.65, z: -1.55, showBar: true },
      { id: "n3", label: "C (R₂–R₃)", x: 1.65, z: 1.55, showBar: true },
      { id: "n4", label: "D (Post-R₃)", x: -0.45, z: 1.55, showBar: true },
    ];
    const edges: CircuitEdgeDef[] = [
      {
        id: "r_int",
        kind: "internal",
        from: "emf",
        to: "pos",
        resistance: rIntEff,
        path: [
          [-2.75, 0.0],
          [-2.75, -1.25],
        ],
      },
      {
        id: "sw_main",
        kind: "switch",
        from: "pos",
        to: "n1",
        resistance: 0.002,
        switchKey: "main",
        switchPos: [-1.55, -1.55],
        switchRotY: 0,
        path: [
          [-2.75, -1.25],
          [-2.75, -1.55],
          [-0.45, -1.55],
        ],
      },
      {
        id: "res_r1",
        kind: "resistor",
        from: "n1",
        to: "n2",
        resistance: r1.value,
        resistorId: "R1",
        label: "R₁",
        componentPos: [0.6, -1.55],
        path: [
          [-0.45, -1.55],
          [1.65, -1.55],
        ],
      },
      {
        id: "res_r2",
        kind: "resistor",
        from: "n2",
        to: "n3",
        resistance: r2.value,
        resistorId: "R2",
        label: "R₂",
        componentPos: [2.45, 0.0],
        path: [
          [1.65, -1.55],
          [2.45, -1.55],
          [2.45, 1.55],
          [1.65, 1.55],
        ],
      },
      {
        id: "res_r3",
        kind: "resistor",
        from: "n3",
        to: "n4",
        resistance: r3.value,
        resistorId: "R3",
        label: "R₃",
        componentPos: [0.6, 1.55],
        path: [
          [1.65, 1.55],
          [-0.45, 1.55],
        ],
      },
      {
        id: "sw_bypass",
        kind: "switch",
        from: "n3",
        to: "n4",
        resistance: 0.02,
        switchKey: "bypass",
        switchPos: [0.6, 0.65],
        switchRotY: Math.PI,
        path: [
          [1.65, 1.55],
          [1.65, 0.65],
          [-0.45, 0.65],
          [-0.45, 1.55],
        ],
      },
      {
        id: "wire_ret",
        kind: "wire",
        from: "n4",
        to: "gnd",
        resistance: 0.002,
        path: [
          [-0.45, 1.55],
          [-2.75, 1.55],
          [-2.75, 1.25],
        ],
      },
    ];
    return { nodes, edges, switchKeys: ["main", "bypass"] };
  }

  if (mode === "parallel" || mode === "internal") {
    const nodes: CircuitNodeDef[] = [
      { id: "gnd", label: "GND (−)", x: -2.75, z: 1.25, showBar: true },
      { id: "emf", label: "EMF", x: -2.75, z: 0.0, showBar: false },
      { id: "pos", label: "V+ (+)", x: -2.75, z: -1.25, showBar: true },
      { id: "top", label: "Top Rail", x: -0.95, z: -1.55, showBar: true },
      { id: "b1m", label: "Branch 1", x: -0.15, z: -0.55, showBar: false },
      { id: "b2m", label: "Branch 2", x: 1.15, z: -0.55, showBar: false },
      { id: "b3m", label: "Branch 3", x: 2.45, z: -0.55, showBar: false },
      { id: "bot", label: "Bottom Rail", x: -0.95, z: 1.55, showBar: true },
    ];
    const edges: CircuitEdgeDef[] = [
      {
        id: "r_int",
        kind: "internal",
        from: "emf",
        to: "pos",
        resistance: rIntEff,
        path: [
          [-2.75, 0.0],
          [-2.75, -1.25],
        ],
      },
      {
        id: "sw_main",
        kind: "switch",
        from: "pos",
        to: "top",
        resistance: 0.002,
        switchKey: "main",
        switchPos: [-1.85, -1.55],
        switchRotY: 0,
        path: [
          [-2.75, -1.25],
          [-2.75, -1.55],
          [-0.95, -1.55],
        ],
      },
      {
        id: "sw_1",
        kind: "switch",
        from: "top",
        to: "b1m",
        resistance: 0.002,
        switchKey: "s1",
        switchPos: [-0.15, -1.05],
        switchRotY: -Math.PI / 2,
        path: [
          [-0.95, -1.55],
          [-0.15, -1.55],
          [-0.15, -0.55],
        ],
      },
      {
        id: "res_r1",
        kind: "resistor",
        from: "b1m",
        to: "bot",
        resistance: r1.value,
        resistorId: "R1",
        label: "R₁",
        componentPos: [-0.15, 0.5],
        path: [
          [-0.15, -0.55],
          [-0.15, 1.55],
          [-0.95, 1.55],
        ],
      },
      {
        id: "sw_2",
        kind: "switch",
        from: "top",
        to: "b2m",
        resistance: 0.002,
        switchKey: "s2",
        switchPos: [1.15, -1.05],
        switchRotY: -Math.PI / 2,
        path: [
          [-0.95, -1.55],
          [1.15, -1.55],
          [1.15, -0.55],
        ],
      },
      {
        id: "res_r2",
        kind: "resistor",
        from: "b2m",
        to: "bot",
        resistance: r2.value,
        resistorId: "R2",
        label: "R₂",
        componentPos: [1.15, 0.5],
        path: [
          [1.15, -0.55],
          [1.15, 1.55],
          [-0.95, 1.55],
        ],
      },
      {
        id: "sw_3",
        kind: "switch",
        from: "top",
        to: "b3m",
        resistance: 0.002,
        switchKey: "s3",
        switchPos: [2.45, -1.05],
        switchRotY: -Math.PI / 2,
        path: [
          [-0.95, -1.55],
          [2.45, -1.55],
          [2.45, -0.55],
        ],
      },
      {
        id: "res_r3",
        kind: "resistor",
        from: "b3m",
        to: "bot",
        resistance: r3.value,
        resistorId: "R3",
        label: "R₃",
        componentPos: [2.45, 0.5],
        path: [
          [2.45, -0.55],
          [2.45, 1.55],
          [-0.95, 1.55],
        ],
      },
      {
        id: "wire_ret",
        kind: "wire",
        from: "bot",
        to: "gnd",
        resistance: 0.002,
        path: [
          [-0.95, 1.55],
          [-2.75, 1.55],
          [-2.75, 1.25],
        ],
      },
    ];
    return { nodes, edges, switchKeys: ["main", "s1", "s2", "s3"] };
  }

  if (mode === "mixed") {
    const nodes: CircuitNodeDef[] = [
      { id: "gnd", label: "GND (−)", x: -2.75, z: 1.25, showBar: true },
      { id: "emf", label: "EMF", x: -2.75, z: 0.0, showBar: false },
      { id: "pos", label: "V+ (+)", x: -2.75, z: -1.25, showBar: true },
      { id: "a1", label: "Pre-R₁", x: -1.15, z: -1.55, showBar: true },
      { id: "split", label: "Split Node", x: 0.55, z: -1.55, showBar: true },
      { id: "b2m", label: "Branch 2", x: 0.95, z: -0.55, showBar: false },
      { id: "b3m", label: "Branch 3", x: 2.35, z: -0.55, showBar: false },
      { id: "bot", label: "Return Rail", x: 0.55, z: 1.55, showBar: true },
    ];
    const edges: CircuitEdgeDef[] = [
      {
        id: "r_int",
        kind: "internal",
        from: "emf",
        to: "pos",
        resistance: rIntEff,
        path: [
          [-2.75, 0.0],
          [-2.75, -1.25],
        ],
      },
      {
        id: "sw_main",
        kind: "switch",
        from: "pos",
        to: "a1",
        resistance: 0.002,
        switchKey: "main",
        switchPos: [-1.95, -1.55],
        switchRotY: 0,
        path: [
          [-2.75, -1.25],
          [-2.75, -1.55],
          [-1.15, -1.55],
        ],
      },
      {
        id: "res_r1",
        kind: "resistor",
        from: "a1",
        to: "split",
        resistance: r1.value,
        resistorId: "R1",
        label: "R₁",
        componentPos: [-0.3, -1.55],
        path: [
          [-1.15, -1.55],
          [0.55, -1.55],
        ],
      },
      {
        id: "sw_2",
        kind: "switch",
        from: "split",
        to: "b2m",
        resistance: 0.002,
        switchKey: "s2",
        switchPos: [0.95, -1.05],
        switchRotY: -Math.PI / 2,
        path: [
          [0.55, -1.55],
          [0.95, -1.55],
          [0.95, -0.55],
        ],
      },
      {
        id: "res_r2",
        kind: "resistor",
        from: "b2m",
        to: "bot",
        resistance: r2.value,
        resistorId: "R2",
        label: "R₂",
        componentPos: [0.95, 0.5],
        path: [
          [0.95, -0.55],
          [0.95, 1.55],
          [0.55, 1.55],
        ],
      },
      {
        id: "sw_3",
        kind: "switch",
        from: "split",
        to: "b3m",
        resistance: 0.002,
        switchKey: "s3",
        switchPos: [2.35, -1.05],
        switchRotY: -Math.PI / 2,
        path: [
          [0.55, -1.55],
          [2.35, -1.55],
          [2.35, -0.55],
        ],
      },
      {
        id: "res_r3",
        kind: "resistor",
        from: "b3m",
        to: "bot",
        resistance: r3.value,
        resistorId: "R3",
        label: "R₃",
        componentPos: [2.35, 0.5],
        path: [
          [2.35, -0.55],
          [2.35, 1.55],
          [0.55, 1.55],
        ],
      },
      {
        id: "wire_ret",
        kind: "wire",
        from: "bot",
        to: "gnd",
        resistance: 0.002,
        path: [
          [0.55, 1.55],
          [-2.75, 1.55],
          [-2.75, 1.25],
        ],
      },
    ];
    return { nodes, edges, switchKeys: ["main", "s2", "s3"] };
  }

  if (mode === "wheatstone") {
    const nodes: CircuitNodeDef[] = [
      { id: "gnd", label: "GND (−)", x: -2.75, z: 1.25, showBar: true },
      { id: "emf", label: "EMF", x: -2.75, z: 0.0, showBar: false },
      { id: "pos", label: "V+ (+)", x: -2.75, z: -1.25, showBar: true },
      { id: "top", label: "Bridge Top", x: 0.75, z: -1.6, showBar: true },
      { id: "nodeA", label: "Node A", x: -0.55, z: 0.0, showBar: true },
      { id: "midB", label: "Bridge Mid", x: 0.35, z: 0.0, showBar: false },
      { id: "nodeB", label: "Node B", x: 2.05, z: 0.0, showBar: true },
      { id: "bot", label: "Bridge Bot", x: 0.75, z: 1.6, showBar: true },
    ];
    const edges: CircuitEdgeDef[] = [
      {
        id: "r_int",
        kind: "internal",
        from: "emf",
        to: "pos",
        resistance: rIntEff,
        path: [
          [-2.75, 0.0],
          [-2.75, -1.25],
        ],
      },
      {
        id: "sw_main",
        kind: "switch",
        from: "pos",
        to: "top",
        resistance: 0.002,
        switchKey: "main",
        switchPos: [-1.45, -1.6],
        switchRotY: 0,
        path: [
          [-2.75, -1.25],
          [-2.75, -1.6],
          [0.75, -1.6],
        ],
      },
      {
        id: "res_r1",
        kind: "resistor",
        from: "top",
        to: "nodeA",
        resistance: r1.value,
        resistorId: "R1",
        label: "R₁",
        componentPos: [-0.55, -0.88],
        path: [
          [0.75, -1.6],
          [-0.55, -1.6],
          [-0.55, 0.0],
        ],
      },
      {
        id: "res_r2",
        kind: "resistor",
        from: "nodeA",
        to: "bot",
        resistance: r2.value,
        resistorId: "R2",
        label: "R₂",
        componentPos: [-0.55, 0.88],
        path: [
          [-0.55, 0.0],
          [-0.55, 1.6],
          [0.75, 1.6],
        ],
      },
      {
        id: "res_r3",
        kind: "resistor",
        from: "top",
        to: "nodeB",
        resistance: r3.value,
        resistorId: "R3",
        label: "R₃",
        componentPos: [2.05, -0.88],
        path: [
          [0.75, -1.6],
          [2.05, -1.6],
          [2.05, 0.0],
        ],
      },
      {
        id: "res_r4",
        kind: "resistor",
        from: "nodeB",
        to: "bot",
        resistance: r4.value,
        resistorId: "R4",
        label: "R₄",
        componentPos: [2.05, 0.88],
        path: [
          [2.05, 0.0],
          [2.05, 1.6],
          [0.75, 1.6],
        ],
      },
      {
        id: "sw_bridge",
        kind: "switch",
        from: "nodeA",
        to: "midB",
        resistance: 0.002,
        switchKey: "bridge",
        switchPos: [-0.08, 0.0],
        switchRotY: 0,
        path: [
          [-0.55, 0.0],
          [0.35, 0.0],
        ],
      },
      {
        id: "res_rg",
        kind: "resistor",
        from: "midB",
        to: "nodeB",
        resistance: 6.0,
        resistorId: "Rg",
        label: "R_g",
        componentPos: [1.2, 0.0],
        path: [
          [0.35, 0.0],
          [2.05, 0.0],
        ],
      },
      {
        id: "wire_ret",
        kind: "wire",
        from: "bot",
        to: "gnd",
        resistance: 0.002,
        path: [
          [0.75, 1.6],
          [-2.75, 1.6],
          [-2.75, 1.25],
        ],
      },
    ];
    return { nodes, edges, switchKeys: ["main", "bridge"] };
  }

  // "short" mode
  const nodes: CircuitNodeDef[] = [
    { id: "gnd", label: "GND (−)", x: -2.75, z: 1.25, showBar: true },
    { id: "emf", label: "EMF", x: -2.75, z: 0.0, showBar: false },
    { id: "pos", label: "V+ (+)", x: -2.75, z: -1.25, showBar: true },
    { id: "top", label: "Top Rail", x: -0.95, z: -1.55, showBar: true },
    { id: "bot", label: "Bottom Rail", x: -0.95, z: 1.55, showBar: true },
  ];
  const edges: CircuitEdgeDef[] = [
    {
      id: "r_int",
      kind: "internal",
      from: "emf",
      to: "pos",
      resistance: rIntEff,
      path: [
        [-2.75, 0.0],
        [-2.75, -1.25],
      ],
    },
    {
      id: "sw_main",
      kind: "switch",
      from: "pos",
      to: "top",
      resistance: 0.002,
      switchKey: "main",
      switchPos: [-1.85, -1.55],
      switchRotY: 0,
      path: [
        [-2.75, -1.25],
        [-2.75, -1.55],
        [-0.95, -1.55],
      ],
    },
    {
      id: "sw_short",
      kind: "switch",
      from: "top",
      to: "bot",
      resistance: 0.05,
      switchKey: "short",
      isShortWire: true,
      switchPos: [-0.35, -0.35],
      switchRotY: -Math.PI / 2,
      path: [
        [-0.95, -1.55],
        [-0.35, -1.55],
        [-0.35, 1.55],
        [-0.95, 1.55],
      ],
    },
    {
      id: "res_r1",
      kind: "resistor",
      from: "top",
      to: "bot",
      resistance: r1.value,
      resistorId: "R1",
      label: "R₁",
      componentPos: [0.95, 0.0],
      path: [
        [-0.95, -1.55],
        [0.95, -1.55],
        [0.95, 1.55],
        [-0.95, 1.55],
      ],
    },
    {
      id: "res_r2",
      kind: "resistor",
      from: "top",
      to: "bot",
      resistance: r2.value,
      resistorId: "R2",
      label: "R₂",
      componentPos: [2.25, 0.0],
      path: [
        [-0.95, -1.55],
        [2.25, -1.55],
        [2.25, 1.55],
        [-0.95, 1.55],
      ],
    },
    {
      id: "wire_ret",
      kind: "wire",
      from: "bot",
      to: "gnd",
      resistance: 0.002,
      path: [
        [-0.95, 1.55],
        [-2.75, 1.55],
        [-2.75, 1.25],
      ],
    },
  ];
  return { nodes, edges, switchKeys: ["main", "short"] };
};

const currentTopology = computed(() => getCircuitTopology(circuitMode.value));

const currentNodesList = computed(() =>
  currentTopology.value.nodes.filter((n) => n.id !== "emf"),
);

const activeSwitchDefs = computed(() => {
  const labels: Record<SwitchKey, string> = isZh.value
    ? {
        main: "S₀ 主開關",
        s1: "S₁ 支路1",
        s2: "S₂ 支路2",
        s3: "S₃ 支路3",
        bypass: "S_b 旁路短路",
        bridge: "S_g 電橋開關",
        short: "S_short 短路閘刀",
      }
    : {
        main: "S₀ Main",
        s1: "S₁ Branch 1",
        s2: "S₂ Branch 2",
        s3: "S₃ Branch 3",
        bypass: "S_b Bypass R₃",
        bridge: "S_g Bridge",
        short: "S_short Short!",
      };
  return currentTopology.value.switchKeys.map((key) => ({
    key,
    label: labels[key],
  }));
});

// Gaussian Elimination Solver for Nodal Analysis
function solveLinearSystem(matrix: number[][], rhs: number[]): number[] {
  const n = rhs.length;
  if (n === 0) return [];
  const a = matrix.map((row, i) => [...row, rhs[i] ?? 0]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(a[col]?.[col] ?? 0);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(a[r]?.[col] ?? 0);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-12) continue;

    if (pivotRow !== col) {
      const tmp = a[col]!;
      a[col] = a[pivotRow]!;
      a[pivotRow] = tmp;
    }

    const pivot = a[col]![col]!;
    for (let j = col; j <= n; j++) {
      a[col]![j]! /= pivot;
    }

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = a[r]![col]!;
      if (Math.abs(factor) < 1e-14) continue;
      for (let j = col; j <= n; j++) {
        a[r]![j]! -= factor * a[col]![j]!;
      }
    }
  }

  return a.map((row) => row[n] ?? 0);
}

// Solve DC Circuit State
const solveCircuit = () => {
  const topo = currentTopology.value;
  const activeEdges = topo.edges.filter((e) => {
    if (e.kind === "switch" && e.switchKey) {
      return switches[e.switchKey];
    }
    return true;
  });

  // Unknown nodes exclude fixed nodes ('gnd' = 0V, 'emf' = emfV)
  const unknownNodes = topo.nodes.filter((n) => n.id !== "gnd" && n.id !== "emf");
  const idxMap = new Map<string, number>();
  unknownNodes.forEach((n, idx) => idxMap.set(n.id, idx));

  const n = unknownNodes.length;
  const G: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
  const rhs: number[] = Array(n).fill(0);

  // Small leakage conductance to ground prevents singular matrices when switches are open
  const G_LEAK = 1e-9;
  for (let i = 0; i < n; i++) {
    G[i]![i]! += G_LEAK;
  }

  const fixedVoltage = (id: string): number | null => {
    if (id === "gnd") return 0;
    if (id === "emf") return emfV.value;
    return null;
  };

  for (const e of activeEdges) {
    const g = 1 / Math.max(1e-5, e.resistance);
    const vf = fixedVoltage(e.from);
    const vt = fixedVoltage(e.to);
    const ifrom = idxMap.get(e.from);
    const ito = idxMap.get(e.to);

    if (ifrom !== undefined && ito !== undefined) {
      G[ifrom]![ifrom]! += g;
      G[ito]![ito]! += g;
      G[ifrom]![ito]! -= g;
      G[ito]![ifrom]! -= g;
    } else if (ifrom !== undefined && vt !== null) {
      G[ifrom]![ifrom]! += g;
      rhs[ifrom]! += g * vt;
    } else if (ito !== undefined && vf !== null) {
      G[ito]![ito]! += g;
      rhs[ito]! += g * vf;
    }
  }

  const solved = solveLinearSystem(G, rhs);
  const voltages: Record<string, number> = {
    gnd: 0,
    emf: emfV.value,
  };
  unknownNodes.forEach((node, i) => {
    // Clamp floating-node numerical noise near 0
    const raw = solved[i] ?? 0;
    voltages[node.id] = Math.abs(raw) < 1e-6 ? 0 : raw;
  });

  const edgeCurrents: Record<string, number> = {};
  const resistorReadings: ResistorReading[] = [];
  let loadPower = 0;
  let internalPower = 0;
  let totalCurrent = 0;
  let bridgeCurrent = 0;

  for (const e of topo.edges) {
    const isActive = e.kind !== "switch" || !e.switchKey || switches[e.switchKey];
    const va = voltages[e.from] ?? 0;
    const vb = voltages[e.to] ?? 0;
    const dv = va - vb;
    const iEdge = isActive ? dv / Math.max(1e-5, e.resistance) : 0;
    edgeCurrents[e.id] = Math.abs(iEdge) < 1e-5 ? 0 : iEdge;

    if (e.kind === "internal") {
      totalCurrent = Math.max(0, edgeCurrents[e.id] ?? 0);
      internalPower = totalCurrent * totalCurrent * internalR.value;
    } else if (e.kind === "resistor" && e.resistorId) {
      const iAbs = Math.abs(edgeCurrents[e.id] ?? 0);
      const vAbs = iAbs * e.resistance;
      const pVal = iAbs * iAbs * e.resistance;
      loadPower += pVal;
      if (e.resistorId === "Rg") bridgeCurrent = edgeCurrents[e.id] ?? 0;
      resistorReadings.push({
        id: e.resistorId,
        label: e.label ?? e.resistorId,
        r: e.resistance,
        v: vAbs,
        i: iAbs,
        p: pVal,
      });
    } else if (e.isShortWire && isActive) {
      const iAbs = Math.abs(edgeCurrents[e.id] ?? 0);
      loadPower += iAbs * iAbs * e.resistance;
    }
  }

  const vTerm = Math.max(0, emfV.value - totalCurrent * internalR.value);
  const reqOhm = totalCurrent > 1e-4 ? vTerm / totalCurrent : Infinity;
  const isShorted =
    switches.main &&
    ((circuitMode.value === "short" && switches.short) ||
      (Number.isFinite(reqOhm) && reqOhm < 0.25 && totalCurrent > 1.5));

  // Probe reading
  const vRed = voltages[probeRedNode.value] ?? vTerm;
  const vBlack = voltages[probeBlackNode.value] ?? 0;

  circuitState.totalCurrent = totalCurrent;
  circuitState.terminalVoltage = vTerm;
  circuitState.reqOhm = reqOhm;
  circuitState.loadPower = loadPower;
  circuitState.internalPower = internalPower;
  circuitState.probeVoltage = vRed - vBlack;
  circuitState.isShorted = isShorted;
  circuitState.bridgeCurrent = bridgeCurrent;
  circuitState.nodeVoltages = voltages;
  circuitState.edgeCurrents = edgeCurrents;
  circuitState.resistors = resistorReadings;
};

const statusBanner = computed(() => {
  if (!switches.main || circuitState.totalCurrent < 1e-4) {
    return {
      icon: "lucide:power-off",
      text: ui.value.bannerOpen,
      classes: "bg-slate-900/80 text-slate-200 border-white/15",
    };
  }
  if (circuitState.isShorted) {
    return {
      icon: "lucide:alert-triangle",
      text: ui.value.bannerShort,
      classes: "bg-rose-950/90 text-rose-200 border-rose-500/60",
    };
  }
  if (circuitMode.value === "wheatstone") {
    const balanced = Math.abs(circuitState.bridgeCurrent) < 0.015 || !switches.bridge;
    return {
      icon: balanced ? "lucide:check-circle-2" : "lucide:arrow-left-right",
      text:
        Math.abs(r1.value * r4.value - r2.value * r3.value) < 0.2
          ? ui.value.bannerBridgeBalanced
          : ui.value.bannerBridgeUnbalanced,
      classes:
        Math.abs(r1.value * r4.value - r2.value * r3.value) < 0.2
          ? "bg-emerald-950/85 text-emerald-200 border-emerald-500/50"
          : "bg-amber-950/85 text-amber-200 border-amber-500/50",
    };
  }
  if (circuitMode.value === "internal" || internalR.value >= 0.8) {
    return {
      icon: "lucide:battery-warning",
      text: ui.value.bannerInternalDrop,
      classes: "bg-sky-950/85 text-sky-200 border-sky-500/40",
    };
  }
  return {
    icon: "lucide:zap",
    text: ui.value.bannerNormal,
    classes: "bg-slate-900/80 text-amber-200 border-amber-400/30",
  };
});

// Preset & Control Actions
const applyPreset = (mode: CircuitMode) => {
  circuitMode.value = mode;
  switches.main = true;

  if (mode === "series") {
    emfV.value = 12.0;
    internalR.value = 0.5;
    r1.value = 4.0;
    r2.value = 8.0;
    r3.value = 12.0;
    switches.bypass = false;
    probeRedNode.value = "pos";
    probeBlackNode.value = "n2";
  } else if (mode === "parallel") {
    emfV.value = 12.0;
    internalR.value = 0.0;
    r1.value = 6.0;
    r2.value = 12.0;
    r3.value = 24.0;
    switches.s1 = true;
    switches.s2 = true;
    switches.s3 = false;
    probeRedNode.value = "top";
    probeBlackNode.value = "bot";
  } else if (mode === "mixed") {
    emfV.value = 12.0;
    internalR.value = 0.5;
    r1.value = 6.0;
    r2.value = 12.0;
    r3.value = 12.0;
    switches.s2 = true;
    switches.s3 = false;
    probeRedNode.value = "split";
    probeBlackNode.value = "bot";
  } else if (mode === "internal") {
    emfV.value = 12.0;
    internalR.value = 2.0;
    r1.value = 6.0;
    r2.value = 6.0;
    r3.value = 6.0;
    switches.s1 = true;
    switches.s2 = false;
    switches.s3 = false;
    probeRedNode.value = "pos";
    probeBlackNode.value = "gnd";
  } else if (mode === "wheatstone") {
    emfV.value = 12.0;
    internalR.value = 0.2;
    r1.value = 6.0;
    r2.value = 12.0;
    r3.value = 8.0;
    r4.value = 16.0;
    switches.bridge = true;
    probeRedNode.value = "nodeA";
    probeBlackNode.value = "nodeB";
  } else if (mode === "short") {
    emfV.value = 12.0;
    internalR.value = 0.5;
    r1.value = 8.0;
    r2.value = 8.0;
    switches.short = false;
    probeRedNode.value = "pos";
    probeBlackNode.value = "gnd";
  }

  viHistory.value = [];
  rebuildThreeCircuit();
  solveCircuit();
  recordOperatingPoint();
  rebuildChart();
};

const balanceWheatstone = () => {
  // Adjust R4 so R1 * R4 = R2 * R3
  const target = (r2.value * r3.value) / Math.max(0.5, r1.value);
  r4.value = Math.min(30, Math.max(1, Math.round(target * 2) / 2));
  if (Math.abs(r1.value * r4.value - r2.value * r3.value) > 0.1) {
    // Adjust R3 slightly if exact half-step wasn't possible
    r3.value = Math.min(30, Math.max(1, Math.round(((r1.value * r4.value) / r2.value) * 2) / 2));
  }
};

const toggleSwitch = (key: SwitchKey) => {
  switches[key] = !switches[key];
  solveCircuit();
  recordOperatingPoint();
  updateChart();
};

const togglePause = () => {
  isPaused.value = !isPaused.value;
  if (isPaused.value) updateChart();
};

const recordOperatingPoint = () => {
  const pt = {
    x: Number(circuitState.totalCurrent.toFixed(3)),
    y: Number(circuitState.terminalVoltage.toFixed(3)),
  };
  const last = viHistory.value[viHistory.value.length - 1];
  if (!last || Math.hypot(last.x - pt.x, last.y - pt.y) > 0.02) {
    viHistory.value.push(pt);
    if (viHistory.value.length > 40) viHistory.value.shift();
  }
};

// Cannon-es Physics World (Analog Meter Needles & Lab Equipment Bodies)
let world: CANNON.World | null = null;
let ammeterNeedleBody: CANNON.Body | null = null;
let voltmeterNeedleBody: CANNON.Body | null = null;
const physicsLabBodies: CANNON.Body[] = [];

const initPhysics = () => {
  world = new CANNON.World();
  world.gravity.set(0, -9.82, 0);
  world.broadphase = new CANNON.SAPBroadphase(world);

  // Static floor plane
  const floorBody = new CANNON.Body({ mass: 0 });
  floorBody.addShape(new CANNON.Plane());
  floorBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  floorBody.position.set(0, -1.05, 0);
  world.addBody(floorBody);

  // Static circuit breadboard body
  const boardBody = new CANNON.Body({ mass: 0 });
  boardBody.addShape(new CANNON.Box(new CANNON.Vec3(3.75, 0.12, 2.25)));
  boardBody.position.set(-0.15, -0.02, 0);
  world.addBody(boardBody);

  // Analog Ammeter Needle Body (rotates about Y on the meter dial)
  ammeterNeedleBody = new CANNON.Body({
    mass: 0.08,
    angularDamping: 0.88,
  });
  ammeterNeedleBody.addShape(new CANNON.Box(new CANNON.Vec3(0.015, 0.01, 0.16)));
  ammeterNeedleBody.position.set(-1.95, 0.25, -2.02);
  world.addBody(ammeterNeedleBody);

  // Analog Voltmeter Needle Body
  voltmeterNeedleBody = new CANNON.Body({
    mass: 0.08,
    angularDamping: 0.88,
  });
  voltmeterNeedleBody.addShape(new CANNON.Box(new CANNON.Vec3(0.015, 0.01, 0.16)));
  voltmeterNeedleBody.position.set(-0.75, 0.25, -2.02);
  world.addBody(voltmeterNeedleBody);
};

const stepNeedlePhysics = (body: CANNON.Body | null, targetAngleRad: number) => {
  if (!body) return;
  const euler = new CANNON.Vec3();
  body.quaternion.toEuler(euler);
  const currentAngle = euler.y;
  const error = targetAngleRad - currentAngle;
  // Restoring & electromagnetic torque tau = k * (target - theta) - c * omega
  const torqueY = 38.0 * error - 5.2 * body.angularVelocity.y;
  body.torque.set(0, torqueY, 0);
};

// Three.js Scene & Circuit Objects
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let animationFrameId = 0;

const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

const loadedModels: NormalizedPolyforkModel[] = [];

// Dynamic Circuit Scene Groups
let circuitGroup: THREE.Group | null = null;
let metersGroup: THREE.Group | null = null;
let probesGroup: THREE.Group | null = null;

interface BulbVisual {
  resistorId: string;
  filamentMat: THREE.MeshStandardMaterial;
  haloMesh: THREE.Mesh;
  haloMat: THREE.MeshBasicMaterial;
  pointLight: THREE.PointLight;
  labelSprite?: THREE.Sprite;
  labelCanvas?: HTMLCanvasElement;
  labelTexture?: THREE.CanvasTexture;
}

interface SwitchVisual {
  key: SwitchKey;
  bladePivot: THREE.Group;
  hitMesh: THREE.Mesh;
  currentAngle: number;
}

interface WireParticles {
  edgeId: string;
  isShortWire?: boolean;
  wireMat: THREE.MeshStandardMaterial;
  points: THREE.Vector3[];
  lengths: number[];
  totalLen: number;
  phases: number[];
  instanced: THREE.InstancedMesh;
}

interface PotentialBarVisual {
  nodeId: string;
  barMesh: THREE.Mesh;
  barMat: THREE.MeshStandardMaterial;
  capMesh: THREE.Mesh;
  labelSprite?: THREE.Sprite;
  labelCanvas?: HTMLCanvasElement;
  labelTexture?: THREE.CanvasTexture;
}

const bulbVisuals = new Map<string, BulbVisual>();
const switchVisuals: SwitchVisual[] = [];
const wireParticlesList: WireParticles[] = [];
const potentialBars: PotentialBarVisual[] = [];
const nodePostPositions = new Map<string, THREE.Vector3>();

let ammeterNeedleMesh: THREE.Group | null = null;
let voltmeterNeedleMesh: THREE.Group | null = null;
let ammeterReadoutCanvas: HTMLCanvasElement | null = null;
let ammeterReadoutTex: THREE.CanvasTexture | null = null;
let voltmeterReadoutCanvas: HTMLCanvasElement | null = null;
let voltmeterReadoutTex: THREE.CanvasTexture | null = null;

let redProbeTip: THREE.Group | null = null;
let blackProbeTip: THREE.Group | null = null;
let redLeadTube: THREE.Mesh | null = null;
let blackLeadTube: THREE.Mesh | null = null;

let batteryInternalBlock: THREE.Mesh | null = null;
let batteryLabelSprite: THREE.Sprite | null = null;
let batteryLabelCanvas: HTMLCanvasElement | null = null;
let batteryLabelTex: THREE.CanvasTexture | null = null;

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

const clampSidebarWidth = (w: number) => {
  if (!import.meta.client) return w;
  const maxAllowed = Math.min(MAX_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH);
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(maxAllowed, w));
};

const resetCameraView = () => {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.1, 1.2 / Math.max(0.45, aspect)) : 1;
  const baseZ = 6.2;
  camera.position.set(
    0.1,
    5.6 * (aspect < 1 ? 1.15 : 1),
    Math.min(controls.maxDistance * 0.9, baseZ * aspectScale),
  );
  controls.target.set(-0.1, 0.15, -0.05);
  controls.update();
};

const initThree = () => {
  if (!canvasContainer.value || !canvasRef.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07101f);
  scene.fog = new THREE.Fog(0x07101f, 16, 38);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 80);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 3.2;
  controls.maxDistance = 16;
  controls.maxPolarAngle = Math.PI * 0.47;
  resetCameraView();

  // Lighting
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.3);
  keyLight.position.set(4.5, 9, 5.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 25;
  keyLight.shadow.camera.left = -6;
  keyLight.shadow.camera.right = 6;
  keyLight.shadow.camera.top = 6;
  keyLight.shadow.camera.bottom = -6;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.4);
  fillLight.position.set(-5, 4, -5);
  scene.add(fillLight);

  // Lab Floor & Grid
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({ color: 0x0b1324, roughness: 0.9, metalness: 0.08 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.05;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(28, 28, 0x334155, 0x1e293b);
  grid.position.y = -1.04;
  scene.add(grid);

  // Circuit Breadboard Base
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(7.5, 0.24, 4.5),
    new THREE.MeshStandardMaterial({
      color: 0x112233,
      roughness: 0.55,
      metalness: 0.25,
    }),
  );
  board.position.set(-0.15, -0.02, 0);
  board.receiveShadow = true;
  board.castShadow = true;
  scene.add(board);

  // Board Brass Trim Frame
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.7,
  });
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(7.66, 0.28, 0.1), frameMat);
  topTrim.position.set(-0.15, -0.02, -2.26);
  scene.add(topTrim);
  const botTrim = new THREE.Mesh(new THREE.BoxGeometry(7.66, 0.28, 0.1), frameMat);
  botTrim.position.set(-0.15, -0.02, 2.26);
  scene.add(botTrim);

  // Table Pedestal Legs under the board
  const legGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.95, 16);
  for (const [lx, lz] of [
    [-3.4, -1.8],
    [3.1, -1.8],
    [-3.4, 1.8],
    [3.1, 1.8],
  ] as [number, number][]) {
    const leg = new THREE.Mesh(legGeo, frameMat);
    leg.position.set(lx, -0.58, lz);
    leg.castShadow = true;
    scene.add(leg);
  }

  buildBatteryModule();
  buildMetersAndProbes();

  circuitGroup = new THREE.Group();
  scene.add(circuitGroup);
};

// Helper: Canvas Sprite Labels
function createCanvasLabel(
  width: number,
  height: number,
  scaleX: number,
  scaleY: number,
): { sprite: THREE.Sprite; canvas: HTMLCanvasElement; texture: THREE.CanvasTexture } {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleY, 1);
  return { sprite, canvas, texture };
}

function drawPillText(
  canvas: HTMLCanvasElement,
  texture: THREE.CanvasTexture,
  line1: string,
  line2: string,
  accentColor: string,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.beginPath();
  ctx.roundRect(4, 4, w - 8, h - 8, 16);
  ctx.fill();

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 28px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(line1, w / 2, h * 0.42);

  ctx.fillStyle = accentColor;
  ctx.font = "bold 24px ui-monospace, monospace";
  ctx.fillText(line2, w / 2, h * 0.78);

  texture.needsUpdate = true;
}

const buildBatteryModule = () => {
  if (!scene) return;
  const batGroup = new THREE.Group();
  batGroup.position.set(-2.75, BOARD_TOP_Y, 0);

  // Main Battery Housing
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.68, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 }),
  );
  body.position.y = 0.34;
  body.castShadow = true;
  body.receiveShadow = true;
  batGroup.add(body);

  // Copper/Amber Positive Cap
  const posCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.94, 0.14, 0.75),
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x92400e,
      emissiveIntensity: 0.25,
      roughness: 0.35,
    }),
  );
  posCap.position.set(0, 0.64, -0.72);
  batGroup.add(posCap);

  // Internal Resistance Ceramic Block Indicator
  batteryInternalBlock = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.22, 0.45),
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      emissive: 0xef4444,
      emissiveIntensity: 0,
      roughness: 0.5,
    }),
  );
  batteryInternalBlock.position.set(0, 0.74, -0.35);
  batGroup.add(batteryInternalBlock);

  // + and - Terminal Posts
  const plusPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 }),
  );
  plusPost.position.set(0, 0.11, -1.25);
  batGroup.add(plusPost);

  const minusPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.3 }),
  );
  minusPost.position.set(0, 0.11, 1.25);
  batGroup.add(minusPost);

  const lbl = createCanvasLabel(300, 96, 1.35, 0.44);
  batteryLabelSprite = lbl.sprite;
  batteryLabelCanvas = lbl.canvas;
  batteryLabelTex = lbl.texture;
  batteryLabelSprite.position.set(0, 1.22, 0);
  batGroup.add(batteryLabelSprite);

  scene.add(batGroup);
};

const createAnalogMeter = (
  pos: THREE.Vector3,
  accentHex: number,
  tagText: string,
): {
  group: THREE.Group;
  needlePivot: THREE.Group;
  readoutCanvas: HTMLCanvasElement;
  readoutTex: THREE.CanvasTexture;
} => {
  const group = new THREE.Group();
  group.position.copy(pos);

  // Slanted meter housing
  const caseMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.55, 0.62),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.35 }),
  );
  caseMesh.position.y = 0.275;
  caseMesh.castShadow = true;
  group.add(caseMesh);

  // Top face dial plate
  const faceMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.04, 0.5),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }),
  );
  faceMesh.position.y = 0.56;
  group.add(faceMesh);

  // Scale arc
  const arcGeo = new THREE.RingGeometry(0.16, 0.185, 24, 1, Math.PI * 0.18, Math.PI * 0.64);
  const arcMesh = new THREE.Mesh(
    arcGeo,
    new THREE.MeshBasicMaterial({ color: accentHex, side: THREE.DoubleSide }),
  );
  arcMesh.rotation.x = -Math.PI / 2;
  arcMesh.position.set(0, 0.585, 0.06);
  group.add(arcMesh);

  // Needle pivot
  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, 0.59, 0.12);
  const needle = new THREE.Mesh(
    new THREE.BoxGeometry(0.018, 0.012, 0.22),
    new THREE.MeshBasicMaterial({ color: 0xef4444 }),
  );
  needle.position.z = -0.09;
  needlePivot.add(needle);
  group.add(needlePivot);

  // Floating digital badge above meter
  const lbl = createCanvasLabel(260, 88, 1.1, 0.37);
  lbl.sprite.position.set(0, 0.95, 0);
  group.add(lbl.sprite);
  drawPillText(lbl.canvas, lbl.texture, tagText, "0.00", `#${accentHex.toString(16).padStart(6, "0")}`);

  return {
    group,
    needlePivot,
    readoutCanvas: lbl.canvas,
    readoutTex: lbl.texture,
  };
};

const buildMetersAndProbes = () => {
  if (!scene) return;
  metersGroup = new THREE.Group();

  const ammeter = createAnalogMeter(new THREE.Vector3(-1.95, BOARD_TOP_Y, -1.96), 0xf59e0b, "AMMETER");
  ammeterNeedleMesh = ammeter.needlePivot;
  ammeterReadoutCanvas = ammeter.readoutCanvas;
  ammeterReadoutTex = ammeter.readoutTex;
  metersGroup.add(ammeter.group);

  const voltmeter = createAnalogMeter(new THREE.Vector3(-0.75, BOARD_TOP_Y, -1.96), 0x38bdf8, "VOLTMETER");
  voltmeterNeedleMesh = voltmeter.needlePivot;
  voltmeterReadoutCanvas = voltmeter.readoutCanvas;
  voltmeterReadoutTex = voltmeter.readoutTex;
  metersGroup.add(voltmeter.group);

  // Voltmeter probe tips & flexible lead cables
  probesGroup = new THREE.Group();
  const makeProbeTip = (colorHex: number) => {
    const g = new THREE.Group();
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.36, 12),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35 }),
    );
    handle.position.y = 0.28;
    handle.castShadow = true;
    g.add(handle);

    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.024, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }),
    );
    tip.rotation.x = Math.PI;
    tip.position.y = 0.07;
    g.add(tip);
    return g;
  };

  redProbeTip = makeProbeTip(0xef4444);
  blackProbeTip = makeProbeTip(0x38bdf8);
  probesGroup.add(redProbeTip);
  probesGroup.add(blackProbeTip);

  redLeadTube = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.55 }),
  );
  blackLeadTube = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.55 }),
  );
  probesGroup.add(redLeadTube);
  probesGroup.add(blackLeadTube);

  metersGroup.add(probesGroup);
  scene.add(metersGroup);
};

// Clear & Rebuild 3D Circuit Topology
function disposeGroupChildren(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0]!;
    group.remove(child);
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m?.dispose());
      } else if (obj instanceof THREE.Sprite) {
        obj.material?.map?.dispose();
        obj.material?.dispose();
      }
    });
  }
}

const rebuildThreeCircuit = () => {
  if (!circuitGroup) return;
  disposeGroupChildren(circuitGroup);
  bulbVisuals.clear();
  switchVisuals.length = 0;
  wireParticlesList.length = 0;
  potentialBars.length = 0;
  nodePostPositions.clear();

  const topo = currentTopology.value;

  // 1. Node Terminal Posts & Potential Bars
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    metalness: 0.75,
    roughness: 0.25,
  });

  for (const node of topo.nodes) {
    if (node.id === "emf") continue;
    const postPos = new THREE.Vector3(node.x, BOARD_TOP_Y, node.z);
    nodePostPositions.set(node.id, postPos);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.14, 16), brassMat);
    post.position.set(node.x, BOARD_TOP_Y + 0.07, node.z);
    post.castShadow = true;
    circuitGroup.add(post);

    if (node.showBar) {
      const barMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.72,
        roughness: 0.2,
      });
      const barMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.0, 14), barMat);
      barMesh.position.set(node.x, BOARD_TOP_Y + 0.5, node.z);
      circuitGroup.add(barMesh);

      const capMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
      );
      capMesh.position.set(node.x, BOARD_TOP_Y + 1.0, node.z);
      circuitGroup.add(capMesh);

      const lbl = createCanvasLabel(180, 68, 0.68, 0.26);
      lbl.sprite.position.set(node.x, BOARD_TOP_Y + 1.28, node.z);
      circuitGroup.add(lbl.sprite);

      potentialBars.push({
        nodeId: node.id,
        barMesh,
        barMat,
        capMesh,
        labelSprite: lbl.sprite,
        labelCanvas: lbl.canvas,
        labelTexture: lbl.texture,
      });
    }
  }

  // 2. Wires, Charge Particles, Light Bulbs & Knife Switches
  const particleGeo = new THREE.SphereGeometry(0.042, 10, 10);

  for (const edge of topo.edges) {
    if (edge.kind === "internal") continue;

    // Build wire path segments
    const pts = edge.path.map(([px, pz]) => new THREE.Vector3(px, BOARD_TOP_Y + 0.05, pz));
    const wireMat = new THREE.MeshStandardMaterial({
      color: edge.isShortWire ? 0xf97316 : 0xb45309,
      metalness: 0.65,
      roughness: 0.35,
      emissive: 0x000000,
    });

    const lengths: number[] = [];
    let totalLen = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]!;
      const b = pts[i + 1]!;
      const segLen = a.distanceTo(b);
      lengths.push(segLen);
      totalLen += segLen;

      if (segLen > 0.01) {
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(0.028, 0.028, segLen, 10),
          wireMat,
        );
        const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
        cyl.position.copy(mid);
        cyl.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3().subVectors(b, a).normalize(),
        );
        cyl.castShadow = true;
        circuitGroup.add(cyl);
      }
    }

    // Charge carrier instanced spheres along wire
    const count = Math.max(4, Math.min(22, Math.round(totalLen * 3.8)));
    const partMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const inst = new THREE.InstancedMesh(particleGeo, partMat, count);
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    circuitGroup.add(inst);

    const phases = Array.from({ length: count }, (_, idx) => idx / count);
    wireParticlesList.push({
      edgeId: edge.id,
      isShortWire: edge.isShortWire,
      wireMat,
      points: pts,
      lengths,
      totalLen,
      phases,
      instanced: inst,
    });

    // Bulb / Resistor assembly
    if (edge.kind === "resistor" && edge.componentPos && edge.resistorId) {
      const [cx, cz] = edge.componentPos;
      const bulbGroup = new THREE.Group();
      bulbGroup.position.set(cx, BOARD_TOP_Y, cz);

      // Ceramic Socket Base
      const socket = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.28, 0.16, 20),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.3 }),
      );
      socket.position.y = 0.08;
      socket.castShadow = true;
      bulbGroup.add(socket);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.17, 0.12, 16),
        brassMat,
      );
      collar.position.y = 0.2;
      bulbGroup.add(collar);

      // Glowing Filament Coil
      const filamentMat = new THREE.MeshStandardMaterial({
        color: 0x92400e,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.1,
        roughness: 0.3,
      });
      const filament = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 8, 18), filamentMat);
      filament.position.y = 0.42;
      bulbGroup.add(filament);

      // Translucent Glass Bulb Dome
      const glass = new THREE.Mesh(
        new THREE.SphereGeometry(0.23, 24, 20),
        new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          transparent: true,
          opacity: 0.28,
          roughness: 0.08,
          metalness: 0.05,
        }),
      );
      glass.position.y = 0.44;
      bulbGroup.add(glass);

      // Soft Emissive Halo
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const haloMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 16), haloMat);
      haloMesh.position.y = 0.44;
      bulbGroup.add(haloMesh);

      const pointLight = new THREE.PointLight(0xfde047, 0, 2.4, 2);
      pointLight.position.y = 0.46;
      bulbGroup.add(pointLight);

      const lbl = createCanvasLabel(260, 88, 1.05, 0.36);
      lbl.sprite.position.set(0, 0.92, 0);
      bulbGroup.add(lbl.sprite);

      circuitGroup.add(bulbGroup);
      bulbVisuals.set(edge.resistorId, {
        resistorId: edge.resistorId,
        filamentMat,
        haloMesh,
        haloMat,
        pointLight,
        labelSprite: lbl.sprite,
        labelCanvas: lbl.canvas,
        labelTexture: lbl.texture,
      });
    }

    // 3D Knife Switch Assembly
    if (edge.kind === "switch" && edge.switchPos && edge.switchKey) {
      const [sx, sz] = edge.switchPos;
      const swGroup = new THREE.Group();
      swGroup.position.set(sx, BOARD_TOP_Y, sz);
      swGroup.rotation.y = edge.switchRotY ?? 0;

      // Insulator pad
      const pad = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.06, 0.3),
        new THREE.MeshStandardMaterial({
          color: edge.isShortWire ? 0x7f1d1d : 0x1e293b,
          roughness: 0.5,
        }),
      );
      pad.position.y = 0.03;
      swGroup.add(pad);

      // Left hinge jaw & right catch jaw
      const jawGeo = new THREE.BoxGeometry(0.08, 0.14, 0.08);
      const jawL = new THREE.Mesh(jawGeo, brassMat);
      jawL.position.set(-0.2, 0.11, 0);
      swGroup.add(jawL);

      const jawR = new THREE.Mesh(jawGeo, brassMat);
      jawR.position.set(0.2, 0.11, 0);
      swGroup.add(jawR);

      // Hinged copper blade
      const bladePivot = new THREE.Group();
      bladePivot.position.set(-0.2, 0.14, 0);
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.035, 0.045),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.2 }),
      );
      blade.position.x = 0.21;
      bladePivot.add(blade);

      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.16, 10),
        new THREE.MeshStandardMaterial({
          color: edge.isShortWire ? 0xef4444 : 0x10b981,
          roughness: 0.4,
        }),
      );
      handle.rotation.z = Math.PI / 2;
      handle.position.x = 0.44;
      bladePivot.add(handle);
      swGroup.add(bladePivot);

      // Invisible generous hit-box for easy clicking in 3D
      const hitMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.7, 0.45, 0.45),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitMesh.position.y = 0.22;
      hitMesh.userData = { switchKey: edge.switchKey };
      swGroup.add(hitMesh);

      const initAngle = switches[edge.switchKey] ? 0 : 0.92;
      bladePivot.rotation.z = initAngle;

      circuitGroup.add(swGroup);
      switchVisuals.push({
        key: edge.switchKey,
        bladePivot,
        hitMesh,
        currentAngle: initAngle,
      });
    }
  }

  // Ensure probe nodes exist in current topology
  const validIds = new Set(currentNodesList.value.map((n) => n.id));
  if (!validIds.has(probeRedNode.value)) probeRedNode.value = "pos";
  if (!validIds.has(probeBlackNode.value)) probeBlackNode.value = "gnd";
};

// Update 3D Visuals Every Frame
const tempVec = new THREE.Vector3();
const tempMat4 = new THREE.Matrix4();

function samplePathPoint(
  points: THREE.Vector3[],
  lengths: number[],
  totalLen: number,
  tFrac: number,
  out: THREE.Vector3,
) {
  let target = THREE.MathUtils.clamp(tFrac, 0, 1) * totalLen;
  for (let i = 0; i < lengths.length; i++) {
    const seg = lengths[i]!;
    if (target <= seg || i === lengths.length - 1) {
      const u = seg > 1e-6 ? target / seg : 0;
      out.lerpVectors(points[i]!, points[i + 1]!, u);
      return;
    }
    target -= seg;
  }
}

const updateProbeCable = (
  tubeMesh: THREE.Mesh | null,
  start: THREE.Vector3,
  end: THREE.Vector3,
) => {
  if (!tubeMesh) return;
  const mid1 = new THREE.Vector3().lerpVectors(start, end, 0.35);
  mid1.y += 0.68;
  const mid2 = new THREE.Vector3().lerpVectors(start, end, 0.72);
  mid2.y += 0.58;
  const curve = new THREE.CatmullRomCurve3([start, mid1, mid2, end]);
  const newGeo = new THREE.TubeGeometry(curve, 18, 0.016, 6, false);
  tubeMesh.geometry.dispose();
  tubeMesh.geometry = newGeo;
};

const updateThreeVisuals = (dt: number) => {
  // 1. Knife Switches smooth animation
  for (const sw of switchVisuals) {
    const target = switches[sw.key] ? 0 : 0.92;
    sw.currentAngle += (target - sw.currentAngle) * Math.min(1, dt * 14);
    sw.bladePivot.rotation.z = sw.currentAngle;
  }

  // 2. Wire Current Carrier Particles & Short-Circuit Glow
  const isElectron = currentFlowMode.value === "electron";
  const carrierColor = isElectron ? 0x38bdf8 : 0xfbbf24;

  for (const wp of wireParticlesList) {
    const iVal = circuitState.edgeCurrents[wp.edgeId] ?? 0;
    const iMag = Math.abs(iVal);
    const active = iMag > 1e-4;

    if (wp.isShortWire) {
      const hot = circuitState.isShorted && active;
      wp.wireMat.emissive.setHex(hot ? 0xef4444 : 0x000000);
      wp.wireMat.emissiveIntensity = hot ? 1.15 : 0;
    }

    wp.instanced.visible = active;
    const mat = wp.instanced.material as THREE.MeshBasicMaterial;
    mat.color.setHex(wp.isShortWire && circuitState.isShorted ? 0xfb7185 : carrierColor);

    if (active && !isPaused.value) {
      // Speed proportional to current, gently compressed for extreme short-circuit currents
      const speed = Math.min(3.4, 0.25 + Math.sqrt(iMag) * 0.52);
      const dir = (iVal >= 0 ? 1 : -1) * (isElectron ? -1 : 1);
      const deltaPhase = (dir * speed * dt) / Math.max(0.5, wp.totalLen);
      for (let k = 0; k < wp.phases.length; k++) {
        let p = (wp.phases[k]! + deltaPhase) % 1;
        if (p < 0) p += 1;
        wp.phases[k] = p;
      }
    }

    if (active) {
      const scale = Math.min(1.35, 0.72 + Math.min(iMag, 5) * 0.1);
      for (let k = 0; k < wp.phases.length; k++) {
        samplePathPoint(wp.points, wp.lengths, wp.totalLen, wp.phases[k]!, tempVec);
        tempMat4.makeScale(scale, scale, scale);
        tempMat4.setPosition(tempVec);
        wp.instanced.setMatrixAt(k, tempMat4);
      }
      wp.instanced.instanceMatrix.needsUpdate = true;
    }
  }

  // 3. Incandescent Bulb Filament Brightness & Labels
  for (const res of circuitState.resistors) {
    const bv = bulbVisuals.get(res.id);
    if (!bv) continue;
    // Normalize glow across typical 0-30W range
    const glow = Math.min(1.25, Math.sqrt(res.p / 18));
    bv.filamentMat.emissiveIntensity = 0.08 + glow * 2.8;
    bv.filamentMat.color.setHSL(0.11, 0.85, 0.25 + Math.min(0.65, glow * 0.55));
    bv.haloMat.opacity = Math.min(0.58, glow * 0.45);
    bv.haloMesh.scale.setScalar(0.8 + glow * 0.55);
    bv.pointLight.intensity = glow * 2.6;

    if (bv.labelSprite && bv.labelCanvas && bv.labelTexture) {
      bv.labelSprite.visible = showLabels.value;
      if (showLabels.value) {
        drawPillText(
          bv.labelCanvas,
          bv.labelTexture,
          `${res.label} (${res.r.toFixed(1)} Ω)`,
          `${res.p.toFixed(1)} W · ${res.i.toFixed(2)} A`,
          glow > 0.1 ? "#fbbf24" : "#64748b",
        );
      }
    }
  }

  // 4. Node Potential Elevation Bars
  for (const pb of potentialBars) {
    pb.barMesh.visible = showPotentialBars.value;
    pb.capMesh.visible = showPotentialBars.value;
    if (pb.labelSprite) {
      pb.labelSprite.visible = showPotentialBars.value && showLabels.value;
    }
    if (showPotentialBars.value) {
      const vNode = circuitState.nodeVoltages[pb.nodeId] ?? 0;
      const frac = THREE.MathUtils.clamp(vNode / Math.max(0.5, emfV.value), 0, 1);
      const height = 0.08 + frac * 1.15;
      pb.barMesh.scale.set(1, height, 1);
      pb.barMesh.position.y = BOARD_TOP_Y + height * 0.5;
      pb.capMesh.position.y = BOARD_TOP_Y + height;
      // Color map: 0V (blue 0.58) -> mid (emerald 0.38) -> high V (amber/rose 0.04)
      const hue = 0.58 - frac * 0.54;
      pb.barMat.color.setHSL(hue, 0.85, 0.55);
      pb.barMat.emissive.setHSL(hue, 0.85, 0.4);
      if (pb.labelSprite && pb.labelCanvas && pb.labelTexture) {
        pb.labelSprite.position.y = BOARD_TOP_Y + height + 0.24;
        drawPillText(
          pb.labelCanvas,
          pb.labelTexture,
          pb.nodeId.toUpperCase(),
          `${vNode.toFixed(2)} V`,
          frac > 0.5 ? "#fb7185" : "#38bdf8",
        );
      }
    }
  }

  // 5. Battery Label & Internal Resistance Heat Glow
  if (batteryInternalBlock) {
    const mat = batteryInternalBlock.material as THREE.MeshStandardMaterial;
    const heat = Math.min(1.5, circuitState.internalPower / 25);
    mat.emissiveIntensity = heat;
  }
  if (batteryLabelSprite && batteryLabelCanvas && batteryLabelTex) {
    batteryLabelSprite.visible = showLabels.value;
    if (showLabels.value) {
      drawPillText(
        batteryLabelCanvas,
        batteryLabelTex,
        `ε = ${emfV.value.toFixed(1)} V  |  r = ${internalR.value.toFixed(1)} Ω`,
        `V_term = ${circuitState.terminalVoltage.toFixed(2)} V`,
        circuitState.isShorted ? "#fb7185" : "#fbbf24",
      );
    }
  }

  // 6. Meters & Voltmeter Probes (sync needles to cannon-es bodies)
  if (metersGroup) metersGroup.visible = showMeters.value;
  if (showMeters.value) {
    if (ammeterNeedleMesh && ammeterNeedleBody) {
      const euler = new CANNON.Vec3();
      ammeterNeedleBody.quaternion.toEuler(euler);
      ammeterNeedleMesh.rotation.y = euler.y;
    }
    if (voltmeterNeedleMesh && voltmeterNeedleBody) {
      const euler = new CANNON.Vec3();
      voltmeterNeedleBody.quaternion.toEuler(euler);
      voltmeterNeedleMesh.rotation.y = euler.y;
    }
    if (ammeterReadoutCanvas && ammeterReadoutTex) {
      drawPillText(
        ammeterReadoutCanvas,
        ammeterReadoutTex,
        isZh.value ? "安培計 I" : "AMMETER",
        `${circuitState.totalCurrent.toFixed(2)} A`,
        "#f59e0b",
      );
    }
    if (voltmeterReadoutCanvas && voltmeterReadoutTex) {
      drawPillText(
        voltmeterReadoutCanvas,
        voltmeterReadoutTex,
        isZh.value ? "伏特計 ΔV" : "VOLTMETER",
        `${circuitState.probeVoltage.toFixed(2)} V`,
        "#38bdf8",
      );
    }

    const rPost = nodePostPositions.get(probeRedNode.value) ?? new THREE.Vector3(-2.75, BOARD_TOP_Y, -1.25);
    const bPost = nodePostPositions.get(probeBlackNode.value) ?? new THREE.Vector3(-2.75, BOARD_TOP_Y, 1.25);
    if (redProbeTip) {
      redProbeTip.position.set(rPost.x + 0.08, BOARD_TOP_Y + 0.14, rPost.z + 0.05);
      updateProbeCable(
        redLeadTube,
        new THREE.Vector3(-0.62, BOARD_TOP_Y + 0.42, -1.66),
        new THREE.Vector3(rPost.x + 0.08, BOARD_TOP_Y + 0.56, rPost.z + 0.05),
      );
    }
    if (blackProbeTip) {
      blackProbeTip.position.set(bPost.x - 0.08, BOARD_TOP_Y + 0.14, bPost.z + 0.05);
      updateProbeCable(
        blackLeadTube,
        new THREE.Vector3(-0.88, BOARD_TOP_Y + 0.42, -1.66),
        new THREE.Vector3(bPost.x - 0.08, BOARD_TOP_Y + 0.56, bPost.z + 0.05),
      );
    }
  }
};

// 3D Knife Switch Pointer Interaction
const updatePointerNDC = (e: PointerEvent) => {
  if (!canvasRef.value) return;
  const rect = canvasRef.value.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
};

const onCanvasPointerMove = (e: PointerEvent) => {
  if (!camera || switchVisuals.length === 0) return;
  updatePointerNDC(e);
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(
    switchVisuals.map((s) => s.hitMesh),
    false,
  );
  isHoveringInteractive.value = hits.length > 0;
};

const onCanvasPointerDown = (e: PointerEvent) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
};

const onCanvasPointerUp = (e: PointerEvent) => {
  const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (moved > 6 || !camera) return;
  updatePointerNDC(e);
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(
    switchVisuals.map((s) => s.hitMesh),
    false,
  );
  const first = hits[0];
  if (first && first.object.userData?.switchKey) {
    toggleSwitch(first.object.userData.switchKey as SwitchKey);
  }
};

// Polyfork 3D Lab Environment Assets
const loadPolyforkAssets = async () => {
  if (!scene) return;
  isLoadingAssets.value = true;
  let anyFallback = false;

  try {
    const jobs = [
      {
        url: "/models/polyfork/oscilloscope-bench-station.glb",
        targetHeight: 1.5,
        pos: new THREE.Vector3(-4.6, -1.05, -2.5),
        rotY: 0.48,
        fallbackSize: [1.5, 1.4, 0.9] as [number, number, number],
      },
      {
        url: "/models/polyfork/teaching-board.glb",
        targetHeight: 2.3,
        pos: new THREE.Vector3(0.0, -1.05, -3.9),
        rotY: 0.0,
        fallbackSize: [2.4, 2.2, 0.3] as [number, number, number],
      },
      {
        url: "/models/polyfork/lab-bench.glb",
        targetHeight: 1.0,
        pos: new THREE.Vector3(4.8, -1.05, -2.7),
        rotY: -0.4,
        fallbackSize: [1.8, 1.0, 0.9] as [number, number, number],
      },
      {
        url: "/models/polyfork/globe-lamp.glb",
        targetHeight: 1.65,
        pos: new THREE.Vector3(-4.9, -1.05, 1.6),
        rotY: 0.2,
        fallbackSize: [0.45, 1.6, 0.45] as [number, number, number],
      },
      {
        url: "/models/polyfork/lab-stool.glb",
        targetHeight: 0.72,
        pos: new THREE.Vector3(4.3, -1.05, 1.3),
        rotY: -0.35,
        fallbackSize: [0.5, 0.72, 0.5] as [number, number, number],
      },
    ];

    const results = await Promise.allSettled(
      jobs.map((j) =>
        loadPolyforkModel(j.url, {
          targetHeight: j.targetHeight,
          alignBottomToZero: true,
          rotationY: j.rotY,
        }),
      ),
    );

    results.forEach((res, idx) => {
      const j = jobs[idx];
      if (!j || !scene) return;
      let model: NormalizedPolyforkModel;
      if (res.status === "fulfilled") {
        model = res.value;
      } else {
        anyFallback = true;
        model = createFallbackModel(
          j.fallbackSize[0],
          j.fallbackSize[1],
          j.fallbackSize[2],
          0x334155,
          true,
        );
      }
      model.object.position.copy(j.pos);
      scene.add(model.object);
      loadedModels.push(model);

      if (world) {
        const body = new CANNON.Body({ mass: 0 });
        body.addShape(new CANNON.Box(model.halfExtents));
        body.position.set(j.pos.x, j.pos.y + model.halfExtents.y, j.pos.z);
        world.addBody(body);
        physicsLabBodies.push(body);
      }
    });

    assetFallbackUsed.value = anyFallback;
  } finally {
    isLoadingAssets.value = false;
  }
};

// Data Logging
const logFrame = () => {
  const mapP = new Map(circuitState.resistors.map((r) => [r.id, r.p]));
  const entry: SimLogEntry = {
    t: simTime.value,
    mode: circuitMode.value,
    emfV: emfV.value,
    internalR: internalR.value,
    reqOhm: Number.isFinite(circuitState.reqOhm) ? circuitState.reqOhm : 999999,
    totalI: circuitState.totalCurrent,
    vTerm: circuitState.terminalVoltage,
    pLoad: circuitState.loadPower,
    pInternal: circuitState.internalPower,
    vProbe: circuitState.probeVoltage,
    pR1: mapP.get("R1") ?? 0,
    pR2: mapP.get("R2") ?? 0,
    pR3: mapP.get("R3") ?? 0,
    pExtra: (mapP.get("R4") ?? 0) + (mapP.get("Rg") ?? 0),
  };
  simLogs.value.push(entry);
  if (simLogs.value.length > MAX_LOG_FRAMES) {
    simLogs.value.shift();
  }
};

const clearLogs = () => {
  simLogs.value = [];
};

// Simulation Stepping
let frameCounter = 0;

const stepSimulation = () => {
  simTime.value += FIXED_DT;
  solveCircuit();

  if (world) {
    // Map Ammeter (0..10A -> +0.85..-0.85 rad) & Voltmeter (-24..24V -> +0.85..-0.85 rad)
    const iClamp = Math.min(1, circuitState.totalCurrent / 10);
    const amTarget = 0.85 - iClamp * 1.7;
    const vClamp = THREE.MathUtils.clamp(circuitState.probeVoltage / Math.max(6, emfV.value), -1, 1);
    const vmTarget = -vClamp * 0.85;

    stepNeedlePhysics(ammeterNeedleBody, amTarget);
    stepNeedlePhysics(voltmeterNeedleBody, vmTarget);
    world.step(FIXED_DT);
  }

  frameCounter++;
  if (frameCounter % 6 === 0) {
    logFrame();
  }
  if (frameCounter % 8 === 0) {
    updateChart();
  }
};

const resetSimulation = () => {
  simTime.value = 0;
  frameCounter = 0;
  clearLogs();
  viHistory.value = [];
  solveCircuit();
  recordOperatingPoint();
  logFrame();
  updateThreeVisuals(FIXED_DT);
  updateChart();
};

// Chart.js Setup & Real-time Updates
let chartInstance: Chart | null = null;

const getChartConfig = () => {
  const labels = ui.value;
  if (selectedChartMode.value === "power") {
    const names = circuitState.resistors.map((r) => r.label);
    const values = circuitState.resistors.map((r) => Number(r.p.toFixed(3)));
    names.push(isZh.value ? "內阻 r" : "Internal r");
    values.push(Number(circuitState.internalPower.toFixed(3)));

    const colors = circuitState.resistors.map((_, idx) =>
      ["#f59e0b", "#38bdf8", "#34d399", "#a78bfa", "#f472b6"][idx % 5]!,
    );
    colors.push("#fb7185");

    return {
      type: "bar" as const,
      data: {
        labels: names,
        datasets: [
          {
            label: labels.dsPowerBar,
            data: values,
            backgroundColor: colors,
            borderRadius: 6,
          },
        ],
      },
      xTitle: labels.chartAxisComp,
      yTitle: labels.chartAxisPower,
      xType: "category" as const,
    };
  }

  if (selectedChartMode.value === "viCurve") {
    const maxI =
      internalR.value > 0.05
        ? Math.min(25, emfV.value / internalR.value)
        : Math.max(8, circuitState.totalCurrent * 1.4);
    const linePts = [
      { x: 0, y: emfV.value },
      { x: maxI, y: Math.max(0, emfV.value - maxI * internalR.value) },
    ];
    return {
      type: "line" as const,
      data: {
        datasets: [
          {
            label: labels.dsLoadLine,
            data: linePts,
            borderColor: "rgba(148, 163, 184, 0.75)",
            borderDash: [5, 4],
            borderWidth: 2,
            pointRadius: 0,
            tension: 0,
          },
          {
            label: labels.dsOperatingPt,
            data: [
              ...viHistory.value.slice(0, -1).map((p) => p),
              { x: circuitState.totalCurrent, y: circuitState.terminalVoltage },
            ],
            borderColor: "#f59e0b",
            backgroundColor: "#fbbf24",
            pointRadius: 5,
            showLine: false,
          },
        ],
      },
      xTitle: labels.chartAxisI,
      yTitle: labels.chartAxisV,
      xType: "linear" as const,
    };
  }

  // Time Series
  const slice = simLogs.value.slice(-120);
  return {
    type: "line" as const,
    data: {
      datasets: [
        {
          label: labels.dsTotalI,
          data: slice.map((e) => ({ x: e.t, y: e.totalI })),
          borderColor: "#f59e0b",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.1,
        },
        {
          label: labels.dsTermV,
          data: slice.map((e) => ({ x: e.t, y: e.vTerm })),
          borderColor: "#38bdf8",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.1,
        },
        {
          label: labels.dsTotalP,
          data: slice.map((e) => ({ x: e.t, y: e.pLoad / 10 })),
          borderColor: "#34d399",
          borderWidth: 1.8,
          pointRadius: 0,
          tension: 0.1,
        },
      ],
    },
    xTitle: labels.chartAxisT,
    yTitle: "I (A) / V (V) / P/10",
    xType: "linear" as const,
  };
};

const rebuildChart = () => {
  if (!chartCanvasRef.value) return;
  const ctx = chartCanvasRef.value.getContext("2d");
  if (!ctx) return;

  chartInstance?.destroy();
  const cfg = getChartConfig();

  chartInstance = new Chart(ctx, {
    type: cfg.type,
    data: cfg.data as never,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: {
          display: cfg.type !== "bar",
          labels: { boxWidth: 10, font: { size: 10 } },
        },
      },
      scales: {
        x: {
          type: cfg.xType,
          title: { display: true, text: cfg.xTitle, font: { size: 10 } },
          ticks: { font: { size: 9 } },
        },
        y: {
          min: 0,
          title: { display: true, text: cfg.yTitle, font: { size: 10 } },
          ticks: { font: { size: 9 } },
        },
      },
    },
  });
};

const updateChart = () => {
  if (!chartInstance) {
    rebuildChart();
    return;
  }
  const cfg = getChartConfig();
  chartInstance.data = cfg.data as never;
  const xScale = chartInstance.options.scales?.x as { title?: { text: string } };
  const yScale = chartInstance.options.scales?.y as { title?: { text: string } };
  if (xScale?.title) xScale.title.text = cfg.xTitle;
  if (yScale?.title) yScale.title.text = cfg.yTitle;
  chartInstance.update("none");
};

// CSV Exports
const triggerCSVDownload = (filename: string, csvContent: string) => {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

const exportLogsToCSV = () => {
  const header =
    "t_s,mode,emf_V,internal_r_Ohm,R_eq_Ohm,I_total_A,V_term_V,P_load_W,P_internal_W,V_probe_V,P_R1_W,P_R2_W,P_R3_W,P_extra_W";
  const rows = simLogs.value.map((e) =>
    [
      e.t.toFixed(3),
      e.mode,
      e.emfV.toFixed(2),
      e.internalR.toFixed(2),
      e.reqOhm.toFixed(3),
      e.totalI.toFixed(4),
      e.vTerm.toFixed(4),
      e.pLoad.toFixed(4),
      e.pInternal.toFixed(4),
      e.vProbe.toFixed(4),
      e.pR1.toFixed(4),
      e.pR2.toFixed(4),
      e.pR3.toFixed(4),
      e.pExtra.toFixed(4),
    ].join(","),
  );
  triggerCSVDownload("dc-circuits-simulation.csv", [header, ...rows].join("\n"));
};

const exportChartToCSV = () => {
  if (selectedChartMode.value === "power") {
    const header = "component,R_Ohm,V_V,I_A,P_W";
    const rows = circuitState.resistors.map(
      (r) => `${r.id},${r.r.toFixed(2)},${r.v.toFixed(4)},${r.i.toFixed(4)},${r.p.toFixed(4)}`,
    );
    rows.push(
      `internal_r,${internalR.value.toFixed(2)},${(circuitState.totalCurrent * internalR.value).toFixed(4)},${circuitState.totalCurrent.toFixed(4)},${circuitState.internalPower.toFixed(4)}`,
    );
    triggerCSVDownload("dc-circuits-power-comparison.csv", [header, ...rows].join("\n"));
  } else if (selectedChartMode.value === "viCurve") {
    const header = "I_A,V_term_V,type";
    const maxI = internalR.value > 0.05 ? emfV.value / internalR.value : 10;
    const rows = [
      `0.000,${emfV.value.toFixed(4)},load_line`,
      `${maxI.toFixed(4)},${Math.max(0, emfV.value - maxI * internalR.value).toFixed(4)},load_line`,
      ...viHistory.value.map((p) => `${p.x.toFixed(4)},${p.y.toFixed(4)},measured`),
    ];
    triggerCSVDownload("dc-circuits-vi-curve.csv", [header, ...rows].join("\n"));
  } else {
    const header = "t_s,I_total_A,V_term_V,P_load_W";
    const rows = simLogs.value
      .slice(-120)
      .map((e) => `${e.t.toFixed(3)},${e.totalI.toFixed(4)},${e.vTerm.toFixed(4)},${e.pLoad.toFixed(4)}`);
    triggerCSVDownload("dc-circuits-time-series.csv", [header, ...rows].join("\n"));
  }
};

// Render Loop
let lastTimeMs = 0;

const animate = (nowMs = 0) => {
  animationFrameId = requestAnimationFrame(animate);
  const dt = lastTimeMs ? Math.min(0.05, (nowMs - lastTimeMs) / 1000) : FIXED_DT;
  lastTimeMs = nowMs;

  if (!isPaused.value) {
    stepSimulation();
  }
  updateThreeVisuals(dt);
  if (controls) controls.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
};

// Resize Handlers
const handleWindowResize = () => {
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
  if (
    chartInstance &&
    (window.innerWidth >= DESKTOP_BREAKPOINT || activeMobileTab.value === "chart")
  ) {
    chartInstance.resize();
  }
};

const onResize = (e: MouseEvent) => {
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleWindowResize();
};

const stopResize = () => {
  window.removeEventListener("mousemove", onResize);
  window.removeEventListener("mouseup", stopResize);
};

const startResize = () => {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  window.addEventListener("mousemove", onResize);
  window.addEventListener("mouseup", stopResize);
};

// Reactive Watchers
watch([emfV, internalR, r1, r2, r3, r4, probeRedNode, probeBlackNode], () => {
  solveCircuit();
  recordOperatingPoint();
  updateChart();
});

watch(selectedChartMode, () => {
  rebuildChart();
});

watch(locale, () => {
  if (selectedChartMode.value === "power") {
    rebuildChart();
  } else {
    updateChart();
  }
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

// Lifecycle
onMounted(() => {
  isClient.value = true;
  sidebarWidth.value = clampSidebarWidth(sidebarWidth.value);
  initPhysics();
  initThree();
  applyPreset("series");
  rebuildChart();
  loadPolyforkAssets();
  window.addEventListener("resize", handleWindowResize);
  animate();
});

onBeforeUnmount(() => {
  cancelAnimationFrame(animationFrameId);
  stopResize();
  window.removeEventListener("resize", handleWindowResize);
  if (circuitGroup) disposeGroupChildren(circuitGroup);
  loadedModels.forEach((m) => m.dispose());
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
