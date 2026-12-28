<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D RLC AC Circuit & Phasor Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#07101f]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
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
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[236px]"
        >
          <div
            class="font-bold tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm text-amber-300"
          >
            <Icon name="lucide:audio-waveform" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-amber-300">
            <span>Z / f₀</span>
            <span>{{ circuit.Z.toFixed(1) }} Ω / {{ circuit.f0.toFixed(1) }} Hz</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-rose-300">
            <span>I₀ / I<sub>rms</sub></span>
            <span>{{ (circuit.I0 * 1000).toFixed(0) }} / {{ (circuit.Irms * 1000).toFixed(0) }} mA</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-sky-300">
            <span>φ ({{ ui.phaseShort }})</span>
            <span>{{ circuit.phiDeg.toFixed(1) }}°</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-emerald-300">
              <span>X<sub>L</sub> / X<sub>C</sub></span>
              <span>{{ circuit.XL.toFixed(1) }} Ω / {{ circuit.XC.toFixed(1) }} Ω</span>
            </div>
            <div class="flex justify-between gap-4 text-violet-300">
              <span>cos φ / Q</span>
              <span>{{ circuit.powerFactor.toFixed(3) }} / {{ circuit.Q.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between gap-4 text-yellow-200">
              <span>P<sub>avg</sub></span>
              <span>{{ circuit.Pavg.toFixed(2) }} W</span>
            </div>
          </div>
        </div>

        <!-- Top Right Quick Actions -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[40%] sm:max-w-none"
        >
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showPhasor
                ? 'btn-secondary border-secondary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.togglePhasor"
            @click="showPhasor = !showPhasor"
          >
            <Icon name="lucide:compass" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.layerPhasor }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showTriangle
                ? 'btn-info border-info'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleTriangle"
            @click="showTriangle = !showTriangle"
          >
            <Icon name="lucide:triangle" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.layerTriangle }}</span>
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

      <!-- Bottom Overlay Bar (Regime Badge + Fallback Notice + Legend) -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <div
          class="rounded-xl backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[10px] sm:text-xs shadow-lg border flex items-center gap-1.5 max-w-full"
          :class="regimeBanner.classes"
        >
          <Icon :name="regimeBanner.icon" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
          <span class="leading-snug">{{ regimeBanner.text }}</span>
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
            <span class="inline-block w-2 h-2 rounded-full bg-amber-400"></span>
            V<sub>S</sub>
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
            V<sub>R</sub>
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-sky-400"></span>
            V<sub>L</sub>
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-violet-400"></span>
            V<sub>C</sub>
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-rose-400"></span>
            I
          </span>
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
                  formula="X_L = \omega L = 2\pi f L, \qquad X_C = \frac{1}{\omega C} = \frac{1}{2\pi f C}"
                  :inline="false"
                />
              </div>
              <div class="bg-base-200 rounded-lg p-3 my-2 overflow-x-auto text-center">
                <MathLatex
                  formula="Z = \sqrt{R^2 + (X_L - X_C)^2}, \qquad \tan\phi = \frac{X_L - X_C}{R}"
                  :inline="false"
                />
              </div>
            </section>

            <section>
              <h4 class="font-bold text-secondary mb-1">{{ ui.helpSec2Title }}</h4>
              <p>{{ ui.helpSec2Body }}</p>
              <div class="bg-base-200 rounded-lg p-3 my-2 overflow-x-auto text-center">
                <MathLatex
                  formula="f_0 = \frac{1}{2\pi\sqrt{LC}}, \qquad I_{\max} = \frac{V_0}{R}, \qquad Q = \frac{\omega_0 L}{R} = \frac{1}{R}\sqrt{\frac{L}{C}}"
                  :inline="false"
                />
              </div>
              <ul class="list-disc pl-5 space-y-1 text-xs sm:text-sm">
                <li>
                  <strong>{{ ui.helpBulletInductiveTitle }}</strong>
                  {{ ui.helpBulletInductiveBody }}
                </li>
                <li>
                  <strong>{{ ui.helpBulletResonantTitle }}</strong>
                  {{ ui.helpBulletResonantBody }}
                </li>
                <li>
                  <strong>{{ ui.helpBulletCapacitiveTitle }}</strong>
                  {{ ui.helpBulletCapacitiveBody }}
                </li>
              </ul>
            </section>

            <section>
              <h4 class="font-bold text-secondary mb-1">{{ ui.helpSec3Title }}</h4>
              <p>{{ ui.helpSec3Body }}</p>
              <div class="bg-base-200 rounded-lg p-3 my-2 overflow-x-auto text-center">
                <MathLatex
                  formula="V_0 = \sqrt{V_{R0}^2 + (V_{L0} - V_{C0})^2}, \qquad P_{\text{avg}} = \frac{1}{2} V_0 I_0 \cos\phi = I_{\text{rms}}^2 R"
                  :inline="false"
                />
              </div>
            </section>

            <section class="pt-2 border-t border-base-300 text-xs opacity-80">
              <h4 class="font-bold mb-1">{{ ui.creditsTitle }}</h4>
              <p>
                {{ ui.creditsDesc }}
                <a
                  href="https://polyfork.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link link-primary"
                >Polyfork</a>
                (CC BY 4.0): <code>lab-bench.glb</code>, <code>oscilloscope-bench-station.glb</code>,
                <code>teaching-board.glb</code>, <code>globe-lamp.glb</code>, <code>lab-stool.glb</code>.
              </p>
            </section>
          </div>

          <div class="modal-action mt-3">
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
      <!-- Sidebar Header -->
      <div class="px-3 py-2.5 bg-base-100 border-b border-base-300 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <h1 class="font-bold text-sm sm:text-base truncate">{{ ui.title }}</h1>
          <p class="text-[11px] opacity-65 truncate">{{ ui.subtitle }}</p>
        </div>
        <button
          type="button"
          class="btn btn-xs btn-ghost btn-circle shrink-0"
          :title="ui.helpTitle"
          @click="showHelpModal = true"
        >
          <Icon name="lucide:info" class="h-4 w-4" />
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

      <!-- Panels wrapper -->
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
            <!-- Preset Regime Buttons -->
            <div>
              <div class="text-[11px] font-semibold opacity-70 mb-1.5">{{ ui.presetsLabel }}</div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="activePreset === 'inductive' ? 'btn-info' : 'btn-outline'"
                  @click="applyPreset('inductive')"
                >
                  {{ ui.presetInductive }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="activePreset === 'resonant' ? 'btn-success' : 'btn-outline'"
                  @click="applyPreset('resonant')"
                >
                  {{ ui.presetResonant }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="activePreset === 'capacitive' ? 'btn-secondary' : 'btn-outline'"
                  @click="applyPreset('capacitive')"
                >
                  {{ ui.presetCapacitive }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="activePreset === 'highQ' ? 'btn-warning' : 'btn-outline'"
                  @click="applyPreset('highQ')"
                >
                  {{ ui.presetHighQ }}
                </button>
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                class="btn btn-sm lg:btn-xs btn-primary"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                {{ ui.restart }}
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs"
                :class="isPaused ? 'btn-success' : 'btn-warning'"
                @click="togglePause"
              >
                <Icon :name="isPaused ? 'lucide:play' : 'lucide:pause'" class="h-3.5 w-3.5" />
                {{ isPaused ? ui.resume : ui.pause }}
              </button>
            </div>

            <!-- Sliders -->
            <div class="space-y-2.5 text-xs">
              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.paramFreq }}</span>
                  <span class="font-mono text-primary font-bold">{{ freqHz.toFixed(1) }} Hz</span>
                </div>
                <input
                  v-model.number="freqHz"
                  type="range"
                  min="20"
                  max="260"
                  step="0.5"
                  class="range range-primary range-sm lg:range-xs"
                  @input="activePreset = 'custom'"
                />
                <div class="flex justify-between text-[10px] opacity-55 font-mono mt-0.5">
                  <span>20 Hz</span>
                  <span>f₀ = {{ circuit.f0.toFixed(1) }} Hz</span>
                  <span>260 Hz</span>
                </div>
              </div>

              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.paramV0 }}</span>
                  <span class="font-mono text-amber-500 font-bold">{{ voltagePeak.toFixed(1) }} V</span>
                </div>
                <input
                  v-model.number="voltagePeak"
                  type="range"
                  min="5"
                  max="50"
                  step="1"
                  class="range range-warning range-sm lg:range-xs"
                />
              </div>

              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.paramR }}</span>
                  <span class="font-mono text-emerald-500 font-bold">{{ resistanceOhm.toFixed(0) }} Ω</span>
                </div>
                <input
                  v-model.number="resistanceOhm"
                  type="range"
                  min="5"
                  max="200"
                  step="1"
                  class="range range-success range-sm lg:range-xs"
                  @input="activePreset = 'custom'"
                />
              </div>

              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.paramL }}</span>
                  <span class="font-mono text-sky-500 font-bold">{{ inductanceMh.toFixed(0) }} mH</span>
                </div>
                <input
                  v-model.number="inductanceMh"
                  type="range"
                  min="20"
                  max="400"
                  step="5"
                  class="range range-info range-sm lg:range-xs"
                  @input="activePreset = 'custom'"
                />
              </div>

              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.paramC }}</span>
                  <span class="font-mono text-violet-500 font-bold">{{ capacitanceUf.toFixed(0) }} μF</span>
                </div>
                <input
                  v-model.number="capacitanceUf"
                  type="range"
                  min="5"
                  max="80"
                  step="1"
                  class="range range-secondary range-sm lg:range-xs"
                  @input="activePreset = 'custom'"
                />
              </div>

              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.paramSpeed }}</span>
                  <span class="font-mono opacity-80">{{ visualSpeed.toFixed(2) }}×</span>
                </div>
                <input
                  v-model.number="visualSpeed"
                  type="range"
                  min="0.2"
                  max="2.5"
                  step="0.1"
                  class="range range-neutral range-sm lg:range-xs"
                />
              </div>
            </div>

            <!-- Snap to Resonance & Toggles -->
            <button
              type="button"
              class="btn btn-sm lg:btn-xs btn-outline btn-success w-full"
              @click="snapToResonance"
            >
              <Icon name="lucide:target" class="h-3.5 w-3.5" />
              {{ ui.snapResonance }} ({{ circuit.f0.toFixed(1) }} Hz)
            </button>

            <div class="grid grid-cols-2 gap-2 pt-1 text-xs">
              <label class="label cursor-pointer justify-start gap-2 py-0.5">
                <input v-model="showPhasor" type="checkbox" class="toggle toggle-xs toggle-secondary" />
                <span>{{ ui.layerPhasor }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-0.5">
                <input v-model="showTriangle" type="checkbox" class="toggle toggle-xs toggle-info" />
                <span>{{ ui.layerTriangle }}</span>
              </label>
            </div>
          </div>
        </div>

        <!-- Panel 2: Chart Panel (Analysis Charts) -->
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
              <option value="resonance">{{ ui.chartResonance }}</option>
              <option value="waveforms">{{ ui.chartWaveforms }}</option>
              <option value="reactance">{{ ui.chartReactance }}</option>
            </select>

            <div class="h-60 sm:h-64 lg:h-52 w-full relative">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <button
              type="button"
              class="btn btn-sm lg:btn-xs btn-outline btn-secondary w-full"
              @click="exportChartToCSV"
            >
              <Icon name="lucide:download" class="h-3.5 w-3.5" />
              {{ ui.exportChartCsv }}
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
          <div class="collapse-content space-y-2 pt-3 lg:pt-1">
            <div class="grid grid-cols-2 gap-1.5 text-[11px] font-mono">
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblF }}</div>
                <div class="font-bold text-primary">{{ freqHz.toFixed(1) }} Hz</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblF0 }}</div>
                <div class="font-bold text-success">{{ circuit.f0.toFixed(1) }} Hz</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblXL }}</div>
                <div class="font-bold text-sky-500">{{ circuit.XL.toFixed(1) }} Ω</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblXC }}</div>
                <div class="font-bold text-violet-500">{{ circuit.XC.toFixed(1) }} Ω</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblZ }}</div>
                <div class="font-bold text-amber-500">{{ circuit.Z.toFixed(1) }} Ω</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblPhi }}</div>
                <div class="font-bold">{{ circuit.phiDeg.toFixed(1) }}°</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblI0 }}</div>
                <div class="font-bold text-rose-500">{{ (circuit.I0 * 1000).toFixed(1) }} mA</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblPavg }}</div>
                <div class="font-bold">{{ circuit.Pavg.toFixed(2) }} W</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">V<sub>R0</sub></div>
                <div class="font-bold text-emerald-500">{{ circuit.VR0.toFixed(2) }} V</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">V<sub>L0</sub> / V<sub>C0</sub></div>
                <div class="font-bold">{{ circuit.VL0.toFixed(1) }} / {{ circuit.VC0.toFixed(1) }} V</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblQ }}</div>
                <div class="font-bold">{{ circuit.Q.toFixed(2) }}</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblCosPhi }}</div>
                <div class="font-bold">{{ circuit.powerFactor.toFixed(3) }}</div>
              </div>
            </div>

            <div class="text-[11px] bg-base-200/70 rounded-lg px-2.5 py-1.5 flex justify-between font-mono">
              <span class="opacity-70 font-sans">{{ ui.lblTime }}</span>
              <span>{{ simTime.toFixed(2) }} s ({{ logs.length }} pts)</span>
            </div>

            <button
              type="button"
              class="btn btn-sm lg:btn-xs btn-outline btn-accent w-full"
              @click="exportLogsToCSV"
            >
              <Icon name="lucide:file-spreadsheet" class="h-3.5 w-3.5" />
              {{ ui.exportLogsCsv }}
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
import {
  usePolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

type MobilePanelTab = "control" | "chart" | "data";
type ChartMode = "resonance" | "waveforms" | "reactance";
type PresetMode = "inductive" | "resonant" | "capacitive" | "highQ" | "custom";

interface LogEntry {
  t: number;
  freqHz: number;
  V0: number;
  R: number;
  L_mH: number;
  C_uF: number;
  XL: number;
  XC: number;
  Z: number;
  phiDeg: number;
  I0: number;
  vS: number;
  vR: number;
  vL: number;
  vC: number;
  iInst: number;
  Pavg: number;
}

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const MAX_LOGS = 900;
const WAVE_POINTS = 140;

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        title: "RLC 交流串聯共振與阻抗",
        subtitle: "3D 旋轉相量圖與共振曲線",
        hudTitle: "RLC 交流串聯電路",
        phaseShort: "相位差",
        loadingEnv: "正在初始化 3D 實驗室...",
        loadingAssets: "正在載入 3D 模型資產...",
        assetFallback: "部分 3D 模型改用簡易幾何體顯示",
        layerPhasor: "相量圖",
        layerTriangle: "阻抗三角形",
        togglePhasor: "切換顯示 3D 旋轉相量圖",
        toggleTriangle: "切換顯示 3D 阻抗三角形",
        resetCamera: "重設視角",
        helpTitle: "物理原理與說明",
        dragResizeTitle: "拖曳調整側邊欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        presetsLabel: "快速預設模式",
        presetInductive: "感性區 (XL > XC)",
        presetResonant: "共振 (f = f₀)",
        presetCapacitive: "容性區 (XC > XL)",
        presetHighQ: "尖銳共振 (高 Q)",
        restart: "重置模擬",
        pause: "暫停",
        resume: "繼續",
        paramFreq: "電源頻率 f",
        paramV0: "電源振幅 V₀",
        paramR: "電阻 R",
        paramL: "電感 L",
        paramC: "電容 C",
        paramSpeed: "視覺動畫倍率",
        snapResonance: "一鍵調至共振頻率",
        chartResonance: "共振曲線：I₀(f) 與 Z(f)",
        chartWaveforms: "瞬時波形：vS, vR, vL, vC, i(t)",
        chartReactance: "電抗與阻抗：XL, XC, Z(f)",
        exportChartCsv: "匯出目前圖表 CSV",
        exportLogsCsv: "匯出完整模擬數據 CSV",
        lblF: "頻率 f",
        lblF0: "共振頻率 f₀",
        lblXL: "感抗 XL",
        lblXC: "容抗 XC",
        lblZ: "總阻抗 Z",
        lblPhi: "相位差 φ",
        lblI0: "電流振幅 I₀",
        lblPavg: "平均功率 Pavg",
        lblQ: "品質因數 Q",
        lblCosPhi: "功率因數 cos φ",
        lblTime: "模擬時間",
        regimeInductive: "感性區（XL > XC）：總電壓領先電流",
        regimeCapacitive: "容性區（XC > XL）：總電壓落後電流",
        regimeResonant: "共振狀態（f ≈ f₀）：XL = XC，電流達最大值且與電壓同相！",
        modalTitle: "RLC 交流串聯共振與阻抗",
        close: "關閉",
        helpSec1Title: "1. 感抗、容抗與總阻抗",
        helpSec1Body:
          "在正弦交流電源 v(t) = V₀ sin(ωt) 驅動下，電感與電容對交流電呈現不同的相位阻礙作用：",
        helpSec2Title: "2. 串聯共振條件與品質因數",
        helpSec2Body:
          "當電源頻率調整至感抗與容抗相等時，VL 與 VC 完全反相抵消，總阻抗降至最小值 Z = R：",
        helpBulletInductiveTitle: "感性區 (XL > XC)：",
        helpBulletInductiveBody: "高頻時電感主導，總電壓領先電流 (φ > 0°)。",
        helpBulletResonantTitle: "共振狀態 (XL = XC)：",
        helpBulletResonantBody: "電流達到最大值 I₀ = V₀ / R，相位差 φ = 0°，功率因數 cos φ = 1。",
        helpBulletCapacitiveTitle: "容性區 (XC > XL)：",
        helpBulletCapacitiveBody: "低頻時電容主導，總電壓落後電流 (φ < 0°)。",
        helpSec3Title: "3. 相量圖與平均功率",
        helpSec3Body:
          "由於 VR 與電流同相，VL 領先 90°、VC 落後 90°，總電壓振幅必須使用向量（相量）合成；在共振高 Q 時，VL0 與 VC0 甚至可大於電源電壓 V₀！",
        creditsTitle: "3D 模型授權 (CC BY 4.0)",
        creditsDesc: "本場景重用來自 ",
        chartFreqAxis: "頻率 f (Hz)",
        chartCurrentAxis: "電流振幅 I₀ (mA)",
        chartImpedanceAxis: "阻抗 Z / 電抗 (Ω)",
        chartTimeAxis: "相位時間 (週期數)",
        chartVoltageAxis: "電壓 (V) / 放大電流",
      }
    : {
        title: "RLC AC Resonance & Impedance",
        subtitle: "3D Rotating Phasor & Frequency Response",
        hudTitle: "Series RLC AC Circuit",
        phaseShort: "Phase",
        loadingEnv: "Initializing 3D lab...",
        loadingAssets: "Loading 3D lab assets...",
        assetFallback: "Some 3D models are using fallback geometry",
        layerPhasor: "Phasor",
        layerTriangle: "Z-Triangle",
        togglePhasor: "Toggle 3D rotating phasor diagram",
        toggleTriangle: "Toggle 3D impedance triangle",
        resetCamera: "Reset camera view",
        helpTitle: "Physics Guide & Credits",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        presetsLabel: "Quick Presets",
        presetInductive: "Inductive (XL>XC)",
        presetResonant: "Resonance (f=f₀)",
        presetCapacitive: "Capacitive (XC>XL)",
        presetHighQ: "Sharp Peak (High Q)",
        restart: "Restart",
        pause: "Pause",
        resume: "Resume",
        paramFreq: "Source Frequency f",
        paramV0: "Peak Voltage V₀",
        paramR: "Resistance R",
        paramL: "Inductance L",
        paramC: "Capacitance C",
        paramSpeed: "Visual Speed",
        snapResonance: "Snap to Resonance",
        chartResonance: "Resonance: I₀(f) & Z(f)",
        chartWaveforms: "Waveforms: vS, vR, vL, vC, i(t)",
        chartReactance: "Reactance: XL, XC, Z(f)",
        exportChartCsv: "Export Chart CSV",
        exportLogsCsv: "Export Full Logs CSV",
        lblF: "Freq f",
        lblF0: "Resonance f₀",
        lblXL: "XL",
        lblXC: "XC",
        lblZ: "Impedance Z",
        lblPhi: "Phase φ",
        lblI0: "Peak Current I₀",
        lblPavg: "Avg Power Pavg",
        lblQ: "Quality Factor Q",
        lblCosPhi: "Power Factor",
        lblTime: "Sim Time",
        regimeInductive: "Inductive (XL > XC): Voltage leads current",
        regimeCapacitive: "Capacitive (XC > XL): Voltage lags current",
        regimeResonant: "Resonance (f ≈ f₀): XL = XC, peak current in phase!",
        modalTitle: "RLC Series AC Resonance & Impedance",
        close: "Close",
        helpSec1Title: "1. Reactance & Impedance",
        helpSec1Body:
          "Driven by a sinusoidal AC source v(t) = V₀ sin(ωt), inductors and capacitors oppose AC with opposite 90° phase shifts:",
        helpSec2Title: "2. Resonance Condition & Quality Factor",
        helpSec2Body:
          "At the natural resonant frequency f₀, XL cancels XC completely and impedance reaches its minimum Z = R:",
        helpBulletInductiveTitle: "Inductive (XL > XC): ",
        helpBulletInductiveBody: "At higher frequencies the inductor dominates and voltage leads current (φ > 0°).",
        helpBulletResonantTitle: "Resonance (XL = XC): ",
        helpBulletResonantBody: "Current peaks at I₀ = V₀ / R with φ = 0° and unity power factor cos φ = 1.",
        helpBulletCapacitiveTitle: "Capacitive (XC > XL): ",
        helpBulletCapacitiveBody: "At lower frequencies the capacitor dominates and voltage lags current (φ < 0°).",
        helpSec3Title: "3. Phasor Addition & Average Power",
        helpSec3Body:
          "Because VR is in phase with current while VL leads by 90° and VC lags by 90°, voltages add as vectors. Near a high-Q resonance, VL0 and VC0 can exceed the source voltage V₀!",
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsDesc: "This scene reuses free low-poly models from ",
        chartFreqAxis: "Frequency f (Hz)",
        chartCurrentAxis: "Peak Current I₀ (mA)",
        chartImpedanceAxis: "Impedance / Reactance (Ω)",
        chartTimeAxis: "Visual Phase (cycles)",
        chartVoltageAxis: "Voltage (V) / Scaled I",
      },
);

useHead(() => ({
  title: `${ui.value.title} | PhySim`,
}));

// Reactive layout & UI state
const isClient = ref(false);
const isLoadingAssets = ref(true);
const assetFallbackUsed = ref(false);
const showHelpModal = ref(false);
const sidebarWidth = ref(348);
const activeMobileTab = ref<MobilePanelTab>("control");
const selectedChart = ref<ChartMode>("resonance");
const activePreset = ref<PresetMode>("resonant");
const isPaused = ref(false);
const showPhasor = ref(true);
const showTriangle = ref(true);

// Physics parameters
const freqHz = ref(100.7);
const voltagePeak = ref(20);
const resistanceOhm = ref(40);
const inductanceMh = ref(100);
const capacitanceUf = ref(25);
const visualSpeed = ref(1.0);

const simTime = ref(0);
const visualPhase = ref(0);
const logs = ref<LogEntry[]>([]);

// Derived RLC physics state
const circuit = computed(() => {
  const f = Math.max(1, freqHz.value);
  const w = 2 * Math.PI * f;
  const L = inductanceMh.value * 1e-3;
  const C = capacitanceUf.value * 1e-6;
  const R = Math.max(0.1, resistanceOhm.value);
  const V0 = voltagePeak.value;

  const w0 = 1 / Math.sqrt(L * C);
  const f0 = w0 / (2 * Math.PI);
  const XL = w * L;
  const XC = 1 / (w * C);
  const Xnet = XL - XC;
  const Z = Math.sqrt(R * R + Xnet * Xnet);
  const phi = Math.atan2(Xnet, R);
  const phiDeg = (phi * 180) / Math.PI;
  const I0 = V0 / Z;
  const Irms = I0 / Math.SQRT2;
  const VR0 = I0 * R;
  const VL0 = I0 * XL;
  const VC0 = I0 * XC;
  const powerFactor = R / Z;
  const Pavg = 0.5 * V0 * I0 * powerFactor;
  const Q = (w0 * L) / R;

  return { f, w, L, C, R, V0, f0, w0, XL, XC, Xnet, Z, phi, phiDeg, I0, Irms, VR0, VL0, VC0, powerFactor, Pavg, Q };
});

const regimeBanner = computed(() => {
  const ratio = Math.abs(circuit.value.phiDeg);
  if (ratio < 4) {
    return {
      icon: "lucide:check-circle-2",
      text: ui.value.regimeResonant,
      classes: "bg-emerald-950/85 text-emerald-200 border-emerald-400/40",
    };
  }
  if (circuit.value.XL > circuit.value.XC) {
    return {
      icon: "lucide:arrow-up-right",
      text: `${ui.value.regimeInductive} (+${circuit.value.phiDeg.toFixed(1)}°)`,
      classes: "bg-sky-950/85 text-sky-200 border-sky-400/40",
    };
  }
  return {
    icon: "lucide:arrow-down-right",
    text: `${ui.value.regimeCapacitive} (${circuit.value.phiDeg.toFixed(1)}°)`,
    classes: "bg-violet-950/85 text-violet-200 border-violet-400/40",
  };
});

// Template refs
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

// Three.js & Cannon-es handles
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let physicsWorld: CANNON.World | null = null;
let chartInstance: Chart | null = null;
let rafId: number | null = null;
let frameCounter = 0;
let isResizing = false;

const loadedModels: NormalizedPolyforkModel[] = [];
const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

// Dynamic 3D objects
let chargeBeads: Array<{ mesh: THREE.Mesh; u: number }> = [];
let wirePathPoints: THREE.Vector3[] = [];
let sourceScreenCtx: CanvasRenderingContext2D | null = null;
let sourceScreenTexture: THREE.CanvasTexture | null = null;
let resistorGlowMat: THREE.MeshStandardMaterial | null = null;
let inductorGlowMat: THREE.MeshStandardMaterial | null = null;
let capFieldLines: THREE.Line[] = [];
let capTopPlateMat: THREE.MeshStandardMaterial | null = null;
let capBotPlateMat: THREE.MeshStandardMaterial | null = null;

// 3D Phasor group handles
let phasorGroup: THREE.Group | null = null;
let phasorArrowVR: THREE.ArrowHelper | null = null;
let phasorArrowVL: THREE.ArrowHelper | null = null;
let phasorArrowVC: THREE.ArrowHelper | null = null;
let phasorArrowVS: THREE.ArrowHelper | null = null;
let phasorArrowI: THREE.ArrowHelper | null = null;
let phasorArcLine: THREE.Line | null = null;
let phasorProjLine: THREE.Line | null = null;

// 3D Impedance triangle handles
let triangleGroup: THREE.Group | null = null;
let triLineR: THREE.Line | null = null;
let triLineX: THREE.Line | null = null;
let triLineZ: THREE.Line | null = null;

// Rolling waveform buffer
const waveHistory: Array<{ cycle: number; vS: number; vR: number; vL: number; vC: number; iScaled: number }> = [];

// Preset helpers
function snapToResonance() {
  freqHz.value = Math.min(260, Math.max(20, Number(circuit.value.f0.toFixed(1))));
  activePreset.value = "resonant";
  updateChart();
}

function applyPreset(preset: PresetMode) {
  activePreset.value = preset;
  if (preset === "inductive") {
    resistanceOhm.value = 40;
    inductanceMh.value = 100;
    capacitanceUf.value = 25;
    freqHz.value = 175;
  } else if (preset === "capacitive") {
    resistanceOhm.value = 40;
    inductanceMh.value = 100;
    capacitanceUf.value = 25;
    freqHz.value = 55;
  } else if (preset === "highQ") {
    resistanceOhm.value = 12;
    inductanceMh.value = 150;
    capacitanceUf.value = 16;
    freqHz.value = Number((1 / (2 * Math.PI * Math.sqrt(0.15 * 16e-6))).toFixed(1));
  } else if (preset === "resonant") {
    resistanceOhm.value = 40;
    inductanceMh.value = 100;
    capacitanceUf.value = 25;
    freqHz.value = Number((1 / (2 * Math.PI * Math.sqrt(0.1 * 25e-6))).toFixed(1));
  }
  updateChart();
}

function togglePause() {
  isPaused.value = !isPaused.value;
  if (isPaused.value) updateChart();
}

function clearLogs() {
  logs.value = [];
  waveHistory.length = 0;
}

function logFrame() {
  const c = circuit.value;
  const theta = visualPhase.value;
  const iInst = c.I0 * Math.sin(theta - c.phi);
  const vS = c.V0 * Math.sin(theta);
  const vR = c.VR0 * Math.sin(theta - c.phi);
  const vL = c.VL0 * Math.sin(theta - c.phi + Math.PI / 2);
  const vC = c.VC0 * Math.sin(theta - c.phi - Math.PI / 2);

  logs.value.push({
    t: Number(simTime.value.toFixed(4)),
    freqHz: c.f,
    V0: c.V0,
    R: c.R,
    L_mH: inductanceMh.value,
    C_uF: capacitanceUf.value,
    XL: c.XL,
    XC: c.XC,
    Z: c.Z,
    phiDeg: c.phiDeg,
    I0: c.I0,
    vS,
    vR,
    vL,
    vC,
    iInst,
    Pavg: c.Pavg,
  });
  if (logs.value.length > MAX_LOGS) {
    logs.value.shift();
  }

  waveHistory.push({
    cycle: theta / (2 * Math.PI),
    vS,
    vR,
    vL,
    vC,
    iScaled: iInst * Math.max(20, c.R),
  });
  if (waveHistory.length > WAVE_POINTS) {
    waveHistory.shift();
  }
}

function exportLogsToCSV() {
  const headers = [
    "time_s",
    "freq_Hz",
    "V0_V",
    "R_ohm",
    "L_mH",
    "C_uF",
    "XL_ohm",
    "XC_ohm",
    "Z_ohm",
    "phi_deg",
    "I0_A",
    "vS_V",
    "vR_V",
    "vL_V",
    "vC_V",
    "i_inst_A",
    "Pavg_W",
  ];
  const rows = logs.value.map((e) =>
    [
      e.t,
      e.freqHz,
      e.V0,
      e.R,
      e.L_mH,
      e.C_uF,
      e.XL.toFixed(3),
      e.XC.toFixed(3),
      e.Z.toFixed(3),
      e.phiDeg.toFixed(2),
      e.I0.toFixed(5),
      e.vS.toFixed(3),
      e.vR.toFixed(3),
      e.vL.toFixed(3),
      e.vC.toFixed(3),
      e.iInst.toFixed(5),
      e.Pavg.toFixed(4),
    ].join(","),
  );
  downloadCSV(`rlc-ac-resonance-logs.csv`, [headers.join(","), ...rows].join("\n"));
}

function exportChartToCSV() {
  if (!chartInstance) return;
  const labels = (chartInstance.data.labels || []) as Array<string | number>;
  const datasets = chartInstance.data.datasets || [];
  const header = ["x", ...datasets.map((d) => `"${d.label || "series"}"`)].join(",");
  const rows = labels.map((lbl, idx) =>
    [lbl, ...datasets.map((d) => (Array.isArray(d.data) ? d.data[idx] ?? "" : ""))].join(","),
  );
  downloadCSV(`rlc-chart-${selectedChart.value}.csv`, [header, ...rows].join("\n"));
}

function downloadCSV(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

// Sidebar resize helpers
function clampSidebarWidth(width: number): number {
  const dynamicMax = Math.min(MAX_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH);
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(dynamicMax, width));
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

// Cannon-es initialization
function initPhysics() {
  physicsWorld = new CANNON.World({
    gravity: new CANNON.Vec3(0, -9.82, 0),
  });
  const groundBody = new CANNON.Body({
    type: CANNON.Body.STATIC,
    shape: new CANNON.Plane(),
  });
  groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  physicsWorld.addBody(groundBody);
}

// Three.js scene initialization
function initThree() {
  if (!canvasContainer.value || !canvasRef.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color("#07101f");
  scene.fog = new THREE.Fog("#07101f", 24, 58);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 4.5;
  controls.maxDistance = 28;
  controls.maxPolarAngle = Math.PI * 0.49;

  // Lighting
  const hemi = new THREE.HemisphereLight("#c7ddff", "#1a2234", 0.9);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight("#fff5e0", 1.8);
  keyLight.position.set(8, 13, 10);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 36;
  keyLight.shadow.camera.left = -12;
  keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -12;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight("#38bdf8", 0.7);
  rimLight.position.set(-10, 6, -8);
  scene.add(rimLight);

  // Subtle lab floor grid
  const floorGeo = new THREE.PlaneGeometry(60, 60);
  const floorMat = new THREE.MeshStandardMaterial({
    color: "#0b1628",
    roughness: 0.92,
    metalness: 0.1,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(32, 32, "#1e3a5f", "#13233d");
  grid.position.y = 0.005;
  scene.add(grid);

  // Build circuit modules, phasor diagram, and impedance triangle
  buildCircuitAssembly();
  buildPhasorDiagram();
  buildImpedanceTriangle();

  resetCameraView();
}

function buildCircuitAssembly() {
  if (!scene) return;
  const boardTopY = 1.0;
  const boardThickness = 0.14;
  const boardZ = 0.35;
  const boardWidth = 6.8;
  const boardDepth = 3.4;

  // Dedicated grounded insulating circuit table resting on floor (y = 0)
  const boardGeo = new THREE.BoxGeometry(boardWidth, boardThickness, boardDepth);
  const boardMat = new THREE.MeshStandardMaterial({
    color: "#111f36",
    roughness: 0.5,
    metalness: 0.25,
  });
  const board = new THREE.Mesh(boardGeo, boardMat);
  board.position.set(0, boardTopY - boardThickness / 2, boardZ);
  board.castShadow = true;
  board.receiveShadow = true;
  scene.add(board);

  // Subtle rim trim around the circuit table
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(boardWidth + 0.06, 0.03, boardDepth + 0.06),
    new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.35, metalness: 0.7 }),
  );
  trim.position.set(0, boardTopY - 0.015, boardZ);
  scene.add(trim);

  // Four sturdy metallic legs with floor feet down to y = 0
  const legMat = new THREE.MeshStandardMaterial({
    color: "#1e293b",
    roughness: 0.45,
    metalness: 0.65,
  });
  const legHeight = boardTopY - boardThickness;
  const legGeo = new THREE.CylinderGeometry(0.08, 0.095, legHeight, 12);
  const footGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.05, 12);
  for (const dx of [-2.95, 2.95]) {
    for (const dz of [-1.28, 1.28]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(dx, legHeight / 2, boardZ + dz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      scene.add(leg);

      const foot = new THREE.Mesh(footGeo, legMat);
      foot.position.set(dx, 0.025, boardZ + dz);
      foot.receiveShadow = true;
      scene.add(foot);
    }
  }

  // Static physics collider matching the foreground circuit table
  physicsWorld?.addBody(
    new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Box(new CANNON.Vec3(boardWidth / 2, boardTopY / 2, boardDepth / 2)),
      position: new CANNON.Vec3(0, boardTopY / 2, boardZ),
    }),
  );

  // Wire loop path around the 4 components
  const loopY = boardTopY + 0.32;
  const xL = -2.4;
  const xR = 2.4;
  const zF = 1.35;
  const zB = -0.65;
  wirePathPoints = [
    new THREE.Vector3(xL, loopY, zF),
    new THREE.Vector3(xR, loopY, zF),
    new THREE.Vector3(xR, loopY, zB),
    new THREE.Vector3(xL, loopY, zB),
  ];

  // Draw copper wire segments
  const wireMat = new THREE.MeshStandardMaterial({
    color: "#d97706",
    metalness: 0.85,
    roughness: 0.25,
  });
  for (let i = 0; i < wirePathPoints.length; i++) {
    const a = wirePathPoints[i]!;
    const b = wirePathPoints[(i + 1) % wirePathPoints.length]!;
    const dist = a.distanceTo(b);
    const segGeo = new THREE.CylinderGeometry(0.032, 0.032, dist, 10);
    const seg = new THREE.Mesh(segGeo, wireMat);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    seg.position.copy(mid);
    seg.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      b.clone().sub(a).normalize(),
    );
    seg.castShadow = true;
    scene.add(seg);
  }

  // Animated charge carrier beads along the rectangular loop
  chargeBeads = [];
  const beadGeo = new THREE.SphereGeometry(0.068, 12, 12);
  const beadMat = new THREE.MeshStandardMaterial({
    color: "#fb7185",
    emissive: "#f43f5e",
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const count = 28;
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(beadGeo, beadMat);
    scene.add(mesh);
    chargeBeads.push({ mesh, u: i / count });
  }

  // 1. AC Source (Left side)
  const srcGroup = new THREE.Group();
  srcGroup.position.set(xL, boardTopY, 0.35);
  const srcBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.9, 1.15),
    new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.45, metalness: 0.55 }),
  );
  srcBody.position.y = 0.45;
  srcBody.castShadow = true;
  srcGroup.add(srcBody);

  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = 160;
  screenCanvas.height = 100;
  sourceScreenCtx = screenCanvas.getContext("2d");
  sourceScreenTexture = new THREE.CanvasTexture(screenCanvas);
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.48),
    new THREE.MeshBasicMaterial({ map: sourceScreenTexture }),
  );
  screenMesh.position.set(0, 0.5, 0.585);
  srcGroup.add(screenMesh);

  const rim = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.56, 0.04),
    new THREE.MeshStandardMaterial({ color: "#f59e0b", emissive: "#b45309", emissiveIntensity: 0.4 }),
  );
  rim.position.set(0, 0.5, 0.565);
  srcGroup.add(rim);
  scene.add(srcGroup);

  // 2. Resistor R (Front side)
  const resGroup = new THREE.Group();
  resGroup.position.set(0, loopY, zF);
  resistorGlowMat = new THREE.MeshStandardMaterial({
    color: "#34d399",
    emissive: "#10b981",
    emissiveIntensity: 0.25,
    roughness: 0.4,
    metalness: 0.2,
  });
  const resBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 1.15, 20),
    resistorGlowMat,
  );
  resBody.rotation.z = Math.PI / 2;
  resBody.castShadow = true;
  resGroup.add(resBody);

  const bandColors = [0xef4444, 0x0f172a, 0xf59e0b, 0xd4af37];
  bandColors.forEach((col, i) => {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.228, 0.228, 0.08, 20),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }),
    );
    band.rotation.z = Math.PI / 2;
    band.position.x = -0.32 + i * 0.21;
    resGroup.add(band);
  });
  scene.add(resGroup);

  // 3. Inductor L (Back side: copper helix coil)
  const indGroup = new THREE.Group();
  indGroup.position.set(0, loopY, zB);
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 1.45, 16),
    new THREE.MeshStandardMaterial({ color: "#334155", metalness: 0.8, roughness: 0.3 }),
  );
  core.rotation.z = Math.PI / 2;
  indGroup.add(core);

  const helixPts: THREE.Vector3[] = [];
  const turns = 7;
  const segs = 120;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = -0.68 + u * 1.36;
    const ang = u * turns * Math.PI * 2;
    helixPts.push(new THREE.Vector3(x, Math.sin(ang) * 0.27, Math.cos(ang) * 0.27));
  }
  const helixCurve = new THREE.CatmullRomCurve3(helixPts);
  inductorGlowMat = new THREE.MeshStandardMaterial({
    color: "#38bdf8",
    emissive: "#0284c7",
    emissiveIntensity: 0.25,
    metalness: 0.75,
    roughness: 0.22,
  });
  const coilMesh = new THREE.Mesh(
    new THREE.TubeGeometry(helixCurve, 128, 0.042, 8, false),
    inductorGlowMat,
  );
  coilMesh.castShadow = true;
  indGroup.add(coilMesh);
  scene.add(indGroup);

  // 4. Capacitor C (Right side: parallel metal plates + field lines)
  const capGroup = new THREE.Group();
  capGroup.position.set(xR, loopY, 0.35);
  capTopPlateMat = new THREE.MeshStandardMaterial({
    color: "#a78bfa",
    emissive: "#7c3aed",
    emissiveIntensity: 0.2,
    metalness: 0.75,
    roughness: 0.25,
  });
  capBotPlateMat = new THREE.MeshStandardMaterial({
    color: "#c4b5fd",
    emissive: "#6d28d9",
    emissiveIntensity: 0.2,
    metalness: 0.75,
    roughness: 0.25,
  });
  const plateGeo = new THREE.BoxGeometry(0.75, 0.65, 0.07);
  const plateA = new THREE.Mesh(plateGeo, capTopPlateMat);
  plateA.position.z = -0.22;
  plateA.castShadow = true;
  capGroup.add(plateA);

  const plateB = new THREE.Mesh(plateGeo, capBotPlateMat);
  plateB.position.z = 0.22;
  plateB.castShadow = true;
  capGroup.add(plateB);

  capFieldLines = [];
  for (let ix = -1; ix <= 1; ix++) {
    for (let iy = -1; iy <= 1; iy++) {
      const g = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(ix * 0.2, iy * 0.18, -0.17),
        new THREE.Vector3(ix * 0.2, iy * 0.18, 0.17),
      ]);
      const line = new THREE.Line(
        g,
        new THREE.LineBasicMaterial({ color: "#c4b5fd", transparent: true, opacity: 0.65 }),
      );
      capGroup.add(line);
      capFieldLines.push(line);
    }
  }
  scene.add(capGroup);
}

function buildPhasorDiagram() {
  if (!scene) return;
  phasorGroup = new THREE.Group();
  phasorGroup.position.set(-2.15, 3.15, -1.65);

  // Translucent dial backdrop
  const dial = new THREE.Mesh(
    new THREE.RingGeometry(1.48, 1.54, 48),
    new THREE.MeshBasicMaterial({ color: "#334155", side: THREE.DoubleSide, transparent: true, opacity: 0.75 }),
  );
  phasorGroup.add(dial);

  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.5, 48),
    new THREE.MeshBasicMaterial({ color: "#0f172a", side: THREE.DoubleSide, transparent: true, opacity: 0.5 }),
  );
  disc.position.z = -0.02;
  phasorGroup.add(disc);

  // Crosshair axes
  const axisMat = new THREE.LineBasicMaterial({ color: "#475569", transparent: true, opacity: 0.65 });
  phasorGroup.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-1.55, 0, 0), new THREE.Vector3(1.55, 0, 0)]),
      axisMat,
    ),
  );
  phasorGroup.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -1.55, 0), new THREE.Vector3(0, 1.55, 0)]),
      axisMat,
    ),
  );

  const origin = new THREE.Vector3(0, 0, 0.02);
  phasorArrowVR = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), origin, 0.8, 0x34d399, 0.16, 0.09);
  phasorArrowVL = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), origin, 0.8, 0x38bdf8, 0.16, 0.09);
  phasorArrowVC = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), origin, 0.8, 0xa78bfa, 0.16, 0.09);
  phasorArrowVS = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), origin, 1.1, 0xfbbf24, 0.2, 0.11);
  phasorArrowI = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), origin, 0.55, 0xfb7185, 0.14, 0.08);
  phasorGroup.add(phasorArrowVR, phasorArrowVL, phasorArrowVC, phasorArrowVS, phasorArrowI);

  phasorArcLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: "#fbbf24" }),
  );
  phasorGroup.add(phasorArcLine);

  phasorProjLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineDashedMaterial({ color: "#f59e0b", dashSize: 0.08, gapSize: 0.06 }),
  );
  phasorGroup.add(phasorProjLine);

  scene.add(phasorGroup);
}

function buildImpedanceTriangle() {
  if (!scene) return;
  triangleGroup = new THREE.Group();
  triangleGroup.position.set(0.95, 2.25, -1.65);

  triLineR = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: "#34d399" }),
  );
  triLineX = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: "#38bdf8" }),
  );
  triLineZ = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: "#fbbf24" }),
  );
  triangleGroup.add(triLineR, triLineX, triLineZ);

  const backPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 2.4),
    new THREE.MeshBasicMaterial({ color: "#0f172a", side: THREE.DoubleSide, transparent: true, opacity: 0.42 }),
  );
  backPlate.position.set(1.0, 0.6, -0.05);
  triangleGroup.add(backPlate);

  scene.add(triangleGroup);
}

async function loadPolyforkAssets() {
  isLoadingAssets.value = true;
  let fallbackCount = 0;

  const tryLoad = async (
    url: string,
    opts: Parameters<typeof loadPolyforkModel>[1],
    fallbackDims: [number, number, number],
    fallbackColor: number,
  ) => {
    try {
      const m = await loadPolyforkModel(url, opts);
      loadedModels.push(m);
      return m;
    } catch {
      fallbackCount++;
      const fm = createFallbackModel(...fallbackDims, fallbackColor);
      loadedModels.push(fm);
      return fm;
    }
  };

  // Scale background lab furniture proportionally so it never swallows or blocks the circuit table.
  // Note: lab-bench.glb raw aspect is [2.0, 1.414, 0.65], so targetLength 3.4 gives height ~2.4 m.
  const results = await Promise.allSettled([
    tryLoad("/models/polyfork/lab-bench.glb", { targetLength: 3.4, alignBottomToZero: true }, [3.4, 2.4, 1.1], 0x334155),
    tryLoad("/models/polyfork/oscilloscope-bench-station.glb", { targetLength: 1.7, alignBottomToZero: true }, [1.7, 0.65, 0.46], 0x1e293b),
    tryLoad("/models/polyfork/teaching-board.glb", { targetLength: 5.4, alignBottomToZero: true }, [5.4, 2.07, 0.32], 0x1e293b),
    tryLoad("/models/polyfork/globe-lamp.glb", { targetHeight: 2.9, alignBottomToZero: true }, [0.65, 2.9, 0.65], 0xfde68a),
    tryLoad("/models/polyfork/lab-stool.glb", { targetHeight: 0.95, alignBottomToZero: true }, [0.7, 0.95, 0.7], 0x475569),
  ]);

  if (!scene || !physicsWorld) {
    isLoadingAssets.value = false;
    return;
  }

  const bench = results[0]?.status === "fulfilled" ? results[0].value : null;
  if (bench) {
    const benchX = 5.4;
    const benchZ = -4.8;
    const benchRotY = -0.35;
    bench.object.position.set(benchX, 0, benchZ);
    bench.object.rotation.y = benchRotY;
    scene.add(bench.object);
    const benchBody = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Box(bench.halfExtents),
      position: new CANNON.Vec3(benchX, bench.halfExtents.y, benchZ),
    });
    benchBody.quaternion.setFromEuler(0, benchRotY, 0);
    physicsWorld.addBody(benchBody);
  }

  const scope = results[1]?.status === "fulfilled" ? results[1].value : null;
  if (scope) {
    const scopeX = -5.6;
    const scopeZ = -4.4;
    const scopeRotY = 0.42;
    const standHeight = 0.95;
    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, standHeight, 0.9),
      new THREE.MeshStandardMaterial({ color: "#152238", roughness: 0.55, metalness: 0.35 }),
    );
    stand.position.set(scopeX, standHeight / 2, scopeZ);
    stand.rotation.y = scopeRotY;
    stand.receiveShadow = true;
    stand.castShadow = true;
    scene.add(stand);

    scope.object.position.set(scopeX, standHeight, scopeZ);
    scope.object.rotation.y = scopeRotY;
    scene.add(scope.object);
  }

  const board = results[2]?.status === "fulfilled" ? results[2].value : null;
  if (board) {
    board.object.position.set(0, 1.3, -6.4);
    scene.add(board.object);
  }

  const lamp = results[3]?.status === "fulfilled" ? results[3].value : null;
  if (lamp) {
    lamp.object.position.set(-7.2, 0, -3.2);
    scene.add(lamp.object);
  }

  const stool = results[4]?.status === "fulfilled" ? results[4].value : null;
  if (stool) {
    stool.object.position.set(4.3, 0, -3.2);
    scene.add(stool.object);
  }

  assetFallbackUsed.value = fallbackCount > 0;
  isLoadingAssets.value = false;
}

function getLoopPoint(u: number): THREE.Vector3 {
  const n = wirePathPoints.length;
  if (n < 2) return new THREE.Vector3();
  const wrapped = ((u % 1) + 1) % 1;
  const scaled = wrapped * n;
  const i = Math.floor(scaled);
  const f = scaled - i;
  const a = wirePathPoints[i % n]!;
  const b = wirePathPoints[(i + 1) % n]!;
  return a.clone().lerp(b, f);
}

function updateDynamicVisuals() {
  const c = circuit.value;
  const theta = visualPhase.value;
  const iNorm = c.I0 / Math.max(0.05, c.V0 / 5);
  const iInst = Math.sin(theta - c.phi);
  const vCInst = Math.sin(theta - c.phi - Math.PI / 2);

  // Move charge carrier beads in phase with i(t)
  const driftOffset = -Math.cos(theta - c.phi) * Math.min(0.045, 0.015 + iNorm * 0.06);
  for (const b of chargeBeads) {
    b.mesh.position.copy(getLoopPoint(b.u + driftOffset));
  }

  // Resistor heat glow & inductor magnetic glow
  if (resistorGlowMat) {
    resistorGlowMat.emissiveIntensity = Math.min(1.6, 0.12 + c.Pavg * 0.08);
  }
  if (inductorGlowMat) {
    inductorGlowMat.emissiveIntensity = Math.min(1.8, 0.12 + Math.abs(iInst) * (0.35 + iNorm * 1.4));
  }

  // Capacitor plate glow & E-field lines
  const capStrength = Math.min(1, Math.abs(c.VC0) / Math.max(10, c.V0 * 1.5));
  if (capTopPlateMat && capBotPlateMat) {
    capTopPlateMat.emissiveIntensity = 0.12 + Math.max(0, vCInst) * capStrength * 1.2;
    capBotPlateMat.emissiveIntensity = 0.12 + Math.max(0, -vCInst) * capStrength * 1.2;
  }
  for (const line of capFieldLines) {
    const mat = line.material as THREE.LineBasicMaterial;
    mat.opacity = 0.12 + Math.abs(vCInst) * capStrength * 0.85;
  }

  // Update AC source screen oscilloscope canvas
  if (sourceScreenCtx && sourceScreenTexture) {
    const ctx = sourceScreenCtx;
    ctx.fillStyle = "#06111e";
    ctx.fillRect(0, 0, 160, 100);
    ctx.strokeStyle = "#1e3a5f";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 50);
    ctx.lineTo(160, 50);
    ctx.stroke();

    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 0; x <= 160; x += 4) {
      const y = 50 - Math.sin((x / 160) * Math.PI * 4 - theta) * 32;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    sourceScreenTexture.needsUpdate = true;
  }

  // Update 3D rotating phasor diagram
  if (phasorGroup) {
    phasorGroup.visible = showPhasor.value;
    if (showPhasor.value) {
      const maxV = Math.max(c.V0, c.VR0, c.VL0, c.VC0, 1);
      const scale = 1.32 / maxV;
      const angI = theta - c.phi;
      const angS = theta;

      const setArrow = (arrow: THREE.ArrowHelper | null, angle: number, len: number) => {
        if (!arrow) return;
        const clamped = Math.max(0.06, len);
        arrow.setDirection(new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0));
        arrow.setLength(clamped, Math.min(0.18, clamped * 0.28), Math.min(0.1, clamped * 0.16));
      };

      setArrow(phasorArrowVR, angI, c.VR0 * scale);
      setArrow(phasorArrowVL, angI + Math.PI / 2, c.VL0 * scale);
      setArrow(phasorArrowVC, angI - Math.PI / 2, c.VC0 * scale);
      setArrow(phasorArrowVS, angS, c.V0 * scale);
      setArrow(phasorArrowI, angI, 0.55 + Math.min(0.55, iNorm * 0.8));

      if (phasorArcLine) {
        const pts: THREE.Vector3[] = [];
        const steps = 18;
        for (let k = 0; k <= steps; k++) {
          const a = angI + (c.phi * k) / steps;
          pts.push(new THREE.Vector3(Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.03));
        }
        phasorArcLine.geometry.dispose();
        phasorArcLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
      }

      if (phasorProjLine) {
        const tipX = Math.cos(angS) * c.V0 * scale;
        const tipY = Math.sin(angS) * c.V0 * scale;
        phasorProjLine.geometry.dispose();
        phasorProjLine.geometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(tipX, tipY, 0.03),
          new THREE.Vector3(0, tipY, 0.03),
        ]);
        phasorProjLine.computeLineDistances();
      }
    }
  }

  // Update 3D impedance triangle
  if (triangleGroup && triLineR && triLineX && triLineZ) {
    triangleGroup.visible = showTriangle.value;
    if (showTriangle.value) {
      const maxVal = Math.max(c.Z, Math.abs(c.Xnet), c.R, 20);
      const s = 1.9 / maxVal;
      const rLen = c.R * s;
      const xLen = c.Xnet * s;
      triLineR.geometry.dispose();
      triLineR.geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(rLen, 0, 0),
      ]);
      triLineX.geometry.dispose();
      triLineX.geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(rLen, 0, 0),
        new THREE.Vector3(rLen, xLen, 0),
      ]);
      triLineZ.geometry.dispose();
      triLineZ.geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(rLen, xLen, 0),
      ]);
    }
  }
}

// Chart.js setup & updates
function buildChartData() {
  const c = circuit.value;
  if (selectedChart.value === "resonance") {
    const freqs: number[] = [];
    const currents: number[] = [];
    const impedances: number[] = [];
    for (let f = 20; f <= 260; f += 4) {
      const w = 2 * Math.PI * f;
      const xl = w * c.L;
      const xc = 1 / (w * c.C);
      const z = Math.sqrt(c.R * c.R + (xl - xc) * (xl - xc));
      freqs.push(f);
      currents.push(Number(((c.V0 / z) * 1000).toFixed(1)));
      impedances.push(Number(z.toFixed(1)));
    }
    return {
      labels: freqs,
      datasets: [
        {
          label: "I₀ (mA)",
          data: currents,
          borderColor: "#fb7185",
          backgroundColor: "rgba(251,113,133,0.16)",
          yAxisID: "y",
          tension: 0.25,
          pointRadius: freqs.map((f) => (Math.abs(f - c.f) < 2.5 ? 5 : 0)),
          pointBackgroundColor: "#fbbf24",
          borderWidth: 2,
          fill: true,
        },
        {
          label: "Z (Ω)",
          data: impedances,
          borderColor: "#38bdf8",
          yAxisID: "y1",
          tension: 0.25,
          pointRadius: freqs.map((f) => (Math.abs(f - c.f) < 2.5 ? 4 : 0)),
          borderWidth: 1.8,
          borderDash: [4, 3],
        },
      ],
    };
  }

  if (selectedChart.value === "reactance") {
    const freqs: number[] = [];
    const xls: number[] = [];
    const xcs: number[] = [];
    const zs: number[] = [];
    for (let f = 20; f <= 260; f += 5) {
      const w = 2 * Math.PI * f;
      const xl = w * c.L;
      const xc = Math.min(600, 1 / (w * c.C));
      const z = Math.min(600, Math.sqrt(c.R * c.R + (xl - 1 / (w * c.C)) ** 2));
      freqs.push(f);
      xls.push(Number(xl.toFixed(1)));
      xcs.push(Number(xc.toFixed(1)));
      zs.push(Number(z.toFixed(1)));
    }
    return {
      labels: freqs,
      datasets: [
        { label: "XL (Ω)", data: xls, borderColor: "#38bdf8", pointRadius: 0, borderWidth: 2 },
        { label: "XC (Ω)", data: xcs, borderColor: "#a78bfa", pointRadius: 0, borderWidth: 2 },
        { label: "Z (Ω)", data: zs, borderColor: "#fbbf24", pointRadius: 0, borderWidth: 2, borderDash: [5, 3] },
      ],
    };
  }

  // Waveforms
  const labels = waveHistory.map((p) => p.cycle.toFixed(2));
  return {
    labels,
    datasets: [
      { label: "vS (V)", data: waveHistory.map((p) => Number(p.vS.toFixed(2))), borderColor: "#fbbf24", pointRadius: 0, borderWidth: 2 },
      { label: "vR (V)", data: waveHistory.map((p) => Number(p.vR.toFixed(2))), borderColor: "#34d399", pointRadius: 0, borderWidth: 1.5 },
      { label: "vL (V)", data: waveHistory.map((p) => Number(p.vL.toFixed(2))), borderColor: "#38bdf8", pointRadius: 0, borderWidth: 1.4, borderDash: [4, 2] },
      { label: "vC (V)", data: waveHistory.map((p) => Number(p.vC.toFixed(2))), borderColor: "#a78bfa", pointRadius: 0, borderWidth: 1.4, borderDash: [4, 2] },
      { label: "i·R (V)", data: waveHistory.map((p) => Number(p.iScaled.toFixed(2))), borderColor: "#fb7185", pointRadius: 0, borderWidth: 1.6 },
    ],
  };
}

function buildChartOptions() {
  const isRes = selectedChart.value === "resonance";
  const isWave = selectedChart.value === "waveforms";
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: false as const,
    plugins: {
      legend: {
        labels: { boxWidth: 10, font: { size: 10 } },
      },
    },
    scales: {
      x: {
        title: {
          display: true,
          text: isWave ? ui.value.chartTimeAxis : ui.value.chartFreqAxis,
          font: { size: 10 },
        },
        ticks: { maxTicksLimit: 7, font: { size: 9 } },
      },
      y: {
        title: {
          display: true,
          text: isRes
            ? ui.value.chartCurrentAxis
            : isWave
              ? ui.value.chartVoltageAxis
              : ui.value.chartImpedanceAxis,
          font: { size: 10 },
        },
        ticks: { font: { size: 9 } },
      },
      ...(isRes
        ? {
            y1: {
              position: "right" as const,
              grid: { drawOnChartArea: false },
              title: {
                display: true,
                text: ui.value.chartImpedanceAxis,
                font: { size: 10 },
              },
              ticks: { font: { size: 9 } },
            },
          }
        : {}),
    },
  };
}

function initChart() {
  if (!chartCanvasRef.value) return;
  chartInstance = new Chart(chartCanvasRef.value, {
    type: "line",
    data: buildChartData(),
    options: buildChartOptions(),
  });
}

function updateChart() {
  if (!chartInstance) return;
  chartInstance.data = buildChartData();
  chartInstance.options = buildChartOptions();
  chartInstance.update("none");
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale = aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  camera.position.set(0.5, 4.4, Math.min(controls.maxDistance * 0.9, 9.5 * aspectScale));
  controls.target.set(0, 2.05, -0.35);
  controls.update();
}

function resetSimulation() {
  simTime.value = 0;
  visualPhase.value = 0;
  clearLogs();
  logFrame();
  updateDynamicVisuals();
  updateChart();
}

function stepSimulation() {
  const dt = 1 / 60;
  if (physicsWorld) {
    physicsWorld.step(dt);
  }
  if (!isPaused.value) {
    simTime.value += dt;
    visualPhase.value += dt * visualSpeed.value * 2.8;
    logFrame();
  }
  updateDynamicVisuals();
  frameCounter++;
  if (!isPaused.value && frameCounter % 4 === 0 && selectedChart.value === "waveforms") {
    updateChart();
  }
}

function animate() {
  rafId = requestAnimationFrame(animate);
  stepSimulation();
  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

function handleWindowResize() {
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
watch([freqHz, voltagePeak, resistanceOhm, inductanceMh, capacitanceUf, selectedChart], () => {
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
  resetSimulation();
  window.addEventListener("resize", handleWindowResize);
  animate();
  await loadPolyforkAssets();
});

onBeforeUnmount(() => {
  if (rafId !== null) cancelAnimationFrame(rafId);
  window.removeEventListener("resize", handleWindowResize);
  stopResize();
  for (const m of loadedModels) m.dispose();
  loadedModels.length = 0;
  sourceScreenTexture?.dispose();
  chartInstance?.destroy();
  controls?.dispose();
  renderer?.dispose();
});
</script>

<style scoped>
.range-xs {
  height: 1rem;
}
</style>
