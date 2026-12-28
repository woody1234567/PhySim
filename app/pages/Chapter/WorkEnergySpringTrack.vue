<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Spring & Track Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[290px] max-h-[450px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#0b1220]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
      ></canvas>

      <!-- Loading Overlay -->
      <div
        v-if="!isClient || isLoadingAssets"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#0b1220]/90 text-slate-200 backdrop-blur-sm"
      >
        <span class="loading loading-spinner loading-md text-sky-400 mr-2"></span>
        <span class="text-xs sm:text-sm">{{ ui.loadingEnv }}</span>
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD -->
        <div
          class="rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[260px]"
        >
          <div
            class="font-bold text-emerald-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon name="lucide:zap" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4 items-center">
            <span class="text-slate-300">{{ ui.hudStatus }}</span>
            <span
              class="font-bold px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] whitespace-nowrap"
              :class="statusBadge.className"
            >
              {{ statusBadge.label }}
            </span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">v / h</span>
            <span class="font-bold text-sky-300">
              {{ Math.abs(stateV).toFixed(2) }} m/s | {{ currentHeight.toFixed(2) }} m
            </span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">E<sub>0</sub> ({{ ui.hudInitialE }})</span>
            <span class="font-bold text-amber-300">{{ initialEnergy.toFixed(1) }} J</span>
          </div>

          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-emerald-300">
              <span>K ({{ ui.kinetic }})</span>
              <span>{{ energyK.toFixed(1) }} J</span>
            </div>
            <div class="flex justify-between gap-4 text-sky-300">
              <span>U<sub>g</sub> ({{ ui.gravitational }})</span>
              <span>{{ energyUg.toFixed(1) }} J</span>
            </div>
            <div class="flex justify-between gap-4 text-violet-300">
              <span>U<sub>s</sub> ({{ ui.elastic }})</span>
              <span>{{ energyUs.toFixed(1) }} J</span>
            </div>
            <div class="flex justify-between gap-4 text-rose-300">
              <span>E<sub>loss</sub> ({{ ui.heatLoss }})</span>
              <span>{{ energyLoss.toFixed(1) }} J</span>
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
              !isRunning
                ? 'btn-success border-success'
                : isPaused
                  ? 'btn-warning border-warning'
                  : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="!isRunning ? ui.launchBtn : isPaused ? ui.resume : ui.pause"
            @click="onPrimaryAction"
          >
            <Icon
              :name="!isRunning ? 'lucide:play' : isPaused ? 'lucide:play' : 'lucide:pause'"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
            <span class="hidden sm:inline">
              {{ !isRunning ? ui.launchShort : isPaused ? ui.resumeShort : ui.pauseShort }}
            </span>
          </button>

          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800"
            :title="ui.resetViewTitle"
            @click="resetCameraView"
          >
            <Icon name="lucide:focus" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>

          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border bg-sky-600/90 text-white border-sky-400/50 hover:bg-sky-500"
            :title="ui.restartTitle"
            @click="resetSimulation"
          >
            <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.resetShort }}</span>
          </button>

          <button
            type="button"
            class="btn btn-xs sm:btn-sm btn-circle shadow backdrop-blur bg-slate-900/78 text-slate-100 border border-white/15 hover:bg-slate-800"
            :title="ui.helpBtn"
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
          v-if="assetFallbackNotice"
          class="pointer-events-auto rounded-lg bg-amber-950/85 border border-amber-500/40 text-amber-200 px-2.5 py-1 text-[10px] sm:text-xs backdrop-blur-sm"
        >
          {{ ui.fallbackNotice }}
        </div>

        <div
          class="sm:mx-auto rounded-lg bg-slate-900/80 border border-white/15 text-slate-100 px-2.5 py-1 text-[10px] sm:text-xs font-mono backdrop-blur-sm flex items-center gap-2"
        >
          <span :class="canClearPeak ? 'text-emerald-300' : 'text-amber-300'">
            {{ canClearPeak ? ui.predictClear : ui.predictShort }}
          </span>
          <span class="text-slate-400">|</span>
          <span>h<sub>max,ideal</sub> = {{ idealMaxHeight.toFixed(2) }} m</span>
        </div>

        <div
          class="self-start sm:self-end sm:ml-auto rounded-lg bg-slate-900/75 border border-white/10 px-2.5 py-1.5 backdrop-blur-sm text-[9px] sm:text-[10px] text-slate-200 flex flex-wrap gap-x-2.5 gap-y-1 font-mono"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-2 rounded-sm bg-sky-400"></span>{{ ui.legendSmooth }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-2 rounded-sm bg-orange-500"></span>{{ ui.legendRough }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-0.5 bg-emerald-400"></span>v
          </span>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog :class="['modal', showHelpModal ? 'modal-open' : '']">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6">
          <div class="flex items-center justify-between gap-2 pb-3 border-b border-base-300">
            <h3 class="font-bold text-base sm:text-lg flex items-center gap-2">
              <Icon name="lucide:zap" class="h-5 w-5 text-emerald-500" />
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

          <div class="overflow-y-auto max-h-[68dvh] pr-2 space-y-4 pt-3 text-xs sm:text-sm leading-relaxed">
            <p>{{ ui.helpIntro }}</p>

            <div class="rounded-lg bg-base-200 p-3 space-y-2 overflow-x-auto">
              <p class="font-semibold text-xs uppercase tracking-wider text-base-content/70">
                {{ ui.helpEquations }}
              </p>
              <MathLatex
                expression="\frac{1}{2}kx^2 + mgh_0 = \frac{1}{2}mv^2 + mgh + W_f"
                :display-mode="true"
              />
              <MathLatex
                expression="W_f = \int \mu_k N\,ds, \qquad N = \max\!\left(0,\, mg\cos\theta + m v^2 \kappa\right)"
                :display-mode="true"
              />
              <MathLatex
                expression="E_{\text{total}} = K + U_g + U_s + E_{\text{loss}} = \text{const}"
                :display-mode="true"
              />
            </div>

            <div class="space-y-1.5">
              <p class="font-semibold">{{ ui.helpControlsTitle }}</p>
              <ul class="list-disc pl-5 space-y-1 text-base-content/85">
                <li v-for="(item, idx) in ui.helpControls" :key="idx">{{ item }}</li>
              </ul>
            </div>

            <div class="pt-2 border-t border-base-300 text-[11px] text-base-content/70 space-y-1">
              <p class="font-semibold text-base-content/90">{{ ui.creditsTitle }}</p>
              <p>
                {{ ui.creditsDesc }}
                <a
                  href="https://polyfork.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link link-primary"
                >Polyfork</a>
                (CC BY 4.0): <code>timber-crate.glb</code>, <code>survey-flag.glb</code>,
                <code>traffic-cone.glb</code>, <code>teaching-board.glb</code>,
                <code>globe-lamp.glb</code>.
              </p>
            </div>
          </div>

          <div class="modal-action mt-3 pt-2 border-t border-base-300">
            <button
              type="button"
              class="btn btn-sm btn-primary"
              @click="showHelpModal = false"
            >
              {{ ui.close }}
            </button>
          </div>
        </div>
        <div class="modal-backdrop bg-black/50" @click="showHelpModal = false"></div>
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

    <!-- RIGHT (Desktop) / BOTTOM (Mobile): Sidebar -->
    <div
      class="flex flex-col w-full lg:h-full lg:w-[var(--sidebar-w)] lg:min-w-[260px] bg-base-200 shadow-xl lg:border-l border-t lg:border-t-0 border-base-300 shrink-0 z-20"
      :style="{ '--sidebar-w': sidebarWidth + 'px' }"
    >
      <div class="hidden lg:flex items-center justify-between px-3 py-2.5 bg-base-100 border-b border-base-300">
        <div class="flex items-center gap-2 min-w-0">
          <Icon name="lucide:zap" class="h-4 w-4 text-emerald-500 shrink-0" />
          <span class="font-bold text-sm truncate">{{ ui.sidebarTitle }}</span>
        </div>
        <span class="badge badge-sm badge-outline font-mono">{{ ui.chapterTag }}</span>
      </div>

      <!-- Mobile Tab Bar -->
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
          <Icon name="lucide:bar-chart-3" class="h-3.5 w-3.5" />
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
          :class="activeMobileTab === 'control' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1 text-xs">
            <!-- Track Presets -->
            <div class="space-y-1">
              <div class="text-[11px] font-semibold text-base-content/70">{{ ui.presetsLabel }}</div>
              <div class="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="trackPreset === 'ideal' ? 'btn-primary' : 'btn-outline'"
                  @click="applyPreset('ideal')"
                >
                  {{ ui.presetIdeal }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="trackPreset === 'rough' ? 'btn-warning' : 'btn-outline'"
                  @click="applyPreset('rough')"
                >
                  {{ ui.presetRough }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="trackPreset === 'double_peak' ? 'btn-secondary' : 'btn-outline'"
                  @click="applyPreset('double_peak')"
                >
                  {{ ui.presetDouble }}
                </button>
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                class="btn btn-sm lg:btn-xs btn-success"
                @click="onPrimaryAction"
              >
                <Icon
                  :name="!isRunning ? 'lucide:play' : isPaused ? 'lucide:play' : 'lucide:pause'"
                  class="h-3.5 w-3.5"
                />
                {{ !isRunning ? ui.launchBtn : isPaused ? ui.resume : ui.pause }}
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs btn-primary"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                {{ ui.restartBtn }}
              </button>
            </div>

            <!-- Spring Compression x -->
            <div class="space-y-1">
              <div class="flex justify-between font-medium">
                <span>{{ ui.paramCompression }}</span>
                <span class="font-mono text-violet-500">{{ compression.toFixed(2) }} m</span>
              </div>
              <input
                v-model.number="compression"
                type="range"
                min="0.2"
                max="1.4"
                step="0.02"
                class="range range-secondary range-sm lg:range-xs w-full"
                @input="onParamChange"
              />
            </div>

            <!-- Spring Constant k -->
            <div class="space-y-1">
              <div class="flex justify-between font-medium">
                <span>{{ ui.paramSpringK }}</span>
                <span class="font-mono text-primary">{{ springK.toFixed(0) }} N/m</span>
              </div>
              <input
                v-model.number="springK"
                type="range"
                min="40"
                max="400"
                step="5"
                class="range range-primary range-sm lg:range-xs w-full"
                @input="onParamChange"
              />
            </div>

            <!-- Block Mass m -->
            <div class="space-y-1">
              <div class="flex justify-between font-medium">
                <span>{{ ui.paramMass }}</span>
                <span class="font-mono">{{ blockMass.toFixed(1) }} kg</span>
              </div>
              <input
                v-model.number="blockMass"
                type="range"
                min="0.5"
                max="8.0"
                step="0.1"
                class="range range-sm lg:range-xs w-full"
                @input="onParamChange"
              />
            </div>

            <!-- Hill Peak Height h -->
            <div class="space-y-1">
              <div class="flex justify-between font-medium">
                <span>{{ ui.paramHeight }}</span>
                <span class="font-mono text-sky-500">{{ peakHeight.toFixed(2) }} m</span>
              </div>
              <input
                v-model.number="peakHeight"
                type="range"
                min="0.8"
                max="4.0"
                step="0.1"
                class="range range-info range-sm lg:range-xs w-full"
                @input="onTrackGeometryChange"
              />
            </div>

            <!-- Rough Zone Kinetic Friction μ_k -->
            <div class="space-y-1">
              <div class="flex justify-between font-medium">
                <span>{{ ui.paramMuK }}</span>
                <span class="font-mono text-orange-500">
                  {{ muK.toFixed(2) }}{{ muK === 0 ? ` (${ui.ideal})` : "" }}
                </span>
              </div>
              <input
                v-model.number="muK"
                type="range"
                min="0"
                max="0.6"
                step="0.02"
                class="range range-warning range-sm lg:range-xs w-full"
                @input="onParamChange"
              />
            </div>

            <div class="text-[11px] bg-base-200 rounded-lg p-2 font-mono flex justify-between items-center">
              <span>U<sub>s,0</sub> = ½kx²</span>
              <span class="font-bold text-amber-600 dark:text-amber-400">
                {{ initialEnergy.toFixed(1) }} J
              </span>
            </div>
          </div>
        </div>

        <!-- PANEL 2: Chart Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'chart' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:bar-chart-3" class="h-4 w-4 text-secondary" />
            {{ ui.chartPanel }}
          </div>
          <div class="collapse-content space-y-2 pt-3 lg:pt-1">
            <select
              v-model="selectedChart"
              class="select select-bordered select-sm lg:select-xs w-full"
            >
              <option value="energy_bar">{{ ui.chartEnergyBar }}</option>
              <option value="energy_time">{{ ui.chartEnergyTime }}</option>
              <option value="speed_pos">{{ ui.chartSpeedPos }}</option>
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

        <!-- PANEL 3: Live Data Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'data' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.dataPanel }}
          </div>
          <div class="collapse-content space-y-2 pt-3 lg:pt-1 text-xs">
            <div class="grid grid-cols-2 gap-1.5 font-mono">
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataTime }}</div>
                <div class="font-bold">{{ simTime.toFixed(2) }} s</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataPos }}</div>
                <div class="font-bold text-primary">{{ stateX.toFixed(2) }} m</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataHeight }}</div>
                <div class="font-bold text-sky-600 dark:text-sky-400">{{ currentHeight.toFixed(2) }} m</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataSpeed }}</div>
                <div class="font-bold text-emerald-600 dark:text-emerald-400">{{ Math.abs(stateV).toFixed(2) }} m/s</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/60 font-sans">K / U<sub>g</sub></div>
                <div class="font-bold">{{ energyK.toFixed(1) }} / {{ energyUg.toFixed(1) }} J</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/60 font-sans">U<sub>s</sub> / E<sub>loss</sub></div>
                <div class="font-bold">{{ energyUs.toFixed(1) }} / {{ energyLoss.toFixed(1) }} J</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2 col-span-2 flex justify-between items-center">
                <span class="text-[10px] text-base-content/60 font-sans">{{ ui.dataTotalCheck }}</span>
                <span class="font-bold text-amber-600 dark:text-amber-400">
                  {{ totalEnergySum.toFixed(2) }} J
                  <span class="text-[10px] text-base-content/60">
                    (Δ {{ (totalEnergySum - initialEnergy).toFixed(2) }} J)
                  </span>
                </span>
              </div>
            </div>

            <div class="text-[11px] text-base-content/65 font-mono flex justify-between px-0.5">
              <span>{{ ui.loggedFrames }}</span>
              <span>{{ simLogs.length }}</span>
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
import {
  Chart,
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Title,
  Tooltip,
  Legend,
  type ChartConfiguration,
} from "chart.js";
import {
  usePolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

Chart.register(
  BarController,
  BarElement,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Title,
  Tooltip,
  Legend,
);

type MobilePanelTab = "control" | "chart" | "data";
type TrackPreset = "ideal" | "rough" | "double_peak";
type ChartMode = "energy_bar" | "energy_time" | "speed_pos";

interface SimLogEntry {
  time: number;
  x: number;
  y: number;
  v: number;
  K: number;
  Ug: number;
  Us: number;
  Eloss: number;
  Etotal: number;
}

const GRAVITY = 9.81;
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const FIXED_DT = 1 / 60;
const SUB_STEPS = 8;

const TRACK_MIN_X = 0;
const TRACK_MAX_X = 14.0;
const SPRING_EQ_X = 2.0;
const ROUGH_START_X = 3.6;
const ROUGH_END_X = 7.4;
const BLOCK_SIZE = 0.54;

// i18n
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        sidebarTitle: "功能定理與彈簧高低軌道",
        chapterTag: "力學 09",
        loadingEnv: "載入 3D 彈簧軌道場景與模型中…",
        hudTitle: "能量轉換即時分析",
        hudStatus: "狀態",
        hudInitialE: "初始總能",
        kinetic: "動能",
        gravitational: "重力位能",
        elastic: "彈力位能",
        heatLoss: "摩擦熱損",
        statusReady: "待發射",
        statusRunning: "滑行中",
        statusPaused: "已暫停",
        statusStopped: "已靜止",
        launchBtn: "釋放彈簧發射",
        launchShort: "發射",
        pause: "暫停",
        resume: "繼續",
        pauseShort: "暫停",
        resumeShort: "繼續",
        resetViewTitle: "重設視角",
        restartTitle: "重置實驗",
        resetShort: "重置",
        restartBtn: "重置模擬",
        helpBtn: "物理說明",
        fallbackNotice: "部分 3D 裝飾模型未載入，已使用簡化幾何體維持模擬正常運作。",
        predictClear: "理想預測：可越過最高峰 ✓",
        predictShort: "理想預測：能量不足以越過最高峰",
        legendSmooth: "光滑段",
        legendRough: "粗糙摩擦段",
        dragResizeTitle: "拖曳調整側欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        presetsLabel: "軌道預設",
        presetIdeal: "理想光滑",
        presetRough: "粗糙減速",
        presetDouble: "雙峰挑戰",
        paramCompression: "彈簧壓縮量 x",
        paramSpringK: "彈力常數 k",
        paramMass: "滑塊質量 m",
        paramHeight: "最高峰高度 h",
        paramMuK: "粗糙段動摩擦係數 μₖ",
        ideal: "理想",
        chartEnergyBar: "即時動態能量長條圖",
        chartEnergyTime: "能量轉換歷程 E(t)",
        chartSpeedPos: "速率 v(x) 與軌道高度",
        exportChartCsv: "匯出圖表 CSV",
        exportLogsCsv: "匯出完整數據 CSV",
        dataTime: "模擬時間",
        dataPos: "水平位置 x",
        dataHeight: "目前高度 h",
        dataSpeed: "切線速率 |v|",
        dataTotalCheck: "總能量守恆檢驗",
        loggedFrames: "已記錄影格",
        helpTitle: "功能定理與彈簧高低軌道",
        helpIntro:
          "壓縮彈簧儲存的彈力位能 ½kx² 在釋放後轉換為滑塊動能與重力位能。經過橘色粗糙區域時，動摩擦力會作負功並將部分力學能不可逆地耗散為熱能（畫面中會噴發橘紅微粒）。",
        helpEquations: "核心物理方程式",
        helpControlsTitle: "操作說明",
        helpControls: [
          "切換「理想光滑」、「粗糙減速」或「雙峰挑戰」三種軌道預設，觀察高度與摩擦對運動的影響。",
          "調整壓縮量 x 與彈力常數 k，觀察理想預測最大爬升高度 h_max,ideal 是否能越過峰頂。",
          "在右側「分析圖表」中可即時檢視 K、U_g、U_s、E_loss 與總能量參考線 E₀。",
          "使用 RK4 數值積分確保無摩擦情況下總力學能守恆誤差極低。",
        ],
        creditsTitle: "3D 模型來源（CC BY 4.0）",
        creditsDesc: "本場景使用的低多邊形 3D 模型來自",
        close: "關閉",
        barLabels: ["動能 K", "重力 U_g", "彈力 U_s", "熱損 E_loss", "初始總能 E₀"],
        yEnergyLabel: "能量 (J)",
        xTimeLabel: "時間 t (s)",
        xPosLabel: "水平位置 x (m)",
        ySpeedLabel: "速率 |v| (m/s)",
        yHeightLabel: "軌道高度 y (m)",
        dsSpeed: "速率 |v| (m/s)",
        dsHeight: "軌道高度 y (m)",
      }
    : {
        sidebarTitle: "Work-Energy Spring Track",
        chapterTag: "Mech 09",
        loadingEnv: "Loading 3D spring track scene & assets…",
        hudTitle: "Live Energy Analysis",
        hudStatus: "Status",
        hudInitialE: "Initial E₀",
        kinetic: "Kinetic",
        gravitational: "Gravitational",
        elastic: "Elastic",
        heatLoss: "Heat Loss",
        statusReady: "Ready",
        statusRunning: "Running",
        statusPaused: "Paused",
        statusStopped: "Stopped",
        launchBtn: "Launch Spring",
        launchShort: "Launch",
        pause: "Pause",
        resume: "Resume",
        pauseShort: "Pause",
        resumeShort: "Resume",
        resetViewTitle: "Reset Camera",
        restartTitle: "Reset Track",
        resetShort: "Reset",
        restartBtn: "Reset Sim",
        helpBtn: "Physics Help",
        fallbackNotice: "Some 3D decorative assets fell back to simplified geometry.",
        predictClear: "Ideal prediction: Clears Peak ✓",
        predictShort: "Ideal prediction: Below Peak",
        legendSmooth: "Smooth",
        legendRough: "Rough Zone",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        presetsLabel: "Track Presets",
        presetIdeal: "Ideal Smooth",
        presetRough: "Rough Zone",
        presetDouble: "Double Peak",
        paramCompression: "Compression x",
        paramSpringK: "Spring Constant k",
        paramMass: "Block Mass m",
        paramHeight: "Peak Height h",
        paramMuK: "Rough Zone μₖ",
        ideal: "Ideal",
        chartEnergyBar: "Live Energy Bar Chart",
        chartEnergyTime: "Energy vs Time E(t)",
        chartSpeedPos: "Speed v(x) & Track Height",
        exportChartCsv: "Export Chart CSV",
        exportLogsCsv: "Export Simulation CSV",
        dataTime: "Sim Time",
        dataPos: "Position x",
        dataHeight: "Height h",
        dataSpeed: "Speed |v|",
        dataTotalCheck: "Total Energy Check",
        loggedFrames: "Logged Frames",
        helpTitle: "Work-Energy Theorem & Spring Hill Track",
        helpIntro:
          "Elastic potential energy ½kx² stored in the compressed spring converts into kinetic and gravitational potential energy as the block rides the undulating track. Through the rough orange section, kinetic friction dissipates mechanical energy into heat (shown by rising sparks).",
        helpEquations: "Governing Equations",
        helpControlsTitle: "How to Explore",
        helpControls: [
          "Switch between 'Ideal Smooth', 'Rough Zone', and 'Double Peak' presets to compare conservative vs. non-conservative energy paths.",
          "Tune compression x and spring constant k to see whether the ideal maximum climb height clears the highest peak.",
          "Watch the live Energy Bar Chart compare K, Ug, Us, Eloss against the initial total energy E₀.",
          "RK4 sub-stepping preserves total mechanical energy cleanly on frictionless tracks.",
        ],
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsDesc: "Low-poly 3D assets sourced from",
        close: "Close",
        barLabels: ["K", "Ug", "Us", "Eloss", "E₀"],
        yEnergyLabel: "Energy (J)",
        xTimeLabel: "Time t (s)",
        xPosLabel: "Position x (m)",
        ySpeedLabel: "Speed |v| (m/s)",
        yHeightLabel: "Height y (m)",
        dsSpeed: "Speed |v| (m/s)",
        dsHeight: "Height y (m)",
      },
);

useHead(
  computed(() => ({
    title: isZh.value
      ? "功能定理與彈簧高低軌道 | PhySim"
      : "Work-Energy Spring Track | PhySim",
  })),
);

// Responsive state
const isClient = ref(false);
const isLoadingAssets = ref(true);
const assetFallbackNotice = ref(false);
const sidebarWidth = ref(350);
const activeMobileTab = ref<MobilePanelTab>("control");
const showHelpModal = ref(false);

// Parameters
const trackPreset = ref<TrackPreset>("rough");
const compression = ref(0.95);
const springK = ref(180);
const blockMass = ref(2.0);
const peakHeight = ref(2.4);
const muK = ref(0.22);
const selectedChart = ref<ChartMode>("energy_bar");

// Simulation state
const isRunning = ref(false);
const isPaused = ref(false);
const isStopped = ref(false);
const simTime = ref(0);
const stateX = ref(SPRING_EQ_X - compression.value);
const stateV = ref(0); // signed tangential speed along track
const energyLoss = ref(0);
const simLogs = ref<SimLogEntry[]>([]);

// Track profile functions
function trackHeight(x: number): number {
  const h = peakHeight.value;
  if (x <= 2.4) return 0;

  if (trackPreset.value === "double_peak") {
    // First smaller bump centered at x=5.0, second target peak at x=10.2
    const h1 = h * 0.68 * Math.exp(-Math.pow((x - 5.2) / 1.45, 2));
    const h2 = h * Math.exp(-Math.pow((x - 10.4) / 1.75, 2));
    // Smooth fade out near launch zone
    const ramp = THREE.MathUtils.smoothstep(x, 2.4, 3.6);
    return (h1 + h2) * ramp;
  }

  // Smooth single hill (ideal / rough)
  const ramp = THREE.MathUtils.smoothstep(x, 2.4, 3.6);
  const hump = h * Math.exp(-Math.pow((x - 9.8) / 2.25, 2));
  return hump * ramp;
}

function trackSlope(x: number): number {
  const eps = 0.01;
  return (trackHeight(x + eps) - trackHeight(x - eps)) / (2 * eps);
}

function trackCurvature(x: number): number {
  const eps = 0.02;
  const yp = trackSlope(x);
  const ypp = (trackSlope(x + eps) - trackSlope(x - eps)) / (2 * eps);
  return ypp / Math.pow(1 + yp * yp, 1.5);
}

function isInRoughZone(x: number): boolean {
  return muK.value > 0 && x >= ROUGH_START_X && x <= ROUGH_END_X;
}

// Computed energies
const initialEnergy = computed(
  () => 0.5 * springK.value * compression.value * compression.value,
);
const idealMaxHeight = computed(
  () => initialEnergy.value / Math.max(0.1, blockMass.value * GRAVITY),
);
const canClearPeak = computed(() => idealMaxHeight.value >= peakHeight.value - 0.01);

const currentHeight = computed(() => trackHeight(stateX.value));
const energyK = computed(() => 0.5 * blockMass.value * stateV.value * stateV.value);
const energyUg = computed(() => blockMass.value * GRAVITY * currentHeight.value);
const energyUs = computed(() => {
  const dx = Math.max(0, SPRING_EQ_X - stateX.value);
  return 0.5 * springK.value * dx * dx;
});
const totalEnergySum = computed(
  () => energyK.value + energyUg.value + energyUs.value + energyLoss.value,
);

const statusBadge = computed(() => {
  if (!isRunning.value) {
    return {
      label: ui.value.statusReady,
      className: "bg-slate-600/40 text-slate-200 border border-slate-400/40",
    };
  }
  if (isStopped.value) {
    return {
      label: ui.value.statusStopped,
      className: "bg-amber-500/25 text-amber-200 border border-amber-400/50",
    };
  }
  if (isPaused.value) {
    return {
      label: ui.value.statusPaused,
      className: "bg-amber-500/25 text-amber-200 border border-amber-400/50",
    };
  }
  return {
    label: ui.value.statusRunning,
    className: "bg-emerald-500/25 text-emerald-200 border border-emerald-400/50",
  };
});

// Template refs & Three.js handles
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let world: CANNON.World | null = null;
let blockBody: CANNON.Body | null = null;
let animFrameId: number | null = null;
let frameCounter = 0;
let chartInstance: Chart | null = null;

let trackGroup: THREE.Group | null = null;
let springMesh: THREE.Mesh | null = null;
let blockGroup: THREE.Group | null = null;
let velArrow: THREE.ArrowHelper | null = null;
let heightLine: THREE.Line | null = null;
let sparkPoints: THREE.Points | null = null;
const sparkPositions = new Float32Array(60 * 3);
const sparkVelocities: THREE.Vector3[] = [];
const sparkAges = new Float32Array(60);
const loadedModels: NormalizedPolyforkModel[] = [];

const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

function disposeObjectResources(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Line || child instanceof THREE.Points) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => m?.dispose());
    }
  });
}

function buildTrackVisual() {
  if (!scene) return;
  if (trackGroup) {
    scene.remove(trackGroup);
    disposeObjectResources(trackGroup);
  }
  trackGroup = new THREE.Group();

  const segments = 120;
  const trackWidth = 1.25;
  const thickness = 0.16;

  // Build smooth track segments colored by rough vs smooth zone
  for (let i = 0; i < segments; i++) {
    const x0 = TRACK_MIN_X + (i / segments) * (TRACK_MAX_X - TRACK_MIN_X);
    const x1 = TRACK_MIN_X + ((i + 1) / segments) * (TRACK_MAX_X - TRACK_MIN_X);
    const xMid = 0.5 * (x0 + x1);
    const y0 = trackHeight(x0);
    const y1 = trackHeight(x1);
    const dx = x1 - x0;
    const dy = y1 - y0;
    const segLen = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);

    const rough = muK.value > 0 && xMid >= ROUGH_START_X && xMid <= ROUGH_END_X;
    const mat = new THREE.MeshStandardMaterial({
      color: rough ? 0xea580c : 0x0284c7,
      roughness: rough ? 0.92 : 0.25,
      metalness: rough ? 0.05 : 0.45,
    });
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(segLen + 0.02, thickness, trackWidth),
      mat,
    );
    seg.position.set(xMid, 0.5 * (y0 + y1) - thickness * 0.5, 0);
    seg.rotation.z = angle;
    seg.receiveShadow = true;
    seg.castShadow = true;
    trackGroup.add(seg);

    // Support pillars every ~2m
    if (i > 0 && i % 16 === 0 && 0.5 * (y0 + y1) > 0.12) {
      const h = 0.5 * (y0 + y1);
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.075, h, 8),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7, metalness: 0.3 }),
      );
      pillar.position.set(xMid, h * 0.5 - thickness * 0.5, 0);
      pillar.castShadow = true;
      trackGroup.add(pillar);
    }
  }

  // Launcher backstop wall at x = 0
  const backstop = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 1.15, trackWidth + 0.12),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.5 }),
  );
  backstop.position.set(-0.14, 0.575, 0);
  backstop.castShadow = true;
  trackGroup.add(backstop);

  // Right bumper wall at TRACK_MAX_X
  const rightStop = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 1.1, trackWidth + 0.12),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.5 }),
  );
  rightStop.position.set(TRACK_MAX_X + 0.12, trackHeight(TRACK_MAX_X) + 0.55, 0);
  rightStop.castShadow = true;
  trackGroup.add(rightStop);

  // Peak height reference pillar
  const peakX = trackPreset.value === "double_peak" ? 10.4 : 9.8;
  const peakGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(peakX, 0, trackWidth * 0.5 + 0.25),
    new THREE.Vector3(peakX, peakHeight.value, trackWidth * 0.5 + 0.25),
  ]);
  const peakLine = new THREE.Line(
    peakGeo,
    new THREE.LineDashedMaterial({ color: 0x38bdf8, dashSize: 0.15, gapSize: 0.1 }),
  );
  peakLine.computeLineDistances();
  trackGroup.add(peakLine);

  scene.add(trackGroup);
}

function buildSpringMesh(length: number) {
  if (!scene) return;
  if (springMesh) {
    scene.remove(springMesh);
    springMesh.geometry.dispose();
    (springMesh.material as THREE.Material).dispose();
  }
  const coils = 8;
  const pts: THREE.Vector3[] = [];
  const totalSteps = 96;
  const clampedLen = Math.max(0.22, length);
  for (let i = 0; i <= totalSteps; i++) {
    const t = i / totalSteps;
    const x = t * clampedLen;
    const angle = t * coils * Math.PI * 2;
    const r = i === 0 || i === totalSteps ? 0 : 0.18;
    pts.push(new THREE.Vector3(x, Math.sin(angle) * r, Math.cos(angle) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 120, 0.032, 8, false);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xa78bfa,
    roughness: 0.28,
    metalness: 0.78,
    emissive: 0x4c1d95,
    emissiveIntensity: 0.2,
  });
  springMesh = new THREE.Mesh(geo, mat);
  springMesh.position.set(0, BLOCK_SIZE * 0.5, 0);
  springMesh.castShadow = true;
  scene.add(springMesh);
}

function initSparks() {
  if (!scene) return;
  for (let i = 0; i < 60; i++) {
    sparkPositions[i * 3] = 0;
    sparkPositions[i * 3 + 1] = -20;
    sparkPositions[i * 3 + 2] = 0;
    sparkVelocities.push(new THREE.Vector3());
    sparkAges[i] = 99;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(sparkPositions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xfb923c,
    size: 0.12,
    transparent: true,
    opacity: 0.9,
  });
  sparkPoints = new THREE.Points(geo, mat);
  scene.add(sparkPoints);
}

function spawnSpark(x: number, y: number) {
  if (!sparkPoints) return;
  for (let i = 0; i < sparkAges.length; i++) {
    if (sparkAges[i]! > 0.7) {
      sparkAges[i] = 0;
      sparkPositions[i * 3] = x + (Math.random() - 0.5) * 0.25;
      sparkPositions[i * 3 + 1] = y + 0.05;
      sparkPositions[i * 3 + 2] = (Math.random() - 0.5) * 0.35;
      sparkVelocities[i]!.set(
        -Math.sign(stateV.value || 1) * (0.5 + Math.random() * 1.4),
        1.0 + Math.random() * 2.0,
        (Math.random() - 0.5) * 0.9,
      );
      break;
    }
  }
}

function updateSparks(dt: number) {
  if (!sparkPoints) return;
  for (let i = 0; i < sparkAges.length; i++) {
    if (sparkAges[i]! <= 0.7) {
      sparkAges[i] = sparkAges[i]! + dt;
      const v = sparkVelocities[i]!;
      v.y -= 5.0 * dt;
      sparkPositions[i * 3] = sparkPositions[i * 3]! + v.x * dt;
      sparkPositions[i * 3 + 1] = sparkPositions[i * 3 + 1]! + v.y * dt;
      sparkPositions[i * 3 + 2] = sparkPositions[i * 3 + 2]! + v.z * dt;
    } else {
      sparkPositions[i * 3 + 1] = -20;
    }
  }
  sparkPoints.geometry.attributes.position!.needsUpdate = true;
}

function updateVisuals() {
  if (!scene || !blockGroup) return;

  const x = stateX.value;
  const y = trackHeight(x);
  const slope = trackSlope(x);
  const angle = Math.atan(slope);

  // Align block flush with track surface
  blockGroup.position.set(x, y, 0);
  blockGroup.rotation.set(0, 0, angle);

  if (blockBody) {
    blockBody.position.set(x, y + BLOCK_SIZE * 0.5, 0);
    blockBody.quaternion.setFromEuler(0, 0, angle);
  }

  // Update spring length (compressed behind block, relaxed at SPRING_EQ_X once block leaves)
  const springEnd = Math.min(SPRING_EQ_X, Math.max(0.25, x - BLOCK_SIZE * 0.5));
  buildSpringMesh(springEnd);

  // Velocity vector arrow
  if (velArrow) {
    scene.remove(velArrow);
    velArrow = null;
  }
  if (Math.abs(stateV.value) > 0.15) {
    const dir = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0).multiplyScalar(
      Math.sign(stateV.value),
    );
    const len = Math.min(2.6, Math.abs(stateV.value) * 0.35);
    velArrow = new THREE.ArrowHelper(
      dir.normalize(),
      new THREE.Vector3(x, y + BLOCK_SIZE + 0.2, 0.35),
      len,
      0x10b981,
      0.24,
      0.13,
    );
    scene.add(velArrow);
  }

  // Vertical height guide line under block
  if (heightLine) {
    scene.remove(heightLine);
    heightLine.geometry.dispose();
    (heightLine.material as THREE.Material).dispose();
    heightLine = null;
  }
  if (y > 0.08) {
    const hGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, 0, 0.72),
      new THREE.Vector3(x, y, 0.72),
    ]);
    heightLine = new THREE.Line(
      hGeo,
      new THREE.LineDashedMaterial({ color: 0xfbbf24, dashSize: 0.12, gapSize: 0.08 }),
    );
    heightLine.computeLineDistances();
    scene.add(heightLine);
  }
}

async function loadPolyforkAssets() {
  if (!scene || !blockGroup) return;
  isLoadingAssets.value = true;
  let hadFailure = false;

  const jobs = [
    loadPolyforkModel("/models/polyfork/timber-crate.glb", { targetHeight: BLOCK_SIZE, alignBottomToZero: true }),
    loadPolyforkModel("/models/polyfork/survey-flag.glb", { targetHeight: 1.0, alignBottomToZero: true }),
    loadPolyforkModel("/models/polyfork/traffic-cone.glb", { targetHeight: 0.55, alignBottomToZero: true }),
    loadPolyforkModel("/models/polyfork/teaching-board.glb", { targetHeight: 2.3, alignBottomToZero: true }),
    loadPolyforkModel("/models/polyfork/globe-lamp.glb", { targetHeight: 2.8, alignBottomToZero: true }),
  ];

  const results = await Promise.allSettled(jobs);
  const models = results.map((res) => {
    if (res.status === "fulfilled") {
      loadedModels.push(res.value);
      return res.value;
    }
    hadFailure = true;
    const fallback = createFallbackModel(new THREE.Vector3(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE), 0xd97706);
    loadedModels.push(fallback);
    return fallback;
  });

  const [crateModel, flagModel, coneModel, boardModel, lampModel] = models;

  // Mount crate model cleanly onto slider block
  if (crateModel) {
    blockGroup.clear();
    blockGroup.add(crateModel.object.clone());
  }

  // Flag marking equilibrium launch point x = SPRING_EQ_X
  if (flagModel) {
    const startFlag = flagModel.object.clone();
    startFlag.position.set(SPRING_EQ_X, 0, -0.95);
    scene.add(startFlag);
  }

  // Traffic cones marking rough friction zone edges
  if (coneModel) {
    for (const xPos of [ROUGH_START_X, ROUGH_END_X]) {
      const cone = coneModel.object.clone();
      cone.position.set(xPos, trackHeight(xPos), 0.92);
      scene.add(cone);
    }
  }

  // Background studio props
  if (boardModel) {
    boardModel.object.position.set(6.8, 0, -3.5);
    scene.add(boardModel.object);
  }
  if (lampModel) {
    lampModel.object.position.set(13.2, 0, -2.5);
    scene.add(lampModel.object);
  }

  assetFallbackNotice.value = hadFailure;
  isLoadingAssets.value = false;
  updateVisuals();
}

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f172a);
  scene.fog = new THREE.Fog(0x0f172a, 24, 52);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);

  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
  renderer = new THREE.WebGLRenderer({ canvas: canvasRef.value, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  controls = new OrbitControls(camera, canvasRef.value);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 5;
  controls.maxDistance = 30;
  controls.maxPolarAngle = Math.PI * 0.49;

  scene.add(new THREE.HemisphereLight(0xcbd5e1, 0x1e293b, 0.9));
  const dir = new THREE.DirectionalLight(0xfff7ed, 1.45);
  dir.position.set(10, 14, 10);
  dir.castShadow = true;
  dir.shadow.mapSize.set(2048, 2048);
  dir.shadow.camera.left = -10;
  dir.shadow.camera.right = 18;
  dir.shadow.camera.top = 10;
  dir.shadow.camera.bottom = -4;
  scene.add(dir);

  // Ground plane
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 18),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(7, -0.02, 0);
  ground.receiveShadow = true;
  scene.add(ground);

  const grid = new THREE.GridHelper(28, 28, 0x475569, 0x1e293b);
  grid.position.set(7, -0.01, 0);
  scene.add(grid);

  blockGroup = new THREE.Group();
  const placeholderBlock = new THREE.Mesh(
    new THREE.BoxGeometry(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 }),
  );
  placeholderBlock.position.y = BLOCK_SIZE * 0.5;
  placeholderBlock.castShadow = true;
  blockGroup.add(placeholderBlock);
  scene.add(blockGroup);

  initSparks();
  buildTrackVisual();
  resetCameraView();
}

function initPhysics() {
  world = new CANNON.World({ gravity: new CANNON.Vec3(0, -GRAVITY, 0) });
  const ground = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() });
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(ground);

  blockBody = new CANNON.Body({
    mass: 0,
    shape: new CANNON.Box(new CANNON.Vec3(BLOCK_SIZE / 2, BLOCK_SIZE / 2, BLOCK_SIZE / 2)),
  });
  world.addBody(blockBody);
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const baseZ = 14.5;
  camera.position.set(7.0, 4.6, Math.min(controls.maxDistance * 0.9, baseZ * aspectScale));
  controls.target.set(6.8, 1.4, 0);
  controls.update();
}

// RK4 derivative along track
function deriv(x: number, v: number): { dx: number; dv: number; lossRate: number } {
  const m = blockMass.value;
  const yp = trackSlope(x);
  const cosT = 1 / Math.sqrt(1 + yp * yp);
  const sinT = yp * cosT;

  let forceT = -m * GRAVITY * sinT;
  if (x < SPRING_EQ_X) {
    forceT += springK.value * (SPRING_EQ_X - x) * cosT;
  }

  let lossRate = 0;
  if (isInRoughZone(x) && Math.abs(v) > 1e-4) {
    const kappa = trackCurvature(x);
    const normal = Math.max(0, m * GRAVITY * cosT + m * v * v * kappa);
    const fk = muK.value * normal;
    forceT -= Math.sign(v) * fk;
    lossRate = fk * Math.abs(v);
  }

  return { dx: v * cosT, dv: forceT / m, lossRate };
}

function stepSimulation() {
  if (world) world.step(FIXED_DT);
  updateSparks(FIXED_DT);

  if (!isRunning.value || isPaused.value || isStopped.value) return;

  const h = FIXED_DT / SUB_STEPS;
  let x = stateX.value;
  let v = stateV.value;
  let loss = energyLoss.value;

  for (let i = 0; i < SUB_STEPS; i++) {
    const k1 = deriv(x, v);
    const k2 = deriv(x + 0.5 * h * k1.dx, v + 0.5 * h * k1.dv);
    const k3 = deriv(x + 0.5 * h * k2.dx, v + 0.5 * h * k2.dv);
    const k4 = deriv(x + h * k3.dx, v + h * k3.dv);

    x += (h / 6) * (k1.dx + 2 * k2.dx + 2 * k3.dx + k4.dx);
    v += (h / 6) * (k1.dv + 2 * k2.dv + 2 * k3.dv + k4.dv);
    loss += (h / 6) * (k1.lossRate + 2 * k2.lossRate + 2 * k3.lossRate + k4.lossRate);

    // Wall bounds (elastic bounce)
    if (x < 0.3) {
      x = 0.3;
      v = Math.abs(v);
    } else if (x > TRACK_MAX_X - 0.35) {
      x = TRACK_MAX_X - 0.35;
      v = -Math.abs(v);
    }

    // Spawn heat sparks in rough friction zone
    if (isInRoughZone(x) && Math.abs(v) > 0.4 && Math.random() < 0.35) {
      spawnSpark(x, trackHeight(x));
    }
  }

  stateX.value = x;
  stateV.value = v;
  energyLoss.value = loss;
  simTime.value += FIXED_DT;

  // Check static rest condition in rough zone
  if (isInRoughZone(x) && Math.abs(v) < 0.04) {
    const yp = trackSlope(x);
    if (Math.abs(yp) <= muK.value * 1.15) {
      stateV.value = 0;
      isStopped.value = true;
      logFrame();
      updateVisuals();
      updateChart();
      return;
    }
  }

  logFrame();
  updateVisuals();
  if (frameCounter % 4 === 0) updateChart();
}

// Logging & CSV
function logFrame() {
  simLogs.value.push({
    time: Number(simTime.value.toFixed(4)),
    x: Number(stateX.value.toFixed(3)),
    y: Number(currentHeight.value.toFixed(3)),
    v: Number(stateV.value.toFixed(3)),
    K: Number(energyK.value.toFixed(2)),
    Ug: Number(energyUg.value.toFixed(2)),
    Us: Number(energyUs.value.toFixed(2)),
    Eloss: Number(energyLoss.value.toFixed(2)),
    Etotal: Number(totalEnergySum.value.toFixed(2)),
  });
}

function downloadCsv(filename: string, rows: string[][]) {
  if (!import.meta.client) return;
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
  const rows = [
    ["time_s", "x_m", "y_m", "v_m_s", "K_J", "Ug_J", "Us_J", "Eloss_J", "Etotal_J"],
    ...simLogs.value.map((e) => [
      e.time.toString(),
      e.x.toString(),
      e.y.toString(),
      e.v.toString(),
      e.K.toString(),
      e.Ug.toString(),
      e.Us.toString(),
      e.Eloss.toString(),
      e.Etotal.toString(),
    ]),
  ];
  downloadCsv("work-energy-spring-track-data.csv", rows);
}

function exportChartToCSV() {
  if (selectedChart.value === "energy_bar") {
    downloadCsv("work-energy-snapshot.csv", [
      ["term", "energy_J"],
      ["K", energyK.value.toFixed(2)],
      ["Ug", energyUg.value.toFixed(2)],
      ["Us", energyUs.value.toFixed(2)],
      ["Eloss", energyLoss.value.toFixed(2)],
      ["E0_initial", initialEnergy.value.toFixed(2)],
    ]);
  } else {
    exportLogsToCSV();
  }
}

// Actions & Presets
function applyPreset(preset: TrackPreset) {
  trackPreset.value = preset;
  if (preset === "ideal") {
    muK.value = 0;
    compression.value = 0.95;
    springK.value = 180;
    peakHeight.value = 2.4;
  } else if (preset === "rough") {
    muK.value = 0.24;
    compression.value = 0.95;
    springK.value = 180;
    peakHeight.value = 2.4;
  } else {
    muK.value = 0.12;
    compression.value = 1.05;
    springK.value = 200;
    peakHeight.value = 2.8;
  }
  buildTrackVisual();
  resetSimulation();
}

function onParamChange() {
  if (!isRunning.value) {
    stateX.value = SPRING_EQ_X - compression.value;
    updateVisuals();
  }
  buildTrackVisual();
  updateChart();
}

function onTrackGeometryChange() {
  buildTrackVisual();
  updateVisuals();
  updateChart();
}

function onPrimaryAction() {
  if (!isRunning.value || isStopped.value) {
    if (isStopped.value) resetSimulation();
    isRunning.value = true;
    isPaused.value = false;
    return;
  }
  isPaused.value = !isPaused.value;
  if (isPaused.value) updateChart();
}

function resetSimulation() {
  isRunning.value = false;
  isPaused.value = false;
  isStopped.value = false;
  simTime.value = 0;
  stateX.value = SPRING_EQ_X - compression.value;
  stateV.value = 0;
  energyLoss.value = 0;
  simLogs.value = [];
  logFrame();
  updateVisuals();
  updateChart();
}

// Chart.js
function buildChart() {
  if (!chartCanvasRef.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  const isBar = selectedChart.value === "energy_bar";
  const config: ChartConfiguration = isBar
    ? {
        type: "bar",
        data: {
          labels: ui.value.barLabels,
          datasets: [
            {
              label: ui.value.yEnergyLabel,
              data: [
                energyK.value,
                energyUg.value,
                energyUs.value,
                energyLoss.value,
                initialEnergy.value,
              ],
              backgroundColor: [
                "rgba(16, 185, 129, 0.8)",
                "rgba(56, 189, 248, 0.8)",
                "rgba(167, 139, 250, 0.8)",
                "rgba(244, 63, 94, 0.8)",
                "rgba(251, 191, 36, 0.85)",
              ],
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
              suggestedMax: Math.max(20, initialEnergy.value * 1.15),
              title: { display: true, text: ui.value.yEnergyLabel, font: { size: 10 } },
              ticks: { font: { size: 10 } },
            },
            x: { ticks: { font: { size: 9 } } },
          },
        },
      }
    : {
        type: "line",
        data: { datasets: [] },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          plugins: {
            legend: { display: true, labels: { boxWidth: 10, font: { size: 10 } } },
          },
          scales: {
            x: { type: "linear", ticks: { font: { size: 10 } } },
            y: { beginAtZero: true, ticks: { font: { size: 10 } } },
          },
        },
      };

  chartInstance = new Chart(chartCanvasRef.value, config);
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;
  if (selectedChart.value === "energy_bar") {
    chartInstance.data.labels = ui.value.barLabels;
    chartInstance.data.datasets[0]!.data = [
      energyK.value,
      energyUg.value,
      energyUs.value,
      energyLoss.value,
      initialEnergy.value,
    ];
    if (chartInstance.options.scales?.y) {
      (chartInstance.options.scales.y as any).suggestedMax = Math.max(
        20,
        initialEnergy.value * 1.15,
      );
    }
    chartInstance.update("none");
    return;
  }

  if (selectedChart.value === "energy_time") {
    chartInstance.data.datasets = [
      {
        label: "K",
        data: simLogs.value.map((e) => ({ x: e.time, y: e.K })),
        borderColor: "#10b981",
        borderWidth: 2,
        pointRadius: 0,
      },
      {
        label: "Ug",
        data: simLogs.value.map((e) => ({ x: e.time, y: e.Ug })),
        borderColor: "#38bdf8",
        borderWidth: 2,
        pointRadius: 0,
      },
      {
        label: "Us",
        data: simLogs.value.map((e) => ({ x: e.time, y: e.Us })),
        borderColor: "#a78bfa",
        borderWidth: 1.8,
        pointRadius: 0,
      },
      {
        label: "Eloss",
        data: simLogs.value.map((e) => ({ x: e.time, y: e.Eloss })),
        borderColor: "#f43f5e",
        borderDash: [4, 3],
        borderWidth: 1.8,
        pointRadius: 0,
      },
    ];
    chartInstance.options.scales = {
      x: {
        type: "linear",
        beginAtZero: true,
        title: { display: true, text: ui.value.xTimeLabel, font: { size: 10 } },
        ticks: { font: { size: 10 } },
      },
      y: {
        beginAtZero: true,
        title: { display: true, text: ui.value.yEnergyLabel, font: { size: 10 } },
        ticks: { font: { size: 10 } },
      },
    };
  } else {
    chartInstance.data.datasets = [
      {
        label: ui.value.dsSpeed,
        data: simLogs.value.map((e) => ({ x: e.x, y: Math.abs(e.v) })),
        borderColor: "#10b981",
        borderWidth: 2,
        pointRadius: 0,
        yAxisID: "y",
      },
      {
        label: ui.value.dsHeight,
        data: Array.from({ length: 50 }, (_, i) => {
          const px = (i / 49) * TRACK_MAX_X;
          return { x: px, y: trackHeight(px) };
        }),
        borderColor: "#38bdf8",
        borderDash: [4, 3],
        borderWidth: 1.5,
        pointRadius: 0,
        yAxisID: "y1",
      },
    ];
    chartInstance.options.scales = {
      x: {
        type: "linear",
        min: 0,
        max: TRACK_MAX_X,
        title: { display: true, text: ui.value.xPosLabel, font: { size: 10 } },
        ticks: { font: { size: 10 } },
      },
      y: {
        position: "left",
        beginAtZero: true,
        title: { display: true, text: ui.value.ySpeedLabel, font: { size: 10 } },
        ticks: { font: { size: 10 } },
      },
      y1: {
        position: "right",
        beginAtZero: true,
        grid: { drawOnChartArea: false },
        title: { display: true, text: ui.value.yHeightLabel, font: { size: 10 } },
        ticks: { font: { size: 10 } },
      },
    };
  }
  chartInstance.update("none");
}

// Sidebar Resize
let isResizing = false;
function clampSidebarWidth(w: number) {
  const dynamicMax = Math.max(
    MIN_SIDEBAR_WIDTH,
    Math.min(MAX_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH),
  );
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(dynamicMax, w));
}

function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing = true;
  document.addEventListener("mousemove", onResize);
  document.addEventListener("mouseup", stopResize);
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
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
  document.removeEventListener("mousemove", onResize);
  document.removeEventListener("mouseup", stopResize);
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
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
  frameCounter++;
  stepSimulation();
  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

watch(selectedChart, () => buildChart());
watch(locale, () => buildChart());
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
  initThree();
  initPhysics();
  buildChart();
  logFrame();
  updateVisuals();
  window.addEventListener("resize", handleWindowResize);
  animate();
  loadPolyforkAssets();
});

onBeforeUnmount(() => {
  if (animFrameId !== null) cancelAnimationFrame(animFrameId);
  stopResize();
  window.removeEventListener("resize", handleWindowResize);
  controls?.dispose();
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  for (const m of loadedModels) m.dispose();
  loadedModels.length = 0;
  if (scene) disposeObjectResources(scene);
  renderer?.dispose();
  renderer = null;
  scene = null;
  camera = null;
  world = null;
});
</script>

<style scoped>
.collapse-content {
  overflow-x: hidden;
}
</style>
