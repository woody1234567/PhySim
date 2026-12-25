<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Optics Lab Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#07101f]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
        :class="
          isDraggingSource
            ? 'cursor-grabbing'
            : isHoveringSource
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
        <!-- Compact HUD -->
        <div
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[244px]"
        >
          <div
            class="font-bold tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm text-sky-300"
          >
            <Icon
              :name="sceneMode === 'prism' ? 'lucide:triangle' : 'lucide:rainbow'"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ activeSceneTitle }}</span>
          </div>

          <template v-if="sceneMode === 'prism'">
            <div class="flex justify-between gap-2 sm:gap-4 text-slate-200">
              <span>θ₁ / A</span>
              <span>{{ incidentAngleDeg.toFixed(1) }}° / {{ apexAngleDeg.toFixed(0) }}°</span>
            </div>
            <div class="flex justify-between gap-2 sm:gap-4 text-amber-300">
              <span>δ (532 nm)</span>
              <span>{{ prismRefSummary.greenText }}</span>
            </div>
            <div
              class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
            >
              <div class="flex justify-between gap-4 text-emerald-300">
                <span>δ<sub>min</sub> (532 nm)</span>
                <span>{{ prismMinDevInfo.valid ? `${prismMinDevInfo.deltaMinDeg.toFixed(2)}° @ ${prismMinDevInfo.theta1MinDeg.toFixed(1)}°` : ui.tirShort }}</span>
              </div>
              <div class="flex justify-between gap-4 text-rose-300">
                <span>Δδ (V − R)</span>
                <span>{{ prismSpreadText }}</span>
              </div>
              <div class="flex justify-between gap-4 text-violet-300">
                <span>n<sub>V</sub> / n<sub>R</sub></span>
                <span>{{ nViolet.toFixed(3) }} / {{ nRed.toFixed(3) }}</span>
              </div>
            </div>
          </template>

          <template v-else>
            <div class="flex justify-between gap-2 sm:gap-4 text-slate-200">
              <span>b / R · θ₁</span>
              <span>{{ impactParam.toFixed(2) }} · {{ raindropIncidentDeg.toFixed(1) }}°</span>
            </div>
            <div class="flex justify-between gap-2 sm:gap-4 text-amber-300">
              <span>{{ ui.hudRainbowAngle }}</span>
              <span>{{ raindropSummary.greenDeg.toFixed(2) }}°</span>
            </div>
            <div
              class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
            >
              <div class="flex justify-between gap-4 text-rose-300">
                <span>{{ ui.hudRedViolet }}</span>
                <span>{{ raindropSummary.redDeg.toFixed(1) }}° / {{ raindropSummary.violetDeg.toFixed(1) }}°</span>
              </div>
              <div class="flex justify-between gap-4 text-emerald-300">
                <span>{{ ui.hudBandOrder }}</span>
                <span>{{ sceneMode === 'rainbow-primary' ? ui.orderPrimary : ui.orderSecondary }}</span>
              </div>
              <div class="flex justify-between gap-4 text-sky-300">
                <span>{{ ui.hudDescartes }}</span>
                <span>{{ descartesInfo.redDeg.toFixed(1) }}°–{{ descartesInfo.violetDeg.toFixed(1) }}°</span>
              </div>
            </div>
          </template>
        </div>

        <!-- Top Right Quick Action Pills -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[40%] sm:max-w-none"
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
            <Icon
              :name="isPaused ? 'lucide:play' : 'lucide:pause'"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
            <span class="hidden sm:inline">{{ isPaused ? ui.resume : ui.pause }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showNormals
                ? 'btn-primary border-primary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleNormalsTitle"
            @click="showNormals = !showNormals"
          >
            <Icon name="lucide:compass" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden md:inline">{{ ui.normalsShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showAngles
                ? 'btn-info border-info'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleAnglesTitle"
            @click="showAngles = !showAngles"
          >
            <Icon name="lucide:drafting-compass" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden md:inline">{{ ui.anglesShort }}</span>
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
          class="hidden sm:flex items-center gap-1.5 rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-3 py-1.5 text-[11px] border border-white/10 shadow-lg"
        >
          <Icon name="lucide:pointer" class="h-3.5 w-3.5 text-amber-400" />
          <span>{{ sceneMode === 'prism' ? ui.dragLaserHint : ui.dragDropRayHint }}</span>
        </div>

        <div
          class="rounded-xl backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[10px] sm:text-xs shadow-lg border flex items-center gap-1.5 max-w-full sm:mx-auto font-semibold"
          :class="statusBadge.cls"
        >
          <Icon :name="statusBadge.icon" class="h-3.5 w-3.5 shrink-0" />
          <span class="truncate">{{ statusBadge.text }}</span>
        </div>

        <div
          class="hidden md:flex items-center gap-2.5 rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-3 py-1.5 text-[11px] border border-white/10 shadow-lg self-start sm:self-end sm:ml-auto"
        >
          <span v-if="showNormals" class="flex items-center gap-1 text-sky-300">
            <span class="inline-block h-0.5 w-3 border-t-2 border-dashed border-sky-300"></span>
            {{ ui.normalsShort }}
          </span>
          <span class="flex items-center gap-1 text-rose-400">
            <span class="inline-block h-2 w-2 rounded-full bg-rose-400"></span>
            656 nm
          </span>
          <span class="flex items-center gap-1 text-violet-400">
            <span class="inline-block h-2 w-2 rounded-full bg-violet-400"></span>
            415 nm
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
              <Icon name="lucide:rainbow" class="h-5 w-5 text-primary" />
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

            <div class="rounded-xl bg-base-200 p-3 sm:p-4 space-y-2.5">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:sigma" class="h-4 w-4 text-primary" />
                {{ ui.helpEquationsTitle }}
              </h4>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="n(\lambda) = B + \frac{C}{\lambda^2}, \qquad n_{\text{violet}} > n_{\text{blue}} > n_{\text{green}} > n_{\text{yellow}} > n_{\text{red}}"
                />
              </div>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="n_1 \sin\theta_1 = n_2 \sin\theta_2, \qquad \delta = \theta_1 + \theta_2' - A"
                />
              </div>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="\delta_{\min}:\; n = \frac{\sin\!\left(\frac{A + \delta_{\min}}{2}\right)}{\sin\!\left(\frac{A}{2}\right)}"
                />
              </div>
              <p class="text-xs text-base-content/75">
                {{ ui.helpRainbowMath }}
              </p>
            </div>

            <div class="space-y-1.5">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:lightbulb" class="h-4 w-4 text-amber-500" />
                {{ ui.helpKeyInsightTitle }}
              </h4>
              <ul class="list-disc pl-5 space-y-1 text-base-content/85">
                <li>{{ ui.helpInsight1 }}</li>
                <li>{{ ui.helpInsight2 }}</li>
                <li>{{ ui.helpInsight3 }}</li>
              </ul>
            </div>

            <div class="space-y-1.5">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:mouse-pointer-click" class="h-4 w-4 text-info" />
                {{ ui.helpControlsTitle }}
              </h4>
              <ul class="list-disc pl-5 space-y-1 text-base-content/85">
                <li>{{ ui.helpControl1 }}</li>
                <li>{{ ui.helpControl2 }}</li>
                <li>{{ ui.helpControl3 }}</li>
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

      <!-- Panels Container -->
      <div class="flex-grow lg:overflow-y-auto p-2 sm:p-3 lg:p-2 space-y-2">
        <!-- PANEL 1: Control Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'control' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div
            class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2"
          >
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Scene Switcher -->
            <div class="space-y-1">
              <div class="text-xs font-semibold text-base-content/80">
                {{ ui.sceneModeLabel }}
              </div>
              <div class="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0 px-1"
                  :class="sceneMode === 'prism' ? 'btn-primary' : 'btn-outline'"
                  @click="setSceneMode('prism')"
                >
                  {{ ui.modePrism }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0 px-1"
                  :class="sceneMode === 'rainbow-primary' ? 'btn-primary' : 'btn-outline'"
                  @click="setSceneMode('rainbow-primary')"
                >
                  {{ ui.modePrimary }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0 px-1"
                  :class="sceneMode === 'rainbow-secondary' ? 'btn-primary' : 'btn-outline'"
                  @click="setSceneMode('rainbow-secondary')"
                >
                  {{ ui.modeSecondary }}
                </button>
              </div>
            </div>

            <!-- Light Mode Switcher -->
            <div class="space-y-1">
              <div class="text-xs font-semibold text-base-content/80">
                {{ ui.lightModeLabel }}
              </div>
              <div class="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0 px-1"
                  :class="
                    lightMode === 'white'
                      ? 'bg-gradient-to-r from-violet-500 via-emerald-400 to-rose-500 text-slate-950 border-white/40 font-bold'
                      : 'btn-outline'
                  "
                  @click="lightMode = 'white'"
                >
                  {{ ui.lightWhite }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0 px-1"
                  :class="lightMode === 'dual' ? 'btn-secondary' : 'btn-outline'"
                  @click="lightMode = 'dual'"
                >
                  {{ ui.lightDual }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0 px-1"
                  :class="lightMode === 'mono' ? 'btn-info' : 'btn-outline'"
                  @click="lightMode = 'mono'"
                >
                  {{ ui.lightMono }}
                </button>
              </div>
            </div>

            <!-- Monochromatic Wavelength Slider -->
            <div v-if="lightMode === 'mono'" class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-semibold text-base-content/80">{{
                  ui.wavelengthLabel
                }}</span>
                <span class="font-mono font-bold px-1.5 py-0.5 rounded bg-base-200 flex items-center gap-1">
                  <span
                    class="inline-block h-2.5 w-2.5 rounded-full border border-black/20"
                    :style="{ backgroundColor: wavelengthToHex(monoLambdaNm) }"
                  ></span>
                  {{ monoLambdaNm.toFixed(0) }} nm
                </span>
              </div>
              <input
                v-model.number="monoLambdaNm"
                type="range"
                min="380"
                max="750"
                step="1"
                class="range range-sm lg:range-xs w-full"
                :style="{ background: spectrumGradientCss }"
              />
            </div>

            <!-- PRISM CONTROLS -->
            <template v-if="sceneMode === 'prism'">
              <!-- Material Selector -->
              <div class="space-y-1">
                <div class="text-xs font-semibold text-base-content/80">
                  {{ ui.materialLabel }}
                </div>
                <select
                  v-model="prismMaterial"
                  class="select select-bordered select-sm lg:select-xs w-full"
                >
                  <option value="crown">{{ ui.matCrown }}</option>
                  <option value="flint">{{ ui.matFlint }}</option>
                  <option value="diamond">{{ ui.matDiamond }}</option>
                </select>
              </div>

              <!-- Incident Angle theta_1 -->
              <div class="space-y-1">
                <div class="flex justify-between text-xs">
                  <span class="font-semibold text-base-content/80">{{
                    ui.incidentAngleLabel
                  }}</span>
                  <span class="font-mono font-bold text-primary">
                    θ₁ = {{ incidentAngleDeg.toFixed(1) }}°
                  </span>
                </div>
                <input
                  v-model.number="incidentAngleDeg"
                  type="range"
                  min="15"
                  max="84"
                  step="0.5"
                  class="range range-primary range-sm lg:range-xs w-full"
                />
              </div>

              <!-- Prism Apex Angle A -->
              <div class="space-y-1">
                <div class="flex justify-between text-xs">
                  <span class="font-semibold text-base-content/80">{{
                    ui.apexAngleLabel
                  }}</span>
                  <span class="font-mono font-bold text-secondary">
                    A = {{ apexAngleDeg.toFixed(0) }}°
                  </span>
                </div>
                <input
                  v-model.number="apexAngleDeg"
                  type="range"
                  min="30"
                  max="75"
                  step="1"
                  class="range range-secondary range-sm lg:range-xs w-full"
                />
              </div>

              <!-- One-click Minimum Deviation Jump -->
              <button
                type="button"
                class="btn btn-sm lg:btn-xs btn-accent w-full gap-1.5"
                :disabled="!prismMinDevInfo.valid"
                @click="jumpToMinDeviation"
              >
                <Icon name="lucide:target" class="h-3.5 w-3.5" />
                <span>{{ ui.jumpMinDevBtn }}</span>
              </button>

              <!-- Dispersion Scale Clarity Toggle -->
              <label
                class="label cursor-pointer justify-between py-1 px-2 rounded-lg bg-base-200/70 text-xs"
              >
                <span>{{ ui.dispersionExaggerateLabel }}</span>
                <input
                  v-model="exaggerateDispersion"
                  type="checkbox"
                  class="toggle toggle-xs toggle-secondary"
                />
              </label>
            </template>

            <!-- RAINDROP CONTROLS -->
            <template v-else>
              <div class="space-y-1">
                <div class="flex justify-between text-xs">
                  <span class="font-semibold text-base-content/80">{{
                    ui.impactParamLabel
                  }}</span>
                  <span class="font-mono font-bold text-primary">
                    b/R = {{ impactParam.toFixed(3) }} ({{ raindropIncidentDeg.toFixed(1) }}°)
                  </span>
                </div>
                <input
                  v-model.number="impactParam"
                  type="range"
                  min="0.08"
                  max="0.98"
                  step="0.005"
                  class="range range-primary range-sm lg:range-xs w-full"
                />
              </div>

              <button
                type="button"
                class="btn btn-sm lg:btn-xs btn-accent w-full gap-1.5"
                @click="jumpToDescartesAngle"
              >
                <Icon name="lucide:sparkles" class="h-3.5 w-3.5" />
                <span>{{
                  sceneMode === 'rainbow-primary'
                    ? ui.jumpPrimaryBtn
                    : ui.jumpSecondaryBtn
                }}</span>
              </button>

              <label
                class="label cursor-pointer justify-between py-1 px-2 rounded-lg bg-base-200/70 text-xs"
              >
                <span>{{ ui.showCausticBundleLabel }}</span>
                <input
                  v-model="showCausticBundle"
                  type="checkbox"
                  class="toggle toggle-xs toggle-info"
                />
              </label>
            </template>

            <!-- Shared Display Options -->
            <div class="grid grid-cols-2 gap-1.5 pt-1 text-xs">
              <label
                class="label cursor-pointer justify-start gap-2 py-1 px-2 rounded-lg bg-base-200/70"
              >
                <input
                  v-model="showNormals"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-primary"
                />
                <span class="truncate">{{ ui.normalsShort }}</span>
              </label>
              <label
                class="label cursor-pointer justify-start gap-2 py-1 px-2 rounded-lg bg-base-200/70"
              >
                <input
                  v-model="showAngles"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-info"
                />
                <span class="truncate">{{ ui.anglesShort }}</span>
              </label>
              <label
                v-if="sceneMode === 'prism'"
                class="label cursor-pointer justify-start gap-2 py-1 px-2 rounded-lg bg-base-200/70 col-span-2"
              >
                <input
                  v-model="showScreen"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-accent"
                />
                <span class="truncate">{{ ui.showScreenLabel }}</span>
              </label>
            </div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                class="btn btn-sm lg:btn-xs btn-primary gap-1"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                {{ ui.resetBtn }}
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs gap-1"
                :class="isPaused ? 'btn-warning' : 'btn-outline'"
                @click="isPaused = !isPaused"
              >
                <Icon
                  :name="isPaused ? 'lucide:play' : 'lucide:pause'"
                  class="h-3.5 w-3.5"
                />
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
          <div
            class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2"
          >
            <Icon name="lucide:line-chart" class="h-4 w-4 text-secondary" />
            {{ ui.chartPanel }}
          </div>
          <div class="collapse-content space-y-2 pt-3 lg:pt-1">
            <select
              v-model="selectedChartMode"
              class="select select-bordered select-sm lg:select-xs w-full"
            >
              <option value="deviation">
                {{ sceneMode === 'prism' ? ui.chartOptDeviation : ui.chartOptRainbowAngle }}
              </option>
              <option value="cauchy">{{ ui.chartOptCauchy }}</option>
            </select>

            <div class="text-[11px] text-base-content/70 leading-snug">
              {{ chartSubtitle }}
            </div>

            <div class="h-60 sm:h-64 lg:h-52 w-full relative">
              <canvas ref="chartCanvas"></canvas>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-secondary btn-sm lg:btn-xs w-full gap-1.5"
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
          <div
            class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2"
          >
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.dataPanel }}
          </div>
          <div class="collapse-content space-y-2 pt-3 lg:pt-1">
            <!-- Key Spectral Deviation Table -->
            <div class="overflow-x-auto rounded-lg border border-base-300">
              <table class="table table-xs font-mono">
                <thead>
                  <tr class="bg-base-200 text-[10px]">
                    <th>{{ ui.colColor }}</th>
                    <th>λ (nm)</th>
                    <th>n(λ)</th>
                    <th>{{ sceneMode === 'prism' ? 'δ (°)' : 'α (°)' }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in activeSpectrumRows" :key="row.nm">
                    <td class="flex items-center gap-1.5 font-sans">
                      <span
                        class="inline-block h-2.5 w-2.5 rounded-full shrink-0 border border-white/20"
                        :style="{ backgroundColor: row.hex }"
                      ></span>
                      <span>{{ row.label }}</span>
                    </td>
                    <td>{{ row.nm }}</td>
                    <td>{{ row.n.toFixed(4) }}</td>
                    <td>
                      <span v-if="row.tir" class="text-rose-400 font-bold">TIR</span>
                      <span v-else>{{ row.angleDeg.toFixed(2) }}°</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Material Summary Badges -->
            <div v-if="sceneMode === 'prism'" class="grid grid-cols-2 gap-1.5 text-xs">
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] text-base-content/65">
                  {{ ui.metricDeltaMin }}
                </div>
                <div class="font-mono font-bold text-emerald-500">
                  {{
                    prismMinDevInfo.valid
                      ? `${prismMinDevInfo.deltaMinDeg.toFixed(2)}°`
                      : "TIR"
                  }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] text-base-content/65">
                  {{ ui.metricAngularSpread }}
                </div>
                <div class="font-mono font-bold text-amber-500">
                  {{ prismSpreadText }}
                </div>
              </div>
            </div>
            <div v-else class="grid grid-cols-2 gap-1.5 text-xs">
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] text-base-content/65">
                  {{ ui.metricDescartesRed }}
                </div>
                <div class="font-mono font-bold text-rose-400">
                  {{ descartesInfo.redDeg.toFixed(2) }}°
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] text-base-content/65">
                  {{ ui.metricDescartesViolet }}
                </div>
                <div class="font-mono font-bold text-violet-400">
                  {{ descartesInfo.violetDeg.toFixed(2) }}°
                </div>
              </div>
            </div>

            <!-- Snapshot Logs -->
            <div class="flex items-center justify-between gap-2 text-[11px] pt-1">
              <span class="text-base-content/70">
                {{ ui.loggedFrames }}:
                <strong class="font-mono">{{ simLogs.length }}</strong>
              </span>
              <div class="flex gap-1">
                <button
                  type="button"
                  class="btn btn-xs btn-outline gap-1"
                  @click="logCurrentSnapshot"
                >
                  <Icon name="lucide:plus" class="h-3 w-3" />
                  {{ ui.logSnapshot }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs btn-ghost"
                  :disabled="simLogs.length === 0"
                  @click="clearLogs"
                >
                  {{ ui.clearLogs }}
                </button>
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
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import Chart from "chart.js/auto";

type SceneMode = "prism" | "rainbow-primary" | "rainbow-secondary";
type PrismMaterialId = "crown" | "flint" | "diamond";
type LightMode = "white" | "dual" | "mono";
type ChartMode = "deviation" | "cauchy";
type MobilePanelTab = "control" | "chart" | "data";

interface Vec2 {
  x: number;
  y: number;
}

interface SpectralBand {
  nm: number;
  hex: string;
  en: string;
  zh: string;
}

interface TracedPrismRay {
  nm: number;
  hex: string;
  label: string;
  n: number;
  points: Vec2[];
  deltaDeg: number;
  theta2Deg: number;
  theta2PrimeDeg: number;
  thetaExitDeg: number;
  isTIR: boolean;
  hitScreenY: number | null;
}

interface TracedDropRay {
  nm: number;
  hex: string;
  label: string;
  n: number;
  points: Vec2[];
  rainbowAngleDeg: number;
  incidentDeg: number;
  refractedDeg: number;
}

interface LogEntry {
  timeS: number;
  sceneMode: SceneMode;
  material: string;
  apexDeg: number;
  incidentDeg: number;
  impactParam: number;
  nRed: number;
  nGreen: number;
  nViolet: number;
  angleRedDeg: number;
  angleGreenDeg: number;
  angleVioletDeg: number;
  spreadDeg: number;
}

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        title: "三稜鏡色散與彩虹成因",
        loadingEnv: "正在初始化 3D 光學實驗台…",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "參數控制",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        sceneModeLabel: "實驗場景",
        modePrism: "三稜鏡",
        modePrimary: "主虹 (1×)",
        modeSecondary: "霓虹 (2×)",
        lightModeLabel: "光源模式",
        lightWhite: "白光七色",
        lightDual: "雙色對比",
        lightMono: "單色光",
        wavelengthLabel: "波長 λ",
        materialLabel: "稜鏡材質（柯西色散）",
        matCrown: "冕牌玻璃 (BK7, 低色散)",
        matFlint: "火石玻璃 (SF11, 高色散)",
        matDiamond: "鑽石 (超高折射率與色散)",
        incidentAngleLabel: "入射角 θ₁",
        apexAngleLabel: "稜鏡頂角 A",
        jumpMinDevBtn: "跳至最小偏向角 δmin",
        dispersionExaggerateLabel: "色散視覺放大 3×（教學觀察）",
        impactParamLabel: "撞擊參數 b/R（控制入射高度）",
        jumpPrimaryBtn: "跳至主虹極值角 (≈ 42°)",
        jumpSecondaryBtn: "跳至霓虹極值角 (≈ 51°)",
        showCausticBundleLabel: "顯示平行入射光束（焦散聚集）",
        normalsShort: "法線",
        toggleNormalsTitle: "顯示／隱藏介面法線",
        anglesShort: "角度標記",
        toggleAnglesTitle: "顯示／隱藏偏向角與折射角標記",
        showScreenLabel: "顯示投影光譜屏幕",
        resetCameraTitle: "重置相機視角",
        helpTitle: "物理原理說明",
        pause: "暫停",
        resume: "繼續",
        resetBtn: "重置模擬",
        dragResizeTitle: "拖曳調整側欄寬度",
        dragLaserHint: "直接上下拖曳光源旋轉入射角 θ₁",
        dragDropRayHint: "上下拖曳太陽光束調整撞擊參數 b/R",
        tirShort: "全反射",
        hudRainbowAngle: "出射視角 α (532 nm)",
        hudRedViolet: "紅 / 紫角",
        hudBandOrder: "色帶順序",
        hudDescartes: "彩虹極值",
        orderPrimary: "紅外紫內",
        orderSecondary: "紅內紫外",
        badgeMinDev: "接近最小偏向角 δmin（對稱折射 θ₁ ≈ θ₂'）",
        badgeTIR: "部分／全部光線在第二介面發生全反射！",
        badgePrismNormal: "兩次折射展開光譜：紫光偏折大於紅光",
        badgePrimaryPeak: "主虹極值角附近（≈ 42° 光線密集聚集）",
        badgeSecondaryPeak: "霓虹極值角附近（≈ 51° 色序反轉：紅內紫外）",
        badgeDropNormal: "調整 b/R 觀察出射角 α 的極值轉折（焦散現象）",
        chartOptDeviation: "偏向角 δ(θ₁) U 型曲線（最小偏向角）",
        chartOptRainbowAngle: "出射視角 α(b/R) 曲線（笛卡兒彩虹角）",
        chartOptCauchy: "柯西色散曲線 n(λ)（材質比較）",
        chartSubDeviation: "U 型谷底即最小偏向角 δmin；垂直虛線標示目前入射角 θ₁。",
        chartSubRainbow: "曲線轉折極值處（dα/db = 0）光線高度集中，形成明亮彩虹！",
        chartSubCauchy: "比較冕牌玻璃、火石玻璃、鑽石與水的折射率隨波長變化。",
        chartAxisTheta1: "入射角 θ₁ (°)",
        chartAxisDelta: "偏向角 δ (°)",
        chartAxisImpact: "撞擊參數 b / R",
        chartAxisAlpha: "出射角 α (°)",
        chartAxisLambda: "波長 λ (nm)",
        chartAxisN: "折射率 n(λ)",
        chartCurrent: "目前設定",
        exportChartCsv: "匯出圖表數據 CSV",
        colColor: "色光",
        metricDeltaMin: "最小偏向角 δmin",
        metricAngularSpread: "色散張角 Δδ (V−R)",
        metricDescartesRed: "極值角 (紅 656)",
        metricDescartesViolet: "極值角 (紫 415)",
        loggedFrames: "已記錄樣本",
        logSnapshot: "記錄",
        clearLogs: "清除",
        exportLogsCsv: "匯出實驗紀錄 CSV",
        helpModalTitle: "三稜鏡色散與彩虹成因 — 物理說明",
        helpOverview:
          "透明介質對不同波長的光具有不同的折射率（柯西色散公式），短波長紫光的折射率大於長波長紅光。本模擬同時提供「玻璃三稜鏡兩次折射色散」與「球形雨滴主虹／霓虹反射成因」，並以真實向量斯乃爾定律與全反射計算每一條光線路徑。",
        helpEquationsTitle: "核心物理公式",
        helpRainbowMath:
          "主虹（1 次內反射）出射角在 θ₁ ≈ 59°（b/R ≈ 0.86）附近達極值，紅光約 42.4°、紫光約 40.8°（紅外紫內）；霓虹（2 次內反射）在 θ₁ ≈ 72°（b/R ≈ 0.95）附近達極值，紅光約 50.4°、紫光約 53.5°（紅內紫外）。",
        helpKeyInsightTitle: "觀察重點",
        helpInsight1:
          "最小偏向角：點擊「跳至最小偏向角 δmin」觀察光線在稜鏡內部呈左右對稱水平行進（θ₁ = θ₂'）。",
        helpInsight2:
          "材質色散差異：切換冕牌玻璃、火石玻璃與鑽石，觀察色散張角 Δδ 與高折射率帶來的第二介面全反射。",
        helpInsight3:
          "主虹 vs 霓虹：切換 1 次與 2 次內反射，比較光脈衝反射次數、角度位置與紅紫內外反轉的原因。",
        helpControlsTitle: "互動操作",
        helpControl1: "在 3D 場景直接上下拖曳光源或太陽光束，或使用滑桿調整 θ₁ / b/R。",
        helpControl2: "切換「白光七色」、「雙色對比（紅 vs 紫）」與「單色光」。",
        helpControl3: "在「分析圖表」面板查看 U 型 δ(θ₁) 曲線、彩虹極值曲線與柯西色散曲線並匯出 CSV。",
        close: "關閉",
        scenePrismTitle: "玻璃三稜鏡色散",
        scenePrimaryTitle: "雨滴主虹（1 次反射）",
        sceneSecondaryTitle: "雨滴霓虹（2 次反射）",
        matLabelCrown: "冕牌玻璃",
        matLabelFlint: "火石玻璃",
        matLabelDiamond: "鑽石",
        matLabelWater: "水滴",
      }
    : {
        title: "Prism Dispersion & Rainbow",
        loadingEnv: "Initializing 3D optics lab…",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        sceneModeLabel: "Scene",
        modePrism: "Prism",
        modePrimary: "Primary (1×)",
        modeSecondary: "Secondary (2×)",
        lightModeLabel: "Light Source",
        lightWhite: "White (7)",
        lightDual: "Red vs Violet",
        lightMono: "Mono",
        wavelengthLabel: "Wavelength λ",
        materialLabel: "Prism Material (Cauchy)",
        matCrown: "Crown Glass (BK7, low disp.)",
        matFlint: "Flint Glass (SF11, high disp.)",
        matDiamond: "Diamond (ultra-high n & disp.)",
        incidentAngleLabel: "Incident Angle θ₁",
        apexAngleLabel: "Prism Apex Angle A",
        jumpMinDevBtn: "Jump to Min Deviation δmin",
        dispersionExaggerateLabel: "Exaggerate Dispersion 3× (Visual)",
        impactParamLabel: "Impact Parameter b/R",
        jumpPrimaryBtn: "Jump to Primary Peak (≈ 42°)",
        jumpSecondaryBtn: "Jump to Secondary Peak (≈ 51°)",
        showCausticBundleLabel: "Show Sun Ray Bundle (Caustic)",
        normalsShort: "Normals",
        toggleNormalsTitle: "Toggle interface normal lines",
        anglesShort: "Angles",
        toggleAnglesTitle: "Toggle angle arc indicators",
        showScreenLabel: "Show Spectrum Projection Screen",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Physics explanation",
        pause: "Pause",
        resume: "Resume",
        resetBtn: "Reset",
        dragResizeTitle: "Drag to resize sidebar",
        dragLaserHint: "Drag the light source up/down to sweep θ₁",
        dragDropRayHint: "Drag the sunlight beam up/down to adjust b/R",
        tirShort: "TIR",
        hudRainbowAngle: "Exit Angle α (532 nm)",
        hudRedViolet: "Red / Violet",
        hudBandOrder: "Order",
        hudDescartes: "Descartes Peak",
        orderPrimary: "Red outer / Violet inner",
        orderSecondary: "Red inner / Violet outer",
        badgeMinDev: "Near minimum deviation δmin (symmetric path θ₁ ≈ θ₂')",
        badgeTIR: "Total internal reflection at the exit face!",
        badgePrismNormal: "Double refraction spreads violet more than red",
        badgePrimaryPeak: "Near primary rainbow caustic (≈ 42°)",
        badgeSecondaryPeak: "Near secondary rainbow caustic (≈ 51°, reversed!)",
        badgeDropNormal: "Sweep b/R to locate the Descartes extremum",
        chartOptDeviation: "Deviation δ(θ₁) U-Curve (min δ)",
        chartOptRainbowAngle: "Exit Angle α(b/R) (Descartes Peak)",
        chartOptCauchy: "Cauchy Dispersion n(λ) Comparison",
        chartSubDeviation: "Bottom of the U-curve is δmin; vertical dashed line marks current θ₁.",
        chartSubRainbow: "Stationary extremum (dα/db = 0) bunches sunlight into a bright rainbow.",
        chartSubCauchy: "Compares refractive index n(λ) for crown, flint, diamond, and water.",
        chartAxisTheta1: "Incident Angle θ₁ (°)",
        chartAxisDelta: "Deviation δ (°)",
        chartAxisImpact: "Impact Parameter b / R",
        chartAxisAlpha: "Viewing Angle α (°)",
        chartAxisLambda: "Wavelength λ (nm)",
        chartAxisN: "Refractive Index n(λ)",
        chartCurrent: "Current",
        exportChartCsv: "Export Chart CSV",
        colColor: "Color",
        metricDeltaMin: "Min Deviation δmin",
        metricAngularSpread: "Spread Δδ (V−R)",
        metricDescartesRed: "Peak (Red 656)",
        metricDescartesViolet: "Peak (Violet 415)",
        loggedFrames: "Logged samples",
        logSnapshot: "Log",
        clearLogs: "Clear",
        exportLogsCsv: "Export Logs CSV",
        helpModalTitle: "Prism Dispersion & Rainbow — Physics Guide",
        helpOverview:
          "Optical media bend shorter wavelengths more strongly than longer wavelengths (Cauchy dispersion). Switch between double-refraction glass prism dispersion and spherical water-drop primary/secondary rainbows, computed via exact vector Snell's law and total internal reflection.",
        helpEquationsTitle: "Core Equations",
        helpRainbowMath:
          "Primary rainbow (1 internal reflection) peaks near θ₁ ≈ 59° (b/R ≈ 0.86): red 42.4°, violet 40.8° (red outer). Secondary rainbow (2 reflections) peaks near θ₁ ≈ 72° (b/R ≈ 0.95): red 50.4°, violet 53.5° (reversed: red inner, violet outer).",
        helpKeyInsightTitle: "Key Takeaways",
        helpInsight1:
          "Minimum deviation: click Jump to δmin to see the internal rays pass symmetrically parallel to the prism base.",
        helpInsight2:
          "Material comparison: switch between crown glass, flint glass, and diamond to compare spread Δδ and TIR onset.",
        helpInsight3:
          "Primary vs. secondary rainbow: toggle 1 vs. 2 internal reflections to see why colors reverse order in the fainter outer bow.",
        helpControlsTitle: "Interactions",
        helpControl1: "Drag the light source or sunlight beam directly in the 3D scene.",
        helpControl2: "Switch between 7-color white light, red-vs-violet dual mode, and mono wavelength.",
        helpControl3: "Inspect the U-shaped δ(θ₁) curve, rainbow extremum curve, and Cauchy n(λ) plot.",
        close: "Close",
        scenePrismTitle: "Glass Prism Dispersion",
        scenePrimaryTitle: "Raindrop Primary (1×)",
        sceneSecondaryTitle: "Raindrop Secondary (2×)",
        matLabelCrown: "Crown Glass",
        matLabelFlint: "Flint Glass",
        matLabelDiamond: "Diamond",
        matLabelWater: "Water",
      },
);

useHead({
  title: computed(() => `${ui.value.title} | PhySim`),
});

useSeoMeta({
  description: computed(() => ui.value.helpOverview),
});

// --- Responsive Layout Constants ---
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const isClient = ref(false);
const showHelpModal = ref(false);

// --- Dispersion Materials (Cauchy: n = B + C / lambda_um^2) ---
const MATERIALS: Record<
  PrismMaterialId | "water",
  { B: number; C: number; color: string; tint: string; opacity: number }
> = {
  crown: { B: 1.5046, C: 0.0042, color: "#38bdf8", tint: "#bae6fd", opacity: 0.3 },
  flint: { B: 1.749, C: 0.0134, color: "#a78bfa", tint: "#ddd6fe", opacity: 0.34 },
  diamond: { B: 2.378, C: 0.016, color: "#f59e0b", tint: "#f8fafc", opacity: 0.38 },
  water: { B: 1.324, C: 0.0031, color: "#0ea5e9", tint: "#7dd3fc", opacity: 0.28 },
};

const SPECTRAL_BANDS: SpectralBand[] = [
  { nm: 656, hex: "#ef4444", en: "Red", zh: "紅" },
  { nm: 610, hex: "#f97316", en: "Orange", zh: "橙" },
  { nm: 580, hex: "#facc15", en: "Yellow", zh: "黃" },
  { nm: 532, hex: "#22c55e", en: "Green", zh: "綠" },
  { nm: 480, hex: "#06b6d4", en: "Cyan", zh: "青" },
  { nm: 445, hex: "#3b82f6", en: "Blue", zh: "藍" },
  { nm: 415, hex: "#8b5cf6", en: "Violet", zh: "紫" },
];

function wavelengthToHex(nm: number): string {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm >= 380 && nm < 440) {
    r = -(nm - 440) / 60;
    b = 1;
  } else if (nm >= 440 && nm < 490) {
    g = (nm - 440) / 50;
    b = 1;
  } else if (nm >= 490 && nm < 510) {
    g = 1;
    b = -(nm - 510) / 20;
  } else if (nm >= 510 && nm < 580) {
    r = (nm - 510) / 70;
    g = 1;
  } else if (nm >= 580 && nm < 645) {
    r = 1;
    g = -(nm - 645) / 65;
  } else if (nm >= 645 && nm <= 750) {
    r = 1;
  }
  const f = nm < 420 ? 0.35 + (0.65 * (nm - 380)) / 40 : nm > 680 ? 0.35 + (0.65 * (750 - nm)) / 70 : 1;
  const c = (v: number) =>
    Math.min(255, Math.max(0, Math.round((v > 0 ? Math.pow(v * f, 0.8) : 0) * 255)))
      .toString(16)
      .padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

const spectrumGradientCss =
  "linear-gradient(to right, #6d28d9 0%, #3b82f6 20%, #06b6d4 32%, #22c55e 45%, #eab308 58%, #f97316 70%, #ef4444 88%, #7f1d1d 100%)";

// --- Reactive Simulation State ---
const sceneMode = ref<SceneMode>("prism");
const prismMaterial = ref<PrismMaterialId>("flint");
const lightMode = ref<LightMode>("white");
const monoLambdaNm = ref(532);
const incidentAngleDeg = ref(52);
const apexAngleDeg = ref(60);
const exaggerateDispersion = ref(true);
const impactParam = ref(0.86);
const showCausticBundle = ref(true);
const showNormals = ref(true);
const showAngles = ref(true);
const showScreen = ref(true);
const isPaused = ref(false);
const selectedChartMode = ref<ChartMode>("deviation");

const isHoveringSource = ref(false);
const isDraggingSource = ref(false);
const simLogs = ref<LogEntry[]>([]);
let simTimeS = 0;

// Refractive Index Evaluator (with optional 3x dispersion exaggeration around 532 nm)
function cauchyN(
  matId: PrismMaterialId | "water",
  nm: number,
  exaggerate = false,
): number {
  const m = MATERIALS[matId];
  const lamUm = nm * 1e-3;
  const realN = m.B + m.C / (lamUm * lamUm);
  if (!exaggerate || matId === "water") return realN;
  const refUm = 0.532;
  const nRef = m.B + m.C / (refUm * refUm);
  return nRef + (realN - nRef) * 3.0;
}

const activeBands = computed<SpectralBand[]>(() => {
  if (lightMode.value === "mono") {
    return [
      {
        nm: monoLambdaNm.value,
        hex: wavelengthToHex(monoLambdaNm.value),
        en: `${monoLambdaNm.value} nm`,
        zh: `${monoLambdaNm.value} nm`,
      },
    ];
  }
  if (lightMode.value === "dual") {
    return [
      SPECTRAL_BANDS[0], // Red 656
      SPECTRAL_BANDS[6], // Violet 415
    ];
  }
  return SPECTRAL_BANDS;
});

const activeSceneTitle = computed(() => {
  if (sceneMode.value === "prism") return ui.value.scenePrismTitle;
  if (sceneMode.value === "rainbow-primary") return ui.value.scenePrimaryTitle;
  return ui.value.sceneSecondaryTitle;
});

const nRed = computed(() =>
  cauchyN(
    sceneMode.value === "prism" ? prismMaterial.value : "water",
    656,
    sceneMode.value === "prism" && exaggerateDispersion.value,
  ),
);
const nGreen = computed(() =>
  cauchyN(
    sceneMode.value === "prism" ? prismMaterial.value : "water",
    532,
    sceneMode.value === "prism" && exaggerateDispersion.value,
  ),
);
const nViolet = computed(() =>
  cauchyN(
    sceneMode.value === "prism" ? prismMaterial.value : "water",
    415,
    sceneMode.value === "prism" && exaggerateDispersion.value,
  ),
);

// --- 2D Vector Optics Geometry Helpers ---
const PRISM_CENTER: Vec2 = { x: -0.6, y: 2.35 };
const PRISM_HEIGHT = 3.2;
const PRISM_DEPTH = 2.2;
const SCREEN_X = 5.4;

const DROP_CENTER: Vec2 = { x: -0.4, y: 2.55 };
const DROP_R = 2.05;

function vecNormalize(v: Vec2): Vec2 {
  const len = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / len, y: v.y / len };
}

function vecDot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

function refractVec(d: Vec2, nOut: Vec2, nFrom: number, nTo: number): { dir: Vec2; isTIR: boolean } {
  const n = vecDot(d, nOut) > 0 ? { x: -nOut.x, y: -nOut.y } : nOut;
  const eta = nFrom / nTo;
  const cosI = -vecDot(n, d);
  const sinT2 = eta * eta * (1 - cosI * cosI);
  if (sinT2 > 1) {
    // Total Internal Reflection
    return {
      dir: vecNormalize({ x: d.x + 2 * cosI * n.x, y: d.y + 2 * cosI * n.y }),
      isTIR: true,
    };
  }
  const cosT = Math.sqrt(Math.max(0, 1 - sinT2));
  return {
    dir: vecNormalize({
      x: eta * d.x + (eta * cosI - cosT) * n.x,
      y: eta * d.y + (eta * cosI - cosT) * n.y,
    }),
    isTIR: false,
  };
}

function reflectVec(d: Vec2, n: Vec2): Vec2 {
  const dot = vecDot(d, n);
  return vecNormalize({ x: d.x - 2 * dot * n.x, y: d.y - 2 * dot * n.y });
}

function intersectRaySegment(p: Vec2, d: Vec2, a: Vec2, b: Vec2): { t: number; point: Vec2 } | null {
  const rx = d.x;
  const ry = d.y;
  const sx = b.x - a.x;
  const sy = b.y - a.y;
  const denom = rx * sy - ry * sx;
  if (Math.abs(denom) < 1e-8) return null;
  const qpx = a.x - p.x;
  const qpy = a.y - p.y;
  const t = (qpx * sy - qpy * sx) / denom;
  const u = (qpx * ry - qpy * rx) / denom;
  if (t > 1e-4 && u >= -1e-4 && u <= 1 + 1e-4) {
    return { t, point: { x: p.x + t * d.x, y: p.y + t * d.y } };
  }
  return null;
}

function intersectRayCircle(p: Vec2, d: Vec2, c: Vec2, r: number): { t: number; point: Vec2 } | null {
  const ox = p.x - c.x;
  const oy = p.y - c.y;
  const b = ox * d.x + oy * d.y;
  const cc = ox * ox + oy * oy - r * r;
  const disc = b * b - cc;
  if (disc < 0) return null;
  const s = Math.sqrt(disc);
  const t1 = -b - s;
  const t2 = -b + s;
  const t = t1 > 1e-3 ? t1 : t2 > 1e-3 ? t2 : -1;
  if (t <= 0) return null;
  return { t, point: { x: p.x + t * d.x, y: p.y + t * d.y } };
}

function getPrismVertices(apexDeg = apexAngleDeg.value) {
  const halfA = ((apexDeg * Math.PI) / 180) / 2;
  const halfBase = PRISM_HEIGHT * Math.tan(halfA);
  const top: Vec2 = { x: PRISM_CENTER.x, y: PRISM_CENTER.y + PRISM_HEIGHT * 0.56 };
  const left: Vec2 = { x: PRISM_CENTER.x - halfBase, y: top.y - PRISM_HEIGHT };
  const right: Vec2 = { x: PRISM_CENTER.x + halfBase, y: top.y - PRISM_HEIGHT };
  const nLeft: Vec2 = { x: -Math.cos(halfA), y: Math.sin(halfA) };
  const nRight: Vec2 = { x: Math.cos(halfA), y: Math.sin(halfA) };
  const tLeftUp: Vec2 = { x: Math.sin(halfA), y: Math.cos(halfA) };
  const entry: Vec2 = { x: (top.x + left.x) / 2, y: (top.y + left.y) / 2 };
  return { top, left, right, nLeft, nRight, tLeftUp, entry, halfA };
}

function computePrismRayAnalytical(
  theta1Deg: number,
  apexDeg: number,
  n: number,
): { deltaDeg: number; theta2Deg: number; theta2PrimeDeg: number; thetaExitDeg: number; isTIR: boolean } {
  const t1 = (theta1Deg * Math.PI) / 180;
  const A = (apexDeg * Math.PI) / 180;
  const sinT2 = Math.sin(t1) / n;
  const t2 = Math.asin(Math.max(-1, Math.min(1, sinT2)));
  const t2p = A - t2;
  const sinExit = n * Math.sin(t2p);
  if (Math.abs(sinExit) > 1 || t2p < -Math.PI / 2) {
    return {
      deltaDeg: 0,
      theta2Deg: (t2 * 180) / Math.PI,
      theta2PrimeDeg: (t2p * 180) / Math.PI,
      thetaExitDeg: 0,
      isTIR: true,
    };
  }
  const tExit = Math.asin(sinExit);
  const delta = t1 + tExit - A;
  return {
    deltaDeg: (delta * 180) / Math.PI,
    theta2Deg: (t2 * 180) / Math.PI,
    theta2PrimeDeg: (t2p * 180) / Math.PI,
    thetaExitDeg: (tExit * 180) / Math.PI,
    isTIR: false,
  };
}

function tracePrismBand(band: SpectralBand): TracedPrismRay {
  const geom = getPrismVertices();
  const n = cauchyN(prismMaterial.value, band.nm, exaggerateDispersion.value);
  const t1Rad = (incidentAngleDeg.value * Math.PI) / 180;
  const nInLeft = { x: -geom.nLeft.x, y: -geom.nLeft.y };
  const dirIn = vecNormalize({
    x: Math.cos(t1Rad) * nInLeft.x + Math.sin(t1Rad) * geom.tLeftUp.x,
    y: Math.cos(t1Rad) * nInLeft.y + Math.sin(t1Rad) * geom.tLeftUp.y,
  });

  const pStart: Vec2 = { x: geom.entry.x - dirIn.x * 4.2, y: geom.entry.y - dirIn.y * 4.2 };
  const refr1 = refractVec(dirIn, geom.nLeft, 1.0, n);
  const ana = computePrismRayAnalytical(incidentAngleDeg.value, apexAngleDeg.value, n);

  const hitRight = intersectRaySegment(geom.entry, refr1.dir, geom.top, geom.right);
  const hitBase = intersectRaySegment(geom.entry, refr1.dir, geom.left, geom.right);

  const points: Vec2[] = [pStart, geom.entry];
  let isTIR = ana.isTIR;
  let hitScreenY: number | null = null;

  if (hitRight && (!hitBase || hitRight.t <= hitBase.t)) {
    const p2 = hitRight.point;
    points.push(p2);
    const refr2 = refractVec(refr1.dir, geom.nRight, n, 1.0);
    isTIR = refr2.isTIR;
    if (!isTIR) {
      if (refr2.dir.x > 0.05) {
        const tScreen = (SCREEN_X - p2.x) / refr2.dir.x;
        if (tScreen > 0 && tScreen < 14) {
          const sy = p2.y + tScreen * refr2.dir.y;
          hitScreenY = sy;
          points.push({ x: SCREEN_X, y: sy });
        } else {
          points.push({ x: p2.x + refr2.dir.x * 6, y: p2.y + refr2.dir.y * 6 });
        }
      } else {
        points.push({ x: p2.x + refr2.dir.x * 6, y: p2.y + refr2.dir.y * 6 });
      }
    } else {
      // Trace one TIR bounce inside to the base
      const tirBounce = intersectRaySegment(p2, refr2.dir, geom.left, geom.right);
      if (tirBounce) {
        points.push(tirBounce.point);
        const exitBase = refractVec(refr2.dir, { x: 0, y: -1 }, n, 1.0);
        points.push({
          x: tirBounce.point.x + exitBase.dir.x * 3.2,
          y: tirBounce.point.y + exitBase.dir.y * 3.2,
        });
      } else {
        points.push({ x: p2.x + refr2.dir.x * 2.5, y: p2.y + refr2.dir.y * 2.5 });
      }
    }
  } else if (hitBase) {
    points.push(hitBase.point);
    isTIR = true;
    const baseOut = refractVec(refr1.dir, { x: 0, y: -1 }, n, 1.0);
    points.push({
      x: hitBase.point.x + baseOut.dir.x * 3.0,
      y: hitBase.point.y + baseOut.dir.y * 3.0,
    });
  } else {
    points.push({ x: geom.entry.x + refr1.dir.x * 3.5, y: geom.entry.y + refr1.dir.y * 3.5 });
  }

  return {
    nm: band.nm,
    hex: band.hex,
    label: isZh.value ? band.zh : band.en,
    n,
    points,
    deltaDeg: ana.deltaDeg,
    theta2Deg: ana.theta2Deg,
    theta2PrimeDeg: ana.theta2PrimeDeg,
    thetaExitDeg: ana.thetaExitDeg,
    isTIR,
    hitScreenY,
  };
}

function computeDropAngles(b: number, n: number, reflections: 1 | 2) {
  const sinI = Math.max(-0.999, Math.min(0.999, b));
  const i = Math.asin(sinI);
  const r = Math.asin(sinI / n);
  const viewingDeg =
    reflections === 1
      ? ((4 * r - 2 * i) * 180) / Math.PI
      : ((6 * r - 2 * i - Math.PI) * 180) / Math.PI;
  return {
    incidentDeg: (i * 180) / Math.PI,
    refractedDeg: (r * 180) / Math.PI,
    rainbowAngleDeg: viewingDeg,
  };
}

function traceDropBand(
  band: SpectralBand,
  b: number,
  reflections: 1 | 2,
): TracedDropRay {
  const n = cauchyN("water", band.nm, false);
  const ang = computeDropAngles(b, n, reflections);

  // Incoming horizontal sun ray from left (+X). Primary hits upper half (+b), secondary hits lower half (-b)
  const sign = reflections === 1 ? 1 : -1;
  const yHit = DROP_CENTER.y + sign * b * DROP_R;
  const xHit = DROP_CENTER.x - Math.sqrt(Math.max(0.001, 1 - b * b)) * DROP_R;
  const p1: Vec2 = { x: xHit, y: yHit };
  const pStart: Vec2 = { x: DROP_CENTER.x - DROP_R - 3.0, y: yHit };
  const d0: Vec2 = { x: 1, y: 0 };

  const points: Vec2[] = [pStart, p1];
  const n1 = vecNormalize({ x: p1.x - DROP_CENTER.x, y: p1.y - DROP_CENTER.y });
  let curDir = refractVec(d0, n1, 1.0, n).dir;
  let curP = p1;

  for (let k = 0; k < reflections; k++) {
    const hit = intersectRayCircle(curP, curDir, DROP_CENTER, DROP_R);
    if (!hit) break;
    curP = hit.point;
    points.push(curP);
    const nIn = vecNormalize({ x: DROP_CENTER.x - curP.x, y: DROP_CENTER.y - curP.y });
    curDir = reflectVec(curDir, nIn);
  }

  const exitHit = intersectRayCircle(curP, curDir, DROP_CENTER, DROP_R);
  if (exitHit) {
    points.push(exitHit.point);
    const nExit = vecNormalize({
      x: exitHit.point.x - DROP_CENTER.x,
      y: exitHit.point.y - DROP_CENTER.y,
    });
    const outDir = refractVec(curDir, nExit, n, 1.0).dir;
    points.push({
      x: exitHit.point.x + outDir.x * 4.8,
      y: exitHit.point.y + outDir.y * 4.8,
    });
  }

  return {
    nm: band.nm,
    hex: band.hex,
    label: isZh.value ? band.zh : band.en,
    n,
    points,
    rainbowAngleDeg: ang.rainbowAngleDeg,
    incidentDeg: ang.incidentDeg,
    refractedDeg: ang.refractedDeg,
  };
}

// --- Computed Summaries & Extremum Angles ---
const prismMinDevInfo = computed(() => {
  const n = nGreen.value;
  const halfA = ((apexAngleDeg.value * Math.PI) / 180) / 2;
  const sinT1 = n * Math.sin(halfA);
  if (sinT1 >= 1) {
    return { valid: false, theta1MinDeg: 0, deltaMinDeg: 0 };
  }
  const t1MinDeg = (Math.asin(sinT1) * 180) / Math.PI;
  const deltaMinDeg = 2 * t1MinDeg - apexAngleDeg.value;
  return { valid: true, theta1MinDeg: t1MinDeg, deltaMinDeg };
});

const prismTracedRays = computed(() => activeBands.value.map(tracePrismBand));
const dropReflections = computed<1 | 2>(() =>
  sceneMode.value === "rainbow-secondary" ? 2 : 1,
);
const dropTracedRays = computed(() =>
  activeBands.value.map((b) => traceDropBand(b, impactParam.value, dropReflections.value)),
);

const raindropIncidentDeg = computed(() => (Math.asin(impactParam.value) * 180) / Math.PI);

const descartesInfo = computed(() => {
  const ref = dropReflections.value;
  const calcPeak = (n: number) => {
    const bPeak =
      ref === 1
        ? Math.sqrt(Math.max(0, (4 - n * n) / 3))
        : Math.sqrt(Math.max(0, (9 - n * n) / 8));
    return { bPeak, ...computeDropAngles(bPeak, n, ref) };
  };
  const red = calcPeak(cauchyN("water", 656, false));
  const green = calcPeak(cauchyN("water", 532, false));
  const violet = calcPeak(cauchyN("water", 415, false));
  return {
    bGreen: green.bPeak,
    redDeg: red.rainbowAngleDeg,
    greenDeg: green.rainbowAngleDeg,
    violetDeg: violet.rainbowAngleDeg,
  };
});

const prismRefSummary = computed(() => {
  const r = computePrismRayAnalytical(incidentAngleDeg.value, apexAngleDeg.value, nRed.value);
  const g = computePrismRayAnalytical(incidentAngleDeg.value, apexAngleDeg.value, nGreen.value);
  const v = computePrismRayAnalytical(incidentAngleDeg.value, apexAngleDeg.value, nViolet.value);
  return {
    r,
    g,
    v,
    greenText: g.isTIR ? ui.value.tirShort : `${g.deltaDeg.toFixed(2)}°`,
    anyTIR: r.isTIR || g.isTIR || v.isTIR,
  };
});

const prismSpreadText = computed(() => {
  const { r, v } = prismRefSummary.value;
  if (r.isTIR || v.isTIR) return ui.value.tirShort;
  return `${Math.abs(v.deltaDeg - r.deltaDeg).toFixed(2)}°`;
});

const raindropSummary = computed(() => ({
  redDeg: computeDropAngles(impactParam.value, nRed.value, dropReflections.value).rainbowAngleDeg,
  greenDeg: computeDropAngles(impactParam.value, nGreen.value, dropReflections.value).rainbowAngleDeg,
  violetDeg: computeDropAngles(impactParam.value, nViolet.value, dropReflections.value).rainbowAngleDeg,
}));

const activeSpectrumRows = computed(() =>
  SPECTRAL_BANDS.map((band) => {
    const label = isZh.value ? band.zh : band.en;
    if (sceneMode.value === "prism") {
      const n = cauchyN(prismMaterial.value, band.nm, exaggerateDispersion.value);
      const res = computePrismRayAnalytical(incidentAngleDeg.value, apexAngleDeg.value, n);
      return { nm: band.nm, hex: band.hex, label, n, angleDeg: res.deltaDeg, tir: res.isTIR };
    }
    const n = cauchyN("water", band.nm, false);
    const res = computeDropAngles(impactParam.value, n, dropReflections.value);
    return { nm: band.nm, hex: band.hex, label, n, angleDeg: res.rainbowAngleDeg, tir: false };
  }),
);

const statusBadge = computed(() => {
  if (sceneMode.value === "prism") {
    if (prismRefSummary.value.anyTIR) {
      return {
        text: ui.value.badgeTIR,
        icon: "lucide:alert-triangle",
        cls: "bg-rose-950/85 text-rose-200 border-rose-400/50",
      };
    }
    if (
      prismMinDevInfo.value.valid &&
      Math.abs(incidentAngleDeg.value - prismMinDevInfo.value.theta1MinDeg) < 2.2
    ) {
      return {
        text: ui.value.badgeMinDev,
        icon: "lucide:target",
        cls: "bg-emerald-950/85 text-emerald-200 border-emerald-400/50",
      };
    }
    return {
      text: ui.value.badgePrismNormal,
      icon: "lucide:sparkles",
      cls: "bg-slate-900/80 text-sky-200 border-sky-400/35",
    };
  }
  if (Math.abs(impactParam.value - descartesInfo.value.bGreen) < 0.03) {
    return {
      text:
        sceneMode.value === "rainbow-primary"
          ? ui.value.badgePrimaryPeak
          : ui.value.badgeSecondaryPeak,
      icon: "lucide:rainbow",
      cls: "bg-amber-950/85 text-amber-200 border-amber-400/50",
    };
  }
  return {
    text: ui.value.badgeDropNormal,
    icon: "lucide:droplets",
    cls: "bg-slate-900/80 text-sky-200 border-sky-400/35",
  };
});

const chartSubtitle = computed(() => {
  if (selectedChartMode.value === "cauchy") return ui.value.chartSubCauchy;
  return sceneMode.value === "prism"
    ? ui.value.chartSubDeviation
    : ui.value.chartSubRainbow;
});

function setSceneMode(mode: SceneMode) {
  sceneMode.value = mode;
  if (mode === "rainbow-primary") {
    impactParam.value = Number(descartesInfo.value.bGreen.toFixed(3));
  } else if (mode === "rainbow-secondary") {
    impactParam.value = Number(descartesInfo.value.bGreen.toFixed(3));
  }
  rebuildSceneContent();
  updateChart();
}

function jumpToMinDeviation() {
  if (!prismMinDevInfo.value.valid) return;
  incidentAngleDeg.value = Number(prismMinDevInfo.value.theta1MinDeg.toFixed(1));
}

function jumpToDescartesAngle() {
  impactParam.value = Number(descartesInfo.value.bGreen.toFixed(3));
}

// --- Data Logging & CSV Export ---
function captureLogEntry(): LogEntry {
  if (sceneMode.value === "prism") {
    const { r, g, v } = prismRefSummary.value;
    return {
      timeS: Number(simTimeS.toFixed(2)),
      sceneMode: sceneMode.value,
      material: prismMaterial.value,
      apexDeg: apexAngleDeg.value,
      incidentDeg: incidentAngleDeg.value,
      impactParam: 0,
      nRed: nRed.value,
      nGreen: nGreen.value,
      nViolet: nViolet.value,
      angleRedDeg: r.isTIR ? -1 : r.deltaDeg,
      angleGreenDeg: g.isTIR ? -1 : g.deltaDeg,
      angleVioletDeg: v.isTIR ? -1 : v.deltaDeg,
      spreadDeg: r.isTIR || v.isTIR ? 0 : Math.abs(v.deltaDeg - r.deltaDeg),
    };
  }
  const rs = raindropSummary.value;
  return {
    timeS: Number(simTimeS.toFixed(2)),
    sceneMode: sceneMode.value,
    material: "water",
    apexDeg: 0,
    incidentDeg: raindropIncidentDeg.value,
    impactParam: impactParam.value,
    nRed: nRed.value,
    nGreen: nGreen.value,
    nViolet: nViolet.value,
    angleRedDeg: rs.redDeg,
    angleGreenDeg: rs.greenDeg,
    angleVioletDeg: rs.violetDeg,
    spreadDeg: Math.abs(rs.violetDeg - rs.redDeg),
  };
}

function logCurrentSnapshot() {
  simLogs.value.push(captureLogEntry());
  if (simLogs.value.length > 500) simLogs.value.shift();
}

function clearLogs() {
  simLogs.value = [];
}

function downloadCSV(filename: string, csv: string) {
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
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
  const rows = simLogs.value.length ? simLogs.value : [captureLogEntry()];
  const header =
    "time_s,scene_mode,material,apex_A_deg,incident_theta1_deg,impact_b_over_R,n_red_656,n_green_532,n_violet_415,angle_red_deg,angle_green_deg,angle_violet_deg,spread_deg";
  const lines = rows.map((r) =>
    [
      r.timeS.toFixed(2),
      r.sceneMode,
      r.material,
      r.apexDeg.toFixed(1),
      r.incidentDeg.toFixed(2),
      r.impactParam.toFixed(3),
      r.nRed.toFixed(4),
      r.nGreen.toFixed(4),
      r.nViolet.toFixed(4),
      r.angleRedDeg.toFixed(3),
      r.angleGreenDeg.toFixed(3),
      r.angleVioletDeg.toFixed(3),
      r.spreadDeg.toFixed(3),
    ].join(","),
  );
  downloadCSV("prism-rainbow-log.csv", [header, ...lines].join("\n"));
}

function exportChartToCSV() {
  if (selectedChartMode.value === "cauchy") {
    const header = "wavelength_nm,n_crown,n_flint,n_diamond,n_water";
    const lines: string[] = [];
    for (let nm = 380; nm <= 750; nm += 10) {
      lines.push(
        [
          nm,
          cauchyN("crown", nm).toFixed(5),
          cauchyN("flint", nm).toFixed(5),
          cauchyN("diamond", nm).toFixed(5),
          cauchyN("water", nm).toFixed(5),
        ].join(","),
      );
    }
    downloadCSV("cauchy-dispersion-curves.csv", [header, ...lines].join("\n"));
    return;
  }

  if (sceneMode.value === "prism") {
    const header = "theta1_deg,delta_red_deg,delta_green_deg,delta_violet_deg";
    const lines: string[] = [];
    for (let t1 = 15; t1 <= 85; t1 += 1) {
      const r = computePrismRayAnalytical(t1, apexAngleDeg.value, nRed.value);
      const g = computePrismRayAnalytical(t1, apexAngleDeg.value, nGreen.value);
      const v = computePrismRayAnalytical(t1, apexAngleDeg.value, nViolet.value);
      lines.push(
        [
          t1,
          r.isTIR ? "" : r.deltaDeg.toFixed(3),
          g.isTIR ? "" : g.deltaDeg.toFixed(3),
          v.isTIR ? "" : v.deltaDeg.toFixed(3),
        ].join(","),
      );
    }
    downloadCSV("prism-deviation-curve.csv", [header, ...lines].join("\n"));
  } else {
    const header = "impact_b_over_R,alpha_red_deg,alpha_green_deg,alpha_violet_deg";
    const lines: string[] = [];
    for (let i = 2; i <= 98; i++) {
      const b = i / 100;
      lines.push(
        [
          b.toFixed(2),
          computeDropAngles(b, nRed.value, dropReflections.value).rainbowAngleDeg.toFixed(3),
          computeDropAngles(b, nGreen.value, dropReflections.value).rainbowAngleDeg.toFixed(3),
          computeDropAngles(b, nViolet.value, dropReflections.value).rainbowAngleDeg.toFixed(3),
        ].join(","),
      );
    }
    downloadCSV(`rainbow-angle-${dropReflections.value}x.csv`, [header, ...lines].join("\n"));
  }
}

// --- Chart.js Setup ---
const chartCanvas = ref<HTMLCanvasElement | null>(null);
let chartInstance: Chart | null = null;

function initChart() {
  if (!chartCanvas.value) return;
  chartInstance?.destroy();
  chartInstance = new Chart(chartCanvas.value, {
    type: "line",
    data: { datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "nearest", intersect: false },
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 10, font: { size: 10 }, padding: 6 },
        },
      },
      scales: {
        x: {
          type: "linear",
          title: { display: true, text: "", font: { size: 10 } },
          ticks: { font: { size: 9 } },
          grid: { color: "rgba(148, 163, 184, 0.16)" },
        },
        y: {
          title: { display: true, text: "", font: { size: 10 } },
          ticks: { font: { size: 9 } },
          grid: { color: "rgba(148, 163, 184, 0.16)" },
        },
      },
    },
  });
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;
  const isDark =
    typeof document !== "undefined" &&
    document.documentElement.getAttribute("data-theme") !== "light";
  const labelColor = isDark ? "#cbd5e1" : "#334155";
  const xScale = chartInstance.options.scales?.x as Record<string, unknown>;
  const yScale = chartInstance.options.scales?.y as Record<string, unknown>;
  if (chartInstance.options.plugins?.legend?.labels) {
    chartInstance.options.plugins.legend.labels.color = labelColor;
  }

  if (selectedChartMode.value === "cauchy") {
    const mats: Array<{ id: PrismMaterialId | "water"; label: string; color: string }> = [
      { id: "crown", label: ui.value.matLabelCrown, color: "#38bdf8" },
      { id: "flint", label: ui.value.matLabelFlint, color: "#a78bfa" },
      { id: "diamond", label: ui.value.matLabelDiamond, color: "#f59e0b" },
      { id: "water", label: ui.value.matLabelWater, color: "#34d399" },
    ];
    const activeMat = sceneMode.value === "prism" ? prismMaterial.value : "water";

    chartInstance.data = {
      datasets: mats.map((m) => {
        const pts: Array<{ x: number; y: number }> = [];
        for (let nm = 380; nm <= 750; nm += 10) {
          pts.push({ x: nm, y: cauchyN(m.id, nm, false) });
        }
        const isCurrent = m.id === activeMat;
        return {
          label: m.label,
          data: pts,
          borderColor: m.color,
          borderWidth: isCurrent ? 3 : 1.3,
          borderDash: isCurrent ? [] : [4, 3],
          pointRadius: 0,
          fill: false,
        };
      }),
    };
    xScale.min = 380;
    xScale.max = 750;
    (xScale.title as Record<string, unknown>).text = ui.value.chartAxisLambda;
    (xScale.title as Record<string, unknown>).color = labelColor;
    (xScale.ticks as Record<string, unknown>).color = labelColor;
    yScale.min = 1.28;
    yScale.max = 2.52;
    (yScale.title as Record<string, unknown>).text = ui.value.chartAxisN;
    (yScale.title as Record<string, unknown>).color = labelColor;
    (yScale.ticks as Record<string, unknown>).color = labelColor;
    chartInstance.update();
    return;
  }

  if (sceneMode.value === "prism") {
    const rPts: Array<{ x: number; y: number }> = [];
    const gPts: Array<{ x: number; y: number }> = [];
    const vPts: Array<{ x: number; y: number }> = [];
    for (let t1 = 15; t1 <= 85; t1 += 1) {
      const r = computePrismRayAnalytical(t1, apexAngleDeg.value, nRed.value);
      const g = computePrismRayAnalytical(t1, apexAngleDeg.value, nGreen.value);
      const v = computePrismRayAnalytical(t1, apexAngleDeg.value, nViolet.value);
      if (!r.isTIR) rPts.push({ x: t1, y: r.deltaDeg });
      if (!g.isTIR) gPts.push({ x: t1, y: g.deltaDeg });
      if (!v.isTIR) vPts.push({ x: t1, y: v.deltaDeg });
    }

    const datasets: Chart["data"]["datasets"] = [
      { label: "656 nm", data: rPts, borderColor: "#ef4444", borderWidth: 1.8, pointRadius: 0, fill: false },
      { label: "532 nm", data: gPts, borderColor: "#22c55e", borderWidth: 1.8, pointRadius: 0, fill: false },
      { label: "415 nm", data: vPts, borderColor: "#8b5cf6", borderWidth: 1.8, pointRadius: 0, fill: false },
    ];

    if (prismMinDevInfo.value.valid) {
      datasets.push({
        label: "δmin",
        data: [{ x: prismMinDevInfo.value.theta1MinDeg, y: prismMinDevInfo.value.deltaMinDeg }],
        backgroundColor: "#10b981",
        borderColor: "#ffffff",
        pointRadius: 5,
        showLine: false,
      });
    }

    if (!prismRefSummary.value.g.isTIR) {
      datasets.push({
        label: ui.value.chartCurrent,
        data: [{ x: incidentAngleDeg.value, y: prismRefSummary.value.g.deltaDeg }],
        backgroundColor: "#f59e0b",
        borderColor: "#ffffff",
        pointRadius: 5,
        showLine: false,
      });
    }

    chartInstance.data = { datasets };
    xScale.min = 15;
    xScale.max = 85;
    (xScale.title as Record<string, unknown>).text = ui.value.chartAxisTheta1;
    (xScale.title as Record<string, unknown>).color = labelColor;
    (xScale.ticks as Record<string, unknown>).color = labelColor;
    yScale.min = undefined;
    yScale.max = undefined;
    (yScale.title as Record<string, unknown>).text = ui.value.chartAxisDelta;
    (yScale.title as Record<string, unknown>).color = labelColor;
    (yScale.ticks as Record<string, unknown>).color = labelColor;
    chartInstance.update();
    return;
  }

  // Raindrop Descartes Angle Curve
  const rPts: Array<{ x: number; y: number }> = [];
  const gPts: Array<{ x: number; y: number }> = [];
  const vPts: Array<{ x: number; y: number }> = [];
  const ref = dropReflections.value;
  for (let i = 2; i <= 98; i++) {
    const b = i / 100;
    rPts.push({ x: b, y: computeDropAngles(b, nRed.value, ref).rainbowAngleDeg });
    gPts.push({ x: b, y: computeDropAngles(b, nGreen.value, ref).rainbowAngleDeg });
    vPts.push({ x: b, y: computeDropAngles(b, nViolet.value, ref).rainbowAngleDeg });
  }

  chartInstance.data = {
    datasets: [
      { label: "656 nm", data: rPts, borderColor: "#ef4444", borderWidth: 1.8, pointRadius: 0, fill: false },
      { label: "532 nm", data: gPts, borderColor: "#22c55e", borderWidth: 1.8, pointRadius: 0, fill: false },
      { label: "415 nm", data: vPts, borderColor: "#8b5cf6", borderWidth: 1.8, pointRadius: 0, fill: false },
      {
        label: ui.value.chartCurrent,
        data: [{ x: impactParam.value, y: raindropSummary.value.greenDeg }],
        backgroundColor: "#f59e0b",
        borderColor: "#ffffff",
        pointRadius: 5,
        showLine: false,
      },
    ],
  };
  xScale.min = 0;
  xScale.max = 1;
  (xScale.title as Record<string, unknown>).text = ui.value.chartAxisImpact;
  (xScale.title as Record<string, unknown>).color = labelColor;
  (xScale.ticks as Record<string, unknown>).color = labelColor;
  yScale.min = ref === 1 ? 0 : 40;
  yScale.max = ref === 1 ? 48 : 95;
  (yScale.title as Record<string, unknown>).text = ui.value.chartAxisAlpha;
  (yScale.title as Record<string, unknown>).color = labelColor;
  (yScale.ticks as Record<string, unknown>).color = labelColor;
  chartInstance.update();
}

// --- Three.js Scene ---
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);

let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let animFrameId: number | null = null;
let lastFrameTime = 0;

let contentGroup: THREE.Group | null = null;
let sourceHitMesh: THREE.Mesh | null = null;
let pulseBeads: Array<{
  mesh: THREE.Mesh;
  points: Vec2[];
  cumLen: number[];
  totalLen: number;
  offset: number;
}> = [];

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

function disposeObject(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Line || child instanceof THREE.Sprite) {
      if ("geometry" in child) child.geometry?.dispose();
      const mat = child.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => {
          if ("map" in m && m.map) (m.map as THREE.Texture).dispose();
          m.dispose();
        });
      } else if (mat) {
        if ("map" in mat && mat.map) (mat.map as THREE.Texture).dispose();
        mat.dispose();
      }
    }
  });
}

function addBeamSegment(group: THREE.Group, pA: Vec2, pB: Vec2, radius: number, colorHex: string, opacity = 0.92) {
  const dx = pB.x - pA.x;
  const dy = pB.y - pA.y;
  const len = Math.hypot(dx, dy);
  if (len < 0.01) return;
  const geo = new THREE.CylinderGeometry(radius, radius, len, 10);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: opacity < 1,
    opacity,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set((pA.x + pB.x) / 2, (pA.y + pB.y) / 2, 0);
  mesh.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
  group.add(mesh);
}

function addDashedLine(group: THREE.Group, pA: Vec2, pB: Vec2, color: string, opacity = 0.65) {
  const geo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(pA.x, pA.y, 0.03),
    new THREE.Vector3(pB.x, pB.y, 0.03),
  ]);
  const mat = new THREE.LineDashedMaterial({
    color,
    dashSize: 0.16,
    gapSize: 0.12,
    transparent: true,
    opacity,
  });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  group.add(line);
}

function addPulseTracker(group: THREE.Group, points: Vec2[], colorHex: string, count = 2) {
  const cumLen = [0];
  let totalLen = 0;
  for (let i = 1; i < points.length; i++) {
    totalLen += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    cumLen.push(totalLen);
  }
  if (totalLen < 0.2) return;
  for (let k = 0; k < count; k++) {
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(0.068, 10, 10),
      new THREE.MeshBasicMaterial({ color: colorHex }),
    );
    group.add(bead);
    pulseBeads.push({ mesh: bead, points, cumLen, totalLen, offset: k / count });
  }
}

function samplePolyline(points: Vec2[], cumLen: number[], dist: number): Vec2 {
  for (let i = 1; i < cumLen.length; i++) {
    if (dist <= cumLen[i]) {
      const seg = cumLen[i] - cumLen[i - 1] || 1;
      const t = (dist - cumLen[i - 1]) / seg;
      return {
        x: points[i - 1].x + (points[i].x - points[i - 1].x) * t,
        y: points[i - 1].y + (points[i].y - points[i - 1].y) * t,
      };
    }
  }
  return points[points.length - 1];
}

function makeSpriteText(text: string, color: string) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "rgba(15,23,42,0.86)";
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(8, 8, 240, 48, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = "bold 24px ui-monospace, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.5, 0.38, 1);
  return sprite;
}

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;
  scene = new THREE.Scene();
  scene.background = new THREE.Color("#07101f");
  scene.fog = new THREE.Fog("#07101f", 24, 52);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 4;
  controls.maxDistance = 26;

  // Lighting
  scene.add(new THREE.HemisphereLight("#dbeafe", "#0f172a", 0.95));
  const keyLight = new THREE.DirectionalLight("#f8fafc", 1.25);
  keyLight.position.set(4, 8, 9);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight("#38bdf8", 0.6);
  rimLight.position.set(-7, 5, -6);
  scene.add(rimLight);

  // Subtle Optics Bench Base
  const bench = new THREE.Mesh(
    new THREE.BoxGeometry(19, 0.3, 7.6),
    new THREE.MeshStandardMaterial({ color: "#111b2e", roughness: 0.72, metalness: 0.35 }),
  );
  bench.position.set(0.3, -0.15, 0);
  scene.add(bench);

  const grid = new THREE.GridHelper(18, 18, "#334155", "#1e293b");
  grid.position.set(0.3, 0.01, 0);
  scene.add(grid);

  contentGroup = new THREE.Group();
  scene.add(contentGroup);

  canvasRef.value.addEventListener("pointermove", handlePointerMove);
  canvasRef.value.addEventListener("pointerdown", handlePointerDown);
  window.addEventListener("pointerup", handlePointerUp);

  resetCameraView();
  rebuildSceneContent();
}

function rebuildSceneContent() {
  if (!contentGroup) return;
  while (contentGroup.children.length > 0) {
    const c = contentGroup.children.pop()!;
    disposeObject(c);
  }
  pulseBeads = [];
  sourceHitMesh = null;

  if (sceneMode.value === "prism") {
    buildPrismScene(contentGroup);
  } else {
    buildRaindropScene(contentGroup);
  }
}

function buildPrismScene(group: THREE.Group) {
  const geom = getPrismVertices();
  const matInfo = MATERIALS[prismMaterial.value];

  // Pedestal Base under Prism
  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.6, 0.24, 32),
    new THREE.MeshStandardMaterial({ color: "#334155", metalness: 0.72, roughness: 0.3 }),
  );
  ped.position.set(PRISM_CENTER.x, geom.left.y - 0.12, 0);
  group.add(ped);

  // Extruded Triangular Glass Prism
  const shape = new THREE.Shape();
  shape.moveTo(geom.left.x, geom.left.y);
  shape.lineTo(geom.right.x, geom.right.y);
  shape.lineTo(geom.top.x, geom.top.y);
  shape.closePath();

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: PRISM_DEPTH,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  extrudeGeo.translate(0, 0, -PRISM_DEPTH / 2);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: matInfo.tint,
    transparent: true,
    opacity: matInfo.opacity,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    side: THREE.DoubleSide,
  });
  group.add(new THREE.Mesh(extrudeGeo, glassMat));

  // Crisp glowing prism edges
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(extrudeGeo),
    new THREE.LineBasicMaterial({ color: matInfo.color, transparent: true, opacity: 0.78 }),
  );
  group.add(edges);

  // Trace all active spectral rays
  const rays = prismTracedRays.value;
  if (rays.length === 0) return;

  // Shared incident ray drawn white if white/dual mode
  const pStart = rays[0].points[0];
  const pEntry = rays[0].points[1];
  const incColor = lightMode.value === "mono" ? rays[0].hex : "#f8fafc";
  addBeamSegment(group, pStart, pEntry, 0.055, incColor, 0.96);
  addPulseTracker(group, [pStart, pEntry], incColor, 2);

  // Draggable Light Source Housing at pStart
  const incDir = vecNormalize({ x: pEntry.x - pStart.x, y: pEntry.y - pStart.y });
  const housing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.9, 18),
    new THREE.MeshStandardMaterial({ color: "#1f2937", metalness: 0.75, roughness: 0.3 }),
  );
  housing.position.set(pStart.x - incDir.x * 0.35, pStart.y - incDir.y * 0.35, 0);
  housing.rotation.z = Math.atan2(incDir.y, incDir.x) - Math.PI / 2;
  group.add(housing);

  sourceHitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 16, 16),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  sourceHitMesh.position.set(pStart.x, pStart.y, 0);
  group.add(sourceHitMesh);

  // Straight-through reference dashed ray to visualize deviation delta
  if (showAngles.value) {
    addDashedLine(
      group,
      pEntry,
      { x: pEntry.x + incDir.x * 6.5, y: pEntry.y + incDir.y * 6.5 },
      "#94a3b8",
      0.48,
    );
  }

  // First interface normal at entry point
  if (showNormals.value) {
    addDashedLine(
      group,
      { x: geom.entry.x - geom.nLeft.x * 1.4, y: geom.entry.y - geom.nLeft.y * 1.4 },
      { x: geom.entry.x + geom.nLeft.x * 1.4, y: geom.entry.y + geom.nLeft.y * 1.4 },
      "#38bdf8",
      0.85,
    );
    // Second interface normal at middle ray exit point
    const midRay = rays[Math.floor(rays.length / 2)];
    if (midRay.points.length >= 3) {
      const p2 = midRay.points[2];
      addDashedLine(
        group,
        { x: p2.x - geom.nRight.x * 1.35, y: p2.y - geom.nRight.y * 1.35 },
        { x: p2.x + geom.nRight.x * 1.35, y: p2.y + geom.nRight.y * 1.35 },
        "#38bdf8",
        0.85,
      );
    }
  }

  // Internal + outgoing colored rays
  for (const r of rays) {
    for (let i = 1; i < r.points.length - 1; i++) {
      const radius = i === 1 ? 0.032 : 0.038;
      addBeamSegment(group, r.points[i], r.points[i + 1], radius, r.hex, 0.92);
    }
    addPulseTracker(group, r.points.slice(1), r.hex, 1);
  }

  // Spectral Projection Screen
  if (showScreen.value) {
    const screenFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 4.9, 2.5),
      new THREE.MeshStandardMaterial({ color: "#0f172a", metalness: 0.45, roughness: 0.55 }),
    );
    screenFrame.position.set(SCREEN_X + 0.09, 2.45, 0);
    group.add(screenFrame);

    // Spectrum spots painted onto front face via canvas texture
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 512;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#080d18";
    ctx.fillRect(0, 0, 128, 512);

    const screenMinY = 0.0;
    const screenMaxY = 4.9;
    const yToPy = (y: number) => ((screenMaxY - y) / (screenMaxY - screenMinY)) * 512;

    if (lightMode.value === "white") {
      const validHits = rays.filter((r) => r.hitScreenY !== null);
      if (validHits.length >= 2) {
        const minY = Math.min(...validHits.map((r) => r.hitScreenY!));
        const maxY = Math.max(...validHits.map((r) => r.hitScreenY!));
        const pyTop = yToPy(maxY);
        const pyBot = yToPy(minY);
        const grad = ctx.createLinearGradient(0, pyTop, 0, pyBot);
        // Red highest (smallest deflection), violet lowest
        const sorted = [...validHits].sort((a, b) => b.hitScreenY! - a.hitScreenY!);
        sorted.forEach((s, idx) => {
          grad.addColorStop(idx / Math.max(1, sorted.length - 1), s.hex);
        });
        ctx.fillStyle = grad;
        ctx.fillRect(20, pyTop - 10, 88, Math.max(20, pyBot - pyTop + 20));
      }
    } else {
      for (const r of rays) {
        if (r.hitScreenY === null) continue;
        const py = yToPy(r.hitScreenY);
        const g = ctx.createRadialGradient(64, py, 2, 64, py, 26);
        g.addColorStop(0, r.hex);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(8, py - 28, 112, 56);
      }
    }

    const sTex = new THREE.CanvasTexture(c);
    sTex.colorSpace = THREE.SRGBColorSpace;
    const faceGeo = new THREE.PlaneGeometry(2.3, 4.7);
    faceGeo.rotateY(-Math.PI / 2);
    const faceMesh = new THREE.Mesh(
      faceGeo,
      new THREE.MeshBasicMaterial({ map: sTex }),
    );
    faceMesh.position.set(SCREEN_X - 0.01, 2.45, 0);
    group.add(faceMesh);
  }

  // Labels
  if (showAngles.value) {
    const aSprite = makeSpriteText(`A = ${apexAngleDeg.value.toFixed(0)}°`, "#38bdf8");
    aSprite.position.set(geom.top.x, geom.top.y + 0.42, 0);
    group.add(aSprite);

    const gRef = prismRefSummary.value.g;
    if (!gRef.isTIR) {
      const dSprite = makeSpriteText(`δ = ${gRef.deltaDeg.toFixed(1)}°`, "#fbbf24");
      dSprite.position.set(SCREEN_X - 1.5, 4.35, 0);
      group.add(dSprite);
    }
  }
}

function buildRaindropScene(group: THREE.Group) {
  const ref = dropReflections.value;

  // Translucent Spherical Water Drop
  const dropGeo = new THREE.SphereGeometry(DROP_R, 40, 32);
  const dropMat = new THREE.MeshPhysicalMaterial({
    color: "#7dd3fc",
    transparent: true,
    opacity: 0.28,
    roughness: 0.06,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    depthWrite: false,
  });
  const dropMesh = new THREE.Mesh(dropGeo, dropMat);
  dropMesh.position.set(DROP_CENTER.x, DROP_CENTER.y, 0);
  group.add(dropMesh);

  // Subtle equator ring outlining the exact 2D cross-section plane
  const ringPts: Vec2[] = [];
  for (let i = 0; i <= 96; i++) {
    const ang = (i / 96) * Math.PI * 2;
    ringPts.push({
      x: DROP_CENTER.x + Math.cos(ang) * DROP_R,
      y: DROP_CENTER.y + Math.sin(ang) * DROP_R,
    });
  }
  const ringGeo = new THREE.BufferGeometry().setFromPoints(
    ringPts.map((p) => new THREE.Vector3(p.x, p.y, 0)),
  );
  group.add(
    new THREE.Line(
      ringGeo,
      new THREE.LineBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.65 }),
    ),
  );

  // Antisolar horizontal reference axis
  addDashedLine(
    group,
    { x: DROP_CENTER.x - 5.2, y: DROP_CENTER.y },
    { x: DROP_CENTER.x + 5.2, y: DROP_CENTER.y },
    "#64748b",
    0.55,
  );

  // Faint Caustic Bundle of Parallel Sunlight Rays
  if (showCausticBundle.value) {
    const bandRef: SpectralBand = { nm: 656, hex: "#fb7185", en: "R", zh: "紅" };
    for (const bVal of [0.35, 0.55, 0.72, 0.86, 0.94]) {
      if (Math.abs(bVal - impactParam.value) < 0.03) continue;
      const tr = traceDropBand(bandRef, bVal, ref);
      const pts = tr.points.map((p) => new THREE.Vector3(p.x, p.y, -0.05));
      group.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({ color: "#cbd5e1", transparent: true, opacity: 0.2 }),
        ),
      );
    }
  }

  // Main traced spectral rays
  const rays = dropTracedRays.value;
  if (rays.length === 0) return;

  const pStart = rays[0].points[0];
  const pEntry = rays[0].points[1];
  const incColor = lightMode.value === "mono" ? rays[0].hex : "#f8fafc";
  addBeamSegment(group, pStart, pEntry, 0.055, incColor, 0.96);
  addPulseTracker(group, [pStart, pEntry], incColor, 2);

  // Draggable Sunlight Ray Handle
  const handle = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 16, 16),
    new THREE.MeshBasicMaterial({ color: "#fde047" }),
  );
  handle.position.set(pStart.x, pStart.y, 0);
  group.add(handle);

  sourceHitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 16, 16),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  sourceHitMesh.position.set(pStart.x, pStart.y, 0);
  group.add(sourceHitMesh);

  // Interface Normals from Drop Center to Hit Points
  if (showNormals.value) {
    const midRay = rays[Math.floor(rays.length / 2)];
    for (let i = 1; i < midRay.points.length - 1; i++) {
      const p = midRay.points[i];
      const n = vecNormalize({ x: p.x - DROP_CENTER.x, y: p.y - DROP_CENTER.y });
      addDashedLine(
        group,
        DROP_CENTER,
        { x: p.x + n.x * 0.75, y: p.y + n.y * 0.75 },
        "#38bdf8",
        0.72,
      );
    }
  }

  // Internal + Exit Dispersed Rays
  for (const r of rays) {
    for (let i = 1; i < r.points.length - 1; i++) {
      addBeamSegment(group, r.points[i], r.points[i + 1], 0.036, r.hex, 0.92);
    }
    addPulseTracker(group, r.points.slice(1), r.hex, 1);
  }

  if (showAngles.value) {
    const peakLabel =
      ref === 1
        ? `α ≈ ${raindropSummary.value.greenDeg.toFixed(1)}° (1×)`
        : `α ≈ ${raindropSummary.value.greenDeg.toFixed(1)}° (2×)`;
    const sprite = makeSpriteText(peakLabel, ref === 1 ? "#fbbf24" : "#c084fc");
    sprite.position.set(DROP_CENTER.x, DROP_CENTER.y + DROP_R + 0.65, 0);
    group.add(sprite);
  }
}

// --- Direct Pointer Dragging ---
function updatePointerNDC(e: PointerEvent) {
  if (!canvasRef.value) return;
  const rect = canvasRef.value.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function handlePointerMove(e: PointerEvent) {
  updatePointerNDC(e);
  if (!camera) return;

  if (isDraggingSource.value) {
    raycaster.setFromCamera(pointerNDC, camera);
    const pt = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(dragPlane, pt)) {
      if (sceneMode.value === "prism") {
        const geom = getPrismVertices();
        const v = vecNormalize({ x: geom.entry.x - pt.x, y: geom.entry.y - pt.y });
        const nIn = { x: -geom.nLeft.x, y: -geom.nLeft.y };
        const cross = nIn.x * v.y - nIn.y * v.x;
        const dot = Math.max(-1, Math.min(1, nIn.x * v.x + nIn.y * v.y));
        const angDeg = (Math.atan2(cross, dot) * 180) / Math.PI;
        incidentAngleDeg.value = Number(Math.max(15, Math.min(84, angDeg)).toFixed(1));
      } else {
        const sign = dropReflections.value === 1 ? 1 : -1;
        const bNext = ((pt.y - DROP_CENTER.y) * sign) / DROP_R;
        impactParam.value = Number(Math.max(0.08, Math.min(0.98, bNext)).toFixed(3));
      }
    }
    return;
  }

  if (sourceHitMesh) {
    raycaster.setFromCamera(pointerNDC, camera);
    isHoveringSource.value = raycaster.intersectObject(sourceHitMesh).length > 0;
  } else {
    isHoveringSource.value = false;
  }
}

function handlePointerDown(e: PointerEvent) {
  if (e.button !== 0 || !camera || !sourceHitMesh) return;
  updatePointerNDC(e);
  raycaster.setFromCamera(pointerNDC, camera);
  if (raycaster.intersectObject(sourceHitMesh).length > 0) {
    isDraggingSource.value = true;
    if (controls) controls.enabled = false;
  }
}

function handlePointerUp() {
  if (isDraggingSource.value) {
    isDraggingSource.value = false;
    if (controls) controls.enabled = true;
  }
}

// --- Camera Controls ---
function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.1, 1.2 / Math.max(0.45, aspect)) : 1;
  if (sceneMode.value === "prism") {
    camera.position.set(0.5, 2.8, 12.2 * aspectScale);
    controls.target.set(0.7, 2.25, 0);
  } else {
    camera.position.set(-0.4, 2.8, 10.6 * aspectScale);
    controls.target.set(-0.4, 2.45, 0);
  }
  controls.update();
}

function resetSimulation() {
  sceneMode.value = "prism";
  prismMaterial.value = "flint";
  lightMode.value = "white";
  monoLambdaNm.value = 532;
  incidentAngleDeg.value = 52;
  apexAngleDeg.value = 60;
  exaggerateDispersion.value = true;
  impactParam.value = 0.86;
  showCausticBundle.value = true;
  showNormals.value = true;
  showAngles.value = true;
  showScreen.value = true;
  isPaused.value = false;
  simTimeS = 0;
  clearLogs();
  rebuildSceneContent();
  updateChart();
  resetCameraView();
}

function stepSimulation(dt: number) {
  if (!isPaused.value) {
    simTimeS += dt;
  }
  const speed = 2.6;
  for (const b of pulseBeads) {
    const dist = ((b.offset * b.totalLen + simTimeS * speed) % b.totalLen + b.totalLen) % b.totalLen;
    const p = samplePolyline(b.points, b.cumLen, dist);
    b.mesh.position.set(p.x, p.y, 0.02);
  }
}

function animate(now: number) {
  animFrameId = requestAnimationFrame(animate);
  const dt = lastFrameTime ? Math.min(0.05, (now - lastFrameTime) / 1000) : 1 / 60;
  lastFrameTime = now;
  stepSimulation(dt);
  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// --- Sidebar Resizer & Resize ---
function clampSidebarWidth(nextWidth: number): number {
  const dynamicMax = Math.max(
    MIN_SIDEBAR_WIDTH,
    Math.min(MAX_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH),
  );
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(dynamicMax, nextWidth));
}

function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  window.addEventListener("mousemove", onResize);
  window.addEventListener("mouseup", stopResize);
  document.body.style.userSelect = "none";
  document.body.style.cursor = "col-resize";
}

function onResize(e: MouseEvent) {
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleWindowResize();
}

function stopResize() {
  window.removeEventListener("mousemove", onResize);
  window.removeEventListener("mouseup", stopResize);
  document.body.style.userSelect = "";
  document.body.style.cursor = "";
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
  if (
    chartInstance &&
    (window.innerWidth >= DESKTOP_BREAKPOINT || activeMobileTab.value === "chart")
  ) {
    chartInstance.resize();
  }
}

// --- Watchers ---
watch(
  [
    sceneMode,
    prismMaterial,
    lightMode,
    monoLambdaNm,
    incidentAngleDeg,
    apexAngleDeg,
    exaggerateDispersion,
    impactParam,
    showCausticBundle,
    showNormals,
    showAngles,
    showScreen,
  ],
  () => {
    rebuildSceneContent();
    updateChart();
  },
);

watch(selectedChartMode, () => {
  updateChart();
});

watch(locale, () => {
  updateChart();
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    chartInstance?.resize();
    updateChart();
  }
});

onMounted(async () => {
  isClient.value = true;
  await nextTick();
  initThree();
  initChart();
  logCurrentSnapshot();
  window.addEventListener("resize", handleWindowResize);
  lastFrameTime = performance.now();
  animFrameId = requestAnimationFrame(animate);
});

onBeforeUnmount(() => {
  if (animFrameId !== null) {
    cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }
  stopResize();
  window.removeEventListener("resize", handleWindowResize);
  window.removeEventListener("pointerup", handlePointerUp);
  if (canvasRef.value) {
    canvasRef.value.removeEventListener("pointermove", handlePointerMove);
    canvasRef.value.removeEventListener("pointerdown", handlePointerDown);
  }
  chartInstance?.destroy();
  chartInstance = null;
  controls?.dispose();
  controls = null;
  if (scene) {
    disposeObject(scene);
    scene = null;
  }
  renderer?.dispose();
  renderer = null;
});
</script>

<style scoped>
input[type="range"]::-webkit-slider-thumb {
  transition: transform 0.1s ease;
}
input[type="range"]:active::-webkit-slider-thumb {
  transform: scale(1.15);
}
</style>
