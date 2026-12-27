<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Special Relativity Light Clock Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[290px] max-h-[450px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#050b18]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none cursor-grab active:cursor-grabbing"
      ></canvas>

      <!-- Client Loading Placeholder -->
      <div
        v-if="!isClient || isLoadingAssets"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#050b18]/90 text-slate-200 backdrop-blur-xs"
      >
        <span class="loading loading-spinner loading-md text-sky-400 mr-2"></span>
        <span class="text-xs sm:text-sm font-medium">{{ ui.loadingEnv }}</span>
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[248px]"
        >
          <div
            class="font-bold text-sky-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon
              name="lucide:rocket"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudFrame }}</span>
            <span
              class="font-bold"
              :class="observerFrame === 'earth' ? 'text-sky-300' : 'text-amber-300'"
            >
              {{ observerFrame === "earth" ? ui.frameEarthShort : ui.frameShipShort }}
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">v / c · γ</span>
            <span class="font-bold text-cyan-300">
              {{ displayBetaText }} · {{ gammaText }}
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudTimeRatio }}</span>
            <span class="font-semibold text-emerald-300">
              {{ observerTime.toFixed(2) }} s / {{ movingProperTime.toFixed(2) }} s
            </span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-amber-300">
              <span>L / L₀ = 1/γ</span>
              <span>{{ (lengthFactor * 100).toFixed(1) }}% ({{ (100 * lengthFactor).toFixed(1) }} m)</span>
            </div>
            <div class="flex justify-between gap-4 text-violet-300">
              <span>θ (sin θ = v/c)</span>
              <span>{{ pathAngleDeg.toFixed(1) }}°</span>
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

        <!-- Top Right Quick Action Pills -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[38%] sm:max-w-none"
        >
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              isRunning
                ? 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
                : 'btn-warning border-warning'
            "
            :title="isRunning ? ui.pauseTitle : ui.resumeTitle"
            @click="togglePause"
          >
            <Icon
              :name="isRunning ? 'lucide:pause' : 'lucide:play'"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
            <span class="hidden sm:inline">{{
              isRunning ? ui.pause : ui.resume
            }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showTriangle
                ? 'btn-secondary border-secondary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleTriangle"
            @click="showTriangle = !showTriangle"
          >
            <Icon name="lucide:triangle-right" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.triangleShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/75 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.frontViewTitle"
            @click="setFrontView"
          >
            <Icon name="lucide:scan" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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
          <Icon name="lucide:move-3d" class="h-3.5 w-3.5 text-sky-400" />
          <span>{{ ui.orbitHint }}</span>
        </div>

        <!-- Compact Legend -->
        <div
          class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-slate-900/80 text-slate-200 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] border border-white/10 shadow-lg self-start sm:self-end sm:ml-auto"
        >
          <span class="inline-flex items-center gap-1.5">
            <span class="h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]"></span>
            <span>{{ ui.legendStationaryPhoton }}</span>
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]"></span>
            <span>{{ ui.legendMovingPhoton }}</span>
          </span>
          <span v-if="showTriangle" class="inline-flex items-center gap-1.5">
            <span class="h-0.5 w-3.5 bg-fuchsia-400 rounded-full"></span>
            <span>cΔt</span>
          </span>
          <span v-if="showTriangle" class="inline-flex items-center gap-1.5">
            <span class="h-0.5 w-3.5 bg-emerald-400 rounded-full"></span>
            <span>vΔt</span>
          </span>
          <span v-if="showLengthContraction && beta > 0.01" class="inline-flex items-center gap-1.5">
            <span class="h-2.5 w-3.5 border border-dashed border-slate-300/80 rounded-xs"></span>
            <span>L₀</span>
          </span>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog :class="['modal', { 'modal-open': showHelpModal }]">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6 bg-base-100 text-base-content">
          <div class="flex items-center justify-between gap-2 pb-3 border-b border-base-300">
            <h3 class="text-base sm:text-lg font-bold flex items-center gap-2">
              <Icon name="lucide:sparkles" class="h-5 w-5 text-primary" />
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
                formula="\gamma = \frac{1}{\sqrt{1 - v^2/c^2}}, \qquad \Delta t = \gamma \Delta t_0, \qquad L = \frac{L_0}{\gamma}"
              />
              <MathLatex
                :inline="false"
                formula="\left(\frac{c\Delta t}{2}\right)^2 = \left(\frac{v\Delta t}{2}\right)^2 + \left(\frac{c\Delta t_0}{2}\right)^2 \implies \Delta t = \frac{\Delta t_0}{\sqrt{1 - v^2/c^2}}"
              />
            </div>

            <div class="space-y-1.5">
              <div class="font-bold flex items-center gap-1.5">
                <Icon name="lucide:compass" class="h-4 w-4 text-secondary" />
                {{ ui.helpRelativityHeading }}
              </div>
              <p class="text-base-content/80">{{ ui.helpRelativityDesc }}</p>
            </div>

            <div class="space-y-1.5">
              <div class="font-bold flex items-center gap-1.5">
                <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-accent" />
                {{ ui.helpControlsHeading }}
              </div>
              <ul class="list-disc pl-5 space-y-1 text-base-content/80">
                <li v-for="(item, idx) in ui.helpControlsList" :key="idx">
                  {{ item }}
                </li>
              </ul>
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
                  <a href="https://polyfork.dev/asset/comm-satellite-fdc2cd" target="_blank" rel="noopener" class="link link-primary">Comm Satellite</a>
                  (comm-satellite.glb)
                </li>
                <li>
                  <a href="https://polyfork.dev/asset/nav-beacon-1211c9" target="_blank" rel="noopener" class="link link-primary">Nav Beacon</a>
                  (nav-beacon.glb)
                </li>
                <li>
                  <a href="https://polyfork.dev/asset/celestial-beacon-1cea46" target="_blank" rel="noopener" class="link link-primary">Celestial Beacon</a>
                  (celestial-beacon.glb)
                </li>
                <li>
                  <a href="https://polyfork.dev/asset/small-asteroid-7fc86a" target="_blank" rel="noopener" class="link link-primary">Small Asteroid</a>
                  (small-asteroid.glb)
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
            <Icon name="lucide:timer" class="h-4 w-4 text-primary shrink-0" />
            <span class="truncate">{{ ui.pageTitle }}</span>
          </h1>
          <p class="text-[11px] text-base-content/65 truncate mt-0.5">
            {{ ui.pageSubtitle }}
          </p>
        </div>
        <span class="badge badge-primary badge-outline badge-xs font-mono shrink-0">
          γ = {{ gammaShort }}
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
            <!-- Observer Reference Frame Switch -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/80 flex items-center gap-1.5">
                <Icon name="lucide:eye" class="h-3.5 w-3.5 text-primary" />
                {{ ui.frameLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs gap-1"
                  :class="
                    observerFrame === 'earth'
                      ? 'btn-primary'
                      : 'btn-outline border-base-300 text-base-content/80'
                  "
                  @click="setObserverFrame('earth')"
                >
                  <Icon name="lucide:globe" class="h-3.5 w-3.5" />
                  <span>{{ ui.frameEarthBtn }}</span>
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs gap-1"
                  :class="
                    observerFrame === 'ship'
                      ? 'btn-warning'
                      : 'btn-outline border-base-300 text-base-content/80'
                  "
                  @click="setObserverFrame('ship')"
                >
                  <Icon name="lucide:rocket" class="h-3.5 w-3.5" />
                  <span>{{ ui.frameShipBtn }}</span>
                </button>
              </div>
              <p class="text-[11px] text-base-content/65 leading-snug">
                {{ observerFrame === "earth" ? ui.frameEarthNote : ui.frameShipNote }}
              </p>
            </div>

            <!-- Velocity Slider v/c -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold">{{ ui.velocityLabel }}</span>
                <span class="font-mono font-bold text-primary">
                  {{ displayBetaText }}
                </span>
              </div>
              <input
                v-model.number="betaSlider"
                type="range"
                min="0"
                max="0.99"
                step="0.002"
                class="range range-primary range-sm lg:range-xs w-full"
                @input="onVelocityInput"
              />
              <div class="flex justify-between text-[10px] font-mono text-base-content/55">
                <span>0.00c</span>
                <span>0.50c</span>
                <span>0.866c</span>
                <span>0.99c</span>
              </div>
              <div
                v-if="isMacroPreset"
                class="text-[10px] rounded-lg bg-info/10 text-info px-2 py-1 border border-info/25 leading-snug"
              >
                {{ ui.macroPresetNote }}
              </div>
            </div>

            <!-- Speed Presets -->
            <div class="space-y-1">
              <div class="text-[11px] font-semibold text-base-content/75">
                {{ ui.presetsLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="preset in speedPresets"
                  :key="preset.id"
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 justify-between font-normal px-2"
                  :class="
                    activePresetId === preset.id
                      ? 'btn-secondary'
                      : 'btn-outline border-base-300'
                  "
                  @click="applyPreset(preset)"
                >
                  <span class="truncate">{{ isZh ? preset.labelZh : preset.labelEn }}</span>
                  <span class="font-mono text-[10px] opacity-80 shrink-0">{{ preset.tag }}</span>
                </button>
              </div>
            </div>

            <!-- Visual Toggles -->
            <div class="space-y-2 pt-1 border-t border-base-200">
              <label class="flex items-center justify-between gap-2 cursor-pointer text-xs">
                <span class="flex items-center gap-1.5">
                  <Icon name="lucide:minimize-2" class="h-3.5 w-3.5 text-amber-500" />
                  <span>{{ ui.toggleContraction }}</span>
                </span>
                <input
                  v-model="showLengthContraction"
                  type="checkbox"
                  class="toggle toggle-xs toggle-warning"
                />
              </label>

              <label class="flex items-center justify-between gap-2 cursor-pointer text-xs">
                <span class="flex items-center gap-1.5">
                  <Icon name="lucide:triangle-right" class="h-3.5 w-3.5 text-secondary" />
                  <span>{{ ui.toggleTriangle }}</span>
                </span>
                <input
                  v-model="showTriangle"
                  type="checkbox"
                  class="toggle toggle-xs toggle-secondary"
                />
              </label>

              <label class="flex items-center justify-between gap-2 cursor-pointer text-xs">
                <span class="flex items-center gap-1.5">
                  <Icon name="lucide:sparkles" class="h-3.5 w-3.5 text-cyan-500" />
                  <span>{{ ui.toggleTrail }}</span>
                </span>
                <input
                  v-model="showTrail"
                  type="checkbox"
                  class="toggle toggle-xs toggle-info"
                />
              </label>
            </div>

            <!-- Playback Speed -->
            <div class="space-y-1 pt-1 border-t border-base-200">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold">{{ ui.timeScaleLabel }}</span>
                <span class="font-mono font-semibold text-base-content/80">
                  {{ timeScale.toFixed(2) }}×
                </span>
              </div>
              <div class="grid grid-cols-4 gap-1">
                <button
                  v-for="spd in [0.25, 0.5, 1, 2]"
                  :key="spd"
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 font-mono"
                  :class="timeScale === spd ? 'btn-accent' : 'btn-outline border-base-300'"
                  @click="timeScale = spd"
                >
                  {{ spd }}×
                </button>
              </div>
            </div>

            <!-- Start/Restart & Pause/Resume -->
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
                :class="isRunning ? 'btn-warning' : 'btn-success'"
                @click="togglePause"
              >
                <Icon :name="isRunning ? 'lucide:pause' : 'lucide:play'" class="h-3.5 w-3.5" />
                <span>{{ isRunning ? ui.pause : ui.resume }}</span>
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
            <Icon name="lucide:line-chart" class="h-4 w-4 text-secondary" />
            {{ ui.chartPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <div class="flex items-center gap-1.5">
              <select
                v-model="selectedChartMode"
                class="select select-bordered select-sm lg:select-xs w-full"
              >
                <option value="gamma">{{ ui.chartOptGamma }}</option>
                <option value="contraction">{{ ui.chartOptContraction }}</option>
                <option value="clocks">{{ ui.chartOptClocks }}</option>
              </select>
            </div>

            <div class="h-60 sm:h-64 lg:h-52 w-full relative">
              <canvas ref="chartCanvas"></canvas>
            </div>

            <p class="text-[11px] text-base-content/65 leading-snug">
              {{ chartCaption }}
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
                <div class="text-[10px] text-base-content/60">{{ ui.dataGamma }}</div>
                <div class="font-mono font-bold text-sm text-secondary">{{ gammaShort }}</div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300/70">
                <div class="text-[10px] text-base-content/60">{{ ui.dataSpeed }}</div>
                <div class="font-mono font-bold text-xs text-primary">{{ speedKmSText }}</div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300/70">
                <div class="text-[10px] text-base-content/60">{{ ui.dataObserverTime }}</div>
                <div class="font-mono font-bold text-sm text-cyan-600 dark:text-cyan-400">
                  {{ observerTime.toFixed(2) }} s
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300/70">
                <div class="text-[10px] text-base-content/60">{{ ui.dataProperTime }}</div>
                <div class="font-mono font-bold text-sm text-amber-600 dark:text-amber-400">
                  {{ movingProperTime.toFixed(2) }} s
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300/70">
                <div class="text-[10px] text-base-content/60">{{ ui.dataDilation }}</div>
                <div class="font-mono font-bold text-xs">
                  Δt = {{ gammaShort }} s
                </div>
                <div class="text-[9px] text-base-content/50">(Δt₀ = 1.00 s)</div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300/70">
                <div class="text-[10px] text-base-content/60">{{ ui.dataContraction }}</div>
                <div class="font-mono font-bold text-xs">
                  L = {{ (100 * lengthFactor).toFixed(1) }} m
                </div>
                <div class="text-[9px] text-base-content/50">(L₀ = 100.0 m)</div>
              </div>
            </div>

            <div class="rounded-lg bg-base-200/60 px-2.5 py-2 border border-base-300/70 text-[11px] font-mono space-y-1">
              <div class="flex justify-between">
                <span class="text-base-content/65 font-sans">{{ ui.dataStationaryTicks }}</span>
                <span class="font-bold text-cyan-600 dark:text-cyan-400">{{ stationaryTicks }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/65 font-sans">{{ ui.dataMovingTicks }}</span>
                <span class="font-bold text-amber-600 dark:text-amber-400">{{ movingTicks }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/65 font-sans">{{ ui.dataLegRatio }}</span>
                <span class="font-bold text-fuchsia-600 dark:text-fuchsia-400">{{ gammaShort }}×</span>
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/65 font-sans">{{ ui.dataLoggedFrames }}</span>
                <span class="font-semibold">{{ logsCount }}</span>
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

type ObserverFrame = "earth" | "ship";
type MobilePanelTab = "control" | "chart" | "data";
type ChartMode = "gamma" | "contraction" | "clocks";

interface SpeedPreset {
  id: string;
  beta: number;
  isMacro?: boolean;
  labelEn: string;
  labelZh: string;
  tag: string;
}

interface SimLogEntry {
  time_s: number;
  frame: ObserverFrame;
  beta: number;
  gamma: number;
  observer_time_s: number;
  moving_proper_time_s: number;
  length_ratio: number;
  contracted_length_m: number;
  stationary_ticks: number;
  moving_ticks: number;
  ray_angle_deg: number;
}

// Physical constants & layout metrics
const SPEED_OF_LIGHT = 299792458; // m/s
const MACRO_SPEED_MS = 300; // ~1080 km/h (high-speed jet / ~3x HSR)
const MACRO_BETA = MACRO_SPEED_MS / SPEED_OF_LIGHT; // ~1.00e-6

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

// Visual geometry constants (world units)
const MIRROR_SEPARATION = 2.6; // H between top & bottom mirror faces
const HALF_MIRROR_GAP = MIRROR_SEPARATION / 2;
const C_VISUAL = MIRROR_SEPARATION; // Half-trip proper time = 1.0 s (full tick = 2.0 s)
const STATIONARY_LANE_Z = -2.2;
const MOVING_LANE_Z = 2.1;
const TRACK_HALF_SPAN = 11.5;

const speedPresets: SpeedPreset[] = [
  {
    id: "macro",
    beta: 0,
    isMacro: true,
    labelEn: "Jet / HSR",
    labelZh: "高鐵／飛機",
    tag: "~10⁻⁶c",
  },
  {
    id: "06c",
    beta: 0.6,
    labelEn: "0.60c",
    labelZh: "0.60c",
    tag: "γ=1.25",
  },
  {
    id: "0866c",
    beta: 0.866,
    labelEn: "0.866c",
    labelZh: "0.866c",
    tag: "γ=2.00",
  },
  {
    id: "098c",
    beta: 0.98,
    labelEn: "0.98c",
    labelZh: "0.98c",
    tag: "γ≈5.03",
  },
];

// i18n
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "狹義相對論：光鐘與時空效應",
        pageSubtitle: "時間膨脹、長度收縮與勞倫茲因子 γ",
        loadingEnv: "正在初始化 3D 相對論實驗室…",
        hudTitle: "光鐘思想實驗",
        hudFrame: "觀察者座標系",
        frameEarthShort: "地球靜止系",
        frameShipShort: "飛船靜止系",
        hudTimeRatio: "t（靜）/ τ（動）",
        assetFallbackNotice: "部分 3D 模型使用簡化幾何替代",
        pause: "暫停",
        resume: "繼續",
        pauseTitle: "暫停模擬",
        resumeTitle: "繼續模擬",
        restart: "重啟／歸零",
        triangleShort: "畢氏三角形",
        frontViewTitle: "切換正面投影視角",
        resetCameraTitle: "重設 3D 攝影機",
        helpTitle: "物理解說與操作說明",
        dragResizeTitle: "拖曳調整側邊欄寬度",
        orbitHint: "拖曳旋轉視角 · 滾輪縮放 · 切換正視角觀察直角三角形",
        legendStationaryPhoton: "靜止光鐘光子（垂直）",
        legendMovingPhoton: "運動光鐘光子（斜線）",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "參數控制面板",
        chartPanel: "分析圖表（即時）",
        dataPanel: "即時物理數據",
        frameLabel: "參考座標系（相對性原理）",
        frameEarthBtn: "地球觀察者",
        frameShipBtn: "飛船觀察者",
        frameEarthNote: "在地球系中，飛船高速右移：飛船時鐘變慢、沿運動方向變短。",
        frameShipNote: "在飛船系中，飛船靜止而地球左移：地球時鐘變慢、沿運動方向變短！",
        velocityLabel: "相對速度 v / c",
        presetsLabel: "經典速度預設",
        macroPresetNote: "真實噴射客機約 300 m/s（v/c ≈ 10⁻⁶），γ ≈ 1 + 5×10⁻¹³，幾乎完全無感！",
        toggleContraction: "顯示長度收縮（L = L₀ / γ）",
        toggleTriangle: "展開光鐘直角三角形標註",
        toggleTrail: "顯示光子軌跡發光殘影",
        timeScaleLabel: "播放倍率",
        chartOptGamma: "勞倫茲因子 γ(v/c) 非線性曲線",
        chartOptContraction: "長度收縮比例 L/L₀(v/c)",
        chartOptClocks: "雙時鐘累計讀數對照（t vs τ）",
        exportChartCsv: "匯出圖表數據 (CSV)",
        exportLogsCsv: "匯出完整模擬紀錄 (CSV)",
        dataGamma: "勞倫茲因子 γ",
        dataSpeed: "相對速率 v",
        dataObserverTime: "靜止觀察者時間 t",
        dataProperTime: "運動時鐘固有時 τ",
        dataDilation: "時間膨脹（1 秒原時）",
        dataContraction: "長度收縮（原長 100 m）",
        dataStationaryTicks: "靜止光鐘往返次數",
        dataMovingTicks: "運動光鐘往返次數",
        dataLegRatio: "光程倍率 cΔt / cΔt₀",
        dataLoggedFrames: "已記錄數據筆數",
        helpModalTitle: "狹義相對論：光鐘、時間膨脹與長度收縮",
        helpIntro:
          "光鐘由兩片相距 H 的平行鏡子與在其中往復反射的光子組成。根據愛因斯坦的兩大假設（相對性原理與光速不變原理），無論哪位觀察者測量，光速 c 皆為定值。",
        helpFormulaHeading: "畢氏定理推導勞倫茲因子",
        helpRelativityHeading: "為什麼雙方都覺得對方變慢？",
        helpRelativityDesc:
          "慣性座標系沒有絕對的「靜止」。切換到飛船觀察者時，太空船變為靜止、地球與衛星相對向左移動，此時變成地球上的光子必須走斜線路徑，因此飛船看地球也同樣時間變慢、長度收縮。",
        helpControlsHeading: "互動操作建議",
        helpControlsList: [
          "拖曳 v/c 滑桿或點選預設值（高鐵／飛機、0.6c、0.866c、0.98c），觀察 γ 的非線性陡增。",
          "開啟「展開光鐘直角三角形標註」，直接比較斜邊 cΔt/2、底邊 vΔt/2 與高 cΔt₀/2。",
          "開啟「顯示長度收縮」，白色虛線外框代表靜止原長 L₀，實際船體或地球站沿運動方向壓縮為 L₀/γ。",
          "點擊右上角「正視角」圖示，能以最清晰的平面幾何角度驗證畢氏三角形。",
        ],
        creditsHeading: "3D 模型授權資訊 (CC BY 4.0)",
        creditsLicense:
          "本場景使用來自 Polyfork (polyfork.dev / lucas-martinic/polyfork-catalog) 的免費低面數靜態模型，依 CC BY 4.0 授權於本地託管：",
        close: "關閉",
        clockStationaryLabelEarth: "地球時鐘 (t)",
        clockMovingLabelEarth: "飛船時鐘 (τ)",
        clockStationaryLabelShip: "飛船時鐘 (t')",
        clockMovingLabelShip: "地球時鐘 (τ')",
        chartGammaAxisX: "速度比 v / c",
        chartGammaAxisY: "勞倫茲因子 γ",
        chartGammaLabel: "γ = 1 / √(1 - v²/c²)",
        chartCurrentLabel: "當前速度",
        chartContractionAxisY: "長度比例 L / L₀",
        chartContractionLabel: "L / L₀ = √(1 - v²/c²)",
        chartClocksAxisX: "模擬時間 (s)",
        chartClocksAxisY: "累計讀數 (s)",
        chartClockStationary: "靜止時鐘 t (s)",
        chartClockMoving: "運動時鐘 τ (s)",
        captionGamma: "當 v/c 接近 1 時，勞倫茲因子 γ 呈雙曲線陡增，趨近無窮大。",
        captionContraction: "L/L₀ = √(1 - v²/c²) 曲線呈現四分之一圓，高速時沿運動方向劇烈壓縮。",
        captionClocks: "隨著模擬進行，靜止與運動時鐘的累計時間差會以斜率比 γ 持續拉大。",
      }
    : {
        pageTitle: "Special Relativity: Light Clock",
        pageSubtitle: "Time Dilation, Length Contraction & Lorentz Factor γ",
        loadingEnv: "Initializing 3D relativity lab…",
        hudTitle: "Light Clock Experiment",
        hudFrame: "Observer Frame",
        frameEarthShort: "Earth Rest Frame",
        frameShipShort: "Ship Rest Frame",
        hudTimeRatio: "t (rest) / τ (moving)",
        assetFallbackNotice: "Some 3D models use fallback geometry",
        pause: "Pause",
        resume: "Resume",
        pauseTitle: "Pause simulation",
        resumeTitle: "Resume simulation",
        restart: "Restart / Zero",
        triangleShort: "Triangle",
        frontViewTitle: "Switch to front orthographic-like view",
        resetCameraTitle: "Reset 3D camera",
        helpTitle: "Physics guide & controls",
        dragResizeTitle: "Drag to resize sidebar",
        orbitHint: "Drag to orbit · Scroll to zoom · Use Front View for the right triangle",
        legendStationaryPhoton: "Rest clock photon (vertical)",
        legendMovingPhoton: "Moving clock photon (diagonal)",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts (Live)",
        dataPanel: "Live Physics Data",
        frameLabel: "Reference Frame (Principle of Relativity)",
        frameEarthBtn: "Earth Observer",
        frameShipBtn: "Ship Observer",
        frameEarthNote: "In Earth's frame, the ship moves right: its clock ticks slower and contracts along motion.",
        frameShipNote: "In the ship's frame, the ship is at rest while Earth moves left: Earth's clock runs slower and contracts!",
        velocityLabel: "Relative Speed v / c",
        presetsLabel: "Classic Speed Presets",
        macroPresetNote: "Real jet ≈ 300 m/s (v/c ≈ 10⁻⁶): γ ≈ 1 + 5×10⁻¹³, imperceptible in daily life.",
        toggleContraction: "Show length contraction (L = L₀ / γ)",
        toggleTriangle: "Show Pythagorean right triangle",
        toggleTrail: "Show glowing photon trail",
        timeScaleLabel: "Playback Speed",
        chartOptGamma: "Lorentz Factor γ(v/c) Curve",
        chartOptContraction: "Length Contraction L/L₀(v/c)",
        chartOptClocks: "Clock Readings Comparison (t vs τ)",
        exportChartCsv: "Export Chart Data (CSV)",
        exportLogsCsv: "Export Full Simulation Log (CSV)",
        dataGamma: "Lorentz Factor γ",
        dataSpeed: "Relative Speed v",
        dataObserverTime: "Observer Time t",
        dataProperTime: "Moving Proper Time τ",
        dataDilation: "Time Dilation (1 s proper)",
        dataContraction: "Length Contraction (L₀ = 100 m)",
        dataStationaryTicks: "Rest Clock Round-Trips",
        dataMovingTicks: "Moving Clock Round-Trips",
        dataLegRatio: "Path Ratio cΔt / cΔt₀",
        dataLoggedFrames: "Logged Frames",
        helpModalTitle: "Special Relativity: Light Clock, Time Dilation & Length Contraction",
        helpIntro:
          "A light clock bounces a single photon between two parallel mirrors separated by distance H. By Einstein's postulates (principle of relativity and constant speed of light c), every inertial observer measures the photon moving at speed c.",
        helpFormulaHeading: "Pythagorean Derivation of γ",
        helpRelativityHeading: "Why Does Each Observer See the Other Slow Down?",
        helpRelativityDesc:
          "There is no absolute rest frame. Switch to the spaceship observer to put the ship at rest and watch Earth move left — now Earth's photon takes the diagonal path, so the ship measures Earth's clock running slower and contracted along motion.",
        helpControlsHeading: "Interactive Guide",
        helpControlsList: [
          "Drag v/c or click presets (Jet/HSR, 0.60c, 0.866c, 0.98c) to observe γ rising sharply near c.",
          "Enable the Pythagorean right triangle to compare hypotenuse cΔt/2, horizontal leg vΔt/2, and vertical leg cΔt₀/2.",
          "Enable length contraction: the dashed ghost outline marks rest length L₀ while the moving vessel contracts to L₀/γ.",
          "Use the Front View button in the top-right bar for a crisp textbook view of the right triangle.",
        ],
        creditsHeading: "3D Asset Credits (CC BY 4.0)",
        creditsLicense:
          "Local low-poly static meshes from Polyfork (polyfork.dev / lucas-martinic/polyfork-catalog) licensed under CC BY 4.0:",
        close: "Close",
        clockStationaryLabelEarth: "EARTH CLOCK (t)",
        clockMovingLabelEarth: "SHIP CLOCK (τ)",
        clockStationaryLabelShip: "SHIP CLOCK (t')",
        clockMovingLabelShip: "EARTH CLOCK (τ')",
        chartGammaAxisX: "Speed Ratio v / c",
        chartGammaAxisY: "Lorentz Factor γ",
        chartGammaLabel: "γ = 1 / √(1 - v²/c²)",
        chartCurrentLabel: "Current Speed",
        chartContractionAxisY: "Length Ratio L / L₀",
        chartContractionLabel: "L / L₀ = √(1 - v²/c²)",
        chartClocksAxisX: "Simulation Time (s)",
        chartClocksAxisY: "Accumulated Reading (s)",
        chartClockStationary: "Rest Clock t (s)",
        chartClockMoving: "Moving Clock τ (s)",
        captionGamma: "γ diverges asymptotically as v/c approaches 1.00 — accelerating toward light speed grows steeply harder.",
        captionContraction: "L/L₀ = √(1 - v²/c²) traces a quarter-circle, compressing the moving frame sharply near c.",
        captionClocks: "The gap between observer coordinate time t and moving proper time τ grows with slope ratio γ.",
      },
);

// Reactive simulation state
const isClient = ref(false);
const isLoadingAssets = ref(true);
const assetFallbackUsed = ref(false);
const showHelpModal = ref(false);

const sidebarWidth = ref(350);
const activeMobileTab = ref<MobilePanelTab>("control");
const selectedChartMode = ref<ChartMode>("gamma");

const observerFrame = ref<ObserverFrame>("earth");
const betaSlider = ref(0.866);
const isMacroPreset = ref(false);
const showLengthContraction = ref(true);
const showTriangle = ref(true);
const showTrail = ref(true);
const timeScale = ref(1.0);
const isRunning = ref(true);

const observerTime = ref(0);
const movingProperTime = ref(0);
const stationaryTicks = ref(0);
const movingTicks = ref(0);
const logsCount = ref(0);

// Exact relativistic derived values
const beta = computed(() => (isMacroPreset.value ? MACRO_BETA : betaSlider.value));
const gamma = computed(() => {
  const b = Math.min(0.9999, Math.max(0, beta.value));
  return 1 / Math.sqrt(1 - b * b);
});
const lengthFactor = computed(() => 1 / gamma.value);
const pathAngleDeg = computed(() => (Math.asin(Math.min(0.9999, beta.value)) * 180) / Math.PI);

const displayBetaText = computed(() =>
  isMacroPreset.value ? "~1.0×10⁻⁶ c" : `${betaSlider.value.toFixed(3)} c`,
);
const gammaShort = computed(() => {
  if (isMacroPreset.value) return "1.000000";
  return gamma.value >= 10 ? gamma.value.toFixed(2) : gamma.value.toFixed(3);
});
const gammaText = computed(() =>
  isMacroPreset.value ? "γ ≈ 1.000" : `γ = ${gammaShort.value}`,
);
const speedKmSText = computed(() => {
  if (isMacroPreset.value) return "0.30 km/s";
  const kms = (beta.value * SPEED_OF_LIGHT) / 1000;
  return kms >= 10000
    ? `${(kms / 1000).toFixed(1)}×10³ km/s`
    : `${kms.toFixed(0)} km/s`;
});
const activePresetId = computed(() => {
  if (isMacroPreset.value) return "macro";
  const match = speedPresets.find(
    (p) => !p.isMacro && Math.abs(p.beta - betaSlider.value) < 0.004,
  );
  return match ? match.id : null;
});
const chartCaption = computed(() => {
  if (selectedChartMode.value === "gamma") return ui.value.captionGamma;
  if (selectedChartMode.value === "contraction") return ui.value.captionContraction;
  return ui.value.captionClocks;
});

// Page metadata
useHead(() => ({
  title: `${ui.value.pageTitle} | PhySim`,
  meta: [
    {
      name: "description",
      content: ui.value.pageSubtitle,
    },
  ],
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

// Scene groups for Earth & Spaceship assemblies
let earthAssembly: THREE.Group | null = null;
let earthBodyGroup: THREE.Group | null = null; // scales on X for length contraction
let earthGhostBox: THREE.LineSegments | null = null;
let earthClockMirrorTop: THREE.Mesh | null = null;
let earthClockMirrorBottom: THREE.Mesh | null = null;
let earthPhoton: THREE.Mesh | null = null;
let earthPhotonGlow: THREE.Sprite | null = null;
let earthFlashTop: THREE.Mesh | null = null;
let earthFlashBottom: THREE.Mesh | null = null;

let shipAssembly: THREE.Group | null = null;
let shipBodyGroup: THREE.Group | null = null; // scales on X for length contraction
let shipGhostBox: THREE.LineSegments | null = null;
let shipClockMirrorTop: THREE.Mesh | null = null;
let shipClockMirrorBottom: THREE.Mesh | null = null;
let shipPhoton: THREE.Mesh | null = null;
let shipPhotonGlow: THREE.Sprite | null = null;
let shipFlashTop: THREE.Mesh | null = null;
let shipFlashBottom: THREE.Mesh | null = null;
let shipThrusterFlames: THREE.Mesh[] = [];

// Parallax background markers
const scrollingMarkers: THREE.Object3D[] = [];
let starField: THREE.Points | null = null;
let earthGlobeMesh: THREE.Mesh | null = null;

// Dynamic clock dial sprites/panels
let earthClockCanvas: HTMLCanvasElement | null = null;
let earthClockCtx: CanvasRenderingContext2D | null = null;
let earthClockTexture: THREE.CanvasTexture | null = null;
let shipClockCanvas: HTMLCanvasElement | null = null;
let shipClockCtx: CanvasRenderingContext2D | null = null;
let shipClockTexture: THREE.CanvasTexture | null = null;

// Photon trails
const MAX_TRAIL_POINTS = 240;
let earthTrailLine: THREE.Line | null = null;
let earthTrailPositions: Float32Array | null = null;
let shipTrailLine: THREE.Line | null = null;
let shipTrailPositions: Float32Array | null = null;
let earthTrailPoints: THREE.Vector3[] = [];
let shipTrailPoints: THREE.Vector3[] = [];

// Pythagorean triangle overlay group
let triangleGroup: THREE.Group | null = null;
let triHypLine: THREE.Line | null = null;
let triVertLine: THREE.Line | null = null;
let triHorizLine: THREE.Line | null = null;
let triFillMesh: THREE.Mesh | null = null;
let triRightAngleLine: THREE.Line | null = null;
let triLabelHyp: THREE.Sprite | null = null;
let triLabelVert: THREE.Sprite | null = null;
let triLabelHoriz: THREE.Sprite | null = null;
let triLabelAngle: THREE.Sprite | null = null;
let triLastKey = "";

// Motion phase & wrap state
let movingObjX = -3.5;
let cycleOriginX = -3.5;
let cycleVisualScale = 1.0;
let lastStatHalfTrip = 0;
let lastMovHalfTrip = 0;
let statFlashTopAlpha = 0;
let statFlashBotAlpha = 0;
let movFlashTopAlpha = 0;
let movFlashBotAlpha = 0;

// Logs & Chart.js
const MAX_LOGS = 2000;
let simLogs: SimLogEntry[] = [];
let chartInstance: Chart | null = null;

// Helper: create soft radial glow texture
function makeGlowTexture(innerColor: string, outerColor: string): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.35, innerColor);
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Helper: create crisp text sprite for triangle annotations
function makeTextSprite(
  text: string,
  color: string,
  bgColor = "rgba(15, 23, 42, 0.88)",
  borderColor = "rgba(255,255,255,0.22)",
): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  updateSpriteCanvas(ctx, canvas, text, color, bgColor, borderColor);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.8, 0.7, 1);
  sprite.renderOrder = 20;
  return sprite;
}

function updateSpriteCanvas(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  text: string,
  color: string,
  bgColor = "rgba(15, 23, 42, 0.88)",
  borderColor = "rgba(255,255,255,0.25)",
) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const padX = 28;
  ctx.font = "700 44px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
  const tw = Math.min(canvas.width - padX * 2, ctx.measureText(text).width);
  const boxW = tw + padX * 2;
  const boxH = 82;
  const x = (canvas.width - boxW) / 2;
  const y = (canvas.height - boxH) / 2;
  const r = 18;

  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, r);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);
}

function setSpriteText(
  sprite: THREE.Sprite,
  text: string,
  color: string,
  borderColor: string,
) {
  const mat = sprite.material as THREE.SpriteMaterial;
  const tex = mat.map as THREE.CanvasTexture | null;
  if (!tex || !tex.image) return;
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  updateSpriteCanvas(ctx, canvas, text, color, "rgba(10, 16, 32, 0.9)", borderColor);
  tex.needsUpdate = true;
}

// Helper: create analog + digital clock canvas panel
function createClockPanel(): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  mesh: THREE.Mesh;
} {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 176;
  const ctx = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.43), mat);
  return { canvas, ctx, texture, mesh };
}

function drawClockPanel(
  ctx: CanvasRenderingContext2D,
  texture: THREE.CanvasTexture,
  label: string,
  timeSec: number,
  isStationary: boolean,
  accentColor: string,
  ticks: number,
) {
  const w = 320;
  const h = 176;
  ctx.clearRect(0, 0, w, h);

  // Card background
  ctx.fillStyle = "rgba(8, 15, 33, 0.9)";
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(6, 6, w - 12, h - 12, 20);
  ctx.fill();
  ctx.stroke();

  // Analog dial on left
  const cx = 78;
  const cy = 96;
  const r = 54;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "#0f172a";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = accentColor;
  ctx.stroke();

  // 12 tick marks
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const r0 = i % 3 === 0 ? r - 11 : r - 7;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * (r - 2), cy + Math.sin(ang) * (r - 2));
    ctx.lineWidth = i % 3 === 0 ? 3 : 1.5;
    ctx.strokeStyle = i % 3 === 0 ? "#e2e8f0" : "#64748b";
    ctx.stroke();
  }

  // Sweep hand (1 full rev per 2.0 s = 1 full round-trip tick)
  const handAngle = ((timeSec % 2.0) / 2.0) * Math.PI * 2 - Math.PI / 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(handAngle) * (r - 12), cy + Math.sin(handAngle) * (r - 12));
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 4.5;
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#f8fafc";
  ctx.fill();

  // Label at top
  ctx.fillStyle = accentColor;
  ctx.font = "700 20px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 148, 34);

  // Digital time readout
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 38px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`${timeSec.toFixed(2)}s`, 148, 86);

  // Status badge & ticks
  ctx.fillStyle = isStationary ? "#22d3ee" : "#fbbf24";
  ctx.font = "600 18px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(isStationary ? "REST FRAME" : "MOVING", 148, 122);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 17px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`TICKS: ${ticks}`, 148, 148);

  texture.needsUpdate = true;
}

// Procedural Earth globe texture
function makeEarthTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext("2d")!;

  const ocean = ctx.createLinearGradient(0, 0, 0, 256);
  ocean.addColorStop(0, "#1d4ed8");
  ocean.addColorStop(0.5, "#0284c7");
  ocean.addColorStop(1, "#1e3a8a");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, 512, 256);

  // Stylized low-poly continents
  ctx.fillStyle = "#22c55e";
  const blobs = [
    [95, 92, 48, 30],
    [135, 162, 26, 38],
    [250, 82, 58, 28],
    [275, 140, 34, 42],
    [358, 95, 68, 34],
    [405, 178, 30, 18],
  ];
  for (const [bx, by, rx, ry] of blobs) {
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, ry, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Polar ice caps
  ctx.fillStyle = "#e0f2fe";
  ctx.fillRect(0, 0, 512, 22);
  ctx.fillRect(0, 236, 512, 20);

  // Subtle cloud wisps
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.ellipse((i * 73) % 512, 40 + ((i * 41) % 180), 28 + (i % 3) * 14, 7, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Helper: dashed wireframe ghost outline showing rest length L0
function createRestGhostBox(w: number, h: number, d: number, color: number): THREE.LineSegments {
  const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d));
  const mat = new THREE.LineDashedMaterial({
    color,
    dashSize: 0.22,
    gapSize: 0.14,
    transparent: true,
    opacity: 0.55,
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.computeLineDistances();
  return lines;
}

// Helper: build a light-clock pair (top & bottom reflective mirrors + flash rings + glowing photon)
function createLightClockUnit(photonHex: number, mirrorRimHex: number) {
  const unit = new THREE.Group();

  const mirrorGeo = new THREE.BoxGeometry(1.55, 0.14, 1.15);
  const mirrorMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.9,
    roughness: 0.15,
    emissive: 0x0f172a,
    emissiveIntensity: 0.2,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: mirrorRimHex,
    emissive: mirrorRimHex,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.5,
  });

  const mirrorTop = new THREE.Mesh(mirrorGeo, mirrorMat.clone());
  mirrorTop.position.y = HALF_MIRROR_GAP + 0.07;
  const rimTop = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.06, 1.24), rimMat);
  rimTop.position.y = HALF_MIRROR_GAP + 0.16;

  const mirrorBottom = new THREE.Mesh(mirrorGeo, mirrorMat.clone());
  mirrorBottom.position.y = -HALF_MIRROR_GAP - 0.07;
  const rimBottom = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.06, 1.24), rimMat);
  rimBottom.position.y = -HALF_MIRROR_GAP - 0.16;

  // Support side struts
  const strutGeo = new THREE.CylinderGeometry(0.035, 0.035, MIRROR_SEPARATION + 0.2, 8);
  const strutMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.7,
    roughness: 0.4,
  });
  const leftStrut = new THREE.Mesh(strutGeo, strutMat);
  leftStrut.position.set(-0.74, 0, -0.52);
  const rightStrut = new THREE.Mesh(strutGeo, strutMat);
  rightStrut.position.set(0.74, 0, -0.52);

  // Hit flash rings on inner mirror faces
  const flashGeo = new THREE.RingGeometry(0.14, 0.56, 28);
  const flashTopMat = new THREE.MeshBasicMaterial({
    color: photonHex,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const flashTop = new THREE.Mesh(flashGeo, flashTopMat);
  flashTop.rotation.x = Math.PI / 2;
  flashTop.position.y = HALF_MIRROR_GAP - 0.01;

  const flashBotMat = flashTopMat.clone();
  const flashBottom = new THREE.Mesh(flashGeo, flashBotMat);
  flashBottom.rotation.x = Math.PI / 2;
  flashBottom.position.y = -HALF_MIRROR_GAP + 0.01;

  unit.add(mirrorTop, rimTop, mirrorBottom, rimBottom, leftStrut, rightStrut, flashTop, flashBottom);

  // Photon sphere (lives in observer lane root so it moves along the diagonal ray without scaling X)
  const photon = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 18, 18),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  const hexStr = `#${photonHex.toString(16).padStart(6, "0")}`;
  const glowTex = makeGlowTexture(hexStr, "rgba(0,0,0,0)");
  const photonGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  photonGlow.scale.set(0.95, 0.95, 1);
  photon.add(photonGlow);

  return {
    unit,
    mirrorTop,
    mirrorBottom,
    flashTop,
    flashBottom,
    photon,
    photonGlow,
  };
}

// Helper: build detailed low-poly sci-fi Spaceship hull with transparent light-clock cutaway
function buildSpaceshipHull(): {
  group: THREE.Group;
  flames: THREE.Mesh[];
} {
  const hull = new THREE.Group();
  const flames: THREE.Mesh[] = [];

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.55,
    roughness: 0.3,
  });
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.75,
    roughness: 0.35,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xb45309,
    emissiveIntensity: 0.35,
    roughness: 0.35,
    metalness: 0.4,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.22,
    roughness: 0.08,
    metalness: 0.2,
    depthWrite: false,
  });

  // Central spine floor & ceiling framing the transparent light-clock bay
  const floorDeck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.36, 2.0), bodyMat);
  floorDeck.position.set(0, -HALF_MIRROR_GAP - 0.36, 0);
  floorDeck.castShadow = true;
  floorDeck.receiveShadow = true;

  const ceilingDeck = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.3, 1.85), bodyMat);
  ceilingDeck.position.set(-0.15, HALF_MIRROR_GAP + 0.34, 0);
  ceilingDeck.castShadow = true;

  // Rear engine bulkhead (left side, ship travels +X)
  const aftHull = new THREE.Mesh(new THREE.BoxGeometry(1.45, MIRROR_SEPARATION + 0.65, 1.95), darkMetal);
  aftHull.position.set(-2.35, 0, 0);
  const aftStripe = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.28, 2.0), accentMat);
  aftStripe.position.set(-2.35, -0.4, 0);

  // Forward cockpit nose cone (right side)
  const noseBase = new THREE.Mesh(new THREE.BoxGeometry(1.0, MIRROR_SEPARATION + 0.4, 1.8), bodyMat);
  noseBase.position.set(2.15, -0.1, 0);
  const noseCone = new THREE.Mesh(new THREE.ConeGeometry(1.18, 2.1, 6), bodyMat);
  noseCone.rotation.z = -Math.PI / 2;
  noseCone.rotation.x = Math.PI / 6;
  noseCone.position.set(3.65, -0.1, 0);

  const noseTip = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.6, 8), accentMat);
  noseTip.rotation.z = -Math.PI / 2;
  noseTip.position.set(4.85, -0.1, 0);

  // Cockpit canopy window
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.4,
      metalness: 0.85,
      roughness: 0.1,
    }),
  );
  canopy.scale.set(1.25, 0.65, 0.95);
  canopy.position.set(2.25, HALF_MIRROR_GAP + 0.28, 0);

  // Swept dorsal & ventral stabilizer fins
  const finGeo = new THREE.BoxGeometry(1.8, 0.14, 1.3);
  const finTop = new THREE.Mesh(finGeo, accentMat);
  finTop.position.set(-2.0, HALF_MIRROR_GAP + 0.65, 0);
  finTop.rotation.z = 0.25;
  const finPort = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 1.1), darkMetal);
  finPort.position.set(-1.5, -0.9, 1.35);
  const finStbd = finPort.clone();
  finStbd.position.z = -1.35;

  // Transparent glass enclosure around the light-clock chamber
  const chamberGlass = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, MIRROR_SEPARATION + 0.35, 1.65),
    glassMat,
  );
  chamberGlass.position.set(0, 0, 0);

  // Twin ion thrusters on the rear (-X)
  for (const zOff of [-0.55, 0.55]) {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 0.7, 12), darkMetal);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.set(-3.35, -0.25, zOff);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 1.4, 12),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.85,
      }),
    );
    flame.rotation.z = Math.PI / 2;
    flame.position.set(-4.35, -0.25, zOff);
    flames.push(flame);
    hull.add(nozzle, flame);
  }

  hull.add(
    floorDeck,
    ceilingDeck,
    aftHull,
    aftStripe,
    noseBase,
    noseCone,
    noseTip,
    canopy,
    finTop,
    finPort,
    finStbd,
    chamberGlass,
  );

  return { group: hull, flames };
}

// Helper: build Earth orbital station platform + miniature Earth globe
function buildEarthStation(): { group: THREE.Group; globe: THREE.Mesh } {
  const group = new THREE.Group();

  const platformMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.65,
    roughness: 0.35,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });

  // Base docking deck
  const baseDeck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.38, 2.2), platformMat);
  baseDeck.position.set(0, -HALF_MIRROR_GAP - 0.38, 0);
  const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.08, 2.26), trimMat);
  baseTrim.position.set(0, -HALF_MIRROR_GAP - 0.22, 0);

  // Miniature Earth globe mounted to the left side of the station
  const globeGeo = new THREE.SphereGeometry(1.15, 28, 24);
  const globeMat = new THREE.MeshStandardMaterial({
    map: makeEarthTexture(),
    roughness: 0.72,
    metalness: 0.1,
  });
  const globe = new THREE.Mesh(globeGeo, globeMat);
  globe.position.set(-2.35, -0.15, 0);

  // Subtle atmospheric halo around Earth
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(1.24, 24, 20),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.18,
      side: THREE.BackSide,
    }),
  );
  globe.add(atmo);

  // Observation gantry frame on the right side
  const gantry = new THREE.Mesh(new THREE.BoxGeometry(0.45, MIRROR_SEPARATION + 0.5, 1.4), platformMat);
  gantry.position.set(2.45, 0, -0.35);
  const topCap = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 1.6), platformMat);
  topCap.position.set(0.6, HALF_MIRROR_GAP + 0.28, -0.2);

  group.add(baseDeck, baseTrim, globe, gantry, topCap);
  return { group, globe };
}

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050b18);
  scene.fog = new THREE.FogExp2(0x050b18, 0.012);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 180);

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

  // OrbitControls
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 8;
  controls.maxDistance = 42;
  controls.maxPolarAngle = Math.PI * 0.85;
  controls.minPolarAngle = Math.PI * 0.15;
  controls.target.set(0, 0.1, 0);

  // Lighting
  const hemi = new THREE.HemisphereLight(0xbce3ff, 0x0f172a, 0.95);
  scene.add(hemi);

  const sunLight = new THREE.DirectionalLight(0xffffff, 1.85);
  sunLight.position.set(10, 14, 14);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.8);
  rimLight.position.set(-12, -4, -10);
  scene.add(rimLight);

  // Starfield backdrop
  const starCount = 1400;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xbae6fd),
    new THREE.Color(0xfef3c7),
    new THREE.Color(0xc7d2fe),
  ];
  for (let i = 0; i < starCount; i++) {
    const r = 42 + Math.random() * 68;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi);
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const col = palette[i % palette.length]!;
    starColors[i * 3] = col.r;
    starColors[i * 3 + 1] = col.g;
    starColors[i * 3 + 2] = col.b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starColors, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.28,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
  });
  starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  // Subtle spacetime reference grid floor below both lanes
  const grid = new THREE.GridHelper(36, 36, 0x1e3a5f, 0x0f223d);
  grid.position.y = -3.6;
  scene.add(grid);

  // Horizontal rail guides for Earth lane and Ship lane
  const railMat = new THREE.MeshBasicMaterial({
    color: 0x334155,
    transparent: true,
    opacity: 0.45,
  });
  const railEarth = new THREE.Mesh(new THREE.BoxGeometry(28, 0.04, 0.08), railMat);
  railEarth.position.set(0, -HALF_MIRROR_GAP - 0.62, STATIONARY_LANE_Z);
  const railShip = new THREE.Mesh(new THREE.BoxGeometry(28, 0.04, 0.08), railMat);
  railShip.position.set(0, -HALF_MIRROR_GAP - 0.62, MOVING_LANE_Z);
  scene.add(railEarth, railShip);

  // --- Earth Assembly ---
  earthAssembly = new THREE.Group();
  earthAssembly.position.set(0, 0, STATIONARY_LANE_Z);
  earthBodyGroup = new THREE.Group();
  const { group: earthStationGrp, globe } = buildEarthStation();
  earthGlobeMesh = globe;
  const earthClock = createLightClockUnit(0x22d3ee, 0x38bdf8);
  earthClockMirrorTop = earthClock.mirrorTop;
  earthClockMirrorBottom = earthClock.mirrorBottom;
  earthFlashTop = earthClock.flashTop;
  earthFlashBottom = earthClock.flashBottom;
  earthPhoton = earthClock.photon;
  earthPhotonGlow = earthClock.photonGlow;

  earthBodyGroup.add(earthStationGrp, earthClock.unit);
  earthGhostBox = createRestGhostBox(7.2, MIRROR_SEPARATION + 0.9, 2.5, 0x38bdf8);
  earthGhostBox.visible = false;

  const earthClockPanel = createClockPanel();
  earthClockCanvas = earthClockPanel.canvas;
  earthClockCtx = earthClockPanel.ctx;
  earthClockTexture = earthClockPanel.texture;
  earthClockPanel.mesh.position.set(0, HALF_MIRROR_GAP + 1.35, 0.35);

  earthAssembly.add(earthBodyGroup, earthGhostBox, earthClockPanel.mesh);
  scene.add(earthAssembly);
  scene.add(earthPhoton);

  // --- Spaceship Assembly ---
  shipAssembly = new THREE.Group();
  shipAssembly.position.set(0, 0, MOVING_LANE_Z);
  shipBodyGroup = new THREE.Group();
  const { group: shipHullGrp, flames } = buildSpaceshipHull();
  shipThrusterFlames = flames;
  const shipClock = createLightClockUnit(0xfbbf24, 0xf59e0b);
  shipClockMirrorTop = shipClock.mirrorTop;
  shipClockMirrorBottom = shipClock.mirrorBottom;
  shipFlashTop = shipClock.flashTop;
  shipFlashBottom = shipClock.flashBottom;
  shipPhoton = shipClock.photon;
  shipPhotonGlow = shipClock.photonGlow;

  shipBodyGroup.add(shipHullGrp, shipClock.unit);
  shipGhostBox = createRestGhostBox(9.2, MIRROR_SEPARATION + 1.1, 3.3, 0xfbbf24);
  shipGhostBox.visible = false;

  const shipClockPanel = createClockPanel();
  shipClockCanvas = shipClockPanel.canvas;
  shipClockCtx = shipClockPanel.ctx;
  shipClockTexture = shipClockPanel.texture;
  shipClockPanel.mesh.position.set(0, HALF_MIRROR_GAP + 1.45, 0.35);

  shipAssembly.add(shipBodyGroup, shipGhostBox, shipClockPanel.mesh);
  scene.add(shipAssembly);
  scene.add(shipPhoton);

  // --- Photon Trails ---
  earthTrailPositions = new Float32Array(MAX_TRAIL_POINTS * 3);
  const earthTrailGeo = new THREE.BufferGeometry();
  earthTrailGeo.setAttribute("position", new THREE.BufferAttribute(earthTrailPositions, 3));
  earthTrailGeo.setDrawRange(0, 0);
  earthTrailLine = new THREE.Line(
    earthTrailGeo,
    new THREE.LineBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.9,
    }),
  );
  scene.add(earthTrailLine);

  shipTrailPositions = new Float32Array(MAX_TRAIL_POINTS * 3);
  const shipTrailGeo = new THREE.BufferGeometry();
  shipTrailGeo.setAttribute("position", new THREE.BufferAttribute(shipTrailPositions, 3));
  shipTrailGeo.setDrawRange(0, 0);
  shipTrailLine = new THREE.Line(
    shipTrailGeo,
    new THREE.LineBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.9,
    }),
  );
  scene.add(shipTrailLine);

  // --- Pythagorean Right Triangle Annotation ---
  triangleGroup = new THREE.Group();
  const fillGeo = new THREE.BufferGeometry();
  fillGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3));
  triFillMesh = new THREE.Mesh(
    fillGeo,
    new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  const mkTriLine = (color: number) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3));
    return new THREE.Line(
      g,
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 }),
    );
  };
  triHypLine = mkTriLine(0xe879f9); // cΔt/2 (magenta)
  triVertLine = mkTriLine(0x22d3ee); // cΔt₀/2 (cyan)
  triHorizLine = mkTriLine(0x34d399); // vΔt/2 (emerald)

  const raGeo = new THREE.BufferGeometry();
  raGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3));
  triRightAngleLine = new THREE.Line(
    raGeo,
    new THREE.LineBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.9 }),
  );

  triLabelHyp = makeTextSprite("cΔt / 2", "#f0abfc", "rgba(15, 23, 42, 0.9)", "rgba(232,121,249,0.7)");
  triLabelVert = makeTextSprite("cΔt₀ / 2", "#67e8f9", "rgba(15, 23, 42, 0.9)", "rgba(34,211,238,0.7)");
  triLabelHoriz = makeTextSprite("vΔt / 2", "#6ee7b7", "rgba(15, 23, 42, 0.9)", "rgba(52,211,153,0.7)");
  triLabelAngle = makeTextSprite("θ = 60.0°", "#fde68a", "rgba(15, 23, 42, 0.9)", "rgba(251,191,36,0.65)");
  triLabelAngle.scale.set(2.2, 0.56, 1);

  triangleGroup.add(
    triFillMesh,
    triHypLine,
    triVertLine,
    triHorizLine,
    triRightAngleLine,
    triLabelHyp,
    triLabelVert,
    triLabelHoriz,
    triLabelAngle,
  );
  scene.add(triangleGroup);

  resetCameraView();
}

// Required stub name for skill parity
function initPhysics() {
  observerTime.value = 0;
  movingProperTime.value = 0;
  stationaryTicks.value = 0;
  movingTicks.value = 0;
  lastStatHalfTrip = 0;
  lastMovHalfTrip = 0;
  movingObjX = -2.8;
  cycleOriginX = -2.8;
  earthTrailPoints = [];
  shipTrailPoints = [];
  triLastKey = "";
  updateTriangleVisual(0, 0, true);
}

async function loadPolyforkAssets() {
  isLoadingAssets.value = true;
  assetFallbackUsed.value = false;

  const targets = [
    { url: "/models/polyfork/comm-satellite.glb", targetHeight: 1.5 },
    { url: "/models/polyfork/nav-beacon.glb", targetHeight: 1.15 },
    { url: "/models/polyfork/celestial-beacon.glb", targetHeight: 1.3 },
    { url: "/models/polyfork/small-asteroid.glb", targetHeight: 0.75 },
  ];

  const results = await Promise.allSettled(
    targets.map((t) =>
      loadPolyforkModel(t.url, {
        targetHeight: t.targetHeight,
        alignBottomToZero: true,
        castShadow: true,
        receiveShadow: true,
      }),
    ),
  );

  const resolved: NormalizedPolyforkModel[] = [];
  const fallbackSpecs: Array<[number, number, number, number]> = [
    [1.1, 1.3, 0.7, 0x38bdf8],
    [0.5, 1.1, 0.5, 0xf59e0b],
    [0.6, 1.2, 0.6, 0x818cf8],
    [0.7, 0.6, 0.7, 0x64748b],
  ];

  results.forEach((res, idx) => {
    if (res.status === "fulfilled") {
      resolved.push(res.value);
      loadedModels.push(res.value);
    } else {
      assetFallbackUsed.value = true;
      const spec = fallbackSpecs[idx]!;
      const fb = createFallbackModel(spec[0], spec[1], spec[2], spec[3]);
      resolved.push(fb);
      loadedModels.push(fb);
    }
  });

  if (earthBodyGroup && resolved[0]) {
    const sat = resolved[0].object;
    sat.position.set(2.45, HALF_MIRROR_GAP + 0.36, -0.2);
    earthBodyGroup.add(sat);
  }

  if (earthBodyGroup && resolved[2]) {
    const cBeacon = resolved[2].object;
    cBeacon.position.set(-2.35, -HALF_MIRROR_GAP - 0.18, 0.75);
    cBeacon.scale.setScalar(0.55);
    earthBodyGroup.add(cBeacon);
  }

  // Place repeating nav-beacons & asteroids along the parallax track so motion feels palpable
  if (scene) {
    const beaconTemplate = resolved[1]?.object;
    const asteroidTemplate = resolved[3]?.object;

    for (let i = -3; i <= 3; i++) {
      if (beaconTemplate) {
        const b = beaconTemplate.clone();
        b.position.set(i * 4.5, -3.6, -5.2);
        b.scale.setScalar(0.75);
        scene.add(b);
        scrollingMarkers.push(b);
      }
      if (asteroidTemplate && i !== 0) {
        const ast = asteroidTemplate.clone();
        ast.position.set(i * 4.2 + 1.4, -2.5 + (Math.abs(i) % 3) * 1.4, -7.8 - (i % 2) * 1.8);
        ast.rotation.set(i * 0.5, i * 1.1, 0);
        ast.scale.setScalar(0.65 + (Math.abs(i) % 3) * 0.25);
        scene.add(ast);
        scrollingMarkers.push(ast);
      }
    }
  }

  isLoadingAssets.value = false;
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale = aspect < 1.2 ? Math.min(2.1, 1.2 / Math.max(0.48, aspect)) : 1;
  controls.target.set(0, 0.15, 0);
  camera.position.set(2.8, 4.4, Math.min(36, 16.8 * aspectScale));
  controls.update();
}

function setFrontView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale = aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.48, aspect)) : 1;
  controls.target.set(0, 0.25, 0);
  camera.position.set(0, 0.65, Math.min(38, 18.2 * aspectScale));
  controls.update();
}

function applyPreset(preset: SpeedPreset) {
  if (preset.isMacro) {
    isMacroPreset.value = true;
    betaSlider.value = 0;
  } else {
    isMacroPreset.value = false;
    betaSlider.value = preset.beta;
  }
  cycleOriginX = movingObjX;
  earthTrailPoints = [];
  shipTrailPoints = [];
  triLastKey = "";
  updateChart();
}

function onVelocityInput() {
  isMacroPreset.value = false;
  triLastKey = "";
  updateChart();
}

function setObserverFrame(frame: ObserverFrame) {
  if (observerFrame.value === frame) return;
  observerFrame.value = frame;
  // Reset trails & triangle cleanly on frame swap to keep visual geometry crisp
  movingObjX = frame === "earth" ? -2.8 : 2.8;
  cycleOriginX = movingObjX;
  earthTrailPoints = [];
  shipTrailPoints = [];
  triLastKey = "";
  updateChart();
}

function togglePause() {
  isRunning.value = !isRunning.value;
  if (!isRunning.value) {
    updateChart();
  }
}

function clearLogs() {
  simLogs = [];
  logsCount.value = 0;
}

function logFrame() {
  const entry: SimLogEntry = {
    time_s: Number(observerTime.value.toFixed(4)),
    frame: observerFrame.value,
    beta: Number(beta.value.toFixed(6)),
    gamma: Number(gamma.value.toFixed(6)),
    observer_time_s: Number(observerTime.value.toFixed(4)),
    moving_proper_time_s: Number(movingProperTime.value.toFixed(4)),
    length_ratio: Number(lengthFactor.value.toFixed(6)),
    contracted_length_m: Number((100 * lengthFactor.value).toFixed(3)),
    stationary_ticks: stationaryTicks.value,
    moving_ticks: movingTicks.value,
    ray_angle_deg: Number(pathAngleDeg.value.toFixed(2)),
  };
  simLogs.push(entry);
  if (simLogs.length > MAX_LOGS) {
    simLogs.shift();
  }
  logsCount.value = simLogs.length;
}

function resetSimulation() {
  clearLogs();
  initPhysics();
  logFrame();
  updateChart();
}

// Compute triangle-wave bounce position between -HALF_MIRROR_GAP and +HALF_MIRROR_GAP
function photonBounceY(halfTripProgress: number): {
  y: number;
  halfIndex: number;
  frac: number;
  goingUp: boolean;
} {
  const halfIndex = Math.floor(halfTripProgress);
  const frac = halfTripProgress - halfIndex;
  const goingUp = halfIndex % 2 === 0;
  const y = goingUp
    ? -HALF_MIRROR_GAP + frac * MIRROR_SEPARATION
    : HALF_MIRROR_GAP - frac * MIRROR_SEPARATION;
  return { y, halfIndex, frac, goingUp };
}

function updateTrailLine(
  points: THREE.Vector3[],
  arr: Float32Array | null,
  line: THREE.Line | null,
  visible: boolean,
) {
  if (!arr || !line) return;
  line.visible = visible && points.length > 1;
  if (!line.visible) return;
  for (let i = 0; i < points.length; i++) {
    const p = points[i]!;
    arr[i * 3] = p.x;
    arr[i * 3 + 1] = p.y;
    arr[i * 3 + 2] = p.z;
  }
  const attr = line.geometry.getAttribute("position") as THREE.BufferAttribute;
  attr.needsUpdate = true;
  line.geometry.setDrawRange(0, points.length);
}

function updateTriangleVisual(dirSign: number, movingLaneZ: number, force = false) {
  if (!triangleGroup || !triHypLine || !triVertLine || !triHorizLine || !triFillMesh || !triRightAngleLine) {
    return;
  }

  const b = beta.value;
  triangleGroup.visible = showTriangle.value && b > 0.02;
  if (!triangleGroup.visible) return;

  const g = gamma.value;
  const rawHoriz = b * g * MIRROR_SEPARATION;
  // Fit smoothly inside viewport at extreme γ (e.g. 0.98c where βγ ≈ 4.93) while keeping true angle!
  const maxVisualW = 9.2;
  const scale = rawHoriz > maxVisualW ? maxVisualW / rawHoriz : 1.0;
  cycleVisualScale = scale;

  const drawH = MIRROR_SEPARATION * scale;
  const drawW = rawHoriz * scale;

  const key = `${observerFrame.value}:${b.toFixed(3)}:${isZh.value}`;
  if (!force && key === triLastKey) return;
  triLastKey = key;

  // Anchor triangle centered horizontally right behind the moving lane
  const x0 = -dirSign * (drawW / 2);
  const x1 = dirSign * (drawW / 2);
  const y0 = -HALF_MIRROR_GAP;
  const y1 = y0 + drawH;
  const z = movingLaneZ - 0.85;

  // Update fill mesh (right angle at (x0, y1))
  const fillArr = (triFillMesh.geometry.getAttribute("position") as THREE.BufferAttribute).array as Float32Array;
  fillArr[0] = x0; fillArr[1] = y0; fillArr[2] = z;
  fillArr[3] = x1; fillArr[4] = y1; fillArr[5] = z;
  fillArr[6] = x0; fillArr[7] = y1; fillArr[8] = z;
  triFillMesh.geometry.getAttribute("position").needsUpdate = true;

  // Hypotenuse: cΔt/2 from (x0, y0) to (x1, y1)
  const hArr = (triHypLine.geometry.getAttribute("position") as THREE.BufferAttribute).array as Float32Array;
  hArr[0] = x0; hArr[1] = y0; hArr[2] = z + 0.02;
  hArr[3] = x1; hArr[4] = y1; hArr[5] = z + 0.02;
  triHypLine.geometry.getAttribute("position").needsUpdate = true;

  // Vertical leg: cΔt0/2 from (x0, y0) to (x0, y1)
  const vArr = (triVertLine.geometry.getAttribute("position") as THREE.BufferAttribute).array as Float32Array;
  vArr[0] = x0; vArr[1] = y0; vArr[2] = z + 0.02;
  vArr[3] = x0; vArr[4] = y1; vArr[5] = z + 0.02;
  triVertLine.geometry.getAttribute("position").needsUpdate = true;

  // Horizontal leg: vΔt/2 from (x0, y1) to (x1, y1)
  const xArr = (triHorizLine.geometry.getAttribute("position") as THREE.BufferAttribute).array as Float32Array;
  xArr[0] = x0; xArr[1] = y1; xArr[2] = z + 0.02;
  xArr[3] = x1; xArr[4] = y1; xArr[5] = z + 0.02;
  triHorizLine.geometry.getAttribute("position").needsUpdate = true;

  // Right-angle corner square at (x0, y1)
  const sq = Math.min(0.32, drawH * 0.2, Math.max(0.12, drawW * 0.2));
  const raArr = (triRightAngleLine.geometry.getAttribute("position") as THREE.BufferAttribute).array as Float32Array;
  raArr[0] = x0 + dirSign * sq; raArr[1] = y1; raArr[2] = z + 0.03;
  raArr[3] = x0 + dirSign * sq; raArr[4] = y1 - sq; raArr[5] = z + 0.03;
  raArr[6] = x0; raArr[7] = y1 - sq; raArr[8] = z + 0.03;
  triRightAngleLine.geometry.getAttribute("position").needsUpdate = true;

  // Floating sprite labels
  if (triLabelHyp && triLabelVert && triLabelHoriz && triLabelAngle) {
    setSpriteText(triLabelHyp, `cΔt/2 = ${g.toFixed(2)}H`, "#f0abfc", "rgba(232,121,249,0.7)");
    setSpriteText(triLabelVert, `cΔt₀/2 = H`, "#67e8f9", "rgba(34,211,238,0.7)");
    setSpriteText(triLabelHoriz, `vΔt/2 = ${(b * g).toFixed(2)}H`, "#6ee7b7", "rgba(52,211,153,0.7)");
    setSpriteText(triLabelAngle, `θ = ${pathAngleDeg.value.toFixed(1)}°`, "#fde68a", "rgba(251,191,36,0.65)");

    triLabelHyp.position.set((x0 + x1) / 2 + dirSign * 0.45, (y0 + y1) / 2 - 0.36, z + 0.08);
    triLabelVert.position.set(x0 - dirSign * 1.45, (y0 + y1) / 2, z + 0.08);
    triLabelHoriz.position.set((x0 + x1) / 2, y1 + 0.42, z + 0.08);
    triLabelAngle.position.set(x0 + dirSign * 0.65, y0 + 0.32, z + 0.08);
  }
}

function stepSimulation(dt: number) {
  const b = beta.value;
  const g = gamma.value;
  const vVis = b * C_VISUAL;

  if (isRunning.value) {
    const scaledDt = dt * timeScale.value;
    observerTime.value += scaledDt;
    movingProperTime.value = observerTime.value / g;

    // Move the moving reference object horizontally
    const dir = observerFrame.value === "earth" ? 1 : -1;
    movingObjX += dir * vVis * scaledDt;

    // Wrap smoothly if outside track span
    if (movingObjX > TRACK_HALF_SPAN) {
      movingObjX = -TRACK_HALF_SPAN;
      cycleOriginX = movingObjX;
      if (observerFrame.value === "earth") shipTrailPoints = [];
      else earthTrailPoints = [];
    } else if (movingObjX < -TRACK_HALF_SPAN) {
      movingObjX = TRACK_HALF_SPAN;
      cycleOriginX = movingObjX;
      if (observerFrame.value === "earth") shipTrailPoints = [];
      else earthTrailPoints = [];
    }

    // Parallax scrolling background beacons/asteroids opposite to relative motion
    if (b > 0.001) {
      const bgSpeed = observerFrame.value === "earth" ? -vVis * 0.45 : vVis * 0.45;
      for (const m of scrollingMarkers) {
        m.position.x += bgSpeed * scaledDt;
        if (m.position.x < -16) m.position.x += 32;
        if (m.position.x > 16) m.position.x -= 32;
      }
    }

    // Rotate miniature Earth globe slowly
    if (earthGlobeMesh) {
      earthGlobeMesh.rotation.y += scaledDt * 0.25;
    }

    // Subtle thruster flame flicker
    const flicker = 0.85 + Math.sin(observerTime.value * 28) * 0.2 + b * 0.55;
    for (const fl of shipThrusterFlames) {
      fl.scale.set(1, flicker, 1);
      fl.visible = b > 0.02 || observerFrame.value === "earth";
    }
  }

  // Exact light-clock photon positions
  const statBounce = photonBounceY(observerTime.value);
  const movBounce = photonBounceY(movingProperTime.value);

  // Trigger mirror flashes & tick counts on bounce transitions
  if (statBounce.halfIndex > lastStatHalfTrip) {
    lastStatHalfTrip = statBounce.halfIndex;
    stationaryTicks.value = Math.floor(statBounce.halfIndex / 2);
    if (statBounce.halfIndex % 2 === 1) statFlashTopAlpha = 1.0;
    else statFlashBotAlpha = 1.0;
  }
  if (movBounce.halfIndex > lastMovHalfTrip) {
    lastMovHalfTrip = movBounce.halfIndex;
    movingTicks.value = Math.floor(movBounce.halfIndex / 2);
    if (movBounce.halfIndex % 2 === 1) movFlashTopAlpha = 1.0;
    else movFlashBotAlpha = 1.0;
  }

  // Decay flash ring opacities
  statFlashTopAlpha = Math.max(0, statFlashTopAlpha - dt * 2.8);
  statFlashBotAlpha = Math.max(0, statFlashBotAlpha - dt * 2.8);
  movFlashTopAlpha = Math.max(0, movFlashTopAlpha - dt * 2.8);
  movFlashBotAlpha = Math.max(0, movFlashBotAlpha - dt * 2.8);

  const lScale = showLengthContraction.value ? lengthFactor.value : 1.0;
  const earthIsStationary = observerFrame.value === "earth";
  const dirSign = earthIsStationary ? 1 : -1;

  if (earthAssembly && earthBodyGroup && shipAssembly && shipBodyGroup) {
    if (earthIsStationary) {
      earthAssembly.position.set(0, 0, STATIONARY_LANE_Z);
      earthBodyGroup.scale.set(1, 1, 1);
      if (earthGhostBox) earthGhostBox.visible = false;

      shipAssembly.position.set(movingObjX, 0, MOVING_LANE_Z);
      shipBodyGroup.scale.set(lScale, 1, 1);
      if (shipGhostBox) shipGhostBox.visible = showLengthContraction.value && b > 0.02;
    } else {
      shipAssembly.position.set(0, 0, MOVING_LANE_Z);
      shipBodyGroup.scale.set(1, 1, 1);
      if (shipGhostBox) shipGhostBox.visible = false;

      earthAssembly.position.set(movingObjX, 0, STATIONARY_LANE_Z);
      earthBodyGroup.scale.set(lScale, 1, 1);
      if (earthGhostBox) earthGhostBox.visible = showLengthContraction.value && b > 0.02;
    }
  }

  // Position photons
  const earthX = earthIsStationary ? 0 : movingObjX;
  const earthY = earthIsStationary ? statBounce.y : movBounce.y;
  const shipX = earthIsStationary ? movingObjX : 0;
  const shipY = earthIsStationary ? movBounce.y : statBounce.y;

  if (earthPhoton) earthPhoton.position.set(earthX, earthY, STATIONARY_LANE_Z + 0.15);
  if (shipPhoton) shipPhoton.position.set(shipX, shipY, MOVING_LANE_Z + 0.15);

  // Update mirror hit flash rings
  if (earthFlashTop && earthFlashBottom && shipFlashTop && shipFlashBottom) {
    const eTop = earthIsStationary ? statFlashTopAlpha : movFlashTopAlpha;
    const eBot = earthIsStationary ? statFlashBotAlpha : movFlashBotAlpha;
    const sTop = earthIsStationary ? movFlashTopAlpha : statFlashTopAlpha;
    const sBot = earthIsStationary ? movFlashBotAlpha : statFlashBotAlpha;
    (earthFlashTop.material as THREE.MeshBasicMaterial).opacity = eTop;
    (earthFlashBottom.material as THREE.MeshBasicMaterial).opacity = eBot;
    (shipFlashTop.material as THREE.MeshBasicMaterial).opacity = sTop;
    (shipFlashBottom.material as THREE.MeshBasicMaterial).opacity = sBot;
  }

  // Record glowing trails
  if (isRunning.value) {
    earthTrailPoints.push(new THREE.Vector3(earthX, earthY, STATIONARY_LANE_Z + 0.12));
    if (earthTrailPoints.length > MAX_TRAIL_POINTS) earthTrailPoints.shift();

    shipTrailPoints.push(new THREE.Vector3(shipX, shipY, MOVING_LANE_Z + 0.12));
    if (shipTrailPoints.length > MAX_TRAIL_POINTS) shipTrailPoints.shift();
  }
  updateTrailLine(earthTrailPoints, earthTrailPositions, earthTrailLine, showTrail.value);
  updateTrailLine(shipTrailPoints, shipTrailPositions, shipTrailLine, showTrail.value);

  // Update Pythagorean right triangle overlay
  updateTriangleVisual(dirSign, earthIsStationary ? MOVING_LANE_Z : STATIONARY_LANE_Z);

  // Update clock dial textures every 2 frames for crisp 30Hz readout
  if (frameCounter % 2 === 0 && earthClockCtx && earthClockTexture && shipClockCtx && shipClockTexture) {
    const earthLabel = earthIsStationary
      ? ui.value.clockStationaryLabelEarth
      : ui.value.clockMovingLabelShip;
    const shipLabel = earthIsStationary
      ? ui.value.clockMovingLabelEarth
      : ui.value.clockStationaryLabelShip;

    drawClockPanel(
      earthClockCtx,
      earthClockTexture,
      earthLabel,
      earthIsStationary ? observerTime.value : movingProperTime.value,
      earthIsStationary,
      "#22d3ee",
      earthIsStationary ? stationaryTicks.value : movingTicks.value,
    );
    drawClockPanel(
      shipClockCtx,
      shipClockTexture,
      shipLabel,
      earthIsStationary ? movingProperTime.value : observerTime.value,
      !earthIsStationary,
      "#fbbf24",
      earthIsStationary ? movingTicks.value : stationaryTicks.value,
    );
  }

  // Gentle starfield drift
  if (starField) {
    starField.rotation.y += dt * 0.004;
  }

  // Data logging & throttled chart redraw
  if (isRunning.value) {
    frameCounter++;
    if (frameCounter % 4 === 0) {
      logFrame();
      if (selectedChartMode.value === "clocks") {
        updateChart();
      }
    }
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

// --- Chart.js Setup ---
function buildBetaCurvePoints(mode: "gamma" | "contraction") {
  const pts: Array<{ x: number; y: number }> = [];
  const samples = 100;
  for (let i = 0; i <= samples; i++) {
    const x = i * 0.0099; // 0.000 -> 0.990
    const y = mode === "gamma" ? 1 / Math.sqrt(1 - x * x) : Math.sqrt(1 - x * x);
    pts.push({ x: Number(x.toFixed(4)), y: Number(y.toFixed(4)) });
  }
  return pts;
}

function initChart() {
  if (!chartCanvas.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  chartInstance = new Chart(chartCanvas.value, {
    type: "line",
    data: {
      datasets: [],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      parsing: false,
      interaction: { mode: "nearest", intersect: false },
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 12, font: { size: 11 } },
        },
      },
      scales: {
        x: {
          type: "linear",
          title: { display: true, text: "", font: { size: 11 } },
          ticks: { font: { size: 10 } },
        },
        y: {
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
  const mode = selectedChartMode.value;
  const curBeta = beta.value;
  const curGamma = gamma.value;
  const curL = lengthFactor.value;

  if (mode === "gamma") {
    chartInstance.data.datasets = [
      {
        label: ui.value.chartGammaLabel,
        data: buildBetaCurvePoints("gamma"),
        borderColor: "#8b5cf6",
        backgroundColor: "rgba(139, 92, 246, 0.14)",
        borderWidth: 2,
        pointRadius: 0,
        fill: true,
        tension: 0.2,
      },
      {
        label: ui.value.chartCurrentLabel,
        data: [{ x: Number(curBeta.toFixed(4)), y: Number(curGamma.toFixed(4)) }],
        borderColor: "#f59e0b",
        backgroundColor: "#f59e0b",
        pointRadius: 6,
        pointHoverRadius: 7,
        showLine: false,
      },
    ];
    if (chartInstance.options.scales?.x) {
      chartInstance.options.scales.x.min = 0;
      chartInstance.options.scales.x.max = 1;
      (chartInstance.options.scales.x as any).title.text = ui.value.chartGammaAxisX;
    }
    if (chartInstance.options.scales?.y) {
      chartInstance.options.scales.y.min = 1;
      chartInstance.options.scales.y.max = Math.max(8, Math.ceil(curGamma + 1));
      (chartInstance.options.scales.y as any).title.text = ui.value.chartGammaAxisY;
    }
  } else if (mode === "contraction") {
    chartInstance.data.datasets = [
      {
        label: ui.value.chartContractionLabel,
        data: buildBetaCurvePoints("contraction"),
        borderColor: "#06b6d4",
        backgroundColor: "rgba(6, 182, 212, 0.14)",
        borderWidth: 2,
        pointRadius: 0,
        fill: true,
        tension: 0.2,
      },
      {
        label: ui.value.chartCurrentLabel,
        data: [{ x: Number(curBeta.toFixed(4)), y: Number(curL.toFixed(4)) }],
        borderColor: "#f59e0b",
        backgroundColor: "#f59e0b",
        pointRadius: 6,
        showLine: false,
      },
    ];
    if (chartInstance.options.scales?.x) {
      chartInstance.options.scales.x.min = 0;
      chartInstance.options.scales.x.max = 1;
      (chartInstance.options.scales.x as any).title.text = ui.value.chartGammaAxisX;
    }
    if (chartInstance.options.scales?.y) {
      chartInstance.options.scales.y.min = 0;
      chartInstance.options.scales.y.max = 1.05;
      (chartInstance.options.scales.y as any).title.text = ui.value.chartContractionAxisY;
    }
  } else {
    const tPts = simLogs.map((row) => ({ x: row.observer_time_s, y: row.observer_time_s }));
    const tauPts = simLogs.map((row) => ({ x: row.observer_time_s, y: row.moving_proper_time_s }));
    chartInstance.data.datasets = [
      {
        label: ui.value.chartClockStationary,
        data: tPts,
        borderColor: "#06b6d4",
        borderWidth: 2,
        pointRadius: 0,
      },
      {
        label: ui.value.chartClockMoving,
        data: tauPts,
        borderColor: "#f59e0b",
        borderWidth: 2,
        pointRadius: 0,
      },
    ];
    const maxT = Math.max(4, Math.ceil(observerTime.value));
    if (chartInstance.options.scales?.x) {
      chartInstance.options.scales.x.min = 0;
      chartInstance.options.scales.x.max = maxT;
      (chartInstance.options.scales.x as any).title.text = ui.value.chartClocksAxisX;
    }
    if (chartInstance.options.scales?.y) {
      chartInstance.options.scales.y.min = 0;
      chartInstance.options.scales.y.max = maxT;
      (chartInstance.options.scales.y as any).title.text = ui.value.chartClocksAxisY;
    }
  }

  chartInstance.update("none");
}

function downloadCSV(filename: string, headers: string[], rows: Array<Array<string | number>>) {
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
  const mode = selectedChartMode.value;
  if (mode === "gamma") {
    const pts = buildBetaCurvePoints("gamma");
    downloadCSV(
      "special-relativity-gamma.csv",
      ["beta_v_over_c", "lorentz_gamma"],
      pts.map((p) => [p.x, p.y]),
    );
  } else if (mode === "contraction") {
    const pts = buildBetaCurvePoints("contraction");
    downloadCSV(
      "special-relativity-length-contraction.csv",
      ["beta_v_over_c", "L_over_L0"],
      pts.map((p) => [p.x, p.y]),
    );
  } else {
    downloadCSV(
      "special-relativity-clock-comparison.csv",
      ["observer_time_s", "moving_proper_time_s"],
      simLogs.map((r) => [r.observer_time_s, r.moving_proper_time_s]),
    );
  }
}

function exportLogsToCSV() {
  downloadCSV(
    "special-relativity-simulation-log.csv",
    [
      "time_s",
      "frame",
      "beta_v_over_c",
      "gamma",
      "observer_time_s",
      "moving_proper_time_s",
      "length_ratio_L_over_L0",
      "contracted_length_m",
      "stationary_ticks",
      "moving_ticks",
      "ray_angle_deg",
    ],
    simLogs.map((r) => [
      r.time_s,
      r.frame,
      r.beta,
      r.gamma,
      r.observer_time_s,
      r.moving_proper_time_s,
      r.length_ratio,
      r.contracted_length_m,
      r.stationary_ticks,
      r.moving_ticks,
      r.ray_angle_deg,
    ]),
  );
}

// --- Sidebar Resizing (Desktop only) ---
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
  if (chartInstance) {
    chartInstance.resize();
  }
}

// Watchers
watch(selectedChartMode, () => updateChart());
watch(locale, () => {
  triLastKey = "";
  updateTriangleVisual(observerFrame.value === "earth" ? 1 : -1, observerFrame.value === "earth" ? MOVING_LANE_Z : STATIONARY_LANE_Z, true);
  updateChart();
});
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
  logFrame();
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

  earthClockTexture?.dispose();
  shipClockTexture?.dispose();

  controls?.dispose();
  controls = null;

  if (scene) {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && "map" in m && m.map) {
            (m.map as THREE.Texture).dispose();
          }
          m?.dispose();
        }
      }
      if (obj instanceof THREE.Sprite) {
        obj.material.map?.dispose();
        obj.material.dispose();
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
/* Ensure smooth touch orbit gestures inside simulation canvas */
canvas {
  user-select: none;
  -webkit-user-select: none;
}
</style>
