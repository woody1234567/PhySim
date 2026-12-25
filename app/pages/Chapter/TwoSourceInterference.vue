<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Ripple Tank Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#041226]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
        :class="
          isDraggingProbe
            ? 'cursor-grabbing'
            : isHoveringProbe
              ? 'cursor-grab'
              : 'cursor-crosshair'
        "
      ></canvas>

      <!-- SSR Placeholder -->
      <div
        v-if="!isClient"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#041226] text-slate-200"
      >
        <span class="loading loading-spinner loading-md text-cyan-400 mr-2"></span>
        {{ ui.loadingEnv }}
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[58%] sm:max-w-none sm:min-w-[238px]"
        >
          <div
            class="font-bold tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm text-cyan-300"
          >
            <Icon name="lucide:waves" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-sky-200">
            <span>d / λ</span>
            <span>{{ separationCm.toFixed(1) }} / {{ wavelengthCm.toFixed(1) }} cm ({{ dOverLambda.toFixed(2) }})</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-amber-300">
            <span>Δφ / f</span>
            <span>{{ formatSignedDeg(phaseDeg) }} · {{ frequencyHz.toFixed(2) }} Hz</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-emerald-300">
              <span>P ({{ probeX.toFixed(1) }}, {{ probeZ.toFixed(1) }})</span>
              <span>{{ probeStats.classificationShort }}</span>
            </div>
            <div class="flex justify-between gap-4 text-slate-200">
              <span>|r₁ − r₂|</span>
              <span>
                {{ probeStats.absPathDiff.toFixed(2) }} cm ({{ probeStats.pathRatioAbs.toFixed(2) }}λ)
              </span>
            </div>
            <div class="flex justify-between gap-4 text-cyan-300">
              <span>{{ ui.hudLines }}</span>
              <span>{{ antinodalCount }} A · {{ nodalCount }} N</span>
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
              viewMode === 'top'
                ? 'btn-info border-info'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="viewMode === 'top' ? ui.switchTo3D : ui.switchToTop"
            @click="toggleViewMode"
          >
            <Icon
              :name="viewMode === 'top' ? 'lucide:box' : 'lucide:scan'"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
            <span class="hidden sm:inline">{{ viewMode === 'top' ? '3D' : ui.topViewShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showAntinodal || showNodal
                ? 'btn-primary border-primary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleHyperbolasTitle"
            @click="toggleAllHyperbolas"
          >
            <Icon name="lucide:spline" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.linesShort }}</span>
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
        <!-- Probe Placement Hint -->
        <div
          class="hidden sm:flex items-center gap-1.5 rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-3 py-1.5 text-[11px] border border-white/10 shadow-lg"
        >
          <Icon name="lucide:mouse-pointer-click" class="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          <span>{{ ui.probeHint }}</span>
        </div>

        <!-- Interference Classification Badge -->
        <div
          class="rounded-xl backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-1.5 text-[10px] sm:text-xs shadow-lg border flex items-center gap-1.5 max-w-full sm:mx-auto font-semibold"
          :class="probeStateClass"
        >
          <Icon :name="probeStateIcon" class="h-3.5 w-3.5 shrink-0" />
          <span class="truncate">{{ probeStateLabel }}</span>
        </div>

        <!-- Compact Legend -->
        <div
          class="flex flex-wrap items-center gap-x-2.5 gap-y-1 rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-1.5 text-[10px] sm:text-[11px] border border-white/10 shadow-lg self-start sm:self-end sm:ml-auto"
        >
          <span class="flex items-center gap-1 text-sky-300">
            <span class="inline-block h-2 w-2 rounded-full bg-sky-400"></span>
            S₁ (r₁)
          </span>
          <span class="flex items-center gap-1 text-amber-300">
            <span class="inline-block h-2 w-2 rounded-full bg-amber-400"></span>
            S₂ (r₂)
          </span>
          <span class="flex items-center gap-1 text-emerald-300">
            <span class="inline-block h-2 w-2 rounded-full bg-emerald-400"></span>
            P
          </span>
          <span v-if="showAntinodal" class="flex items-center gap-1 text-cyan-300">
            <span class="inline-block h-0.5 w-3 rounded-full bg-cyan-300"></span>
            A
          </span>
          <span v-if="showNodal" class="flex items-center gap-1 text-rose-300">
            <span class="inline-block h-0.5 w-3 border-t-2 border-dashed border-rose-400"></span>
            N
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
              <Icon name="lucide:waves" class="h-5 w-5 text-primary" />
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
            <p class="text-base-content/85">{{ ui.helpOverview }}</p>

            <div class="rounded-xl bg-base-200 p-3 sm:p-4 space-y-2">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:sigma" class="h-4 w-4 text-primary" />
                {{ ui.helpSuperpositionTitle }}
              </h4>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="h(x,z,t) = \frac{A}{\sqrt{1+\alpha r_1}}\sin(kr_1 - \omega t) + \frac{A}{\sqrt{1+\alpha r_2}}\sin(kr_2 - \omega t + \Delta\phi)"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpSuperpositionNote }}</p>
            </div>

            <div class="rounded-xl bg-base-200 p-3 sm:p-4 space-y-2">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:spline" class="h-4 w-4 text-secondary" />
                {{ ui.helpConditionTitle }}
              </h4>
              <div class="overflow-x-auto space-y-2">
                <MathLatex
                  :inline="false"
                  formula="\text{Constructive (Antinodal):}\quad (r_1 - r_2) - \frac{\Delta\phi}{2\pi}\lambda = n\lambda, \quad n \in \mathbb{Z}"
                />
                <MathLatex
                  :inline="false"
                  formula="\text{Destructive (Nodal):}\quad (r_1 - r_2) - \frac{\Delta\phi}{2\pi}\lambda = \left(n + \tfrac{1}{2}\right)\lambda, \quad n \in \mathbb{Z}"
                />
                <MathLatex
                  :inline="false"
                  formula="A_{\text{env}}(P) = \sqrt{A_1^2 + A_2^2 + 2 A_1 A_2 \cos\!\big(k(r_2 - r_1) + \Delta\phi\big)}"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpPhaseNote }}</p>
            </div>

            <div class="rounded-xl bg-base-200 p-3 sm:p-4 space-y-1.5">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:mouse-pointer-click" class="h-4 w-4 text-accent" />
                {{ ui.helpControlsTitle }}
              </h4>
              <ul class="list-disc pl-5 text-xs text-base-content/80 space-y-1">
                <li>{{ ui.helpTipOrbit }}</li>
                <li>{{ ui.helpTipProbe }}</li>
                <li>{{ ui.helpTipView }}</li>
                <li>{{ ui.helpTipChart }}</li>
              </ul>
            </div>
          </div>

          <div class="modal-action mt-4">
            <button type="button" class="btn btn-primary btn-sm" @click="showHelpModal = false">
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
      <!-- Sidebar Title (Desktop) -->
      <div class="hidden lg:flex items-center justify-between px-3 py-2.5 bg-base-100 border-b border-base-300">
        <div class="flex items-center gap-2 min-w-0">
          <Icon name="lucide:waves" class="h-4 w-4 text-primary shrink-0" />
          <h1 class="text-sm font-bold truncate">{{ ui.pageTitle }}</h1>
        </div>
        <button
          type="button"
          class="btn btn-ghost btn-xs btn-square"
          :title="ui.resetDefaults"
          @click="applyPreset('classic')"
        >
          <Icon name="lucide:refresh-cw" class="h-3.5 w-3.5" />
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
        <!-- PANEL 1: Controls -->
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
            <!-- View Mode & Playback -->
            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                class="btn btn-sm lg:btn-xs gap-1.5"
                :class="isPaused ? 'btn-warning' : 'btn-primary'"
                @click="isPaused = !isPaused"
              >
                <Icon :name="isPaused ? 'lucide:play' : 'lucide:pause'" class="h-3.5 w-3.5" />
                {{ isPaused ? ui.resume : ui.pause }}
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs btn-outline gap-1.5"
                @click="toggleViewMode"
              >
                <Icon
                  :name="viewMode === 'top' ? 'lucide:box' : 'lucide:scan'"
                  class="h-3.5 w-3.5"
                />
                {{ viewMode === 'top' ? ui.view3D : ui.viewTop }}
              </button>
            </div>

            <!-- Wave Parameters -->
            <div class="space-y-2.5">
              <!-- Source Separation d -->
              <div>
                <div class="flex justify-between text-xs mb-0.5">
                  <span>{{ ui.separationLabel }} (d)</span>
                  <span class="font-mono font-semibold">{{ separationCm.toFixed(1) }} cm</span>
                </div>
                <input
                  v-model.number="separationCm"
                  type="range"
                  min="2.0"
                  max="20.0"
                  step="0.5"
                  class="range range-primary range-sm lg:range-xs"
                />
              </div>

              <!-- Wavelength λ -->
              <div>
                <div class="flex justify-between text-xs mb-0.5">
                  <span>{{ ui.wavelengthLabel }} (λ)</span>
                  <span class="font-mono font-semibold">{{ wavelengthCm.toFixed(2) }} cm</span>
                </div>
                <input
                  v-model.number="wavelengthCm"
                  type="range"
                  min="1.0"
                  max="8.0"
                  step="0.1"
                  class="range range-info range-sm lg:range-xs"
                />
              </div>

              <!-- Wave Speed v (sets f = v / λ) -->
              <div>
                <div class="flex justify-between text-xs mb-0.5">
                  <span>{{ ui.waveSpeedLabel }} (v)</span>
                  <span class="font-mono font-semibold">
                    {{ waveSpeedCmS.toFixed(1) }} cm/s · f = {{ frequencyHz.toFixed(2) }} Hz
                  </span>
                </div>
                <input
                  v-model.number="waveSpeedCmS"
                  type="range"
                  min="3.0"
                  max="24.0"
                  step="0.5"
                  class="range range-accent range-sm lg:range-xs"
                />
              </div>

              <!-- Phase Difference Δφ -->
              <div>
                <div class="flex justify-between text-xs mb-0.5">
                  <span>{{ ui.phaseLabel }} (Δφ)</span>
                  <span class="font-mono font-semibold text-amber-500">
                    {{ formatSignedDeg(phaseDeg) }}
                  </span>
                </div>
                <input
                  v-model.number="phaseDeg"
                  type="range"
                  min="-180"
                  max="180"
                  step="5"
                  class="range range-warning range-sm lg:range-xs"
                />
                <div class="grid grid-cols-4 gap-1 mt-1.5">
                  <button
                    v-for="ph in PHASE_QUICK_OPTIONS"
                    :key="ph.deg"
                    type="button"
                    class="btn h-7 lg:h-6 min-h-0 px-1 text-[10px] font-mono"
                    :class="phaseDeg === ph.deg ? 'btn-warning' : 'btn-outline btn-neutral'"
                    @click="phaseDeg = ph.deg"
                  >
                    {{ ph.label }}
                  </button>
                </div>
              </div>

              <!-- Wave Amplitude A -->
              <div>
                <div class="flex justify-between text-xs mb-0.5">
                  <span>{{ ui.amplitudeLabel }} (A)</span>
                  <span class="font-mono font-semibold">{{ amplitudeCm.toFixed(2) }} cm</span>
                </div>
                <input
                  v-model.number="amplitudeCm"
                  type="range"
                  min="0.15"
                  max="0.80"
                  step="0.02"
                  class="range range-secondary range-sm lg:range-xs"
                />
              </div>

              <!-- Playback Speed -->
              <div>
                <div class="flex justify-between text-xs mb-0.5">
                  <span>{{ ui.speedScaleLabel }}</span>
                  <span class="font-mono font-semibold">{{ speedScale.toFixed(2) }}×</span>
                </div>
                <input
                  v-model.number="speedScale"
                  type="range"
                  min="0.10"
                  max="2.50"
                  step="0.05"
                  class="range range-neutral range-sm lg:range-xs"
                />
              </div>
            </div>

            <!-- Surface Shading Mode -->
            <div class="space-y-1.5 pt-2 border-t border-base-200">
              <div class="text-xs font-semibold text-base-content/75">
                {{ ui.shadingLabel }}
              </div>
              <select
                v-model="shadingMode"
                class="select select-bordered select-sm lg:select-xs w-full"
              >
                <option value="water">{{ ui.shadingWater }}</option>
                <option value="envelope">{{ ui.shadingEnvelope }}</option>
              </select>
            </div>

            <!-- Visual Overlays & Toggles -->
            <div class="space-y-1.5 pt-2 border-t border-base-200">
              <div class="text-xs font-semibold text-base-content/75">
                {{ ui.layersLabel }}
              </div>
              <label class="flex items-center justify-between text-xs cursor-pointer">
                <span class="flex items-center gap-1.5">
                  <span class="inline-block h-2 w-2 rounded-full bg-cyan-400"></span>
                  {{ ui.showAntinodalLabel }}
                </span>
                <input
                  v-model="showAntinodal"
                  type="checkbox"
                  class="toggle toggle-info toggle-xs"
                />
              </label>
              <label class="flex items-center justify-between text-xs cursor-pointer">
                <span class="flex items-center gap-1.5">
                  <span class="inline-block h-2 w-2 rounded-full bg-rose-400"></span>
                  {{ ui.showNodalLabel }}
                </span>
                <input
                  v-model="showNodal"
                  type="checkbox"
                  class="toggle toggle-error toggle-xs"
                />
              </label>
              <label class="flex items-center justify-between text-xs cursor-pointer">
                <span class="flex items-center gap-1.5">
                  <span class="inline-block h-2 w-2 rounded-full bg-emerald-400"></span>
                  {{ ui.showProbeLabel }}
                </span>
                <input
                  v-model="showProbe"
                  type="checkbox"
                  class="toggle toggle-success toggle-xs"
                />
              </label>
              <label class="flex items-center justify-between text-xs cursor-pointer">
                <span class="flex items-center gap-1.5">
                  <span class="inline-block h-2 w-2 rounded-full bg-sky-300"></span>
                  {{ ui.showAttenuationLabel }}
                </span>
                <input
                  v-model="useAttenuation"
                  type="checkbox"
                  class="toggle toggle-primary toggle-xs"
                />
              </label>
              <label class="flex items-center justify-between text-xs cursor-pointer">
                <span class="flex items-center gap-1.5">
                  <span class="inline-block h-2 w-2 rounded-full bg-slate-200 border border-slate-400"></span>
                  {{ ui.showCrestsLabel }}
                </span>
                <input
                  v-model="showCrests"
                  type="checkbox"
                  class="toggle toggle-accent toggle-xs"
                />
              </label>
            </div>

            <!-- Presets -->
            <div class="space-y-1.5 pt-2 border-t border-base-200">
              <div class="text-xs font-semibold text-base-content/75">
                {{ ui.presetsLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="preset in presetList"
                  :key="preset.id"
                  type="button"
                  class="btn h-7 lg:h-6 min-h-0 px-2 text-[10px] sm:text-[11px] truncate"
                  :class="activePreset === preset.id ? 'btn-primary' : 'btn-outline btn-neutral'"
                  @click="applyPreset(preset.id)"
                >
                  {{ preset.label }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- PANEL 2: Analysis Charts -->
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
            <div class="grid grid-cols-2 gap-1">
              <button
                type="button"
                class="btn h-7 lg:h-6 min-h-0 text-[11px]"
                :class="chartMode === 'time' ? 'btn-secondary' : 'btn-ghost border border-base-300'"
                @click="chartMode = 'time'"
              >
                <Icon name="lucide:activity" class="h-3 w-3" />
                {{ ui.chartModeTime }}
              </button>
              <button
                type="button"
                class="btn h-7 lg:h-6 min-h-0 text-[11px]"
                :class="chartMode === 'profile' ? 'btn-secondary' : 'btn-ghost border border-base-300'"
                @click="chartMode = 'profile'"
              >
                <Icon name="lucide:scan-line" class="h-3 w-3" />
                {{ ui.chartModeProfile }}
              </button>
            </div>

            <div class="h-60 sm:h-64 lg:h-52 w-full">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <p class="text-[11px] text-base-content/70 leading-snug">
              {{ chartMode === 'time' ? ui.chartTimeNote : ui.chartProfileNote }}
            </p>
          </div>
        </div>

        <!-- PANEL 3: Live Data & Snapshot Logger -->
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
            <!-- Pattern Summary -->
            <div class="grid grid-cols-2 gap-1.5 text-[11px] font-mono">
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] font-sans text-base-content/60">d / λ</div>
                <div class="font-bold text-primary">{{ dOverLambda.toFixed(2) }}</div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] font-sans text-base-content/60">k = 2π / λ</div>
                <div class="font-bold text-info">{{ waveNumberK.toFixed(2) }} rad/cm</div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] font-sans text-base-content/60">{{ ui.antinodalCountLabel }}</div>
                <div class="font-bold text-cyan-500">{{ antinodalCount }}</div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] font-sans text-base-content/60">{{ ui.nodalCountLabel }}</div>
                <div class="font-bold text-rose-500">{{ nodalCount }}</div>
              </div>
            </div>

            <!-- Live Probe P Readout -->
            <div class="rounded-xl bg-base-200/80 border border-base-300 p-2.5 space-y-1.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold flex items-center gap-1.5">
                  <Icon name="lucide:map-pin" class="h-3.5 w-3.5 text-emerald-500" />
                  {{ ui.probeReadoutTitle }}
                </span>
                <span class="badge badge-xs font-semibold" :class="probeBadgeClass">
                  {{ probeStats.classificationShort }}
                </span>
              </div>
              <div class="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] font-mono">
                <div class="flex justify-between">
                  <span class="text-base-content/65">x, z</span>
                  <span>({{ probeX.toFixed(1) }}, {{ probeZ.toFixed(1) }})</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-base-content/65">A<sub>env</sub></span>
                  <span>{{ probeStats.envelope.toFixed(2) }} cm</span>
                </div>
                <div class="flex justify-between text-sky-500">
                  <span>r₁</span>
                  <span>{{ probeStats.r1.toFixed(2) }} cm</span>
                </div>
                <div class="flex justify-between text-amber-500">
                  <span>r₂</span>
                  <span>{{ probeStats.r2.toFixed(2) }} cm</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-base-content/65">|r₁ − r₂|</span>
                  <span>{{ probeStats.absPathDiff.toFixed(2) }} cm</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-base-content/65">Δr / λ</span>
                  <span>{{ formatSigned(probeStats.pathRatioSigned, 2) }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-base-content/65">Δ<sub>eff</sub> / λ</span>
                  <span>{{ formatSigned(probeStats.effRatioSigned, 2) }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-base-content/65">δ<sub>local</sub></span>
                  <span>{{ formatSignedDeg(probeStats.localPhaseDeg) }}</span>
                </div>
                <div class="flex justify-between col-span-2 pt-1 border-t border-base-300">
                  <span class="text-base-content/65">h(P, t)</span>
                  <span class="font-bold text-emerald-500">
                    {{ formatSigned(probeInstantHeight, 3) }} cm
                  </span>
                </div>
              </div>
            </div>

            <!-- Snapshots -->
            <div class="space-y-1.5 pt-1 border-t border-base-200">
              <div class="flex gap-1.5">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs btn-accent flex-1 gap-1"
                  @click="recordSnapshot"
                >
                  <Icon name="lucide:plus" class="h-3.5 w-3.5" />
                  {{ ui.recordPoint }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs btn-outline gap-1"
                  :disabled="snapshots.length === 0"
                  @click="exportCsv"
                >
                  <Icon name="lucide:download" class="h-3.5 w-3.5" />
                  CSV
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs btn-ghost btn-square"
                  :disabled="snapshots.length === 0"
                  :title="ui.clearLog"
                  @click="snapshots = []"
                >
                  <Icon name="lucide:trash-2" class="h-3.5 w-3.5" />
                </button>
              </div>

              <div v-if="snapshots.length > 0" class="overflow-x-auto max-h-40 rounded-lg border border-base-300">
                <table class="table table-xs font-mono text-[10px]">
                  <thead class="bg-base-200 sticky top-0">
                    <tr>
                      <th>#</th>
                      <th>(x,z)</th>
                      <th>|Δr|/λ</th>
                      <th>Δφ</th>
                      <th>{{ ui.typeCol }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(s, idx) in snapshots" :key="s.id">
                      <td>{{ snapshots.length - idx }}</td>
                      <td>{{ s.x.toFixed(1) }},{{ s.z.toFixed(1) }}</td>
                      <td>{{ s.absPathRatio.toFixed(2) }}</td>
                      <td>{{ formatSignedDeg(s.phaseDeg) }}</td>
                      <td>
                        <span
                          class="badge badge-xs"
                          :class="
                            s.kind === 'constructive'
                              ? 'badge-info'
                              : s.kind === 'destructive'
                                ? 'badge-error'
                                : 'badge-ghost'
                          "
                        >
                          {{ s.kindShort }}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p v-else class="text-[11px] text-base-content/55 text-center py-1">
                {{ ui.emptyLogHint }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  ref,
  computed,
  watch,
  onMounted,
  onBeforeUnmount,
  nextTick,
} from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import Chart from "chart.js/auto";

// ---------------------------------------------------------------------------
// Types & Constants
// ---------------------------------------------------------------------------
type MobilePanelTab = "control" | "chart" | "data";
type ViewMode = "3d" | "top";
type ShadingMode = "water" | "envelope";
type ChartMode = "time" | "profile";
type InterferenceKind = "constructive" | "destructive" | "intermediate";
type PresetId = "classic" | "antiphase" | "manyNodes" | "dipole" | "steered";

interface ProbeSnapshot {
  id: number;
  x: number;
  z: number;
  r1: number;
  r2: number;
  absPathDiff: number;
  absPathRatio: number;
  effRatioSigned: number;
  phaseDeg: number;
  envelope: number;
  kind: InterferenceKind;
  kindShort: string;
}

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

// Ripple tank dimensions in cm (1 world unit = 1 cm)
const TANK_W = 28;
const TANK_D = 22;
const TANK_FLOOR_Y = -2.2;
const TANK_WALL_H = 1.3;
const WATER_SEG_X = 200;
const WATER_SEG_Z = 156;
const ATTENUATION_ALPHA = 0.085;
const TIME_HISTORY_LEN = 160;
const PROFILE_SAMPLES = 161;

const PHASE_QUICK_OPTIONS = [
  { deg: -90, label: "-90°" },
  { deg: 0, label: "0°" },
  { deg: 90, label: "+90°" },
  { deg: 180, label: "180°" },
] as const;

const PRESETS: Record<
  PresetId,
  { d: number; lambda: number; v: number; phaseDeg: number; amp: number; probeX: number; probeZ: number }
> = {
  classic: { d: 8.0, lambda: 2.5, v: 10.0, phaseDeg: 0, amp: 0.42, probeX: 2.4, probeZ: 5.5 },
  antiphase: { d: 8.0, lambda: 2.5, v: 10.0, phaseDeg: 180, amp: 0.42, probeX: 0.0, probeZ: 6.0 },
  manyNodes: { d: 14.0, lambda: 2.0, v: 10.0, phaseDeg: 0, amp: 0.36, probeX: 3.1, probeZ: 6.2 },
  dipole: { d: 3.5, lambda: 3.0, v: 9.0, phaseDeg: 180, amp: 0.48, probeX: 3.5, probeZ: 4.5 },
  steered: { d: 6.0, lambda: 2.5, v: 10.0, phaseDeg: 90, amp: 0.44, probeX: 1.5, probeZ: 6.5 },
};

// ---------------------------------------------------------------------------
// i18n & SEO Metadata
// ---------------------------------------------------------------------------
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "雙波源干涉（水波槽）",
        seoDesc: "互動式 3D 水波槽雙波源干涉模擬，觀察高度場波紋、雙曲線腹線與節線，點擊水面量測波程差與相位差。",
        loadingEnv: "正在初始化 3D 水波槽...",
        hudTitle: "雙波源水波槽",
        hudLines: "腹線 / 節線",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "參數控制",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        dragResizeTitle: "拖曳調整側邊欄寬度",
        resetDefaults: "重設為預設值",
        pause: "暫停",
        resume: "繼續",
        view3D: "3D 透視",
        viewTop: "俯視圖",
        topViewShort: "俯視",
        switchTo3D: "切換至 3D 透視視角",
        switchToTop: "切換至俯視水波槽視角",
        linesShort: "腹／節線",
        toggleHyperbolasTitle: "顯示／隱藏雙曲線腹線與節線",
        resetCameraTitle: "重設視角",
        helpTitle: "模擬說明與公式",
        close: "關閉",
        probeHint: "點擊水面任意處或拖曳綠色浮標 P 量測波程差",
        separationLabel: "兩波源距離",
        wavelengthLabel: "波長",
        waveSpeedLabel: "波速",
        phaseLabel: "相位差（S₂ 超前 S₁）",
        amplitudeLabel: "單波振幅",
        speedScaleLabel: "播放倍率",
        shadingLabel: "水面著色模式",
        shadingWater: "逼真水波高度著色",
        shadingEnvelope: "干涉包絡線強度圖",
        layersLabel: "顯示圖層",
        showAntinodalLabel: "腹線（建設性雙曲線）",
        showNodalLabel: "節線（破壞性虛線）",
        showProbeLabel: "探測浮標 P 與 r₁, r₂",
        showAttenuationLabel: "徑向距離衰減（1/√r）",
        showCrestsLabel: "波峰等高線強調",
        presetsLabel: "經典情境預設",
        presetClassic: "經典同相",
        presetAntiphase: "反相干涉",
        presetManyNodes: "寬間距多節線",
        presetDipole: "近距偶極",
        presetSteered: "相位偏轉波束",
        chartModeTime: "P 點疊加波形",
        chartModeProfile: "截面振幅包絡",
        chartTimeNote: "比較探測點 P 的 h₁(t)、h₂(t) 與合成波 h(t)，直觀驗證同相加強與反相抵消。",
        chartProfileNote: "沿 z = P_z 的水平截面顯示最大振幅包絡 ±A_env(x) 與即時波形 h(x,t)。",
        antinodalCountLabel: "腹線總數",
        nodalCountLabel: "節線總數",
        probeReadoutTitle: "探測點 P 即時讀數",
        recordPoint: "記錄測點",
        clearLog: "清除紀錄",
        typeCol: "類型",
        emptyLogHint: "點擊「記錄測點」儲存目前 P 點波程差數據",
        constructive: "建設性干涉（腹點）",
        destructive: "破壞性干涉（節點）",
        intermediate: "過渡區域（部分干涉）",
        constructiveShort: "腹點 A",
        destructiveShort: "節點 N",
        intermediateShort: "中間",
        chartTimeX: "時間 t (s)",
        chartTimeY: "水面高度 h (cm)",
        chartProfileX: "水平位置 x (cm)",
        chartProfileY: "振幅 / 高度 (cm)",
        chartTotal: "合成波 h",
        chartEnvPos: "+包絡 A_env",
        chartEnvNeg: "−包絡 −A_env",
        chartWaveNow: "即時水面 h(x,t)",
        chartProbeDot: "探測點 P",
        helpModalTitle: "雙波源水波干涉原理與操作",
        helpOverview:
          "兩個頻率相同、相位差固定的同調點波源 S₁ 與 S₂ 在水波槽中發出同心圓波紋，彼此重疊時依疊加原理形成穩定的雙曲線腹線（建設性干涉）與節線（破壞性干涉）。",
        helpSuperpositionTitle: "波的疊加與高度場模型",
        helpSuperpositionNote:
          "開啟徑向衰減時，水波振幅依 1/√(1 + αr) 緩慢下降，貼近真實二維圓波能量守恆；關閉時為理想等振幅圓波。",
        helpConditionTitle: "一般相位差的干涉條件",
        helpPhaseNote:
          "當 Δφ = 0（同相）時，中垂線 (r₁ = r₂) 為中央腹線；當 Δφ = 180°（反相）時，中垂線反轉為節線；調整任意相位差可使整體雙曲線圖樣向較超前的波源偏轉。",
        helpControlsTitle: "互動操作提示",
        helpTipOrbit: "單指／左鍵拖曳旋轉 3D 視角，雙指／滾輪縮放。",
        helpTipProbe: "直接點擊水面放置探測浮標 P，或拖曳浮標即時掃描腹線與節線。",
        helpTipView: "切換「俯視圖」可如同實驗室投影水波槽般清楚觀察雙曲線分布。",
        helpTipChart: "右側圖表支援「P 點疊加波形」與「水平截面振幅包絡」兩種模式，並可記錄測點匯出 CSV。",
      }
    : {
        pageTitle: "Two-Source Water Wave Interference",
        seoDesc: "Interactive 3D ripple tank simulation showing water wave superposition, hyperbolic nodal and antinodal lines, and a live click-to-measure path-difference probe.",
        loadingEnv: "Initializing 3D ripple tank...",
        hudTitle: "Ripple Tank",
        hudLines: "Antinodal / Nodal",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        dragResizeTitle: "Drag to resize sidebar",
        resetDefaults: "Reset to defaults",
        pause: "Pause",
        resume: "Resume",
        view3D: "3D View",
        viewTop: "Top-Down",
        topViewShort: "Top",
        switchTo3D: "Switch to 3D perspective view",
        switchToTop: "Switch to top-down ripple tank view",
        linesShort: "Lines",
        toggleHyperbolasTitle: "Toggle hyperbolic antinodal & nodal overlays",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Physics guide & controls",
        close: "Close",
        probeHint: "Click anywhere on water or drag green buoy P to measure path difference",
        separationLabel: "Source separation",
        wavelengthLabel: "Wavelength",
        waveSpeedLabel: "Wave speed",
        phaseLabel: "Phase diff (S₂ leads S₁)",
        amplitudeLabel: "Single-wave amplitude",
        speedScaleLabel: "Playback speed",
        shadingLabel: "Surface shading",
        shadingWater: "Realistic water height field",
        shadingEnvelope: "Interference envelope map",
        layersLabel: "Visible layers",
        showAntinodalLabel: "Antinodal lines (constructive)",
        showNodalLabel: "Nodal lines (destructive)",
        showProbeLabel: "Probe buoy P & r₁, r₂",
        showAttenuationLabel: "Radial decay (1/√r)",
        showCrestsLabel: "Crest contour highlight",
        presetsLabel: "Presets",
        presetClassic: "Classic In-Phase",
        presetAntiphase: "Anti-Phase",
        presetManyNodes: "Wide / Many Nodes",
        presetDipole: "Compact Dipole",
        presetSteered: "Phase-Steered Beam",
        chartModeTime: "Probe h(t)",
        chartModeProfile: "Cross-Section",
        chartTimeNote: "Plots h₁(t), h₂(t), and h(t) = h₁ + h₂ at probe P to prove constructive reinforcement vs destructive cancellation.",
        chartProfileNote: "Horizontal slice along z = P_z showing ±A_env(x) envelope and instantaneous wave height h(x,t).",
        antinodalCountLabel: "Antinodal lines",
        nodalCountLabel: "Nodal lines",
        probeReadoutTitle: "Probe P Live Readout",
        recordPoint: "Record Point",
        clearLog: "Clear log",
        typeCol: "Type",
        emptyLogHint: "Click Record Point to log path-difference measurements",
        constructive: "Constructive (Antinode)",
        destructive: "Destructive (Node)",
        intermediate: "Intermediate",
        constructiveShort: "Antinode",
        destructiveShort: "Node",
        intermediateShort: "Mid",
        chartTimeX: "Time t (s)",
        chartTimeY: "Height h (cm)",
        chartProfileX: "Position x (cm)",
        chartProfileY: "Amplitude / Height (cm)",
        chartTotal: "Total h",
        chartEnvPos: "+Envelope A_env",
        chartEnvNeg: "−Envelope −A_env",
        chartWaveNow: "Wave h(x,t)",
        chartProbeDot: "Probe P",
        helpModalTitle: "Two-Source Interference & Controls",
        helpOverview:
          "Two coherent point sources S₁ and S₂ emit circular ripples with identical frequency and constant phase offset. Their superposition creates stationary hyperbolic antinodal (constructive) and nodal (destructive) lines across the ripple tank.",
        helpSuperpositionTitle: "Superposition Height Field",
        helpSuperpositionNote:
          "Enabling radial attenuation scales each circular wave by 1/√(1 + αr) to mimic 2D energy conservation. Disable it for ideal uniform-amplitude superposition.",
        helpConditionTitle: "General Phase Conditions",
        helpPhaseNote:
          "At Δφ = 0° (in phase), the perpendicular bisector (r₁ = r₂) is the central antinode. At Δφ = 180° (anti-phase), it flips to a node. Shifting Δφ steers the entire hyperbolic family toward the leading source.",
        helpControlsTitle: "Interaction Tips",
        helpTipOrbit: "Drag to orbit the 3D ripple tank; scroll or pinch to zoom.",
        helpTipProbe: "Click any point on the water or drag the green buoy P to measure r₁, r₂, and path difference.",
        helpTipView: "Use Top-Down view for a classic overhead ripple-tank projection of the hyperbolas.",
        helpTipChart: "Switch the chart between Probe Time Series and Cross-Section Envelope, and export logged points as CSV.",
      },
);

useHead(() => ({
  title: `${ui.value.pageTitle} | PhySim`,
  meta: [{ name: "description", content: ui.value.seoDesc }],
}));

// ---------------------------------------------------------------------------
// Reactive Simulation State
// ---------------------------------------------------------------------------
const isClient = ref(false);
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const showHelpModal = ref(false);

const isPaused = ref(false);
const viewMode = ref<ViewMode>("3d");
const shadingMode = ref<ShadingMode>("water");
const chartMode = ref<ChartMode>("time");
const activePreset = ref<PresetId>("classic");

// Wave parameters
const separationCm = ref(8.0);
const wavelengthCm = ref(2.5);
const waveSpeedCmS = ref(10.0);
const phaseDeg = ref(0);
const amplitudeCm = ref(0.42);
const speedScale = ref(1.0);

// Layer toggles
const showAntinodal = ref(true);
const showNodal = ref(true);
const showProbe = ref(true);
const useAttenuation = ref(true);
const showCrests = ref(true);

// Probe coordinates (cm)
const probeX = ref(2.4);
const probeZ = ref(5.5);
const isDraggingProbe = ref(false);
const isHoveringProbe = ref(false);

// Dynamic time readouts
const simTime = ref(0);
const probeInstantHeight = ref(0);
const snapshots = ref<ProbeSnapshot[]>([]);
let nextSnapshotId = 1;

// ---------------------------------------------------------------------------
// Derived Physics Quantities
// ---------------------------------------------------------------------------
const dOverLambda = computed(() => separationCm.value / wavelengthCm.value);
const frequencyHz = computed(() => waveSpeedCmS.value / wavelengthCm.value);
const waveNumberK = computed(() => (2 * Math.PI) / wavelengthCm.value);
const omegaRadS = computed(() => 2 * Math.PI * frequencyHz.value);
const phaseRad = computed(() => (phaseDeg.value * Math.PI) / 180);

const presetList = computed<{ id: PresetId; label: string }[]>(() => [
  { id: "classic", label: ui.value.presetClassic },
  { id: "antiphase", label: ui.value.presetAntiphase },
  { id: "manyNodes", label: ui.value.presetManyNodes },
  { id: "dipole", label: ui.value.presetDipole },
  { id: "steered", label: ui.value.presetSteered },
]);

function attenuationFactor(r: number): number {
  return useAttenuation.value ? 1 / Math.sqrt(1 + ATTENUATION_ALPHA * r) : 1;
}

function getAntinodalDeltaRs(d: number, lambda: number, phiRad: number): number[] {
  const shift = (phiRad / (2 * Math.PI)) * lambda;
  const list: number[] = [];
  const nMin = Math.floor((-d - shift) / lambda) - 1;
  const nMax = Math.ceil((d - shift) / lambda) + 1;
  for (let n = nMin; n <= nMax; n++) {
    const dr = n * lambda + shift;
    if (Math.abs(dr) < d - 1e-4) {
      list.push(dr);
    }
  }
  return list;
}

function getNodalDeltaRs(d: number, lambda: number, phiRad: number): number[] {
  const shift = (phiRad / (2 * Math.PI)) * lambda;
  const list: number[] = [];
  const nMin = Math.floor((-d - shift) / lambda - 0.5) - 1;
  const nMax = Math.ceil((d - shift) / lambda - 0.5) + 1;
  for (let n = nMin; n <= nMax; n++) {
    const dr = (n + 0.5) * lambda + shift;
    if (Math.abs(dr) < d - 1e-4) {
      list.push(dr);
    }
  }
  return list;
}

const antinodalDeltaRs = computed(() =>
  getAntinodalDeltaRs(separationCm.value, wavelengthCm.value, phaseRad.value),
);
const nodalDeltaRs = computed(() =>
  getNodalDeltaRs(separationCm.value, wavelengthCm.value, phaseRad.value),
);
const antinodalCount = computed(() => antinodalDeltaRs.value.length);
const nodalCount = computed(() => nodalDeltaRs.value.length);

function wrapDeg(deg: number): number {
  let x = ((deg + 180) % 360 + 360) % 360 - 180;
  if (x === -180 && deg > 0) x = 180;
  return x;
}

function evaluatePoint(x: number, z: number, t: number) {
  const halfD = separationCm.value * 0.5;
  const r1 = Math.hypot(x + halfD, z);
  const r2 = Math.hypot(x - halfD, z);
  const a1 = amplitudeCm.value * attenuationFactor(r1);
  const a2 = amplitudeCm.value * attenuationFactor(r2);
  const k = waveNumberK.value;
  const w = omegaRadS.value;
  const phi = phaseRad.value;
  const p1 = k * r1 - w * t;
  const p2 = k * r2 - w * t + phi;
  const h1 = a1 * Math.sin(p1);
  const h2 = a2 * Math.sin(p2);
  const deltaRad = k * (r2 - r1) + phi;
  const envelope = Math.sqrt(Math.max(0, a1 * a1 + a2 * a2 + 2 * a1 * a2 * Math.cos(deltaRad)));
  const coherence = 0.5 * (1 + Math.cos(deltaRad));
  return { r1, r2, a1, a2, h1, h2, h: h1 + h2, deltaRad, envelope, coherence };
}

const probeStats = computed(() => {
  const halfD = separationCm.value * 0.5;
  const r1 = Math.hypot(probeX.value + halfD, probeZ.value);
  const r2 = Math.hypot(probeX.value - halfD, probeZ.value);
  const pathDiffSigned = r1 - r2;
  const absPathDiff = Math.abs(pathDiffSigned);
  const lambda = wavelengthCm.value;
  const pathRatioSigned = pathDiffSigned / lambda;
  const pathRatioAbs = absPathDiff / lambda;
  const shift = (phaseRad.value / (2 * Math.PI)) * lambda;
  const effDiffSigned = pathDiffSigned - shift;
  const effRatioSigned = effDiffSigned / lambda;
  const deltaRad = waveNumberK.value * (r2 - r1) + phaseRad.value;
  const localPhaseDeg = wrapDeg((deltaRad * 180) / Math.PI);
  const a1 = amplitudeCm.value * attenuationFactor(r1);
  const a2 = amplitudeCm.value * attenuationFactor(r2);
  const envelope = Math.sqrt(Math.max(0, a1 * a1 + a2 * a2 + 2 * a1 * a2 * Math.cos(deltaRad)));
  const coherence = 0.5 * (1 + Math.cos(deltaRad));

  let kind: InterferenceKind = "intermediate";
  let classificationShort = ui.value.intermediateShort;
  if (coherence >= 0.85) {
    kind = "constructive";
    classificationShort = ui.value.constructiveShort;
  } else if (coherence <= 0.15) {
    kind = "destructive";
    classificationShort = ui.value.destructiveShort;
  }

  return {
    r1,
    r2,
    pathDiffSigned,
    absPathDiff,
    pathRatioSigned,
    pathRatioAbs,
    effRatioSigned,
    localPhaseDeg,
    envelope,
    coherence,
    kind,
    classificationShort,
  };
});

const probeStateLabel = computed(() => {
  if (probeStats.value.kind === "constructive") return ui.value.constructive;
  if (probeStats.value.kind === "destructive") return ui.value.destructive;
  return ui.value.intermediate;
});

const probeStateIcon = computed(() => {
  if (probeStats.value.kind === "constructive") return "lucide:sparkles";
  if (probeStats.value.kind === "destructive") return "lucide:minus-circle";
  return "lucide:waves";
});

const probeStateClass = computed(() => {
  if (probeStats.value.kind === "constructive") {
    return "bg-cyan-950/85 text-cyan-200 border-cyan-400/50";
  }
  if (probeStats.value.kind === "destructive") {
    return "bg-rose-950/85 text-rose-200 border-rose-400/50";
  }
  return "bg-slate-900/80 text-slate-200 border-white/15";
});

const probeBadgeClass = computed(() => {
  if (probeStats.value.kind === "constructive") return "badge-info";
  if (probeStats.value.kind === "destructive") return "badge-error";
  return "badge-ghost";
});

// ---------------------------------------------------------------------------
// Formatting Helpers & Actions
// ---------------------------------------------------------------------------
function formatSigned(val: number, digits = 2): string {
  const s = val.toFixed(digits);
  return val >= 0 ? `+${s}` : s;
}

function formatSignedDeg(deg: number): string {
  const rounded = Math.round(deg);
  return rounded > 0 ? `+${rounded}°` : `${rounded}°`;
}

function applyPreset(id: PresetId) {
  const p = PRESETS[id];
  activePreset.value = id;
  separationCm.value = p.d;
  wavelengthCm.value = p.lambda;
  waveSpeedCmS.value = p.v;
  phaseDeg.value = p.phaseDeg;
  amplitudeCm.value = p.amp;
  probeX.value = p.probeX;
  probeZ.value = p.probeZ;
  resetTimeHistory();
}

function toggleAllHyperbolas() {
  const anyOn = showAntinodal.value || showNodal.value;
  showAntinodal.value = !anyOn;
  showNodal.value = !anyOn;
}

function toggleViewMode() {
  viewMode.value = viewMode.value === "3d" ? "top" : "3d";
  resetCameraView();
}

function recordSnapshot() {
  const st = probeStats.value;
  snapshots.value.unshift({
    id: nextSnapshotId++,
    x: probeX.value,
    z: probeZ.value,
    r1: st.r1,
    r2: st.r2,
    absPathDiff: st.absPathDiff,
    absPathRatio: st.pathRatioAbs,
    effRatioSigned: st.effRatioSigned,
    phaseDeg: phaseDeg.value,
    envelope: st.envelope,
    kind: st.kind,
    kindShort: st.classificationShort,
  });
  if (snapshots.value.length > 40) snapshots.value.pop();
}

function exportCsv() {
  if (snapshots.value.length === 0) return;
  const header = [
    "id",
    "x_cm",
    "z_cm",
    "r1_cm",
    "r2_cm",
    "abs_delta_r_cm",
    "abs_delta_r_over_lambda",
    "effective_delta_r_over_lambda",
    "source_phase_deg",
    "envelope_cm",
    "classification",
  ].join(",");
  const rows = snapshots.value.map((s) =>
    [
      s.id,
      s.x.toFixed(3),
      s.z.toFixed(3),
      s.r1.toFixed(3),
      s.r2.toFixed(3),
      s.absPathDiff.toFixed(3),
      s.absPathRatio.toFixed(4),
      s.effRatioSigned.toFixed(4),
      s.phaseDeg.toFixed(1),
      s.envelope.toFixed(4),
      s.kind,
    ].join(","),
  );
  const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "two-source-interference-probe-log.csv";
  a.click();
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------------------------
// Desktop Sidebar Resizer
// ---------------------------------------------------------------------------
function clampSidebarWidth(w: number): number {
  const maxByViewport = window.innerWidth - MIN_CANVAS_WIDTH;
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, Math.min(maxByViewport, w)));
}

let isResizingSidebar = false;
const startResize = () => {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizingSidebar = true;
  document.addEventListener("mousemove", onResize);
  document.addEventListener("mouseup", stopResize);
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
};

const onResize = (e: MouseEvent) => {
  if (!isResizingSidebar) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleWindowResize();
};

const stopResize = () => {
  isResizingSidebar = false;
  document.removeEventListener("mousemove", onResize);
  document.removeEventListener("mouseup", stopResize);
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
};

// ---------------------------------------------------------------------------
// Chart.js State & Helpers
// ---------------------------------------------------------------------------
let chartInstance: Chart | null = null;
const timeLabels: number[] = [];
const h1Series: number[] = [];
const h2Series: number[] = [];
const hTotalSeries: number[] = [];

function resetTimeHistory() {
  timeLabels.length = 0;
  h1Series.length = 0;
  h2Series.length = 0;
  hTotalSeries.length = 0;
}

function pushTimeSample(t: number) {
  const ev = evaluatePoint(probeX.value, probeZ.value, t);
  probeInstantHeight.value = ev.h;
  timeLabels.push(t);
  h1Series.push(ev.h1);
  h2Series.push(ev.h2);
  hTotalSeries.push(ev.h);
  if (timeLabels.length > TIME_HISTORY_LEN) {
    timeLabels.shift();
    h1Series.shift();
    h2Series.shift();
    hTotalSeries.shift();
  }
}

function isChartVisible(): boolean {
  if (!import.meta.client) return false;
  return window.innerWidth >= DESKTOP_BREAKPOINT || activeMobileTab.value === "chart";
}

function buildChartConfig() {
  const u = ui.value;
  if (chartMode.value === "time") {
    return {
      labels: timeLabels.map((t) => t.toFixed(1)),
      xTitle: u.chartTimeX,
      yTitle: u.chartTimeY,
      yMin: -amplitudeCm.value * 2.3,
      yMax: amplitudeCm.value * 2.3,
      datasets: [
        {
          label: "h₁ (S₁)",
          data: [...h1Series],
          borderColor: "#38bdf8",
          borderWidth: 1.4,
          borderDash: [4, 4],
          pointRadius: 0,
          tension: 0.25,
        },
        {
          label: "h₂ (S₂)",
          data: [...h2Series],
          borderColor: "#f59e0b",
          borderWidth: 1.4,
          borderDash: [4, 4],
          pointRadius: 0,
          tension: 0.25,
        },
        {
          label: u.chartTotal,
          data: [...hTotalSeries],
          borderColor: "#34d399",
          backgroundColor: "rgba(52, 211, 153, 0.14)",
          borderWidth: 2.3,
          pointRadius: 0,
          fill: true,
          tension: 0.25,
        },
      ],
    };
  }

  // Cross-section along z = probeZ
  const xs: string[] = [];
  const envPos: number[] = [];
  const envNeg: number[] = [];
  const waveNow: number[] = [];
  const probeMarker: (number | null)[] = [];
  const halfW = TANK_W * 0.5;
  let closestIdx = 0;
  let minDist = Infinity;

  for (let i = 0; i < PROFILE_SAMPLES; i++) {
    const x = -halfW + (TANK_W * i) / (PROFILE_SAMPLES - 1);
    const ev = evaluatePoint(x, probeZ.value, simTime.value);
    xs.push(x.toFixed(1));
    envPos.push(ev.envelope);
    envNeg.push(-ev.envelope);
    waveNow.push(ev.h);
    probeMarker.push(null);
    const dist = Math.abs(x - probeX.value);
    if (dist < minDist) {
      minDist = dist;
      closestIdx = i;
    }
  }
  probeMarker[closestIdx] = waveNow[closestIdx] ?? 0;

  return {
    labels: xs,
    xTitle: u.chartProfileX,
    yTitle: u.chartProfileY,
    yMin: -amplitudeCm.value * 2.3,
    yMax: amplitudeCm.value * 2.3,
    datasets: [
      {
        label: u.chartEnvPos,
        data: envPos,
        borderColor: "rgba(34, 211, 238, 0.72)",
        borderWidth: 1.4,
        borderDash: [5, 4],
        pointRadius: 0,
        tension: 0.2,
      },
      {
        label: u.chartEnvNeg,
        data: envNeg,
        borderColor: "rgba(34, 211, 238, 0.52)",
        borderWidth: 1.2,
        borderDash: [5, 4],
        pointRadius: 0,
        tension: 0.2,
      },
      {
        label: u.chartWaveNow,
        data: waveNow,
        borderColor: "#38bdf8",
        backgroundColor: "rgba(56, 189, 248, 0.14)",
        borderWidth: 2,
        pointRadius: 0,
        fill: true,
        tension: 0.25,
      },
      {
        label: u.chartProbeDot,
        data: probeMarker,
        borderColor: "#ecfdf5",
        backgroundColor: "#10b981",
        pointRadius: 5,
        pointHoverRadius: 6,
        showLine: false,
      },
    ],
  };
}

function createChart() {
  if (!chartCanvasRef.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  const cfg = buildChartConfig();
  chartInstance = new Chart(chartCanvasRef.value, {
    type: "line",
    data: {
      labels: cfg.labels,
      datasets: cfg.datasets,
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: {
          display: true,
          labels: {
            boxWidth: 10,
            boxHeight: 10,
            font: { size: 10 },
            color: "#94a3b8",
            padding: 8,
          },
        },
        tooltip: {
          enabled: true,
          mode: "index",
          intersect: false,
        },
      },
      scales: {
        x: {
          title: {
            display: true,
            text: cfg.xTitle,
            color: "#94a3b8",
            font: { size: 10 },
          },
          ticks: {
            color: "#94a3b8",
            font: { size: 9 },
            maxTicksLimit: 7,
          },
          grid: { color: "rgba(148, 163, 184, 0.12)" },
        },
        y: {
          min: cfg.yMin,
          max: cfg.yMax,
          title: {
            display: true,
            text: cfg.yTitle,
            color: "#94a3b8",
            font: { size: 10 },
          },
          ticks: {
            color: "#94a3b8",
            font: { size: 9 },
            maxTicksLimit: 6,
          },
          grid: { color: "rgba(148, 163, 184, 0.12)" },
        },
      },
    },
  });
}

function updateChart() {
  if (!chartInstance || !isChartVisible()) return;
  const cfg = buildChartConfig();
  chartInstance.data.labels = cfg.labels;
  chartInstance.data.datasets = cfg.datasets as typeof chartInstance.data.datasets;
  const scales = chartInstance.options.scales;
  if (scales?.x && "title" in scales.x && scales.x.title) {
    scales.x.title.text = cfg.xTitle;
  }
  if (scales?.y) {
    scales.y.min = cfg.yMin;
    scales.y.max = cfg.yMax;
    if ("title" in scales.y && scales.y.title) {
      scales.y.title.text = cfg.yTitle;
    }
  }
  chartInstance.update("none");
}

watch(locale, () => {
  updateChart();
});

watch(chartMode, () => {
  createChart();
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

// ---------------------------------------------------------------------------
// Three.js Scene Resources
// ---------------------------------------------------------------------------
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let animationFrameId: number | null = null;

let waterMesh: THREE.Mesh | null = null;
let waterUniforms: {
  uTime: { value: number };
  uS1: { value: THREE.Vector2 };
  uS2: { value: THREE.Vector2 };
  uK: { value: number };
  uOmega: { value: number };
  uPhase: { value: number };
  uAmp: { value: number };
  uAlpha: { value: number };
  uShadingMode: { value: number };
  uShowCrests: { value: number };
  uLightDir1: { value: THREE.Vector3 };
  uLightDir2: { value: THREE.Vector3 };
} | null = null;

// Side water skirt curtains (4 edges)
interface SkirtEntry {
  mesh: THREE.Mesh;
  side: "front" | "back" | "left" | "right";
  segments: number;
}
const waterSkirts: SkirtEntry[] = [];

// Apparatus & dynamic dippers
let dipper1Group: THREE.Group | null = null;
let dipper2Group: THREE.Group | null = null;
let gantryArm1: THREE.Mesh | null = null;
let gantryArm2: THREE.Mesh | null = null;
let gantryGroup: THREE.Group | null = null;
let s1Sprite: THREE.Sprite | null = null;
let s2Sprite: THREE.Sprite | null = null;
const spriteTextures: THREE.CanvasTexture[] = [];

// Hyperbolic line overlays
let antinodalGroup: THREE.Group | null = null;
let nodalGroup: THREE.Group | null = null;
interface HyperbolaEntry {
  line: THREE.Line;
  coords: Float32Array; // interleaved x, z pairs
  count: number;
}
const antinodalLines: HyperbolaEntry[] = [];
const nodalLines: HyperbolaEntry[] = [];

// Interactive probe P
let probeGroup: THREE.Group | null = null;
let probeBuoy: THREE.Mesh | null = null;
let probeRing: THREE.Mesh | null = null;
let probeSprite: THREE.Sprite | null = null;
let rayLine1: THREE.Line | null = null;
let rayLine2: THREE.Line | null = null;

// Raycasting
const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
const waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hitPoint = new THREE.Vector3();
let pointerDownPos = { x: 0, y: 0 };

// Timing
let lastFrameTimeMs = 0;
let lastChartUpdateMs = 0;

// ---------------------------------------------------------------------------
// GLSL Water Height Field Shader
// ---------------------------------------------------------------------------
const WATER_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uS1;
  uniform vec2 uS2;
  uniform float uK;
  uniform float uOmega;
  uniform float uPhase;
  uniform float uAmp;
  uniform float uAlpha;

  varying vec3 vWorldPos;
  varying vec2 vTankXZ;

  float waveHeight(vec2 p) {
    float r1 = length(p - uS1);
    float r2 = length(p - uS2);
    float a1 = uAmp / sqrt(1.0 + uAlpha * r1);
    float a2 = uAmp / sqrt(1.0 + uAlpha * r2);
    return a1 * sin(uK * r1 - uOmega * uTime) + a2 * sin(uK * r2 - uOmega * uTime + uPhase);
  }

  void main() {
    vec3 pos = position;
    // PlaneGeometry is rotated -PI/2 around X, so local (x, y) maps to world (x, -y)
    vec2 xz = vec2(pos.x, -pos.y);
    float h = waveHeight(xz);
    pos.z += h;

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;
    vTankXZ = worldPos.xz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uS1;
  uniform vec2 uS2;
  uniform float uK;
  uniform float uOmega;
  uniform float uPhase;
  uniform float uAmp;
  uniform float uAlpha;
  uniform float uShadingMode;
  uniform float uShowCrests;
  uniform vec3 uLightDir1;
  uniform vec3 uLightDir2;

  varying vec3 vWorldPos;
  varying vec2 vTankXZ;

  void evalField(vec2 p, out float h, out vec2 grad, out float envNorm, out float coh) {
    vec2 d1 = p - uS1;
    vec2 d2 = p - uS2;
    float r1 = max(length(d1), 0.0001);
    float r2 = max(length(d2), 0.0001);
    vec2 dir1 = d1 / r1;
    vec2 dir2 = d2 / r2;

    float f1 = 1.0 + uAlpha * r1;
    float f2 = 1.0 + uAlpha * r2;
    float a1 = uAmp * inversesqrt(f1);
    float a2 = uAmp * inversesqrt(f2);

    float ph1 = uK * r1 - uOmega * uTime;
    float ph2 = uK * r2 - uOmega * uTime + uPhase;
    float s1 = sin(ph1);
    float c1 = cos(ph1);
    float s2 = sin(ph2);
    float c2 = cos(ph2);

    h = a1 * s1 + a2 * s2;

    // Analytical gradient dh/d(x,z) for razor-sharp specular glints
    float da1 = -0.5 * uAlpha * a1 / f1;
    float da2 = -0.5 * uAlpha * a2 / f2;
    grad = dir1 * (da1 * s1 + a1 * uK * c1) + dir2 * (da2 * s2 + a2 * uK * c2);

    float delta = uK * (r2 - r1) + uPhase;
    coh = 0.5 + 0.5 * cos(delta);
    float env = sqrt(max(0.0, a1 * a1 + a2 * a2 + 2.0 * a1 * a2 * cos(delta)));
    envNorm = clamp(env / max(2.0 * uAmp, 0.001), 0.0, 1.0);
  }

  void main() {
    float h;
    vec2 grad;
    float envNorm;
    float coh;
    evalField(vTankXZ, h, grad, envNorm, coh);

    vec3 N = normalize(vec3(-grad.x * 1.15, 1.0, -grad.y * 1.15));
    vec3 V = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

    float normH = clamp(h / max(1.85 * uAmp, 0.001), -1.0, 1.0);
    float t = 0.5 + 0.5 * normH;

    // Realistic ocean/ripple tank palette
    vec3 troughCol = vec3(0.025, 0.095, 0.23);
    vec3 midCol = vec3(0.045, 0.30, 0.46);
    vec3 crestCol = vec3(0.14, 0.80, 0.94);
    vec3 glintCol = vec3(0.86, 0.99, 1.0);

    vec3 waterCol = mix(troughCol, midCol, smoothstep(0.0, 0.48, t));
    waterCol = mix(waterCol, crestCol, smoothstep(0.45, 0.86, t));
    waterCol = mix(waterCol, glintCol, smoothstep(0.82, 1.0, t) * 0.72);

    // Subtle submerged caustic-like grid tint
    vec2 gUV = abs(fract(vTankXZ * 0.5 - 0.5) - 0.5) / max(fwidth(vTankXZ * 0.5), 0.001);
    float gridLine = 1.0 - min(min(gUV.x, gUV.y), 1.0);
    waterCol += vec3(0.06, 0.16, 0.24) * gridLine * 0.38;

    // Envelope / interference map mode
    vec3 nodalCol = vec3(0.24, 0.06, 0.14);
    vec3 midEnvCol = vec3(0.05, 0.25, 0.42);
    vec3 antinodeCol = vec3(0.06, 0.86, 0.96);
    vec3 envCol = mix(nodalCol, midEnvCol, smoothstep(0.05, 0.48, envNorm));
    envCol = mix(envCol, antinodeCol, smoothstep(0.48, 0.95, envNorm));
    // Layer ripple oscillation brightness on top of envelope map
    envCol *= (0.76 + 0.38 * t);
    // Faint contour along exact nodes (coh ≈ 0)
    float nodeBand = smoothstep(0.10, 0.0, coh);
    envCol = mix(envCol, vec3(0.95, 0.28, 0.42), nodeBand * 0.55);

    vec3 baseCol = mix(waterCol, envCol, uShadingMode);

    // Crisp specular reflections from two overhead tank lights
    vec3 L1 = normalize(uLightDir1);
    vec3 L2 = normalize(uLightDir2);
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);
    float diff1 = max(dot(N, L1), 0.0);
    float diff2 = max(dot(N, L2), 0.0);
    float spec1 = pow(max(dot(N, H1), 0.0), 72.0);
    float spec2 = pow(max(dot(N, H2), 0.0), 42.0);

    vec3 skyReflect = vec3(0.22, 0.58, 0.80);
    vec3 col = baseCol * (0.68 + 0.34 * diff1 + 0.18 * diff2);
    col = mix(col, skyReflect, fresnel * 0.34);
    col += vec3(0.88, 0.98, 1.0) * spec1 * 0.95;
    col += vec3(0.40, 0.82, 0.98) * spec2 * 0.38;

    // Optional bright wave-crest contour highlight
    if (uShowCrests > 0.5) {
      float crestRing = smoothstep(0.58, 0.86, normH);
      col += vec3(0.32, 0.85, 0.98) * crestRing * 0.24;
    }

    // Subtle soft rim vignette near glass walls
    float edgeX = smoothstep(13.8, 12.6, abs(vTankXZ.x));
    float edgeZ = smoothstep(10.8, 9.7, abs(vTankXZ.y));
    float edgeFade = 0.84 + 0.16 * (edgeX * edgeZ);
    col *= edgeFade;

    // Slight translucency so submerged floor/grid hints through troughs
    float alpha = mix(0.88, 0.96, clamp(0.4 + 0.5 * t, 0.0, 1.0));
    gl_FragColor = vec4(col, alpha);
  }
`;

// ---------------------------------------------------------------------------
// Canvas Text Sprite Helper
// ---------------------------------------------------------------------------
function makeLabelSprite(text: string, fg: string, border: string): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 80;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(7, 17, 33, 0.84)";
    ctx.strokeStyle = border;
    ctx.lineWidth = 4;
    const rx = 20;
    const rw = canvas.width - 16;
    const rh = canvas.height - 16;
    ctx.beginPath();
    ctx.roundRect(8, 8, rw, rh, rx);
    ctx.fill();
    ctx.stroke();

    ctx.font = "bold 40px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = fg;
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  spriteTextures.push(tex);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.1, 1.05, 1);
  sprite.renderOrder = 20;
  return sprite;
}

// ---------------------------------------------------------------------------
// Hyperbolic Curve Geometry Builder
// ---------------------------------------------------------------------------
function disposeGroupChildren(group: THREE.Group | null) {
  if (!group) return;
  while (group.children.length > 0) {
    const child = group.children[0]!;
    group.remove(child);
    if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
      child.geometry.dispose();
      const mat = child.material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else mat.dispose();
    }
  }
}

function buildHyperbolaCoords(deltaR: number, d: number): Float32Array[] {
  const halfW = TANK_W * 0.5 - 0.18;
  const halfD = TANK_D * 0.5 - 0.18;
  const c = d * 0.5;
  const segments: Float32Array[] = [];

  if (Math.abs(deltaR) < 1e-4) {
    const n = 72;
    const arr = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      arr[i * 2] = 0;
      arr[i * 2 + 1] = -halfD + (2 * halfD * i) / (n - 1);
    }
    segments.push(arr);
    return segments;
  }

  const a = Math.abs(deltaR) * 0.5;
  if (a >= c - 1e-4) return segments;
  const b = Math.sqrt(c * c - a * a);
  const sign = deltaR > 0 ? 1 : -1;

  const uX = halfW / a >= 1 ? Math.acosh(halfW / a) : 0;
  const uZ = Math.asinh(halfD / b);
  const uMax = Math.max(uX, uZ) * 1.05;
  const steps = 110;
  let current: number[] = [];

  for (let i = 0; i <= steps; i++) {
    const u = -uMax + (2 * uMax * i) / steps;
    const x = sign * a * Math.cosh(u);
    const z = b * Math.sinh(u);
    if (Math.abs(x) <= halfW && Math.abs(z) <= halfD) {
      current.push(x, z);
    } else if (current.length >= 4) {
      segments.push(new Float32Array(current));
      current = [];
    } else {
      current = [];
    }
  }
  if (current.length >= 4) {
    segments.push(new Float32Array(current));
  }
  return segments;
}

function rebuildHyperbolaOverlays() {
  if (!antinodalGroup || !nodalGroup) return;
  disposeGroupChildren(antinodalGroup);
  disposeGroupChildren(nodalGroup);
  antinodalLines.length = 0;
  nodalLines.length = 0;

  const d = separationCm.value;
  for (const dr of antinodalDeltaRs.value) {
    const segs = buildHyperbolaCoords(dr, d);
    const isCentral = Math.abs(dr) < 1e-3;
    for (const coords of segs) {
      const count = coords.length / 2;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = coords[i * 2]!;
        positions[i * 3 + 1] = 0.08;
        positions[i * 3 + 2] = coords[i * 2 + 1]!;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: isCentral ? 0x67e8f9 : 0x22d3ee,
        transparent: true,
        opacity: isCentral ? 0.95 : 0.72,
      });
      const line = new THREE.Line(geo, mat);
      line.renderOrder = 5;
      antinodalGroup.add(line);
      antinodalLines.push({ line, coords, count });
    }
  }

  for (const dr of nodalDeltaRs.value) {
    const segs = buildHyperbolaCoords(dr, d);
    for (const coords of segs) {
      const count = coords.length / 2;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = coords[i * 2]!;
        positions[i * 3 + 1] = 0.1;
        positions[i * 3 + 2] = coords[i * 2 + 1]!;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineDashedMaterial({
        color: 0xfb7185,
        dashSize: 0.55,
        gapSize: 0.42,
        transparent: true,
        opacity: 0.88,
      });
      const line = new THREE.Line(geo, mat);
      line.computeLineDistances();
      line.renderOrder = 6;
      nodalGroup.add(line);
      nodalLines.push({ line, coords, count });
    }
  }
  antinodalGroup.visible = showAntinodal.value;
  nodalGroup.visible = showNodal.value;
}

function updateHyperbolaDrape(t: number) {
  const offsetA = viewMode.value === "top" ? amplitudeCm.value * 2 + 0.15 : 0.08;
  const offsetN = viewMode.value === "top" ? amplitudeCm.value * 2 + 0.18 : 0.1;

  if (antinodalGroup?.visible) {
    for (const entry of antinodalLines) {
      const attr = entry.line.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < entry.count; i++) {
        const x = entry.coords[i * 2]!;
        const z = entry.coords[i * 2 + 1]!;
        const y = viewMode.value === "top" ? offsetA : evaluatePoint(x, z, t).h + offsetA;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }
  }

  if (nodalGroup?.visible) {
    for (const entry of nodalLines) {
      const attr = entry.line.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < entry.count; i++) {
        const x = entry.coords[i * 2]!;
        const z = entry.coords[i * 2 + 1]!;
        const y = viewMode.value === "top" ? offsetN : evaluatePoint(x, z, t).h + offsetN;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }
  }
}

function updateWaterSkirts(t: number) {
  const halfW = TANK_W * 0.5;
  const halfD = TANK_D * 0.5;
  for (const skirt of waterSkirts) {
    const attr = skirt.mesh.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i <= skirt.segments; i++) {
      const u = i / skirt.segments;
      let x = 0;
      let z = 0;
      if (skirt.side === "front") {
        x = -halfW + u * TANK_W;
        z = halfD;
      } else if (skirt.side === "back") {
        x = -halfW + u * TANK_W;
        z = -halfD;
      } else if (skirt.side === "left") {
        x = -halfW;
        z = -halfD + u * TANK_D;
      } else {
        x = halfW;
        z = -halfD + u * TANK_D;
      }
      const h = evaluatePoint(x, z, t).h;
      // PlaneGeometry top row = indices 0..segments, bottom row = (segments+1)..2*segments+1
      attr.setY(i, h);
      attr.setY(i + skirt.segments + 1, TANK_FLOOR_Y + 0.08);
    }
    attr.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------
// Apparatus Construction
// ---------------------------------------------------------------------------
function buildDipper(colorHex: number, emissiveHex: number): THREE.Group {
  const g = new THREE.Group();

  // Hemispherical plunger tip that dips into the water
  const tipGeo = new THREE.SphereGeometry(0.38, 20, 16);
  const tipMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: emissiveHex,
    emissiveIntensity: 0.7,
    metalness: 0.35,
    roughness: 0.22,
  });
  const tip = new THREE.Mesh(tipGeo, tipMat);
  g.add(tip);

  // Glowing collar ring
  const ringGeo = new THREE.TorusGeometry(0.52, 0.06, 10, 28);
  const ringMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.85,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.08;
  g.add(ring);

  // Vertical piston rod
  const rodGeo = new THREE.CylinderGeometry(0.11, 0.14, 3.2, 14);
  const rodMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.78,
    roughness: 0.25,
  });
  const rod = new THREE.Mesh(rodGeo, rodMat);
  rod.position.y = 1.6;
  g.add(rod);

  // Upper actuator cap
  const capGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.42, 16);
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.6,
    roughness: 0.35,
  });
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.y = 3.1;
  g.add(cap);

  return g;
}

function buildTankApparatus(targetScene: THREE.Scene) {
  const tankGroup = new THREE.Group();

  // Submerged slate floor
  const floorGeo = new THREE.PlaneGeometry(TANK_W, TANK_D);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x061529,
    metalness: 0.1,
    roughness: 0.85,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = TANK_FLOOR_Y;
  tankGroup.add(floor);

  // Subtle submerged reference grid
  const gridHelper = new THREE.GridHelper(TANK_W, 14, 0x38bdf8, 0x1e3a5f);
  gridHelper.position.y = TANK_FLOOR_Y + 0.03;
  gridHelper.scale.z = TANK_D / TANK_W;
  const gMat = gridHelper.material;
  if (Array.isArray(gMat)) {
    gMat.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.25;
    });
  } else {
    gMat.transparent = true;
    gMat.opacity = 0.25;
  }
  tankGroup.add(gridHelper);

  // Dark anodized bottom rim frame
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.68,
    roughness: 0.34,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.75,
    roughness: 0.28,
  });

  const wallThickness = 0.52;
  const totalH = TANK_WALL_H - TANK_FLOOR_Y;
  const midY = (TANK_WALL_H + TANK_FLOOR_Y) * 0.5;

  // Lower base plinth
  const baseGeo = new THREE.BoxGeometry(TANK_W + wallThickness * 2.4, 0.38, TANK_D + wallThickness * 2.4);
  const baseMesh = new THREE.Mesh(baseGeo, frameMat);
  baseMesh.position.y = TANK_FLOOR_Y - 0.19;
  tankGroup.add(baseMesh);

  // Translucent glass walls
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    metalness: 0.15,
    roughness: 0.12,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const frontBackGeo = new THREE.PlaneGeometry(TANK_W, totalH);
  const frontGlass = new THREE.Mesh(frontBackGeo, glassMat);
  frontGlass.position.set(0, midY, TANK_D * 0.5 + 0.02);
  tankGroup.add(frontGlass);

  const backGlass = new THREE.Mesh(frontBackGeo.clone(), glassMat);
  backGlass.position.set(0, midY, -TANK_D * 0.5 - 0.02);
  tankGroup.add(backGlass);

  const sideGeo = new THREE.PlaneGeometry(TANK_D, totalH);
  const leftGlass = new THREE.Mesh(sideGeo, glassMat);
  leftGlass.rotation.y = Math.PI / 2;
  leftGlass.position.set(-TANK_W * 0.5 - 0.02, midY, 0);
  tankGroup.add(leftGlass);

  const rightGlass = new THREE.Mesh(sideGeo.clone(), glassMat);
  rightGlass.rotation.y = Math.PI / 2;
  rightGlass.position.set(TANK_W * 0.5 + 0.02, midY, 0);
  tankGroup.add(rightGlass);

  // Top perimeter anodized rails
  const topBarFB = new THREE.BoxGeometry(TANK_W + wallThickness * 2, 0.24, wallThickness);
  const frontRail = new THREE.Mesh(topBarFB, rimMat);
  frontRail.position.set(0, TANK_WALL_H, TANK_D * 0.5 + wallThickness * 0.5);
  tankGroup.add(frontRail);
  const backRail = new THREE.Mesh(topBarFB.clone(), rimMat);
  backRail.position.set(0, TANK_WALL_H, -TANK_D * 0.5 - wallThickness * 0.5);
  tankGroup.add(backRail);

  const topBarLR = new THREE.BoxGeometry(wallThickness, 0.24, TANK_D);
  const leftRail = new THREE.Mesh(topBarLR, rimMat);
  leftRail.position.set(-TANK_W * 0.5 - wallThickness * 0.5, TANK_WALL_H, 0);
  tankGroup.add(leftRail);
  const rightRail = new THREE.Mesh(topBarLR.clone(), rimMat);
  rightRail.position.set(TANK_W * 0.5 + wallThickness * 0.5, TANK_WALL_H, 0);
  tankGroup.add(rightRail);

  // Corner posts
  const postGeo = new THREE.BoxGeometry(wallThickness * 1.15, totalH + 0.24, wallThickness * 1.15);
  const corners: [number, number][] = [
    [-TANK_W * 0.5 - wallThickness * 0.5, -TANK_D * 0.5 - wallThickness * 0.5],
    [TANK_W * 0.5 + wallThickness * 0.5, -TANK_D * 0.5 - wallThickness * 0.5],
    [-TANK_W * 0.5 - wallThickness * 0.5, TANK_D * 0.5 + wallThickness * 0.5],
    [TANK_W * 0.5 + wallThickness * 0.5, TANK_D * 0.5 + wallThickness * 0.5],
  ];
  for (const [cx, cz] of corners) {
    const post = new THREE.Mesh(postGeo, frameMat);
    post.position.set(cx, midY + 0.12, cz);
    tankGroup.add(post);
  }

  targetScene.add(tankGroup);

  // Dynamic translucent water volume skirts around the 4 walls
  const skirtMat = new THREE.MeshStandardMaterial({
    color: 0x0b4f6c,
    emissive: 0x041e30,
    emissiveIntensity: 0.4,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const sides: { side: SkirtEntry["side"]; len: number; segs: number }[] = [
    { side: "front", len: TANK_W, segs: 96 },
    { side: "back", len: TANK_W, segs: 96 },
    { side: "left", len: TANK_D, segs: 76 },
    { side: "right", len: TANK_D, segs: 76 },
  ];
  for (const s of sides) {
    const geo = new THREE.PlaneGeometry(s.len, 1, s.segs, 1);
    const pos = geo.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i <= s.segs; i++) {
      const u = i / s.segs;
      let x = 0;
      let z = 0;
      if (s.side === "front") {
        x = -TANK_W * 0.5 + u * TANK_W;
        z = TANK_D * 0.5;
      } else if (s.side === "back") {
        x = -TANK_W * 0.5 + u * TANK_W;
        z = -TANK_D * 0.5;
      } else if (s.side === "left") {
        x = -TANK_W * 0.5;
        z = -TANK_D * 0.5 + u * TANK_D;
      } else {
        x = TANK_W * 0.5;
        z = -TANK_D * 0.5 + u * TANK_D;
      }
      pos.setXYZ(i, x, 0, z);
      pos.setXYZ(i + s.segs + 1, x, TANK_FLOOR_Y + 0.08, z);
    }
    const mesh = new THREE.Mesh(geo, skirtMat);
    targetScene.add(mesh);
    waterSkirts.push({ mesh, side: s.side, segments: s.segs });
  }

  // Rear gantry arms (faded/hidden in top-down view so view stays unobstructed)
  gantryGroup = new THREE.Group();
  const rearPostGeo = new THREE.BoxGeometry(0.45, 5.8, 0.45);
  const armMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.72,
    roughness: 0.3,
  });
  const rearCrossbar = new THREE.Mesh(new THREE.BoxGeometry(TANK_W * 0.85, 0.28, 0.36), armMat);
  rearCrossbar.position.set(0, 3.2, -TANK_D * 0.5 - 0.5);
  gantryGroup.add(rearCrossbar);

  for (const sx of [-TANK_W * 0.42, TANK_W * 0.42]) {
    const post = new THREE.Mesh(rearPostGeo, armMat);
    post.position.set(sx, 0.6, -TANK_D * 0.5 - 0.5);
    gantryGroup.add(post);
  }

  const armGeo = new THREE.BoxGeometry(0.24, 0.2, TANK_D * 0.5 + 0.55);
  gantryArm1 = new THREE.Mesh(armGeo, rimMat);
  gantryArm1.position.set(-separationCm.value * 0.5, 3.2, -TANK_D * 0.25 - 0.25);
  gantryGroup.add(gantryArm1);

  gantryArm2 = new THREE.Mesh(armGeo.clone(), rimMat);
  gantryArm2.position.set(separationCm.value * 0.5, 3.2, -TANK_D * 0.25 - 0.25);
  gantryGroup.add(gantryArm2);

  targetScene.add(gantryGroup);

  // Source dippers S1 (sky) and S2 (amber)
  dipper1Group = buildDipper(0x38bdf8, 0x0284c7);
  dipper2Group = buildDipper(0xfbbf24, 0xd97706);
  targetScene.add(dipper1Group);
  targetScene.add(dipper2Group);

  s1Sprite = makeLabelSprite("S₁", "#bae6fd", "#38bdf8");
  s2Sprite = makeLabelSprite("S₂", "#fef3c7", "#fbbf24");
  targetScene.add(s1Sprite);
  targetScene.add(s2Sprite);
}

function buildProbeOverlay(targetScene: THREE.Scene) {
  probeGroup = new THREE.Group();

  const buoyGeo = new THREE.SphereGeometry(0.42, 22, 18);
  const buoyMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x059669,
    emissiveIntensity: 0.75,
    metalness: 0.25,
    roughness: 0.2,
  });
  probeBuoy = new THREE.Mesh(buoyGeo, buoyMat);
  probeBuoy.renderOrder = 12;
  probeGroup.add(probeBuoy);

  const ringGeo = new THREE.RingGeometry(0.56, 0.72, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x6ee7b7,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
  });
  probeRing = new THREE.Mesh(ringGeo, ringMat);
  probeRing.rotation.x = -Math.PI / 2;
  probeRing.renderOrder = 11;
  probeGroup.add(probeRing);

  probeSprite = makeLabelSprite("P", "#d1fae5", "#34d399");
  probeGroup.add(probeSprite);

  const ray1Geo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(),
    new THREE.Vector3(),
  ]);
  const ray1Mat = new THREE.LineBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.92,
  });
  rayLine1 = new THREE.Line(ray1Geo, ray1Mat);
  rayLine1.renderOrder = 10;
  probeGroup.add(rayLine1);

  const ray2Geo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(),
    new THREE.Vector3(),
  ]);
  const ray2Mat = new THREE.LineBasicMaterial({
    color: 0xfcd34d,
    transparent: true,
    opacity: 0.92,
  });
  rayLine2 = new THREE.Line(ray2Geo, ray2Mat);
  rayLine2.renderOrder = 10;
  probeGroup.add(rayLine2);

  targetScene.add(probeGroup);
}

function updateDynamicObjects(t: number) {
  const halfD = separationCm.value * 0.5;
  const hS1 = evaluatePoint(-halfD, 0, t).h1;
  const hS2 = evaluatePoint(halfD, 0, t).h2;

  if (dipper1Group) {
    dipper1Group.position.set(-halfD, hS1 * 0.85 + 0.14, 0);
  }
  if (dipper2Group) {
    dipper2Group.position.set(halfD, hS2 * 0.85 + 0.14, 0);
  }
  if (gantryArm1) gantryArm1.position.x = -halfD;
  if (gantryArm2) gantryArm2.position.x = halfD;
  if (gantryGroup) gantryGroup.visible = viewMode.value === "3d";

  const labelY = viewMode.value === "top" ? amplitudeCm.value * 2 + 1.4 : 4.1;
  if (s1Sprite) s1Sprite.position.set(-halfD, labelY, 0);
  if (s2Sprite) s2Sprite.position.set(halfD, labelY, 0);

  if (probeGroup) {
    probeGroup.visible = showProbe.value;
    if (showProbe.value) {
      const px = probeX.value;
      const pz = probeZ.value;
      const ph = evaluatePoint(px, pz, t).h;
      probeInstantHeight.value = ph;

      const buoyY = viewMode.value === "top" ? amplitudeCm.value * 2 + 0.35 : ph + 0.18;
      if (probeBuoy) probeBuoy.position.set(px, buoyY, pz);
      if (probeRing) {
        probeRing.position.set(px, viewMode.value === "top" ? buoyY - 0.1 : 0.06, pz);
      }
      if (probeSprite) {
        probeSprite.position.set(px + 1.15, buoyY + (viewMode.value === "top" ? 0.6 : 1.15), pz - 0.6);
      }

      const lineY = viewMode.value === "top" ? buoyY - 0.05 : ph + 0.25;
      const sLineY = viewMode.value === "top" ? buoyY - 0.05 : 0.26;
      if (rayLine1) {
        const attr = rayLine1.geometry.getAttribute("position") as THREE.BufferAttribute;
        attr.setXYZ(0, -halfD, sLineY, 0);
        attr.setXYZ(1, px, lineY, pz);
        attr.needsUpdate = true;
      }
      if (rayLine2) {
        const attr = rayLine2.geometry.getAttribute("position") as THREE.BufferAttribute;
        attr.setXYZ(0, halfD, sLineY, 0);
        attr.setXYZ(1, px, lineY, pz);
        attr.needsUpdate = true;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Camera & Pointer Interaction (Click / Drag Probe on Water)
// ---------------------------------------------------------------------------
function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale = aspect < 1.2 ? Math.min(2.25, 1.25 / Math.max(0.45, aspect)) : 1;

  controls.target.set(0, 0, 0);
  if (viewMode.value === "top") {
    const baseDist = 34;
    const finalY = Math.min(controls.maxDistance * 0.92, baseDist * aspectScale);
    camera.position.set(0, finalY, 0.02);
  } else {
    const baseY = 19.5;
    const baseZ = 25.5;
    const finalY = Math.min(controls.maxDistance * 0.85, baseY * aspectScale * 0.95);
    const finalZ = Math.min(controls.maxDistance * 0.85, baseZ * aspectScale);
    camera.position.set(0, finalY, finalZ);
  }
  controls.update();
}

function getTankHitFromEvent(e: PointerEvent): THREE.Vector3 | null {
  if (!canvasRef.value || !camera) return null;
  const rect = canvasRef.value.getBoundingClientRect();
  pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);
  if (!raycaster.ray.intersectPlane(waterPlane, hitPoint)) return null;
  const margin = 0.45;
  if (
    Math.abs(hitPoint.x) <= TANK_W * 0.5 - margin &&
    Math.abs(hitPoint.z) <= TANK_D * 0.5 - margin
  ) {
    return hitPoint;
  }
  return null;
}

function isNearProbe(e: PointerEvent): boolean {
  if (!showProbe.value || !canvasRef.value || !camera || !probeBuoy) return false;
  const rect = canvasRef.value.getBoundingClientRect();
  pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObject(probeBuoy, false);
  if (hits.length > 0) return true;
  const pt = getTankHitFromEvent(e);
  return pt !== null && Math.hypot(pt.x - probeX.value, pt.z - probeZ.value) < 1.15;
}

function setProbeFromPoint(pt: THREE.Vector3) {
  probeX.value = Math.max(-TANK_W * 0.5 + 0.5, Math.min(TANK_W * 0.5 - 0.5, pt.x));
  probeZ.value = Math.max(-TANK_D * 0.5 + 0.5, Math.min(TANK_D * 0.5 - 0.5, pt.z));
  resetTimeHistory();
  if (chartMode.value === "profile") updateChart();
}

const onPointerDown = (e: PointerEvent) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
  if (e.button === 0 && isNearProbe(e)) {
    isDraggingProbe.value = true;
    if (controls) controls.enabled = false;
    canvasRef.value?.setPointerCapture?.(e.pointerId);
  }
};

const onPointerMove = (e: PointerEvent) => {
  if (isDraggingProbe.value) {
    const pt = getTankHitFromEvent(e);
    if (pt) setProbeFromPoint(pt);
    return;
  }
  isHoveringProbe.value = isNearProbe(e);
};

const onPointerUp = (e: PointerEvent) => {
  if (isDraggingProbe.value) {
    isDraggingProbe.value = false;
    if (controls) controls.enabled = true;
    canvasRef.value?.releasePointerCapture?.(e.pointerId);
    return;
  }
  // Treat a short click on the water tank as placing the probe directly
  const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (e.button === 0 && moved < 6 && showProbe.value) {
    const pt = getTankHitFromEvent(e);
    if (pt) setProbeFromPoint(pt);
  }
};

// ---------------------------------------------------------------------------
// Init, Sync & Animation Loop
// ---------------------------------------------------------------------------
function syncShaderUniforms() {
  if (!waterUniforms) return;
  const halfD = separationCm.value * 0.5;
  waterUniforms.uS1.value.set(-halfD, 0);
  waterUniforms.uS2.value.set(halfD, 0);
  waterUniforms.uK.value = waveNumberK.value;
  waterUniforms.uOmega.value = omegaRadS.value;
  waterUniforms.uPhase.value = phaseRad.value;
  waterUniforms.uAmp.value = amplitudeCm.value;
  waterUniforms.uAlpha.value = useAttenuation.value ? ATTENUATION_ALPHA : 0;
  waterUniforms.uShadingMode.value = shadingMode.value === "envelope" ? 1 : 0;
  waterUniforms.uShowCrests.value = showCrests.value ? 1 : 0;
}

function initThree() {
  if (!canvasContainer.value || !canvasRef.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x041226);
  scene.fog = new THREE.FogExp2(0x041226, 0.0085);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);

  camera = new THREE.PerspectiveCamera(42, w / h, 0.5, 180);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 12;
  controls.maxDistance = 82;
  controls.maxPolarAngle = Math.PI * 0.485;

  // Lighting for tank apparatus, dippers & probe
  const ambient = new THREE.AmbientLight(0xdbeafe, 0.65);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xe0f2fe, 1.45);
  keyLight.position.set(16, 28, 18);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
  rimLight.position.set(-18, 18, -16);
  scene.add(rimLight);

  // Water surface with custom GLSL shader
  waterUniforms = {
    uTime: { value: 0 },
    uS1: { value: new THREE.Vector2(-separationCm.value * 0.5, 0) },
    uS2: { value: new THREE.Vector2(separationCm.value * 0.5, 0) },
    uK: { value: waveNumberK.value },
    uOmega: { value: omegaRadS.value },
    uPhase: { value: phaseRad.value },
    uAmp: { value: amplitudeCm.value },
    uAlpha: { value: useAttenuation.value ? ATTENUATION_ALPHA : 0 },
    uShadingMode: { value: 0 },
    uShowCrests: { value: 1 },
    uLightDir1: { value: new THREE.Vector3(0.45, 0.82, 0.35).normalize() },
    uLightDir2: { value: new THREE.Vector3(-0.6, 0.65, -0.45).normalize() },
  };

  const waterGeo = new THREE.PlaneGeometry(TANK_W, TANK_D, WATER_SEG_X, WATER_SEG_Z);
  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    vertexShader: WATER_VERTEX_SHADER,
    fragmentShader: WATER_FRAGMENT_SHADER,
    transparent: true,
    side: THREE.DoubleSide,
  });
  waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.renderOrder = 2;
  scene.add(waterMesh);

  // Tank frame, glass walls, skirts & dippers
  buildTankApparatus(scene);

  // Hyperbolic line overlay groups
  antinodalGroup = new THREE.Group();
  nodalGroup = new THREE.Group();
  scene.add(antinodalGroup);
  scene.add(nodalGroup);
  rebuildHyperbolaOverlays();

  // Probe buoy P & r₁/r₂ lines
  buildProbeOverlay(scene);

  // Pointer events
  canvasRef.value.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);

  resetCameraView();
  syncShaderUniforms();
  updateDynamicObjects(simTime.value);
  updateHyperbolaDrape(simTime.value);
  updateWaterSkirts(simTime.value);

  lastFrameTimeMs = performance.now();
  animate(lastFrameTimeMs);
}

function animate(nowMs: number) {
  animationFrameId = requestAnimationFrame(animate);
  const dt = Math.min(0.04, Math.max(0, (nowMs - lastFrameTimeMs) / 1000));
  lastFrameTimeMs = nowMs;

  if (!isPaused.value) {
    // Keep visual oscillation crisp and calm (~0.35x real wall speed scaled by user slider)
    const simDt = dt * 0.28 * speedScale.value;
    simTime.value += simDt;
    if (nowMs - lastChartUpdateMs > 55) {
      pushTimeSample(simTime.value);
    }
  }

  if (waterUniforms) {
    waterUniforms.uTime.value = simTime.value;
  }
  updateDynamicObjects(simTime.value);
  updateHyperbolaDrape(simTime.value);
  updateWaterSkirts(simTime.value);

  if (chartInstance && isChartVisible() && nowMs - lastChartUpdateMs > 55) {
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
  if (chartInstance && isChartVisible()) {
    chartInstance.resize();
  }
};

// Reactive sync watchers
watch([separationCm, wavelengthCm, phaseDeg], () => {
  syncShaderUniforms();
  rebuildHyperbolaOverlays();
  updateChart();
});

watch([waveSpeedCmS, amplitudeCm, useAttenuation, shadingMode, showCrests], () => {
  syncShaderUniforms();
  updateChart();
});

watch(showAntinodal, (val) => {
  if (antinodalGroup) antinodalGroup.visible = val;
});

watch(showNodal, (val) => {
  if (nodalGroup) nodalGroup.visible = val;
});

watch(showProbe, (val) => {
  if (probeGroup) probeGroup.visible = val;
});

onMounted(async () => {
  isClient.value = true;
  await nextTick();
  pushTimeSample(simTime.value);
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
  window.removeEventListener("pointermove", onPointerMove);
  window.removeEventListener("pointerup", onPointerUp);
  canvasRef.value?.removeEventListener("pointerdown", onPointerDown);
  stopResize();

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  for (const tex of spriteTextures) {
    tex.dispose();
  }
  spriteTextures.length = 0;

  if (scene) {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        obj.geometry.dispose();
        const mat = obj.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat.dispose();
      } else if (obj instanceof THREE.Sprite) {
        obj.material.dispose();
      }
    });
  }
  controls?.dispose();
  renderer?.dispose();
  scene = null;
  camera = null;
  renderer = null;
  controls = null;
  waterMesh = null;
  waterUniforms = null;
  waterSkirts.length = 0;
  antinodalLines.length = 0;
  nodalLines.length = 0;
});
</script>
