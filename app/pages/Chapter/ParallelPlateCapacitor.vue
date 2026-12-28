<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Parallel Plate Capacitor & CRT Canvas -->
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
        <span class="loading loading-spinner loading-md text-sky-400 mr-2"></span>
        <span>{{ !isClient ? ui.loadingEnv : ui.loadingAssets }}</span>
      </div>

      <!-- Top Overlay Bar -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD -->
        <div
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[238px]"
        >
          <div
            class="font-bold tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm text-sky-300"
          >
            <Icon name="lucide:layers" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-emerald-300">
            <span>C</span>
            <span>{{ cap.C_pF.toFixed(2) }} pF</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-amber-300">
            <span>Q / V</span>
            <span>{{ cap.Q_nC.toFixed(2) }} nC / {{ cap.V.toFixed(1) }} V</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-sky-300">
            <span>E</span>
            <span>{{ cap.E_kVm.toFixed(2) }} kV/m</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-violet-300">
              <span>U = ½CV²</span>
              <span>{{ cap.U_nJ.toFixed(2) }} nJ</span>
            </div>
            <div v-if="mode === 'oscilloscope'" class="flex justify-between gap-4 text-rose-300">
              <span>y<sub>screen</sub> / θ</span>
              <span>
                {{ beam.hitPlate ? ui.hitPlateShort : `${beam.yScreenCm.toFixed(2)} cm / ${beam.angleDeg.toFixed(1)}°` }}
              </span>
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
              showField
                ? 'btn-info border-info'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleField"
            @click="showField = !showField"
          >
            <Icon name="lucide:arrow-down" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.layerField }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showCharges
                ? 'btn-warning border-warning'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleCharges"
            @click="showCharges = !showCharges"
          >
            <Icon name="lucide:plus-circle" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.layerCharges }}</span>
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

      <!-- Bottom Overlay Bar -->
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
            <span class="inline-block w-2 h-2 rounded-full bg-rose-400"></span>
            +Q
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-sky-400"></span>
            −Q
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
            E / e⁻
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-sm bg-violet-400/70"></span>
            κ={{ dielectricK.toFixed(1) }}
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
                  formula="C = \frac{\kappa \varepsilon_0 A}{d}, \qquad E = \frac{V}{d}, \qquad U = \frac{1}{2} C V^2 = \frac{Q^2}{2C}"
                  :inline="false"
                />
              </div>
            </section>

            <section>
              <h4 class="font-bold text-secondary mb-1">{{ ui.helpSec2Title }}</h4>
              <ul class="list-disc pl-5 space-y-1 text-xs sm:text-sm">
                <li>
                  <strong>{{ ui.helpConnectedTitle }}</strong>
                  {{ ui.helpConnectedBody }}
                </li>
                <li>
                  <strong>{{ ui.helpIsolatedTitle }}</strong>
                  {{ ui.helpIsolatedBody }}
                </li>
              </ul>
            </section>

            <section>
              <h4 class="font-bold text-secondary mb-1">{{ ui.helpSec3Title }}</h4>
              <p>{{ ui.helpSec3Body }}</p>
              <div class="bg-base-200 rounded-lg p-3 my-2 overflow-x-auto text-center">
                <MathLatex
                  formula="a_y = \frac{q E}{m} = \frac{q V}{m d}, \qquad y_{\text{exit}} = \frac{1}{2} a_y \left(\frac{L}{v_0}\right)^2, \qquad \tan\theta = \frac{q V L}{m d v_0^2}"
                  :inline="false"
                />
              </div>
              <p class="text-xs opacity-80">{{ ui.helpSec3Note }}</p>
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
            <!-- Mode selector -->
            <div>
              <div class="text-[11px] font-semibold opacity-70 mb-1.5">{{ ui.modeLabel }}</div>
              <div class="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 justify-start"
                  :class="mode === 'connected' ? 'btn-primary' : 'btn-outline'"
                  @click="setMode('connected')"
                >
                  <Icon name="lucide:battery-charging" class="h-3.5 w-3.5" />
                  {{ ui.modeConnected }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 justify-start"
                  :class="mode === 'isolated' ? 'btn-warning' : 'btn-outline'"
                  @click="setMode('isolated')"
                >
                  <Icon name="lucide:unlink" class="h-3.5 w-3.5" />
                  {{ ui.modeIsolated }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 justify-start"
                  :class="mode === 'oscilloscope' ? 'btn-info' : 'btn-outline'"
                  @click="setMode('oscilloscope')"
                >
                  <Icon name="lucide:activity" class="h-3.5 w-3.5" />
                  {{ ui.modeOscilloscope }}
                </button>
              </div>
            </div>

            <!-- Action buttons -->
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

            <!-- Capacitor Geometry & Dielectric Sliders -->
            <div class="space-y-2.5 text-xs">
              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.paramD }}</span>
                  <span class="font-mono text-primary font-bold">{{ plateDistCm.toFixed(1) }} cm</span>
                </div>
                <input
                  v-model.number="plateDistCm"
                  type="range"
                  min="1.0"
                  max="6.0"
                  step="0.1"
                  class="range range-primary range-sm lg:range-xs"
                />
              </div>

              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.paramA }}</span>
                  <span class="font-mono text-emerald-500 font-bold">{{ plateAreaCm2.toFixed(0) }} cm²</span>
                </div>
                <input
                  v-model.number="plateAreaCm2"
                  type="range"
                  min="100"
                  max="500"
                  step="10"
                  class="range range-success range-sm lg:range-xs"
                />
              </div>

              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.paramV }}</span>
                  <span class="font-mono text-amber-500 font-bold">
                    {{ mode === "isolated" ? `${cap.V.toFixed(1)} V (${ui.locked})` : `${batteryV.toFixed(0)} V` }}
                  </span>
                </div>
                <input
                  v-model.number="batteryV"
                  type="range"
                  min="-250"
                  max="250"
                  step="10"
                  :disabled="mode === 'isolated'"
                  class="range range-warning range-sm lg:range-xs"
                />
              </div>

              <div>
                <div class="flex justify-between mb-1">
                  <span class="font-medium">{{ ui.paramInsertion }}</span>
                  <span class="font-mono text-violet-500 font-bold">{{ Math.round(dielectricInsertion * 100) }}%</span>
                </div>
                <input
                  v-model.number="dielectricInsertion"
                  type="range"
                  min="0"
                  max="1"
                  step="0.02"
                  class="range range-secondary range-sm lg:range-xs"
                />
              </div>

              <div>
                <label class="text-[11px] font-medium block mb-1">{{ ui.paramMaterial }}</label>
                <select
                  v-model.number="dielectricK"
                  class="select select-bordered select-sm lg:select-xs w-full"
                >
                  <option :value="1.0">{{ ui.matAir }} (κ = 1.0)</option>
                  <option :value="3.5">{{ ui.matPaper }} (κ = 3.5)</option>
                  <option :value="5.0">{{ ui.matGlass }} (κ = 5.0)</option>
                  <option :value="8.0">{{ ui.matCeramic }} (κ = 8.0)</option>
                </select>
              </div>
            </div>

            <!-- Oscilloscope Beam Controls -->
            <div
              v-if="mode === 'oscilloscope'"
              class="pt-2 border-t border-base-300 space-y-2 text-xs"
            >
              <div class="text-[11px] font-bold text-info">{{ ui.beamSectionTitle }}</div>
              <div>
                <div class="flex justify-between mb-1">
                  <span>{{ ui.paramV0 }}</span>
                  <span class="font-mono font-bold text-info">{{ (beamSpeedMs / 1e6).toFixed(1) }} ×10⁶ m/s</span>
                </div>
                <input
                  v-model.number="beamSpeedMs"
                  type="range"
                  min="2e6"
                  max="12e6"
                  step="0.5e6"
                  class="range range-info range-sm lg:range-xs"
                />
              </div>
              <div>
                <div class="flex justify-between mb-1">
                  <span>{{ ui.paramQM }}</span>
                  <span class="font-mono font-bold">{{ qmScale.toFixed(1) }}× (e/m)</span>
                </div>
                <input
                  v-model.number="qmScale"
                  type="range"
                  min="0.3"
                  max="2.5"
                  step="0.1"
                  class="range range-accent range-sm lg:range-xs"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- Panel 2: Chart Panel -->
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
              <option value="bar">{{ ui.chartBar }}</option>
              <option value="history">{{ ui.chartHistory }}</option>
              <option value="deflection">{{ ui.chartDeflection }}</option>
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
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblC }}</div>
                <div class="font-bold text-emerald-500">{{ cap.C_pF.toFixed(2) }} pF</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblQ }}</div>
                <div class="font-bold text-amber-500">{{ cap.Q_nC.toFixed(2) }} nC</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblV }}</div>
                <div class="font-bold text-primary">{{ cap.V.toFixed(2) }} V</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblE }}</div>
                <div class="font-bold text-sky-500">{{ cap.E_kVm.toFixed(2) }} kV/m</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblU }}</div>
                <div class="font-bold text-violet-500">{{ cap.U_nJ.toFixed(2) }} nJ</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblKeff }}</div>
                <div class="font-bold">{{ cap.kEff.toFixed(2) }}</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblYExit }}</div>
                <div class="font-bold text-rose-500">{{ beam.yExitCm.toFixed(2) }} cm</div>
              </div>
              <div class="bg-base-200 rounded-lg px-2 py-1.5">
                <div class="opacity-60 font-sans text-[10px]">{{ ui.lblYScreen }}</div>
                <div class="font-bold text-rose-500">
                  {{ beam.hitPlate ? ui.hitPlateShort : `${beam.yScreenCm.toFixed(2)} cm` }}
                </div>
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
type CapMode = "connected" | "isolated" | "oscilloscope";
type ChartMode = "bar" | "history" | "deflection";

interface LogEntry {
  t: number;
  mode: CapMode;
  d_cm: number;
  A_cm2: number;
  dielectricK: number;
  insertion: number;
  C_pF: number;
  Q_nC: number;
  V: number;
  E_kVm: number;
  U_nJ: number;
  yScreenCm: number;
  angleDeg: number;
}

const EPS0 = 8.854187817e-12;
const E_OVER_M = 1.75882e11; // electron charge-to-mass ratio C/kg
const PLATE_LENGTH_M = 0.08; // 8 cm physical plate length for oscilloscope math
const DRIFT_LENGTH_M = 0.14; // 14 cm from plate exit to fluorescent screen

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const MAX_LOGS = 600;

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        title: "平行板電容器與電子束偏轉",
        subtitle: "介電質、定壓/定電量與示波器原理",
        hudTitle: "平行板電容器",
        hitPlateShort: "撞擊極板",
        loadingEnv: "正在初始化 3D 實驗室...",
        loadingAssets: "正在載入 3D 模型資產...",
        assetFallback: "部分 3D 模型改用簡易幾何體顯示",
        layerField: "電場線",
        layerCharges: "正負電荷",
        toggleField: "切換顯示均勻電場線",
        toggleCharges: "切換顯示極板表面電荷",
        resetCamera: "重設視角",
        helpTitle: "物理原理與說明",
        dragResizeTitle: "拖曳調整側邊欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        modeLabel: "實驗模式",
        modeConnected: "定壓接電源（V 固定）",
        modeIsolated: "絕緣斷開（Q 固定）",
        modeOscilloscope: "電子束偏轉（示波器）",
        restart: "重置模擬",
        pause: "暫停",
        resume: "繼續",
        paramD: "極板間距 d",
        paramA: "極板面積 A",
        paramV: "板間電壓 V",
        locked: "隨 C 變化",
        paramInsertion: "介電質插入深度",
        paramMaterial: "介電質材料",
        matAir: "真空 / 空氣",
        matPaper: "絕緣紙",
        matGlass: "玻璃",
        matCeramic: "高介電陶瓷",
        beamSectionTitle: "示波器電子束參數",
        paramV0: "粒子水平初速 v₀",
        paramQM: "比荷倍率 q/m",
        chartBar: "相對數值比較 (C, Q, V, E, U)",
        chartHistory: "變化趨勢追蹤 (相對初始 %)",
        chartDeflection: "電子束偏轉軌跡 y(x)",
        exportChartCsv: "匯出目前圖表 CSV",
        exportLogsCsv: "匯出完整模擬數據 CSV",
        lblC: "電容 C",
        lblQ: "電量 Q",
        lblV: "電壓 V",
        lblE: "電場 E",
        lblU: "靜電能 U",
        lblKeff: "等效介電常數",
        lblYExit: "出板偏轉 y",
        lblYScreen: "螢幕落點 y",
        lblTime: "模擬時間",
        statusConnected: "接電源模式：V 保持不變，拉大間距或插入介電質將改變 C、Q、E、U",
        statusIsolated: "斷開電源模式：Q 保持守恆，插入介電質將使電壓 V 與能量 U 下降",
        statusOscHit: "電子束已撞擊極板！請降低電壓 V、加大間距 d 或提高初速 v₀",
        statusOscOk: "示波器模式：虛擬反向切線必通過極板正中央 (L/2, 0)",
        modalTitle: "平行板電容器與帶電粒子偏轉（示波器）",
        close: "關閉",
        helpSec1Title: "1. 電容、均勻電場與靜電能",
        helpSec1Body:
          "平行板電容器內部可視為均勻電場，插入介電質（介電常數 κ）會提升等效電容：",
        helpSec2Title: "2. 接電源 (V 固定) vs 斷開電源 (Q 固定)",
        helpConnectedTitle: "定壓接電源 (V 固定)：",
        helpConnectedBody:
          "電池持續供應或回收電荷，C 變大時 Q 與 U 等比例增加，E = V/d 僅取決於間距 d。",
        helpIsolatedTitle: "絕緣斷開 (Q 固定)：",
        helpIsolatedBody:
          "總電量 Q 被鎖定，插入介電質使 C 變大後，板間電壓 V = Q/C、電場 E 與靜電能 U = Q²/(2C) 皆會下降。",
        helpSec3Title: "3. 電子束偏轉與示波器原理",
        helpSec3Body:
          "帶電粒子以初速 v₀ 水平射入極板後，垂直方向受均勻電場加速做拋物線運動，離開極板後沿切線等速直線飛向螢光幕：",
        helpSec3Note:
          "重要幾何性質：將螢光幕上的落點沿直線反向延長，必定精準交於極板正中央 (L/2, 0)！",
        creditsTitle: "3D 模型授權 (CC BY 4.0)",
        creditsDesc: "本場景重用來自 ",
        chartRelAxis: "相對初始值 (%)",
        chartPosAxis: "水平位置 x (cm)",
        chartVertAxis: "垂直偏轉 y (cm)",
        chartStepAxis: "取樣序號",
      }
    : {
        title: "Parallel-Plate Capacitor & CRT",
        subtitle: "Dielectric, V/Q Modes & Beam Deflection",
        hudTitle: "Parallel-Plate Capacitor",
        hitPlateShort: "Hit Plate",
        loadingEnv: "Initializing 3D lab...",
        loadingAssets: "Loading 3D lab assets...",
        assetFallback: "Some 3D models are using fallback geometry",
        layerField: "E-Field",
        layerCharges: "Charges",
        toggleField: "Toggle uniform E-field vectors",
        toggleCharges: "Toggle surface +Q / -Q markers",
        resetCamera: "Reset camera view",
        helpTitle: "Physics Guide & Credits",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        modeLabel: "Experiment Mode",
        modeConnected: "Connected (Constant V)",
        modeIsolated: "Isolated (Constant Q)",
        modeOscilloscope: "Electron Beam (CRT)",
        restart: "Restart",
        pause: "Pause",
        resume: "Resume",
        paramD: "Plate Spacing d",
        paramA: "Plate Area A",
        paramV: "Plate Voltage V",
        locked: "follows C",
        paramInsertion: "Dielectric Insertion",
        paramMaterial: "Dielectric Material",
        matAir: "Vacuum / Air",
        matPaper: "Paper",
        matGlass: "Glass",
        matCeramic: "Ceramic",
        beamSectionTitle: "CRT Beam Parameters",
        paramV0: "Initial Speed v₀",
        paramQM: "q/m Multiplier",
        chartBar: "Relative Snapshot (C, Q, V, E, U)",
        chartHistory: "Change History (% of baseline)",
        chartDeflection: "Beam Trajectory y(x)",
        exportChartCsv: "Export Chart CSV",
        exportLogsCsv: "Export Full Logs CSV",
        lblC: "Capacitance C",
        lblQ: "Charge Q",
        lblV: "Voltage V",
        lblE: "E-Field",
        lblU: "Energy U",
        lblKeff: "Effective κ",
        lblYExit: "Exit y",
        lblYScreen: "Screen y",
        lblTime: "Sim Time",
        statusConnected: "Connected: V is held constant; adjusting d or κ updates C, Q, E, and U",
        statusIsolated: "Isolated: Q is conserved; inserting dielectric lowers both V and U",
        statusOscHit: "Beam struck a plate! Lower V, increase d, or raise v₀",
        statusOscOk: "CRT Mode: Backward tangent always intersects plate center (L/2, 0)",
        modalTitle: "Parallel-Plate Capacitor & Beam Deflection",
        close: "Close",
        helpSec1Title: "1. Capacitance, E-Field & Stored Energy",
        helpSec1Body:
          "Between parallel plates the field is uniform; sliding a dielectric slab with constant κ raises the effective capacitance:",
        helpSec2Title: "2. Connected (Constant V) vs Isolated (Constant Q)",
        helpConnectedTitle: "Connected (Constant V): ",
        helpConnectedBody:
          "The battery keeps voltage fixed so Q and U scale with C, while E = V/d depends only on spacing d.",
        helpIsolatedTitle: "Isolated (Constant Q): ",
        helpIsolatedBody:
          "Total charge Q is locked, so inserting a dielectric raises C while lowering V = Q/C, E, and stored energy U = Q²/(2C).",
        helpSec3Title: "3. Electron Beam Deflection (Oscilloscope)",
        helpSec3Body:
          "Entering horizontally at v₀, electrons accelerate vertically inside the plates (parabola) and then drift straight to the phosphor screen:",
        helpSec3Note:
          "Classic theorem: the straight exit path extended backward always passes through the plate midpoint (L/2, 0)!",
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsDesc: "This scene reuses free low-poly models from ",
        chartRelAxis: "Relative to Baseline (%)",
        chartPosAxis: "Horizontal Position x (cm)",
        chartVertAxis: "Vertical Deflection y (cm)",
        chartStepAxis: "Sample Step",
      },
);

useHead(() => ({
  title: `${ui.value.title} | PhySim`,
}));

// Reactive state
const isClient = ref(false);
const isLoadingAssets = ref(true);
const assetFallbackUsed = ref(false);
const showHelpModal = ref(false);
const sidebarWidth = ref(348);
const activeMobileTab = ref<MobilePanelTab>("control");
const mode = ref<CapMode>("connected");
const selectedChart = ref<ChartMode>("bar");
const isPaused = ref(false);
const showField = ref(true);
const showCharges = ref(true);

// Parameters
const plateDistCm = ref(2.5);
const plateAreaCm2 = ref(250);
const batteryV = ref(120);
const dielectricK = ref(5.0);
const dielectricInsertion = ref(0.0);
const beamSpeedMs = ref(6.0e6);
const qmScale = ref(1.0);
const lockedChargeC = ref(0);

const simTime = ref(0);
const logs = ref<LogEntry[]>([]);
const historyBuf = ref<Array<{ step: number; c: number; q: number; v: number; e: number; u: number }>>([]);
let baseline = { C: 1, Q: 1, V: 1, E: 1, U: 1 };
let histStep = 0;

// Capacitor physics calculation
function computeC(dCm: number, areaCm2: number, k: number, ins: number): number {
  const d = dCm * 1e-2;
  const A = areaCm2 * 1e-4;
  const kEff = (1 - ins) + k * ins;
  return (EPS0 * A * kEff) / d;
}

const cap = computed(() => {
  const kEff = (1 - dielectricInsertion.value) + dielectricK.value * dielectricInsertion.value;
  const C = computeC(plateDistCm.value, plateAreaCm2.value, dielectricK.value, dielectricInsertion.value);
  const V = mode.value === "isolated" ? lockedChargeC.value / Math.max(1e-18, C) : batteryV.value;
  const Q = mode.value === "isolated" ? lockedChargeC.value : C * V;
  const dM = plateDistCm.value * 1e-2;
  const E = V / dM;
  const U = 0.5 * C * V * V;
  return {
    kEff,
    C,
    C_pF: C * 1e12,
    Q,
    Q_nC: Q * 1e9,
    V,
    E,
    E_kVm: E * 1e-3,
    U,
    U_nJ: U * 1e9,
  };
});

// Electron beam kinematics (oscilloscope mode)
const beam = computed(() => {
  const dM = plateDistCm.value * 1e-2;
  const halfD = dM / 2;
  const V = cap.value.V;
  const v0 = Math.max(1e5, beamSpeedMs.value);
  // Electrons have negative charge; positive top plate deflects upward (+y)
  const ay = (E_OVER_M * qmScale.value * V) / dM;
  const tExit = PLATE_LENGTH_M / v0;
  let hitPlate = false;
  let xHit = PLATE_LENGTH_M;

  if (Math.abs(ay) > 1e-6) {
    const tHit = Math.sqrt(dM / Math.abs(ay));
    if (tHit < tExit) {
      hitPlate = true;
      xHit = v0 * tHit;
    }
  }

  const yExit = 0.5 * ay * tExit * tExit;
  const vyExit = ay * tExit;
  const slope = vyExit / v0;
  const angleDeg = (Math.atan(slope) * 180) / Math.PI;
  const yScreen = hitPlate ? Math.sign(yExit) * halfD : yExit + slope * DRIFT_LENGTH_M;

  return {
    ay,
    hitPlate,
    xHit,
    halfD,
    yExitCm: yExit * 100,
    yScreenCm: yScreen * 100,
    angleDeg,
    slope,
  };
});

const statusBanner = computed(() => {
  if (mode.value === "isolated") {
    return {
      icon: "lucide:unlink",
      text: ui.value.statusIsolated,
      classes: "bg-amber-950/85 text-amber-200 border-amber-400/40",
    };
  }
  if (mode.value === "oscilloscope") {
    if (beam.value.hitPlate) {
      return {
        icon: "lucide:alert-triangle",
        text: ui.value.statusOscHit,
        classes: "bg-rose-950/85 text-rose-200 border-rose-400/40",
      };
    }
    return {
      icon: "lucide:check-circle-2",
      text: ui.value.statusOscOk,
      classes: "bg-sky-950/85 text-sky-200 border-sky-400/40",
    };
  }
  return {
    icon: "lucide:battery-charging",
    text: ui.value.statusConnected,
    classes: "bg-emerald-950/85 text-emerald-200 border-emerald-400/40",
  };
});

function captureBaseline() {
  const c = cap.value;
  baseline = {
    C: Math.max(1e-18, c.C),
    Q: Math.max(1e-18, Math.abs(c.Q)),
    V: Math.max(1e-6, Math.abs(c.V)),
    E: Math.max(1e-6, Math.abs(c.E)),
    U: Math.max(1e-18, c.U),
  };
}

function recordHistoryPoint() {
  const c = cap.value;
  histStep++;
  historyBuf.value.push({
    step: histStep,
    c: (c.C / baseline.C) * 100,
    q: (Math.abs(c.Q) / baseline.Q) * 100,
    v: (Math.abs(c.V) / baseline.V) * 100,
    e: (Math.abs(c.E) / baseline.E) * 100,
    u: (c.U / baseline.U) * 100,
  });
  if (historyBuf.value.length > 60) {
    historyBuf.value.shift();
  }
}

function setMode(next: CapMode) {
  if (next === "isolated" && mode.value !== "isolated") {
    lockedChargeC.value = cap.value.Q;
  }
  mode.value = next;
  if (next === "oscilloscope") {
    dielectricInsertion.value = 0;
    selectedChart.value = "deflection";
  }
  captureBaseline();
  updateChart();
}

// Refs & handles
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let physicsWorld: CANNON.World | null = null;
let chartInstance: Chart | null = null;
let rafId: number | null = null;
let isResizing = false;
let frameCounter = 0;

const loadedModels: NormalizedPolyforkModel[] = [];
const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

// Scene layout constants (foreground apparatus clear of background lab props)
const CAP_CENTER_Y = 2.25;
const PED_TOP_Y = 1.0;
const PED_THICKNESS = 0.16;
const PED_CENTER_X = -0.2;
const PED_WIDTH = 6.6;
const PED_DEPTH = 3.0;
const SCREEN_X = 4.6;

// Dynamic 3D objects
let topPlate: THREE.Mesh | null = null;
let botPlate: THREE.Mesh | null = null;
let botPlatePost: THREE.Mesh | null = null;
let dielectricSlab: THREE.Mesh | null = null;
let fieldArrows: THREE.ArrowHelper[] = [];
let topCharges: THREE.Mesh[] = [];
let botCharges: THREE.Mesh[] = [];
let batteryGroup: THREE.Group | null = null;
let beamGroup: THREE.Group | null = null;
let beamLine: THREE.Line | null = null;
let tangentLine: THREE.Line | null = null;
let screenDot: THREE.Mesh | null = null;
let electronPulse: THREE.Mesh | null = null;
let beamPoints: THREE.Vector3[] = [];
let electronProgress = 0;

// Helpers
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

function initPhysics() {
  physicsWorld = new CANNON.World({
    gravity: new CANNON.Vec3(0, -9.82, 0),
  });
  const ground = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane() });
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  physicsWorld.addBody(ground);
}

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

  scene.add(new THREE.HemisphereLight("#c7ddff", "#1a2234", 0.9));

  const keyLight = new THREE.DirectionalLight("#fff5e0", 1.8);
  keyLight.position.set(8, 13, 10);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight("#38bdf8", 0.7);
  rimLight.position.set(-10, 6, -8);
  scene.add(rimLight);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ color: "#0b1628", roughness: 0.92, metalness: 0.1 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(32, 32, "#1e3a5f", "#13233d");
  grid.position.y = 0.005;
  scene.add(grid);

  buildCapacitorScene();
  resetCameraView();
}

function buildCapacitorScene() {
  if (!scene) return;
  const centerY = CAP_CENTER_Y;

  // Dedicated insulating optical table base resting cleanly on floor (y = 0)
  const pedMat = new THREE.MeshStandardMaterial({ color: "#111f36", roughness: 0.5, metalness: 0.3 });
  const legMat = new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.45, metalness: 0.65 });
  const pedY = PED_TOP_Y - PED_THICKNESS / 2;
  const ped = new THREE.Mesh(
    new THREE.BoxGeometry(PED_WIDTH, PED_THICKNESS, PED_DEPTH),
    pedMat,
  );
  ped.position.set(PED_CENTER_X, pedY, 0);
  ped.receiveShadow = true;
  ped.castShadow = true;
  scene.add(ped);

  // Subtle rim trim on optical table for clear depth separation
  const pedTrim = new THREE.Mesh(
    new THREE.BoxGeometry(PED_WIDTH + 0.06, 0.03, PED_DEPTH + 0.06),
    new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.35, metalness: 0.7 }),
  );
  pedTrim.position.set(PED_CENTER_X, PED_TOP_Y - 0.015, 0);
  scene.add(pedTrim);

  // Four sturdy table legs down to y = 0
  const legHeight = PED_TOP_Y - PED_THICKNESS;
  const legGeo = new THREE.CylinderGeometry(0.08, 0.095, legHeight, 12);
  const footGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.05, 12);
  for (const dx of [-2.85, 2.85]) {
    for (const dz of [-1.12, 1.12]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(PED_CENTER_X + dx, legHeight / 2, dz);
      leg.castShadow = true;
      leg.receiveShadow = true;
      scene.add(leg);

      const foot = new THREE.Mesh(footGeo, legMat);
      foot.position.set(PED_CENTER_X + dx, 0.025, dz);
      foot.receiveShadow = true;
      scene.add(foot);
    }
  }

  // Insulating support post connecting lower plate to optical table
  botPlatePost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.14, 1.0, 14),
    new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.45, metalness: 0.3 }),
  );
  botPlatePost.position.set(0, PED_TOP_Y + 0.2, 0);
  botPlatePost.castShadow = true;
  scene.add(botPlatePost);

  // Static collider matching the optical table surface
  physicsWorld?.addBody(
    new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Box(new CANNON.Vec3(PED_WIDTH / 2, PED_TOP_Y / 2, PED_DEPTH / 2)),
      position: new CANNON.Vec3(PED_CENTER_X, PED_TOP_Y / 2, 0),
    }),
  );

  // Metal plates
  const plateMatTop = new THREE.MeshStandardMaterial({
    color: "#94a3b8",
    metalness: 0.82,
    roughness: 0.22,
  });
  const plateMatBot = new THREE.MeshStandardMaterial({
    color: "#94a3b8",
    metalness: 0.82,
    roughness: 0.22,
  });
  const plateGeo = new THREE.BoxGeometry(3.2, 0.14, 1.9);
  topPlate = new THREE.Mesh(plateGeo, plateMatTop);
  topPlate.castShadow = true;
  topPlate.position.set(0, centerY + 0.7, 0);
  scene.add(topPlate);

  botPlate = new THREE.Mesh(plateGeo, plateMatBot);
  botPlate.castShadow = true;
  botPlate.position.set(0, centerY - 0.7, 0);
  scene.add(botPlate);

  // Dielectric slab
  dielectricSlab = new THREE.Mesh(
    new THREE.BoxGeometry(3.12, 1.2, 1.82),
    new THREE.MeshStandardMaterial({
      color: "#a78bfa",
      transparent: true,
      opacity: 0.42,
      roughness: 0.2,
      metalness: 0.1,
    }),
  );
  dielectricSlab.position.set(-3.2, centerY, 0);
  scene.add(dielectricSlab);

  // E-field arrows
  fieldArrows = [];
  for (let ix = -2; ix <= 2; ix++) {
    for (let iz = -1; iz <= 1; iz += 2) {
      const arrow = new THREE.ArrowHelper(
        new THREE.Vector3(0, -1, 0),
        new THREE.Vector3(ix * 0.62, centerY + 0.5, iz * 0.4),
        1.0,
        0x38bdf8,
        0.18,
        0.09,
      );
      scene.add(arrow);
      fieldArrows.push(arrow);
    }
  }

  // Surface charge markers
  topCharges = [];
  botCharges = [];
  const chargeGeo = new THREE.SphereGeometry(0.065, 10, 10);
  const posMat = new THREE.MeshStandardMaterial({ color: "#fb7185", emissive: "#e11d48", emissiveIntensity: 0.8 });
  const negMat = new THREE.MeshStandardMaterial({ color: "#38bdf8", emissive: "#0284c7", emissiveIntensity: 0.8 });
  for (let ix = -2; ix <= 2; ix++) {
    for (let iz = -1; iz <= 1; iz++) {
      const tMesh = new THREE.Mesh(chargeGeo, posMat);
      tMesh.position.set(ix * 0.58, centerY + 0.6, iz * 0.52);
      scene.add(tMesh);
      topCharges.push(tMesh);

      const bMesh = new THREE.Mesh(chargeGeo, negMat);
      bMesh.position.set(ix * 0.58, centerY - 0.6, iz * 0.52);
      scene.add(bMesh);
      botCharges.push(bMesh);
    }
  }

  // Battery indicator (resting cleanly on pedestal top in connected/CRT modes)
  batteryGroup = new THREE.Group();
  batteryGroup.position.set(-2.35, PED_TOP_Y + 0.375, 1.18);
  const battBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.75, 0.4),
    new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.4, metalness: 0.5 }),
  );
  battBody.castShadow = true;
  const battCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.14, 0.41),
    new THREE.MeshStandardMaterial({ color: "#f59e0b", emissive: "#b45309", emissiveIntensity: 0.4 }),
  );
  battCap.position.y = 0.42;
  batteryGroup.add(battBody, battCap);
  scene.add(batteryGroup);

  // CRT Electron Gun + Beam + Fluorescent Screen
  beamGroup = new THREE.Group();

  // Electron gun cylinder (left) mounted to the optical table
  const gunX = -2.95;
  const gun = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.28, 0.8, 16),
    new THREE.MeshStandardMaterial({ color: "#334155", metalness: 0.75, roughness: 0.3 }),
  );
  gun.rotation.z = Math.PI / 2;
  gun.position.set(gunX, centerY, 0);
  gun.castShadow = true;
  beamGroup.add(gun);

  const gunMountHeight = centerY - 0.18 - PED_TOP_Y;
  const gunMount = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.12, gunMountHeight, 12),
    legMat,
  );
  gunMount.position.set(gunX, PED_TOP_Y + gunMountHeight / 2, 0);
  gunMount.castShadow = true;
  beamGroup.add(gunMount);

  // Phosphor screen (right) with grounded floor stand
  const screenX = SCREEN_X;
  const screenFrameHeight = 2.8;
  const screenFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, screenFrameHeight, 2.2),
    new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.35, metalness: 0.6 }),
  );
  screenFrame.position.set(screenX, centerY, 0);
  screenFrame.castShadow = true;
  beamGroup.add(screenFrame);

  const screenBottomY = centerY - screenFrameHeight / 2;
  const screenStandH = Math.max(0.1, screenBottomY - 0.08);
  const screenStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.12, screenStandH, 12),
    legMat,
  );
  screenStand.position.set(screenX, 0.08 + screenStandH / 2, 0);
  screenStand.castShadow = true;
  beamGroup.add(screenStand);

  const screenBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 0.08, 1.8),
    legMat,
  );
  screenBase.position.set(screenX, 0.04, 0);
  screenBase.receiveShadow = true;
  screenBase.castShadow = true;
  beamGroup.add(screenBase);

  const screenFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.96, 2.52),
    new THREE.MeshStandardMaterial({
      color: "#052e16",
      emissive: "#064e3b",
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide,
    }),
  );
  screenFace.rotation.y = -Math.PI / 2;
  screenFace.position.set(screenX - 0.08, centerY, 0);
  beamGroup.add(screenFace);

  beamLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: "#34d399" }),
  );
  beamGroup.add(beamLine);

  tangentLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineDashedMaterial({ color: "#fbbf24", dashSize: 0.14, gapSize: 0.1 }),
  );
  beamGroup.add(tangentLine);

  screenDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 14, 14),
    new THREE.MeshStandardMaterial({ color: "#86efac", emissive: "#22c55e", emissiveIntensity: 1.8 }),
  );
  screenDot.position.set(screenX - 0.11, centerY, 0);
  beamGroup.add(screenDot);

  electronPulse = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 12, 12),
    new THREE.MeshStandardMaterial({ color: "#67e8f9", emissive: "#22d3ee", emissiveIntensity: 1.6 }),
  );
  beamGroup.add(electronPulse);

  scene.add(beamGroup);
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

  // Scale background lab furniture proportionally so it never swallows or blocks the foreground apparatus.
  // Note: lab-bench.glb raw aspect is [2.0, 1.414, 0.65], so targetLength 3.4 gives height ~2.4 m.
  const results = await Promise.allSettled([
    tryLoad("/models/polyfork/lab-bench.glb", { targetLength: 3.4, alignBottomToZero: true }, [3.4, 2.4, 1.1], 0x334155),
    tryLoad("/models/polyfork/oscilloscope-bench-station.glb", { targetLength: 1.7, alignBottomToZero: true }, [1.7, 0.65, 0.46], 0x1e293b),
    tryLoad("/models/polyfork/teaching-board.glb", { targetLength: 5.2, alignBottomToZero: true }, [5.2, 2.0, 0.31], 0x1e293b),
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
    const benchZ = -5.0;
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
    const scopeZ = -4.6;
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
    board.object.position.set(0.0, 1.1, -6.4);
    scene.add(board.object);
  }

  const lamp = results[3]?.status === "fulfilled" ? results[3].value : null;
  if (lamp) {
    lamp.object.position.set(-7.2, 0, -3.4);
    scene.add(lamp.object);
  }

  const stool = results[4]?.status === "fulfilled" ? results[4].value : null;
  if (stool) {
    stool.object.position.set(4.3, 0, -3.4);
    scene.add(stool.object);
  }

  assetFallbackUsed.value = fallbackCount > 0;
  isLoadingAssets.value = false;
}

function updateDynamicVisuals() {
  const centerY = CAP_CENTER_Y;
  const visualD = 0.45 + (plateDistCm.value / 6.0) * 1.45;
  const halfD = visualD / 2;
  const areaScale = Math.sqrt(plateAreaCm2.value / 250);

  if (topPlate && botPlate) {
    topPlate.position.y = centerY + halfD + 0.07;
    botPlate.position.y = centerY - halfD - 0.07;
    topPlate.scale.set(areaScale, 1, areaScale);
    botPlate.scale.set(areaScale, 1, areaScale);
  }

  if (botPlatePost) {
    const botBottomY = centerY - halfD - 0.14;
    const postH = Math.max(0.04, botBottomY - PED_TOP_Y);
    botPlatePost.scale.set(1, postH, 1);
    botPlatePost.position.y = PED_TOP_Y + postH / 2;
  }

  if (dielectricSlab) {
    dielectricSlab.scale.set(areaScale, (visualD * 0.88) / 1.2, areaScale);
    const fullW = 3.12 * areaScale;
    dielectricSlab.position.x = -fullW * (1 - dielectricInsertion.value);
    dielectricSlab.position.y = centerY;
    dielectricSlab.visible = dielectricInsertion.value > 0.01 && mode.value !== "oscilloscope";
  }

  // E-field arrows
  const eDir = cap.value.V >= 0 ? -1 : 1;
  const eLen = Math.max(0.15, visualD * 0.82);
  const eVisible = showField.value && Math.abs(cap.value.V) > 0.5;
  for (const arrow of fieldArrows) {
    arrow.visible = eVisible;
    if (eVisible) {
      arrow.setDirection(new THREE.Vector3(0, eDir, 0));
      arrow.position.y = centerY - eDir * (eLen / 2);
      arrow.setLength(eLen, 0.16, 0.08);
    }
  }

  // Surface charges
  const showC = showCharges.value && Math.abs(cap.value.Q) > 1e-13;
  for (const m of topCharges) {
    m.visible = showC;
    m.position.y = centerY + halfD - 0.03;
    const mat = m.material as THREE.MeshStandardMaterial;
    mat.color.set(cap.value.V >= 0 ? "#fb7185" : "#38bdf8");
    mat.emissive.set(cap.value.V >= 0 ? "#e11d48" : "#0284c7");
  }
  for (const m of botCharges) {
    m.visible = showC;
    m.position.y = centerY - halfD + 0.03;
    const mat = m.material as THREE.MeshStandardMaterial;
    mat.color.set(cap.value.V >= 0 ? "#38bdf8" : "#fb7185");
    mat.emissive.set(cap.value.V >= 0 ? "#0284c7" : "#e11d48");
  }

  if (batteryGroup) {
    batteryGroup.visible = mode.value !== "isolated";
  }

  // CRT Electron beam
  if (beamGroup && beamLine && tangentLine && screenDot && electronPulse) {
    const showBeam = mode.value === "oscilloscope";
    beamGroup.visible = showBeam;
    if (showBeam) {
      const b = beam.value;
      const plateHalfLen = 1.6 * areaScale;
      const screenX = SCREEN_X;
      const yScale = halfD / Math.max(0.001, b.halfD);

      beamPoints = [];
      beamPoints.push(new THREE.Vector3(-2.55, centerY, 0));
      const xStart = -plateHalfLen;
      const steps = 28;
      const xLimit = b.hitPlate ? (b.xHit / PLATE_LENGTH_M) * (plateHalfLen * 2) + xStart : plateHalfLen;

      for (let i = 0; i <= steps; i++) {
        const x = xStart + ((xLimit - xStart) * i) / steps;
        const frac = (x - xStart) / (plateHalfLen * 2);
        const xPhys = frac * PLATE_LENGTH_M;
        const t = xPhys / Math.max(1e5, beamSpeedMs.value);
        const yPhys = 0.5 * b.ay * t * t;
        const yVis = Math.max(-halfD, Math.min(halfD, yPhys * yScale));
        beamPoints.push(new THREE.Vector3(x, centerY + yVis, 0));
      }

      if (!b.hitPlate) {
        const yExitVis = (b.yExitCm / 100) * yScale;
        const yScreenVis = Math.max(-1.2, Math.min(1.2, (b.yScreenCm / 100) * yScale));
        beamPoints.push(new THREE.Vector3(screenX - 0.1, centerY + yScreenVis, 0));
        screenDot.visible = true;
        screenDot.position.set(screenX - 0.1, centerY + yScreenVis, 0);

        // Dashed backward tangent to plate center (0, centerY, 0)
        tangentLine.visible = true;
        tangentLine.geometry.dispose();
        tangentLine.geometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, centerY, 0),
          new THREE.Vector3(plateHalfLen, centerY + yExitVis, 0),
        ]);
        tangentLine.computeLineDistances();
      } else {
        screenDot.visible = false;
        tangentLine.visible = false;
      }

      beamLine.geometry.dispose();
      beamLine.geometry = new THREE.BufferGeometry().setFromPoints(beamPoints);
    }
  }
}

// Logging & CSV export
function clearLogs() {
  logs.value = [];
  historyBuf.value = [];
  histStep = 0;
}

function logFrame() {
  const c = cap.value;
  const b = beam.value;
  logs.value.push({
    t: Number(simTime.value.toFixed(4)),
    mode: mode.value,
    d_cm: plateDistCm.value,
    A_cm2: plateAreaCm2.value,
    dielectricK: dielectricK.value,
    insertion: dielectricInsertion.value,
    C_pF: c.C_pF,
    Q_nC: c.Q_nC,
    V: c.V,
    E_kVm: c.E_kVm,
    U_nJ: c.U_nJ,
    yScreenCm: b.yScreenCm,
    angleDeg: b.angleDeg,
  });
  if (logs.value.length > MAX_LOGS) logs.value.shift();
}

function exportLogsToCSV() {
  const headers = [
    "time_s",
    "mode",
    "d_cm",
    "A_cm2",
    "kappa",
    "insertion",
    "C_pF",
    "Q_nC",
    "V_V",
    "E_kVm",
    "U_nJ",
    "yScreen_cm",
    "angle_deg",
  ];
  const rows = logs.value.map((e) =>
    [
      e.t,
      e.mode,
      e.d_cm.toFixed(2),
      e.A_cm2.toFixed(0),
      e.dielectricK.toFixed(1),
      e.insertion.toFixed(2),
      e.C_pF.toFixed(3),
      e.Q_nC.toFixed(3),
      e.V.toFixed(2),
      e.E_kVm.toFixed(3),
      e.U_nJ.toFixed(3),
      e.yScreenCm.toFixed(3),
      e.angleDeg.toFixed(2),
    ].join(","),
  );
  downloadCSV("parallel-plate-capacitor-logs.csv", [headers.join(","), ...rows].join("\n"));
}

function exportChartToCSV() {
  if (!chartInstance) return;
  const labels = (chartInstance.data.labels || []) as Array<string | number>;
  const datasets = chartInstance.data.datasets || [];
  const header = ["x", ...datasets.map((d) => `"${d.label || "series"}"`)].join(",");
  const rows = labels.map((lbl, idx) =>
    [lbl, ...datasets.map((d) => (Array.isArray(d.data) ? d.data[idx] ?? "" : ""))].join(","),
  );
  downloadCSV(`capacitor-chart-${selectedChart.value}.csv`, [header, ...rows].join("\n"));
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

// Chart.js
function rebuildChart() {
  if (!chartCanvasRef.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  const c = cap.value;
  if (selectedChart.value === "bar") {
    chartInstance = new Chart(chartCanvasRef.value, {
      type: "bar",
      data: {
        labels: ["C", "Q", "V", "E", "U"],
        datasets: [
          {
            label: ui.value.chartRelAxis,
            data: [
              Number(((c.C / baseline.C) * 100).toFixed(1)),
              Number(((Math.abs(c.Q) / baseline.Q) * 100).toFixed(1)),
              Number(((Math.abs(c.V) / baseline.V) * 100).toFixed(1)),
              Number(((Math.abs(c.E) / baseline.E) * 100).toFixed(1)),
              Number(((c.U / baseline.U) * 100).toFixed(1)),
            ],
            backgroundColor: ["#34d399", "#fbbf24", "#3b82f6", "#38bdf8", "#a78bfa"],
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { display: false } },
        scales: {
          y: {
            beginAtZero: true,
            title: { display: true, text: ui.value.chartRelAxis, font: { size: 10 } },
            ticks: { font: { size: 9 } },
          },
        },
      },
    });
    return;
  }

  if (selectedChart.value === "history") {
    chartInstance = new Chart(chartCanvasRef.value, {
      type: "line",
      data: {
        labels: historyBuf.value.map((p) => p.step),
        datasets: [
          { label: "C (%)", data: historyBuf.value.map((p) => p.c), borderColor: "#34d399", pointRadius: 0, borderWidth: 2 },
          { label: "Q (%)", data: historyBuf.value.map((p) => p.q), borderColor: "#fbbf24", pointRadius: 0, borderWidth: 2 },
          { label: "V (%)", data: historyBuf.value.map((p) => p.v), borderColor: "#3b82f6", pointRadius: 0, borderWidth: 2, borderDash: [4, 2] },
          { label: "E (%)", data: historyBuf.value.map((p) => p.e), borderColor: "#38bdf8", pointRadius: 0, borderWidth: 1.5 },
          { label: "U (%)", data: historyBuf.value.map((p) => p.u), borderColor: "#a78bfa", pointRadius: 0, borderWidth: 1.8 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { labels: { boxWidth: 10, font: { size: 10 } } } },
        scales: {
          x: { title: { display: true, text: ui.value.chartStepAxis, font: { size: 10 } }, ticks: { maxTicksLimit: 6, font: { size: 9 } } },
          y: { title: { display: true, text: ui.value.chartRelAxis, font: { size: 10 } }, ticks: { font: { size: 9 } } },
        },
      },
    });
    return;
  }

  // Deflection trajectory y(x)
  const b = beam.value;
  const xs: number[] = [];
  const ys: number[] = [];
  const v0 = Math.max(1e5, beamSpeedMs.value);
  const totalCm = (PLATE_LENGTH_M + DRIFT_LENGTH_M) * 100;
  for (let xCm = 0; xCm <= totalCm; xCm += 0.8) {
    const xM = xCm / 100;
    let yM = 0;
    if (xM <= PLATE_LENGTH_M) {
      const t = xM / v0;
      yM = 0.5 * b.ay * t * t;
    } else {
      yM = b.yExitCm / 100 + b.slope * (xM - PLATE_LENGTH_M);
    }
    xs.push(Number(xCm.toFixed(1)));
    ys.push(Number((yM * 100).toFixed(2)));
  }

  chartInstance = new Chart(chartCanvasRef.value, {
    type: "line",
    data: {
      labels: xs,
      datasets: [
        {
          label: "y(x) cm",
          data: ys,
          borderColor: "#34d399",
          backgroundColor: "rgba(52,211,153,0.14)",
          pointRadius: 0,
          borderWidth: 2,
          fill: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: { legend: { labels: { boxWidth: 10, font: { size: 10 } } } },
      scales: {
        x: { title: { display: true, text: ui.value.chartPosAxis, font: { size: 10 } }, ticks: { maxTicksLimit: 7, font: { size: 9 } } },
        y: { title: { display: true, text: ui.value.chartVertAxis, font: { size: 10 } }, ticks: { font: { size: 9 } } },
      },
    },
  });
}

function updateChart() {
  rebuildChart();
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale = aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  camera.position.set(1.0, 3.8, Math.min(controls.maxDistance * 0.9, 9.2 * aspectScale));
  controls.target.set(0.5, CAP_CENTER_Y - 0.1, 0);
  controls.update();
}

function togglePause() {
  isPaused.value = !isPaused.value;
}

function resetSimulation() {
  simTime.value = 0;
  electronProgress = 0;
  plateDistCm.value = 2.5;
  plateAreaCm2.value = 250;
  batteryV.value = 120;
  dielectricInsertion.value = 0;
  if (mode.value === "isolated") {
    lockedChargeC.value = computeC(2.5, 250, dielectricK.value, 0) * 120;
  }
  clearLogs();
  captureBaseline();
  recordHistoryPoint();
  logFrame();
  updateDynamicVisuals();
  updateChart();
}

function stepSimulation() {
  const dt = 1 / 60;
  if (physicsWorld) physicsWorld.step(dt);
  if (!isPaused.value) {
    simTime.value += dt;
    electronProgress = (electronProgress + dt * 0.9) % 1;
    if (electronPulse && beamPoints.length >= 2 && mode.value === "oscilloscope") {
      const idxF = electronProgress * (beamPoints.length - 1);
      const i0 = Math.floor(idxF);
      const frac = idxF - i0;
      const a = beamPoints[i0]!;
      const b = beamPoints[Math.min(beamPoints.length - 1, i0 + 1)]!;
      electronPulse.position.copy(a).lerp(b, frac);
    }
    frameCounter++;
    if (frameCounter % 15 === 0) {
      logFrame();
    }
  }
  updateDynamicVisuals();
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

watch([plateDistCm, plateAreaCm2, batteryV, dielectricK, dielectricInsertion, beamSpeedMs, qmScale], () => {
  recordHistoryPoint();
  logFrame();
  updateDynamicVisuals();
  updateChart();
});

watch(selectedChart, () => {
  updateChart();
});

watch(locale, () => {
  updateChart();
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    updateChart();
  }
});

onMounted(async () => {
  isClient.value = true;
  await nextTick();
  initPhysics();
  initThree();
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
