<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Acoustic Simulation Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#08111f]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
      ></canvas>

      <!-- SSR Placeholder -->
      <div
        v-if="!isClient"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#08111f] text-slate-200"
      >
        <span
          class="loading loading-spinner loading-md text-sky-400 mr-2"
        ></span>
        {{ ui.loadingEnv }}
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[58%] sm:max-w-none sm:min-w-[235px]"
        >
          <div
            class="font-bold tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm text-sky-300"
          >
            <Icon
              name="lucide:audio-waveform"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ activeModeLabel }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-emerald-300">
            <span>{{ ui.hudHarmonic }}</span>
            <span>n = {{ harmonic }} ({{ harmonicNameShort }})</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-sky-200">
            <span>f<sub>{{ harmonic }}</sub></span>
            <span>{{ currentFreqHz.toFixed(1) }} Hz · {{ musicalNoteLabel }}</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-amber-300">
              <span>λ<sub>{{ harmonic }}</sub> / v</span>
              <span>
                {{ currentWavelengthM.toFixed(3) }} m · {{ currentWaveSpeed.toFixed(1) }} m/s
              </span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>N / A</span>
              <span>{{ nodePositionsM.length }} {{ ui.nodesShort }} · {{ antinodePositionsM.length }} {{ ui.antinodesShort }}</span>
            </div>
            <div class="flex justify-between gap-4 text-violet-300">
              <span>f<sub>1</sub></span>
              <span>{{ fundamentalFreqHz.toFixed(1) }} Hz · L = {{ lengthM.toFixed(2) }} m</span>
            </div>
          </div>
        </div>

        <!-- Top Right Quick Action Pills -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[42%] sm:max-w-none"
        >
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              isAudioPlaying
                ? 'btn-success border-success'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="isAudioPlaying ? ui.muteAudioTitle : ui.playAudioTitle"
            @click="toggleAudio"
          >
            <Icon
              :name="isAudioPlaying ? 'lucide:volume-2' : 'lucide:volume-x'"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
            <span class="hidden sm:inline">{{ isAudioPlaying ? ui.soundOn : ui.soundOff }}</span>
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
            @click="isPaused = !isPaused"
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
              showTravelingWaves
                ? 'btn-info border-info'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleTravelingTitle"
            @click="showTravelingWaves = !showTravelingWaves"
          >
            <Icon name="lucide:waves" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.travelingShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/75 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.resetCameraTitle"
            @click="resetCameraView"
          >
            <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/75 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.helpTitle"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:help-circle" class="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <!-- Boundary Condition Pill -->
        <div
          class="rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-1.5 text-[10px] sm:text-[11px] border border-white/10 shadow-lg flex items-center gap-1.5 self-start max-w-full"
        >
          <Icon name="lucide:pin" class="h-3.5 w-3.5 text-rose-400 shrink-0" />
          <span class="truncate">{{ boundarySummaryText }}</span>
        </div>

        <!-- Compact Legend -->
        <div
          class="flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-1.5 text-[10px] sm:text-[11px] border border-white/10 shadow-lg self-start sm:self-end sm:ml-auto"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block h-1 w-3 rounded-full bg-sky-400"></span>
            y(x,t)
          </span>
          <span v-if="showTravelingWaves" class="flex items-center gap-1 text-cyan-300">
            <span class="inline-block h-0.5 w-3 border-t-2 border-dashed border-cyan-300"></span>
            y<sub>+</sub>
          </span>
          <span v-if="showTravelingWaves" class="flex items-center gap-1 text-amber-300">
            <span class="inline-block h-0.5 w-3 border-t-2 border-dashed border-amber-300"></span>
            y<sub>−</sub>
          </span>
          <span v-if="waveMode !== 'string' && showPressureWave" class="flex items-center gap-1 text-rose-300">
            <span class="inline-block h-0.5 w-3 rounded-full bg-rose-400"></span>
            Δp
          </span>
          <span v-if="showMarkers" class="flex items-center gap-1 text-rose-300">
            <span class="inline-block h-2 w-2 rounded-full bg-rose-400"></span>
            N
          </span>
          <span v-if="showMarkers" class="flex items-center gap-1 text-emerald-300">
            <span class="inline-block h-2 w-2 rounded-full bg-emerald-400"></span>
            A
          </span>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog
        class="modal"
        :class="{ 'modal-open': showHelpModal }"
        @click.self="showHelpModal = false"
      >
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6">
          <div class="flex items-center justify-between gap-2 mb-3">
            <h3 class="font-bold text-base sm:text-lg flex items-center gap-2">
              <Icon name="lucide:audio-waveform" class="h-5 w-5 text-primary" />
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

          <div
            class="overflow-y-auto max-h-[68dvh] pr-2 space-y-4 text-xs sm:text-sm leading-relaxed"
          >
            <p class="text-base-content/85">{{ ui.helpOverview }}</p>

            <div class="rounded-xl bg-base-200 p-3 sm:p-4 space-y-2">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:sigma" class="h-4 w-4 text-primary" />
                {{ ui.helpSuperpositionTitle }}
              </h4>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="y(x,t) = y_+(x,t) + y_-(x,t) = A\sin(kx - \omega t) + A\sin(kx + \omega t) = 2A\sin(kx)\cos(\omega t)"
                />
              </div>
              <p class="text-xs text-base-content/75">
                {{ ui.helpSuperpositionNote }}
              </p>
            </div>

            <div class="rounded-xl bg-base-200 p-3 sm:p-4 space-y-2">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-secondary" />
                {{ ui.helpModesTitle }}
              </h4>
              <div class="overflow-x-auto space-y-2">
                <MathLatex
                  :inline="false"
                  formula="\text{String (fixed–fixed):}\quad v = \sqrt{\frac{T}{\mu}}, \quad f_n = n\frac{v}{2L}, \quad n = 1,2,3,\dots"
                />
                <MathLatex
                  :inline="false"
                  formula="\text{Open–Open Pipe:}\quad v = 331.3 + 0.606\,T_{\text{air}}, \quad f_n = n\frac{v}{2L}, \quad n = 1,2,3,\dots"
                />
                <MathLatex
                  :inline="false"
                  formula="\text{Closed–Open Pipe:}\quad f_n = n\frac{v}{4L}, \quad n = 1,3,5,7,\dots"
                />
              </div>
              <p class="text-xs text-base-content/75">
                {{ ui.helpPressureNote }}
              </p>
            </div>

            <div class="rounded-xl bg-base-200/70 p-3 space-y-1.5">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:mouse-pointer-click" class="h-4 w-4 text-accent" />
                {{ ui.helpTipsTitle }}
              </h4>
              <ul class="list-disc ml-5 space-y-1 text-xs text-base-content/80">
                <li>{{ ui.helpTip1 }}</li>
                <li>{{ ui.helpTip2 }}</li>
                <li>{{ ui.helpTip3 }}</li>
                <li>{{ ui.helpTip4 }}</li>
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
          <Icon
            name="lucide:audio-waveform"
            class="h-5 w-5 text-primary shrink-0"
          />
          <h1 class="font-bold text-sm sm:text-base truncate">
            {{ ui.title }}
          </h1>
        </div>
        <button
          type="button"
          class="btn btn-ghost btn-xs gap-1"
          :title="ui.resetDefaultsTitle"
          @click="resetDefaults"
        >
          <Icon name="lucide:refresh-cw" class="h-3.5 w-3.5" />
          <span class="hidden sm:inline">{{ ui.reset }}</span>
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
            <!-- Mode Switch -->
            <div class="space-y-1">
              <label class="text-xs font-semibold text-base-content/75">
                {{ ui.modeLabel }}
              </label>
              <div class="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  class="btn btn-xs h-8 lg:h-7"
                  :class="waveMode === 'string' ? 'btn-primary' : 'btn-outline border-base-300'"
                  @click="setWaveMode('string')"
                >
                  {{ ui.modeStringShort }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-8 lg:h-7"
                  :class="waveMode === 'open-pipe' ? 'btn-primary' : 'btn-outline border-base-300'"
                  @click="setWaveMode('open-pipe')"
                >
                  {{ ui.modeOpenPipeShort }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-8 lg:h-7"
                  :class="waveMode === 'closed-pipe' ? 'btn-primary' : 'btn-outline border-base-300'"
                  @click="setWaveMode('closed-pipe')"
                >
                  {{ ui.modeClosedPipeShort }}
                </button>
              </div>
            </div>

            <!-- Harmonic Number Selector -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-base-content/75">
                  {{ ui.harmonicLabel }}
                </span>
                <span class="font-mono font-bold text-primary">
                  n = {{ harmonic }}
                </span>
              </div>
              <div class="grid grid-cols-5 gap-1">
                <button
                  v-for="nVal in availableHarmonics"
                  :key="nVal"
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 font-mono"
                  :class="
                    harmonic === nVal
                      ? 'btn-secondary'
                      : 'btn-outline border-base-300'
                  "
                  @click="harmonic = nVal"
                >
                  {{ nVal }}
                </button>
              </div>
              <p class="text-[11px] text-base-content/60">
                {{ waveMode === "closed-pipe" ? ui.closedHarmonicHint : ui.allHarmonicHint }}
              </p>
            </div>

            <!-- Physical Parameters -->
            <div class="space-y-2.5 pt-1 border-t border-base-200">
              <!-- Length L -->
              <div>
                <div class="flex justify-between text-xs mb-0.5">
                  <span>{{ ui.lengthLabel }} (L)</span>
                  <span class="font-mono font-semibold">{{ lengthM.toFixed(2) }} m</span>
                </div>
                <input
                  v-model.number="lengthM"
                  type="range"
                  min="0.30"
                  max="2.50"
                  step="0.01"
                  class="range range-primary range-sm lg:range-xs"
                />
              </div>

              <!-- String-specific controls -->
              <template v-if="waveMode === 'string'">
                <div>
                  <div class="flex justify-between text-xs mb-0.5">
                    <span>{{ ui.tensionLabel }} (T)</span>
                    <span class="font-mono font-semibold">{{ tensionN.toFixed(1) }} N</span>
                  </div>
                  <input
                    v-model.number="tensionN"
                    type="range"
                    min="10"
                    max="300"
                    step="0.5"
                    class="range range-warning range-sm lg:range-xs"
                  />
                </div>
                <div>
                  <div class="flex justify-between text-xs mb-0.5">
                    <span>{{ ui.linearDensityLabel }} (μ)</span>
                    <span class="font-mono font-semibold">{{ linearDensityGpm.toFixed(2) }} g/m</span>
                  </div>
                  <input
                    v-model.number="linearDensityGpm"
                    type="range"
                    min="0.20"
                    max="5.00"
                    step="0.05"
                    class="range range-info range-sm lg:range-xs"
                  />
                </div>
              </template>

              <!-- Pipe-specific control: Air Temperature (sets speed of sound) -->
              <template v-else>
                <div>
                  <div class="flex justify-between text-xs mb-0.5">
                    <span>{{ ui.airTempLabel }} (T<sub>air</sub>)</span>
                    <span class="font-mono font-semibold">
                      {{ airTempC.toFixed(0) }} °C (v = {{ currentWaveSpeed.toFixed(1) }} m/s)
                    </span>
                  </div>
                  <input
                    v-model.number="airTempC"
                    type="range"
                    min="-10"
                    max="50"
                    step="1"
                    class="range range-warning range-sm lg:range-xs"
                  />
                </div>
              </template>

              <!-- Amplitude A -->
              <div>
                <div class="flex justify-between text-xs mb-0.5">
                  <span>{{ ui.amplitudeLabel }} (A)</span>
                  <span class="font-mono font-semibold">{{ amplitudeScale.toFixed(2) }}×</span>
                </div>
                <input
                  v-model.number="amplitudeScale"
                  type="range"
                  min="0.30"
                  max="1.50"
                  step="0.05"
                  class="range range-accent range-sm lg:range-xs"
                />
              </div>

              <!-- Slow-motion Playback Speed -->
              <div>
                <div class="flex justify-between text-xs mb-0.5">
                  <span>{{ ui.speedScaleLabel }}</span>
                  <span class="font-mono font-semibold">{{ speedScale.toFixed(2) }}×</span>
                </div>
                <input
                  v-model.number="speedScale"
                  type="range"
                  min="0.10"
                  max="2.00"
                  step="0.05"
                  class="range range-secondary range-sm lg:range-xs"
                />
              </div>
            </div>

            <!-- Layer Toggles -->
            <div class="space-y-1.5 pt-2 border-t border-base-200">
              <div class="text-xs font-semibold text-base-content/75">
                {{ ui.layersLabel }}
              </div>
              <label class="flex items-center justify-between text-xs cursor-pointer">
                <span class="flex items-center gap-1.5">
                  <span class="inline-block h-2 w-2 rounded-full bg-cyan-400"></span>
                  {{ ui.showTravelingLabel }}
                </span>
                <input
                  v-model="showTravelingWaves"
                  type="checkbox"
                  class="toggle toggle-info toggle-xs"
                />
              </label>
              <label class="flex items-center justify-between text-xs cursor-pointer">
                <span class="flex items-center gap-1.5">
                  <span class="inline-block h-2 w-2 rounded-full bg-violet-400"></span>
                  {{ ui.showEnvelopeLabel }}
                </span>
                <input
                  v-model="showEnvelope"
                  type="checkbox"
                  class="toggle toggle-primary toggle-xs"
                />
              </label>
              <label class="flex items-center justify-between text-xs cursor-pointer">
                <span class="flex items-center gap-1.5">
                  <span class="inline-block h-2 w-2 rounded-full bg-emerald-400"></span>
                  {{ ui.showMarkersLabel }}
                </span>
                <input
                  v-model="showMarkers"
                  type="checkbox"
                  class="toggle toggle-success toggle-xs"
                />
              </label>
              <template v-if="waveMode !== 'string'">
                <label class="flex items-center justify-between text-xs cursor-pointer">
                  <span class="flex items-center gap-1.5">
                    <span class="inline-block h-2 w-2 rounded-full bg-sky-300"></span>
                    {{ ui.showAirParticlesLabel }}
                  </span>
                  <input
                    v-model="showAirParticles"
                    type="checkbox"
                    class="toggle toggle-accent toggle-xs"
                  />
                </label>
                <label class="flex items-center justify-between text-xs cursor-pointer">
                  <span class="flex items-center gap-1.5">
                    <span class="inline-block h-2 w-2 rounded-full bg-rose-400"></span>
                    {{ ui.showPressureWaveLabel }}
                  </span>
                  <input
                    v-model="showPressureWave"
                    type="checkbox"
                    class="toggle toggle-error toggle-xs"
                  />
                </label>
              </template>
            </div>

            <!-- Web Audio Tone Controls -->
            <div class="space-y-1.5 pt-2 border-t border-base-200">
              <button
                type="button"
                class="btn btn-sm lg:btn-xs w-full gap-1.5"
                :class="isAudioPlaying ? 'btn-success' : 'btn-outline btn-success'"
                @click="toggleAudio"
              >
                <Icon
                  :name="isAudioPlaying ? 'lucide:volume-2' : 'lucide:volume-x'"
                  class="h-3.5 w-3.5"
                />
                {{ isAudioPlaying ? ui.stopTone : ui.playTone }}
                <span class="font-mono text-[11px] opacity-85">
                  ({{ clampedAudioFreqHz.toFixed(0) }} Hz)
                </span>
              </button>
              <div v-if="isAudioPlaying" class="flex items-center gap-2 text-xs">
                <Icon name="lucide:volume-1" class="h-3.5 w-3.5 text-base-content/60" />
                <input
                  v-model.number="audioVolume"
                  type="range"
                  min="0.02"
                  max="0.35"
                  step="0.01"
                  class="range range-success range-xs flex-1"
                />
              </div>
              <p
                v-if="currentFreqHz !== clampedAudioFreqHz"
                class="text-[10px] text-warning leading-tight"
              >
                {{ ui.audioClampedNote }}
              </p>
            </div>

            <!-- Presets -->
            <div class="space-y-1.5 pt-2 border-t border-base-200">
              <div class="text-xs font-semibold text-base-content/75">
                {{ ui.presetsLabel }}
              </div>
              <div class="grid grid-cols-1 gap-1">
                <button
                  v-for="preset in presets"
                  :key="preset.id"
                  type="button"
                  class="btn btn-ghost btn-xs h-7 lg:h-6 min-h-0 justify-start border border-base-300 text-left font-normal"
                  @click="applyPreset(preset)"
                >
                  <Icon :name="preset.icon" class="h-3.5 w-3.5 text-primary shrink-0" />
                  <span class="truncate">{{ preset.label }}</span>
                </button>
              </div>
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
                class="btn btn-xs h-7 lg:h-6 min-h-0"
                :class="chartMode === 'profile' ? 'btn-secondary' : 'btn-outline border-base-300'"
                @click="chartMode = 'profile'"
              >
                {{ ui.chartProfileBtn }}
              </button>
              <button
                type="button"
                class="btn btn-xs h-7 lg:h-6 min-h-0"
                :class="chartMode === 'spectrum' ? 'btn-secondary' : 'btn-outline border-base-300'"
                @click="chartMode = 'spectrum'"
              >
                {{ ui.chartSpectrumBtn }}
              </button>
            </div>
            <div class="h-60 sm:h-64 lg:h-52 w-full">
              <canvas ref="chartCanvasRef"></canvas>
            </div>
            <p class="text-[10px] text-base-content/60 leading-tight">
              {{ chartMode === "profile" ? ui.chartProfileNote : ui.chartSpectrumNote }}
            </p>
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
            <div class="grid grid-cols-2 gap-1.5 text-xs">
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] text-base-content/60">
                  {{ ui.dataFreqN }} (f<sub>{{ harmonic }}</sub>)
                </div>
                <div class="font-mono font-bold text-primary">
                  {{ currentFreqHz.toFixed(2) }} Hz
                </div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] text-base-content/60">
                  {{ ui.dataFundamental }} (f<sub>1</sub>)
                </div>
                <div class="font-mono font-bold text-secondary">
                  {{ fundamentalFreqHz.toFixed(2) }} Hz
                </div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] text-base-content/60">
                  {{ ui.dataWavelength }} (λ<sub>{{ harmonic }}</sub>)
                </div>
                <div class="font-mono font-bold text-sky-500">
                  {{ currentWavelengthM.toFixed(3) }} m
                </div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] text-base-content/60">
                  {{ ui.dataWaveSpeed }} (v)
                </div>
                <div class="font-mono font-bold text-amber-500">
                  {{ currentWaveSpeed.toFixed(2) }} m/s
                </div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] text-base-content/60">
                  {{ ui.dataPeriod }} (T<sub>{{ harmonic }}</sub>)
                </div>
                <div class="font-mono font-bold">
                  {{ (1000 / Math.max(0.01, currentFreqHz)).toFixed(3) }} ms
                </div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] text-base-content/60">
                  {{ ui.dataMusicalPitch }}
                </div>
                <div class="font-mono font-bold text-emerald-500">
                  {{ musicalNoteLabel }}
                </div>
              </div>
            </div>

            <!-- Node & Antinode Positions -->
            <div
              class="rounded-lg bg-base-200/80 border border-base-300 px-2.5 py-2 text-[11px] space-y-1.5"
            >
              <div>
                <div class="flex justify-between items-center text-[10px] text-base-content/70 font-semibold">
                  <span>{{ ui.dataNodesTitle }}</span>
                  <span class="badge badge-xs badge-error font-mono">{{ nodePositionsM.length }}</span>
                </div>
                <div class="font-mono text-[10px] text-base-content/90 break-words mt-0.5">
                  {{ formatPositions(nodePositionsM) }}
                </div>
              </div>
              <div class="border-t border-base-300 pt-1">
                <div class="flex justify-between items-center text-[10px] text-base-content/70 font-semibold">
                  <span>{{ ui.dataAntinodesTitle }}</span>
                  <span class="badge badge-xs badge-success font-mono">{{ antinodePositionsM.length }}</span>
                </div>
                <div class="font-mono text-[10px] text-base-content/90 break-words mt-0.5">
                  {{ formatPositions(antinodePositionsM) }}
                </div>
              </div>
            </div>

            <!-- Snapshot Controls -->
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                class="btn btn-accent btn-sm lg:btn-xs flex-1 gap-1"
                @click="captureSnapshot"
              >
                <Icon name="lucide:plus" class="h-3.5 w-3.5" />
                {{ ui.recordPoint }} ({{ simLogs.length }})
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-sm lg:btn-xs px-2"
                :disabled="simLogs.length === 0"
                :title="ui.clearLogsTitle"
                @click="clearLogs"
              >
                <Icon name="lucide:trash-2" class="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full gap-1.5"
              @click="exportLogsToCSV"
            >
              <Icon name="lucide:file-spreadsheet" class="h-3.5 w-3.5" />
              {{ ui.exportCsv }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import Chart from "chart.js/auto";

type WaveMode = "string" | "open-pipe" | "closed-pipe";
type ChartMode = "profile" | "spectrum";
type MobilePanelTab = "control" | "chart" | "data";

interface PresetConfig {
  id: string;
  label: string;
  icon: string;
  mode: WaveMode;
  harmonic: number;
  lengthM: number;
  tensionN?: number;
  linearDensityGpm?: number;
  airTempC?: number;
  amplitudeScale: number;
  speedScale: number;
  showTravelingWaves: boolean;
  showEnvelope: boolean;
  showMarkers: boolean;
  showAirParticles?: boolean;
  showPressureWave?: boolean;
}

interface SnapshotLog {
  index: number;
  mode: WaveMode;
  harmonic: number;
  lengthM: number;
  waveSpeed: number;
  fundamentalHz: number;
  freqHz: number;
  wavelengthM: number;
  periodMs: number;
  nodeCount: number;
  antinodeCount: number;
  note: string;
}

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const SAMPLE_COUNT = 128;
const TUBE_RADIAL_SEG = 8;
const DASH_SEGMENTS = 72;
const AIR_PARTICLE_COUNT = 380;

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        title: "波的疊加與駐波",
        loadingEnv: "正在初始化 3D 聲學實驗室…",
        reset: "重設",
        resetDefaultsTitle: "還原預設參數",
        close: "關閉",
        pause: "暫停",
        resume: "繼續",
        soundOn: "發聲中",
        soundOff: "播放音高",
        playAudioTitle: "啟用 Web Audio 合成對應頻率音高",
        muteAudioTitle: "靜音並停止音高輸出",
        travelingShort: "行進波",
        toggleTravelingTitle: "顯示或隱藏左右反向行進波分量",
        resetCameraTitle: "重設視角",
        helpTitle: "物理原理說明",
        dragResizeTitle: "拖曳調整側邊欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "參數控制",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        hudHarmonic: "諧波",
        nodesShort: "節點",
        antinodesShort: "腹點",
        modeLabel: "振動介質與邊界條件",
        modeStringShort: "兩端固定弦",
        modeOpenPipeShort: "開管氣柱",
        modeClosedPipeShort: "閉管氣柱",
        harmonicLabel: "諧波階數",
        allHarmonicHint: "兩端對稱邊界：基頻與所有整數倍泛音皆可形成駐波。",
        closedHarmonicHint: "一閉一開邊界：僅能形成奇數倍諧波 (n = 1, 3, 5, 7, 9)。",
        lengthLabel: "長度",
        tensionLabel: "張力",
        linearDensityLabel: "線密度",
        airTempLabel: "氣溫",
        amplitudeLabel: "振幅倍率",
        speedScaleLabel: "慢動作倍速",
        layersLabel: "顯示圖層",
        showTravelingLabel: "左／右反向行進波 (y₊, y₋)",
        showEnvelopeLabel: "駐波包絡線 (±2A)",
        showMarkersLabel: "波節 (N) 與波腹 (A) 標記",
        showAirParticlesLabel: "縱波空氣分子疏密粒子",
        showPressureWaveLabel: "聲壓變化曲線 (Δp)",
        playTone: "播放共鳴音高",
        stopTone: "停止音高",
        audioClampedNote: "真實頻率超出安全聽覺範圍，音效輸出已自動限幅於 55–4000 Hz。",
        presetsLabel: "經典實驗預設",
        chartProfileBtn: "疊加波形",
        chartSpectrumBtn: "諧波頻譜",
        chartProfileNote: "虛線為右行波 y₊（青）與左行波 y₋（琥珀），實線為疊加駐波 y（天藍）。",
        chartSpectrumNote: "高亮柱為目前共振諧波階數；閉管氣柱僅出現奇數倍諧波。",
        dataFreqN: "共振頻率",
        dataFundamental: "基頻",
        dataWavelength: "波長",
        dataWaveSpeed: "波速",
        dataPeriod: "週期",
        dataMusicalPitch: "對應音高",
        dataNodesTitle: "波節位置 (m)",
        dataAntinodesTitle: "波腹位置 (m)",
        recordPoint: "記錄數據",
        clearLogsTitle: "清除紀錄",
        exportCsv: "匯出 CSV 實驗紀錄",
        helpModalTitle: "波的疊加與駐波：物理原理",
        helpOverview:
          "駐波並非「靜止不動的波」，而是兩列振幅與頻率相同、行進方向相反的行進波（y₊ 與 y₋）持續疊加干涉的結果。在某些固定位置（波節 N）兩波始終相消，振幅恆為零；在波節中點（波腹 A）兩波同相相加，振幅達到最大 2A。",
        helpSuperpositionTitle: "行進波疊加與駐波方程式",
        helpSuperpositionNote:
          "開啟「左／右反向行進波」並放慢速度，即可觀察青色右行波與琥珀色左行波如何穿透彼此、並在固定邊界處同步抵消產生波節。",
        helpModesTitle: "三種駐波邊界條件與頻率公式",
        helpPressureNote:
          "氣柱模式中，顯示的是「空氣分子位移駐波」s(x,t)：開口端位移振幅最大（位移波腹），閉口端無法移動（位移波節）。而聲壓變化 Δp 與位移梯度成正比，與位移相位差 λ/4（因此開口端為聲壓波節、閉口端為聲壓波腹）。",
        helpTipsTitle: "互動觀察建議",
        helpTip1: "切換「兩端固定弦 / 開管氣柱 / 閉管氣柱」並比較「諧波頻譜」中偶數倍諧波的變化。",
        helpTip2: "在氣柱模式下觀察縱波空氣分子的疏密變化：紅橘色代表壓縮區（高壓），藍色代表稀疏區（低壓）。",
        helpTip3: "開啟「播放共鳴音高」可即時聽見調整弦長 L、張力 T 或諧波階數 n 時的音高變化。",
        helpTip4: "拖曳 3D 畫面旋轉視角、滾輪縮放；在手機版可用上方分頁切換「控制 / 圖表 / 數據」。",
        chartYLabel: "位移 / A",
        chartXLabel: "位置 x / L",
        chartFreqAxis: "頻率 (Hz)",
        chartHarmonicAxis: "諧波階數 n",
        datasetRight: "右行波 y₊",
        datasetLeft: "左行波 y₋",
        datasetStanding: "駐波 y = y₊ + y₋",
        datasetEnvPos: "上包絡線 +2A",
        datasetEnvNeg: "下包絡線 −2A",
        datasetSpectrum: "諧波頻率 fₙ (Hz)",
      }
    : {
        title: "Standing Waves",
        loadingEnv: "Initializing 3D acoustic lab…",
        reset: "Reset",
        resetDefaultsTitle: "Reset default parameters",
        close: "Close",
        pause: "Pause",
        resume: "Resume",
        soundOn: "Sound On",
        soundOff: "Play Tone",
        playAudioTitle: "Synthesize the active resonance frequency with Web Audio",
        muteAudioTitle: "Mute and stop tone output",
        travelingShort: "Traveling",
        toggleTravelingTitle: "Show or hide opposing traveling wave components",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Physics guide",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        hudHarmonic: "Mode",
        nodesShort: "nodes",
        antinodesShort: "antinodes",
        modeLabel: "Medium & Boundary Condition",
        modeStringShort: "Fixed String",
        modeOpenPipeShort: "Open Pipe",
        modeClosedPipeShort: "Closed Pipe",
        harmonicLabel: "Harmonic Number",
        allHarmonicHint: "Symmetric ends: fundamental and all integer harmonics resonate.",
        closedHarmonicHint: "Closed–open end: only odd harmonics resonate (n = 1, 3, 5, 7, 9).",
        lengthLabel: "Length",
        tensionLabel: "Tension",
        linearDensityLabel: "Linear Density",
        airTempLabel: "Air Temp",
        amplitudeLabel: "Amplitude",
        speedScaleLabel: "Slow Motion",
        layersLabel: "Visual Layers",
        showTravelingLabel: "Left/Right traveling waves (y₊, y₋)",
        showEnvelopeLabel: "Standing-wave envelope (±2A)",
        showMarkersLabel: "Node (N) & Antinode (A) markers",
        showAirParticlesLabel: "Longitudinal air molecules",
        showPressureWaveLabel: "Pressure wave overlay (Δp)",
        playTone: "Play Resonance Tone",
        stopTone: "Stop Tone",
        audioClampedNote: "Real frequency is outside safe playback bounds; audio is clamped to 55–4000 Hz.",
        presetsLabel: "Classic Presets",
        chartProfileBtn: "Wave Profile",
        chartSpectrumBtn: "Harmonic Spectrum",
        chartProfileNote: "Dashed cyan (y₊) & amber (y₋) traveling waves sum into the bold standing wave (y).",
        chartSpectrumNote: "Highlighted bar marks the active harmonic; closed pipes show odd harmonics only.",
        dataFreqN: "Resonance Freq",
        dataFundamental: "Fundamental",
        dataWavelength: "Wavelength",
        dataWaveSpeed: "Wave Speed",
        dataPeriod: "Period",
        dataMusicalPitch: "Closest Pitch",
        dataNodesTitle: "Node Positions (m)",
        dataAntinodesTitle: "Antinode Positions (m)",
        recordPoint: "Record Point",
        clearLogsTitle: "Clear recorded logs",
        exportCsv: "Export CSV Log",
        helpModalTitle: "Wave Superposition & Standing Waves",
        helpOverview:
          "A standing wave is not a frozen wave—it is the continuous superposition of two identical waves traveling in opposite directions (y₊ and y₋). At Nodes (N) they cancel out permanently; at Antinodes (A) they reinforce constructively to double amplitude 2A.",
        helpSuperpositionTitle: "Superposition & Standing-Wave Equation",
        helpSuperpositionNote:
          "Enable Left/Right traveling waves and slow down time to watch the cyan right-going wave and amber left-going wave pass through one another while keeping fixed boundary nodes stationary.",
        helpModesTitle: "Boundary Conditions & Harmonic Formulas",
        helpPressureNote:
          "Air-column plots show displacement standing waves s(x,t): antinodes at open ends and nodes at closed ends. Pressure variation Δp is proportional to −∂s/∂x, shifted by λ/4 (pressure nodes at open ends, antinodes at closed ends).",
        helpTipsTitle: "Exploration Tips",
        helpTip1: "Switch between Fixed String, Open Pipe, and Closed Pipe, then inspect the Harmonic Spectrum for missing even harmonics.",
        helpTip2: "In pipe modes, warm orange molecules show compression (high pressure) and cool blue molecules show rarefaction (low pressure).",
        helpTip3: "Turn on Play Resonance Tone to hear how pitch responds to length L, tension T, and harmonic number n.",
        helpTip4: "Drag to orbit and scroll to zoom the 3D scene; on mobile use the tabs above to switch Controls, Charts, and Data.",
        chartYLabel: "Displacement / A",
        chartXLabel: "Position x / L",
        chartFreqAxis: "Frequency (Hz)",
        chartHarmonicAxis: "Harmonic n",
        datasetRight: "Right-going y₊",
        datasetLeft: "Left-going y₋",
        datasetStanding: "Standing y = y₊ + y₋",
        datasetEnvPos: "Envelope +2A",
        datasetEnvNeg: "Envelope −2A",
        datasetSpectrum: "Harmonic fₙ (Hz)",
      },
);

useHead(
  computed(() => ({
    title: `${ui.value.title} — PhySim`,
  })),
);

// Reactive layout & UI state
const isClient = ref(false);
const canvasContainer = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

const sidebarWidth = ref(350);
const activeMobileTab = ref<MobilePanelTab>("control");
const showHelpModal = ref(false);
const chartMode = ref<ChartMode>("profile");

// Simulation state
const waveMode = ref<WaveMode>("string");
const harmonic = ref(3);
const lengthM = ref(1.2);
const tensionN = ref(80.0);
const linearDensityGpm = ref(1.0); // g/m
const airTempC = ref(20);
const amplitudeScale = ref(1.0);
const speedScale = ref(0.55);
const isPaused = ref(false);

const showTravelingWaves = ref(true);
const showEnvelope = ref(true);
const showMarkers = ref(true);
const showAirParticles = ref(true);
const showPressureWave = ref(false);

// Audio state
const isAudioPlaying = ref(false);
const audioVolume = ref(0.14);

// Recorded snapshots
const simLogs = ref<SnapshotLog[]>([]);

// Physics computed quantities
const availableHarmonics = computed<number[]>(() =>
  waveMode.value === "closed-pipe" ? [1, 3, 5, 7, 9] : [1, 2, 3, 4, 5],
);

const currentWaveSpeed = computed<number>(() => {
  if (waveMode.value === "string") {
    const muKgPerM = Math.max(0.0001, linearDensityGpm.value / 1000);
    return Math.sqrt(Math.max(1, tensionN.value) / muKgPerM);
  }
  return 331.3 + 0.606 * airTempC.value;
});

const fundamentalFreqHz = computed<number>(() => {
  const denom = waveMode.value === "closed-pipe" ? 4 * lengthM.value : 2 * lengthM.value;
  return currentWaveSpeed.value / Math.max(0.05, denom);
});

const currentFreqHz = computed<number>(() => harmonic.value * fundamentalFreqHz.value);

const currentWavelengthM = computed<number>(() => {
  const mult = waveMode.value === "closed-pipe" ? 4 : 2;
  return (mult * lengthM.value) / harmonic.value;
});

const clampedAudioFreqHz = computed<number>(() =>
  Math.min(4000, Math.max(55, currentFreqHz.value)),
);

const nodePositionsM = computed<number[]>(() => {
  const n = harmonic.value;
  const L = lengthM.value;
  const pts: number[] = [];
  if (waveMode.value === "string") {
    for (let j = 0; j <= n; j++) pts.push((j * L) / n);
  } else if (waveMode.value === "open-pipe") {
    for (let j = 0; j < n; j++) pts.push(((j + 0.5) * L) / n);
  } else {
    for (let j = 0; 2 * j < n; j++) pts.push(((2 * j) * L) / n);
  }
  return pts;
});

const antinodePositionsM = computed<number[]>(() => {
  const n = harmonic.value;
  const L = lengthM.value;
  const pts: number[] = [];
  if (waveMode.value === "string") {
    for (let j = 0; j < n; j++) pts.push(((j + 0.5) * L) / n);
  } else if (waveMode.value === "open-pipe") {
    for (let j = 0; j <= n; j++) pts.push((j * L) / n);
  } else {
    for (let j = 0; 2 * j + 1 <= n; j++) pts.push(((2 * j + 1) * L) / n);
  }
  return pts;
});

const activeModeLabel = computed(() => {
  if (waveMode.value === "string") return ui.value.modeStringShort;
  if (waveMode.value === "open-pipe") return ui.value.modeOpenPipeShort;
  return ui.value.modeClosedPipeShort;
});

const harmonicNameShort = computed(() => {
  if (harmonic.value === 1) return isZh.value ? "基頻" : "Fundamental";
  if (waveMode.value === "closed-pipe") {
    const idx = (harmonic.value - 1) / 2;
    return isZh.value ? `第 ${idx} 泛音` : `${ordinal(idx)} overtone`;
  }
  const idx = harmonic.value - 1;
  return isZh.value ? `第 ${idx} 泛音` : `${ordinal(idx)} overtone`;
});

const boundarySummaryText = computed(() => {
  if (waveMode.value === "string") {
    return isZh.value
      ? "x = 0 固定端（節點 N） · x = L 固定端（節點 N）"
      : "x = 0 fixed (Node) · x = L fixed (Node)";
  }
  if (waveMode.value === "open-pipe") {
    return isZh.value
      ? "x = 0 開口端（位移波腹 A） · x = L 開口端（位移波腹 A）"
      : "x = 0 open (Antinode) · x = L open (Antinode)";
  }
  return isZh.value
    ? "x = 0 閉口端（位移節點 N） · x = L 開口端（位移波腹 A）"
    : "x = 0 closed (Node) · x = L open (Antinode)";
});

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const musicalNoteLabel = computed(() => {
  const f = currentFreqHz.value;
  if (!Number.isFinite(f) || f <= 0) return "—";
  const midi = 69 + 12 * Math.log2(f / 440);
  const rounded = Math.round(midi);
  const cents = Math.round((midi - rounded) * 100);
  const name = NOTE_NAMES[((rounded % 12) + 12) % 12];
  const octave = Math.floor(rounded / 12) - 1;
  const sign = cents >= 0 ? "+" : "";
  return `${name}${octave} (${sign}${cents}¢)`;
});

const presets = computed<PresetConfig[]>(() => [
  {
    id: "guitar-a4",
    label: isZh.value ? "吉他 A4 基頻 (440 Hz)" : "Guitar A4 Fundamental (440 Hz)",
    icon: "lucide:music",
    mode: "string",
    harmonic: 1,
    lengthM: 0.65,
    tensionN: 130.9,
    linearDensityGpm: 0.4,
    amplitudeScale: 1.0,
    speedScale: 0.6,
    showTravelingWaves: true,
    showEnvelope: true,
    showMarkers: true,
  },
  {
    id: "violin-3rd",
    label: isZh.value ? "小提琴第 3 諧波 (n = 3)" : "Violin 3rd Harmonic (n = 3)",
    icon: "lucide:audio-lines",
    mode: "string",
    harmonic: 3,
    lengthM: 0.33,
    tensionN: 76.0,
    linearDensityGpm: 0.6,
    amplitudeScale: 0.95,
    speedScale: 0.5,
    showTravelingWaves: false,
    showEnvelope: true,
    showMarkers: true,
  },
  {
    id: "open-flute",
    label: isZh.value ? "長笛開管第 2 諧波 (n = 2)" : "Open Flute 2nd Mode (n = 2)",
    icon: "lucide:wind",
    mode: "open-pipe",
    harmonic: 2,
    lengthM: 0.6,
    airTempC: 20,
    amplitudeScale: 1.0,
    speedScale: 0.55,
    showTravelingWaves: true,
    showEnvelope: true,
    showMarkers: true,
    showAirParticles: true,
    showPressureWave: true,
  },
  {
    id: "closed-clarinet",
    label: isZh.value ? "豎笛閉管第 3 諧波 (n = 3)" : "Closed Clarinet 3rd Mode (n = 3)",
    icon: "lucide:radio",
    mode: "closed-pipe",
    harmonic: 3,
    lengthM: 0.6,
    airTempC: 20,
    amplitudeScale: 1.05,
    speedScale: 0.5,
    showTravelingWaves: true,
    showEnvelope: true,
    showMarkers: true,
    showAirParticles: true,
    showPressureWave: true,
  },
  {
    id: "decomposition",
    label: isZh.value ? "反向行進波疊加拆解 (慢動作)" : "Traveling Wave Decomposition (Slow)",
    icon: "lucide:split",
    mode: "string",
    harmonic: 3,
    lengthM: 1.2,
    tensionN: 80.0,
    linearDensityGpm: 1.0,
    amplitudeScale: 1.15,
    speedScale: 0.32,
    showTravelingWaves: true,
    showEnvelope: true,
    showMarkers: true,
  },
]);

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

function formatPositions(vals: number[]): string {
  return vals.map((v) => v.toFixed(2)).join(", ");
}

function setWaveMode(next: WaveMode) {
  waveMode.value = next;
  if (next === "closed-pipe") {
    if (harmonic.value % 2 === 0) harmonic.value = 3;
    if (harmonic.value > 9) harmonic.value = 9;
  } else if (harmonic.value > 5) {
    harmonic.value = 5;
  }
  if (next !== "string") {
    showAirParticles.value = true;
  }
  rebuildApparatus();
  updateChart();
}

function applyPreset(p: PresetConfig) {
  waveMode.value = p.mode;
  harmonic.value = p.harmonic;
  lengthM.value = p.lengthM;
  if (p.tensionN !== undefined) tensionN.value = p.tensionN;
  if (p.linearDensityGpm !== undefined) linearDensityGpm.value = p.linearDensityGpm;
  if (p.airTempC !== undefined) airTempC.value = p.airTempC;
  amplitudeScale.value = p.amplitudeScale;
  speedScale.value = p.speedScale;
  showTravelingWaves.value = p.showTravelingWaves;
  showEnvelope.value = p.showEnvelope;
  showMarkers.value = p.showMarkers;
  if (p.showAirParticles !== undefined) showAirParticles.value = p.showAirParticles;
  if (p.showPressureWave !== undefined) showPressureWave.value = p.showPressureWave;
  rebuildApparatus();
  updateChart();
}

function resetDefaults() {
  waveMode.value = "string";
  harmonic.value = 3;
  lengthM.value = 1.2;
  tensionN.value = 80.0;
  linearDensityGpm.value = 1.0;
  airTempC.value = 20;
  amplitudeScale.value = 1.0;
  speedScale.value = 0.55;
  isPaused.value = false;
  showTravelingWaves.value = true;
  showEnvelope.value = true;
  showMarkers.value = true;
  showAirParticles.value = true;
  showPressureWave.value = false;
  rebuildApparatus();
  resetCameraView();
  updateChart();
}

// Spatial & wave evaluation helpers (normalized u = x / L in [0, 1])
function getKTimesL(): number {
  if (waveMode.value === "closed-pipe") return (harmonic.value * Math.PI) / 2;
  return harmonic.value * Math.PI;
}

function evalComponentsAt(u: number, phase: number): {
  yPlus: number;
  yMinus: number;
  ySum: number;
  envelope: number;
  pressure: number;
} {
  const kL = getKTimesL();
  const kx = kL * u;
  const amp = 0.5 * amplitudeScale.value;

  if (waveMode.value === "open-pipe") {
    const yPlus = amp * Math.cos(kx - phase);
    const yMinus = amp * Math.cos(kx + phase);
    const ySum = yPlus + yMinus; // 2*amp*cos(kx)*cos(phase)
    const envelope = Math.abs(2 * amp * Math.cos(kx));
    const pressure = 2 * amp * Math.sin(kx) * Math.cos(phase);
    return { yPlus, yMinus, ySum, envelope, pressure };
  }

  const yPlus = amp * Math.sin(kx - phase);
  const yMinus = amp * Math.sin(kx + phase);
  const ySum = yPlus + yMinus; // 2*amp*sin(kx)*cos(phase)
  const envelope = Math.abs(2 * amp * Math.sin(kx));
  const pressure = -2 * amp * Math.cos(kx) * Math.cos(phase);
  return { yPlus, yMinus, ySum, envelope, pressure };
}

// CSV & Snapshot logging
function captureSnapshot() {
  simLogs.value.push({
    index: simLogs.value.length + 1,
    mode: waveMode.value,
    harmonic: harmonic.value,
    lengthM: lengthM.value,
    waveSpeed: currentWaveSpeed.value,
    fundamentalHz: fundamentalFreqHz.value,
    freqHz: currentFreqHz.value,
    wavelengthM: currentWavelengthM.value,
    periodMs: 1000 / Math.max(0.01, currentFreqHz.value),
    nodeCount: nodePositionsM.value.length,
    antinodeCount: antinodePositionsM.value.length,
    note: musicalNoteLabel.value,
  });
}

function clearLogs() {
  simLogs.value = [];
}

function exportLogsToCSV() {
  const rows: SnapshotLog[] =
    simLogs.value.length > 0
      ? simLogs.value
      : [
          {
            index: 1,
            mode: waveMode.value,
            harmonic: harmonic.value,
            lengthM: lengthM.value,
            waveSpeed: currentWaveSpeed.value,
            fundamentalHz: fundamentalFreqHz.value,
            freqHz: currentFreqHz.value,
            wavelengthM: currentWavelengthM.value,
            periodMs: 1000 / Math.max(0.01, currentFreqHz.value),
            nodeCount: nodePositionsM.value.length,
            antinodeCount: antinodePositionsM.value.length,
            note: musicalNoteLabel.value,
          },
        ];

  const headers = [
    "Index",
    "Mode",
    "Harmonic_n",
    "Length_m",
    "WaveSpeed_m_s",
    "Fundamental_f1_Hz",
    "Frequency_fn_Hz",
    "Wavelength_m",
    "Period_ms",
    "Nodes",
    "Antinodes",
    "Pitch",
  ];
  const lines = [
    headers.join(","),
    ...rows.map((r) =>
      [
        r.index,
        r.mode,
        r.harmonic,
        r.lengthM.toFixed(3),
        r.waveSpeed.toFixed(2),
        r.fundamentalHz.toFixed(2),
        r.freqHz.toFixed(2),
        r.wavelengthM.toFixed(4),
        r.periodMs.toFixed(3),
        r.nodeCount,
        r.antinodeCount,
        `"${r.note}"`,
      ].join(","),
    ),
  ];

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `standing-waves-${waveMode.value}-n${harmonic.value}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// Web Audio API synthesizer
let audioCtx: AudioContext | null = null;
let mainOsc: OscillatorNode | null = null;
let overtoneOsc: OscillatorNode | null = null;
let overtoneGain: GainNode | null = null;
let masterGain: GainNode | null = null;

function ensureAudioNodes() {
  if (!import.meta.client) return;
  if (!audioCtx) {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    audioCtx = new AudioCtor();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  if (!masterGain) {
    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    masterGain.connect(audioCtx.destination);
  }
  if (!mainOsc) {
    mainOsc = audioCtx.createOscillator();
    mainOsc.type = waveMode.value === "string" ? "triangle" : "sine";
    mainOsc.frequency.setValueAtTime(clampedAudioFreqHz.value, audioCtx.currentTime);
    mainOsc.connect(masterGain);
    mainOsc.start();
  }
  if (!overtoneOsc) {
    overtoneOsc = audioCtx.createOscillator();
    overtoneOsc.type = "sine";
    overtoneGain = audioCtx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, audioCtx.currentTime);
    overtoneOsc.frequency.setValueAtTime(
      Math.min(6000, clampedAudioFreqHz.value * 2),
      audioCtx.currentTime,
    );
    overtoneOsc.connect(overtoneGain);
    overtoneGain.connect(masterGain);
    overtoneOsc.start();
  }
}

function syncAudioParams() {
  if (!audioCtx || !masterGain || !mainOsc || !overtoneOsc || !overtoneGain) return;
  const now = audioCtx.currentTime;
  const f = clampedAudioFreqHz.value;
  mainOsc.type = waveMode.value === "string" ? "triangle" : "sine";
  mainOsc.frequency.setTargetAtTime(f, now, 0.025);
  const overtoneMult = waveMode.value === "closed-pipe" ? 3 : 2;
  overtoneOsc.frequency.setTargetAtTime(Math.min(6500, f * overtoneMult), now, 0.025);
  overtoneGain.gain.setTargetAtTime(waveMode.value === "string" ? 0.14 : 0.08, now, 0.04);
  if (isAudioPlaying.value) {
    masterGain.gain.setTargetAtTime(audioVolume.value, now, 0.04);
  }
}

function stopAudioNodes() {
  if (audioCtx && masterGain) {
    const now = audioCtx.currentTime;
    try {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(0.0001, now, 0.02);
    } catch {
      // Ignore audio shutdown edge cases
    }
  }
  isAudioPlaying.value = false;
}

function disposeAudio() {
  try {
    mainOsc?.stop();
    overtoneOsc?.stop();
    mainOsc?.disconnect();
    overtoneOsc?.disconnect();
    overtoneGain?.disconnect();
    masterGain?.disconnect();
    if (audioCtx) {
      void audioCtx.close();
    }
  } catch {
    // Safe disposal
  }
  mainOsc = null;
  overtoneOsc = null;
  overtoneGain = null;
  masterGain = null;
  audioCtx = null;
  isAudioPlaying.value = false;
}

function toggleAudio() {
  if (isAudioPlaying.value) {
    stopAudioNodes();
  } else {
    ensureAudioNodes();
    isAudioPlaying.value = true;
    syncAudioParams();
  }
}

watch(
  [clampedAudioFreqHz, waveMode, audioVolume],
  () => {
    if (isAudioPlaying.value) syncAudioParams();
  },
);

// Sidebar resizer
let isResizing = false;

function clampSidebarWidth(w: number): number {
  const maxAllowed = Math.min(
    MAX_SIDEBAR_WIDTH,
    Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH),
  );
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(maxAllowed, w));
}

const startResize = () => {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing = true;
  window.addEventListener("mousemove", onResize);
  window.addEventListener("mouseup", stopResize);
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
};

const onResize = (e: MouseEvent) => {
  if (!isResizing) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleWindowResize();
};

const stopResize = () => {
  isResizing = false;
  window.removeEventListener("mousemove", onResize);
  window.removeEventListener("mouseup", stopResize);
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
};

// Chart.js setup
let chartInstance: Chart | null = null;
let lastChartUpdateMs = 0;

function buildProfileDatasets(phase: number) {
  const labels: string[] = [];
  const rightData: number[] = [];
  const leftData: number[] = [];
  const sumData: number[] = [];
  const envPos: number[] = [];
  const envNeg: number[] = [];
  const N = 80;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    labels.push(u.toFixed(2));
    const c = evalComponentsAt(u, phase);
    rightData.push(c.yPlus);
    leftData.push(c.yMinus);
    sumData.push(c.ySum);
    envPos.push(c.envelope);
    envNeg.push(-c.envelope);
  }
  return { labels, rightData, leftData, sumData, envPos, envNeg };
}

function createChart() {
  if (!chartCanvasRef.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  const ctx = chartCanvasRef.value.getContext("2d");
  if (!ctx) return;

  if (chartMode.value === "profile") {
    const d = buildProfileDatasets(simPhase);
    chartInstance = new Chart(ctx, {
      type: "line",
      data: {
        labels: d.labels,
        datasets: [
          {
            label: ui.value.datasetStanding,
            data: d.sumData,
            borderColor: "#38bdf8",
            backgroundColor: "rgba(56, 189, 248, 0.12)",
            borderWidth: 2.5,
            pointRadius: 0,
            tension: 0.25,
          },
          {
            label: ui.value.datasetRight,
            data: d.rightData,
            borderColor: "#22d3ee",
            borderWidth: 1.5,
            borderDash: [5, 4],
            pointRadius: 0,
            tension: 0.25,
          },
          {
            label: ui.value.datasetLeft,
            data: d.leftData,
            borderColor: "#f59e0b",
            borderWidth: 1.5,
            borderDash: [5, 4],
            pointRadius: 0,
            tension: 0.25,
          },
          {
            label: ui.value.datasetEnvPos,
            data: d.envPos,
            borderColor: "rgba(167, 139, 250, 0.55)",
            borderWidth: 1,
            borderDash: [3, 3],
            pointRadius: 0,
          },
          {
            label: ui.value.datasetEnvNeg,
            data: d.envNeg,
            borderColor: "rgba(167, 139, 250, 0.55)",
            borderWidth: 1,
            borderDash: [3, 3],
            pointRadius: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          legend: {
            display: true,
            position: "bottom",
            labels: { boxWidth: 12, font: { size: 10 }, color: "#94a3b8" },
          },
        },
        scales: {
          x: {
            title: { display: true, text: ui.value.chartXLabel, color: "#94a3b8", font: { size: 10 } },
            ticks: { maxTicksLimit: 6, color: "#94a3b8", font: { size: 9 } },
            grid: { color: "rgba(148,163,184,0.12)" },
          },
          y: {
            min: -1.65,
            max: 1.65,
            title: { display: true, text: ui.value.chartYLabel, color: "#94a3b8", font: { size: 10 } },
            ticks: { maxTicksLimit: 5, color: "#94a3b8", font: { size: 9 } },
            grid: { color: "rgba(148,163,184,0.12)" },
          },
        },
      },
    });
  } else {
    const specHarmonics =
      waveMode.value === "closed-pipe" ? [1, 3, 5, 7, 9] : [1, 2, 3, 4, 5, 6];
    const freqs = specHarmonics.map((n) => Number((n * fundamentalFreqHz.value).toFixed(1)));
    const colors = specHarmonics.map((n) =>
      n === harmonic.value ? "#38bdf8" : "rgba(148, 163, 184, 0.45)",
    );
    chartInstance = new Chart(ctx, {
      type: "bar",
      data: {
        labels: specHarmonics.map((n) => `n=${n}`),
        datasets: [
          {
            label: ui.value.datasetSpectrum,
            data: freqs,
            backgroundColor: colors,
            borderColor: specHarmonics.map((n) =>
              n === harmonic.value ? "#7dd3fc" : "rgba(148, 163, 184, 0.6)",
            ),
            borderWidth: 1.5,
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 150 },
        plugins: {
          legend: {
            display: false,
          },
        },
        scales: {
          x: {
            title: { display: true, text: ui.value.chartHarmonicAxis, color: "#94a3b8", font: { size: 10 } },
            ticks: { color: "#94a3b8", font: { size: 10 } },
            grid: { display: false },
          },
          y: {
            beginAtZero: true,
            title: { display: true, text: ui.value.chartFreqAxis, color: "#94a3b8", font: { size: 10 } },
            ticks: { color: "#94a3b8", font: { size: 9 } },
            grid: { color: "rgba(148,163,184,0.12)" },
          },
        },
      },
    });
  }
}

function updateChart() {
  if (!chartInstance) {
    createChart();
    return;
  }
  if (chartMode.value === "profile") {
    const d = buildProfileDatasets(simPhase);
    const ds = chartInstance.data.datasets;
    if (ds.length < 5) {
      createChart();
      return;
    }
    ds[0]!.data = d.sumData;
    ds[1]!.data = d.rightData;
    ds[2]!.data = d.leftData;
    ds[3]!.data = d.envPos;
    ds[4]!.data = d.envNeg;
    ds[0]!.hidden = false;
    ds[1]!.hidden = !showTravelingWaves.value;
    ds[2]!.hidden = !showTravelingWaves.value;
    ds[3]!.hidden = !showEnvelope.value;
    ds[4]!.hidden = !showEnvelope.value;
    chartInstance.update("none");
  } else {
    createChart();
  }
}

watch([chartMode, waveMode, harmonic, lengthM, tensionN, linearDensityGpm, airTempC, showTravelingWaves, showEnvelope, amplitudeScale], () => {
  updateChart();
});

watch(locale, () => {
  createChart();
  updateRulerTexture();
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

// Three.js Scene State
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let animationFrameId: number | null = null;
let lastFrameTimeMs = 0;
let simPhase = 0;

// Dynamic 3D meshes & groups
let apparatusGroup: THREE.Group | null = null;
let markersGroup: THREE.Group | null = null;
let standingTubeMesh: THREE.Mesh | null = null;
let pressureTubeMesh: THREE.Mesh | null = null;
let envelopeMesh: THREE.Mesh | null = null;
let envelopeTopLine: THREE.Line | null = null;
let envelopeBottomLine: THREE.Line | null = null;
let rightWaveDashes: THREE.InstancedMesh | null = null;
let leftWaveDashes: THREE.InstancedMesh | null = null;
let airParticlesMesh: THREE.InstancedMesh | null = null;
let rulerMesh: THREE.Mesh | null = null;
let rulerTexture: THREE.CanvasTexture | null = null;
let equilibriumLine: THREE.Line | null = null;

const dummyObj = new THREE.Object3D();
const tempColor = new THREE.Color();

interface AirParticleSeed {
  u0: number;
  r: number;
  theta: number;
}
const airParticleSeeds: AirParticleSeed[] = [];

interface AntinodeMarkerRef {
  group: THREE.Group;
  u: number;
  stem: THREE.Line;
}
const antinodeMarkerRefs: AntinodeMarkerRef[] = [];

function getVisualSpan(): number {
  return 6.4 + ((lengthM.value - 0.3) / 2.2) * 3.8;
}

function getVisualAmpScale(): number {
  return 1.38;
}

function createDynamicTubeGeometry(segments: number, radialSegs: number): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const vertexCount = (segments + 1) * (radialSegs + 1);
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const indices: number[] = [];

  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * (radialSegs + 1) + j;
      const b = (i + 1) * (radialSegs + 1) + j;
      const c = (i + 1) * (radialSegs + 1) + (j + 1);
      const d = i * (radialSegs + 1) + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geo.setIndex(indices);
  return geo;
}

function updateDynamicTube(
  mesh: THREE.Mesh,
  yValues: Float32Array,
  span: number,
  radius: number,
  zOffset = 0,
) {
  const geo = mesh.geometry as THREE.BufferGeometry;
  const posAttr = geo.getAttribute("position") as THREE.BufferAttribute;
  const normAttr = geo.getAttribute("normal") as THREE.BufferAttribute;
  const pos = posAttr.array as Float32Array;
  const norm = normAttr.array as Float32Array;

  const segments = yValues.length - 1;
  const halfSpan = span * 0.5;
  const radialSegs = TUBE_RADIAL_SEG;

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const x = -halfSpan + u * span;
    const y = yValues[i]!;

    // Tangent in XY plane
    const iPrev = Math.max(0, i - 1);
    const iNext = Math.min(segments, i + 1);
    const dx = ((iNext - iPrev) / segments) * span;
    const dy = yValues[iNext]! - yValues[iPrev]!;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;

    for (let j = 0; j <= radialSegs; j++) {
      const ang = (j / radialSegs) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);

      const rx = nx * ca;
      const ry = ny * ca;
      const rz = sa;

      const idx = (i * (radialSegs + 1) + j) * 3;
      pos[idx] = x + rx * radius;
      pos[idx + 1] = y + ry * radius;
      pos[idx + 2] = zOffset + rz * radius;

      norm[idx] = rx;
      norm[idx + 1] = ry;
      norm[idx + 2] = rz;
    }
  }
  posAttr.needsUpdate = true;
  normAttr.needsUpdate = true;
  geo.computeBoundingSphere();
}

function createBadgeSprite(label: string, bgHex: string, borderHex: string): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.beginPath();
    ctx.arc(48, 48, 38, 0, Math.PI * 2);
    ctx.fillStyle = bgHex;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = borderHex;
    ctx.stroke();
    ctx.font = "bold 46px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 48, 50);
  }
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(0.46, 0.46, 1);
  sprite.renderOrder = 10;
  return sprite;
}

function createTextLabelSprite(text: string, color = "#cbd5e1"): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.beginPath();
    ctx.roundRect(8, 8, 240, 48, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = "600 26px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 33);
  }
  const texture = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.5, 0.38, 1);
  return sprite;
}

function updateRulerTexture() {
  if (!rulerMesh) return;
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, 1024, 128);
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 1020, 124);

    ctx.strokeStyle = "#94a3b8";
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 28px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";

    const majorTicks = 4;
    const minorTicks = 20;
    for (let i = 0; i <= minorTicks; i++) {
      const x = 40 + (i / minorTicks) * (1024 - 80);
      const isMajor = i % (minorTicks / majorTicks) === 0;
      ctx.beginPath();
      ctx.lineWidth = isMajor ? 4 : 2;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, isMajor ? 44 : 24);
      ctx.stroke();
      if (isMajor) {
        const val = ((i / minorTicks) * lengthM.value).toFixed(2);
        ctx.fillText(`${val} m`, x, 86);
      }
    }
  }
  if (rulerTexture) rulerTexture.dispose();
  rulerTexture = new THREE.CanvasTexture(canvas);
  const mat = rulerMesh.material as THREE.MeshStandardMaterial;
  mat.map = rulerTexture;
  mat.needsUpdate = true;
}

function disposeGroup(group: THREE.Group | null) {
  if (!group) return;
  group.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
      child.geometry.dispose();
      const mat = child.material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat.dispose();
    } else if (child instanceof THREE.Sprite) {
      child.material.map?.dispose();
      child.material.dispose();
    }
  });
  group.clear();
}

function initAirParticleSeeds() {
  airParticleSeeds.length = 0;
  // Deterministic golden-ratio-like distribution for crisp look
  for (let i = 0; i < AIR_PARTICLE_COUNT; i++) {
    const t = (i + 0.5) / AIR_PARTICLE_COUNT;
    const rFrac = Math.sqrt(((i * 0.61803398875) % 1) * 0.85);
    const theta = i * 2.39996322973; // golden angle
    airParticleSeeds.push({
      u0: 0.02 + t * 0.96,
      r: rFrac * 0.86,
      theta,
    });
  }
}

function rebuildApparatus() {
  if (!scene || !apparatusGroup || !markersGroup) return;

  disposeGroup(apparatusGroup);
  disposeGroup(markersGroup);
  antinodeMarkerRefs.length = 0;

  const span = getVisualSpan();
  const halfSpan = span * 0.5;
  const ampScale = getVisualAmpScale();

  // Equilibrium dashed centerline
  if (equilibriumLine) {
    scene.remove(equilibriumLine);
    equilibriumLine.geometry.dispose();
    (equilibriumLine.material as THREE.Material).dispose();
  }
  const eqGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-halfSpan, 0, 0),
    new THREE.Vector3(halfSpan, 0, 0),
  ]);
  const eqMat = new THREE.LineDashedMaterial({
    color: 0x64748b,
    dashSize: 0.25,
    gapSize: 0.18,
    transparent: true,
    opacity: 0.55,
  });
  equilibriumLine = new THREE.Line(eqGeo, eqMat);
  equilibriumLine.computeLineDistances();
  scene.add(equilibriumLine);

  // Update ruler scale and texture
  if (rulerMesh) {
    rulerMesh.scale.set(span / 8.0, 1, 1);
    rulerMesh.position.set(0, -2.05, 0);
    updateRulerTexture();
  }

  // Materials shared
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.78,
    roughness: 0.28,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.8,
    roughness: 0.25,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x7c4a2d,
    roughness: 0.72,
    metalness: 0.08,
  });

  if (waveMode.value === "string") {
    // Left fixed anchor bridge
    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.75, 0.9), woodMat);
    leftPost.position.set(-halfSpan - 0.24, -0.58, 0);
    apparatusGroup.add(leftPost);

    const leftCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.55, 16), brassMat);
    leftCap.rotation.x = Math.PI / 2;
    leftCap.position.set(-halfSpan, 0, 0);
    apparatusGroup.add(leftCap);

    // Right bridge + pulley + hanging tension mass
    const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.75, 0.9), woodMat);
    rightPost.position.set(halfSpan + 0.24, -0.58, 0);
    apparatusGroup.add(rightPost);

    const rightCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.55, 16), brassMat);
    rightCap.rotation.x = Math.PI / 2;
    rightCap.position.set(halfSpan, 0, 0);
    apparatusGroup.add(rightCap);

    const pulley = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.14, 24), metalMat);
    pulley.rotation.x = Math.PI / 2;
    pulley.position.set(halfSpan + 0.6, -0.1, 0);
    apparatusGroup.add(pulley);

    // Horizontal segment from anchor to pulley
    const leadWire = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.6, 8), brassMat);
    leadWire.rotation.z = Math.PI / 2;
    leadWire.position.set(halfSpan + 0.3, 0, 0);
    apparatusGroup.add(leadWire);

    // Hanging cord + weight scaling with tension
    const hangLen = 0.85;
    const hangWire = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, hangLen, 8), brassMat);
    hangWire.position.set(halfSpan + 0.88, -0.1 - hangLen / 2, 0);
    apparatusGroup.add(hangWire);

    const weightScale = 0.55 + Math.min(1.0, tensionN.value / 250) * 0.6;
    const weightMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28 * weightScale, 0.32 * weightScale, 0.55 * weightScale, 20),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.35 }),
    );
    weightMesh.position.set(halfSpan + 0.88, -0.1 - hangLen - 0.26 * weightScale, 0);
    apparatusGroup.add(weightMesh);

    const tLabel = createTextLabelSprite(`T = ${tensionN.value.toFixed(0)} N`, "#fcd34d");
    tLabel.position.set(halfSpan + 0.88, -0.1 - hangLen - 0.85 * weightScale, 0);
    apparatusGroup.add(tLabel);

    // Wooden sounding bench base
    const bench = new THREE.Mesh(new THREE.BoxGeometry(span + 1.2, 0.28, 1.35), woodMat);
    bench.position.set(0, -1.8, 0);
    apparatusGroup.add(bench);
  } else {
    // Sleek translucent glass/acrylic cylindrical air-column pipe
    const pipeRadius = 1.02;
    const pipeGeo = new THREE.CylinderGeometry(pipeRadius, pipeRadius, span, 40, 1, true);
    pipeGeo.rotateZ(Math.PI / 2);
    const pipeMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.14,
      roughness: 0.18,
      metalness: 0.25,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pipeMesh = new THREE.Mesh(pipeGeo, pipeMat);
    apparatusGroup.add(pipeMesh);

    // End rings
    const leftRing = new THREE.Mesh(new THREE.TorusGeometry(pipeRadius, 0.065, 16, 48), metalMat);
    leftRing.rotation.y = Math.PI / 2;
    leftRing.position.set(-halfSpan, 0, 0);
    apparatusGroup.add(leftRing);

    const rightRing = new THREE.Mesh(new THREE.TorusGeometry(pipeRadius, 0.065, 16, 48), metalMat);
    rightRing.rotation.y = Math.PI / 2;
    rightRing.position.set(halfSpan, 0, 0);
    apparatusGroup.add(rightRing);

    // Closed end cap if closed-pipe
    if (waveMode.value === "closed-pipe") {
      const capGeo = new THREE.CylinderGeometry(pipeRadius + 0.04, pipeRadius + 0.04, 0.2, 40);
      capGeo.rotateZ(Math.PI / 2);
      const capMesh = new THREE.Mesh(
        capGeo,
        new THREE.MeshStandardMaterial({ color: 0xf43f5e, metalness: 0.55, roughness: 0.35 }),
      );
      capMesh.position.set(-halfSpan - 0.08, 0, 0);
      apparatusGroup.add(capMesh);

      const closedTag = createTextLabelSprite(isZh.value ? "閉口端" : "Closed", "#fda4af");
      closedTag.position.set(-halfSpan - 0.1, pipeRadius + 0.48, 0);
      apparatusGroup.add(closedTag);
    } else {
      const openLeftTag = createTextLabelSprite(isZh.value ? "開口端" : "Open", "#7dd3fc");
      openLeftTag.position.set(-halfSpan, pipeRadius + 0.48, 0);
      apparatusGroup.add(openLeftTag);
    }

    const openRightTag = createTextLabelSprite(isZh.value ? "開口端" : "Open", "#7dd3fc");
    openRightTag.position.set(halfSpan, pipeRadius + 0.48, 0);
    apparatusGroup.add(openRightTag);

    // Pipe cradle stands
    const standOffsets = [-halfSpan * 0.6, halfSpan * 0.6];
    for (const sx of standOffsets) {
      const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.82, 0.55), metalMat);
      cradle.position.set(sx, -1.42, 0);
      apparatusGroup.add(cradle);
    }
    const basePlate = new THREE.Mesh(
      new THREE.BoxGeometry(span + 0.6, 0.18, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.6 }),
    );
    basePlate.position.set(0, -1.85, 0);
    apparatusGroup.add(basePlate);
  }

  // Envelope curves (static for current parameters)
  const envPosPts: THREE.Vector3[] = [];
  const envNegPts: THREE.Vector3[] = [];
  const envPositions = new Float32Array((SAMPLE_COUNT + 1) * 2 * 3);
  const envIndices: number[] = [];

  for (let i = 0; i <= SAMPLE_COUNT; i++) {
    const u = i / SAMPLE_COUNT;
    const x = -halfSpan + u * span;
    const envVal = evalComponentsAt(u, 0).envelope * ampScale;
    envPosPts.push(new THREE.Vector3(x, envVal, -0.02));
    envNegPts.push(new THREE.Vector3(x, -envVal, -0.02));

    const vi = i * 6;
    envPositions[vi] = x;
    envPositions[vi + 1] = envVal;
    envPositions[vi + 2] = -0.02;
    envPositions[vi + 3] = x;
    envPositions[vi + 4] = -envVal;
    envPositions[vi + 5] = -0.02;

    if (i < SAMPLE_COUNT) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      envIndices.push(a, b, c, b, d, c);
    }
  }

  if (envelopeMesh) {
    envelopeMesh.geometry.dispose();
    const newEnvGeo = new THREE.BufferGeometry();
    newEnvGeo.setAttribute("position", new THREE.BufferAttribute(envPositions, 3));
    newEnvGeo.setIndex(envIndices);
    envelopeMesh.geometry = newEnvGeo;
  }
  if (envelopeTopLine) {
    envelopeTopLine.geometry.dispose();
    envelopeTopLine.geometry = new THREE.BufferGeometry().setFromPoints(envPosPts);
  }
  if (envelopeBottomLine) {
    envelopeBottomLine.geometry.dispose();
    envelopeBottomLine.geometry = new THREE.BufferGeometry().setFromPoints(envNegPts);
  }

  // Node & Antinode Markers
  const nodeGeo = new THREE.SphereGeometry(0.115, 20, 20);
  const nodeMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });
  for (const posM of nodePositionsM.value) {
    const u = posM / lengthM.value;
    const x = -halfSpan + u * span;
    const sphere = new THREE.Mesh(nodeGeo, nodeMat);
    sphere.position.set(x, 0, 0.16);
    markersGroup.add(sphere);

    const badge = createBadgeSprite("N", "rgba(225, 29, 72, 0.9)", "#fda4af");
    badge.position.set(x, -0.5, 0.28);
    markersGroup.add(badge);
  }

  const antinodeGeo = new THREE.SphereGeometry(0.115, 20, 20);
  const antinodeMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.75,
    roughness: 0.25,
  });
  for (const posM of antinodePositionsM.value) {
    const u = posM / lengthM.value;
    const x = -halfSpan + u * span;
    const g = new THREE.Group();
    const sphere = new THREE.Mesh(antinodeGeo, antinodeMat);
    sphere.position.set(x, 0, 0.18);
    g.add(sphere);

    const badge = createBadgeSprite("A", "rgba(5, 150, 105, 0.9)", "#6ee7b7");
    badge.position.set(x, 0.45, 0.28);
    g.add(badge);

    const stemGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, 0, 0.12),
      new THREE.Vector3(x, 0, 0.12),
    ]);
    const stemMat = new THREE.LineBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.55,
    });
    const stem = new THREE.Line(stemGeo, stemMat);
    markersGroup.add(stem);
    markersGroup.add(g);
    antinodeMarkerRefs.push({ group: g, u, stem });
  }

  updateFrameGeometry(simPhase);
}

const standingYBuf = new Float32Array(SAMPLE_COUNT + 1);
const pressureYBuf = new Float32Array(SAMPLE_COUNT + 1);

function updateFrameGeometry(phase: number) {
  const span = getVisualSpan();
  const halfSpan = span * 0.5;
  const ampScale = getVisualAmpScale();
  const kL = getKTimesL();

  // Populate standing & pressure wave buffers
  for (let i = 0; i <= SAMPLE_COUNT; i++) {
    const u = i / SAMPLE_COUNT;
    const c = evalComponentsAt(u, phase);
    standingYBuf[i] = c.ySum * ampScale;
    pressureYBuf[i] = c.pressure * ampScale * 0.85;
  }

  if (standingTubeMesh) {
    const baseRadius =
      waveMode.value === "string"
        ? 0.04 + Math.sqrt(linearDensityGpm.value / 1.0) * 0.025
        : 0.055;
    updateDynamicTube(standingTubeMesh, standingYBuf, span, baseRadius, 0.02);
  }

  if (pressureTubeMesh) {
    pressureTubeMesh.visible = waveMode.value !== "string" && showPressureWave.value;
    if (pressureTubeMesh.visible) {
      updateDynamicTube(pressureTubeMesh, pressureYBuf, span, 0.036, 0.08);
    }
  }

  if (envelopeMesh && envelopeTopLine && envelopeBottomLine) {
    envelopeMesh.visible = showEnvelope.value;
    envelopeTopLine.visible = showEnvelope.value;
    envelopeBottomLine.visible = showEnvelope.value;
  }

  if (markersGroup) {
    markersGroup.visible = showMarkers.value;
    if (showMarkers.value) {
      for (const refObj of antinodeMarkerRefs) {
        const y = evalComponentsAt(refObj.u, phase).ySum * ampScale;
        const sphere = refObj.group.children[0] as THREE.Mesh | undefined;
        const badge = refObj.group.children[1] as THREE.Sprite | undefined;
        if (sphere) sphere.position.y = y;
        if (badge) badge.position.y = y >= 0 ? Math.max(0.55, y + 0.42) : Math.min(-0.55, y - 0.42);
        const posArr = (refObj.stem.geometry.getAttribute("position") as THREE.BufferAttribute)
          .array as Float32Array;
        posArr[4] = y;
        (refObj.stem.geometry.getAttribute("position") as THREE.BufferAttribute).needsUpdate = true;
      }
    }
  }

  // Opposing dashed traveling waves
  if (rightWaveDashes && leftWaveDashes) {
    rightWaveDashes.visible = showTravelingWaves.value;
    leftWaveDashes.visible = showTravelingWaves.value;
    if (showTravelingWaves.value) {
      const dashLen = (span / DASH_SEGMENTS) * 0.56;
      for (let i = 0; i < DASH_SEGMENTS; i++) {
        const u0 = (i + 0.5) / DASH_SEGMENTS;
        const du = 0.006;
        const cA = evalComponentsAt(Math.max(0, u0 - du), phase);
        const cB = evalComponentsAt(Math.min(1, u0 + du), phase);
        const x = -halfSpan + u0 * span;
        const dx = 2 * du * span;

        // Right-traveling (cyan)
        const yR = ((cA.yPlus + cB.yPlus) * 0.5) * ampScale;
        const angR = Math.atan2((cB.yPlus - cA.yPlus) * ampScale, dx);
        dummyObj.position.set(x, yR, 0.06);
        dummyObj.rotation.set(0, 0, angR);
        dummyObj.scale.set(dashLen, 1, 1);
        dummyObj.updateMatrix();
        rightWaveDashes.setMatrixAt(i, dummyObj.matrix);

        // Left-traveling (amber)
        const yL = ((cA.yMinus + cB.yMinus) * 0.5) * ampScale;
        const angL = Math.atan2((cB.yMinus - cA.yMinus) * ampScale, dx);
        dummyObj.position.set(x, yL, -0.06);
        dummyObj.rotation.set(0, 0, angL);
        dummyObj.scale.set(dashLen, 1, 1);
        dummyObj.updateMatrix();
        leftWaveDashes.setMatrixAt(i, dummyObj.matrix);
      }
      rightWaveDashes.instanceMatrix.needsUpdate = true;
      leftWaveDashes.instanceMatrix.needsUpdate = true;
    }
  }

  // Longitudinal air molecules inside pipe
  if (airParticlesMesh) {
    airParticlesMesh.visible = waveMode.value !== "string" && showAirParticles.value;
    if (airParticlesMesh.visible) {
      const cosT = Math.cos(phase);
      const dispScale = 0.42 * amplitudeScale.value / Math.max(1, harmonic.value * 0.55);
      for (let i = 0; i < airParticleSeeds.length; i++) {
        const s = airParticleSeeds[i]!;
        const kx = kL * s.u0;
        let disp = 0;
        let press = 0;
        if (waveMode.value === "open-pipe") {
          disp = Math.cos(kx) * cosT;
          press = Math.sin(kx) * cosT;
        } else {
          disp = Math.sin(kx) * cosT;
          press = -Math.cos(kx) * cosT;
        }
        const x0 = -halfSpan + s.u0 * span;
        const x = THREE.MathUtils.clamp(
          x0 + disp * dispScale,
          -halfSpan + 0.08,
          halfSpan - 0.08,
        );
        const y = s.r * Math.sin(s.theta);
        const z = s.r * Math.cos(s.theta);

        dummyObj.position.set(x, y, z);
        dummyObj.rotation.set(0, 0, 0);
        const scale = 0.85 + Math.abs(press) * 0.4;
        dummyObj.scale.set(scale, scale, scale);
        dummyObj.updateMatrix();
        airParticlesMesh.setMatrixAt(i, dummyObj.matrix);

        // Color map: rarefaction (blue) -> neutral (light sky) -> compression (warm orange)
        const pNorm = THREE.MathUtils.clamp(press, -1, 1);
        if (pNorm >= 0) {
          tempColor.setRGB(
            0.55 + 0.44 * pNorm,
            0.82 - 0.38 * pNorm,
            0.98 - 0.72 * pNorm,
          );
        } else {
          const r = -pNorm;
          tempColor.setRGB(
            0.55 - 0.38 * r,
            0.82 - 0.32 * r,
            0.98,
          );
        }
        airParticlesMesh.setColorAt(i, tempColor);
      }
      airParticlesMesh.instanceMatrix.needsUpdate = true;
      if (airParticlesMesh.instanceColor) airParticlesMesh.instanceColor.needsUpdate = true;
    }
  }
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const baseZ = 10.6;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const finalZ = Math.min(controls.maxDistance * 0.9, baseZ * aspectScale);
  camera.position.set(0, 1.4, finalZ);
  controls.target.set(0, -0.25, 0);
  controls.update();
}

function initThree() {
  if (!canvasContainer.value || !canvasRef.value) return;

  initAirParticleSeeds();

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x08111f);
  scene.fog = new THREE.FogExp2(0x08111f, 0.022);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 120);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 4.2;
  controls.maxDistance = 30;
  controls.maxPolarAngle = Math.PI * 0.62;

  // Lighting
  scene.add(new THREE.AmbientLight(0xdbeafe, 0.72));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
  keyLight.position.set(5, 8, 9);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.7);
  rimLight.position.set(-7, 4, -6);
  scene.add(rimLight);

  // Subtle floor grid
  const grid = new THREE.GridHelper(32, 32, 0x1e3a5f, 0x122238);
  grid.position.y = -2.25;
  scene.add(grid);

  // Ruler bar under apparatus
  const rulerGeo = new THREE.PlaneGeometry(8.0, 0.55);
  const rulerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.7,
    metalness: 0.1,
  });
  rulerMesh = new THREE.Mesh(rulerGeo, rulerMat);
  rulerMesh.position.set(0, -2.05, 0);
  rulerMesh.rotation.x = -0.35;
  scene.add(rulerMesh);

  apparatusGroup = new THREE.Group();
  markersGroup = new THREE.Group();
  scene.add(apparatusGroup);
  scene.add(markersGroup);

  // Standing wave primary glowing tube
  const standingGeo = createDynamicTubeGeometry(SAMPLE_COUNT, TUBE_RADIAL_SEG);
  const standingMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
    metalness: 0.35,
    roughness: 0.2,
  });
  standingTubeMesh = new THREE.Mesh(standingGeo, standingMat);
  scene.add(standingTubeMesh);

  // Pressure wave overlay tube (pipe modes)
  const pressGeo = createDynamicTubeGeometry(SAMPLE_COUNT, TUBE_RADIAL_SEG);
  const pressMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    emissive: 0xe11d48,
    emissiveIntensity: 0.55,
    transparent: true,
    opacity: 0.85,
    roughness: 0.3,
  });
  pressureTubeMesh = new THREE.Mesh(pressGeo, pressMat);
  pressureTubeMesh.visible = false;
  scene.add(pressureTubeMesh);

  // Envelope ribbon + boundary lines
  const envMat = new THREE.MeshBasicMaterial({
    color: 0x8b5cf6,
    transparent: true,
    opacity: 0.11,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  envelopeMesh = new THREE.Mesh(new THREE.BufferGeometry(), envMat);
  scene.add(envelopeMesh);

  const envLineMat = new THREE.LineBasicMaterial({
    color: 0xa78bfa,
    transparent: true,
    opacity: 0.52,
  });
  envelopeTopLine = new THREE.Line(new THREE.BufferGeometry(), envLineMat);
  envelopeBottomLine = new THREE.Line(new THREE.BufferGeometry(), envLineMat);
  scene.add(envelopeTopLine);
  scene.add(envelopeBottomLine);

  // Dashed opposing traveling wave InstancedMeshes
  const dashGeo = new THREE.BoxGeometry(1, 0.055, 0.04);
  const rightMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.68,
  });
  const leftMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.68,
  });
  rightWaveDashes = new THREE.InstancedMesh(dashGeo, rightMat, DASH_SEGMENTS);
  leftWaveDashes = new THREE.InstancedMesh(dashGeo, leftMat, DASH_SEGMENTS);
  scene.add(rightWaveDashes);
  scene.add(leftWaveDashes);

  // Air molecules InstancedMesh
  const particleGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const particleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.35,
    metalness: 0.1,
    transparent: true,
    opacity: 0.9,
  });
  airParticlesMesh = new THREE.InstancedMesh(particleGeo, particleMat, AIR_PARTICLE_COUNT);
  airParticlesMesh.visible = false;
  scene.add(airParticlesMesh);

  rebuildApparatus();
  resetCameraView();
  lastFrameTimeMs = performance.now();
  animate(lastFrameTimeMs);
}

function animate(nowMs: number) {
  animationFrameId = requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0, (nowMs - lastFrameTimeMs) / 1000));
  lastFrameTimeMs = nowMs;

  if (!isPaused.value) {
    // Visual frequency scales gently with harmonic so higher modes oscillate faster
    const visualHz = Math.min(3.0, 0.55 + harmonic.value * 0.22) * speedScale.value;
    simPhase += 2 * Math.PI * visualHz * dt;
  }

  updateFrameGeometry(simPhase);

  if (
    chartMode.value === "profile" &&
    !isPaused.value &&
    chartInstance &&
    (window.innerWidth >= DESKTOP_BREAKPOINT || activeMobileTab.value === "chart") &&
    nowMs - lastChartUpdateMs > 65
  ) {
    lastChartUpdateMs = nowMs;
    updateChart();
  }

  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

const handleWindowResize = () => {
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

watch([harmonic, lengthM, tensionN, linearDensityGpm, airTempC], () => {
  rebuildApparatus();
});

onMounted(async () => {
  isClient.value = true;
  await nextTick();
  initThree();
  createChart();
  window.addEventListener("resize", handleWindowResize);
});

onBeforeUnmount(() => {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  window.removeEventListener("resize", handleWindowResize);
  stopResize();
  disposeAudio();

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  disposeGroup(apparatusGroup);
  disposeGroup(markersGroup);
  if (rulerTexture) {
    rulerTexture.dispose();
    rulerTexture = null;
  }
  if (scene) {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        obj.geometry.dispose();
        const mat = obj.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat.dispose();
      }
    });
  }
  controls?.dispose();
  renderer?.dispose();
  scene = null;
  camera = null;
  renderer = null;
  controls = null;
});
</script>
