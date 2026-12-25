<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Forced Oscillation Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#0b1220]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
      ></canvas>

      <!-- SSR / Asset Loading Overlay -->
      <div
        v-if="!isClient || isLoadingAssets"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#0b1220]/90 text-slate-200 text-xs sm:text-sm"
      >
        <span class="loading loading-spinner loading-md text-sky-400 mr-2"></span>
        <span>{{ !isClient ? ui.loadingEnv : ui.loadingAssets }}</span>
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[238px]"
        >
          <div
            class="font-bold tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm text-sky-300"
          >
            <Icon
              name="lucide:activity"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-amber-300">
            <span>ω / ω₀</span>
            <span>{{ omegaRatio.toFixed(2) }} ({{ resonanceBadge }})</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-sky-200">
            <span>A(ω) / δ</span>
            <span>{{ steadyAmplitude.toFixed(3) }} m · {{ phaseLagDeg.toFixed(1) }}°</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-emerald-300">
              <span>x(t) / v(t)</span>
              <span>{{ currentData.x.toFixed(3) }} m · {{ currentData.v.toFixed(2) }} m/s</span>
            </div>
            <div class="flex justify-between gap-4 text-violet-300">
              <span>ζ / Q</span>
              <span>{{ dampingRatio.toFixed(3) }} · {{ qualityFactorText }}</span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>{{ ui.hudTime }}</span>
              <span>{{ currentData.t.toFixed(2) }} s</span>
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
              isAutoSweeping
                ? 'btn-secondary border-secondary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.autoSweepTitle"
            @click="toggleAutoSweep"
          >
            <Icon name="lucide:scan-line" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ isAutoSweeping ? ui.sweepOn : ui.sweepOff }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              isPaused
                ? 'btn-warning border-warning'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="isPaused ? ui.resume : ui.pause"
            @click="togglePause"
          >
            <Icon
              :name="isPaused ? 'lucide:play' : 'lucide:pause'"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
            <span class="hidden sm:inline">{{ isPaused ? ui.resume : ui.pause }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showPhasor
                ? 'btn-info border-info'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.togglePhasorTitle"
            @click="showPhasor = !showPhasor"
          >
            <Icon name="lucide:compass" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.phasorShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm btn-circle bg-slate-900/75 text-slate-100 border border-white/15 hover:bg-slate-800 shadow backdrop-blur"
            :title="ui.resetCamera"
            @click="resetCameraView"
          >
            <Icon name="lucide:video" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm btn-circle bg-slate-900/75 text-slate-100 border border-white/15 hover:bg-slate-800 shadow backdrop-blur"
            :title="ui.helpTitle"
            @click="openHelpModal"
          >
            <Icon name="lucide:help-circle" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar (Phasor Dial + Notices + Legend) -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <!-- Compact Live Phasor Canvas (Bottom Left) -->
        <div
          v-show="showPhasor"
          class="pointer-events-auto rounded-xl bg-slate-900/80 backdrop-blur-sm border border-white/10 p-1.5 sm:p-2 shadow-lg flex items-center gap-2 self-start"
        >
          <canvas
            ref="phasorCanvasRef"
            width="124"
            height="124"
            class="w-[84px] h-[84px] sm:w-[112px] sm:h-[112px] block"
          ></canvas>
          <div class="hidden sm:flex flex-col text-[10px] font-mono text-slate-200 space-y-1 pr-1">
            <div class="font-sans font-bold text-[11px] text-sky-300">{{ ui.phasorTitle }}</div>
            <div class="flex items-center gap-1.5">
              <span class="w-2.5 h-0.5 bg-amber-400 inline-block rounded"></span>
              <span>F₀ (ωt)</span>
            </div>
            <div class="flex items-center gap-1.5">
              <span class="w-2.5 h-0.5 bg-sky-400 inline-block rounded"></span>
              <span>A (ωt − δ)</span>
            </div>
            <div class="text-rose-300 pt-0.5 border-t border-white/10">
              δ = {{ phaseLagDeg.toFixed(1) }}°
            </div>
          </div>
        </div>

        <!-- Asset Fallback Notice (Non-blocking) -->
        <div
          v-if="assetFallbackUsed"
          class="pointer-events-auto text-[10px] sm:text-xs bg-amber-950/85 text-amber-200 border border-amber-500/40 px-2.5 py-1 rounded-lg backdrop-blur sm:mx-auto"
        >
          {{ ui.assetFallback }}
        </div>

        <!-- Legend (Bottom Right) -->
        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-2.5 py-1.5 border border-white/10 text-[10px] sm:text-[11px] flex flex-wrap items-center gap-x-3 gap-y-1"
        >
          <span class="flex items-center gap-1">
            <span class="w-2.5 h-2.5 rounded-sm bg-amber-400 inline-block"></span>
            {{ ui.legendDrive }}
          </span>
          <span class="flex items-center gap-1">
            <span class="w-2.5 h-2.5 rounded-sm bg-sky-400 inline-block"></span>
            {{ ui.legendMass }}
          </span>
          <span class="hidden sm:flex items-center gap-1">
            <span class="w-2.5 h-0.5 bg-emerald-400 inline-block"></span>
            {{ ui.legendSteady }}
          </span>
          <span v-if="isVisuallyClamped" class="text-rose-300 font-semibold">
            {{ ui.visualClampedBadge }}
          </span>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog ref="helpModalRef" class="modal">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6">
          <div class="flex items-center justify-between gap-2 mb-3">
            <h3 class="font-bold text-base sm:text-lg flex items-center gap-2">
              <Icon name="lucide:book-open" class="h-5 w-5 text-primary" />
              {{ ui.modalTitle }}
            </h3>
            <button
              type="button"
              class="btn btn-sm btn-circle btn-ghost"
              :aria-label="ui.close"
              @click="helpModalRef?.close()"
            >
              <Icon name="lucide:x" class="h-4 w-4" />
            </button>
          </div>

          <div class="overflow-y-auto max-h-[68dvh] pr-2 space-y-4 text-sm leading-relaxed">
            <section>
              <h4 class="font-bold text-primary mb-1">{{ ui.helpSec1Title }}</h4>
              <p>{{ ui.helpSec1Body }}</p>
              <div class="bg-base-200 rounded-lg p-3 my-2 overflow-x-auto text-center">
                <MathLatex
                  formula="m\ddot{x} + b\dot{x} + kx = F_0 \cos(\omega t)"
                  display
                />
              </div>
              <p class="text-xs opacity-80">{{ ui.helpSec1Note }}</p>
            </section>

            <section>
              <h4 class="font-bold text-primary mb-1">{{ ui.helpSec2Title }}</h4>
              <p>{{ ui.helpSec2Body }}</p>
              <div class="bg-base-200 rounded-lg p-3 my-2 overflow-x-auto text-center space-y-2">
                <MathLatex
                  formula="A(\omega) = \frac{F_0 / m}{\sqrt{(\omega_0^2 - \omega^2)^2 + \left(\dfrac{b\omega}{m}\right)^2}}, \qquad \omega_0 = \sqrt{\frac{k}{m}}"
                  display
                />
                <MathLatex
                  formula="\delta(\omega) = \operatorname{atan2}\!\left(\frac{b\omega}{m},\, \omega_0^2 - \omega^2\right) \in [0, \pi]"
                  display
                />
              </div>
              <ul class="list-disc pl-5 space-y-1 text-xs sm:text-sm">
                <li>
                  <strong>{{ ui.helpLowFreqTitle }}</strong> {{ ui.helpLowFreqBody }}
                </li>
                <li>
                  <strong>{{ ui.helpResTitle }}</strong> {{ ui.helpResBody }}
                </li>
                <li>
                  <strong>{{ ui.helpHighFreqTitle }}</strong> {{ ui.helpHighFreqBody }}
                </li>
                <li>
                  <strong>{{ ui.helpDampTitle }}</strong> {{ ui.helpDampBody }}
                </li>
              </ul>
            </section>

            <section>
              <h4 class="font-bold text-primary mb-1">{{ ui.helpSec3Title }}</h4>
              <ul class="list-disc pl-5 space-y-1 text-xs sm:text-sm">
                <li>{{ ui.helpCtrl1 }}</li>
                <li>{{ ui.helpCtrl2 }}</li>
                <li>{{ ui.helpCtrl3 }}</li>
                <li>{{ ui.helpCtrl4 }}</li>
              </ul>
            </section>

            <section class="pt-2 border-t border-base-300 text-xs opacity-80">
              <h4 class="font-bold text-base-content mb-1">{{ ui.creditsTitle }}</h4>
              <p>
                {{ ui.creditsBody }}
                <a
                  href="https://polyfork.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link link-primary"
                >Polyfork (lucas-martinic/polyfork-catalog)</a>:
                <code>lab-floor-tile.glb</code>,
                <code>lab-bench.glb</code>,
                <code>oscilloscope-bench-station.glb</code>,
                <code>lab-stool.glb</code>
                (CC BY 4.0).
              </p>
            </section>
          </div>

          <div class="modal-action mt-4">
            <button
              type="button"
              class="btn btn-primary btn-sm"
              @click="helpModalRef?.close()"
            >
              {{ ui.gotIt }}
            </button>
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
      <!-- Sidebar Header (Desktop) -->
      <div
        class="hidden lg:flex items-center justify-between px-3 py-2.5 bg-base-100 border-b border-base-300"
      >
        <div class="flex items-center gap-2 min-w-0">
          <Icon name="lucide:activity" class="h-4 w-4 text-primary shrink-0" />
          <span class="font-bold text-sm truncate">{{ ui.sidebarTitle }}</span>
        </div>
        <button
          type="button"
          class="btn btn-ghost btn-xs btn-circle"
          :title="ui.helpTitle"
          @click="openHelpModal"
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

      <!-- Panels Wrapper -->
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
            <!-- Preset Scenarios -->
            <div>
              <div class="text-[11px] font-semibold opacity-70 mb-1.5">
                {{ ui.presetsLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="activePreset === 'catastrophe' ? 'btn-error' : 'btn-outline'"
                  @click="applyPreset('catastrophe')"
                >
                  {{ ui.presetCatastrophe }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="activePreset === 'damper' ? 'btn-info' : 'btn-outline'"
                  @click="applyPreset('damper')"
                >
                  {{ ui.presetDamper }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="activePreset === 'lowfreq' ? 'btn-success' : 'btn-outline'"
                  @click="applyPreset('lowfreq')"
                >
                  {{ ui.presetLowFreq }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="activePreset === 'highfreq' ? 'btn-warning' : 'btn-outline'"
                  @click="applyPreset('highfreq')"
                >
                  {{ ui.presetHighFreq }}
                </button>
              </div>
            </div>

            <!-- Driving Frequency Ratio ω/ω₀ -->
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.paramRatio }} (ω / ω₀)</span>
                <span class="font-mono font-bold text-amber-600 dark:text-amber-400">
                  {{ omegaRatio.toFixed(2) }} ({{ omega.toFixed(2) }} rad/s)
                </span>
              </div>
              <input
                v-model.number="omegaRatio"
                type="range"
                min="0.15"
                max="2.50"
                step="0.01"
                class="range range-warning range-sm lg:range-xs w-full"
                @input="onParameterManualChange"
              />
              <div class="flex justify-between text-[10px] opacity-55 font-mono">
                <span>0.15</span>
                <button
                  type="button"
                  class="link link-hover text-amber-600 dark:text-amber-400 font-bold"
                  @click="snapToResonance"
                >
                  ω₀ (1.00)
                </button>
                <span>2.50</span>
              </div>
            </div>

            <!-- Damping Coefficient b -->
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.paramDamping }} (b)</span>
                <span class="font-mono font-bold text-violet-600 dark:text-violet-400">
                  {{ dampingB.toFixed(2) }} N·s/m
                </span>
              </div>
              <input
                v-model.number="dampingB"
                type="range"
                min="0.15"
                max="8.00"
                step="0.05"
                class="range range-secondary range-sm lg:range-xs w-full"
                @input="onParameterManualChange"
              />
            </div>

            <!-- Spring Constant k -->
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.paramSpringK }} (k)</span>
                <span class="font-mono font-bold text-sky-600 dark:text-sky-400">
                  {{ springK.toFixed(1) }} N/m
                </span>
              </div>
              <input
                v-model.number="springK"
                type="range"
                min="5"
                max="60"
                step="0.5"
                class="range range-info range-sm lg:range-xs w-full"
                @input="onParameterManualChange"
              />
            </div>

            <!-- Mass m -->
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.paramMass }} (m)</span>
                <span class="font-mono font-bold">
                  {{ massM.toFixed(2) }} kg
                </span>
              </div>
              <input
                v-model.number="massM"
                type="range"
                min="0.5"
                max="5.0"
                step="0.1"
                class="range range-primary range-sm lg:range-xs w-full"
                @input="onParameterManualChange"
              />
            </div>

            <!-- Driving Force Amplitude F₀ -->
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.paramForceF0 }} (F₀)</span>
                <span class="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {{ forceF0.toFixed(1) }} N
                </span>
              </div>
              <input
                v-model.number="forceF0"
                type="range"
                min="1"
                max="20"
                step="0.5"
                class="range range-success range-sm lg:range-xs w-full"
                @input="onParameterManualChange"
              />
            </div>

            <!-- Display Toggles -->
            <div class="pt-1 border-t border-base-300 grid grid-cols-2 gap-1.5 text-xs">
              <label class="label cursor-pointer justify-start gap-2 py-1 px-0">
                <input
                  v-model="showVectors"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-primary"
                />
                <span>{{ ui.toggleVectors }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-1 px-0">
                <input
                  v-model="showSteadyGhost"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-success"
                />
                <span>{{ ui.toggleSteadyGhost }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-1 px-0">
                <input
                  v-model="showWaveTrail"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-info"
                />
                <span>{{ ui.toggleWaveTrail }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-1 px-0">
                <input
                  v-model="showPhasor"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-warning"
                />
                <span>{{ ui.togglePhasor }}</span>
              </label>
            </div>

            <!-- Action Buttons -->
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
                <Icon
                  :name="isPaused ? 'lucide:play' : 'lucide:pause'"
                  class="h-3.5 w-3.5"
                />
                {{ isPaused ? ui.resume : ui.pause }}
              </button>
            </div>
            <button
              type="button"
              class="btn btn-outline btn-secondary btn-sm lg:btn-xs w-full gap-1"
              @click="toggleAutoSweep"
            >
              <Icon name="lucide:scan-line" class="h-3.5 w-3.5" />
              {{ isAutoSweeping ? ui.stopAutoSweep : ui.startAutoSweep }}
            </button>
          </div>
        </div>

        <!-- PANEL 2: Analysis Chart Panel -->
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
            <div class="flex items-center gap-2">
              <select
                v-model="selectedChartMode"
                class="select select-bordered select-sm lg:select-xs w-full"
              >
                <option value="response">{{ ui.chartOptResponse }}</option>
                <option value="phase">{{ ui.chartOptPhase }}</option>
                <option value="displacement">{{ ui.chartOptDisplacement }}</option>
              </select>
            </div>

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
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'data' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.dataPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <div class="overflow-x-auto">
              <table class="table table-xs w-full">
                <tbody>
                  <tr>
                    <td>{{ ui.dataTime }}</td>
                    <td class="font-mono text-right">{{ currentData.t.toFixed(2) }} s</td>
                  </tr>
                  <tr>
                    <td>{{ ui.dataX }}</td>
                    <td class="font-mono text-right text-sky-600 dark:text-sky-400">
                      {{ currentData.x.toFixed(3) }} m
                    </td>
                  </tr>
                  <tr>
                    <td>{{ ui.dataXSteady }}</td>
                    <td class="font-mono text-right text-emerald-600 dark:text-emerald-400">
                      {{ currentData.xSteady.toFixed(3) }} m
                    </td>
                  </tr>
                  <tr>
                    <td>{{ ui.dataV }}</td>
                    <td class="font-mono text-right">{{ currentData.v.toFixed(3) }} m/s</td>
                  </tr>
                  <tr>
                    <td>{{ ui.dataFDrive }}</td>
                    <td class="font-mono text-right text-amber-600 dark:text-amber-400">
                      {{ currentData.fDrive.toFixed(2) }} N
                    </td>
                  </tr>
                  <tr>
                    <td>{{ ui.dataEnergy }}</td>
                    <td class="font-mono text-right">{{ currentData.energy.toFixed(3) }} J</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Oscillator Characteristics Summary -->
            <div
              class="grid grid-cols-2 gap-1.5 text-[11px] font-mono bg-base-200/70 rounded-lg p-2 border border-base-300"
            >
              <div>
                <span class="opacity-65">ω₀:</span>
                <span class="font-bold ml-1">{{ omega0.toFixed(2) }} rad/s</span>
              </div>
              <div>
                <span class="opacity-65">ω:</span>
                <span class="font-bold ml-1">{{ omega.toFixed(2) }} rad/s</span>
              </div>
              <div>
                <span class="opacity-65">A(ω):</span>
                <span class="font-bold ml-1 text-sky-600 dark:text-sky-400">
                  {{ steadyAmplitude.toFixed(3) }} m
                </span>
              </div>
              <div>
                <span class="opacity-65">Aₘₐₓ:</span>
                <span class="font-bold ml-1 text-rose-500">
                  {{ peakAmplitude.toFixed(3) }} m
                </span>
              </div>
              <div>
                <span class="opacity-65">δ:</span>
                <span class="font-bold ml-1 text-amber-600 dark:text-amber-400">
                  {{ phaseLagDeg.toFixed(1) }}°
                </span>
              </div>
              <div>
                <span class="opacity-65">ζ / Q:</span>
                <span class="font-bold ml-1">{{ dampingRatio.toFixed(2) }} / {{ qualityFactorText }}</span>
              </div>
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
 * Forced Oscillation & Resonance 3D Simulation
 *
 * Models a vertically suspended damped mass–spring oscillator driven by a
 * sinusoidal motor arm:  m ẍ + b ẋ + k x = F₀ cos(ωt).
 * Uses RK4 sub-stepping synced to a cannon-es rigid body for accurate
 * transient + steady-state trajectories, paired with live phasor visualization
 * and Chart.js amplitude/phase response curves.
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
type ChartMode = "response" | "phase" | "displacement";
type PresetKey = "catastrophe" | "damper" | "lowfreq" | "highfreq" | "custom";

interface SimLogEntry {
  t: number;
  x: number;
  xSteady: number;
  v: number;
  a: number;
  fDrive: number;
  fDriveScaled: number;
  energy: number;
  omega: number;
  omega0: number;
  ratio: number;
  deltaDeg: number;
  steadyA: number;
  b: number;
  k: number;
  m: number;
  f0: number;
}

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const FIXED_DT = 1 / 60;
const RK4_SUBSTEPS = 8;
const MAX_LOG_FRAMES = 2400;
const TRAIL_LENGTH = 160;
const VISUAL_CLAMP_M = 2.05;
const DRIVER_BASE_Y = 2.65;
const DRIVER_STROKE_M = 0.28;

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        loadingEnv: "正在初始化 3D 模擬環境...",
        loadingAssets: "正在載入 3D 實驗室模型...",
        assetFallback: "部分 3D 模型未載入，已改用備用幾何體。",
        hudTitle: "受迫振動與共振",
        hudTime: "時間 t",
        autoSweepTitle: "自動掃描驅動頻率 ω/ω₀",
        sweepOn: "掃頻中",
        sweepOff: "自動掃頻",
        resume: "繼續",
        pause: "暫停",
        restart: "重置 / 開始",
        startAutoSweep: "開始自動掃頻比較 (0.2 → 2.2)",
        stopAutoSweep: "停止自動掃頻",
        togglePhasorTitle: "切換相位旋轉向量 (Phasor)",
        phasorShort: "相位圖",
        phasorTitle: "旋轉向量 Phasor",
        resetCamera: "重設 3D 相機",
        helpTitle: "物理說明與操作指南",
        dragResizeTitle: "拖曳以調整側邊欄寬度",
        sidebarTitle: "受迫振動與共振",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        presetsLabel: "預設場景",
        presetCatastrophe: "共振災難（低阻尼）",
        presetDamper: "高阻尼避震器",
        presetLowFreq: "低頻同相區",
        presetHighFreq: "高頻反相區",
        paramRatio: "驅動頻率比",
        paramDamping: "阻尼係數",
        paramSpringK: "彈簧常數",
        paramMass: "質塊質量",
        paramForceF0: "驅動力振幅",
        toggleVectors: "受力向量",
        toggleSteadyGhost: "穩態參考",
        toggleWaveTrail: "波形軌跡",
        togglePhasor: "旋轉向量圖",
        chartOptResponse: "振幅響應曲線 A(ω)",
        chartOptPhase: "相位差曲線 δ(ω)",
        chartOptDisplacement: "時間序列 x(t) 暫態／穩態",
        exportChartCsv: "匯出圖表 CSV",
        exportSimCsv: "匯出完整模擬數據 CSV",
        loggedFrames: "已記錄幀數",
        dataTime: "模擬時間 t",
        dataX: "實際位移 x(t)",
        dataXSteady: "穩態預測 xₚ(t)",
        dataV: "速度 v(t)",
        dataFDrive: "驅動力 F(t)",
        dataEnergy: "力學能 E",
        legendDrive: "驅動臂 / F₀",
        legendMass: "質塊 x(t)",
        legendSteady: "穩態 xₚ(t)",
        visualClampedBadge: "視覺振幅已夾限（數值精確）",
        badgeLow: "低頻同相",
        badgeResonance: "共振峰",
        badgeHigh: "高頻反相",
        chartDescResponse:
          "實線為目前阻尼 b 的穩態振幅曲線，虛線為低阻尼對照組；橘色圓點代表當前操作頻率。",
        chartDescPhase:
          "隨著頻率跨過自然頻率 ω₀，位移相位落後 δ 由 0° 漸變至 180°，共振處恰為 90°。",
        chartDescTime:
          "比較實際位移 x(t)（含暫態拍振衰減）、理論穩態 xₚ(t) 與等效靜位移 F(t)/k 的相位落後。",
        axisRatio: "頻率比 ω / ω₀",
        axisAmp: "穩態振幅 A (m)",
        axisPhase: "相位落後 δ (°)",
        axisTime: "時間 t (s)",
        axisDisp: "位移 x (m)",
        dsCurrentAmp: "目前阻尼 A(ω)",
        dsRefAmp: "低阻尼對照 (b = 0.3)",
        dsCurrentPoint: "目前操作點",
        dsPhaseCurve: "相位差 δ(ω)",
        dsActualX: "實際位移 x(t)",
        dsSteadyX: "穩態預測 xₚ(t)",
        dsDriveScaled: "驅動力 F(t)/k",
        modalTitle: "物理概念：受迫振動與共振",
        helpSec1Title: "1. 運動方程式",
        helpSec1Body:
          "當阻尼彈簧質塊系統受到週期性外力 F(t) = F₀ cos(ωt) 驅動時，運動方程式為：",
        helpSec1Note:
          "完整解包含會隨時間指數衰減的「暫態解」與與外力同頻率振盪的「穩態解」。本模擬使用 RK4 數值積分呈現暫態到穩態的過渡。",
        helpSec2Title: "2. 穩態振幅與相位落後",
        helpSec2Body:
          "當時間足夠長、暫態衰減完畢後，質塊以驅動角頻率 ω 做穩態簡諧運動 xₚ(t) = A(ω) cos(ωt − δ)：",
        helpLowFreqTitle: "低頻區 (ω ≪ ω₀)：",
        helpLowFreqBody: "振幅接近靜位移 F₀/k，位移與驅動力幾乎同相 (δ ≈ 0°)。",
        helpResTitle: "共振區 (ω ≈ ω₀)：",
        helpResBody: "相位落後恰為 90° (π/2)，阻尼越小共振峰越尖銳，振幅可急劇放大。",
        helpHighFreqTitle: "高頻區 (ω ≫ ω₀)：",
        helpHighFreqBody: "慣性主導使振幅趨近 0，位移與驅動力幾乎反相 (δ → 180°)。",
        helpDampTitle: "阻尼的角色：",
        helpDampBody: "真實系統中的阻尼限制了共振峰高度，並使峰值頻率略低於自然頻率 ω₀。",
        helpSec3Title: "3. 操作建議",
        helpCtrl1: "點擊「共振災難（低阻尼）」後重置，觀察暫態振幅如何逐步被外力「灌大」。",
        helpCtrl2: "切換至「自動掃頻」，可即時看見質塊跨過 ω/ω₀ = 1 時振幅劇增與相位翻轉 180°。",
        helpCtrl3: "在圖表面板切換「振幅響應」、「相位差」與「時間序列」，對照左下角的 Phasor 旋轉向量。",
        helpCtrl4: "用滑鼠拖曳或手指滑動 3D 畫面可旋轉視角，滾輪／雙指縮放。",
        creditsTitle: "4. 3D 資產致謝 (CC BY 4.0)",
        creditsBody: "本場景重用以下本地託管的低多邊形免費資產：",
        gotIt: "了解！",
        close: "關閉",
      }
    : {
        loadingEnv: "Initializing 3D environment...",
        loadingAssets: "Loading 3D lab assets...",
        assetFallback: "Some 3D models failed to load; using fallback geometry.",
        hudTitle: "Forced Oscillation",
        hudTime: "Time t",
        autoSweepTitle: "Auto-sweep driving ratio ω/ω₀",
        sweepOn: "Sweeping",
        sweepOff: "Auto Sweep",
        resume: "Resume",
        pause: "Pause",
        restart: "Restart / Start",
        startAutoSweep: "Start Auto Frequency Sweep (0.2 → 2.2)",
        stopAutoSweep: "Stop Auto Sweep",
        togglePhasorTitle: "Toggle Phasor Diagram",
        phasorShort: "Phasor",
        phasorTitle: "Phasor Diagram",
        resetCamera: "Reset 3D Camera",
        helpTitle: "Physics Guide & Controls",
        dragResizeTitle: "Drag to resize sidebar",
        sidebarTitle: "Forced Oscillation & Resonance",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        presetsLabel: "Presets",
        presetCatastrophe: "Resonance (Low b)",
        presetDamper: "Heavy Damper",
        presetLowFreq: "Low Freq (In-Phase)",
        presetHighFreq: "High Freq (Out-Phase)",
        paramRatio: "Freq Ratio",
        paramDamping: "Damping",
        paramSpringK: "Spring Constant",
        paramMass: "Mass",
        paramForceF0: "Drive Force Amp",
        toggleVectors: "Force Vectors",
        toggleSteadyGhost: "Steady Marker",
        toggleWaveTrail: "Wave Trail",
        togglePhasor: "Phasor Dial",
        chartOptResponse: "Amplitude Response A(ω)",
        chartOptPhase: "Phase Lag δ(ω)",
        chartOptDisplacement: "Time Series x(t) Transient/Steady",
        exportChartCsv: "Export Chart CSV",
        exportSimCsv: "Export Full Sim Data CSV",
        loggedFrames: "Logged Frames",
        dataTime: "Time t",
        dataX: "Actual x(t)",
        dataXSteady: "Steady xₚ(t)",
        dataV: "Velocity v(t)",
        dataFDrive: "Drive Force F(t)",
        dataEnergy: "Mech Energy E",
        legendDrive: "Driver / F₀",
        legendMass: "Mass x(t)",
        legendSteady: "Steady xₚ(t)",
        visualClampedBadge: "Visual Clamped (Math Exact)",
        badgeLow: "In-Phase",
        badgeResonance: "Resonance",
        badgeHigh: "Out-of-Phase",
        chartDescResponse:
          "Solid line shows A(ω) for the current damping b; dashed line shows a low-damping reference. Amber dot marks your active ratio.",
        chartDescPhase:
          "Phase lag δ transitions smoothly from 0° to 180° across ω₀, crossing exactly 90° at resonance.",
        chartDescTime:
          "Compare actual x(t) (with transient decay), steady-state xₚ(t), and static-equivalent drive F(t)/k.",
        axisRatio: "Frequency Ratio ω / ω₀",
        axisAmp: "Steady Amplitude A (m)",
        axisPhase: "Phase Lag δ (°)",
        axisTime: "Time t (s)",
        axisDisp: "Displacement x (m)",
        dsCurrentAmp: "Current A(ω)",
        dsRefAmp: "Low-damping Ref (b = 0.3)",
        dsCurrentPoint: "Active Point",
        dsPhaseCurve: "Phase Lag δ(ω)",
        dsActualX: "Actual x(t)",
        dsSteadyX: "Steady xₚ(t)",
        dsDriveScaled: "Drive F(t)/k",
        modalTitle: "Physics Guide: Forced Oscillation & Resonance",
        helpSec1Title: "1. Equation of Motion",
        helpSec1Body:
          "A damped mass–spring system driven by a periodic external force F(t) = F₀ cos(ωt) obeys:",
        helpSec1Note:
          "The full solution combines an exponentially decaying transient part and a steady-state oscillation at frequency ω. This lab integrates the ODE via RK4 sub-steps to show the full transition.",
        helpSec2Title: "2. Steady-State Amplitude & Phase Lag",
        helpSec2Body:
          "After the transient dies out, the mass oscillates steadily as xₚ(t) = A(ω) cos(ωt − δ):",
        helpLowFreqTitle: "Below Resonance (ω ≪ ω₀):",
        helpLowFreqBody: "Amplitude approaches F₀/k and displacement stays nearly in phase with F(t) (δ ≈ 0°).",
        helpResTitle: "At Resonance (ω ≈ ω₀):",
        helpResBody: "Phase lag hits 90° (π/2). Smaller damping produces a sharper, taller resonance peak.",
        helpHighFreqTitle: "Above Resonance (ω ≫ ω₀):",
        helpHighFreqBody: "Inertia dominates, shrinking amplitude toward 0 as phase lag approaches 180°.",
        helpDampTitle: "Role of Damping:",
        helpDampBody: "Real-world damping limits peak amplitude and shifts the peak slightly below ω₀.",
        helpSec3Title: "3. Tips for Exploration",
        helpCtrl1: "Try 'Resonance (Low b)' and hit Restart to watch amplitude build up from rest.",
        helpCtrl2: "Enable 'Auto Sweep' to see amplitude surge and phase flip across ω/ω₀ = 1.",
        helpCtrl3: "Switch between Amplitude Response, Phase Lag, and Time Series while watching the live Phasor dial.",
        helpCtrl4: "Drag to orbit the 3D scene and scroll/pinch to zoom.",
        creditsTitle: "4. 3D Asset Credits (CC BY 4.0)",
        creditsBody: "Locally hosted low-poly assets reused from ",
        gotIt: "Got it!",
        close: "Close",
      },
);

// Reactive Layout & UI State
const isClient = ref(false);
const isLoadingAssets = ref(false);
const assetFallbackUsed = ref(false);
const sidebarWidth = ref(350);
const activeMobileTab = ref<MobilePanelTab>("control");
const isPaused = ref(false);
const isAutoSweeping = ref(false);
const showVectors = ref(true);
const showSteadyGhost = ref(true);
const showWaveTrail = ref(true);
const showPhasor = ref(true);
const selectedChartMode = ref<ChartMode>("response");
const activePreset = ref<PresetKey>("catastrophe");
const isVisuallyClamped = ref(false);

// Physical Parameters
const omegaRatio = ref(1.0);
const dampingB = ref(0.45);
const springK = ref(16.0);
const massM = ref(1.0);
const forceF0 = ref(5.0);

// Derived Oscillator Quantities
const omega0 = computed(() => Math.sqrt(springK.value / massM.value));
const omega = computed(() => omegaRatio.value * omega0.value);
const dampingRatio = computed(
  () => dampingB.value / (2 * Math.sqrt(springK.value * massM.value)),
);
const qualityFactor = computed(() =>
  dampingB.value > 0
    ? Math.sqrt(springK.value * massM.value) / dampingB.value
    : Infinity,
);
const qualityFactorText = computed(() =>
  Number.isFinite(qualityFactor.value) ? qualityFactor.value.toFixed(2) : "∞",
);

const computeSteadyResponse = (
  ratio: number,
  bVal: number,
  kVal: number,
  mVal: number,
  f0Val: number,
) => {
  const w0 = Math.sqrt(kVal / mVal);
  const w = ratio * w0;
  const term1 = w0 * w0 - w * w;
  const term2 = (bVal * w) / mVal;
  const amp = f0Val / mVal / Math.sqrt(term1 * term1 + term2 * term2);
  const delta = Math.atan2(term2, term1); // [0, pi]
  return { amp, delta, deltaDeg: (delta * 180) / Math.PI };
};

const steadyAmplitude = computed(
  () =>
    computeSteadyResponse(
      omegaRatio.value,
      dampingB.value,
      springK.value,
      massM.value,
      forceF0.value,
    ).amp,
);
const phaseLagRad = computed(
  () =>
    computeSteadyResponse(
      omegaRatio.value,
      dampingB.value,
      springK.value,
      massM.value,
      forceF0.value,
    ).delta,
);
const phaseLagDeg = computed(() => (phaseLagRad.value * 180) / Math.PI);

const peakAmplitude = computed(() => {
  const z = dampingRatio.value;
  if (z >= 1 / Math.SQRT2) {
    return forceF0.value / springK.value;
  }
  const rPeak = Math.sqrt(Math.max(0, 1 - 2 * z * z));
  return computeSteadyResponse(
    rPeak,
    dampingB.value,
    springK.value,
    massM.value,
    forceF0.value,
  ).amp;
});

const resonanceBadge = computed(() => {
  if (omegaRatio.value < 0.85) return ui.value.badgeLow;
  if (omegaRatio.value <= 1.15) return ui.value.badgeResonance;
  return ui.value.badgeHigh;
});

const chartExplanation = computed(() => {
  if (selectedChartMode.value === "response") return ui.value.chartDescResponse;
  if (selectedChartMode.value === "phase") return ui.value.chartDescPhase;
  return ui.value.chartDescTime;
});

// Live Simulation State
const simState = reactive({
  t: 0,
  phi: 0, // Accumulated driving phase ∫ω dt
  x: 0,
  v: 0,
  a: 0,
});

const currentData = reactive({
  t: 0,
  x: 0,
  xSteady: 0,
  v: 0,
  fDrive: 0,
  energy: 0,
});

const simLogs = ref<SimLogEntry[]>([]);
let frameCounter = 0;

// Refs
const canvasContainer = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const phasorCanvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);
const helpModalRef = ref<HTMLDialogElement | null>(null);

// Three.js & Cannon-es handles
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let animationFrameId = 0;
let cannonWorld: CANNON.World | null = null;
let massBody: CANNON.Body | null = null;
let chartInstance: Chart | null = null;

// Dynamic 3D Meshes
let driverPlateMesh: THREE.Mesh | null = null;
let flywheelGroup: THREE.Group | null = null;
let connectingRodMesh: THREE.Mesh | null = null;
let massMesh: THREE.Mesh | null = null;
let steadyGhostMesh: THREE.Mesh | null = null;
let springLine: THREE.Line | null = null;
let springPositions: Float32Array | null = null;
let damperPistonMesh: THREE.Mesh | null = null;
let driveArrow: THREE.ArrowHelper | null = null;
let velArrow: THREE.ArrowHelper | null = null;
let massTrailLine: THREE.Line | null = null;
let driveTrailLine: THREE.Line | null = null;
let massTrailBuf: number[] = [];
let driveTrailBuf: number[] = [];
const loadedModels: NormalizedPolyforkModel[] = [];

const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

// Helpers
const clampSidebarWidth = (w: number) => {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return w;
  const maxDynamic = Math.max(
    MIN_SIDEBAR_WIDTH,
    Math.min(MAX_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH),
  );
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(maxDynamic, w));
};

const openHelpModal = () => {
  helpModalRef.value?.showModal();
};

const onParameterManualChange = () => {
  activePreset.value = "custom";
  isAutoSweeping.value = false;
  updateChart();
};

const snapToResonance = () => {
  omegaRatio.value = 1.0;
  onParameterManualChange();
};

const togglePause = () => {
  isPaused.value = !isPaused.value;
  if (isPaused.value) updateChart();
};

const toggleAutoSweep = () => {
  isAutoSweeping.value = !isAutoSweeping.value;
  if (isAutoSweeping.value) {
    if (omegaRatio.value >= 2.18) omegaRatio.value = 0.2;
    isPaused.value = false;
  }
};

const applyPreset = (preset: Exclude<PresetKey, "custom">) => {
  activePreset.value = preset;
  isAutoSweeping.value = false;
  if (preset === "catastrophe") {
    dampingB.value = 0.3;
    springK.value = 16;
    massM.value = 1.0;
    forceF0.value = 3.5;
    omegaRatio.value = 1.0;
  } else if (preset === "damper") {
    dampingB.value = 5.5;
    springK.value = 16;
    massM.value = 1.0;
    forceF0.value = 6.0;
    omegaRatio.value = 1.0;
  } else if (preset === "lowfreq") {
    dampingB.value = 0.7;
    springK.value = 16;
    massM.value = 1.0;
    forceF0.value = 6.0;
    omegaRatio.value = 0.4;
  } else if (preset === "highfreq") {
    dampingB.value = 0.7;
    springK.value = 16;
    massM.value = 1.0;
    forceF0.value = 6.0;
    omegaRatio.value = 2.0;
  }
  resetSimulation();
};

// Physics: Cannon-es + RK4 Sub-stepping
const initPhysics = () => {
  cannonWorld = new CANNON.World({
    gravity: new CANNON.Vec3(0, 0, 0),
  });
  cannonWorld.broadphase = new CANNON.NaiveBroadphase();

  massBody = new CANNON.Body({
    mass: massM.value,
    shape: new CANNON.Box(new CANNON.Vec3(0.45, 0.32, 0.45)),
    position: new CANNON.Vec3(0, 0, 0),
  });
  cannonWorld.addBody(massBody);
};

const accelerationAt = (x: number, v: number, phi: number) => {
  const fDrive = forceF0.value * Math.cos(phi);
  return (fDrive - dampingB.value * v - springK.value * x) / massM.value;
};

const stepSimulation = () => {
  if (isAutoSweeping.value) {
    omegaRatio.value = Math.min(2.2, omegaRatio.value + FIXED_DT * 0.1);
    if (omegaRatio.value >= 2.2) {
      isAutoSweeping.value = false;
    }
  }

  const w = omega.value;
  const h = FIXED_DT / RK4_SUBSTEPS;
  let { x, v, phi } = simState;

  for (let i = 0; i < RK4_SUBSTEPS; i++) {
    const k1x = v;
    const k1v = accelerationAt(x, v, phi);

    const k2x = v + 0.5 * h * k1v;
    const k2v = accelerationAt(x + 0.5 * h * k1x, v + 0.5 * h * k1v, phi + 0.5 * h * w);

    const k3x = v + 0.5 * h * k2v;
    const k3v = accelerationAt(x + 0.5 * h * k2x, v + 0.5 * h * k2v, phi + 0.5 * h * w);

    const k4x = v + h * k3v;
    const k4v = accelerationAt(x + h * k3x, v + h * k3v, phi + h * w);

    x += (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    v += (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    phi += h * w;
  }

  simState.t += FIXED_DT;
  simState.phi = phi;
  simState.x = x;
  simState.v = v;
  simState.a = accelerationAt(x, v, phi);

  // Sync to Cannon-es rigid body
  if (massBody && cannonWorld) {
    massBody.mass = massM.value;
    massBody.updateMassProperties();
    massBody.position.set(0, x, 0);
    massBody.velocity.set(0, v, 0);
    cannonWorld.step(FIXED_DT);
  }

  const fDrive = forceF0.value * Math.cos(phi);
  const steadyResp = computeSteadyResponse(
    omegaRatio.value,
    dampingB.value,
    springK.value,
    massM.value,
    forceF0.value,
  );
  const xSteady = steadyResp.amp * Math.cos(phi - steadyResp.delta);
  const energy = 0.5 * massM.value * v * v + 0.5 * springK.value * x * x;

  currentData.t = simState.t;
  currentData.x = x;
  currentData.xSteady = xSteady;
  currentData.v = v;
  currentData.fDrive = fDrive;
  currentData.energy = energy;

  logFrame({
    t: simState.t,
    x,
    xSteady,
    v,
    a: simState.a,
    fDrive,
    fDriveScaled: fDrive / springK.value,
    energy,
    omega: w,
    omega0: omega0.value,
    ratio: omegaRatio.value,
    deltaDeg: steadyResp.deltaDeg,
    steadyA: steadyResp.amp,
    b: dampingB.value,
    k: springK.value,
    m: massM.value,
    f0: forceF0.value,
  });

  frameCounter++;
  if (frameCounter % 4 === 0) {
    updateChart();
  }
};

const clearLogs = () => {
  simLogs.value = [];
  massTrailBuf = [];
  driveTrailBuf = [];
};

const logFrame = (entry: SimLogEntry) => {
  simLogs.value.push(entry);
  if (simLogs.value.length > MAX_LOG_FRAMES) {
    simLogs.value.shift();
  }
};

const resetSimulation = () => {
  simState.t = 0;
  simState.phi = 0;
  simState.x = 0;
  simState.v = 0;
  simState.a = accelerationAt(0, 0, 0);
  currentData.t = 0;
  currentData.x = 0;
  currentData.xSteady = steadyAmplitude.value * Math.cos(-phaseLagRad.value);
  currentData.v = 0;
  currentData.fDrive = forceF0.value;
  currentData.energy = 0;
  frameCounter = 0;
  isVisuallyClamped.value = false;
  clearLogs();
  if (massBody) {
    massBody.position.set(0, 0, 0);
    massBody.velocity.set(0, 0, 0);
  }
  updateThreeVisuals();
  drawPhasorCanvas();
  updateChart();
};

// Three.js Scene
const initThree = () => {
  if (!canvasContainer.value || !canvasRef.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);
  scene.fog = new THREE.Fog(0x0b1220, 14, 34);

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
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 4.2;
  controls.maxDistance = 20;
  controls.maxPolarAngle = Math.PI * 0.56;
  controls.target.set(0.7, 0.4, 0);
  resetCameraView();

  // Lighting
  const hemiLight = new THREE.HemisphereLight(0xcbe2ff, 0x1e293b, 0.9);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.35);
  dirLight.position.set(5, 9, 6);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 25;
  dirLight.shadow.camera.left = -6;
  dirLight.shadow.camera.right = 6;
  dirLight.shadow.camera.top = 6;
  dirLight.shadow.camera.bottom = -4;
  scene.add(dirLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
  rimLight.position.set(-5, 3, -5);
  scene.add(rimLight);

  // Subtle floor grid
  const grid = new THREE.GridHelper(24, 24, 0x334155, 0x1e293b);
  grid.position.y = -2.6;
  scene.add(grid);

  const floorGeo = new THREE.PlaneGeometry(36, 36);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.9,
    metalness: 0.1,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.62;
  floor.receiveShadow = true;
  scene.add(floor);

  buildApparatus();
};

const buildApparatus = () => {
  if (!scene) return;

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.35,
    metalness: 0.72,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.65,
  });

  // Heavy Base Plinth & Vertical Gantry Columns
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 1.8), darkMetalMat);
  base.position.set(0, -2.48, 0);
  base.receiveShadow = true;
  base.castShadow = true;
  scene.add(base);

  const colGeo = new THREE.CylinderGeometry(0.08, 0.08, 6.2, 16);
  const leftCol = new THREE.Mesh(colGeo, metalMat);
  leftCol.position.set(-1.3, 0.62, 0);
  leftCol.castShadow = true;
  scene.add(leftCol);

  const rightCol = new THREE.Mesh(colGeo, metalMat);
  rightCol.position.set(1.3, 0.62, 0);
  rightCol.castShadow = true;
  scene.add(rightCol);

  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.22, 0.5), darkMetalMat);
  topBeam.position.set(0, 3.68, 0);
  topBeam.castShadow = true;
  scene.add(topBeam);

  // Equilibrium reference dashed line x = 0
  const eqPoints = [new THREE.Vector3(-1.25, 0, 0), new THREE.Vector3(4.5, 0, 0)];
  const eqGeo = new THREE.BufferGeometry().setFromPoints(eqPoints);
  const eqMat = new THREE.LineDashedMaterial({
    color: 0x64748b,
    dashSize: 0.14,
    gapSize: 0.1,
    transparent: true,
    opacity: 0.7,
  });
  const eqLine = new THREE.Line(eqGeo, eqMat);
  eqLine.computeLineDistances();
  scene.add(eqLine);

  // Vertical ruler ticks (-2 to +2 m)
  const tickMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
  for (let m = -2; m <= 2; m++) {
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(m === 0 ? 0.22 : 0.12, 0.02, 0.02),
      tickMat,
    );
    tick.position.set(-1.12, m, 0);
    scene.add(tick);
  }

  // Motorized Rotating Flywheel (Eccentric Crank)
  flywheelGroup = new THREE.Group();
  flywheelGroup.position.set(0, 3.35, 0.12);
  const disk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.1, 28),
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.8,
    }),
  );
  disk.rotation.x = Math.PI / 2;
  flywheelGroup.add(disk);

  const pin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.18, 16),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    }),
  );
  pin.rotation.x = Math.PI / 2;
  pin.position.set(DRIVER_STROKE_M, 0, 0.06);
  flywheelGroup.add(pin);
  scene.add(flywheelGroup);

  // Connecting rod
  connectingRodMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.8, 12),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35, metalness: 0.6 }),
  );
  scene.add(connectingRodMesh);

  // Reciprocating Driver Plate
  driverPlateMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.12, 0.48),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xb45309,
      emissiveIntensity: 0.3,
      roughness: 0.35,
      metalness: 0.45,
    }),
  );
  driverPlateMesh.position.set(0, DRIVER_BASE_Y, 0);
  driverPlateMesh.castShadow = true;
  scene.add(driverPlateMesh);

  // Helical Spring (Pre-allocated vertex buffer)
  const springSegments = 160;
  springPositions = new Float32Array((springSegments + 1) * 3);
  const springGeo = new THREE.BufferGeometry();
  springGeo.setAttribute("position", new THREE.BufferAttribute(springPositions, 3));
  springLine = new THREE.Line(
    springGeo,
    new THREE.LineBasicMaterial({ color: 0x38bdf8, linewidth: 2 }),
  );
  scene.add(springLine);

  // Dashpot / Damper Cylinder (Right side of spring)
  const damperHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 1.35, 16),
    new THREE.MeshStandardMaterial({
      color: 0x7c3aed,
      transparent: true,
      opacity: 0.45,
      roughness: 0.25,
      metalness: 0.3,
    }),
  );
  damperHousing.position.set(0.32, 1.45, 0);
  scene.add(damperHousing);

  damperPistonMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 1.6, 12),
    metalMat,
  );
  damperPistonMesh.position.set(0.32, 0.8, 0);
  scene.add(damperPistonMesh);

  // Main Mass Block
  massMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.64, 0.72),
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.22,
      roughness: 0.32,
      metalness: 0.35,
    }),
  );
  massMesh.castShadow = true;
  massMesh.receiveShadow = true;
  scene.add(massMesh);

  // Steady-state Ghost Marker
  steadyGhostMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.96, 0.08, 0.78),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.65,
    }),
  );
  scene.add(steadyGhostMesh);

  // Force & Velocity Arrows
  driveArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(-0.62, 0, 0),
    0.8,
    0xfbbf24,
    0.18,
    0.11,
  );
  scene.add(driveArrow);

  velArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0.62, 0, 0),
    0.8,
    0x34d399,
    0.18,
    0.11,
  );
  scene.add(velArrow);

  // Scrolling 3D Wave Trails (x(t) & driver F(t))
  const mTrailGeo = new THREE.BufferGeometry();
  mTrailGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array(TRAIL_LENGTH * 3), 3),
  );
  massTrailLine = new THREE.Line(
    mTrailGeo,
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 }),
  );
  scene.add(massTrailLine);

  const dTrailGeo = new THREE.BufferGeometry();
  dTrailGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array(TRAIL_LENGTH * 3), 3),
  );
  driveTrailLine = new THREE.Line(
    dTrailGeo,
    new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.6 }),
  );
  scene.add(driveTrailLine);
};

const loadPolyforkAssets = async () => {
  if (!scene) return;
  isLoadingAssets.value = true;
  let anyFallback = false;

  const jobs = [
    {
      url: "/models/polyfork/oscilloscope-bench-station.glb",
      targetHeight: 1.55,
      pos: new THREE.Vector3(-3.8, -2.6, -1.6),
      rotY: 0.45,
      fallbackSize: [1.5, 1.4, 0.9] as [number, number, number],
    },
    {
      url: "/models/polyfork/lab-bench.glb",
      targetHeight: 1.1,
      pos: new THREE.Vector3(3.8, -2.6, -2.2),
      rotY: -0.35,
      fallbackSize: [2.0, 1.0, 0.9] as [number, number, number],
    },
    {
      url: "/models/polyfork/lab-stool.glb",
      targetHeight: 0.8,
      pos: new THREE.Vector3(3.4, -2.6, -0.9),
      rotY: 0.2,
      fallbackSize: [0.5, 0.8, 0.5] as [number, number, number],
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
        new THREE.BoxGeometry(j.fallbackSize[0], j.fallbackSize[1], j.fallbackSize[2]),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 }),
        true,
      );
    }
    model.object.position.copy(j.pos);
    scene.add(model.object);
    loadedModels.push(model);
  });

  assetFallbackUsed.value = anyFallback;
  isLoadingAssets.value = false;
};

const updateSpringGeometry = (topY: number, bottomY: number) => {
  if (!springLine || !springPositions) return;
  const segments = springPositions.length / 3 - 1;
  const coils = 10;
  const radius = 0.19;
  const xOffset = -0.18;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const y = THREE.MathUtils.lerp(topY, bottomY, t);
    let envelope = 1;
    if (t < 0.08) envelope = t / 0.08;
    else if (t > 0.92) envelope = (1 - t) / 0.08;

    const angle = t * coils * Math.PI * 2;
    springPositions[i * 3] = xOffset + Math.cos(angle) * radius * envelope;
    springPositions[i * 3 + 1] = y;
    springPositions[i * 3 + 2] = Math.sin(angle) * radius * envelope;
  }

  const attr = springLine.geometry.getAttribute("position") as THREE.BufferAttribute;
  attr.needsUpdate = true;
};

const updateThreeVisuals = () => {
  const rawX = simState.x;
  const clamped = Math.abs(rawX) > VISUAL_CLAMP_M;
  isVisuallyClamped.value = clamped;
  const visualX = THREE.MathUtils.clamp(rawX, -VISUAL_CLAMP_M, VISUAL_CLAMP_M);
  const steadyVisual = THREE.MathUtils.clamp(
    currentData.xSteady,
    -VISUAL_CLAMP_M,
    VISUAL_CLAMP_M,
  );

  // Driver crank & plate
  const driveCos = Math.cos(simState.phi);
  const driveY = DRIVER_BASE_Y + DRIVER_STROKE_M * driveCos;

  if (flywheelGroup) {
    flywheelGroup.rotation.z = Math.PI / 2 - simState.phi;
  }
  if (driverPlateMesh) {
    driverPlateMesh.position.y = driveY;
  }
  if (connectingRodMesh) {
    const pinX = DRIVER_STROKE_M * Math.sin(simState.phi);
    const pinY = 3.35 + DRIVER_STROKE_M * Math.cos(simState.phi);
    const midX = pinX * 0.5;
    const midY = (pinY + driveY) * 0.5;
    const dx = -pinX;
    const dy = driveY - pinY;
    const len = Math.sqrt(dx * dx + dy * dy);
    connectingRodMesh.position.set(midX, midY, 0.14);
    connectingRodMesh.scale.set(1, len / 0.8, 1);
    connectingRodMesh.rotation.z = Math.atan2(dy, dx) + Math.PI / 2;
  }

  // Mass & steady ghost
  if (massMesh) {
    massMesh.position.y = visualX;
    const scaleBoost = 0.85 + Math.min(0.45, massM.value * 0.08);
    massMesh.scale.set(scaleBoost, 1, scaleBoost);
    const mat = massMesh.material as THREE.MeshStandardMaterial;
    const energyHue = Math.min(1, Math.abs(rawX) / 2.2);
    mat.color.setHSL(0.55 - energyHue * 0.52, 0.85, 0.55);
  }
  if (steadyGhostMesh) {
    steadyGhostMesh.visible = showSteadyGhost.value;
    steadyGhostMesh.position.y = steadyVisual;
  }

  // Spring & damper
  updateSpringGeometry(driveY - 0.06, visualX + 0.32);
  if (damperPistonMesh) {
    const topP = driveY - 0.06;
    const botP = visualX + 0.32;
    damperPistonMesh.position.y = (topP + botP) * 0.5;
    damperPistonMesh.scale.set(1, Math.max(0.25, (topP - botP) / 1.6), 1);
  }

  // Vectors
  if (driveArrow) {
    driveArrow.visible = showVectors.value;
    const fNorm = currentData.fDrive / 10;
    const dir = fNorm >= 0 ? 1 : -1;
    driveArrow.position.set(-0.68, visualX, 0);
    driveArrow.setDirection(new THREE.Vector3(0, dir, 0));
    driveArrow.setLength(Math.max(0.15, Math.min(1.6, Math.abs(fNorm) * 0.9)), 0.18, 0.11);
  }
  if (velArrow) {
    velArrow.visible = showVectors.value;
    const vNorm = simState.v / 5;
    const dir = vNorm >= 0 ? 1 : -1;
    velArrow.position.set(0.68, visualX, 0);
    velArrow.setDirection(new THREE.Vector3(0, dir, 0));
    velArrow.setLength(Math.max(0.12, Math.min(1.6, Math.abs(vNorm) * 0.8)), 0.18, 0.11);
  }

  // Scrolling 3D Trails
  if (!isPaused.value) {
    massTrailBuf.unshift(visualX);
    if (massTrailBuf.length > TRAIL_LENGTH) massTrailBuf.pop();
    const scaledDrive = THREE.MathUtils.clamp(
      (currentData.fDrive / springK.value) * 1.4,
      -VISUAL_CLAMP_M,
      VISUAL_CLAMP_M,
    );
    driveTrailBuf.unshift(scaledDrive);
    if (driveTrailBuf.length > TRAIL_LENGTH) driveTrailBuf.pop();
  }

  if (massTrailLine) {
    massTrailLine.visible = showWaveTrail.value;
    const pos = massTrailLine.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < TRAIL_LENGTH; i++) {
      const yVal = massTrailBuf[i] ?? 0;
      const xVal = 1.05 + i * 0.022;
      pos.setXYZ(i, xVal, yVal, 0);
    }
    pos.needsUpdate = true;
  }
  if (driveTrailLine) {
    driveTrailLine.visible = showWaveTrail.value;
    const pos = driveTrailLine.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < TRAIL_LENGTH; i++) {
      const yVal = driveTrailBuf[i] ?? 0;
      const xVal = 1.05 + i * 0.022;
      pos.setXYZ(i, xVal, yVal, -0.06);
    }
    pos.needsUpdate = true;
  }
};

// Live 2D Phasor Diagram
const drawPhasorCanvas = () => {
  const c = phasorCanvasRef.value;
  if (!c || !showPhasor.value) return;
  const ctx = c.getContext("2d");
  if (!ctx) return;

  const w = c.width;
  const h = c.height;
  const cx = w * 0.5;
  const cy = h * 0.5;
  const r = Math.min(w, h) * 0.39;

  ctx.clearRect(0, 0, w, h);

  // Subtle background circle & crosshairs
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - r - 5, cy);
  ctx.lineTo(cx + r + 5, cy);
  ctx.moveTo(cx, cy - r - 5);
  ctx.lineTo(cx, cy + r + 5);
  ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Angles (canvas Y is down, so negate sin)
  const phi = simState.phi;
  const delta = phaseLagRad.value;
  const dispAngle = phi - delta;

  // Phase lag arc δ
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.44, -phi, -dispAngle, false);
  ctx.strokeStyle = "rgba(251, 113, 133, 0.9)";
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Driving Force Vector F₀ (Amber)
  const fx = cx + Math.cos(phi) * r;
  const fy = cy - Math.sin(phi) * r;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(fx, fy);
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(fx, fy, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = "#fbbf24";
  ctx.fill();

  // Steady Displacement Vector A (Sky Blue)
  const ampScale = Math.max(0.32, Math.min(1, steadyAmplitude.value / Math.max(0.1, peakAmplitude.value)));
  const ax = cx + Math.cos(dispAngle) * r * ampScale;
  const ay = cy - Math.sin(dispAngle) * r * ampScale;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(ax, ay);
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ax, ay, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = "#38bdf8";
  ctx.fill();
};

const resetCameraView = () => {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const baseZ = 8.4;
  camera.position.set(1.2, 1.15, Math.min(controls.maxDistance * 0.9, baseZ * aspectScale));
  controls.target.set(0.85, 0.35, 0);
  controls.update();
};

// Chart.js Setup & Updates
const buildChartData = () => {
  const labels = ui.value;
  if (selectedChartMode.value === "response") {
    const xs: { x: number; y: number }[] = [];
    const refXs: { x: number; y: number }[] = [];
    for (let i = 0; i <= 120; i++) {
      const r = (i / 120) * 2.5;
      xs.push({
        x: r,
        y: computeSteadyResponse(r, dampingB.value, springK.value, massM.value, forceF0.value).amp,
      });
      refXs.push({
        x: r,
        y: computeSteadyResponse(r, 0.3, springK.value, massM.value, forceF0.value).amp,
      });
    }
    return {
      datasets: [
        {
          label: labels.dsCurrentAmp,
          data: xs,
          borderColor: "#38bdf8",
          backgroundColor: "rgba(56, 189, 248, 0.14)",
          borderWidth: 2.2,
          pointRadius: 0,
          fill: true,
          tension: 0.25,
        },
        {
          label: labels.dsRefAmp,
          data: refXs,
          borderColor: "rgba(148, 163, 184, 0.65)",
          borderDash: [5, 4],
          borderWidth: 1.5,
          pointRadius: 0,
          fill: false,
          tension: 0.25,
        },
        {
          label: labels.dsCurrentPoint,
          data: [{ x: omegaRatio.value, y: steadyAmplitude.value }],
          borderColor: "#f59e0b",
          backgroundColor: "#fbbf24",
          pointRadius: 5.5,
          pointHoverRadius: 7,
          showLine: false,
        },
      ],
      xTitle: labels.axisRatio,
      yTitle: labels.axisAmp,
      xMin: 0,
      xMax: 2.5,
      yMin: 0,
      yMax: undefined as number | undefined,
    };
  }

  if (selectedChartMode.value === "phase") {
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 120; i++) {
      const r = (i / 120) * 2.5;
      pts.push({
        x: r,
        y: computeSteadyResponse(r, dampingB.value, springK.value, massM.value, forceF0.value).deltaDeg,
      });
    }
    return {
      datasets: [
        {
          label: labels.dsPhaseCurve,
          data: pts,
          borderColor: "#f43f5e",
          backgroundColor: "rgba(244, 63, 94, 0.1)",
          borderWidth: 2.2,
          pointRadius: 0,
          fill: true,
          tension: 0.25,
        },
        {
          label: labels.dsCurrentPoint,
          data: [{ x: omegaRatio.value, y: phaseLagDeg.value }],
          borderColor: "#f59e0b",
          backgroundColor: "#fbbf24",
          pointRadius: 5.5,
          showLine: false,
        },
      ],
      xTitle: labels.axisRatio,
      yTitle: labels.axisPhase,
      xMin: 0,
      xMax: 2.5,
      yMin: 0,
      yMax: 180,
    };
  }

  // Time Series: recent ~240 frames
  const slice = simLogs.value.slice(-240);
  const actualPts = slice.map((e) => ({ x: e.t, y: e.x }));
  const steadyPts = slice.map((e) => ({ x: e.t, y: e.xSteady }));
  const drivePts = slice.map((e) => ({ x: e.t, y: e.fDriveScaled }));

  return {
    datasets: [
      {
        label: labels.dsActualX,
        data: actualPts,
        borderColor: "#38bdf8",
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.15,
      },
      {
        label: labels.dsSteadyX,
        data: steadyPts,
        borderColor: "#34d399",
        borderDash: [4, 3],
        borderWidth: 1.6,
        pointRadius: 0,
        tension: 0.15,
      },
      {
        label: labels.dsDriveScaled,
        data: drivePts,
        borderColor: "#fbbf24",
        borderWidth: 1.4,
        pointRadius: 0,
        tension: 0.15,
      },
    ],
    xTitle: labels.axisTime,
    yTitle: labels.axisDisp,
    xMin: slice.length ? slice[0]!.t : 0,
    xMax: slice.length ? Math.max(slice[0]!.t + 2, slice[slice.length - 1]!.t) : 4,
    yMin: undefined as number | undefined,
    yMax: undefined as number | undefined,
  };
};

const initChart = () => {
  if (!chartCanvasRef.value) return;
  const ctx = chartCanvasRef.value.getContext("2d");
  if (!ctx) return;
  const cfg = buildChartData();
  chartInstance = new Chart(ctx, {
    type: "line",
    data: { datasets: cfg.datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "nearest", intersect: false },
      plugins: {
        legend: {
          labels: { boxWidth: 10, font: { size: 10 } },
        },
      },
      scales: {
        x: {
          type: "linear",
          min: cfg.xMin,
          max: cfg.xMax,
          title: { display: true, text: cfg.xTitle, font: { size: 10 } },
          ticks: { font: { size: 9 } },
        },
        y: {
          min: cfg.yMin,
          max: cfg.yMax,
          title: { display: true, text: cfg.yTitle, font: { size: 10 } },
          ticks: { font: { size: 9 } },
        },
      },
    },
  });
};

const updateChart = () => {
  if (!chartInstance) return;
  const cfg = buildChartData();
  chartInstance.data.datasets = cfg.datasets as never;
  const xScale = chartInstance.options.scales?.x as {
    min?: number;
    max?: number;
    title?: { text: string };
  };
  const yScale = chartInstance.options.scales?.y as {
    min?: number;
    max?: number;
    title?: { text: string };
  };
  if (xScale) {
    xScale.min = cfg.xMin;
    xScale.max = cfg.xMax;
    if (xScale.title) xScale.title.text = cfg.xTitle;
  }
  if (yScale) {
    yScale.min = cfg.yMin;
    yScale.max = cfg.yMax;
    if (yScale.title) yScale.title.text = cfg.yTitle;
  }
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
    "t_s,x_m,x_steady_m,v_mps,a_mps2,F_drive_N,E_mech_J,omega_rad_s,omega0_rad_s,ratio,delta_deg,steady_A_m,b,k,m,F0";
  const rows = simLogs.value.map((e) =>
    [
      e.t.toFixed(4),
      e.x.toFixed(5),
      e.xSteady.toFixed(5),
      e.v.toFixed(5),
      e.a.toFixed(5),
      e.fDrive.toFixed(4),
      e.energy.toFixed(5),
      e.omega.toFixed(4),
      e.omega0.toFixed(4),
      e.ratio.toFixed(4),
      e.deltaDeg.toFixed(3),
      e.steadyA.toFixed(5),
      e.b.toFixed(3),
      e.k.toFixed(3),
      e.m.toFixed(3),
      e.f0.toFixed(3),
    ].join(","),
  );
  triggerCSVDownload("forced-oscillation-simulation.csv", [header, ...rows].join("\n"));
};

const exportChartToCSV = () => {
  if (selectedChartMode.value === "response") {
    const header = "omega_ratio,A_current_m,A_ref_b03_m";
    const rows: string[] = [];
    for (let i = 0; i <= 120; i++) {
      const r = (i / 120) * 2.5;
      const a1 = computeSteadyResponse(r, dampingB.value, springK.value, massM.value, forceF0.value).amp;
      const a2 = computeSteadyResponse(r, 0.3, springK.value, massM.value, forceF0.value).amp;
      rows.push(`${r.toFixed(4)},${a1.toFixed(5)},${a2.toFixed(5)}`);
    }
    triggerCSVDownload("resonance-amplitude-response.csv", [header, ...rows].join("\n"));
  } else if (selectedChartMode.value === "phase") {
    const header = "omega_ratio,delta_deg";
    const rows: string[] = [];
    for (let i = 0; i <= 120; i++) {
      const r = (i / 120) * 2.5;
      const d = computeSteadyResponse(r, dampingB.value, springK.value, massM.value, forceF0.value).deltaDeg;
      rows.push(`${r.toFixed(4)},${d.toFixed(3)}`);
    }
    triggerCSVDownload("resonance-phase-lag.csv", [header, ...rows].join("\n"));
  } else {
    const header = "t_s,x_actual_m,x_steady_m,F_over_k_m";
    const rows = simLogs.value
      .slice(-240)
      .map((e) => `${e.t.toFixed(4)},${e.x.toFixed(5)},${e.xSteady.toFixed(5)},${e.fDriveScaled.toFixed(5)}`);
    triggerCSVDownload("resonance-time-series.csv", [header, ...rows].join("\n"));
  }
};

// Render Loop
const animate = () => {
  animationFrameId = requestAnimationFrame(animate);
  if (!isPaused.value) {
    stepSimulation();
  }
  updateThreeVisuals();
  drawPhasorCanvas();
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
  if (chartInstance && (window.innerWidth >= DESKTOP_BREAKPOINT || activeMobileTab.value === "chart")) {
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

// Watchers
watch(selectedChartMode, () => updateChart());
watch(locale, () => updateChart());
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
  initChart();
  resetSimulation();
  loadPolyforkAssets();
  window.addEventListener("resize", handleWindowResize);
  animate();
});

onBeforeUnmount(() => {
  cancelAnimationFrame(animationFrameId);
  stopResize();
  window.removeEventListener("resize", handleWindowResize);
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
