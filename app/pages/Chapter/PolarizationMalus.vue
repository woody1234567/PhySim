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
          isDraggingPolarizer
            ? 'cursor-grabbing'
            : isHoveringPolarizer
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
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[238px]"
        >
          <div
            class="font-bold tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm"
            :style="{ color: activeBeamHex }"
          >
            <Icon
              name="lucide:sliders-vertical"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ activeModeTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-slate-200">
            <span>I<sub>out</sub> / I<sub>0</sub></span>
            <span class="font-bold" :style="{ color: stageOutColor }">
              {{ (stageMetrics.finalI * 100).toFixed(2) }}%
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-sky-300">
            <span>E<sub>out</sub> / E<sub>0</sub></span>
            <span>{{ stageMetrics.finalE.toFixed(3) }}</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-amber-300">
              <span>{{ ui.hudAngles }}</span>
              <span>{{ activeAnglesSummary }}</span>
            </div>
            <div
              v-if="polarizerCount === 3"
              class="flex justify-between gap-4 text-emerald-300"
            >
              <span>{{ ui.hudNoMiddle }}</span>
              <span>{{ (stageMetrics.noMiddleI * 100).toFixed(2) }}%</span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>{{ ui.hudSource }}</span>
              <span>
                {{
                  incidentType === "unpolarized"
                    ? ui.unpolarizedShort
                    : `${ui.polarizedShort} ${incidentAngle.toFixed(0)}°`
                }}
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
              showProjection
                ? 'bg-emerald-500/85 text-slate-950 border-emerald-300'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleProjection"
            @click="showProjection = !showProjection"
          >
            <Icon name="lucide:move-diagonal-2" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden md:inline">{{ ui.projectionShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur bg-slate-900/75 text-slate-100 border border-white/15 hover:bg-slate-800"
            :title="ui.resetCamera"
            @click="resetCameraView"
          >
            <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur bg-slate-900/75 text-slate-100 border border-white/15 hover:bg-slate-800"
            :title="ui.helpBtn"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:help-circle" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.helpBtn }}</span>
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar (Paradox callout + Legend) -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <!-- Drag hint badge -->
        <div
          class="hidden sm:flex items-center gap-1.5 rounded-full bg-slate-900/70 border border-white/10 px-3 py-1 text-[11px] text-slate-300 backdrop-blur-sm"
        >
          <Icon name="lucide:hand" class="h-3.5 w-3.5 text-sky-400" />
          <span>{{ ui.dragHint }}</span>
        </div>

        <!-- Paradox active highlight pill -->
        <div
          v-if="isParadoxActive"
          class="self-start sm:mx-auto rounded-full bg-emerald-500/20 border border-emerald-400/60 px-3 py-1 text-[11px] sm:text-xs font-medium text-emerald-200 backdrop-blur-sm flex items-center gap-1.5 shadow-lg"
        >
          <Icon name="lucide:sparkles" class="h-3.5 w-3.5 text-emerald-300 shrink-0" />
          <span>{{ paradoxBadgeText }}</span>
        </div>

        <!-- Compact Legend -->
        <div
          class="self-start sm:self-end sm:ml-auto rounded-lg bg-slate-900/75 border border-white/10 px-2.5 py-1.5 text-[10px] sm:text-[11px] text-slate-200 backdrop-blur-sm flex flex-wrap items-center gap-x-3 gap-y-1"
        >
          <span class="flex items-center gap-1">
            <span
              class="inline-block w-2.5 h-0.5 rounded-full"
              :style="{ background: activeBeamHex }"
            ></span>
            {{ ui.legendEField }}
          </span>
          <span v-if="showBField" class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-0.5 rounded-full bg-violet-400"></span>
            {{ ui.legendBField }}
          </span>
          <span v-if="showProjection" class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-0.5 rounded-full bg-rose-400"></span>
            {{ ui.legendBlocked }}
          </span>
        </div>
      </div>

      <!-- Help Modal -->
      <div
        v-if="showHelpModal"
        class="modal modal-open fixed inset-0 z-50"
        @click.self="showHelpModal = false"
      >
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6 bg-base-100 text-base-content shadow-2xl">
          <div class="flex items-center justify-between border-b border-base-300 pb-3 mb-3">
            <h3 class="font-bold text-base sm:text-lg flex items-center gap-2">
              <Icon name="lucide:sliders-vertical" class="h-5 w-5 text-primary" />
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

          <div class="overflow-y-auto max-h-[68dvh] pr-2 space-y-4 text-sm leading-relaxed">
            <p class="text-base-content/85">{{ ui.helpIntro }}</p>

            <div class="rounded-lg bg-base-200/80 border border-base-300 p-3 space-y-2">
              <h4 class="font-semibold text-primary flex items-center gap-1.5">
                <Icon name="lucide:sigma" class="h-4 w-4" />
                {{ ui.helpFormulaHeading }}
              </h4>
              <div class="overflow-x-auto py-1">
                <MathLatex :inline="false" formula="I = I_0 \cos^2 \theta" />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpMalusDesc }}</p>
              <div class="overflow-x-auto py-1">
                <MathLatex
                  :inline="false"
                  formula="I_{\text{3-polarizer}} = \frac{I_0}{2} \cos^2(\theta_2 - \theta_1) \cos^2(\theta_3 - \theta_2)"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpParadoxDesc }}</p>
            </div>

            <div class="rounded-lg bg-base-200/60 border border-base-300 p-3 space-y-1.5">
              <h4 class="font-semibold text-secondary flex items-center gap-1.5">
                <Icon name="lucide:info" class="h-4 w-4" />
                {{ ui.helpAnalogyHeading }}
              </h4>
              <p class="text-xs text-base-content/80">{{ ui.helpAnalogyDesc }}</p>
            </div>

            <div class="space-y-1.5">
              <h4 class="font-semibold text-accent flex items-center gap-1.5">
                <Icon name="lucide:mouse-pointer-click" class="h-4 w-4" />
                {{ ui.helpControlsHeading }}
              </h4>
              <ul class="list-disc pl-5 text-xs space-y-1 text-base-content/80">
                <li v-for="(item, idx) in ui.helpControls" :key="idx">{{ item }}</li>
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
      </div>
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
      <div class="hidden lg:flex items-center justify-between px-3 py-2.5 bg-base-100 border-b border-base-300">
        <div class="flex items-center gap-2 min-w-0">
          <Icon name="lucide:sliders-vertical" class="h-4 w-4 text-primary shrink-0" />
          <h1 class="text-sm font-bold truncate">{{ ui.title }}</h1>
        </div>
        <span class="badge badge-xs badge-primary badge-outline shrink-0">
          {{ polarizerCount }}P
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
        <!-- PANEL 1: Control Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'control' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1 text-xs">
            <!-- Polarizer Count Selector -->
            <div>
              <div class="font-semibold mb-1.5 flex items-center justify-between">
                <span>{{ ui.polarizerCountLabel }}</span>
                <span class="text-[10px] text-base-content/60 font-mono">
                  {{ polarizerCount === 1 ? ui.count1Short : polarizerCount === 2 ? ui.count2Short : ui.count3Short }}
                </span>
              </div>
              <div class="join grid grid-cols-3 w-full">
                <button
                  type="button"
                  class="join-item btn btn-sm lg:btn-xs"
                  :class="polarizerCount === 1 ? 'btn-primary' : 'btn-outline border-base-300'"
                  @click="setPolarizerCount(1)"
                >
                  {{ ui.count1Btn }}
                </button>
                <button
                  type="button"
                  class="join-item btn btn-sm lg:btn-xs"
                  :class="polarizerCount === 2 ? 'btn-primary' : 'btn-outline border-base-300'"
                  @click="setPolarizerCount(2)"
                >
                  {{ ui.count2Btn }}
                </button>
                <button
                  type="button"
                  class="join-item btn btn-sm lg:btn-xs"
                  :class="polarizerCount === 3 ? 'btn-primary' : 'btn-outline border-base-300'"
                  @click="setPolarizerCount(3)"
                >
                  {{ ui.count3Btn }}
                </button>
              </div>
            </div>

            <!-- Quick Presets -->
            <div>
              <div class="font-semibold mb-1.5">{{ ui.presetsLabel }}</div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 btn-outline border-base-300"
                  @click="applyPreset('parallel')"
                >
                  {{ ui.presetParallel }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 btn-outline border-error/50 text-error hover:btn-error"
                  @click="applyPreset('crossed')"
                >
                  {{ ui.presetCrossed }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 btn-outline border-success/60 text-success hover:btn-success"
                  @click="applyPreset('paradox45')"
                >
                  <Icon name="lucide:sparkles" class="h-3 w-3" />
                  {{ ui.presetParadox }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 btn-outline border-warning/60 text-warning hover:btn-warning"
                  @click="applyPreset('sixty')"
                >
                  {{ ui.presetSixty }}
                </button>
              </div>
            </div>

            <!-- Incident Light Type -->
            <div class="pt-1 border-t border-base-200 space-y-2">
              <div class="font-semibold">{{ ui.incidentLightLabel }}</div>
              <div class="join grid grid-cols-2 w-full">
                <button
                  type="button"
                  class="join-item btn btn-sm lg:btn-xs"
                  :class="incidentType === 'unpolarized' ? 'btn-secondary' : 'btn-outline border-base-300'"
                  @click="incidentType = 'unpolarized'"
                >
                  {{ ui.unpolarized }}
                </button>
                <button
                  type="button"
                  class="join-item btn btn-sm lg:btn-xs"
                  :class="incidentType === 'polarized' ? 'btn-secondary' : 'btn-outline border-base-300'"
                  @click="incidentType = 'polarized'"
                >
                  {{ ui.polarized }}
                </button>
              </div>

              <!-- Incident Polarization Angle (only when polarized) -->
              <div v-if="incidentType === 'polarized'" class="space-y-1">
                <div class="flex justify-between font-mono text-[11px]">
                  <span class="font-sans text-base-content/80">{{ ui.incidentAngleLabel }}</span>
                  <span class="text-secondary font-bold">{{ incidentAngle.toFixed(0) }}°</span>
                </div>
                <input
                  v-model.number="incidentAngle"
                  type="range"
                  min="0"
                  max="180"
                  step="1"
                  class="range range-secondary range-sm lg:range-xs w-full"
                />
              </div>
            </div>

            <!-- Polarizer Angle Sliders -->
            <div class="pt-1 border-t border-base-200 space-y-2.5">
              <!-- P1 -->
              <div class="space-y-1">
                <div class="flex justify-between items-center font-mono text-[11px]">
                  <span class="font-sans font-semibold flex items-center gap-1.5">
                    <span class="inline-block w-2 h-2 rounded-full bg-sky-400"></span>
                    {{ ui.p1Label }}
                  </span>
                  <span class="text-sky-500 font-bold">{{ theta1.toFixed(0) }}°</span>
                </div>
                <input
                  v-model.number="theta1"
                  type="range"
                  min="0"
                  max="180"
                  step="1"
                  class="range range-info range-sm lg:range-xs w-full"
                />
              </div>

              <!-- P2 (when count >= 2) -->
              <div v-if="polarizerCount >= 2" class="space-y-1">
                <div class="flex justify-between items-center font-mono text-[11px]">
                  <span class="font-sans font-semibold flex items-center gap-1.5">
                    <span class="inline-block w-2 h-2 rounded-full bg-amber-400"></span>
                    {{ polarizerCount === 3 ? ui.p2MiddleLabel : ui.p2AnalyzerLabel }}
                  </span>
                  <span class="text-amber-500 font-bold">
                    {{ theta2.toFixed(0) }}°
                    <span class="text-[10px] font-normal text-base-content/60">
                      (Δ{{ signedDeltaDeg(theta2 - theta1) }})
                    </span>
                  </span>
                </div>
                <input
                  v-model.number="theta2"
                  type="range"
                  min="0"
                  max="180"
                  step="1"
                  class="range range-warning range-sm lg:range-xs w-full"
                />
              </div>

              <!-- P3 (when count === 3) -->
              <div v-if="polarizerCount === 3" class="space-y-1">
                <div class="flex justify-between items-center font-mono text-[11px]">
                  <span class="font-sans font-semibold flex items-center gap-1.5">
                    <span class="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
                    {{ ui.p3Label }}
                  </span>
                  <span class="text-emerald-500 font-bold">
                    {{ theta3.toFixed(0) }}°
                    <span class="text-[10px] font-normal text-base-content/60">
                      (Δ{{ signedDeltaDeg(theta3 - theta2) }})
                    </span>
                  </span>
                </div>
                <input
                  v-model.number="theta3"
                  type="range"
                  min="0"
                  max="180"
                  step="1"
                  class="range range-success range-sm lg:range-xs w-full"
                />
              </div>
            </div>

            <!-- Beam Wavelength & Speed -->
            <div class="pt-1 border-t border-base-200 space-y-2">
              <div class="flex items-center justify-between">
                <span class="font-semibold">{{ ui.beamColorLabel }}</span>
                <div class="flex gap-1.5">
                  <button
                    v-for="swatch in beamPresets"
                    :key="swatch.id"
                    type="button"
                    class="w-5 h-5 rounded-full border-2 transition-transform"
                    :class="
                      beamColorId === swatch.id
                        ? 'scale-110 border-base-content shadow'
                        : 'border-base-300 opacity-75 hover:opacity-100'
                    "
                    :style="{ background: swatch.hex }"
                    :title="isZh ? swatch.zh : swatch.en"
                    @click="beamColorId = swatch.id"
                  ></button>
                </div>
              </div>

              <div class="space-y-1">
                <div class="flex justify-between font-mono text-[11px]">
                  <span class="font-sans text-base-content/80">{{ ui.waveSpeedLabel }}</span>
                  <span>{{ waveSpeed.toFixed(1) }}×</span>
                </div>
                <input
                  v-model.number="waveSpeed"
                  type="range"
                  min="0.2"
                  max="2.5"
                  step="0.1"
                  class="range range-xs w-full"
                />
              </div>
            </div>

            <!-- Visual Toggles -->
            <div class="pt-1 border-t border-base-200 grid grid-cols-2 gap-x-2 gap-y-1.5">
              <label class="label cursor-pointer justify-start gap-2 py-0">
                <input
                  v-model="showProjection"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-success"
                />
                <span class="label-text text-[11px]">{{ ui.showProjection }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-0">
                <input
                  v-model="showBField"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-secondary"
                />
                <span class="label-text text-[11px]">{{ ui.showBField }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-0">
                <input
                  v-model="showLabels3D"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-primary"
                />
                <span class="label-text text-[11px]">{{ ui.showLabels }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-0">
                <input
                  v-model="showEnvelope"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-accent"
                />
                <span class="label-text text-[11px]">{{ ui.showEnvelope }}</span>
              </label>
            </div>

            <!-- Primary Actions -->
            <div class="pt-1 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                class="btn btn-sm lg:btn-xs btn-primary"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                {{ ui.resetBtn }}
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs"
                :class="isPaused ? 'btn-warning' : 'btn-outline border-base-300'"
                @click="isPaused = !isPaused"
              >
                <Icon :name="isPaused ? 'lucide:play' : 'lucide:pause'" class="h-3.5 w-3.5" />
                {{ isPaused ? ui.resume : ui.pause }}
              </button>
            </div>
          </div>
        </div>

        <!-- PANEL 2: Chart Panel (Analysis Charts) -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'chart' ? 'block' : 'hidden lg:block'"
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
              <option value="malus">{{ ui.chartOptMalus }}</option>
              <option value="stages">{{ ui.chartOptStages }}</option>
            </select>

            <div class="h-60 sm:h-64 lg:h-52 w-full relative">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <div class="text-[10px] text-base-content/65 leading-snug">
              {{ chartHintText }}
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
          :class="activeMobileTab === 'data' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.dataPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1 text-xs">
            <div class="grid grid-cols-2 gap-1.5 font-mono">
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] font-sans text-base-content/60">
                  {{ ui.dataFinalI }}
                </div>
                <div class="text-sm font-bold text-primary">
                  {{ (stageMetrics.finalI * 100).toFixed(2) }}%
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] font-sans text-base-content/60">
                  {{ ui.dataFinalE }}
                </div>
                <div class="text-sm font-bold text-secondary">
                  {{ stageMetrics.finalE.toFixed(3) }}
                </div>
              </div>
            </div>

            <!-- Stage-by-stage breakdown table -->
            <div class="overflow-x-auto rounded-lg border border-base-200">
              <table class="table table-xs w-full font-mono text-[11px]">
                <thead>
                  <tr class="font-sans bg-base-200/70">
                    <th>{{ ui.tblStage }}</th>
                    <th class="text-right">Δθ</th>
                    <th class="text-right">I / I<sub>0</sub></th>
                    <th class="text-right">E / E<sub>0</sub></th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td class="font-sans">{{ ui.stageIn }}</td>
                    <td class="text-right">—</td>
                    <td class="text-right">100.0%</td>
                    <td class="text-right">1.000</td>
                  </tr>
                  <tr>
                    <td class="font-sans text-sky-500 font-semibold">P1 ({{ theta1.toFixed(0) }}°)</td>
                    <td class="text-right">
                      {{
                        incidentType === "unpolarized"
                          ? ui.randomShort
                          : `${Math.abs(deltaAngleDeg(theta1 - incidentAngle)).toFixed(0)}°`
                      }}
                    </td>
                    <td class="text-right">{{ (stageMetrics.I1 * 100).toFixed(1) }}%</td>
                    <td class="text-right">{{ stageMetrics.E1.toFixed(3) }}</td>
                  </tr>
                  <tr v-if="polarizerCount >= 2">
                    <td class="font-sans text-amber-500 font-semibold">P2 ({{ theta2.toFixed(0) }}°)</td>
                    <td class="text-right">
                      {{ Math.abs(deltaAngleDeg(theta2 - theta1)).toFixed(0) }}°
                    </td>
                    <td class="text-right">{{ (stageMetrics.I2 * 100).toFixed(1) }}%</td>
                    <td class="text-right">{{ stageMetrics.E2.toFixed(3) }}</td>
                  </tr>
                  <tr v-if="polarizerCount === 3">
                    <td class="font-sans text-emerald-500 font-semibold">P3 ({{ theta3.toFixed(0) }}°)</td>
                    <td class="text-right">
                      {{ Math.abs(deltaAngleDeg(theta3 - theta2)).toFixed(0) }}°
                    </td>
                    <td class="text-right">{{ (stageMetrics.I3 * 100).toFixed(2) }}%</td>
                    <td class="text-right">{{ stageMetrics.E3.toFixed(3) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- 3-Polarizer Comparison Row -->
            <div
              v-if="polarizerCount === 3"
              class="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-2 flex items-center justify-between gap-2"
            >
              <span class="text-[11px] text-base-content/80">{{ ui.dataCompareNoMid }}</span>
              <span class="font-mono font-bold text-emerald-600 dark:text-emerald-300">
                {{ (stageMetrics.noMiddleI * 100).toFixed(2) }}% → {{ (stageMetrics.I3 * 100).toFixed(2) }}%
              </span>
            </div>

            <div class="flex items-center justify-between text-[10px] text-base-content/60 font-mono">
              <span>{{ ui.dataLossDb }}: {{ lossDbText }}</span>
              <span>{{ ui.loggedCount }}: {{ simLogs.length }}</span>
            </div>

            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                class="btn btn-sm lg:btn-xs btn-outline btn-accent"
                @click="recordSnapshot"
              >
                <Icon name="lucide:bookmark-plus" class="h-3.5 w-3.5" />
                {{ ui.recordBtn }}
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs btn-outline btn-neutral"
                @click="clearLogs"
              >
                <Icon name="lucide:trash-2" class="h-3.5 w-3.5" />
                {{ ui.clearBtn }}
              </button>
            </div>
            <button
              type="button"
              class="btn btn-sm lg:btn-xs btn-accent w-full"
              :disabled="simLogs.length === 0"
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
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import Chart from "chart.js/auto";

type MobilePanelTab = "control" | "chart" | "data";
type IncidentType = "unpolarized" | "polarized";
type ChartMode = "malus" | "stages";
type PresetId = "parallel" | "crossed" | "paradox45" | "sixty";
type BeamColorId = "cyan" | "green" | "amber" | "red" | "white";

interface BeamPreset {
  id: BeamColorId;
  hex: string;
  colorInt: number;
  en: string;
  zh: string;
}

interface LogEntry {
  timeS: number;
  polarizerCount: number;
  incidentType: IncidentType;
  incidentAngleDeg: number;
  theta1Deg: number;
  theta2Deg: number;
  theta3Deg: number;
  I1: number;
  I2: number;
  I3: number;
  finalI: number;
  finalE: number;
  noMiddleI: number;
}

interface StageMetrics {
  E1: number;
  I1: number;
  E2: number;
  I2: number;
  E3: number;
  I3: number;
  finalI: number;
  finalE: number;
  noMiddleI: number;
}

interface PolarizerRig {
  index: number; // 0, 1, 2
  root: THREE.Group;
  rotator: THREE.Group;
  hitDisc: THREE.Mesh;
  labelSprite: THREE.Sprite;
  labelCanvas: HTMLCanvasElement;
  labelCtx: CanvasRenderingContext2D;
  labelTexture: THREE.CanvasTexture;
  accentHex: string;
  accentColor: number;
}

interface WaveSegment {
  group: THREE.Group;
  lines: THREE.Line[];
  envelopeTop?: THREE.Line;
  envelopeBot?: THREE.Line;
  bLine?: THREE.Line;
  coreBeam: THREE.Mesh;
  vectorLines: THREE.LineSegments;
  startX: number;
  endX: number;
  numSamples: number;
  isUnpolarized: boolean;
}

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

// Responsive Layout Constants
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const isClient = ref(false);
const showHelpModal = ref(false);

// Optical Bench Geometry Constants
const BEAM_Y = 1.65;
const SOURCE_X = -7.2;
const SCREEN_X = 6.2;
const POLARIZER_RADIUS = 1.18;
const POLARIZER_POSITIONS: Record<1 | 2 | 3, number[]> = {
  1: [-0.6],
  2: [-2.8, 2.2],
  3: [-3.6, -0.5, 2.6],
};
const WAVE_WAVELENGTH = 1.95; // visual wavelength along optical axis (meters)
const WAVE_AMP_MAX = 0.82;
const UNPOL_PLANES = 6;
const UNPOL_PHASES = [0.0, 1.1, 2.35, 3.8, 5.05, 0.55];

const beamPresets: BeamPreset[] = [
  { id: "cyan", hex: "#38bdf8", colorInt: 0x38bdf8, en: "Cyan (488 nm)", zh: "青光 (488 nm)" },
  { id: "green", hex: "#34d399", colorInt: 0x34d399, en: "Green (532 nm)", zh: "綠光 (532 nm)" },
  { id: "amber", hex: "#fbbf24", colorInt: 0xfbbf24, en: "Amber (589 nm)", zh: "黃光 (589 nm)" },
  { id: "red", hex: "#fb7185", colorInt: 0xfb7185, en: "Red (633 nm)", zh: "紅光 (633 nm)" },
  { id: "white", hex: "#f1f5f9", colorInt: 0xf1f5f9, en: "White Light", zh: "白光" },
];

// Reactive Simulation State
const polarizerCount = ref<1 | 2 | 3>(3);
const incidentType = ref<IncidentType>("unpolarized");
const incidentAngle = ref(0);
const theta1 = ref(0); // P1 vertical = 0°
const theta2 = ref(45); // P2 middle = 45° (Three-polarizer paradox!)
const theta3 = ref(90); // P3 horizontal = 90°
const beamColorId = ref<BeamColorId>("cyan");
const waveSpeed = ref(1.0);

const showProjection = ref(true);
const showBField = ref(false);
const showLabels3D = ref(true);
const showEnvelope = ref(true);
const isPaused = ref(false);

const selectedChartMode = ref<ChartMode>("malus");
const simLogs = ref<LogEntry[]>([]);

const isHoveringPolarizer = ref(false);
const isDraggingPolarizer = ref(false);
let draggedPolarizerIdx = -1;
let dragStartAngleOffset = 0;

// DOM & Library Refs
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let chartInstance: Chart | null = null;
let animFrameId: number | null = null;
let simTime = 0;
let lastFrameTime = 0;
let isResizingSidebar = false;

// Dynamic 3D groups
const sourceGroup = new THREE.Group();
const polarizersGroup = new THREE.Group();
const wavesGroup = new THREE.Group();
const projectionGroup = new THREE.Group();
const screenGroup = new THREE.Group();

let polarizerRigs: PolarizerRig[] = [];
let waveSegments: WaveSegment[] = [];
let screenCanvas: HTMLCanvasElement | null = null;
let screenCtx: CanvasRenderingContext2D | null = null;
let screenTexture: THREE.CanvasTexture | null = null;
let screenSpotLight: THREE.PointLight | null = null;
let sourceLensMat: THREE.MeshBasicMaterial | null = null;

// Raycasting helpers
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
const planeIntersect = new THREE.Vector3();

// Bilingual UI Dictionary
const ui = computed(() =>
  isZh.value
    ? {
        title: "偏振與馬呂斯定律",
        loadingEnv: "正在初始化 3D 光學實驗台…",
        dragResizeTitle: "拖曳調整側欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        pause: "暫停",
        resume: "繼續",
        resetBtn: "重置",
        resetCamera: "重置視角",
        helpBtn: "說明",
        close: "關閉",
        toggleProjection: "切換電場分量投影",
        projectionShort: "分量投影",
        dragHint: "可直接拖曳偏振片環旋轉透振軸",
        hudAngles: "透振軸角",
        hudNoMiddle: "移除 P2 時",
        hudSource: "入射光源",
        unpolarizedShort: "非偏振光",
        polarizedShort: "線偏振",
        legendEField: "電場 E",
        legendBField: "磁場 B",
        legendBlocked: "被吸收分量 E⊥",
        polarizerCountLabel: "偏振片數量",
        count1Btn: "1 片（起偏）",
        count2Btn: "2 片（馬呂斯）",
        count3Btn: "3 片（悖論）",
        count1Short: "起偏器",
        count2Short: "起偏＋檢偏",
        count3Short: "三偏振片",
        presetsLabel: "經典實驗預設",
        presetParallel: "平行全透 (0°)",
        presetCrossed: "正交暗場 (90°)",
        presetParadox: "45° 中間片悖論",
        presetSixty: "60° (cos²=25%)",
        incidentLightLabel: "入射光類型",
        unpolarized: "非偏振光",
        polarized: "線偏振光",
        incidentAngleLabel: "入射偏振角 θ₀",
        p1Label: "P1 起偏片 θ₁",
        p2AnalyzerLabel: "P2 檢偏片 θ₂",
        p2MiddleLabel: "P2 中間片 θ₂",
        p3Label: "P3 檢偏片 θ₃",
        beamColorLabel: "光束顏色",
        waveSpeedLabel: "波前速度",
        showProjection: "電場分量投影",
        showBField: "顯示磁場 B",
        showLabels: "3D 標籤",
        showEnvelope: "波形包絡線",
        chartOptMalus: "馬呂斯定律曲線 I(θ) / I₀",
        chartOptStages: "各級偏振片透射光強長條圖",
        exportChartCsv: "匯出圖表數據 (CSV)",
        dataFinalI: "最終透射光強",
        dataFinalE: "最終電場振幅比",
        dataCompareNoMid: "未加 P2 → 加入 P2",
        dataLossDb: "總衰減",
        loggedCount: "已記錄",
        tblStage: "階段",
        stageIn: "入射",
        randomShort: "隨機",
        recordBtn: "記錄快照",
        clearBtn: "清除",
        exportLogsCsv: "匯出模擬數據 (CSV)",
        helpTitle: "偏振與馬呂斯定律（三偏振片悖論）",
        helpIntro:
          "只有橫波具有偏振特性。電磁波的電場向量在垂直於傳播方向的平面內振動；偏振片只允許平行於其「透振軸」的電場分量通過，其餘垂直分量則被吸收。",
        helpFormulaHeading: "核心公式",
        helpMalusDesc:
          "當光強為 I₀ 的線偏振光通過與其偏振方向夾角為 θ 的偏振片時，透射電場振幅為 E = E₀ cos θ，因此光強遵循馬呂斯定律 I = I₀ cos²θ。",
        helpParadoxDesc:
          "兩片正交偏振片（θ₁ = 0°、θ₃ = 90°）原本完全不透光（I = 0）。若在中間插入一片 45° 的偏振片 P2，光線會先投影至 45° 再投影至 90°，最終仍有 I₀/8（12.5%，非偏振入射）或 I₀/4（25%，線偏振 0° 入射）穿透！",
        helpAnalogyHeading: "模型視覺化說明",
        helpAnalogyDesc:
          "3D 場景中的柵欄線條與箭頭標示「透振軸」方向（教學上常以柵欄狹縫方向比擬通過軸）。在真實的偏振片（Polaroid）中，高分子鏈的吸收軸其實垂直於透振軸。",
        helpControlsHeading: "操作提示",
        helpControls: [
          "切換 1 / 2 / 3 片偏振片模式，並可一鍵套用「正交暗場」與「45° 中間片悖論」。",
          "拖曳右側滑桿，或直接在 3D 畫面中拖曳任一片偏振片的金屬環來旋轉角度。",
          "開啟「電場分量投影」可即時觀察 E∥ = E cos Δθ（穿透）與 E⊥ = E sin Δθ（吸收）的幾何拆解。",
          "在圖表面板可比較三偏振片模式與「移除中間片基準線」的差異，並匯出 CSV 數據。",
        ],
      }
    : {
        title: "Polarization & Malus's Law",
        loadingEnv: "Initializing 3D optical bench…",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        pause: "Pause",
        resume: "Resume",
        resetBtn: "Reset",
        resetCamera: "Reset view",
        helpBtn: "Help",
        close: "Close",
        toggleProjection: "Toggle E-field component projection",
        projectionShort: "Projection",
        dragHint: "Drag any polarizer ring directly in 3D to rotate it",
        hudAngles: "Axes",
        hudNoMiddle: "Without P2",
        hudSource: "Source",
        unpolarizedShort: "Unpolarized",
        polarizedShort: "Linear",
        legendEField: "E-field",
        legendBField: "B-field",
        legendBlocked: "Blocked E⊥",
        polarizerCountLabel: "Number of Polarizers",
        count1Btn: "1 (Polarizer)",
        count2Btn: "2 (Malus)",
        count3Btn: "3 (Paradox)",
        count1Short: "Single",
        count2Short: "Pair",
        count3Short: "Three-Plate",
        presetsLabel: "Classic Presets",
        presetParallel: "Parallel (0°)",
        presetCrossed: "Crossed Dark (90°)",
        presetParadox: "45° Paradox",
        presetSixty: "60° (cos²=25%)",
        incidentLightLabel: "Incident Light",
        unpolarized: "Unpolarized",
        polarized: "Linearly Polarized",
        incidentAngleLabel: "Incident Angle θ₀",
        p1Label: "P1 Polarizer θ₁",
        p2AnalyzerLabel: "P2 Analyzer θ₂",
        p2MiddleLabel: "P2 Middle θ₂",
        p3Label: "P3 Analyzer θ₃",
        beamColorLabel: "Beam Color",
        waveSpeedLabel: "Wave Speed",
        showProjection: "E-Field Projection",
        showBField: "Show B-Field",
        showLabels: "3D Labels",
        showEnvelope: "Wave Envelope",
        chartOptMalus: "Malus's Law Curve I(θ) / I₀",
        chartOptStages: "Stage Intensity Breakdown",
        exportChartCsv: "Export Chart Data (CSV)",
        dataFinalI: "Transmitted Intensity",
        dataFinalE: "Output E-Field Ratio",
        dataCompareNoMid: "No P2 → With P2",
        dataLossDb: "Attenuation",
        loggedCount: "Logged",
        tblStage: "Stage",
        stageIn: "Input",
        randomShort: "Rand.",
        recordBtn: "Snapshot",
        clearBtn: "Clear",
        exportLogsCsv: "Export Simulation CSV",
        helpTitle: "Polarization & Malus's Law (Three-Polarizer Paradox)",
        helpIntro:
          "Only transverse waves can be polarized. In an electromagnetic wave, the electric field oscillates perpendicular to the propagation direction. A linear polarizer transmits only the E-field component parallel to its transmission axis and absorbs the perpendicular component.",
        helpFormulaHeading: "Key Equations",
        helpMalusDesc:
          "When linearly polarized light of intensity I₀ strikes an ideal polarizer at relative angle θ, the transmitted amplitude is E = E₀ cos θ, giving Malus's law I = I₀ cos²θ.",
        helpParadoxDesc:
          "Two crossed polarizers (θ₁ = 0°, θ₃ = 90°) block all light (I = 0). Inserting a third polarizer at 45° rotates the surviving field vector in two 45° steps, restoring I₀/8 (12.5% for unpolarized input) or I₀/4 (25% for 0° polarized input)!",
        helpAnalogyHeading: "Visualization Note",
        helpAnalogyDesc:
          "In this 3D scene, the bars and glowing axis arrow mark the transmission axis (slot direction) to match the classic picket-fence analogy. In real Polaroid sheets, the absorbing polymer chains are oriented perpendicular to the transmission axis.",
        helpControlsHeading: "How to Interact",
        helpControls: [
          "Switch between 1, 2, or 3 polarizers and test one-click presets like Crossed Dark and 45° Paradox.",
          "Adjust polarizer angles using the sliders or by directly dragging any polarizer ring in the 3D scene.",
          "Enable E-Field Projection to see the geometric decomposition into transmitted E∥ = E cos Δθ and absorbed E⊥ = E sin Δθ.",
          "Use the Analysis Charts panel to sweep Malus's law against the no-middle-plate baseline and export CSV data.",
        ],
      },
);

// Helper Angle Functions
function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function normalizeAxisDeg(deg: number): number {
  let d = deg % 180;
  if (d < 0) d += 180;
  return d;
}

/** Smallest signed angle difference in [-90, 90] degrees between two polarization axes */
function deltaAngleDeg(diff: number): number {
  let d = ((diff + 90) % 180 + 180) % 180 - 90;
  if (d === -90) return 90;
  return d;
}

function signedDeltaDeg(diff: number): string {
  const d = Math.round(deltaAngleDeg(diff));
  return `${d >= 0 ? "+" : ""}${d}°`;
}

// Convert polarization axis angle (0° = vertical +Y, 90° = horizontal +Z) to 3D unit vector in YZ plane
function axisDir3D(angleDeg: number): THREE.Vector3 {
  const rad = degToRad(angleDeg);
  return new THREE.Vector3(0, Math.cos(rad), Math.sin(rad));
}

// Exact Physics Calculations
const stageMetrics = computed<StageMetrics>(() => {
  const I0 = 1;
  let E1 = 0;
  if (incidentType.value === "unpolarized") {
    E1 = Math.SQRT1_2; // I1 = 0.5 * I0
  } else {
    E1 = Math.abs(Math.cos(degToRad(theta1.value - incidentAngle.value)));
  }
  const I1 = E1 * E1 * I0;

  const E2 = E1 * Math.abs(Math.cos(degToRad(theta2.value - theta1.value)));
  const I2 = E2 * E2;

  const E3 = E2 * Math.abs(Math.cos(degToRad(theta3.value - theta2.value)));
  const I3 = E3 * E3;

  const noMiddleE = E1 * Math.abs(Math.cos(degToRad(theta3.value - theta1.value)));
  const noMiddleI = noMiddleE * noMiddleE;

  const finalI =
    polarizerCount.value === 1 ? I1 : polarizerCount.value === 2 ? I2 : I3;
  const finalE =
    polarizerCount.value === 1 ? E1 : polarizerCount.value === 2 ? E2 : E3;

  return { E1, I1, E2, I2, E3, I3, finalI, finalE, noMiddleI };
});

const activeBeamPreset = computed<BeamPreset>(() => {
  return beamPresets.find((b) => b.id === beamColorId.value) ?? beamPresets[0]!;
});
const activeBeamHex = computed(() => activeBeamPreset.value.hex);

const activeModeTitle = computed(() => {
  if (polarizerCount.value === 1) return isZh.value ? "單偏振片起偏" : "Single Polarizer";
  if (polarizerCount.value === 2) return isZh.value ? "馬呂斯定律實驗" : "Malus's Law Lab";
  return isZh.value ? "三偏振片悖論" : "Three-Polarizer Paradox";
});

const activeAnglesSummary = computed(() => {
  if (polarizerCount.value === 1) return `${theta1.value.toFixed(0)}°`;
  if (polarizerCount.value === 2) {
    return `${theta1.value.toFixed(0)}° / ${theta2.value.toFixed(0)}°`;
  }
  return `${theta1.value.toFixed(0)}° / ${theta2.value.toFixed(0)}° / ${theta3.value.toFixed(0)}°`;
});

const stageOutColor = computed(() => {
  const v = stageMetrics.value.finalI;
  if (v < 0.005) return "#fb7185";
  if (v < 0.15) return "#fbbf24";
  return "#34d399";
});

const isParadoxActive = computed(() => {
  return (
    polarizerCount.value === 3 &&
    stageMetrics.value.noMiddleI < 0.02 &&
    stageMetrics.value.I3 > 0.02
  );
});

const paradoxBadgeText = computed(() => {
  const pct = (stageMetrics.value.I3 * 100).toFixed(1);
  return isZh.value
    ? `悖論出現：無 P2 時為 0%，加入 P2 後透光 ${pct}%！`
    : `Paradox active: 0% without P2 → ${pct}% with P2!`;
});

const lossDbText = computed(() => {
  const val = stageMetrics.value.finalI;
  if (val < 1e-6) return "−∞ dB";
  return `${(10 * Math.log10(val)).toFixed(1)} dB`;
});

const chartHintText = computed(() => {
  if (selectedChartMode.value === "stages") {
    return isZh.value
      ? "顯示光束經過每一片偏振片後的相對強度 I / I₀（%）。"
      : "Relative intensity I / I₀ (%) remaining after each optical stage.";
  }
  if (polarizerCount.value === 1) {
    return isZh.value
      ? "非偏振光通過單一偏振片後恆為 50%；線偏振光則隨 θ₁ − θ₀ 呈 cos² 變化。"
      : "Unpolarized light stays at 50% after P1; linearly polarized light follows cos²(θ₁ − θ₀).";
  }
  if (polarizerCount.value === 2) {
    return isZh.value
      ? "馬呂斯定律：橫軸為檢偏片 P2 角度（或相對於 P1 的夾角 Δθ）。"
      : "Malus's law plotted across P2 angle θ₂ with the live operating point highlighted.";
  }
  return isZh.value
    ? "實線為固定 P1、P3 時轉動中間片 P2 的透射率；虛線為移除 P2 的基準線。"
    : "Solid curve sweeps middle polarizer P2 with P1 & P3 fixed; dashed line shows baseline without P2.";
});

// UI Actions & Presets
function setPolarizerCount(count: 1 | 2 | 3) {
  polarizerCount.value = count;
  if (count === 3 && Math.abs(deltaAngleDeg(theta3.value - theta1.value)) < 1) {
    theta3.value = normalizeAxisDeg(theta1.value + 90);
    theta2.value = normalizeAxisDeg(theta1.value + 45);
  }
  rebuildOpticalAssembly();
  updateChart();
}

function applyPreset(preset: PresetId) {
  if (preset === "parallel") {
    theta1.value = 0;
    theta2.value = 0;
    theta3.value = 0;
  } else if (preset === "crossed") {
    if (polarizerCount.value === 1) {
      incidentType.value = "polarized";
      incidentAngle.value = 0;
      theta1.value = 90;
    } else if (polarizerCount.value === 2) {
      theta1.value = 0;
      theta2.value = 90;
    } else {
      theta1.value = 0;
      theta2.value = 90;
      theta3.value = 90;
    }
  } else if (preset === "paradox45") {
    polarizerCount.value = 3;
    theta1.value = 0;
    theta2.value = 45;
    theta3.value = 90;
  } else if (preset === "sixty") {
    if (polarizerCount.value === 1) {
      incidentType.value = "polarized";
      incidentAngle.value = 0;
      theta1.value = 60;
    } else if (polarizerCount.value === 2) {
      theta1.value = 0;
      theta2.value = 60;
    } else {
      theta1.value = 0;
      theta2.value = 60;
      theta3.value = 120;
    }
  }
  rebuildOpticalAssembly();
  updateChart();
}

function resetSimulation() {
  simTime = 0;
  polarizerCount.value = 3;
  incidentType.value = "unpolarized";
  incidentAngle.value = 0;
  theta1.value = 0;
  theta2.value = 45;
  theta3.value = 90;
  beamColorId.value = "cyan";
  waveSpeed.value = 1.0;
  isPaused.value = false;
  showProjection.value = true;
  showBField.value = false;
  showLabels3D.value = true;
  showEnvelope.value = true;
  clearLogs();
  rebuildOpticalAssembly();
  resetCameraView();
  updateChart();
}

// Logging & CSV Export
function buildCurrentLogEntry(): LogEntry {
  const m = stageMetrics.value;
  return {
    timeS: Number(simTime.toFixed(2)),
    polarizerCount: polarizerCount.value,
    incidentType: incidentType.value,
    incidentAngleDeg: incidentAngle.value,
    theta1Deg: theta1.value,
    theta2Deg: theta2.value,
    theta3Deg: theta3.value,
    I1: Number(m.I1.toFixed(5)),
    I2: Number(m.I2.toFixed(5)),
    I3: Number(m.I3.toFixed(5)),
    finalI: Number(m.finalI.toFixed(5)),
    finalE: Number(m.finalE.toFixed(5)),
    noMiddleI: Number(m.noMiddleI.toFixed(5)),
  };
}

function recordSnapshot() {
  simLogs.value.push(buildCurrentLogEntry());
}

function clearLogs() {
  simLogs.value = [];
}

function downloadCsv(filename: string, rows: string[]) {
  const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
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
  if (simLogs.value.length === 0) return;
  const header =
    "time_s,polarizer_count,incident_type,incident_angle_deg,theta1_deg,theta2_deg,theta3_deg,I1_ratio,I2_ratio,I3_ratio,final_I_ratio,final_E_ratio,no_middle_I_ratio";
  const rows = simLogs.value.map(
    (e) =>
      `${e.timeS},${e.polarizerCount},${e.incidentType},${e.incidentAngleDeg},${e.theta1Deg},${e.theta2Deg},${e.theta3Deg},${e.I1},${e.I2},${e.I3},${e.finalI},${e.finalE},${e.noMiddleI}`,
  );
  downloadCsv("polarization-malus-logs.csv", [header, ...rows]);
}

function exportChartToCSV() {
  if (selectedChartMode.value === "stages") {
    const m = stageMetrics.value;
    const rows = [
      "stage,I_over_I0,percent",
      `Input,1.00000,100.00`,
      `P1,${m.I1.toFixed(5)},${(m.I1 * 100).toFixed(2)}`,
    ];
    if (polarizerCount.value >= 2) {
      rows.push(`P2,${m.I2.toFixed(5)},${(m.I2 * 100).toFixed(2)}`);
    }
    if (polarizerCount.value === 3) {
      rows.push(`P3,${m.I3.toFixed(5)},${(m.I3 * 100).toFixed(2)}`);
    }
    downloadCsv("polarization-stages.csv", rows);
    return;
  }

  const rows = ["angle_deg,I_over_I0,baseline_no_p2"];
  for (let deg = 0; deg <= 180; deg += 2) {
    const val = computeSweepIntensity(deg);
    const base = polarizerCount.value === 3 ? stageMetrics.value.noMiddleI : 0;
    rows.push(`${deg},${val.toFixed(5)},${base.toFixed(5)}`);
  }
  downloadCsv("polarization-malus-curve.csv", rows);
}

// --- Chart.js Setup & Real-time Sync ---
function computeSweepIntensity(sweepDeg: number): number {
  const I1 =
    incidentType.value === "unpolarized"
      ? 0.5
      : Math.pow(Math.cos(degToRad(theta1.value - incidentAngle.value)), 2);

  if (polarizerCount.value === 1) {
    if (incidentType.value === "unpolarized") return 0.5;
    return Math.pow(Math.cos(degToRad(sweepDeg - incidentAngle.value)), 2);
  }
  if (polarizerCount.value === 2) {
    return I1 * Math.pow(Math.cos(degToRad(sweepDeg - theta1.value)), 2);
  }
  // 3 polarizers: sweep middle polarizer P2 (theta2) with P1 and P3 fixed
  return (
    I1 *
    Math.pow(Math.cos(degToRad(sweepDeg - theta1.value)), 2) *
    Math.pow(Math.cos(degToRad(theta3.value - sweepDeg)), 2)
  );
}

let chartTypeCurrent: "line" | "bar" = "line";

function initChart(type: "line" | "bar" = selectedChartMode.value === "stages" ? "bar" : "line") {
  if (!chartCanvasRef.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  chartTypeCurrent = type;

  chartInstance = new Chart(chartCanvasRef.value, {
    type,
    data: {
      datasets: [],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: {
          display: true,
          labels: {
            boxWidth: 10,
            font: { size: 10 },
          },
        },
        tooltip: {
          enabled: true,
        },
      },
      scales: {
        x:
          type === "bar"
            ? {
                type: "category",
                title: { display: true, text: "", font: { size: 11 } },
                ticks: { font: { size: 10 } },
              }
            : {
                type: "linear",
                min: 0,
                max: 180,
                title: { display: true, text: "θ (°)", font: { size: 11 } },
                ticks: { stepSize: 45, font: { size: 10 } },
              },
        y: {
          min: 0,
          max: 105,
          title: { display: true, text: "I / I₀ (%)", font: { size: 11 } },
          ticks: { stepSize: 25, font: { size: 10 } },
        },
      },
    },
  });
  updateChart();
}

function updateChart() {
  if (!chartCanvasRef.value) return;
  const targetType: "line" | "bar" = selectedChartMode.value === "stages" ? "bar" : "line";
  if (!chartInstance || chartTypeCurrent !== targetType) {
    initChart(targetType);
    return;
  }

  const isDark = document.documentElement.getAttribute("data-theme")?.includes("dark") ?? false;
  const gridColor = isDark ? "rgba(148,163,184,0.16)" : "rgba(100,116,139,0.18)";
  const tickColor = isDark ? "#cbd5e1" : "#334155";

  if (selectedChartMode.value === "stages") {
    const m = stageMetrics.value;
    const labels = [ui.value.stageIn, "P1"];
    const values = [100, m.I1 * 100];
    const colors = ["rgba(148,163,184,0.8)", "rgba(56,189,248,0.85)"];
    if (polarizerCount.value >= 2) {
      labels.push("P2");
      values.push(m.I2 * 100);
      colors.push("rgba(251,191,36,0.85)");
    }
    if (polarizerCount.value === 3) {
      labels.push("P3");
      values.push(m.I3 * 100);
      colors.push("rgba(52,211,153,0.9)");
    }

    chartInstance.data = {
      labels,
      datasets: [
        {
          label: isZh.value ? "透射光強 I / I₀ (%)" : "Intensity I / I₀ (%)",
          data: values,
          backgroundColor: colors,
          borderRadius: 6,
          barPercentage: 0.62,
        },
      ],
    };
    chartInstance.options.scales = {
      x: {
        type: "category",
        title: {
          display: true,
          text: isZh.value ? "光學元件階段" : "Optical Stage",
          color: tickColor,
          font: { size: 11 },
        },
        ticks: { color: tickColor, font: { size: 10 } },
        grid: { display: false },
      },
      y: {
        min: 0,
        max: 105,
        title: { display: true, text: "I / I₀ (%)", color: tickColor, font: { size: 11 } },
        ticks: { stepSize: 25, color: tickColor, font: { size: 10 } },
        grid: { color: gridColor },
      },
    };
    if (chartInstance.options.plugins?.legend?.labels) {
      chartInstance.options.plugins.legend.labels.color = tickColor;
    }
    chartInstance.update();
    return;
  }

  // Malus's law / 3-polarizer sweep line chart
  const curvePts: Array<{ x: number; y: number }> = [];
  for (let deg = 0; deg <= 180; deg += 2) {
    curvePts.push({ x: deg, y: computeSweepIntensity(deg) * 100 });
  }

  const currentAngleX =
    polarizerCount.value === 1 ? theta1.value : theta2.value;
  const currentPctY = stageMetrics.value.finalI * 100;

  const datasets: Array<Record<string, unknown>> = [
    {
      label:
        polarizerCount.value === 3
          ? isZh.value
            ? "三偏振片 I₃(θ₂)"
            : "3-Polarizer I₃(θ₂)"
          : isZh.value
            ? "理論曲線 I(θ)"
            : "Theory I(θ)",
      data: curvePts,
      borderColor: activeBeamHex.value,
      backgroundColor: `${activeBeamHex.value}28`,
      borderWidth: 2.2,
      fill: true,
      pointRadius: 0,
      tension: 0.25,
    },
    {
      label: isZh.value ? "當前角度" : "Current",
      data: [{ x: currentAngleX, y: currentPctY }],
      borderColor: "#ffffff",
      backgroundColor: "#f43f5e",
      borderWidth: 2,
      pointRadius: 6,
      pointHoverRadius: 8,
      showLine: false,
    },
  ];

  if (polarizerCount.value === 3) {
    const basePct = stageMetrics.value.noMiddleI * 100;
    datasets.push({
      label: isZh.value ? "無 P2 基準線" : "No P2 Baseline",
      data: [
        { x: 0, y: basePct },
        { x: 180, y: basePct },
      ],
      borderColor: "#fb7185",
      borderWidth: 1.8,
      borderDash: [5, 5],
      pointRadius: 0,
      fill: false,
    });
  }

  const xAxisTitle =
    polarizerCount.value === 1
      ? isZh.value
        ? "偏振片角度 θ₁ (°)"
        : "Polarizer Angle θ₁ (°)"
      : polarizerCount.value === 2
        ? isZh.value
          ? "檢偏片角度 θ₂ (°)"
          : "Analyzer Angle θ₂ (°)"
        : isZh.value
          ? "中間片角度 θ₂ (°)"
          : "Middle Polarizer θ₂ (°)";

  chartInstance.data = {
    datasets: datasets as never,
  };
  chartInstance.options.scales = {
    x: {
      type: "linear",
      min: 0,
      max: 180,
      title: { display: true, text: xAxisTitle, color: tickColor, font: { size: 11 } },
      ticks: { stepSize: 45, color: tickColor, font: { size: 10 } },
      grid: { color: gridColor },
    },
    y: {
      min: 0,
      max: 105,
      title: { display: true, text: "I / I₀ (%)", color: tickColor, font: { size: 11 } },
      ticks: { stepSize: 25, color: tickColor, font: { size: 10 } },
      grid: { color: gridColor },
    },
  };
  if (chartInstance.options.plugins?.legend?.labels) {
    chartInstance.options.plugins.legend.labels.color = tickColor;
  }
  chartInstance.update();
}

// --- Three.js Disposal & Sprite Helpers ---
function clearGroup(group: THREE.Group, disposeMaps = true) {
  while (group.children.length > 0) {
    const child = group.children[0]!;
    group.remove(child);
    child.traverse((obj) => {
      if (
        obj instanceof THREE.Mesh ||
        obj instanceof THREE.Line ||
        obj instanceof THREE.LineSegments
      ) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m) continue;
          if (disposeMaps && "map" in m && m.map) {
            (m.map as THREE.Texture).dispose();
          }
          m.dispose();
        }
      } else if (obj instanceof THREE.Sprite) {
        if (disposeMaps && obj.material.map) {
          obj.material.map.dispose();
        }
        obj.material.dispose();
      }
    });
  }
}

function drawPillSprite(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  tex: THREE.CanvasTexture,
  text: string,
  accentHex: string,
) {
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;

  const r = 18;
  const x = 6;
  const y = 6;
  const w = W - 12;
  const h = H - 12;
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
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 30px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, W / 2, H / 2 + 1);
  tex.needsUpdate = true;
}

function createStaticSpriteLabel(text: string, accentHex: string, scaleX = 1.6): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 280;
  canvas.height = 68;
  const ctx = canvas.getContext("2d")!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  drawPillSprite(canvas, ctx, tex, text, accentHex);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scaleX, scaleX * (68 / 280), 1);
  sprite.renderOrder = 20;
  return sprite;
}

// --- Static Optical Table & Light Source ---
function buildStaticBench() {
  if (!scene) return;

  // Optical table base
  const table = new THREE.Mesh(
    new THREE.BoxGeometry(19.2, 0.36, 9.6),
    new THREE.MeshStandardMaterial({
      color: 0x0e172a,
      roughness: 0.72,
      metalness: 0.28,
    }),
  );
  table.position.set(-0.4, -0.18, 0);
  table.receiveShadow = true;
  scene.add(table);

  // Subtle precision grid
  const grid = new THREE.GridHelper(18.6, 36, 0x1e3a5f, 0x15233d);
  grid.position.set(-0.4, 0.005, 0);
  grid.scale.set(1, 1, 9.2 / 18.6);
  scene.add(grid);

  // Machined aluminum optical bench rail
  const rail = new THREE.Mesh(
    new THREE.BoxGeometry(15.6, 0.14, 0.68),
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.72,
      roughness: 0.3,
    }),
  );
  rail.position.set(-0.5, 0.07, 0);
  rail.receiveShadow = true;
  rail.castShadow = true;
  scene.add(rail);

  // Subtle optical axis center reference line
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(SOURCE_X + 0.4, BEAM_Y, 0),
    new THREE.Vector3(SCREEN_X, BEAM_Y, 0),
  ]);
  const axisMat = new THREE.LineDashedMaterial({
    color: 0x64748b,
    dashSize: 0.22,
    gapSize: 0.18,
    transparent: true,
    opacity: 0.42,
  });
  const axisLine = new THREE.Line(axisGeo, axisMat);
  axisLine.computeLineDistances();
  scene.add(axisLine);

  // Light Source Emitter Assembly
  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.75,
    roughness: 0.32,
  });
  const lightMetal = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.82,
    roughness: 0.24,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 1.3), darkMetal);
  base.position.set(SOURCE_X - 0.5, 0.16, 0);
  base.castShadow = true;
  sourceGroup.add(base);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, BEAM_Y - 0.2, 20), lightMetal);
  post.position.set(SOURCE_X - 0.5, BEAM_Y * 0.5 + 0.08, 0);
  post.castShadow = true;
  sourceGroup.add(post);

  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.5, 28), darkMetal);
  housing.rotation.z = Math.PI / 2;
  housing.position.set(SOURCE_X - 0.65, BEAM_Y, 0);
  housing.castShadow = true;
  sourceGroup.add(housing);

  for (let i = -2; i <= 1; i++) {
    const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.07, 28), lightMetal);
    fin.rotation.z = Math.PI / 2;
    fin.position.set(SOURCE_X - 0.65 + i * 0.22, BEAM_Y, 0);
    sourceGroup.add(fin);
  }

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.26, 24), lightMetal);
  collar.rotation.z = Math.PI / 2;
  collar.position.set(SOURCE_X + 0.18, BEAM_Y, 0);
  sourceGroup.add(collar);

  sourceLensMat = new THREE.MeshBasicMaterial({ color: activeBeamPreset.value.colorInt });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.28, 28), sourceLensMat);
  lens.rotation.y = Math.PI / 2;
  lens.position.set(SOURCE_X + 0.32, BEAM_Y, 0);
  sourceGroup.add(lens);

  scene.add(sourceGroup);

  // Observation Screen Assembly
  const scrBase = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 1.7), darkMetal);
  scrBase.position.set(SCREEN_X + 0.1, 0.16, 0);
  scrBase.castShadow = true;
  screenGroup.add(scrBase);

  const scrPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.72, 20), lightMetal);
  scrPost.position.set(SCREEN_X + 0.1, 0.48, 0);
  screenGroup.add(scrPost);

  const scrFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.72, 2.72), darkMetal);
  scrFrame.position.set(SCREEN_X + 0.1, BEAM_Y, 0);
  scrFrame.castShadow = true;
  screenGroup.add(scrFrame);

  screenCanvas = document.createElement("canvas");
  screenCanvas.width = 512;
  screenCanvas.height = 512;
  screenCtx = screenCanvas.getContext("2d");
  screenTexture = new THREE.CanvasTexture(screenCanvas);
  screenTexture.colorSpace = THREE.SRGBColorSpace;

  const scrFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.48, 2.48),
    new THREE.MeshBasicMaterial({ map: screenTexture }),
  );
  scrFace.rotation.y = -Math.PI / 2;
  scrFace.position.set(SCREEN_X - 0.005, BEAM_Y, 0);
  screenGroup.add(scrFace);

  screenSpotLight = new THREE.PointLight(activeBeamPreset.value.colorInt, 2.5, 4.5, 1.8);
  screenSpotLight.position.set(SCREEN_X - 0.45, BEAM_Y, 0);
  screenGroup.add(screenSpotLight);

  scene.add(screenGroup);
  scene.add(polarizersGroup);
  scene.add(wavesGroup);
  scene.add(projectionGroup);
}

// --- Build Polarizer Assemblies ---
function buildPolarizerRig(idx: number, xPos: number, accentHex: string, accentColor: number): PolarizerRig {
  const root = new THREE.Group();
  root.position.set(xPos, 0, 0);

  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.78,
    roughness: 0.3,
  });
  const railCarriage = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.2, 0.96), darkMetal);
  railCarriage.position.set(0, 0.16, 0);
  railCarriage.castShadow = true;
  root.add(railCarriage);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, BEAM_Y - POLARIZER_RADIUS - 0.12, 16),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.22 }),
  );
  stem.position.set(0, (BEAM_Y - POLARIZER_RADIUS + 0.18) * 0.5, 0);
  root.add(stem);

  // Outer stationary degree bezel
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(POLARIZER_RADIUS + 0.09, 0.055, 16, 64),
    darkMetal,
  );
  outerRing.rotation.y = Math.PI / 2;
  outerRing.position.set(0, BEAM_Y, 0);
  outerRing.castShadow = true;
  root.add(outerRing);

  // Stationary degree tick marks (every 15°, major every 45°)
  const tickMatMinor = new THREE.MeshBasicMaterial({ color: 0x64748b });
  const tickMatMajor = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  for (let d = 0; d < 360; d += 15) {
    const isMajor = d % 45 === 0;
    const rad = degToRad(d);
    const len = isMajor ? 0.11 : 0.055;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, len, isMajor ? 0.028 : 0.015),
      isMajor ? tickMatMajor : tickMatMinor,
    );
    const rr = POLARIZER_RADIUS + 0.11;
    tick.position.set(0, BEAM_Y + Math.cos(rad) * rr, Math.sin(rad) * rr);
    tick.rotation.x = rad;
    root.add(tick);
  }

  // Rotator group (rotates around X axis!)
  const rotator = new THREE.Group();
  rotator.position.set(0, BEAM_Y, 0);
  root.add(rotator);

  // Inner colored anodized rotating ring
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(POLARIZER_RADIUS, 0.042, 14, 64),
    new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.25,
      metalness: 0.6,
      roughness: 0.3,
    }),
  );
  innerRing.rotation.y = Math.PI / 2;
  rotator.add(innerRing);

  // Knurled handle knob at top of transmission axis (local +Y)
  const knob = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.22, 16),
    new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.35,
      metalness: 0.5,
      roughness: 0.3,
    }),
  );
  knob.position.set(0, POLARIZER_RADIUS + 0.18, 0);
  rotator.add(knob);

  // Translucent polarizing film disc
  const film = new THREE.Mesh(
    new THREE.CircleGeometry(POLARIZER_RADIUS - 0.02, 48),
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.44,
      roughness: 0.18,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  film.rotation.y = Math.PI / 2;
  rotator.add(film);

  // Invisible slightly thicker hit disc for smooth pointer dragging
  const hitDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(POLARIZER_RADIUS + 0.26, POLARIZER_RADIUS + 0.26, 0.18, 32),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitDisc.rotation.z = Math.PI / 2;
  hitDisc.userData.polarizerIdx = idx;
  rotator.add(hitDisc);

  // Picket-fence transmission bars aligned along local Y axis (0° = vertical)
  const barMat = new THREE.MeshBasicMaterial({
    color: 0x94a3b8,
    transparent: true,
    opacity: 0.52,
  });
  const barCount = 11;
  const rInner = POLARIZER_RADIUS - 0.05;
  for (let i = 0; i < barCount; i++) {
    const z = ((i / (barCount - 1)) * 2 - 1) * (rInner * 0.88);
    const halfH = Math.sqrt(Math.max(0, rInner * rInner - z * z));
    if (halfH < 0.08) continue;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.016, halfH * 2, 0.014), barMat);
    bar.position.set(0, 0, z);
    rotator.add(bar);
  }

  // Prominent glowing transmission axis double-arrow along local Y
  const axisBar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, POLARIZER_RADIUS * 1.88, 10),
    new THREE.MeshBasicMaterial({ color: accentColor }),
  );
  rotator.add(axisBar);

  for (const sgn of [-1, 1]) {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.18, 12),
      new THREE.MeshBasicMaterial({ color: accentColor }),
    );
    cone.position.set(0, sgn * (POLARIZER_RADIUS * 0.9), 0);
    if (sgn === -1) cone.rotation.z = Math.PI;
    rotator.add(cone);
  }

  // Label Sprite above ring
  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 256;
  labelCanvas.height = 68;
  const labelCtx = labelCanvas.getContext("2d")!;
  const labelTexture = new THREE.CanvasTexture(labelCanvas);
  labelTexture.colorSpace = THREE.SRGBColorSpace;
  const labelSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: labelTexture, transparent: true, depthTest: false }),
  );
  labelSprite.position.set(0, BEAM_Y + POLARIZER_RADIUS + 0.56, 0);
  labelSprite.scale.set(1.48, 1.48 * (68 / 256), 1);
  labelSprite.renderOrder = 25;
  root.add(labelSprite);

  polarizersGroup.add(root);
  return {
    index: idx,
    root,
    rotator,
    hitDisc,
    labelSprite,
    labelCanvas,
    labelCtx,
    labelTexture,
    accentHex,
    accentColor,
  };
}

// --- Build Animated Transverse Wave Segment ---
function createWaveSegment(startX: number, endX: number, isUnpolarized: boolean): WaveSegment {
  const group = new THREE.Group();
  const numSamples = 72;
  const len = Math.max(0.2, endX - startX);
  const beamColor = activeBeamPreset.value.colorInt;

  // Translucent glowing cylindrical beam core
  const coreBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, len, 18, 1, true),
    new THREE.MeshBasicMaterial({
      color: beamColor,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  coreBeam.rotation.z = Math.PI / 2;
  coreBeam.position.set((startX + endX) * 0.5, BEAM_Y, 0);
  group.add(coreBeam);

  const lines: THREE.Line[] = [];
  const planeCount = isUnpolarized ? UNPOL_PLANES : 1;

  for (let p = 0; p < planeCount; p++) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(numSamples * 3);
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({
      color: beamColor,
      transparent: true,
      opacity: isUnpolarized ? 0.58 : 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const line = new THREE.Line(geo, mat);
    group.add(line);
    lines.push(line);
  }

  // Envelope upper/lower subtle guide lines (only polarized segments)
  let envelopeTop: THREE.Line | undefined;
  let envelopeBot: THREE.Line | undefined;
  let bLine: THREE.Line | undefined;

  if (!isUnpolarized) {
    const makeEnv = () => {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(startX, BEAM_Y, 0),
        new THREE.Vector3(endX, BEAM_Y, 0),
      ]);
      const mat = new THREE.LineBasicMaterial({
        color: beamColor,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      });
      const l = new THREE.Line(geo, mat);
      group.add(l);
      return l;
    };
    envelopeTop = makeEnv();
    envelopeBot = makeEnv();

    // B-field perpendicular wave
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(numSamples * 3), 3));
    bLine = new THREE.Line(
      bGeo,
      new THREE.LineBasicMaterial({
        color: 0xa78bfa,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    group.add(bLine);
  }

  // Transverse E-field arrow/ribbon vertical bars
  const barCount = isUnpolarized ? 18 : 26;
  const vecGeo = new THREE.BufferGeometry();
  vecGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array(barCount * (isUnpolarized ? 2 : 1) * 2 * 3), 3),
  );
  const vectorLines = new THREE.LineSegments(
    vecGeo,
    new THREE.LineBasicMaterial({
      color: beamColor,
      transparent: true,
      opacity: isUnpolarized ? 0.35 : 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  group.add(vectorLines);

  wavesGroup.add(group);
  return {
    group,
    lines,
    envelopeTop,
    envelopeBot,
    bLine,
    coreBeam,
    vectorLines,
    startX,
    endX,
    numSamples,
    isUnpolarized,
  };
}

// --- Rebuild Polarizers & Wave Segments ---
function rebuildOpticalAssembly() {
  clearGroup(polarizersGroup);
  clearGroup(wavesGroup);
  polarizerRigs = [];
  waveSegments = [];

  const xs = POLARIZER_POSITIONS[polarizerCount.value];
  const accents: Array<{ hex: string; color: number }> = [
    { hex: "#38bdf8", color: 0x38bdf8 },
    { hex: "#fbbf24", color: 0xfbbf24 },
    { hex: "#34d399", color: 0x34d399 },
  ];

  for (let i = 0; i < xs.length; i++) {
    const acc = accents[i]!;
    polarizerRigs.push(buildPolarizerRig(i, xs[i]!, acc.hex, acc.color));
  }

  // Wave segment 0: source → P1
  waveSegments.push(
    createWaveSegment(SOURCE_X + 0.34, xs[0]! - 0.04, incidentType.value === "unpolarized"),
  );
  // Intermediate & final wave segments
  for (let i = 0; i < xs.length; i++) {
    const sx = xs[i]! + 0.04;
    const ex = i < xs.length - 1 ? xs[i + 1]! - 0.04 : SCREEN_X - 0.02;
    waveSegments.push(createWaveSegment(sx, ex, false));
  }

  syncPolarizerAnglesAndLabels();
  rebuildProjectionGizmos();
  updateScreenTexture();
  updateWaveGeometry();
}

function syncPolarizerAnglesAndLabels() {
  const angles = [theta1.value, theta2.value, theta3.value];
  const beamColor = activeBeamPreset.value.colorInt;
  if (sourceLensMat) sourceLensMat.color.setHex(beamColor);
  if (screenSpotLight) screenSpotLight.color.setHex(beamColor);

  for (const rig of polarizerRigs) {
    const deg = angles[rig.index] ?? 0;
    // Rotate around +X by +deg so 0° = +Y (vertical), 90° = +Z (horizontal)
    rig.rotator.rotation.x = degToRad(deg);
    rig.labelSprite.visible = showLabels3D.value;
    drawPillSprite(
      rig.labelCanvas,
      rig.labelCtx,
      rig.labelTexture,
      `P${rig.index + 1}: ${deg.toFixed(0)}°`,
      rig.accentHex,
    );
  }
}

// --- E-Field Component Projection Gizmo at Polarizer Faces ---
function addArrow3D(
  parent: THREE.Group,
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  color: number,
  shaftRadius = 0.02,
) {
  if (length < 0.035) return;
  const norm = dir.clone().normalize();
  const headLen = Math.min(0.16, length * 0.34);
  const shaftLen = Math.max(0.01, length - headLen);

  const mat = new THREE.MeshBasicMaterial({ color });
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 10),
    mat,
  );
  const head = new THREE.Mesh(
    new THREE.ConeGeometry(shaftRadius * 2.5, headLen, 12),
    mat,
  );

  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), norm);
  shaft.quaternion.copy(q);
  shaft.position.copy(origin).addScaledVector(norm, shaftLen * 0.5);

  head.quaternion.copy(q);
  head.position.copy(origin).addScaledVector(norm, shaftLen + headLen * 0.5);

  parent.add(shaft, head);
}

function rebuildProjectionGizmos() {
  clearGroup(projectionGroup);
  if (!showProjection.value) return;

  const xs = POLARIZER_POSITIONS[polarizerCount.value];
  const m = stageMetrics.value;
  const angles = [theta1.value, theta2.value, theta3.value];

  const drawDecompAt = (xPos: number, prevAngleDeg: number, prevE: number, axisAngleDeg: number) => {
    if (prevE < 0.02) return;
    const planeX = xPos - 0.16;
    const origin = new THREE.Vector3(planeX, BEAM_Y, 0);
    const scale = 1.05;

    const ePrevDir = axisDir3D(prevAngleDeg);
    const pDir = axisDir3D(axisAngleDeg);
    const perpDir = new THREE.Vector3(0, -pDir.z, pDir.y); // rotated +90° in YZ

    const cosVal = ePrevDir.dot(pDir);
    const sinVal = ePrevDir.dot(perpDir);

    const lenPrev = prevE * scale;
    const lenPar = Math.abs(cosVal) * lenPrev;
    const lenPerp = Math.abs(sinVal) * lenPrev;

    const parDir = cosVal >= 0 ? pDir : pDir.clone().negate();
    const blkDir = sinVal >= 0 ? perpDir : perpDir.clone().negate();

    // Tip positions
    const tipPrev = origin.clone().addScaledVector(ePrevDir, lenPrev);
    const tipPar = origin.clone().addScaledVector(parDir, lenPar);
    const tipPerp = origin.clone().addScaledVector(blkDir, lenPerp);

    // Incoming E vector (amber-gold)
    addArrow3D(projectionGroup, origin, ePrevDir, lenPrev, 0xfef08a, 0.022);
    // Transmitted E∥ component (bright emerald)
    addArrow3D(projectionGroup, origin, parDir, lenPar, 0x34d399, 0.026);
    // Absorbed E⊥ component (rose-red)
    addArrow3D(projectionGroup, origin, blkDir, lenPerp, 0xfb7185, 0.018);

    // Dashed projection guide rectangle
    const dashGeo = new THREE.BufferGeometry().setFromPoints([tipPrev, tipPar]);
    const dashMat = new THREE.LineDashedMaterial({
      color: 0x34d399,
      dashSize: 0.07,
      gapSize: 0.05,
      transparent: true,
      opacity: 0.8,
    });
    const d1 = new THREE.Line(dashGeo, dashMat);
    d1.computeLineDistances();
    projectionGroup.add(d1);

    const dashGeo2 = new THREE.BufferGeometry().setFromPoints([tipPrev, tipPerp]);
    const d2 = new THREE.Line(
      dashGeo2,
      new THREE.LineDashedMaterial({
        color: 0xfb7185,
        dashSize: 0.07,
        gapSize: 0.05,
        transparent: true,
        opacity: 0.72,
      }),
    );
    d2.computeLineDistances();
    projectionGroup.add(d2);

    // Label showing cos(Δθ) factor
    if (showLabels3D.value) {
      const lbl = createStaticSpriteLabel(
        `cos${Math.abs(deltaAngleDeg(axisAngleDeg - prevAngleDeg)).toFixed(0)}° = ${Math.abs(cosVal).toFixed(2)}`,
        "#34d399",
        1.5,
      );
      lbl.position.set(planeX, BEAM_Y - POLARIZER_RADIUS - 0.36, 0);
      projectionGroup.add(lbl);
    }
  };

  // Decompose incoming linearly polarized light at P1
  if (incidentType.value === "polarized") {
    drawDecompAt(xs[0]!, incidentAngle.value, 1.0, angles[0]!);
  }
  // Decompose P1 → P2
  if (polarizerCount.value >= 2) {
    drawDecompAt(xs[1]!, angles[0]!, m.E1, angles[1]!);
  }
  // Decompose P2 → P3
  if (polarizerCount.value === 3) {
    drawDecompAt(xs[2]!, angles[1]!, m.E2, angles[2]!);
  }
}

// --- Paint Observation Screen Spot ---
function updateScreenTexture() {
  if (!screenCanvas || !screenCtx || !screenTexture) return;
  const ctx = screenCtx;
  const W = screenCanvas.width;
  const H = screenCanvas.height;
  const cx = W / 2;
  const cy = H / 2;

  ctx.fillStyle = "#040812";
  ctx.fillRect(0, 0, W, H);

  // Subtle concentric calibration rings
  ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
  ctx.lineWidth = 2;
  for (const r of [68, 136, 204]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx - 220, cy);
  ctx.lineTo(cx + 220, cy);
  ctx.moveTo(cx, cy - 220);
  ctx.lineTo(cx, cy + 220);
  ctx.stroke();

  const outI = stageMetrics.value.finalI;
  const outAngleDeg =
    polarizerCount.value === 1
      ? theta1.value
      : polarizerCount.value === 2
        ? theta2.value
        : theta3.value;
  const hex = activeBeamHex.value;
  const rgb = new THREE.Color(hex);
  const r255 = Math.round(rgb.r * 255);
  const g255 = Math.round(rgb.g * 255);
  const b255 = Math.round(rgb.b * 255);

  if (outI > 0.001) {
    // Perceived gamma boost so 12.5% paradox glow reads unmistakably vivid on screen
    const vis = Math.min(1, Math.pow(outI, 0.45));
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 178);
    grad.addColorStop(
      0,
      `rgba(${Math.round(r255 + (255 - r255) * vis * 0.72)}, ${Math.round(g255 + (255 - g255) * vis * 0.72)}, ${Math.round(b255 + (255 - b255) * vis * 0.72)}, ${Math.min(1, vis * 1.05)})`,
    );
    grad.addColorStop(0.32, `rgba(${r255}, ${g255}, ${b255}, ${vis * 0.78})`);
    grad.addColorStop(0.7, `rgba(${r255}, ${g255}, ${b255}, ${vis * 0.2})`);
    grad.addColorStop(1, `rgba(${r255}, ${g255}, ${b255}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 180, 0, Math.PI * 2);
    ctx.fill();

    // Subtle polarization direction indicator line inside spot
    const rad = degToRad(outAngleDeg);
    ctx.save();
    ctx.translate(cx, cy);
    // In screen plane facing -X: +Z is left, +Y is up → sin maps horizontally with negative sign
    const dx = -Math.sin(rad) * 145;
    const dy = -Math.cos(rad) * 145;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.22 + vis * 0.5})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(-dx, -dy);
    ctx.lineTo(dx, dy);
    ctx.stroke();
    ctx.restore();
  }

  // Intensity readout stamped at bottom of screen
  ctx.fillStyle = outI > 0.005 ? "#f8fafc" : "#fb7185";
  ctx.font = "bold 36px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.fillText(`I = ${(outI * 100).toFixed(1)}% I₀`, cx, H - 30);

  if (screenSpotLight) {
    screenSpotLight.intensity = outI > 0.001 ? 0.8 + Math.pow(outI, 0.5) * 3.6 : 0;
  }

  screenTexture.needsUpdate = true;
}

// --- Animate Travelling Transverse Wave Geometry ---
function updateWaveGeometry() {
  const m = stageMetrics.value;
  const k = (Math.PI * 2) / WAVE_WAVELENGTH;
  const phase = simTime * 4.2 * waveSpeed.value;
  const colorInt = activeBeamPreset.value.colorInt;

  const segAmps = [
    1.0,
    m.E1,
    m.E2,
    m.E3,
  ];
  const segIntensities = [
    1.0,
    m.I1,
    m.I2,
    m.I3,
  ];
  const segAngles = [
    incidentAngle.value,
    theta1.value,
    theta2.value,
    theta3.value,
  ];

  for (let s = 0; s < waveSegments.length; s++) {
    const seg = waveSegments[s]!;
    const ampRatio = segAmps[s] ?? 0;
    const intensity = segIntensities[s] ?? 0;
    const amp = ampRatio * WAVE_AMP_MAX;
    const angleDeg = segAngles[s] ?? 0;
    const visible = intensity > 0.0005;

    seg.group.visible = visible;
    if (!visible) continue;

    // Slight perceived gamma lift so 12.5% paradox wave still reads clearly!
    const opBoost = Math.min(1, Math.pow(intensity, 0.42));
    const coreMat = seg.coreBeam.material as THREE.MeshBasicMaterial;
    coreMat.color.setHex(colorInt);
    coreMat.opacity = seg.isUnpolarized ? 0.17 : 0.04 + 0.2 * opBoost;

    const len = seg.endX - seg.startX;

    if (seg.isUnpolarized) {
      for (let p = 0; p < seg.lines.length; p++) {
        const line = seg.lines[p]!;
        const pAngle = (p * 180) / UNPOL_PLANES;
        const dir = axisDir3D(pAngle);
        const attr = line.geometry.getAttribute("position") as THREE.BufferAttribute;
        const arr = attr.array as Float32Array;
        for (let i = 0; i < seg.numSamples; i++) {
          const t = i / (seg.numSamples - 1);
          const x = seg.startX + t * len;
          const val = Math.sin(k * x - phase + UNPOL_PHASES[p]!) * (WAVE_AMP_MAX * 0.72);
          arr[i * 3] = x;
          arr[i * 3 + 1] = BEAM_Y + dir.y * val;
          arr[i * 3 + 2] = dir.z * val;
        }
        attr.needsUpdate = true;
        const lmat = line.material as THREE.LineBasicMaterial;
        lmat.color.setHex(colorInt);
        lmat.opacity = 0.56;
      }

      // Cross-plane radial ticks along axis
      const vAttr = seg.vectorLines.geometry.getAttribute("position") as THREE.BufferAttribute;
      const vArr = vAttr.array as Float32Array;
      const barPairs = 18;
      let ptr = 0;
      for (let b = 0; b < barPairs; b++) {
        const t = (b + 0.5) / barPairs;
        const x = seg.startX + t * len;
        for (let sub = 0; sub < 2; sub++) {
          const pIdx = (b + sub * 3) % UNPOL_PLANES;
          const dir = axisDir3D((pIdx * 180) / UNPOL_PLANES);
          const val = Math.sin(k * x - phase + UNPOL_PHASES[pIdx]!) * (WAVE_AMP_MAX * 0.72);
          vArr[ptr++] = x;
          vArr[ptr++] = BEAM_Y;
          vArr[ptr++] = 0;
          vArr[ptr++] = x;
          vArr[ptr++] = BEAM_Y + dir.y * val;
          vArr[ptr++] = dir.z * val;
        }
      }
      vAttr.needsUpdate = true;
      (seg.vectorLines.material as THREE.LineBasicMaterial).color.setHex(colorInt);
    } else {
      const dir = axisDir3D(angleDeg);
      const bDir = new THREE.Vector3(0, -dir.z, dir.y);
      const line = seg.lines[0]!;
      const attr = line.geometry.getAttribute("position") as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < seg.numSamples; i++) {
        const t = i / (seg.numSamples - 1);
        const x = seg.startX + t * len;
        const val = Math.sin(k * x - phase) * amp;
        arr[i * 3] = x;
        arr[i * 3 + 1] = BEAM_Y + dir.y * val;
        arr[i * 3 + 2] = dir.z * val;
      }
      attr.needsUpdate = true;
      const lmat = line.material as THREE.LineBasicMaterial;
      lmat.color.setHex(colorInt);
      lmat.opacity = 0.28 + 0.72 * opBoost;

      // B-field perpendicular wave
      if (seg.bLine) {
        seg.bLine.visible = showBField.value;
        if (showBField.value) {
          const bAttr = seg.bLine.geometry.getAttribute("position") as THREE.BufferAttribute;
          const bArr = bAttr.array as Float32Array;
          for (let i = 0; i < seg.numSamples; i++) {
            const t = i / (seg.numSamples - 1);
            const x = seg.startX + t * len;
            const val = Math.sin(k * x - phase) * amp * 0.78;
            bArr[i * 3] = x;
            bArr[i * 3 + 1] = BEAM_Y + bDir.y * val;
            bArr[i * 3 + 2] = bDir.z * val;
          }
          bAttr.needsUpdate = true;
          (seg.bLine.material as THREE.LineBasicMaterial).opacity = 0.22 + 0.56 * opBoost;
        }
      }

      // Envelope guide rails
      if (seg.envelopeTop && seg.envelopeBot) {
        seg.envelopeTop.visible = showEnvelope.value;
        seg.envelopeBot.visible = showEnvelope.value;
        if (showEnvelope.value) {
          const tAttr = seg.envelopeTop.geometry.getAttribute("position") as THREE.BufferAttribute;
          const bAttr = seg.envelopeBot.geometry.getAttribute("position") as THREE.BufferAttribute;
          tAttr.setXYZ(0, seg.startX, BEAM_Y + dir.y * amp, dir.z * amp);
          tAttr.setXYZ(1, seg.endX, BEAM_Y + dir.y * amp, dir.z * amp);
          bAttr.setXYZ(0, seg.startX, BEAM_Y - dir.y * amp, -dir.z * amp);
          bAttr.setXYZ(1, seg.endX, BEAM_Y - dir.y * amp, -dir.z * amp);
          tAttr.needsUpdate = true;
          bAttr.needsUpdate = true;
          (seg.envelopeTop.material as THREE.LineBasicMaterial).color.setHex(colorInt);
          (seg.envelopeBot.material as THREE.LineBasicMaterial).color.setHex(colorInt);
          (seg.envelopeTop.material as THREE.LineBasicMaterial).opacity = 0.14 + 0.24 * opBoost;
          (seg.envelopeBot.material as THREE.LineBasicMaterial).opacity = 0.14 + 0.24 * opBoost;
        }
      }

      // Vertical electric-field ribbon ticks
      const vAttr = seg.vectorLines.geometry.getAttribute("position") as THREE.BufferAttribute;
      const vArr = vAttr.array as Float32Array;
      const barCount = 26;
      for (let b = 0; b < barCount; b++) {
        const t = (b + 0.5) / barCount;
        const x = seg.startX + t * len;
        const val = Math.sin(k * x - phase) * amp;
        const ptr = b * 6;
        vArr[ptr] = x;
        vArr[ptr + 1] = BEAM_Y;
        vArr[ptr + 2] = 0;
        vArr[ptr + 3] = x;
        vArr[ptr + 4] = BEAM_Y + dir.y * val;
        vArr[ptr + 5] = dir.z * val;
      }
      vAttr.needsUpdate = true;
      const vmat = seg.vectorLines.material as THREE.LineBasicMaterial;
      vmat.color.setHex(colorInt);
      vmat.opacity = 0.2 + 0.6 * opBoost;
    }
  }
}

// --- Direct 3D Polarizer Ring Dragging ---
function updatePointerNDC(e: PointerEvent) {
  if (!canvasRef.value) return;
  const rect = canvasRef.value.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function hitTestPolarizer(e: PointerEvent): number {
  if (!camera || polarizerRigs.length === 0) return -1;
  updatePointerNDC(e);
  raycaster.setFromCamera(pointerNDC, camera);
  const targets = polarizerRigs.map((r) => r.hitDisc);
  const hits = raycaster.intersectObjects(targets, false);
  if (hits.length === 0) return -1;
  return (hits[0]!.object.userData.polarizerIdx as number) ?? -1;
}

function computePointerAngleDeg(xPlane: number, e: PointerEvent): number | null {
  if (!camera) return null;
  updatePointerNDC(e);
  raycaster.setFromCamera(pointerNDC, camera);
  dragPlane.set(new THREE.Vector3(1, 0, 0), -xPlane);
  if (!raycaster.ray.intersectPlane(dragPlane, planeIntersect)) return null;
  const dy = planeIntersect.y - BEAM_Y;
  const dz = planeIntersect.z;
  return (Math.atan2(dz, dy) * 180) / Math.PI;
}

function onCanvasPointerDown(e: PointerEvent) {
  if (e.button !== 0) return;
  const idx = hitTestPolarizer(e);
  if (idx < 0) return;
  const xPos = POLARIZER_POSITIONS[polarizerCount.value][idx]!;
  const pointerAng = computePointerAngleDeg(xPos, e);
  if (pointerAng === null) return;

  isDraggingPolarizer.value = true;
  draggedPolarizerIdx = idx;
  const currentDeg = idx === 0 ? theta1.value : idx === 1 ? theta2.value : theta3.value;
  dragStartAngleOffset = currentDeg - pointerAng;
  if (controls) controls.enabled = false;
  canvasRef.value?.setPointerCapture(e.pointerId);
}

function onCanvasPointerMove(e: PointerEvent) {
  if (!isDraggingPolarizer.value || draggedPolarizerIdx < 0) {
    isHoveringPolarizer.value = hitTestPolarizer(e) >= 0;
    return;
  }
  const xPos = POLARIZER_POSITIONS[polarizerCount.value][draggedPolarizerIdx]!;
  const pointerAng = computePointerAngleDeg(xPos, e);
  if (pointerAng === null) return;
  const newDeg = Math.round(normalizeAxisDeg(pointerAng + dragStartAngleOffset));
  if (draggedPolarizerIdx === 0) theta1.value = newDeg;
  else if (draggedPolarizerIdx === 1) theta2.value = newDeg;
  else theta3.value = newDeg;
}

function onCanvasPointerUp(e: PointerEvent) {
  if (!isDraggingPolarizer.value) return;
  isDraggingPolarizer.value = false;
  draggedPolarizerIdx = -1;
  if (controls) controls.enabled = true;
  try {
    canvasRef.value?.releasePointerCapture(e.pointerId);
  } catch {
    // ignore if already released
  }
}

// --- Camera & Three.js Initialization ---
function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.1, 1.2 / Math.max(0.45, aspect)) : 1;
  camera.position.set(-1.6, 5.2, 13.8 * aspectScale);
  controls.target.set(-0.5, BEAM_Y - 0.1, 0);
  controls.update();
}

function initThree() {
  if (!canvasContainer.value || !canvasRef.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07101f);
  scene.fog = new THREE.Fog(0x07101f, 22, 48);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);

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
  controls.minDistance = 4;
  controls.maxDistance = 32;
  controls.maxPolarAngle = Math.PI * 0.49;

  // Lighting
  scene.add(new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 0.95));
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.65);
  dirLight.position.set(4, 10, 8);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 30;
  dirLight.shadow.camera.left = -12;
  dirLight.shadow.camera.right = 12;
  dirLight.shadow.camera.top = 10;
  dirLight.shadow.camera.bottom = -10;
  scene.add(dirLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.5);
  rimLight.position.set(-10, 5, -6);
  scene.add(rimLight);

  buildStaticBench();
  rebuildOpticalAssembly();
  resetCameraView();

  canvasRef.value.addEventListener("pointerdown", onCanvasPointerDown);
  window.addEventListener("pointermove", onCanvasPointerMove);
  window.addEventListener("pointerup", onCanvasPointerUp);
}

// --- Render Loop ---
function renderLoop(now: number) {
  animFrameId = requestAnimationFrame(renderLoop);
  const dt = lastFrameTime ? Math.min(0.05, (now - lastFrameTime) / 1000) : 1 / 60;
  lastFrameTime = now;

  if (!isPaused.value) {
    simTime += dt;
    updateWaveGeometry();
  }

  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// --- Sidebar Resizing & Window Resize ---
function clampSidebarWidth(width: number): number {
  const maxDynamic = Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH);
  return Math.min(Math.max(width, MIN_SIDEBAR_WIDTH), Math.min(MAX_SIDEBAR_WIDTH, maxDynamic));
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

function onSidebarResizeMove(e: MouseEvent) {
  if (!isResizingSidebar) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleWindowResize();
}

function stopResize() {
  isResizingSidebar = false;
  document.body.style.cursor = "";
  window.removeEventListener("mousemove", onSidebarResizeMove);
  window.removeEventListener("mouseup", stopResize);
}

function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizingSidebar = true;
  document.body.style.cursor = "col-resize";
  window.addEventListener("mousemove", onSidebarResizeMove);
  window.addEventListener("mouseup", stopResize);
}

// --- Reactive Watchers ---
watch(
  [theta1, theta2, theta3, incidentAngle, beamColorId, showProjection, showLabels3D],
  () => {
    syncPolarizerAnglesAndLabels();
    rebuildProjectionGizmos();
    updateScreenTexture();
    updateWaveGeometry();
    updateChart();
  },
);

watch(incidentType, () => {
  rebuildOpticalAssembly();
  updateChart();
});

watch([showBField, showEnvelope], () => {
  updateWaveGeometry();
});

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

// --- Lifecycle ---
onMounted(() => {
  isClient.value = true;
  nextTick(() => {
    initThree();
    initChart();
    window.addEventListener("resize", handleWindowResize);
    lastFrameTime = performance.now();
    animFrameId = requestAnimationFrame(renderLoop);
  });
});

onBeforeUnmount(() => {
  if (animFrameId !== null) cancelAnimationFrame(animFrameId);
  window.removeEventListener("resize", handleWindowResize);
  window.removeEventListener("pointermove", onCanvasPointerMove);
  window.removeEventListener("pointerup", onCanvasPointerUp);
  stopResize();
  canvasRef.value?.removeEventListener("pointerdown", onCanvasPointerDown);

  clearGroup(sourceGroup);
  clearGroup(polarizersGroup);
  clearGroup(wavesGroup);
  clearGroup(projectionGroup);
  clearGroup(screenGroup);
  screenTexture?.dispose();
  controls?.dispose();
  renderer?.dispose();
  chartInstance?.destroy();

  scene = null;
  camera = null;
  renderer = null;
  controls = null;
  chartInstance = null;
});
</script>

<style scoped>
.collapse-title {
  min-height: 2.25rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
}
</style>
