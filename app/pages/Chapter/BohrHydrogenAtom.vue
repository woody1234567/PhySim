<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Bohr Hydrogen Atom Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[290px] max-h-[450px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#07101f]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
        :class="hoveredOrbitN !== null ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'"
        @pointermove="onCanvasPointerMove"
        @pointerdown="onCanvasPointerDown"
        @pointerup="onCanvasPointerUp"
        @pointerleave="hoveredOrbitN = null"
      ></canvas>

      <!-- Client Loading Placeholder -->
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
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[235px]"
        >
          <div
            class="font-bold text-sky-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon
              name="lucide:orbit"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudLevel }}</span>
            <span class="font-bold text-cyan-300">
              n = {{ currentN }} · {{ currentEnergyEv.toFixed(2) }} eV
            </span>
          </div>
          <div
            v-if="lastTransition"
            class="flex justify-between gap-2 sm:gap-4"
          >
            <span class="text-slate-300">{{ ui.hudLast }}</span>
            <span
              class="font-semibold flex items-center gap-1"
              :style="{ color: lastTransition.colorHex }"
            >
              {{ lastTransition.ni }}→{{ lastTransition.nf }} ·
              {{ formatWavelength(lastTransition.wavelengthNm) }}
            </span>
          </div>
          <div
            v-else
            class="flex justify-between gap-2 sm:gap-4 text-slate-400"
          >
            <span>{{ ui.hudLast }}</span>
            <span>—</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-amber-300">
              <span>r<sub>n</sub> = n²a₀</span>
              <span>{{ currentRadiusNm.toFixed(3) }} nm ({{ currentN * currentN }}a₀)</span>
            </div>
            <div class="flex justify-between gap-4 text-emerald-300">
              <span>v<sub>n</sub> = v₁/n</span>
              <span>{{ (currentSpeedMs / 1e6).toFixed(2) }} ×10⁶ m/s</span>
            </div>
            <div
              v-if="hoveredOrbitN !== null"
              class="flex justify-between gap-4 text-sky-300"
            >
              <span>{{ ui.hudClickHint }}</span>
              <span>n = {{ hoveredOrbitN }}</span>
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
              isPlaying
                ? 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
                : 'btn-warning border-warning'
            "
            :title="isPlaying ? ui.pauseTitle : ui.resumeTitle"
            @click="isPlaying = !isPlaying"
          >
            <Icon
              :name="isPlaying ? 'lucide:pause' : 'lucide:play'"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
            <span class="hidden sm:inline">{{
              isPlaying ? ui.pause : ui.resume
            }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showDeBroglie
                ? 'btn-secondary border-secondary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.deBroglieTitle"
            @click="showDeBroglie = !showDeBroglie"
          >
            <Icon
              name="lucide:audio-waveform"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
            <span class="hidden sm:inline">{{ ui.deBroglieShort }}</span>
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

      <!-- Bottom Overlay Bar (Status Notice + Compact Synchronized Spectrum Bar) -->
      <div
        class="absolute inset-x-2.5 bottom-2 sm:inset-x-4 sm:bottom-3 z-10 pointer-events-none flex flex-col gap-1.5"
      >
        <!-- Row 1: Orbit hint + Active status notice -->
        <div class="flex items-center justify-between gap-2">
          <div
            class="hidden md:flex items-center gap-1.5 rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-2.5 py-1 text-[11px] border border-white/10 shadow-lg"
          >
            <Icon name="lucide:mouse-pointer-click" class="h-3.5 w-3.5 text-sky-400" />
            <span>{{ ui.orbitHint }}</span>
          </div>

          <div
            v-if="statusBanner"
            class="rounded-xl backdrop-blur-sm px-2.5 py-1 sm:px-3 sm:py-1.5 font-mono text-[10px] sm:text-xs shadow-lg border flex items-center gap-1.5 max-w-full sm:ml-auto"
            :class="statusBanner.className"
          >
            <Icon :name="statusBanner.icon" class="h-3.5 w-3.5 shrink-0" />
            <span class="truncate">{{ statusBanner.text }}</span>
          </div>
        </div>

        <!-- Row 2: Compact Synchronized Emission / Absorption Spectrum Bar -->
        <div
          class="pointer-events-auto rounded-xl bg-slate-950/88 backdrop-blur-md border border-white/15 px-2.5 py-1.5 sm:px-3 sm:py-2 shadow-xl"
        >
          <div class="flex items-center justify-between gap-2 mb-1 text-[10px] sm:text-[11px]">
            <div class="flex items-center gap-1.5 font-semibold text-slate-200 min-w-0">
              <Icon
                :name="spectrumMode === 'emission' ? 'lucide:sparkles' : 'lucide:scan-line'"
                class="h-3 w-3 shrink-0"
                :class="spectrumMode === 'emission' ? 'text-amber-300' : 'text-cyan-300'"
              />
              <span class="truncate">
                {{
                  spectrumMode === "emission"
                    ? ui.emissionSpectrumLabel
                    : ui.absorptionSpectrumLabel
                }}
              </span>
            </div>
            <div class="flex items-center gap-2 font-mono text-[9px] sm:text-[10px] text-slate-400 shrink-0">
              <span class="text-purple-300">UV</span>
              <span class="hidden sm:inline">·</span>
              <span class="hidden sm:inline text-cyan-300">{{ ui.bandVisibleShort }}</span>
              <span>·</span>
              <span class="text-rose-300">IR</span>
            </div>
          </div>

          <!-- Piecewise UV | Visible | IR Interactive Bar -->
          <div
            class="relative h-6 sm:h-7 w-full rounded-md overflow-hidden border border-slate-700/80 select-none"
            :style="spectrumBarBackground"
          >
            <!-- Region Dividers -->
            <div
              class="absolute top-0 bottom-0 w-px bg-white/25 pointer-events-none"
              style="left: 28%"
            ></div>
            <div
              class="absolute top-0 bottom-0 w-px bg-white/25 pointer-events-none"
              style="left: 72%"
            ></div>

            <!-- Spectral Line Markers -->
            <button
              v-for="line in spectrumDisplayLines"
              :key="line.key"
              type="button"
              class="absolute top-0 bottom-0 -translate-x-1/2 flex items-center justify-center group focus:outline-none"
              :style="{
                left: `${line.posPct}%`,
                width: line.isActive ? '10px' : '7px',
              }"
              :title="`${line.label} (${line.ni}→${line.nf}) · ${formatWavelength(line.wavelengthNm)} · ${line.deltaEv.toFixed(2)} eV`"
              @click="triggerTransition(line.ni, line.nf)"
            >
              <span
                class="block h-full rounded-full transition-all duration-150"
                :class="[
                  line.isActive
                    ? 'w-[3.5px] sm:w-[4px] scale-y-100 ring-1 ring-white/80'
                    : line.isLit
                      ? 'w-[2px] sm:w-[2.5px] group-hover:w-[4px]'
                      : 'w-[1.5px] opacity-25 group-hover:opacity-80',
                ]"
                :style="{
                  backgroundColor:
                    spectrumMode === 'absorption'
                      ? line.isLit || line.isActive
                        ? '#020617'
                        : 'rgba(15,23,42,0.22)'
                      : line.colorHex,
                  boxShadow:
                    spectrumMode === 'emission' && (line.isLit || line.isActive)
                      ? `0 0 ${line.isActive ? 10 : 5}px ${line.colorHex}`
                      : 'none',
                }"
              ></span>
            </button>
          </div>
          <!-- Band Axis Tick Labels -->
          <div class="relative h-3 mt-0.5 text-[9px] font-mono text-slate-400">
            <span class="absolute left-0">90 nm</span>
            <span class="absolute -translate-x-1/2 text-purple-300" style="left: 28%">380</span>
            <span class="hidden sm:inline absolute -translate-x-1/2 text-cyan-300/80" style="left: 44%">486 Hβ</span>
            <span class="hidden sm:inline absolute -translate-x-1/2 text-red-300/80" style="left: 63%">656 Hα</span>
            <span class="absolute -translate-x-1/2 text-rose-300" style="left: 72%">750</span>
            <span class="absolute right-0">4050+ nm</span>
          </div>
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
              <Icon name="lucide:orbit" class="h-5 w-5 text-primary" />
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
                {{ ui.helpEquationsTitle }}
              </h4>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="E_n = -\frac{13.6}{n^2}\text{ eV}, \qquad r_n = n^2 a_0, \qquad v_n = \frac{v_1}{n}"
                />
              </div>
              <p class="text-xs text-base-content/75">
                {{ ui.helpEnergyNote }}
              </p>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="\Delta E = |E_i - E_f| = hf = \frac{hc}{\lambda}"
                />
              </div>
              <p class="text-xs text-base-content/75">
                {{ ui.helpPhotonNote }}
              </p>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="2\pi r_n = n\lambda_{\text{dB}} \quad (n = 1, 2, 3, \dots)"
                />
              </div>
              <p class="text-xs text-base-content/75">
                {{ ui.helpDeBroglieNote }}
              </p>
            </div>

            <div class="space-y-2">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:layers" class="h-4 w-4 text-secondary" />
                {{ ui.helpSeriesTitle }}
              </h4>
              <ul class="list-disc pl-5 space-y-1 text-base-content/85">
                <li v-for="(item, idx) in ui.helpSeriesList" :key="idx">
                  {{ item }}
                </li>
              </ul>
            </div>

            <div class="space-y-2">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:mouse-pointer-click" class="h-4 w-4 text-accent" />
                {{ ui.helpControlsTitle }}
              </h4>
              <ul class="list-disc pl-5 space-y-1 text-base-content/85">
                <li v-for="(item, idx) in ui.helpControls" :key="idx">
                  {{ item }}
                </li>
              </ul>
            </div>

            <div
              class="rounded-lg bg-info/10 border border-info/25 p-3 text-xs text-base-content/80 flex items-start gap-2"
            >
              <Icon name="lucide:info" class="h-4 w-4 text-info shrink-0 mt-0.5" />
              <span>{{ ui.helpModelNote }}</span>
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
        <!-- 1. Control Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'control' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div
            class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2"
          >
            <Icon
              name="lucide:sliders-horizontal"
              class="h-4 w-4 text-primary"
            />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Spectrum Mode Toggle (Emission / Absorption) -->
            <div class="space-y-1.5">
              <div
                class="text-[11px] font-semibold uppercase tracking-wider text-base-content/60"
              >
                {{ ui.spectrumModeLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn h-8 lg:h-7 min-h-0 text-xs gap-1"
                  :class="
                    spectrumMode === 'emission'
                      ? 'btn-primary'
                      : 'btn-outline border-base-300'
                  "
                  @click="setSpectrumMode('emission')"
                >
                  <Icon name="lucide:sparkles" class="h-3.5 w-3.5" />
                  {{ ui.emissionMode }}
                </button>
                <button
                  type="button"
                  class="btn h-8 lg:h-7 min-h-0 text-xs gap-1"
                  :class="
                    spectrumMode === 'absorption'
                      ? 'btn-secondary'
                      : 'btn-outline border-base-300'
                  "
                  @click="setSpectrumMode('absorption')"
                >
                  <Icon name="lucide:scan-line" class="h-3.5 w-3.5" />
                  {{ ui.absorptionMode }}
                </button>
              </div>
            </div>

            <!-- Direct Level Selector (n = 1 .. 7) -->
            <div class="space-y-1.5 pt-2 border-t border-base-200">
              <div class="flex justify-between items-center text-xs">
                <span class="font-semibold">{{ ui.levelSelectLabel }}</span>
                <span class="font-mono text-[11px] text-primary font-bold">
                  n = {{ currentN }} ({{ currentEnergyEv.toFixed(2) }} eV)
                </span>
              </div>
              <div class="grid grid-cols-7 gap-1">
                <button
                  v-for="lv in LEVELS"
                  :key="lv"
                  type="button"
                  class="btn h-8 lg:h-7 min-h-0 px-0 font-mono text-xs transition-all"
                  :class="
                    currentN === lv
                      ? 'btn-info text-info-content font-bold shadow'
                      : 'btn-ghost bg-base-200 hover:bg-base-300'
                  "
                  :title="`n = ${lv}, E = ${energyOf(lv).toFixed(2)} eV`"
                  @click="jumpToLevel(lv)"
                >
                  {{ lv }}
                </button>
              </div>
              <div class="grid grid-cols-2 gap-1.5 pt-0.5">
                <button
                  type="button"
                  class="btn btn-outline btn-warning h-7 lg:h-6 min-h-0 text-[11px] gap-1"
                  :disabled="isSequenceRunning || currentN === 1"
                  @click="cascadeToGround"
                >
                  <Icon name="lucide:arrow-down-to-line" class="h-3 w-3" />
                  {{ ui.cascadeBtn }}
                </button>
                <button
                  type="button"
                  class="btn btn-outline btn-accent h-7 lg:h-6 min-h-0 text-[11px] gap-1"
                  :disabled="isSequenceRunning"
                  @click="fireRandomTransition"
                >
                  <Icon name="lucide:shuffle" class="h-3 w-3" />
                  {{ ui.randomBtn }}
                </button>
              </div>
            </div>

            <!-- Quick Spectral Series Buttons -->
            <div class="space-y-1.5 pt-2 border-t border-base-200">
              <div class="flex justify-between items-center text-[11px]">
                <span class="font-semibold uppercase tracking-wider text-base-content/60">
                  {{ ui.seriesPresetsLabel }}
                </span>
                <button
                  v-if="isSequenceRunning"
                  type="button"
                  class="btn btn-ghost h-5 min-h-0 px-1.5 text-[10px] text-error"
                  @click="stopSeriesPlayback"
                >
                  {{ ui.stopSeries }}
                </button>
              </div>
              <div class="grid grid-cols-3 gap-1">
                <button
                  v-for="s in quickSeriesButtons"
                  :key="s.nf"
                  type="button"
                  class="btn h-8 lg:h-7 min-h-0 px-1 flex-col gap-0 leading-tight border"
                  :class="
                    activeSeriesNf === s.nf
                      ? s.activeClass
                      : 'btn-outline border-base-300'
                  "
                  @click="playSeries(s.nf)"
                >
                  <span class="text-[11px] font-bold">{{ l(s.name) }}</span>
                  <span class="text-[9px] font-mono opacity-80">
                    n<sub>f</sub>={{ s.nf }} · {{ s.band }}
                  </span>
                </button>
              </div>
            </div>

            <!-- Specific Transition Picker -->
            <div class="space-y-1.5 pt-2 border-t border-base-200">
              <div class="text-xs font-semibold">{{ ui.specificTransitionLabel }}</div>
              <div class="flex items-center gap-1.5">
                <select
                  v-model.number="pickerNi"
                  class="select select-bordered select-sm lg:select-xs flex-1 font-mono"
                  :aria-label="ui.fromLevel"
                >
                  <option v-for="lv in LEVELS" :key="`ni-${lv}`" :value="lv">
                    nᵢ = {{ lv }}
                  </option>
                </select>
                <Icon
                  name="lucide:arrow-right"
                  class="h-3.5 w-3.5 text-base-content/60 shrink-0"
                />
                <select
                  v-model.number="pickerNf"
                  class="select select-bordered select-sm lg:select-xs flex-1 font-mono"
                  :aria-label="ui.toLevel"
                >
                  <option v-for="lv in LEVELS" :key="`nf-${lv}`" :value="lv">
                    nƒ = {{ lv }}
                  </option>
                </select>
              </div>
              <div
                v-if="pickerPreview"
                class="flex items-center justify-between text-[10px] font-mono rounded-lg bg-base-200 px-2 py-1"
              >
                <span class="flex items-center gap-1.5">
                  <span
                    class="inline-block h-2.5 w-2.5 rounded-full border border-white/30"
                    :style="{ backgroundColor: pickerPreview.colorHex }"
                  ></span>
                  <span>{{ formatWavelength(pickerPreview.wavelengthNm) }}</span>
                  <span class="badge badge-xs" :class="pickerPreview.bandClass">
                    {{ pickerPreview.bandLabel }}
                  </span>
                </span>
                <span
                  :class="
                    pickerPreview.isEmission ? 'text-amber-500' : 'text-cyan-500'
                  "
                >
                  {{ pickerPreview.isEmission ? "−" : "+" }}{{ pickerPreview.deltaEv.toFixed(2) }} eV
                </span>
              </div>
              <button
                type="button"
                class="btn btn-primary btn-sm lg:btn-xs w-full gap-1.5"
                :disabled="pickerNi === pickerNf || isSequenceRunning"
                @click="triggerSpecificTransition"
              >
                <Icon name="lucide:zap" class="h-3.5 w-3.5" />
                {{ ui.triggerTransitionBtn }}
              </button>
            </div>

            <!-- Custom Photon Laser Shooter -->
            <div class="space-y-1.5 pt-2 border-t border-base-200">
              <div class="flex justify-between items-center text-xs">
                <label class="font-semibold flex items-center gap-1">
                  <Icon name="lucide:flashlight" class="h-3.5 w-3.5 text-secondary" />
                  {{ ui.laserLabel }}
                </label>
                <span class="font-mono text-[11px] font-bold flex items-center gap-1">
                  <span
                    class="inline-block h-2.5 w-2.5 rounded-full border border-base-content/20"
                    :style="{ backgroundColor: wavelengthToHex(customPhotonNm) }"
                  ></span>
                  {{ customPhotonNm }} nm
                </span>
              </div>
              <input
                v-model.number="customPhotonNm"
                type="range"
                min="90"
                max="1950"
                step="1"
                class="range range-secondary range-sm lg:range-xs w-full"
              />
              <div class="flex justify-between items-center text-[10px] font-mono text-base-content/70">
                <span>E = {{ (HC_EV_NM / customPhotonNm).toFixed(2) }} eV</span>
                <span
                  v-if="laserMatchTarget !== null"
                  class="text-emerald-500 font-semibold"
                >
                  {{ ui.laserCanAbsorb }} ({{ currentN }}→{{ laserMatchTarget }})
                </span>
                <span v-else class="text-base-content/55">
                  {{ ui.laserWillMiss }}
                </span>
              </div>
              <div class="flex flex-wrap gap-1">
                <button
                  v-for="preset in laserQuickWavelengths"
                  :key="preset.nm"
                  type="button"
                  class="btn btn-ghost bg-base-200 hover:bg-base-300 h-6 min-h-0 px-1.5 text-[10px] font-mono"
                  @click="customPhotonNm = preset.nm"
                >
                  {{ preset.label }}
                </button>
              </div>
              <button
                type="button"
                class="btn btn-secondary btn-sm lg:btn-xs w-full gap-1.5"
                @click="shootCustomPhoton(customPhotonNm)"
              >
                <Icon name="lucide:send" class="h-3.5 w-3.5" />
                {{ ui.firePhotonBtn }}
              </button>
            </div>

            <!-- Display & Physics Toggles -->
            <div class="space-y-2 pt-2 border-t border-base-200 text-xs">
              <div class="flex items-center justify-between gap-2">
                <span class="font-semibold">{{ ui.orbitScaleLabel }}</span>
                <div class="join">
                  <button
                    type="button"
                    class="btn join-item h-6 min-h-0 px-2 text-[10px]"
                    :class="
                      orbitScaleMode === 'compressed'
                        ? 'btn-primary'
                        : 'btn-ghost bg-base-200'
                    "
                    @click="orbitScaleMode = 'compressed'"
                  >
                    {{ ui.scaleCompressed }}
                  </button>
                  <button
                    type="button"
                    class="btn join-item h-6 min-h-0 px-2 text-[10px]"
                    :class="
                      orbitScaleMode === 'proportional'
                        ? 'btn-primary'
                        : 'btn-ghost bg-base-200'
                    "
                    @click="orbitScaleMode = 'proportional'"
                  >
                    n²
                  </button>
                </div>
              </div>

              <div class="space-y-0.5">
                <div class="flex justify-between text-[11px]">
                  <span>{{ ui.speedScaleLabel }}</span>
                  <span class="font-mono font-semibold">{{ speedScale.toFixed(1) }}×</span>
                </div>
                <input
                  v-model.number="speedScale"
                  type="range"
                  min="0.2"
                  max="2.5"
                  step="0.1"
                  class="range range-info range-sm lg:range-xs w-full"
                />
              </div>

              <div class="grid grid-cols-2 gap-2">
                <label class="flex items-center justify-between gap-1 cursor-pointer">
                  <span class="truncate">{{ ui.deBroglieShort }}</span>
                  <input
                    v-model="showDeBroglie"
                    type="checkbox"
                    class="toggle toggle-secondary toggle-xs"
                  />
                </label>
                <label class="flex items-center justify-between gap-1 cursor-pointer">
                  <span class="truncate">{{ ui.labels3d }}</span>
                  <input
                    v-model="showOrbitLabels"
                    type="checkbox"
                    class="toggle toggle-primary toggle-xs"
                  />
                </label>
                <label class="flex items-center justify-between gap-1 cursor-pointer col-span-2">
                  <span class="truncate">{{ ui.showAllSpectrumLines }}</span>
                  <input
                    v-model="showAllSpectrumLines"
                    type="checkbox"
                    class="toggle toggle-accent toggle-xs"
                  />
                </label>
              </div>
            </div>

            <!-- Reset Button -->
            <div class="flex gap-1.5 pt-1">
              <button
                type="button"
                class="btn btn-sm lg:btn-xs flex-1 gap-1"
                :class="isPlaying ? 'btn-warning btn-soft' : 'btn-success'"
                @click="isPlaying = !isPlaying"
              >
                <Icon
                  :name="isPlaying ? 'lucide:pause' : 'lucide:play'"
                  class="h-3.5 w-3.5"
                />
                {{ isPlaying ? ui.pause : ui.resume }}
              </button>
              <button
                type="button"
                class="btn btn-outline btn-sm lg:btn-xs flex-1 gap-1"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                {{ ui.resetAll }}
              </button>
            </div>
          </div>
        </div>

        <!-- 2. Analysis Charts Panel -->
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
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <div class="grid grid-cols-2 gap-1">
              <button
                type="button"
                class="btn h-7 lg:h-6 min-h-0 text-[11px]"
                :class="
                  chartMode === 'levels'
                    ? 'btn-secondary'
                    : 'btn-ghost bg-base-200'
                "
                @click="chartMode = 'levels'"
              >
                {{ ui.chartModeLevels }}
              </button>
              <button
                type="button"
                class="btn h-7 lg:h-6 min-h-0 text-[11px]"
                :class="
                  chartMode === 'spectrum'
                    ? 'btn-secondary'
                    : 'btn-ghost bg-base-200'
                "
                @click="chartMode = 'spectrum'"
              >
                {{ ui.chartModeSpectrum }}
              </button>
            </div>

            <div class="h-60 sm:h-64 lg:h-52 w-full">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <p class="text-[11px] text-base-content/70 leading-snug">
              {{ chartMode === "levels" ? ui.chartLevelsHint : ui.chartSpectrumHint }}
            </p>
          </div>
        </div>

        <!-- 3. Live Data Panel -->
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
            <!-- Current Quantum State Readouts -->
            <div class="grid grid-cols-2 gap-1.5 text-xs font-mono">
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataEnergy }} (E<sub>{{ currentN }}</sub>)
                </div>
                <div class="text-sm font-bold text-cyan-600 dark:text-cyan-400">
                  {{ currentEnergyEv.toFixed(2) }} eV
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataRadius }} (r<sub>{{ currentN }}</sub>)
                </div>
                <div class="text-sm font-bold text-amber-600 dark:text-amber-400">
                  {{ currentRadiusNm.toFixed(3) }} nm
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataSpeed }} (v<sub>{{ currentN }}</sub>)
                </div>
                <div class="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {{ (currentSpeedMs / 1e5).toFixed(2) }} ×10⁵
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataDeBroglie }} (λ<sub>dB</sub>)
                </div>
                <div class="text-sm font-bold text-violet-600 dark:text-violet-400">
                  {{ currentDeBroglieNm.toFixed(3) }} nm
                </div>
              </div>
            </div>

            <!-- Last Transition Summary -->
            <div class="rounded-lg bg-base-200/85 p-2 space-y-1 text-[11px] font-mono">
              <div class="flex items-center justify-between font-sans font-semibold text-xs mb-0.5">
                <span>{{ ui.lastTransitionTitle }}</span>
                <span
                  v-if="lastTransition"
                  class="badge badge-xs font-mono"
                  :class="lastTransition.bandClass"
                >
                  {{ lastTransition.bandLabel }}
                </span>
              </div>
              <template v-if="lastTransition">
                <div class="flex justify-between">
                  <span class="text-base-content/70 font-sans">{{ ui.dataTransition }}</span>
                  <span class="font-bold flex items-center gap-1">
                    <span
                      class="inline-block h-2 w-2 rounded-full"
                      :style="{ backgroundColor: lastTransition.colorHex }"
                    ></span>
                    {{ lastTransition.ni }} → {{ lastTransition.nf }}
                    <span class="text-[10px] opacity-75">
                      ({{ lastTransition.typeLabel }})
                    </span>
                  </span>
                </div>
                <div class="flex justify-between">
                  <span class="text-base-content/70 font-sans">{{ ui.dataSeries }}</span>
                  <span>{{ lastTransition.seriesName }} ({{ lastTransition.lineLabel }})</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-base-content/70 font-sans">{{ ui.dataDeltaE }} (|ΔE|)</span>
                  <span>{{ lastTransition.deltaEv.toFixed(3) }} eV</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-base-content/70 font-sans">{{ ui.dataWavelength }} (λ)</span>
                  <span>{{ formatWavelength(lastTransition.wavelengthNm) }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-base-content/70 font-sans">{{ ui.dataFrequency }} (f)</span>
                  <span>{{ (lastTransition.freqHz / 1e14).toFixed(2) }} ×10¹⁴ Hz</span>
                </div>
              </template>
              <div v-else class="text-base-content/55 font-sans py-1">
                {{ ui.noTransitionYet }}
              </div>
            </div>

            <!-- Transition History Log -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-[11px] font-semibold">
                <span class="text-base-content/75">
                  {{ ui.historyTitle }} ({{ transitionHistory.length }})
                </span>
                <button
                  v-if="transitionHistory.length > 0"
                  type="button"
                  class="btn btn-ghost h-5 min-h-0 px-1.5 text-[10px] text-error"
                  @click="clearHistory"
                >
                  {{ ui.clearHistory }}
                </button>
              </div>
              <div
                class="max-h-36 overflow-y-auto rounded-lg bg-base-200/70 border border-base-300 divide-y divide-base-300/70 text-[10px] font-mono"
              >
                <div
                  v-if="transitionHistory.length === 0"
                  class="p-2 text-center font-sans text-base-content/55"
                >
                  {{ ui.emptyHistory }}
                </div>
                <button
                  v-for="(entry, idx) in transitionHistory"
                  :key="`${entry.id}-${idx}`"
                  type="button"
                  class="w-full px-2 py-1 flex items-center justify-between gap-1.5 hover:bg-base-300/60 transition-colors text-left"
                  @click="triggerTransition(entry.ni, entry.nf)"
                >
                  <span class="flex items-center gap-1.5 min-w-0">
                    <span
                      class="inline-block h-2 w-2 rounded-full shrink-0"
                      :style="{ backgroundColor: entry.colorHex }"
                    ></span>
                    <span class="font-bold">{{ entry.ni }}→{{ entry.nf }}</span>
                    <span class="text-base-content/60 truncate">{{ entry.lineLabel }}</span>
                  </span>
                  <span class="shrink-0 text-right">
                    {{ formatWavelength(entry.wavelengthNm) }} ·
                    {{ entry.isEmission ? "−" : "+" }}{{ entry.deltaEv.toFixed(2) }}
                  </span>
                </button>
              </div>
            </div>

            <!-- Export CSV -->
            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full gap-1.5"
              :disabled="transitionHistory.length === 0"
              @click="exportCSV"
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
import Chart from "chart.js/auto";
import type { ChartConfiguration, Plugin } from "chart.js";
import type { LocalizedText } from "~/composables/useI18n";

type MobilePanelTab = "control" | "chart" | "data";
type SpectrumMode = "emission" | "absorption";
type OrbitScaleMode = "compressed" | "proportional";
type ChartMode = "levels" | "spectrum";
type SpectralBand = "uv" | "vis" | "ir";

interface TransitionRecord {
  id: number;
  ni: number;
  nf: number;
  isEmission: boolean;
  deltaEv: number;
  wavelengthNm: number;
  freqHz: number;
  seriesNf: number;
  seriesName: string;
  lineLabel: string;
  band: SpectralBand;
  bandLabel: string;
  bandClass: string;
  typeLabel: string;
  colorHex: string;
}

interface SpectralLineInfo {
  key: string;
  ni: number;
  nf: number;
  wavelengthNm: number;
  deltaEv: number;
  label: string;
  band: SpectralBand;
  colorHex: string;
  posPct: number;
  isLit: boolean;
  isActive: boolean;
}

interface PhotonPacket3D {
  group: THREE.Group;
  waveLine: THREE.Line;
  waveGeo: THREE.BufferGeometry;
  waveMat: THREE.LineBasicMaterial;
  coreMesh: THREE.Mesh;
  coreMat: THREE.MeshBasicMaterial;
  glowSprite: THREE.Sprite;
  glowMat: THREE.SpriteMaterial;
  kind: "emit" | "absorb" | "miss";
  targetNi: number;
  targetNf: number;
  wavelengthNm: number;
  colorHex: string;
  age: number;
  duration: number;
  start: THREE.Vector3;
  dir: THREE.Vector3;
  phaseOffset: number;
  kWave: number;
  resolved: boolean;
}

interface RippleEffect3D {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  duration: number;
  startScale: number;
  endScale: number;
}

// Physical Constants (Exact NIST values)
const E_GROUND_EV = 13.605693122994; // eV
const HC_EV_NM = 1239.841984; // eV·nm
const H_EV_S = 4.135667696e-15; // eV·s
const A0_NM = 0.0529177210903; // Bohr radius in nm
const V1_M_S = 2.18769126364e6; // Ground state orbital speed in m/s
const LEVELS = [1, 2, 3, 4, 5, 6, 7] as const;

// Layout constants
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

// Compressed orbit radii for clean visual clarity (n = 1..7)
const COMPRESSED_RADII = [0, 1.15, 1.9, 2.7, 3.55, 4.4, 5.25, 6.15];
// True proportional r_n ∝ n^2 scaling (1:4:9:16:25:36:49)
const PROPORTIONAL_UNIT = 0.165;

const GREEK = ["α", "β", "γ", "δ", "ε", "ζ"];

const energyOf = (n: number) => -E_GROUND_EV / (n * n);
const radiusNmOf = (n: number) => n * n * A0_NM;
const speedMsOf = (n: number) => V1_M_S / n;
const deBroglieNmOf = (n: number) => (2 * Math.PI * radiusNmOf(n)) / n;

function transitionWavelengthNm(n1: number, n2: number): number {
  const dE = Math.abs(energyOf(n1) - energyOf(n2));
  return dE > 0 ? HC_EV_NM / dE : Infinity;
}

function getBand(wlNm: number): SpectralBand {
  if (wlNm < 380) return "uv";
  if (wlNm <= 750) return "vis";
  return "ir";
}

// Accurate piecewise spectral RGB mapping (UV -> violet-magenta, IR -> deep crimson)
function wavelengthToHex(wlNm: number): string {
  if (wlNm < 380) {
    // UV: vivid violet-magenta
    return wlNm < 130 ? "#c084fc" : "#a855f7";
  }
  if (wlNm > 750) {
    // IR: deep crimson-rose
    return wlNm > 2000 ? "#9f1239" : "#e11d48";
  }

  let r = 0;
  let g = 0;
  let b = 0;
  if (wlNm >= 380 && wlNm < 440) {
    r = -(wlNm - 440) / (440 - 380);
    g = 0;
    b = 1;
  } else if (wlNm >= 440 && wlNm < 490) {
    r = 0;
    g = (wlNm - 440) / (490 - 440);
    b = 1;
  } else if (wlNm >= 490 && wlNm < 510) {
    r = 0;
    g = 1;
    b = -(wlNm - 510) / (510 - 490);
  } else if (wlNm >= 510 && wlNm < 580) {
    r = (wlNm - 510) / (580 - 510);
    g = 1;
    b = 0;
  } else if (wlNm >= 580 && wlNm < 645) {
    r = 1;
    g = -(wlNm - 645) / (645 - 580);
    b = 0;
  } else {
    r = 1;
    g = 0;
    b = 0;
  }

  let factor = 1;
  if (wlNm >= 380 && wlNm < 420) {
    factor = 0.45 + 0.55 * ((wlNm - 380) / (420 - 380));
  } else if (wlNm > 700 && wlNm <= 750) {
    factor = 0.45 + 0.55 * ((750 - wlNm) / (750 - 700));
  }

  const gamma = 0.8;
  const toByte = (v: number) =>
    v <= 0 ? 0 : Math.min(255, Math.round(255 * Math.pow(v * factor, gamma)));

  const rh = toByte(r).toString(16).padStart(2, "0");
  const gh = toByte(g).toString(16).padStart(2, "0");
  const bh = toByte(b).toString(16).padStart(2, "0");
  return `#${rh}${gh}${bh}`;
}

// Piecewise mapping for the spectrum bar (UV 0–28%, Visible 28–72%, IR 72–100%)
function wavelengthToBarPercent(wlNm: number): number {
  if (wlNm <= 380) {
    const t = (Math.max(88, wlNm) - 88) / (380 - 88);
    return 2 + t * 26;
  }
  if (wlNm <= 750) {
    const t = (wlNm - 380) / (750 - 380);
    return 28 + t * 44;
  }
  const logMin = Math.log10(750);
  const logMax = Math.log10(13000);
  const t = Math.min(1, Math.max(0, (Math.log10(wlNm) - logMin) / (logMax - logMin)));
  return 72 + t * 26;
}

function getSeriesLineLabel(lowerN: number, upperN: number): string {
  const idx = upperN - lowerN - 1;
  const greek = GREEK[idx] ?? `${upperN}→${lowerN}`;
  if (lowerN === 1) return `Ly${greek}`;
  if (lowerN === 2) return `H${greek}`;
  if (lowerN === 3) return `Pa${greek}`;
  if (lowerN === 4) return `Br${greek}`;
  if (lowerN === 5) return `Pf${greek}`;
  return `Hu${greek}`;
}

function formatWavelength(wlNm: number): string {
  if (wlNm >= 1000) return `${wlNm.toFixed(0)} nm`;
  return `${wlNm.toFixed(1)} nm`;
}

// i18n
const { locale, l } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "波耳氫原子能階躍遷與光譜 | PhySim",
        pageDesc:
          "互動式 3D 波耳氫原子模擬：點擊軌道直接激發電子、觀察光子波包發射與吸收、德布羅意駐波，並與能階階梯圖及萊曼／巴耳末／帕申光譜即時連動。",
        loadingEnv: "正在載入波耳氫原子 3D 實驗室...",
        hudTitle: "波耳氫原子",
        hudLevel: "能階",
        hudLast: "躍遷",
        hudClickHint: "點擊跳至",
        pause: "暫停",
        resume: "繼續",
        pauseTitle: "暫停動畫",
        resumeTitle: "繼續動畫",
        deBroglieShort: "駐波",
        deBroglieTitle: "切換德布羅意駐波視覺化 (2πr = nλ)",
        labels3d: "軌道標籤",
        resetCameraTitle: "重設視角",
        helpTitle: "說明與物理原理",
        orbitHint: "點擊軌道躍遷 · 拖曳旋轉 · 滾輪縮放",
        emissionSpectrumLabel: "發射光譜（暗底亮線）",
        absorptionSpectrumLabel: "吸收光譜（亮底暗線）",
        bandVisibleShort: "可見光 380–750 nm",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        spectrumModeLabel: "光譜模式",
        emissionMode: "發射光譜",
        absorptionMode: "吸收光譜",
        levelSelectLabel: "直接選擇能階",
        cascadeBtn: "躍遷回基態",
        randomBtn: "隨機躍遷",
        seriesPresetsLabel: "快速光譜系演示",
        stopSeries: "停止",
        specificTransitionLabel: "指定能階躍遷",
        fromLevel: "初態能階",
        toLevel: "末態能階",
        triggerTransitionBtn: "執行能階躍遷",
        laserLabel: "自訂光子波長雷射",
        laserCanAbsorb: "可共振吸收",
        laserWillMiss: "無法吸收（穿透）",
        firePhotonBtn: "發射光子",
        orbitScaleLabel: "軌道半徑比例",
        scaleCompressed: "壓縮清晰",
        speedScaleLabel: "公轉速度倍率",
        showAllSpectrumLines: "顯示全部參考譜線",
        resetAll: "重設模擬",
        dragResizeTitle: "拖曳調整側欄寬度",
        chartModeLevels: "能階階梯圖",
        chartModeSpectrum: "光譜線強度",
        chartLevelsHint:
          "能階間距隨 1/n² 向上急劇變密；箭頭顏色對應躍遷所釋放或吸收光子的真實波長（UV 以紫色、IR 以深紅表示）。",
        chartSpectrumHint:
          "橫軸採分段波長座標（UV / 可見光 / IR）。已觸發過的譜線會完整亮起，目前躍遷會加粗標示。",
        dataEnergy: "軌道能量",
        dataRadius: "波耳半徑",
        dataSpeed: "軌道速率",
        dataDeBroglie: "德布羅意波長",
        lastTransitionTitle: "最近一次躍遷",
        dataTransition: "躍遷路徑",
        dataSeries: "光譜系",
        dataDeltaE: "能量差",
        dataWavelength: "光子波長",
        dataFrequency: "光子頻率",
        noTransitionYet: "尚未發生躍遷，點擊軌道或光譜系按鈕開始。",
        historyTitle: "躍遷紀錄",
        clearHistory: "清除",
        emptyHistory: "尚無躍遷紀錄",
        exportCsv: "匯出紀錄 CSV",
        emitType: "發射",
        absorbType: "吸收",
        bandUV: "紫外光 UV",
        bandVis: "可見光",
        bandIR: "紅外光 IR",
        seriesLyman: "萊曼系",
        seriesBalmer: "巴耳末系",
        seriesPaschen: "帕申系",
        seriesBrackett: "布拉開系",
        seriesPfund: "蒲芬德系",
        seriesHumphreys: "亨弗瑞系",
        chartLevelsTitle: "氫原子能階圖 Eₙ = −13.6/n² (eV)",
        chartLevelsY: "能量 E (eV)",
        chartSpectrumTitle: "氫原子離散光譜線分布",
        chartSpectrumY: "相對強度",
        chartSpectrumX: "波長位置（UV 90–380 · 可見光 · IR 750+ nm）",
        statusEmit: (ni: number, nf: number, label: string, wl: string) =>
          `發射光子 ${label} (${ni}→${nf}) · λ = ${wl}`,
        statusAbsorb: (ni: number, nf: number, label: string, wl: string) =>
          `吸收光子 ${label} (${ni}→${nf}) · λ = ${wl}`,
        statusMiss: (wl: string, ev: string) =>
          `能量不符！${wl} (${ev} eV) 光子直接穿透原子`,
        helpModalTitle: "波耳氫原子能階躍遷模擬說明",
        helpOverview:
          "波耳於 1913 年提出氫原子量子化軌道模型，成功解釋了氫原子為何只發出不連續的亮線光譜。本模擬將「3D 軌道模型」、「能階階梯圖」與「發射／吸收光譜條」即時連動，幫助理解能量量子化與光譜系的由來。",
        helpEquationsTitle: "核心物理公式",
        helpEnergyNote:
          "氫原子允許的穩定能階為 n = 1, 2, 3, …，基態 n = 1 能量最低（−13.6 eV）。軌道半徑與 n² 成正比，速率與 1/n 成正比。",
        helpPhotonNote:
          "電子只能在不同能階之間「跳躍」。高能階掉回低能階時會發射能量為 ΔE 的光子；唯有能量恰等於兩能階差的光子才能被吸收並激發電子。",
        helpDeBroglieNote:
          "德布羅意駐波詮釋：電子圓周長必須恰好容納整數個物質波波長（建設性干涉），否則波會自我相消，因此軌道與能量必須量子化。",
        helpSeriesTitle: "主要氫原子光譜系",
        helpSeriesList: [
          "萊曼系（Lyman, nƒ = 1）：能量差最大，全數落在紫外光區（UV，91–122 nm）。",
          "巴耳末系（Balmer, nƒ = 2）：Hα (656 nm 紅)、Hβ (486 nm 青)、Hγ (434 nm 藍紫)、Hδ (410 nm 紫) 位於可見光區。",
          "帕申系（Paschen, nƒ = 3）、布拉開系（Brackett, nƒ = 4）、蒲芬德系（Pfund, nƒ = 5）：皆落在紅外光區（IR）。",
        ],
        helpControlsTitle: "互動操作建議",
        helpControls: [
          "直接在 3D 畫面中點擊任一軌道環（n = 1～7），即可立即觸發激發或躍遷動畫。",
          "切換「發射光譜／吸收光譜」，比較暗底亮線與連續光譜上的暗線缺口。",
          "點擊「萊曼系 / 巴耳末系 / 帕申系」快速播放整組光譜躍遷並一次點亮對應譜線。",
          "開啟「駐波」開關，觀察電子繞行軌道上恰有 n 個完整波長的德布羅意駐波。",
          "試著用「自訂光子波長雷射」射擊非共振波長的光子，親眼看見它直接穿透原子不被吸收！",
        ],
        helpModelNote:
          "視覺化補充：為方便辨識，預設採用「壓縮清晰」軌道間距，切換至「n²」可觀察真實 rₙ ∝ n² 比例。公轉角速度依 1/n³ 趨勢縮放以利肉眼觀察。UV 與 IR 光子在畫面中分別以紫色與深紅色標示。",
        close: "關閉",
      }
    : {
        pageTitle: "Bohr Hydrogen Atom Energy Levels & Spectra | PhySim",
        pageDesc:
          "Interactive 3D Bohr hydrogen atom simulation: click orbits to excite electrons, watch photon wave-packets emit and absorb, toggle de Broglie standing waves, and explore Lyman, Balmer, and Paschen spectral series.",
        loadingEnv: "Loading Bohr Hydrogen Atom 3D Lab...",
        hudTitle: "Bohr Hydrogen Atom",
        hudLevel: "Level",
        hudLast: "Jump",
        hudClickHint: "Click for",
        pause: "Pause",
        resume: "Resume",
        pauseTitle: "Pause animation",
        resumeTitle: "Resume animation",
        deBroglieShort: "Wave",
        deBroglieTitle: "Toggle de Broglie standing wave (2πr = nλ)",
        labels3d: "Orbit Labels",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Help & Physics Guide",
        orbitHint: "Click orbit to jump · Drag to rotate · Scroll to zoom",
        emissionSpectrumLabel: "Emission Spectrum (Bright Lines)",
        absorptionSpectrumLabel: "Absorption Spectrum (Dark Notches)",
        bandVisibleShort: "Visible 380–750 nm",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        spectrumModeLabel: "Spectrum Mode",
        emissionMode: "Emission",
        absorptionMode: "Absorption",
        levelSelectLabel: "Direct Level Select",
        cascadeBtn: "Cascade to n=1",
        randomBtn: "Random Jump",
        seriesPresetsLabel: "Quick Spectral Series",
        stopSeries: "Stop",
        specificTransitionLabel: "Specific Transition Picker",
        fromLevel: "Initial level",
        toLevel: "Final level",
        triggerTransitionBtn: "Trigger Transition",
        laserLabel: "Custom Photon Laser",
        laserCanAbsorb: "Resonant Match",
        laserWillMiss: "Passes Through",
        firePhotonBtn: "Fire Photon",
        orbitScaleLabel: "Orbit Radius Scale",
        scaleCompressed: "Compact",
        speedScaleLabel: "Orbital Speed",
        showAllSpectrumLines: "Show All Reference Lines",
        resetAll: "Reset Simulation",
        dragResizeTitle: "Drag to resize sidebar",
        chartModeLevels: "Energy Levels",
        chartModeSpectrum: "Spectrum Lines",
        chartLevelsHint:
          "Spacing shrinks rapidly as 1/n². Transition arrows are colored by the true emitted/absorbed wavelength (UV shown in violet, IR in crimson).",
        chartSpectrumHint:
          "Horizontal axis uses piecewise bands (UV / Visible / IR). Visited lines stay illuminated; the active jump is highlighted.",
        dataEnergy: "Energy",
        dataRadius: "Bohr Radius",
        dataSpeed: "Orbital Speed",
        dataDeBroglie: "de Broglie λ",
        lastTransitionTitle: "Last Transition",
        dataTransition: "Transition",
        dataSeries: "Series",
        dataDeltaE: "|ΔE|",
        dataWavelength: "Wavelength",
        dataFrequency: "Frequency",
        noTransitionYet: "No transition yet. Click an orbit or series button to begin.",
        historyTitle: "Transition Log",
        clearHistory: "Clear",
        emptyHistory: "No transitions recorded",
        exportCsv: "Export History CSV",
        emitType: "Emit",
        absorbType: "Absorb",
        bandUV: "UV",
        bandVis: "Visible",
        bandIR: "IR",
        seriesLyman: "Lyman",
        seriesBalmer: "Balmer",
        seriesPaschen: "Paschen",
        seriesBrackett: "Brackett",
        seriesPfund: "Pfund",
        seriesHumphreys: "Humphreys",
        chartLevelsTitle: "Hydrogen Energy Levels Eₙ = −13.6/n² (eV)",
        chartLevelsY: "Energy E (eV)",
        chartSpectrumTitle: "Hydrogen Discrete Spectral Lines",
        chartSpectrumY: "Relative Intensity",
        chartSpectrumX: "Wavelength Bands (UV 90–380 · Visible · IR 750+ nm)",
        statusEmit: (ni: number, nf: number, label: string, wl: string) =>
          `Emitted ${label} (${ni}→${nf}) · λ = ${wl}`,
        statusAbsorb: (ni: number, nf: number, label: string, wl: string) =>
          `Absorbed ${label} (${ni}→${nf}) · λ = ${wl}`,
        statusMiss: (wl: string, ev: string) =>
          `Not resonant! ${wl} (${ev} eV) photon passes straight through`,
        helpModalTitle: "Bohr Hydrogen Atom Simulation Guide",
        helpOverview:
          "Niels Bohr's 1913 quantized orbit model explained why heated hydrogen emits sharp, discrete spectral lines instead of a continuous rainbow. This lab synchronizes the 3D orbital model, energy-level staircase, and emission/absorption spectrum bar in real time.",
        helpEquationsTitle: "Core Equations",
        helpEnergyNote:
          "Allowed stationary states have n = 1, 2, 3, …. Ground state (n = 1) sits at −13.6 eV. Orbital radius scales as n² while speed falls as 1/n.",
        helpPhotonNote:
          "Electrons jump instantaneously between levels. Dropping downward emits a photon of energy ΔE; only a photon matching an exact energy gap to a higher level can be absorbed.",
        helpDeBroglieNote:
          "de Broglie standing wave condition: the orbit circumference must fit an integer number of matter wavelengths so the wave interferes constructively with itself.",
        helpSeriesTitle: "Hydrogen Spectral Series",
        helpSeriesList: [
          "Lyman (nƒ = 1): Largest energy drops, all in the ultraviolet (UV, 91–122 nm).",
          "Balmer (nƒ = 2): Hα (656 nm red), Hβ (486 nm cyan), Hγ (434 nm indigo), Hδ (410 nm violet) in the visible range.",
          "Paschen (nƒ = 3), Brackett (nƒ = 4), and Pfund (nƒ = 5): All in the infrared (IR).",
        ],
        helpControlsTitle: "Interactive Experiments",
        helpControls: [
          "Click any orbital ring (n = 1–7) right in the 3D viewport to trigger excitation or de-excitation.",
          "Toggle between Emission and Absorption spectra to compare bright lines against dark missing notches.",
          "Press Lyman, Balmer, or Paschen to animate the series and illuminate all lines on the spectrum bar.",
          "Enable the de Broglie standing wave overlay to see exactly n full wavelengths close around orbit n.",
          "Aim the Custom Photon Laser at a non-resonant wavelength to watch it pass straight through unabsorbed!",
        ],
        helpModelNote:
          "Visualization note: Compact orbit spacing is enabled by default for clarity; switch to n² to see true rₙ ∝ n² scaling. Orbital angular speed follows a softened 1/n³ visual curve. UV photons are tinted violet and IR photons crimson.",
        close: "Close",
      },
);

useHead(() => ({
  title: ui.value.pageTitle,
  meta: [{ name: "description", content: ui.value.pageDesc }],
}));

function seriesNameFor(nf: number): string {
  if (nf === 1) return ui.value.seriesLyman;
  if (nf === 2) return ui.value.seriesBalmer;
  if (nf === 3) return ui.value.seriesPaschen;
  if (nf === 4) return ui.value.seriesBrackett;
  if (nf === 5) return ui.value.seriesPfund;
  return ui.value.seriesHumphreys;
}

function bandInfo(band: SpectralBand) {
  if (band === "uv") return { label: ui.value.bandUV, cls: "badge-secondary" };
  if (band === "vis") return { label: ui.value.bandVis, cls: "badge-info" };
  return { label: ui.value.bandIR, cls: "badge-error" };
}

function buildTransitionRecord(
  id: number,
  ni: number,
  nf: number,
): TransitionRecord {
  const isEmission = ni > nf;
  const lower = Math.min(ni, nf);
  const upper = Math.max(ni, nf);
  const deltaEv = Math.abs(energyOf(ni) - energyOf(nf));
  const wavelengthNm = HC_EV_NM / deltaEv;
  const freqHz = deltaEv / H_EV_S;
  const band = getBand(wavelengthNm);
  const bi = bandInfo(band);
  return {
    id,
    ni,
    nf,
    isEmission,
    deltaEv,
    wavelengthNm,
    freqHz,
    seriesNf: lower,
    seriesName: seriesNameFor(lower),
    lineLabel: getSeriesLineLabel(lower, upper),
    band,
    bandLabel: bi.label,
    bandClass: bi.cls,
    typeLabel: isEmission ? ui.value.emitType : ui.value.absorbType,
    colorHex: wavelengthToHex(wavelengthNm),
  };
}

// Reactive State
const isClient = ref(false);
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

const sidebarWidth = ref(350);
const activeMobileTab = ref<MobilePanelTab>("control");
const showHelpModal = ref(false);

const isPlaying = ref(true);
const spectrumMode = ref<SpectrumMode>("emission");
const orbitScaleMode = ref<OrbitScaleMode>("compressed");
const chartMode = ref<ChartMode>("levels");
const showDeBroglie = ref(true);
const showOrbitLabels = ref(true);
const showAllSpectrumLines = ref(true);
const speedScale = ref(1.0);

const currentN = ref(2);
const displayRadius = ref(COMPRESSED_RADII[2]!);
const targetOrbitN = ref(2);
const hoveredOrbitN = ref<number | null>(null);

const pickerNi = ref(3);
const pickerNf = ref(2);
const customPhotonNm = ref(656);

const activeSeriesNf = ref<number | null>(null);
const isSequenceRunning = ref(false);

let nextRecordId = 1;
const transitionHistory = ref<TransitionRecord[]>([]);
const litLineKeys = ref<Set<string>>(new Set(["2-3"]));
const activeLineKey = ref<string | null>("2-3");

const statusState = ref<{
  kind: "emit" | "absorb" | "miss";
  ni?: number;
  nf?: number;
  label?: string;
  wlNm: number;
  energyEv: number;
} | null>(null);

// Quick spectral series definitions
const quickSeriesButtons = [
  {
    nf: 1,
    name: { en: "Lyman", "zh-TW": "萊曼系" } as LocalizedText,
    band: "UV",
    activeClass: "btn-secondary",
  },
  {
    nf: 2,
    name: { en: "Balmer", "zh-TW": "巴耳末系" } as LocalizedText,
    band: "VIS",
    activeClass: "btn-info",
  },
  {
    nf: 3,
    name: { en: "Paschen", "zh-TW": "帕申系" } as LocalizedText,
    band: "IR",
    activeClass: "btn-error",
  },
];

const laserQuickWavelengths = [
  { nm: 122, label: "122 Lyα" },
  { nm: 486, label: "486 Hβ" },
  { nm: 550, label: "550 Miss" },
  { nm: 656, label: "656 Hα" },
  { nm: 1875, label: "1875 Paα" },
];

// Computed Physics Readouts
const currentEnergyEv = computed(() => energyOf(currentN.value));
const currentRadiusNm = computed(() => radiusNmOf(currentN.value));
const currentSpeedMs = computed(() => speedMsOf(currentN.value));
const currentDeBroglieNm = computed(() => deBroglieNmOf(currentN.value));

const lastTransition = computed(() => {
  const first = transitionHistory.value[0];
  if (!first) return null;
  // Refresh localized text reactively when locale changes
  return buildTransitionRecord(first.id, first.ni, first.nf);
});

const pickerPreview = computed(() => {
  if (pickerNi.value === pickerNf.value) return null;
  return buildTransitionRecord(0, pickerNi.value, pickerNf.value);
});

// Check if custom laser wavelength matches any absorption transition FROM currentN
const laserMatchTarget = computed<number | null>(() => {
  const photonEv = HC_EV_NM / customPhotonNm.value;
  let bestN: number | null = null;
  let bestErr = Infinity;
  for (let f = currentN.value + 1; f <= 7; f++) {
    const gapEv = energyOf(f) - energyOf(currentN.value);
    const err = Math.abs(photonEv - gapEv);
    const tol = Math.max(0.06, gapEv * 0.025);
    if (err <= tol && err < bestErr) {
      bestErr = err;
      bestN = f;
    }
  }
  return bestN;
});

const statusBanner = computed(() => {
  const s = statusState.value;
  if (!s) return null;
  const wl = formatWavelength(s.wlNm);
  if (s.kind === "emit") {
    return {
      icon: "lucide:sparkles",
      text: ui.value.statusEmit(s.ni ?? 0, s.nf ?? 0, s.label ?? "", wl),
      className: "bg-slate-900/85 text-amber-200 border-amber-400/40",
    };
  }
  if (s.kind === "absorb") {
    return {
      icon: "lucide:zap",
      text: ui.value.statusAbsorb(s.ni ?? 0, s.nf ?? 0, s.label ?? "", wl),
      className: "bg-slate-900/85 text-cyan-200 border-cyan-400/40",
    };
  }
  return {
    icon: "lucide:arrow-right",
    text: ui.value.statusMiss(wl, s.energyEv.toFixed(2)),
    className: "bg-slate-900/85 text-rose-200 border-rose-400/45",
  };
});

// All relevant spectral lines for the bar (Lyman, Balmer, Paschen, Brackett)
const allSpectralLines = computed<SpectralLineInfo[]>(() => {
  const lines: SpectralLineInfo[] = [];
  for (let lower = 1; lower <= 5; lower++) {
    for (let upper = lower + 1; upper <= 7; upper++) {
      const key = `${lower}-${upper}`;
      const wl = transitionWavelengthNm(lower, upper);
      const dE = Math.abs(energyOf(upper) - energyOf(lower));
      lines.push({
        key,
        ni: upper,
        nf: lower,
        wavelengthNm: wl,
        deltaEv: dE,
        label: getSeriesLineLabel(lower, upper),
        band: getBand(wl),
        colorHex: wavelengthToHex(wl),
        posPct: wavelengthToBarPercent(wl),
        isLit: litLineKeys.value.has(key),
        isActive: activeLineKey.value === key,
      });
    }
  }
  return lines;
});

const spectrumDisplayLines = computed(() => {
  if (showAllSpectrumLines.value) return allSpectralLines.value;
  return allSpectralLines.value.filter((ln) => ln.isLit || ln.isActive);
});

const spectrumBarBackground = computed(() => {
  if (spectrumMode.value === "emission") {
    return {
      background:
        "linear-gradient(to right, #090612 0%, #0d081c 28%, #020617 28%, #020617 72%, #13060a 72%, #0d0407 100%)",
    };
  }
  // Absorption continuum background
  return {
    background:
      "linear-gradient(to right, #4c1d95 0%, #7c3aed 26%, #6d28d9 28%, #4f46e5 34%, #2563eb 40%, #06b6d4 45%, #22c55e 52%, #eab308 58%, #f97316 63%, #ef4444 69%, #b91c1c 72%, #9f1239 85%, #4c0519 100%)",
  };
});

// Helper: Orbit visual radius
function orbitRadiusOf(n: number): number {
  if (orbitScaleMode.value === "proportional") {
    return n * n * PROPORTIONAL_UNIT;
  }
  return COMPRESSED_RADII[n] ?? n;
}

// Three.js Variables
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let animFrameId: number | null = null;
let lastFrameTime = 0;

let nucleusGroup: THREE.Group | null = null;
let nucleusCoreMesh: THREE.Mesh | null = null;
let nucleusHaloSprite: THREE.Sprite | null = null;
let nucleusLight: THREE.PointLight | null = null;
let starsPoints: THREE.Points | null = null;

interface OrbitVisual {
  n: number;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  hitMesh: THREE.Mesh;
  labelSprite: THREE.Sprite;
  labelMat: THREE.SpriteMaterial;
}
const orbitVisuals: OrbitVisual[] = [];

let electronGroup: THREE.Group | null = null;
let electronCoreMesh: THREE.Mesh | null = null;
let electronHaloSprite: THREE.Sprite | null = null;
let electronTrailLine: THREE.Line | null = null;
let electronTrailGeo: THREE.BufferGeometry | null = null;
const TRAIL_POINTS = 48;
const trailHistory: THREE.Vector3[] = [];
let electronAngle = 0.6;

// de Broglie standing wave objects
const WAVE_SEGMENTS = 192;
let deBroglieWaveLine: THREE.Line | null = null;
let deBroglieWaveGeo: THREE.BufferGeometry | null = null;
let deBroglieWaveMat: THREE.LineBasicMaterial | null = null;
let deBroglieGhostLine: THREE.Line | null = null;
let deBroglieGhostGeo: THREE.BufferGeometry | null = null;
let deBroglieGhostMat: THREE.LineBasicMaterial | null = null;
let standingWavePhase = 0;

// Dynamic effects
const photons: PhotonPacket3D[] = [];
const ripples: RippleEffect3D[] = [];
const disposableTextures: THREE.Texture[] = [];
const disposableGeos: THREE.BufferGeometry[] = [];
const disposableMats: THREE.Material[] = [];

let sharedGlowTexture: THREE.CanvasTexture | null = null;
let sharedPhotonCoreGeo: THREE.SphereGeometry | null = null;
let sharedRippleGeo: THREE.TorusGeometry | null = null;

const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

function createRadialGlowTexture(
  innerColor: string,
  midColor: string,
  outerColor: string,
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.32, midColor);
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  disposableTextures.push(tex);
  return tex;
}

function createTextSpriteTexture(text: string, color: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 48;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = "700 24px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(7, 16, 31, 0.72)";
  const rw = 84;
  const rh = 34;
  const rx = (canvas.width - rw) / 2;
  const ry = (canvas.height - rh) / 2;
  ctx.beginPath();
  ctx.roundRect(rx, ry, rw, rh, 10);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);
  const tex = new THREE.CanvasTexture(canvas);
  disposableTextures.push(tex);
  return tex;
}

function getElectronWorldPos(): THREE.Vector3 {
  const r = displayRadius.value;
  return new THREE.Vector3(
    Math.cos(electronAngle) * r,
    0,
    Math.sin(electronAngle) * r,
  );
}

function spawnRipple(radius: number, colorHex: string, expandRatio = 1.45) {
  if (!scene || !sharedRippleGeo) return;
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(sharedRippleGeo, mat);
  mesh.rotation.x = Math.PI / 2;
  mesh.scale.setScalar(radius);
  scene.add(mesh);
  ripples.push({
    mesh,
    mat,
    age: 0,
    duration: 0.65,
    startScale: Math.max(0.18, radius),
    endScale: Math.max(0.45, radius * expandRatio),
  });
}

function spawnPhotonPacket(
  kind: "emit" | "absorb" | "miss",
  wavelengthNm: number,
  targetNi: number,
  targetNf: number,
) {
  if (!scene || !sharedGlowTexture || !sharedPhotonCoreGeo) return;
  const colorHex = wavelengthToHex(wavelengthNm);
  const color = new THREE.Color(colorHex);

  const group = new THREE.Group();
  const segCount = 56;
  const positions = new Float32Array((segCount + 1) * 3);
  const waveGeo = new THREE.BufferGeometry();
  waveGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const waveMat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: kind === "miss" ? 0.62 : 0.98,
    blending: THREE.AdditiveBlending,
  });
  const waveLine = new THREE.Line(waveGeo, waveMat);
  group.add(waveLine);

  const coreMat = new THREE.MeshBasicMaterial({
    color: kind === "miss" ? color : 0xffffff,
    transparent: true,
    opacity: kind === "miss" ? 0.72 : 0.95,
  });
  const coreMesh = new THREE.Mesh(sharedPhotonCoreGeo, coreMat);
  coreMesh.scale.setScalar(kind === "miss" ? 0.75 : 1.0);
  group.add(coreMesh);

  const glowMat = new THREE.SpriteMaterial({
    map: sharedGlowTexture,
    color,
    transparent: true,
    opacity: kind === "miss" ? 0.5 : 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glowSprite = new THREE.Sprite(glowMat);
  glowSprite.scale.setScalar(kind === "miss" ? 0.75 : 1.05);
  group.add(glowSprite);

  const ePos = getElectronWorldPos();
  const radialDir = ePos.lengthSq() > 0.001
    ? ePos.clone().normalize()
    : new THREE.Vector3(1, 0, 0);
  const outerDist = Math.max(7.6, orbitRadiusOf(7) + 2.4);

  let start = new THREE.Vector3();
  let dir = new THREE.Vector3();
  let duration = 0.85;

  if (kind === "emit") {
    // Tilt slightly upward for gorgeous 3D visibility
    dir = radialDir.clone().add(new THREE.Vector3(0, 0.22, 0)).normalize();
    start = ePos.clone();
    duration = 0.9;
  } else if (kind === "absorb") {
    // Come in from outer space toward electron
    const sideAngle = electronAngle + 0.35;
    dir = new THREE.Vector3(-Math.cos(sideAngle), -0.18, -Math.sin(sideAngle)).normalize();
    start = ePos.clone().addScaledVector(dir, -outerDist * 0.85);
    duration = 0.72;
  } else {
    // Non-resonant photon passes straight past the atom unabsorbed
    const angle = Math.PI * 0.14;
    dir = new THREE.Vector3(Math.cos(angle), 0.06, Math.sin(angle)).normalize();
    start = new THREE.Vector3(0, 0.15, 0)
      .addScaledVector(dir, -outerDist)
      .add(new THREE.Vector3(-0.35, 0, 1.1));
    duration = 1.15;
  }

  // Higher energy photon => tighter spatial ripples
  const energyEv = HC_EV_NM / wavelengthNm;
  const kWave = Math.min(18, Math.max(4.5, 4.5 + energyEv * 1.15));

  scene.add(group);
  photons.push({
    group,
    waveLine,
    waveGeo,
    waveMat,
    coreMesh,
    coreMat,
    glowSprite,
    glowMat,
    kind,
    targetNi,
    targetNf,
    wavelengthNm,
    colorHex,
    age: 0,
    duration,
    start,
    dir,
    phaseOffset: Math.random() * Math.PI * 2,
    kWave,
    resolved: false,
  });
}

function recordTransition(ni: number, nf: number) {
  const rec = buildTransitionRecord(nextRecordId++, ni, nf);
  transitionHistory.value = [rec, ...transitionHistory.value.slice(0, 39)];
  const key = `${Math.min(ni, nf)}-${Math.max(ni, nf)}`;
  const nextSet = new Set(litLineKeys.value);
  nextSet.add(key);
  litLineKeys.value = nextSet;
  activeLineKey.value = key;
  statusState.value = {
    kind: rec.isEmission ? "emit" : "absorb",
    ni,
    nf,
    label: rec.lineLabel,
    wlNm: rec.wavelengthNm,
    energyEv: rec.deltaEv,
  };
  updateChart();
}

function triggerTransition(ni: number, nf: number) {
  if (ni === nf) return;
  const validNi = Math.max(1, Math.min(7, ni));
  const validNf = Math.max(1, Math.min(7, nf));
  if (validNi === validNf) return;

  // Align electron immediately if jumping from a different starting orbit
  if (currentN.value !== validNi) {
    currentN.value = validNi;
    targetOrbitN.value = validNi;
    displayRadius.value = orbitRadiusOf(validNi);
    trailHistory.length = 0;
  }

  const wl = transitionWavelengthNm(validNi, validNf);
  const colorHex = wavelengthToHex(wl);

  if (validNi > validNf) {
    // Emission: electron drops immediately and shoots photon outward
    currentN.value = validNf;
    targetOrbitN.value = validNf;
    spawnRipple(orbitRadiusOf(validNi), colorHex, 1.38);
    spawnPhotonPacket("emit", wl, validNi, validNf);
    recordTransition(validNi, validNf);
  } else {
    // Absorption: photon flies in first, hits electron, then electron jumps up!
    spawnPhotonPacket("absorb", wl, validNi, validNf);
    recordTransition(validNi, validNf);
  }

  updateOrbitVisuals();
}

function jumpToLevel(n: number) {
  if (n === currentN.value) return;
  stopSeriesPlayback();
  activeSeriesNf.value = null;
  triggerTransition(currentN.value, n);
}

function triggerSpecificTransition() {
  if (pickerNi.value === pickerNf.value) return;
  stopSeriesPlayback();
  activeSeriesNf.value = null;
  triggerTransition(pickerNi.value, pickerNf.value);
}

function shootCustomPhoton(wlNm: number) {
  stopSeriesPlayback();
  activeSeriesNf.value = null;
  const target = laserMatchTarget.value;
  if (target !== null && wlNm === customPhotonNm.value) {
    spectrumMode.value = "absorption";
    triggerTransition(currentN.value, target);
    return;
  }
  // Check arbitrary wavelength against currentN
  const photonEv = HC_EV_NM / wlNm;
  let matchedN: number | null = null;
  let bestErr = Infinity;
  for (let f = currentN.value + 1; f <= 7; f++) {
    const gapEv = energyOf(f) - energyOf(currentN.value);
    const err = Math.abs(photonEv - gapEv);
    const tol = Math.max(0.06, gapEv * 0.025);
    if (err <= tol && err < bestErr) {
      bestErr = err;
      matchedN = f;
    }
  }
  if (matchedN !== null) {
    spectrumMode.value = "absorption";
    triggerTransition(currentN.value, matchedN);
  } else {
    spawnPhotonPacket("miss", wlNm, currentN.value, currentN.value);
    statusState.value = {
      kind: "miss",
      wlNm,
      energyEv: photonEv,
    };
  }
}

function setSpectrumMode(mode: SpectrumMode) {
  spectrumMode.value = mode;
  updateChart();
}

function fireRandomTransition() {
  stopSeriesPlayback();
  activeSeriesNf.value = null;
  const others = LEVELS.filter((n) => n !== currentN.value);
  const next = others[Math.floor(Math.random() * others.length)]!;
  triggerTransition(currentN.value, next);
}

// Series / Cascade Playback Queue
let sequenceTimers: ReturnType<typeof setTimeout>[] = [];

function stopSeriesPlayback() {
  for (const t of sequenceTimers) clearTimeout(t);
  sequenceTimers = [];
  isSequenceRunning.value = false;
}

function cascadeToGround() {
  stopSeriesPlayback();
  activeSeriesNf.value = null;
  if (currentN.value <= 1) return;
  spectrumMode.value = "emission";
  isSequenceRunning.value = true;
  const steps: Array<[number, number]> = [];
  for (let lv = currentN.value; lv > 1; lv--) {
    steps.push([lv, lv - 1]);
  }
  steps.forEach(([ni, nf], idx) => {
    const t = setTimeout(() => {
      triggerTransition(ni, nf);
      if (idx === steps.length - 1) isSequenceRunning.value = false;
    }, idx * 820);
    sequenceTimers.push(t);
  });
}

function playSeries(nf: number) {
  stopSeriesPlayback();
  activeSeriesNf.value = nf;
  isSequenceRunning.value = true;

  // Light up the series lines progressively
  const uppers: number[] = [];
  for (let u = nf + 1; u <= 7; u++) uppers.push(u);

  const isAbsorb = spectrumMode.value === "absorption";
  const delayMs = 780;

  uppers.forEach((upper, idx) => {
    const t = setTimeout(() => {
      if (isAbsorb) {
        triggerTransition(nf, upper);
      } else {
        triggerTransition(upper, nf);
      }
      if (idx === uppers.length - 1) {
        isSequenceRunning.value = false;
      }
    }, idx * delayMs);
    sequenceTimers.push(t);
  });
}

function clearHistory() {
  transitionHistory.value = [];
  litLineKeys.value = new Set();
  activeLineKey.value = null;
  statusState.value = null;
  updateChart();
}

function resetSimulation() {
  stopSeriesPlayback();
  activeSeriesNf.value = null;
  spectrumMode.value = "emission";
  orbitScaleMode.value = "compressed";
  showDeBroglie.value = true;
  showOrbitLabels.value = true;
  showAllSpectrumLines.value = true;
  speedScale.value = 1.0;
  currentN.value = 2;
  targetOrbitN.value = 2;
  displayRadius.value = orbitRadiusOf(2);
  trailHistory.length = 0;
  clearDynamicEffects();
  transitionHistory.value = [];
  litLineKeys.value = new Set(["2-3"]);
  activeLineKey.value = "2-3";
  statusState.value = null;
  updateOrbitVisuals();
  resetCameraView();
  updateChart();
}

function exportCSV() {
  if (transitionHistory.value.length === 0) return;
  const header =
    "n_i,n_f,mode,series,line,band,delta_E_eV,wavelength_nm,frequency_THz\n";
  const rows = transitionHistory.value
    .slice()
    .reverse()
    .map((r) => {
      const mode = r.isEmission ? "emission" : "absorption";
      const freqTHz = r.freqHz / 1e12;
      return `${r.ni},${r.nf},${mode},${r.seriesName},${r.lineLabel},${r.band},${r.deltaEv.toFixed(4)},${r.wavelengthNm.toFixed(2)},${freqTHz.toFixed(2)}`;
    })
    .join("\n");
  const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "bohr-hydrogen-transitions.csv";
  a.click();
  URL.revokeObjectURL(url);
}

// Clear dynamic photons & ripples
function clearDynamicEffects() {
  if (!scene) return;
  for (const p of photons) {
    scene.remove(p.group);
    p.waveGeo.dispose();
    p.waveMat.dispose();
    p.coreMat.dispose();
    p.glowMat.dispose();
  }
  photons.length = 0;

  for (const r of ripples) {
    scene.remove(r.mesh);
    r.mat.dispose();
  }
  ripples.length = 0;
}

// Update orbit visuals (scale, active highlight, hover state, labels)
function updateOrbitVisuals() {
  for (const ov of orbitVisuals) {
    const r = orbitRadiusOf(ov.n);
    ov.ringMesh.scale.setScalar(r);
    ov.hitMesh.scale.setScalar(r);
    ov.labelSprite.position.set(r + 0.25, 0.28, 0);
    ov.labelSprite.visible = showOrbitLabels.value;

    const isActive = ov.n === currentN.value;
    const isHover = ov.n === hoveredOrbitN.value;
    if (isActive) {
      ov.ringMat.color.set("#38bdf8");
      ov.ringMat.opacity = 0.92;
      ov.labelMat.opacity = 1.0;
    } else if (isHover) {
      ov.ringMat.color.set("#facc15");
      ov.ringMat.opacity = 0.88;
      ov.labelMat.opacity = 0.95;
    } else {
      ov.ringMat.color.set("#64748b");
      ov.ringMat.opacity = 0.36;
      ov.labelMat.opacity = 0.65;
    }
  }

  // Scale nucleus gently in proportional mode so n=1 remains clearly outside proton
  if (nucleusCoreMesh && nucleusHaloSprite) {
    const isProp = orbitScaleMode.value === "proportional";
    nucleusCoreMesh.scale.setScalar(isProp ? 0.38 : 1.0);
    nucleusHaloSprite.scale.setScalar(isProp ? 0.72 : 1.65);
  }
  if (electronCoreMesh && electronHaloSprite) {
    const isProp = orbitScaleMode.value === "proportional";
    electronCoreMesh.scale.setScalar(isProp ? 0.65 : 1.0);
    electronHaloSprite.scale.setScalar(isProp ? 0.6 : 1.05);
  }

  if (deBroglieWaveLine && deBroglieGhostLine) {
    deBroglieWaveLine.visible = showDeBroglie.value;
    deBroglieGhostLine.visible = showDeBroglie.value;
  }
}

// Camera Reset with aspect-ratio pull-back
function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.3, 1.2 / Math.max(0.45, aspect)) : 1;
  const baseDist = orbitScaleMode.value === "proportional" ? 19.5 : 15.0;
  const dist = Math.min(controls.maxDistance * 0.9, baseDist * aspectScale);
  camera.position.set(0, dist * 0.56, dist * 0.86);
  controls.target.set(0, 0, 0);
  controls.update();
}

// Orbit Raycasting Interaction
function getHitOrbit(event: PointerEvent): number | null {
  if (!canvasRef.value || !camera || orbitVisuals.length === 0) return null;
  const rect = canvasRef.value.getBoundingClientRect();
  pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObjects(
    orbitVisuals.map((o) => o.hitMesh),
    false,
  );
  if (hits.length === 0) return null;
  const hitObj = hits[0]!.object;
  const found = orbitVisuals.find((o) => o.hitMesh === hitObj);
  return found ? found.n : null;
}

function onCanvasPointerMove(event: PointerEvent) {
  const n = getHitOrbit(event);
  if (n !== hoveredOrbitN.value) {
    hoveredOrbitN.value = n;
    updateOrbitVisuals();
  }
}

function onCanvasPointerDown(event: PointerEvent) {
  pointerDownPos = { x: event.clientX, y: event.clientY };
}

function onCanvasPointerUp(event: PointerEvent) {
  const dx = event.clientX - pointerDownPos.x;
  const dy = event.clientY - pointerDownPos.y;
  // Distinguish click from OrbitControls drag
  if (Math.hypot(dx, dy) > 6) return;
  const n = getHitOrbit(event);
  if (n !== null && n !== currentN.value) {
    jumpToLevel(n);
  }
}

// Initialize Three.js Scene
function initThree() {
  if (!canvasContainer.value || !canvasRef.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color("#07101f");

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 160);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 4;
  controls.maxDistance = 42;

  // Lighting
  const ambient = new THREE.AmbientLight(0x94a3b8, 0.65);
  scene.add(ambient);
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.1);
  keyLight.position.set(8, 12, 10);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
  rimLight.position.set(-10, -4, -8);
  scene.add(rimLight);

  // Subtle background starfield
  const starCount = 360;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const rad = 24 + Math.random() * 44;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = rad * Math.cos(phi);
    starPos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xcbd5e1,
    size: 0.14,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  starsPoints = new THREE.Points(starGeo, starMat);
  scene.add(starsPoints);
  disposableGeos.push(starGeo);
  disposableMats.push(starMat);

  // Shared glow textures & geometries
  sharedGlowTexture = createRadialGlowTexture(
    "rgba(255,255,255,1)",
    "rgba(255,255,255,0.45)",
    "rgba(255,255,255,0)",
  );
  sharedPhotonCoreGeo = new THREE.SphereGeometry(0.11, 14, 14);
  sharedRippleGeo = new THREE.TorusGeometry(1, 0.032, 10, 80);
  disposableGeos.push(sharedPhotonCoreGeo, sharedRippleGeo);

  // Central Glowing Proton Nucleus
  nucleusGroup = new THREE.Group();
  const nucGeo = new THREE.SphereGeometry(0.32, 28, 28);
  const nucMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.2,
    roughness: 0.25,
    metalness: 0.15,
  });
  nucleusCoreMesh = new THREE.Mesh(nucGeo, nucMat);
  nucleusGroup.add(nucleusCoreMesh);
  disposableGeos.push(nucGeo);
  disposableMats.push(nucMat);

  const nucHaloMat = new THREE.SpriteMaterial({
    map: sharedGlowTexture,
    color: 0xfb923c,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  nucleusHaloSprite = new THREE.Sprite(nucHaloMat);
  nucleusHaloSprite.scale.setScalar(1.65);
  nucleusGroup.add(nucleusHaloSprite);
  disposableMats.push(nucHaloMat);

  nucleusLight = new THREE.PointLight(0xfb923c, 1.8, 12);
  nucleusGroup.add(nucleusLight);
  scene.add(nucleusGroup);

  // Concentric Quantized Orbit Rings (n = 1..7)
  const unitRingGeo = new THREE.TorusGeometry(1, 0.011, 10, 128);
  const unitHitGeo = new THREE.TorusGeometry(1, 0.12, 8, 64);
  disposableGeos.push(unitRingGeo, unitHitGeo);

  for (const n of LEVELS) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x64748b,
      transparent: true,
      opacity: 0.36,
    });
    const ringMesh = new THREE.Mesh(unitRingGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    scene.add(ringMesh);
    disposableMats.push(ringMat);

    const hitMat = new THREE.MeshBasicMaterial({
      visible: false,
    });
    const hitMesh = new THREE.Mesh(unitHitGeo, hitMat);
    hitMesh.rotation.x = Math.PI / 2;
    scene.add(hitMesh);
    disposableMats.push(hitMat);

    const labelTex = createTextSpriteTexture(`n=${n}`, "#bae6fd");
    const labelMat = new THREE.SpriteMaterial({
      map: labelTex,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
    const labelSprite = new THREE.Sprite(labelMat);
    labelSprite.scale.set(0.82, 0.31, 1);
    scene.add(labelSprite);
    disposableMats.push(labelMat);

    orbitVisuals.push({ n, ringMesh, ringMat, hitMesh, labelSprite, labelMat });
  }

  // Orbiting Electron + Glow Halo
  electronGroup = new THREE.Group();
  const eGeo = new THREE.SphereGeometry(0.145, 20, 20);
  const eMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.6,
    roughness: 0.15,
    metalness: 0.2,
  });
  electronCoreMesh = new THREE.Mesh(eGeo, eMat);
  electronGroup.add(electronCoreMesh);
  disposableGeos.push(eGeo);
  disposableMats.push(eMat);

  const eHaloMat = new THREE.SpriteMaterial({
    map: sharedGlowTexture,
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  electronHaloSprite = new THREE.Sprite(eHaloMat);
  electronHaloSprite.scale.setScalar(1.05);
  electronGroup.add(electronHaloSprite);
  disposableMats.push(eHaloMat);
  scene.add(electronGroup);

  // Electron Trail Ribbon
  electronTrailGeo = new THREE.BufferGeometry();
  const trailPositions = new Float32Array(TRAIL_POINTS * 3);
  electronTrailGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(trailPositions, 3),
  );
  const trailMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
  });
  electronTrailLine = new THREE.Line(electronTrailGeo, trailMat);
  scene.add(electronTrailLine);
  disposableGeos.push(electronTrailGeo);
  disposableMats.push(trailMat);

  // de Broglie Standing Wave Ring + Node Ghost Envelope
  deBroglieWaveGeo = new THREE.BufferGeometry();
  deBroglieWaveGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array((WAVE_SEGMENTS + 1) * 3), 3),
  );
  deBroglieWaveMat = new THREE.LineBasicMaterial({
    color: 0xc084fc,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
  });
  deBroglieWaveLine = new THREE.Line(deBroglieWaveGeo, deBroglieWaveMat);
  scene.add(deBroglieWaveLine);
  disposableGeos.push(deBroglieWaveGeo);
  disposableMats.push(deBroglieWaveMat);

  deBroglieGhostGeo = new THREE.BufferGeometry();
  deBroglieGhostGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array((WAVE_SEGMENTS + 1) * 3), 3),
  );
  deBroglieGhostMat = new THREE.LineBasicMaterial({
    color: 0x818cf8,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
  });
  deBroglieGhostLine = new THREE.Line(deBroglieGhostGeo, deBroglieGhostMat);
  scene.add(deBroglieGhostLine);
  disposableGeos.push(deBroglieGhostGeo);
  disposableMats.push(deBroglieGhostMat);

  displayRadius.value = orbitRadiusOf(currentN.value);
  updateOrbitVisuals();
  resetCameraView();
  updateChart();

  lastFrameTime = performance.now();
  animate(lastFrameTime);
}

function updateDeBroglieWave(radius: number, n: number, dt: number) {
  if (!deBroglieWaveGeo || !deBroglieGhostGeo || !showDeBroglie.value) return;
  standingWavePhase += dt * (4.2 / Math.sqrt(n));
  const osc = Math.cos(standingWavePhase);
  const amp = orbitScaleMode.value === "proportional"
    ? Math.max(0.05, Math.min(0.45, radius * 0.14))
    : 0.14 + Math.min(0.18, radius * 0.025);

  const wPos = deBroglieWaveGeo.attributes.position as THREE.BufferAttribute;
  const gPos = deBroglieGhostGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i <= WAVE_SEGMENTS; i++) {
    const theta = (i / WAVE_SEGMENTS) * Math.PI * 2;
    const mod = Math.sin(n * theta);
    const rw = radius + amp * mod * osc;
    const rg = radius - amp * mod * osc;
    wPos.setXYZ(i, Math.cos(theta) * rw, 0.02, Math.sin(theta) * rw);
    gPos.setXYZ(i, Math.cos(theta) * rg, 0.02, Math.sin(theta) * rg);
  }
  wPos.needsUpdate = true;
  gPos.needsUpdate = true;
}

function updatePhotons(dt: number) {
  if (!scene) return;
  const ePos = getElectronWorldPos();
  for (let i = photons.length - 1; i >= 0; i--) {
    const p = photons[i]!;
    p.age += dt;
    const progress = Math.min(1, p.age / p.duration);

    let center = new THREE.Vector3();
    let fade = 1;

    if (p.kind === "emit") {
      const travelDist = Math.max(8.5, orbitRadiusOf(7) + 2.8);
      center = p.start.clone().addScaledVector(p.dir, progress * travelDist);
      fade = progress > 0.72 ? 1 - (progress - 0.72) / 0.28 : 1;
    } else if (p.kind === "absorb") {
      center = p.start.clone().lerp(ePos, progress);
      if (progress >= 1 && !p.resolved) {
        p.resolved = true;
        currentN.value = p.targetNf;
        targetOrbitN.value = p.targetNf;
        spawnRipple(orbitRadiusOf(p.targetNi), p.colorHex, 1.55);
        updateOrbitVisuals();
      }
    } else {
      const span = Math.max(15.2, orbitRadiusOf(7) * 2 + 5.0);
      center = p.start.clone().addScaledVector(p.dir, progress * span);
      fade = progress < 0.1
        ? progress / 0.1
        : progress > 0.85
          ? (1 - progress) / 0.15
          : 1;
    }

    // Build oscillating wave-packet ribbon around photon center
    const up = new THREE.Vector3(0, 1, 0);
    const perp = new THREE.Vector3().crossVectors(p.dir, up);
    if (perp.lengthSq() < 0.001) perp.set(0, 0, 1);
    perp.normalize();

    const posAttr = p.waveGeo.attributes.position as THREE.BufferAttribute;
    const count = posAttr.count - 1;
    const packetLen = 1.65;
    const amp = p.kind === "miss" ? 0.16 : 0.22;

    for (let s = 0; s <= count; s++) {
      const u = s / count; // 0..1 along wave packet
      const along = (u - 0.5) * packetLen;
      const envelope = Math.sin(Math.PI * u);
      const osc = Math.sin(p.kWave * along * 1.4 - p.age * 16 + p.phaseOffset);
      const pt = center
        .clone()
        .addScaledVector(p.dir, along)
        .addScaledVector(perp, amp * envelope * osc);
      posAttr.setXYZ(s, pt.x, pt.y, pt.z);
    }
    posAttr.needsUpdate = true;

    p.coreMesh.position.copy(center);
    p.glowSprite.position.copy(center);
    p.waveMat.opacity = fade * (p.kind === "miss" ? 0.62 : 0.98);
    p.coreMat.opacity = fade * (p.kind === "miss" ? 0.7 : 0.95);
    p.glowMat.opacity = fade * (p.kind === "miss" ? 0.45 : 0.9);

    if (p.age >= p.duration) {
      scene.remove(p.group);
      p.waveGeo.dispose();
      p.waveMat.dispose();
      p.coreMat.dispose();
      p.glowMat.dispose();
      photons.splice(i, 1);
    }
  }
}

function updateRipples(dt: number) {
  if (!scene) return;
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i]!;
    r.age += dt;
    const t = Math.min(1, r.age / r.duration);
    const eased = 1 - Math.pow(1 - t, 3);
    r.mesh.scale.setScalar(r.startScale + (r.endScale - r.startScale) * eased);
    r.mat.opacity = (1 - t) * 0.85;
    if (r.age >= r.duration) {
      scene.remove(r.mesh);
      r.mat.dispose();
      ripples.splice(i, 1);
    }
  }
}

function animate(now: number) {
  animFrameId = requestAnimationFrame(animate);
  const rawDt = (now - lastFrameTime) / 1000;
  lastFrameTime = now;
  const dt = Math.min(0.05, Math.max(0.001, rawDt));

  if (isPlaying.value) {
    // Smooth radial transition interpolation
    const desiredR = orbitRadiusOf(targetOrbitN.value);
    displayRadius.value += (desiredR - displayRadius.value) * Math.min(1, dt * 11);

    // Angular speed decreases sharply with n (softened 1/n³ curve for readability)
    const omega = (2.8 / Math.pow(currentN.value, 1.35)) * speedScale.value;
    electronAngle += omega * dt;

    // Gentle proton aura pulse
    if (nucleusHaloSprite) {
      const base = orbitScaleMode.value === "proportional" ? 0.72 : 1.65;
      nucleusHaloSprite.scale.setScalar(base * (1 + 0.06 * Math.sin(now * 0.004)));
    }

    // Update electron position & trail
    const ePos = getElectronWorldPos();
    if (electronGroup) electronGroup.position.copy(ePos);

    trailHistory.unshift(ePos.clone());
    if (trailHistory.length > TRAIL_POINTS) trailHistory.pop();
    if (electronTrailGeo) {
      const tAttr = electronTrailGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < TRAIL_POINTS; i++) {
        const pt = trailHistory[Math.min(i, trailHistory.length - 1)] ?? ePos;
        tAttr.setXYZ(i, pt.x, pt.y, pt.z);
      }
      tAttr.needsUpdate = true;
    }

    updateDeBroglieWave(displayRadius.value, currentN.value, dt);
    updatePhotons(dt);
    updateRipples(dt);
  }

  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// Chart.js: Energy Level Staircase & Spectral Line Plot
let chartInstance: Chart | null = null;
let chartInstanceMode: ChartMode | null = null;

const energyLevelsPlugin: Plugin<"scatter"> = {
  id: "bohrEnergyLevels",
  afterDraw(chart) {
    const { ctx, chartArea, scales } = chart;
    const yScale = scales.y;
    const xScale = scales.x;
    if (!chartArea || !yScale || !xScale) return;

    ctx.save();
    const xLeft = xScale.getPixelForValue(0.18);
    const xRight = xScale.getPixelForValue(0.76);
    const curN = currentN.value;
    const last = lastTransition.value;

    // Draw horizontal energy rungs for n=1..7
    for (const n of LEVELS) {
      const e = energyOf(n);
      const y = yScale.getPixelForValue(e);
      const isCur = n === curN;
      ctx.beginPath();
      ctx.moveTo(xLeft, y);
      ctx.lineTo(xRight, y);
      ctx.lineWidth = isCur ? 3 : 1.5;
      ctx.strokeStyle = isCur ? "#22d3ee" : "rgba(148, 163, 184, 0.58)";
      ctx.stroke();

      // Label left: n=X
      ctx.font = `${isCur ? "700" : "500"} 10px ui-monospace, monospace`;
      ctx.fillStyle = isCur ? "#22d3ee" : "#94a3b8";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      if (n <= 5 || isCur) {
        ctx.fillText(`n=${n}`, xLeft - 5, y);
      }

      // Label right: energy value (avoid clutter near n=5,6,7)
      if (n <= 4 || isCur) {
        ctx.textAlign = "left";
        ctx.fillText(`${e.toFixed(1)}`, xRight + 5, y);
      }
    }

    // Draw transition arrow if available
    if (last) {
      const ax = xScale.getPixelForValue(0.47);
      const y1 = yScale.getPixelForValue(energyOf(last.ni));
      const y2 = yScale.getPixelForValue(energyOf(last.nf));
      ctx.beginPath();
      ctx.moveTo(ax, y1);
      ctx.lineTo(ax, y2);
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = last.colorHex;
      ctx.stroke();

      // Arrowhead
      const dir = y2 > y1 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(ax, y2);
      ctx.lineTo(ax - 4.5, y2 - dir * 7);
      ctx.lineTo(ax + 4.5, y2 - dir * 7);
      ctx.closePath();
      ctx.fillStyle = last.colorHex;
      ctx.fill();
    }

    // Glowing current electron dot
    const cy = yScale.getPixelForValue(energyOf(curN));
    const cx = xScale.getPixelForValue(0.62);
    ctx.beginPath();
    ctx.arc(cx, cy, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = "#22d3ee";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();

    ctx.restore();
  },
};

function buildLevelsConfig(): ChartConfiguration<"scatter"> {
  return {
    type: "scatter",
    data: {
      datasets: [
        {
          label: "Eₙ",
          data: LEVELS.map((n) => ({ x: 0.47, y: energyOf(n) })),
          pointRadius: 0,
          pointHoverRadius: 5,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: { display: false },
        title: {
          display: true,
          text: ui.value.chartLevelsTitle,
          color: "#94a3b8",
          font: { size: 11, weight: "bold" },
        },
        tooltip: {
          callbacks: {
            label(ctx) {
              const n = ctx.dataIndex + 1;
              return `n = ${n}: ${energyOf(n).toFixed(2)} eV (r = ${n * n}a₀)`;
            },
          },
        },
      },
      scales: {
        x: {
          min: 0,
          max: 1,
          display: false,
        },
        y: {
          min: -14.8,
          max: 0.9,
          title: {
            display: true,
            text: ui.value.chartLevelsY,
            color: "#94a3b8",
            font: { size: 10 },
          },
          ticks: { font: { size: 10 }, color: "#94a3b8" },
          grid: { color: "rgba(148, 163, 184, 0.12)" },
        },
      },
    },
    plugins: [energyLevelsPlugin],
  };
}

function buildSpectrumConfig(): ChartConfiguration<"bar", Array<{ x: number; y: number }>> {
  const lines = allSpectralLines.value;
  const activeLines = lines.filter((ln) => ln.isActive);
  const litLines = lines.filter((ln) => ln.isLit && !ln.isActive);
  const refLines = lines.filter((ln) => !ln.isLit && !ln.isActive);

  const makeDataset = (
    group: SpectralLineInfo[],
    label: string,
    thickness: number,
    heightFn: (ln: SpectralLineInfo) => number,
    isActiveGroup = false,
  ) => ({
    label,
    data: group.map((ln) => ({ x: ln.posPct, y: heightFn(ln) })),
    backgroundColor: group.map((ln) =>
      spectrumMode.value === "absorption"
        ? isActiveGroup || ln.isLit
          ? "#1e293b"
          : ln.colorHex
        : ln.colorHex,
    ),
    borderColor: group.map((ln) => (isActiveGroup ? "#f8fafc" : "transparent")),
    borderWidth: isActiveGroup ? 1.5 : 0,
    barThickness: thickness,
  });

  const orderedDatasets = [
    { group: refLines, ds: makeDataset(refLines, "ref", 2.5, () => (spectrumMode.value === "absorption" ? 0.85 : 0.22)) },
    { group: litLines, ds: makeDataset(litLines, "lit", 4, () => (spectrumMode.value === "absorption" ? 0.35 : 0.78)) },
    { group: activeLines, ds: makeDataset(activeLines, "active", 6, () => (spectrumMode.value === "absorption" ? 0.15 : 1.0), true) },
  ];

  return {
    type: "bar",
    data: {
      datasets: orderedDatasets.map((o) => o.ds),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: { display: false },
        title: {
          display: true,
          text: ui.value.chartSpectrumTitle,
          color: "#94a3b8",
          font: { size: 11, weight: "bold" },
        },
        tooltip: {
          callbacks: {
            label(ctx) {
              const ln = orderedDatasets[ctx.datasetIndex]?.group[ctx.dataIndex];
              if (!ln) return "";
              return `${ln.label} (${ln.ni}→${ln.nf}): ${formatWavelength(ln.wavelengthNm)} · ${ln.deltaEv.toFixed(2)} eV`;
            },
          },
        },
      },
      scales: {
        x: {
          type: "linear",
          min: 0,
          max: 100,
          title: {
            display: true,
            text: ui.value.chartSpectrumX,
            color: "#94a3b8",
            font: { size: 9 },
          },
          ticks: {
            font: { size: 9 },
            color: "#94a3b8",
            callback(val) {
              if (val === 0) return "UV";
              if (val === 28) return "380";
              if (val === 72) return "750";
              if (val === 100) return "IR";
              return "";
            },
            stepSize: 4,
          },
          grid: { color: "rgba(148, 163, 184, 0.08)" },
        },
        y: {
          min: 0,
          max: 1.15,
          title: {
            display: true,
            text: ui.value.chartSpectrumY,
            color: "#94a3b8",
            font: { size: 10 },
          },
          ticks: { display: false },
          grid: { color: "rgba(148, 163, 184, 0.12)" },
        },
      },
    },
  };
}

function updateChart() {
  if (!chartCanvasRef.value) return;
  const mode = chartMode.value;
  if (chartInstance && chartInstanceMode !== mode) {
    chartInstance.destroy();
    chartInstance = null;
    chartInstanceMode = null;
  }

  const config = mode === "levels" ? buildLevelsConfig() : buildSpectrumConfig();
  if (chartInstance) {
    chartInstance.data = config.data as never;
    chartInstance.options = config.options as never;
    chartInstance.update();
  } else {
    chartInstance = new Chart(chartCanvasRef.value, config as ChartConfiguration);
    chartInstanceMode = mode;
  }
}

// Sidebar Resizer (Desktop only)
let isResizing = false;
function clampSidebarWidth(w: number) {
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
};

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
    (window.innerWidth >= DESKTOP_BREAKPOINT ||
      activeMobileTab.value === "chart")
  ) {
    chartInstance.resize();
  }
};

// Reactive Watchers
watch(orbitScaleMode, () => {
  displayRadius.value = orbitRadiusOf(currentN.value);
  trailHistory.length = 0;
  updateOrbitVisuals();
  resetCameraView();
});

watch([showDeBroglie, showOrbitLabels], () => {
  updateOrbitVisuals();
});

watch([chartMode, locale, spectrumMode, currentN], () => {
  updateChart();
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

onMounted(() => {
  isClient.value = true;
  nextTick(() => {
    initThree();
    window.addEventListener("resize", handleWindowResize);
  });
});

onBeforeUnmount(() => {
  stopSeriesPlayback();
  window.removeEventListener("resize", handleWindowResize);
  stopResize();
  if (animFrameId !== null) cancelAnimationFrame(animFrameId);
  clearDynamicEffects();
  for (const t of disposableTextures) t.dispose();
  for (const g of disposableGeos) g.dispose();
  for (const m of disposableMats) m.dispose();
  chartInstance?.destroy();
  controls?.dispose();
  renderer?.dispose();
});
</script>
