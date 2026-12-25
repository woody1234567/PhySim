<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Optical Bench Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#07101f]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
        :class="
          isDraggingLaser
            ? 'cursor-grabbing'
            : isHoveringLaser
              ? 'cursor-grab'
              : 'cursor-default'
        "
      ></canvas>

      <!-- SSR Placeholder -->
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
            class="font-bold text-sky-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon
              name="lucide:sun-medium"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.statusLabel }}</span>
            <span :class="statusColorClass" class="font-semibold text-right">{{
              statusText
            }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-emerald-300">
            <span>θ<sub>1</sub> / θ<sub>r</sub></span>
            <span>{{ incidentAngle.toFixed(1) }}°</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-sky-300">
            <span>θ<sub>2</sub></span>
            <span>{{
              physics.isTIR
                ? ui.tirShort
                : `${physics.theta2Deg.toFixed(1)}°`
            }}</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-amber-300">
              <span>θ<sub>c</sub></span>
              <span>{{ formattedCriticalAngle }}</span>
            </div>
            <div class="flex justify-between gap-4 text-rose-300">
              <span>R / T</span>
              <span
                >{{ (physics.reflectance * 100).toFixed(1) }}% /
                {{ (physics.transmittance * 100).toFixed(1) }}%</span
              >
            </div>
            <div class="flex justify-between gap-4 text-violet-300">
              <span>θ<sub>B</sub></span>
              <span>{{ physics.brewsterDeg.toFixed(1) }}°</span>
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
              showProtractor
                ? 'btn-primary border-primary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleProtractorTitle"
            @click="showProtractor = !showProtractor"
          >
            <Icon name="lucide:compass" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.protractor }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showPulses
                ? 'btn-info border-info'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.togglePulsesTitle"
            @click="showPulses = !showPulses"
          >
            <Icon name="lucide:waves" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.wavefronts }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              dispersionMode
                ? 'btn-secondary border-secondary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleDispersionTitle"
            @click="dispersionMode = !dispersionMode"
          >
            <Icon name="lucide:sparkles" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.dispersion }}</span>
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

      <!-- Bottom Overlay Bar (Status Badge + Drag Hint / Legend) -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <!-- Drag Hint (Desktop / Tablet) -->
        <div
          class="hidden sm:flex items-center gap-1.5 rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-3 py-1.5 text-[11px] border border-white/10 shadow-lg"
        >
          <Icon name="lucide:pointer" class="h-3.5 w-3.5 text-sky-400" />
          <span>{{ ui.dragLaserHint }}</span>
        </div>

        <!-- Regime Notice Badge -->
        <div
          v-if="statusNotice"
          class="rounded-xl backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2 font-mono text-[10px] sm:text-xs shadow-lg border flex items-center gap-1.5 max-w-full sm:mx-auto"
          :class="statusNotice.className"
        >
          <Icon :name="statusNotice.icon" class="h-3.5 w-3.5 shrink-0" />
          <span class="truncate">{{ statusNotice.text }}</span>
        </div>

        <!-- Compact Legend -->
        <div
          class="hidden md:flex items-center gap-3 rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-3 py-1.5 text-[11px] border border-white/10 shadow-lg self-start sm:self-end sm:ml-auto"
        >
          <span class="flex items-center gap-1.5">
            <span
              class="inline-block h-2 w-2 rounded-full"
              :style="{ backgroundColor: beamHex }"
            ></span>
            {{ ui.legendIncident }}
          </span>
          <span class="flex items-center gap-1.5">
            <span
              class="inline-block h-2 w-2 rounded-full border border-white/60"
              :style="{
                backgroundColor: beamHex,
                opacity: Math.max(0.25, physics.reflectance),
              }"
            ></span>
            {{ ui.legendReflected }}
          </span>
          <span
            v-if="physics.hasCriticalAngle"
            class="flex items-center gap-1.5 text-amber-300"
          >
            <span
              class="inline-block h-0.5 w-3 border-t-2 border-dashed border-amber-400"
            ></span>
            θ<sub>c</sub>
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
              <Icon name="lucide:sun-medium" class="h-5 w-5 text-primary" />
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
                  formula="n_1 \sin\theta_1 = n_2 \sin\theta_2"
                />
              </div>
              <p class="text-xs text-base-content/75">
                {{ ui.helpSnellNote }}
              </p>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="\sin\theta_c = \frac{n_2}{n_1} \;\; (n_1 > n_2), \qquad \tan\theta_B = \frac{n_2}{n_1}"
                />
              </div>
              <p class="text-xs text-base-content/75">
                {{ ui.helpCriticalBrewsterNote }}
              </p>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="R_s = \left|\frac{n_1\cos\theta_1 - n_2\cos\theta_2}{n_1\cos\theta_1 + n_2\cos\theta_2}\right|^2, \qquad R_p = \left|\frac{n_2\cos\theta_1 - n_1\cos\theta_2}{n_2\cos\theta_1 + n_1\cos\theta_2}\right|^2"
                />
              </div>
              <p class="text-xs text-base-content/75">
                {{ ui.helpFresnelNote }}
              </p>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="v = \frac{c}{n}, \qquad \lambda_{\text{medium}} = \frac{\lambda_0}{n}"
                />
              </div>
            </div>

            <div class="space-y-2">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon
                  name="lucide:mouse-pointer-click"
                  class="h-4 w-4 text-secondary"
                />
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

            <!-- Incident Angle Slider -->
            <div class="space-y-1 pt-2 border-t border-base-200">
              <div class="flex justify-between items-center text-xs">
                <label class="font-semibold flex items-center gap-1">
                  {{ ui.incidentAngleLabel }}
                  <span class="font-mono text-base-content/70">(θ₁)</span>
                </label>
                <span class="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {{ incidentAngle.toFixed(1) }}°
                </span>
              </div>
              <input
                v-model.number="incidentAngle"
                type="range"
                min="0"
                max="89.5"
                step="0.5"
                class="range range-primary range-sm lg:range-xs w-full"
                @input="activePresetId = ''"
              />
              <div class="flex flex-wrap gap-1 pt-0.5">
                <button
                  type="button"
                  class="btn btn-ghost bg-base-200 hover:bg-base-300 h-7 lg:h-6 min-h-0 px-2 text-[11px] font-mono"
                  @click="setIncidentAngle(0)"
                >
                  0°
                </button>
                <button
                  type="button"
                  class="btn btn-ghost bg-base-200 hover:bg-base-300 h-7 lg:h-6 min-h-0 px-2 text-[11px] font-mono"
                  @click="setIncidentAngle(30)"
                >
                  30°
                </button>
                <button
                  type="button"
                  class="btn btn-ghost bg-base-200 hover:bg-base-300 h-7 lg:h-6 min-h-0 px-2 text-[11px] font-mono"
                  @click="setIncidentAngle(45)"
                >
                  45°
                </button>
                <button
                  v-if="physics.hasCriticalAngle"
                  type="button"
                  class="btn btn-warning btn-soft h-7 lg:h-6 min-h-0 px-2 text-[11px] font-mono"
                  :title="ui.jumpCriticalTitle"
                  @click="setIncidentAngle(physics.criticalDeg)"
                >
                  θ<sub>c</sub> {{ physics.criticalDeg.toFixed(1) }}°
                </button>
                <button
                  type="button"
                  class="btn btn-secondary btn-soft h-7 lg:h-6 min-h-0 px-2 text-[11px] font-mono"
                  :title="ui.jumpBrewsterTitle"
                  @click="setIncidentAngle(physics.brewsterDeg)"
                >
                  θ<sub>B</sub> {{ physics.brewsterDeg.toFixed(1) }}°
                </button>
              </div>
            </div>

            <!-- Medium 1 (Upper / Incident) -->
            <div class="space-y-1.5 pt-2 border-t border-base-200">
              <div class="flex justify-between items-center text-xs">
                <label class="font-semibold">{{ ui.medium1Label }}</label>
                <span class="font-mono font-bold text-primary">
                  n₁ = {{ n1.toFixed(3) }}
                </span>
              </div>
              <select
                v-model="material1Id"
                class="select select-bordered select-sm lg:select-xs w-full"
                @change="onMaterialSelect(1)"
              >
                <option
                  v-for="mat in materials"
                  :key="mat.id"
                  :value="mat.id"
                >
                  {{ l(mat.name) }} ({{ mat.n.toFixed(3) }})
                </option>
                <option value="custom">{{ ui.customMaterial }}</option>
              </select>
              <input
                v-model.number="n1"
                type="range"
                min="1"
                max="2.6"
                step="0.01"
                class="range range-info range-sm lg:range-xs w-full"
                @input="onCustomIndexChange(1)"
              />
            </div>

            <!-- Medium 2 (Lower / Transmitted) -->
            <div class="space-y-1.5 pt-2 border-t border-base-200">
              <div class="flex justify-between items-center text-xs">
                <label class="font-semibold">{{ ui.medium2Label }}</label>
                <span class="font-mono font-bold text-secondary">
                  n₂ = {{ n2.toFixed(3) }}
                </span>
              </div>
              <select
                v-model="material2Id"
                class="select select-bordered select-sm lg:select-xs w-full"
                @change="onMaterialSelect(2)"
              >
                <option
                  v-for="mat in materials"
                  :key="mat.id"
                  :value="mat.id"
                >
                  {{ l(mat.name) }} ({{ mat.n.toFixed(3) }})
                </option>
                <option value="custom">{{ ui.customMaterial }}</option>
              </select>
              <input
                v-model.number="n2"
                type="range"
                min="1"
                max="2.6"
                step="0.01"
                class="range range-secondary range-sm lg:range-xs w-full"
                @input="onCustomIndexChange(2)"
              />
            </div>

            <!-- Swap Media Button -->
            <button
              type="button"
              class="btn btn-outline btn-sm lg:btn-xs w-full gap-1.5 border-base-300"
              @click="swapMedia"
            >
              <Icon name="lucide:arrow-up-down" class="h-3.5 w-3.5" />
              {{ ui.swapMedia }}
            </button>

            <!-- Light Source & Dispersion -->
            <div class="space-y-2 pt-2 border-t border-base-200">
              <div class="flex items-center justify-between">
                <label class="text-xs font-semibold flex items-center gap-1.5">
                  <Icon name="lucide:sparkles" class="h-3.5 w-3.5 text-secondary" />
                  {{ ui.whiteLightLabel }}
                </label>
                <input
                  v-model="dispersionMode"
                  type="checkbox"
                  class="toggle toggle-secondary toggle-sm lg:toggle-xs"
                />
              </div>

              <div v-if="!dispersionMode" class="space-y-1">
                <div class="flex justify-between items-center text-xs">
                  <span class="text-base-content/80">{{ ui.wavelengthLabel }}</span>
                  <span class="font-mono font-bold flex items-center gap-1.5">
                    <span
                      class="inline-block h-2.5 w-2.5 rounded-full border border-base-content/20"
                      :style="{ backgroundColor: beamHex }"
                    ></span>
                    {{ wavelengthNm }} nm
                  </span>
                </div>
                <input
                  v-model.number="wavelengthNm"
                  type="range"
                  min="400"
                  max="700"
                  step="5"
                  class="range range-sm lg:range-xs w-full wavelength-range"
                />
              </div>

              <div v-else class="space-y-1.5">
                <div class="flex justify-between items-center text-xs">
                  <span class="text-base-content/80">{{
                    ui.dispersionScaleLabel
                  }}</span>
                  <span class="font-mono text-[11px] font-semibold">
                    {{
                      dispersionScale === 1
                        ? ui.dispersionPhysical
                        : `${dispersionScale}×`
                    }}
                  </span>
                </div>
                <div class="grid grid-cols-3 gap-1">
                  <button
                    v-for="s in [1, 3, 6]"
                    :key="s"
                    type="button"
                    class="btn h-7 lg:h-6 min-h-0 text-[11px]"
                    :class="
                      dispersionScale === s
                        ? 'btn-secondary'
                        : 'btn-ghost bg-base-200'
                    "
                    @click="dispersionScale = s"
                  >
                    {{ s === 1 ? '1×' : `${s}×` }}
                  </button>
                </div>
              </div>
            </div>

            <!-- Polarization Selector -->
            <div class="space-y-1.5 pt-2 border-t border-base-200">
              <div class="flex justify-between items-center text-xs">
                <label class="font-semibold">{{ ui.polarizationLabel }}</label>
                <span class="font-mono text-[10px] text-base-content/60">
                  Fresnel
                </span>
              </div>
              <div class="grid grid-cols-3 gap-1">
                <button
                  v-for="pol in polarizationOptions"
                  :key="pol.id"
                  type="button"
                  class="btn h-7 lg:h-6 min-h-0 text-[11px] px-1"
                  :class="
                    polarization === pol.id
                      ? 'btn-accent'
                      : 'btn-ghost bg-base-200'
                  "
                  @click="polarization = pol.id"
                >
                  {{ l(pol.label) }}
                </button>
              </div>
            </div>

            <!-- Visual Toggles -->
            <div class="grid grid-cols-2 gap-2 pt-2 border-t border-base-200 text-xs">
              <label class="flex items-center justify-between gap-1 cursor-pointer">
                <span class="truncate">{{ ui.protractor }}</span>
                <input
                  v-model="showProtractor"
                  type="checkbox"
                  class="toggle toggle-primary toggle-xs"
                />
              </label>
              <label class="flex items-center justify-between gap-1 cursor-pointer">
                <span class="truncate">{{ ui.angleArcs }}</span>
                <input
                  v-model="showAngleArcs"
                  type="checkbox"
                  class="toggle toggle-primary toggle-xs"
                />
              </label>
              <label class="flex items-center justify-between gap-1 cursor-pointer">
                <span class="truncate">{{ ui.wavefronts }}</span>
                <input
                  v-model="showPulses"
                  type="checkbox"
                  class="toggle toggle-info toggle-xs"
                />
              </label>
              <label class="flex items-center justify-between gap-1 cursor-pointer">
                <span class="truncate">{{ ui.criticalGuide }}</span>
                <input
                  v-model="showCriticalGuide"
                  type="checkbox"
                  class="toggle toggle-warning toggle-xs"
                />
              </label>
            </div>

            <!-- Reset Button -->
            <div class="flex gap-1.5 pt-1">
              <button
                type="button"
                class="btn btn-primary btn-sm lg:btn-xs flex-1 gap-1.5"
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
            <div class="grid grid-cols-2 gap-1">
              <button
                type="button"
                class="btn h-7 lg:h-6 min-h-0 text-[11px]"
                :class="
                  chartMode === 'angle'
                    ? 'btn-secondary'
                    : 'btn-ghost bg-base-200'
                "
                @click="chartMode = 'angle'"
              >
                {{ ui.chartModeAngle }}
              </button>
              <button
                type="button"
                class="btn h-7 lg:h-6 min-h-0 text-[11px]"
                :class="
                  chartMode === 'fresnel'
                    ? 'btn-secondary'
                    : 'btn-ghost bg-base-200'
                "
                @click="chartMode = 'fresnel'"
              >
                {{ ui.chartModeFresnel }}
              </button>
            </div>

            <div class="h-60 sm:h-64 lg:h-52 w-full">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <p class="text-[11px] text-base-content/70 leading-snug">
              {{ chartMode === 'angle' ? ui.chartAngleHint : ui.chartFresnelHint }}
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
            <!-- Core Angles Grid -->
            <div class="grid grid-cols-2 gap-1.5 text-xs font-mono">
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataIncident }} (θ₁)
                </div>
                <div class="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {{ incidentAngle.toFixed(2) }}°
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataRefracted }} (θ₂)
                </div>
                <div
                  class="text-sm font-bold"
                  :class="
                    physics.isTIR
                      ? 'text-amber-500'
                      : 'text-sky-600 dark:text-sky-400'
                  "
                >
                  {{
                    physics.isTIR
                      ? ui.tirShort
                      : `${physics.theta2Deg.toFixed(2)}°`
                  }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataCritical }} (θ<sub>c</sub>)
                </div>
                <div class="text-sm font-bold text-amber-600 dark:text-amber-400">
                  {{ formattedCriticalAngle }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataBrewster }} (θ<sub>B</sub>)
                </div>
                <div class="text-sm font-bold text-violet-600 dark:text-violet-400">
                  {{ physics.brewsterDeg.toFixed(2) }}°
                </div>
              </div>
            </div>

            <!-- Power Split Bar (R vs T) -->
            <div class="space-y-1 text-xs">
              <div class="flex justify-between font-mono text-[11px]">
                <span class="text-rose-500 font-semibold">
                  R = {{ (physics.reflectance * 100).toFixed(1) }}%
                </span>
                <span class="text-sky-500 font-semibold">
                  T = {{ (physics.transmittance * 100).toFixed(1) }}%
                </span>
              </div>
              <div
                class="w-full h-2.5 rounded-full overflow-hidden flex bg-base-300"
              >
                <div
                  class="bg-rose-500 transition-all duration-100"
                  :style="{ width: `${physics.reflectance * 100}%` }"
                ></div>
                <div
                  class="bg-sky-500 transition-all duration-100"
                  :style="{ width: `${physics.transmittance * 100}%` }"
                ></div>
              </div>
            </div>

            <!-- Snell Ratio & Wave Properties Table -->
            <div
              class="rounded-lg bg-base-200/80 p-2 space-y-1 text-[11px] font-mono"
            >
              <div class="flex justify-between">
                <span class="text-base-content/70 font-sans">n₁ sin θ₁</span>
                <span>{{ physics.n1SinTheta1.toFixed(4) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/70 font-sans">n₂ sin θ₂</span>
                <span>{{
                  physics.isTIR ? "— (TIR)" : physics.n2SinTheta2.toFixed(4)
                }}</span>
              </div>
              <div class="flex justify-between border-t border-base-300 pt-1">
                <span class="text-base-content/70 font-sans">
                  {{ ui.dataSpeed1 }} (v₁)
                </span>
                <span>{{ (physics.v1 / 1e8).toFixed(3) }} ×10⁸ m/s</span>
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/70 font-sans">
                  {{ ui.dataSpeed2 }} (v₂)
                </span>
                <span>{{ (physics.v2 / 1e8).toFixed(3) }} ×10⁸ m/s</span>
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/70 font-sans">
                  λ₁ / λ₂
                </span>
                <span
                  >{{ physics.lambda1Nm.toFixed(0) }} /
                  {{ physics.lambda2Nm.toFixed(0) }} nm</span
                >
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/70 font-sans">
                  R<sub>s</sub> / R<sub>p</sub>
                </span>
                <span
                  >{{ (physics.rs * 100).toFixed(1) }}% /
                  {{ (physics.rp * 100).toFixed(1) }}%</span
                >
              </div>
            </div>

            <!-- Dispersion Spectrum Breakdown -->
            <div v-if="dispersionMode" class="space-y-1">
              <div class="text-[11px] font-semibold text-base-content/70">
                {{ ui.spectrumTableTitle }}
              </div>
              <div
                class="rounded-lg bg-base-200/80 divide-y divide-base-300 text-[10px] font-mono overflow-hidden"
              >
                <div
                  v-for="ray in dispersionRays"
                  :key="ray.wavelengthNm"
                  class="flex items-center justify-between px-2 py-1"
                >
                  <span class="flex items-center gap-1.5">
                    <span
                      class="inline-block h-2 w-2 rounded-full"
                      :style="{ backgroundColor: ray.hex }"
                    ></span>
                    {{ ray.wavelengthNm }} nm
                  </span>
                  <span class="text-base-content/65">
                    n₂={{ ray.n2Eff.toFixed(3) }}
                  </span>
                  <span
                    :class="ray.isTIR ? 'text-amber-500 font-bold' : ''"
                  >
                    {{ ray.isTIR ? ui.tirShort : `${ray.theta2Deg.toFixed(1)}°` }}
                  </span>
                </div>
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
import type { LocalizedText } from "~/composables/useI18n";

type MobilePanelTab = "control" | "chart" | "data";
type PolarizationMode = "unpolarized" | "s" | "p";
type ChartMode = "angle" | "fresnel";

interface MaterialDef {
  id: string;
  name: LocalizedText;
  n: number;
  cauchyB: number; // um^2
  tint: string;
  opacity: number;
}

interface ScenarioPreset {
  id: string;
  label: LocalizedText;
  icon: string;
  mat1: string;
  mat2: string;
  angle: number;
  dispersion?: boolean;
  wavelength?: number;
  polarization?: PolarizationMode;
}

const SPEED_OF_LIGHT = 299792458; // m/s
const REF_LAMBDA_UM = 0.5893; // Sodium D-line
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

// 3D Geometry Constants
const BOX_HALF_W = 6.8;
const BOX_HEIGHT = 4.6;
const BOX_DEPTH = 3.2;
const LASER_ARM_R = 4.35;
const RAY_Z = 0;

const SPECTRAL_WAVELENGTHS = [700, 620, 580, 530, 470, 440, 405];

const materials: MaterialDef[] = [
  {
    id: "vacuum",
    name: { en: "Vacuum", "zh-TW": "真空" },
    n: 1.0,
    cauchyB: 0,
    tint: "#0f172a",
    opacity: 0.04,
  },
  {
    id: "air",
    name: { en: "Air", "zh-TW": "空氣" },
    n: 1.0003,
    cauchyB: 0.00001,
    tint: "#1e293b",
    opacity: 0.06,
  },
  {
    id: "ice",
    name: { en: "Ice", "zh-TW": "冰" },
    n: 1.31,
    cauchyB: 0.0028,
    tint: "#7dd3fc",
    opacity: 0.16,
  },
  {
    id: "water",
    name: { en: "Water", "zh-TW": "水" },
    n: 1.333,
    cauchyB: 0.0031,
    tint: "#0284c7",
    opacity: 0.22,
  },
  {
    id: "ethanol",
    name: { en: "Ethanol", "zh-TW": "乙醇（酒精）" },
    n: 1.36,
    cauchyB: 0.0042,
    tint: "#38bdf8",
    opacity: 0.2,
  },
  {
    id: "crown",
    name: { en: "Crown Glass", "zh-TW": "冕牌玻璃" },
    n: 1.52,
    cauchyB: 0.0045,
    tint: "#34d399",
    opacity: 0.22,
  },
  {
    id: "flint",
    name: { en: "Flint Glass", "zh-TW": "火石玻璃" },
    n: 1.62,
    cauchyB: 0.0135,
    tint: "#6ee7b7",
    opacity: 0.26,
  },
  {
    id: "diamond",
    name: { en: "Diamond", "zh-TW": "鑽石" },
    n: 2.417,
    cauchyB: 0.0125,
    tint: "#c4b5fd",
    opacity: 0.28,
  },
];

const scenarioPresets: ScenarioPreset[] = [
  {
    id: "air-water",
    label: { en: "Air → Water", "zh-TW": "空氣 → 水" },
    icon: "lucide:droplets",
    mat1: "air",
    mat2: "water",
    angle: 45,
    dispersion: false,
    wavelength: 530,
  },
  {
    id: "water-air-tir",
    label: { en: "Water → Air (TIR)", "zh-TW": "水 → 空氣（全反射）" },
    icon: "lucide:corner-up-right",
    mat1: "water",
    mat2: "air",
    angle: 54,
    dispersion: false,
    wavelength: 530,
  },
  {
    id: "glass-air-crit",
    label: { en: "Glass → Air (θc)", "zh-TW": "玻璃 → 空氣（臨界角）" },
    icon: "lucide:scan-line",
    mat1: "crown",
    mat2: "air",
    angle: 41.1,
    dispersion: false,
    wavelength: 580,
  },
  {
    id: "diamond-air",
    label: { en: "Diamond → Air", "zh-TW": "鑽石 → 空氣" },
    icon: "lucide:gem",
    mat1: "diamond",
    mat2: "air",
    angle: 35,
    dispersion: false,
    wavelength: 470,
  },
  {
    id: "dispersion",
    label: { en: "Dispersion", "zh-TW": "白光色散" },
    icon: "lucide:sparkles",
    mat1: "air",
    mat2: "flint",
    angle: 62,
    dispersion: true,
  },
  {
    id: "brewster",
    label: { en: "Brewster (p-pol)", "zh-TW": "布魯斯特角" },
    icon: "lucide:sun-dim",
    mat1: "air",
    mat2: "crown",
    angle: 56.7,
    dispersion: false,
    wavelength: 580,
    polarization: "p",
  },
];

const polarizationOptions: { id: PolarizationMode; label: LocalizedText }[] = [
  { id: "unpolarized", label: { en: "Unpol", "zh-TW": "非偏振" } },
  { id: "s", label: { en: "s-pol", "zh-TW": "s 偏振" } },
  { id: "p", label: { en: "p-pol", "zh-TW": "p 偏振" } },
];

// i18n
const { locale, l } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "折射定律與全反射（斯乃爾定律） - PhySim",
        pageDesc:
          "互動式 3D 斯乃爾定律與全反射實驗室，支援拖曳雷射角度、臨界角、菲涅爾反射率、白光色散與布魯斯特角觀察。",
        loadingEnv: "正在載入光學實驗室...",
        hudTitle: "斯乃爾定律與全反射",
        statusLabel: "現象",
        tirShort: "全反射",
        statusRefraction: "折射 + 反射",
        statusCritical: "臨界角附近",
        statusTIR: "全反射 (TIR)",
        statusBrewster: "布魯斯特角 (Rₚ≈0)",
        statusNormal: "正向入射",
        statusNoBend: "無偏折 (n₁=n₂)",
        protractor: "量角器",
        wavefronts: "光波脈衝",
        dispersion: "色散",
        angleArcs: "角度弧",
        criticalGuide: "臨界線",
        toggleProtractorTitle: "顯示／隱藏圓形量角器",
        togglePulsesTitle: "顯示／隱藏光波傳播脈衝（觀察波速與波長變化）",
        toggleDispersionTitle: "切換單色雷射／白光色散模式",
        resetCameraTitle: "重設 3D 視角",
        helpTitle: "物理原理與操作說明",
        dragLaserHint: "可直接在 3D 畫面拖曳雷射發射器改變入射角",
        legendIncident: "入射光",
        legendReflected: "反射光（亮度∝R）",
        noticeTIR: "θ₁ ≥ θc — 發生全反射，折射光消失 (R = 100%)",
        noticeCritical: "θ₁ ≈ θc — 折射光沿著介面掠射 (θ₂ → 90°)",
        noticeBrewster: "θ₁ ≈ θB — p 偏振反射光強度接近 0%",
        dragResizeTitle: "拖曳調整側欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        presetsLabel: "經典情境預設",
        incidentAngleLabel: "入射角",
        jumpCriticalTitle: "跳至臨界角 θc",
        jumpBrewsterTitle: "跳至布魯斯特角 θB",
        medium1Label: "上方介質 1（入射）",
        medium2Label: "下方介質 2（折射）",
        customMaterial: "自訂折射率",
        swapMedia: "交換上下介質 (n₁ ↔ n₂)",
        whiteLightLabel: "白光色散模式（柯西公式）",
        wavelengthLabel: "雷射波長 λ₀",
        dispersionScaleLabel: "色散放大倍率（便於觀察）",
        dispersionPhysical: "1×（真實物理比例）",
        polarizationLabel: "偏振態（影響反射率）",
        resetAll: "重設實驗",
        chartModeAngle: "折射角 θ₂-θ₁",
        chartModeFresnel: "反射／穿透率 R,T",
        chartAngleTitle: "折射角 θ₂ 與入射角 θ₁ 關係圖",
        chartFresnelTitle: "菲涅爾反射率 R 與穿透率 T 曲線",
        chartXAxis: "入射角 θ₁ (°)",
        chartYAngle: "折射角 θ₂ (°)",
        chartYPercent: "能量比例 (%)",
        chartDatasetTheta2: "折射角 θ₂",
        chartDatasetNoBend: "無偏折參考線 (θ₂=θ₁)",
        chartDatasetCurrent: "目前位置",
        chartDatasetR: "反射率 R (%)",
        chartDatasetT: "穿透率 T (%)",
        chartAngleHint:
          "當 n₁ > n₂ 時，曲線會在臨界角 θc 觸及 90° 後中斷，進入全反射區。",
        chartFresnelHint:
          "切換 s / p 偏振可觀察布魯斯特角 θB（p 偏振反射率降為 0%）以及 θc 時跳至 100%。",
        dataIncident: "入射角",
        dataRefracted: "折射角",
        dataCritical: "臨界角",
        dataBrewster: "布魯斯特角",
        dataSpeed1: "介質 1 光速",
        dataSpeed2: "介質 2 光速",
        spectrumTableTitle: "各波長折射角（色散分布）",
        exportCsv: "匯出角度掃描 CSV",
        none: "無",
        helpModalTitle: "折射定律與全反射 — 原理與操作",
        helpOverview:
          "光從折射率為 n₁ 的介質進入折射率為 n₂ 的介質時，傳播速率與方向會依斯乃爾定律改變；當光從光密介質射向光疏介質（n₁ > n₂）且入射角超過臨界角 θc 時，所有光能量將完全反射回原介質，形成「全反射」。",
        helpEquationsTitle: "核心公式",
        helpSnellNote:
          "折射率越大代表光在該介質中的相速度越慢，光線會偏向法線。",
        helpCriticalBrewsterNote:
          "θc 僅在 n₁ > n₂ 時存在；布魯斯特角 θB 則在任意兩不同介質介面皆存在，此時反射光與折射光剛好互相垂直。",
        helpFresnelNote:
          "菲涅爾方程式給出不同偏振方向的能量反射率 R，且滿足能量守恆 R + T = 1。",
        helpControlsTitle: "操作說明",
        helpControls: [
          "直接在 3D 畫面中拖曳雷射發射器，或使用右側滑桿調整入射角 θ₁（0°–89.5°）。",
          "點擊空白處拖曳可旋轉 3D 視角，滾輪／雙指縮放。",
          "切換介質 1／2 材料或使用「交換上下介質」按鈕快速比較光疏→光密與光密→光疏。",
          "開啟「光波脈衝」可直觀看見光進入高折射率介質後波長變短、波速變慢。",
          "開啟「色散」可觀察白光依柯西公式分裂為七色光譜，甚至出現藍紫光先發生全反射的現象。",
        ],
        helpExperimentsTitle: "推薦探索實驗",
        helpExperiments: [
          "選擇「水 → 空氣（全反射）」並將角度從 40° 緩慢拖到 55°，觀察 θc ≈ 48.6° 瞬間的漸逝波與 100% 反射。",
          "選擇「布魯斯特角」預設並切換非偏振／s 偏振／p 偏振，驗證 p 偏振反射光完全消失。",
          "開啟「白光色散」並把火石玻璃放到上方（交換介質），調整入射角至臨界角附近觀察哪種色光最先全反射！",
        ],
        close: "關閉",
        normalLabel: "法線",
        medium1Tag: "介質 1",
        medium2Tag: "介質 2",
      }
    : {
        pageTitle: "Snell's Law & Total Internal Reflection - PhySim",
        pageDesc:
          "Interactive 3D optics lab for Snell's law, critical angle, total internal reflection, Fresnel reflectance, dispersion, and Brewster's angle.",
        loadingEnv: "Loading optics bench...",
        hudTitle: "Snell's Law & TIR",
        statusLabel: "Regime",
        tirShort: "TIR",
        statusRefraction: "Refract + Reflect",
        statusCritical: "Critical Angle",
        statusTIR: "Total Internal Reflection",
        statusBrewster: "Brewster (Rₚ ≈ 0)",
        statusNormal: "Normal Incidence",
        statusNoBend: "No Bending (n₁=n₂)",
        protractor: "Protractor",
        wavefronts: "Pulses",
        dispersion: "Dispersion",
        angleArcs: "Angles",
        criticalGuide: "θc Guide",
        toggleProtractorTitle: "Show / hide circular protractor",
        togglePulsesTitle:
          "Show / hide animated wave pulses (visualize speed v = c/n & λ)",
        toggleDispersionTitle: "Toggle single-wavelength laser / white light dispersion",
        resetCameraTitle: "Reset 3D camera",
        helpTitle: "Physics formulas & controls",
        dragLaserHint: "Drag the 3D laser emitter directly to change θ₁",
        legendIncident: "Incident",
        legendReflected: "Reflected (∝R)",
        noticeTIR: "θ₁ ≥ θc — Total internal reflection (R = 100%, T = 0%)",
        noticeCritical: "θ₁ ≈ θc — Refracted ray grazes the interface (θ₂ → 90°)",
        noticeBrewster: "θ₁ ≈ θB — p-polarized reflection drops near 0%",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        presetsLabel: "Scenario Presets",
        incidentAngleLabel: "Incident Angle",
        jumpCriticalTitle: "Jump to critical angle θc",
        jumpBrewsterTitle: "Jump to Brewster's angle θB",
        medium1Label: "Medium 1 (Upper / Incident)",
        medium2Label: "Medium 2 (Lower / Transmitted)",
        customMaterial: "Custom index",
        swapMedia: "Swap Media (n₁ ↔ n₂)",
        whiteLightLabel: "White Light Dispersion (Cauchy)",
        wavelengthLabel: "Laser Wavelength λ₀",
        dispersionScaleLabel: "Dispersion Scale (visual clarity)",
        dispersionPhysical: "1× (Physical)",
        polarizationLabel: "Polarization (Fresnel)",
        resetAll: "Reset Lab",
        chartModeAngle: "θ₂ vs θ₁",
        chartModeFresnel: "R, T vs θ₁",
        chartAngleTitle: "Refraction Angle θ₂ vs Incident Angle θ₁",
        chartFresnelTitle: "Fresnel Reflectance R & Transmittance T",
        chartXAxis: "Incident Angle θ₁ (°)",
        chartYAngle: "Refracted Angle θ₂ (°)",
        chartYPercent: "Power Fraction (%)",
        chartDatasetTheta2: "Refracted θ₂",
        chartDatasetNoBend: "No bending (θ₂ = θ₁)",
        chartDatasetCurrent: "Current state",
        chartDatasetR: "Reflectance R (%)",
        chartDatasetT: "Transmittance T (%)",
        chartAngleHint:
          "When n₁ > n₂, the curve ends at θc where θ₂ reaches 90° and TIR begins.",
        chartFresnelHint:
          "Switch between s / p polarization to see Brewster's angle (Rp = 0%) and the jump to 100% at θc.",
        dataIncident: "Incident",
        dataRefracted: "Refracted",
        dataCritical: "Critical",
        dataBrewster: "Brewster",
        dataSpeed1: "Speed in M1",
        dataSpeed2: "Speed in M2",
        spectrumTableTitle: "Spectral Breakdown",
        exportCsv: "Export Angle Sweep CSV",
        none: "None",
        helpModalTitle: "Snell's Law & TIR — Theory & Controls",
        helpOverview:
          "When light crosses an interface between media of refractive indices n₁ and n₂, its phase speed and direction change according to Snell's law. Going from a denser medium to a rarer medium (n₁ > n₂), incident angles beyond the critical angle θc result in Total Internal Reflection (TIR).",
        helpEquationsTitle: "Key Equations",
        helpSnellNote:
          "A higher refractive index slows light down and bends the ray closer to the normal.",
        helpCriticalBrewsterNote:
          "θc exists only when n₁ > n₂. Brewster's angle θB exists for any pair of distinct media where reflected and refracted rays are perpendicular.",
        helpFresnelNote:
          "The Fresnel equations give power reflectance R for s- and p-polarized waves with energy conservation R + T = 1.",
        helpControlsTitle: "Controls",
        helpControls: [
          "Drag the 3D laser emitter directly on the canvas or use the slider to adjust θ₁ (0°–89.5°).",
          "Drag empty space to orbit the 3D camera; scroll or pinch to zoom.",
          "Pick optical materials for Medium 1 & 2 or click Swap Media to flip dense ↔ rare setups.",
          "Toggle Pulses to see wave crests slow down and compress in wavelength inside denser media.",
          "Toggle Dispersion to split white light via Cauchy's equation and see shorter wavelengths reach TIR first.",
        ],
        helpExperimentsTitle: "Suggested Experiments",
        helpExperiments: [
          "Select 'Water → Air (TIR)' and slowly drag θ₁ from 40° to 55° to observe the evanescent wave and 100% reflection past θc ≈ 48.6°.",
          "Select 'Brewster (p-pol)' and toggle Unpol / s-pol / p-pol to see p-polarized reflection vanish.",
          "Enable Dispersion with Flint Glass on top (swap media) and sweep toward θc to see which color undergoes TIR first!",
        ],
        close: "Close",
        normalLabel: "Normal",
        medium1Tag: "Medium 1",
        medium2Tag: "Medium 2",
      },
);

useHead(() => ({
  title: ui.value.pageTitle,
  meta: [{ name: "description", content: ui.value.pageDesc }],
}));

// Responsive & UI state
const isClient = ref(false);
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const showHelpModal = ref(false);
const chartMode = ref<ChartMode>("angle");

// Simulation Parameters
const activePresetId = ref("air-water");
const incidentAngle = ref(45);
const material1Id = ref("air");
const material2Id = ref("water");
const n1 = ref(1.0003);
const n2 = ref(1.333);
const wavelengthNm = ref(530);
const dispersionMode = ref(false);
const dispersionScale = ref(3);
const polarization = ref<PolarizationMode>("unpolarized");

// Visual toggles
const showProtractor = ref(true);
const showAngleArcs = ref(true);
const showPulses = ref(true);
const showCriticalGuide = ref(true);

// Dragging state
const isDraggingLaser = ref(false);
const isHoveringLaser = ref(false);

// Helper: Wavelength (nm) to RGB Hex
function wavelengthToHex(nm: number): string {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm >= 380 && nm < 440) {
    r = -(nm - 440) / (440 - 380);
    g = 0;
    b = 1;
  } else if (nm >= 440 && nm < 490) {
    r = 0;
    g = (nm - 440) / (490 - 440);
    b = 1;
  } else if (nm >= 490 && nm < 510) {
    r = 0;
    g = 1;
    b = -(nm - 510) / (510 - 490);
  } else if (nm >= 510 && nm < 580) {
    r = (nm - 510) / (580 - 510);
    g = 1;
    b = 0;
  } else if (nm >= 580 && nm < 645) {
    r = 1;
    g = -(nm - 645) / (645 - 580);
    b = 0;
  } else if (nm >= 645 && nm <= 780) {
    r = 1;
    g = 0;
    b = 0;
  }

  let factor = 1.0;
  if (nm >= 380 && nm < 420) {
    factor = 0.45 + (0.55 * (nm - 380)) / (420 - 380);
  } else if (nm > 700 && nm <= 780) {
    factor = 0.45 + (0.55 * (780 - nm)) / (780 - 700);
  }

  const gamma = 0.8;
  const toByte = (c: number) =>
    Math.round(255 * Math.pow(Math.max(0, Math.min(1, c * factor)), gamma));
  const hex = (v: number) => v.toString(16).padStart(2, "0");
  return `#${hex(toByte(r))}${hex(toByte(g))}${hex(toByte(b))}`;
}

function getMaterial(id: string): MaterialDef | undefined {
  return materials.find((m) => m.id === id);
}

function getCauchyB(id: string, nVal: number): number {
  const mat = getMaterial(id);
  if (mat) return mat.cauchyB;
  return Math.max(0, (nVal - 1) * 0.011);
}

function effectiveIndex(
  baseN: number,
  matId: string,
  lambdaNm: number,
  scale = 1,
): number {
  const B = getCauchyB(matId, baseN);
  const lamUm = lambdaNm / 1000;
  const delta =
    B * (1 / (lamUm * lamUm) - 1 / (REF_LAMBDA_UM * REF_LAMBDA_UM)) * scale;
  return Math.max(1.0, baseN + delta);
}

function computeOptics(
  theta1Deg: number,
  idx1: number,
  idx2: number,
  pol: PolarizationMode,
  lambdaNm: number,
) {
  const theta1Rad = (theta1Deg * Math.PI) / 180;
  const sin1 = Math.sin(theta1Rad);
  const cos1 = Math.cos(theta1Rad);
  const n1Sin1 = idx1 * sin1;
  const sin2 = n1Sin1 / idx2;

  const hasCriticalAngle = idx1 > idx2 + 1e-6;
  const criticalRad = hasCriticalAngle ? Math.asin(idx2 / idx1) : Math.PI / 2;
  const criticalDeg = hasCriticalAngle ? (criticalRad * 180) / Math.PI : 90;
  const brewsterRad = Math.atan(idx2 / idx1);
  const brewsterDeg = (brewsterRad * 180) / Math.PI;

  const isTIR = hasCriticalAngle && sin2 > 1.0 - 1e-5;
  const isAtCritical =
    hasCriticalAngle && Math.abs(theta1Deg - criticalDeg) <= 0.6;
  const isAtBrewster =
    Math.abs(idx1 - idx2) > 1e-3 && Math.abs(theta1Deg - brewsterDeg) <= 0.6;

  let theta2Rad = 0;
  let theta2Deg = 0;
  let rs = 1;
  let rp = 1;

  if (!isTIR) {
    const clampedSin2 = Math.min(1, Math.max(-1, sin2));
    theta2Rad = Math.asin(clampedSin2);
    theta2Deg = (theta2Rad * 180) / Math.PI;
    const cos2 = Math.cos(theta2Rad);

    const numS = idx1 * cos1 - idx2 * cos2;
    const denS = idx1 * cos1 + idx2 * cos2;
    rs = denS > 1e-9 ? (numS / denS) ** 2 : 1;

    const numP = idx2 * cos1 - idx1 * cos2;
    const denP = idx2 * cos1 + idx1 * cos2;
    rp = denP > 1e-9 ? (numP / denP) ** 2 : 1;
  }

  const rUnpol = 0.5 * (rs + rp);
  const reflectance = pol === "s" ? rs : pol === "p" ? rp : rUnpol;
  const transmittance = Math.max(0, 1 - reflectance);

  return {
    theta1Rad,
    theta2Rad,
    theta2Deg,
    hasCriticalAngle,
    criticalRad,
    criticalDeg,
    brewsterRad,
    brewsterDeg,
    isTIR,
    isAtCritical,
    isAtBrewster,
    n1SinTheta1: n1Sin1,
    n2SinTheta2: isTIR ? idx2 : idx2 * Math.sin(theta2Rad),
    rs,
    rp,
    rUnpol,
    reflectance,
    transmittance,
    v1: SPEED_OF_LIGHT / idx1,
    v2: SPEED_OF_LIGHT / idx2,
    lambda1Nm: lambdaNm / idx1,
    lambda2Nm: lambdaNm / idx2,
  };
}

const beamHex = computed(() =>
  dispersionMode.value ? "#f8fafc" : wavelengthToHex(wavelengthNm.value),
);

const physics = computed(() =>
  computeOptics(
    incidentAngle.value,
    n1.value,
    n2.value,
    polarization.value,
    wavelengthNm.value,
  ),
);

const dispersionRays = computed(() =>
  SPECTRAL_WAVELENGTHS.map((nm) => {
    const n1Eff = effectiveIndex(
      n1.value,
      material1Id.value,
      nm,
      dispersionScale.value,
    );
    const n2Eff = effectiveIndex(
      n2.value,
      material2Id.value,
      nm,
      dispersionScale.value,
    );
    const opt = computeOptics(
      incidentAngle.value,
      n1Eff,
      n2Eff,
      polarization.value,
      nm,
    );
    return {
      wavelengthNm: nm,
      hex: wavelengthToHex(nm),
      n1Eff,
      n2Eff,
      ...opt,
    };
  }),
);

const formattedCriticalAngle = computed(() =>
  physics.value.hasCriticalAngle
    ? `${physics.value.criticalDeg.toFixed(1)}°`
    : ui.value.none,
);

const statusText = computed(() => {
  if (Math.abs(n1.value - n2.value) < 1e-4) return ui.value.statusNoBend;
  if (incidentAngle.value < 0.25) return ui.value.statusNormal;
  if (physics.value.isAtCritical) return ui.value.statusCritical;
  if (physics.value.isTIR) return ui.value.statusTIR;
  if (polarization.value === "p" && physics.value.isAtBrewster) {
    return ui.value.statusBrewster;
  }
  return ui.value.statusRefraction;
});

const statusColorClass = computed(() => {
  if (physics.value.isTIR) return "text-amber-400";
  if (physics.value.isAtCritical) return "text-orange-400";
  if (polarization.value === "p" && physics.value.isAtBrewster) {
    return "text-violet-300";
  }
  return "text-emerald-300";
});

const statusNotice = computed(() => {
  if (physics.value.isAtCritical) {
    return {
      icon: "lucide:alert-triangle",
      text: ui.value.noticeCritical,
      className:
        "bg-orange-950/85 text-orange-200 border-orange-400/50",
    };
  }
  if (physics.value.isTIR) {
    return {
      icon: "lucide:zap",
      text: ui.value.noticeTIR,
      className: "bg-amber-950/85 text-amber-200 border-amber-400/50",
    };
  }
  if (polarization.value === "p" && physics.value.isAtBrewster) {
    return {
      icon: "lucide:sun-dim",
      text: ui.value.noticeBrewster,
      className:
        "bg-violet-950/85 text-violet-200 border-violet-400/50",
    };
  }
  return null;
});

// Parameter handlers
function setIncidentAngle(deg: number) {
  activePresetId.value = "";
  incidentAngle.value = Math.min(89.5, Math.max(0, Number(deg.toFixed(1))));
}

function onMaterialSelect(which: 1 | 2) {
  activePresetId.value = "";
  const id = which === 1 ? material1Id.value : material2Id.value;
  const mat = getMaterial(id);
  if (!mat) return;
  if (which === 1) n1.value = mat.n;
  else n2.value = mat.n;
}

function onCustomIndexChange(which: 1 | 2) {
  activePresetId.value = "";
  if (which === 1) material1Id.value = "custom";
  else material2Id.value = "custom";
}

function swapMedia() {
  activePresetId.value = "";
  const tmpId = material1Id.value;
  const tmpN = n1.value;
  material1Id.value = material2Id.value;
  n1.value = n2.value;
  material2Id.value = tmpId;
  n2.value = tmpN;
}

function applyPreset(preset: ScenarioPreset) {
  activePresetId.value = preset.id;
  material1Id.value = preset.mat1;
  material2Id.value = preset.mat2;
  const m1 = getMaterial(preset.mat1);
  const m2 = getMaterial(preset.mat2);
  if (m1) n1.value = m1.n;
  if (m2) n2.value = m2.n;
  incidentAngle.value = preset.angle;
  dispersionMode.value = Boolean(preset.dispersion);
  if (preset.wavelength) wavelengthNm.value = preset.wavelength;
  polarization.value = preset.polarization ?? "unpolarized";
}

function resetSimulation() {
  applyPreset(scenarioPresets[0]!);
  dispersionScale.value = 3;
  showProtractor.value = true;
  showAngleArcs.value = true;
  showPulses.value = true;
  showCriticalGuide.value = true;
  resetCameraView();
}

// CSV Export
function exportCSV() {
  const rows: string[] = [
    "theta1_deg,theta2_deg,is_TIR,Rs,Rp,R_unpol,T_unpol,n1,n2,wavelength_nm",
  ];
  for (let a = 0; a <= 89; a += 1) {
    const opt = computeOptics(
      a,
      n1.value,
      n2.value,
      polarization.value,
      wavelengthNm.value,
    );
    rows.push(
      [
        a.toFixed(1),
        opt.isTIR ? "" : opt.theta2Deg.toFixed(3),
        opt.isTIR ? "1" : "0",
        opt.rs.toFixed(5),
        opt.rp.toFixed(5),
        opt.rUnpol.toFixed(5),
        (1 - opt.rUnpol).toFixed(5),
        n1.value.toFixed(4),
        n2.value.toFixed(4),
        wavelengthNm.value,
      ].join(","),
    );
  }
  const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `snells-law-n1_${n1.value.toFixed(2)}-n2_${n2.value.toFixed(2)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

// ============================
// Three.js Scene Management
// ============================
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let animFrameId: number | null = null;
let clock = new THREE.Clock();

// Scene objects to update dynamically
let medium1Mesh: THREE.Mesh | null = null;
let medium2Mesh: THREE.Mesh | null = null;
let interfaceGlowLine: THREE.Line | null = null;
let protractorGroup: THREE.Group | null = null;
let normalGroup: THREE.Group | null = null;
let laserGroup: THREE.Group | null = null;
let laserHitSphere: THREE.Mesh | null = null;
let laserTipGlow: THREE.Mesh | null = null;
let laserAccentRing: THREE.Mesh | null = null;
let dynamicRaysGroup: THREE.Group | null = null;
let arcsGroup: THREE.Group | null = null;
let criticalGroup: THREE.Group | null = null;
let labelsGroup: THREE.Group | null = null;
let pulsesGroup: THREE.Group | null = null;
let evanescentMesh: THREE.Mesh | null = null;

interface PulseTrack {
  mesh: THREE.Mesh;
  start: THREE.Vector3;
  end: THREE.Vector3;
  speedScale: number;
  phaseOffset: number;
}
let pulseTracks: PulseTrack[] = [];
let evanescentTime = 0;

// Shared geometries/helpers
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const planeHit = new THREE.Vector3();

function createCylinderBetweenPoints(
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  radius: number,
  material: THREE.Material,
  radialSegments = 12,
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = Math.max(0.001, dir.length());
  const geom = new THREE.CylinderGeometry(
    radius,
    radius,
    len,
    radialSegments,
    1,
    true,
  );
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.addVectors(p1, dir.clone().multiplyScalar(0.5));
  mesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.normalize(),
  );
  return mesh;
}

function addVolumetricBeam(
  group: THREE.Group,
  p1: THREE.Vector3,
  p2: THREE.Vector3,
  colorHex: string,
  intensity: number,
  coreRadius = 0.042,
  glowRadius = 0.115,
) {
  if (intensity <= 0.015) return;
  const color = new THREE.Color(colorHex);
  const clamped = Math.min(1, Math.max(0, intensity));

  // Inner bright core
  const coreMat = new THREE.MeshBasicMaterial({
    color: color.clone().lerp(new THREE.Color("#ffffff"), 0.55),
    transparent: true,
    opacity: Math.min(1, 0.25 + 0.75 * clamped),
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  group.add(
    createCylinderBetweenPoints(
      p1,
      p2,
      coreRadius * (0.65 + 0.35 * clamped),
      coreMat,
      10,
    ),
  );

  // Outer soft halo
  const haloMat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.38 * clamped,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  group.add(
    createCylinderBetweenPoints(
      p1,
      p2,
      glowRadius * (0.7 + 0.3 * clamped),
      haloMat,
      12,
    ),
  );
}

function createTextSprite(
  text: string,
  options: {
    color?: string;
    bgColor?: string;
    borderColor?: string;
    fontSize?: number;
    scale?: number;
  } = {},
): THREE.Sprite {
  const {
    color = "#f8fafc",
    bgColor = "rgba(15, 23, 42, 0.78)",
    borderColor = "rgba(148, 163, 184, 0.35)",
    fontSize = 44,
    scale = 0.42,
  } = options;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  const metrics = ctx.measureText(text);
  const padX = 24;
  const padY = 14;
  canvas.width = Math.ceil(metrics.width + padX * 2);
  canvas.height = Math.ceil(fontSize + padY * 2);

  // Background pill
  if (bgColor !== "transparent") {
    ctx.fillStyle = bgColor;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 3;
    const r = Math.min(18, canvas.height / 2);
    ctx.beginPath();
    ctx.roundRect(2, 2, canvas.width - 4, canvas.height - 4, r);
    ctx.fill();
    if (borderColor !== "transparent") ctx.stroke();
  }

  ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  const aspect = canvas.width / canvas.height;
  sprite.scale.set(scale * aspect, scale, 1);
  sprite.renderOrder = 20;
  return sprite;
}

function clearGroup(group: THREE.Group | null) {
  if (!group) return;
  while (group.children.length > 0) {
    const child = group.children[0]!;
    group.remove(child);
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        obj.geometry?.dispose();
        const mat = obj.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose();
      } else if (obj instanceof THREE.Sprite) {
        obj.material.map?.dispose();
        obj.material.dispose();
      }
    });
  }
}

function rayExitDistance(dirX: number, dirY: number): number {
  const maxX = BOX_HALF_W - 0.1;
  const maxY = BOX_HEIGHT - 0.12;
  const tx = Math.abs(dirX) > 1e-6 ? maxX / Math.abs(dirX) : Infinity;
  const ty = Math.abs(dirY) > 1e-6 ? maxY / Math.abs(dirY) : Infinity;
  return Math.min(tx, ty, 8.5);
}

function createAngleArc(
  radius: number,
  startAngle: number,
  endAngle: number,
  color: string,
  segments = 40,
): THREE.Line {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = startAngle + (endAngle - startAngle) * t;
    pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0.04));
  }
  const geom = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.9,
  });
  return new THREE.Line(geom, mat);
}

function buildProtractor(): THREE.Group {
  const g = new THREE.Group();
  const radius = 3.55;

  // Outer subtle disk
  const ringGeom = new THREE.RingGeometry(radius - 0.08, radius + 0.03, 96);
  const ringMat = new THREE.MeshBasicMaterial({
    color: "#94a3b8",
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(ringGeom, ringMat);
  ring.position.z = -0.02;
  g.add(ring);

  // Inner reference arc
  const innerRingGeom = new THREE.RingGeometry(radius - 0.7, radius - 0.68, 96);
  const innerRingMat = new THREE.MeshBasicMaterial({
    color: "#64748b",
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
  });
  const innerRing = new THREE.Mesh(innerRingGeom, innerRingMat);
  innerRing.position.z = -0.02;
  g.add(innerRing);

  // Degree ticks every 5°, labeled every 30°
  const tickPts: number[] = [];
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 30 === 0;
    const isMid = deg % 15 === 0;
    const len = isMajor ? 0.28 : isMid ? 0.18 : 0.1;
    const r0 = radius - len;
    const r1 = radius;
    tickPts.push(
      Math.cos(rad) * r0,
      Math.sin(rad) * r0,
      0.01,
      Math.cos(rad) * r1,
      Math.sin(rad) * r1,
      0.01,
    );
  }
  const tickGeom = new THREE.BufferGeometry();
  tickGeom.setAttribute("position", new THREE.Float32BufferAttribute(tickPts, 3));
  const tickMat = new THREE.LineBasicMaterial({
    color: "#cbd5e1",
    transparent: true,
    opacity: 0.45,
  });
  g.add(new THREE.LineSegments(tickGeom, tickMat));

  // Degree labels measured from vertical normal (0° at top/bottom, 90° at left/right)
  const labelAngles = [0, 30, 60, 90];
  for (const ang of labelAngles) {
    const rLab = radius + 0.34;
    const rad = (ang * Math.PI) / 180;
    const positions: Array<[number, number]> =
      ang === 0
        ? [
            [0, rLab],
            [0, -rLab],
          ]
        : ang === 90
          ? [
              [-rLab, 0],
              [rLab, 0],
            ]
          : [
              [-Math.sin(rad) * rLab, Math.cos(rad) * rLab],
              [Math.sin(rad) * rLab, Math.cos(rad) * rLab],
              [Math.sin(rad) * rLab, -Math.cos(rad) * rLab],
              [-Math.sin(rad) * rLab, -Math.cos(rad) * rLab],
            ];
    for (const [x, y] of positions) {
      const sp = createTextSprite(`${ang}°`, {
        color: "rgba(203, 213, 225, 0.85)",
        bgColor: "transparent",
        borderColor: "transparent",
        fontSize: 32,
        scale: 0.24,
      });
      sp.position.set(x, y, 0.02);
      g.add(sp);
    }
  }

  return g;
}

function buildLaserEmitter(): THREE.Group {
  const g = new THREE.Group();

  // Body pointing along +Y local axis toward origin when rotated appropriately
  const bodyMat = new THREE.MeshStandardMaterial({
    color: "#334155",
    metalness: 0.72,
    roughness: 0.28,
  });
  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.24, 0.95, 24),
    bodyMat,
  );
  barrel.position.y = -0.35;
  g.add(barrel);

  // Cooling fins
  const finMat = new THREE.MeshStandardMaterial({
    color: "#1e293b",
    metalness: 0.8,
    roughness: 0.3,
  });
  for (let i = 0; i < 3; i++) {
    const fin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.27, 0.27, 0.06, 24),
      finMat,
    );
    fin.position.y = -0.18 - i * 0.16;
    g.add(fin);
  }

  // Colored accent ring matching active laser wavelength
  const accentMat = new THREE.MeshBasicMaterial({ color: beamHex.value });
  laserAccentRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.21, 0.032, 12, 28),
    accentMat,
  );
  laserAccentRing.rotation.x = Math.PI / 2;
  laserAccentRing.position.y = 0.02;
  g.add(laserAccentRing);

  // Nozzle tip
  const nozzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.15, 0.16, 20),
    new THREE.MeshStandardMaterial({
      color: "#94a3b8",
      metalness: 0.85,
      roughness: 0.2,
    }),
  );
  nozzle.position.y = 0.15;
  g.add(nozzle);

  // Glowing aperture lens
  laserTipGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 16, 16),
    new THREE.MeshBasicMaterial({ color: "#ffffff" }),
  );
  laserTipGlow.position.y = 0.23;
  g.add(laserTipGlow);

  // Generous invisible drag hit sphere for comfortable mouse/touch dragging
  laserHitSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.8, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  laserHitSphere.position.y = -0.2;
  g.add(laserHitSphere);

  return g;
}

function buildEvanescentStrip(): THREE.Mesh {
  const geom = new THREE.PlaneGeometry(4.4, 0.55, 64, 1);
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 64);
  grad.addColorStop(0, "rgba(251, 191, 36, 0.72)");
  grad.addColorStop(0.35, "rgba(251, 191, 36, 0.22)");
  grad.addColorStop(1, "rgba(251, 191, 36, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 64);

  const hGrad = ctx.createRadialGradient(128, 0, 8, 128, 0, 128);
  hGrad.addColorStop(0, "rgba(255,255,255,1)");
  hGrad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, 256, 64);

  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(0.6, -0.28, 0.03);
  return mesh;
}

function updateMediaVisuals() {
  if (!medium1Mesh || !medium2Mesh) return;
  const mat1Def = getMaterial(material1Id.value);
  const mat2Def = getMaterial(material2Id.value);

  const applyMat = (
    mesh: THREE.Mesh,
    nVal: number,
    def?: MaterialDef,
  ) => {
    const m = mesh.material as THREE.MeshPhysicalMaterial;
    if (def) {
      m.color.set(def.tint);
      m.opacity = def.opacity;
    } else {
      // Interpolate subtle cyan-to-violet tint for custom n in [1, 2.6]
      const t = Math.min(1, Math.max(0, (nVal - 1) / 1.6));
      const c = new THREE.Color("#1e293b").lerp(new THREE.Color("#6366f1"), t);
      m.color.copy(c);
      m.opacity = 0.06 + t * 0.24;
    }
    m.needsUpdate = true;
  };

  applyMat(medium1Mesh, n1.value, mat1Def);
  applyMat(medium2Mesh, n2.value, mat2Def);
}

function rebuildMediumLabels() {
  if (!labelsGroup) return;
  clearGroup(labelsGroup);

  const m1Name =
    material1Id.value === "custom"
      ? ui.value.medium1Tag
      : l(getMaterial(material1Id.value)!.name);
  const m2Name =
    material2Id.value === "custom"
      ? ui.value.medium2Tag
      : l(getMaterial(material2Id.value)!.name);

  const topLabel = createTextSprite(
    `${m1Name}  (n₁ = ${n1.value.toFixed(3)})`,
    {
      color: "#bae6fd",
      bgColor: "rgba(7, 16, 31, 0.72)",
      borderColor: "rgba(56, 189, 248, 0.35)",
      fontSize: 34,
      scale: 0.38,
    },
  );
  topLabel.position.set(-BOX_HALF_W + 2.35, BOX_HEIGHT - 0.55, 0.1);
  labelsGroup.add(topLabel);

  const botLabel = createTextSprite(
    `${m2Name}  (n₂ = ${n2.value.toFixed(3)})`,
    {
      color: "#a7f3d0",
      bgColor: "rgba(7, 16, 31, 0.72)",
      borderColor: "rgba(52, 211, 153, 0.35)",
      fontSize: 34,
      scale: 0.38,
    },
  );
  botLabel.position.set(-BOX_HALF_W + 2.35, -BOX_HEIGHT + 0.55, 0.1);
  labelsGroup.add(botLabel);

  const normalLbl = createTextSprite(ui.value.normalLabel, {
    color: "#cbd5e1",
    bgColor: "rgba(15, 23, 42, 0.65)",
    borderColor: "rgba(148, 163, 184, 0.25)",
    fontSize: 28,
    scale: 0.28,
  });
  normalLbl.position.set(0.68, BOX_HEIGHT - 0.45, 0.05);
  labelsGroup.add(normalLbl);
}

function updateScenePhysics() {
  if (!dynamicRaysGroup || !arcsGroup || !criticalGroup || !pulsesGroup || !laserGroup) {
    return;
  }

  updateMediaVisuals();
  rebuildMediumLabels();

  clearGroup(dynamicRaysGroup);
  clearGroup(arcsGroup);
  clearGroup(criticalGroup);
  clearGroup(pulsesGroup);
  pulseTracks = [];

  const opt = physics.value;
  const origin = new THREE.Vector3(0, 0, RAY_Z);

  // Position & orient laser emitter on circle of radius LASER_ARM_R
  const sin1 = Math.sin(opt.theta1Rad);
  const cos1 = Math.cos(opt.theta1Rad);
  const srcPos = new THREE.Vector3(
    -LASER_ARM_R * sin1,
    LASER_ARM_R * cos1,
    RAY_Z,
  );
  laserGroup.position.copy(srcPos);
  // Local +Y points from emitter toward origin: (sin1, -cos1, 0)
  laserGroup.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(sin1, -cos1, 0).normalize(),
  );

  // Update laser accent color
  if (laserAccentRing) {
    (laserAccentRing.material as THREE.MeshBasicMaterial).color.set(beamHex.value);
  }

  // Contact glow spot at interface
  const spotMat = new THREE.MeshBasicMaterial({
    color: opt.isTIR ? "#fbbf24" : beamHex.value,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const spot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), spotMat);
  spot.position.copy(origin);
  dynamicRaysGroup.add(spot);

  // Update interface highlight line
  if (interfaceGlowLine) {
    const lm = interfaceGlowLine.material as THREE.LineBasicMaterial;
    lm.color.set(opt.isTIR ? "#fbbf24" : "#38bdf8");
    lm.opacity = opt.isTIR ? 0.9 : 0.55;
  }

  // Helper to add pulse beads along a ray
  const addPulseTrack = (
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    colorHex: string,
    speedScale: number,
    opacity: number,
    count = 4,
  ) => {
    if (!showPulses.value || opacity <= 0.04) return;
    const beadGeom = new THREE.SphereGeometry(0.075, 10, 10);
    for (let i = 0; i < count; i++) {
      const beadMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex).lerp(new THREE.Color("#ffffff"), 0.5),
        transparent: true,
        opacity: Math.min(1, 0.35 + 0.65 * opacity),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(beadGeom, beadMat);
      pulsesGroup!.add(mesh);
      pulseTracks.push({
        mesh,
        start: p1.clone(),
        end: p2.clone(),
        speedScale,
        phaseOffset: i / count,
      });
    }
  };

  if (dispersionMode.value) {
    // Combined white incident beam
    const incNozzle = srcPos
      .clone()
      .add(new THREE.Vector3(sin1, -cos1, 0).multiplyScalar(0.24));
    addVolumetricBeam(dynamicRaysGroup, incNozzle, origin, "#f8fafc", 1.0, 0.05, 0.14);
    addPulseTrack(incNozzle, origin, "#f8fafc", 1 / n1.value, 0.9, 4);

    // Reflected ray (slight white combined beam)
    const refLen = rayExitDistance(sin1, cos1);
    const refEnd = new THREE.Vector3(sin1 * refLen, cos1 * refLen, RAY_Z);
    addVolumetricBeam(
      dynamicRaysGroup,
      origin,
      refEnd,
      "#f8fafc",
      Math.max(0.06, opt.reflectance),
      0.04,
      0.11,
    );

    // Fan of spectral refracted rays
    for (const sRay of dispersionRays.value) {
      if (sRay.isTIR) {
        // Tiny amber glint at interface showing this wavelength already reflected
        continue;
      }
      const sin2 = Math.sin(sRay.theta2Rad);
      const cos2 = Math.cos(sRay.theta2Rad);
      const tLen = rayExitDistance(sin2, -cos2);
      const tEnd = new THREE.Vector3(sin2 * tLen, -cos2 * tLen, RAY_Z);
      addVolumetricBeam(
        dynamicRaysGroup,
        origin,
        tEnd,
        sRay.hex,
        Math.max(0.45, sRay.transmittance * 0.9),
        0.026,
        0.075,
      );
      addPulseTrack(origin, tEnd, sRay.hex, 1 / sRay.n2Eff, sRay.transmittance, 3);
    }
  } else {
    // Single-wavelength mode
    const color = beamHex.value;
    const incNozzle = srcPos
      .clone()
      .add(new THREE.Vector3(sin1, -cos1, 0).multiplyScalar(0.24));
    addVolumetricBeam(dynamicRaysGroup, incNozzle, origin, color, 1.0);
    addPulseTrack(incNozzle, origin, color, 1 / n1.value, 1.0, 4);

    // Reflected beam (strength proportional to Fresnel R)
    const refLen = rayExitDistance(sin1, cos1);
    const refEnd = new THREE.Vector3(sin1 * refLen, cos1 * refLen, RAY_Z);
    if (opt.reflectance > 0.008) {
      addVolumetricBeam(
        dynamicRaysGroup,
        origin,
        refEnd,
        color,
        Math.max(0.08, opt.reflectance),
      );
      addPulseTrack(
        origin,
        refEnd,
        color,
        1 / n1.value,
        opt.reflectance,
        4,
      );
    }

    // Refracted beam (strength proportional to Fresnel T)
    if (!opt.isTIR && opt.transmittance > 0.008) {
      const sin2 = Math.sin(opt.theta2Rad);
      const cos2 = Math.cos(opt.theta2Rad);
      const tLen = rayExitDistance(sin2, -cos2);
      const tEnd = new THREE.Vector3(sin2 * tLen, -cos2 * tLen, RAY_Z);
      addVolumetricBeam(
        dynamicRaysGroup,
        origin,
        tEnd,
        color,
        Math.max(0.12, opt.transmittance),
      );
      addPulseTrack(
        origin,
        tEnd,
        color,
        1 / n2.value,
        opt.transmittance,
        4,
      );
    }
  }

  // Critical angle guide dashed rays (when n1 > n2)
  criticalGroup.visible = showCriticalGuide.value && opt.hasCriticalAngle;
  if (opt.hasCriticalAngle) {
    const sc = Math.sin(opt.criticalRad);
    const cc = Math.cos(opt.criticalRad);
    const cLen = Math.min(rayExitDistance(sc, cc), 4.2);
    const dashedMat = new THREE.LineDashedMaterial({
      color: "#fbbf24",
      dashSize: 0.22,
      gapSize: 0.14,
      transparent: true,
      opacity: 0.72,
    });
    const leftPts = [
      origin,
      new THREE.Vector3(-sc * cLen, cc * cLen, 0.02),
    ];
    const rightPts = [
      origin,
      new THREE.Vector3(sc * cLen, cc * cLen, 0.02),
    ];
    const lLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(leftPts),
      dashedMat,
    );
    lLine.computeLineDistances();
    const rLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(rightPts),
      dashedMat,
    );
    rLine.computeLineDistances();
    criticalGroup.add(lLine, rLine);

    const critLbl = createTextSprite(`θc = ${opt.criticalDeg.toFixed(1)}°`, {
      color: "#fcd34d",
      bgColor: "rgba(69, 26, 3, 0.8)",
      borderColor: "rgba(251, 191, 36, 0.55)",
      fontSize: 30,
      scale: 0.28,
    });
    critLbl.position.set(-sc * (cLen * 0.78) - 0.55, cc * (cLen * 0.78) + 0.22, 0.08);
    criticalGroup.add(critLbl);
  }

  // Angle arcs & labels
  arcsGroup.visible = showAngleArcs.value;
  if (incidentAngle.value > 1.0) {
    // θ₁ arc (from +Y = π/2 toward +θ₁ left = π/2 + theta1Rad)
    const arcR1 = 1.45;
    arcsGroup.add(
      createAngleArc(arcR1, Math.PI / 2, Math.PI / 2 + opt.theta1Rad, "#34d399"),
    );
    const mid1 = Math.PI / 2 + opt.theta1Rad / 2;
    const sp1 = createTextSprite(`θ₁ ${incidentAngle.value.toFixed(1)}°`, {
      color: "#6ee7b7",
      bgColor: "rgba(6, 78, 59, 0.78)",
      borderColor: "rgba(52, 211, 153, 0.45)",
      fontSize: 30,
      scale: 0.28,
    });
    sp1.position.set(
      Math.cos(mid1) * (arcR1 + 0.45),
      Math.sin(mid1) * (arcR1 + 0.45),
      0.08,
    );
    arcsGroup.add(sp1);

    // θᵣ arc (right of +Y)
    if (opt.reflectance > 0.02) {
      const arcRr = 1.15;
      arcsGroup.add(
        createAngleArc(arcRr, Math.PI / 2 - opt.theta1Rad, Math.PI / 2, "#fb7185"),
      );
      const midR = Math.PI / 2 - opt.theta1Rad / 2;
      const spR = createTextSprite(`θᵣ`, {
        color: "#fda4af",
        bgColor: "rgba(136, 19, 55, 0.75)",
        borderColor: "rgba(251, 113, 133, 0.45)",
        fontSize: 30,
        scale: 0.25,
      });
      spR.position.set(
        Math.cos(midR) * (arcRr + 0.36),
        Math.sin(midR) * (arcRr + 0.36),
        0.08,
      );
      arcsGroup.add(spR);
    }

    // θ₂ arc (from -Y = -π/2 toward right = -π/2 + theta2Rad)
    if (!opt.isTIR && !dispersionMode.value) {
      const arcR2 = 1.45;
      arcsGroup.add(
        createAngleArc(
          arcR2,
          -Math.PI / 2,
          -Math.PI / 2 + opt.theta2Rad,
          "#38bdf8",
        ),
      );
      const mid2 = -Math.PI / 2 + opt.theta2Rad / 2;
      const sp2 = createTextSprite(`θ₂ ${opt.theta2Deg.toFixed(1)}°`, {
        color: "#7dd3fc",
        bgColor: "rgba(12, 74, 110, 0.8)",
        borderColor: "rgba(56, 189, 248, 0.45)",
        fontSize: 30,
        scale: 0.28,
      });
      sp2.position.set(
        Math.cos(mid2) * (arcR2 + 0.48),
        Math.sin(mid2) * (arcR2 + 0.48),
        0.08,
      );
      arcsGroup.add(sp2);
    }
  }

  if (protractorGroup) protractorGroup.visible = showProtractor.value;
}

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color("#07101f");

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);
  camera.position.set(0, 0.8, 15.8);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 5;
  controls.maxDistance = 36;
  controls.target.set(0, 0, 0);
  controls.update();

  // Lighting
  scene.add(new THREE.AmbientLight("#cbd5e1", 0.9));
  const keyLight = new THREE.DirectionalLight("#f8fafc", 1.2);
  keyLight.position.set(6, 9, 10);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight("#38bdf8", 0.55);
  rimLight.position.set(-7, -4, -6);
  scene.add(rimLight);

  // Optical Tank Volumes (Medium 1 top, Medium 2 bottom)
  const med1Geom = new THREE.BoxGeometry(BOX_HALF_W * 2, BOX_HEIGHT, BOX_DEPTH);
  const med1Mat = new THREE.MeshPhysicalMaterial({
    color: "#1e293b",
    transparent: true,
    opacity: 0.06,
    roughness: 0.15,
    metalness: 0.05,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  medium1Mesh = new THREE.Mesh(med1Geom, med1Mat);
  medium1Mesh.position.set(0, BOX_HEIGHT / 2, 0);
  scene.add(medium1Mesh);

  const med2Geom = new THREE.BoxGeometry(BOX_HALF_W * 2, BOX_HEIGHT, BOX_DEPTH);
  const med2Mat = new THREE.MeshPhysicalMaterial({
    color: "#0284c7",
    transparent: true,
    opacity: 0.22,
    roughness: 0.12,
    metalness: 0.05,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  medium2Mesh = new THREE.Mesh(med2Geom, med2Mat);
  medium2Mesh.position.set(0, -BOX_HEIGHT / 2, 0);
  scene.add(medium2Mesh);

  // Wireframe edges around both media
  const edgeMat = new THREE.LineBasicMaterial({
    color: "#64748b",
    transparent: true,
    opacity: 0.35,
  });
  const e1 = new THREE.LineSegments(new THREE.EdgesGeometry(med1Geom), edgeMat);
  e1.position.copy(medium1Mesh.position);
  scene.add(e1);
  const e2 = new THREE.LineSegments(new THREE.EdgesGeometry(med2Geom), edgeMat);
  e2.position.copy(medium2Mesh.position);
  scene.add(e2);

  // Interface plane highlight at y = 0
  const ifacePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(BOX_HALF_W * 2, BOX_DEPTH),
    new THREE.MeshBasicMaterial({
      color: "#38bdf8",
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ifacePlane.rotation.x = -Math.PI / 2;
  scene.add(ifacePlane);

  interfaceGlowLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-BOX_HALF_W, 0, 0.02),
      new THREE.Vector3(BOX_HALF_W, 0, 0.02),
    ]),
    new THREE.LineBasicMaterial({
      color: "#38bdf8",
      transparent: true,
      opacity: 0.65,
    }),
  );
  scene.add(interfaceGlowLine);

  // Normal dashed vertical line
  normalGroup = new THREE.Group();
  const normMat = new THREE.LineDashedMaterial({
    color: "#cbd5e1",
    dashSize: 0.24,
    gapSize: 0.18,
    transparent: true,
    opacity: 0.6,
  });
  const normLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -BOX_HEIGHT + 0.1, 0.01),
      new THREE.Vector3(0, BOX_HEIGHT - 0.1, 0.01),
    ]),
    normMat,
  );
  normLine.computeLineDistances();
  normalGroup.add(normLine);
  scene.add(normalGroup);

  // Subtle background grid inside XY plane for spatial reference
  const bgGrid = new THREE.GridHelper(18, 18, "#1e293b", "#0f172a");
  bgGrid.rotation.x = Math.PI / 2;
  bgGrid.position.z = -BOX_DEPTH / 2 - 0.05;
  scene.add(bgGrid);

  // Protractor
  protractorGroup = buildProtractor();
  scene.add(protractorGroup);

  // Evanescent wave strip (shown gently during TIR)
  evanescentMesh = buildEvanescentStrip();
  scene.add(evanescentMesh);

  // Laser emitter
  laserGroup = buildLaserEmitter();
  scene.add(laserGroup);

  // Dynamic layers
  dynamicRaysGroup = new THREE.Group();
  arcsGroup = new THREE.Group();
  criticalGroup = new THREE.Group();
  labelsGroup = new THREE.Group();
  pulsesGroup = new THREE.Group();
  scene.add(
    criticalGroup,
    arcsGroup,
    dynamicRaysGroup,
    pulsesGroup,
    labelsGroup,
  );

  // Pointer listeners for 3D dragging
  const dom = renderer.domElement;
  dom.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  resetCameraView();
  updateScenePhysics();
  updateChart();

  clock = new THREE.Clock();
  animate();
}

function animate() {
  animFrameId = requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());

  // Animate wave pulses along rays at speed proportional to c/n
  if (showPulses.value && pulseTracks.length > 0) {
    evanescentTime += dt;
    for (const tr of pulseTracks) {
      const t = (evanescentTime * 0.55 * tr.speedScale + tr.phaseOffset) % 1;
      tr.mesh.position.lerpVectors(tr.start, tr.end, t);
    }
  }

  // Animate evanescent wave shimmer during TIR
  if (evanescentMesh) {
    const mat = evanescentMesh.material as THREE.MeshBasicMaterial;
    if (physics.value.isTIR) {
      evanescentTime += dt * 0.35;
      const pulse = 0.45 + 0.25 * Math.sin(evanescentTime * 8);
      mat.opacity = Math.min(0.85, pulse);
      evanescentMesh.position.x = 0.5 + 0.18 * Math.sin(evanescentTime * 5);
    } else {
      mat.opacity = 0;
    }
  }

  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// 3D Laser Dragging via Raycasting
function updatePointerNDC(e: PointerEvent) {
  if (!canvasRef.value) return;
  const rect = canvasRef.value.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function updateAngleFromPointer() {
  if (!camera) return;
  raycaster.setFromCamera(pointerNDC, camera);
  if (raycaster.ray.intersectPlane(dragPlane, planeHit)) {
    const x = planeHit.x;
    const y = Math.max(0.02, planeHit.y);
    // Angle from +Y normal toward -X
    const angRad = Math.atan2(-x, y);
    const angDeg = Math.min(89.5, Math.max(0, (angRad * 180) / Math.PI));
    activePresetId.value = "";
    incidentAngle.value = Number(angDeg.toFixed(1));
  }
}

function onPointerDown(e: PointerEvent) {
  if (!camera || !laserHitSphere) return;
  updatePointerNDC(e);
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObject(laserHitSphere, false);
  if (hits.length > 0) {
    isDraggingLaser.value = true;
    if (controls) controls.enabled = false;
    e.stopPropagation();
  }
}

function onPointerMove(e: PointerEvent) {
  if (!camera || !laserHitSphere) return;
  updatePointerNDC(e);
  if (isDraggingLaser.value) {
    updateAngleFromPointer();
    return;
  }
  raycaster.setFromCamera(pointerNDC, camera);
  isHoveringLaser.value =
    raycaster.intersectObject(laserHitSphere, false).length > 0;
}

function onPointerUp() {
  if (!isDraggingLaser.value) return;
  isDraggingLaser.value = false;
  if (controls) controls.enabled = true;
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const baseZ = 14.8;
  const finalZ = Math.min(controls.maxDistance * 0.9, baseZ * aspectScale);
  camera.position.set(0, 0.9, finalZ);
  controls.target.set(0, 0, 0);
  controls.update();
}

// ============================
// Chart.js Analysis Chart
// ============================
type ScatterPoint = { x: number; y: number | null };
let chartInstance: Chart<"line", ScatterPoint[], unknown> | null = null;

function buildChartConfig() {
  const isAngle = chartMode.value === "angle";
  const opt = physics.value;
  const labels: number[] = [];
  for (let a = 0; a <= 90; a += 1) labels.push(a);

  if (isAngle) {
    const theta2Data = labels.map((a) => {
      const r = computeOptics(a, n1.value, n2.value, polarization.value, wavelengthNm.value);
      return r.isTIR ? null : Number(r.theta2Deg.toFixed(2));
    });
    const currentData = {
      x: Number(incidentAngle.value.toFixed(1)),
      y: opt.isTIR ? null : Number(opt.theta2Deg.toFixed(2)),
    };

    return {
      type: "line" as const,
      data: {
        datasets: [
          {
            label: ui.value.chartDatasetTheta2,
            data: labels.map((a, i): ScatterPoint => ({ x: a, y: theta2Data[i] ?? null })),
            borderColor: "#0ea5e9",
            backgroundColor: "rgba(14, 165, 233, 0.14)",
            borderWidth: 2.5,
            pointRadius: 0,
            tension: 0.25,
            spanGaps: false,
          },
          {
            label: ui.value.chartDatasetNoBend,
            data: [
              { x: 0, y: 0 },
              { x: 90, y: 90 },
            ],
            borderColor: "rgba(148, 163, 184, 0.5)",
            borderDash: [5, 5],
            borderWidth: 1.5,
            pointRadius: 0,
          },
          {
            label: ui.value.chartDatasetCurrent,
            data: opt.isTIR ? [] : [currentData],
            borderColor: "#10b981",
            backgroundColor: "#10b981",
            pointRadius: 6,
            pointHoverRadius: 7,
            showLine: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false as const,
        plugins: {
          legend: {
            display: true,
            labels: { boxWidth: 10, font: { size: 10 } },
          },
          title: {
            display: true,
            text: ui.value.chartAngleTitle,
            font: { size: 11 },
          },
        },
        scales: {
          x: {
            type: "linear" as const,
            min: 0,
            max: 90,
            title: { display: true, text: ui.value.chartXAxis, font: { size: 10 } },
            ticks: { stepSize: 30, font: { size: 10 } },
          },
          y: {
            min: 0,
            max: 90,
            title: { display: true, text: ui.value.chartYAngle, font: { size: 10 } },
            ticks: { stepSize: 30, font: { size: 10 } },
          },
        },
      },
    };
  }

  // Fresnel R & T curves
  const rData = labels.map((a) => {
    const r = computeOptics(a, n1.value, n2.value, polarization.value, wavelengthNm.value);
    return { x: a, y: Number((r.reflectance * 100).toFixed(2)) };
  });
  const tData = labels.map((a) => {
    const r = computeOptics(a, n1.value, n2.value, polarization.value, wavelengthNm.value);
    return { x: a, y: Number((r.transmittance * 100).toFixed(2)) };
  });

  return {
    type: "line" as const,
    data: {
      datasets: [
        {
          label: ui.value.chartDatasetR,
          data: rData,
          borderColor: "#f43f5e",
          backgroundColor: "rgba(244, 63, 94, 0.12)",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.2,
        },
        {
          label: ui.value.chartDatasetT,
          data: tData,
          borderColor: "#0ea5e9",
          backgroundColor: "rgba(14, 165, 233, 0.1)",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.2,
        },
        {
          label: ui.value.chartDatasetCurrent,
          data: [
            {
              x: Number(incidentAngle.value.toFixed(1)),
              y: Number((opt.reflectance * 100).toFixed(2)),
            },
          ],
          borderColor: "#fbbf24",
          backgroundColor: "#fbbf24",
          pointRadius: 5.5,
          showLine: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false as const,
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 10, font: { size: 10 } },
        },
        title: {
          display: true,
          text: ui.value.chartFresnelTitle,
          font: { size: 11 },
        },
      },
      scales: {
        x: {
          type: "linear" as const,
          min: 0,
          max: 90,
          title: { display: true, text: ui.value.chartXAxis, font: { size: 10 } },
          ticks: { stepSize: 30, font: { size: 10 } },
        },
        y: {
          min: 0,
          max: 100,
          title: { display: true, text: ui.value.chartYPercent, font: { size: 10 } },
          ticks: { stepSize: 25, font: { size: 10 } },
        },
      },
    },
  };
}

function updateChart() {
  if (!chartCanvasRef.value) return;
  const config = buildChartConfig();
  if (chartInstance) {
    chartInstance.data = config.data;
    chartInstance.options = config.options;
    chartInstance.update();
  } else {
    chartInstance = new Chart(chartCanvasRef.value, config);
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

// Reactive watchers
watch(
  [
    incidentAngle,
    n1,
    n2,
    wavelengthNm,
    dispersionMode,
    dispersionScale,
    polarization,
    showProtractor,
    showAngleArcs,
    showPulses,
    showCriticalGuide,
  ],
  () => {
    updateScenePhysics();
    updateChart();
  },
);

watch([chartMode, locale], () => {
  updateScenePhysics();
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
  if (renderer?.domElement) {
    renderer.domElement.removeEventListener("pointerdown", onPointerDown);
  }
  window.removeEventListener("pointermove", onPointerMove);
  window.removeEventListener("pointerup", onPointerUp);
  window.removeEventListener("pointercancel", onPointerUp);

  clearGroup(dynamicRaysGroup);
  clearGroup(arcsGroup);
  clearGroup(criticalGroup);
  clearGroup(labelsGroup);
  clearGroup(pulsesGroup);
  chartInstance?.destroy();
  controls?.dispose();
  renderer?.dispose();
});
</script>

<style scoped>
.wavelength-range {
  background: linear-gradient(
    to right,
    #7c3aed,
    #2563eb,
    #06b6d4,
    #22c55e,
    #eab308,
    #f97316,
    #ef4444
  );
  border-radius: 9999px;
  height: 0.5rem;
}
</style>
