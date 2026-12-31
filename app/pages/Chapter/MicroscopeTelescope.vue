<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Optical Bench Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#0b1120]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none cursor-grab active:cursor-grabbing"
      ></canvas>

      <!-- Top Overlay Bar -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD -->
        <div
          class="rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[240px]"
        >
          <div
            class="font-bold text-cyan-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon name="lucide:microscope" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ instrumentLabel }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">f<sub>o</sub> / f<sub>e</sub></span>
            <span class="text-amber-300 font-semibold">
              {{ focalObj.toFixed(1) }} / {{ focalEye.toFixed(1) }} cm
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudBarrel }}</span>
            <span class="text-sky-300 font-semibold">{{ barrelLength.toFixed(1) }} cm</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudMag }}</span>
            <span class="text-emerald-300 font-semibold">
              {{ formatMag(opticsState.totalMag) }}
            </span>
          </div>
          <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
            <div class="flex justify-between gap-4 text-slate-300">
              <span>q<sub>o</sub> / p<sub>e</sub></span>
              <span>{{ formatDist(opticsState.qo) }} / {{ formatDist(opticsState.pe) }}</span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>q<sub>e</sub></span>
              <span class="text-cyan-200">{{ formatDist(opticsState.qe) }}</span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>{{ ui.hudImageNature }}</span>
              <span class="text-violet-300 font-sans font-semibold">{{ imageNatureLabel }}</span>
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[38%] sm:max-w-none"
        >
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showFocalMarkers
                ? 'btn-primary border-primary'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleFocalTitle"
            @click="showFocalMarkers = !showFocalMarkers"
          >
            <Icon name="lucide:crosshair" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.toggleFocal }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showVirtualExtensions
                ? 'btn-info border-info'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleVirtualTitle"
            @click="showVirtualExtensions = !showVirtualExtensions"
          >
            <Icon name="lucide:spline" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.toggleVirtual }}</span>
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
            <Icon name="lucide:help-circle" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <div
          v-if="opticsWarning"
          class="pointer-events-auto rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/40 backdrop-blur px-3 py-1 text-[10px] sm:text-xs font-medium flex items-center gap-1.5 max-w-full"
        >
          <Icon name="lucide:alert-triangle" class="h-3.5 w-3.5 shrink-0" />
          <span class="truncate">{{ opticsWarning }}</span>
        </div>

        <div
          class="self-start sm:self-end sm:ml-auto rounded-lg bg-slate-900/75 text-slate-200 backdrop-blur px-2.5 py-1.5 border border-white/10 text-[10px] sm:text-[11px] flex flex-wrap items-center gap-x-3 gap-y-1"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
            {{ ui.legendObject }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-amber-400"></span>
            {{ ui.legendInter }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
            {{ ui.legendFinal }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-3 h-0.5 bg-rose-400"></span>
            {{ ui.legendRay }}
          </span>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog :class="['modal', { 'modal-open': showHelpModal }]">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6 bg-base-100 text-base-content">
          <div class="flex items-center justify-between border-b border-base-300 pb-3 mb-3">
            <h3 class="font-bold text-base sm:text-lg flex items-center gap-2">
              <Icon name="lucide:book-open" class="h-5 w-5 text-primary" />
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
            <p>{{ ui.helpIntro }}</p>

            <div class="rounded-xl bg-base-200 p-3 sm:p-4 space-y-2">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:sigma" class="h-4 w-4 text-primary" />
                {{ ui.helpEquationsTitle }}
              </h4>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="\frac{1}{p_o} + \frac{1}{q_o} = \frac{1}{f_o}, \qquad p_e = L - q_o, \qquad \frac{1}{p_e} + \frac{1}{q_e} = \frac{1}{f_e}"
                />
              </div>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="M_{\text{telescope}} = -\frac{f_o}{f_e}, \qquad L_{\text{afocal}} = f_o + f_e"
                />
              </div>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="M_{\text{microscope}} \approx m_o \cdot \frac{D}{p_e} \quad (D = 25\text{ cm})"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpEquationNote }}</p>
            </div>

            <div class="space-y-1.5">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:compass" class="h-4 w-4 text-secondary" />
                {{ ui.helpCompareTitle }}
              </h4>
              <ul class="list-disc pl-5 space-y-1 text-base-content/85">
                <li><strong>{{ ui.presetMicroscope }}:</strong> {{ ui.helpMicroscopeDesc }}</li>
                <li><strong>{{ ui.presetKeplerian }}:</strong> {{ ui.helpKeplerianDesc }}</li>
                <li><strong>{{ ui.presetGalilean }}:</strong> {{ ui.helpGalileanDesc }}</li>
              </ul>
            </div>

            <div class="space-y-1.5">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:mouse-pointer-click" class="h-4 w-4 text-accent" />
                {{ ui.helpControlsTitle }}
              </h4>
              <p class="text-base-content/80">{{ ui.helpControlsDesc }}</p>
            </div>
          </div>
          <div class="modal-action mt-4">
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
      <!-- Sidebar Title Bar (Desktop) -->
      <div class="hidden lg:flex items-center justify-between px-3 py-2.5 bg-base-100 border-b border-base-300">
        <div class="flex items-center gap-2 min-w-0">
          <Icon name="lucide:microscope" class="h-4 w-4 text-primary shrink-0" />
          <h2 class="font-bold text-sm truncate">{{ ui.title }}</h2>
        </div>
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
            <!-- Instrument Preset Selector -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/80">{{ ui.presetLabel }}</div>
              <div class="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs justify-start gap-2"
                  :class="preset === 'microscope' ? 'btn-primary' : 'btn-outline border-base-300'"
                  @click="applyPreset('microscope')"
                >
                  <Icon name="lucide:microscope" class="h-3.5 w-3.5" />
                  <span>{{ ui.presetMicroscope }}</span>
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs justify-start gap-2"
                  :class="preset === 'keplerian' ? 'btn-primary' : 'btn-outline border-base-300'"
                  @click="applyPreset('keplerian')"
                >
                  <Icon name="lucide:telescope" class="h-3.5 w-3.5" />
                  <span>{{ ui.presetKeplerian }}</span>
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs justify-start gap-2"
                  :class="preset === 'galilean' ? 'btn-primary' : 'btn-outline border-base-300'"
                  @click="applyPreset('galilean')"
                >
                  <Icon name="lucide:eye" class="h-3.5 w-3.5" />
                  <span>{{ ui.presetGalilean }}</span>
                </button>
              </div>
            </div>

            <div class="divider my-0"></div>

            <!-- Parameters -->
            <div class="space-y-2.5 text-xs">
              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.focalObjLabel }}</span>
                  <span class="font-mono text-primary font-semibold">{{ focalObj.toFixed(1) }} cm</span>
                </div>
                <input
                  v-model.number="focalObj"
                  type="range"
                  class="range range-primary range-sm lg:range-xs w-full"
                  :min="preset === 'microscope' ? 0.8 : 2.5"
                  :max="preset === 'microscope' ? 4.0 : 9.0"
                  step="0.1"
                />
              </div>

              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.focalEyeLabel }}</span>
                  <span class="font-mono text-secondary font-semibold">{{ focalEye.toFixed(1) }} cm</span>
                </div>
                <input
                  v-model.number="focalEye"
                  type="range"
                  class="range range-secondary range-sm lg:range-xs w-full"
                  :min="preset === 'galilean' ? -4.5 : 0.8"
                  :max="preset === 'galilean' ? -0.8 : 5.0"
                  step="0.1"
                />
              </div>

              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.barrelLabel }}</span>
                  <span class="font-mono text-info font-semibold">{{ barrelLength.toFixed(1) }} cm</span>
                </div>
                <input
                  v-model.number="barrelLength"
                  type="range"
                  class="range range-info range-sm lg:range-xs w-full"
                  :min="2.5"
                  :max="13.0"
                  step="0.1"
                />
                <button
                  v-if="preset !== 'microscope'"
                  type="button"
                  class="btn btn-ghost btn-xs h-7 lg:h-6 min-h-0 mt-1 px-2 text-info"
                  @click="snapAfocal"
                >
                  <Icon name="lucide:wand-2" class="h-3 w-3" />
                  <span>{{ ui.snapAfocal }} ({{ (focalObj + focalEye).toFixed(1) }} cm)</span>
                </button>
              </div>

              <div v-if="preset === 'microscope'">
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.objDistLabel }}</span>
                  <span class="font-mono text-emerald-500 font-semibold">{{ objectDist.toFixed(2) }} cm</span>
                </div>
                <input
                  v-model.number="objectDist"
                  type="range"
                  class="range range-success range-sm lg:range-xs w-full"
                  min="0.6"
                  max="6.5"
                  step="0.05"
                />
              </div>

              <div v-if="preset === 'microscope'">
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.objHeightLabel }}</span>
                  <span class="font-mono text-emerald-500 font-semibold">{{ objectHeight.toFixed(2) }} cm</span>
                </div>
                <input
                  v-model.number="objectHeight"
                  type="range"
                  class="range range-success range-sm lg:range-xs w-full"
                  min="0.2"
                  max="1.2"
                  step="0.05"
                />
              </div>

              <div v-else>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.incidentAngleLabel }}</span>
                  <span class="font-mono text-emerald-500 font-semibold">{{ incidentAngleDeg.toFixed(1) }}°</span>
                </div>
                <input
                  v-model.number="incidentAngleDeg"
                  type="range"
                  class="range range-success range-sm lg:range-xs w-full"
                  min="2"
                  max="18"
                  step="0.5"
                />
              </div>
            </div>

            <div class="divider my-0"></div>

            <!-- Display Toggles -->
            <div class="space-y-1.5 text-xs">
              <label class="flex items-center justify-between cursor-pointer">
                <span>{{ ui.showFocalOption }}</span>
                <input v-model="showFocalMarkers" type="checkbox" class="toggle toggle-primary toggle-sm lg:toggle-xs" />
              </label>
              <label class="flex items-center justify-between cursor-pointer">
                <span>{{ ui.showVirtualOption }}</span>
                <input v-model="showVirtualExtensions" type="checkbox" class="toggle toggle-info toggle-sm lg:toggle-xs" />
              </label>
              <label class="flex items-center justify-between cursor-pointer">
                <span>{{ ui.showPhotonsOption }}</span>
                <input v-model="showPhotons" type="checkbox" class="toggle toggle-secondary toggle-sm lg:toggle-xs" />
              </label>
            </div>

            <div class="divider my-0"></div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                class="btn btn-primary btn-sm lg:btn-xs gap-1.5"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                <span>{{ ui.restart }}</span>
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs gap-1.5"
                :class="isPaused ? 'btn-success' : 'btn-warning'"
                @click="togglePause"
              >
                <Icon :name="isPaused ? 'lucide:play' : 'lucide:pause'" class="h-3.5 w-3.5" />
                <span>{{ isPaused ? ui.resume : ui.pause }}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Panel 2: Analysis Chart Panel -->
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
              <option value="rayProfile">{{ ui.chartRayProfile }}</option>
              <option value="magVsLength">{{ ui.chartMagVsLength }}</option>
              <option value="qeVsPe">{{ ui.chartQeVsPe }}</option>
            </select>

            <div class="h-60 sm:h-64 lg:h-52 w-full relative">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-secondary btn-sm lg:btn-xs w-full gap-1.5"
              @click="exportChartCSV"
            >
              <Icon name="lucide:download" class="h-3.5 w-3.5" />
              <span>{{ ui.exportChartCsv }}</span>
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
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <div class="grid grid-cols-2 gap-1.5 text-[11px]">
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-base-content/60">{{ ui.dataTime }}</div>
                <div class="font-mono font-semibold">{{ simTime.toFixed(2) }} s</div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-base-content/60">{{ ui.dataMag }}</div>
                <div class="font-mono font-semibold text-emerald-500">
                  {{ formatMag(opticsState.totalMag) }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-base-content/60">{{ ui.dataQo }}</div>
                <div class="font-mono font-semibold">{{ formatDist(opticsState.qo) }}</div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-base-content/60">{{ ui.dataPe }}</div>
                <div class="font-mono font-semibold">{{ formatDist(opticsState.pe) }}</div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-base-content/60">{{ ui.dataQe }}</div>
                <div class="font-mono font-semibold text-cyan-500">
                  {{ formatDist(opticsState.qe) }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-base-content/60">{{ ui.dataBarrel }}</div>
                <div class="font-mono font-semibold">{{ barrelLength.toFixed(2) }} cm</div>
              </div>
              <div class="col-span-2 rounded-lg bg-base-200 px-2.5 py-1.5 flex items-center justify-between">
                <span class="text-base-content/60">{{ ui.dataNature }}</span>
                <span class="font-semibold text-primary">{{ imageNatureLabel }}</span>
              </div>
              <div class="col-span-2 rounded-lg bg-base-200 px-2.5 py-1.5 flex items-center justify-between">
                <span class="text-base-content/60">{{ ui.dataSamples }}</span>
                <span class="font-mono font-semibold">{{ dataLogs.length }}</span>
              </div>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full gap-1.5"
              @click="exportLogsToCSV"
            >
              <Icon name="lucide:file-spreadsheet" class="h-3.5 w-3.5" />
              <span>{{ ui.exportSimCsv }}</span>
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

type MobilePanelTab = "control" | "chart" | "data";
type InstrumentPreset = "microscope" | "keplerian" | "galilean";
type ChartMode = "rayProfile" | "magVsLength" | "qeVsPe";

interface SimLogEntry {
  time: number;
  preset: InstrumentPreset;
  fo: number;
  fe: number;
  barrelLength: number;
  po: number;
  qo: number;
  pe: number;
  qe: number;
  totalMag: number;
}

interface RayPath {
  color: number;
  points: THREE.Vector3[];
  virtualPoints: THREE.Vector3[];
}

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const NEAR_POINT_CM = 25; // Standard human near point D = 25 cm
const FIXED_DT = 1 / 60;

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        title: "顯微鏡與望遠鏡光路",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        hudBarrel: "鏡筒長 L",
        hudMag: "放大率 M",
        hudImageNature: "成像性質",
        toggleFocal: "焦點",
        toggleFocalTitle: "顯示／隱藏焦點標記",
        toggleVirtual: "虛像線",
        toggleVirtualTitle: "顯示／隱藏虛像延長線",
        resetCameraTitle: "重設相機視角",
        helpTitle: "物理原理說明",
        dragResizeTitle: "拖曳調整側欄寬度",
        legendObject: "物體 / 入射光",
        legendInter: "中間像 I₁",
        legendFinal: "最終像 I₂",
        legendRay: "光線路徑",
        presetLabel: "光學儀器預設",
        presetMicroscope: "複式顯微鏡",
        presetKeplerian: "克卜勒天文望遠鏡",
        presetGalilean: "伽利略望遠鏡",
        focalObjLabel: "物鏡焦距 fₒ",
        focalEyeLabel: "目鏡焦距 fₑ",
        barrelLabel: "鏡筒長度（兩鏡間距 L）",
        snapAfocal: "對齊無焦 L = fₒ + fₑ",
        objDistLabel: "物距 pₒ",
        objHeightLabel: "物高 hₒ",
        incidentAngleLabel: "入射視角 θₒ",
        showFocalOption: "顯示焦點標記 (Fₒ, Fₑ)",
        showVirtualOption: "顯示虛像延長線",
        showPhotonsOption: "顯示光脈衝動畫",
        restart: "開始 / 重置",
        pause: "暫停",
        resume: "繼續",
        chartRayProfile: "光線高度剖面 y(x)",
        chartMagVsLength: "放大率 vs 鏡筒長度 M(L)",
        chartQeVsPe: "目鏡像距 qₑ vs 物距 pₑ",
        exportChartCsv: "匯出圖表 CSV",
        exportSimCsv: "匯出模擬數據 CSV",
        dataTime: "模擬時間",
        dataMag: "總視放大率 M",
        dataQo: "中間像距 qₒ",
        dataPe: "目鏡物距 pₑ",
        dataQe: "最終像距 qₑ",
        dataBarrel: "鏡筒長度 L",
        dataNature: "最終成像性質",
        dataSamples: "記錄筆數",
        close: "關閉",
        helpModalTitle: "光學儀器：雙透鏡成像與放大原理",
        helpIntro:
          "顯微鏡與望遠鏡皆透過物鏡（Objective）與目鏡（Eyepiece）兩次成像來放大視角。透過調整焦距 fₒ、fₑ 與鏡筒長度 L，可直接觀察中間實像如何落入目鏡焦點內側或焦點上。",
        helpEquationsTitle: "核心公式",
        helpEquationNote:
          "遵守薄透鏡高斯公式符號約定：實像 q > 0、虛像 q < 0；凸透鏡 f > 0、凹透鏡 f < 0。當 pₑ ≈ fₑ 時，出射光線互相平行，最終像位於無窮遠（人眼最放鬆狀態）。",
        helpCompareTitle: "三種儀器比較",
        helpMicroscopeDesc:
          "物鏡焦距短、目鏡較長，物體置於 fₒ 略外側產生放大倒立實像 I₁，再落入目鏡焦點內側形成更放大的倒立虛像 I₂。",
        helpKeplerianDesc:
          "兩片皆為凸透鏡且 fₒ > fₑ，無焦條件 L = fₒ + fₑ，將遠方平行光匯聚成倒立中間實像再由目鏡放大成倒立虛像。",
        helpGalileanDesc:
          "物鏡為凸透鏡、目鏡為凹透鏡（fₑ < 0），L = fₒ + fₑ 鏡筒更短，在中間像形成前先行發散成正立平行光與正立放大虛像。",
        helpControlsTitle: "操作提示",
        helpControlsDesc:
          "拖曳滑鼠／手指可旋轉 3D 視角、滾輪／雙指縮放；右側切換儀器預設與滑桿即可即時重新追蹤所有彩色光路與分析圖表。",
        warnObjInsideFo: "物體位於物鏡焦點內，無法形成中間實像 I₁",
        warnNearInfinity: "目鏡物距接近焦點，最終成像於無窮遠 (∞)",
        natureInvertedVirtual: "倒立放大虛像",
        natureErectVirtual: "正立放大虛像",
        natureInvertedReal: "倒立實像",
        natureErectReal: "正立實像",
        natureInfinity: "無窮遠平行光",
        natureVirtualReduced: "虛像（縮小）",
        chartXAxisPos: "光軸位置 x (cm)",
        chartYAxisHeight: "光線高度 y (cm)",
        chartXAxisBarrel: "鏡筒長度 L (cm)",
        chartYAxisMag: "總放大率 |M|",
        chartXAxisPe: "目鏡物距 pₑ (cm)",
        chartYAxisQe: "目鏡像距 qₑ (cm)",
      }
    : {
        title: "Microscope & Telescope",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        hudBarrel: "Barrel L",
        hudMag: "Mag M",
        hudImageNature: "Image Nature",
        toggleFocal: "Foci",
        toggleFocalTitle: "Toggle focal point markers",
        toggleVirtual: "Virtual",
        toggleVirtualTitle: "Toggle virtual extension lines",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Physics explanation",
        dragResizeTitle: "Drag to resize sidebar",
        legendObject: "Object / Rays",
        legendInter: "Intermediate I₁",
        legendFinal: "Final I₂",
        legendRay: "Traced Ray",
        presetLabel: "Instrument Preset",
        presetMicroscope: "Compound Microscope",
        presetKeplerian: "Keplerian Telescope",
        presetGalilean: "Galilean Telescope",
        focalObjLabel: "Objective Focal Length fₒ",
        focalEyeLabel: "Eyepiece Focal Length fₑ",
        barrelLabel: "Barrel Length (Separation L)",
        snapAfocal: "Snap Afocal L = fₒ + fₑ",
        objDistLabel: "Object Distance pₒ",
        objHeightLabel: "Object Height hₒ",
        incidentAngleLabel: "Incident Angle θₒ",
        showFocalOption: "Show Focal Markers (Fₒ, Fₑ)",
        showVirtualOption: "Show Virtual Extension Rays",
        showPhotonsOption: "Show Photon Pulse Motion",
        restart: "Start / Restart",
        pause: "Pause",
        resume: "Resume",
        chartRayProfile: "Ray Height Profile y(x)",
        chartMagVsLength: "Magnification vs Barrel L",
        chartQeVsPe: "Eyepiece qₑ vs pₑ",
        exportChartCsv: "Export Chart CSV",
        exportSimCsv: "Export Simulation CSV",
        dataTime: "Simulation Time",
        dataMag: "Total Mag M",
        dataQo: "Intermediate qₒ",
        dataPe: "Eyepiece pₑ",
        dataQe: "Final qₑ",
        dataBarrel: "Barrel Length L",
        dataNature: "Image Nature",
        dataSamples: "Logged Samples",
        close: "Close",
        helpModalTitle: "Optical Instruments: Two-Lens Imaging",
        helpIntro:
          "Microscopes and telescopes combine an objective lens and an eyepiece to achieve large angular magnification. Adjust fₒ, fₑ, and barrel length L to see how the intermediate image interacts with the eyepiece focal point.",
        helpEquationsTitle: "Core Equations",
        helpEquationNote:
          "Gaussian sign convention: real images q > 0, virtual images q < 0; converging lens f > 0, diverging lens f < 0. When pₑ ≈ fₑ, exiting rays are parallel and the final image forms at infinity for relaxed viewing.",
        helpCompareTitle: "Instrument Comparison",
        helpMicroscopeDesc:
          "Short fₒ and longer fₑ. The object sits just outside Fₒ to produce a magnified inverted real image I₁ inside Fₑ, viewed through the eyepiece as an enlarged inverted virtual image I₂.",
        helpKeplerianDesc:
          "Two converging lenses with fₒ > fₑ and L = fₒ + fₑ. Distant parallel rays converge to an inverted intermediate image at Fₒ, then exit parallel for an inverted magnified view.",
        helpGalileanDesc:
          "Converging objective paired with a diverging eyepiece (fₑ < 0). Shorter tube L = fₒ + fₑ intercepts rays before focus to produce an erect magnified virtual view.",
        helpControlsTitle: "Interaction Tips",
        helpControlsDesc:
          "Drag to orbit the 3D optical bench and scroll/pinch to zoom. Adjust presets or sliders to re-trace all rays and live analysis plots instantaneously.",
        warnObjInsideFo: "Object is inside objective focal length Fₒ (no real I₁)",
        warnNearInfinity: "Intermediate image sits at Fₑ — final image at infinity (∞)",
        natureInvertedVirtual: "Inverted Virtual (Mag)",
        natureErectVirtual: "Erect Virtual (Mag)",
        natureInvertedReal: "Inverted Real",
        natureErectReal: "Erect Real",
        natureInfinity: "Image at Infinity (Afocal)",
        natureVirtualReduced: "Virtual (Reduced)",
        chartXAxisPos: "Optical Axis x (cm)",
        chartYAxisHeight: "Ray Height y (cm)",
        chartXAxisBarrel: "Barrel Length L (cm)",
        chartYAxisMag: "Magnification |M|",
        chartXAxisPe: "Eyepiece Object pₑ (cm)",
        chartYAxisQe: "Eyepiece Image qₑ (cm)",
      },
);

useHead(
  computed(() => ({
    title: `${ui.value.title} | PhySim`,
  })),
);

// Reactive layout & UI state
const sidebarWidth = ref(350);
const activeMobileTab = ref<MobilePanelTab>("control");
const showHelpModal = ref(false);
const isPaused = ref(false);

// Optical parameters
const preset = ref<InstrumentPreset>("microscope");
const focalObj = ref(1.4);
const focalEye = ref(2.4);
const barrelLength = ref(7.5);
const objectDist = ref(1.85);
const objectHeight = ref(0.55);
const incidentAngleDeg = ref(8.0);

const showFocalMarkers = ref(true);
const showVirtualExtensions = ref(true);
const showPhotons = ref(true);
const selectedChart = ref<ChartMode>("rayProfile");

// Simulation runtime state
const simTime = ref(0);
const dataLogs = ref<SimLogEntry[]>([]);
let frameCounter = 0;

// DOM refs
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

// Three.js & Cannon-es handles
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let animFrameId: number | null = null;
let opticsGroup: THREE.Group | null = null;
let photonMeshes: { mesh: THREE.Mesh; path: THREE.Vector3[]; speed: number; offset: number }[] = [];
let labelTextures: THREE.CanvasTexture[] = [];
let world: CANNON.World | null = null;
let objBody: CANNON.Body | null = null;
let eyeBody: CANNON.Body | null = null;
let chartInstance: Chart | null = null;
let raySampleSeries: { x: number; ys: (number | null)[] }[] = [];

const instrumentLabel = computed(() => {
  if (preset.value === "microscope") return ui.value.presetMicroscope;
  if (preset.value === "keplerian") return ui.value.presetKeplerian;
  return ui.value.presetGalilean;
});

// Exact paraxial optical solver
const opticsState = computed(() => {
  const fo = focalObj.value;
  const fe = focalEye.value;
  const L = barrelLength.value;

  if (preset.value === "microscope") {
    const po = objectDist.value;
    const ho = objectHeight.value;
    const qoDen = 1 / fo - 1 / po;
    const qo = Math.abs(qoDen) < 1e-4 ? 9999 : 1 / qoDen;
    const mo = Math.abs(qo) > 5000 ? 0 : -qo / po;
    const h1 = mo * ho;
    const pe = L - qo;
    const qeDen = 1 / fe - 1 / pe;
    const qe = Math.abs(qeDen) < 1e-3 ? Infinity : 1 / qeDen;
    const me = !Number.isFinite(qe) || Math.abs(pe) < 1e-3 ? NEAR_POINT_CM / fe : -qe / pe;
    // Standard microscope angular magnification reference D = 25 cm
    const totalMag = Math.abs(po - fo) < 1e-3 ? Infinity : mo * (NEAR_POINT_CM / Math.max(0.2, Math.abs(pe))) * Math.sign(fe);
    const h2 = Number.isFinite(qe) ? me * h1 : h1 * 4;
    return { fo, fe, L, po, qo, ho, h1, pe, qe, me, h2, mo, totalMag };
  }

  // Telescopes: distant object at infinity, parallel rays at incidentAngleDeg
  const thetaO = (incidentAngleDeg.value * Math.PI) / 180;
  const qo = fo;
  const h1 = -fo * Math.tan(thetaO);
  const pe = L - fo;
  const qeDen = 1 / fe - 1 / pe;
  const qe = Math.abs(qeDen) < 1e-2 ? Infinity : 1 / qeDen;
  const totalMag = -fo / fe;
  const h2 = Number.isFinite(qe) ? (-qe / (Math.abs(pe) < 1e-3 ? 1 : pe)) * h1 : h1 * Math.abs(totalMag);
  return {
    fo,
    fe,
    L,
    po: Infinity,
    qo,
    ho: 0,
    h1,
    pe,
    qe,
    me: Number.isFinite(qe) ? -qe / pe : 1,
    h2,
    mo: 0,
    totalMag,
    thetaO,
  };
});

const opticsWarning = computed(() => {
  const s = opticsState.value;
  if (preset.value === "microscope" && s.po <= s.fo + 0.02) {
    return ui.value.warnObjInsideFo;
  }
  if (!Number.isFinite(s.qe) || Math.abs(s.qe) > 40) {
    return ui.value.warnNearInfinity;
  }
  return "";
});

const imageNatureLabel = computed(() => {
  const s = opticsState.value;
  if (!Number.isFinite(s.qe) || Math.abs(s.qe) > 60) {
    return ui.value.natureInfinity;
  }
  if (s.qe > 0) {
    return s.totalMag < 0 ? ui.value.natureInvertedReal : ui.value.natureErectReal;
  }
  if (Math.abs(s.totalMag) < 1) return ui.value.natureVirtualReduced;
  return s.totalMag < 0 ? ui.value.natureInvertedVirtual : ui.value.natureErectVirtual;
});

function formatDist(val: number): string {
  if (!Number.isFinite(val) || Math.abs(val) > 999) return "∞";
  return `${val.toFixed(2)} cm`;
}

function formatMag(val: number): string {
  if (!Number.isFinite(val) || Math.abs(val) > 999) return "∞";
  return `${val >= 0 ? "+" : ""}${val.toFixed(2)}×`;
}

function applyPreset(next: InstrumentPreset) {
  preset.value = next;
  if (next === "microscope") {
    focalObj.value = 1.4;
    focalEye.value = 2.4;
    barrelLength.value = 7.5;
    objectDist.value = 1.85;
    objectHeight.value = 0.55;
  } else if (next === "keplerian") {
    focalObj.value = 5.4;
    focalEye.value = 1.8;
    barrelLength.value = 7.2;
    incidentAngleDeg.value = 8.0;
  } else {
    focalObj.value = 5.6;
    focalEye.value = -1.8;
    barrelLength.value = 3.8;
    incidentAngleDeg.value = 8.0;
  }
  resetSimulation();
}

function snapAfocal() {
  barrelLength.value = Math.max(2.5, Math.min(13.0, Number((focalObj.value + focalEye.value).toFixed(1))));
}

function togglePause() {
  isPaused.value = !isPaused.value;
  if (isPaused.value) {
    updateChart();
  }
}

// Create thin curved lens geometry via LatheGeometry
function createLensGeometry(radius: number, focal: number): THREE.BufferGeometry {
  const isConvex = focal > 0;
  const segments = 24;
  const pts: THREE.Vector2[] = [];
  const edgeHalf = isConvex ? 0.08 : 0.34;
  const centerHalf = isConvex ? Math.min(0.42, 0.22 + 0.5 / (Math.abs(focal) + 1.5)) : 0.09;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const r = t * radius;
    const profile = isConvex
      ? centerHalf * (1 - t * t) + edgeHalf * (t * t)
      : centerHalf + (edgeHalf - centerHalf) * (t * t);
    pts.push(new THREE.Vector2(r, profile));
  }
  for (let i = segments; i >= 0; i--) {
    const t = i / segments;
    const r = t * radius;
    const profile = isConvex
      ? centerHalf * (1 - t * t) + edgeHalf * (t * t)
      : centerHalf + (edgeHalf - centerHalf) * (t * t);
    pts.push(new THREE.Vector2(r, -profile));
  }
  const geo = new THREE.LatheGeometry(pts, 40);
  // Rotate so optical axis is along +X
  geo.rotateZ(Math.PI / 2);
  return geo;
}

function createTextSprite(text: string, colorHex: string, scaleX = 1.6): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 80;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = "700 34px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = colorHex;
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  labelTextures.push(tex);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleX * (80 / 256), 1);
  return sprite;
}

function createArrowMesh(
  x: number,
  height: number,
  color: number,
  dashed = false,
  opacity = 1,
): THREE.Group {
  const group = new THREE.Group();
  const clampedH = Math.max(-4.5, Math.min(4.5, height));
  const dir = clampedH >= 0 ? 1 : -1;
  const absH = Math.max(0.18, Math.abs(clampedH));
  const headH = Math.min(0.32, absH * 0.35);
  const shaftH = Math.max(0.05, absH - headH);

  const shaftGeo = new THREE.CylinderGeometry(0.055, 0.055, shaftH, 12);
  const headGeo = new THREE.ConeGeometry(0.15, headH, 14);
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: dashed ? 0.35 : 0.6,
    transparent: opacity < 1 || dashed,
    opacity: dashed ? Math.min(0.55, opacity) : opacity,
    wireframe: dashed,
  });

  const shaft = new THREE.Mesh(shaftGeo, mat);
  shaft.position.set(x, dir * (shaftH / 2), 0);
  const head = new THREE.Mesh(headGeo, mat);
  head.position.set(x, dir * (shaftH + headH / 2), 0);
  if (dir < 0) head.rotation.z = Math.PI;

  group.add(shaft, head);
  return group;
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => m.dispose());
    } else if (obj instanceof THREE.Sprite) {
      obj.material.dispose();
    }
  });
  labelTextures.forEach((t) => t.dispose());
  labelTextures = [];
  group.clear();
}

function computeRays(): RayPath[] {
  const s = opticsState.value;
  const xObj = -s.L / 2;
  const xEye = s.L / 2;
  const rays: RayPath[] = [];

  const lensDeflect = (y: number, slopeIn: number, f: number): number => {
    // Thin-lens paraxial matrix: slopeOut = slopeIn - y / f
    return slopeIn - y / f;
  };

  const clampY = (y: number) => Math.max(-5.5, Math.min(5.5, y));

  if (preset.value === "microscope") {
    const xStart = xObj - s.po;
    const yStart = s.ho;
    // 3 classic rays from tip of object: parallel, chief, and focal ray
    const slopeParallel = 0;
    const slopeChief = -yStart / s.po;
    const slopeFocal = -yStart / (s.po - s.fo || 0.2);

    const configs = [
      { slope0: slopeParallel, color: 0xf43f5e },
      { slope0: slopeChief, color: 0xf59e0b },
      { slope0: slopeFocal, color: 0x38bdf8 },
    ];

    const raySamples: { x: number; ys: (number | null)[] }[] = [];
    const sampleXs = [-9, xStart, xObj, (xObj + xEye) / 2, xEye, xEye + 5.5];
    sampleXs.forEach((x) => raySamples.push({ x, ys: [] }));

    configs.forEach(({ slope0, color }) => {
      const yAtObj = yStart + slope0 * s.po;
      const clampedObjY = Math.max(-2.3, Math.min(2.3, yAtObj));
      const slopeAfterObj = lensDeflect(clampedObjY, slope0, s.fo);
      const yAtEye = clampedObjY + slopeAfterObj * s.L;
      const clampedEyeY = Math.max(-2.4, Math.min(2.4, yAtEye));
      const slopeAfterEye = lensDeflect(clampedEyeY, slopeAfterObj, s.fe);
      const xEnd = xEye + 5.6;
      const yEnd = clampedEyeY + slopeAfterEye * (xEnd - xEye);

      const pts = [
        new THREE.Vector3(xStart, yStart, 0),
        new THREE.Vector3(xObj, clampedObjY, 0),
        new THREE.Vector3(xEye, clampedEyeY, 0),
        new THREE.Vector3(xEnd, clampY(yEnd), 0),
      ];

      const vPts: THREE.Vector3[] = [];
      if (s.qe < 0 && Number.isFinite(s.qe) && s.qe > -25) {
        const xVirt = Math.max(-13, xEye + s.qe);
        const yVirt = clampedEyeY + slopeAfterEye * (xVirt - xEye);
        vPts.push(new THREE.Vector3(xEye, clampedEyeY, 0), new THREE.Vector3(xVirt, clampY(yVirt), 0));
      } else if (!Number.isFinite(s.qe) || Math.abs(s.qe) >= 25) {
        const xVirt = xEye - 7.5;
        const yVirt = clampedEyeY + slopeAfterEye * (xVirt - xEye);
        vPts.push(new THREE.Vector3(xEye, clampedEyeY, 0), new THREE.Vector3(xVirt, clampY(yVirt), 0));
      }

      rays.push({ color, points: pts, virtualPoints: vPts });

      sampleXs.forEach((xs, idx) => {
        if (xs < xStart) raySamples[idx]!.ys.push(null);
        else if (xs <= xObj) raySamples[idx]!.ys.push(yStart + slope0 * (xs - xStart));
        else if (xs <= xEye) raySamples[idx]!.ys.push(clampedObjY + slopeAfterObj * (xs - xObj));
        else raySamples[idx]!.ys.push(clampedEyeY + slopeAfterEye * (xs - xEye));
      });
    });
    raySampleSeries = raySamples;
  } else {
    // Telescope: 3 parallel incoming rays at incident angle thetaO
    const slopeIn = -Math.tan(((incidentAngleDeg.value || 8) * Math.PI) / 180);
    const offsets = [1.4, 0, -1.4];
    const colors = [0xf43f5e, 0xf59e0b, 0x38bdf8];
    const xStart = xObj - 4.2;
    const xEnd = xEye + 5.6;
    const sampleXs = [xStart, xObj, xObj + s.fo, xEye, xEnd];
    const raySamples: { x: number; ys: (number | null)[] }[] = sampleXs.map((x) => ({ x, ys: [] }));

    offsets.forEach((yObj, i) => {
      const yStart = yObj - slopeIn * (xObj - xStart);
      const slopeAfterObj = lensDeflect(yObj, slopeIn, s.fo);
      const yAtEye = yObj + slopeAfterObj * s.L;
      const slopeAfterEye = lensDeflect(yAtEye, slopeAfterObj, s.fe);
      const yEnd = yAtEye + slopeAfterEye * (xEnd - xEye);

      const pts = [
        new THREE.Vector3(xStart, clampY(yStart), 0),
        new THREE.Vector3(xObj, yObj, 0),
        new THREE.Vector3(xEye, clampY(yAtEye), 0),
        new THREE.Vector3(xEnd, clampY(yEnd), 0),
      ];

      const vPts: THREE.Vector3[] = [];
      const xVirt = xEye - 6.0;
      const yVirt = yAtEye + slopeAfterEye * (xVirt - xEye);
      vPts.push(new THREE.Vector3(xEye, clampY(yAtEye), 0), new THREE.Vector3(xVirt, clampY(yVirt), 0));

      rays.push({ color: colors[i]!, points: pts, virtualPoints: vPts });

      sampleXs.forEach((xs, idx) => {
        if (xs <= xObj) raySamples[idx]!.ys.push(yObj + slopeIn * (xs - xObj));
        else if (xs <= xEye) raySamples[idx]!.ys.push(yObj + slopeAfterObj * (xs - xObj));
        else raySamples[idx]!.ys.push(yAtEye + slopeAfterEye * (xs - xEye));
      });
    });
    raySampleSeries = raySamples;
  }

  return rays;
}

function rebuildOpticsScene() {
  if (!opticsGroup) return;
  disposeGroup(opticsGroup);
  photonMeshes = [];

  const s = opticsState.value;
  const xObj = -s.L / 2;
  const xEye = s.L / 2;

  // Optical axis reference line
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-12.5, 0, 0),
    new THREE.Vector3(12.5, 0, 0),
  ]);
  const axisMat = new THREE.LineDashedMaterial({
    color: 0x64748b,
    dashSize: 0.35,
    gapSize: 0.2,
  });
  const axisLine = new THREE.Line(axisGeo, axisMat);
  axisLine.computeLineDistances();
  opticsGroup.add(axisLine);

  // Build lens mounts & glass lenses
  const addLensAssembly = (x: number, radius: number, focal: number, ringColor: number, label: string) => {
    const lensGeo = createLensGeometry(radius, focal);
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: focal > 0 ? 0x93c5fd : 0xc4b5fd,
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.4,
      ior: 1.52,
      clearcoat: 1,
    });
    const lensMesh = new THREE.Mesh(lensGeo, lensMat);
    lensMesh.position.set(x, 0, 0);
    opticsGroup!.add(lensMesh);

    // Metallic rim ring
    const rimGeo = new THREE.TorusGeometry(radius + 0.04, 0.06, 12, 48);
    const rimMat = new THREE.MeshStandardMaterial({
      color: ringColor,
      metalness: 0.72,
      roughness: 0.28,
    });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(x, 0, 0);
    opticsGroup!.add(rim);

    // Stand post down to bench at y = -3.1
    const postH = 3.1 - radius;
    if (postH > 0.1) {
      const postGeo = new THREE.CylinderGeometry(0.11, 0.13, postH, 14);
      const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(x, -radius - postH / 2, 0);
      opticsGroup!.add(post);
    }

    // Sled block
    const sledGeo = new THREE.BoxGeometry(0.7, 0.36, 1.3);
    const sledMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.4, roughness: 0.5 });
    const sled = new THREE.Mesh(sledGeo, sledMat);
    sled.position.set(x, -3.15, 0);
    opticsGroup!.add(sled);

    const lbl = createTextSprite(label, focal > 0 ? "#bae6fd" : "#ddd6fe", 2.0);
    lbl.position.set(x, radius + 0.55, 0);
    opticsGroup!.add(lbl);
  };

  addLensAssembly(xObj, 2.2, s.fo, 0xf59e0b, `${isZh.value ? "物鏡" : "Obj"} (${s.fo.toFixed(1)})`);
  addLensAssembly(xEye, 1.9, s.fe, 0x38bdf8, `${isZh.value ? "目鏡" : "Eye"} (${s.fe.toFixed(1)})`);

  // Focal markers
  if (showFocalMarkers.value) {
    const addFocus = (x: number, color: number, text: string, yOff = -0.45) => {
      if (Math.abs(x) > 12.2) return;
      const geo = new THREE.OctahedronGeometry(0.14);
      const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.7 });
      const marker = new THREE.Mesh(geo, mat);
      marker.position.set(x, 0, 0);
      opticsGroup!.add(marker);

      const lbl = createTextSprite(text, color === 0xfbbf24 ? "#fde68a" : "#7dd3fc", 1.15);
      lbl.position.set(x, yOff, 0);
      opticsGroup!.add(lbl);
    };
    addFocus(xObj - s.fo, 0xfbbf24, "Fₒ", -0.45);
    addFocus(xObj + s.fo, 0xfbbf24, "Fₒ'", -0.45);
    addFocus(xEye - Math.abs(s.fe) * Math.sign(s.fe), 0x38bdf8, "Fₑ", 0.45);
    addFocus(xEye + Math.abs(s.fe) * Math.sign(s.fe), 0x38bdf8, "Fₑ'", 0.45);
  }

  // Object & Images
  if (preset.value === "microscope") {
    const objArrow = createArrowMesh(xObj - s.po, s.ho, 0x34d399, false, 1);
    opticsGroup.add(objArrow);
    const objLbl = createTextSprite("O", "#6ee7b7", 0.9);
    objLbl.position.set(xObj - s.po, s.ho + 0.45, 0);
    opticsGroup.add(objLbl);

    if (s.qo > 0 && s.qo < 18) {
      const i1Arrow = createArrowMesh(xObj + s.qo, s.h1, 0xfbbf24, false, 0.92);
      opticsGroup.add(i1Arrow);
      const i1Lbl = createTextSprite("I₁", "#fde68a", 0.95);
      i1Lbl.position.set(xObj + s.qo, Math.max(-4.8, Math.min(4.8, s.h1)) + (s.h1 >= 0 ? 0.45 : -0.45), 0);
      opticsGroup.add(i1Lbl);
    }
    if (Number.isFinite(s.qe) && Math.abs(s.qe) < 16) {
      const i2X = xEye + s.qe;
      if (Math.abs(i2X) < 14) {
        const i2Arrow = createArrowMesh(i2X, s.h2, 0x22d3ee, s.qe < 0, s.qe < 0 ? 0.85 : 0.95);
        opticsGroup.add(i2Arrow);
        const i2Lbl = createTextSprite("I₂", "#67e8f9", 1.0);
        i2Lbl.position.set(i2X, Math.max(-4.8, Math.min(4.8, s.h2)) + (s.h2 >= 0 ? 0.45 : -0.45), 0);
        opticsGroup.add(i2Lbl);
      }
    }
  } else {
    // Intermediate image at F_o for telescopes
    const i1X = xObj + s.fo;
    const i1Arrow = createArrowMesh(i1X, s.h1, 0xfbbf24, preset.value === "galilean", 0.9);
    opticsGroup.add(i1Arrow);
    const i1Lbl = createTextSprite("I₁", "#fde68a", 0.95);
    i1Lbl.position.set(i1X, Math.max(-4.2, Math.min(4.2, s.h1)) - 0.45, 0);
    opticsGroup.add(i1Lbl);
  }

  // Traced rays + virtual extensions + animated photons
  const rays = computeRays();
  rays.forEach((ray, idx) => {
    const geo = new THREE.BufferGeometry().setFromPoints(ray.points);
    const mat = new THREE.LineBasicMaterial({ color: ray.color, linewidth: 2 });
    opticsGroup!.add(new THREE.Line(geo, mat));

    if (showVirtualExtensions.value && ray.virtualPoints.length >= 2) {
      const vGeo = new THREE.BufferGeometry().setFromPoints(ray.virtualPoints);
      const vMat = new THREE.LineDashedMaterial({
        color: 0x67e8f9,
        dashSize: 0.25,
        gapSize: 0.18,
        transparent: true,
        opacity: 0.72,
      });
      const vLine = new THREE.Line(vGeo, vMat);
      vLine.computeLineDistances();
      opticsGroup!.add(vLine);
    }

    if (showPhotons.value) {
      const pGeo = new THREE.SphereGeometry(0.11, 12, 12);
      const pMat = new THREE.MeshBasicMaterial({ color: ray.color });
      const pMesh = new THREE.Mesh(pGeo, pMat);
      opticsGroup!.add(pMesh);
      photonMeshes.push({ mesh: pMesh, path: ray.points, speed: 0.42, offset: idx * 0.25 });
    }
  });
}

function initPhysics() {
  world = new CANNON.World({ gravity: new CANNON.Vec3(0, 0, 0) });
  world.broadphase = new CANNON.NaiveBroadphase();

  objBody = new CANNON.Body({
    mass: 1,
    position: new CANNON.Vec3(-barrelLength.value / 2, 0, 0),
    linearDamping: 0.9,
  });
  eyeBody = new CANNON.Body({
    mass: 1,
    position: new CANNON.Vec3(barrelLength.value / 2, 0, 0),
    linearDamping: 0.9,
  });
  world.addBody(objBody);
  world.addBody(eyeBody);
}

function initOrbitControls() {
  if (!camera || !renderer) return;
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 5;
  controls.maxDistance = 38;
  controls.target.set(0, -0.3, 0);
  controls.update();
}

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1120);
  scene.fog = new THREE.FogExp2(0x0b1120, 0.015);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);

  renderer = new THREE.WebGLRenderer({ canvas: canvasRef.value, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  // Lighting
  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.95));
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.25);
  dirLight.position.set(8, 14, 12);
  scene.add(dirLight);
  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
  rimLight.position.set(-10, 6, -10);
  scene.add(rimLight);

  // Optical bench rail + floor grid
  const railGeo = new THREE.BoxGeometry(22, 0.35, 1.1);
  const railMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 });
  const rail = new THREE.Mesh(railGeo, railMat);
  rail.position.set(0, -3.5, 0);
  scene.add(rail);

  const grid = new THREE.GridHelper(32, 32, 0x334155, 0x1e293b);
  grid.position.y = -3.7;
  scene.add(grid);

  opticsGroup = new THREE.Group();
  scene.add(opticsGroup);

  initOrbitControls();
  resetCameraView();
  rebuildOpticsScene();
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale = aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const baseZ = 16.5;
  const finalZ = Math.min(controls.maxDistance * 0.9, baseZ * aspectScale);
  camera.position.set(0, 3.2, finalZ);
  controls.target.set(0, -0.35, 0);
  controls.update();
}

function samplePolyline(pts: THREE.Vector3[], t: number): THREE.Vector3 {
  if (pts.length < 2) return pts[0] ?? new THREE.Vector3();
  const segCount = pts.length - 1;
  const scaled = ((t % 1) + 1) % 1 * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const localT = scaled - idx;
  return new THREE.Vector3().lerpVectors(pts[idx]!, pts[idx + 1]!, localT);
}

function stepSimulation() {
  if (!isPaused.value) {
    simTime.value += FIXED_DT;
    if (world && objBody && eyeBody) {
      // Smooth spring force keeping rigid mount bodies synced with barrelLength
      const targetX = barrelLength.value / 2;
      objBody.force.set((-targetX - objBody.position.x) * 20, 0, 0);
      eyeBody.force.set((targetX - eyeBody.position.x) * 20, 0, 0);
      world.step(FIXED_DT);
    }

    // Move animated photon pulses along traced rays
    photonMeshes.forEach((p) => {
      const t = (simTime.value * p.speed + p.offset) % 1;
      const pos = samplePolyline(p.path, t);
      p.mesh.position.copy(pos);
    });

    logFrame();
    frameCounter++;
    if (frameCounter % 6 === 0 && selectedChart.value === "rayProfile") {
      updateChart();
    }
  }
}

function logFrame() {
  const s = opticsState.value;
  if (dataLogs.value.length > 600) dataLogs.value.shift();
  dataLogs.value.push({
    time: Number(simTime.value.toFixed(3)),
    preset: preset.value,
    fo: s.fo,
    fe: s.fe,
    barrelLength: s.L,
    po: s.po,
    qo: s.qo,
    pe: s.pe,
    qe: s.qe,
    totalMag: s.totalMag,
  });
}

function clearLogs() {
  dataLogs.value = [];
}

function resetSimulation() {
  simTime.value = 0;
  frameCounter = 0;
  clearLogs();
  rebuildOpticsScene();
  updateChart();
}

function buildChartConfig() {
  const s = opticsState.value;
  if (selectedChart.value === "rayProfile") {
    const labels = raySampleSeries.map((pt) => pt.x.toFixed(1));
    const colors = ["#f43f5e", "#f59e0b", "#38bdf8"];
    const datasets = [0, 1, 2].map((rIdx) => ({
      label: isZh.value ? `光線 ${rIdx + 1}` : `Ray ${rIdx + 1}`,
      data: raySampleSeries.map((pt) => pt.ys[rIdx] ?? null),
      borderColor: colors[rIdx],
      backgroundColor: colors[rIdx],
      tension: 0,
      pointRadius: 2.5,
      borderWidth: 2,
    }));
    return {
      labels,
      datasets,
      xTitle: ui.value.chartXAxisPos,
      yTitle: ui.value.chartYAxisHeight,
    };
  }

  if (selectedChart.value === "magVsLength") {
    const xs: string[] = [];
    const ys: number[] = [];
    const curPts: (number | null)[] = [];
    for (let L = 2.5; L <= 13.0 + 1e-6; L += 0.5) {
      xs.push(L.toFixed(1));
      let m = 0;
      if (preset.value === "microscope") {
        const qo = 1 / (1 / s.fo - 1 / s.po);
        const mo = -qo / s.po;
        const pe = Math.max(0.25, Math.abs(L - qo));
        m = Math.min(80, Math.abs(mo * (NEAR_POINT_CM / pe)));
      } else {
        m = Math.abs(s.fo / s.fe);
      }
      ys.push(Number(m.toFixed(2)));
      curPts.push(Math.abs(L - s.L) < 0.26 ? Number(m.toFixed(2)) : null);
    }
    return {
      labels: xs,
      datasets: [
        {
          label: isZh.value ? "放大率曲線 |M(L)|" : "Magnification |M(L)|",
          data: ys,
          borderColor: "#10b981",
          backgroundColor: "rgba(16,185,129,0.18)",
          fill: true,
          tension: 0.25,
          pointRadius: 0,
          borderWidth: 2,
        },
        {
          label: isZh.value ? "目前操作點" : "Current Point",
          data: curPts,
          borderColor: "#f59e0b",
          backgroundColor: "#f59e0b",
          pointRadius: 6,
          showLine: false,
        },
      ],
      xTitle: ui.value.chartXAxisBarrel,
      yTitle: ui.value.chartYAxisMag,
    };
  }

  // qeVsPe
  const xs: string[] = [];
  const ys: (number | null)[] = [];
  const absFe = Math.abs(s.fe);
  for (let p = 0.4; p <= Math.max(6, absFe * 3); p += 0.25) {
    xs.push(p.toFixed(2));
    const denom = 1 / s.fe - 1 / p;
    if (Math.abs(denom) < 0.04) ys.push(null);
    else {
      const q = 1 / denom;
      ys.push(Math.abs(q) > 25 ? null : Number(q.toFixed(2)));
    }
  }
  return {
    labels: xs,
    datasets: [
      {
        label: isZh.value ? "目鏡像距 qₑ(pₑ)" : "Eyepiece qₑ(pₑ)",
        data: ys,
        borderColor: "#38bdf8",
        borderWidth: 2,
        pointRadius: 0,
        spanGaps: false,
      },
    ],
    xTitle: ui.value.chartXAxisPe,
    yTitle: ui.value.chartYAxisQe,
  };
}

function initChart() {
  if (!chartCanvasRef.value) return;
  const cfg = buildChartConfig();
  chartInstance = new Chart(chartCanvasRef.value, {
    type: "line",
    data: { labels: cfg.labels, datasets: cfg.datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: { labels: { boxWidth: 12, font: { size: 10 } } },
      },
      scales: {
        x: { title: { display: true, text: cfg.xTitle, font: { size: 10 } } },
        y: { title: { display: true, text: cfg.yTitle, font: { size: 10 } } },
      },
    },
  });
}

function updateChart() {
  if (!chartInstance) return;
  const cfg = buildChartConfig();
  chartInstance.data.labels = cfg.labels;
  chartInstance.data.datasets = cfg.datasets as never;
  const scales = chartInstance.options.scales as Record<string, { title?: { text?: string } }>;
  if (scales?.x?.title) scales.x.title.text = cfg.xTitle;
  if (scales?.y?.title) scales.y.title.text = cfg.yTitle;
  chartInstance.update();
}

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportLogsToCSV() {
  const header = ["time_s", "preset", "fo_cm", "fe_cm", "barrel_L_cm", "po_cm", "qo_cm", "pe_cm", "qe_cm", "total_mag"];
  const rows = dataLogs.value.map((d) => [
    d.time,
    d.preset,
    d.fo,
    d.fe,
    d.barrelLength,
    Number.isFinite(d.po) ? d.po.toFixed(3) : "Inf",
    Number.isFinite(d.qo) ? d.qo.toFixed(3) : "Inf",
    Number.isFinite(d.pe) ? d.pe.toFixed(3) : "Inf",
    Number.isFinite(d.qe) ? d.qe.toFixed(3) : "Inf",
    Number.isFinite(d.totalMag) ? d.totalMag.toFixed(3) : "Inf",
  ]);
  downloadCsv("microscope-telescope-simulation.csv", [header, ...rows]);
}

function exportChartCSV() {
  const cfg = buildChartConfig();
  const header = [cfg.xTitle, ...cfg.datasets.map((d) => d.label)];
  const rows = cfg.labels.map((lbl, idx) => [
    lbl,
    ...cfg.datasets.map((d) => d.data[idx] ?? ""),
  ]);
  downloadCsv(`microscope-telescope-${selectedChart.value}.csv`, [header, ...rows]);
}

// Sidebar resizing (Desktop only)
let isResizing = false;
function clampSidebarWidth(w: number) {
  const dynamicMax = Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH);
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, dynamicMax, w));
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

function animate() {
  animFrameId = requestAnimationFrame(animate);
  stepSimulation();
  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// Reactive watchers
watch(
  [focalObj, focalEye, barrelLength, objectDist, objectHeight, incidentAngleDeg, showFocalMarkers, showVirtualExtensions, showPhotons],
  () => {
    rebuildOpticsScene();
    updateChart();
  },
);

watch(selectedChart, () => {
  updateChart();
});

watch(locale, () => {
  rebuildOpticsScene();
  updateChart();
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    chartInstance?.resize();
    updateChart();
  }
});

onMounted(() => {
  initPhysics();
  initThree();
  initChart();
  window.addEventListener("resize", handleWindowResize);
  animate();
});

onBeforeUnmount(() => {
  if (animFrameId !== null) cancelAnimationFrame(animFrameId);
  stopResize();
  window.removeEventListener("resize", handleWindowResize);
  if (opticsGroup) disposeGroup(opticsGroup);
  controls?.dispose();
  chartInstance?.destroy();
  renderer?.dispose();
});
</script>

<style scoped>
input[type="range"] {
  touch-action: pan-y;
}
</style>
