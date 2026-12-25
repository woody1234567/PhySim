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
          isDraggingProbe
            ? 'cursor-grabbing'
            : isHoveringScreen
              ? 'cursor-ew-resize'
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
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[58%] sm:max-w-none sm:min-w-[244px]"
        >
          <div
            class="font-bold tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm"
            :style="{ color: activeColorHex }"
          >
            <Icon
              name="lucide:scan-barcode"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ activeElementLabel }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-slate-200">
            <span>λ</span>
            <span class="flex items-center gap-1.5">
              <span
                class="inline-block h-2 w-2 rounded-full border border-white/30"
                :style="{ background: activeSwatchCss }"
              ></span>
              {{
                lightMode === "white"
                  ? ui.whiteLightShort
                  : `${wavelengthNm.toFixed(0)} nm`
              }}
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-cyan-300">
            <span>{{ hudPrimaryLabel }}</span>
            <span>{{ hudPrimaryValue }}</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-amber-300">
              <span>{{
                opticalElement === "single"
                  ? "a / L"
                  : opticalElement === "double"
                    ? "a / d / L"
                    : "N / d / L"
              }}</span>
              <span v-if="opticalElement === 'single'">
                {{ effectiveSlitWidthMm.toFixed(3) }} mm /
                {{ screenDistM.toFixed(2) }} m
              </span>
              <span v-else-if="opticalElement === 'double'">
                {{ effectiveSlitWidthMm.toFixed(3) }} /
                {{ slitSepMm.toFixed(3) }} mm / {{ screenDistM.toFixed(2) }} m
              </span>
              <span v-else>
                {{ gratingN }} / {{ (gratingSpacingMm * 1000).toFixed(0) }} μm /
                {{ screenDistM.toFixed(2) }} m
              </span>
            </div>
            <div
              v-if="opticalElement === 'single' && lightMode === 'mono'"
              class="flex justify-between gap-4 text-sky-300"
            >
              <span>W₀ : W₁</span>
              <span>
                {{ centralWidthMm.toFixed(1) }} :
                {{ firstSideWidthMm.toFixed(1) }} mm (2:1)
              </span>
            </div>
            <div class="flex justify-between gap-4 text-emerald-300">
              <span>y / I/I₀</span>
              <span>
                {{ probeYMm >= 0 ? "+" : "" }}{{ probeYMm.toFixed(1) }} mm ·
                {{ (probeStats.intensity * 100).toFixed(1) }}%
              </span>
            </div>
          </div>
        </div>

        <!-- Top Right Quick Action Pills -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[42%] sm:max-w-none"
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
            <span class="hidden sm:inline">{{
              isPaused ? ui.resume : ui.pause
            }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showRuler
                ? 'btn-accent border-accent'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleRulerTitle"
            @click="showRuler = !showRuler"
          >
            <Icon name="lucide:ruler" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.rulerShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showWavelets
                ? 'btn-primary border-primary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleWaveletsTitle"
            @click="showWavelets = !showWavelets"
          >
            <Icon name="lucide:waves" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden md:inline">{{ ui.waveletsShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/75 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.screenViewTitle"
            @click="focusScreenView"
          >
            <Icon name="lucide:scan-line" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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
          <Icon
            name="lucide:move-horizontal"
            class="h-3.5 w-3.5 text-amber-400"
          />
          <span>{{ ui.dragProbeHint }}</span>
        </div>

        <!-- Fringe State Pill -->
        <div
          class="rounded-xl backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[10px] sm:text-xs shadow-lg border flex items-center gap-1.5 max-w-full sm:mx-auto font-semibold"
          :class="probeBadgeClass"
        >
          <Icon :name="probeBadgeIcon" class="h-3.5 w-3.5 shrink-0" />
          <span class="truncate">{{ probeBadgeText }}</span>
        </div>

        <!-- Compact Legend -->
        <div
          class="hidden md:flex items-center gap-2.5 rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-3 py-1.5 text-[11px] border border-white/10 shadow-lg self-start sm:self-end sm:ml-auto"
        >
          <span
            v-if="showRuler && lightMode === 'mono'"
            class="flex items-center gap-1 text-cyan-300"
          >
            <span class="inline-block h-1 w-3 rounded bg-cyan-300"></span>
            2λL/a
          </span>
          <span
            v-if="showRuler && lightMode === 'mono'"
            class="flex items-center gap-1 text-amber-300"
          >
            <span class="inline-block h-1 w-3 rounded bg-amber-300"></span>
            λL/a
          </span>
          <span
            v-if="opticalElement !== 'single' && showEnvelope"
            class="flex items-center gap-1 text-sky-300"
          >
            <span
              class="inline-block h-0.5 w-3 border-t-2 border-dashed border-sky-300"
            ></span>
            sinc²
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
              <Icon name="lucide:scan-barcode" class="h-5 w-5 text-primary" />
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
                  formula="a \sin\theta = m\lambda \quad (m = \pm 1, \pm 2, \dots)"
                />
              </div>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="\Delta y_{\text{central}} = \frac{2\lambda L}{a} = 2\,\Delta y_{\text{other}}, \qquad I(\theta) = I_0 \left(\frac{\sin\beta}{\beta}\right)^2"
                />
              </div>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="\beta = \frac{\pi a \sin\theta}{\lambda}, \qquad I_N(\theta) = I_0 \left(\frac{\sin(N\alpha)}{N\sin\alpha}\right)^2 \left(\frac{\sin\beta}{\beta}\right)^2"
                />
              </div>
              <p class="text-xs text-base-content/75">
                {{ ui.helpEquationNote }}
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

      <!-- Collapsible Panels Container -->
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
            <Icon
              name="lucide:sliders-horizontal"
              class="h-4 w-4 text-primary"
            />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Optical Element Mode Switcher -->
            <div class="space-y-1">
              <div class="text-xs font-semibold text-base-content/80">
                {{ ui.opticalElementLabel }}
              </div>
              <div class="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0 px-1.5"
                  :class="
                    opticalElement === 'single' ? 'btn-primary' : 'btn-outline'
                  "
                  @click="setOpticalElement('single')"
                >
                  {{ ui.modeSingle }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0 px-1.5"
                  :class="
                    opticalElement === 'double' ? 'btn-primary' : 'btn-outline'
                  "
                  @click="setOpticalElement('double')"
                >
                  {{ ui.modeDouble }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0 px-1.5"
                  :class="
                    opticalElement === 'grating' ? 'btn-primary' : 'btn-outline'
                  "
                  @click="setOpticalElement('grating')"
                >
                  {{ ui.modeGrating }}
                </button>
              </div>
            </div>

            <!-- Grating Slit Count N -->
            <div v-if="opticalElement === 'grating'" class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-semibold text-base-content/80">{{
                  ui.gratingCountLabel
                }}</span>
                <span class="font-mono text-primary font-bold"
                  >N = {{ gratingN }}</span
                >
              </div>
              <div class="grid grid-cols-4 gap-1">
                <button
                  v-for="nOpt in gratingNOptions"
                  :key="nOpt"
                  type="button"
                  class="btn btn-sm lg:btn-xs h-7 lg:h-6 min-h-0 font-mono"
                  :class="gratingN === nOpt ? 'btn-secondary' : 'btn-outline'"
                  @click="gratingN = nOpt"
                >
                  {{ nOpt }}
                </button>
              </div>
            </div>

            <!-- Light Source Switcher -->
            <div class="space-y-1">
              <div class="text-xs font-semibold text-base-content/80">
                {{ ui.lightSourceLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0 gap-1"
                  :class="lightMode === 'mono' ? 'btn-info' : 'btn-outline'"
                  @click="lightMode = 'mono'"
                >
                  <Icon name="lucide:zap" class="h-3.5 w-3.5" />
                  {{ ui.lightMono }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0 gap-1"
                  :class="
                    lightMode === 'white'
                      ? 'bg-gradient-to-r from-violet-500 via-emerald-400 to-rose-500 text-slate-950 border-white/40 font-bold'
                      : 'btn-outline'
                  "
                  @click="lightMode = 'white'"
                >
                  <Icon name="lucide:rainbow" class="h-3.5 w-3.5" />
                  {{ ui.lightWhite }}
                </button>
              </div>
            </div>

            <!-- Wavelength Slider (Monochromatic) -->
            <div v-if="lightMode === 'mono'" class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-semibold text-base-content/80">{{
                  ui.wavelengthLabel
                }}</span>
                <span
                  class="font-mono font-bold px-1.5 py-0.5 rounded bg-base-200 flex items-center gap-1"
                >
                  <span
                    class="inline-block h-2.5 w-2.5 rounded-full border border-black/20"
                    :style="{ backgroundColor: activeColorHex }"
                  ></span>
                  {{ wavelengthNm.toFixed(0) }} nm
                </span>
              </div>
              <input
                v-model.number="wavelengthNm"
                type="range"
                min="380"
                max="750"
                step="1"
                class="range range-sm lg:range-xs w-full"
                :style="{ background: spectrumGradientCss }"
              />
              <div class="grid grid-cols-6 gap-1 pt-0.5">
                <button
                  v-for="preset in spectralPresets"
                  :key="preset.nm"
                  type="button"
                  class="btn btn-xs h-6 min-h-0 px-0 font-mono text-[10px] border-white/10"
                  :class="
                    Math.abs(wavelengthNm - preset.nm) < 4
                      ? 'ring-2 ring-primary font-bold'
                      : 'opacity-85 hover:opacity-100'
                  "
                  :style="{
                    backgroundColor: wavelengthToHex(preset.nm),
                    color:
                      preset.nm >= 510 && preset.nm <= 600
                        ? '#0f172a'
                        : '#ffffff',
                  }"
                  @click="wavelengthNm = preset.nm"
                >
                  {{ preset.label }}
                </button>
              </div>
            </div>
            <div
              v-else
              class="rounded-lg bg-base-200 px-2.5 py-2 text-[11px] text-base-content/80 flex items-start gap-2"
            >
              <Icon
                name="lucide:sparkles"
                class="h-4 w-4 text-secondary shrink-0 mt-0.5"
              />
              <span>{{
                opticalElement === "grating"
                  ? ui.whiteLightGratingTip
                  : ui.whiteLightSlitTip
              }}</span>
            </div>

            <!-- Slit Width a -->
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-semibold text-base-content/80">{{
                  ui.slitWidthLabel
                }}</span>
                <span class="font-mono font-bold text-primary">
                  {{ (effectiveSlitWidthMm * 1000).toFixed(0) }} μm ({{
                    effectiveSlitWidthMm.toFixed(3)
                  }}
                  mm)
                </span>
              </div>
              <input
                v-model.number="slitWidthMm"
                type="range"
                :min="minSlitWidthMm"
                :max="maxSlitWidthMm"
                :step="opticalElement === 'grating' ? 0.002 : 0.005"
                class="range range-primary range-sm lg:range-xs w-full"
              />
              <div
                v-if="opticalElement === 'single'"
                class="text-[11px] text-base-content/65"
              >
                {{ ui.narrowerWiderTip }}
              </div>
            </div>

            <!-- Slit Spacing d (Double-Slit & Grating) -->
            <div v-if="opticalElement !== 'single'" class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-semibold text-base-content/80">{{
                  opticalElement === "grating"
                    ? ui.gratingSpacingLabel
                    : ui.slitSpacingLabel
                }}</span>
                <span class="font-mono font-bold text-secondary">
                  <template v-if="opticalElement === 'grating'">
                    {{ (gratingSpacingMm * 1000).toFixed(0) }} μm ({{
                      gratingLinesPerMm.toFixed(1)
                    }}
                    /mm)
                  </template>
                  <template v-else> {{ slitSepMm.toFixed(3) }} mm </template>
                </span>
              </div>
              <input
                v-if="opticalElement === 'double'"
                v-model.number="slitSepMm"
                type="range"
                min="0.08"
                max="0.40"
                step="0.01"
                class="range range-secondary range-sm lg:range-xs w-full"
              />
              <input
                v-else
                v-model.number="gratingSpacingMm"
                type="range"
                min="0.025"
                max="0.14"
                step="0.005"
                class="range range-secondary range-sm lg:range-xs w-full"
              />
            </div>

            <!-- Screen Distance L -->
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-semibold text-base-content/80">{{
                  ui.screenDistLabel
                }}</span>
                <span class="font-mono font-bold text-accent">
                  L = {{ screenDistM.toFixed(2) }} m
                </span>
              </div>
              <input
                v-model.number="screenDistM"
                type="range"
                min="0.6"
                max="3.0"
                step="0.05"
                class="range range-accent range-sm lg:range-xs w-full"
              />
            </div>

            <!-- Probe Position y -->
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-semibold text-base-content/80">{{
                  ui.probePosLabel
                }}</span>
                <span class="font-mono font-bold text-emerald-500">
                  y = {{ probeYMm >= 0 ? "+" : "" }}{{ probeYMm.toFixed(1) }} mm
                </span>
              </div>
              <input
                v-model.number="probeYMm"
                type="range"
                :min="-SCREEN_HALF_Y_MM"
                :max="SCREEN_HALF_Y_MM"
                step="0.2"
                class="range range-success range-sm lg:range-xs w-full"
              />
            </div>

            <!-- One-Click Width Ruler Highlight -->
            <button
              type="button"
              class="btn btn-sm lg:btn-xs w-full gap-1.5"
              :class="showRuler ? 'btn-accent' : 'btn-outline btn-accent'"
              @click="showRuler = !showRuler"
            >
              <Icon name="lucide:ruler" class="h-3.5 w-3.5" />
              <span>{{
                showRuler ? ui.hideRulerBtn : ui.showRulerBtn
              }}</span>
            </button>

            <!-- Display Options -->
            <div class="grid grid-cols-2 gap-1.5 pt-1 text-xs">
              <label
                class="label cursor-pointer justify-start gap-2 py-1 px-2 rounded-lg bg-base-200/70"
              >
                <input
                  v-model="showWavelets"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-primary"
                />
                <span class="truncate">{{ ui.waveletsShort }}</span>
              </label>
              <label
                class="label cursor-pointer justify-start gap-2 py-1 px-2 rounded-lg bg-base-200/70"
              >
                <input
                  v-model="showIntensity3D"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-secondary"
                />
                <span class="truncate">{{ ui.curve3DShort }}</span>
              </label>
              <label
                v-if="opticalElement !== 'single'"
                class="label cursor-pointer justify-start gap-2 py-1 px-2 rounded-lg bg-base-200/70"
              >
                <input
                  v-model="showEnvelope"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-info"
                />
                <span class="truncate">{{ ui.envelopeShort }}</span>
              </label>
              <label
                class="label cursor-pointer justify-start gap-2 py-1 px-2 rounded-lg bg-base-200/70"
              >
                <input
                  v-model="showOrderLabels"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-accent"
                />
                <span class="truncate">{{ ui.orderLabelsShort }}</span>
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
              <option value="intensity">{{ ui.chartOptIntensity }}</option>
              <option value="widthVsA">{{ ui.chartOptWidthVsA }}</option>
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
            <!-- Key Metrics Grid -->
            <div class="grid grid-cols-2 gap-1.5 text-xs">
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] text-base-content/65">
                  {{ ui.metricCentralWidth }}
                </div>
                <div class="font-mono font-bold text-cyan-500">
                  {{
                    lightMode === "mono"
                      ? `${centralWidthMm.toFixed(2)} mm`
                      : "—"
                  }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] text-base-content/65">
                  {{ ui.metricSideWidth }}
                </div>
                <div class="font-mono font-bold text-amber-500">
                  {{
                    lightMode === "mono"
                      ? `${firstSideWidthMm.toFixed(2)} mm`
                      : "—"
                  }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] text-base-content/65">
                  {{ ui.metricTheta }}
                </div>
                <div class="font-mono font-bold text-primary">
                  {{ probeStats.thetaDeg.toFixed(2) }}°
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] text-base-content/65">
                  {{ ui.metricIntensity }}
                </div>
                <div class="font-mono font-bold text-emerald-500">
                  {{ (probeStats.intensity * 100).toFixed(1) }}%
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] text-base-content/65">
                  {{ ui.metricBeta }}
                </div>
                <div class="font-mono font-bold">
                  {{
                    lightMode === "mono"
                      ? `${(probeStats.beta / Math.PI).toFixed(2)} π`
                      : "—"
                  }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200 p-2">
                <div class="text-[10px] text-base-content/65">
                  {{
                    opticalElement === "single"
                      ? ui.metricDarkOrder
                      : ui.metricPrincipalOrder
                  }}
                </div>
                <div class="font-mono font-bold">
                  {{
                    lightMode === "mono"
                      ? `m = ${probeOrderValue >= 0 ? "+" : ""}${probeOrderValue.toFixed(2)}`
                      : "—"
                  }}
                </div>
              </div>
            </div>

            <!-- Dark Fringes / Principal Maxima Reference Table -->
            <div v-if="lightMode === 'mono'" class="space-y-1">
              <div class="text-[11px] font-semibold text-base-content/75">
                {{
                  opticalElement === "single"
                    ? ui.darkFringeTableTitle
                    : ui.principalMaxTableTitle
                }}
              </div>
              <div class="overflow-x-auto rounded-lg border border-base-300">
                <table class="table table-xs font-mono">
                  <thead>
                    <tr class="bg-base-200 text-[10px]">
                      <th>m</th>
                      <th>sin θ</th>
                      <th>θ (°)</th>
                      <th>y (mm)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="row in orderTableRows" :key="row.m">
                      <td class="font-bold">±{{ row.m }}</td>
                      <td>{{ row.sinTheta.toFixed(4) }}</td>
                      <td>±{{ row.thetaDeg.toFixed(2) }}°</td>
                      <td>
                        <span v-if="row.yMm <= SCREEN_HALF_Y_MM">
                          ±{{ row.yMm.toFixed(1) }}
                        </span>
                        <span v-else class="opacity-50">{{ ui.offScreen }}</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- Snapshot Log Controls -->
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
import type { Plugin } from "chart.js";

type OpticalElement = "single" | "double" | "grating";
type LightMode = "mono" | "white";
type MobilePanelTab = "control" | "chart" | "data";
type ChartMode = "intensity" | "widthVsA";

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface LogEntry {
  timeS: number;
  element: OpticalElement;
  gratingN: number;
  lightMode: LightMode;
  wavelengthNm: number;
  slitWidthMm: number;
  spacingMm: number;
  screenDistM: number;
  probeYMm: number;
  sinTheta: number;
  thetaDeg: number;
  betaRad: number;
  alphaRad: number;
  envelope: number;
  intensity: number;
  centralWidthMm: number;
  firstSideWidthMm: number;
}

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        title: "單狹縫繞射與繞射光柵",
        loadingEnv: "正在初始化 3D 光學實驗台…",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "參數控制",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        opticalElementLabel: "光學元件（對照比較）",
        modeSingle: "單狹縫",
        modeDouble: "雙狹縫",
        modeGrating: "繞射光柵",
        gratingCountLabel: "光柵縫數 N",
        lightSourceLabel: "光源模式",
        lightMono: "單色光",
        lightWhite: "白光色散",
        whiteLightShort: "白光",
        wavelengthLabel: "波長 λ",
        slitWidthLabel: "狹縫寬度 a",
        slitSpacingLabel: "雙狹縫間距 d",
        gratingSpacingLabel: "光柵常數 d",
        screenDistLabel: "光屏距離 L",
        probePosLabel: "量測探針位置 y",
        narrowerWiderTip: "提示：狹縫越窄，中央亮帶反而越寬（W₀ = 2λL/a）！",
        whiteLightGratingTip:
          "白光經過光柵後，各波長主極大角度不同（d sinθ = mλ），展開成銳利的彩色光譜；m = 0 仍為白光中央亮紋。",
        whiteLightSlitTip:
          "白光中央亮帶中心重疊呈現白色，外側因紅光繞射角大於紫光而出現彩虹邊緣。",
        rulerShort: "量尺",
        toggleRulerTitle: "開關中央亮帶 2λL/a vs 第一亮帶 λL/a 量尺標註",
        showRulerBtn: "開啟 2λL/a vs λL/a 量尺標註",
        hideRulerBtn: "隱藏 2λL/a vs λL/a 量尺標註",
        waveletsShort: "惠更斯波前",
        toggleWaveletsTitle: "開關惠更斯子波扇形波前",
        curve3DShort: "3D 強度曲線",
        envelopeShort: "sinc² 包絡線",
        orderLabelsShort: "級數標記",
        screenViewTitle: "正視光屏條紋",
        resetCameraTitle: "重置相機視角",
        helpTitle: "物理原理說明",
        pause: "暫停",
        resume: "繼續",
        resetBtn: "重置模擬",
        dragResizeTitle: "拖曳調整側欄寬度",
        dragProbeHint: "在光屏上左右拖曳探針，即時量測位置與光強",
        helpModalTitle: "單狹縫繞射與繞射光柵 — 物理說明",
        helpOverview:
          "本模擬在同一座 3D 光學實驗台上並置「單狹縫繞射」、「楊氏雙狹縫干涉」與「多縫繞射光柵（N = 3, 5, 10, 50）」。透過真實 SI 單位的繞射強度公式與惠更斯子波扇形波前，讓學生直觀破解「狹縫越窄光點越窄」的迷思，並觀察多縫光柵如何將白光色散成多級銳利光譜。",
        helpEquationsTitle: "核心物理公式",
        helpEquationNote:
          "在小角度近似（sinθ ≈ y/L）下，單狹縫暗紋位置為 yₘ = ±mλL/a（m = ±1, ±2, …），因此中央亮帶寬度為 2λL/a，恰好是其他亮帶寬度 λL/a 的 2 倍。光柵主極大條件為 d sinθ = mλ，縫數 N 越大，亮紋越銳利、次極大越微弱。",
        helpKeyInsightTitle: "觀察重點",
        helpInsight1:
          "窄縫迷思：將單狹縫寬度 a 調小，觀察光屏上的中央亮帶與 2λL/a 量尺顯著變寬。",
        helpInsight2:
          "單雙狹縫對照：切換至雙狹縫模式並開啟 sinc² 包絡線，觀察干涉亮紋被單狹縫繞射包絡線調變（若 d/a 為整數會出現缺級）。",
        helpInsight3:
          "白光光柵色散：切換至「繞射光柵 + 白光色散」，調高 N 至 50，觀察銳利的 m = ±1, ±2 連續彩色光譜（紫光在內、紅光在外）。",
        helpControlsTitle: "互動操作",
        helpControl1: "拖曳 3D 光屏上的垂直探針，或使用滑桿移動探針位置 y。",
        helpControl2: "點擊右上方「量尺」按鈕一鍵顯示中央亮帶 2λL/a 與第一亮帶 λL/a 對比。",
        helpControl3: "在「分析圖表」面板切換相對光強 I(y)/I₀ 或中央寬度 W₀(a) 雙曲線並匯出 CSV。",
        close: "關閉",
        chartOptIntensity: "相對光強 I(y) / I₀（含暗紋／主極大標示）",
        chartOptWidthVsA: "中央亮帶寬度 W₀ vs 縫寬 a（反比關係）",
        chartAxisY: "光屏位置 y (mm)",
        chartAxisI: "相對光強 I / I₀",
        chartAxisA: "縫寬 a (mm)",
        chartAxisW0: "中央亮帶寬度 W₀ (mm)",
        chartSubIntensity: "已標示 m = ±1, ±2, ±3 級數位置；開啟量尺可高亮 2λL/a 與 λL/a。",
        chartSubWidthVsA: "顯示 W₀ = 2λL/a 隨縫寬 a 的反比變化，橘色圓點為目前設定。",
        chartLabelIntensity: "相對光強 I/I₀",
        chartLabelEnvelope: "繞射包絡線 sinc²",
        chartLabelProbe: "探針位置",
        chartLabelW0Curve: "中央亮帶 2λL/a",
        chartLabelW1Curve: "其他亮帶 λL/a",
        chartLabelCurrent: "目前設定",
        exportChartCsv: "匯出圖表數據 CSV",
        metricCentralWidth: "中央亮帶 W₀ = 2λL/a",
        metricSideWidth: "第一亮帶 W₁ = λL/a",
        metricTheta: "繞射角 θ",
        metricIntensity: "相對光強 I/I₀",
        metricBeta: "相位參數 β",
        metricDarkOrder: "暗紋級數 a sinθ/λ",
        metricPrincipalOrder: "光柵級數 d sinθ/λ",
        darkFringeTableTitle: "單狹縫暗紋位置（a sinθ = mλ）",
        principalMaxTableTitle: "干涉／光柵主極大（d sinθ = mλ）",
        offScreen: "超出光屏",
        loggedFrames: "已記錄樣本",
        logSnapshot: "記錄",
        clearLogs: "清除",
        exportLogsCsv: "匯出實驗紀錄 CSV",
        hudCentralW: "W₀ = 2λL/a",
        hudFringeW: "Δy = λL/d",
        badgeCenter: "中央亮紋中心 (m = 0)",
        badgeDark: "接近暗紋 (m ≈ {m})",
        badgeBright: "接近主極大 (m ≈ {m})",
        badgeSideBright: "次亮帶區域",
        badgeWhite: "白光疊加 / 色散位置",
        badgeRegion: "過渡區域",
        canvasRulerW0: "W₀ = 2λL/a",
        canvasRulerW1: "W₁ = λL/a",
        canvasDarkPrefix: "暗",
        canvasOrderPrefix: "亮",
      }
    : {
        title: "Single-Slit Diffraction & Grating",
        loadingEnv: "Initializing 3D optical bench…",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        opticalElementLabel: "Optical Element (Compare)",
        modeSingle: "Single Slit",
        modeDouble: "Double Slit",
        modeGrating: "Grating",
        gratingCountLabel: "Grating Slit Count N",
        lightSourceLabel: "Light Source",
        lightMono: "Monochromatic",
        lightWhite: "White Light",
        whiteLightShort: "White",
        wavelengthLabel: "Wavelength λ",
        slitWidthLabel: "Slit Width a",
        slitSpacingLabel: "Slit Spacing d",
        gratingSpacingLabel: "Grating Pitch d",
        screenDistLabel: "Screen Distance L",
        probePosLabel: "Probe Position y",
        narrowerWiderTip:
          "Tip: A narrower slit makes the central bright band WIDER (W₀ = 2λL/a)!",
        whiteLightGratingTip:
          "White light disperses through the grating by d sinθ = mλ into sharp rainbow orders while m = 0 stays white.",
        whiteLightSlitTip:
          "The central maximum stays white while outer edges fringe into rainbows because red diffracts more than violet.",
        rulerShort: "Ruler",
        toggleRulerTitle:
          "Toggle central band 2λL/a vs first side band λL/a ruler overlay",
        showRulerBtn: "Show 2λL/a vs λL/a Ruler",
        hideRulerBtn: "Hide 2λL/a vs λL/a Ruler",
        waveletsShort: "Huygens",
        toggleWaveletsTitle: "Toggle Huygens secondary wavelet fan",
        curve3DShort: "3D Curve",
        envelopeShort: "sinc² Envelope",
        orderLabelsShort: "Order Marks",
        screenViewTitle: "Face observation screen",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Physics explanation",
        pause: "Pause",
        resume: "Resume",
        resetBtn: "Reset",
        dragResizeTitle: "Drag to resize sidebar",
        dragProbeHint: "Drag the vertical probe across the screen to inspect I(y)",
        helpModalTitle: "Single-Slit Diffraction & Grating — Physics Guide",
        helpOverview:
          "Compare single-slit diffraction, Young's double-slit interference, and multi-slit diffraction gratings (N = 3, 5, 10, 50) on one interactive 3D optical bench. Exact SI wave optics equations, animated Huygens wavelets, and a toggleable 2:1 width ruler directly resolve the classic misconception that narrower slits produce narrower beams.",
        helpEquationsTitle: "Core Equations",
        helpEquationNote:
          "In the small-angle regime (sinθ ≈ y/L), single-slit dark fringes lie at yₘ = ±mλL/a (m = ±1, ±2, …), making the central bright band 2λL/a — twice the width of side bright bands λL/a. For a grating with N slits spaced by d, principal maxima sharpen at d sinθ = mλ.",
        helpKeyInsightTitle: "Key Takeaways",
        helpInsight1:
          "Narrower-is-wider: decrease slit width a and watch the central band and 2λL/a caliper bracket expand dramatically.",
        helpInsight2:
          "Double-slit comparison: switch to Double Slit with the sinc² envelope enabled to see how diffraction modulates interference fringes (missing orders when d/a is an integer).",
        helpInsight3:
          "White-light dispersion: switch to Grating + White Light and increase N to 50 for razor-sharp m = ±1, ±2 spectra (violet inner, red outer).",
        helpControlsTitle: "Interactions",
        helpControl1: "Drag the glowing probe along the 3D screen or use the y slider.",
        helpControl2: "Use the Ruler button to highlight the 2λL/a central vs λL/a side band ratio.",
        helpControl3: "Switch between I(y)/I₀ and W₀(a) charts and export CSV datasets.",
        close: "Close",
        chartOptIntensity: "Relative Intensity I(y) / I₀ (with m markers)",
        chartOptWidthVsA: "Central Band Width W₀ vs Slit Width a",
        chartAxisY: "Screen Position y (mm)",
        chartAxisI: "Relative Intensity I / I₀",
        chartAxisA: "Slit Width a (mm)",
        chartAxisW0: "Central Band Width W₀ (mm)",
        chartSubIntensity:
          "Marks m = ±1, ±2, ±3 positions; enable Ruler to shade 2λL/a vs λL/a.",
        chartSubWidthVsA:
          "Plots the inverse hyperbola W₀ = 2λL/a; amber dot marks current setting.",
        chartLabelIntensity: "Intensity I/I₀",
        chartLabelEnvelope: "Envelope sinc²",
        chartLabelProbe: "Probe",
        chartLabelW0Curve: "Central band 2λL/a",
        chartLabelW1Curve: "Side band λL/a",
        chartLabelCurrent: "Current",
        exportChartCsv: "Export Chart CSV",
        metricCentralWidth: "Central W₀ = 2λL/a",
        metricSideWidth: "Side W₁ = λL/a",
        metricTheta: "Diffraction θ",
        metricIntensity: "Intensity I/I₀",
        metricBeta: "Phase β",
        metricDarkOrder: "Dark order a sinθ/λ",
        metricPrincipalOrder: "Order d sinθ/λ",
        darkFringeTableTitle: "Dark Fringes (a sinθ = mλ)",
        principalMaxTableTitle: "Principal Maxima (d sinθ = mλ)",
        offScreen: "Off screen",
        loggedFrames: "Logged samples",
        logSnapshot: "Log",
        clearLogs: "Clear",
        exportLogsCsv: "Export Logs CSV",
        hudCentralW: "W₀ = 2λL/a",
        hudFringeW: "Δy = λL/d",
        badgeCenter: "Central maximum (m = 0)",
        badgeDark: "Near dark fringe (m ≈ {m})",
        badgeBright: "Near principal max (m ≈ {m})",
        badgeSideBright: "Secondary bright band",
        badgeWhite: "White-light superposition / dispersion",
        badgeRegion: "Intermediate intensity",
        canvasRulerW0: "W₀ = 2λL/a",
        canvasRulerW1: "W₁ = λL/a",
        canvasDarkPrefix: "D",
        canvasOrderPrefix: "M",
      },
);

useHead({
  title: computed(() => `${ui.value.title} | PhySim`),
});

useSeoMeta({
  description: computed(() => ui.value.helpOverview),
});

// --- Layout & Responsive Constants ---
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const isClient = ref(false);
const showHelpModal = ref(false);

// --- Physical & Scene Constants ---
const SCREEN_HALF_Y_MM = 45; // ±45 mm observation screen
const LASER_X = -7.8;
const SLIT_X = -3.0;
const BEAM_Y = 1.05;
const SCREEN_HALF_W = 3.55; // maps ±SCREEN_HALF_Y_MM along Three.js Z axis
const SCREEN_HEIGHT = 2.4;
const SCREEN_BOTTOM_Y = 0.28;
const CURVE_BASE_Y = SCREEN_BOTTOM_Y + SCREEN_HEIGHT + 0.22;
const CURVE_MAX_HEIGHT = 1.7;

const gratingNOptions = [3, 5, 10, 50] as const;

const spectralPresets = [
  { nm: 405, label: "405" },
  { nm: 473, label: "473" },
  { nm: 532, label: "532" },
  { nm: 589, label: "589" },
  { nm: 633, label: "633" },
  { nm: 680, label: "680" },
];

// --- Wavelength to RGB (Dan Bruton approximation) ---
function wavelengthToRGB(nm: number): RGB {
  let r = 0;
  let g = 0;
  let b = 0;
  if (nm >= 380 && nm < 440) {
    r = -(nm - 440) / (440 - 380);
    b = 1;
  } else if (nm >= 440 && nm < 490) {
    g = (nm - 440) / (490 - 440);
    b = 1;
  } else if (nm >= 490 && nm < 510) {
    g = 1;
    b = -(nm - 510) / (510 - 490);
  } else if (nm >= 510 && nm < 580) {
    r = (nm - 510) / (580 - 510);
    g = 1;
  } else if (nm >= 580 && nm < 645) {
    r = 1;
    g = -(nm - 645) / (645 - 580);
  } else if (nm >= 645 && nm <= 750) {
    r = 1;
  }

  let factor = 1;
  if (nm >= 380 && nm < 420) {
    factor = 0.35 + (0.65 * (nm - 380)) / (420 - 380);
  } else if (nm >= 680 && nm <= 750) {
    factor = 0.35 + (0.65 * (750 - nm)) / (750 - 680);
  }

  const gamma = 0.8;
  return {
    r: r > 0 ? Math.pow(r * factor, gamma) : 0,
    g: g > 0 ? Math.pow(g * factor, gamma) : 0,
    b: b > 0 ? Math.pow(b * factor, gamma) : 0,
  };
}

function rgbToHex(rgb: RGB): string {
  const c = (v: number) =>
    Math.min(255, Math.max(0, Math.round(v * 255)))
      .toString(16)
      .padStart(2, "0");
  return `#${c(rgb.r)}${c(rgb.g)}${c(rgb.b)}`;
}

function wavelengthToHex(nm: number): string {
  return rgbToHex(wavelengthToRGB(nm));
}

// White-light spectral sampling (dense enough for crisp N=50 grating rainbows)
const WHITE_SAMPLES: Array<{ nm: number; rgb: RGB }> = [];
for (let nm = 400; nm <= 690; nm += 10) {
  WHITE_SAMPLES.push({ nm, rgb: wavelengthToRGB(nm) });
}
const WHITE_NORM: RGB = (() => {
  let r = 0;
  let g = 0;
  let b = 0;
  for (const s of WHITE_SAMPLES) {
    r += s.rgb.r;
    g += s.rgb.g;
    b += s.rgb.b;
  }
  return {
    r: Math.max(0.001, r),
    g: Math.max(0.001, g),
    b: Math.max(0.001, b),
  };
})();

// --- Reactive Simulation State ---
const opticalElement = ref<OpticalElement>("single");
const gratingN = ref<number>(10);
const lightMode = ref<LightMode>("mono");
const wavelengthNm = ref(532);
const slitWidthMm = ref(0.06);
const slitSepMm = ref(0.24);
const gratingSpacingMm = ref(0.05);
const screenDistM = ref(1.5);
const probeYMm = ref(0);

const showRuler = ref(true);
const showWavelets = ref(true);
const showIntensity3D = ref(true);
const showEnvelope = ref(true);
const showOrderLabels = ref(true);
const isPaused = ref(false);
const selectedChartMode = ref<ChartMode>("intensity");

const isHoveringScreen = ref(false);
const isDraggingProbe = ref(false);
const simLogs = ref<LogEntry[]>([]);
let simTimeS = 0;

// Dynamic slit width bounds based on element type
const minSlitWidthMm = computed(() =>
  opticalElement.value === "grating" ? 0.004 : 0.02,
);
const maxSlitWidthMm = computed(() => {
  if (opticalElement.value === "single") return 0.25;
  if (opticalElement.value === "double") {
    return Math.max(
      0.02,
      Math.min(0.14, Math.floor(slitSepMm.value * 0.85 * 200) / 200),
    );
  }
  return Math.max(
    0.006,
    Math.min(0.06, Math.floor(gratingSpacingMm.value * 0.75 * 500) / 500),
  );
});

const effectiveSlitWidthMm = computed(() =>
  Math.min(maxSlitWidthMm.value, Math.max(minSlitWidthMm.value, slitWidthMm.value)),
);

const activeSpacingMm = computed(() =>
  opticalElement.value === "double"
    ? slitSepMm.value
    : opticalElement.value === "grating"
      ? gratingSpacingMm.value
      : effectiveSlitWidthMm.value,
);

const gratingLinesPerMm = computed(() => 1 / Math.max(0.001, gratingSpacingMm.value));

function setOpticalElement(next: OpticalElement) {
  opticalElement.value = next;
  if (next === "single") {
    slitWidthMm.value = Math.max(0.02, Math.min(0.25, 0.06));
  } else if (next === "double") {
    slitSepMm.value = 0.24;
    slitWidthMm.value = 0.06;
  } else {
    gratingSpacingMm.value = 0.05;
    slitWidthMm.value = 0.015;
  }
}

watch([slitSepMm, gratingSpacingMm], () => {
  if (slitWidthMm.value > maxSlitWidthMm.value) {
    slitWidthMm.value = maxSlitWidthMm.value;
  }
});

// --- Colors & UI Labels ---
const activeRGB = computed<RGB>(() =>
  lightMode.value === "white"
    ? { r: 0.96, g: 0.98, b: 1.0 }
    : wavelengthToRGB(wavelengthNm.value),
);

const activeColorHex = computed(() =>
  lightMode.value === "white" ? "#f1f5f9" : rgbToHex(activeRGB.value),
);

const spectrumGradientCss =
  "linear-gradient(to right, #6d28d9 0%, #3b82f6 20%, #06b6d4 32%, #22c55e 45%, #eab308 58%, #f97316 70%, #ef4444 88%, #7f1d1d 100%)";

const activeSwatchCss = computed(() =>
  lightMode.value === "white" ? spectrumGradientCss : activeColorHex.value,
);

const activeElementLabel = computed(() => {
  if (opticalElement.value === "single") return ui.value.modeSingle;
  if (opticalElement.value === "double") return ui.value.modeDouble;
  return `${ui.value.modeGrating} (N = ${gratingN.value})`;
});

// --- Exact Wave Optics Physics Engine ---
function sinc(x: number): number {
  if (Math.abs(x) < 1e-6) return 1;
  return Math.sin(x) / x;
}

function gratingFactor(alpha: number, n: number): number {
  const sinA = Math.sin(alpha);
  if (Math.abs(sinA) < 1e-6) return 1;
  const val = Math.sin(n * alpha) / (n * sinA);
  return val * val;
}

function sinThetaAt(yMm: number, lM: number): number {
  const yM = yMm * 1e-3;
  return yM / Math.sqrt(lM * lM + yM * yM);
}

function computeMonoAt(
  yMm: number,
  lambdaNm: number,
  element: OpticalElement,
  aMm: number,
  dMm: number,
  nSlits: number,
  lM: number,
) {
  const lambdaM = lambdaNm * 1e-9;
  const aM = aMm * 1e-3;
  const dM = dMm * 1e-3;
  const sinT = sinThetaAt(yMm, lM);
  const thetaDeg = (Math.asin(Math.max(-1, Math.min(1, sinT))) * 180) / Math.PI;
  const beta = (Math.PI * aM * sinT) / lambdaM;
  const envelope = Math.pow(sinc(beta), 2);
  const alpha = (Math.PI * dM * sinT) / lambdaM;

  let interference = 1;
  if (element === "double") {
    interference = Math.pow(Math.cos(alpha), 2);
  } else if (element === "grating") {
    interference = gratingFactor(alpha, nSlits);
  }

  return {
    sinTheta: sinT,
    thetaDeg,
    beta,
    alpha,
    envelope,
    interference,
    intensity: envelope * interference,
  };
}

function computeWhiteRGBAt(
  yMm: number,
  element: OpticalElement,
  aMm: number,
  dMm: number,
  nSlits: number,
  lM: number,
): { rgb: RGB; avgIntensity: number } {
  let r = 0;
  let g = 0;
  let b = 0;
  let sumI = 0;
  // Slightly boost grating dispersion brightness so thin N=50 peaks read vibrantly
  const gain = element === "grating" ? (nSlits >= 50 ? 3.2 : nSlits >= 10 ? 2.1 : 1.5) : 1.15;

  for (const s of WHITE_SAMPLES) {
    const res = computeMonoAt(yMm, s.nm, element, aMm, dMm, nSlits, lM);
    r += res.intensity * s.rgb.r;
    g += res.intensity * s.rgb.g;
    b += res.intensity * s.rgb.b;
    sumI += res.intensity;
  }

  return {
    rgb: {
      r: Math.min(1, (r / WHITE_NORM.r) * gain),
      g: Math.min(1, (g / WHITE_NORM.g) * gain),
      b: Math.min(1, (b / WHITE_NORM.b) * gain),
    },
    avgIntensity: sumI / WHITE_SAMPLES.length,
  };
}

// Perceptual tone map for screen fringes (shows faint secondary maxima clearly)
function displayIntensity(i: number): number {
  return Math.pow(Math.max(0, Math.min(1, i)), 0.48);
}

// Characteristic Widths
const centralWidthMm = computed(() => {
  const lambdaM = wavelengthNm.value * 1e-9;
  const aM = effectiveSlitWidthMm.value * 1e-3;
  return ((2 * lambdaM * screenDistM.value) / aM) * 1000;
});

const firstSideWidthMm = computed(() => centralWidthMm.value / 2);

const fringeSpacingMm = computed(() => {
  const lambdaM = wavelengthNm.value * 1e-9;
  const dM = activeSpacingMm.value * 1e-3;
  return ((lambdaM * screenDistM.value) / dM) * 1000;
});

const hudPrimaryLabel = computed(() =>
  opticalElement.value === "single" ? ui.value.hudCentralW : ui.value.hudFringeW,
);

const hudPrimaryValue = computed(() => {
  if (lightMode.value === "white") return ui.value.whiteLightShort;
  return opticalElement.value === "single"
    ? `${centralWidthMm.value.toFixed(2)} mm`
    : `${fringeSpacingMm.value.toFixed(2)} mm`;
});

const probeStats = computed(() => {
  if (lightMode.value === "white") {
    const res = computeWhiteRGBAt(
      probeYMm.value,
      opticalElement.value,
      effectiveSlitWidthMm.value,
      activeSpacingMm.value,
      gratingN.value,
      screenDistM.value,
    );
    const sinT = sinThetaAt(probeYMm.value, screenDistM.value);
    const thetaDeg = (Math.asin(Math.max(-1, Math.min(1, sinT))) * 180) / Math.PI;
    return {
      sinTheta: sinT,
      thetaDeg,
      beta: 0,
      alpha: 0,
      envelope: res.avgIntensity,
      interference: 1,
      intensity: Math.min(1, res.avgIntensity),
    };
  }
  return computeMonoAt(
    probeYMm.value,
    wavelengthNm.value,
    opticalElement.value,
    effectiveSlitWidthMm.value,
    activeSpacingMm.value,
    gratingN.value,
    screenDistM.value,
  );
});

const probeOrderValue = computed(() => {
  const lambdaM = wavelengthNm.value * 1e-9;
  const refM =
    (opticalElement.value === "single"
      ? effectiveSlitWidthMm.value
      : activeSpacingMm.value) * 1e-3;
  return (refM * probeStats.value.sinTheta) / lambdaM;
});

const probeBadgeInfo = computed(() => {
  if (lightMode.value === "white") {
    return {
      text: ui.value.badgeWhite,
      icon: "lucide:rainbow",
      cls: "bg-slate-900/80 text-sky-200 border-sky-400/40",
    };
  }
  const mVal = probeOrderValue.value;
  if (Math.abs(probeYMm.value) < 0.6) {
    return {
      text: ui.value.badgeCenter,
      icon: "lucide:sparkles",
      cls: "bg-cyan-950/85 text-cyan-200 border-cyan-400/50",
    };
  }
  const nearestInt = Math.round(mVal);
  if (opticalElement.value === "single") {
    if (nearestInt !== 0 && Math.abs(mVal - nearestInt) < 0.12) {
      return {
        text: ui.value.badgeDark.replace(
          "{m}",
          `${nearestInt > 0 ? "+" : ""}${nearestInt}`,
        ),
        icon: "lucide:minus-circle",
        cls: "bg-slate-900/90 text-rose-200 border-rose-400/50",
      };
    }
    if (probeStats.value.intensity > 0.015) {
      return {
        text: ui.value.badgeSideBright,
        icon: "lucide:sun",
        cls: "bg-amber-950/80 text-amber-200 border-amber-400/45",
      };
    }
  } else if (
    Math.abs(mVal - nearestInt) < 0.12 &&
    probeStats.value.intensity > 0.15
  ) {
    return {
      text: ui.value.badgeBright.replace(
        "{m}",
        `${nearestInt > 0 ? "+" : ""}${nearestInt}`,
      ),
      icon: "lucide:sparkles",
      cls: "bg-emerald-950/80 text-emerald-200 border-emerald-400/50",
    };
  }
  return {
    text: ui.value.badgeRegion,
    icon: "lucide:activity",
    cls: "bg-slate-900/80 text-slate-200 border-white/15",
  };
});

const probeBadgeText = computed(() => probeBadgeInfo.value.text);
const probeBadgeIcon = computed(() => probeBadgeInfo.value.icon);
const probeBadgeClass = computed(() => probeBadgeInfo.value.cls);

const orderTableRows = computed(() => {
  const lambdaM = wavelengthNm.value * 1e-9;
  const refM =
    (opticalElement.value === "single"
      ? effectiveSlitWidthMm.value
      : activeSpacingMm.value) * 1e-3;
  const rows: Array<{ m: number; sinTheta: number; thetaDeg: number; yMm: number }> = [];
  for (let m = 1; m <= 3; m++) {
    const s = (m * lambdaM) / refM;
    if (s >= 1) break;
    const thetaRad = Math.asin(s);
    const yMm = Math.tan(thetaRad) * screenDistM.value * 1000;
    rows.push({
      m,
      sinTheta: s,
      thetaDeg: (thetaRad * 180) / Math.PI,
      yMm,
    });
  }
  return rows;
});

const chartSubtitle = computed(() =>
  selectedChartMode.value === "intensity"
    ? ui.value.chartSubIntensity
    : ui.value.chartSubWidthVsA,
);

// Helper: map L (0.6–3.0 m) to Three.js screen X coordinate
function getScreenX(lM = screenDistM.value): number {
  return SLIT_X + 3.2 + ((lM - 0.6) / (3.0 - 0.6)) * 5.2;
}

function yMmToZ(yMm: number): number {
  return (yMm / SCREEN_HALF_Y_MM) * SCREEN_HALF_W;
}

function zToYMm(z: number): number {
  return Math.max(
    -SCREEN_HALF_Y_MM,
    Math.min(SCREEN_HALF_Y_MM, (z / SCREEN_HALF_W) * SCREEN_HALF_Y_MM),
  );
}

// --- Data Logging & CSV Export ---
function captureLogEntry(): LogEntry {
  const s = probeStats.value;
  return {
    timeS: Number(simTimeS.toFixed(2)),
    element: opticalElement.value,
    gratingN: opticalElement.value === "grating" ? gratingN.value : opticalElement.value === "double" ? 2 : 1,
    lightMode: lightMode.value,
    wavelengthNm: wavelengthNm.value,
    slitWidthMm: effectiveSlitWidthMm.value,
    spacingMm: activeSpacingMm.value,
    screenDistM: screenDistM.value,
    probeYMm: probeYMm.value,
    sinTheta: s.sinTheta,
    thetaDeg: s.thetaDeg,
    betaRad: s.beta,
    alphaRad: s.alpha,
    envelope: s.envelope,
    intensity: s.intensity,
    centralWidthMm: centralWidthMm.value,
    firstSideWidthMm: firstSideWidthMm.value,
  };
}

function logFrame(entry: LogEntry) {
  simLogs.value.push(entry);
  if (simLogs.value.length > 600) {
    simLogs.value.shift();
  }
}

function logCurrentSnapshot() {
  logFrame(captureLogEntry());
}

function clearLogs() {
  simLogs.value = [];
}

function downloadCSV(filename: string, csvContent: string) {
  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function exportLogsToCSV() {
  const rows = simLogs.value.length > 0 ? simLogs.value : [captureLogEntry()];
  const header =
    "time_s,element,N_slits,light_mode,wavelength_nm,slit_width_a_mm,spacing_d_mm,screen_distance_L_m,probe_y_mm,sin_theta,theta_deg,beta_rad,alpha_rad,envelope_sinc2,relative_intensity,central_width_2lambdaL_a_mm,side_width_lambdaL_a_mm";
  const lines = rows.map((r) =>
    [
      r.timeS.toFixed(2),
      r.element,
      r.gratingN,
      r.lightMode,
      r.wavelengthNm.toFixed(0),
      r.slitWidthMm.toFixed(4),
      r.spacingMm.toFixed(4),
      r.screenDistM.toFixed(3),
      r.probeYMm.toFixed(3),
      r.sinTheta.toFixed(6),
      r.thetaDeg.toFixed(3),
      r.betaRad.toFixed(4),
      r.alphaRad.toFixed(4),
      r.envelope.toFixed(5),
      r.intensity.toFixed(5),
      r.centralWidthMm.toFixed(3),
      r.firstSideWidthMm.toFixed(3),
    ].join(","),
  );
  downloadCSV(
    `single-slit-diffraction-log-${opticalElement.value}.csv`,
    [header, ...lines].join("\n"),
  );
}

function exportChartToCSV() {
  if (selectedChartMode.value === "widthVsA") {
    const header = "slit_width_a_mm,central_width_2lambdaL_a_mm,side_width_lambdaL_a_mm";
    const lines: string[] = [];
    for (let i = 0; i <= 80; i++) {
      const aMm = 0.02 + (0.23 * i) / 80;
      const w0 = ((2 * wavelengthNm.value * 1e-9 * screenDistM.value) / (aMm * 1e-3)) * 1000;
      lines.push(`${aMm.toFixed(4)},${w0.toFixed(3)},${(w0 / 2).toFixed(3)}`);
    }
    downloadCSV("diffraction-width-vs-a.csv", [header, ...lines].join("\n"));
    return;
  }

  const header = "y_mm,relative_intensity,envelope_sinc2";
  const lines: string[] = [];
  const samples = 360;
  for (let i = 0; i <= samples; i++) {
    const yMm = -SCREEN_HALF_Y_MM + (2 * SCREEN_HALF_Y_MM * i) / samples;
    const mono = computeMonoAt(
      yMm,
      wavelengthNm.value,
      opticalElement.value,
      effectiveSlitWidthMm.value,
      activeSpacingMm.value,
      gratingN.value,
      screenDistM.value,
    );
    const val =
      lightMode.value === "white"
        ? computeWhiteRGBAt(
            yMm,
            opticalElement.value,
            effectiveSlitWidthMm.value,
            activeSpacingMm.value,
            gratingN.value,
            screenDistM.value,
          ).avgIntensity
        : mono.intensity;
    lines.push(`${yMm.toFixed(3)},${val.toFixed(5)},${mono.envelope.toFixed(5)}`);
  }
  downloadCSV(
    `diffraction-intensity-${opticalElement.value}.csv`,
    [header, ...lines].join("\n"),
  );
}

// --- Chart.js Setup & Custom Annotation Plugin ---
const chartCanvas = ref<HTMLCanvasElement | null>(null);
let chartInstance: Chart | null = null;

const annotationPlugin: Plugin = {
  id: "diffractionAnnotations",
  beforeDatasetsDraw(chart) {
    if (selectedChartMode.value !== "intensity") return;
    if (!showRuler.value || lightMode.value !== "mono") return;
    const { ctx, chartArea, scales } = chart;
    const xScale = scales.x;
    if (!xScale || !chartArea) return;

    const y1 = firstSideWidthMm.value;
    const y2 = centralWidthMm.value;
    const clampX = (val: number) =>
      Math.max(chartArea.left, Math.min(chartArea.right, xScale.getPixelForValue(val)));

    ctx.save();
    // Highlight central bright band [-y1, +y1]
    const cx0 = clampX(-y1);
    const cx1 = clampX(y1);
    if (cx1 > cx0) {
      ctx.fillStyle = "rgba(34, 211, 238, 0.14)";
      ctx.fillRect(cx0, chartArea.top, cx1 - cx0, chartArea.bottom - chartArea.top);
    }
    // Highlight first side bright band [+y1, +y2]
    const sx0 = clampX(y1);
    const sx1 = clampX(y2);
    if (sx1 > sx0) {
      ctx.fillStyle = "rgba(251, 191, 36, 0.14)";
      ctx.fillRect(sx0, chartArea.top, sx1 - sx0, chartArea.bottom - chartArea.top);
    }
    ctx.restore();
  },
  afterDatasetsDraw(chart) {
    if (selectedChartMode.value !== "intensity") return;
    const { ctx, chartArea, scales } = chart;
    const xScale = scales.x;
    if (!xScale || !chartArea) return;

    ctx.save();
    // Order markers m = ±1, ±2, ±3
    if (showOrderLabels.value && lightMode.value === "mono") {
      const prefix =
        opticalElement.value === "single" ? "" : "m=";
      ctx.font = "bold 10px ui-monospace, monospace";
      ctx.textAlign = "center";
      for (const row of orderTableRows.value) {
        if (row.yMm > SCREEN_HALF_Y_MM) continue;
        for (const sign of [-1, 1]) {
          const px = xScale.getPixelForValue(sign * row.yMm);
          if (px < chartArea.left + 8 || px > chartArea.right - 8) continue;
          ctx.strokeStyle =
            opticalElement.value === "single"
              ? "rgba(251, 113, 133, 0.5)"
              : "rgba(52, 211, 153, 0.45)";
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px, chartArea.top + 12);
          ctx.lineTo(px, chartArea.bottom);
          ctx.stroke();

          ctx.setLineDash([]);
          ctx.fillStyle =
            opticalElement.value === "single" ? "#fb7185" : "#34d399";
          const label =
            opticalElement.value === "single"
              ? `m=${sign > 0 ? "+" : "-"}${row.m}`
              : `${prefix}${sign > 0 ? "+" : "-"}${row.m}`;
          ctx.fillText(label, px, chartArea.top + 9);
        }
      }
    }

    // Ruler ratio labels at top/bottom inside chart area
    if (showRuler.value && lightMode.value === "mono") {
      const y1 = firstSideWidthMm.value;
      const y2 = centralWidthMm.value;
      const clampX = (val: number) =>
        Math.max(chartArea.left, Math.min(chartArea.right, xScale.getPixelForValue(val)));
      const yBar = chartArea.bottom - 14;
      ctx.lineWidth = 2;
      ctx.font = "bold 9px ui-sans-serif, sans-serif";
      ctx.textAlign = "center";

      const cx0 = clampX(-y1);
      const cx1 = clampX(y1);
      if (cx1 - cx0 > 28) {
        ctx.strokeStyle = "#22d3ee";
        ctx.fillStyle = "#22d3ee";
        ctx.beginPath();
        ctx.moveTo(cx0, yBar);
        ctx.lineTo(cx1, yBar);
        ctx.stroke();
        ctx.fillText("2λL/a", (cx0 + cx1) / 2, yBar - 4);
      }

      const sx0 = clampX(y1);
      const sx1 = clampX(y2);
      if (sx1 - sx0 > 24) {
        ctx.strokeStyle = "#fbbf24";
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.moveTo(sx0, yBar);
        ctx.lineTo(sx1, yBar);
        ctx.stroke();
        ctx.fillText("λL/a", (sx0 + sx1) / 2, yBar - 4);
      }
    }

    ctx.restore();
  },
};

function initChart() {
  if (!chartCanvas.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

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
          labels: {
            boxWidth: 10,
            font: { size: 10 },
            padding: 8,
          },
        },
        tooltip: {
          enabled: true,
        },
      },
      scales: {
        x: {
          type: "linear",
          title: { display: true, text: ui.value.chartAxisY, font: { size: 10 } },
          ticks: { font: { size: 9 } },
          grid: { color: "rgba(148, 163, 184, 0.16)" },
        },
        y: {
          beginAtZero: true,
          title: { display: true, text: ui.value.chartAxisI, font: { size: 10 } },
          ticks: { font: { size: 9 } },
          grid: { color: "rgba(148, 163, 184, 0.16)" },
        },
      },
    },
    plugins: [annotationPlugin],
  });

  updateChart();
}

function updateChart() {
  if (!chartInstance) return;
  const isDark =
    typeof document !== "undefined" &&
    document.documentElement.getAttribute("data-theme") !== "light";
  const labelColor = isDark ? "#cbd5e1" : "#334155";
  const xScale = chartInstance.options.scales?.x as Record<string, unknown> | undefined;
  const yScale = chartInstance.options.scales?.y as Record<string, unknown> | undefined;

  if (chartInstance.options.plugins?.legend?.labels) {
    chartInstance.options.plugins.legend.labels.color = labelColor;
  }

  if (selectedChartMode.value === "widthVsA") {
    const w0Pts: Array<{ x: number; y: number }> = [];
    const w1Pts: Array<{ x: number; y: number }> = [];
    const aMax = opticalElement.value === "single" ? 0.25 : 0.15;
    for (let i = 0; i <= 70; i++) {
      const aMm = 0.02 + ((aMax - 0.02) * i) / 70;
      const w0 =
        ((2 * wavelengthNm.value * 1e-9 * screenDistM.value) / (aMm * 1e-3)) * 1000;
      w0Pts.push({ x: aMm, y: Math.min(180, w0) });
      w1Pts.push({ x: aMm, y: Math.min(180, w0 / 2) });
    }
    const curW0 = Math.min(180, centralWidthMm.value);

    chartInstance.data = {
      datasets: [
        {
          label: ui.value.chartLabelW0Curve,
          data: w0Pts,
          borderColor: "#06b6d4",
          backgroundColor: "rgba(6, 182, 212, 0.12)",
          borderWidth: 2,
          pointRadius: 0,
          fill: false,
        },
        {
          label: ui.value.chartLabelW1Curve,
          data: w1Pts,
          borderColor: "#f59e0b",
          borderDash: [5, 4],
          borderWidth: 1.6,
          pointRadius: 0,
          fill: false,
        },
        {
          label: ui.value.chartLabelCurrent,
          data: [{ x: effectiveSlitWidthMm.value, y: curW0 }],
          borderColor: "#ffffff",
          backgroundColor: "#f97316",
          pointRadius: 5,
          showLine: false,
        },
      ],
    };

    if (xScale) {
      xScale.min = 0.02;
      xScale.max = aMax;
      (xScale.title as Record<string, unknown>).text = ui.value.chartAxisA;
      (xScale.title as Record<string, unknown>).color = labelColor;
      (xScale.ticks as Record<string, unknown>).color = labelColor;
    }
    if (yScale) {
      yScale.min = 0;
      yScale.max = Math.min(180, Math.max(60, Math.ceil(curW0 / 20) * 20 + 20));
      (yScale.title as Record<string, unknown>).text = ui.value.chartAxisW0;
      (yScale.title as Record<string, unknown>).color = labelColor;
      (yScale.ticks as Record<string, unknown>).color = labelColor;
    }
    chartInstance.update();
    return;
  }

  // Intensity I(y)/I0 curve
  const samples = opticalElement.value === "grating" && gratingN.value >= 50 ? 600 : 320;
  const intensityPts: Array<{ x: number; y: number }> = [];
  const envPts: Array<{ x: number; y: number }> = [];

  for (let i = 0; i <= samples; i++) {
    const yMm = -SCREEN_HALF_Y_MM + (2 * SCREEN_HALF_Y_MM * i) / samples;
    const mono = computeMonoAt(
      yMm,
      wavelengthNm.value,
      opticalElement.value,
      effectiveSlitWidthMm.value,
      activeSpacingMm.value,
      gratingN.value,
      screenDistM.value,
    );
    const val =
      lightMode.value === "white"
        ? computeWhiteRGBAt(
            yMm,
            opticalElement.value,
            effectiveSlitWidthMm.value,
            activeSpacingMm.value,
            gratingN.value,
            screenDistM.value,
          ).avgIntensity
        : mono.intensity;
    intensityPts.push({ x: yMm, y: val });
    if (opticalElement.value !== "single" && showEnvelope.value && lightMode.value === "mono") {
      envPts.push({ x: yMm, y: mono.envelope });
    }
  }

  const lineHex = lightMode.value === "white" ? "#e2e8f0" : activeColorHex.value;
  const datasets: Chart["data"]["datasets"] = [
    {
      label: ui.value.chartLabelIntensity,
      data: intensityPts,
      borderColor: lineHex,
      backgroundColor:
        lightMode.value === "white"
          ? "rgba(226, 232, 240, 0.16)"
          : `rgba(${Math.round(activeRGB.value.r * 255)}, ${Math.round(activeRGB.value.g * 255)}, ${Math.round(activeRGB.value.b * 255)}, 0.22)`,
      borderWidth: 1.8,
      pointRadius: 0,
      fill: true,
    },
  ];

  if (envPts.length > 0) {
    datasets.push({
      label: ui.value.chartLabelEnvelope,
      data: envPts,
      borderColor: "#38bdf8",
      borderDash: [5, 4],
      borderWidth: 1.4,
      pointRadius: 0,
      fill: false,
    });
  }

  datasets.push({
    label: ui.value.chartLabelProbe,
    data: [
      { x: probeYMm.value, y: 0 },
      { x: probeYMm.value, y: Math.max(0.05, probeStats.value.intensity) },
    ],
    borderColor: "#f43f5e",
    backgroundColor: "#f43f5e",
    borderWidth: 1.8,
    pointRadius: [0, 4],
    fill: false,
  });

  chartInstance.data = { datasets };
  if (xScale) {
    xScale.min = -SCREEN_HALF_Y_MM;
    xScale.max = SCREEN_HALF_Y_MM;
    (xScale.title as Record<string, unknown>).text = ui.value.chartAxisY;
    (xScale.title as Record<string, unknown>).color = labelColor;
    (xScale.ticks as Record<string, unknown>).color = labelColor;
  }
  if (yScale) {
    yScale.min = 0;
    yScale.max = 1.08;
    (yScale.title as Record<string, unknown>).text = ui.value.chartAxisI;
    (yScale.title as Record<string, unknown>).color = labelColor;
    (yScale.ticks as Record<string, unknown>).color = labelColor;
  }
  chartInstance.update();
}

// --- Three.js Optical Bench Scene ---
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);

let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let animFrameId: number | null = null;
let lastFrameTime = 0;

// Dynamic Scene Objects
let laserGlowMesh: THREE.Mesh | null = null;
let incidentBeamMesh: THREE.Mesh | null = null;
let slitPlateGroup: THREE.Group | null = null;
let screenAssembly: THREE.Group | null = null;
let screenCanvas: HTMLCanvasElement | null = null;
let screenTex: THREE.CanvasTexture | null = null;
let screenHitMesh: THREE.Mesh | null = null;
let labelStripCanvas: HTMLCanvasElement | null = null;
let labelStripTex: THREE.CanvasTexture | null = null;
let labelStripMesh: THREE.Mesh | null = null;
let fanCanvas: HTMLCanvasElement | null = null;
let fanTex: THREE.CanvasTexture | null = null;
let fanMesh: THREE.Mesh | null = null;
let intensityCurveLine: THREE.Line | null = null;
let envelopeCurveLine: THREE.Line | null = null;
let probeGroup: THREE.Group | null = null;
let rulerGroup: THREE.Group | null = null;
let waveletGroup: THREE.Group | null = null;
let waveletArcs: Array<{
  line: THREE.Line;
  originZ: number;
  phaseOffset: number;
}> = [];
let incidentWaveLines: THREE.Line[] = [];

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

function makeSpriteLabel(text: string, color: string, bgColor = "rgba(15,23,42,0.88)") {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bgColor;
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(6, 6, 244, 52, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = "bold 24px ui-monospace, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.42, 0.36, 1);
  return { sprite, tex, mat };
}

let w0SpriteObj: { sprite: THREE.Sprite; tex: THREE.CanvasTexture; mat: THREE.SpriteMaterial } | null = null;
let w1SpriteObj: { sprite: THREE.Sprite; tex: THREE.CanvasTexture; mat: THREE.SpriteMaterial } | null = null;

function disposeObject(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Line || child instanceof THREE.Points) {
      child.geometry?.dispose();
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

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color("#07101f");
  scene.fog = new THREE.Fog("#07101f", 20, 44);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);

  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
  camera.position.set(1.4, 5.2, 11.4);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.target.set(0.2, 1.35, 0);
  controls.minDistance = 3.5;
  controls.maxDistance = 24;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.update();

  // Studio Optical Lab Lighting
  const hemi = new THREE.HemisphereLight("#c7d9f8", "#0f172a", 0.9);
  scene.add(hemi);

  const dirLight = new THREE.DirectionalLight("#f8fafc", 1.15);
  dirLight.position.set(-4, 10, 7);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  scene.add(dirLight);

  const rimLight = new THREE.DirectionalLight("#38bdf8", 0.45);
  rimLight.position.set(8, 4, -6);
  scene.add(rimLight);

  // Optical Breadboard Table & Rail
  const tableGeo = new THREE.BoxGeometry(21, 0.36, 9.6);
  const tableMat = new THREE.MeshStandardMaterial({
    color: "#111b2e",
    roughness: 0.72,
    metalness: 0.35,
  });
  const table = new THREE.Mesh(tableGeo, tableMat);
  table.position.set(-0.6, -0.18, 0);
  table.receiveShadow = true;
  scene.add(table);

  const grid = new THREE.GridHelper(20, 20, "#334155", "#1e293b");
  grid.position.set(-0.6, 0.005, 0);
  scene.add(grid);

  // Anodized Optical Rail along X
  const railGeo = new THREE.BoxGeometry(17.5, 0.14, 1.1);
  const railMat = new THREE.MeshStandardMaterial({
    color: "#1e293b",
    roughness: 0.4,
    metalness: 0.75,
  });
  const rail = new THREE.Mesh(railGeo, railMat);
  rail.position.set(-0.4, 0.07, 0);
  rail.receiveShadow = true;
  scene.add(rail);

  const railGrooveGeo = new THREE.BoxGeometry(17.4, 0.02, 0.14);
  const railGrooveMat = new THREE.MeshStandardMaterial({
    color: "#38bdf8",
    emissive: "#0284c7",
    emissiveIntensity: 0.35,
    metalness: 0.6,
    roughness: 0.3,
  });
  for (const rz of [-0.36, 0.36]) {
    const strip = new THREE.Mesh(railGrooveGeo, railGrooveMat);
    strip.position.set(-0.4, 0.145, rz);
    scene.add(strip);
  }

  // Build Laser / Light Source Assembly
  const laserGroup = new THREE.Group();
  laserGroup.position.set(LASER_X, 0, 0);

  const pedestal = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.16, 1.0),
    new THREE.MeshStandardMaterial({ color: "#334155", metalness: 0.7, roughness: 0.35 }),
  );
  pedestal.position.y = 0.22;
  laserGroup.add(pedestal);

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, BEAM_Y - 0.24, 16),
    new THREE.MeshStandardMaterial({ color: "#64748b", metalness: 0.85, roughness: 0.25 }),
  );
  post.position.y = 0.22 + (BEAM_Y - 0.24) / 2;
  laserGroup.add(post);

  const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.3, 1.55, 24),
    new THREE.MeshStandardMaterial({ color: "#1f2937", metalness: 0.78, roughness: 0.32 }),
  );
  barrel.rotation.z = Math.PI / 2;
  barrel.position.set(-0.25, BEAM_Y, 0);
  laserGroup.add(barrel);

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.31, 0.31, 0.18, 24),
    new THREE.MeshStandardMaterial({ color: "#38bdf8", metalness: 0.8, roughness: 0.25 }),
  );
  collar.rotation.z = Math.PI / 2;
  collar.position.set(0.45, BEAM_Y, 0);
  laserGroup.add(collar);

  laserGlowMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 16, 16),
    new THREE.MeshBasicMaterial({ color: "#22c55e" }),
  );
  laserGlowMesh.position.set(0.56, BEAM_Y, 0);
  laserGroup.add(laserGlowMesh);
  scene.add(laserGroup);

  // Collimated Incident Beam (Laser -> Slit)
  const incLen = SLIT_X - (LASER_X + 0.56);
  const incGeo = new THREE.CylinderGeometry(0.22, 0.2, incLen, 16, 1, true);
  incGeo.rotateZ(Math.PI / 2);
  incidentBeamMesh = new THREE.Mesh(
    incGeo,
    new THREE.MeshBasicMaterial({
      color: "#22c55e",
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  incidentBeamMesh.position.set(LASER_X + 0.56 + incLen / 2, BEAM_Y, 0);
  scene.add(incidentBeamMesh);

  // Incident Plane Wave Bars approaching the slit
  incidentWaveLines = [];
  for (let i = 0; i < 6; i++) {
    const pts = [
      new THREE.Vector3(0, BEAM_Y, -0.82),
      new THREE.Vector3(0, BEAM_Y, 0.82),
    ];
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({
        color: "#67e8f9",
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
      }),
    );
    scene.add(line);
    incidentWaveLines.push(line);
  }

  // Slit / Grating Holder Group
  slitPlateGroup = new THREE.Group();
  slitPlateGroup.position.set(SLIT_X, 0, 0);
  scene.add(slitPlateGroup);

  // Light Fan Plane between Slit and Screen (shows real diffraction rays)
  fanCanvas = document.createElement("canvas");
  fanCanvas.width = 256;
  fanCanvas.height = 512;
  fanTex = new THREE.CanvasTexture(fanCanvas);
  fanTex.colorSpace = THREE.SRGBColorSpace;
  const fanGeo = new THREE.PlaneGeometry(1, 1);
  fanGeo.rotateX(-Math.PI / 2);
  fanMesh = new THREE.Mesh(
    fanGeo,
    new THREE.MeshBasicMaterial({
      map: fanTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      opacity: 0.9,
    }),
  );
  fanMesh.position.y = BEAM_Y - 0.02;
  scene.add(fanMesh);

  // Huygens Wavelet Fan Group
  waveletGroup = new THREE.Group();
  waveletGroup.position.set(SLIT_X, BEAM_Y + 0.01, 0);
  scene.add(waveletGroup);

  // Observation Screen Assembly
  screenAssembly = new THREE.Group();
  scene.add(screenAssembly);

  const screenBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, SCREEN_HEIGHT + 0.34, SCREEN_HALF_W * 2 + 0.44),
    new THREE.MeshStandardMaterial({ color: "#1e293b", metalness: 0.5, roughness: 0.5 }),
  );
  screenBack.position.set(0.1, SCREEN_BOTTOM_Y + SCREEN_HEIGHT / 2 - 0.04, 0);
  screenAssembly.add(screenBack);

  const screenCarriage = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.16, 1.45),
    new THREE.MeshStandardMaterial({ color: "#334155", metalness: 0.72, roughness: 0.35 }),
  );
  screenCarriage.position.set(0.08, 0.2, 0);
  screenAssembly.add(screenCarriage);

  // Dynamic Screen Fringe Texture (high res for crisp N=50 grating lines)
  screenCanvas = document.createElement("canvas");
  screenCanvas.width = 1024;
  screenCanvas.height = 128;
  screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.wrapS = THREE.ClampToEdgeWrapping;
  screenTex.wrapT = THREE.ClampToEdgeWrapping;

  const screenFaceGeo = new THREE.PlaneGeometry(SCREEN_HALF_W * 2, SCREEN_HEIGHT);
  screenFaceGeo.rotateY(-Math.PI / 2);
  screenHitMesh = new THREE.Mesh(
    screenFaceGeo,
    new THREE.MeshBasicMaterial({ map: screenTex, side: THREE.FrontSide }),
  );
  screenHitMesh.position.set(0, SCREEN_BOTTOM_Y + SCREEN_HEIGHT / 2, 0);
  screenAssembly.add(screenHitMesh);

  // Order Label Strip along bottom of screen
  labelStripCanvas = document.createElement("canvas");
  labelStripCanvas.width = 1024;
  labelStripCanvas.height = 64;
  labelStripTex = new THREE.CanvasTexture(labelStripCanvas);
  labelStripTex.colorSpace = THREE.SRGBColorSpace;
  const labelGeo = new THREE.PlaneGeometry(SCREEN_HALF_W * 2, 0.36);
  labelGeo.rotateY(-Math.PI / 2);
  labelStripMesh = new THREE.Mesh(
    labelGeo,
    new THREE.MeshBasicMaterial({ map: labelStripTex, transparent: true }),
  );
  labelStripMesh.position.set(-0.02, SCREEN_BOTTOM_Y - 0.12, 0);
  screenAssembly.add(labelStripMesh);

  // 3D Intensity Curve Ribbon above screen
  intensityCurveLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: "#22c55e", linewidth: 2 }),
  );
  screenAssembly.add(intensityCurveLine);

  envelopeCurveLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineDashedMaterial({
      color: "#38bdf8",
      dashSize: 0.16,
      gapSize: 0.1,
    }),
  );
  screenAssembly.add(envelopeCurveLine);

  // Draggable Probe Cursor on Screen
  probeGroup = new THREE.Group();
  const probeLine = new THREE.Mesh(
    new THREE.BoxGeometry(0.035, SCREEN_HEIGHT + 0.14, 0.035),
    new THREE.MeshBasicMaterial({ color: "#f43f5e" }),
  );
  probeLine.position.set(-0.035, SCREEN_BOTTOM_Y + SCREEN_HEIGHT / 2, 0);
  probeGroup.add(probeLine);

  const probeCap = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.24, 16),
    new THREE.MeshBasicMaterial({ color: "#fb7185" }),
  );
  probeCap.rotation.x = Math.PI;
  probeCap.position.set(-0.04, SCREEN_BOTTOM_Y + SCREEN_HEIGHT + 0.16, 0);
  probeGroup.add(probeCap);
  screenAssembly.add(probeGroup);

  // 3D Width Ruler Caliper Group (2λL/a vs λL/a)
  rulerGroup = new THREE.Group();
  screenAssembly.add(rulerGroup);

  // Pointer interaction for probe dragging
  canvasRef.value.addEventListener("pointermove", handlePointerMove);
  canvasRef.value.addEventListener("pointerdown", handlePointerDown);
  window.addEventListener("pointerup", handlePointerUp);

  resetCameraView();
  rebuildSlitPlate();
  rebuildWavelets();
  updateOpticalVisuals();
}

function rebuildSlitPlate() {
  if (!slitPlateGroup) return;
  while (slitPlateGroup.children.length > 0) {
    const child = slitPlateGroup.children.pop()!;
    disposeObject(child);
  }

  const plateMat = new THREE.MeshStandardMaterial({
    color: "#1e293b",
    metalness: 0.65,
    roughness: 0.4,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: "#475569",
    metalness: 0.8,
    roughness: 0.25,
  });

  // Base pedestal
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.16, 1.4), frameMat);
  base.position.y = 0.22;
  slitPlateGroup.add(base);

  const plateH = 2.15;
  const plateW = 3.2;
  const plateCenterY = BEAM_Y;

  // Frame borders
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, plateW), frameMat);
  topBar.position.y = plateCenterY + plateH / 2;
  slitPlateGroup.add(topBar);
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, plateW), frameMat);
  botBar.position.y = plateCenterY - plateH / 2;
  slitPlateGroup.add(botBar);

  // Exaggerated visual aperture widths so students clearly see jaws opening/closing
  const aVis = Math.max(0.08, Math.min(0.62, effectiveSlitWidthMm.value * 3.1));

  if (opticalElement.value === "single") {
    const wingW = (plateW - aVis) / 2;
    const leftWing = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, plateH - 0.1, wingW),
      plateMat,
    );
    leftWing.position.set(0, plateCenterY, -(aVis / 2 + wingW / 2));
    slitPlateGroup.add(leftWing);

    const rightWing = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, plateH - 0.1, wingW),
      plateMat,
    );
    rightWing.position.set(0, plateCenterY, aVis / 2 + wingW / 2);
    slitPlateGroup.add(rightWing);

    // Subtle knife-edge highlights
    const edgeMat = new THREE.MeshBasicMaterial({ color: "#38bdf8" });
    for (const s of [-1, 1]) {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.095, plateH - 0.14, 0.025), edgeMat);
      edge.position.set(0, plateCenterY, s * (aVis / 2));
      slitPlateGroup.add(edge);
    }
  } else if (opticalElement.value === "double") {
    const dVis = Math.max(0.45, Math.min(1.45, slitSepMm.value * 3.8));
    const slitW = Math.min(dVis * 0.42, Math.max(0.06, effectiveSlitWidthMm.value * 2.8));
    const centerBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, plateH - 0.1, dVis - slitW),
      plateMat,
    );
    centerBar.position.set(0, plateCenterY, 0);
    slitPlateGroup.add(centerBar);

    const outerEdge = dVis / 2 + slitW / 2;
    const wingW = (plateW - outerEdge * 2) / 2;
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, plateH - 0.1, wingW),
        plateMat,
      );
      wing.position.set(0, plateCenterY, s * (outerEdge + wingW / 2));
      slitPlateGroup.add(wing);
    }
  } else {
    // Diffraction Grating: translucent etched glass plate with ruled lines
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: "#7dd3fc",
      transparent: true,
      opacity: 0.28,
      roughness: 0.12,
      metalness: 0.1,
    });
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, plateH - 0.12, plateW - 0.24),
      glassMat,
    );
    glass.position.set(0, plateCenterY, 0);
    slitPlateGroup.add(glass);

    const visLines = Math.min(28, Math.max(3, gratingN.value));
    const lineMat = new THREE.MeshStandardMaterial({
      color: "#e2e8f0",
      metalness: 0.9,
      roughness: 0.2,
    });
    const span = 2.0;
    for (let i = 0; i < visLines; i++) {
      const z = visLines === 1 ? 0 : -span / 2 + (span * i) / (visLines - 1);
      const groove = new THREE.Mesh(
        new THREE.BoxGeometry(0.078, plateH - 0.18, Math.max(0.014, 0.45 / visLines)),
        lineMat,
      );
      groove.position.set(0, plateCenterY, z);
      slitPlateGroup.add(groove);
    }
  }
}

function rebuildWavelets() {
  if (!waveletGroup) return;
  while (waveletGroup.children.length > 0) {
    const child = waveletGroup.children.pop()!;
    disposeObject(child);
  }
  waveletArcs = [];

  const aVis = Math.max(0.08, Math.min(0.62, effectiveSlitWidthMm.value * 3.1));
  let sourceZs: number[] = [];

  if (opticalElement.value === "single") {
    // 5 coherent Huygens secondary point sources across single slit aperture
    sourceZs = [-0.4, -0.2, 0, 0.2, 0.4].map((t) => t * aVis);
  } else if (opticalElement.value === "double") {
    const dVis = Math.max(0.45, Math.min(1.45, slitSepMm.value * 3.8));
    sourceZs = [-dVis / 2, dVis / 2];
  } else {
    const count = Math.min(7, gratingN.value);
    const span = 1.65;
    for (let i = 0; i < count; i++) {
      sourceZs.push(-span / 2 + (span * i) / (count - 1));
    }
  }

  const ringsPerSource = opticalElement.value === "single" ? 4 : 5;
  const segments = 48;
  const colorHex = lightMode.value === "white" ? "#cbd5e1" : activeColorHex.value;

  for (const oz of sourceZs) {
    // Tiny glowing Huygens dot
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 10, 10),
      new THREE.MeshBasicMaterial({ color: colorHex }),
    );
    dot.position.set(0.04, 0, oz);
    waveletGroup.add(dot);

    for (let k = 0; k < ringsPerSource; k++) {
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= segments; s++) {
        const ang = -Math.PI * 0.46 + (Math.PI * 0.92 * s) / segments;
        pts.push(new THREE.Vector3(Math.cos(ang), 0, Math.sin(ang)));
      }
      const line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.35,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      waveletGroup.add(line);
      waveletArcs.push({
        line,
        originZ: oz,
        phaseOffset: k / ringsPerSource,
      });
    }
  }
}

function updateRulerOverlay() {
  if (!rulerGroup) return;
  while (rulerGroup.children.length > 0) {
    const child = rulerGroup.children.pop()!;
    if (child !== w0SpriteObj?.sprite && child !== w1SpriteObj?.sprite) {
      disposeObject(child);
    }
  }
  rulerGroup.visible = showRuler.value && lightMode.value === "mono";
  if (!rulerGroup.visible) return;

  const y1 = firstSideWidthMm.value;
  const y2 = centralWidthMm.value;
  const zC0 = yMmToZ(-Math.min(SCREEN_HALF_Y_MM, y1));
  const zC1 = yMmToZ(Math.min(SCREEN_HALF_Y_MM, y1));
  const xFront = -0.05;
  const yTop = SCREEN_BOTTOM_Y + SCREEN_HEIGHT * 0.72;

  const addBracket = (z0: number, z1: number, y: number, color: string) => {
    const mat = new THREE.LineBasicMaterial({ color });
    const pts = [
      new THREE.Vector3(xFront, y - 0.14, z0),
      new THREE.Vector3(xFront, y, z0),
      new THREE.Vector3(xFront, y, z1),
      new THREE.Vector3(xFront, y - 0.14, z1),
    ];
    rulerGroup!.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat));
  };

  // Central bright band bracket (2λL/a)
  addBracket(zC0, zC1, yTop, "#22d3ee");

  if (w0SpriteObj) {
    w0SpriteObj.tex.dispose();
    w0SpriteObj.mat.dispose();
  }
  w0SpriteObj = makeSpriteLabel(
    `2λL/a = ${centralWidthMm.value.toFixed(1)} mm`,
    "#22d3ee",
  );
  w0SpriteObj.sprite.position.set(xFront - 0.04, yTop + 0.25, (zC0 + zC1) / 2);
  rulerGroup.add(w0SpriteObj.sprite);

  // First side bright band bracket (λL/a) if visible inside screen
  if (y1 < SCREEN_HALF_Y_MM - 2) {
    const zS0 = yMmToZ(y1);
    const zS1 = yMmToZ(Math.min(SCREEN_HALF_Y_MM, y2));
    const ySide = SCREEN_BOTTOM_Y + SCREEN_HEIGHT * 0.34;
    addBracket(zS0, zS1, ySide, "#fbbf24");

    if (w1SpriteObj) {
      w1SpriteObj.tex.dispose();
      w1SpriteObj.mat.dispose();
    }
    w1SpriteObj = makeSpriteLabel(
      `λL/a = ${firstSideWidthMm.value.toFixed(1)} mm`,
      "#fbbf24",
    );
    w1SpriteObj.sprite.position.set(xFront - 0.04, ySide + 0.24, (zS0 + zS1) / 2);
    rulerGroup.add(w1SpriteObj.sprite);
  }
}

function updateOpticalVisuals() {
  if (!screenAssembly || !screenCanvas || !screenTex || !fanCanvas || !fanTex || !fanMesh) {
    return;
  }

  const screenX = getScreenX();
  screenAssembly.position.x = screenX;

  // Laser & incident beam tint
  const beamColor =
    lightMode.value === "white"
      ? new THREE.Color("#f1f5f9")
      : new THREE.Color(activeRGB.value.r, activeRGB.value.g, activeRGB.value.b);
  if (laserGlowMesh) {
    (laserGlowMesh.material as THREE.MeshBasicMaterial).color.copy(beamColor);
  }
  if (incidentBeamMesh) {
    (incidentBeamMesh.material as THREE.MeshBasicMaterial).color.copy(beamColor);
  }
  for (const l of incidentWaveLines) {
    (l.material as THREE.LineBasicMaterial).color.copy(beamColor);
  }

  // Update Screen Pattern Canvas (1024 x 128)
  const sw = screenCanvas.width;
  const sh = screenCanvas.height;
  const sCtx = screenCanvas.getContext("2d")!;
  const imgData = sCtx.createImageData(sw, sh);
  const data = imgData.data;

  const profileR = new Float32Array(sw);
  const profileG = new Float32Array(sw);
  const profileB = new Float32Array(sw);
  const profileI = new Float32Array(sw);

  const curvePts: THREE.Vector3[] = [];
  const envPts: THREE.Vector3[] = [];
  const samples = sw;

  for (let px = 0; px < samples; px++) {
    // Flip u so -Z maps to left edge of front face when looking from -X
    const u = px / (samples - 1);
    const yMm = -SCREEN_HALF_Y_MM + 2 * SCREEN_HALF_Y_MM * u;

    let r = 0;
    let g = 0;
    let b = 0;
    let iRaw = 0;
    let env = 1;

    if (lightMode.value === "white") {
      const wRes = computeWhiteRGBAt(
        yMm,
        opticalElement.value,
        effectiveSlitWidthMm.value,
        activeSpacingMm.value,
        gratingN.value,
        screenDistM.value,
      );
      r = Math.pow(wRes.rgb.r, 0.78);
      g = Math.pow(wRes.rgb.g, 0.78);
      b = Math.pow(wRes.rgb.b, 0.78);
      iRaw = wRes.avgIntensity;
    } else {
      const mRes = computeMonoAt(
        yMm,
        wavelengthNm.value,
        opticalElement.value,
        effectiveSlitWidthMm.value,
        activeSpacingMm.value,
        gratingN.value,
        screenDistM.value,
      );
      const disp = displayIntensity(mRes.intensity);
      r = activeRGB.value.r * disp;
      g = activeRGB.value.g * disp;
      b = activeRGB.value.b * disp;
      iRaw = mRes.intensity;
      env = mRes.envelope;
    }

    profileR[px] = r;
    profileG[px] = g;
    profileB[px] = b;
    profileI[px] = iRaw;

    if (px % 4 === 0 || px === samples - 1) {
      const z = yMmToZ(yMm);
      curvePts.push(
        new THREE.Vector3(-0.02, CURVE_BASE_Y + iRaw * CURVE_MAX_HEIGHT, z),
      );
      envPts.push(
        new THREE.Vector3(-0.02, CURVE_BASE_Y + env * CURVE_MAX_HEIGHT, z),
      );
    }
  }

  // Paint vertical band with subtle horizontal Gaussian beam taper
  for (let py = 0; py < sh; py++) {
    const v = (py / (sh - 1)) * 2 - 1;
    const beamMask = Math.exp(-v * v * 1.45);
    const rowOff = py * sw * 4;
    for (let px = 0; px < sw; px++) {
      // Looking at PlaneGeometry rotated -PI/2 around Y from -X: UV.x=0 is +Z, UV.x=1 is -Z
      const srcIdx = sw - 1 - px;
      const idx = rowOff + px * 4;
      data[idx] = Math.min(255, Math.round(7 + profileR[srcIdx] * 248 * beamMask));
      data[idx + 1] = Math.min(255, Math.round(14 + profileG[srcIdx] * 241 * beamMask));
      data[idx + 2] = Math.min(255, Math.round(28 + profileB[srcIdx] * 227 * beamMask));
      data[idx + 3] = 255;
    }
  }
  sCtx.putImageData(imgData, 0, 0);
  screenTex.needsUpdate = true;

  // Update Light Fan Texture between Slit and Screen
  const distX = screenX - SLIT_X;
  fanMesh.scale.set(distX, 1, SCREEN_HALF_W * 2);
  fanMesh.position.set(SLIT_X + distX / 2, BEAM_Y - 0.02, 0);

  const fCtx = fanCanvas.getContext("2d")!;
  fCtx.clearRect(0, 0, fanCanvas.width, fanCanvas.height);
  const fW = fanCanvas.width;
  const fH = fanCanvas.height;
  for (let y = 0; y < fH; y++) {
    const u = y / (fH - 1);
    const srcIdx = Math.min(sw - 1, Math.floor((1 - u) * (sw - 1)));
    const r = Math.round(profileR[srcIdx] * 255);
    const g = Math.round(profileG[srcIdx] * 255);
    const b = Math.round(profileB[srcIdx] * 255);
    const grad = fCtx.createLinearGradient(0, y, fW, y);
    grad.addColorStop(0, `rgba(${r},${g},${b},0.0)`);
    grad.addColorStop(0.18, `rgba(${r},${g},${b},0.16)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0.46)`);
    fCtx.fillStyle = grad;
    fCtx.fillRect(0, y, fW, 1);
  }
  fanTex.needsUpdate = true;

  // Update Order Label Strip
  if (labelStripCanvas && labelStripTex && labelStripMesh) {
    labelStripMesh.visible = showOrderLabels.value && lightMode.value === "mono";
    if (labelStripMesh.visible) {
      const lCtx = labelStripCanvas.getContext("2d")!;
      lCtx.clearRect(0, 0, 1024, 64);
      lCtx.font = "bold 24px ui-monospace, monospace";
      lCtx.textAlign = "center";
      lCtx.textBaseline = "middle";

      // Center m = 0
      lCtx.fillStyle = "#22d3ee";
      lCtx.fillText("m=0", 512, 34);

      const prefix =
        opticalElement.value === "single"
          ? ui.value.canvasDarkPrefix
          : ui.value.canvasOrderPrefix;
      const color = opticalElement.value === "single" ? "#fb7185" : "#34d399";
      for (const row of orderTableRows.value) {
        if (row.yMm > SCREEN_HALF_Y_MM) continue;
        const frac = row.yMm / SCREEN_HALF_Y_MM;
        for (const sign of [-1, 1]) {
          // UV inverted relative to +Z
          const cx = 512 - sign * frac * 512;
          if (cx < 28 || cx > 996) continue;
          lCtx.fillStyle = color;
          lCtx.fillText(`${prefix}${sign > 0 ? "+" : "-"}${row.m}`, cx, 34);
        }
      }
      labelStripTex.needsUpdate = true;
    }
  }

  // Update 3D Intensity Curve & Envelope
  if (intensityCurveLine) {
    intensityCurveLine.visible = showIntensity3D.value;
    intensityCurveLine.geometry.dispose();
    intensityCurveLine.geometry = new THREE.BufferGeometry().setFromPoints(curvePts);
    (intensityCurveLine.material as THREE.LineBasicMaterial).color.copy(beamColor);
  }
  if (envelopeCurveLine) {
    envelopeCurveLine.visible =
      showIntensity3D.value &&
      opticalElement.value !== "single" &&
      showEnvelope.value &&
      lightMode.value === "mono";
    envelopeCurveLine.geometry.dispose();
    envelopeCurveLine.geometry = new THREE.BufferGeometry().setFromPoints(envPts);
    envelopeCurveLine.computeLineDistances();
  }

  // Probe position
  if (probeGroup) {
    probeGroup.position.z = yMmToZ(probeYMm.value);
  }

  updateRulerOverlay();
  updateChart();
}

// --- Raycasting for Draggable Probe on Screen ---
function updatePointerNDC(e: PointerEvent) {
  if (!canvasRef.value) return;
  const rect = canvasRef.value.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function hitTestScreen(): THREE.Intersection | null {
  if (!camera || !screenHitMesh) return null;
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObject(screenHitMesh);
  return hits.length > 0 ? hits[0] : null;
}

function handlePointerMove(e: PointerEvent) {
  updatePointerNDC(e);
  if (isDraggingProbe.value) {
    const hit = hitTestScreen();
    if (hit) {
      probeYMm.value = Number(zToYMm(hit.point.z).toFixed(1));
    }
    return;
  }
  isHoveringScreen.value = !!hitTestScreen();
}

function handlePointerDown(e: PointerEvent) {
  if (e.button !== 0) return;
  updatePointerNDC(e);
  const hit = hitTestScreen();
  if (hit) {
    isDraggingProbe.value = true;
    if (controls) controls.enabled = false;
    probeYMm.value = Number(zToYMm(hit.point.z).toFixed(1));
  }
}

function handlePointerUp() {
  if (isDraggingProbe.value) {
    isDraggingProbe.value = false;
    if (controls) controls.enabled = true;
  }
}

// --- Camera Controls ---
function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.1, 1.2 / Math.max(0.45, aspect)) : 1;
  camera.position.set(1.2, 5.1 * Math.min(1.4, aspectScale), 11.4 * aspectScale);
  controls.target.set(0.3, 1.4, 0);
  controls.update();
}

function focusScreenView() {
  if (!camera || !controls) return;
  const sx = getScreenX();
  const aspect = camera.aspect || 1;
  const dist = aspect < 1.0 ? 11.8 : 7.8;
  camera.position.set(sx - dist, 2.35, 0);
  controls.target.set(sx, 1.65, 0);
  controls.update();
}

// --- Simulation Loop ---
function resetSimulation() {
  opticalElement.value = "single";
  gratingN.value = 10;
  lightMode.value = "mono";
  wavelengthNm.value = 532;
  slitWidthMm.value = 0.06;
  slitSepMm.value = 0.24;
  gratingSpacingMm.value = 0.05;
  screenDistM.value = 1.5;
  probeYMm.value = 0;
  showRuler.value = true;
  showWavelets.value = true;
  showEnvelope.value = true;
  isPaused.value = false;
  simTimeS = 0;
  clearLogs();
  rebuildSlitPlate();
  rebuildWavelets();
  updateOpticalVisuals();
  resetCameraView();
}

function stepSimulation(dt: number) {
  if (!isPaused.value) {
    simTimeS += dt;
  }

  // Animate Incident Plane Waves
  const waveSpan = SLIT_X - (LASER_X + 0.56);
  const waveSpeed = 0.65;
  for (let i = 0; i < incidentWaveLines.length; i++) {
    const p = ((i / incidentWaveLines.length) + simTimeS * waveSpeed) % 1;
    const line = incidentWaveLines[i];
    line.position.x = LASER_X + 0.56 + p * waveSpan;
    (line.material as THREE.LineBasicMaterial).opacity =
      0.15 + 0.45 * Math.sin(p * Math.PI);
  }

  // Animate Huygens Secondary Wavelets
  if (waveletGroup) {
    waveletGroup.visible = showWavelets.value;
    if (showWavelets.value) {
      const maxR = Math.max(1.5, (getScreenX() - SLIT_X) * 0.96);
      const speed = 0.34;
      for (const arc of waveletArcs) {
        const p = (arc.phaseOffset + simTimeS * speed) % 1;
        const radius = 0.12 + p * maxR;
        arc.line.position.set(0, 0, arc.originZ);
        arc.line.scale.set(radius, 1, radius);
        (arc.line.material as THREE.LineBasicMaterial).opacity =
          (1 - p) * (opticalElement.value === "single" ? 0.24 : 0.34);
      }
    }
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

// --- Sidebar Resizer & Window Resize ---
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

// --- Reactive Watchers ---
watch(
  [opticalElement, gratingN, slitWidthMm, slitSepMm, gratingSpacingMm, lightMode, wavelengthNm],
  () => {
    rebuildSlitPlate();
    rebuildWavelets();
    updateOpticalVisuals();
  },
);

watch(
  [screenDistM, probeYMm, showRuler, showIntensity3D, showEnvelope, showOrderLabels],
  () => {
    updateOpticalVisuals();
  },
);

watch(selectedChartMode, () => {
  updateChart();
});

watch(locale, () => {
  updateOpticalVisuals();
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
  if (w0SpriteObj) {
    w0SpriteObj.tex.dispose();
    w0SpriteObj.mat.dispose();
    w0SpriteObj = null;
  }
  if (w1SpriteObj) {
    w1SpriteObj.tex.dispose();
    w1SpriteObj.mat.dispose();
    w1SpriteObj = null;
  }
  screenTex?.dispose();
  labelStripTex?.dispose();
  fanTex?.dispose();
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
