<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Thin-Film Lab Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#07101f]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
      ></canvas>

      <!-- SSR Placeholder -->
      <div
        v-if="!isClient"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#07101f] text-slate-200"
      >
        <span class="loading loading-spinner loading-md text-sky-400 mr-2"></span>
        {{ ui.loadingEnv }}
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[248px]"
        >
          <div
            class="font-bold tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm"
            :style="{ color: activeSwatchHex }"
          >
            <Icon name="lucide:layers" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ activeModeTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-slate-200">
            <span>{{ ui.hudHalfWave }}</span>
            <span class="font-bold" :class="phaseShiftBadgeClass">
              {{ phaseInfo.count }}× (π)
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-sky-300">
            <span>R / T</span>
            <span>
              {{ (probeOptical.reflectance * 100).toFixed(1) }}% /
              {{ ((1 - probeOptical.reflectance) * 100).toFixed(1) }}%
            </span>
          </div>
          <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
            <div class="flex justify-between gap-4 text-amber-300">
              <span>n₁ / n₂ / n₃</span>
              <span>{{ n1.toFixed(2) }} / {{ n2.toFixed(2) }} / {{ n3.toFixed(2) }}</span>
            </div>
            <div class="flex justify-between gap-4 text-emerald-300">
              <span>OPD</span>
              <span>
                {{ probeOptical.opdNm.toFixed(0) }} nm ({{ probeOptical.opdOverLambda.toFixed(2) }}λ)
              </span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>{{ ui.hudState }}</span>
              <span :style="{ color: interferenceStatusColor }">{{ interferenceStatusLabel }}</span>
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
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="isPaused ? ui.resume : ui.pause"
            @click="isPaused = !isPaused"
          >
            <Icon :name="isPaused ? 'lucide:play' : 'lucide:pause'" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ isPaused ? ui.resume : ui.pause }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showCrossSection
                ? 'bg-sky-500/85 text-slate-950 border-sky-300'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleCrossSection"
            @click="showCrossSection = !showCrossSection"
          >
            <Icon name="lucide:split-square-horizontal" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden md:inline">{{ ui.crossSectionShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur bg-slate-900/75 text-slate-100 border border-white/15 hover:bg-slate-800"
            :title="ui.resetCamera"
            @click="resetCameraView"
          >
            <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur bg-slate-900/75 text-slate-100 border border-white/15 hover:bg-slate-800"
            :title="ui.helpBtn"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:help-circle" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.helpBtn }}</span>
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar (Phase Shift Summary + Legend) -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <!-- Surface reflection color swatch badge -->
        <div
          class="self-start flex items-center gap-2 rounded-full bg-slate-900/80 border border-white/10 px-3 py-1 text-[10px] sm:text-[11px] text-slate-200 backdrop-blur-sm"
        >
          <span
            class="inline-block w-3.5 h-3.5 rounded-full border border-white/40 shadow-inner"
            :style="{ background: reflectedColorCss }"
          ></span>
          <span>{{ ui.reflectedTintLabel }} · d = {{ thicknessNm.toFixed(0) }} nm</span>
        </div>

        <!-- Compact Legend -->
        <div
          class="self-start sm:self-end sm:ml-auto rounded-lg bg-slate-900/75 border border-white/10 px-2.5 py-1.5 text-[10px] sm:text-[11px] text-slate-200 backdrop-blur-sm flex flex-wrap items-center gap-x-3 gap-y-1"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-0.5 rounded-full bg-amber-300"></span>
            R₁ ({{ phaseInfo.topShift ? "π" : "0" }})
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-0.5 rounded-full bg-cyan-300"></span>
            R₂ ({{ phaseInfo.bottomShift ? "π" : "0" }})
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-0.5 rounded-full bg-rose-400"></span>
            {{ ui.legendPiShift }}
          </span>
        </div>
      </div>

      <!-- Help Modal -->
      <div
        v-if="showHelpModal"
        class="modal modal-open fixed inset-0 z-50"
        @click.self="showHelpModal = false"
      >
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6 bg-base-100 text-base-content shadow-2xl">
          <div class="flex items-center justify-between border-b border-base-300 pb-3 mb-3">
            <h3 class="font-bold text-base sm:text-lg flex items-center gap-2">
              <Icon name="lucide:layers" class="h-5 w-5 text-primary" />
              {{ ui.helpTitle }}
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
            <p class="text-base-content/85">{{ ui.helpIntro }}</p>

            <div class="rounded-lg bg-base-200/80 border border-base-300 p-3 space-y-2">
              <h4 class="font-semibold text-primary flex items-center gap-1.5">
                <Icon name="lucide:sigma" class="h-4 w-4" />
                {{ ui.helpFormulaHeading }}
              </h4>
              <div class="overflow-x-auto py-1">
                <MathLatex
                  :inline="false"
                  formula="2 n_2 d \cos\theta_t = \begin{cases} m\lambda & \text{(0 or 2 } \pi\text{-shifts, bright)} \\ (m + \tfrac{1}{2})\lambda & \text{(1 } \pi\text{-shift, bright)} \end{cases}"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpFormulaDesc }}</p>
              <div class="overflow-x-auto py-1">
                <MathLatex
                  :inline="false"
                  formula="r_{\text{film}} = \frac{r_{12} + r_{23} e^{i\phi}}{1 + r_{12} r_{23} e^{i\phi}}, \quad \phi = \frac{4\pi n_2 d \cos\theta_t}{\lambda}"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpAiryDesc }}</p>
            </div>

            <div class="rounded-lg bg-base-200/60 border border-base-300 p-3 space-y-1.5">
              <h4 class="font-semibold text-secondary flex items-center gap-1.5">
                <Icon name="lucide:sparkles" class="h-4 w-4" />
                {{ ui.helpExamplesHeading }}
              </h4>
              <ul class="list-disc pl-5 text-xs space-y-1 text-base-content/80">
                <li v-for="(item, idx) in ui.helpExamples" :key="idx">{{ item }}</li>
              </ul>
            </div>

            <div class="space-y-1.5">
              <h4 class="font-semibold text-accent flex items-center gap-1.5">
                <Icon name="lucide:mouse-pointer-click" class="h-4 w-4" />
                {{ ui.helpControlsHeading }}
              </h4>
              <ul class="list-disc pl-5 text-xs space-y-1 text-base-content/80">
                <li v-for="(item, idx) in ui.helpControls" :key="idx">{{ item }}</li>
              </ul>
            </div>
          </div>

          <div class="modal-action mt-4">
            <button type="button" class="btn btn-primary btn-sm" @click="showHelpModal = false">
              {{ ui.close }}
            </button>
          </div>
        </div>
      </div>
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
      <!-- Sidebar Title Header (Desktop) -->
      <div class="hidden lg:flex items-center justify-between px-3 py-2.5 bg-base-100 border-b border-base-300">
        <div class="flex items-center gap-2 min-w-0">
          <Icon name="lucide:layers" class="h-4 w-4 text-primary shrink-0" />
          <h1 class="text-sm font-bold truncate">{{ ui.title }}</h1>
        </div>
        <span class="badge badge-xs badge-secondary badge-outline shrink-0">
          {{ phaseInfo.count }}π
        </span>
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
          <div class="collapse-content space-y-3 pt-3 lg:pt-1 text-xs">
            <!-- Geometry Mode -->
            <div>
              <div class="font-semibold mb-1.5">{{ ui.modeLabel }}</div>
              <div class="join grid grid-cols-3 w-full">
                <button
                  type="button"
                  class="join-item btn btn-sm lg:btn-xs"
                  :class="filmMode === 'soap' ? 'btn-primary' : 'btn-outline border-base-300'"
                  @click="setFilmMode('soap')"
                >
                  {{ ui.modeSoap }}
                </button>
                <button
                  type="button"
                  class="join-item btn btn-sm lg:btn-xs"
                  :class="filmMode === 'wedge' ? 'btn-primary' : 'btn-outline border-base-300'"
                  @click="setFilmMode('wedge')"
                >
                  {{ ui.modeWedge }}
                </button>
                <button
                  type="button"
                  class="join-item btn btn-sm lg:btn-xs"
                  :class="filmMode === 'newton' ? 'btn-primary' : 'btn-outline border-base-300'"
                  @click="setFilmMode('newton')"
                >
                  {{ ui.modeNewton }}
                </button>
              </div>
            </div>

            <!-- Classic Presets -->
            <div>
              <div class="font-semibold mb-1.5">{{ ui.presetsLabel }}</div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 btn-outline border-base-300"
                  @click="applyPreset('soap')"
                >
                  {{ ui.presetSoap }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 btn-outline border-secondary/60 text-secondary hover:btn-secondary"
                  @click="applyPreset('ar')"
                >
                  {{ ui.presetAR }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 btn-outline border-warning/60 text-warning hover:btn-warning"
                  @click="applyPreset('oil')"
                >
                  {{ ui.presetOil }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 btn-outline border-info/60 text-info hover:btn-info"
                  @click="applyPreset('newton')"
                >
                  {{ ui.presetNewton }}
                </button>
              </div>
            </div>

            <!-- Light Source Mode -->
            <div class="pt-1 border-t border-base-200 space-y-2">
              <div class="font-semibold">{{ ui.lightSourceLabel }}</div>
              <div class="join grid grid-cols-2 w-full">
                <button
                  type="button"
                  class="join-item btn btn-sm lg:btn-xs"
                  :class="lightMode === 'white' ? 'btn-secondary' : 'btn-outline border-base-300'"
                  @click="lightMode = 'white'"
                >
                  {{ ui.whiteLight }}
                </button>
                <button
                  type="button"
                  class="join-item btn btn-sm lg:btn-xs"
                  :class="lightMode === 'mono' ? 'btn-secondary' : 'btn-outline border-base-300'"
                  @click="lightMode = 'mono'"
                >
                  {{ ui.monoLight }}
                </button>
              </div>

              <!-- Wavelength slider & swatches -->
              <div class="space-y-1.5">
                <div class="flex justify-between items-center font-mono text-[11px]">
                  <span class="font-sans text-base-content/80">
                    {{ lightMode === 'white' ? ui.probeLambdaLabel : ui.wavelengthLabel }}
                  </span>
                  <span class="flex items-center gap-1.5 font-bold" :style="{ color: wavelengthHex }">
                    <span
                      class="inline-block w-2.5 h-2.5 rounded-full border border-white/30"
                      :style="{ background: wavelengthHex }"
                    ></span>
                    {{ wavelengthNm.toFixed(0) }} nm
                  </span>
                </div>
                <input
                  v-model.number="wavelengthNm"
                  type="range"
                  min="380"
                  max="700"
                  step="1"
                  class="range range-xs w-full"
                />
                <div class="flex justify-between gap-1">
                  <button
                    v-for="p in spectralPresets"
                    :key="p.nm"
                    type="button"
                    class="btn btn-xs h-5 min-h-0 flex-1 px-0 font-mono text-[10px]"
                    :class="Math.abs(wavelengthNm - p.nm) < 4 ? 'btn-neutral' : 'btn-ghost border border-base-300'"
                    @click="wavelengthNm = p.nm"
                  >
                    {{ p.nm }}
                  </button>
                </div>
              </div>
            </div>

            <!-- Thickness & Angle Controls -->
            <div class="pt-1 border-t border-base-200 space-y-2.5">
              <div class="space-y-1">
                <div class="flex justify-between font-mono text-[11px]">
                  <span class="font-sans font-semibold">{{ ui.thicknessLabel }}</span>
                  <span class="text-primary font-bold">{{ thicknessNm.toFixed(0) }} nm</span>
                </div>
                <input
                  v-model.number="thicknessNm"
                  type="range"
                  min="0"
                  max="1200"
                  step="5"
                  class="range range-primary range-sm lg:range-xs w-full"
                />
                <div class="flex justify-between text-[10px] text-base-content/60 font-mono">
                  <span>0</span>
                  <button
                    type="button"
                    class="link link-hover text-secondary"
                    @click="thicknessNm = Math.round(quarterWaveNm)"
                  >
                    λ/4n₂ = {{ Math.round(quarterWaveNm) }} nm
                  </button>
                  <span>1200</span>
                </div>
              </div>

              <div v-if="filmMode === 'newton'" class="space-y-1">
                <div class="flex justify-between font-mono text-[11px]">
                  <span class="font-sans font-semibold">{{ ui.lensRadiusLabel }}</span>
                  <span class="text-accent font-bold">{{ lensRadiusM.toFixed(1) }} m</span>
                </div>
                <input
                  v-model.number="lensRadiusM"
                  type="range"
                  min="0.5"
                  max="5.0"
                  step="0.1"
                  class="range range-accent range-sm lg:range-xs w-full"
                />
              </div>

              <div class="space-y-1">
                <div class="flex justify-between font-mono text-[11px]">
                  <span class="font-sans font-semibold">{{ ui.angleLabel }}</span>
                  <span class="text-warning font-bold">
                    {{ incidenceDeg.toFixed(0) }}°
                    <span class="text-[10px] font-normal text-base-content/60">
                      (θₜ = {{ probeOptical.isTIR ? "TIR" : `${probeOptical.thetaTDeg.toFixed(1)}°` }})
                    </span>
                  </span>
                </div>
                <input
                  v-model.number="incidenceDeg"
                  type="range"
                  min="0"
                  max="72"
                  step="1"
                  class="range range-warning range-sm lg:range-xs w-full"
                />
              </div>
            </div>

            <!-- Refractive Indices -->
            <div class="pt-1 border-t border-base-200 space-y-2">
              <div class="flex items-center justify-between">
                <span class="font-semibold">{{ ui.indicesLabel }}</span>
                <span class="badge badge-xs" :class="phaseShiftDaisyBadge">
                  {{ phaseInfo.count }}× π
                </span>
              </div>

              <div class="space-y-1.5 font-mono text-[11px]">
                <div class="flex items-center gap-2">
                  <span class="w-16 font-sans text-base-content/80 shrink-0">{{ ui.n1Label }}</span>
                  <input
                    v-model.number="n1"
                    type="range"
                    min="1.0"
                    max="1.9"
                    step="0.01"
                    class="range range-xs flex-1"
                  />
                  <span class="w-9 text-right">{{ n1.toFixed(2) }}</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="w-16 font-sans font-semibold text-primary shrink-0">{{ ui.n2Label }}</span>
                  <input
                    v-model.number="n2"
                    type="range"
                    min="1.0"
                    max="2.2"
                    step="0.01"
                    class="range range-xs range-primary flex-1"
                  />
                  <span class="w-9 text-right font-bold text-primary">{{ n2.toFixed(2) }}</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="w-16 font-sans text-base-content/80 shrink-0">{{ ui.n3Label }}</span>
                  <input
                    v-model.number="n3"
                    type="range"
                    min="1.0"
                    max="2.0"
                    step="0.01"
                    class="range range-xs flex-1"
                  />
                  <span class="w-9 text-right">{{ n3.toFixed(2) }}</span>
                </div>
              </div>

              <div class="text-[10px] rounded bg-base-200 px-2 py-1 text-base-content/80 flex justify-between">
                <span>n₁→n₂: <strong :class="phaseInfo.topShift ? 'text-rose-500' : 'text-emerald-500'">{{ phaseInfo.topShift ? "π" : "0" }}</strong></span>
                <span>n₂→n₃: <strong :class="phaseInfo.bottomShift ? 'text-rose-500' : 'text-emerald-500'">{{ phaseInfo.bottomShift ? "π" : "0" }}</strong></span>
              </div>
            </div>

            <!-- Visual Toggles -->
            <div class="pt-1 border-t border-base-200 grid grid-cols-2 gap-x-2 gap-y-1.5">
              <label class="label cursor-pointer justify-start gap-2 py-0">
                <input v-model="showCrossSection" type="checkbox" class="checkbox checkbox-xs checkbox-primary" />
                <span class="label-text text-[11px]">{{ ui.showCrossSection }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-0">
                <input v-model="showLabels3D" type="checkbox" class="checkbox checkbox-xs checkbox-secondary" />
                <span class="label-text text-[11px]">{{ ui.showLabels }}</span>
              </label>
            </div>

            <!-- Primary Actions -->
            <div class="pt-1 grid grid-cols-2 gap-1.5">
              <button type="button" class="btn btn-sm lg:btn-xs btn-primary" @click="resetSimulation">
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                {{ ui.resetBtn }}
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs"
                :class="isPaused ? 'btn-warning' : 'btn-outline border-base-300'"
                @click="isPaused = !isPaused"
              >
                <Icon :name="isPaused ? 'lucide:play' : 'lucide:pause'" class="h-3.5 w-3.5" />
                {{ isPaused ? ui.resume : ui.pause }}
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
              <option value="spectrum">{{ ui.chartOptSpectrum }}</option>
              <option value="spatial">{{ filmMode === "newton" ? ui.chartOptRadial : ui.chartOptThickness }}</option>
            </select>

            <div class="h-60 sm:h-64 lg:h-52 w-full relative">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <div class="text-[10px] text-base-content/65 leading-snug">
              {{ chartHintText }}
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
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1 text-xs">
            <div class="grid grid-cols-2 gap-1.5 font-mono">
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] font-sans text-base-content/60">{{ ui.dataReflectance }}</div>
                <div class="text-sm font-bold text-primary">
                  {{ (probeOptical.reflectance * 100).toFixed(2) }}%
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] font-sans text-base-content/60">{{ ui.dataTransmittance }}</div>
                <div class="text-sm font-bold text-secondary">
                  {{ ((1 - probeOptical.reflectance) * 100).toFixed(2) }}%
                </div>
              </div>
            </div>

            <div class="space-y-1 font-mono text-[11px] bg-base-200/60 rounded-lg p-2 border border-base-200">
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.dataOpd }}</span>
                <span>{{ probeOptical.opdNm.toFixed(1) }} nm</span>
              </div>
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.dataPhase }}</span>
                <span>{{ (probeOptical.totalPhaseRad / Math.PI).toFixed(2) }}π rad</span>
              </div>
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.dataHalfWave }}</span>
                <span>{{ phaseInfo.count }} ({{ phaseInfo.topShift ? "π" : "0" }} / {{ phaseInfo.bottomShift ? "π" : "0" }})</span>
              </div>
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.dataThetaT }}</span>
                <span>{{ probeOptical.isTIR ? "TIR" : `${probeOptical.thetaTDeg.toFixed(1)}°` }}</span>
              </div>
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.dataQuarterWave }}</span>
                <span>{{ quarterWaveNm.toFixed(1) }} nm</span>
              </div>
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.dataOptimalN2 }}</span>
                <span>{{ Math.sqrt(n1 * n3).toFixed(3) }}</span>
              </div>
            </div>

            <div class="flex items-center justify-between text-[10px] text-base-content/60 font-mono">
              <span>{{ ui.dataStatus }}: {{ interferenceStatusLabel }}</span>
              <span>{{ ui.loggedCount }}: {{ simLogs.length }}</span>
            </div>

            <div class="grid grid-cols-2 gap-1.5">
              <button type="button" class="btn btn-sm lg:btn-xs btn-outline btn-accent" @click="recordSnapshot">
                <Icon name="lucide:bookmark-plus" class="h-3.5 w-3.5" />
                {{ ui.recordBtn }}
              </button>
              <button type="button" class="btn btn-sm lg:btn-xs btn-outline btn-neutral" @click="clearLogs">
                <Icon name="lucide:trash-2" class="h-3.5 w-3.5" />
                {{ ui.clearBtn }}
              </button>
            </div>
            <button
              type="button"
              class="btn btn-sm lg:btn-xs btn-accent w-full"
              :disabled="simLogs.length === 0"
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
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import Chart from "chart.js/auto";

type MobilePanelTab = "control" | "chart" | "data";
type FilmMode = "soap" | "wedge" | "newton";
type LightMode = "white" | "mono";
type ChartMode = "spectrum" | "spatial";
type PresetId = "soap" | "ar" | "oil" | "newton";

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface ThinFilmEval {
  reflectance: number;
  opdNm: number;
  opdOverLambda: number;
  totalPhaseRad: number;
  thetaTDeg: number;
  isTIR: boolean;
}

interface LogEntry {
  timeS: number;
  mode: FilmMode;
  lightMode: LightMode;
  wavelengthNm: number;
  thicknessNm: number;
  incidenceDeg: number;
  n1: number;
  n2: number;
  n3: number;
  halfWaveShifts: number;
  opdNm: number;
  reflectance: number;
  thetaTDeg: number;
}

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

// Responsive Layout Constants
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const isClient = ref(false);
const showHelpModal = ref(false);

// Spectral samples for exact white-light Airy RGB integration (nm)
const WHITE_SAMPLES: Array<{ nm: number; rgb: RGB }> = [];
for (let nm = 400; nm <= 690; nm += 12) {
  WHITE_SAMPLES.push({ nm, rgb: wavelengthToRGB(nm) });
}
const WHITE_NORM: RGB = (() => {
  let r = 0;
  let g = 0;
  let b = 0;
  for (const s of WHITE_SAMPLES) {
    r += s.rgb.r;
    g += s.rgb.g;
    b += s.rgb.b;
  }
  return { r: Math.max(1e-4, r), g: Math.max(1e-4, g), b: Math.max(1e-4, b) };
})();

const spectralPresets = [
  { nm: 405 },
  { nm: 473 },
  { nm: 532 },
  { nm: 589 },
  { nm: 633 },
];

// Reactive Simulation State
const filmMode = ref<FilmMode>("soap");
const lightMode = ref<LightMode>("white");
const wavelengthNm = ref(550);
const thicknessNm = ref(240);
const incidenceDeg = ref(18);
const lensRadiusM = ref(1.5);
const n1 = ref(1.0);
const n2 = ref(1.33);
const n3 = ref(1.0);

const showCrossSection = ref(true);
const showLabels3D = ref(true);
const isPaused = ref(false);

const selectedChartMode = ref<ChartMode>("spectrum");
const simLogs = ref<LogEntry[]>([]);

// DOM & Three.js refs
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let chartInstance: Chart | null = null;
let animFrameId: number | null = null;
let simTime = 0;
let lastFrameTime = 0;
let isResizingSidebar = false;

const filmApparatusGroup = new THREE.Group();
const crossSectionGroup = new THREE.Group();
const crossWavesGroup = new THREE.Group();

// Dynamic cross-section wave geometry handles
let waveEntries: Array<{
  line: THREE.Line;
  pts: THREE.Vector3[];
  dir: THREE.Vector3;
  perp: THREE.Vector3;
  phaseOffsetRad: number;
  amp: number;
  wavelengthVis: number;
  color: number;
  reversePhase?: boolean;
}> = [];

let filmCanvas: HTMLCanvasElement | null = null;
let filmCtx: CanvasRenderingContext2D | null = null;
let filmTexture: THREE.CanvasTexture | null = null;
let textureUpdateTimer = 0;

// --- Physics: Color & Airy Fresnel Reflectance ---
function wavelengthToRGB(nm: number): RGB {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm >= 380 && nm < 440) {
    r = -(nm - 440) / (440 - 380);
    b = 1.0;
  } else if (nm >= 440 && nm < 490) {
    g = (nm - 440) / (490 - 440);
    b = 1.0;
  } else if (nm >= 490 && nm < 510) {
    g = 1.0;
    b = -(nm - 510) / (510 - 490);
  } else if (nm >= 510 && nm < 580) {
    r = (nm - 510) / (580 - 510);
    g = 1.0;
  } else if (nm >= 580 && nm < 645) {
    r = 1.0;
    g = -(nm - 645) / (645 - 580);
  } else if (nm >= 645 && nm <= 780) {
    r = 1.0;
  }

  let factor = 1.0;
  if (nm >= 380 && nm < 420) factor = 0.3 + (0.7 * (nm - 380)) / (420 - 380);
  else if (nm >= 700 && nm <= 780) factor = 0.3 + (0.7 * (780 - nm)) / (780 - 700);
  else if (nm < 380 || nm > 780) factor = 0;

  return {
    r: Math.max(0, Math.min(1, r * factor)),
    g: Math.max(0, Math.min(1, g * factor)),
    b: Math.max(0, Math.min(1, b * factor)),
  };
}

function rgbToHex(rgb: RGB): string {
  const toH = (v: number) =>
    Math.round(Math.max(0, Math.min(1, v)) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toH(rgb.r)}${toH(rgb.g)}${toH(rgb.b)}`;
}

/** Exact single-film Airy/Fresnel reflectance for unpolarized light */
function evaluateThinFilm(
  dNm: number,
  lambdaNm: number,
  thetaIDeg: number,
  na: number,
  nb: number,
  nc: number,
): ThinFilmEval {
  const thetaI = (thetaIDeg * Math.PI) / 180;
  const sinI = Math.sin(thetaI);
  const cosI = Math.cos(thetaI);

  const sinT = (na / nb) * sinI;
  if (sinT >= 1.0) {
    return {
      reflectance: 1.0,
      opdNm: 0,
      opdOverLambda: 0,
      totalPhaseRad: Math.PI,
      thetaTDeg: 90,
      isTIR: true,
    };
  }
  const cosT = Math.sqrt(Math.max(0, 1 - sinT * sinT));

  const sin3 = (na / nc) * sinI;
  const cos3 = sin3 >= 1 ? 0 : Math.sqrt(Math.max(0, 1 - sin3 * sin3));

  const opdNm = 2 * nb * dNm * cosT;
  const phi = (2 * Math.PI * opdNm) / Math.max(1, lambdaNm);

  const topShift = nb > na ? 1 : 0;
  const botShift = nc > nb ? 1 : 0;
  const netShiftRad = Math.abs(topShift - botShift) * Math.PI;
  const totalPhaseRad = phi + netShiftRad;

  // s-polarized Fresnel coefficients
  const r12s = (na * cosI - nb * cosT) / (na * cosI + nb * cosT);
  const r23s =
    sin3 >= 1
      ? 1
      : (nb * cosT - nc * cos3) / (nb * cosT + nc * cos3);

  // p-polarized Fresnel coefficients
  const r12p = (nb * cosI - na * cosT) / (nb * cosI + na * cosT);
  const r23p =
    sin3 >= 1
      ? 1
      : (nc * cosT - nb * cos3) / (nc * cosT + nb * cos3);

  const cosPhi = Math.cos(phi);
  const airyR = (a: number, b: number) => {
    const num = a * a + b * b + 2 * a * b * cosPhi;
    const den = 1 + a * a * b * b + 2 * a * b * cosPhi;
    return den > 1e-12 ? Math.min(1, Math.max(0, num / den)) : 1;
  };

  const R = sin3 >= 1 ? 1 : 0.5 * (airyR(r12s, r23s) + airyR(r12p, r23p));

  return {
    reflectance: R,
    opdNm,
    opdOverLambda: opdNm / Math.max(1, lambdaNm),
    totalPhaseRad,
    thetaTDeg: (Math.asin(sinT) * 180) / Math.PI,
    isTIR: false,
  };
}

/** Boost contrast visually for low-reflectance dielectric films (e.g. soap / AR ~4%) */
function computeDisplayRGBAtThickness(
  dNm: number,
  thetaIDeg: number,
  na: number,
  nb: number,
  nc: number,
  gainBoost = 1.0,
): RGB {
  if (lightMode.value === "mono") {
    const ev = evaluateThinFilm(dNm, wavelengthNm.value, thetaIDeg, na, nb, nc);
    const base = wavelengthToRGB(wavelengthNm.value);
    const v = Math.min(1, Math.pow(ev.reflectance * 5.2 * gainBoost, 0.78));
    return { r: base.r * v, g: base.g * v, b: base.b * v };
  }

  let r = 0;
  let g = 0;
  let b = 0;
  for (const s of WHITE_SAMPLES) {
    const ev = evaluateThinFilm(dNm, s.nm, thetaIDeg, na, nb, nc);
    r += ev.reflectance * s.rgb.r;
    g += ev.reflectance * s.rgb.g;
    b += ev.reflectance * s.rgb.b;
  }
  r /= WHITE_NORM.r;
  g /= WHITE_NORM.g;
  b /= WHITE_NORM.b;

  // Perceptual gamma lift so thin soap/AR interference hues shine vividly
  const lift = (v: number) => Math.min(1, Math.pow(Math.max(0, v * 6.8 * gainBoost), 0.72));
  return { r: lift(r), g: lift(g), b: lift(b) };
}

// Computed Physics & UI State
const phaseInfo = computed(() => {
  const topShift = n2.value > n1.value ? 1 : 0;
  const bottomShift = n3.value > n2.value ? 1 : 0;
  return {
    topShift,
    bottomShift,
    count: topShift + bottomShift,
  };
});

const phaseShiftBadgeClass = computed(() => {
  if (phaseInfo.value.count === 1) return "text-rose-400";
  if (phaseInfo.value.count === 2) return "text-amber-300";
  return "text-emerald-300";
});

const phaseShiftDaisyBadge = computed(() => {
  if (phaseInfo.value.count === 1) return "badge-error";
  if (phaseInfo.value.count === 2) return "badge-warning";
  return "badge-success";
});

const probeOptical = computed<ThinFilmEval>(() =>
  evaluateThinFilm(
    thicknessNm.value,
    wavelengthNm.value,
    incidenceDeg.value,
    n1.value,
    n2.value,
    n3.value,
  ),
);

const quarterWaveNm = computed(() => wavelengthNm.value / (4 * Math.max(0.1, n2.value)));

const wavelengthHex = computed(() => rgbToHex(wavelengthToRGB(wavelengthNm.value)));
const activeSwatchHex = computed(() =>
  lightMode.value === "white" ? "#e2e8f0" : wavelengthHex.value,
);

const reflectedColorCss = computed(() => {
  const rgb = computeDisplayRGBAtThickness(
    thicknessNm.value,
    incidenceDeg.value,
    n1.value,
    n2.value,
    n3.value,
    1.1,
  );
  return rgbToHex(rgb);
});

const interferenceStatusLabel = computed(() => {
  if (probeOptical.value.isTIR) return isZh.value ? "全反射" : "TIR";
  const c = Math.cos(probeOptical.value.totalPhaseRad);
  if (c > 0.55) return isZh.value ? "建設性（亮紋）" : "Constructive (Bright)";
  if (c < -0.55) return isZh.value ? "破壞性（暗紋）" : "Destructive (Dark)";
  return isZh.value ? "部分干涉" : "Partial";
});

const interferenceStatusColor = computed(() => {
  const c = Math.cos(probeOptical.value.totalPhaseRad);
  if (c > 0.55) return "#34d399";
  if (c < -0.55) return "#fb7185";
  return "#fbbf24";
});

const activeModeTitle = computed(() => {
  if (filmMode.value === "soap") return isZh.value ? "垂直肥皂膜" : "Vertical Soap Film";
  if (filmMode.value === "wedge") return isZh.value ? "空氣劈尖" : "Air Wedge";
  return isZh.value ? "牛頓環干涉" : "Newton's Rings";
});

const chartHintText = computed(() => {
  if (selectedChartMode.value === "spectrum") {
    return isZh.value
      ? "顯示當前厚度 d 與折射率組合下的艾里光譜反射率 R(λ)。在 λ/4 抗反射鍍膜預設中可見 550 nm 處明顯凹谷！"
      : "Exact Airy spectral reflectance R(λ) at current thickness d. Try the AR Coating preset to see the 550 nm reflection dip!";
  }
  if (filmMode.value === "newton") {
    return isZh.value
      ? "隨徑向距離 r 增加，空氣隙 d(r) ≈ r²/2R 增加使條紋越來越密集。"
      : "Radial profile R(r) showing ring spacing compressing outward as d(r) ≈ r²/(2R).";
  }
  return isZh.value
    ? "隨薄膜厚度 d 增加呈週期性震盪，並自動反映 0/1/2 次半波損失的暗／亮起點。"
    : "Reflectance R(d) oscillating periodically with thickness and phase shift parity.";
});

// Bilingual UI Dictionary
const ui = computed(() =>
  isZh.value
    ? {
        title: "薄膜干涉（肥皂膜與牛頓環）",
        loadingEnv: "正在初始化 3D 薄膜光學實驗台…",
        dragResizeTitle: "拖曳調整側欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        pause: "暫停",
        resume: "繼續",
        resetBtn: "重置",
        resetCamera: "重置視角",
        helpBtn: "說明",
        close: "關閉",
        toggleCrossSection: "切換薄膜剖面放大圖",
        crossSectionShort: "剖面圖",
        hudHalfWave: "半波損失次數",
        hudState: "干涉狀態",
        reflectedTintLabel: "反射干涉色",
        legendPiShift: "π 相位反轉",
        modeLabel: "干涉幾何模式",
        modeSoap: "垂直肥皂膜",
        modeWedge: "空氣劈尖",
        modeNewton: "牛頓環",
        presetsLabel: "經典預設",
        presetSoap: "肥皂膜 (白光)",
        presetAR: "抗反射鍍膜 λ/4",
        presetOil: "水面油膜",
        presetNewton: "牛頓環 (589 nm)",
        lightSourceLabel: "光源模式",
        whiteLight: "白光（虹彩）",
        monoLight: "單色光",
        wavelengthLabel: "單色光波長 λ",
        probeLambdaLabel: "量測波長 λ",
        thicknessLabel: "探測厚度 d",
        lensRadiusLabel: "透鏡曲率半徑 R",
        angleLabel: "入射角 θᵢ",
        indicesLabel: "介質折射率 (n₁ / n₂ / n₃)",
        n1Label: "n₁ 上介質",
        n2Label: "n₂ 薄膜",
        n3Label: "n₃ 基底",
        showCrossSection: "剖面波前圖",
        showLabels: "3D 標籤",
        chartOptSpectrum: "光譜反射率 R(λ)",
        chartOptThickness: "厚度反射率 R(d)",
        chartOptRadial: "牛頓環徑向分佈 R(r)",
        exportChartCsv: "匯出圖表數據 (CSV)",
        dataReflectance: "反射率 R",
        dataTransmittance: "穿透率 T",
        dataOpd: "光程差 OPD",
        dataPhase: "總相位差 δ",
        dataHalfWave: "半波損失",
        dataThetaT: "折射角 θₜ",
        dataQuarterWave: "λ/4 膜厚",
        dataOptimalN2: "理想鍍膜 n₂*",
        dataStatus: "狀態",
        loggedCount: "已記錄",
        recordBtn: "記錄快照",
        clearBtn: "清除",
        exportLogsCsv: "匯出模擬數據 (CSV)",
        helpTitle: "薄膜干涉（肥皂膜與牛頓環）",
        helpIntro:
          "光線照射在厚度與波長同數量級的薄膜上時，上表面反射光 R₁ 與下表面反射光 R₂ 會發生干涉。除了光程差 2n₂d cosθₜ 外，光由疏介質（低 n）射入密介質（高 n）反射時會產生 π（半波）的相位反轉。",
        helpFormulaHeading: "核心干涉與艾里公式",
        helpFormulaDesc:
          "只有當兩次反射的半波損失次數差為奇數（一次 π 反轉）時，破壞性與建設性條件會互換，例如肥皂膜頂端極薄處呈現黑色。",
        helpAiryDesc:
          "本模擬採用完整的非偏振菲涅爾係數與艾里多重反射公式計算光譜反射率 R(λ)，再積分轉成真實虹彩顏色。",
        helpExamplesHeading: "日常與經典案例",
        helpExamples: [
          "垂直肥皂膜（n = 1.00 / 1.33 / 1.00）：僅上表面有一次 π 反轉，頂端重力排空變薄時呈現黑色「牛頓黑膜」。",
          "相機抗反射鍍膜（MgF₂，n = 1.00 / 1.38 / 1.52，d ≈ 100 nm）：兩表面各一次 π 反轉，550 nm 綠光破壞性干涉，反射呈淡紫紅色。",
          "牛頓環（平凸透鏡置於玻璃平板上）：中央接觸點空氣隙 d = 0 且底部發生一次 π 反轉，故中心呈暗斑，環間距往外遞減。",
        ],
        helpControlsHeading: "操作提示",
        helpControls: [
          "切換肥皂膜、空氣劈尖與牛頓環三種 3D 幾何模型。",
          "調整折射率 n₁、n₂、n₃ 時，系統會自動判斷上下界面是否產生 π 相位翻轉並在剖面圖上標示。",
          "一鍵套用「抗反射鍍膜 λ/4」，在圖表面板觀察 550 nm 處反射率明顯下降。",
        ],
      }
    : {
        title: "Thin-Film Interference",
        loadingEnv: "Initializing 3D thin-film lab…",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        pause: "Pause",
        resume: "Resume",
        resetBtn: "Reset",
        resetCamera: "Reset view",
        helpBtn: "Help",
        close: "Close",
        toggleCrossSection: "Toggle magnified cross-section",
        crossSectionShort: "Cross-Section",
        hudHalfWave: "π Phase Shifts",
        hudState: "Interference",
        reflectedTintLabel: "Reflected Hue",
        legendPiShift: "π Phase Flip",
        modeLabel: "Geometry Mode",
        modeSoap: "Soap Film",
        modeWedge: "Air Wedge",
        modeNewton: "Newton's Rings",
        presetsLabel: "Classic Presets",
        presetSoap: "Soap Film (White)",
        presetAR: "AR Coating λ/4",
        presetOil: "Oil on Water",
        presetNewton: "Newton's Rings",
        lightSourceLabel: "Light Source",
        whiteLight: "White (Iridescent)",
        monoLight: "Monochromatic",
        wavelengthLabel: "Wavelength λ",
        probeLambdaLabel: "Probe λ",
        thicknessLabel: "Probed Thickness d",
        lensRadiusLabel: "Lens Radius R",
        angleLabel: "Incidence Angle θᵢ",
        indicesLabel: "Refractive Indices (n₁ / n₂ / n₃)",
        n1Label: "n₁ Top",
        n2Label: "n₂ Film",
        n3Label: "n₃ Substrate",
        showCrossSection: "Cross-Section",
        showLabels: "3D Labels",
        chartOptSpectrum: "Spectral Reflectance R(λ)",
        chartOptThickness: "Reflectance vs Thickness R(d)",
        chartOptRadial: "Radial Profile R(r)",
        exportChartCsv: "Export Chart Data (CSV)",
        dataReflectance: "Reflectance R",
        dataTransmittance: "Transmittance T",
        dataOpd: "Optical Path Diff.",
        dataPhase: "Total Phase δ",
        dataHalfWave: "π Shifts",
        dataThetaT: "Refracted θₜ",
        dataQuarterWave: "λ/4 Thickness",
        dataOptimalN2: "Ideal AR n₂*",
        dataStatus: "State",
        loggedCount: "Logged",
        recordBtn: "Snapshot",
        clearBtn: "Clear",
        exportLogsCsv: "Export Simulation CSV",
        helpTitle: "Thin-Film Interference (Soap Film & Newton's Rings)",
        helpIntro:
          "When light hits a film whose thickness is comparable to visible wavelengths, reflections from the top surface (R₁) and bottom surface (R₂) interfere. Beyond the optical path difference 2n₂d cosθₜ, reflection from a lower-n to higher-n medium introduces a π (half-wave) phase inversion.",
        helpFormulaHeading: "Interference & Exact Airy Formula",
        helpFormulaDesc:
          "When the two reflections experience an odd number of π inversions (one half-wave shift), bright and dark conditions swap—causing the ultra-thin top of a soap film to turn black.",
        helpAiryDesc:
          "This simulation computes unpolarized Fresnel reflection coefficients and the full Airy multiple-reflection formula R(λ), then integrates across the visible spectrum for authentic iridescence.",
        helpExamplesHeading: "Classic Phenomena",
        helpExamples: [
          "Vertical soap film (1.00 / 1.33 / 1.00): 1 π-shift at top makes the draining top edge appear black.",
          "Camera AR coating (MgF₂, 1.00 / 1.38 / 1.52, d ≈ 100 nm): 2 π-shifts cancel green 550 nm light, leaving a faint purple sheen.",
          "Newton's rings (plano-convex lens on flat glass): air gap d = 0 with 1 π-shift at the bottom plate produces a dark central spot and outward-compressing rings.",
        ],
        helpControlsHeading: "Controls & Tips",
        helpControls: [
          "Switch between Vertical Soap Film, Air Wedge, and Newton's Rings 3D models.",
          "Adjust n₁, n₂, n₃ to watch top/bottom π phase shift badges update automatically.",
          "Click the AR Coating λ/4 preset to inspect the dramatic 550 nm valley in the Spectral Reflectance chart.",
        ],
      },
);

// --- Actions & Presets ---
function setFilmMode(mode: FilmMode) {
  filmMode.value = mode;
  rebuildApparatus();
  updateChart();
}

function applyPreset(preset: PresetId) {
  if (preset === "soap") {
    filmMode.value = "soap";
    lightMode.value = "white";
    n1.value = 1.0;
    n2.value = 1.33;
    n3.value = 1.0;
    thicknessNm.value = 240;
    incidenceDeg.value = 18;
    wavelengthNm.value = 550;
  } else if (preset === "ar") {
    filmMode.value = "wedge";
    lightMode.value = "white";
    n1.value = 1.0;
    n2.value = 1.38;
    n3.value = 1.52;
    wavelengthNm.value = 550;
    thicknessNm.value = Math.round(550 / (4 * 1.38)); // 100 nm
    incidenceDeg.value = 10;
    selectedChartMode.value = "spectrum";
  } else if (preset === "oil") {
    filmMode.value = "soap";
    lightMode.value = "white";
    n1.value = 1.0;
    n2.value = 1.48;
    n3.value = 1.33;
    thicknessNm.value = 320;
    incidenceDeg.value = 22;
    wavelengthNm.value = 550;
  } else if (preset === "newton") {
    filmMode.value = "newton";
    lightMode.value = "mono";
    n1.value = 1.52;
    n2.value = 1.0;
    n3.value = 1.52;
    wavelengthNm.value = 589;
    lensRadiusM.value = 1.5;
    thicknessNm.value = 295;
    incidenceDeg.value = 0;
    selectedChartMode.value = "spatial";
  }
  rebuildApparatus();
  rebuildCrossSection();
  updateChart();
}

function resetSimulation() {
  simTime = 0;
  isPaused.value = false;
  showCrossSection.value = true;
  showLabels3D.value = true;
  clearLogs();
  applyPreset("soap");
  resetCameraView();
}

// --- Data Logging & CSV ---
function recordSnapshot() {
  const ev = probeOptical.value;
  simLogs.value.push({
    timeS: Number(simTime.toFixed(2)),
    mode: filmMode.value,
    lightMode: lightMode.value,
    wavelengthNm: wavelengthNm.value,
    thicknessNm: thicknessNm.value,
    incidenceDeg: incidenceDeg.value,
    n1: n1.value,
    n2: n2.value,
    n3: n3.value,
    halfWaveShifts: phaseInfo.value.count,
    opdNm: Number(ev.opdNm.toFixed(2)),
    reflectance: Number(ev.reflectance.toFixed(5)),
    thetaTDeg: Number(ev.thetaTDeg.toFixed(2)),
  });
}

function clearLogs() {
  simLogs.value = [];
}

function downloadCsv(filename: string, rows: string[]) {
  const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function exportLogsToCSV() {
  if (simLogs.value.length === 0) return;
  const header =
    "time_s,mode,light_mode,wavelength_nm,thickness_nm,incidence_deg,n1,n2,n3,half_wave_shifts,opd_nm,reflectance,theta_t_deg";
  const rows = simLogs.value.map(
    (e) =>
      `${e.timeS},${e.mode},${e.lightMode},${e.wavelengthNm},${e.thicknessNm},${e.incidenceDeg},${e.n1},${e.n2},${e.n3},${e.halfWaveShifts},${e.opdNm},${e.reflectance},${e.thetaTDeg}`,
  );
  downloadCsv("thin-film-interference-logs.csv", [header, ...rows]);
}

function exportChartToCSV() {
  if (selectedChartMode.value === "spectrum") {
    const rows = ["wavelength_nm,reflectance_pct"];
    for (let nm = 380; nm <= 700; nm += 4) {
      const ev = evaluateThinFilm(thicknessNm.value, nm, incidenceDeg.value, n1.value, n2.value, n3.value);
      rows.push(`${nm},${(ev.reflectance * 100).toFixed(3)}`);
    }
    downloadCsv("thin-film-spectrum.csv", rows);
    return;
  }
  if (filmMode.value === "newton") {
    const rows = ["radius_mm,gap_nm,reflectance_pct"];
    for (let rMm = 0; rMm <= 2.5; rMm += 0.025) {
      const rM = rMm / 1000;
      const dNm = ((rM * rM) / (2 * lensRadiusM.value)) * 1e9;
      const ev = evaluateThinFilm(dNm, wavelengthNm.value, incidenceDeg.value, n1.value, n2.value, n3.value);
      rows.push(`${rMm.toFixed(3)},${dNm.toFixed(2)},${(ev.reflectance * 100).toFixed(3)}`);
    }
    downloadCsv("newtons-rings-profile.csv", rows);
    return;
  }
  const rows = ["thickness_nm,reflectance_pct"];
  for (let d = 0; d <= 1200; d += 10) {
    const ev = evaluateThinFilm(d, wavelengthNm.value, incidenceDeg.value, n1.value, n2.value, n3.value);
    rows.push(`${d},${(ev.reflectance * 100).toFixed(3)}`);
  }
  downloadCsv("thin-film-thickness-profile.csv", rows);
}

// --- Chart.js Setup ---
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
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 10, font: { size: 10 } },
        },
      },
      scales: {
        x: { type: "linear", ticks: { font: { size: 10 } } },
        y: { min: 0, ticks: { font: { size: 10 } } },
      },
    },
  });
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;
  const isDark = document.documentElement.getAttribute("data-theme")?.includes("dark") ?? false;
  const gridColor = isDark ? "rgba(148,163,184,0.16)" : "rgba(100,116,139,0.18)";
  const tickColor = isDark ? "#cbd5e1" : "#334155";

  if (selectedChartMode.value === "spectrum") {
    const pts: Array<{ x: number; y: number }> = [];
    const pointColors: string[] = [];
    let maxR = 10;
    for (let nm = 380; nm <= 700; nm += 4) {
      const rPct =
        evaluateThinFilm(thicknessNm.value, nm, incidenceDeg.value, n1.value, n2.value, n3.value)
          .reflectance * 100;
      pts.push({ x: nm, y: rPct });
      pointColors.push(rgbToHex(wavelengthToRGB(nm)));
      if (rPct > maxR) maxR = rPct;
    }

    const curR = probeOptical.value.reflectance * 100;
    const yMax = Math.min(105, Math.ceil(Math.max(12, maxR * 1.18) / 5) * 5);

    chartInstance.data = {
      datasets: [
        {
          label: isZh.value ? "光譜反射率 R(λ) (%)" : "Reflectance R(λ) (%)",
          data: pts,
          borderColor: "#38bdf8",
          backgroundColor: "rgba(56,189,248,0.12)",
          borderWidth: 2,
          pointRadius: 2.2,
          pointBackgroundColor: pointColors,
          pointBorderWidth: 0,
          fill: true,
          tension: 0.25,
        },
        {
          label: isZh.value ? "量測 λ" : "Probe λ",
          data: [{ x: wavelengthNm.value, y: curR }],
          backgroundColor: wavelengthHex.value,
          borderColor: "#ffffff",
          borderWidth: 2,
          pointRadius: 6,
          showLine: false,
        },
      ],
    };
    chartInstance.options.scales = {
      x: {
        type: "linear",
        min: 380,
        max: 700,
        title: {
          display: true,
          text: isZh.value ? "波長 λ (nm)" : "Wavelength λ (nm)",
          color: tickColor,
          font: { size: 11 },
        },
        ticks: { stepSize: 80, color: tickColor, font: { size: 10 } },
        grid: { color: gridColor },
      },
      y: {
        min: 0,
        max: yMax,
        title: { display: true, text: "R (%)", color: tickColor, font: { size: 11 } },
        ticks: { color: tickColor, font: { size: 10 } },
        grid: { color: gridColor },
      },
    };
    if (chartInstance.options.plugins?.legend?.labels) {
      chartInstance.options.plugins.legend.labels.color = tickColor;
    }
    chartInstance.update();
    return;
  }

  // Spatial / thickness mode
  const isNewton = filmMode.value === "newton";
  const pts: Array<{ x: number; y: number }> = [];
  let maxR = 10;

  if (isNewton) {
    for (let rMm = 0; rMm <= 2.4; rMm += 0.02) {
      const rM = rMm / 1000;
      const dNm = ((rM * rM) / (2 * lensRadiusM.value)) * 1e9;
      const rPct =
        evaluateThinFilm(dNm, wavelengthNm.value, incidenceDeg.value, n1.value, n2.value, n3.value)
          .reflectance * 100;
      pts.push({ x: rMm, y: rPct });
      if (rPct > maxR) maxR = rPct;
    }
  } else {
    for (let d = 0; d <= 1200; d += 8) {
      const rPct =
        evaluateThinFilm(d, wavelengthNm.value, incidenceDeg.value, n1.value, n2.value, n3.value)
          .reflectance * 100;
      pts.push({ x: d, y: rPct });
      if (rPct > maxR) maxR = rPct;
    }
  }

  const probeX = isNewton
    ? Math.sqrt(Math.max(0, 2 * lensRadiusM.value * thicknessNm.value * 1e-9)) * 1000
    : thicknessNm.value;
  const yMax = Math.min(105, Math.ceil(Math.max(12, maxR * 1.18) / 5) * 5);

  const datasets: Array<Record<string, unknown>> = [
    {
      label: isNewton
        ? isZh.value
          ? "徑向反射率 R(r)"
          : "Radial R(r)"
        : isZh.value
          ? "反射率 R(d)"
          : "Reflectance R(d)",
      data: pts,
      borderColor: wavelengthHex.value,
      backgroundColor: `${wavelengthHex.value}25`,
      borderWidth: 2,
      pointRadius: 0,
      fill: true,
      tension: 0.2,
    },
  ];
  if (!isNewton || probeX <= 2.4) {
    datasets.push({
      label: isZh.value ? "當前探測點" : "Probe",
      data: [{ x: probeX, y: probeOptical.value.reflectance * 100 }],
      backgroundColor: "#f43f5e",
      borderColor: "#ffffff",
      borderWidth: 2,
      pointRadius: 5.5,
      showLine: false,
    });
  }

  chartInstance.data = { datasets: datasets as never };
  chartInstance.options.scales = {
    x: {
      type: "linear",
      min: 0,
      max: isNewton ? 2.4 : 1200,
      title: {
        display: true,
        text: isNewton
          ? isZh.value
            ? "半徑 r (mm)"
            : "Radius r (mm)"
          : isZh.value
            ? "膜厚 d (nm)"
            : "Thickness d (nm)",
        color: tickColor,
        font: { size: 11 },
      },
      ticks: { color: tickColor, font: { size: 10 } },
      grid: { color: gridColor },
    },
    y: {
      min: 0,
      max: yMax,
      title: { display: true, text: "R (%)", color: tickColor, font: { size: 11 } },
      ticks: { color: tickColor, font: { size: 10 } },
      grid: { color: gridColor },
    },
  };
  if (chartInstance.options.plugins?.legend?.labels) {
    chartInstance.options.plugins.legend.labels.color = tickColor;
  }
  chartInstance.update();
}

// --- Three.js Helpers ---
function clearGroup(group: THREE.Group, disposeMaps = true) {
  while (group.children.length > 0) {
    const child = group.children[0]!;
    group.remove(child);
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.LineSegments) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m) continue;
          if (disposeMaps && "map" in m && m.map && m.map !== filmTexture) {
            (m.map as THREE.Texture).dispose();
          }
          m.dispose();
        }
      } else if (obj instanceof THREE.Sprite) {
        if (disposeMaps && obj.material.map) obj.material.map.dispose();
        obj.material.dispose();
      }
    });
  }
}

function makeSpriteLabel(text: string, colorHex: string, scaleX = 1.55): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 280;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "rgba(15,23,42,0.88)";
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 4;
  const r = 16;
  ctx.beginPath();
  ctx.moveTo(6 + r, 6);
  ctx.lineTo(274 - r, 6);
  ctx.quadraticCurveTo(274, 6, 274, 6 + r);
  ctx.lineTo(274, 58 - r);
  ctx.quadraticCurveTo(274, 58, 274 - r, 58);
  ctx.lineTo(6 + r, 58);
  ctx.quadraticCurveTo(6, 58, 6, 58 - r);
  ctx.lineTo(6, 6 + r);
  ctx.quadraticCurveTo(6, 6, 6 + r, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 28px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 140, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }),
  );
  sprite.scale.set(scaleX, scaleX * (64 / 280), 1);
  sprite.renderOrder = 25;
  return sprite;
}

// --- Paint Live Iridescent Interference Texture ---
function updateFilmTexture() {
  if (!filmCanvas || !filmCtx || !filmTexture) return;
  const W = filmCanvas.width;
  const H = filmCanvas.height;
  const img = filmCtx.createImageData(W, H);
  const data = img.data;

  const na = n1.value;
  const nb = n2.value;
  const nc = n3.value;
  const th = incidenceDeg.value;

  if (filmMode.value === "soap") {
    // Vertical gravity-drained soap film: very thin (0 nm) at top → 1150 nm at bottom
    for (let y = 0; y < H; y++) {
      const frac = y / (H - 1);
      // Slight convex draining profile (very thin near top black-film zone)
      const dNm = Math.pow(frac, 1.38) * 1150;
      const rgb = computeDisplayRGBAtThickness(dNm, th, na, nb, nc, 1.08);
      const r255 = Math.round(rgb.r * 255);
      const g255 = Math.round(rgb.g * 255);
      const b255 = Math.round(rgb.b * 255);
      for (let x = 0; x < W; x++) {
        const idx = (y * W + x) * 4;
        // Subtle organic vertical shimmer across soap film
        const wave = 1 + 0.04 * Math.sin(x * 0.05 + simTime * 1.4) * Math.sin(y * 0.04);
        data[idx] = Math.min(255, Math.round(r255 * wave));
        data[idx + 1] = Math.min(255, Math.round(g255 * wave));
        data[idx + 2] = Math.min(255, Math.round(b255 * wave));
        data[idx + 3] = 255;
      }
    }
    filmCtx.putImageData(img, 0, 0);

    // Draw probe height line
    const py = Math.pow(Math.min(1, thicknessNm.value / 1150), 1 / 1.38) * H;
    filmCtx.strokeStyle = "rgba(255,255,255,0.82)";
    filmCtx.lineWidth = 2;
    filmCtx.setLineDash([6, 5]);
    filmCtx.beginPath();
    filmCtx.moveTo(0, py);
    filmCtx.lineTo(W, py);
    filmCtx.stroke();
    filmCtx.setLineDash([]);
  } else if (filmMode.value === "wedge") {
    // Linear air wedge: d grows smoothly from 0 (left) to 1200 nm (right)
    for (let x = 0; x < W; x++) {
      const frac = x / (W - 1);
      const dNm = frac * 1200;
      const rgb = computeDisplayRGBAtThickness(dNm, th, na, nb, nc, 1.08);
      const r255 = Math.round(rgb.r * 255);
      const g255 = Math.round(rgb.g * 255);
      const b255 = Math.round(rgb.b * 255);
      for (let y = 0; y < H; y++) {
        const idx = (y * W + x) * 4;
        data[idx] = r255;
        data[idx + 1] = g255;
        data[idx + 2] = b255;
        data[idx + 3] = 255;
      }
    }
    filmCtx.putImageData(img, 0, 0);

    const px = Math.min(1, thicknessNm.value / 1200) * W;
    filmCtx.strokeStyle = "rgba(255,255,255,0.9)";
    filmCtx.lineWidth = 2.5;
    filmCtx.setLineDash([6, 5]);
    filmCtx.beginPath();
    filmCtx.moveTo(px, 0);
    filmCtx.lineTo(px, H);
    filmCtx.stroke();
    filmCtx.setLineDash([]);
  } else {
    // Newton's rings: r spans [0, 2.4] mm
    const maxR = 0.0024;
    const half = W / 2;
    for (let y = 0; y < H; y++) {
      const dy = (y - H / 2) / (H / 2);
      for (let x = 0; x < W; x++) {
        const dx = (x - half) / half;
        const rn = Math.sqrt(dx * dx + dy * dy);
        const idx = (y * W + x) * 4;
        if (rn > 1.0) {
          data[idx] = 10;
          data[idx + 1] = 18;
          data[idx + 2] = 32;
          data[idx + 3] = 255;
          continue;
        }
        const rM = rn * maxR;
        const dNm = ((rM * rM) / (2 * lensRadiusM.value)) * 1e9;
        const rgb = computeDisplayRGBAtThickness(dNm, th, na, nb, nc, 1.15);
        data[idx] = Math.round(rgb.r * 255);
        data[idx + 1] = Math.round(rgb.g * 255);
        data[idx + 2] = Math.round(rgb.b * 255);
        data[idx + 3] = 255;
      }
    }
    filmCtx.putImageData(img, 0, 0);

    // Draw probe ring radius matching thicknessNm
    const rProbeM = Math.sqrt(Math.max(0, 2 * lensRadiusM.value * thicknessNm.value * 1e-9));
    const rPx = (rProbeM / maxR) * half;
    if (rPx > 3 && rPx < half) {
      filmCtx.strokeStyle = "rgba(255,255,255,0.85)";
      filmCtx.lineWidth = 2;
      filmCtx.setLineDash([5, 5]);
      filmCtx.beginPath();
      filmCtx.arc(half, H / 2, rPx, 0, Math.PI * 2);
      filmCtx.stroke();
      filmCtx.setLineDash([]);
    }
  }

  filmTexture.needsUpdate = true;
}

// --- Build 3D Apparatus (Soap Film / Air Wedge / Newton's Rings) ---
function rebuildApparatus() {
  clearGroup(filmApparatusGroup, false);
  const offsetX = showCrossSection.value ? 3.55 : 0;

  if (!filmCanvas) {
    filmCanvas = document.createElement("canvas");
    filmCanvas.width = 256;
    filmCanvas.height = 256;
    filmCtx = filmCanvas.getContext("2d");
    filmTexture = new THREE.CanvasTexture(filmCanvas);
    filmTexture.colorSpace = THREE.SRGBColorSpace;
  }

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.8,
    roughness: 0.25,
  });

  if (filmMode.value === "soap") {
    // Wire loop frame mounted on a soap tray pedestal
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.24, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 }),
    );
    tray.position.set(offsetX, 0.14, 0);
    tray.castShadow = true;
    filmApparatusGroup.add(tray);

    const soapPool = new THREE.Mesh(
      new THREE.BoxGeometry(3.55, 0.08, 1.15),
      new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.45, roughness: 0.1 }),
    );
    soapPool.position.set(offsetX, 0.28, 0);
    filmApparatusGroup.add(soapPool);

    const frameW = 3.2;
    const frameH = 3.4;
    const frameCenterY = 2.08;

    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, frameW + 0.1, 14), metalMat);
    topBar.rotation.z = Math.PI / 2;
    topBar.position.set(offsetX, frameCenterY + frameH * 0.5, 0);
    filmApparatusGroup.add(topBar);

    const botBar = topBar.clone();
    botBar.position.set(offsetX, frameCenterY - frameH * 0.5, 0);
    filmApparatusGroup.add(botBar);

    for (const s of [-1, 1]) {
      const sideBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, frameH + 0.1, 14), metalMat);
      sideBar.position.set(offsetX + s * frameW * 0.5, frameCenterY, 0);
      filmApparatusGroup.add(sideBar);
    }

    const filmMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(frameW, frameH),
      new THREE.MeshBasicMaterial({ map: filmTexture, side: THREE.DoubleSide }),
    );
    filmMesh.position.set(offsetX, frameCenterY, 0);
    filmApparatusGroup.add(filmMesh);

    if (showLabels3D.value) {
      const topLbl = makeSpriteLabel(isZh.value ? "薄（牛頓黑膜）" : "Thin (Black Film)", "#94a3b8", 1.85);
      topLbl.position.set(offsetX, frameCenterY + frameH * 0.5 + 0.42, 0);
      filmApparatusGroup.add(topLbl);
    }
  } else if (filmMode.value === "wedge") {
    // Two tilted optical flat glass plates forming a visible wedge
    const plateW = 3.8;
    const plateD = 2.8;
    const basePlate = new THREE.Mesh(
      new THREE.BoxGeometry(plateW, 0.28, plateD),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.28, metalness: 0.35 }),
    );
    basePlate.position.set(offsetX, 0.9, 0);
    basePlate.castShadow = true;
    filmApparatusGroup.add(basePlate);

    // Interference fringe surface lying cleanly in the wedge gap
    const fringePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(plateW - 0.16, plateD - 0.16),
      new THREE.MeshBasicMaterial({ map: filmTexture, side: THREE.DoubleSide }),
    );
    fringePlane.rotation.x = -Math.PI / 2;
    fringePlane.position.set(offsetX, 1.055, 0);
    filmApparatusGroup.add(fringePlane);

    // Tilted upper glass plate (exaggerated tilt angle for visual clarity)
    const upperGlass = new THREE.Mesh(
      new THREE.BoxGeometry(plateW, 0.16, plateD),
      new THREE.MeshPhysicalMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.26,
        roughness: 0.08,
        metalness: 0.05,
        depthWrite: false,
      }),
    );
    upperGlass.position.set(offsetX, 1.38, 0);
    upperGlass.rotation.z = 0.14;
    filmApparatusGroup.add(upperGlass);

    // Spacer shim pin on right edge
    const spacer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, plateD * 0.95, 14),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 }),
    );
    spacer.rotation.x = Math.PI / 2;
    spacer.position.set(offsetX + plateW * 0.45, 1.29, 0);
    filmApparatusGroup.add(spacer);

    if (showLabels3D.value) {
      const lbl = makeSpriteLabel(isZh.value ? "空氣劈尖條紋" : "Wedge Fringes", "#38bdf8", 1.85);
      lbl.position.set(offsetX, 2.35, 0);
      filmApparatusGroup.add(lbl);
    }
  } else {
    // Newton's rings: optical flat dark glass + convex lens on top
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.15, 0.34, 48),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.4 }),
    );
    plate.position.set(offsetX, 0.85, 0);
    plate.castShadow = true;
    filmApparatusGroup.add(plate);

    // Rings disc mapped right on top of flat plate
    const ringDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.98, 64),
      new THREE.MeshBasicMaterial({ map: filmTexture }),
    );
    ringDisc.rotation.x = -Math.PI / 2;
    ringDisc.position.set(offsetX, 1.03, 0);
    filmApparatusGroup.add(ringDisc);

    // Translucent plano-convex lens resting on center
    const lensPts: THREE.Vector2[] = [];
    const lensRad = 1.9;
    const flatTopY = 0.62;
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      const r = t * lensRad;
      const sag = 0.36 * t * t;
      lensPts.push(new THREE.Vector2(r, sag));
    }
    lensPts.push(new THREE.Vector2(lensRad, flatTopY));
    lensPts.push(new THREE.Vector2(0, flatTopY));

    const lensGeo = new THREE.LatheGeometry(lensPts, 48);
    const lensMesh = new THREE.Mesh(
      lensGeo,
      new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.25,
        roughness: 0.08,
        metalness: 0.05,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    lensMesh.position.set(offsetX, 1.04, 0);
    filmApparatusGroup.add(lensMesh);

    if (showLabels3D.value) {
      const lbl = makeSpriteLabel(isZh.value ? "牛頓環 (平凸透鏡)" : "Newton's Rings", "#38bdf8", 1.95);
      lbl.position.set(offsetX, 2.35, 0);
      filmApparatusGroup.add(lbl);
    }
  }

  updateFilmTexture();
}

// --- Build Magnified 3D Thin-Film Cross-Section & Animated Waves ---
function makeWaveLine(
  start: THREE.Vector3,
  end: THREE.Vector3,
  color: number,
  phaseOffsetRad: number,
  amp: number,
  wavelengthVis: number,
  reversePhase = false,
) {
  const samples = 56;
  const dir = end.clone().sub(start);
  const len = dir.length();
  const dirNorm = dir.clone().normalize();
  const perp = new THREE.Vector3(-dirNorm.y, dirNorm.x, 0).normalize();

  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < samples; i++) {
    pts.push(start.clone().addScaledVector(dirNorm, (i / (samples - 1)) * len));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.92,
  });
  const line = new THREE.Line(geo, mat);
  crossWavesGroup.add(line);

  waveEntries.push({
    line,
    pts,
    dir: dirNorm,
    perp,
    phaseOffsetRad,
    amp,
    wavelengthVis,
    color,
    reversePhase,
  });
}

function rebuildCrossSection() {
  clearGroup(crossSectionGroup);
  clearGroup(crossWavesGroup);
  waveEntries = [];

  if (!showCrossSection.value) return;

  const cx = -3.35;
  const slabW = 5.4;
  const slabD = 2.0;
  // Visual film thickness scaled cleanly between 0.55 and 1.85 m so rays always stay legible
  const filmH = 0.58 + (Math.min(1200, Math.max(0, thicknessNm.value)) / 1200) * 1.15;
  const topY = 2.25;
  const botY = topY - filmH;

  // Medium 2 (Film) translucent slab
  const filmSlab = new THREE.Mesh(
    new THREE.BoxGeometry(slabW, filmH, slabD),
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: Math.min(0.45, 0.12 + (n2.value - 1.0) * 0.28),
      roughness: 0.12,
      metalness: 0.05,
      depthWrite: false,
    }),
  );
  filmSlab.position.set(cx, (topY + botY) * 0.5, 0);
  crossSectionGroup.add(filmSlab);

  // Medium 3 (Substrate) slab below film
  const subH = 0.72;
  const subSlab = new THREE.Mesh(
    new THREE.BoxGeometry(slabW, subH, slabD),
    new THREE.MeshStandardMaterial({
      color: n3.value > 1.05 ? 0x1e293b : 0x0f172a,
      transparent: true,
      opacity: n3.value > 1.05 ? 0.85 : 0.25,
      roughness: 0.35,
      metalness: 0.25,
    }),
  );
  subSlab.position.set(cx, botY - subH * 0.5, 0);
  crossSectionGroup.add(subSlab);

  // Crisp boundary lines
  const makeHLine = (y: number, color: number) => {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(cx - slabW * 0.5, y, slabD * 0.5 + 0.02),
      new THREE.Vector3(cx + slabW * 0.5, y, slabD * 0.5 + 0.02),
    ]);
    return new THREE.Line(geo, new THREE.LineBasicMaterial({ color }));
  };
  crossSectionGroup.add(makeHLine(topY, 0x7dd3fc));
  crossSectionGroup.add(makeHLine(botY, 0x38bdf8));

  // Ray geometry in front cross-section plane (z = 0.2)
  const zRay = 0.2;
  const thetaI = (Math.max(12, incidenceDeg.value) * Math.PI) / 180; // min visual angle so R1/R2 separate cleanly
  const sinT = Math.min(0.92, (n1.value / n2.value) * Math.sin(thetaI));
  const thetaT = Math.asin(sinT);

  const hitTop = new THREE.Vector3(cx - 0.65, topY, zRay);
  const incLen = 2.05;
  const incStart = new THREE.Vector3(
    hitTop.x - Math.sin(thetaI) * incLen,
    hitTop.y + Math.cos(thetaI) * incLen,
    zRay,
  );
  const r1End = new THREE.Vector3(
    hitTop.x + Math.sin(thetaI) * 2.1,
    hitTop.y + Math.cos(thetaI) * 2.1,
    zRay,
  );

  const hitBot = new THREE.Vector3(
    hitTop.x + Math.tan(thetaT) * filmH,
    botY,
    zRay,
  );
  const emergeTop = new THREE.Vector3(
    hitBot.x + Math.tan(thetaT) * filmH,
    topY,
    zRay,
  );
  const r2End = new THREE.Vector3(
    emergeTop.x + Math.sin(thetaI) * 2.1,
    emergeTop.y + Math.cos(thetaI) * 2.1,
    zRay,
  );
  const transEnd = new THREE.Vector3(
    hitBot.x + Math.sin(thetaI) * 1.15,
    hitBot.y - Math.cos(thetaI) * 1.15,
    zRay,
  );

  // Dashed normals at hitTop and hitBot
  const normalGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(hitTop.x, topY + 1.15, zRay),
    new THREE.Vector3(hitTop.x, botY - 0.35, zRay),
  ]);
  const nLine = new THREE.Line(
    normalGeo,
    new THREE.LineDashedMaterial({ color: 0x94a3b8, dashSize: 0.08, gapSize: 0.07 }),
  );
  nLine.computeLineDistances();
  crossSectionGroup.add(nLine);

  const waveHex = lightMode.value === "white" ? 0xf8fafc : new THREE.Color(wavelengthHex.value).getHex();
  const visWL = 0.72;
  const topShiftRad = phaseInfo.value.topShift ? Math.PI : 0;
  const botShiftRad = phaseInfo.value.bottomShift ? Math.PI : 0;
  const opdRad = ((2 * Math.PI * probeOptical.value.opdNm) / Math.max(1, wavelengthNm.value));

  // Rays: Incident, R1, internal down, internal up, R2, transmitted
  makeWaveLine(incStart, hitTop, waveHex, 0, 0.12, visWL);
  makeWaveLine(hitTop, r1End, 0xfcd34d, topShiftRad, 0.13, visWL);
  makeWaveLine(hitTop, hitBot, 0x67e8f9, 0, 0.1, visWL * 0.85);
  makeWaveLine(hitBot, emergeTop, 0x67e8f9, botShiftRad + opdRad * 0.5, 0.1, visWL * 0.85);
  makeWaveLine(emergeTop, r2End, 0x22d3ee, botShiftRad + opdRad, 0.13, visWL);
  makeWaveLine(hitBot, transEnd, 0x94a3b8, opdRad * 0.5, 0.08, visWL);

  // Subtle center ray guides
  const addGuide = (a: THREE.Vector3, b: THREE.Vector3, color: number) => {
    const l = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([a, b]),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.45 }),
    );
    crossSectionGroup.add(l);
  };
  addGuide(incStart, hitTop, waveHex);
  addGuide(hitTop, r1End, 0xfcd34d);
  addGuide(hitTop, hitBot, 0x38bdf8);
  addGuide(hitBot, emergeTop, 0x38bdf8);
  addGuide(emergeTop, r2End, 0x22d3ee);

  if (showLabels3D.value) {
    const lN1 = makeSpriteLabel(`n₁ = ${n1.value.toFixed(2)}`, "#cbd5e1", 1.3);
    lN1.position.set(cx - 2.0, topY + 0.35, zRay + 0.4);
    crossSectionGroup.add(lN1);

    const lN2 = makeSpriteLabel(`n₂ = ${n2.value.toFixed(2)}`, "#38bdf8", 1.3);
    lN2.position.set(cx - 2.0, (topY + botY) * 0.5, zRay + 0.4);
    crossSectionGroup.add(lN2);

    const lN3 = makeSpriteLabel(`n₃ = ${n3.value.toFixed(2)}`, "#94a3b8", 1.3);
    lN3.position.set(cx - 2.0, botY - 0.38, zRay + 0.4);
    crossSectionGroup.add(lN3);

    const lR1 = makeSpriteLabel(
      phaseInfo.value.topShift ? "R₁ (+π)" : "R₁ (0)",
      phaseInfo.value.topShift ? "#fb7185" : "#fcd34d",
      1.15,
    );
    lR1.position.set(r1End.x, r1End.y + 0.28, zRay);
    crossSectionGroup.add(lR1);

    const lR2 = makeSpriteLabel(
      phaseInfo.value.bottomShift ? "R₂ (+π)" : "R₂ (0)",
      phaseInfo.value.bottomShift ? "#fb7185" : "#22d3ee",
      1.15,
    );
    lR2.position.set(r2End.x + 0.2, r2End.y + 0.28, zRay);
    crossSectionGroup.add(lR2);

    if (phaseInfo.value.topShift) {
      const b1 = makeSpriteLabel("π flip", "#fb7185", 0.92);
      b1.position.set(hitTop.x, hitTop.y - 0.26, zRay + 0.3);
      crossSectionGroup.add(b1);
    }
    if (phaseInfo.value.bottomShift) {
      const b2 = makeSpriteLabel("π flip", "#fb7185", 0.92);
      b2.position.set(hitBot.x, hitBot.y - 0.26, zRay + 0.3);
      crossSectionGroup.add(b2);
    }

    const lD = makeSpriteLabel(`d = ${thicknessNm.value.toFixed(0)} nm`, "#34d399", 1.5);
    lD.position.set(cx + 2.05, (topY + botY) * 0.5, zRay + 0.4);
    crossSectionGroup.add(lD);
  }

  animateCrossSectionWaves();
}

function animateCrossSectionWaves() {
  const kBase = (Math.PI * 2) / 0.72;
  const omegaT = simTime * 4.2;
  for (const w of waveEntries) {
    const attr = w.line.geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    const k = (Math.PI * 2) / w.wavelengthVis || kBase;
    for (let i = 0; i < w.pts.length; i++) {
      const base = w.pts[i]!;
      const dist = i * 0.04;
      const val = Math.sin(k * dist * 1.4 - omegaT + w.phaseOffsetRad) * w.amp;
      arr[i * 3] = base.x + w.perp.x * val;
      arr[i * 3 + 1] = base.y + w.perp.y * val;
      arr[i * 3 + 2] = base.z;
    }
    attr.needsUpdate = true;
  }
}

// --- Static Bench & Init Three.js ---
function buildStaticBench() {
  if (!scene) return;
  const table = new THREE.Mesh(
    new THREE.BoxGeometry(16.5, 0.32, 8.6),
    new THREE.MeshStandardMaterial({ color: 0x0e172a, roughness: 0.72, metalness: 0.28 }),
  );
  table.position.set(0, -0.16, 0);
  table.receiveShadow = true;
  scene.add(table);

  const grid = new THREE.GridHelper(16, 32, 0x1e3a5f, 0x15233d);
  grid.position.set(0, 0.005, 0);
  grid.scale.set(1, 1, 8.2 / 16);
  scene.add(grid);

  scene.add(filmApparatusGroup);
  scene.add(crossSectionGroup);
  scene.add(crossWavesGroup);
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  camera.position.set(0, 4.4, 12.6 * aspectScale);
  controls.target.set(0, 1.75, 0);
  controls.update();
}

function initThree() {
  if (!canvasContainer.value || !canvasRef.value) return;
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07101f);
  scene.fog = new THREE.Fog(0x07101f, 22, 48);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);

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
  controls.minDistance = 4;
  controls.maxDistance = 30;
  controls.maxPolarAngle = Math.PI * 0.49;

  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 1.0));
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.6);
  dirLight.position.set(5, 10, 7);
  dirLight.castShadow = true;
  scene.add(dirLight);

  buildStaticBench();
  rebuildApparatus();
  rebuildCrossSection();
  resetCameraView();
}

// --- Render Loop ---
function renderLoop(now: number) {
  animFrameId = requestAnimationFrame(renderLoop);
  const dt = lastFrameTime ? Math.min(0.05, (now - lastFrameTime) / 1000) : 1 / 60;
  lastFrameTime = now;

  if (!isPaused.value) {
    simTime += dt;
    if (showCrossSection.value) {
      animateCrossSectionWaves();
    }
    // Gentle soap shimmer update (~12 Hz)
    if (filmMode.value === "soap") {
      textureUpdateTimer += dt;
      if (textureUpdateTimer >= 0.085) {
        textureUpdateTimer = 0;
        updateFilmTexture();
      }
    }
  }

  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// --- Sidebar Resize Logic ---
function clampSidebarWidth(width: number): number {
  const maxDynamic = Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH);
  return Math.min(Math.max(width, MIN_SIDEBAR_WIDTH), Math.min(MAX_SIDEBAR_WIDTH, maxDynamic));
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

function onSidebarResizeMove(e: MouseEvent) {
  if (!isResizingSidebar) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleWindowResize();
}

function stopResize() {
  isResizingSidebar = false;
  document.body.style.cursor = "";
  window.removeEventListener("mousemove", onSidebarResizeMove);
  window.removeEventListener("mouseup", stopResize);
}

function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizingSidebar = true;
  document.body.style.cursor = "col-resize";
  window.addEventListener("mousemove", onSidebarResizeMove);
  window.addEventListener("mouseup", stopResize);
}

// --- Reactive Watchers ---
watch(
  [lightMode, wavelengthNm, thicknessNm, incidenceDeg, lensRadiusM, n1, n2, n3],
  () => {
    updateFilmTexture();
    rebuildCrossSection();
    updateChart();
  },
);

watch([showCrossSection, showLabels3D], () => {
  rebuildApparatus();
  rebuildCrossSection();
});

watch([selectedChartMode, locale], () => {
  updateChart();
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    chartInstance?.resize();
    updateChart();
  }
});

// --- Lifecycle ---
onMounted(() => {
  isClient.value = true;
  nextTick(() => {
    initThree();
    initChart();
    window.addEventListener("resize", handleWindowResize);
    lastFrameTime = performance.now();
    animFrameId = requestAnimationFrame(renderLoop);
  });
});

onBeforeUnmount(() => {
  if (animFrameId !== null) cancelAnimationFrame(animFrameId);
  window.removeEventListener("resize", handleWindowResize);
  stopResize();
  clearGroup(filmApparatusGroup, false);
  clearGroup(crossSectionGroup);
  clearGroup(crossWavesGroup);
  filmTexture?.dispose();
  controls?.dispose();
  renderer?.dispose();
  chartInstance?.destroy();

  scene = null;
  camera = null;
  renderer = null;
  controls = null;
  chartInstance = null;
});
</script>

<style scoped>
.collapse-title {
  min-height: 2.25rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
}
</style>
