<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Compton Scattering Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[290px] max-h-[450px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#060d1c]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none cursor-grab active:cursor-grabbing"
      ></canvas>

      <!-- Loading Overlay -->
      <div
        v-if="!isClient || isLoadingAssets"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#060d1c]/90 text-slate-200 backdrop-blur-xs"
      >
        <span class="loading loading-spinner loading-md text-cyan-400 mr-2"></span>
        <span class="text-xs sm:text-sm font-medium">{{ ui.loadingEnv }}</span>
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD -->
        <div
          class="rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[248px]"
        >
          <div
            class="font-bold tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm text-cyan-300"
          >
            <Icon name="lucide:atom" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">Δλ</span>
            <span class="font-bold text-amber-300">+{{ physics.deltaLambdaPm.toFixed(3) }} pm</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">λ → λ′</span>
            <span class="font-bold text-cyan-300">
              {{ incidentLambdaPm.toFixed(1) }} → {{ physics.lambdaPrimePm.toFixed(2) }} pm
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">θ / φ</span>
            <span class="font-semibold text-emerald-300">
              {{ scatterAngleDeg }}° / {{ physics.recoilAngleDeg.toFixed(1) }}°
            </span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-sky-300">
              <span>E<sub>γ</sub> → E′<sub>γ</sub> + K<sub>e</sub></span>
              <span>{{ physics.EGammaKeV.toFixed(1) }} → {{ physics.EGammaPrimeKeV.toFixed(1) }} + {{ physics.KeKeV.toFixed(1) }} keV</span>
            </div>
            <div class="flex justify-between gap-4 text-rose-300">
              <span>Δλ / λ</span>
              <span>{{ (physics.fractionalShift * 100).toFixed(2) }}%</span>
            </div>
            <div class="flex justify-between gap-4 text-violet-300">
              <span>β = v<sub>e</sub>/c</span>
              <span>{{ physics.beta.toFixed(3) }}</span>
            </div>
            <div
              v-if="assetFallbackUsed"
              class="flex items-center gap-1 text-amber-300/90 text-[10px] pt-0.5"
            >
              <Icon name="lucide:info" class="h-3 w-3 shrink-0" />
              <span>{{ ui.assetFallbackNotice }}</span>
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
              showTriangle
                ? 'btn-info border-info'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleTriangleTitle"
            @click="showTriangle = !showTriangle"
          >
            <Icon name="lucide:triangle" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.triangleShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              isPlaying
                ? 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
                : 'btn-warning border-warning'
            "
            :title="isPlaying ? ui.pause : ui.resume"
            @click="togglePause"
          >
            <Icon :name="isPlaying ? 'lucide:pause' : 'lucide:play'" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ isPlaying ? ui.pause : ui.resume }}</span>
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/75 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.resetCameraTitle"
            @click="resetCameraView"
          >
            <Icon name="lucide:video" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/75 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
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
        <!-- Phase Badge -->
        <div
          class="inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 text-slate-100 border border-white/10 backdrop-blur-sm px-2.5 py-1 text-[10px] sm:text-xs font-medium self-start"
        >
          <span
            class="h-2 w-2 rounded-full"
            :class="collisionPhase === 'incident' ? 'bg-cyan-400 animate-pulse' : 'bg-amber-400'"
          ></span>
          <span>{{ collisionPhase === "incident" ? ui.phaseIncident : ui.phaseScattered }}</span>
        </div>

        <!-- Legend -->
        <div
          class="rounded-xl bg-slate-900/75 text-slate-200 border border-white/10 backdrop-blur-sm px-2.5 py-1.5 text-[10px] sm:text-[11px] flex flex-wrap items-center gap-x-3 gap-y-1 self-start sm:self-end"
        >
          <span class="inline-flex items-center gap-1">
            <span class="h-2 w-2 rounded-full" :style="{ backgroundColor: incidentColorHex }"></span>
            {{ ui.legendIncident }}
          </span>
          <span class="inline-flex items-center gap-1">
            <span class="h-2 w-2 rounded-full" :style="{ backgroundColor: scatteredColorHex }"></span>
            {{ ui.legendScattered }}
          </span>
          <span class="inline-flex items-center gap-1">
            <span class="h-2 w-2 rounded-full bg-emerald-400"></span>
            {{ ui.legendElectron }}
          </span>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog ref="helpModalRef" class="modal">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6">
          <div class="flex items-center justify-between border-b border-base-300 pb-3 mb-3">
            <h3 class="font-bold text-base sm:text-lg flex items-center gap-2">
              <Icon name="lucide:atom" class="h-5 w-5 text-cyan-500" />
              {{ ui.helpModalTitle }}
            </h3>
            <form method="dialog">
              <button class="btn btn-sm btn-circle btn-ghost" :aria-label="ui.close">
                <Icon name="lucide:x" class="h-4 w-4" />
              </button>
            </form>
          </div>
          <div class="overflow-y-auto max-h-[68dvh] pr-2 space-y-4 text-xs sm:text-sm leading-relaxed">
            <p>{{ ui.helpIntro }}</p>

            <div class="bg-base-200 rounded-xl p-3 border border-base-300 overflow-x-auto">
              <MathLatex
                :inline="false"
                formula="\Delta\lambda = \lambda' - \lambda = \frac{h}{m_e c}(1 - \cos\theta) = \lambda_C (1 - \cos\theta)"
              />
              <MathLatex
                :inline="false"
                formula="\vec{p}_\gamma = \vec{p}'_\gamma + \vec{p}_e, \qquad E_\gamma = E'_\gamma + K_e"
              />
              <MathLatex
                :inline="false"
                formula="\lambda_C = \frac{h}{m_e c} \approx 2.426\ \text{pm}, \qquad \tan\phi = \frac{p'_\gamma \sin\theta}{p_\gamma - p'_\gamma \cos\theta}"
              />
            </div>

            <ul class="list-disc list-inside space-y-1">
              <li>{{ ui.helpBullet1 }}</li>
              <li>{{ ui.helpBullet2 }}</li>
              <li>{{ ui.helpBullet3 }}</li>
            </ul>

            <div class="pt-2 border-t border-base-300 text-[11px] opacity-80 space-y-1">
              <div class="font-semibold">{{ ui.creditsTitle }}</div>
              <p>
                {{ ui.creditsDesc }}
                <a
                  href="https://polyfork.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link link-primary"
                >Polyfork</a>
                (<code>lab-floor-tile.glb</code>, <code>lab-bench.glb</code>,
                <code>oscilloscope-bench-station.glb</code>,
                <code>gauge-and-valve-panel.glb</code>, <code>globe-lamp.glb</code>,
                <code>teaching-board.glb</code>).
              </p>
            </div>
          </div>
          <div class="modal-action mt-3">
            <form method="dialog">
              <button class="btn btn-sm btn-primary">{{ ui.close }}</button>
            </form>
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
      <!-- Sidebar Title Header (Desktop) -->
      <div
        class="hidden lg:flex items-center justify-between px-3 py-2.5 bg-base-100 border-b border-base-300 shrink-0"
      >
        <div class="flex items-center gap-2 min-w-0">
          <Icon name="lucide:atom" class="h-4 w-4 text-cyan-500 shrink-0" />
          <h1 class="font-bold text-sm truncate">{{ ui.sidebarTitle }}</h1>
        </div>
        <span class="badge badge-sm badge-info badge-outline font-mono shrink-0">λ<sub>C</sub>=2.43pm</span>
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
          :class="activeMobileTab === 'control' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Scattering Angle Presets -->
            <div>
              <div class="text-xs font-semibold text-base-content/70 mb-1.5">
                {{ ui.anglePresetsLabel }}
              </div>
              <div class="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="scatterAngleDeg === 30 ? 'btn-primary' : 'btn-outline'"
                  @click="applyAnglePreset(30)"
                >
                  {{ ui.presetGrazing }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="scatterAngleDeg === 90 ? 'btn-primary' : 'btn-outline'"
                  @click="applyAnglePreset(90)"
                >
                  {{ ui.presetRight }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="scatterAngleDeg === 180 ? 'btn-primary' : 'btn-outline'"
                  @click="applyAnglePreset(180)"
                >
                  {{ ui.presetBack }}
                </button>
              </div>
            </div>

            <!-- Scattering Angle θ Slider -->
            <label class="block space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.scatterAngleLabel }}</span>
                <span class="font-mono font-bold text-emerald-500">{{ scatterAngleDeg }}°</span>
              </div>
              <input
                v-model.number="scatterAngleDeg"
                type="range"
                min="0"
                max="180"
                step="1"
                class="range range-sm lg:range-xs range-success w-full"
                @input="onParameterChange"
              />
              <div class="flex justify-between text-[10px] opacity-60 font-mono">
                <span>0°</span>
                <span>90° (λ<sub>C</sub>)</span>
                <span>180° (2λ<sub>C</sub>)</span>
              </div>
            </label>

            <!-- Incident Wavelength λ Slider -->
            <label class="block space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.incidentLambdaLabel }}</span>
                <span class="font-mono font-bold text-cyan-500">
                  {{ incidentLambdaPm.toFixed(1) }} pm
                </span>
              </div>
              <input
                v-model.number="incidentLambdaPm"
                type="range"
                min="0.5"
                max="80"
                step="0.5"
                class="range range-sm lg:range-xs range-info w-full"
                @input="onParameterChange"
              />
              <div class="flex flex-wrap gap-1 pt-0.5">
                <button
                  v-for="preset in wavelengthPresets"
                  :key="preset.pm"
                  type="button"
                  class="btn btn-xs h-6 min-h-0 px-2 font-mono text-[10px]"
                  :class="Math.abs(incidentLambdaPm - preset.pm) < 0.2 ? 'btn-info' : 'btn-ghost border border-base-300'"
                  @click="applyWavelengthPreset(preset.pm)"
                >
                  {{ isZh ? preset.labelZh : preset.labelEn }}
                </button>
              </div>
            </label>

            <!-- Simulation Speed -->
            <label class="block space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.speedLabel }}</span>
                <span class="font-mono">{{ simSpeed.toFixed(2) }}×</span>
              </div>
              <input
                v-model.number="simSpeed"
                type="range"
                min="0.25"
                max="2.0"
                step="0.25"
                class="range range-sm lg:range-xs range-warning w-full"
              />
            </label>

            <!-- Display Toggles -->
            <div class="grid grid-cols-1 gap-1.5 pt-1 border-t border-base-300">
              <label class="flex items-center justify-between cursor-pointer text-xs">
                <span>{{ ui.showTriangleLabel }}</span>
                <input v-model="showTriangle" type="checkbox" class="toggle toggle-xs toggle-info" />
              </label>
              <label class="flex items-center justify-between cursor-pointer text-xs">
                <span>{{ ui.showAngleArcsLabel }}</span>
                <input v-model="showAngleArcs" type="checkbox" class="toggle toggle-xs toggle-success" />
              </label>
              <label class="flex items-center justify-between cursor-pointer text-xs">
                <span>{{ ui.autoLoopLabel }}</span>
                <input v-model="autoLoop" type="checkbox" class="toggle toggle-xs toggle-primary" />
              </label>
            </div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                class="btn btn-primary btn-sm lg:btn-xs gap-1"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                {{ ui.restartBtn }}
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs gap-1"
                :class="isPlaying ? 'btn-outline' : 'btn-warning'"
                @click="togglePause"
              >
                <Icon :name="isPlaying ? 'lucide:pause' : 'lucide:play'" class="h-3.5 w-3.5" />
                {{ isPlaying ? ui.pause : ui.resume }}
              </button>
            </div>
          </div>
        </div>

        <!-- PANEL 2: Analysis Chart Panel -->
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
              v-model="selectedChartMode"
              class="select select-bordered select-sm lg:select-xs w-full"
            >
              <option value="shift">{{ ui.chartOptionShift }}</option>
              <option value="energy">{{ ui.chartOptionEnergy }}</option>
            </select>

            <div class="h-60 sm:h-64 lg:h-52 w-full relative">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-secondary btn-sm lg:btn-xs w-full gap-1"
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
          <div class="collapse-content space-y-2 pt-3 lg:pt-1">
            <div class="grid grid-cols-2 gap-1.5 text-[11px]">
              <div class="bg-base-200 rounded-lg p-2">
                <div class="opacity-65">{{ ui.dataLambda }}</div>
                <div class="font-mono font-bold text-cyan-500">{{ incidentLambdaPm.toFixed(2) }} pm</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="opacity-65">{{ ui.dataLambdaPrime }}</div>
                <div class="font-mono font-bold text-amber-500">{{ physics.lambdaPrimePm.toFixed(3) }} pm</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="opacity-65">{{ ui.dataDeltaLambda }}</div>
                <div class="font-mono font-bold text-rose-500">+{{ physics.deltaLambdaPm.toFixed(3) }} pm</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="opacity-65">{{ ui.dataShiftPct }}</div>
                <div class="font-mono font-bold">{{ (physics.fractionalShift * 100).toFixed(2) }}%</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="opacity-65">{{ ui.dataEGamma }}</div>
                <div class="font-mono font-bold">{{ physics.EGammaKeV.toFixed(2) }} keV</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="opacity-65">{{ ui.dataEGammaPrime }}</div>
                <div class="font-mono font-bold">{{ physics.EGammaPrimeKeV.toFixed(2) }} keV</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="opacity-65">{{ ui.dataKe }}</div>
                <div class="font-mono font-bold text-emerald-500">{{ physics.KeKeV.toFixed(2) }} keV</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="opacity-65">{{ ui.dataBeta }}</div>
                <div class="font-mono font-bold text-violet-500">{{ physics.beta.toFixed(4) }}</div>
              </div>
            </div>

            <!-- Momentum Conservation Verification Box -->
            <div class="bg-base-200 rounded-lg p-2 text-[10px] sm:text-[11px] font-mono space-y-0.5">
              <div class="font-sans font-semibold text-base-content/75 mb-0.5">
                {{ ui.momentumCheckTitle }}
              </div>
              <div class="flex justify-between">
                <span>p<sub>γ</sub></span>
                <span>{{ physics.pGamma.toFixed(2) }} keV/c</span>
              </div>
              <div class="flex justify-between">
                <span>p′<sub>γ</sub></span>
                <span>{{ physics.pGammaPrime.toFixed(2) }} keV/c</span>
              </div>
              <div class="flex justify-between">
                <span>p<sub>e</sub></span>
                <span>{{ physics.pElectron.toFixed(2) }} keV/c</span>
              </div>
              <div class="flex justify-between border-t border-base-300 pt-0.5 text-emerald-500">
                <span>|Δp|</span>
                <span>{{ physics.momentumResidual.toExponential(1) }} keV/c</span>
              </div>
            </div>

            <div class="flex items-center justify-between text-[11px] opacity-70 px-0.5">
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
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as CANNON from "cannon-es";
import Chart from "chart.js/auto";
import {
  createFallbackModel,
  loadPolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

type MobilePanelTab = "control" | "chart" | "data";
type ChartMode = "shift" | "energy";

interface ComptonLogEntry {
  timeS: number;
  incidentLambdaPm: number;
  scatterAngleDeg: number;
  deltaLambdaPm: number;
  lambdaPrimePm: number;
  EGammaKeV: number;
  EGammaPrimeKeV: number;
  KeKeV: number;
  pGammaKeVc: number;
  pGammaPrimeKeVc: number;
  pElectronKeVc: number;
  recoilAngleDeg: number;
  electronBeta: number;
  phase: string;
}

// Physical constants (SI & atomic units)
const H_PLANCK = 6.62607015e-34; // J*s
const C_LIGHT = 2.99792458e8; // m/s
const M_ELECTRON = 9.10938370e-31; // kg
const EV_TO_J = 1.60217663e-19; // J/eV
const LAMBDA_C_PM = (H_PLANCK / (M_ELECTRON * C_LIGHT)) * 1e12; // ~2.42631 pm
const HC_KEV_PM = ((H_PLANCK * C_LIGHT) / (EV_TO_J * 1e3)) * 1e12; // ~1239.842 keV*pm
const E0_KEV = (M_ELECTRON * C_LIGHT * C_LIGHT) / (EV_TO_J * 1e3); // ~510.999 keV

// Responsive layout constants
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

// Timing & geometry constants
const FIXED_DT = 1 / 60;
const EMITTER_X = -4.6;
const TARGET_Y = 0.0;
const INCIDENT_DURATION = 1.55; // s at 1x speed
const SCATTER_DURATION = 1.95; // s at 1x speed
const CYCLE_PAUSE = 0.45;
const STAGE_RADIUS = 3.8;

const wavelengthPresets = [
  { pm: 1.0, labelEn: "1 pm (γ)", labelZh: "1 pm (γ射線)" },
  { pm: 2.4, labelEn: "2.4 pm (≈λC)", labelZh: "2.4 pm (≈λC)" },
  { pm: 10.0, labelEn: "10 pm (X-ray)", labelZh: "10 pm (硬X射線)" },
  { pm: 71.0, labelEn: "71 pm (Mo Kα)", labelZh: "71 pm (Mo Kα)" },
];

// i18n
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "康普頓散射 | PhySim",
        pageDesc: "互動式 3D 康普頓散射模擬：觀察光子波包撞擊自由電子、波長變長、3D 動量向量三角形與能量守恆。",
        sidebarTitle: "康普頓散射",
        hudTitle: "康普頓散射",
        loadingEnv: "正在載入 3D 實驗室場景…",
        assetFallbackNotice: "部分 3D 模型改以幾何替代顯示",
        dragResizeTitle: "拖曳調整側欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        anglePresetsLabel: "散射角快速預設",
        presetGrazing: "擦撞 30°",
        presetRight: "直角 90°",
        presetBack: "反彈 180°",
        scatterAngleLabel: "散射角 θ",
        incidentLambdaLabel: "入射光子波長 λ",
        speedLabel: "播放速度",
        showTriangleLabel: "顯示 3D 動量向量三角形",
        showAngleArcsLabel: "顯示 θ / φ 角度弧線",
        autoLoopLabel: "自動循環發射光子",
        restartBtn: "重新發射",
        pause: "暫停",
        resume: "繼續",
        triangleShort: "動量三角",
        toggleTriangleTitle: "切換 3D 動量向量三角形",
        resetCameraTitle: "重設視角",
        helpTitle: "物理原理說明",
        helpModalTitle: "康普頓散射：光子的粒子性與動量",
        helpIntro:
          "1923 年康普頓發現 X 射線經自由電子散射後，波長會變長 Δλ。這個現象無法用古典電磁波解釋，必須把光子視為同時具有能量 E = hν 與動量 p = h/λ 的粒子，並與電子進行相對論性彈性碰撞。",
        helpBullet1: "散射角 θ 越大，波長增加量 Δλ 越大；θ = 90° 時 Δλ = λC ≈ 2.426 pm，θ = 180°（正面反彈）時達最大值 2λC ≈ 4.853 pm。",
        helpBullet2: "Δλ 只取決於散射角 θ，與入射波長 λ 無關；但入射波長越短（能量越高，如 γ 射線／X 射線），相對偏移比例 Δλ/λ 越明顯。",
        helpBullet3: "綠色與暖色箭頭組成的封閉三角形驗證了動量守恆 p⃗γ = p⃗′γ + p⃗e；同時能量守恆 Eγ = E′γ + Ke。",
        creditsTitle: "3D 模型來源（CC BY 4.0）",
        creditsDesc: "實驗室環境低面數模型來自",
        close: "關閉",
        phaseIncident: "入射波包飛行中",
        phaseScattered: "碰撞完成：散射光子與反衝電子分離",
        legendIncident: "入射光子 γ",
        legendScattered: "散射光子 γ′",
        legendElectron: "反衝電子 e⁻",
        chartOptionShift: "波長偏移曲線 Δλ(θ)",
        chartOptionEnergy: "碰撞前後能量分配 (keV)",
        chartShiftAxisX: "散射角 θ (°)",
        chartShiftAxisY: "波長偏移 Δλ (pm)",
        chartShiftSeries: "Δλ = λC(1 − cos θ)",
        chartShiftMarker: "目前角度 θ",
        chartEnergyBefore: "碰撞前 (Eγ)",
        chartEnergyAfter: "碰撞後 (E′γ + Ke)",
        chartEnergyAxisY: "能量 (keV)",
        chartEnergyPhoton: "光子能量",
        chartEnergyElectron: "電子動能 Ke",
        exportChartCsv: "匯出圖表 CSV",
        exportSimCsv: "匯出模擬紀錄 CSV",
        dataLambda: "入射波長 λ",
        dataLambdaPrime: "散射波長 λ′",
        dataDeltaLambda: "波長偏移 Δλ",
        dataShiftPct: "相對偏移 Δλ/λ",
        dataEGamma: "入射能量 Eγ",
        dataEGammaPrime: "散射能量 E′γ",
        dataKe: "電子動能 Ke",
        dataBeta: "電子速率 β = v/c",
        momentumCheckTitle: "動量守恆驗證 (p⃗γ = p⃗′γ + p⃗e)",
        loggedFrames: "已記錄影格數",
      }
    : {
        pageTitle: "Compton Scattering | PhySim",
        pageDesc:
          "Interactive 3D Compton scattering simulation with wave-packet photon collision, wavelength shift, momentum vector triangle, and energy conservation.",
        sidebarTitle: "Compton Scattering",
        hudTitle: "Compton Scattering",
        loadingEnv: "Loading 3D lab environment…",
        assetFallbackNotice: "Some 3D props use fallback geometry",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        anglePresetsLabel: "Scattering Angle Presets",
        presetGrazing: "Grazing 30°",
        presetRight: "Right 90°",
        presetBack: "Back 180°",
        scatterAngleLabel: "Scattering Angle θ",
        incidentLambdaLabel: "Incident Wavelength λ",
        speedLabel: "Playback Speed",
        showTriangleLabel: "Show 3D Momentum Triangle",
        showAngleArcsLabel: "Show θ / φ Angle Arcs",
        autoLoopLabel: "Auto-loop Photon Pulse",
        restartBtn: "Restart",
        pause: "Pause",
        resume: "Resume",
        triangleShort: "p-Triangle",
        toggleTriangleTitle: "Toggle 3D Momentum Triangle",
        resetCameraTitle: "Reset Camera",
        helpTitle: "Physics Guide",
        helpModalTitle: "Compton Scattering: Photon Momentum",
        helpIntro:
          "In 1923, Arthur Compton showed that X-rays scattered off free electrons emerge with a longer wavelength λ′. Classical wave theory cannot explain this shift; light must carry both energy E = hν and momentum p = h/λ, undergoing a relativistic elastic collision with the electron.",
        helpBullet1:
          "The shift Δλ increases with θ: at θ = 90°, Δλ = λC ≈ 2.426 pm; at θ = 180° (head-on backscatter), Δλ reaches its maximum 2λC ≈ 4.853 pm.",
        helpBullet2:
          "Δλ depends solely on θ and not on λ. However, the fractional shift Δλ/λ is far larger for high-energy X-rays and gamma rays.",
        helpBullet3:
          "The closed vector triangle visually confirms momentum conservation p⃗γ = p⃗′γ + p⃗e alongside energy conservation Eγ = E′γ + Ke.",
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsDesc: "Low-poly laboratory props sourced from",
        close: "Close",
        phaseIncident: "Incident wave packet approaching",
        phaseScattered: "Scattered photon & recoil electron separating",
        legendIncident: "Incident Photon γ",
        legendScattered: "Scattered Photon γ′",
        legendElectron: "Recoil Electron e⁻",
        chartOptionShift: "Wavelength Shift Δλ(θ)",
        chartOptionEnergy: "Energy Allocation (keV)",
        chartShiftAxisX: "Scattering Angle θ (°)",
        chartShiftAxisY: "Wavelength Shift Δλ (pm)",
        chartShiftSeries: "Δλ = λC(1 − cos θ)",
        chartShiftMarker: "Current θ",
        chartEnergyBefore: "Before (Eγ)",
        chartEnergyAfter: "After (E′γ + Ke)",
        chartEnergyAxisY: "Energy (keV)",
        chartEnergyPhoton: "Photon Energy",
        chartEnergyElectron: "Electron Ke",
        exportChartCsv: "Export Chart CSV",
        exportSimCsv: "Export Simulation CSV",
        dataLambda: "Incident λ",
        dataLambdaPrime: "Scattered λ′",
        dataDeltaLambda: "Shift Δλ",
        dataShiftPct: "Fractional Δλ/λ",
        dataEGamma: "Incident Eγ",
        dataEGammaPrime: "Scattered E′γ",
        dataKe: "Electron Ke",
        dataBeta: "Electron β = v/c",
        momentumCheckTitle: "Momentum Check (p⃗γ = p⃗′γ + p⃗e)",
        loggedFrames: "Logged frames",
      },
);

useHead(() => ({
  title: ui.value.pageTitle,
  meta: [{ name: "description", content: ui.value.pageDesc }],
}));

// Reactive state
const isClient = ref(false);
const isLoadingAssets = ref(true);
const assetFallbackUsed = ref(false);

const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);
const helpModalRef = ref<HTMLDialogElement | null>(null);

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const selectedChartMode = ref<ChartMode>("shift");

const incidentLambdaPm = ref(10.0);
const scatterAngleDeg = ref(90);
const simSpeed = ref(1.0);
const showTriangle = ref(true);
const showAngleArcs = ref(true);
const autoLoop = ref(true);
const isPlaying = ref(true);

const collisionPhase = ref<"incident" | "scattered">("incident");
const simLogs = ref<ComptonLogEntry[]>([]);

// Relativistic Compton physics calculation
const physics = computed(() => {
  const thetaRad = (scatterAngleDeg.value * Math.PI) / 180;
  const lambda = Math.max(0.1, incidentLambdaPm.value);
  const deltaLambdaPm = LAMBDA_C_PM * (1 - Math.cos(thetaRad));
  const lambdaPrimePm = lambda + deltaLambdaPm;
  const fractionalShift = deltaLambdaPm / lambda;

  const EGammaKeV = HC_KEV_PM / lambda;
  const EGammaPrimeKeV = HC_KEV_PM / lambdaPrimePm;
  const KeKeV = Math.max(0, EGammaKeV - EGammaPrimeKeV);

  const pGamma = EGammaKeV; // keV/c
  const pGammaPrime = EGammaPrimeKeV; // keV/c

  const px = pGamma - pGammaPrime * Math.cos(thetaRad);
  const py = pGammaPrime * Math.sin(thetaRad);
  const pElectron = Math.hypot(px, py);

  let recoilAngleRad = 0;
  if (scatterAngleDeg.value > 0 && scatterAngleDeg.value < 180 && pElectron > 1e-9) {
    recoilAngleRad = Math.atan2(py, px);
  }
  const recoilAngleDeg = (recoilAngleRad * 180) / Math.PI;

  const beta = pElectron > 0 ? Math.min(0.9999, pElectron / (KeKeV + E0_KEV)) : 0;

  // Residual verification
  const checkPx = pGammaPrime * Math.cos(thetaRad) + pElectron * Math.cos(recoilAngleRad);
  const checkPy = pGammaPrime * Math.sin(thetaRad) - pElectron * Math.sin(recoilAngleRad);
  const momentumResidual = Math.hypot(pGamma - checkPx, checkPy);

  return {
    thetaRad,
    recoilAngleRad,
    recoilAngleDeg,
    deltaLambdaPm,
    lambdaPrimePm,
    fractionalShift,
    EGammaKeV,
    EGammaPrimeKeV,
    KeKeV,
    pGamma,
    pGammaPrime,
    pElectron,
    beta,
    momentumResidual,
  };
});

/** Map photon wavelength (pm) onto a clear perceptual color ramp (high energy violet-blue → low energy red-orange). */
function wavelengthToPhotonColor(lambdaPm: number): THREE.Color {
  const t = THREE.MathUtils.clamp((Math.log10(Math.max(0.5, lambdaPm)) - Math.log10(0.5)) / (Math.log10(90) - Math.log10(0.5)), 0, 1);
  // 0 = violet/blue (short, energetic) -> cyan -> emerald -> amber -> red-orange (long, shifted)
  const color = new THREE.Color();
  const hue = THREE.MathUtils.lerp(0.68, 0.04, t);
  color.setHSL(hue, 0.92, 0.62);
  return color;
}

const incidentColorHex = computed(() => `#${wavelengthToPhotonColor(incidentLambdaPm.value).getHexString()}`);
const scatteredColorHex = computed(() => `#${wavelengthToPhotonColor(physics.value.lambdaPrimePm).getHexString()}`);

// Three.js & Cannon-es handles
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let world: CANNON.World | null = null;
let electronBody: CANNON.Body | null = null;
let chartInstance: Chart | null = null;
let animationFrameId: number | null = null;
const loadedModels: NormalizedPolyforkModel[] = [];

// Dynamic 3D scene groups/meshes
let incidentPacketGroup: THREE.Group | null = null;
let scatteredPacketGroup: THREE.Group | null = null;
let electronMesh: THREE.Mesh | null = null;
let electronAuraMesh: THREE.Mesh | null = null;
let flashRingMesh: THREE.Mesh | null = null;
let recoilTrailLine: THREE.Line | null = null;
let photonTrailLine: THREE.Line | null = null;
let triangleGroup: THREE.Group | null = null;
let angleArcsGroup: THREE.Group | null = null;
let labGroup: THREE.Group | null = null;

// Simulation clock
let cycleTime = 0;
let totalTime = 0;
let frameCounter = 0;
let isResizing = false;
let lastHitTriggered = false;
const recoilTrailPts: THREE.Vector3[] = [];
const photonTrailPts: THREE.Vector3[] = [];

function createWavePacket(color: THREE.Color, waveCycles: number, length = 1.9, amp = 0.24): THREE.Group {
  const group = new THREE.Group();
  const segs = 96;
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const x = (u - 0.5) * length;
    const env = Math.sin(u * Math.PI);
    const y = Math.sin(u * Math.PI * 2 * waveCycles) * amp * env;
    points.push(new THREE.Vector3(x, y, 0));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.036, 8, false);
  const tubeMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 1.35,
    roughness: 0.25,
    metalness: 0.1,
  });
  const tube = new THREE.Mesh(tubeGeo, tubeMat);
  group.add(tube);

  const headGeo = new THREE.SphereGeometry(0.11, 18, 18);
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: color,
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });
  const head = new THREE.Mesh(headGeo, headMat);
  head.position.set(length * 0.44, 0, 0);
  group.add(head);

  const haloGeo = new THREE.SphereGeometry(0.24, 16, 16);
  const haloMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  halo.position.copy(head.position);
  group.add(halo);

  return group;
}

function disposeGroupChildren(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children.pop()!;
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m instanceof THREE.SpriteMaterial && m.map) m.map.dispose();
          m.dispose();
        }
      } else if (obj instanceof THREE.Sprite) {
        obj.material.map?.dispose();
        obj.material.dispose();
      }
    });
  }
}

function createTextSprite(text: string, colorHex: string, scale = 0.65): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(10, 18, 36, 0.78)";
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(12, 16, 232, 64, 16);
  ctx.fill();
  ctx.stroke();

  ctx.font = "bold 36px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillStyle = colorHex;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 49);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale * 2.2, scale * 0.82, 1);
  return sprite;
}

function createVectorArrow(
  from: THREE.Vector3,
  to: THREE.Vector3,
  colorHex: string,
  headLength = 0.28,
  headRadius = 0.11,
): THREE.Group {
  const grp = new THREE.Group();
  const dir = new THREE.Vector3().subVectors(to, from);
  const len = dir.length();
  if (len < 1e-4) return grp;
  const unit = dir.clone().normalize();
  const shaftLen = Math.max(0.05, len - headLength);

  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.75,
    roughness: 0.3,
  });

  const shaftGeo = new THREE.CylinderGeometry(0.042, 0.042, shaftLen, 12);
  const shaft = new THREE.Mesh(shaftGeo, mat);
  shaft.position.copy(from).addScaledVector(unit, shaftLen * 0.5);
  shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
  grp.add(shaft);

  const coneGeo = new THREE.ConeGeometry(headRadius, headLength, 14);
  const cone = new THREE.Mesh(coneGeo, mat);
  cone.position.copy(to).addScaledVector(unit, -headLength * 0.5);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
  grp.add(cone);

  return grp;
}

function rebuildPackets() {
  if (!scene) return;
  if (incidentPacketGroup) {
    disposeGroupChildren(incidentPacketGroup);
    scene.remove(incidentPacketGroup);
  }
  if (scatteredPacketGroup) {
    disposeGroupChildren(scatteredPacketGroup);
    scene.remove(scatteredPacketGroup);
  }

  const incColor = wavelengthToPhotonColor(incidentLambdaPm.value);
  const scaColor = wavelengthToPhotonColor(physics.value.lambdaPrimePm);

  // Visually exaggerate wavelength stretch slightly so students instantly notice λ' > λ
  const ratio = physics.value.lambdaPrimePm / Math.max(0.1, incidentLambdaPm.value);
  const incCycles = 5.0;
  const scaCycles = Math.max(1.8, incCycles / Math.pow(ratio, 0.7));

  incidentPacketGroup = createWavePacket(incColor, incCycles, 1.85, 0.24);
  scatteredPacketGroup = createWavePacket(scaColor, scaCycles, 2.05, 0.24);
  scatteredPacketGroup.rotation.z = physics.value.thetaRad;
  scatteredPacketGroup.visible = false;

  scene.add(incidentPacketGroup);
  scene.add(scatteredPacketGroup);
}

function rebuildMomentumTriangleAndArcs() {
  if (!triangleGroup || !angleArcsGroup) return;
  disposeGroupChildren(triangleGroup);
  disposeGroupChildren(angleArcsGroup);

  const p = physics.value;
  const maxP = Math.max(p.pGamma, p.pElectron, 1e-3);
  const triScale = 3.1 / maxP;

  // Position momentum triangle above the scattering plane so it's always crystal clear
  const baseOrigin = new THREE.Vector3(-1.55, 2.65, 0);
  const pGammaEnd = baseOrigin.clone().add(new THREE.Vector3(p.pGamma * triScale, 0, 0));
  const pPrimeVec = new THREE.Vector3(
    p.pGammaPrime * Math.cos(p.thetaRad) * triScale,
    p.pGammaPrime * Math.sin(p.thetaRad) * triScale,
    0,
  );
  const pPrimeEnd = baseOrigin.clone().add(pPrimeVec);

  const incHex = incidentColorHex.value;
  const scaHex = scatteredColorHex.value;
  const eleHex = "#34d399";

  // Tip-to-tail: p'_gamma + p_e = p_gamma
  triangleGroup.add(createVectorArrow(baseOrigin, pGammaEnd, incHex));
  triangleGroup.add(createVectorArrow(baseOrigin, pPrimeEnd, scaHex));
  if (p.pElectron > 0.05) {
    triangleGroup.add(createVectorArrow(pPrimeEnd, pGammaEnd, eleHex));
  }

  // Labels on triangle
  const lblInc = createTextSprite(isZh.value ? "p⃗γ" : "pγ", incHex, 0.44);
  lblInc.position.copy(baseOrigin).lerp(pGammaEnd, 0.5).add(new THREE.Vector3(0, -0.42, 0.05));
  triangleGroup.add(lblInc);

  if (p.pGammaPrime > 0.05) {
    const lblSca = createTextSprite(isZh.value ? "p⃗′γ" : "p′γ", scaHex, 0.44);
    const normalSca = new THREE.Vector3(-Math.sin(p.thetaRad), Math.cos(p.thetaRad), 0);
    lblSca.position.copy(baseOrigin).lerp(pPrimeEnd, 0.52).addScaledVector(normalSca, 0.42);
    triangleGroup.add(lblSca);
  }

  if (p.pElectron > 0.05) {
    const lblEle = createTextSprite(isZh.value ? "p⃗e" : "pe", eleHex, 0.44);
    lblEle.position.copy(pPrimeEnd).lerp(pGammaEnd, 0.5).add(new THREE.Vector3(0.32, 0.25, 0.05));
    triangleGroup.add(lblEle);
  }

  // Angle arcs at scattering origin (0, TARGET_Y, 0)
  const arcRadius = 1.45;
  if (scatterAngleDeg.value > 2) {
    const thetaPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * p.thetaRad;
      thetaPts.push(new THREE.Vector3(Math.cos(a) * arcRadius, TARGET_Y + Math.sin(a) * arcRadius, 0));
    }
    const tGeo = new THREE.BufferGeometry().setFromPoints(thetaPts);
    const tMat = new THREE.LineBasicMaterial({ color: scaHex });
    angleArcsGroup.add(new THREE.Line(tGeo, tMat));

    const midT = p.thetaRad * 0.5;
    const lblTheta = createTextSprite(`θ=${scatterAngleDeg.value}°`, scaHex, 0.45);
    lblTheta.position.set(Math.cos(midT) * (arcRadius + 0.55), TARGET_Y + Math.sin(midT) * (arcRadius + 0.55), 0);
    angleArcsGroup.add(lblTheta);
  }

  if (p.recoilAngleDeg > 2) {
    const phiPts: THREE.Vector3[] = [];
    const phiR = 1.15;
    for (let i = 0; i <= 24; i++) {
      const a = -(i / 24) * p.recoilAngleRad;
      phiPts.push(new THREE.Vector3(Math.cos(a) * phiR, TARGET_Y + Math.sin(a) * phiR, 0));
    }
    const pGeo = new THREE.BufferGeometry().setFromPoints(phiPts);
    const pMat = new THREE.LineBasicMaterial({ color: eleHex });
    angleArcsGroup.add(new THREE.Line(pGeo, pMat));

    const midP = -p.recoilAngleRad * 0.5;
    const lblPhi = createTextSprite(`φ=${p.recoilAngleDeg.toFixed(0)}°`, eleHex, 0.42);
    lblPhi.position.set(Math.cos(midP) * (phiR + 0.58), TARGET_Y + Math.sin(midP) * (phiR + 0.58), 0);
    angleArcsGroup.add(lblPhi);
  }

  triangleGroup.visible = showTriangle.value;
  angleArcsGroup.visible = showAngleArcs.value;
}

function buildProtractorAndApparatus() {
  if (!scene) return;
  const appGroup = new THREE.Group();

  // Subtle horizontal axis & polar scattering ring
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-4.6, TARGET_Y, 0),
    new THREE.Vector3(4.5, TARGET_Y, 0),
  ]);
  const axisMat = new THREE.LineDashedMaterial({ color: 0x64748b, dashSize: 0.18, gapSize: 0.12 });
  const axisLine = new THREE.Line(axisGeo, axisMat);
  axisLine.computeLineDistances();
  appGroup.add(axisLine);

  const ringGeo = new THREE.RingGeometry(STAGE_RADIUS - 0.04, STAGE_RADIUS, 96);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.28,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.set(0, TARGET_Y, -0.02);
  appGroup.add(ring);

  // Degree tick marks (every 30°)
  for (let deg = -180; deg <= 180; deg += 30) {
    const rad = (deg * Math.PI) / 180;
    const tickPts = [
      new THREE.Vector3(Math.cos(rad) * (STAGE_RADIUS - 0.22), TARGET_Y + Math.sin(rad) * (STAGE_RADIUS - 0.22), 0),
      new THREE.Vector3(Math.cos(rad) * STAGE_RADIUS, TARGET_Y + Math.sin(rad) * STAGE_RADIUS, 0),
    ];
    const tGeo = new THREE.BufferGeometry().setFromPoints(tickPts);
    const tMat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.45 });
    appGroup.add(new THREE.Line(tGeo, tMat));
  }

  // Incident X-ray emitter housing on the left
  const emitterGroup = new THREE.Group();
  const bodyGeo = new THREE.CylinderGeometry(0.32, 0.38, 1.05, 16);
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.65 });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.rotation.z = Math.PI / 2;
  body.castShadow = true;
  emitterGroup.add(body);

  const nozzleGeo = new THREE.CylinderGeometry(0.14, 0.22, 0.32, 16);
  const nozzleMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8 });
  const nozzle = new THREE.Mesh(nozzleGeo, nozzleMat);
  nozzle.rotation.z = Math.PI / 2;
  nozzle.position.x = 0.62;
  emitterGroup.add(nozzle);

  emitterGroup.position.set(EMITTER_X - 0.35, TARGET_Y, 0);
  appGroup.add(emitterGroup);

  // Target electron sphere + aura
  const eGeo = new THREE.SphereGeometry(0.24, 24, 24);
  const eMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });
  electronMesh = new THREE.Mesh(eGeo, eMat);
  electronMesh.position.set(0, TARGET_Y, 0);
  appGroup.add(electronMesh);

  const auraGeo = new THREE.SphereGeometry(0.42, 20, 20);
  const auraMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });
  electronAuraMesh = new THREE.Mesh(auraGeo, auraMat);
  electronMesh.add(electronAuraMesh);

  // Expanding impact flash ring
  const flashGeo = new THREE.RingGeometry(0.18, 0.3, 40);
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  flashRingMesh = new THREE.Mesh(flashGeo, flashMat);
  flashRingMesh.position.set(0, TARGET_Y, 0.02);
  appGroup.add(flashRingMesh);

  // Trail lines
  recoilTrailLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.85 }),
  );
  photonTrailLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.7 }),
  );
  appGroup.add(recoilTrailLine);
  appGroup.add(photonTrailLine);

  triangleGroup = new THREE.Group();
  angleArcsGroup = new THREE.Group();
  appGroup.add(triangleGroup);
  appGroup.add(angleArcsGroup);

  scene.add(appGroup);
}

async function loadPolyforkAssets() {
  if (!scene) return;
  isLoadingAssets.value = true;
  labGroup = new THREE.Group();
  // Position lab floor below the scattering stage
  labGroup.position.y = -4.25;
  scene.add(labGroup);

  const assetSpecs = [
    { key: "floor", url: "/models/polyfork/lab-floor-tile.glb", opts: { targetLength: 4.5, alignBottomToZero: true } },
    { key: "bench", url: "/models/polyfork/lab-bench.glb", opts: { targetLength: 6.2, alignBottomToZero: true } },
    { key: "scope", url: "/models/polyfork/oscilloscope-bench-station.glb", opts: { targetHeight: 1.5, alignBottomToZero: true } },
    { key: "gauge", url: "/models/polyfork/gauge-and-valve-panel.glb", opts: { targetHeight: 1.9, alignBottomToZero: true } },
    { key: "lamp", url: "/models/polyfork/globe-lamp.glb", opts: { targetHeight: 1.6, alignBottomToZero: true } },
    { key: "board", url: "/models/polyfork/teaching-board.glb", opts: { targetHeight: 2.9, alignBottomToZero: true } },
  ];

  const results = await Promise.allSettled(
    assetSpecs.map((spec) => loadPolyforkModel(spec.url, spec.opts)),
  );

  const map: Record<string, NormalizedPolyforkModel> = {};
  let fallbackCount = 0;

  results.forEach((res, idx) => {
    const key = assetSpecs[idx]!.key;
    if (res.status === "fulfilled") {
      map[key] = res.value;
      loadedModels.push(res.value);
    } else {
      fallbackCount++;
      const fb = createFallbackModel({ width: 1.4, height: 1.0, depth: 1.2, color: 0x334155 });
      map[key] = fb;
      loadedModels.push(fb);
    }
  });

  if (fallbackCount > 0) assetFallbackUsed.value = true;

  // Tiled floor (3x3)
  if (map.floor) {
    for (let ix = -1; ix <= 1; ix++) {
      for (let iz = -1; iz <= 1; iz++) {
        const tile = map.floor.object.clone();
        tile.position.set(ix * 4.4, -0.02, iz * 4.4 - 1.0);
        labGroup.add(tile);
      }
    }
  }

  // Background bench + oscilloscope + lamp
  if (map.bench) {
    const bench = map.bench.object.clone();
    bench.position.set(0, 0, -4.4);
    labGroup.add(bench);
    const benchTopY = map.bench.size.y;

    if (map.scope) {
      const scope = map.scope.object.clone();
      scope.position.set(-1.6, benchTopY, -4.4);
      labGroup.add(scope);
    }
    if (map.lamp) {
      const lamp = map.lamp.object.clone();
      lamp.position.set(2.1, benchTopY, -4.4);
      labGroup.add(lamp);
    }
  }

  if (map.gauge) {
    const gauge = map.gauge.object.clone();
    gauge.position.set(-5.8, 0, -3.8);
    gauge.rotation.y = 0.45;
    labGroup.add(gauge);
  }

  if (map.board) {
    const board = map.board.object.clone();
    board.position.set(5.6, 0, -4.2);
    board.rotation.y = -0.38;
    labGroup.add(board);
  }

  isLoadingAssets.value = false;
}

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color("#060d1c");
  scene.fog = new THREE.FogExp2("#060d1c", 0.032);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
  camera.position.set(0.2, 1.35, 11.4);

  renderer = new THREE.WebGLRenderer({ canvas: canvasRef.value, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxDistance = 24;
  controls.minDistance = 4.5;
  controls.target.set(0, 0.55, 0);

  // Lighting
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.9);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
  keyLight.position.set(6, 10, 8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
  rimLight.position.set(-7, 4, -5);
  scene.add(rimLight);

  buildProtractorAndApparatus();
  rebuildPackets();
  rebuildMomentumTriangleAndArcs();
  resetCameraView();
}

function initPhysics() {
  world = new CANNON.World({ gravity: new CANNON.Vec3(0, 0, 0) });
  electronBody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Sphere(0.24),
    position: new CANNON.Vec3(0, TARGET_Y, 0),
  });
  world.addBody(electronBody);
}

function clearLogs() {
  simLogs.value = [];
}

function logFrame() {
  const p = physics.value;
  simLogs.value.push({
    timeS: Number(totalTime.toFixed(3)),
    incidentLambdaPm: Number(incidentLambdaPm.value.toFixed(3)),
    scatterAngleDeg: scatterAngleDeg.value,
    deltaLambdaPm: Number(p.deltaLambdaPm.toFixed(4)),
    lambdaPrimePm: Number(p.lambdaPrimePm.toFixed(4)),
    EGammaKeV: Number(p.EGammaKeV.toFixed(3)),
    EGammaPrimeKeV: Number(p.EGammaPrimeKeV.toFixed(3)),
    KeKeV: Number(p.KeKeV.toFixed(3)),
    pGammaKeVc: Number(p.pGamma.toFixed(3)),
    pGammaPrimeKeVc: Number(p.pGammaPrime.toFixed(3)),
    pElectronKeVc: Number(p.pElectron.toFixed(3)),
    recoilAngleDeg: Number(p.recoilAngleDeg.toFixed(2)),
    electronBeta: Number(p.beta.toFixed(5)),
    phase: collisionPhase.value,
  });
  if (simLogs.value.length > 1800) {
    simLogs.value.shift();
  }
}

function resetCycleOnly() {
  cycleTime = 0;
  lastHitTriggered = false;
  collisionPhase.value = "incident";
  recoilTrailPts.length = 0;
  photonTrailPts.length = 0;
  if (electronBody) {
    electronBody.position.set(0, TARGET_Y, 0);
    electronBody.velocity.set(0, 0, 0);
  }
  if (electronMesh) electronMesh.position.set(0, TARGET_Y, 0);
  if (recoilTrailLine) recoilTrailLine.geometry.setFromPoints([]);
  if (photonTrailLine) photonTrailLine.geometry.setFromPoints([]);
  if (flashRingMesh) {
    flashRingMesh.scale.setScalar(1);
    (flashRingMesh.material as THREE.MeshBasicMaterial).opacity = 0;
  }
  if (scatteredPacketGroup) scatteredPacketGroup.visible = false;
  if (incidentPacketGroup) incidentPacketGroup.visible = true;
}

function resetSimulation() {
  totalTime = 0;
  clearLogs();
  rebuildPackets();
  rebuildMomentumTriangleAndArcs();
  resetCycleOnly();
  updateChart();
}

function stepSimulation(dt: number) {
  if (!isPlaying.value) return;
  const scaledDt = dt * simSpeed.value;
  totalTime += scaledDt;
  cycleTime += scaledDt;
  frameCounter++;

  const p = physics.value;

  if (world) world.step(FIXED_DT);

  if (cycleTime < INCIDENT_DURATION) {
    collisionPhase.value = "incident";
    const u = cycleTime / INCIDENT_DURATION;
    if (incidentPacketGroup) {
      incidentPacketGroup.visible = true;
      incidentPacketGroup.position.set(THREE.MathUtils.lerp(EMITTER_X, -0.25, u), TARGET_Y, 0);
    }
    if (scatteredPacketGroup) scatteredPacketGroup.visible = false;
    if (electronMesh) electronMesh.position.set(0, TARGET_Y, 0);
  } else {
    collisionPhase.value = "scattered";
    if (!lastHitTriggered) {
      lastHitTriggered = true;
      recoilTrailPts.length = 0;
      photonTrailPts.length = 0;
      recoilTrailPts.push(new THREE.Vector3(0, TARGET_Y, 0));
      photonTrailPts.push(new THREE.Vector3(0, TARGET_Y, 0));
    }

    const tAfter = cycleTime - INCIDENT_DURATION;
    const u = Math.min(1, tAfter / SCATTER_DURATION);

    if (incidentPacketGroup) incidentPacketGroup.visible = false;
    if (scatteredPacketGroup) {
      scatteredPacketGroup.visible = true;
      const photonDist = u * 4.2;
      const px = Math.cos(p.thetaRad) * photonDist;
      const py = TARGET_Y + Math.sin(p.thetaRad) * photonDist;
      scatteredPacketGroup.position.set(px, py, 0);
      scatteredPacketGroup.rotation.z = p.thetaRad;
      photonTrailPts.push(new THREE.Vector3(px, py, 0));
      if (photonTrailPts.length > 90) photonTrailPts.shift();
      if (photonTrailLine) {
        (photonTrailLine.material as THREE.LineBasicMaterial).color.set(scatteredColorHex.value);
        photonTrailLine.geometry.setFromPoints(photonTrailPts);
      }
    }

    if (electronMesh && electronBody) {
      // Scale recoil visual displacement smoothly with β
      const eleSpeedScale = 0.7 + 3.4 * p.beta;
      const eleDist = u * eleSpeedScale;
      const ex = Math.cos(-p.recoilAngleRad) * eleDist;
      const ey = TARGET_Y + Math.sin(-p.recoilAngleRad) * eleDist;
      electronBody.position.set(ex, ey, 0);
      electronMesh.position.set(ex, ey, 0);

      if (p.pElectron > 0.05) {
        recoilTrailPts.push(new THREE.Vector3(ex, ey, 0));
        if (recoilTrailPts.length > 90) recoilTrailPts.shift();
        if (recoilTrailLine) recoilTrailLine.geometry.setFromPoints(recoilTrailPts);
      }
    }

    // Expanding impact ring flash
    if (flashRingMesh) {
      const flashU = Math.min(1, tAfter / 0.55);
      flashRingMesh.scale.setScalar(1 + flashU * 4.8);
      (flashRingMesh.material as THREE.MeshBasicMaterial).opacity = (1 - flashU) * 0.85;
    }

    if (tAfter >= SCATTER_DURATION + CYCLE_PAUSE) {
      if (autoLoop.value) {
        resetCycleOnly();
      } else {
        isPlaying.value = false;
      }
    }
  }

  // Gentle aura pulse on electron
  if (electronAuraMesh) {
    const pulse = 1 + 0.14 * Math.sin(totalTime * 5.2);
    electronAuraMesh.scale.setScalar(pulse);
  }

  if (frameCounter % 3 === 0) {
    logFrame();
  }
}

function animate() {
  animationFrameId = requestAnimationFrame(animate);
  stepSimulation(FIXED_DT);
  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

function initChart() {
  if (!chartCanvasRef.value) return;
  const ctx = chartCanvasRef.value.getContext("2d");
  if (!ctx) return;

  chartInstance = new Chart(ctx, {
    type: "line",
    data: { labels: [], datasets: [] },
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
        x: { title: { display: true, text: "", font: { size: 10 } }, ticks: { font: { size: 9 } } },
        y: { title: { display: true, text: "", font: { size: 10 } }, ticks: { font: { size: 9 } } },
      },
    },
  });
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;
  const p = physics.value;

  if (selectedChartMode.value === "shift") {
    const angles = Array.from({ length: 37 }, (_, i) => i * 5);
    const curve = angles.map((deg) => ({
      x: deg,
      y: Number((LAMBDA_C_PM * (1 - Math.cos((deg * Math.PI) / 180))).toFixed(4)),
    }));
    const currentPt = [{ x: scatterAngleDeg.value, y: Number(p.deltaLambdaPm.toFixed(4)) }];

    (chartInstance.config as { type: string }).type = "scatter";
    chartInstance.data = {
      datasets: [
        {
          label: ui.value.chartShiftSeries,
          data: curve,
          showLine: true,
          borderColor: "#06b6d4",
          backgroundColor: "rgba(6, 182, 212, 0.14)",
          fill: true,
          borderWidth: 2,
          pointRadius: 0,
        },
        {
          label: ui.value.chartShiftMarker,
          data: currentPt,
          borderColor: "#f59e0b",
          backgroundColor: "#f59e0b",
          pointRadius: 6,
          pointHoverRadius: 8,
          showLine: false,
        },
      ],
    };
    chartInstance.options.scales = {
      x: {
        type: "linear",
        min: 0,
        max: 180,
        title: { display: true, text: ui.value.chartShiftAxisX, font: { size: 10 } },
        ticks: { stepSize: 30, font: { size: 9 } },
      },
      y: {
        min: 0,
        max: 5.2,
        title: { display: true, text: ui.value.chartShiftAxisY, font: { size: 10 } },
        ticks: { font: { size: 9 } },
      },
    };
  } else {
    (chartInstance.config as { type: string }).type = "bar";
    chartInstance.data = {
      labels: [ui.value.chartEnergyBefore, ui.value.chartEnergyAfter],
      datasets: [
        {
          label: ui.value.chartEnergyPhoton,
          data: [Number(p.EGammaKeV.toFixed(2)), Number(p.EGammaPrimeKeV.toFixed(2))],
          backgroundColor: [incidentColorHex.value, scatteredColorHex.value],
        },
        {
          label: ui.value.chartEnergyElectron,
          data: [0, Number(p.KeKeV.toFixed(2))],
          backgroundColor: ["#10b981", "#10b981"],
        },
      ],
    };
    chartInstance.options.scales = {
      x: { stacked: true, ticks: { font: { size: 10 } } },
      y: {
        stacked: true,
        min: 0,
        title: { display: true, text: ui.value.chartEnergyAxisY, font: { size: 10 } },
        ticks: { font: { size: 9 } },
      },
    };
  }
  chartInstance.update();
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportLogsToCSV() {
  const headers = [
    "time_s",
    "incident_lambda_pm",
    "scatter_angle_deg",
    "delta_lambda_pm",
    "scattered_lambda_pm",
    "E_gamma_keV",
    "E_gamma_prime_keV",
    "K_e_keV",
    "p_gamma_keVc",
    "p_gamma_prime_keVc",
    "p_e_keVc",
    "recoil_angle_deg",
    "electron_beta",
    "phase",
  ];
  const rows = simLogs.value.map((r) => [
    r.timeS,
    r.incidentLambdaPm,
    r.scatterAngleDeg,
    r.deltaLambdaPm,
    r.lambdaPrimePm,
    r.EGammaKeV,
    r.EGammaPrimeKeV,
    r.KeKeV,
    r.pGammaKeVc,
    r.pGammaPrimeKeVc,
    r.pElectronKeVc,
    r.recoilAngleDeg,
    r.electronBeta,
    r.phase,
  ]);
  downloadCsv("compton-scattering-sim.csv", headers, rows);
}

function exportChartToCSV() {
  const p = physics.value;
  if (selectedChartMode.value === "shift") {
    const headers = ["theta_deg", "delta_lambda_pm", "lambda_prime_pm"];
    const rows = Array.from({ length: 181 }, (_, deg) => {
      const dl = LAMBDA_C_PM * (1 - Math.cos((deg * Math.PI) / 180));
      return [deg, dl.toFixed(5), (incidentLambdaPm.value + dl).toFixed(5)];
    });
    downloadCsv("compton-shift-curve.csv", headers, rows);
  } else {
    const headers = ["stage", "photon_energy_keV", "electron_Ke_keV", "total_keV"];
    downloadCsv("compton-energy-allocation.csv", headers, [
      ["before", p.EGammaKeV.toFixed(3), 0, p.EGammaKeV.toFixed(3)],
      ["after", p.EGammaPrimeKeV.toFixed(3), p.KeKeV.toFixed(3), (p.EGammaPrimeKeV + p.KeKeV).toFixed(3)],
    ]);
  }
}

// UI callbacks
function onParameterChange() {
  rebuildPackets();
  rebuildMomentumTriangleAndArcs();
  updateChart();
}

function applyAnglePreset(deg: number) {
  scatterAngleDeg.value = deg;
  onParameterChange();
  resetCycleOnly();
}

function applyWavelengthPreset(pm: number) {
  incidentLambdaPm.value = pm;
  onParameterChange();
  resetCycleOnly();
}

function togglePause() {
  isPlaying.value = !isPlaying.value;
  if (!isPlaying.value) updateChart();
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale = aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const finalZ = Math.min(controls.maxDistance * 0.9, 11.4 * aspectScale);
  camera.position.set(0.2, 1.35, finalZ);
  controls.target.set(0, 0.55, 0);
  controls.update();
}

function openHelpModal() {
  helpModalRef.value?.showModal();
}

// Sidebar resize
function clampSidebarWidth(w: number) {
  const maxDynamic = Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH);
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, maxDynamic, w));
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

watch(showTriangle, (val) => {
  if (triangleGroup) triangleGroup.visible = val;
});

watch(showAngleArcs, (val) => {
  if (angleArcsGroup) angleArcsGroup.visible = val;
});

watch(selectedChartMode, () => {
  updateChart();
});

watch(locale, () => {
  rebuildMomentumTriangleAndArcs();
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
  await loadPolyforkAssets();
  window.addEventListener("resize", handleWindowResize);
  animate();
});

onBeforeUnmount(() => {
  if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
  window.removeEventListener("resize", handleWindowResize);
  stopResize();

  for (const m of loadedModels) m.dispose();
  loadedModels.length = 0;

  if (triangleGroup) disposeGroupChildren(triangleGroup);
  if (angleArcsGroup) disposeGroupChildren(angleArcsGroup);
  if (incidentPacketGroup) disposeGroupChildren(incidentPacketGroup);
  if (scatteredPacketGroup) disposeGroupChildren(scatteredPacketGroup);

  controls?.dispose();
  chartInstance?.destroy();
  renderer?.dispose();
});
</script>

<style scoped>
/* Keep WebGL canvas crisp and avoid text selection while resizing sidebar */
canvas {
  display: block;
}
</style>
