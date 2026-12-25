<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D String Wave Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#0b1220]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
      ></canvas>

      <!-- SSR / Loading Overlay -->
      <div
        v-if="!isClient || isLoadingAssets"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#0b1220]/90 text-slate-200 text-xs sm:text-sm"
      >
        <span class="loading loading-spinner loading-md text-sky-400 mr-2"></span>
        <span>{{ !isClient ? ui.loadingEnv : ui.loadingAssets }}</span>
      </div>

      <!-- Top Overlay Bar -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD -->
        <div
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[244px]"
        >
          <div
            class="font-bold tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm text-sky-300"
          >
            <Icon name="lucide:waves" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ activeModeLabel }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-rose-300">
            <span>{{ ui.hudReflected }}</span>
            <span>{{ reflectedPhaseText }} (R = {{ reflectionCoeff.toFixed(2) }})</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-emerald-300">
            <span>{{ ui.hudTransmitted }}</span>
            <span>{{ transmittedPhaseText }}</span>
          </div>
          <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
            <div class="flex justify-between gap-4 text-sky-200">
              <span>v₁ / v₂</span>
              <span>
                {{ speed1.toFixed(2) }} m/s
                <template v-if="hasSecondMedium">· {{ speed2.toFixed(2) }} m/s</template>
              </span>
            </div>
            <div class="flex justify-between gap-4 text-amber-300">
              <span>λ₁ / λ₂</span>
              <span>
                {{ lambda1.toFixed(2) }} m
                <template v-if="hasSecondMedium">· {{ lambda2.toFixed(2) }} m</template>
              </span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>f / t</span>
              <span>{{ waveFreq.toFixed(2) }} Hz · {{ simTime.toFixed(2) }} s</span>
            </div>
          </div>
        </div>

        <!-- Quick Action Pills -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[40%] sm:max-w-none"
        >
          <button
            v-if="waveform !== 'sine'"
            type="button"
            class="btn btn-xs sm:btn-sm btn-primary rounded-full shadow"
            :title="ui.sendPulse"
            @click="triggerPulse"
          >
            <Icon name="lucide:zap" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.sendPulse }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur border"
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
            class="btn btn-xs sm:btn-sm rounded-full bg-slate-900/75 text-slate-100 border border-white/15 hover:bg-slate-800 shadow backdrop-blur"
            :title="ui.stepFrame"
            @click="stepSingleFrame"
          >
            <Icon name="lucide:step-forward" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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

      <!-- Bottom Overlay Bar -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <div
          v-if="assetFallbackUsed"
          class="pointer-events-auto text-[10px] sm:text-xs bg-amber-950/85 text-amber-200 border border-amber-500/40 px-2.5 py-1 rounded-lg backdrop-blur"
        >
          {{ ui.assetFallback }}
        </div>

        <!-- Legend -->
        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-2.5 py-1.5 border border-white/10 text-[10px] sm:text-[11px] flex flex-wrap items-center gap-x-3 gap-y-1"
        >
          <span class="flex items-center gap-1">
            <span class="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block"></span>
            {{ ui.legendLeft }}
          </span>
          <span v-if="hasSecondMedium" class="flex items-center gap-1">
            <span class="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>
            {{ ui.legendRight }}
          </span>
          <span v-if="showComponents" class="flex items-center gap-1">
            <span class="w-3 h-0.5 bg-cyan-300 inline-block"></span>
            {{ ui.legendIncident }}
          </span>
          <span v-if="showComponents" class="flex items-center gap-1">
            <span class="w-3 h-0.5 bg-rose-400 inline-block"></span>
            {{ ui.legendReflected }}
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
              <div class="bg-base-200 rounded-lg p-3 my-2 overflow-x-auto text-center space-y-2">
                <MathLatex
                  formula="v = \sqrt{\frac{F}{\mu}}, \qquad v_1 \lambda_2 = v_2 \lambda_1 \quad (f\ \text{不變})"
                  display
                />
                <MathLatex
                  formula="R = \frac{v_2 - v_1}{v_1 + v_2} = \frac{\sqrt{\mu_1} - \sqrt{\mu_2}}{\sqrt{\mu_1} + \sqrt{\mu_2}}, \qquad T = \frac{2v_2}{v_1 + v_2} > 0"
                  display
                />
              </div>
            </section>

            <section>
              <h4 class="font-bold text-primary mb-1">{{ ui.helpSec2Title }}</h4>
              <ul class="list-disc pl-5 space-y-1 text-xs sm:text-sm">
                <li><strong>{{ ui.helpFixedTitle }}</strong> {{ ui.helpFixedBody }}</li>
                <li><strong>{{ ui.helpFreeTitle }}</strong> {{ ui.helpFreeBody }}</li>
                <li><strong>{{ ui.helpLHTitle }}</strong> {{ ui.helpLHBody }}</li>
                <li><strong>{{ ui.helpHLTitle }}</strong> {{ ui.helpHLBody }}</li>
                <li><strong>{{ ui.helpTransTitle }}</strong> {{ ui.helpTransBody }}</li>
              </ul>
            </section>

            <section>
              <h4 class="font-bold text-primary mb-1">{{ ui.helpSec3Title }}</h4>
              <ul class="list-disc pl-5 space-y-1 text-xs sm:text-sm">
                <li>{{ ui.helpCtrl1 }}</li>
                <li>{{ ui.helpCtrl2 }}</li>
                <li>{{ ui.helpCtrl3 }}</li>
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
                <code>oscilloscope-bench-station.glb</code>,
                <code>lab-bench.glb</code>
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
      <!-- Sidebar Header -->
      <div
        class="hidden lg:flex items-center justify-between px-3 py-2.5 bg-base-100 border-b border-base-300"
      >
        <div class="flex items-center gap-2 min-w-0">
          <Icon name="lucide:waves" class="h-4 w-4 text-primary shrink-0" />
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

      <!-- Panels -->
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
            <!-- Boundary Condition Modes -->
            <div>
              <div class="text-[11px] font-semibold opacity-70 mb-1.5">
                {{ ui.boundaryLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="boundaryMode === 'fixed' ? 'btn-error' : 'btn-outline'"
                  @click="setBoundaryMode('fixed')"
                >
                  {{ ui.modeFixed }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="boundaryMode === 'free' ? 'btn-success' : 'btn-outline'"
                  @click="setBoundaryMode('free')"
                >
                  {{ ui.modeFree }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="boundaryMode === 'light-to-heavy' ? 'btn-warning' : 'btn-outline'"
                  @click="setBoundaryMode('light-to-heavy')"
                >
                  {{ ui.modeLH }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="boundaryMode === 'heavy-to-light' ? 'btn-info' : 'btn-outline'"
                  @click="setBoundaryMode('heavy-to-light')"
                >
                  {{ ui.modeHL }}
                </button>
              </div>
            </div>

            <!-- Waveform Selector -->
            <div class="space-y-1">
              <div class="text-[11px] font-semibold opacity-70">{{ ui.waveformLabel }}</div>
              <select
                v-model="waveform"
                class="select select-bordered select-sm lg:select-xs w-full"
                @change="resetSimulation"
              >
                <option value="gaussian">{{ ui.waveGaussian }}</option>
                <option value="triangle">{{ ui.waveTriangle }}</option>
                <option value="sine">{{ ui.waveSine }}</option>
              </select>
            </div>

            <!-- Density Ratio μ₂/μ₁ -->
            <div v-if="hasSecondMedium" class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.paramMuRatio }} (μ₂ / μ₁)</span>
                <span class="font-mono font-bold text-amber-600 dark:text-amber-400">
                  {{ densityRatio.toFixed(2) }}
                </span>
              </div>
              <input
                v-model.number="densityRatio"
                type="range"
                min="0.15"
                max="6.0"
                step="0.05"
                class="range range-warning range-sm lg:range-xs w-full"
                @input="onRatioManualChange"
              />
            </div>

            <!-- Tension F -->
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.paramTension }} (F)</span>
                <span class="font-mono font-bold text-sky-600 dark:text-sky-400">
                  {{ tensionN.toFixed(0) }} N
                </span>
              </div>
              <input
                v-model.number="tensionN"
                type="range"
                min="10"
                max="100"
                step="2"
                class="range range-info range-sm lg:range-xs w-full"
              />
            </div>

            <!-- Amplitude A_i -->
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.paramAmplitude }} (Aᵢ)</span>
                <span class="font-mono font-bold">
                  {{ incidentAmp.toFixed(2) }} m
                </span>
              </div>
              <input
                v-model.number="incidentAmp"
                type="range"
                min="0.35"
                max="1.4"
                step="0.05"
                class="range range-primary range-sm lg:range-xs w-full"
              />
            </div>

            <!-- Frequency f -->
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.paramFreq }} (f)</span>
                <span class="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {{ waveFreq.toFixed(2) }} Hz
                </span>
              </div>
              <input
                v-model.number="waveFreq"
                type="range"
                min="0.35"
                max="1.8"
                step="0.05"
                class="range range-success range-sm lg:range-xs w-full"
              />
            </div>

            <!-- Playback Speed -->
            <div class="space-y-1">
              <div class="text-[11px] font-semibold opacity-70">{{ ui.speedLabel }}</div>
              <div class="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="timeScale === 1 ? 'btn-primary' : 'btn-outline'"
                  @click="timeScale = 1"
                >
                  1.0×
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="timeScale === 0.25 ? 'btn-primary' : 'btn-outline'"
                  @click="timeScale = 0.25"
                >
                  0.25×
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="timeScale === 0.1 ? 'btn-primary' : 'btn-outline'"
                  @click="timeScale = 0.1"
                >
                  0.1×
                </button>
              </div>
            </div>

            <!-- Visual Toggles -->
            <div class="pt-1 border-t border-base-300 grid grid-cols-2 gap-1.5 text-xs">
              <label class="label cursor-pointer justify-start gap-2 py-1 px-0">
                <input
                  v-model="showComponents"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-info"
                />
                <span>{{ ui.toggleComponents }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-1 px-0">
                <input
                  v-model="showEquilibrium"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-primary"
                />
                <span>{{ ui.toggleEq }}</span>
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
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                class="btn btn-outline btn-info btn-sm lg:btn-xs gap-1"
                @click="triggerPulse"
              >
                <Icon name="lucide:zap" class="h-3.5 w-3.5" />
                {{ ui.sendPulse }}
              </button>
              <button
                type="button"
                class="btn btn-outline btn-sm lg:btn-xs gap-1"
                @click="stepSingleFrame"
              >
                <Icon name="lucide:step-forward" class="h-3.5 w-3.5" />
                {{ ui.stepFrame }}
              </button>
            </div>
          </div>
        </div>

        <!-- PANEL 2: Chart Panel -->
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
            <select
              v-model="selectedChartMode"
              class="select select-bordered select-sm lg:select-xs w-full"
            >
              <option value="comparison">{{ ui.chartOptCompare }}</option>
              <option value="profile">{{ ui.chartOptProfile }}</option>
            </select>

            <div class="h-60 sm:h-64 lg:h-52 w-full relative">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <p class="text-[11px] opacity-75 leading-snug">
              {{ selectedChartMode === 'comparison' ? ui.chartDescCompare : ui.chartDescProfile }}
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
                    <td>{{ ui.dataReflPhase }}</td>
                    <td class="font-mono text-right font-bold" :class="reflectionCoeff < 0 ? 'text-rose-500' : 'text-emerald-500'">
                      {{ reflectedPhaseText }}
                    </td>
                  </tr>
                  <tr>
                    <td>{{ ui.dataTransPhase }}</td>
                    <td class="font-mono text-right text-emerald-500 font-bold">
                      {{ transmittedPhaseText }}
                    </td>
                  </tr>
                  <tr>
                    <td>R / T</td>
                    <td class="font-mono text-right">
                      {{ reflectionCoeff.toFixed(3) }} / {{ transmissionCoeff.toFixed(3) }}
                    </td>
                  </tr>
                  <tr>
                    <td>v₁ / v₂</td>
                    <td class="font-mono text-right text-sky-600 dark:text-sky-400">
                      {{ speed1.toFixed(2) }} / {{ hasSecondMedium ? speed2.toFixed(2) : "—" }} m/s
                    </td>
                  </tr>
                  <tr>
                    <td>λ₁ / λ₂</td>
                    <td class="font-mono text-right text-amber-600 dark:text-amber-400">
                      {{ lambda1.toFixed(2) }} / {{ hasSecondMedium ? lambda2.toFixed(2) : "—" }} m
                    </td>
                  </tr>
                  <tr>
                    <td>f ({{ ui.dataInvariant }})</td>
                    <td class="font-mono text-right">{{ waveFreq.toFixed(2) }} Hz</td>
                  </tr>
                  <tr>
                    <td>|Aᵣ| / Aₜ</td>
                    <td class="font-mono text-right">
                      {{ Math.abs(reflectedAmp).toFixed(2) }} / {{ hasSecondMedium ? transmittedAmp.toFixed(2) : "—" }} m
                    </td>
                  </tr>
                  <tr>
                    <td>{{ ui.dataPowerSplit }}</td>
                    <td class="font-mono text-right">
                      {{ (reflectedPowerRatio * 100).toFixed(1) }}% / {{ (transmittedPowerRatio * 100).toFixed(1) }}%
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
 * String Wave Reflection & Transmission 3D Simulation
 *
 * Demonstrates fixed-end, free-end, light-to-heavy, and heavy-to-light
 * string boundaries using exact d'Alembert superposition:
 *   v = sqrt(F / mu),  R = (v2 - v1)/(v1 + v2),  T = 2 v2 / (v1 + v2).
 */
import {
  ref,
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
type BoundaryMode = "fixed" | "free" | "light-to-heavy" | "heavy-to-light";
type WaveformType = "gaussian" | "triangle" | "sine";
type ChartMode = "comparison" | "profile";

interface SnapshotRow {
  t: number;
  x: number;
  yTotal: number;
  yInc: number;
  yRefl: number;
  yTrans: number;
}

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const FIXED_DT = 1 / 60;
const NUM_BEADS = 121;
const X_LEFT = -5.4;
const X_RIGHT = 5.4;
const MU_BASE = 2.0; // kg/m reference for left medium
const PULSE_SIGMA_S = 0.28;
const MAX_LOG_FRAMES = 600;

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        loadingEnv: "正在初始化 3D 模擬環境...",
        loadingAssets: "正在載入 3D 實驗室資產...",
        assetFallback: "部分 3D 模型未載入，已改用備用幾何體。",
        hudReflected: "反射波：",
        hudTransmitted: "透射波：",
        sendPulse: "發射脈波",
        resume: "繼續",
        pause: "暫停",
        restart: "重置 / 開始",
        stepFrame: "單步",
        resetCamera: "重設 3D 相機",
        helpTitle: "物理說明與操作指南",
        dragResizeTitle: "拖曳以調整側邊欄寬度",
        sidebarTitle: "繩波的反射與透射",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        boundaryLabel: "邊界條件",
        modeFixed: "固定端",
        modeFree: "自由端",
        modeLH: "輕繩 → 重繩",
        modeHL: "重繩 → 輕繩",
        waveformLabel: "入射波形",
        waveGaussian: "單一正波包 (Gaussian)",
        waveTriangle: "三角脈波 (Triangle)",
        waveSine: "連續正弦波 (Sine)",
        paramMuRatio: "線密度比",
        paramTension: "繩張力",
        paramAmplitude: "入射振幅",
        paramFreq: "波源頻率",
        speedLabel: "播放速度",
        toggleComponents: "分量虛線",
        toggleEq: "平衡線",
        chartOptCompare: "物理量長條圖 (v, λ, f, A)",
        chartOptProfile: "即時波形快照 y(x)",
        exportChartCsv: "匯出圖表 CSV",
        exportSimCsv: "匯出模擬快照 CSV",
        loggedFrames: "已記錄樣本",
        dataReflPhase: "反射波相位",
        dataTransPhase: "透射波相位",
        dataInvariant: "恆不變",
        dataPowerSplit: "能量比例 (反/透)",
        legendLeft: "左段繩 (μ₁)",
        legendRight: "右段繩 (μ₂)",
        legendIncident: "入射波 yᵢ",
        legendReflected: "反射波 yᵣ",
        phaseInverted: "反相（翻轉）",
        phaseUpright: "同相（不翻轉）",
        phaseNone: "無透射",
        chartDescCompare:
          "直接比較入射、反射與透射波的波速 v、波長 λ、頻率 f 與振幅 |A|；跨介質時頻率 f 恆不變。",
        chartDescProfile:
          "呈現目前瞬間整條繩子的總位移 y(x)，搭配入射與反射分量曲線觀察邊界疊加。",
        grpSpeed: "v (m/s)",
        grpLambda: "λ (m)",
        grpFreq: "f (Hz)",
        grpAmp: "|A| (m)",
        dsInc: "入射波",
        dsRefl: "反射波",
        dsTrans: "透射波",
        dsTotal: "合成波 y(x)",
        axisX: "位置 x (m)",
        axisY: "位移 y (m)",
        modalTitle: "物理概念：繩波的反射與透射",
        helpSec1Title: "1. 波速、反射係數與透射係數",
        helpSec1Body:
          "張力為 F、線密度為 μ 的均勻彈性繩上，橫波波速與交界處的反射／透射振幅比為：",
        helpSec2Title: "2. 四大邊界行為重點",
        helpFixedTitle: "固定端（牆壁夾住）：",
        helpFixedBody: "等價 μ₂ → ∞，反射波完全反相（上下翻轉），無透射波。",
        helpFreeTitle: "自由端（光滑滑環）：",
        helpFreeBody: "等價 μ₂ → 0，反射波完全同相（不翻轉），滑環振幅可達 2A。",
        helpLHTitle: "輕繩 → 重繩 (μ₂ > μ₁)：",
        helpLHBody: "進入慢介質，反射波反相；透射波波速與波長變短。",
        helpHLTitle: "重繩 → 輕繩 (μ₂ < μ₁)：",
        helpHLBody: "進入快介質，反射波同相；透射波波速與波長變長，振幅可大於入射波！",
        helpTransTitle: "透射波守則：",
        helpTransBody: "不論輕入重或重入輕，透射波永遠同相（T > 0），且頻率 f 永遠不變。",
        helpSec3Title: "3. 操作建議",
        helpCtrl1: "開啟「0.25× 慢動作」或按「單步」按鈕，仔細觀察脈波撞擊邊界／滑環的瞬間。",
        helpCtrl2: "勾選「分量虛線」，同步對照藍色的入射分量與紅色的反射分量如何疊加。",
        helpCtrl3: "切換「物理量長條圖」驗證 f 不變與 v/λ 正比關係。",
        creditsTitle: "4. 3D 資產致謝 (CC BY 4.0)",
        creditsBody: "本場景重用以下本地託管的低多邊形免費資產：",
        gotIt: "了解！",
        close: "關閉",
      }
    : {
        loadingEnv: "Initializing 3D environment...",
        loadingAssets: "Loading 3D lab assets...",
        assetFallback: "Some 3D models failed to load; using fallback geometry.",
        hudReflected: "Reflected:",
        hudTransmitted: "Transmitted:",
        sendPulse: "Send Pulse",
        resume: "Resume",
        pause: "Pause",
        restart: "Restart / Reset",
        stepFrame: "Step",
        resetCamera: "Reset 3D Camera",
        helpTitle: "Physics Guide & Controls",
        dragResizeTitle: "Drag to resize sidebar",
        sidebarTitle: "Wave Reflection & Transmission",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        boundaryLabel: "Boundary Condition",
        modeFixed: "Fixed End",
        modeFree: "Free End",
        modeLH: "Light → Heavy",
        modeHL: "Heavy → Light",
        waveformLabel: "Incident Waveform",
        waveGaussian: "Single Pulse (Gaussian)",
        waveTriangle: "Triangular Pulse",
        waveSine: "Continuous Sine Wave",
        paramMuRatio: "Density Ratio",
        paramTension: "Tension",
        paramAmplitude: "Amplitude",
        paramFreq: "Frequency",
        speedLabel: "Playback Speed",
        toggleComponents: "Components",
        toggleEq: "Baseline",
        chartOptCompare: "Quantity Comparison (v, λ, f, A)",
        chartOptProfile: "Spatial Profile y(x)",
        exportChartCsv: "Export Chart CSV",
        exportSimCsv: "Export Snapshot CSV",
        loggedFrames: "Logged Samples",
        dataReflPhase: "Reflected Phase",
        dataTransPhase: "Transmitted Phase",
        dataInvariant: "invariant",
        dataPowerSplit: "Power (Refl / Trans)",
        legendLeft: "Left String (μ₁)",
        legendRight: "Right String (μ₂)",
        legendIncident: "Incident yᵢ",
        legendReflected: "Reflected yᵣ",
        phaseInverted: "Inverted",
        phaseUpright: "Upright",
        phaseNone: "None",
        chartDescCompare:
          "Compare wave speed v, wavelength λ, frequency f, and amplitude |A| across incident, reflected, and transmitted waves. Frequency f stays constant.",
        chartDescProfile:
          "Instantaneous total displacement y(x) overlaid with dashed incident and reflected wave components.",
        grpSpeed: "v (m/s)",
        grpLambda: "λ (m)",
        grpFreq: "f (Hz)",
        grpAmp: "|A| (m)",
        dsInc: "Incident",
        dsRefl: "Reflected",
        dsTrans: "Transmitted",
        dsTotal: "Total y(x)",
        axisX: "Position x (m)",
        axisY: "Displacement y (m)",
        modalTitle: "Physics Guide: Wave Reflection & Transmission",
        helpSec1Title: "1. Speed, Reflection & Transmission Coefficients",
        helpSec1Body:
          "On joined elastic strings under tension F with linear densities μ₁ and μ₂:",
        helpSec2Title: "2. Key Boundary Rules",
        helpFixedTitle: "Fixed End (Wall Clamp):",
        helpFixedBody: "Limit μ₂ → ∞. Reflected wave is fully inverted (R = −1) with no transmission.",
        helpFreeTitle: "Free End (Smooth Ring):",
        helpFreeBody: "Limit μ₂ → 0. Reflected wave is upright (R = +1), reaching up to 2A at the ring.",
        helpLHTitle: "Light → Heavy (μ₂ > μ₁):",
        helpLHBody: "Reflected wave inverts; transmitted wave slows down with shorter wavelength.",
        helpHLTitle: "Heavy → Light (μ₂ < μ₁):",
        helpHLBody: "Reflected wave stays upright; transmitted wave speeds up with longer wavelength and larger amplitude!",
        helpTransTitle: "Universal Rule:",
        helpTransBody: "Transmitted waves are never inverted (T > 0) and frequency f never changes.",
        helpSec3Title: "3. Tips for Exploration",
        helpCtrl1: "Use 0.25× slow motion or Step Frame to inspect the boundary collision moment.",
        helpCtrl2: "Keep 'Components' enabled to watch cyan incident and rose reflected pulses superpose.",
        helpCtrl3: "Check the Bar Chart to confirm f stays constant while λ scales with v.",
        creditsTitle: "4. 3D Asset Credits (CC BY 4.0)",
        creditsBody: "Locally hosted low-poly assets reused from ",
        gotIt: "Got it!",
        close: "Close",
      },
);

// State
const isClient = ref(false);
const isLoadingAssets = ref(false);
const assetFallbackUsed = ref(false);
const sidebarWidth = ref(350);
const activeMobileTab = ref<MobilePanelTab>("control");
const boundaryMode = ref<BoundaryMode>("light-to-heavy");
const waveform = ref<WaveformType>("gaussian");
const densityRatio = ref(4.0);
const tensionN = ref(40);
const incidentAmp = ref(0.95);
const waveFreq = ref(0.8);
const timeScale = ref(1.0);
const isPaused = ref(false);
const showComponents = ref(true);
const showEquilibrium = ref(true);
const selectedChartMode = ref<ChartMode>("comparison");

const simTime = ref(0);
const simLogs = ref<SnapshotRow[]>([]);
let frameCounter = 0;

// Derived Physics
const hasSecondMedium = computed(
  () => boundaryMode.value === "light-to-heavy" || boundaryMode.value === "heavy-to-light",
);
const boundaryX = computed(() => (hasSecondMedium.value ? 0 : X_RIGHT));

const mu1 = computed(() => MU_BASE);
const mu2 = computed(() => {
  if (boundaryMode.value === "fixed") return 1e9;
  if (boundaryMode.value === "free") return 1e-9;
  return MU_BASE * densityRatio.value;
});
const speed1 = computed(() => Math.sqrt(tensionN.value / mu1.value));
const speed2 = computed(() => Math.sqrt(tensionN.value / mu2.value));

const reflectionCoeff = computed(() => {
  if (boundaryMode.value === "fixed") return -1;
  if (boundaryMode.value === "free") return 1;
  return (speed2.value - speed1.value) / (speed1.value + speed2.value);
});
const transmissionCoeff = computed(() => {
  if (!hasSecondMedium.value) return 0;
  return (2 * speed2.value) / (speed1.value + speed2.value);
});

const lambda1 = computed(() => speed1.value / waveFreq.value);
const lambda2 = computed(() =>
  hasSecondMedium.value ? speed2.value / waveFreq.value : 0,
);
const reflectedAmp = computed(() => reflectionCoeff.value * incidentAmp.value);
const transmittedAmp = computed(() => transmissionCoeff.value * incidentAmp.value);

const reflectedPowerRatio = computed(
  () => reflectionCoeff.value * reflectionCoeff.value,
);
const transmittedPowerRatio = computed(() =>
  hasSecondMedium.value ? Math.max(0, 1 - reflectedPowerRatio.value) : 0,
);

const reflectedPhaseText = computed(() =>
  reflectionCoeff.value < 0 ? ui.value.phaseInverted : ui.value.phaseUpright,
);
const transmittedPhaseText = computed(() =>
  hasSecondMedium.value ? ui.value.phaseUpright : ui.value.phaseNone,
);

const activeModeLabel = computed(() => {
  if (boundaryMode.value === "fixed") return ui.value.modeFixed;
  if (boundaryMode.value === "free") return ui.value.modeFree;
  if (boundaryMode.value === "light-to-heavy") return ui.value.modeLH;
  return ui.value.modeHL;
});

// Source Wave Evaluation g(tau)
const evalSource = (tau: number): number => {
  if (tau < 0) return 0;
  if (waveform.value === "sine") {
    return Math.sin(2 * Math.PI * waveFreq.value * tau);
  }
  const center = 0.75;
  if (waveform.value === "gaussian") {
    const u = (tau - center) / PULSE_SIGMA_S;
    if (Math.abs(u) > 3.6) return 0;
    return Math.exp(-0.5 * u * u);
  }
  // Triangle pulse
  const halfW = 0.45;
  const dist = Math.abs(tau - center);
  if (dist >= halfW) return 0;
  return 1 - dist / halfW;
};

const evaluatePoint = (x: number, t: number) => {
  const xb = boundaryX.value;
  const v1 = speed1.value;
  const v2 = speed2.value;
  const A = incidentAmp.value;
  const R = reflectionCoeff.value;
  const T = transmissionCoeff.value;

  if (x <= xb + 1e-6) {
    const tauI = t - (x - X_LEFT) / v1;
    const tauR = t - (xb - X_LEFT) / v1 - (xb - x) / v1;
    const yInc = A * evalSource(tauI);
    const yRefl = R * A * evalSource(tauR);
    return { yInc, yRefl, yTrans: 0, yTotal: yInc + yRefl };
  }
  const tauT = t - (xb - X_LEFT) / v1 - (x - xb) / v2;
  const yTrans = T * A * evalSource(tauT);
  return { yInc: 0, yRefl: 0, yTrans, yTotal: yTrans };
};

// Actions
const setBoundaryMode = (mode: BoundaryMode) => {
  boundaryMode.value = mode;
  if (mode === "light-to-heavy" && densityRatio.value <= 1.05) {
    densityRatio.value = 4.0;
  } else if (mode === "heavy-to-light" && densityRatio.value >= 0.95) {
    densityRatio.value = 0.25;
  }
  updateBoundaryVisuals();
  resetSimulation();
};

const onRatioManualChange = () => {
  if (hasSecondMedium.value) {
    boundaryMode.value =
      densityRatio.value >= 1 ? "light-to-heavy" : "heavy-to-light";
  }
  updateBoundaryVisuals();
  updateChart();
};

const togglePause = () => {
  isPaused.value = !isPaused.value;
  if (isPaused.value) updateChart();
};

const triggerPulse = () => {
  simTime.value = 0;
  isPaused.value = false;
  updateThreeVisuals();
  updateChart();
};

const stepSingleFrame = () => {
  isPaused.value = true;
  simTime.value += FIXED_DT * 1.5;
  recordSnapshot();
  updateThreeVisuals();
  updateChart();
};

const resetSimulation = () => {
  simTime.value = 0;
  simLogs.value = [];
  frameCounter = 0;
  updateBoundaryVisuals();
  updateThreeVisuals();
  updateChart();
};

// Refs
const canvasContainer = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);
const helpModalRef = ref<HTMLDialogElement | null>(null);

// Three.js & Cannon-es
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let animationFrameId = 0;
let cannonWorld: CANNON.World | null = null;
let junctionBody: CANNON.Body | null = null;
let chartInstance: Chart | null = null;

// Dynamic Meshes
const beads: THREE.Mesh[] = [];
let leftRopeLine: THREE.Line | null = null;
let rightRopeLine: THREE.Line | null = null;
let incLine: THREE.Line | null = null;
let reflLine: THREE.Line | null = null;
let eqLine: THREE.Line | null = null;
let sourcePlunger: THREE.Mesh | null = null;
let wallGroup: THREE.Group | null = null;
let freeRodGroup: THREE.Group | null = null;
let freeRingMesh: THREE.Mesh | null = null;
let junctionCollar: THREE.Mesh | null = null;
const loadedModels: NormalizedPolyforkModel[] = [];

const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

const clampSidebarWidth = (w: number) => {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return w;
  const maxDynamic = Math.max(
    MIN_SIDEBAR_WIDTH,
    Math.min(MAX_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH),
  );
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(maxDynamic, w));
};

const openHelpModal = () => helpModalRef.value?.showModal();

const initPhysics = () => {
  cannonWorld = new CANNON.World({ gravity: new CANNON.Vec3(0, 0, 0) });
  junctionBody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Sphere(0.14),
    position: new CANNON.Vec3(0, 0, 0),
  });
  cannonWorld.addBody(junctionBody);
};

const initThree = () => {
  if (!canvasContainer.value || !canvasRef.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);
  scene.fog = new THREE.Fog(0x0b1220, 16, 40);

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

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 4.5;
  controls.maxDistance = 24;
  resetCameraView();

  scene.add(new THREE.HemisphereLight(0xcbe2ff, 0x1e293b, 0.95));
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.35);
  dirLight.position.set(4, 8, 7);
  dirLight.castShadow = true;
  scene.add(dirLight);

  const rim = new THREE.DirectionalLight(0x38bdf8, 0.45);
  rim.position.set(-5, 3, -5);
  scene.add(rim);

  const grid = new THREE.GridHelper(28, 28, 0x334155, 0x1e293b);
  grid.position.y = -2.2;
  scene.add(grid);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.22;
  floor.receiveShadow = true;
  scene.add(floor);

  buildStringRig();
};

const buildStringRig = () => {
  if (!scene) return;

  // Equilibrium line
  const eqGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(X_LEFT, 0, -0.05),
    new THREE.Vector3(X_RIGHT, 0, -0.05),
  ]);
  const eqMat = new THREE.LineDashedMaterial({
    color: 0x64748b,
    dashSize: 0.16,
    gapSize: 0.12,
    transparent: true,
    opacity: 0.7,
  });
  eqLine = new THREE.Line(eqGeo, eqMat);
  eqLine.computeLineDistances();
  scene.add(eqLine);

  // Left Oscillator Plunger
  const leftPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 4.0, 16),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 }),
  );
  leftPost.position.set(X_LEFT - 0.18, -0.2, 0);
  scene.add(leftPost);

  sourcePlunger = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 20, 20),
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.45,
    }),
  );
  sourcePlunger.position.set(X_LEFT, 0, 0);
  scene.add(sourcePlunger);

  // Fixed Wall Clamp (right end)
  wallGroup = new THREE.Group();
  const wallPost = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 4.2, 0.75),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.5 }),
  );
  wallPost.position.set(X_RIGHT + 0.23, -0.1, 0);
  wallGroup.add(wallPost);
  const clamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.26, 0.34),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, metalness: 0.35, roughness: 0.4 }),
  );
  clamp.position.set(X_RIGHT, 0, 0);
  wallGroup.add(clamp);
  scene.add(wallGroup);

  // Free-end Smooth Rod + Sliding Ring (right end)
  freeRodGroup = new THREE.Group();
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 4.2, 16),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 }),
  );
  rod.position.set(X_RIGHT, -0.1, 0);
  freeRodGroup.add(rod);
  freeRingMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.045, 14, 24),
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x059669,
      emissiveIntensity: 0.4,
    }),
  );
  freeRingMesh.rotation.x = Math.PI / 2;
  freeRingMesh.position.set(X_RIGHT, 0, 0);
  freeRodGroup.add(freeRingMesh);
  scene.add(freeRodGroup);

  // Junction Collar (two-string mode)
  junctionCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 0.22, 18),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.45,
    }),
  );
  junctionCollar.rotation.z = Math.PI / 2;
  scene.add(junctionCollar);

  // Colorful Beaded String
  const beadGeo = new THREE.SphereGeometry(0.09, 14, 14);
  for (let i = 0; i < NUM_BEADS; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.3,
      metalness: 0.25,
    });
    const m = new THREE.Mesh(beadGeo, mat);
    scene.add(m);
    beads.push(m);
  }

  // Main connecting lines for left & right segments
  const lGeo = new THREE.BufferGeometry();
  lGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NUM_BEADS * 3), 3));
  leftRopeLine = new THREE.Line(
    lGeo,
    new THREE.LineBasicMaterial({ color: 0x7dd3fc, linewidth: 2 }),
  );
  scene.add(leftRopeLine);

  const rGeo = new THREE.BufferGeometry();
  rGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NUM_BEADS * 3), 3));
  rightRopeLine = new THREE.Line(
    rGeo,
    new THREE.LineBasicMaterial({ color: 0xfbbf24, linewidth: 2 }),
  );
  scene.add(rightRopeLine);

  // Decomposed component dashed lines (incident & reflected)
  const incGeo = new THREE.BufferGeometry();
  incGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NUM_BEADS * 3), 3));
  incLine = new THREE.Line(
    incGeo,
    new THREE.LineDashedMaterial({
      color: 0x22d3ee,
      dashSize: 0.14,
      gapSize: 0.1,
      transparent: true,
      opacity: 0.85,
    }),
  );
  scene.add(incLine);

  const reflGeo = new THREE.BufferGeometry();
  reflGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NUM_BEADS * 3), 3));
  reflLine = new THREE.Line(
    reflGeo,
    new THREE.LineDashedMaterial({
      color: 0xfb7185,
      dashSize: 0.14,
      gapSize: 0.1,
      transparent: true,
      opacity: 0.85,
    }),
  );
  scene.add(reflLine);

  updateBoundaryVisuals();
};

const updateBoundaryVisuals = () => {
  if (wallGroup) wallGroup.visible = boundaryMode.value === "fixed";
  if (freeRodGroup) freeRodGroup.visible = boundaryMode.value === "free";
  if (junctionCollar) junctionCollar.visible = hasSecondMedium.value;

  const mid = Math.floor((NUM_BEADS - 1) / 2);
  beads.forEach((b, idx) => {
    const mat = b.material as THREE.MeshStandardMaterial;
    if (hasSecondMedium.value && idx > mid) {
      const heavy = densityRatio.value >= 1;
      mat.color.setHex(heavy ? 0xf59e0b : 0xa78bfa);
      const s = THREE.MathUtils.clamp(0.7 + Math.sqrt(densityRatio.value) * 0.45, 0.72, 1.85);
      b.scale.setScalar(s);
    } else {
      mat.color.setHex(0x38bdf8);
      b.scale.setScalar(0.95);
    }
  });
};

const updateThreeVisuals = () => {
  const t = simTime.value;
  const xb = boundaryX.value;

  const leftAttr = leftRopeLine?.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
  const rightAttr = rightRopeLine?.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
  const incAttr = incLine?.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
  const reflAttr = reflLine?.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;

  let leftCount = 0;
  let rightCount = 0;
  let compCount = 0;

  for (let i = 0; i < NUM_BEADS; i++) {
    const x = X_LEFT + (i / (NUM_BEADS - 1)) * (X_RIGHT - X_LEFT);
    const val = evaluatePoint(x, t);
    const bead = beads[i];
    if (bead) bead.position.set(x, val.yTotal, 0);

    if (x <= xb + 1e-6) {
      leftAttr?.setXYZ(leftCount++, x, val.yTotal, 0);
      incAttr?.setXYZ(compCount, x, val.yInc, 0.12);
      reflAttr?.setXYZ(compCount, x, val.yRefl, -0.12);
      compCount++;
    } else {
      rightAttr?.setXYZ(rightCount++, x, val.yTotal, 0);
    }
  }

  if (leftRopeLine && leftAttr) {
    leftRopeLine.geometry.setDrawRange(0, leftCount);
    leftAttr.needsUpdate = true;
  }
  if (rightRopeLine && rightAttr) {
    rightRopeLine.visible = hasSecondMedium.value && rightCount > 1;
    rightRopeLine.geometry.setDrawRange(0, rightCount);
    rightAttr.needsUpdate = true;
  }
  if (incLine && incAttr) {
    incLine.visible = showComponents.value;
    incLine.geometry.setDrawRange(0, compCount);
    incAttr.needsUpdate = true;
    incLine.computeLineDistances();
  }
  if (reflLine && reflAttr) {
    reflLine.visible = showComponents.value;
    reflLine.geometry.setDrawRange(0, compCount);
    reflAttr.needsUpdate = true;
    reflLine.computeLineDistances();
  }
  if (eqLine) eqLine.visible = showEquilibrium.value;

  const srcY = evaluatePoint(X_LEFT, t).yTotal;
  if (sourcePlunger) sourcePlunger.position.set(X_LEFT, srcY, 0);

  const bY = evaluatePoint(xb, t).yTotal;
  if (freeRingMesh) freeRingMesh.position.y = bY;
  if (junctionCollar) junctionCollar.position.set(xb, bY, 0);

  if (junctionBody && cannonWorld) {
    junctionBody.position.set(xb, bY, 0);
    cannonWorld.step(FIXED_DT);
  }
};

const loadPolyforkAssets = async () => {
  if (!scene) return;
  isLoadingAssets.value = true;
  let anyFallback = false;

  const jobs = [
    {
      url: "/models/polyfork/oscilloscope-bench-station.glb",
      targetHeight: 1.45,
      pos: new THREE.Vector3(-4.2, -2.2, -2.6),
      rotY: 0.35,
    },
    {
      url: "/models/polyfork/lab-bench.glb",
      targetHeight: 1.05,
      pos: new THREE.Vector3(3.6, -2.2, -2.9),
      rotY: -0.25,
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
    let m: NormalizedPolyforkModel;
    if (res.status === "fulfilled") {
      m = res.value;
    } else {
      anyFallback = true;
      m = createFallbackModel(
        new THREE.BoxGeometry(1.6, 1.0, 0.8),
        new THREE.MeshStandardMaterial({ color: 0x334155 }),
        true,
      );
    }
    m.object.position.copy(j.pos);
    scene.add(m.object);
    loadedModels.push(m);
  });

  assetFallbackUsed.value = anyFallback;
  isLoadingAssets.value = false;
};

const recordSnapshot = () => {
  const xb = boundaryX.value;
  const val = evaluatePoint(xb, simTime.value);
  simLogs.value.push({
    t: simTime.value,
    x: xb,
    yTotal: val.yTotal,
    yInc: val.yInc,
    yRefl: val.yRefl,
    yTrans: val.yTrans,
  });
  if (simLogs.value.length > MAX_LOG_FRAMES) {
    simLogs.value.shift();
  }
};

const resetCameraView = () => {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.1, 1.25 / Math.max(0.45, aspect)) : 1;
  camera.position.set(0, 1.6, Math.min(controls.maxDistance * 0.92, 11.4 * aspectScale));
  controls.target.set(0, 0, 0);
  controls.update();
};

// Chart.js
const buildChartConfig = () => {
  const l = ui.value;
  if (selectedChartMode.value === "comparison") {
    return {
      type: "bar" as const,
      labels: [l.grpSpeed, l.grpLambda, l.grpFreq, l.grpAmp],
      datasets: [
        {
          label: l.dsInc,
          data: [speed1.value, lambda1.value, waveFreq.value, incidentAmp.value],
          backgroundColor: "rgba(56, 189, 248, 0.8)",
          borderColor: "#38bdf8",
          borderWidth: 1,
        },
        {
          label: l.dsRefl,
          data: [speed1.value, lambda1.value, waveFreq.value, Math.abs(reflectedAmp.value)],
          backgroundColor: "rgba(251, 113, 133, 0.8)",
          borderColor: "#fb7185",
          borderWidth: 1,
        },
        {
          label: l.dsTrans,
          data: hasSecondMedium.value
            ? [speed2.value, lambda2.value, waveFreq.value, transmittedAmp.value]
            : [0, 0, 0, 0],
          backgroundColor: "rgba(251, 191, 36, 0.8)",
          borderColor: "#fbbf24",
          borderWidth: 1,
        },
      ],
      xTitle: "",
      yTitle: "",
    };
  }

  const totalPts: { x: number; y: number }[] = [];
  const incPts: { x: number; y: number }[] = [];
  const reflPts: { x: number; y: number }[] = [];
  const t = simTime.value;
  for (let i = 0; i <= 80; i++) {
    const x = X_LEFT + (i / 80) * (X_RIGHT - X_LEFT);
    const val = evaluatePoint(x, t);
    totalPts.push({ x, y: val.yTotal });
    if (x <= boundaryX.value + 1e-6) {
      incPts.push({ x, y: val.yInc });
      reflPts.push({ x, y: val.yRefl });
    }
  }
  return {
    type: "line" as const,
    labels: [] as string[],
    datasets: [
      {
        label: l.dsTotal,
        data: totalPts,
        borderColor: "#38bdf8",
        borderWidth: 2.2,
        pointRadius: 0,
        tension: 0.15,
      },
      {
        label: l.dsInc,
        data: incPts,
        borderColor: "#22d3ee",
        borderDash: [4, 3],
        borderWidth: 1.4,
        pointRadius: 0,
      },
      {
        label: l.dsRefl,
        data: reflPts,
        borderColor: "#fb7185",
        borderDash: [4, 3],
        borderWidth: 1.4,
        pointRadius: 0,
      },
    ],
    xTitle: l.axisX,
    yTitle: l.axisY,
  };
};

const initChart = () => {
  if (!chartCanvasRef.value) return;
  const ctx = chartCanvasRef.value.getContext("2d");
  if (!ctx) return;
  const cfg = buildChartConfig();
  chartInstance = new Chart(ctx, {
    type: cfg.type,
    data: {
      labels: cfg.labels,
      datasets: cfg.datasets as never,
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: { labels: { boxWidth: 10, font: { size: 10 } } },
      },
      scales:
        cfg.type === "bar"
          ? {
              x: { ticks: { font: { size: 10 } } },
              y: { beginAtZero: true, ticks: { font: { size: 9 } } },
            }
          : {
              x: {
                type: "linear",
                min: X_LEFT,
                max: X_RIGHT,
                title: { display: true, text: cfg.xTitle, font: { size: 10 } },
                ticks: { font: { size: 9 } },
              },
              y: {
                min: -2.2,
                max: 2.2,
                title: { display: true, text: cfg.yTitle, font: { size: 10 } },
                ticks: { font: { size: 9 } },
              },
            },
    },
  });
};

const updateChart = () => {
  if (!chartInstance) return;
  const cfg = buildChartConfig();
  const currentType = (chartInstance.config as { type: string }).type;
  if (currentType !== cfg.type) {
    chartInstance.destroy();
    chartInstance = null;
    initChart();
    return;
  }
  chartInstance.data.labels = cfg.labels;
  chartInstance.data.datasets = cfg.datasets as never;
  chartInstance.update("none");
};

// CSV Exports
const triggerCSV = (filename: string, content: string) => {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const exportChartToCSV = () => {
  if (selectedChartMode.value === "comparison") {
    const header = "quantity,incident,reflected,transmitted";
    const rows = [
      `v_mps,${speed1.value.toFixed(4)},${speed1.value.toFixed(4)},${hasSecondMedium.value ? speed2.value.toFixed(4) : 0}`,
      `lambda_m,${lambda1.value.toFixed(4)},${lambda1.value.toFixed(4)},${hasSecondMedium.value ? lambda2.value.toFixed(4) : 0}`,
      `f_Hz,${waveFreq.value.toFixed(4)},${waveFreq.value.toFixed(4)},${waveFreq.value.toFixed(4)}`,
      `abs_A_m,${incidentAmp.value.toFixed(4)},${Math.abs(reflectedAmp.value).toFixed(4)},${hasSecondMedium.value ? transmittedAmp.value.toFixed(4) : 0}`,
    ];
    triggerCSV("wave-reflection-comparison.csv", [header, ...rows].join("\n"));
  } else {
    const header = "x_m,y_total_m,y_incident_m,y_reflected_m,y_transmitted_m";
    const rows: string[] = [];
    for (let i = 0; i <= 80; i++) {
      const x = X_LEFT + (i / 80) * (X_RIGHT - X_LEFT);
      const val = evaluatePoint(x, simTime.value);
      rows.push(`${x.toFixed(3)},${val.yTotal.toFixed(5)},${val.yInc.toFixed(5)},${val.yRefl.toFixed(5)},${val.yTrans.toFixed(5)}`);
    }
    triggerCSV("wave-reflection-profile.csv", [header, ...rows].join("\n"));
  }
};

const exportLogsToCSV = () => {
  const header = "t_s,boundary_x_m,y_total_m,y_incident_m,y_reflected_m,y_transmitted_m";
  const rows = simLogs.value.map((r) =>
    `${r.t.toFixed(4)},${r.x.toFixed(3)},${r.yTotal.toFixed(5)},${r.yInc.toFixed(5)},${r.yRefl.toFixed(5)},${r.yTrans.toFixed(5)}`,
  );
  triggerCSV("wave-reflection-simulation.csv", [header, ...rows].join("\n"));
};

// Render Loop
const animate = () => {
  animationFrameId = requestAnimationFrame(animate);
  if (!isPaused.value) {
    simTime.value += FIXED_DT * timeScale.value;
    // Auto-loop single pulse after it leaves the left end cleanly
    if (waveform.value !== "sine") {
      const maxTime = (2 * (boundaryX.value - X_LEFT)) / speed1.value + 2.8;
      if (simTime.value > maxTime) simTime.value = 0;
    }
    recordSnapshot();
    frameCounter++;
    if (frameCounter % 4 === 0 && selectedChartMode.value === "profile") {
      updateChart();
    }
  }
  updateThreeVisuals();
  controls?.update();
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
watch([densityRatio, tensionN, incidentAmp, waveFreq, boundaryMode], () => updateChart());
watch(locale, () => updateChart());
watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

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
