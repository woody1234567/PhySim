<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Matter-Wave Double-Slit Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[290px] max-h-[450px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#050b16]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none cursor-grab active:cursor-grabbing"
      ></canvas>

      <!-- Loading Overlay -->
      <div
        v-if="!isClient || isLoadingAssets"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#050b16]/90 text-slate-200 backdrop-blur-xs"
      >
        <span class="loading loading-spinner loading-md text-emerald-400 mr-2"></span>
        <span class="text-xs sm:text-sm font-medium">{{ ui.loadingEnv }}</span>
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD -->
        <div
          class="rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[250px]"
        >
          <div
            class="font-bold tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
            :style="{ color: activeParticle.hex }"
          >
            <Icon name="lucide:sparkles" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudHits }}</span>
            <span class="font-bold text-emerald-300">{{ totalHits.toLocaleString() }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">λ = h / p</span>
            <span class="font-bold text-cyan-300">{{ formattedLambda }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudRegime }}</span>
            <span
              class="font-semibold"
              :class="isInterferenceActive ? 'text-emerald-300' : 'text-rose-300'"
            >
              {{ regimeLabel }}
            </span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-amber-300">
              <span>Δy = λL / d</span>
              <span>{{ formattedFringeSpacing }}</span>
            </div>
            <div class="flex justify-between gap-4 text-sky-300">
              <span>v</span>
              <span>{{ formattedSpeed }}</span>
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
              detectorOn
                ? 'btn-error border-error'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.detectorTitle"
            @click="toggleDetector"
          >
            <Icon :name="detectorOn ? 'lucide:eye' : 'lucide:eye-off'" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ detectorOn ? ui.detectorOnShort : ui.detectorOffShort }}</span>
          </button>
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
            <Icon :name="isPlaying ? 'lucide:pause' : 'lucide:play'" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ isPlaying ? ui.pause : ui.resume }}</span>
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/75 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.screenViewTitle"
            @click="setScreenView"
          >
            <Icon name="lucide:monitor" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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
        <div
          class="hidden md:flex items-center gap-1.5 rounded-xl bg-slate-900/78 text-slate-200 backdrop-blur-sm px-2.5 py-1.5 text-[11px] border border-white/10 shadow-lg"
        >
          <Icon name="lucide:move-3d" class="h-3.5 w-3.5 text-emerald-400" />
          <span>{{ ui.orbitHint }}</span>
        </div>

        <div
          class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-slate-900/80 text-slate-200 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] border border-white/10 shadow-lg self-start sm:self-end sm:ml-auto"
        >
          <span class="inline-flex items-center gap-1.5">
            <span
              class="h-2.5 w-2.5 rounded-full"
              :style="{ backgroundColor: activeParticle.hex, boxShadow: `0 0 8px ${activeParticle.hex}` }"
            ></span>
            <span>{{ ui.legendHits }}</span>
          </span>
          <span v-if="showWavefront" class="inline-flex items-center gap-1.5">
            <span class="h-2.5 w-2.5 rounded-full bg-cyan-400/70 border border-cyan-300"></span>
            <span>{{ ui.legendWavefront }}</span>
          </span>
          <span v-if="showEnvelope" class="inline-flex items-center gap-1.5">
            <span class="h-0.5 w-3.5 bg-amber-300 rounded-full"></span>
            <span>|ψ|²</span>
          </span>
          <span v-if="detectorOn" class="inline-flex items-center gap-1.5 text-rose-300 font-semibold">
            <Icon name="lucide:eye" class="h-3 w-3" />
            <span>{{ ui.legendDetector }}</span>
          </span>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog :class="['modal', { 'modal-open': showHelpModal }]">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6 bg-base-100 text-base-content">
          <div class="flex items-center justify-between gap-2 pb-3 border-b border-base-300">
            <h3 class="text-base sm:text-lg font-bold flex items-center gap-2">
              <Icon name="lucide:atom" class="h-5 w-5 text-primary" />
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

          <div class="space-y-4 py-3 overflow-y-auto max-h-[68dvh] pr-2 text-xs sm:text-sm leading-relaxed">
            <p>{{ ui.helpIntro }}</p>

            <div class="rounded-xl bg-base-200 p-3 border border-base-300 overflow-x-auto">
              <div class="text-xs font-bold uppercase tracking-wider text-primary mb-1">
                {{ ui.helpFormulaHeading }}
              </div>
              <MathLatex
                :inline="false"
                formula="\lambda = \frac{h}{p} = \frac{h}{mv} = \frac{h}{\sqrt{2meV}}, \qquad \Delta y = \frac{\lambda L}{d}"
              />
              <MathLatex
                :inline="false"
                formula="|\psi(y)|^2 \propto \cos^2\!\left(\frac{\pi d y}{\lambda L}\right)\operatorname{sinc}^2\!\left(\frac{\pi a y}{\lambda L}\right)"
              />
            </div>

            <div class="space-y-1.5">
              <div class="font-bold flex items-center gap-1.5">
                <Icon name="lucide:eye" class="h-4 w-4 text-error" />
                {{ ui.helpObserverHeading }}
              </div>
              <p class="text-base-content/80">{{ ui.helpObserverDesc }}</p>
            </div>

            <div class="space-y-1.5">
              <div class="font-bold flex items-center gap-1.5">
                <Icon name="lucide:info" class="h-4 w-4 text-info" />
                {{ ui.helpNoteHeading }}
              </div>
              <p class="text-base-content/75">{{ ui.helpNoteDesc }}</p>
            </div>

            <!-- 3D Asset Credits -->
            <div class="rounded-xl bg-base-200/70 p-3 border border-base-300 text-xs">
              <div class="font-bold flex items-center gap-1.5 mb-1">
                <Icon name="lucide:box" class="h-3.5 w-3.5 text-primary" />
                {{ ui.creditsHeading }}
              </div>
              <p class="text-base-content/75 mb-1.5">{{ ui.creditsLicense }}</p>
              <ul class="list-disc pl-5 space-y-0.5 text-base-content/80">
                <li>
                  <a href="https://polyfork.dev/asset/lab-bench-740e7b" target="_blank" rel="noopener" class="link link-primary">Lab Bench</a>
                  (lab-bench.glb)
                </li>
                <li>
                  <a href="https://polyfork.dev/asset/oscilloscope-bench-station-495b09" target="_blank" rel="noopener" class="link link-primary">Oscilloscope Bench Station</a>
                  (oscilloscope-bench-station.glb)
                </li>
                <li>
                  <a href="https://polyfork.dev/asset/gauge-and-valve-panel-f2164c" target="_blank" rel="noopener" class="link link-primary">Gauge and Valve Panel</a>
                  (gauge-and-valve-panel.glb)
                </li>
                <li>
                  <a href="https://polyfork.dev/asset/lab-floor-tile-ad0da8" target="_blank" rel="noopener" class="link link-primary">Lab Floor Tile</a>
                  (lab-floor-tile.glb)
                </li>
              </ul>
            </div>
          </div>

          <div class="modal-action mt-2 pt-2 border-t border-base-300">
            <button
              type="button"
              class="btn btn-primary btn-sm"
              @click="showHelpModal = false"
            >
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
      <!-- Sidebar Title -->
      <div class="px-3 py-2.5 bg-base-100 border-b border-base-300 flex items-center justify-between gap-2 shrink-0">
        <div class="min-w-0">
          <h1 class="text-sm font-bold leading-tight truncate flex items-center gap-1.5">
            <Icon name="lucide:waves" class="h-4 w-4 text-primary shrink-0" />
            <span class="truncate">{{ ui.pageTitle }}</span>
          </h1>
          <p class="text-[11px] text-base-content/65 truncate mt-0.5">
            {{ ui.pageSubtitle }}
          </p>
        </div>
        <span class="badge badge-accent badge-outline badge-xs font-mono shrink-0">
          {{ formattedLambdaShort }}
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

      <!-- Panels Container -->
      <div class="flex-grow lg:overflow-y-auto p-2 sm:p-3 lg:p-2 space-y-2">
        <!-- 1. Control Panel -->
        <div
          class="collapse lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'control' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Particle Type Selector -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/80 flex items-center gap-1.5">
                <Icon name="lucide:atom" class="h-3.5 w-3.5 text-primary" />
                {{ ui.particleLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="p in particles"
                  :key="p.id"
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 justify-between px-2"
                  :class="
                    particleId === p.id
                      ? 'btn-primary'
                      : 'btn-outline border-base-300 text-base-content/85'
                  "
                  @click="selectParticle(p.id)"
                >
                  <span class="truncate">{{ isZh ? p.labelZh : p.labelEn }}</span>
                  <span
                    class="h-2 w-2 rounded-full shrink-0"
                    :style="{ backgroundColor: p.hex }"
                  ></span>
                </button>
              </div>
              <p class="text-[11px] text-base-content/65 leading-snug">
                {{ particleHintText }}
              </p>
            </div>

            <!-- Accelerating Voltage V -->
            <div class="space-y-1" :class="{ 'opacity-50 pointer-events-none': particleId === 'macro' }">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold">{{ ui.voltageLabel }}</span>
                <span class="font-mono font-bold text-primary">{{ voltageV }} V</span>
              </div>
              <input
                v-model.number="voltageV"
                type="range"
                min="20"
                max="1000"
                step="10"
                class="range range-primary range-sm lg:range-xs w-full"
                @change="onOpticsParamChange"
                @input="onOpticsParamInput"
              />
              <div class="flex justify-between text-[10px] font-mono text-base-content/55">
                <span>20 V</span>
                <span>250 V</span>
                <span>500 V</span>
                <span>1000 V</span>
              </div>
            </div>

            <!-- Double-Slit Separation d -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold">{{ ui.slitLabel }}</span>
                <span class="font-mono font-bold text-secondary">{{ slitSpacingNm }} nm</span>
              </div>
              <input
                v-model.number="slitSpacingNm"
                type="range"
                min="100"
                max="600"
                step="10"
                class="range range-secondary range-sm lg:range-xs w-full"
                @change="onOpticsParamChange"
                @input="onOpticsParamInput"
              />
              <div class="flex justify-between text-[10px] font-mono text-base-content/55">
                <span>100 nm</span>
                <span>300 nm</span>
                <span>600 nm</span>
              </div>
            </div>

            <!-- Which-Way Detector Toggle -->
            <div class="rounded-xl p-2.5 border transition-colors" :class="detectorOn ? 'bg-error/10 border-error/40' : 'bg-base-200/60 border-base-300'">
              <label class="flex items-center justify-between gap-2 cursor-pointer text-xs">
                <span class="flex items-center gap-1.5 font-semibold" :class="detectorOn ? 'text-error' : ''">
                  <Icon :name="detectorOn ? 'lucide:eye' : 'lucide:eye-off'" class="h-4 w-4 shrink-0" />
                  <span>{{ ui.detectorLabel }}</span>
                </span>
                <input
                  v-model="detectorOn"
                  type="checkbox"
                  class="toggle toggle-sm toggle-error"
                  @change="onDetectorToggle"
                />
              </label>
              <p class="text-[10px] text-base-content/70 mt-1 leading-snug">
                {{ detectorOn ? ui.detectorDescOn : ui.detectorDescOff }}
              </p>
            </div>

            <!-- Visual Overlays -->
            <div class="space-y-2 pt-1 border-t border-base-200">
              <label class="flex items-center justify-between gap-2 cursor-pointer text-xs">
                <span class="flex items-center gap-1.5">
                  <Icon name="lucide:waves" class="h-3.5 w-3.5 text-cyan-500" />
                  <span>{{ ui.toggleWavefront }}</span>
                </span>
                <input v-model="showWavefront" type="checkbox" class="toggle toggle-xs toggle-info" />
              </label>
              <label class="flex items-center justify-between gap-2 cursor-pointer text-xs">
                <span class="flex items-center gap-1.5">
                  <Icon name="lucide:spline" class="h-3.5 w-3.5 text-amber-500" />
                  <span>{{ ui.toggleEnvelope }}</span>
                </span>
                <input v-model="showEnvelope" type="checkbox" class="toggle toggle-xs toggle-warning" />
              </label>
            </div>

            <!-- Emission Rate Control -->
            <div class="space-y-1.5 pt-1 border-t border-base-200">
              <div class="text-xs font-semibold text-base-content/80 flex items-center justify-between">
                <span>{{ ui.rateLabel }}</span>
                <span class="font-mono text-[10px] text-base-content/60">{{ rateTag }}</span>
              </div>
              <div class="grid grid-cols-3 gap-1">
                <button
                  v-for="mode in rateModes"
                  :key="mode.id"
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 px-1"
                  :class="emissionRate === mode.id ? 'btn-accent' : 'btn-outline border-base-300'"
                  @click="emissionRate = mode.id"
                >
                  {{ isZh ? mode.labelZh : mode.labelEn }}
                </button>
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-outline btn-info btn-sm lg:btn-xs gap-1"
                  @click="fireSingleParticle"
                >
                  <Icon name="lucide:dot" class="h-4 w-4" />
                  <span>{{ ui.fireOne }}</span>
                </button>
                <button
                  type="button"
                  class="btn btn-outline btn-success btn-sm lg:btn-xs gap-1"
                  @click="emitBurst(500)"
                >
                  <Icon name="lucide:zap" class="h-3.5 w-3.5" />
                  <span>{{ ui.burst500 }}</span>
                </button>
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                class="btn btn-primary btn-sm lg:btn-xs gap-1"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                <span>{{ ui.restart }}</span>
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs gap-1"
                :class="isPlaying ? 'btn-warning' : 'btn-success'"
                @click="togglePause"
              >
                <Icon :name="isPlaying ? 'lucide:pause' : 'lucide:play'" class="h-3.5 w-3.5" />
                <span>{{ isPlaying ? ui.pause : ui.resume }}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 2. Analysis Charts Panel -->
        <div
          class="collapse lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'chart' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:bar-chart-3" class="h-4 w-4 text-secondary" />
            {{ ui.chartPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <select
              v-model="selectedChartMode"
              class="select select-bordered select-sm lg:select-xs w-full"
            >
              <option value="distribution">{{ ui.chartOptDistribution }}</option>
              <option value="wavelength">{{ ui.chartOptWavelength }}</option>
            </select>

            <div class="h-60 sm:h-64 lg:h-52 w-full relative">
              <canvas ref="chartCanvas"></canvas>
            </div>

            <p class="text-[11px] text-base-content/65 leading-snug">
              {{ selectedChartMode === "distribution" ? ui.captionDistribution : ui.captionWavelength }}
            </p>

            <button
              type="button"
              class="btn btn-outline btn-secondary btn-sm lg:btn-xs w-full gap-1.5"
              @click="exportChartCSV"
            >
              <Icon name="lucide:download" class="h-3.5 w-3.5" />
              {{ ui.exportChartCsv }}
            </button>
          </div>
        </div>

        <!-- 3. Live Data Panel -->
        <div
          class="collapse lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'data' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.dataPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <div class="grid grid-cols-2 gap-1.5 text-xs">
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300/70">
                <div class="text-[10px] text-base-content/60">{{ ui.dataLambda }}</div>
                <div class="font-mono font-bold text-xs text-cyan-600 dark:text-cyan-400">
                  {{ formattedLambda }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300/70">
                <div class="text-[10px] text-base-content/60">{{ ui.dataFringe }}</div>
                <div class="font-mono font-bold text-xs text-amber-600 dark:text-amber-400">
                  {{ formattedFringeSpacing }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300/70">
                <div class="text-[10px] text-base-content/60">{{ ui.dataHits }}</div>
                <div class="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                  {{ totalHits.toLocaleString() }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300/70">
                <div class="text-[10px] text-base-content/60">{{ ui.dataSpeed }}</div>
                <div class="font-mono font-bold text-xs text-primary">
                  {{ formattedSpeed }}
                </div>
              </div>
            </div>

            <div class="rounded-lg bg-base-200/60 px-2.5 py-2 border border-base-300/70 text-[11px] font-mono space-y-1">
              <div class="flex justify-between">
                <span class="text-base-content/65 font-sans">{{ ui.dataMomentum }}</span>
                <span class="font-bold">{{ formattedMomentum }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/65 font-sans">{{ ui.dataMass }}</span>
                <span class="font-semibold">{{ formattedMass }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/65 font-sans">{{ ui.dataSlitRatio }}</span>
                <span class="font-bold text-violet-600 dark:text-violet-400">{{ formattedLambdaOverD }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/65 font-sans">{{ ui.dataSlitCounts }}</span>
                <span class="font-semibold">
                  {{ detectorOn ? `${upperSlitCount} / ${lowerSlitCount}` : ui.dataUnknown }}
                </span>
              </div>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full gap-1.5"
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
import {
  usePolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

type ParticleId = "electron" | "proton" | "neutron" | "macro";
type EmissionRateMode = "single" | "slow" | "fast";
type MobilePanelTab = "control" | "chart" | "data";
type ChartMode = "distribution" | "wavelength";

interface ParticleSpec {
  id: ParticleId;
  labelEn: string;
  labelZh: string;
  massKg: number;
  chargeC: number;
  hex: string;
  colorInt: number;
  isMacro?: boolean;
}

interface FlyingParticle {
  mesh: THREE.Mesh;
  progress: number; // 0 (gun) -> 0.5 (slit) -> 1.0 (screen)
  speed: number;
  slitChoice: 0 | 1; // 0 = upper (+y), 1 = lower (-y)
  targetScreenYMm: number;
  targetScreenZ: number; // slight vertical spread on phosphor screen for realistic Hitachi look
  passedSlit: boolean;
}

interface ImpactLogEntry {
  index: number;
  particle: ParticleId;
  voltage_V: number;
  lambda_pm: number;
  slit_d_nm: number;
  detector_on: boolean;
  screen_y_mm: number;
  observed_slit: string;
}

// Physical constants (SI)
const PLANCK_H = 6.62607015e-34; // J·s
const ELEM_E = 1.602176634e-19; // C
const MASS_ELECTRON = 9.1093837015e-31; // kg
const MASS_PROTON = 1.67262192369e-27; // kg
const MASS_NEUTRON = 1.67492749804e-27; // kg
const MASS_MACRO_BEAD = 1.0e-12; // 1 nanogram micro-sphere moving at 1.0 m/s
const MACRO_SPEED_MS = 1.0;

// Geometry of virtual detector (meters)
const SCREEN_DISTANCE_L = 0.5; // 50 cm
const SCREEN_HALF_SPAN_MM = 2.0; // [-2.0 mm, +2.0 mm]
const BIN_COUNT = 80;
const SINGLE_SLIT_WIDTH_RATIO = 0.24; // a = 0.24 * d

// 3D bench positions
const GUN_X = -5.8;
const ANODE_X = -3.8;
const SLIT_X = -0.6;
const SCREEN_X = 5.4;
const BEAM_Y = 2.2;
const SCREEN_WIDTH_3D = 6.8;
const SCREEN_HEIGHT_3D = 3.2;

// Layout constants
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const particles: ParticleSpec[] = [
  {
    id: "electron",
    labelEn: "Electron",
    labelZh: "電子",
    massKg: MASS_ELECTRON,
    chargeC: ELEM_E,
    hex: "#34d399",
    colorInt: 0x34d399,
  },
  {
    id: "proton",
    labelEn: "Proton",
    labelZh: "質子",
    massKg: MASS_PROTON,
    chargeC: ELEM_E,
    hex: "#38bdf8",
    colorInt: 0x38bdf8,
  },
  {
    id: "neutron",
    labelEn: "Neutron",
    labelZh: "中子",
    massKg: MASS_NEUTRON,
    chargeC: 0,
    hex: "#fbbf24",
    colorInt: 0xfbbf24,
  },
  {
    id: "macro",
    labelEn: "Micro-bead",
    labelZh: "微觀小球",
    massKg: MASS_MACRO_BEAD,
    chargeC: 0,
    hex: "#e2e8f0",
    colorInt: 0xe2e8f0,
    isMacro: true,
  },
];

const rateModes: Array<{ id: EmissionRateMode; labelEn: string; labelZh: string }> = [
  { id: "single", labelEn: "Single", labelZh: "單顆" },
  { id: "slow", labelEn: "Medium", labelZh: "中速" },
  { id: "fast", labelEn: "Fast 1000+", labelZh: "快速累積" },
];

// i18n
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "物質波與電子雙狹縫干涉",
        pageSubtitle: "德布羅意波長 λ = h/p 與波粒二象性",
        loadingEnv: "正在建立 3D 雙狹縫真空實驗室…",
        hudTitle: "物質波雙狹縫",
        hudHits: "已累積撞擊數",
        hudRegime: "分佈狀態",
        assetFallbackNotice: "部分實驗室模型使用簡化幾何替代",
        detectorTitle: "切換哪條路徑探測器",
        detectorOnShort: "已開啟偷看",
        detectorOffShort: "未觀察路徑",
        pause: "暫停",
        resume: "繼續",
        pauseTitle: "暫停發射",
        resumeTitle: "繼續發射",
        screenViewTitle: "正對螢光屏觀察條紋",
        resetCameraTitle: "重設 3D 攝影機",
        helpTitle: "物理解說與授權資訊",
        dragResizeTitle: "拖曳調整側邊欄寬度",
        orbitHint: "拖曳旋轉視角 · 滾輪縮放 · 點右上螢幕圖示直視螢光屏",
        legendHits: "粒子撞擊亮點",
        legendWavefront: "機率波前",
        legendDetector: "路徑探測中（干涉消失）",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "參數控制面板",
        chartPanel: "統計分析圖表（即時）",
        dataPanel: "即時物理數據",
        particleLabel: "發射粒子種類",
        voltageLabel: "加速電壓 V（等價動能 eV）",
        slitLabel: "雙狹縫間距 d",
        detectorLabel: "放置探測器偷看走哪一縫",
        detectorDescOn: "已取得路徑資訊：波函數塌縮，干涉條紋破壞並退回兩道單狹縫分佈！",
        detectorDescOff: "未觀測路徑：單顆粒子以機率波同時通過雙狹縫並產生自我干涉。",
        toggleWavefront: "顯示半透明機率波前",
        toggleEnvelope: "在螢幕繪製 |ψ|² 理論包絡線",
        rateLabel: "發射速度控制",
        fireOne: "發射 1 顆",
        burst500: "連發 +500",
        restart: "清空／重來",
        chartOptDistribution: "撞擊直方圖 vs |ψ|² 理論曲線",
        chartOptWavelength: "德布羅意波長 λ(V) 變化曲線",
        exportChartCsv: "匯出圖表數據 (CSV)",
        exportLogsCsv: "匯出撞擊紀錄 (CSV)",
        dataLambda: "德布羅意波長 λ",
        dataFringe: "干涉條紋間距 Δy",
        dataHits: "累積撞擊粒子數",
        dataSpeed: "粒子速率 v",
        dataMomentum: "粒子動量 p",
        dataMass: "靜止質量 m",
        dataSlitRatio: "λ / d 比值",
        dataSlitCounts: "通過（上 / 下）縫",
        dataUnknown: "疊加態（未知）",
        regimeInterference: "雙狹縫干涉條紋",
        regimeCollapsed: "探測塌縮（雙單狹縫）",
        regimeClassical: "巨觀直線（無干涉）",
        regimeUltraFine: "波長極短（條紋極密）",
        particleHintElectron: "經典日立（Hitachi）實驗條件：電子在 20–1000 V 下呈現明顯干涉條紋。",
        particleHintProton: "質子質量約電子 1836 倍，同能量下波長縮短約 42.9 倍，條紋急劇變密。",
        particleHintNeutron: "中子不帶電，此處以相同等價動能 K = eV 比較，波長與質子相近。",
        particleHintMacro: "1 ng 微觀小球以 1 m/s 通過：λ ≈ 6.6×10⁻²² m，遠小於狹縫，僅見兩道古典亮帶。",
        chartDistAxisX: "螢光屏位置 y (mm)",
        chartDistAxisY: "歸一化機率密度 / 計數",
        chartHistLabel: "實驗累積直方圖",
        chartTheoryLabel: "量子理論 |ψ|²",
        chartTheoryCollapsed: "雙單狹縫疊加",
        chartTheoryClassical: "古典幾何投影",
        chartWaveAxisX: "加速電壓 V (V)",
        chartWaveAxisY: "波長 λ (pm)",
        chartWaveLabel: "λ = h / √(2m·eV)",
        chartCurrentLabel: "當前電壓",
        captionDistribution: "顆粒數越少隨機雜訊越明顯；累積數百到數千顆後會自然浮現與 |ψ|² 吻合的條紋。",
        captionWavelength: "提升加速電壓 V 會增加動量 p，使德布羅意波長 λ 依 1/√V 縮短、條紋變密。",
        helpModalTitle: "物質波與電子雙狹縫干涉（德布羅意波長）",
        helpIntro:
          "德布羅意提出所有物質都具有波動性，波長 λ = h/p。就像著名的日立單電子雙狹縫實驗一樣，即使一次只發射一顆電子，隨著數千次撞擊累積，螢光屏上仍會自然浮現明暗相間的干涉條紋。",
        helpFormulaHeading: "德布羅意波長與干涉分佈公式",
        helpObserverHeading: "「偷看」電子走哪一縫會發生什麼？",
        helpObserverDesc:
          "在雙狹縫旁開啟路徑探測器後，我們獲得了「粒子走上縫還是下縫」的資訊，相位同調性被破壞，雙狹縫干涉條紋立即消失，退回兩條各自單狹縫分佈的非相干疊加。",
        helpNoteHeading: "教學視覺化說明",
        helpNoteDesc:
          "為了讓學習者清楚分辨「雙單狹縫分佈」與「古典兩道亮帶」，本模擬在開啟探測器與微觀小球模式下將兩道單狹縫投影中心略微拉開顯示；在真實遠場（d ≪ λL/a）下，兩道單狹縫繞射波包幾乎完全重疊並抹平干涉條紋。",
        creditsHeading: "3D 模型授權資訊 (CC BY 4.0)",
        creditsLicense:
          "本場景重用來自 Polyfork (polyfork.dev / lucas-martinic/polyfork-catalog) 的免費低面數靜態模型，依 CC BY 4.0 授權於本地託管：",
        close: "關閉",
      }
    : {
        pageTitle: "Matter Wave Double-Slit",
        pageSubtitle: "de Broglie Wavelength λ = h/p & Wave-Particle Duality",
        loadingEnv: "Initializing 3D double-slit vacuum lab…",
        hudTitle: "Matter-Wave Lab",
        hudHits: "Accumulated Hits",
        hudRegime: "Pattern Regime",
        assetFallbackNotice: "Some lab models use fallback geometry",
        detectorTitle: "Toggle which-way detector",
        detectorOnShort: "Detector ON",
        detectorOffShort: "Unobserved",
        pause: "Pause",
        resume: "Resume",
        pauseTitle: "Pause emission",
        resumeTitle: "Resume emission",
        screenViewTitle: "Face phosphor screen",
        resetCameraTitle: "Reset 3D camera",
        helpTitle: "Physics guide & credits",
        dragResizeTitle: "Drag to resize sidebar",
        orbitHint: "Drag to orbit · Scroll to zoom · Click screen icon to inspect fringes",
        legendHits: "Particle hits",
        legendWavefront: "Probability waves",
        legendDetector: "Which-way ON (no fringes)",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts (Live)",
        dataPanel: "Live Physics Data",
        particleLabel: "Particle Species",
        voltageLabel: "Accelerating Voltage V (K = eV)",
        slitLabel: "Slit Separation d",
        detectorLabel: "Which-way detector (peek slit)",
        detectorDescOn: "Path known: coherence collapses and interference vanishes into two single-slit bands!",
        detectorDescOff: "Path unobserved: each particle interferes with itself through both slits.",
        toggleWavefront: "Show translucent probability waves",
        toggleEnvelope: "Overlay |ψ|² envelope on screen",
        rateLabel: "Emission Rate",
        fireOne: "Fire 1",
        burst500: "Burst +500",
        restart: "Clear / Reset",
        chartOptDistribution: "Hit Histogram vs |ψ|² Curve",
        chartOptWavelength: "de Broglie Wavelength λ(V)",
        exportChartCsv: "Export Chart Data (CSV)",
        exportLogsCsv: "Export Impact Log (CSV)",
        dataLambda: "de Broglie λ",
        dataFringe: "Fringe Spacing Δy",
        dataHits: "Total Impacts",
        dataSpeed: "Particle Speed v",
        dataMomentum: "Momentum p",
        dataMass: "Rest Mass m",
        dataSlitRatio: "λ / d Ratio",
        dataSlitCounts: "Slit Count (Up / Low)",
        dataUnknown: "Superposition",
        regimeInterference: "Interference Fringes",
        regimeCollapsed: "Collapsed (2 Bands)",
        regimeClassical: "Classical (No Fringe)",
        regimeUltraFine: "Ultra-Fine Fringes",
        particleHintElectron: "Classic Hitachi experiment: electrons at 20–1000 V form crisp interference fringes.",
        particleHintProton: "Protons are ~1836× heavier than electrons, shrinking λ by ~42.9× and compressing fringes.",
        particleHintNeutron: "Neutrons are uncharged; shown here at matched kinetic energy K = eV for direct comparison.",
        particleHintMacro: "1 ng micro-bead at 1 m/s: λ ≈ 6.6×10⁻²² m — far too tiny to diffract, producing two classical stripes.",
        chartDistAxisX: "Screen Position y (mm)",
        chartDistAxisY: "Normalized Density / Counts",
        chartHistLabel: "Observed Hit Histogram",
        chartTheoryLabel: "Quantum Theory |ψ|²",
        chartTheoryCollapsed: "Incoherent 2-Slit Sum",
        chartTheoryClassical: "Classical Projection",
        chartWaveAxisX: "Accelerating Voltage V (V)",
        chartWaveAxisY: "Wavelength λ (pm)",
        chartWaveLabel: "λ = h / √(2m·eV)",
        chartCurrentLabel: "Current Voltage",
        captionDistribution: "Early impacts look purely random; after hundreds to thousands of hits, the |ψ|² fringe pattern emerges.",
        captionWavelength: "Raising voltage V boosts momentum p, shrinking λ ∝ 1/√V and packing interference fringes tighter.",
        helpModalTitle: "Matter Waves & Electron Double-Slit Interference",
        helpIntro:
          "de Broglie proposed that all matter exhibits wave behavior with λ = h/p. Just like the famous Hitachi single-electron experiment, particles fired one at a time strike as localized dots yet gradually build up alternating bright and dark interference fringes.",
        helpFormulaHeading: "de Broglie Wavelength & Interference Intensity",
        helpObserverHeading: "What Happens When You Peek at Which Slit?",
        helpObserverDesc:
          "Turning on the which-way detector records which slit each particle traversed, destroying phase coherence between the two paths. The interference fringes vanish and revert to an incoherent sum of two single-slit distributions.",
        helpNoteHeading: "Pedagogical Visualization Note",
        helpNoteDesc:
          "To make the transition from interference to two classical bands visually unmistakable, the detector-on and micro-bead modes slightly separate the two projected slit centers on screen. In the true far field (d ≪ λL/a), the two single-slit diffraction humps overlap almost completely and wash out the cos² fringes.",
        creditsHeading: "3D Asset Credits (CC BY 4.0)",
        creditsLicense:
          "Local low-poly static meshes reused from Polyfork (polyfork.dev / lucas-martinic/polyfork-catalog) under CC BY 4.0:",
        close: "Close",
      },
);

// Reactive state
const isClient = ref(false);
const isLoadingAssets = ref(true);
const assetFallbackUsed = ref(false);
const showHelpModal = ref(false);

const sidebarWidth = ref(350);
const activeMobileTab = ref<MobilePanelTab>("control");
const selectedChartMode = ref<ChartMode>("distribution");

const particleId = ref<ParticleId>("electron");
const voltageV = ref(120);
const slitSpacingNm = ref(200);
const detectorOn = ref(false);
const showWavefront = ref(true);
const showEnvelope = ref(true);
const emissionRate = ref<EmissionRateMode>("fast");
const isPlaying = ref(true);

const totalHits = ref(0);
const upperSlitCount = ref(0);
const lowerSlitCount = ref(0);

// Exact physics computations
const activeParticle = computed<ParticleSpec>(
  () => particles.find((p) => p.id === particleId.value) ?? particles[0]!,
);

const speedMs = computed(() => {
  const p = activeParticle.value;
  if (p.isMacro) return MACRO_SPEED_MS;
  const kineticJ = voltageV.value * ELEM_E;
  return Math.sqrt((2 * kineticJ) / p.massKg);
});

const momentumNs = computed(() => activeParticle.value.massKg * speedMs.value);
const lambdaM = computed(() => PLANCK_H / momentumNs.value);
const slitSpacingM = computed(() => slitSpacingNm.value * 1e-9);
const fringeSpacingMm = computed(
  () => (lambdaM.value * SCREEN_DISTANCE_L * 1e3) / slitSpacingM.value,
);

const isInterferenceActive = computed(
  () => !detectorOn.value && !activeParticle.value.isMacro,
);

const regimeLabel = computed(() => {
  if (activeParticle.value.isMacro) return ui.value.regimeClassical;
  if (detectorOn.value) return ui.value.regimeCollapsed;
  if (fringeSpacingMm.value < 0.03) return ui.value.regimeUltraFine;
  return ui.value.regimeInterference;
});

const rateTag = computed(() => {
  if (emissionRate.value === "single") return "manual / 1 s⁻¹";
  if (emissionRate.value === "slow") return "~18 s⁻¹";
  return "~360 s⁻¹";
});

const particleHintText = computed(() => {
  if (particleId.value === "electron") return ui.value.particleHintElectron;
  if (particleId.value === "proton") return ui.value.particleHintProton;
  if (particleId.value === "neutron") return ui.value.particleHintNeutron;
  return ui.value.particleHintMacro;
});

function formatLambdaSI(meters: number): string {
  if (meters >= 1e-9) return `${(meters * 1e9).toFixed(3)} nm`;
  if (meters >= 1e-12) return `${(meters * 1e12).toFixed(2)} pm`;
  const exp = Math.floor(Math.log10(meters));
  const mant = meters / Math.pow(10, exp);
  return `${mant.toFixed(2)}×10^${exp} m`;
}

const formattedLambda = computed(() => formatLambdaSI(lambdaM.value));
const formattedLambdaShort = computed(() => {
  const m = lambdaM.value;
  if (m >= 1e-9) return `${(m * 1e9).toFixed(2)} nm`;
  if (m >= 1e-12) return `${(m * 1e12).toFixed(1)} pm`;
  return `10⁻²² m`;
});
const formattedFringeSpacing = computed(() => {
  if (activeParticle.value.isMacro) return "— (classical)";
  const mm = fringeSpacingMm.value;
  if (mm >= 0.05) return `${mm.toFixed(3)} mm`;
  return `${(mm * 1000).toFixed(2)} µm`;
});
const formattedSpeed = computed(() => {
  const v = speedMs.value;
  if (v < 100) return `${v.toFixed(2)} m/s`;
  if (v >= 1e6) return `${(v / 1e6).toFixed(2)}×10⁶ m/s`;
  return `${(v / 1e3).toFixed(1)} km/s`;
});
const formattedMomentum = computed(() => {
  const p = momentumNs.value;
  const exp = Math.floor(Math.log10(p));
  const mant = p / Math.pow(10, exp);
  return `${mant.toFixed(2)}×10^${exp} kg·m/s`;
});
const formattedMass = computed(() => {
  const m = activeParticle.value.massKg;
  const exp = Math.floor(Math.log10(m));
  const mant = m / Math.pow(10, exp);
  return `${mant.toFixed(2)}×10^${exp} kg`;
});
const formattedLambdaOverD = computed(() => {
  const r = lambdaM.value / slitSpacingM.value;
  if (r >= 1e-4) return r.toExponential(2);
  return r.toExponential(1);
});

// Page metadata
useHead(() => ({
  title: `${ui.value.pageTitle} | PhySim`,
  meta: [{ name: "description", content: ui.value.pageSubtitle }],
}));

// DOM refs
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvas = ref<HTMLCanvasElement | null>(null);

// Three.js objects
let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let controls: OrbitControls | null = null;
let animationFrameId: number | null = null;
let lastFrameTime = 0;
let frameCounter = 0;

// Loaded Polyfork models
const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();
const loadedModels: NormalizedPolyforkModel[] = [];

// Scene components
let slitPlateUpper: THREE.Mesh | null = null;
let slitPlateCenter: THREE.Mesh | null = null;
let slitPlateLower: THREE.Mesh | null = null;
let detectorGroup: THREE.Group | null = null;
let detectorUpperRing: THREE.Mesh | null = null;
let detectorLowerRing: THREE.Mesh | null = null;
let detectorFlashUp = 0;
let detectorFlashLo = 0;
let wavefrontGroup: THREE.Group | null = null;
let wavefrontRingsA: THREE.Mesh[] = [];
let wavefrontRingsB: THREE.Mesh[] = [];
let wavePhase = 0;

// Phosphor screen canvas
let screenCanvas: HTMLCanvasElement | null = null;
let screenCtx: CanvasRenderingContext2D | null = null;
let screenTexture: THREE.CanvasTexture | null = null;
let hitsCanvas: HTMLCanvasElement | null = null;
let hitsCtx: CanvasRenderingContext2D | null = null;
let screenEnvelopeLine: THREE.Line | null = null;

// Flying particles
const activeFlying: FlyingParticle[] = [];
const sharedParticleGeo = new THREE.SphereGeometry(0.085, 10, 10);
let emitAccumulator = 0;

// Histogram & rejection-sampling CDF
let bins = new Float64Array(BIN_COUNT);
let theoryCurve = new Float64Array(BIN_COUNT);
let impactLogs: ImpactLogEntry[] = [];
const MAX_LOGS = 2500;
let chartInstance: Chart<any, any, any> | null = null;

// --- Physics Probability Density Function ---
function sincSq(u: number): number {
  if (Math.abs(u) < 1e-6) return 1;
  const s = Math.sin(u) / u;
  return s * s;
}

function evaluateIntensityAtMm(yMm: number): number {
  const p = activeParticle.value;
  const slitCenterOffsetMm = 0.55; // pedagogical visual offset for collapsed/classical bands

  if (p.isMacro) {
    const sigma = 0.14;
    const g1 = Math.exp(-0.5 * ((yMm - slitCenterOffsetMm) / sigma) ** 2);
    const g2 = Math.exp(-0.5 * ((yMm + slitCenterOffsetMm) / sigma) ** 2);
    return 0.5 * (g1 + g2);
  }

  const lam = lambdaM.value;
  const d = slitSpacingM.value;
  const a = d * SINGLE_SLIT_WIDTH_RATIO;

  if (detectorOn.value) {
    // Incoherent sum of two single-slit distributions centered symmetrically
    const effectiveA = Math.max(a, 1e-9);
    const u1 = (Math.PI * effectiveA * ((yMm - slitCenterOffsetMm) * 1e-3)) / (lam * SCREEN_DISTANCE_L);
    const u2 = (Math.PI * effectiveA * ((yMm + slitCenterOffsetMm) * 1e-3)) / (lam * SCREEN_DISTANCE_L);
    // Keep visual profile clean even for ultra-short proton/neutron wavelengths
    const env1 = Math.abs(lam / effectiveA) < 0.0005
      ? Math.exp(-0.5 * ((yMm - slitCenterOffsetMm) / 0.22) ** 2)
      : sincSq(u1);
    const env2 = Math.abs(lam / effectiveA) < 0.0005
      ? Math.exp(-0.5 * ((yMm + slitCenterOffsetMm) / 0.22) ** 2)
      : sincSq(u2);
    return 0.5 * (env1 + env2);
  }

  // Coherent double-slit interference pattern: cos^2(π d y / λL) * sinc^2(π a y / λL)
  const yM = yMm * 1e-3;
  const uDiff = (Math.PI * a * yM) / (lam * SCREEN_DISTANCE_L);
  const uInt = (Math.PI * d * yM) / (lam * SCREEN_DISTANCE_L);

  // For ultra-fine fringes (protons/neutrons at high voltage), average slightly over bin width visually
  const env = Math.abs(lam / a) < 0.0005
    ? Math.exp(-0.5 * (yMm / 0.48) ** 2)
    : sincSq(uDiff);
  return env * Math.cos(uInt) ** 2;
}

function rebuildTheoryCurve() {
  let maxVal = 1e-9;
  for (let i = 0; i < BIN_COUNT; i++) {
    const yMm = -SCREEN_HALF_SPAN_MM + ((i + 0.5) / BIN_COUNT) * (SCREEN_HALF_SPAN_MM * 2);
    const val = evaluateIntensityAtMm(yMm);
    theoryCurve[i] = val;
    if (val > maxVal) maxVal = val;
  }
  for (let i = 0; i < BIN_COUNT; i++) {
    theoryCurve[i] = theoryCurve[i]! / maxVal;
  }
  updateEnvelopeOverlayLine();
}

function sampleImpactYMm(): { yMm: number; slitChoice: 0 | 1 } {
  const slitChoice: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
  // Rejection sampling for exact fidelity to |ψ(y)|²
  for (let attempt = 0; attempt < 250; attempt++) {
    const yMm = (Math.random() * 2 - 1) * SCREEN_HALF_SPAN_MM;
    const prob = evaluateIntensityAtMm(yMm);
    if (Math.random() <= prob) {
      return { yMm, slitChoice };
    }
  }
  return { yMm: 0, slitChoice };
}

// --- Screen Canvas Rendering ---
function clearScreenCanvas() {
  if (!hitsCtx || !hitsCanvas) return;
  hitsCtx.clearRect(0, 0, hitsCanvas.width, hitsCanvas.height);
  compositeScreenTexture();
}

function stampHitOnScreen(yMm: number, zNorm: number) {
  if (!hitsCtx || !hitsCanvas) return;
  const w = hitsCanvas.width;
  const h = hitsCanvas.height;
  const px = ((yMm + SCREEN_HALF_SPAN_MM) / (SCREEN_HALF_SPAN_MM * 2)) * w;
  const py = (0.5 + zNorm * 0.36) * h;

  const col = activeParticle.value.hex;
  hitsCtx.save();
  hitsCtx.globalCompositeOperation = "lighter";
  // Soft phosphor halo
  const grad = hitsCtx.createRadialGradient(px, py, 0.4, px, py, 5.2);
  grad.addColorStop(0, "#ffffff");
  grad.addColorStop(0.3, col);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  hitsCtx.fillStyle = grad;
  hitsCtx.beginPath();
  hitsCtx.arc(px, py, 5.2, 0, Math.PI * 2);
  hitsCtx.fill();
  hitsCtx.restore();
}

function compositeScreenTexture() {
  if (!screenCtx || !screenCanvas || !hitsCanvas || !screenTexture) return;
  const w = screenCanvas.width;
  const h = screenCanvas.height;

  // Dark green-slate phosphor background
  screenCtx.fillStyle = "#06111c";
  screenCtx.fillRect(0, 0, w, h);

  // Subtle calibration grid
  screenCtx.strokeStyle = "rgba(148, 163, 184, 0.14)";
  screenCtx.lineWidth = 1;
  for (let i = 1; i < 8; i++) {
    const gx = (i / 8) * w;
    screenCtx.beginPath();
    screenCtx.moveTo(gx, 0);
    screenCtx.lineTo(gx, h);
    screenCtx.stroke();
  }
  screenCtx.beginPath();
  screenCtx.moveTo(0, h / 2);
  screenCtx.lineTo(w, h / 2);
  screenCtx.stroke();

  // Draw center tick labels
  screenCtx.fillStyle = "rgba(148, 163, 184, 0.65)";
  screenCtx.font = "600 18px ui-monospace, SFMono-Regular, Menlo, monospace";
  screenCtx.textAlign = "center";
  screenCtx.fillText("-2mm", 44, h - 14);
  screenCtx.fillText("0", w / 2, h - 14);
  screenCtx.fillText("+2mm", w - 44, h - 14);

  // Composite particle hit dots
  screenCtx.drawImage(hitsCanvas, 0, 0);
  screenTexture.needsUpdate = true;
}

function updateEnvelopeOverlayLine() {
  if (!screenEnvelopeLine) return;
  screenEnvelopeLine.visible = showEnvelope.value;
  const attr = screenEnvelopeLine.geometry.getAttribute("position") as THREE.BufferAttribute;
  const arr = attr.array as Float32Array;
  for (let i = 0; i < BIN_COUNT; i++) {
    const t = (i + 0.5) / BIN_COUNT;
    const zCoord = (t - 0.5) * SCREEN_WIDTH_3D;
    const intensity = theoryCurve[i] ?? 0;
    const yCoord = BEAM_Y - SCREEN_HEIGHT_3D * 0.44 + intensity * SCREEN_HEIGHT_3D * 0.85;
    arr[i * 3] = SCREEN_X - 0.14;
    arr[i * 3 + 1] = yCoord;
    arr[i * 3 + 2] = zCoord;
  }
  attr.needsUpdate = true;
  screenEnvelopeLine.geometry.setDrawRange(0, BIN_COUNT);
}

// --- Three.js Setup ---
function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050b16);
  scene.fog = new THREE.FogExp2(0x050b16, 0.022);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 5;
  controls.maxDistance = 30;
  controls.maxPolarAngle = Math.PI * 0.49;

  // Lighting
  const hemi = new THREE.HemisphereLight(0xbce3ff, 0x0f172a, 0.85);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
  keyLight.position.set(6, 12, 9);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
  fillLight.position.set(-8, 4, -8);
  scene.add(fillLight);

  // Vacuum Chamber Optical Rail Base
  const floorGrid = new THREE.GridHelper(32, 32, 0x1e3a5f, 0x0f223d);
  floorGrid.position.y = 0;
  scene.add(floorGrid);

  const railMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.72,
    roughness: 0.32,
  });
  const opticalRail = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.32, 2.2), railMat);
  opticalRail.position.set(-0.2, 0.84, 0);
  opticalRail.castShadow = true;
  opticalRail.receiveShadow = true;
  scene.add(opticalRail);

  // 2. Optical rail legs grounded to floor y = 0
  const legLeft = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.84, 1.6), railMat);
  legLeft.position.set(-5.8, 0.42, 0);
  const legRight = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.84, 1.6), railMat);
  legRight.position.set(5.4, 0.42, 0);
  scene.add(legLeft, legRight);

  // 1. Electron / Particle Gun Assembly
  const gunGroup = new THREE.Group();
  gunGroup.position.set(GUN_X, BEAM_Y, 0);
  const gunHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.56, 1.65, 20),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.25 }),
  );
  gunHousing.rotation.z = Math.PI / 2;
  const gunNozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.36, 0.55, 16),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.2 }),
  );
  gunNozzle.rotation.z = Math.PI / 2;
  gunNozzle.position.x = 1.0;
  const gunGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0x34d399 }),
  );
  gunGlow.position.x = 1.24;
  const gunStand = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.2, 0.7), railMat);
  gunStand.position.set(0, -0.78, 0);
  gunGroup.add(gunHousing, gunNozzle, gunGlow, gunStand);
  scene.add(gunGroup);

  // 2. Accelerating Anode Plates
  const anodeMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.75,
    roughness: 0.28,
    emissive: 0x78350f,
    emissiveIntensity: 0.25,
  });
  for (const dx of [-0.28, 0.28]) {
    const plate = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 12, 28), anodeMat);
    plate.rotation.y = Math.PI / 2;
    plate.position.set(ANODE_X + dx, BEAM_Y, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 0.3), railMat);
    leg.position.set(ANODE_X + dx, BEAM_Y - 0.9, 0);
    scene.add(plate, leg);
  }

  // 3. Double-Slit Barrier (3 movable titanium bars along Z)
  const barrierMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.65,
    roughness: 0.38,
    emissive: 0x0f172a,
    emissiveIntensity: 0.1,
  });
  slitPlateUpper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 1.8), barrierMat);
  slitPlateCenter = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 0.5), barrierMat);
  slitPlateLower = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 1.8), barrierMat);
  scene.add(slitPlateUpper, slitPlateCenter, slitPlateLower);
  updateSlitBarrierGeometry();

  // 4. Which-Way Detector Rings (positioned right after the slits)
  detectorGroup = new THREE.Group();
  detectorGroup.position.set(SLIT_X + 0.42, BEAM_Y, 0);
  const ringGeo = new THREE.TorusGeometry(0.28, 0.045, 10, 24);
  detectorUpperRing = new THREE.Mesh(
    ringGeo,
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.7,
    }),
  );
  detectorUpperRing.rotation.y = Math.PI / 2;
  detectorLowerRing = new THREE.Mesh(
    ringGeo,
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.7,
    }),
  );
  detectorLowerRing.rotation.y = Math.PI / 2;
  detectorGroup.add(detectorUpperRing, detectorLowerRing);
  detectorGroup.visible = detectorOn.value;
  scene.add(detectorGroup);

  // 5. Dual-Source Probability Wavefront Rings
  wavefrontGroup = new THREE.Group();
  const wfMatA = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const wfMatB = wfMatA.clone();
  for (let i = 0; i < 7; i++) {
    const ringA = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 48, 1, -Math.PI * 0.48, Math.PI * 0.96), wfMatA.clone());
    ringA.rotation.x = -Math.PI / 2;
    wavefrontRingsA.push(ringA);
    wavefrontGroup.add(ringA);

    const ringB = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 48, 1, -Math.PI * 0.48, Math.PI * 0.96), wfMatB.clone());
    ringB.rotation.x = -Math.PI / 2;
    wavefrontRingsB.push(ringB);
    wavefrontGroup.add(ringB);
  }
  scene.add(wavefrontGroup);

  // 6. Fluorescent Phosphor Screen
  screenCanvas = document.createElement("canvas");
  screenCanvas.width = 640;
  screenCanvas.height = 300;
  screenCtx = screenCanvas.getContext("2d")!;
  hitsCanvas = document.createElement("canvas");
  hitsCanvas.width = 640;
  hitsCanvas.height = 300;
  hitsCtx = hitsCanvas.getContext("2d")!;

  screenTexture = new THREE.CanvasTexture(screenCanvas);
  screenTexture.colorSpace = THREE.SRGBColorSpace;

  const screenFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, SCREEN_HEIGHT_3D + 0.36, SCREEN_WIDTH_3D + 0.36),
    railMat,
  );
  screenFrame.position.set(SCREEN_X + 0.08, BEAM_Y, 0);
  screenFrame.castShadow = true;

  const screenSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(SCREEN_WIDTH_3D, SCREEN_HEIGHT_3D),
    new THREE.MeshBasicMaterial({ map: screenTexture, side: THREE.DoubleSide }),
  );
  screenSurface.rotation.y = -Math.PI / 2;
  screenSurface.position.set(SCREEN_X - 0.05, BEAM_Y, 0);

  const screenStand = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.95, 1.2), railMat);
  screenStand.position.set(SCREEN_X + 0.08, 0.85, 0);
  scene.add(screenFrame, screenSurface, screenStand);

  // Theory |ψ|² overlay line right in front of screen
  const envGeo = new THREE.BufferGeometry();
  envGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(BIN_COUNT * 3), 3));
  screenEnvelopeLine = new THREE.Line(
    envGeo,
    new THREE.LineBasicMaterial({ color: 0xfcd34d, transparent: true, opacity: 0.95 }),
  );
  scene.add(screenEnvelopeLine);

  compositeScreenTexture();
  resetCameraView();
}

function updateSlitBarrierGeometry() {
  if (!slitPlateUpper || !slitPlateCenter || !slitPlateLower) return;
  const visualHalfD = 0.25 + ((slitSpacingNm.value - 100) / 500) * 0.65; // 0.25 to 0.90 units
  const slitGap = 0.22;
  const centerWidth = Math.max(0.22, visualHalfD * 2 - slitGap);
  const outerWidth = 2.0;

  slitPlateCenter.scale.z = centerWidth / 0.5;
  slitPlateCenter.position.set(SLIT_X, BEAM_Y, 0);

  slitPlateUpper.position.set(SLIT_X, BEAM_Y, visualHalfD + slitGap / 2 + outerWidth / 2 - 0.1);
  slitPlateLower.position.set(SLIT_X, BEAM_Y, -(visualHalfD + slitGap / 2 + outerWidth / 2 - 0.1));

  if (detectorUpperRing && detectorLowerRing) {
    detectorUpperRing.position.z = visualHalfD;
    detectorLowerRing.position.z = -visualHalfD;
  }
}

async function loadPolyforkAssets() {
  isLoadingAssets.value = true;
  assetFallbackUsed.value = false;

  const targets = [
    { url: "/models/polyfork/lab-bench.glb", targetHeight: 0.9 },
    { url: "/models/polyfork/oscilloscope-bench-station.glb", targetHeight: 1.05 },
    { url: "/models/polyfork/gauge-and-valve-panel.glb", targetHeight: 1.9 },
    { url: "/models/polyfork/lab-floor-tile.glb", targetLength: 18 },
  ];

  const results = await Promise.allSettled(
    targets.map((t) =>
      loadPolyforkModel(t.url, {
        targetLength: t.targetLength,
        targetHeight: t.targetHeight,
        alignBottomToZero: true,
        castShadow: true,
        receiveShadow: true,
      }),
    ),
  );

  const resolved: NormalizedPolyforkModel[] = [];
  const fbSpecs: Array<[number, number, number, number]> = [
    [14.2, 0.72, 3.0, 0x334155],
    [1.6, 1.4, 0.9, 0x475569],
    [1.2, 1.7, 0.5, 0x64748b],
    [18, 0.08, 12, 0x1e293b],
  ];

  results.forEach((res, idx) => {
    if (res.status === "fulfilled") {
      resolved.push(res.value);
      loadedModels.push(res.value);
    } else {
      assetFallbackUsed.value = true;
      const s = fbSpecs[idx]!;
      const fb = createFallbackModel(s[0], s[1], s[2], s[3]);
      resolved.push(fb);
      loadedModels.push(fb);
    }
  });

  if (scene) {
    if (resolved[0]) {
      const bench = resolved[0].object;
      bench.position.set(-4.2, 0, -3.2);
      scene.add(bench);
    }
    if (resolved[1]) {
      const scope = resolved[1].object;
      const benchTopY = resolved[0]?.size.y ?? 0.9;
      scope.position.set(-4.2, benchTopY, -3.2);
      scope.rotation.y = Math.PI * 0.1;
      scene.add(scope);
    }
    if (resolved[2]) {
      const panel = resolved[2].object;
      panel.position.set(2.4, 0, -4.6);
      scene.add(panel);
    }
    if (resolved[3]) {
      const tile = resolved[3].object;
      tile.position.set(0, -0.05, 0);
      tile.scale.set(1.2, 1, 1.0);
      scene.add(tile);
    }
  }

  isLoadingAssets.value = false;
}

function initPhysics() {
  rebuildTheoryCurve();
  updateSlitBarrierGeometry();
}

function clearLogs() {
  bins.fill(0);
  totalHits.value = 0;
  upperSlitCount.value = 0;
  lowerSlitCount.value = 0;
  impactLogs = [];
  clearScreenCanvas();
}

function resetSimulation() {
  // Remove active flying meshes
  for (const fp of activeFlying) {
    scene?.remove(fp.mesh);
    (fp.mesh.material as THREE.Material).dispose();
  }
  activeFlying.length = 0;

  clearLogs();
  rebuildTheoryCurve();
  updateSlitBarrierGeometry();
  updateChart();
}

function selectParticle(id: ParticleId) {
  if (particleId.value === id) return;
  particleId.value = id;
  resetSimulation();
}

function onOpticsParamInput() {
  updateSlitBarrierGeometry();
  rebuildTheoryCurve();
  updateChart();
}

function onOpticsParamChange() {
  resetSimulation();
}

function onDetectorToggle() {
  if (detectorGroup) detectorGroup.visible = detectorOn.value;
  resetSimulation();
}

function toggleDetector() {
  detectorOn.value = !detectorOn.value;
  onDetectorToggle();
}

function togglePause() {
  isPlaying.value = !isPlaying.value;
  if (!isPlaying.value) updateChart();
}

function recordImpact(yMm: number, slitChoice: 0 | 1, zNorm: number) {
  const binIdx = Math.max(
    0,
    Math.min(
      BIN_COUNT - 1,
      Math.floor(((yMm + SCREEN_HALF_SPAN_MM) / (SCREEN_HALF_SPAN_MM * 2)) * BIN_COUNT),
    ),
  );
  bins[binIdx] = (bins[binIdx] ?? 0) + 1;
  totalHits.value++;
  if (detectorOn.value) {
    if (slitChoice === 0) upperSlitCount.value++;
    else lowerSlitCount.value++;
  }
  stampHitOnScreen(yMm, zNorm);

  if (impactLogs.length < MAX_LOGS) {
    impactLogs.push({
      index: totalHits.value,
      particle: particleId.value,
      voltage_V: activeParticle.value.isMacro ? 0 : voltageV.value,
      lambda_pm: Number((lambdaM.value * 1e12).toFixed(6)),
      slit_d_nm: slitSpacingNm.value,
      detector_on: detectorOn.value,
      screen_y_mm: Number(yMm.toFixed(4)),
      observed_slit: detectorOn.value ? (slitChoice === 0 ? "upper" : "lower") : "unknown",
    });
  }
}

function spawnFlyingParticle() {
  if (!scene) return;
  const { yMm, slitChoice } = sampleImpactYMm();
  const zNorm = (Math.random() - 0.5) * 1.9;
  const mat = new THREE.MeshBasicMaterial({ color: activeParticle.value.colorInt });
  const mesh = new THREE.Mesh(sharedParticleGeo, mat);
  mesh.position.set(GUN_X + 1.2, BEAM_Y, 0);
  scene.add(mesh);
  activeFlying.push({
    mesh,
    progress: 0,
    speed: emissionRate.value === "fast" ? 1.55 : emissionRate.value === "slow" ? 0.95 : 0.65,
    slitChoice,
    targetScreenYMm: yMm,
    targetScreenZ: zNorm,
    passedSlit: false,
  });
}

function fireSingleParticle() {
  spawnFlyingParticle();
}

function emitBurst(count: number) {
  for (let i = 0; i < count; i++) {
    const { yMm, slitChoice } = sampleImpactYMm();
    const zNorm = (Math.random() - 0.5) * 1.9;
    recordImpact(yMm, slitChoice, zNorm);
  }
  compositeScreenTexture();
  updateChart();
}

function stepSimulation(dt: number) {
  const visualHalfD = 0.25 + ((slitSpacingNm.value - 100) / 500) * 0.65;

  // Emit particles according to selected rate
  if (isPlaying.value) {
    if (emissionRate.value === "slow") {
      emitAccumulator += dt * 10;
      while (emitAccumulator >= 1 && activeFlying.length < 40) {
        emitAccumulator -= 1;
        spawnFlyingParticle();
      }
    } else if (emissionRate.value === "fast") {
      // Visually fly a stream of particles + rapidly accumulate real hits
      emitAccumulator += dt * 22;
      while (emitAccumulator >= 1 && activeFlying.length < 45) {
        emitAccumulator -= 1;
        spawnFlyingParticle();
      }
      const instantHits = Math.max(1, Math.round(dt * 320));
      for (let i = 0; i < instantHits; i++) {
        const { yMm, slitChoice } = sampleImpactYMm();
        recordImpact(yMm, slitChoice, (Math.random() - 0.5) * 1.9);
      }
      compositeScreenTexture();
    }
  }

  // Advance flying particles
  let landedAny = false;
  for (let i = activeFlying.length - 1; i >= 0; i--) {
    const fp = activeFlying[i]!;
    if (isPlaying.value) {
      fp.progress += dt * fp.speed;
    }

    const slitZ = fp.slitChoice === 0 ? visualHalfD : -visualHalfD;
    const screenZ = (fp.targetScreenYMm / SCREEN_HALF_SPAN_MM) * (SCREEN_WIDTH_3D * 0.48);
    const screenY = BEAM_Y - fp.targetScreenZ * (SCREEN_HEIGHT_3D * 0.36);

    if (fp.progress < 0.45) {
      const t = fp.progress / 0.45;
      fp.mesh.position.set(
        GUN_X + 1.2 + t * (SLIT_X - (GUN_X + 1.2)),
        BEAM_Y,
        isInterferenceActive.value ? Math.sin(t * Math.PI) * (fp.slitChoice === 0 ? 0.14 : -0.14) : t * slitZ,
      );
    } else {
      if (!fp.passedSlit) {
        fp.passedSlit = true;
        if (detectorOn.value) {
          if (fp.slitChoice === 0) detectorFlashUp = 1;
          else detectorFlashLo = 1;
        }
      }
      const t = Math.min(1, (fp.progress - 0.45) / 0.55);
      fp.mesh.position.set(
        SLIT_X + t * (SCREEN_X - 0.08 - SLIT_X),
        BEAM_Y + t * (screenY - BEAM_Y),
        slitZ + t * (screenZ - slitZ),
      );
    }

    if (fp.progress >= 1) {
      recordImpact(fp.targetScreenYMm, fp.slitChoice, fp.targetScreenZ);
      landedAny = true;
      scene?.remove(fp.mesh);
      (fp.mesh.material as THREE.Material).dispose();
      activeFlying.splice(i, 1);
    }
  }
  if (landedAny) {
    compositeScreenTexture();
  }

  // Detector ring flash animation
  detectorFlashUp = Math.max(0, detectorFlashUp - dt * 5);
  detectorFlashLo = Math.max(0, detectorFlashLo - dt * 5);
  if (detectorUpperRing && detectorLowerRing) {
    (detectorUpperRing.material as THREE.MeshStandardMaterial).emissiveIntensity =
      0.45 + detectorFlashUp * 2.2;
    (detectorLowerRing.material as THREE.MeshStandardMaterial).emissiveIntensity =
      0.45 + detectorFlashLo * 2.2;
  }

  // Probability wavefront ripples emanating from the two slits
  if (wavefrontGroup) {
    wavefrontGroup.visible = showWavefront.value && isInterferenceActive.value;
    if (wavefrontGroup.visible) {
      if (isPlaying.value) wavePhase = (wavePhase + dt * 0.72) % 1;
      const maxR = SCREEN_X - SLIT_X - 0.25;
      for (let i = 0; i < wavefrontRingsA.length; i++) {
        const phase = (wavePhase + i / wavefrontRingsA.length) % 1;
        const r = Math.max(0.08, phase * maxR);
        const alpha = (1 - phase) * 0.34;
        const rA = wavefrontRingsA[i]!;
        const rB = wavefrontRingsB[i]!;
        rA.position.set(SLIT_X + 0.04, BEAM_Y - 0.02, visualHalfD);
        rA.scale.set(r, r, 1);
        (rA.material as THREE.MeshBasicMaterial).opacity = alpha;

        rB.position.set(SLIT_X + 0.04, BEAM_Y - 0.02, -visualHalfD);
        rB.scale.set(r, r, 1);
        (rB.material as THREE.MeshBasicMaterial).opacity = alpha;
      }
    }
  }

  if (screenEnvelopeLine) {
    screenEnvelopeLine.visible = showEnvelope.value;
  }

  frameCounter++;
  if (isPlaying.value && frameCounter % 5 === 0) {
    updateChart();
  }
}

function animate(now: number) {
  animationFrameId = requestAnimationFrame(animate);
  const dt = lastFrameTime ? Math.min(0.05, (now - lastFrameTime) / 1000) : 1 / 60;
  lastFrameTime = now;

  stepSimulation(dt);
  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const scale = aspect < 1.2 ? Math.min(2.0, 1.2 / Math.max(0.5, aspect)) : 1;
  controls.target.set(0.2, 2.0, 0);
  camera.position.set(-2.2, 7.6, Math.min(26, 13.8 * scale));
  controls.update();
}

function setScreenView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const scale = aspect < 1.2 ? Math.min(2.0, 1.2 / Math.max(0.5, aspect)) : 1;
  controls.target.set(SCREEN_X - 0.1, BEAM_Y, 0);
  camera.position.set(SCREEN_X - Math.min(18, 9.2 * scale), BEAM_Y + 0.6, 0.25);
  controls.update();
}

// --- Chart.js Setup ---
function initChart() {
  if (!chartCanvas.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  const isDist = selectedChartMode.value === "distribution";
  chartInstance = new Chart(chartCanvas.value, {
    type: isDist ? "bar" : "line",
    data: { datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: isDist ? "index" : "nearest", intersect: false },
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 12, font: { size: 11 } },
        },
      },
      scales: {
        x: {
          type: isDist ? "category" : "linear",
          title: { display: true, text: "", font: { size: 11 } },
          ticks: { maxTicksLimit: 9, font: { size: 10 } },
        },
        y: {
          min: 0,
          max: 1.15,
          title: { display: true, text: "", font: { size: 11 } },
          ticks: { font: { size: 10 } },
        },
      },
    },
  });
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;

  if (selectedChartMode.value === "distribution") {
    const labels = Array.from({ length: BIN_COUNT }, (_, i) =>
      (-SCREEN_HALF_SPAN_MM + ((i + 0.5) / BIN_COUNT) * SCREEN_HALF_SPAN_MM * 2).toFixed(2),
    );
    let maxBin = 1;
    for (let i = 0; i < BIN_COUNT; i++) {
      if ((bins[i] ?? 0) > maxBin) maxBin = bins[i]!;
    }
    const normBins = Array.from(bins, (v) => Number((v / maxBin).toFixed(4)));
    const normTheory = Array.from(theoryCurve, (v) => Number(v.toFixed(4)));

    const theoryLabel = activeParticle.value.isMacro
      ? ui.value.chartTheoryClassical
      : detectorOn.value
        ? ui.value.chartTheoryCollapsed
        : ui.value.chartTheoryLabel;

    chartInstance.data = {
      labels,
      datasets: [
        {
          type: "bar",
          label: ui.value.chartHistLabel,
          data: normBins,
          backgroundColor: `${activeParticle.value.hex}88`,
          borderColor: activeParticle.value.hex,
          borderWidth: 0.5,
          barPercentage: 1.0,
          categoryPercentage: 1.0,
        },
        {
          type: "line",
          label: theoryLabel,
          data: normTheory,
          borderColor: "#f59e0b",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.25,
        },
      ],
    };
    if (chartInstance.options.scales?.x) {
      (chartInstance.options.scales.x as any).title.text = ui.value.chartDistAxisX;
    }
    if (chartInstance.options.scales?.y) {
      chartInstance.options.scales.y.min = 0;
      chartInstance.options.scales.y.max = 1.15;
      (chartInstance.options.scales.y as any).title.text = ui.value.chartDistAxisY;
    }
  } else {
    const p = activeParticle.value;
    const pts: Array<{ x: number; y: number }> = [];
    for (let v = 20; v <= 1000; v += 20) {
      const lamPm = p.isMacro
        ? (PLANCK_H / (p.massKg * MACRO_SPEED_MS)) * 1e12
        : (PLANCK_H / Math.sqrt(2 * p.massKg * ELEM_E * v)) * 1e12;
      pts.push({ x: v, y: Number(lamPm.toPrecision(4)) });
    }
    const curLamPm = lambdaM.value * 1e12;
    const maxY = Math.max(...pts.map((pt) => pt.y), curLamPm) * 1.15;

    chartInstance.data = {
      datasets: [
        {
          label: ui.value.chartWaveLabel,
          data: pts,
          borderColor: "#06b6d4",
          backgroundColor: "rgba(6, 182, 212, 0.14)",
          borderWidth: 2,
          pointRadius: 0,
          fill: true,
        },
        {
          label: ui.value.chartCurrentLabel,
          data: [{ x: p.isMacro ? 100 : voltageV.value, y: Number(curLamPm.toPrecision(4)) }],
          borderColor: "#f59e0b",
          backgroundColor: "#f59e0b",
          pointRadius: 6,
          showLine: false,
        },
      ],
    };
    if (chartInstance.options.scales?.x) {
      chartInstance.options.scales.x.min = 0;
      chartInstance.options.scales.x.max = 1020;
      (chartInstance.options.scales.x as any).title.text = ui.value.chartWaveAxisX;
    }
    if (chartInstance.options.scales?.y) {
      chartInstance.options.scales.y.min = 0;
      chartInstance.options.scales.y.max = maxY > 0 ? maxY : 1;
      (chartInstance.options.scales.y as any).title.text = ui.value.chartWaveAxisY;
    }
  }

  chartInstance.update("none");
}

function downloadCSV(filename: string, headers: string[], rows: Array<Array<string | number | boolean>>) {
  const csv = [
    headers.join(","),
    ...rows.map((r) => r.map((v) => `${v}`).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportChartCSV() {
  if (selectedChartMode.value === "distribution") {
    const rows: Array<Array<number>> = [];
    for (let i = 0; i < BIN_COUNT; i++) {
      const yMm = -SCREEN_HALF_SPAN_MM + ((i + 0.5) / BIN_COUNT) * SCREEN_HALF_SPAN_MM * 2;
      rows.push([Number(yMm.toFixed(4)), bins[i] ?? 0, Number((theoryCurve[i] ?? 0).toFixed(5))]);
    }
    downloadCSV(
      "matter-wave-double-slit-distribution.csv",
      ["screen_y_mm", "hit_count", "normalized_psi_squared"],
      rows,
    );
  } else {
    const p = activeParticle.value;
    const rows: Array<Array<number>> = [];
    for (let v = 20; v <= 1000; v += 20) {
      const lamPm = p.isMacro
        ? (PLANCK_H / (p.massKg * MACRO_SPEED_MS)) * 1e12
        : (PLANCK_H / Math.sqrt(2 * p.massKg * ELEM_E * v)) * 1e12;
      rows.push([v, Number(lamPm.toPrecision(5))]);
    }
    downloadCSV("matter-wave-wavelength-vs-voltage.csv", ["voltage_V", "de_broglie_lambda_pm"], rows);
  }
}

function exportLogsToCSV() {
  downloadCSV(
    "matter-wave-impact-log.csv",
    ["hit_index", "particle", "voltage_V", "lambda_pm", "slit_d_nm", "detector_on", "screen_y_mm", "observed_slit"],
    impactLogs.map((r) => [
      r.index,
      r.particle,
      r.voltage_V,
      r.lambda_pm,
      r.slit_d_nm,
      r.detector_on,
      r.screen_y_mm,
      r.observed_slit,
    ]),
  );
}

// --- Sidebar Resizing ---
let isResizing = false;

function clampSidebarWidth(target: number) {
  const maxDynamic = Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH);
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, maxDynamic, target));
}

function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing = true;
  window.addEventListener("mousemove", onResize);
  window.addEventListener("mouseup", stopResize);
}

function onResize(e: MouseEvent) {
  if (!isResizing || window.innerWidth < DESKTOP_BREAKPOINT) {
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
  if (chartInstance) chartInstance.resize();
}

// Watchers
watch(selectedChartMode, () => initChart());
watch(locale, () => updateChart());
watch(showEnvelope, () => updateEnvelopeOverlayLine());
watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

// Lifecycle
onMounted(async () => {
  isClient.value = true;
  await nextTick();
  initThree();
  initPhysics();
  initChart();
  handleWindowResize();
  window.addEventListener("resize", handleWindowResize);
  lastFrameTime = performance.now();
  animationFrameId = requestAnimationFrame(animate);
  await loadPolyforkAssets();
});

onBeforeUnmount(() => {
  stopResize();
  window.removeEventListener("resize", handleWindowResize);
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  for (const model of loadedModels) {
    model.dispose();
  }
  loadedModels.length = 0;
  sharedParticleGeo.dispose();
  screenTexture?.dispose();
  controls?.dispose();
  controls = null;

  if (scene) {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && "map" in m && m.map) (m.map as THREE.Texture).dispose();
          m?.dispose();
        }
      }
    });
  }
  renderer?.dispose();
  renderer = null;
  scene = null;
  camera = null;
});
</script>

<style scoped>
canvas {
  user-select: none;
  -webkit-user-select: none;
}
</style>
