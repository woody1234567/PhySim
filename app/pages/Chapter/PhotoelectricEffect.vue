<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Photoelectric Tube Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#07101f]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
      ></canvas>

      <!-- Client Loading Placeholder -->
      <div
        v-if="!isClient"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#07101f] text-slate-200"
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
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[235px]"
        >
          <div
            class="font-bold text-cyan-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon
              name="lucide:zap"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.statusLabel }}</span>
            <span :class="statusColorClass" class="font-semibold text-right">
              {{ statusText }}
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">λ / hf</span>
            <span class="flex items-center gap-1.5" :style="{ color: photonUiHex }">
              {{ wavelengthNm }} nm · {{ physics.photonEv.toFixed(2) }} eV
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-cyan-300">
            <span>K<sub>max</sub></span>
            <span>{{ physics.kMaxEv.toFixed(2) }} eV</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-amber-300">
              <span>W<sub>0</sub> ({{ currentMetalShort }})</span>
              <span>{{ workFunctionEv.toFixed(2) }} eV</span>
            </div>
            <div class="flex justify-between gap-4 text-emerald-300">
              <span>V / V<sub>s</sub></span>
              <span>
                {{ formatSigned(voltageV, 2) }} V /
                {{ physics.canEmit ? `${physics.stoppingV.toFixed(2)} V` : "—" }}
              </span>
            </div>
            <div class="flex justify-between gap-4 text-sky-300">
              <span>I</span>
              <span>{{ physics.currentMicroA.toFixed(2) }} μA</span>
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
              showFieldLines
                ? 'btn-info border-info'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleFieldTitle"
            @click="showFieldLines = !showFieldLines"
          >
            <Icon name="lucide:arrow-right-left" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.fieldLines }}</span>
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
        <!-- Orbit hint (Desktop / Tablet) -->
        <div
          class="hidden sm:flex items-center gap-1.5 rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-3 py-1.5 text-[11px] border border-white/10 shadow-lg"
        >
          <Icon name="lucide:move-3d" class="h-3.5 w-3.5 text-cyan-400" />
          <span>{{ ui.orbitHint }}</span>
        </div>

        <!-- Dynamic Regime Notice Badge -->
        <div
          class="rounded-xl backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2 font-mono text-[10px] sm:text-xs shadow-lg border flex items-center gap-1.5 max-w-full sm:mx-auto"
          :class="statusNotice.className"
        >
          <Icon :name="statusNotice.icon" class="h-3.5 w-3.5 shrink-0" />
          <span class="truncate">{{ statusNotice.text }}</span>
        </div>

        <!-- Legend -->
        <div
          class="hidden md:flex items-center gap-3 rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-3 py-1.5 text-[11px] border border-white/10 shadow-lg self-start sm:self-end sm:ml-auto"
        >
          <span class="flex items-center gap-1.5">
            <span
              class="inline-block h-2 w-2 rounded-full"
              :style="{ backgroundColor: photonUiHex }"
            ></span>
            {{ ui.legendPhoton }}
          </span>
          <span class="flex items-center gap-1.5">
            <span class="inline-block h-2 w-2 rounded-full bg-cyan-300"></span>
            {{ ui.legendElectron }}
          </span>
          <span
            v-if="showFieldLines && Math.abs(voltageV) > 0.05"
            class="flex items-center gap-1.5"
            :class="voltageV > 0 ? 'text-emerald-300' : 'text-rose-300'"
          >
            <Icon name="lucide:move-right" class="h-3 w-3" />
            E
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
              <Icon name="lucide:zap" class="h-5 w-5 text-primary" />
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
                  formula="K_{\max} = hf - W_0 = \frac{hc}{\lambda} - W_0"
                />
              </div>
              <p class="text-xs text-base-content/75">
                {{ ui.helpEinsteinNote }}
              </p>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="hf_0 = W_0, \qquad \lambda_0 = \frac{hc}{W_0}"
                />
              </div>
              <p class="text-xs text-base-content/75">
                {{ ui.helpThresholdNote }}
              </p>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="eV_s = K_{\max} = \frac{1}{2} m_e v_{\max}^2"
                />
              </div>
              <p class="text-xs text-base-content/75">
                {{ ui.helpStoppingNote }}
              </p>
            </div>

            <div class="space-y-2">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:mouse-pointer-click" class="h-4 w-4 text-secondary" />
                {{ ui.helpControlsTitle }}
              </h4>
              <ul class="list-disc pl-5 space-y-1 text-base-content/85">
                <li v-for="(item, idx) in ui.helpControls" :key="idx">
                  {{ item }}
                </li>
              </ul>
            </div>

            <div class="space-y-2">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:lightbulb" class="h-4 w-4 text-amber-500" />
                {{ ui.helpExperimentsTitle }}
              </h4>
              <ul class="list-disc pl-5 space-y-1 text-base-content/85">
                <li v-for="(item, idx) in ui.helpExperiments" :key="idx">
                  {{ item }}
                </li>
              </ul>
            </div>

            <div class="rounded-lg bg-info/10 border border-info/25 p-3 text-xs text-base-content/80 flex items-start gap-2">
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
            <!-- Scenario Presets -->
            <div class="space-y-1.5">
              <div
                class="text-[11px] font-semibold uppercase tracking-wider text-base-content/60"
              >
                {{ ui.presetsLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="preset in scenarioPresets"
                  :key="preset.id"
                  type="button"
                  class="btn btn-outline border-base-300 hover:btn-primary text-[11px] h-7 lg:h-6 min-h-0 px-2 justify-start gap-1 font-normal"
                  :class="
                    activePresetId === preset.id
                      ? 'btn-primary text-primary-content border-primary'
                      : ''
                  "
                  @click="applyPreset(preset)"
                >
                  <Icon :name="preset.icon" class="h-3 w-3 shrink-0" />
                  <span class="truncate">{{ l(preset.label) }}</span>
                </button>
              </div>
            </div>

            <!-- Wavelength & Frequency -->
            <div class="space-y-1.5 pt-2 border-t border-base-200">
              <div class="flex justify-between items-center text-xs">
                <label class="font-semibold flex items-center gap-1.5">
                  {{ ui.wavelengthLabel }}
                  <span class="badge badge-xs font-mono" :class="bandBadgeClass">
                    {{ spectrumBandLabel }}
                  </span>
                </label>
                <span class="font-mono font-bold flex items-center gap-1.5">
                  <span
                    class="inline-block h-2.5 w-2.5 rounded-full border border-base-content/20"
                    :style="{ backgroundColor: photonUiHex }"
                  ></span>
                  {{ wavelengthNm }} nm
                </span>
              </div>
              <input
                v-model.number="wavelengthNm"
                type="range"
                min="100"
                max="850"
                step="5"
                class="range range-sm lg:range-xs w-full spectrum-range"
                @input="activePresetId = ''"
              />
              <div class="flex justify-between text-[10px] font-mono text-base-content/65">
                <span>f = {{ (physics.freqHz / 1e14).toFixed(2) }} ×10¹⁴ Hz</span>
                <span>hf = {{ physics.photonEv.toFixed(2) }} eV</span>
              </div>
              <div class="flex flex-wrap gap-1 pt-0.5">
                <button
                  v-for="wl in quickWavelengths"
                  :key="wl.nm"
                  type="button"
                  class="btn btn-ghost bg-base-200 hover:bg-base-300 h-7 lg:h-6 min-h-0 px-1.5 text-[10px] font-mono"
                  @click="setWavelength(wl.nm)"
                >
                  {{ wl.label }}
                </button>
              </div>
            </div>

            <!-- Light Intensity -->
            <div class="space-y-1 pt-2 border-t border-base-200">
              <div class="flex justify-between items-center text-xs">
                <label class="font-semibold flex items-center gap-1">
                  <Icon name="lucide:sun" class="h-3.5 w-3.5 text-amber-500" />
                  {{ ui.intensityLabel }}
                </label>
                <span class="font-mono font-bold text-amber-600 dark:text-amber-400">
                  {{ intensity }}%
                </span>
              </div>
              <input
                v-model.number="intensity"
                type="range"
                min="0"
                max="100"
                step="5"
                class="range range-warning range-sm lg:range-xs w-full"
                @input="activePresetId = ''"
              />
            </div>

            <!-- Target Metal & Work Function -->
            <div class="space-y-1.5 pt-2 border-t border-base-200">
              <div class="flex justify-between items-center text-xs">
                <label class="font-semibold">{{ ui.metalLabel }}</label>
                <span class="font-mono font-bold text-primary">
                  W₀ = {{ workFunctionEv.toFixed(2) }} eV
                </span>
              </div>
              <select
                v-model="selectedMetalId"
                class="select select-bordered select-sm lg:select-xs w-full"
                @change="onMetalSelect"
              >
                <option
                  v-for="metal in metals"
                  :key="metal.id"
                  :value="metal.id"
                >
                  {{ l(metal.name) }} ({{ metal.symbol }}) — {{ metal.workFunctionEv.toFixed(2) }} eV
                </option>
                <option value="custom">{{ ui.customMetal }}</option>
              </select>
              <input
                v-model.number="workFunctionEv"
                type="range"
                min="1.5"
                max="7.0"
                step="0.05"
                class="range range-primary range-sm lg:range-xs w-full"
                @input="onCustomWorkFunction"
              />
              <div class="flex justify-between text-[10px] font-mono text-base-content/65">
                <span>f₀ = {{ (physics.thresholdFreqHz / 1e14).toFixed(2) }} ×10¹⁴ Hz</span>
                <span>λ₀ = {{ physics.thresholdLambdaNm.toFixed(0) }} nm</span>
              </div>
            </div>

            <!-- External Voltage -->
            <div class="space-y-1.5 pt-2 border-t border-base-200">
              <div class="flex justify-between items-center text-xs">
                <label class="font-semibold flex items-center gap-1">
                  {{ ui.voltageLabel }}
                  <span class="font-mono text-base-content/65">(V)</span>
                </label>
                <span
                  class="font-mono font-bold"
                  :class="
                    voltageV > 0.01
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : voltageV < -0.01
                        ? 'text-rose-500'
                        : 'text-base-content/80'
                  "
                >
                  {{ formatSigned(voltageV, 2) }} V
                </span>
              </div>
              <input
                v-model.number="voltageV"
                type="range"
                :min="-voltageAxisLimit"
                :max="voltageAxisLimit"
                step="0.05"
                class="range range-sm lg:range-xs w-full"
                :class="voltageV < -0.01 ? 'range-error' : 'range-accent'"
                @input="activePresetId = ''"
              />
              <div class="flex flex-wrap gap-1 pt-0.5">
                <button
                  v-if="physics.canEmit"
                  type="button"
                  class="btn btn-error btn-soft h-7 lg:h-6 min-h-0 px-2 text-[10px] font-mono"
                  :title="ui.jumpStoppingTitle"
                  @click="jumpToStoppingPotential"
                >
                  -V<sub>s</sub> ({{ (-physics.stoppingV).toFixed(2) }} V)
                </button>
                <button
                  type="button"
                  class="btn btn-ghost bg-base-200 hover:bg-base-300 h-7 lg:h-6 min-h-0 px-2 text-[10px] font-mono"
                  @click="setVoltage(0)"
                >
                  0 V
                </button>
                <button
                  type="button"
                  class="btn btn-ghost bg-base-200 hover:bg-base-300 h-7 lg:h-6 min-h-0 px-2 text-[10px] font-mono"
                  @click="setVoltage(2)"
                >
                  +2 V
                </button>
                <button
                  type="button"
                  class="btn btn-ghost bg-base-200 hover:bg-base-300 h-7 lg:h-6 min-h-0 px-2 text-[10px] font-mono"
                  @click="setVoltage(5)"
                >
                  +5 V
                </button>
              </div>
            </div>

            <!-- Visual Toggles -->
            <div class="grid grid-cols-2 gap-2 pt-2 border-t border-base-200 text-xs">
              <label class="flex items-center justify-between gap-1 cursor-pointer">
                <span class="truncate">{{ ui.fieldLines }}</span>
                <input
                  v-model="showFieldLines"
                  type="checkbox"
                  class="toggle toggle-info toggle-xs"
                />
              </label>
              <label class="flex items-center justify-between gap-1 cursor-pointer">
                <span class="truncate">{{ ui.electronTrails }}</span>
                <input
                  v-model="showTrails"
                  type="checkbox"
                  class="toggle toggle-accent toggle-xs"
                />
              </label>
              <label class="flex items-center justify-between gap-1 cursor-pointer">
                <span class="truncate">{{ ui.wavePackets }}</span>
                <input
                  v-model="showWavePackets"
                  type="checkbox"
                  class="toggle toggle-secondary toggle-xs"
                />
              </label>
              <label class="flex items-center justify-between gap-1 cursor-pointer">
                <span class="truncate">{{ ui.labels3d }}</span>
                <input
                  v-model="showLabels3D"
                  type="checkbox"
                  class="toggle toggle-primary toggle-xs"
                />
              </label>
            </div>

            <!-- Playback & Reset -->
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
                class="btn btn-primary btn-sm lg:btn-xs flex-1 gap-1"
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
            <!-- Chart Mode Switch -->
            <div class="grid grid-cols-3 gap-1">
              <button
                type="button"
                class="btn h-7 lg:h-6 min-h-0 text-[11px] px-1"
                :class="
                  chartMode === 'iv'
                    ? 'btn-secondary'
                    : 'btn-ghost bg-base-200'
                "
                @click="chartMode = 'iv'"
              >
                {{ ui.chartModeIV }}
              </button>
              <button
                type="button"
                class="btn h-7 lg:h-6 min-h-0 text-[11px] px-1"
                :class="
                  chartMode === 'energy'
                    ? 'btn-secondary'
                    : 'btn-ghost bg-base-200'
                "
                @click="chartMode = 'energy'"
              >
                {{ ui.chartModeEnergy }}
              </button>
              <button
                type="button"
                class="btn h-7 lg:h-6 min-h-0 text-[11px] px-1"
                :class="
                  chartMode === 'kf'
                    ? 'btn-secondary'
                    : 'btn-ghost bg-base-200'
                "
                @click="chartMode = 'kf'"
              >
                {{ ui.chartModeKF }}
              </button>
            </div>

            <!-- Pin Reference Curve Controls (I-V mode) -->
            <div
              v-if="chartMode === 'iv'"
              class="flex items-center justify-between gap-1.5"
            >
              <button
                type="button"
                class="btn btn-outline btn-secondary h-7 lg:h-6 min-h-0 text-[11px] flex-1 gap-1"
                @click="pinReferenceCurve"
              >
                <Icon name="lucide:pin" class="h-3 w-3" />
                {{ pinnedRef ? ui.updateRefCurve : ui.pinRefCurve }}
              </button>
              <button
                v-if="pinnedRef"
                type="button"
                class="btn btn-ghost bg-base-200 h-7 lg:h-6 min-h-0 px-2 text-[11px]"
                :title="ui.clearRefCurve"
                @click="pinnedRef = null"
              >
                <Icon name="lucide:x" class="h-3 w-3" />
              </button>
            </div>

            <div
              v-if="chartMode === 'iv' && pinnedRef"
              class="text-[10px] font-mono text-base-content/70 bg-base-200 rounded-md px-2 py-1 flex items-center justify-between"
            >
              <span>{{ ui.refBadge }}: {{ pinnedRef.wavelengthNm }} nm, {{ pinnedRef.intensity }}%</span>
              <span>{{ pinnedRef.metalSymbol }}</span>
            </div>

            <div class="h-60 sm:h-64 lg:h-52 w-full">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <p class="text-[11px] text-base-content/70 leading-snug">
              {{ chartHint }}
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
            <!-- Mini Energy Comparison Bar (hf vs W0 + Kmax) -->
            <div class="rounded-lg bg-base-200 p-2 space-y-1.5">
              <div class="flex justify-between items-center text-[11px] font-semibold">
                <span>{{ ui.energyBalanceTitle }}</span>
                <span
                  class="font-mono"
                  :class="physics.canEmit ? 'text-cyan-500' : 'text-error'"
                >
                  {{
                    physics.canEmit
                      ? `hf > W₀`
                      : `hf ≤ W₀`
                  }}
                </span>
              </div>
              <!-- Photon bar -->
              <div class="space-y-0.5">
                <div class="flex justify-between text-[10px] font-mono">
                  <span>hf</span>
                  <span>{{ physics.photonEv.toFixed(2) }} eV</span>
                </div>
                <div class="h-2.5 w-full rounded-full bg-base-300 overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all duration-100"
                    :style="{
                      width: `${Math.min(100, (physics.photonEv / energyBarMax) * 100)}%`,
                      backgroundColor: photonUiHex,
                    }"
                  ></div>
                </div>
              </div>
              <!-- W0 + Kmax stacked bar -->
              <div class="space-y-0.5">
                <div class="flex justify-between text-[10px] font-mono">
                  <span>W₀ + K<sub>max</sub></span>
                  <span>
                    {{ workFunctionEv.toFixed(2) }} + {{ physics.kMaxEv.toFixed(2) }} eV
                  </span>
                </div>
                <div class="h-2.5 w-full rounded-full bg-base-300 overflow-hidden flex">
                  <div
                    class="h-full bg-amber-500 transition-all duration-100"
                    :style="{
                      width: `${Math.min(100, (workFunctionEv / energyBarMax) * 100)}%`,
                    }"
                  ></div>
                  <div
                    v-if="physics.canEmit"
                    class="h-full bg-cyan-400 transition-all duration-100"
                    :style="{
                      width: `${Math.min(
                        100 - Math.min(100, (workFunctionEv / energyBarMax) * 100),
                        (physics.kMaxEv / energyBarMax) * 100,
                      )}%`,
                    }"
                  ></div>
                </div>
              </div>
            </div>

            <!-- Core Readout Grid -->
            <div class="grid grid-cols-2 gap-1.5 text-xs font-mono">
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataKmax }} (K<sub>max</sub>)
                </div>
                <div class="text-sm font-bold text-cyan-600 dark:text-cyan-400">
                  {{ physics.kMaxEv.toFixed(2) }} eV
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataStopping }} (V<sub>s</sub>)
                </div>
                <div class="text-sm font-bold text-rose-500">
                  {{ physics.canEmit ? `${physics.stoppingV.toFixed(2)} V` : "0.00 V" }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataCurrent }} (I)
                </div>
                <div class="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {{ physics.currentMicroA.toFixed(2) }} μA
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataVmax }} (v<sub>max</sub>)
                </div>
                <div class="text-sm font-bold text-sky-600 dark:text-sky-400">
                  {{ (physics.vMax / 1e5).toFixed(2) }} ×10⁵
                </div>
              </div>
            </div>

            <!-- Detailed Table -->
            <div
              class="rounded-lg bg-base-200/80 p-2 space-y-1 text-[11px] font-mono"
            >
              <div class="flex justify-between">
                <span class="text-base-content/70 font-sans">{{ ui.dataPhotonEnergy }}</span>
                <span>{{ physics.photonEv.toFixed(3) }} eV</span>
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/70 font-sans">{{ ui.dataWorkFunction }}</span>
                <span>{{ workFunctionEv.toFixed(3) }} eV</span>
              </div>
              <div class="flex justify-between border-t border-base-300 pt-1">
                <span class="text-base-content/70 font-sans">{{ ui.dataFreq }} (f)</span>
                <span>{{ (physics.freqHz / 1e14).toFixed(3) }} ×10¹⁴ Hz</span>
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/70 font-sans">{{ ui.dataThresholdFreq }} (f₀)</span>
                <span>{{ (physics.thresholdFreqHz / 1e14).toFixed(3) }} ×10¹⁴ Hz</span>
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/70 font-sans">{{ ui.dataThresholdWl }} (λ₀)</span>
                <span>{{ physics.thresholdLambdaNm.toFixed(1) }} nm</span>
              </div>
              <div class="flex justify-between border-t border-base-300 pt-1">
                <span class="text-base-content/70 font-sans">{{ ui.dataSaturation }} (I<sub>sat</sub>)</span>
                <span>{{ physics.saturationMicroA.toFixed(2) }} μA</span>
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/70 font-sans">{{ ui.dataActiveParticles }}</span>
                <span>{{ livePhotonCount }} γ / {{ liveElectronCount }} e⁻</span>
              </div>
            </div>

            <!-- Export CSV -->
            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full gap-1.5"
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
import type { ChartConfiguration } from "chart.js";
import type { LocalizedText } from "~/composables/useI18n";

type MobilePanelTab = "control" | "chart" | "data";
type ChartMode = "iv" | "energy" | "kf";

interface MetalDef {
  id: string;
  symbol: string;
  name: LocalizedText;
  workFunctionEv: number;
  color: string;
  roughness: number;
  metalness: number;
}

interface ScenarioPreset {
  id: string;
  label: LocalizedText;
  icon: string;
  metalId: string;
  wavelengthNm: number;
  intensity: number;
  voltageMode: "value" | "stopping";
  voltageV?: number;
}

interface PinnedCurve {
  wavelengthNm: number;
  intensity: number;
  workFunctionEv: number;
  metalSymbol: string;
  photonEv: number;
  stoppingV: number;
  saturationMicroA: number;
}

interface PhotonParticle {
  mesh: THREE.Group;
  t: number; // 0 (lamp) -> 1 (cathode)
  start: THREE.Vector3;
  end: THREE.Vector3;
  speed: number;
  waveOffset: number;
}

interface ElectronParticle {
  mesh: THREE.Mesh;
  trailLine: THREE.Line;
  trailPoints: THREE.Vector3[];
  u: number; // 0 (cathode) -> 1 (collector)
  y: number;
  z: number;
  vu: number; // normalized gap units / sec
  vy: number;
  vz: number;
  energyEv: number;
  maxSpeedRef: number;
}

interface FlashEffect {
  mesh: THREE.Mesh;
  age: number;
  duration: number;
}

// Physical constants
const HC_EV_NM = 1239.841984; // eV·nm
const H_EV_S = 4.135667696e-15; // eV·s
const C_M_S = 299792458; // m/s
const E_CHARGE = 1.602176634e-19; // C
const M_ELECTRON = 9.1093837015e-31; // kg

// Layout constants
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

// 3D Geometry constants
const TUBE_RADIUS = 1.65;
const CATHODE_X = -3.1;
const COLLECTOR_X = 3.1;
const GAP_LEN = COLLECTOR_X - CATHODE_X; // 6.2
const TUBE_Y = 1.8;
const LAMP_POS = new THREE.Vector3(-0.35, 5.15, 0.35);
const ELECTRON_SPEED_SCALE = 0.72; // gap-units / s / sqrt(eV)
const ZERO_V_COLLECTION_FRAC = 0.86;
const MAX_REF_CURRENT_UA = 12.0;

const metals: MetalDef[] = [
  {
    id: "cs",
    symbol: "Cs",
    name: { en: "Cesium", "zh-TW": "銫" },
    workFunctionEv: 2.14,
    color: "#e6d298",
    roughness: 0.25,
    metalness: 0.92,
  },
  {
    id: "na",
    symbol: "Na",
    name: { en: "Sodium", "zh-TW": "鈉" },
    workFunctionEv: 2.28,
    color: "#d9e1eb",
    roughness: 0.26,
    metalness: 0.9,
  },
  {
    id: "k",
    symbol: "K",
    name: { en: "Potassium", "zh-TW": "鉀" },
    workFunctionEv: 2.3,
    color: "#ced6e0",
    roughness: 0.32,
    metalness: 0.86,
  },
  {
    id: "ca",
    symbol: "Ca",
    name: { en: "Calcium", "zh-TW": "鈣" },
    workFunctionEv: 2.87,
    color: "#bfc7d1",
    roughness: 0.4,
    metalness: 0.78,
  },
  {
    id: "zn",
    symbol: "Zn",
    name: { en: "Zinc", "zh-TW": "鋅" },
    workFunctionEv: 4.3,
    color: "#9aaec4",
    roughness: 0.34,
    metalness: 0.88,
  },
  {
    id: "cu",
    symbol: "Cu",
    name: { en: "Copper", "zh-TW": "銅" },
    workFunctionEv: 4.65,
    color: "#d4845a",
    roughness: 0.26,
    metalness: 0.94,
  },
  {
    id: "pt",
    symbol: "Pt",
    name: { en: "Platinum", "zh-TW": "鉑" },
    workFunctionEv: 5.65,
    color: "#e3e7ed",
    roughness: 0.18,
    metalness: 0.96,
  },
];

const scenarioPresets: ScenarioPreset[] = [
  {
    id: "visible-na",
    label: { en: "Blue Light (Na)", "zh-TW": "藍光逸出 (鈉)" },
    icon: "lucide:sparkles",
    metalId: "na",
    wavelengthNm: 450,
    intensity: 75,
    voltageMode: "value",
    voltageV: 0,
  },
  {
    id: "below-threshold",
    label: { en: "Bright Red (No e⁻)", "zh-TW": "強紅光無電子" },
    icon: "lucide:ban",
    metalId: "na",
    wavelengthNm: 650,
    intensity: 100,
    voltageMode: "value",
    voltageV: 0,
  },
  {
    id: "stopping-potential",
    label: { en: "Stopping Voltage", "zh-TW": "截止電壓" },
    icon: "lucide:shield-alert",
    metalId: "na",
    wavelengthNm: 350,
    intensity: 80,
    voltageMode: "stopping",
  },
  {
    id: "zinc-uv",
    label: { en: "Zinc + UV", "zh-TW": "鋅板紫外光" },
    icon: "lucide:zap",
    metalId: "zn",
    wavelengthNm: 230,
    intensity: 85,
    voltageMode: "value",
    voltageV: 1.5,
  },
];

const quickWavelengths = [
  { nm: 220, label: "220 UV" },
  { nm: 350, label: "350 UV" },
  { nm: 450, label: "450 nm" },
  { nm: 540, label: "540 nm" },
  { nm: 650, label: "650 nm" },
];

// i18n
const { locale, l } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "光電效應模擬 | PhySim",
        pageDesc:
          "互動式 3D 光電效應實驗室：調整光波長、光強度、金屬功函數與外加電壓，觀察光子撞擊、電子逸出、截止電壓與即時 I-V 曲線。",
        loadingEnv: "正在載入光電效應 3D 實驗室...",
        hudTitle: "光電效應",
        statusLabel: "狀態",
        statusEmitting: "有光電子到達",
        statusStopped: "反向電壓截止",
        statusBelow: "低於截止頻率",
        statusNoLight: "無入射光",
        pause: "暫停",
        resume: "繼續",
        pauseTitle: "暫停動畫",
        resumeTitle: "繼續動畫",
        fieldLines: "電場線",
        toggleFieldTitle: "顯示 / 隱藏電場線",
        electronTrails: "電子軌跡",
        wavePackets: "光子波包",
        labels3d: "標註文字",
        resetCameraTitle: "重設視角",
        helpTitle: "說明與物理原理",
        orbitHint: "拖曳旋轉視角 · 滾輪縮放",
        legendPhoton: "光子 γ",
        legendElectron: "光電子 e⁻",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        presetsLabel: "實驗情境預設",
        wavelengthLabel: "波長 (λ)",
        intensityLabel: "光強度",
        metalLabel: "金屬靶材",
        customMetal: "自訂金屬",
        voltageLabel: "外加電壓",
        jumpStoppingTitle: "跳轉至剛好截止電子的反向電壓 -Vs",
        resetAll: "重設實驗",
        dragResizeTitle: "拖曳調整側欄寬度",
        bandUV: "紫外光",
        bandVis: "可見光",
        bandIR: "紅外光",
        chartModeIV: "I-V 曲線",
        chartModeEnergy: "能量比較",
        chartModeKF: "Kmax-f",
        pinRefCurve: "固定對照曲線",
        updateRefCurve: "更新對照曲線",
        clearRefCurve: "清除對照曲線",
        refBadge: "對照組",
        chartIVHint:
          "固定對照曲線後再改變「光強度」，觀察飽和電流改變但截止電壓 −Vs 不變；改變「波長」則 −Vs 會左右平移。",
        chartEnergyHint:
          "只有當單顆光子能量 hf 大於金屬功函數 W₀ 時，電子才能逸出並帶走剩餘能量 Kmax = hf − W₀。",
        chartKFHint:
          "不同金屬的 Kmax–f 直線皆彼此平行，斜率皆為普朗克常數 h，橫軸截距即為各自的截止頻率 f₀。",
        energyBalanceTitle: "單光子能量平衡",
        dataKmax: "最大動能",
        dataStopping: "截止電壓",
        dataCurrent: "光電流",
        dataVmax: "最大速率",
        dataPhotonEnergy: "光子能量 (hf)",
        dataWorkFunction: "功函數 (W₀)",
        dataFreq: "入射頻率",
        dataThresholdFreq: "截止頻率",
        dataThresholdWl: "截止波長",
        dataSaturation: "飽和電流",
        dataActiveParticles: "畫面粒子數",
        exportCsv: "匯出 I-V 曲線 CSV",
        noticeNoLight: "光強度為 0% — 沒有入射光子，無光電流",
        noticeBelow: "hf ≤ W₀ — 即使光強度開到 100%，仍無法擊出任何電子！",
        noticeStopped: "V ≤ −Vs — 所有光電子皆在途中折返，光電流為 0",
        noticeRetarding: "反向減速電場 — 僅較高動能的電子能抵達收集板",
        noticeAccelerating: "正向加速電場 — 電子被加速拉向收集板，接近飽和電流",
        noticeZeroV: "零偏壓 — 具備正向動能的光電子自然飛向收集板",
        helpModalTitle: "光電效應物理模擬說明",
        helpOverview:
          "光電效應證實了光具有粒子性（光子）。古典波動理論預測「光越亮，電子動能越大」，但實驗顯示電子是否逸出以及其最大動能僅取決於入射光的頻率 f（波長 λ）與金屬的功函數 W₀；光強度則決定單位時間的光子數量與飽和光電流。",
        helpEquationsTitle: "核心物理公式",
        helpEinsteinNote:
          "愛因斯坦光電方程式：入射光子的能量 hf 一部分用於克服金屬表面的束縛（功函數 W₀），剩餘部分轉化為光電子的最大動能 Kmax。",
        helpThresholdNote:
          "截止頻率 f₀ 與截止波長 λ₀：只有 f > f₀（或 λ < λ₀）時才會發生光電效應。",
        helpStoppingNote:
          "截止電壓 Vs：當收集板相對於金屬板加上 −Vs 的反向電壓時，連速度最快的光電子也剛好無法抵達收集板，光電流降為零。",
        helpControlsTitle: "操作與互動方式",
        helpControls: [
          "拖曳「波長」滑桿（含紫外光 UV、可見光到紅外光 IR），觀察光子顏色、能量 hf 與電子最大動能的變化。",
          "切換不同金屬靶材（Cs、Na、K、Ca、Zn、Cu、Pt）或自訂功函數 W₀。",
          "調整「外加電壓」為負值（反向減速）或正值（正向加速），觀察光電子在電場中折返或加速。",
          "在圖表分頁切換 I-V 曲線、能量比較長條圖與 Kmax-f 直線圖，並可使用「固定對照曲線」做控制變因比較。",
          "在 3D 畫面中拖曳可旋轉視角、滾輪可縮放，觀察真空石英光電管與外部電路的電流方向。",
        ],
        helpExperimentsTitle: "推薦探究實驗",
        helpExperiments: [
          "驗證「強紅光仍無電子」：點選「強紅光無電子」預設（鈉板、650 nm、100% 強度），即使光束很強，Kmax 仍為 0。",
          "驗證「亮度只影響電流、不影響動能」：選擇「藍光逸出」，固定對照曲線後把強度由 75% 改為 35%，觀察兩條 I-V 曲線的截止電壓完全重合。",
          "尋找截止電壓：選擇「截止電壓」預設，觀察最快的光電子剛好擦過收集板前減速折返。",
          "比較不同金屬：在 Kmax-f 圖表中切換鈉、鋅、鉑，確認三條斜線平行（斜率皆為 h）且高功函數金屬需要更高頻率的紫外光。",
        ],
        helpModelNote:
          "模型補充：為符合真實物理定功率光源，固定光強度 P 時光子通量 Φ ∝ P / (hf)。圖中 I-V 曲線以平滑能量分佈模型呈現從 −Vs 到飽和區間的過渡。",
        close: "關閉",
        labelEmitter: "陰極",
        labelCollector: "陽極 C",
        labelSource: "光源",
        labelConsoleV: "電壓 V",
        labelConsoleI: "電流 I",
        chartIVTitle: "光電流 — 電壓 (I-V) 曲線",
        chartXVoltage: "外加電壓 V (V)",
        chartYCurrent: "光電流 I (μA)",
        chartLegendCurrent: "目前曲線",
        chartLegendRef: "對照曲線",
        chartLegendOp: "目前操作點",
        chartLegendVs: "截止電壓 (−Vs)",
        chartEnergyTitle: "能量比較 (eV)",
        chartEnergyY: "能量 (eV)",
        chartEnergyLabels: ["光子能量 hf", "功函數 W₀", "最大動能 Kmax"],
        chartKFTitle: "愛因斯坦直線：Kmax — f 關係圖",
        chartKFX: "入射光頻率 f (×10¹⁴ Hz)",
        chartKFY: "最大動能 Kmax (eV)",
        chartKFLegendCurrent: "目前金屬",
        chartKFLegendPoint: "目前狀態 (f, Kmax)",
      }
    : {
        pageTitle: "Photoelectric Effect Simulation | PhySim",
        pageDesc:
          "Interactive 3D photoelectric effect lab: adjust wavelength, intensity, target metal work function, and voltage to explore photon emission, stopping potential, and live I-V curves.",
        loadingEnv: "Loading 3D Photoelectric Lab...",
        hudTitle: "Photoelectric Effect",
        statusLabel: "Status",
        statusEmitting: "Emitting",
        statusStopped: "Stopped by V",
        statusBelow: "Below Threshold",
        statusNoLight: "No Light",
        pause: "Pause",
        resume: "Resume",
        pauseTitle: "Pause animation",
        resumeTitle: "Resume animation",
        fieldLines: "E-Field",
        toggleFieldTitle: "Toggle electric field arrows",
        electronTrails: "Trails",
        wavePackets: "Wave Packets",
        labels3d: "3D Labels",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Help & Physics Guide",
        orbitHint: "Drag to orbit · Scroll to zoom",
        legendPhoton: "Photon γ",
        legendElectron: "Electron e⁻",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        presetsLabel: "Scenario Presets",
        wavelengthLabel: "Wavelength (λ)",
        intensityLabel: "Intensity",
        metalLabel: "Target Metal",
        customMetal: "Custom Metal",
        voltageLabel: "Applied Voltage",
        jumpStoppingTitle: "Jump to exact stopping potential -Vs",
        resetAll: "Reset Lab",
        dragResizeTitle: "Drag to resize sidebar",
        bandUV: "UV",
        bandVis: "Visible",
        bandIR: "IR",
        chartModeIV: "I-V Curve",
        chartModeEnergy: "Energy",
        chartModeKF: "Kmax-f",
        pinRefCurve: "Pin Reference",
        updateRefCurve: "Update Ref",
        clearRefCurve: "Clear reference curve",
        refBadge: "Ref",
        chartIVHint:
          "Pin a reference curve and change intensity to see saturation current scale while −Vs stays fixed. Change wavelength to shift −Vs horizontally.",
        chartEnergyHint:
          "Photoelectrons escape only when a single photon carries hf > W₀, leaving maximum kinetic energy Kmax = hf − W₀.",
        chartKFHint:
          "All metals share the same slope (Planck's constant h), while their x-intercepts mark each metal's threshold frequency f₀.",
        energyBalanceTitle: "Single-Photon Energy Balance",
        dataKmax: "Max KE",
        dataStopping: "Stopping V",
        dataCurrent: "Photocurrent",
        dataVmax: "Max Speed",
        dataPhotonEnergy: "Photon Energy (hf)",
        dataWorkFunction: "Work Function (W₀)",
        dataFreq: "Frequency",
        dataThresholdFreq: "Threshold Freq",
        dataThresholdWl: "Threshold λ",
        dataSaturation: "Saturation I",
        dataActiveParticles: "Particles",
        exportCsv: "Export I-V CSV",
        noticeNoLight: "Intensity is 0% — No photons strike the cathode",
        noticeBelow: "hf ≤ W₀ — Even at 100% intensity, zero electrons escape!",
        noticeStopped: "V ≤ −Vs — All photoelectrons turn back before the collector",
        noticeRetarding: "Retarding field — Only faster electrons reach the collector",
        noticeAccelerating: "Accelerating field — Electrons are pulled toward saturation current",
        noticeZeroV: "Zero bias — Electrons drift naturally toward the collector",
        helpModalTitle: "Photoelectric Effect Guide",
        helpOverview:
          "The photoelectric effect revealed the particle nature of light (photons). Classical wave theory predicted brighter light would eject faster electrons; experiments proved emission and maximum kinetic energy depend solely on frequency f (wavelength λ) and work function W₀, while intensity controls photon count and saturation current.",
        helpEquationsTitle: "Core Equations",
        helpEinsteinNote:
          "Einstein's photoelectric equation: each photon transfers hf to an electron; W₀ frees it from the metal surface and the remainder becomes maximum kinetic energy Kmax.",
        helpThresholdNote:
          "Threshold frequency f₀ and wavelength λ₀: emission occurs only when f > f₀ (λ < λ₀).",
        helpStoppingNote:
          "Stopping potential Vs: at reverse bias V = −Vs, even the most energetic photoelectrons come to rest right at the collector and photocurrent drops to zero.",
        helpControlsTitle: "Controls & Interaction",
        helpControls: [
          "Slide Wavelength from deep UV through visible colors to IR and observe photon energy hf and electron kinetic energy.",
          "Switch between Cs, Na, K, Ca, Zn, Cu, Pt or drag the work function slider for a custom metal.",
          "Adjust Applied Voltage negative (retarding) or positive (accelerating) to watch electrons turn back mid-flight or accelerate.",
          "Switch Analysis Charts between I-V Curve, Energy Bar, and Kmax–f Graph; use Pin Reference to compare experiments.",
          "Orbit and zoom the 3D quartz phototube and follow electron flow through the external circuit.",
        ],
        helpExperimentsTitle: "Suggested Investigations",
        helpExperiments: [
          "Bright red light yields zero current: pick 'Bright Red (No e⁻)' (Na, 650 nm, 100%).",
          "Intensity vs. Kmax: select 'Blue Light (Na)', pin the reference curve, and lower intensity to verify −Vs does not move.",
          "Stopping potential: pick 'Stopping Voltage' to watch the fastest electrons decelerate and turn right before the collector.",
          "Work function comparison: open Kmax–f and switch between Na, Zn, and Pt to see parallel lines of identical slope h.",
        ],
        helpModelNote:
          "Model note: at constant optical power intensity P, photon flux scales as Φ ∝ P / (hf). The I-V curve models a smooth energy and emission-angle distribution between −Vs and saturation.",
        close: "Close",
        labelEmitter: "Cathode",
        labelCollector: "Anode C",
        labelSource: "Source",
        labelConsoleV: "Bias V",
        labelConsoleI: "Current I",
        chartIVTitle: "Photocurrent vs. Voltage (I-V)",
        chartXVoltage: "Applied Voltage V (V)",
        chartYCurrent: "Current I (μA)",
        chartLegendCurrent: "Current Curve",
        chartLegendRef: "Reference",
        chartLegendOp: "Operating Point",
        chartLegendVs: "Stopping (−Vs)",
        chartEnergyTitle: "Energy Comparison (eV)",
        chartEnergyY: "Energy (eV)",
        chartEnergyLabels: ["Photon hf", "Work Fn W₀", "Max KE Kmax"],
        chartKFTitle: "Einstein Plot: Kmax vs. Frequency",
        chartKFX: "Frequency f (×10¹⁴ Hz)",
        chartKFY: "Max KE Kmax (eV)",
        chartKFLegendCurrent: "Active Metal",
        chartKFLegendPoint: "State (f, Kmax)",
      },
);

useHead(() => ({
  title: ui.value.pageTitle,
  meta: [{ name: "description", content: ui.value.pageDesc }],
}));

// Reactive State
const isClient = ref(false);
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

const sidebarWidth = ref(352);
const activeMobileTab = ref<MobilePanelTab>("control");
const showHelpModal = ref(false);
const chartMode = ref<ChartMode>("iv");

const wavelengthNm = ref(400);
const intensity = ref(75);
const selectedMetalId = ref("na");
const workFunctionEv = ref(2.28);
const voltageV = ref(0.5);
const activePresetId = ref("");

const isPlaying = ref(true);
const showFieldLines = ref(true);
const showTrails = ref(true);
const showWavePackets = ref(true);
const showLabels3D = ref(true);

const pinnedRef = ref<PinnedCurve | null>(null);
const livePhotonCount = ref(0);
const liveElectronCount = ref(0);

// Color helpers
function wavelengthToRgb(nm: number): { r: number; g: number; b: number; uiHex: string; beamHex: string } {
  let r = 0;
  let g = 0;
  let b = 0;

  if (nm < 380) {
    // Stylized UV glow so students clearly see UV light beams
    const t = Math.max(0, Math.min(1, (nm - 100) / 280));
    r = 0.56 + 0.14 * t;
    g = 0.22 + 0.1 * t;
    b = 1.0;
  } else if (nm >= 380 && nm < 440) {
    r = -(nm - 440) / (440 - 380);
    g = 0.0;
    b = 1.0;
  } else if (nm >= 440 && nm < 490) {
    r = 0.0;
    g = (nm - 440) / (490 - 440);
    b = 1.0;
  } else if (nm >= 490 && nm < 510) {
    r = 0.0;
    g = 1.0;
    b = -(nm - 510) / (510 - 490);
  } else if (nm >= 510 && nm < 580) {
    r = (nm - 510) / (580 - 510);
    g = 1.0;
    b = 0.0;
  } else if (nm >= 580 && nm < 645) {
    r = 1.0;
    g = -(nm - 645) / (645 - 580);
    b = 0.0;
  } else if (nm >= 645 && nm <= 700) {
    r = 1.0;
    g = 0.0;
    b = 0.0;
  } else {
    // Stylized near-IR glow
    const t = Math.max(0, Math.min(1, (nm - 700) / 150));
    r = 0.9 - 0.35 * t;
    g = 0.08 * (1 - t);
    b = 0.08 * (1 - t);
  }

  const toHex = (v: number) =>
    Math.round(Math.max(0, Math.min(1, v)) * 255)
      .toString(16)
      .padStart(2, "0");

  const beamHex = `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  // Slightly lifted brightness for dark-mode UI legibility
  const uiHex = `#${toHex(Math.min(1, r * 0.92 + 0.08))}${toHex(
    Math.min(1, g * 0.92 + 0.08),
  )}${toHex(Math.min(1, b * 0.92 + 0.08))}`;

  return { r, g, b, uiHex, beamHex };
}

function computePhotocurrent(
  v: number,
  photonEv: number,
  workEv: number,
  intensityPct: number,
): { currentMicroA: number; saturationMicroA: number; stoppingV: number } {
  if (intensityPct <= 0 || photonEv <= workEv) {
    return { currentMicroA: 0, saturationMicroA: 0, stoppingV: 0 };
  }
  const kMax = photonEv - workEv;
  const stoppingV = kMax; // in Volts (eV / e)
  // Constant optical power scaling: photon flux Φ ∝ P / (hf)
  const fluxFactor = Math.min(1.5, 2.8 / Math.max(1.2, photonEv));
  const saturationMicroA = MAX_REF_CURRENT_UA * (intensityPct / 100) * fluxFactor;

  if (v <= -stoppingV) {
    return { currentMicroA: 0, saturationMicroA, stoppingV };
  }
  if (v <= 0) {
    const frac = Math.max(0, Math.min(1, (v + stoppingV) / Math.max(0.001, stoppingV)));
    return {
      currentMicroA: saturationMicroA * ZERO_V_COLLECTION_FRAC * Math.pow(frac, 1.35),
      saturationMicroA,
      stoppingV,
    };
  }
  const accelFrac =
    ZERO_V_COLLECTION_FRAC + (1 - ZERO_V_COLLECTION_FRAC) * (1 - Math.exp(-v / 1.15));
  return {
    currentMicroA: saturationMicroA * accelFrac,
    saturationMicroA,
    stoppingV,
  };
}

// Computed Physics Values
const currentMetal = computed(() =>
  metals.find((m) => m.id === selectedMetalId.value) ?? null,
);

const currentMetalShort = computed(() =>
  currentMetal.value ? currentMetal.value.symbol : "Custom",
);

const photonColor = computed(() => wavelengthToRgb(wavelengthNm.value));
const photonUiHex = computed(() => photonColor.value.uiHex);

const spectrumBandLabel = computed(() => {
  if (wavelengthNm.value < 380) return ui.value.bandUV;
  if (wavelengthNm.value > 700) return ui.value.bandIR;
  return ui.value.bandVis;
});

const bandBadgeClass = computed(() => {
  if (wavelengthNm.value < 380) return "badge-secondary";
  if (wavelengthNm.value > 700) return "badge-error badge-soft";
  return "badge-info badge-soft";
});

const physics = computed(() => {
  const photonEv = HC_EV_NM / wavelengthNm.value;
  const freqHz = C_M_S / (wavelengthNm.value * 1e-9);
  const thresholdFreqHz = workFunctionEv.value / H_EV_S;
  const thresholdLambdaNm = HC_EV_NM / workFunctionEv.value;
  const canEmit = photonEv > workFunctionEv.value;
  const kMaxEv = canEmit ? photonEv - workFunctionEv.value : 0;
  const vMax = canEmit ? Math.sqrt((2 * kMaxEv * E_CHARGE) / M_ELECTRON) : 0;

  const { currentMicroA, saturationMicroA, stoppingV } = computePhotocurrent(
    voltageV.value,
    photonEv,
    workFunctionEv.value,
    intensity.value,
  );

  // Visual photon flux rate (particles / sec)
  const fluxRate =
    intensity.value > 0
      ? Math.max(0.8, 12.5 * (intensity.value / 100) * Math.min(1.5, 2.8 / Math.max(1.2, photonEv)))
      : 0;

  return {
    photonEv,
    freqHz,
    thresholdFreqHz,
    thresholdLambdaNm,
    canEmit,
    kMaxEv,
    stoppingV,
    vMax,
    currentMicroA,
    saturationMicroA,
    fluxRate,
  };
});

const voltageAxisLimit = computed(() => {
  const needed = Math.max(
    5,
    Math.ceil(physics.value.stoppingV + 1.0),
    pinnedRef.value ? Math.ceil(pinnedRef.value.stoppingV + 1.0) : 5,
  );
  return Math.min(12, needed);
});

const energyBarMax = computed(() =>
  Math.max(8, Math.ceil(Math.max(physics.value.photonEv, workFunctionEv.value) + 1)),
);

const statusState = computed<"no-light" | "below" | "stopped" | "emitting">(() => {
  if (intensity.value <= 0) return "no-light";
  if (!physics.value.canEmit) return "below";
  if (voltageV.value <= -physics.value.stoppingV) return "stopped";
  return "emitting";
});

const statusText = computed(() => {
  switch (statusState.value) {
    case "no-light":
      return ui.value.statusNoLight;
    case "below":
      return ui.value.statusBelow;
    case "stopped":
      return ui.value.statusStopped;
    default:
      return ui.value.statusEmitting;
  }
});

const statusColorClass = computed(() => {
  switch (statusState.value) {
    case "no-light":
      return "text-slate-400";
    case "below":
      return "text-rose-400";
    case "stopped":
      return "text-amber-300";
    default:
      return "text-emerald-300";
  }
});

const statusNotice = computed(() => {
  if (intensity.value <= 0) {
    return {
      icon: "lucide:moon",
      text: ui.value.noticeNoLight,
      className: "bg-slate-900/80 text-slate-300 border-white/10",
    };
  }
  if (!physics.value.canEmit) {
    return {
      icon: "lucide:shield-x",
      text: ui.value.noticeBelow,
      className: "bg-rose-950/85 text-rose-200 border-rose-400/30",
    };
  }
  if (voltageV.value <= -physics.value.stoppingV) {
    return {
      icon: "lucide:rotate-ccw",
      text: ui.value.noticeStopped,
      className: "bg-amber-950/85 text-amber-200 border-amber-400/30",
    };
  }
  if (voltageV.value < -0.05) {
    return {
      icon: "lucide:trending-down",
      text: ui.value.noticeRetarding,
      className: "bg-orange-950/85 text-orange-200 border-orange-400/30",
    };
  }
  if (voltageV.value > 0.05) {
    return {
      icon: "lucide:zap",
      text: ui.value.noticeAccelerating,
      className: "bg-emerald-950/85 text-emerald-200 border-emerald-400/30",
    };
  }
  return {
    icon: "lucide:check-circle-2",
    text: ui.value.noticeZeroV,
    className: "bg-cyan-950/85 text-cyan-200 border-cyan-400/30",
  };
});

const chartHint = computed(() => {
  if (chartMode.value === "iv") return ui.value.chartIVHint;
  if (chartMode.value === "energy") return ui.value.chartEnergyHint;
  return ui.value.chartKFHint;
});

function formatSigned(v: number, digits = 2): string {
  const fixed = v.toFixed(digits);
  return v > 0 ? `+${fixed}` : fixed;
}

// Control Actions
function setWavelength(nm: number) {
  wavelengthNm.value = nm;
  activePresetId.value = "";
}

function setVoltage(v: number) {
  voltageV.value = v;
  activePresetId.value = "";
}

function jumpToStoppingPotential() {
  if (!physics.value.canEmit) return;
  voltageV.value = Number((-physics.value.stoppingV).toFixed(2));
  activePresetId.value = "";
}

function onMetalSelect() {
  const m = metals.find((item) => item.id === selectedMetalId.value);
  if (m) {
    workFunctionEv.value = m.workFunctionEv;
  }
  activePresetId.value = "";
}

function onCustomWorkFunction() {
  const match = metals.find(
    (m) => Math.abs(m.workFunctionEv - workFunctionEv.value) < 0.005,
  );
  selectedMetalId.value = match ? match.id : "custom";
  activePresetId.value = "";
}

function applyPreset(preset: ScenarioPreset) {
  activePresetId.value = preset.id;
  selectedMetalId.value = preset.metalId;
  const m = metals.find((item) => item.id === preset.metalId);
  if (m) workFunctionEv.value = m.workFunctionEv;
  wavelengthNm.value = preset.wavelengthNm;
  intensity.value = preset.intensity;
  if (preset.voltageMode === "stopping") {
    const kMax = Math.max(0, HC_EV_NM / preset.wavelengthNm - workFunctionEv.value);
    voltageV.value = Number((-kMax).toFixed(2));
  } else {
    voltageV.value = preset.voltageV ?? 0;
  }
  clearDynamicParticles();
}

function pinReferenceCurve() {
  pinnedRef.value = {
    wavelengthNm: wavelengthNm.value,
    intensity: intensity.value,
    workFunctionEv: workFunctionEv.value,
    metalSymbol: currentMetalShort.value,
    photonEv: physics.value.photonEv,
    stoppingV: physics.value.stoppingV,
    saturationMicroA: physics.value.saturationMicroA,
  };
}

function resetSimulation() {
  wavelengthNm.value = 400;
  intensity.value = 75;
  selectedMetalId.value = "na";
  workFunctionEv.value = 2.28;
  voltageV.value = 0.5;
  activePresetId.value = "";
  pinnedRef.value = null;
  isPlaying.value = true;
  clearDynamicParticles();
  resetCameraView();
}

function exportCSV() {
  if (!import.meta.client) return;
  const limit = voltageAxisLimit.value;
  const steps = 80;
  const lines: string[] = [
    `# Photoelectric Effect Simulation Data`,
    `# Metal,${currentMetalShort.value},WorkFunction_eV,${workFunctionEv.value.toFixed(3)}`,
    `# Wavelength_nm,${wavelengthNm.value},Frequency_Hz,${physics.value.freqHz.toExponential(4)},PhotonEnergy_eV,${physics.value.photonEv.toFixed(4)}`,
    `# Intensity_pct,${intensity.value},Kmax_eV,${physics.value.kMaxEv.toFixed(4)},StoppingPotential_V,${physics.value.stoppingV.toFixed(4)}`,
    `Voltage_V,Current_uA`,
  ];
  for (let i = 0; i <= steps; i++) {
    const v = -limit + (2 * limit * i) / steps;
    const { currentMicroA } = computePhotocurrent(
      v,
      physics.value.photonEv,
      workFunctionEv.value,
      intensity.value,
    );
    lines.push(`${v.toFixed(3)},${currentMicroA.toFixed(4)}`);
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `photoelectric_${currentMetalShort.value}_${wavelengthNm.value}nm.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// =============================================================================
// Three.js Scene Management (non-reactive instances)
// =============================================================================
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let animFrameId: number | null = null;
let clock = new THREE.Clock();

let cathodeMat: THREE.MeshStandardMaterial | null = null;
let collectorMat: THREE.MeshStandardMaterial | null = null;
let lampLensMat: THREE.MeshBasicMaterial | null = null;
let lampHaloMat: THREE.MeshBasicMaterial | null = null;
let beamConeMat: THREE.MeshBasicMaterial | null = null;
let beamInnerMat: THREE.MeshBasicMaterial | null = null;
let spotLight: THREE.PointLight | null = null;
let beamGroup: THREE.Group | null = null;

let fieldArrowsGroup: THREE.Group | null = null;
let labelsGroup: THREE.Group | null = null;
let photonsGroup: THREE.Group | null = null;
let electronsGroup: THREE.Group | null = null;
let flashesGroup: THREE.Group | null = null;
let circuitBeads: THREE.Mesh[] = [];
let circuitCurve: THREE.CatmullRomCurve3 | null = null;

// Dynamic canvas textures for the benchtop console & 3D labels
let consoleCanvas: HTMLCanvasElement | null = null;
let consoleCtx: CanvasRenderingContext2D | null = null;
let consoleTexture: THREE.CanvasTexture | null = null;

let emitterLabelSprite: THREE.Sprite | null = null;
let collectorLabelSprite: THREE.Sprite | null = null;
let sourceLabelSprite: THREE.Sprite | null = null;
let cathodeSignSprite: THREE.Sprite | null = null;
let collectorSignSprite: THREE.Sprite | null = null;

// Particle pools
let photons: PhotonParticle[] = [];
let electrons: ElectronParticle[] = [];
let flashes: FlashEffect[] = [];
let photonSpawnAccum = 0;
let lastHudSync = 0;

// Shared geometries/materials for particles
let sharedElectronGeo: THREE.SphereGeometry | null = null;
let sharedPhotonCoreGeo: THREE.SphereGeometry | null = null;
let sharedFlashGeo: THREE.RingGeometry | null = null;

function createTextSprite(
  text: string,
  options: {
    bg?: string;
    border?: string;
    color?: string;
    fontSize?: number;
    scale?: number;
    bold?: boolean;
  } = {},
): THREE.Sprite {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const fontSize = options.fontSize ?? 34;
  ctx.font = `${options.bold === false ? "600" : "700"} ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  const metrics = ctx.measureText(text);
  const padX = 22;
  const padY = 12;
  canvas.width = Math.max(64, Math.ceil(metrics.width + padX * 2));
  canvas.height = Math.ceil(fontSize + padY * 2);

  ctx.font = `${options.bold === false ? "600" : "700"} ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  if (options.bg) {
    ctx.fillStyle = options.bg;
    roundRect(ctx, 2, 2, canvas.width - 4, canvas.height - 4, 14);
    ctx.fill();
  }
  if (options.border) {
    ctx.strokeStyle = options.border;
    ctx.lineWidth = 3;
    roundRect(ctx, 2, 2, canvas.width - 4, canvas.height - 4, 14);
    ctx.stroke();
  }
  ctx.fillStyle = options.color ?? "#f8fafc";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  const scale = options.scale ?? 0.011;
  sprite.scale.set(canvas.width * scale, canvas.height * scale, 1);
  return sprite;
}

function updateSpriteContent(
  sprite: THREE.Sprite | null,
  text: string,
  options: {
    bg?: string;
    border?: string;
    color?: string;
    fontSize?: number;
    scale?: number;
  } = {},
) {
  if (!sprite) return;
  const mat = sprite.material as THREE.SpriteMaterial;
  const oldTex = mat.map;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const fontSize = options.fontSize ?? 34;
  ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  const metrics = ctx.measureText(text);
  const padX = 22;
  const padY = 12;
  canvas.width = Math.max(64, Math.ceil(metrics.width + padX * 2));
  canvas.height = Math.ceil(fontSize + padY * 2);

  ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  if (options.bg) {
    ctx.fillStyle = options.bg;
    roundRect(ctx, 2, 2, canvas.width - 4, canvas.height - 4, 14);
    ctx.fill();
  }
  if (options.border) {
    ctx.strokeStyle = options.border;
    ctx.lineWidth = 3;
    roundRect(ctx, 2, 2, canvas.width - 4, canvas.height - 4, 14);
    ctx.stroke();
  }
  ctx.fillStyle = options.color ?? "#f8fafc";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

  const newTex = new THREE.CanvasTexture(canvas);
  newTex.colorSpace = THREE.SRGBColorSpace;
  mat.map = newTex;
  mat.needsUpdate = true;
  if (oldTex) oldTex.dispose();

  const scale = options.scale ?? 0.011;
  sprite.scale.set(canvas.width * scale, canvas.height * scale, 1);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function updateConsoleDisplay() {
  if (!consoleCtx || !consoleCanvas || !consoleTexture) return;
  const ctx = consoleCtx;
  const w = consoleCanvas.width;
  const h = consoleCanvas.height;

  ctx.fillStyle = "#060e1c";
  ctx.fillRect(0, 0, w, h);

  // Inner bezel border
  ctx.strokeStyle = "#1e3a5f";
  ctx.lineWidth = 6;
  roundRect(ctx, 10, 10, w - 20, h - 20, 16);
  ctx.stroke();

  // Divider
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w / 2, 26);
  ctx.lineTo(w / 2, h - 26);
  ctx.stroke();

  // Left: Voltage
  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 22px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(ui.value.labelConsoleV, w * 0.25, 48);

  const vColor =
    voltageV.value > 0.01
      ? "#34d399"
      : voltageV.value < -0.01
        ? "#fb7185"
        : "#cbd5e1";
  ctx.fillStyle = vColor;
  ctx.font = "700 44px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`${formatSigned(voltageV.value, 2)} V`, w * 0.25, 102);

  // Right: Current
  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 22px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(ui.value.labelConsoleI, w * 0.75, 48);

  ctx.fillStyle = physics.value.currentMicroA > 0.005 ? "#38bdf8" : "#64748b";
  ctx.font = "700 44px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`${physics.value.currentMicroA.toFixed(2)} μA`, w * 0.75, 102);

  consoleTexture.needsUpdate = true;
}

function buildFieldArrows() {
  if (!fieldArrowsGroup) return;
  while (fieldArrowsGroup.children.length > 0) {
    const child = fieldArrowsGroup.children[0]!;
    fieldArrowsGroup.remove(child);
  }

  if (!showFieldLines.value || Math.abs(voltageV.value) < 0.05) return;

  // Electric field E points from higher potential to lower potential:
  // If collector V > 0: E points LEFT (-X), pushing electrons (+e? No, -e!) RIGHT (+X).
  // If collector V < 0: E points RIGHT (+X), retarding electrons LEFT (-X).
  const dir = voltageV.value > 0 ? new THREE.Vector3(-1, 0, 0) : new THREE.Vector3(1, 0, 0);
  const arrowColor = voltageV.value > 0 ? 0x34d399 : 0xfb7185;
  const strengthScale = Math.min(1, 0.35 + Math.abs(voltageV.value) / 5);
  const length = 1.65 * strengthScale + 0.55;

  const ys = [TUBE_Y - 0.85, TUBE_Y, TUBE_Y + 0.85];
  const zs = [-0.55, 0.55];
  for (const y of ys) {
    for (const z of zs) {
      const origin = new THREE.Vector3(-dir.x * (length / 2), y, z);
      const arrow = new THREE.ArrowHelper(dir, origin, length, arrowColor, 0.28, 0.16);
      const lineMat = arrow.line.material as THREE.LineBasicMaterial;
      lineMat.transparent = true;
      lineMat.opacity = 0.55;
      const coneMat = arrow.cone.material as THREE.MeshBasicMaterial;
      coneMat.transparent = true;
      coneMat.opacity = 0.72;
      fieldArrowsGroup.add(arrow);
    }
  }
}

function updateSceneVisuals() {
  const metal = currentMetal.value;
  if (cathodeMat) {
    cathodeMat.color.set(metal ? metal.color : "#b8c7d9");
    cathodeMat.roughness = metal ? metal.roughness : 0.28;
    cathodeMat.metalness = metal ? metal.metalness : 0.9;
  }

  if (collectorMat) {
    if (voltageV.value > 0.05) {
      collectorMat.emissive.set("#0ea5e9");
      collectorMat.emissiveIntensity = Math.min(0.45, Math.abs(voltageV.value) * 0.08);
    } else if (voltageV.value < -0.05) {
      collectorMat.emissive.set("#f43f5e");
      collectorMat.emissiveIntensity = Math.min(0.45, Math.abs(voltageV.value) * 0.08);
    } else {
      collectorMat.emissive.set("#000000");
      collectorMat.emissiveIntensity = 0;
    }
  }

  const col = new THREE.Color(photonColor.value.beamHex);
  const brightFactor = intensity.value / 100;

  if (lampLensMat) {
    lampLensMat.color.copy(col).lerp(new THREE.Color("#ffffff"), 0.35 * brightFactor);
    lampLensMat.opacity = 0.15 + 0.85 * brightFactor;
  }
  if (lampHaloMat) {
    lampHaloMat.color.copy(col);
    lampHaloMat.opacity = 0.05 + 0.35 * brightFactor;
  }
  if (beamConeMat) {
    beamConeMat.color.copy(col);
    beamConeMat.opacity = 0.03 + 0.22 * brightFactor;
  }
  if (beamInnerMat) {
    beamInnerMat.color.copy(col).lerp(new THREE.Color("#ffffff"), 0.3);
    beamInnerMat.opacity = 0.02 + 0.18 * brightFactor;
  }
  if (beamGroup) {
    beamGroup.visible = intensity.value > 0;
  }
  if (spotLight) {
    spotLight.color.copy(col);
    spotLight.intensity = 0.2 + 5.0 * brightFactor;
  }

  buildFieldArrows();
  updateConsoleDisplay();

  // Labels
  if (labelsGroup) labelsGroup.visible = showLabels3D.value;
  updateSpriteContent(
    emitterLabelSprite,
    `${ui.value.labelEmitter} ${currentMetalShort.value} (${workFunctionEv.value.toFixed(2)} eV)`,
    {
      bg: "rgba(15, 23, 42, 0.82)",
      border: "rgba(251, 191, 36, 0.55)",
      color: "#fde68a",
      scale: 0.0105,
    },
  );
  updateSpriteContent(collectorLabelSprite, ui.value.labelCollector, {
    bg: "rgba(15, 23, 42, 0.82)",
    border: "rgba(56, 189, 248, 0.55)",
    color: "#bae6fd",
    scale: 0.0105,
  });
  updateSpriteContent(
    sourceLabelSprite,
    `${spectrumBandLabel.value} ${wavelengthNm.value} nm · ${physics.value.photonEv.toFixed(2)} eV`,
    {
      bg: "rgba(15, 23, 42, 0.86)",
      border: photonUiHex.value,
      color: "#f8fafc",
      scale: 0.0105,
    },
  );

  // Polarity signs
  if (cathodeSignSprite && collectorSignSprite) {
    const hasBias = Math.abs(voltageV.value) > 0.05;
    cathodeSignSprite.visible = hasBias && showLabels3D.value;
    collectorSignSprite.visible = hasBias && showLabels3D.value;
    if (hasBias) {
      const colPos = voltageV.value > 0;
      updateSpriteContent(cathodeSignSprite, colPos ? "−" : "+", {
        bg: colPos ? "rgba(15, 23, 42, 0.85)" : "rgba(136, 19, 55, 0.85)",
        border: colPos ? "#94a3b8" : "#fb7185",
        color: colPos ? "#e2e8f0" : "#fecdd3",
        fontSize: 42,
        scale: 0.011,
      });
      updateSpriteContent(collectorSignSprite, colPos ? "+" : "−", {
        bg: colPos ? "rgba(6, 78, 59, 0.88)" : "rgba(136, 19, 55, 0.88)",
        border: colPos ? "#34d399" : "#fb7185",
        color: colPos ? "#a7f3d0" : "#fecdd3",
        fontSize: 42,
        scale: 0.011,
      });
    }
  }
}

function createPhotonMesh(): THREE.Group {
  const group = new THREE.Group();
  const hex = photonColor.value.beamHex;

  if (!sharedPhotonCoreGeo) {
    sharedPhotonCoreGeo = new THREE.SphereGeometry(0.11, 14, 14);
  }
  const coreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(hex).lerp(new THREE.Color("#ffffff"), 0.55),
  });
  const core = new THREE.Mesh(sharedPhotonCoreGeo, coreMat);
  group.add(core);

  // Outer glow halo
  const haloMat = new THREE.MeshBasicMaterial({
    color: hex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const halo = new THREE.Mesh(sharedPhotonCoreGeo, haloMat);
  halo.scale.setScalar(2.1);
  group.add(halo);

  // Wave packet ribbon (mini sinusoidal curve)
  if (showWavePackets.value) {
    const pts: THREE.Vector3[] = [];
    // Higher frequency = tighter wave cycles!
    const cycles = Math.max(1.5, Math.min(4.5, 1300 / wavelengthNm.value));
    for (let i = 0; i <= 20; i++) {
      const s = i / 20;
      const env = Math.sin(s * Math.PI);
      pts.push(
        new THREE.Vector3(
          Math.sin(s * Math.PI * 2 * cycles) * 0.14 * env,
          (s - 0.5) * 0.72,
          0,
        ),
      );
    }
    const waveGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const waveMat = new THREE.LineBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0.85,
    });
    const waveLine = new THREE.Line(waveGeo, waveMat);
    group.add(waveLine);
  }

  return group;
}

function disposePhoton(p: PhotonParticle) {
  photonsGroup?.remove(p.mesh);
  p.mesh.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
      if (obj.geometry !== sharedPhotonCoreGeo) {
        obj.geometry.dispose();
      }
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
}

function disposeElectron(e: ElectronParticle) {
  electronsGroup?.remove(e.mesh);
  electronsGroup?.remove(e.trailLine);
  (e.mesh.material as THREE.Material).dispose();
  e.trailLine.geometry.dispose();
  (e.trailLine.material as THREE.Material).dispose();
}

function spawnPhoton() {
  if (!photonsGroup) return;
  const targetY = TUBE_Y + (Math.random() - 0.5) * 1.45;
  const targetZ = (Math.random() - 0.5) * 1.35;
  const start = LAMP_POS.clone().add(
    new THREE.Vector3((Math.random() - 0.5) * 0.25, 0, (Math.random() - 0.5) * 0.25),
  );
  const end = new THREE.Vector3(CATHODE_X + 0.14, targetY, targetZ);

  const mesh = createPhotonMesh();
  mesh.position.copy(start);
  const dir = new THREE.Vector3().subVectors(end, start).normalize();
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);

  photonsGroup.add(mesh);
  photons.push({
    mesh,
    t: 0,
    start,
    end,
    speed: 1.55,
    waveOffset: Math.random() * Math.PI * 2,
  });
}

function spawnFlash(pos: THREE.Vector3, colorHex: string, scaleEnd = 0.42) {
  if (!flashesGroup) return;
  if (!sharedFlashGeo) {
    sharedFlashGeo = new THREE.RingGeometry(0.06, 0.13, 20);
  }
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(sharedFlashGeo, mat);
  mesh.position.copy(pos);
  mesh.rotation.y = Math.PI / 2;
  mesh.scale.setScalar(scaleEnd * 0.5);
  flashesGroup.add(mesh);
  flashes.push({ mesh, age: 0, duration: 0.28 });
}

function spawnElectron(hitPos: THREE.Vector3) {
  if (!electronsGroup || !physics.value.canEmit) return;
  if (electrons.length >= 64) return; // performance cap

  const kMax = physics.value.kMaxEv;
  // Bias initial kinetic energy toward Kmax so students reliably see electrons graze -Vs
  const r = Math.random();
  const energyEv = kMax * (r < 0.35 ? 0.92 + Math.random() * 0.08 : 0.2 + 0.78 * Math.sqrt(r));

  // Slight angular spread
  const angleSpread = 0.28;
  const vy = (Math.random() - 0.5) * angleSpread * Math.sqrt(Math.max(0.1, energyEv));
  const vz = (Math.random() - 0.5) * angleSpread * Math.sqrt(Math.max(0.1, energyEv));
  const vu = ELECTRON_SPEED_SCALE * Math.sqrt(Math.max(0.01, energyEv));

  if (!sharedElectronGeo) {
    sharedElectronGeo = new THREE.SphereGeometry(0.095, 14, 14);
  }
  const mat = new THREE.MeshStandardMaterial({
    color: "#67e8f9",
    emissive: "#22d3ee",
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.1,
  });
  const mesh = new THREE.Mesh(sharedElectronGeo, mat);
  mesh.position.copy(hitPos);
  electronsGroup.add(mesh);

  const trailPoints = [hitPos.clone()];
  const trailGeo = new THREE.BufferGeometry().setFromPoints(trailPoints);
  const trailMat = new THREE.LineBasicMaterial({
    color: "#38bdf8",
    transparent: true,
    opacity: 0.65,
  });
  const trailLine = new THREE.Line(trailGeo, trailMat);
  trailLine.visible = showTrails.value;
  electronsGroup.add(trailLine);

  electrons.push({
    mesh,
    trailLine,
    trailPoints,
    u: 0.005,
    y: hitPos.y - TUBE_Y,
    z: hitPos.z,
    vu,
    vy,
    vz,
    energyEv,
    maxSpeedRef: Math.max(0.35, ELECTRON_SPEED_SCALE * Math.sqrt(Math.max(0.1, kMax))),
  });
}

function clearDynamicParticles() {
  for (const p of photons) disposePhoton(p);
  photons = [];
  for (const e of electrons) disposeElectron(e);
  electrons = [];
  for (const f of flashes) {
    flashesGroup?.remove(f.mesh);
    (f.mesh.material as THREE.Material).dispose();
  }
  flashes = [];
  livePhotonCount.value = 0;
  liveElectronCount.value = 0;
}

function initThree() {
  if (!canvasContainer.value || !canvasRef.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color("#07101f");
  scene.fog = new THREE.FogExp2("#07101f", 0.022);

  const width = Math.max(1, canvasContainer.value.clientWidth);
  const height = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 6;
  controls.maxDistance = 28;
  controls.maxPolarAngle = Math.PI * 0.56;
  controls.target.set(0, 1.85, 0);

  // Lighting
  const ambient = new THREE.AmbientLight(0xcbd5e1, 0.72);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xe2e8f0, 1.35);
  keyLight.position.set(7, 11, 8);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
  rimLight.position.set(-8, 5, -7);
  scene.add(rimLight);

  spotLight = new THREE.PointLight(0x7c3aed, 4.0, 9.5, 1.5);
  spotLight.position.set(CATHODE_X + 0.85, TUBE_Y + 0.4, 0.3);
  scene.add(spotLight);

  // Subtle floor grid
  const grid = new THREE.GridHelper(32, 32, 0x1e3a5f, 0x0f172a);
  grid.position.y = -1.0;
  scene.add(grid);

  // Bench base
  const benchGeo = new THREE.BoxGeometry(10.6, 0.42, 4.6);
  const benchMat = new THREE.MeshStandardMaterial({
    color: "#111b2e",
    roughness: 0.55,
    metalness: 0.35,
  });
  const bench = new THREE.Mesh(benchGeo, benchMat);
  bench.position.set(0, -0.78, 0);
  scene.add(bench);

  // Anodized rail trim
  const trimGeo = new THREE.BoxGeometry(10.66, 0.06, 4.66);
  const trimMat = new THREE.MeshStandardMaterial({
    color: "#334155",
    roughness: 0.35,
    metalness: 0.7,
  });
  const trim = new THREE.Mesh(trimGeo, trimMat);
  trim.position.set(0, -0.56, 0);
  scene.add(trim);

  // Support cradles holding the vacuum tube
  const cradleMat = new THREE.MeshStandardMaterial({
    color: "#1e293b",
    roughness: 0.4,
    metalness: 0.65,
  });
  for (const cx of [-2.4, 2.4]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, 1.2), cradleMat);
    post.position.set(cx, -0.1, 0);
    scene.add(post);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(TUBE_RADIUS + 0.05, 0.09, 12, 36, Math.PI),
      cradleMat,
    );
    collar.position.set(cx, TUBE_Y, 0);
    collar.rotation.y = Math.PI / 2;
    collar.rotation.x = Math.PI;
    scene.add(collar);
  }

  // Quartz Vacuum Tube (transparent glass cylinder)
  const glassGeo = new THREE.CylinderGeometry(
    TUBE_RADIUS,
    TUBE_RADIUS,
    7.8,
    48,
    1,
    true,
  );
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#cbd5e1",
    transparent: true,
    opacity: 0.14,
    roughness: 0.08,
    metalness: 0.05,
    transmission: 0.15,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const glassTube = new THREE.Mesh(glassGeo, glassMat);
  glassTube.rotation.z = Math.PI / 2;
  glassTube.position.set(0, TUBE_Y, 0);
  scene.add(glassTube);

  // End flange caps
  const flangeMat = new THREE.MeshStandardMaterial({
    color: "#334155",
    roughness: 0.28,
    metalness: 0.85,
  });
  for (const side of [-1, 1]) {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(TUBE_RADIUS + 0.06, TUBE_RADIUS + 0.06, 0.26, 40),
      flangeMat,
    );
    cap.rotation.z = Math.PI / 2;
    cap.position.set(side * 3.92, TUBE_Y, 0);
    scene.add(cap);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(TUBE_RADIUS + 0.02, 0.045, 12, 48),
      new THREE.MeshStandardMaterial({ color: "#64748b", metalness: 0.9, roughness: 0.2 }),
    );
    ring.rotation.y = Math.PI / 2;
    ring.position.set(side * 3.79, TUBE_Y, 0);
    scene.add(ring);
  }

  // Cathode / Emitter plate (left, target metal)
  cathodeMat = new THREE.MeshStandardMaterial({
    color: "#d9e1eb",
    roughness: 0.26,
    metalness: 0.9,
  });
  const cathodePlate = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.18, 0.22, 36),
    cathodeMat,
  );
  cathodePlate.rotation.z = Math.PI / 2;
  cathodePlate.position.set(CATHODE_X, TUBE_Y, 0);
  scene.add(cathodePlate);

  // Subtle metallic bevel ring on cathode
  const cathodeRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.18, 0.04, 12, 40),
    new THREE.MeshStandardMaterial({ color: "#f59e0b", roughness: 0.35, metalness: 0.8 }),
  );
  cathodeRim.rotation.y = Math.PI / 2;
  cathodeRim.position.set(CATHODE_X + 0.08, TUBE_Y, 0);
  scene.add(cathodeRim);

  // Cathode stem
  const stemMat = new THREE.MeshStandardMaterial({
    color: "#b45309",
    roughness: 0.32,
    metalness: 0.9,
  });
  const cathodeStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 1.5, 16),
    stemMat,
  );
  cathodeStem.rotation.z = Math.PI / 2;
  cathodeStem.position.set(CATHODE_X - 0.78, TUBE_Y, 0);
  scene.add(cathodeStem);

  // Collector / Anode plate (right)
  collectorMat = new THREE.MeshStandardMaterial({
    color: "#94a3b8",
    roughness: 0.28,
    metalness: 0.88,
  });
  const collectorPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, 0.2, 36),
    collectorMat,
  );
  collectorPlate.rotation.z = Math.PI / 2;
  collectorPlate.position.set(COLLECTOR_X, TUBE_Y, 0);
  scene.add(collectorPlate);

  const collectorStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 1.5, 16),
    stemMat,
  );
  collectorStem.rotation.z = Math.PI / 2;
  collectorStem.position.set(COLLECTOR_X + 0.78, TUBE_Y, 0);
  scene.add(collectorStem);

  // Benchtop DC Power Supply & Microammeter Console (front)
  const consoleBody = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.92, 1.35),
    new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.45, metalness: 0.5 }),
  );
  consoleBody.position.set(0, -0.1, 1.9);
  scene.add(consoleBody);

  consoleCanvas = document.createElement("canvas");
  consoleCanvas.width = 512;
  consoleCanvas.height = 148;
  consoleCtx = consoleCanvas.getContext("2d");
  consoleTexture = new THREE.CanvasTexture(consoleCanvas);
  consoleTexture.colorSpace = THREE.SRGBColorSpace;
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 0.76),
    new THREE.MeshBasicMaterial({ map: consoleTexture }),
  );
  screenMesh.position.set(0, -0.05, 2.585);
  scene.add(screenMesh);

  // External circuit loop wires connecting collector -> console -> cathode
  circuitCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(COLLECTOR_X + 1.1, TUBE_Y, 0),
    new THREE.Vector3(4.55, TUBE_Y, 0.25),
    new THREE.Vector3(4.55, 0.15, 1.3),
    new THREE.Vector3(2.1, -0.1, 1.9),
    new THREE.Vector3(-2.1, -0.1, 1.9),
    new THREE.Vector3(-4.55, 0.15, 1.3),
    new THREE.Vector3(-4.55, TUBE_Y, 0.25),
    new THREE.Vector3(CATHODE_X - 1.1, TUBE_Y, 0),
  ]);
  const wireGeo = new THREE.TubeGeometry(circuitCurve, 64, 0.055, 10, false);
  const wireMat = new THREE.MeshStandardMaterial({
    color: "#334155",
    roughness: 0.42,
    metalness: 0.75,
  });
  scene.add(new THREE.Mesh(wireGeo, wireMat));

  // Animated electron flow beads along external wire
  const beadGeo = new THREE.SphereGeometry(0.085, 10, 10);
  const beadMat = new THREE.MeshBasicMaterial({ color: "#38bdf8" });
  circuitBeads = [];
  for (let i = 0; i < 10; i++) {
    const bead = new THREE.Mesh(beadGeo, beadMat);
    bead.userData = { t: i / 10 };
    scene.add(bead);
    circuitBeads.push(bead);
  }

  // Adjustable Light Lamp mounted above aimed at cathode center
  const lampGroup = new THREE.Group();
  lampGroup.position.copy(LAMP_POS);
  const targetCathode = new THREE.Vector3(CATHODE_X + 0.12, TUBE_Y, 0);
  lampGroup.lookAt(targetCathode);

  const housing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.48, 0.95, 24),
    new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.35, metalness: 0.8 }),
  );
  housing.rotation.x = Math.PI / 2;
  housing.position.z = -0.35;
  lampGroup.add(housing);

  const fins = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 0.12, 24),
    new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.3, metalness: 0.85 }),
  );
  fins.rotation.x = Math.PI / 2;
  fins.position.z = -0.15;
  lampGroup.add(fins);

  lampLensMat = new THREE.MeshBasicMaterial({
    color: "#7c3aed",
    transparent: true,
    opacity: 0.9,
  });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.35, 24), lampLensMat);
  lens.position.z = 0.14;
  lampGroup.add(lens);

  lampHaloMat = new THREE.MeshBasicMaterial({
    color: "#7c3aed",
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.58, 16, 16), lampHaloMat);
  halo.position.z = 0.14;
  lampGroup.add(halo);
  scene.add(lampGroup);

  // Articulated arm holding lamp
  const lampArm = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35, -0.55, -2.1),
    new THREE.Vector3(-0.35, 4.95, -2.1),
    new THREE.Vector3(-0.35, 5.45, -0.35),
    new THREE.Vector3(-0.35, 5.2, 0.25),
  ]);
  scene.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(lampArm, 32, 0.09, 10, false),
      new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.35, metalness: 0.8 }),
    ),
  );

  // Volumetric light beam cone from lamp to cathode
  beamGroup = new THREE.Group();
  const beamVec = new THREE.Vector3().subVectors(targetCathode, LAMP_POS);
  const beamLen = beamVec.length();
  const beamMid = new THREE.Vector3().addVectors(LAMP_POS, targetCathode).multiplyScalar(0.5);

  beamConeMat = new THREE.MeshBasicMaterial({
    color: "#7c3aed",
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const outerCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 1.02, beamLen, 28, 1, true),
    beamConeMat,
  );
  beamGroup.add(outerCone);

  beamInnerMat = new THREE.MeshBasicMaterial({
    color: "#a78bfa",
    transparent: true,
    opacity: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const innerCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.56, beamLen, 24, 1, true),
    beamInnerMat,
  );
  beamGroup.add(innerCone);

  beamGroup.position.copy(beamMid);
  beamGroup.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, -1, 0),
    beamVec.clone().normalize(),
  );
  scene.add(beamGroup);

  // Dynamic Groups
  fieldArrowsGroup = new THREE.Group();
  scene.add(fieldArrowsGroup);

  photonsGroup = new THREE.Group();
  scene.add(photonsGroup);

  electronsGroup = new THREE.Group();
  scene.add(electronsGroup);

  flashesGroup = new THREE.Group();
  scene.add(flashesGroup);

  labelsGroup = new THREE.Group();
  emitterLabelSprite = createTextSprite("Cathode Na");
  emitterLabelSprite.position.set(CATHODE_X, TUBE_Y + 2.15, 0);
  labelsGroup.add(emitterLabelSprite);

  collectorLabelSprite = createTextSprite("Anode C");
  collectorLabelSprite.position.set(COLLECTOR_X, TUBE_Y + 2.15, 0);
  labelsGroup.add(collectorLabelSprite);

  sourceLabelSprite = createTextSprite("Visible 400 nm");
  sourceLabelSprite.position.set(LAMP_POS.x, LAMP_POS.y + 0.92, LAMP_POS.z);
  labelsGroup.add(sourceLabelSprite);

  cathodeSignSprite = createTextSprite("−");
  cathodeSignSprite.position.set(CATHODE_X, TUBE_Y - 2.02, 0.55);
  labelsGroup.add(cathodeSignSprite);

  collectorSignSprite = createTextSprite("+");
  collectorSignSprite.position.set(COLLECTOR_X, TUBE_Y - 2.02, 0.55);
  labelsGroup.add(collectorSignSprite);

  scene.add(labelsGroup);

  resetCameraView();
  updateSceneVisuals();
  updateChart();

  clock = new THREE.Clock();
  animate();
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const baseZ = 11.4;
  const finalZ = Math.min(controls.maxDistance * 0.9, baseZ * aspectScale);
  camera.position.set(0.3, 4.1 + (aspectScale - 1) * 0.8, finalZ);
  controls.target.set(0, 1.85, 0);
  controls.update();
}

function animate() {
  animFrameId = requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());

  if (isPlaying.value) {
    // 1. Spawn Photons proportionally to flux
    const rate = physics.value.fluxRate;
    if (rate > 0) {
      photonSpawnAccum += rate * dt;
      while (photonSpawnAccum >= 1) {
        photonSpawnAccum -= 1;
        spawnPhoton();
      }
    }

    // 2. Update Photons
    for (let i = photons.length - 1; i >= 0; i--) {
      const p = photons[i]!;
      p.t += p.speed * dt;
      if (p.t >= 1) {
        if (physics.value.canEmit) {
          spawnFlash(p.end, "#67e8f9", 0.95);
          spawnElectron(p.end);
        } else {
          spawnFlash(p.end, photonColor.value.beamHex, 0.55);
        }
        disposePhoton(p);
        photons.splice(i, 1);
      } else {
        p.mesh.position.lerpVectors(p.start, p.end, p.t);
      }
    }

    // 3. Update Photoelectrons using exact energy-consistent uniform field acceleration
    //    dv_u / dt = 0.5 * s^2 * V  =>  u_turn = K_x / (-V) exactly!
    const au = 0.5 * ELECTRON_SPEED_SCALE * ELECTRON_SPEED_SCALE * voltageV.value;
    for (let i = electrons.length - 1; i >= 0; i--) {
      const e = electrons[i]!;
      e.vu += au * dt;
      e.u += e.vu * dt;
      e.y += e.vy * dt;
      e.z += e.vz * dt;

      // Softly confine transverse spread inside tube walls
      const radial = Math.hypot(e.y, e.z);
      if (radial > TUBE_RADIUS - 0.25) {
        const pull = (TUBE_RADIUS - 0.25) / radial;
        e.y *= pull;
        e.z *= pull;
        e.vy *= -0.3;
        e.vz *= -0.3;
      }

      const x = CATHODE_X + 0.14 + e.u * (GAP_LEN - 0.28);
      e.mesh.position.set(x, TUBE_Y + e.y, e.z);

      // Update trail
      e.trailLine.visible = showTrails.value;
      if (showTrails.value) {
        e.trailPoints.push(e.mesh.position.clone());
        if (e.trailPoints.length > 16) e.trailPoints.shift();
        e.trailLine.geometry.setFromPoints(e.trailPoints);
      }

      // Color tinting by instantaneous speed (white-cyan fast, indigo slow)
      const speedNorm = Math.min(1, Math.abs(e.vu) / e.maxSpeedRef);
      const eMat = e.mesh.material as THREE.MeshStandardMaterial;
      if (e.vu < 0) {
        // Returning back toward cathode!
        eMat.color.set("#fb7185");
        eMat.emissive.set("#f43f5e");
        eMat.emissiveIntensity = 1.25;
      } else {
        eMat.color.set("#38bdf8").lerp(new THREE.Color("#e0f2fe"), speedNorm);
        eMat.emissive.set("#0ea5e9").lerp(new THREE.Color("#67e8f9"), speedNorm);
        eMat.emissiveIntensity = 0.8 + 0.8 * speedNorm;
      }

      // Hit Collector plate
      if (e.u >= 1.0) {
        spawnFlash(new THREE.Vector3(COLLECTOR_X - 0.12, TUBE_Y + e.y, e.z), "#38bdf8", 0.72);
        disposeElectron(e);
        electrons.splice(i, 1);
        continue;
      }

      // Turned back & returned to Cathode
      if (e.u <= 0 && e.vu < 0) {
        spawnFlash(new THREE.Vector3(CATHODE_X + 0.12, TUBE_Y + e.y, e.z), "#fb7185", 0.65);
        disposeElectron(e);
        electrons.splice(i, 1);
      }
    }

    // 4. Update flashes
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i]!;
      f.age += dt;
      if (f.age >= f.duration) {
        flashesGroup?.remove(f.mesh);
        (f.mesh.material as THREE.Material).dispose();
        flashes.splice(i, 1);
      } else {
        const p = f.age / f.duration;
        f.mesh.scale.setScalar(0.5 + p * 1.45);
        (f.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.85;
      }
    }

    // 5. Update external circuit electron flow beads
    if (circuitCurve) {
      const cur = physics.value.currentMicroA;
      const beadSpeed = cur > 0.01 ? 0.08 + cur * 0.045 : 0;
      for (const bead of circuitBeads) {
        bead.visible = cur > 0.01;
        if (bead.visible) {
          bead.userData.t = (bead.userData.t + beadSpeed * dt) % 1;
          bead.position.copy(circuitCurve.getPointAt(bead.userData.t));
        }
      }
    }

    // Throttled live particle readout sync
    const now = performance.now();
    if (now - lastHudSync > 180) {
      lastHudSync = now;
      livePhotonCount.value = photons.length;
      liveElectronCount.value = electrons.length;
    }
  }

  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// =============================================================================
// Chart.js Analysis Charts
// =============================================================================
let chartInstance: Chart | null = null;
let chartInstanceType: "line" | "bar" | null = null;

function buildIVConfig(): ChartConfiguration {
  const limit = voltageAxisLimit.value;
  const currentPoints: { x: number; y: number }[] = [];
  const step = 0.1;
  for (let v = -limit; v <= limit + 0.001; v += step) {
    const { currentMicroA } = computePhotocurrent(
      v,
      physics.value.photonEv,
      workFunctionEv.value,
      intensity.value,
    );
    currentPoints.push({ x: Number(v.toFixed(2)), y: Number(currentMicroA.toFixed(3)) });
  }

  const datasets: ChartConfiguration["data"]["datasets"] = [
    {
      label: ui.value.chartLegendCurrent,
      data: currentPoints,
      borderColor: "#38bdf8",
      backgroundColor: "rgba(56, 189, 248, 0.16)",
      borderWidth: 2.5,
      pointRadius: 0,
      fill: true,
      tension: 0.18,
    },
  ];

  let yMax = Math.max(4, physics.value.saturationMicroA * 1.25);

  if (pinnedRef.value) {
    const refPts: { x: number; y: number }[] = [];
    for (let v = -limit; v <= limit + 0.001; v += step) {
      const { currentMicroA } = computePhotocurrent(
        v,
        pinnedRef.value.photonEv,
        pinnedRef.value.workFunctionEv,
        pinnedRef.value.intensity,
      );
      refPts.push({ x: Number(v.toFixed(2)), y: Number(currentMicroA.toFixed(3)) });
    }
    yMax = Math.max(yMax, pinnedRef.value.saturationMicroA * 1.25);
    datasets.push({
      label: `${ui.value.chartLegendRef} (${pinnedRef.value.wavelengthNm}nm ${pinnedRef.value.intensity}%)`,
      data: refPts,
      borderColor: "#94a3b8",
      borderWidth: 1.8,
      borderDash: [5, 4],
      pointRadius: 0,
      fill: false,
      tension: 0.18,
    });
  }

  if (physics.value.canEmit && intensity.value > 0) {
    datasets.push({
      label: ui.value.chartLegendVs,
      data: [{ x: -physics.value.stoppingV, y: 0 }],
      borderColor: "#fb7185",
      backgroundColor: "#f43f5e",
      pointRadius: 5,
      pointHoverRadius: 7,
      showLine: false,
    });
  }

  datasets.push({
    label: ui.value.chartLegendOp,
    data: [{ x: voltageV.value, y: physics.value.currentMicroA }],
    borderColor: "#f8fafc",
    backgroundColor: "#22d3ee",
    borderWidth: 2,
    pointRadius: 6,
    pointHoverRadius: 8,
    showLine: false,
  });

  return {
    type: "line",
    data: { datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 10, font: { size: 10 }, color: "#94a3b8" },
        },
        title: {
          display: true,
          text: ui.value.chartIVTitle,
          color: "#94a3b8",
          font: { size: 11, weight: "bold" },
        },
      },
      scales: {
        x: {
          type: "linear",
          min: -limit,
          max: limit,
          title: {
            display: true,
            text: ui.value.chartXVoltage,
            color: "#94a3b8",
            font: { size: 10 },
          },
          ticks: { font: { size: 10 }, color: "#94a3b8" },
          grid: {
            color: (ctx) =>
              ctx.tick?.value === 0 ? "rgba(148, 163, 184, 0.55)" : "rgba(148, 163, 184, 0.14)",
          },
        },
        y: {
          min: 0,
          suggestedMax: Math.ceil(yMax),
          title: {
            display: true,
            text: ui.value.chartYCurrent,
            color: "#94a3b8",
            font: { size: 10 },
          },
          ticks: { font: { size: 10 }, color: "#94a3b8" },
          grid: { color: "rgba(148, 163, 184, 0.14)" },
        },
      },
    },
  };
}

function buildEnergyConfig(): ChartConfiguration {
  const maxVal = Math.max(8, Math.ceil(Math.max(physics.value.photonEv, workFunctionEv.value) + 1));
  return {
    type: "bar",
    data: {
      labels: ui.value.chartEnergyLabels,
      datasets: [
        {
          label: ui.value.chartEnergyY,
          data: [
            Number(physics.value.photonEv.toFixed(3)),
            Number(workFunctionEv.value.toFixed(3)),
            Number(physics.value.kMaxEv.toFixed(3)),
          ],
          backgroundColor: [
            photonUiHex.value,
            "#f59e0b",
            physics.value.canEmit ? "#22d3ee" : "#475569",
          ],
          borderRadius: 6,
          barPercentage: 0.62,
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
          text: ui.value.chartEnergyTitle,
          color: "#94a3b8",
          font: { size: 11, weight: "bold" },
        },
      },
      scales: {
        x: {
          ticks: { font: { size: 10 }, color: "#94a3b8" },
          grid: { display: false },
        },
        y: {
          min: 0,
          max: maxVal,
          title: {
            display: true,
            text: ui.value.chartEnergyY,
            color: "#94a3b8",
            font: { size: 10 },
          },
          ticks: { font: { size: 10 }, color: "#94a3b8" },
          grid: { color: "rgba(148, 163, 184, 0.14)" },
        },
      },
    },
  };
}

function buildKFConfig(): ChartConfiguration {
  const fMin = 2; // ×10^14 Hz
  const fMax = 30; // ×10^14 Hz
  const fCur = physics.value.freqHz / 1e14;
  const hUnit = H_EV_S * 1e14; // eV / (10^14 Hz)

  const makeMetalLine = (workEv: number) => {
    const f0 = workEv / hUnit;
    return [
      { x: Math.max(fMin, f0), y: Math.max(0, hUnit * Math.max(fMin, f0) - workEv) },
      { x: fMax, y: Math.max(0, hUnit * fMax - workEv) },
    ];
  };

  const datasets: ChartConfiguration["data"]["datasets"] = [
    {
      label: `${ui.value.chartKFLegendCurrent} (${currentMetalShort.value})`,
      data: makeMetalLine(workFunctionEv.value),
      borderColor: "#22d3ee",
      borderWidth: 2.6,
      pointRadius: 0,
      fill: false,
    },
    {
      label: ui.value.chartKFLegendPoint,
      data: [{ x: fCur, y: physics.value.kMaxEv }],
      borderColor: "#f8fafc",
      backgroundColor: photonUiHex.value,
      borderWidth: 2,
      pointRadius: 6,
      pointHoverRadius: 8,
      showLine: false,
    },
  ];

  // Add subtle reference lines for Na, Zn, Pt so students see parallel lines of slope h
  const refMetals = [
    { id: "na", label: "Na", w: 2.28, color: "rgba(148, 163, 184, 0.45)" },
    { id: "zn", label: "Zn", w: 4.3, color: "rgba(251, 191, 36, 0.4)" },
    { id: "pt", label: "Pt", w: 5.65, color: "rgba(244, 114, 182, 0.4)" },
  ];
  for (const rm of refMetals) {
    if (rm.id === selectedMetalId.value) continue;
    datasets.push({
      label: rm.label,
      data: makeMetalLine(rm.w),
      borderColor: rm.color,
      borderWidth: 1.4,
      borderDash: [4, 4],
      pointRadius: 0,
      fill: false,
    });
  }

  return {
    type: "line",
    data: { datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 10, font: { size: 10 }, color: "#94a3b8" },
        },
        title: {
          display: true,
          text: ui.value.chartKFTitle,
          color: "#94a3b8",
          font: { size: 11, weight: "bold" },
        },
      },
      scales: {
        x: {
          type: "linear",
          min: fMin,
          max: fMax,
          title: {
            display: true,
            text: ui.value.chartKFX,
            color: "#94a3b8",
            font: { size: 10 },
          },
          ticks: { font: { size: 10 }, color: "#94a3b8" },
          grid: { color: "rgba(148, 163, 184, 0.14)" },
        },
        y: {
          min: 0,
          max: 11,
          title: {
            display: true,
            text: ui.value.chartKFY,
            color: "#94a3b8",
            font: { size: 10 },
          },
          ticks: { font: { size: 10 }, color: "#94a3b8" },
          grid: { color: "rgba(148, 163, 184, 0.14)" },
        },
      },
    },
  };
}

function updateChart() {
  if (!chartCanvasRef.value) return;
  const nextType: "line" | "bar" = chartMode.value === "energy" ? "bar" : "line";
  const config =
    chartMode.value === "iv"
      ? buildIVConfig()
      : chartMode.value === "energy"
        ? buildEnergyConfig()
        : buildKFConfig();

  if (chartInstance && chartInstanceType !== nextType) {
    chartInstance.destroy();
    chartInstance = null;
    chartInstanceType = null;
  }

  if (chartInstance) {
    chartInstance.data = config.data;
    chartInstance.options = config.options!;
    chartInstance.update();
  } else {
    chartInstance = new Chart(chartCanvasRef.value, config);
    chartInstanceType = nextType;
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
watch(
  [
    wavelengthNm,
    intensity,
    workFunctionEv,
    voltageV,
    showFieldLines,
    showTrails,
    showWavePackets,
    showLabels3D,
    pinnedRef,
  ],
  () => {
    updateSceneVisuals();
    updateChart();
  },
);

watch([chartMode, locale], () => {
  updateSceneVisuals();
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
  window.removeEventListener("resize", handleWindowResize);
  stopResize();
  if (animFrameId !== null) cancelAnimationFrame(animFrameId);
  clearDynamicParticles();
  consoleTexture?.dispose();
  sharedElectronGeo?.dispose();
  sharedPhotonCoreGeo?.dispose();
  sharedFlashGeo?.dispose();
  chartInstance?.destroy();
  controls?.dispose();
  renderer?.dispose();
});
</script>

<style scoped>
.spectrum-range {
  background: linear-gradient(
    to right,
    #4c1d95 0%,
    #7c3aed 33%,
    #2563eb 45%,
    #06b6d4 52%,
    #22c55e 59%,
    #eab308 64%,
    #f97316 69%,
    #ef4444 76%,
    #7f1d1d 100%
  );
  border-radius: 9999px;
  height: 0.5rem;
}
</style>
