<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Optical Table Canvas -->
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
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[58%] sm:max-w-none sm:min-w-[238px]"
        >
          <div
            class="font-bold tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm"
            :style="{ color: activeColorHex }"
          >
            <Icon
              name="lucide:columns-2"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ activeModeLabel }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-slate-200">
            <span>λ</span>
            <span class="flex items-center gap-1.5">
              <span
                class="inline-block h-2 w-2 rounded-full border border-white/30"
                :style="{ background: activeSwatchCss }"
              ></span>
              {{ lightMode === "white" ? ui.whiteLightShort : `${wavelengthNm.toFixed(0)} nm` }}
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-sky-300">
            <span>{{ slitMode === "double" ? "Δy" : "W₀" }}</span>
            <span>{{ primarySpacingText }}</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-amber-300">
              <span>{{ slitMode === "double" ? "d / a / L" : "a / L" }}</span>
              <span v-if="slitMode === 'double'">
                {{ slitSepMm.toFixed(2) }} / {{ effectiveSlitWidthMm.toFixed(2) }} mm / {{ screenDistM.toFixed(2) }} m
              </span>
              <span v-else>
                {{ effectiveSlitWidthMm.toFixed(2) }} mm / {{ screenDistM.toFixed(2) }} m
              </span>
            </div>
            <div class="flex justify-between gap-4 text-emerald-300">
              <span>y / I/I₀</span>
              <span>
                {{ probeYMm >= 0 ? "+" : "" }}{{ probeYMm.toFixed(1) }} mm · {{ (probeStats.intensity * 100).toFixed(1) }}%
              </span>
            </div>
            <div
              v-if="slitMode === 'double' && lightMode === 'mono'"
              class="flex justify-between gap-4 text-rose-300"
            >
              <span>Δr / m</span>
              <span>
                {{ formatPathDiff(probeStats.pathDiffNm) }} · m = {{ probeStats.orderM >= 0 ? "+" : "" }}{{ probeStats.orderM.toFixed(2) }}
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
            <span class="hidden sm:inline">{{ isPaused ? ui.resume : ui.pause }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showWaveField
                ? 'btn-primary border-primary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleWavesTitle"
            @click="showWaveField = !showWaveField"
          >
            <Icon name="lucide:waves" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.waveField }}</span>
          </button>
          <button
            v-if="slitMode === 'double'"
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showEnvelope
                ? 'btn-info border-info'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleEnvelopeTitle"
            @click="showEnvelope = !showEnvelope"
          >
            <Icon name="lucide:spline" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.envelopeShort }}</span>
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
        <!-- Drag Hint (Desktop / Tablet) -->
        <div
          class="hidden sm:flex items-center gap-1.5 rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-3 py-1.5 text-[11px] border border-white/10 shadow-lg"
        >
          <Icon name="lucide:move-horizontal" class="h-3.5 w-3.5 text-amber-400" />
          <span>{{ ui.dragProbeHint }}</span>
        </div>

        <!-- Fringe State Pill -->
        <div
          class="rounded-xl backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[10px] sm:text-xs shadow-lg border flex items-center gap-1.5 max-w-full sm:mx-auto font-semibold"
          :class="fringeStateClass"
        >
          <Icon :name="fringeStateIcon" class="h-3.5 w-3.5 shrink-0" />
          <span class="truncate">{{ fringeStateLabel }}</span>
        </div>

        <!-- Compact Legend -->
        <div
          class="hidden md:flex items-center gap-2.5 rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-3 py-1.5 text-[11px] border border-white/10 shadow-lg self-start sm:self-end sm:ml-auto"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-emerald-400"></span>
            r₁ / r₂
          </span>
          <span v-if="slitMode === 'double'" class="flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-rose-400"></span>
            Δr
          </span>
          <span v-if="slitMode === 'double' && showEnvelope" class="flex items-center gap-1 text-amber-300">
            <span class="inline-block h-0.5 w-3 border-t-2 border-dashed border-amber-300"></span>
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
              <Icon name="lucide:columns-2" class="h-5 w-5 text-primary" />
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
                  formula="\Delta y = \frac{\lambda L}{d}, \qquad \Delta r = d \sin\theta"
                />
              </div>
              <p class="text-xs text-base-content/75">
                {{ ui.helpConditionNote }}
              </p>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="I(\theta) = I_0 \cos^2\!\left(\frac{\pi d \sin\theta}{\lambda}\right) \operatorname{sinc}^2\!\left(\frac{\pi a \sin\theta}{\lambda}\right)"
                />
              </div>
              <p class="text-xs text-base-content/75">
                {{ ui.helpEnvelopeNote }}
              </p>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="I_{\text{single}}(\theta) = I_0 \operatorname{sinc}^2\!\left(\frac{\pi a \sin\theta}{\lambda}\right), \qquad y_{\min,1} = \frac{\lambda L}{a}"
                />
              </div>
            </div>

            <div class="rounded-xl bg-base-200 p-3 sm:p-4 space-y-1.5">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:mouse-pointer-click" class="h-4 w-4 text-secondary" />
                {{ ui.helpControlsTitle }}
              </h4>
              <ul class="list-disc list-inside text-xs text-base-content/80 space-y-1">
                <li>{{ ui.helpControl1 }}</li>
                <li>{{ ui.helpControl2 }}</li>
                <li>{{ ui.helpControl3 }}</li>
                <li>{{ ui.helpControl4 }}</li>
              </ul>
            </div>

            <div class="rounded-xl bg-base-200/70 border border-base-300 p-3 text-xs text-base-content/75">
              <span class="font-semibold text-base-content/90">{{ ui.helpScaleNoteTitle }}</span>
              {{ ui.helpScaleNote }}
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
      <!-- Sidebar Header (Desktop only) -->
      <div
        class="hidden lg:flex items-center justify-between px-3 py-2.5 bg-base-100 border-b border-base-300 shrink-0"
      >
        <div class="flex items-center gap-2 min-w-0">
          <Icon name="lucide:columns-2" class="h-5 w-5 text-primary shrink-0" />
          <h1 class="font-bold text-sm truncate">{{ ui.title }}</h1>
        </div>
        <span class="badge badge-primary badge-outline badge-xs shrink-0">
          {{ ui.domainBadge }}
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

      <!-- Panels Wrapper -->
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
            <!-- Slit Mode Switch -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/80">
                {{ ui.slitMode }}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs gap-1"
                  :class="
                    slitMode === 'double' ? 'btn-primary' : 'btn-outline border-base-300'
                  "
                  @click="slitMode = 'double'"
                >
                  <Icon name="lucide:columns-2" class="h-3.5 w-3.5" />
                  {{ ui.doubleSlit }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs gap-1"
                  :class="
                    slitMode === 'single' ? 'btn-primary' : 'btn-outline border-base-300'
                  "
                  @click="slitMode = 'single'"
                >
                  <Icon name="lucide:rectangle-vertical" class="h-3.5 w-3.5" />
                  {{ ui.singleSlit }}
                </button>
              </div>
            </div>

            <!-- Light Source Mode -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/80">
                {{ ui.lightSource }}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs gap-1"
                  :class="
                    lightMode === 'mono' ? 'btn-secondary' : 'btn-outline border-base-300'
                  "
                  @click="lightMode = 'mono'"
                >
                  <Icon name="lucide:zap" class="h-3.5 w-3.5" />
                  {{ ui.monochromatic }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs gap-1"
                  :class="
                    lightMode === 'white' ? 'btn-secondary' : 'btn-outline border-base-300'
                  "
                  @click="lightMode = 'white'"
                >
                  <Icon name="lucide:sun" class="h-3.5 w-3.5" />
                  {{ ui.whiteLight }}
                </button>
              </div>
            </div>

            <!-- Wavelength Slider (Mono mode) -->
            <div v-if="lightMode === 'mono'" class="space-y-1.5">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.wavelength }} λ</span>
                <span class="font-mono font-bold flex items-center gap-1.5">
                  <span
                    class="inline-block h-2.5 w-2.5 rounded-full border border-base-content/20"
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
                :style="{ accentColor: activeColorHex }"
              />
              <!-- Visible Spectrum Strip -->
              <div
                class="h-1.5 w-full rounded-full opacity-85"
                :style="{ background: spectrumGradientCss }"
              ></div>
              <!-- Spectral Preset Chips -->
              <div class="flex flex-wrap gap-1 pt-0.5">
                <button
                  v-for="sp in spectralPresets"
                  :key="sp.nm"
                  type="button"
                  class="btn h-7 lg:h-6 min-h-0 px-1.5 text-[10px] font-mono border border-base-300"
                  :class="
                    Math.abs(wavelengthNm - sp.nm) < 2
                      ? 'bg-base-300 font-bold'
                      : 'btn-ghost'
                  "
                  @click="wavelengthNm = sp.nm"
                >
                  <span
                    class="inline-block h-2 w-2 rounded-full mr-0.5"
                    :style="{ backgroundColor: wavelengthToHex(sp.nm) }"
                  ></span>
                  {{ sp.label }}
                </button>
              </div>
            </div>

            <!-- Slit Separation d (Double-Slit mode) -->
            <div v-if="slitMode === 'double'" class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.slitSeparation }} d</span>
                <span class="font-mono font-bold text-primary">
                  {{ slitSepMm.toFixed(2) }} mm
                </span>
              </div>
              <input
                v-model.number="slitSepMm"
                type="range"
                min="0.05"
                max="0.6"
                step="0.01"
                class="range range-primary range-sm lg:range-xs w-full"
              />
            </div>

            <!-- Slit Width a -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">
                  {{ ui.slitWidth }} a
                  <span
                    v-if="slitMode === 'double' && !showEnvelope"
                    class="text-[10px] text-base-content/50"
                  >
                    ({{ ui.idealLimit }})
                  </span>
                </span>
                <span class="font-mono font-bold text-amber-500">
                  {{ effectiveSlitWidthMm.toFixed(2) }} mm
                </span>
              </div>
              <input
                v-model.number="slitWidthMm"
                type="range"
                min="0.01"
                :max="maxSlitWidthMm"
                step="0.005"
                class="range range-warning range-sm lg:range-xs w-full"
                :disabled="slitMode === 'double' && !showEnvelope"
              />
            </div>

            <!-- Screen Distance L -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.screenDistance }} L</span>
                <span class="font-mono font-bold text-sky-500">
                  {{ screenDistM.toFixed(2) }} m
                </span>
              </div>
              <input
                v-model.number="screenDistM"
                type="range"
                min="0.5"
                max="3.0"
                step="0.05"
                class="range range-info range-sm lg:range-xs w-full"
              />
            </div>

            <!-- Probe Position y -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.probePosition }} y</span>
                <span class="font-mono font-bold text-emerald-500">
                  {{ probeYMm >= 0 ? "+" : "" }}{{ probeYMm.toFixed(1) }} mm
                </span>
              </div>
              <input
                v-model.number="probeYMm"
                type="range"
                :min="-SCREEN_HALF_Y_MM"
                :max="SCREEN_HALF_Y_MM"
                step="0.1"
                class="range range-success range-sm lg:range-xs w-full"
              />
              <div class="flex gap-1">
                <button
                  type="button"
                  class="btn btn-ghost btn-xs h-7 lg:h-6 min-h-0 flex-1 text-[10px]"
                  @click="snapProbeToOrder(0)"
                >
                  m=0
                </button>
                <button
                  v-if="slitMode === 'double'"
                  type="button"
                  class="btn btn-ghost btn-xs h-7 lg:h-6 min-h-0 flex-1 text-[10px]"
                  @click="snapProbeToOrder(0.5)"
                >
                  m=0.5
                </button>
                <button
                  v-if="slitMode === 'double'"
                  type="button"
                  class="btn btn-ghost btn-xs h-7 lg:h-6 min-h-0 flex-1 text-[10px]"
                  @click="snapProbeToOrder(1)"
                >
                  m=1
                </button>
                <button
                  v-if="slitMode === 'double'"
                  type="button"
                  class="btn btn-ghost btn-xs h-7 lg:h-6 min-h-0 flex-1 text-[10px]"
                  @click="snapProbeToOrder(2)"
                >
                  m=2
                </button>
                <button
                  v-if="slitMode === 'single'"
                  type="button"
                  class="btn btn-ghost btn-xs h-7 lg:h-6 min-h-0 flex-1 text-[10px]"
                  @click="snapProbeToSingleMin(1)"
                >
                  1st min
                </button>
                <button
                  v-if="slitMode === 'single'"
                  type="button"
                  class="btn btn-ghost btn-xs h-7 lg:h-6 min-h-0 flex-1 text-[10px]"
                  @click="snapProbeToSingleMin(2)"
                >
                  2nd min
                </button>
              </div>
            </div>

            <!-- Display Toggles -->
            <div class="grid grid-cols-2 gap-x-2 gap-y-1.5 pt-1 border-t border-base-300 text-xs">
              <label
                v-if="slitMode === 'double'"
                class="flex items-center gap-1.5 cursor-pointer"
              >
                <input
                  v-model="showEnvelope"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-info"
                />
                <span>{{ ui.optEnvelope }}</span>
              </label>
              <label class="flex items-center gap-1.5 cursor-pointer">
                <input
                  v-model="showWaveField"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-primary"
                />
                <span>{{ ui.optWaveField }}</span>
              </label>
              <label class="flex items-center gap-1.5 cursor-pointer">
                <input
                  v-model="showProbeRays"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-success"
                />
                <span>{{ ui.optProbeRays }}</span>
              </label>
              <label class="flex items-center gap-1.5 cursor-pointer">
                <input
                  v-model="showIntensity3D"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-warning"
                />
                <span>{{ ui.optIntensity3D }}</span>
              </label>
              <label class="flex items-center gap-1.5 cursor-pointer">
                <input
                  v-model="showLabels3D"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-secondary"
                />
                <span>{{ ui.optLabels3D }}</span>
              </label>
            </div>

            <!-- Experiment Presets -->
            <div class="space-y-1.5 pt-1 border-t border-base-300">
              <div class="text-xs font-semibold text-base-content/80">
                {{ ui.presetsTitle }}
              </div>
              <div class="flex flex-wrap gap-1">
                <button
                  v-for="preset in presets"
                  :key="preset.id"
                  type="button"
                  class="btn btn-outline border-base-300 h-7 lg:h-6 min-h-0 px-2 text-[10px]"
                  @click="applyPreset(preset)"
                >
                  {{ preset.label }}
                </button>
              </div>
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
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <div class="text-[11px] font-semibold text-base-content/75">
              {{ ui.chartTitle }}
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
            {{ ui.liveDataPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <div class="grid grid-cols-2 gap-1.5 text-xs">
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] text-base-content/60">
                  {{ slitMode === "double" ? ui.dataFringeSpacing : ui.dataCentralWidth }}
                </div>
                <div class="font-mono font-bold text-sky-500">
                  {{ primarySpacingText }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] text-base-content/60">
                  {{ ui.dataFirstDiffMin }}
                </div>
                <div class="font-mono font-bold text-amber-500">
                  {{ firstDiffMinText }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] text-base-content/60">
                  {{ ui.dataProbeAngle }}
                </div>
                <div class="font-mono font-bold">
                  {{ probeStats.thetaDeg >= 0 ? "+" : "" }}{{ probeStats.thetaDeg.toFixed(3) }}°
                </div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] text-base-content/60">
                  {{ ui.dataIntensity }}
                </div>
                <div class="font-mono font-bold text-emerald-500">
                  {{ (probeStats.intensity * 100).toFixed(1) }}%
                </div>
              </div>
              <div
                v-if="slitMode === 'double'"
                class="rounded-lg bg-base-200 px-2.5 py-1.5"
              >
                <div class="text-[10px] text-base-content/60">
                  {{ ui.dataPathDiff }}
                </div>
                <div class="font-mono font-bold text-rose-500">
                  {{ formatPathDiff(probeStats.pathDiffNm) }}
                </div>
              </div>
              <div
                v-if="slitMode === 'double' && lightMode === 'mono'"
                class="rounded-lg bg-base-200 px-2.5 py-1.5"
              >
                <div class="text-[10px] text-base-content/60">
                  {{ ui.dataPhaseDiff }}
                </div>
                <div class="font-mono font-bold text-violet-500">
                  {{ (probeStats.phaseDiffRad / Math.PI).toFixed(2) }}π rad
                </div>
              </div>
            </div>

            <!-- Fringe Order & Interference Check Box -->
            <div
              class="rounded-lg bg-base-200/80 border border-base-300 px-2.5 py-2 text-[11px] font-mono space-y-1"
            >
              <div class="text-base-content/60 font-sans font-semibold text-[10px]">
                {{ ui.orderCheckTitle }}
              </div>
              <div
                v-if="slitMode === 'double' && lightMode === 'mono'"
                class="flex justify-between"
              >
                <span>m = Δr / λ</span>
                <span class="font-bold">
                  {{ probeStats.orderM >= 0 ? "+" : "" }}{{ probeStats.orderM.toFixed(3) }}
                </span>
              </div>
              <div
                v-if="slitMode === 'double' && showEnvelope"
                class="flex justify-between"
              >
                <span>d / a</span>
                <span class="font-bold">{{ (slitSepMm / effectiveSlitWidthMm).toFixed(2) }}</span>
              </div>
              <div
                v-if="missingOrderInfo"
                class="flex items-center gap-1 text-amber-500 font-sans text-[10px] pt-0.5"
              >
                <Icon name="lucide:info" class="h-3 w-3 shrink-0" />
                <span>{{ missingOrderInfo }}</span>
              </div>
              <div
                class="flex justify-between items-center pt-0.5 font-sans text-[11px]"
              >
                <span class="text-base-content/70">{{ ui.fringeType }}</span>
                <span class="font-semibold">{{ fringeStateShort }}</span>
              </div>
            </div>

            <!-- Snapshot Log Controls -->
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                class="btn btn-accent btn-sm lg:btn-xs flex-1 gap-1"
                @click="captureSnapshot"
              >
                <Icon name="lucide:plus" class="h-3.5 w-3.5" />
                {{ ui.recordPoint }} ({{ simLogs.length }})
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-sm lg:btn-xs px-2"
                :disabled="simLogs.length === 0"
                :title="ui.clearLogsTitle"
                @click="clearLogs"
              >
                <Icon name="lucide:trash-2" class="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full gap-1.5"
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

type SlitMode = "double" | "single";
type LightMode = "mono" | "white";
type MobilePanelTab = "control" | "chart" | "data";

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface SimPreset {
  id: string;
  label: string;
  slitMode: SlitMode;
  lightMode: LightMode;
  wavelengthNm: number;
  slitSepMm: number;
  slitWidthMm: number;
  screenDistM: number;
  showEnvelope: boolean;
  probeYMm: number;
}

interface LogEntry {
  timestamp: string;
  slitMode: SlitMode;
  lightMode: LightMode;
  wavelengthNm: number | null;
  dMm: number | null;
  aMm: number;
  lM: number;
  yMm: number;
  thetaDeg: number;
  pathDiffNm: number;
  intensity: number;
  orderM: number | null;
}

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        title: "楊氏雙狹縫干涉",
        domainBadge: "光學",
        loadingEnv: "正在載入 3D 波動光學實驗台…",
        dragResizeTitle: "拖曳以調整側邊欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        liveDataPanel: "即時數據",
        slitMode: "狹縫模式",
        doubleSlit: "雙狹縫干涉",
        singleSlit: "單狹縫繞射",
        lightSource: "光源類型",
        monochromatic: "單色雷射",
        whiteLight: "白光疊加",
        whiteLightShort: "白光 (400–700 nm)",
        wavelength: "波長",
        slitSeparation: "狹縫間距",
        slitWidth: "狹縫寬度",
        idealLimit: "理想點光源",
        screenDistance: "螢幕距離",
        probePosition: "探針位置",
        optEnvelope: "繞射包絡線",
        optWaveField: "波前疊加場",
        optProbeRays: "光程差射線",
        optIntensity3D: "3D 強度曲線",
        optLabels3D: "3D 標記",
        waveField: "波前",
        envelopeShort: "包絡線",
        pause: "暫停",
        resume: "繼續",
        toggleWavesTitle: "切換同心圓波前疊加圖",
        toggleEnvelopeTitle: "切換單狹縫繞射包絡線 sinc²",
        screenViewTitle: "正面檢視觀察螢幕條紋",
        resetCameraTitle: "重設 3D 視角",
        helpTitle: "物理原理與操作說明",
        dragProbeHint: "直接在 3D 螢幕上左右拖曳探針以檢視光程差 Δr",
        presetsTitle: "經典實驗預設",
        presetClassic: "綠光雙狹縫",
        presetHeNe: "氦氖紅光",
        presetMissing: "缺級 (d=3a)",
        presetSingle: "單狹縫繞射",
        presetWhite: "白光干涉",
        chartTitle: "螢幕相對光強度 I(y)/I₀ 分布",
        chartAxisY: "螢幕位置 y (mm)",
        chartAxisI: "相對光強度 I / I₀",
        chartIntensityLabel: "干涉／繞射強度 I(y)/I₀",
        chartEnvelopeLabel: "繞射包絡線 sinc²",
        chartProbeLabel: "探針位置",
        exportChartCsv: "匯出曲線 CSV",
        dataFringeSpacing: "條紋間距 Δy",
        dataCentralWidth: "中央亮帶寬度 W₀",
        dataFirstDiffMin: "第一繞射暗紋 y₁",
        dataProbeAngle: "偏轉角 θ",
        dataIntensity: "局部強度 I/I₀",
        dataPathDiff: "光程差 Δr",
        dataPhaseDiff: "相位差 Δφ",
        orderCheckTitle: "干涉級次與缺級檢核",
        fringeType: "條紋狀態",
        stateConstructive: "建設性干涉（亮紋）",
        stateDestructive: "破壞性干涉（暗紋）",
        stateCentralMax: "中央主極大（零階亮紋）",
        stateIntermediate: "過渡區（部分疊加）",
        stateDiffMin: "單狹縫繞射暗紋",
        stateWhiteCenter: "白光中央亮紋（各色重合）",
        stateWhiteColor: "白光彩色干涉條紋",
        stateShortBright: "亮紋",
        stateShortDark: "暗紋",
        stateShortMid: "過渡",
        missingOrdersFmt: "預期缺級：m = ±{k}, ±{k2}, …",
        recordPoint: "記錄數據點",
        clearLogsTitle: "清除記錄點",
        exportSimCsv: "匯出實驗 CSV",
        helpModalTitle: "楊氏雙狹縫干涉 — 物理原理說明",
        helpOverview:
          "本模擬以 3D 光學實驗台呈現同調平面波通過單狹縫或雙狹縫後的同心圓波前疊加現象，並在可移動的觀察螢幕上即時繪製精確的明暗條紋與光強度曲線。",
        helpEquationsTitle: "核心波動光學公式",
        helpConditionNote:
          "建設性干涉（亮紋）：Δr = mλ；破壞性干涉（暗紋）：Δr = (m + 1/2)λ（m 為整數）。在小角度近似下，相鄰亮紋間距為 Δy = λL / d。",
        helpEnvelopeNote:
          "當狹縫寬度 a 不可忽略時，雙狹縫干涉條紋（cos²）會受到單狹縫繞射包絡線（sinc²）調變；若 d/a 為整數 k，第 k、2k 級亮紋將被暗紋包絡線抵銷而形成「缺級」。",
        helpControlsTitle: "操作方式",
        helpControl1: "拖曳 3D 觀察螢幕上的探針游標（或使用滑桿）可即時追蹤 r₁、r₂、光程差 Δr 與相位差 Δφ。",
        helpControl2: "切換「雙狹縫／單狹縫」或關閉「繞射包絡線」，比較理想雙狹縫、真實雙狹縫與單狹縫繞射差異。",
        helpControl3: "切換「白光疊加」可觀察中央零階亮紋為白色、兩側高級條紋展開為彩色光譜的現象。",
        helpControl4: "在空白處拖曳旋轉視角、滾輪縮放，點擊「正面檢視」按鈕可直視觀察螢幕條紋。",
        helpScaleNoteTitle: "視覺比例說明：",
        helpScaleNote:
          "光學桌面上的同心圓波紋波長已按比例放大以利肉眼觀察節線與腹線分布；螢幕上的條紋影像、3D 強度曲線、Chart.js 圖表與所有數值均採用真實 SI 單位的精確波動光學方程式計算。",
        close: "關閉",
        csvColTime: "Timestamp",
        csvColSlitMode: "Slit Mode",
        csvColLightMode: "Light Mode",
        csvColLambda: "λ (nm)",
        csvColD: "d (mm)",
        csvColA: "a (mm)",
        csvColL: "L (m)",
        csvColY: "y (mm)",
        csvColTheta: "θ (deg)",
        csvColPathDiff: "Δr (nm)",
        csvColIntensity: "I/I₀",
        csvColOrder: "Order m",
        csvChartY: "y (mm)",
        csvChartI: "I/I₀",
        csvChartEnv: "Envelope (sinc²)",
      }
    : {
        title: "Young's Double-Slit Interference",
        domainBadge: "Optics",
        loadingEnv: "Loading 3D wave optics bench…",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        liveDataPanel: "Live Data",
        slitMode: "Slit Mode",
        doubleSlit: "Double Slit",
        singleSlit: "Single Slit",
        lightSource: "Light Source",
        monochromatic: "Mono Laser",
        whiteLight: "White Light",
        whiteLightShort: "White (400–700 nm)",
        wavelength: "Wavelength",
        slitSeparation: "Slit Separation",
        slitWidth: "Slit Width",
        idealLimit: "point slits",
        screenDistance: "Screen Distance",
        probePosition: "Probe Position",
        optEnvelope: "Envelope",
        optWaveField: "Wavefronts",
        optProbeRays: "Path Rays",
        optIntensity3D: "3D Curve",
        optLabels3D: "3D Labels",
        waveField: "Waves",
        envelopeShort: "Envelope",
        pause: "Pause",
        resume: "Resume",
        toggleWavesTitle: "Toggle concentric wavefront superposition field",
        toggleEnvelopeTitle: "Toggle single-slit diffraction envelope sinc²",
        screenViewTitle: "View observation screen head-on",
        resetCameraTitle: "Reset 3D camera view",
        helpTitle: "Physics Guide & Help",
        dragProbeHint: "Drag horizontally on the 3D screen to inspect path difference Δr",
        presetsTitle: "Classic Presets",
        presetClassic: "Green Double-Slit",
        presetHeNe: "He-Ne 633 nm",
        presetMissing: "Missing Order (d=3a)",
        presetSingle: "Single-Slit",
        presetWhite: "White Light",
        chartTitle: "Relative Intensity I(y)/I₀ vs. Screen Position",
        chartAxisY: "Screen Position y (mm)",
        chartAxisI: "Relative Intensity I / I₀",
        chartIntensityLabel: "Intensity I(y)/I₀",
        chartEnvelopeLabel: "Envelope (sinc²)",
        chartProbeLabel: "Probe",
        exportChartCsv: "Export Chart CSV",
        dataFringeSpacing: "Fringe Spacing Δy",
        dataCentralWidth: "Central Max Width W₀",
        dataFirstDiffMin: "1st Diff. Min y₁",
        dataProbeAngle: "Angle θ",
        dataIntensity: "Intensity I/I₀",
        dataPathDiff: "Path Diff. Δr",
        dataPhaseDiff: "Phase Diff. Δφ",
        orderCheckTitle: "Order & Missing Order Check",
        fringeType: "Fringe State",
        stateConstructive: "Constructive (Bright Fringe)",
        stateDestructive: "Destructive (Dark Fringe)",
        stateCentralMax: "Central Maximum (m = 0)",
        stateIntermediate: "Intermediate Intensity",
        stateDiffMin: "Diffraction Minimum",
        stateWhiteCenter: "White Central Fringe (m = 0)",
        stateWhiteColor: "Dispersed Rainbow Fringe",
        stateShortBright: "Bright",
        stateShortDark: "Dark",
        stateShortMid: "Mid",
        missingOrdersFmt: "Missing orders: m = ±{k}, ±{k2}, …",
        recordPoint: "Log Point",
        clearLogsTitle: "Clear logged points",
        exportSimCsv: "Export Experiment CSV",
        helpModalTitle: "Young's Double-Slit Interference — Physics Guide",
        helpOverview:
          "This interactive 3D optical bench visualizes coherent plane waves passing through a single or double slit, forming overlapping concentric wavefronts and projecting the exact interference and diffraction intensity onto a movable observation screen.",
        helpEquationsTitle: "Core Wave Optics Equations",
        helpConditionNote:
          "Constructive interference (bright fringes): Δr = mλ. Destructive interference (dark fringes): Δr = (m + 1/2)λ for integer m. In the small-angle approximation, fringe spacing is Δy = λL / d.",
        helpEnvelopeNote:
          "For finite slit width a, the double-slit cos² pattern is modulated by the single-slit sinc² diffraction envelope. Whenever d/a equals an integer k ≥ 2, interference maxima at m = ±k, ±2k, … vanish as missing orders.",
        helpControlsTitle: "Interactions",
        helpControl1: "Click and drag horizontally on the 3D observation screen (or use the probe slider) to move the cursor and inspect r₁, r₂, Δr, and Δφ.",
        helpControl2: "Switch between Double Slit and Single Slit, or disable the diffraction envelope to compare ideal point slits with finite-width slits.",
        helpControl3: "Enable White Light mode to see the pure white m = 0 central fringe flanked by rainbow-colored higher-order maxima.",
        helpControl4: "Orbit freely with mouse/touch drag, scroll to zoom, and use Screen View to inspect the fringes head-on.",
        helpScaleNoteTitle: "Visual Scaling Note: ",
        helpScaleNote:
          "The animated wavefront wavelength on the optical table is exaggerated so nodal and antinodal rays remain clearly visible. The screen image, 3D intensity ribbon, Chart.js plot, and all readouts use exact SI wave optics equations.",
        close: "Close",
        csvColTime: "Timestamp",
        csvColSlitMode: "Slit Mode",
        csvColLightMode: "Light Mode",
        csvColLambda: "λ (nm)",
        csvColD: "d (mm)",
        csvColA: "a (mm)",
        csvColL: "L (m)",
        csvColY: "y (mm)",
        csvColTheta: "θ (deg)",
        csvColPathDiff: "Δr (nm)",
        csvColIntensity: "I/I₀",
        csvColOrder: "Order m",
        csvChartY: "y (mm)",
        csvChartI: "I/I₀",
        csvChartEnv: "Envelope (sinc²)",
      },
);

useHead({
  title: computed(() => `${ui.value.title} | PhySim`),
});

useSeoMeta({
  description: computed(() => ui.value.helpOverview),
});

// Layout & Responsive Constants (physim-responsive)
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const isClient = ref(false);
const showHelpModal = ref(false);

// Scene & Physics Constants
const SCREEN_HALF_Y_MM = 25; // observation screen spans [-25, +25] mm
const SLIT_X = -2.8;
const LASER_X = -7.6;
const BEAM_Y = 0.92;
const SCREEN_HALF_W = 3.2; // Three.js Z half-width mapping ±25 mm
const SCREEN_HEIGHT = 2.45;
const SCREEN_BOTTOM_Y = 0.16;
const CURVE_BASE_Y = SCREEN_BOTTOM_Y + SCREEN_HEIGHT + 0.16;
const CURVE_MAX_HEIGHT = 1.65;

// White light spectral samples (nm + perceived weight for neutral white center)
const WHITE_SAMPLES: Array<{ nm: number; rgb: RGB }> = [
  { nm: 410, rgb: wavelengthToRGB(410) },
  { nm: 435, rgb: wavelengthToRGB(435) },
  { nm: 460, rgb: wavelengthToRGB(460) },
  { nm: 485, rgb: wavelengthToRGB(485) },
  { nm: 510, rgb: wavelengthToRGB(510) },
  { nm: 535, rgb: wavelengthToRGB(535) },
  { nm: 560, rgb: wavelengthToRGB(560) },
  { nm: 585, rgb: wavelengthToRGB(585) },
  { nm: 610, rgb: wavelengthToRGB(610) },
  { nm: 635, rgb: wavelengthToRGB(635) },
  { nm: 660, rgb: wavelengthToRGB(660) },
  { nm: 685, rgb: wavelengthToRGB(685) },
];

const WHITE_NORM: RGB = (() => {
  let r = 0;
  let g = 0;
  let b = 0;
  for (const s of WHITE_SAMPLES) {
    r += s.rgb.r;
    g += s.rgb.g;
    b += s.rgb.b;
  }
  return { r: Math.max(0.001, r), g: Math.max(0.001, g), b: Math.max(0.001, b) };
})();

const spectralPresets = [
  { nm: 405, label: "405" },
  { nm: 473, label: "473" },
  { nm: 532, label: "532" },
  { nm: 589, label: "589" },
  { nm: 633, label: "633" },
  { nm: 680, label: "680" },
];

// Reactive Simulation State
const slitMode = ref<SlitMode>("double");
const lightMode = ref<LightMode>("mono");
const wavelengthNm = ref(532);
const slitSepMm = ref(0.25);
const slitWidthMm = ref(0.04);
const screenDistM = ref(1.5);
const probeYMm = ref(0);

const showEnvelope = ref(true);
const showWaveField = ref(true);
const showProbeRays = ref(true);
const showIntensity3D = ref(true);
const showLabels3D = ref(true);
const isPaused = ref(false);

const isHoveringScreen = ref(false);
const isDraggingProbe = ref(false);

const simLogs = ref<LogEntry[]>([]);

// Keep slit width <= 0.9 * d in double-slit mode
const maxSlitWidthMm = computed(() =>
  slitMode.value === "double"
    ? Math.max(0.015, Math.min(0.15, Math.floor(slitSepMm.value * 0.9 * 200) / 200))
    : 0.15,
);

const effectiveSlitWidthMm = computed(() =>
  Math.min(slitWidthMm.value, maxSlitWidthMm.value),
);

watch(slitSepMm, () => {
  if (slitMode.value === "double" && slitWidthMm.value > maxSlitWidthMm.value) {
    slitWidthMm.value = maxSlitWidthMm.value;
  }
});

// Wavelength → Physically Approximate Visible RGB (Dan Bruton)
function wavelengthToRGB(nm: number): RGB {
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
  } else if (nm >= 645 && nm <= 750) {
    r = 1;
    g = 0;
    b = 0;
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

// Exact Wave Optics Physics Helpers
function sinc(x: number): number {
  if (Math.abs(x) < 1e-6) return 1;
  return Math.sin(x) / x;
}

function sinThetaAt(yMm: number, lM: number): number {
  const yM = yMm * 1e-3;
  return yM / Math.sqrt(lM * lM + yM * yM);
}

function computeMonoComponents(
  yMm: number,
  lambdaNm: number,
  dMm: number,
  aMm: number,
  lM: number,
  mode: SlitMode,
  useEnvelope: boolean,
): { interference: number; envelope: number; intensity: number } {
  const s = sinThetaAt(yMm, lM);
  const lambdaM = lambdaNm * 1e-9;
  const aM = aMm * 1e-3;
  const dM = dMm * 1e-3;

  const beta = (Math.PI * aM * s) / lambdaM;
  const env = Math.pow(sinc(beta), 2);

  if (mode === "single") {
    return { interference: 1, envelope: env, intensity: env };
  }

  const halfDelta = (Math.PI * dM * s) / lambdaM;
  const interf = Math.pow(Math.cos(halfDelta), 2);
  const effectiveEnv = useEnvelope ? env : 1;
  return {
    interference: interf,
    envelope: env,
    intensity: interf * effectiveEnv,
  };
}

function computeWhiteRGBAt(
  yMm: number,
  dMm: number,
  aMm: number,
  lM: number,
  mode: SlitMode,
  useEnvelope: boolean,
): { rgb: RGB; avgIntensity: number } {
  let r = 0;
  let g = 0;
  let b = 0;
  for (const s of WHITE_SAMPLES) {
    const val = computeMonoComponents(
      yMm,
      s.nm,
      dMm,
      aMm,
      lM,
      mode,
      useEnvelope,
    ).intensity;
    r += s.rgb.r * val;
    g += s.rgb.g * val;
    b += s.rgb.b * val;
  }
  const nr = Math.min(1, r / WHITE_NORM.r);
  const ng = Math.min(1, g / WHITE_NORM.g);
  const nb = Math.min(1, b / WHITE_NORM.b);
  const avg = 0.2126 * nr + 0.7152 * ng + 0.0722 * nb;
  return { rgb: { r: nr, g: ng, b: nb }, avgIntensity: Math.min(1, avg) };
}

// Derived Readouts
const activeModeLabel = computed(() =>
  slitMode.value === "double" ? ui.value.doubleSlit : ui.value.singleSlit,
);

const fringeSpacingMm = computed(
  () => (wavelengthNm.value * 1e-9 * screenDistM.value) / (slitSepMm.value * 1e-3) * 1e3,
);

const firstDiffMinMm = computed(
  () =>
    (wavelengthNm.value * 1e-9 * screenDistM.value) /
    (effectiveSlitWidthMm.value * 1e-3) *
    1e3,
);

const primarySpacingText = computed(() => {
  if (lightMode.value === "white") {
    const ref = slitMode.value === "double" ? (550e-9 * screenDistM.value) / (slitSepMm.value * 1e-3) * 1e3 : (2 * 550e-9 * screenDistM.value) / (effectiveSlitWidthMm.value * 1e-3) * 1e3;
    return `~${ref.toFixed(2)} mm`;
  }
  return slitMode.value === "double"
    ? `${fringeSpacingMm.value.toFixed(2)} mm`
    : `${(2 * firstDiffMinMm.value).toFixed(2)} mm`;
});

const firstDiffMinText = computed(() => {
  if (slitMode.value === "double" && !showEnvelope.value) return "—";
  const lam = lightMode.value === "white" ? 550 : wavelengthNm.value;
  const val = (lam * 1e-9 * screenDistM.value) / (effectiveSlitWidthMm.value * 1e-3) * 1e3;
  return `${lightMode.value === "white" ? "~" : ""}±${val.toFixed(2)} mm`;
});

const probeStats = computed(() => {
  const yMm = probeYMm.value;
  const lM = screenDistM.value;
  const sinT = sinThetaAt(yMm, lM);
  const thetaDeg = (Math.asin(sinT) * 180) / Math.PI;
  const pathDiffNm = slitSepMm.value * 1e6 * sinT; // mm * 1e6 = nm
  const orderM = pathDiffNm / wavelengthNm.value;
  const phaseDiffRad = 2 * Math.PI * orderM;

  if (lightMode.value === "white") {
    const w = computeWhiteRGBAt(
      yMm,
      slitSepMm.value,
      effectiveSlitWidthMm.value,
      lM,
      slitMode.value,
      showEnvelope.value,
    );
    return {
      thetaDeg,
      pathDiffNm,
      orderM,
      phaseDiffRad,
      intensity: w.avgIntensity,
      interference: w.avgIntensity,
      envelope: 1,
    };
  }

  const res = computeMonoComponents(
    yMm,
    wavelengthNm.value,
    slitSepMm.value,
    effectiveSlitWidthMm.value,
    lM,
    slitMode.value,
    showEnvelope.value,
  );
  return {
    thetaDeg,
    pathDiffNm,
    orderM,
    phaseDiffRad,
    intensity: res.intensity,
    interference: res.interference,
    envelope: res.envelope,
  };
});

const missingOrderInfo = computed(() => {
  if (slitMode.value !== "double" || !showEnvelope.value) return "";
  const ratio = slitSepMm.value / effectiveSlitWidthMm.value;
  const nearest = Math.round(ratio);
  if (nearest >= 2 && Math.abs(ratio - nearest) < 0.08) {
    return ui.value.missingOrdersFmt
      .replace("{k}", String(nearest))
      .replace("{k2}", String(nearest * 2));
  }
  return "";
});

const fringeStateKind = computed(() => {
  if (lightMode.value === "white") {
    return Math.abs(probeYMm.value) < 0.6 ? "white-center" : "white-color";
  }
  if (slitMode.value === "single") {
    if (Math.abs(probeYMm.value) < 0.4) return "central";
    if (probeStats.value.intensity < 0.04) return "diff-min";
    return probeStats.value.intensity > 0.7 ? "bright" : "mid";
  }
  if (Math.abs(probeStats.value.orderM) < 0.12) return "central";
  if (showEnvelope.value && probeStats.value.envelope < 0.04) return "diff-min";
  const frac = Math.abs(probeStats.value.orderM - Math.round(probeStats.value.orderM));
  if (frac < 0.14) return "bright";
  if (Math.abs(frac - 0.5) < 0.14) return "dark";
  return "mid";
});

const fringeStateLabel = computed(() => {
  switch (fringeStateKind.value) {
    case "central":
      return ui.value.stateCentralMax;
    case "bright":
      return ui.value.stateConstructive;
    case "dark":
      return ui.value.stateDestructive;
    case "diff-min":
      return ui.value.stateDiffMin;
    case "white-center":
      return ui.value.stateWhiteCenter;
    case "white-color":
      return ui.value.stateWhiteColor;
    default:
      return ui.value.stateIntermediate;
  }
});

const fringeStateShort = computed(() => {
  switch (fringeStateKind.value) {
    case "central":
    case "bright":
    case "white-center":
      return ui.value.stateShortBright;
    case "dark":
    case "diff-min":
      return ui.value.stateShortDark;
    default:
      return ui.value.stateShortMid;
  }
});

const fringeStateClass = computed(() => {
  switch (fringeStateKind.value) {
    case "central":
    case "bright":
    case "white-center":
      return "bg-emerald-950/80 border-emerald-400/50 text-emerald-200";
    case "dark":
    case "diff-min":
      return "bg-slate-950/85 border-slate-500/50 text-slate-300";
    case "white-color":
      return "bg-indigo-950/80 border-indigo-400/50 text-indigo-200";
    default:
      return "bg-amber-950/80 border-amber-400/50 text-amber-200";
  }
});

const fringeStateIcon = computed(() => {
  switch (fringeStateKind.value) {
    case "central":
    case "bright":
    case "white-center":
      return "lucide:sparkles";
    case "dark":
    case "diff-min":
      return "lucide:moon";
    default:
      return "lucide:contrast";
  }
});

function formatPathDiff(nm: number): string {
  const abs = Math.abs(nm);
  const sign = nm >= 0 ? "+" : "−";
  if (abs >= 1000) return `${sign}${(abs / 1000).toFixed(2)} μm`;
  return `${sign}${abs.toFixed(0)} nm`;
}

// Presets
const presets = computed<SimPreset[]>(() => [
  {
    id: "classic-green",
    label: ui.value.presetClassic,
    slitMode: "double",
    lightMode: "mono",
    wavelengthNm: 532,
    slitSepMm: 0.25,
    slitWidthMm: 0.04,
    screenDistM: 1.5,
    showEnvelope: true,
    probeYMm: 0,
  },
  {
    id: "he-ne",
    label: ui.value.presetHeNe,
    slitMode: "double",
    lightMode: "mono",
    wavelengthNm: 633,
    slitSepMm: 0.2,
    slitWidthMm: 0.04,
    screenDistM: 2.0,
    showEnvelope: true,
    probeYMm: 6.3,
  },
  {
    id: "missing-order",
    label: ui.value.presetMissing,
    slitMode: "double",
    lightMode: "mono",
    wavelengthNm: 532,
    slitSepMm: 0.24,
    slitWidthMm: 0.08,
    screenDistM: 1.8,
    showEnvelope: true,
    probeYMm: 12.0,
  },
  {
    id: "single-slit",
    label: ui.value.presetSingle,
    slitMode: "single",
    lightMode: "mono",
    wavelengthNm: 532,
    slitSepMm: 0.25,
    slitWidthMm: 0.06,
    screenDistM: 1.5,
    showEnvelope: true,
    probeYMm: 0,
  },
  {
    id: "white-light",
    label: ui.value.presetWhite,
    slitMode: "double",
    lightMode: "white",
    wavelengthNm: 550,
    slitSepMm: 0.2,
    slitWidthMm: 0.03,
    screenDistM: 1.6,
    showEnvelope: true,
    probeYMm: 4.4,
  },
]);

function applyPreset(preset: SimPreset) {
  slitMode.value = preset.slitMode;
  lightMode.value = preset.lightMode;
  wavelengthNm.value = preset.wavelengthNm;
  slitSepMm.value = preset.slitSepMm;
  slitWidthMm.value = preset.slitWidthMm;
  screenDistM.value = preset.screenDistM;
  showEnvelope.value = preset.showEnvelope;
  probeYMm.value = Math.max(-SCREEN_HALF_Y_MM, Math.min(SCREEN_HALF_Y_MM, preset.probeYMm));
}

function snapProbeToOrder(m: number) {
  const target = (m * wavelengthNm.value * 1e-9 * screenDistM.value) / (slitSepMm.value * 1e-3) * 1e3;
  probeYMm.value = Math.max(-SCREEN_HALF_Y_MM, Math.min(SCREEN_HALF_Y_MM, Number(target.toFixed(1))));
}

function snapProbeToSingleMin(n: number) {
  const target =
    (n * wavelengthNm.value * 1e-9 * screenDistM.value) /
    (effectiveSlitWidthMm.value * 1e-3) *
    1e3;
  probeYMm.value = Math.max(-SCREEN_HALF_Y_MM, Math.min(SCREEN_HALF_Y_MM, Number(target.toFixed(1))));
}

// --- Visual Mapping Helpers ---
function screenXFromL(lM: number): number {
  return SLIT_X + 3.2 + ((lM - 0.5) / 2.5) * 6.8;
}

function yMmToWorldZ(yMm: number): number {
  return (yMm / SCREEN_HALF_Y_MM) * SCREEN_HALF_W;
}

function worldZToYMm(z: number): number {
  return Math.max(
    -SCREEN_HALF_Y_MM,
    Math.min(SCREEN_HALF_Y_MM, (z / SCREEN_HALF_W) * SCREEN_HALF_Y_MM),
  );
}

function visualSlitSep(): number {
  return 0.42 + ((slitSepMm.value - 0.05) / 0.55) * 2.1;
}

function visualSlitWidth(): number {
  const base = 0.1 + ((effectiveSlitWidthMm.value - 0.01) / 0.14) * 0.42;
  if (slitMode.value === "double") {
    return Math.min(base, visualSlitSep() * 0.58);
  }
  return base * 1.4;
}

// --- Three.js Scene Objects ---
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvas = ref<HTMLCanvasElement | null>(null);

let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let animFrameId: number | null = null;
let chartInstance: Chart | null = null;
let lastFrameMs = 0;
let simTime = 0;

// Dynamic groups & meshes
const laserGroup = new THREE.Group();
const barrierGroup = new THREE.Group();
const screenGroup = new THREE.Group();
const intensityGroup = new THREE.Group();
const probeGroup = new THREE.Group();
const labelsGroup = new THREE.Group();

let wavePlaneMesh: THREE.Mesh | null = null;
let waveShaderMat: THREE.ShaderMaterial | null = null;
let screenHitMesh: THREE.Mesh | null = null;
let screenCanvas: HTMLCanvasElement | null = null;
let screenCtx: CanvasRenderingContext2D | null = null;
let screenTexture: THREE.CanvasTexture | null = null;
let laserApertureMat: THREE.MeshBasicMaterial | null = null;
let laserBeamMat: THREE.MeshBasicMaterial | null = null;
let laserGlowMat: THREE.MeshBasicMaterial | null = null;

// Raycaster for dragging probe on observation screen
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

function clearGroup(group: THREE.Group, disposeMaps = true) {
  while (group.children.length > 0) {
    const child = group.children[0]!;
    group.remove(child);
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
        const mat = obj.material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => {
            if (disposeMaps && "map" in m && m.map instanceof THREE.Texture) m.map.dispose();
            m.dispose();
          });
        } else {
          if (disposeMaps && "map" in mat && mat.map instanceof THREE.Texture) mat.map.dispose();
          mat.dispose();
        }
      } else if (obj instanceof THREE.Sprite) {
        if (obj.material.map) obj.material.map.dispose();
        obj.material.dispose();
      }
    });
  }
}

// --- Custom GLSL Wavefront Superposition Shader ---
const WAVE_VERT = /* glsl */ `
  varying vec3 vLocalPos;
  void main() {
    vLocalPos = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WAVE_FRAG = /* glsl */ `
  precision highp float;

  varying vec3 vLocalPos;

  uniform float uTime;
  uniform float uSlitX;
  uniform float uLaserX;
  uniform float uScreenX;
  uniform float uSlitSep;
  uniform float uSlitWidth;
  uniform float uLambdaVis;
  uniform int uSlitMode;      // 0 = double, 1 = single
  uniform int uLightMode;     // 0 = mono, 1 = white
  uniform int uUseEnvelope;   // 0 = ideal, 1 = finite slit width
  uniform vec3 uColor;

  const float PI = 3.14159265359;

  float sinc(float x) {
    if (abs(x) < 0.001) return 1.0;
    return sin(x) / x;
  }

  float waveFieldAt(vec2 p, float lambdaV, float t) {
    float k = (2.0 * PI) / lambdaV;
    float omega = 3.8;

    if (p.x < uSlitX) {
      // Incident coherent plane wave beam
      float beamHalf = (uSlitMode == 0) ? (uSlitSep * 0.5 + uSlitWidth * 0.9 + 0.55) : (uSlitWidth * 1.4 + 0.65);
      float edgeFade = 1.0 - smoothstep(beamHalf * 0.72, beamHalf, abs(p.y));
      float startFade = smoothstep(uLaserX - 0.1, uLaserX + 0.55, p.x);
      float crest = 0.5 + 0.5 * cos(k * (p.x - uSlitX) - omega * t);
      float amp = mix(0.28, 1.0, pow(crest, 1.4));
      return amp * edgeFade * startFade;
    }

    float dx = max(0.03, p.x - uSlitX);

    if (uSlitMode == 0) {
      // Double slit: two coherent concentric cylindrical wavefronts
      float s1 = -uSlitSep * 0.5;
      float s2 = uSlitSep * 0.5;
      vec2 d1 = vec2(dx, p.y - s1);
      vec2 d2 = vec2(dx, p.y - s2);
      float r1 = length(d1);
      float r2 = length(d2);

      float env1 = 1.0;
      float env2 = 1.0;
      if (uUseEnvelope == 1) {
        float sinT1 = (p.y - s1) / r1;
        float sinT2 = (p.y - s2) / r2;
        env1 = abs(sinc(PI * uSlitWidth * 1.35 * sinT1 / lambdaV));
        env2 = abs(sinc(PI * uSlitWidth * 1.35 * sinT2 / lambdaV));
      }

      float att1 = 1.0 / sqrt(1.0 + 0.24 * r1);
      float att2 = 1.0 / sqrt(1.0 + 0.24 * r2);

      float w1 = cos(k * r1 - omega * t) * att1 * env1;
      float w2 = cos(k * r2 - omega * t) * att2 * env2;
      float inst = 0.5 * (w1 + w2);

      // Blend instantaneous crests with subtle time-averaged intensity so nodal/antinodal rays pop clearly
      float sinMid = p.y / length(vec2(dx, p.y));
      float avgEnv = (uUseEnvelope == 1) ? pow(sinc(PI * uSlitWidth * 1.35 * sinMid / lambdaV), 2.0) : 1.0;
      float avgInterf = pow(cos(0.5 * k * (r1 - r2)), 2.0) * avgEnv;
      float crest = pow(max(0.0, inst), 1.05) * 1.55;
      float falloff = 1.0 / (1.0 + 0.06 * dx);
      float coneFade = 1.0 - smoothstep(4.2, 5.2, abs(p.y));
      return clamp((0.68 * avgInterf * falloff + 0.62 * crest) * coneFade, 0.0, 1.35);
    } else {
      // Single slit: 15 coherent Huygens secondary wavelets across slit width
      float sum = 0.0;
      const int N = 15;
      for (int i = 0; i < N; i++) {
        float frac = (float(i) / float(N - 1)) - 0.5;
        float sy = frac * uSlitWidth * 2.1;
        float r = length(vec2(dx, p.y - sy));
        sum += cos(k * r - omega * t) / sqrt(1.0 + 0.24 * r);
      }
      float inst = sum / float(N);
      float rMid = length(vec2(dx, p.y));
      float sinT = p.y / rMid;
      float env = pow(sinc(PI * uSlitWidth * 2.1 * sinT / lambdaV), 2.0);
      float falloff = 1.0 / (1.0 + 0.06 * dx);
      float coneFade = 1.0 - smoothstep(4.2, 5.2, abs(p.y));
      return clamp((0.72 * env * falloff + 0.85 * max(0.0, inst)) * coneFade, 0.0, 1.35);
    }
  }

  void main() {
    vec2 p = vLocalPos.xy;

    if (p.x < uLaserX - 0.05 || p.x > uScreenX - 0.04) discard;
    // Slight dark gap at slit barrier plate
    if (abs(p.x - uSlitX) < 0.07) discard;

    float edgeZ = 1.0 - smoothstep(4.4, 5.1, abs(p.y));

    if (uLightMode == 0) {
      float val = waveFieldAt(p, uLambdaVis, uTime) * edgeZ;
      vec3 col = uColor * val;
      // Add subtle white hot core on peak constructive crests
      col += vec3(0.32) * smoothstep(0.9, 1.35, val);
      float alpha = clamp(val * 0.88, 0.0, 0.92);
      gl_FragColor = vec4(col, alpha);
    } else {
      // Broadband white light: combine R, G, B wavelengths for visible spectral fan
      float valR = waveFieldAt(p, uLambdaVis * 1.18, uTime);
      float valG = waveFieldAt(p, uLambdaVis * 0.98, uTime);
      float valB = waveFieldAt(p, uLambdaVis * 0.82, uTime);
      vec3 col = vec3(valR, valG, valB) * edgeZ;
      float lum = max(col.r, max(col.g, col.b));
      float alpha = clamp(lum * 0.88, 0.0, 0.94);
      gl_FragColor = vec4(col, alpha);
    }
  }
`;

// --- Helper: High-DPI Text Sprite ---
function makeLabelSprite(
  text: string,
  color = "#e2e8f0",
  bgColor = "rgba(15, 23, 42, 0.82)",
  borderColor = "rgba(148, 163, 184, 0.45)",
  scaleY = 0.42,
): THREE.Sprite {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const fontSize = 36;
  ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  const textW = Math.ceil(ctx.measureText(text).width);
  const padX = 22;
  const padY = 12;
  canvas.width = textW + padX * 2;
  canvas.height = fontSize + padY * 2;

  ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = bgColor;
  roundRectPath(ctx, 2, 2, canvas.width - 4, canvas.height - 4, 14);
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  const aspect = canvas.width / canvas.height;
  sprite.scale.set(scaleY * aspect, scaleY, 1);
  sprite.renderOrder = 10;
  return sprite;
}

function roundRectPath(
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

// --- Static Optical Bench & Laser Emitter ---
function buildStaticBench() {
  if (!scene) return;

  // Optical table base slab
  const tableGeo = new THREE.BoxGeometry(19.6, 0.36, 11.4);
  const tableMat = new THREE.MeshStandardMaterial({
    color: 0x0e172a,
    roughness: 0.72,
    metalness: 0.25,
  });
  const table = new THREE.Mesh(tableGeo, tableMat);
  table.position.set(0.3, -0.2, 0);
  table.receiveShadow = true;
  scene.add(table);

  // Subtle precision grid lines on optical table
  const grid = new THREE.GridHelper(19, 38, 0x1e3a5f, 0x172540);
  grid.position.set(0.3, -0.015, 0);
  grid.scale.set(1, 1, 11.2 / 19);
  scene.add(grid);

  // Machined aluminum optical bench rail down the center
  const railGeo = new THREE.BoxGeometry(16.8, 0.14, 0.65);
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.72,
    roughness: 0.32,
  });
  const rail = new THREE.Mesh(railGeo, railMat);
  rail.position.set(0.0, 0.05, 0);
  scene.add(rail);

  // Laser Emitter Assembly
  const metalDark = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.75,
    roughness: 0.3,
  });
  const metalLight = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.8,
    roughness: 0.24,
  });

  // Base pedestal
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 1.4), metalDark);
  base.position.set(LASER_X - 0.55, 0.14, 0);
  laserGroup.add(base);

  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, BEAM_Y - 0.1, 20),
    metalLight,
  );
  post.position.set(LASER_X - 0.55, BEAM_Y * 0.5 + 0.05, 0);
  laserGroup.add(post);

  // Housing body
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 1.65, 28),
    metalDark,
  );
  body.rotation.z = Math.PI / 2;
  body.position.set(LASER_X - 0.7, BEAM_Y, 0);
  laserGroup.add(body);

  // Cooling fins
  for (let i = -2; i <= 1; i++) {
    const fin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.07, 28),
      metalLight,
    );
    fin.rotation.z = Math.PI / 2;
    fin.position.set(LASER_X - 0.7 + i * 0.24, BEAM_Y, 0);
    laserGroup.add(fin);
  }

  // Front aperture collar
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.3, 0.22, 24),
    metalLight,
  );
  collar.rotation.z = Math.PI / 2;
  collar.position.set(LASER_X + 0.14, BEAM_Y, 0);
  laserGroup.add(collar);

  // Glowing exit aperture lens
  laserApertureMat = new THREE.MeshBasicMaterial({ color: activeColorHex.value });
  const aperture = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.06, 20),
    laserApertureMat,
  );
  aperture.rotation.z = Math.PI / 2;
  aperture.position.set(LASER_X + 0.25, BEAM_Y, 0);
  laserGroup.add(aperture);

  // Expanded collimated incident beam core + soft glow from laser to slit plate
  const beamLen = SLIT_X - (LASER_X + 0.25);
  laserBeamMat = new THREE.MeshBasicMaterial({
    color: activeColorHex.value,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beamMesh = new THREE.Mesh(
    new THREE.BoxGeometry(beamLen, 1.55, 2.6),
    laserBeamMat,
  );
  beamMesh.name = "incidentBeam";
  beamMesh.position.set(LASER_X + 0.25 + beamLen * 0.5, BEAM_Y, 0);
  laserGroup.add(beamMesh);

  laserGlowMat = new THREE.MeshBasicMaterial({
    color: activeColorHex.value,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beamLine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, beamLen, 12),
    laserGlowMat,
  );
  beamLine.rotation.z = Math.PI / 2;
  beamLine.position.set(LASER_X + 0.25 + beamLen * 0.5, BEAM_Y, 0);
  laserGroup.add(beamLine);

  scene.add(laserGroup);

  // Wavefront superposition horizontal plane (XZ at y = 0.03)
  waveShaderMat = new THREE.ShaderMaterial({
    vertexShader: WAVE_VERT,
    fragmentShader: WAVE_FRAG,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uSlitX: { value: SLIT_X },
      uLaserX: { value: LASER_X + 0.25 },
      uScreenX: { value: screenXFromL(screenDistM.value) },
      uSlitSep: { value: visualSlitSep() },
      uSlitWidth: { value: visualSlitWidth() },
      uLambdaVis: { value: 0.42 },
      uSlitMode: { value: 0 },
      uLightMode: { value: 0 },
      uUseEnvelope: { value: 1 },
      uColor: { value: new THREE.Color(activeColorHex.value) },
    },
  });

  const planeGeo = new THREE.PlaneGeometry(18.5, 10.4, 1, 1);
  wavePlaneMesh = new THREE.Mesh(planeGeo, waveShaderMat);
  wavePlaneMesh.rotation.x = -Math.PI / 2;
  wavePlaneMesh.position.set(0, 0.04, 0);
  // Since PlaneGeometry sits in XY and is rotated -90° around X:
  // local (x, y) maps to world (x, 0.04, -y) — which is symmetric in Z for our optics!
  scene.add(wavePlaneMesh);

  // Observation Screen Texture Canvas
  screenCanvas = document.createElement("canvas");
  screenCanvas.width = 1024;
  screenCanvas.height = 160;
  screenCtx = screenCanvas.getContext("2d");
  screenTexture = new THREE.CanvasTexture(screenCanvas);
  screenTexture.minFilter = THREE.LinearFilter;
  screenTexture.magFilter = THREE.LinearFilter;

  scene.add(barrierGroup);
  scene.add(screenGroup);
  scene.add(intensityGroup);
  scene.add(probeGroup);
  scene.add(labelsGroup);
}

// --- Rebuild Dynamic Slit Barrier Plate ---
function rebuildBarrier() {
  clearGroup(barrierGroup);

  const plateHalfZ = 3.8;
  const plateH = 2.5;
  const plateY = SCREEN_BOTTOM_Y + plateH * 0.5;
  const plateT = 0.14;
  const dVis = visualSlitSep();
  const aVis = visualSlitWidth();

  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.65,
    roughness: 0.4,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.8,
    roughness: 0.25,
  });
  const rimGlowMat = new THREE.MeshBasicMaterial({
    color: activeColorHex.value,
    transparent: true,
    opacity: 0.9,
  });

  // Base bracket on optical rail
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.9), frameMat);
  foot.position.set(SLIT_X, 0.13, 0);
  barrierGroup.add(foot);

  // Top & bottom aluminum bars
  const bottomBar = new THREE.Mesh(
    new THREE.BoxGeometry(plateT + 0.04, 0.12, plateHalfZ * 2 + 0.16),
    frameMat,
  );
  bottomBar.position.set(SLIT_X, SCREEN_BOTTOM_Y, 0);
  barrierGroup.add(bottomBar);

  const topBar = new THREE.Mesh(
    new THREE.BoxGeometry(plateT + 0.04, 0.12, plateHalfZ * 2 + 0.16),
    frameMat,
  );
  topBar.position.set(SLIT_X, SCREEN_BOTTOM_Y + plateH, 0);
  barrierGroup.add(topBar);

  // Add opaque vertical baffle segments leaving real 3D slit openings
  const addBaffle = (zStart: number, zEnd: number) => {
    const w = zEnd - zStart;
    if (w <= 0.01) return;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(plateT, plateH - 0.1, w),
      plateMat,
    );
    mesh.position.set(SLIT_X, plateY, (zStart + zEnd) * 0.5);
    barrierGroup.add(mesh);
  };

  const addSlitGlow = (zCenter: number, w: number) => {
    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(plateT + 0.02, plateH - 0.16, Math.max(0.03, w)),
      new THREE.MeshBasicMaterial({
        color: activeColorHex.value,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    glow.position.set(SLIT_X, plateY, zCenter);
    barrierGroup.add(glow);

    for (const side of [-1, 1]) {
      const edge = new THREE.Mesh(
        new THREE.BoxGeometry(plateT + 0.05, plateH - 0.12, 0.025),
        rimGlowMat.clone(),
      );
      edge.position.set(SLIT_X, plateY, zCenter + side * w * 0.5);
      barrierGroup.add(edge);
    }
  };

  if (slitMode.value === "double") {
    const s1 = -dVis * 0.5;
    const s2 = dVis * 0.5;
    addBaffle(-plateHalfZ, s1 - aVis * 0.5);
    addBaffle(s1 + aVis * 0.5, s2 - aVis * 0.5);
    addBaffle(s2 + aVis * 0.5, plateHalfZ);
    addSlitGlow(s1, aVis);
    addSlitGlow(s2, aVis);
  } else {
    addBaffle(-plateHalfZ, -aVis * 0.5);
    addBaffle(aVis * 0.5, plateHalfZ);
    addSlitGlow(0, aVis);
  }

  // Update incident beam width to cover the active slit(s)
  const beamObj = laserGroup.getObjectByName("incidentBeam") as THREE.Mesh | undefined;
  if (beamObj) {
    const neededZ = slitMode.value === "double" ? Math.max(1.2, dVis + aVis + 0.9) : Math.max(1.1, aVis * 2 + 0.9);
    beamObj.scale.z = neededZ / 2.6;
  }
}

// --- Paint Exact Interference Pattern on Observation Screen Canvas ---
function updateScreenTexture() {
  if (!screenCanvas || !screenCtx || !screenTexture) return;
  const W = screenCanvas.width;
  const H = screenCanvas.height;
  const ctx = screenCtx;

  ctx.fillStyle = "#040812";
  ctx.fillRect(0, 0, W, H);

  const imgData = ctx.createImageData(W, H);
  const data = imgData.data;

  const isWhite = lightMode.value === "white";
  const monoRGB = wavelengthToRGB(wavelengthNm.value);

  for (let px = 0; px < W; px++) {
    // Left-to-right across screen front face matches +Z -> -Z depending on UVs; compute y linearly
    const frac = px / (W - 1);
    const yMm = (frac * 2 - 1) * SCREEN_HALF_Y_MM;

    let rr = 0;
    let gg = 0;
    let bb = 0;

    if (isWhite) {
      const w = computeWhiteRGBAt(
        yMm,
        slitSepMm.value,
        effectiveSlitWidthMm.value,
        screenDistM.value,
        slitMode.value,
        showEnvelope.value,
      );
      // Slight visual gamma curve so secondary rainbow fringes remain vivid
      rr = Math.pow(w.rgb.r, 0.72);
      gg = Math.pow(w.rgb.g, 0.72);
      bb = Math.pow(w.rgb.b, 0.72);
    } else {
      const res = computeMonoComponents(
        yMm,
        wavelengthNm.value,
        slitSepMm.value,
        effectiveSlitWidthMm.value,
        screenDistM.value,
        slitMode.value,
        showEnvelope.value,
      );
      const bright = Math.pow(res.intensity, 0.68);
      // Add slight white core on brightest fringes like real laser speckle on a dark screen
      const core = Math.pow(res.intensity, 3.0) * 0.35;
      rr = Math.min(1, monoRGB.r * bright + core);
      gg = Math.min(1, monoRGB.g * bright + core);
      bb = Math.min(1, monoRGB.b * bright + core);
    }

    const r8 = Math.round(rr * 255);
    const g8 = Math.round(gg * 255);
    const b8 = Math.round(bb * 255);

    for (let py = 0; py < H; py++) {
      // Soft vertical fade near top & bottom edges of screen
      const vFrac = py / (H - 1);
      const vFade =
        vFrac < 0.08
          ? vFrac / 0.08
          : vFrac > 0.88
            ? 1
            : 1;
      const idx = (py * W + px) * 4;
      data[idx] = Math.round(r8 * vFade);
      data[idx + 1] = Math.round(g8 * vFade);
      data[idx + 2] = Math.round(b8 * vFade);
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Subtle millimeter ruler ticks along bottom edge of screen
  ctx.fillStyle = "rgba(226, 232, 240, 0.72)";
  ctx.font = "600 18px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  for (let y = -20; y <= 20; y += 5) {
    const px = ((y / SCREEN_HALF_Y_MM + 1) * 0.5) * W;
    const isMajor = y % 10 === 0;
    ctx.fillRect(px - 1, H - (isMajor ? 18 : 10), 2, isMajor ? 18 : 10);
    if (isMajor) {
      ctx.fillText(`${y > 0 ? "+" : ""}${y}`, px, H - 24);
    }
  }

  screenTexture.needsUpdate = true;
}

// --- Rebuild Movable Observation Screen ---
function rebuildScreen() {
  clearGroup(screenGroup, false);
  screenHitMesh = null;

  const xPos = screenXFromL(screenDistM.value);
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.72,
    roughness: 0.32,
  });

  // Rail foot pedestal
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, 1.1), frameMat);
  foot.position.set(xPos, 0.13, 0);
  screenGroup.add(foot);

  // Outer backing board
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, SCREEN_HEIGHT + 0.16, SCREEN_HALF_W * 2 + 0.24),
    frameMat,
  );
  backing.position.set(xPos + 0.11, SCREEN_BOTTOM_Y + SCREEN_HEIGHT * 0.5, 0);
  screenGroup.add(backing);

  // Front textured viewing face (facing -X toward the slits)
  // Rotating PlaneGeometry by -PI/2 around Y makes +X local map to +Z world!
  const faceGeo = new THREE.PlaneGeometry(SCREEN_HALF_W * 2, SCREEN_HEIGHT);
  const faceMat = new THREE.MeshBasicMaterial({
    map: screenTexture,
    side: THREE.DoubleSide,
  });
  const face = new THREE.Mesh(faceGeo, faceMat);
  face.rotation.y = -Math.PI / 2;
  face.position.set(xPos + 0.01, SCREEN_BOTTOM_Y + SCREEN_HEIGHT * 0.5, 0);
  screenGroup.add(face);
  screenHitMesh = face;

  // Faint border trim glowing slightly with theme color
  const borderGeo = new THREE.EdgesGeometry(
    new THREE.PlaneGeometry(SCREEN_HALF_W * 2 + 0.04, SCREEN_HEIGHT + 0.04),
  );
  const borderMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.45,
  });
  const border = new THREE.LineSegments(borderGeo, borderMat);
  border.rotation.y = -Math.PI / 2;
  border.position.set(xPos + 0.005, SCREEN_BOTTOM_Y + SCREEN_HEIGHT * 0.5, 0);
  screenGroup.add(border);
}

// --- Rebuild Glowing 3D Intensity Curve Ribbon above Screen ---
function rebuildIntensity3D() {
  clearGroup(intensityGroup);
  if (!showIntensity3D.value) return;

  const xPos = screenXFromL(screenDistM.value) + 0.01;
  const SAMPLES = 240;

  const linePts: THREE.Vector3[] = [];
  const envPts: THREE.Vector3[] = [];

  const positions: number[] = [];
  const colors: number[] = [];

  const isWhite = lightMode.value === "white";
  const monoRGB = wavelengthToRGB(wavelengthNm.value);

  for (let i = 0; i <= SAMPLES; i++) {
    const frac = i / SAMPLES;
    const yMm = (frac * 2 - 1) * SCREEN_HALF_Y_MM;
    const z = yMmToWorldZ(yMm);

    let val = 0;
    let envVal = 1;
    let col: RGB = monoRGB;

    if (isWhite) {
      const w = computeWhiteRGBAt(
        yMm,
        slitSepMm.value,
        effectiveSlitWidthMm.value,
        screenDistM.value,
        slitMode.value,
        showEnvelope.value,
      );
      val = w.avgIntensity;
      col = w.rgb;
      envVal = computeMonoComponents(
        yMm,
        550,
        slitSepMm.value,
        effectiveSlitWidthMm.value,
        screenDistM.value,
        "single",
        true,
      ).envelope;
    } else {
      const res = computeMonoComponents(
        yMm,
        wavelengthNm.value,
        slitSepMm.value,
        effectiveSlitWidthMm.value,
        screenDistM.value,
        slitMode.value,
        showEnvelope.value,
      );
      val = res.intensity;
      envVal = res.envelope;
    }

    const topY = CURVE_BASE_Y + val * CURVE_MAX_HEIGHT;
    linePts.push(new THREE.Vector3(xPos, topY, z));
    envPts.push(new THREE.Vector3(xPos - 0.02, CURVE_BASE_Y + envVal * CURVE_MAX_HEIGHT, z));

    if (i < SAMPLES) {
      const frac2 = (i + 1) / SAMPLES;
      const yMm2 = (frac2 * 2 - 1) * SCREEN_HALF_Y_MM;
      const z2 = yMmToWorldZ(yMm2);
      let val2 = 0;
      let col2: RGB = monoRGB;
      if (isWhite) {
        const w2 = computeWhiteRGBAt(
          yMm2,
          slitSepMm.value,
          effectiveSlitWidthMm.value,
          screenDistM.value,
          slitMode.value,
          showEnvelope.value,
        );
        val2 = w2.avgIntensity;
        col2 = w2.rgb;
      } else {
        val2 = computeMonoComponents(
          yMm2,
          wavelengthNm.value,
          slitSepMm.value,
          effectiveSlitWidthMm.value,
          screenDistM.value,
          slitMode.value,
          showEnvelope.value,
        ).intensity;
      }
      const topY2 = CURVE_BASE_Y + val2 * CURVE_MAX_HEIGHT;

      // Two triangles forming filled ribbon segment
      positions.push(
        xPos, CURVE_BASE_Y, z,
        xPos, topY, z,
        xPos, topY2, z2,

        xPos, CURVE_BASE_Y, z,
        xPos, topY2, z2,
        xPos, CURVE_BASE_Y, z2,
      );

      colors.push(
        col.r * 0.15, col.g * 0.15, col.b * 0.15,
        col.r, col.g, col.b,
        col2.r, col2.g, col2.b,

        col.r * 0.15, col.g * 0.15, col.b * 0.15,
        col2.r, col2.g, col2.b,
        col2.r * 0.15, col2.g * 0.15, col2.b * 0.15,
      );
    }
  }

  // Filled ribbon mesh
  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  ribbonGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const ribbonMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  intensityGroup.add(new THREE.Mesh(ribbonGeo, ribbonMat));

  // Crisp glowing top line
  const curveLineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
  const curveLineMat = new THREE.LineBasicMaterial({
    color: isWhite ? 0xf8fafc : activeColorHex.value,
  });
  intensityGroup.add(new THREE.Line(curveLineGeo, curveLineMat));

  // Optional dashed diffraction envelope line
  if (slitMode.value === "double" && showEnvelope.value) {
    const envGeo = new THREE.BufferGeometry().setFromPoints(envPts);
    const envMat = new THREE.LineDashedMaterial({
      color: 0xfbbf24,
      dashSize: 0.18,
      gapSize: 0.11,
      transparent: true,
      opacity: 0.85,
    });
    const envLine = new THREE.Line(envGeo, envMat);
    envLine.computeLineDistances();
    intensityGroup.add(envLine);
  }

  // Subtle baseline axis
  const baseGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(xPos, CURVE_BASE_Y, -SCREEN_HALF_W),
    new THREE.Vector3(xPos, CURVE_BASE_Y, SCREEN_HALF_W),
  ]);
  intensityGroup.add(
    new THREE.Line(
      baseGeo,
      new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.6 }),
    ),
  );
}

// --- Rebuild Probe Cursor, Rays r₁ / r₂ & Path Difference Δr ---
function rebuildProbeAndLabels() {
  clearGroup(probeGroup);
  clearGroup(labelsGroup);

  const xScreen = screenXFromL(screenDistM.value);
  const zProbe = yMmToWorldZ(probeYMm.value);
  const dVis = visualSlitSep();

  // Vertical hairline cursor on screen face
  const cursorGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(xScreen - 0.03, SCREEN_BOTTOM_Y, zProbe),
    new THREE.Vector3(
      xScreen - 0.03,
      showIntensity3D.value
        ? CURVE_BASE_Y + probeStats.value.intensity * CURVE_MAX_HEIGHT
        : SCREEN_BOTTOM_Y + SCREEN_HEIGHT + 0.15,
      zProbe,
    ),
  ]);
  const cursorMat = new THREE.LineDashedMaterial({
    color: 0xfde047,
    dashSize: 0.12,
    gapSize: 0.07,
  });
  const cursorLine = new THREE.Line(cursorGeo, cursorMat);
  cursorLine.computeLineDistances();
  probeGroup.add(cursorLine);

  // Glowing beacon on screen center at probe position
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xfde047 }),
  );
  beacon.position.set(xScreen - 0.04, BEAM_Y, zProbe);
  probeGroup.add(beacon);

  // Beacon on 3D intensity curve
  if (showIntensity3D.value) {
    const curveBeacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    );
    curveBeacon.position.set(
      xScreen - 0.02,
      CURVE_BASE_Y + probeStats.value.intensity * CURVE_MAX_HEIGHT,
      zProbe,
    );
    probeGroup.add(curveBeacon);
  }

  // Probe rays from slits
  if (showProbeRays.value) {
    const pScreen = new THREE.Vector3(xScreen - 0.04, BEAM_Y, zProbe);

    if (slitMode.value === "double") {
      const p1 = new THREE.Vector3(SLIT_X + 0.05, BEAM_Y, -dVis * 0.5);
      const p2 = new THREE.Vector3(SLIT_X + 0.05, BEAM_Y, dVis * 0.5);

      const rayMat = new THREE.LineBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.9,
      });

      probeGroup.add(
        new THREE.Line(new THREE.BufferGeometry().setFromPoints([p1, pScreen]), rayMat),
      );
      probeGroup.add(
        new THREE.Line(new THREE.BufferGeometry().setFromPoints([p2, pScreen]), rayMat),
      );

      // Highlight geometric path difference segment Δr on the longer ray
      const len1 = p1.distanceTo(pScreen);
      const len2 = p2.distanceTo(pScreen);
      const diff = Math.abs(len1 - len2);

      if (diff > 0.04) {
        const longerStart = len1 > len2 ? p1 : p2;
        const dir = new THREE.Vector3().subVectors(pScreen, longerStart).normalize();
        const eqPt = longerStart.clone().addScaledVector(dir, diff);
        const shorterStart = len1 > len2 ? p2 : p1;

        // Rose-red thick tube highlighting Δr
        const deltaCurve = new THREE.LineCurve3(longerStart, eqPt);
        const deltaTube = new THREE.Mesh(
          new THREE.TubeGeometry(deltaCurve, 1, 0.055, 8, false),
          new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
        );
        probeGroup.add(deltaTube);

        // Thin perpendicular dashed line connecting shorter slit to equal-path point
        const perpGeo = new THREE.BufferGeometry().setFromPoints([shorterStart, eqPt]);
        const perpMat = new THREE.LineDashedMaterial({
          color: 0xfda4af,
          dashSize: 0.1,
          gapSize: 0.08,
          transparent: true,
          opacity: 0.8,
        });
        const perpLine = new THREE.Line(perpGeo, perpMat);
        perpLine.computeLineDistances();
        probeGroup.add(perpLine);

        if (showLabels3D.value && diff > 0.25) {
          const midDelta = longerStart.clone().lerp(eqPt, 0.5);
          const lblDr = makeLabelSprite(
            "Δr",
            "#fda4af",
            "rgba(136, 19, 55, 0.85)",
            "rgba(244, 63, 94, 0.65)",
            0.34,
          );
          lblDr.position.set(midDelta.x, BEAM_Y + 0.55, midDelta.z);
          labelsGroup.add(lblDr);
        }
      }
    } else {
      const p0 = new THREE.Vector3(SLIT_X + 0.05, BEAM_Y, 0);
      const rayMat = new THREE.LineBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.88,
      });
      probeGroup.add(
        new THREE.Line(new THREE.BufferGeometry().setFromPoints([p0, pScreen]), rayMat),
      );
    }
  }

  // Distance L dimension bar along the table front edge
  const dimZ = 4.1;
  const dimGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(SLIT_X, 0.08, dimZ),
    new THREE.Vector3(xScreen, 0.08, dimZ),
    new THREE.Vector3(SLIT_X, 0.08, dimZ - 0.2),
    new THREE.Vector3(SLIT_X, 0.08, dimZ + 0.2),
    new THREE.Vector3(xScreen, 0.08, dimZ - 0.2),
    new THREE.Vector3(xScreen, 0.08, dimZ + 0.2),
  ]);
  probeGroup.add(
    new THREE.LineSegments(
      dimGeo,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 }),
    ),
  );

  // 3D Floating Labels
  if (showLabels3D.value) {
    const lblL = makeLabelSprite(
      `L = ${screenDistM.value.toFixed(2)} m`,
      "#7dd3fc",
      "rgba(12, 74, 110, 0.8)",
      "rgba(56, 189, 248, 0.6)",
      0.38,
    );
    lblL.position.set((SLIT_X + xScreen) * 0.5, 0.35, dimZ + 0.4);
    labelsGroup.add(lblL);

    if (slitMode.value === "double") {
      const lblD = makeLabelSprite(
        `d = ${slitSepMm.value.toFixed(2)} mm`,
        "#fde68a",
        "rgba(120, 53, 15, 0.8)",
        "rgba(251, 191, 36, 0.6)",
        0.36,
      );
      lblD.position.set(SLIT_X, SCREEN_BOTTOM_Y + 2.95, 0);
      labelsGroup.add(lblD);
    } else {
      const lblA = makeLabelSprite(
        `a = ${effectiveSlitWidthMm.value.toFixed(2)} mm`,
        "#fde68a",
        "rgba(120, 53, 15, 0.8)",
        "rgba(251, 191, 36, 0.6)",
        0.36,
      );
      lblA.position.set(SLIT_X, SCREEN_BOTTOM_Y + 2.95, 0);
      labelsGroup.add(lblA);
    }
  }
}

// --- Sync Shader Uniforms & Laser Colors ---
function syncVisualState() {
  const hex = activeColorHex.value;
  if (laserApertureMat) laserApertureMat.color.set(hex);
  if (laserBeamMat) {
    laserBeamMat.color.set(hex);
    laserBeamMat.opacity = lightMode.value === "white" ? 0.24 : 0.32;
  }
  if (laserGlowMat) laserGlowMat.color.set(hex);

  if (wavePlaneMesh && waveShaderMat) {
    wavePlaneMesh.visible = showWaveField.value;
    waveShaderMat.uniforms.uScreenX!.value = screenXFromL(screenDistM.value);
    waveShaderMat.uniforms.uSlitSep!.value = visualSlitSep();
    waveShaderMat.uniforms.uSlitWidth!.value = visualSlitWidth();
    waveShaderMat.uniforms.uLambdaVis!.value = 0.42 * (wavelengthNm.value / 532);
    waveShaderMat.uniforms.uSlitMode!.value = slitMode.value === "double" ? 0 : 1;
    waveShaderMat.uniforms.uLightMode!.value = lightMode.value === "white" ? 1 : 0;
    waveShaderMat.uniforms.uUseEnvelope!.value = showEnvelope.value ? 1 : 0;
    waveShaderMat.uniforms.uColor!.value.set(hex);
  }
}

function updateSceneFull() {
  syncVisualState();
  rebuildBarrier();
  updateScreenTexture();
  rebuildScreen();
  rebuildIntensity3D();
  rebuildProbeAndLabels();
}

// --- Chart.js Setup & Reactive Updates ---
function initChart() {
  if (!chartCanvas.value) return;
  const ctx = chartCanvas.value.getContext("2d");
  if (!ctx) return;

  chartInstance = new Chart(ctx, {
    type: "line",
    data: {
      datasets: [
        {
          label: ui.value.chartIntensityLabel,
          data: [],
          borderColor: activeColorHex.value,
          backgroundColor: `${activeColorHex.value}28`,
          borderWidth: 2,
          pointRadius: 0,
          fill: true,
          tension: 0.15,
        },
        {
          label: ui.value.chartEnvelopeLabel,
          data: [],
          borderColor: "#f59e0b",
          borderWidth: 1.5,
          borderDash: [5, 4],
          pointRadius: 0,
          fill: false,
          tension: 0.15,
        },
        {
          label: ui.value.chartProbeLabel,
          data: [],
          borderColor: "#10b981",
          backgroundColor: "#fde047",
          borderWidth: 2,
          pointRadius: 5,
          pointHoverRadius: 6,
          showLine: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "nearest", intersect: false },
      scales: {
        x: {
          type: "linear",
          min: -SCREEN_HALF_Y_MM,
          max: SCREEN_HALF_Y_MM,
          title: {
            display: true,
            text: ui.value.chartAxisY,
            font: { size: 11 },
          },
          ticks: { font: { size: 10 }, maxTicksLimit: 7 },
        },
        y: {
          min: 0,
          max: 1.08,
          title: {
            display: true,
            text: ui.value.chartAxisI,
            font: { size: 11 },
          },
          ticks: { font: { size: 10 }, stepSize: 0.25 },
        },
      },
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 10, font: { size: 10 } },
        },
      },
    },
  });

  updateChart();
}

function updateChart() {
  if (!chartInstance) return;

  const SAMPLES = 220;
  const mainPts: Array<{ x: number; y: number }> = [];
  const envPts: Array<{ x: number; y: number }> = [];

  for (let i = 0; i <= SAMPLES; i++) {
    const yMm = -SCREEN_HALF_Y_MM + (2 * SCREEN_HALF_Y_MM * i) / SAMPLES;
    if (lightMode.value === "white") {
      const w = computeWhiteRGBAt(
        yMm,
        slitSepMm.value,
        effectiveSlitWidthMm.value,
        screenDistM.value,
        slitMode.value,
        showEnvelope.value,
      );
      mainPts.push({ x: Number(yMm.toFixed(2)), y: Number(w.avgIntensity.toFixed(4)) });
      if (slitMode.value === "double" && showEnvelope.value) {
        const e = computeMonoComponents(
          yMm,
          550,
          slitSepMm.value,
          effectiveSlitWidthMm.value,
          screenDistM.value,
          "single",
          true,
        ).envelope;
        envPts.push({ x: Number(yMm.toFixed(2)), y: Number(e.toFixed(4)) });
      }
    } else {
      const res = computeMonoComponents(
        yMm,
        wavelengthNm.value,
        slitSepMm.value,
        effectiveSlitWidthMm.value,
        screenDistM.value,
        slitMode.value,
        showEnvelope.value,
      );
      mainPts.push({ x: Number(yMm.toFixed(2)), y: Number(res.intensity.toFixed(4)) });
      if (slitMode.value === "double" && showEnvelope.value) {
        envPts.push({ x: Number(yMm.toFixed(2)), y: Number(res.envelope.toFixed(4)) });
      }
    }
  }

  const dsMain = chartInstance.data.datasets[0]!;
  const dsEnv = chartInstance.data.datasets[1]!;
  const dsProbe = chartInstance.data.datasets[2]!;

  const lineColor = lightMode.value === "white" ? "#38bdf8" : activeColorHex.value;
  dsMain.label = ui.value.chartIntensityLabel;
  dsMain.data = mainPts;
  dsMain.borderColor = lineColor;
  dsMain.backgroundColor = `${lineColor}28`;

  dsEnv.label = ui.value.chartEnvelopeLabel;
  dsEnv.data = envPts;
  dsEnv.hidden = !(slitMode.value === "double" && showEnvelope.value);

  dsProbe.label = ui.value.chartProbeLabel;
  dsProbe.data = [{ x: probeYMm.value, y: probeStats.value.intensity }];

  const xScale = chartInstance.options.scales?.x;
  const yScale = chartInstance.options.scales?.y;
  if (xScale && "title" in xScale && xScale.title) {
    xScale.title.text = ui.value.chartAxisY;
  }
  if (yScale && "title" in yScale && yScale.title) {
    yScale.title.text = ui.value.chartAxisI;
  }

  chartInstance.update("none");
}

// --- Logging & CSV Export ---
function captureSnapshot() {
  simLogs.value.push({
    timestamp: new Date().toISOString(),
    slitMode: slitMode.value,
    lightMode: lightMode.value,
    wavelengthNm: lightMode.value === "mono" ? wavelengthNm.value : null,
    dMm: slitMode.value === "double" ? slitSepMm.value : null,
    aMm: effectiveSlitWidthMm.value,
    lM: screenDistM.value,
    yMm: probeYMm.value,
    thetaDeg: probeStats.value.thetaDeg,
    pathDiffNm: slitMode.value === "double" ? probeStats.value.pathDiffNm : 0,
    intensity: probeStats.value.intensity,
    orderM:
      slitMode.value === "double" && lightMode.value === "mono"
        ? probeStats.value.orderM
        : null,
  });
}

function clearLogs() {
  simLogs.value = [];
}

function downloadCsv(filename: string, rows: string[]) {
  const blob = new Blob(["\uFEFF" + rows.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportChartToCSV() {
  const header = [ui.value.csvChartY, ui.value.csvChartI, ui.value.csvChartEnv].join(",");
  const rows = [header];
  const SAMPLES = 250;
  for (let i = 0; i <= SAMPLES; i++) {
    const yMm = -SCREEN_HALF_Y_MM + (2 * SCREEN_HALF_Y_MM * i) / SAMPLES;
    const res =
      lightMode.value === "white"
        ? {
            intensity: computeWhiteRGBAt(
              yMm,
              slitSepMm.value,
              effectiveSlitWidthMm.value,
              screenDistM.value,
              slitMode.value,
              showEnvelope.value,
            ).avgIntensity,
            envelope: computeMonoComponents(
              yMm,
              550,
              slitSepMm.value,
              effectiveSlitWidthMm.value,
              screenDistM.value,
              "single",
              true,
            ).envelope,
          }
        : computeMonoComponents(
            yMm,
            wavelengthNm.value,
            slitSepMm.value,
            effectiveSlitWidthMm.value,
            screenDistM.value,
            slitMode.value,
            showEnvelope.value,
          );
    rows.push(
      [yMm.toFixed(3), res.intensity.toFixed(5), res.envelope.toFixed(5)].join(","),
    );
  }
  downloadCsv("double-slit-intensity-curve.csv", rows);
}

function exportLogsToCSV() {
  const entries =
    simLogs.value.length > 0
      ? simLogs.value
      : [
          {
            timestamp: new Date().toISOString(),
            slitMode: slitMode.value,
            lightMode: lightMode.value,
            wavelengthNm: lightMode.value === "mono" ? wavelengthNm.value : null,
            dMm: slitMode.value === "double" ? slitSepMm.value : null,
            aMm: effectiveSlitWidthMm.value,
            lM: screenDistM.value,
            yMm: probeYMm.value,
            thetaDeg: probeStats.value.thetaDeg,
            pathDiffNm: slitMode.value === "double" ? probeStats.value.pathDiffNm : 0,
            intensity: probeStats.value.intensity,
            orderM:
              slitMode.value === "double" && lightMode.value === "mono"
                ? probeStats.value.orderM
                : null,
          },
        ];

  const header = [
    ui.value.csvColTime,
    ui.value.csvColSlitMode,
    ui.value.csvColLightMode,
    ui.value.csvColLambda,
    ui.value.csvColD,
    ui.value.csvColA,
    ui.value.csvColL,
    ui.value.csvColY,
    ui.value.csvColTheta,
    ui.value.csvColPathDiff,
    ui.value.csvColIntensity,
    ui.value.csvColOrder,
  ].join(",");

  const rows = [header];
  for (const e of entries) {
    rows.push(
      [
        e.timestamp,
        e.slitMode,
        e.lightMode,
        e.wavelengthNm ?? "white",
        e.dMm !== null ? e.dMm.toFixed(3) : "",
        e.aMm.toFixed(3),
        e.lM.toFixed(2),
        e.yMm.toFixed(2),
        e.thetaDeg.toFixed(4),
        e.pathDiffNm.toFixed(1),
        e.intensity.toFixed(5),
        e.orderM !== null ? e.orderM.toFixed(3) : "",
      ].join(","),
    );
  }
  downloadCsv("double-slit-experiment-logs.csv", rows);
}

// --- Pointer Dragging on 3D Observation Screen ---
function updatePointerNDC(e: PointerEvent) {
  if (!renderer) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function hitTestScreen(e: PointerEvent): THREE.Vector3 | null {
  if (!camera || !screenHitMesh) return null;
  updatePointerNDC(e);
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObject(screenHitMesh, false);
  return hits.length > 0 ? hits[0]!.point : null;
}

const onPointerDown = (e: PointerEvent) => {
  const hit = hitTestScreen(e);
  if (hit) {
    isDraggingProbe.value = true;
    if (controls) controls.enabled = false;
    probeYMm.value = Number(worldZToYMm(hit.z).toFixed(1));
  }
};

const onPointerMove = (e: PointerEvent) => {
  if (!renderer) return;
  if (isDraggingProbe.value) {
    const hit = hitTestScreen(e);
    if (hit) {
      probeYMm.value = Number(worldZToYMm(hit.z).toFixed(1));
    } else if (camera) {
      // Intersect screen plane even if cursor slightly drifts off top/bottom edge
      updatePointerNDC(e);
      raycaster.setFromCamera(pointerNDC, camera);
      const plane = new THREE.Plane(
        new THREE.Vector3(1, 0, 0),
        -screenXFromL(screenDistM.value),
      );
      const pt = new THREE.Vector3();
      if (raycaster.ray.intersectPlane(plane, pt)) {
        probeYMm.value = Number(worldZToYMm(pt.z).toFixed(1));
      }
    }
    return;
  }

  isHoveringScreen.value = hitTestScreen(e) !== null;
};

const onPointerUp = () => {
  if (isDraggingProbe.value) {
    isDraggingProbe.value = false;
    if (controls) controls.enabled = true;
  }
};

// --- Camera Presets ---
function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const baseZ = 12.6;
  const finalZ = Math.min(controls.maxDistance * 0.9, baseZ * aspectScale);
  camera.position.set(1.2, 7.6 * (aspect < 1.0 ? 1.15 : 1), finalZ);
  controls.target.set(0.3, 0.9, 0);
  controls.update();
}

function focusScreenView() {
  if (!camera || !controls) return;
  const xS = screenXFromL(screenDistM.value);
  const aspect = camera.aspect || 1;
  const dist = aspect < 1.1 ? 10.5 : 7.2;
  camera.position.set(xS - dist, 2.2, 0.01);
  controls.target.set(xS, 2.0, 0);
  controls.update();
}

// --- Initialize Three.js ---
function initThree() {
  if (!canvasContainer.value || !canvasRef.value) return;

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07101f);
  scene.fog = new THREE.Fog(0x07101f, 24, 52);

  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 3.5;
  controls.maxDistance = 32;
  controls.maxPolarAngle = Math.PI * 0.49;

  // Lighting
  scene.add(new THREE.AmbientLight(0xcbd5e1, 0.85));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
  keyLight.position.set(4, 14, 10);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
  rimLight.position.set(-10, 6, -8);
  scene.add(rimLight);

  buildStaticBench();
  updateSceneFull();
  resetCameraView();
  initChart();

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  lastFrameMs = performance.now();
  const animate = (now: number) => {
    animFrameId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0, (now - lastFrameMs) / 1000));
    lastFrameMs = now;

    if (!isPaused.value) {
      simTime += dt;
      if (waveShaderMat) {
        waveShaderMat.uniforms.uTime!.value = simTime;
      }
    }

    controls?.update();
    if (renderer && scene && camera) {
      renderer.render(scene, camera);
    }
  };
  animFrameId = requestAnimationFrame(animate);
}

// --- Desktop Sidebar Resizer ---
function clampSidebarWidth(width: number): number {
  if (!import.meta.client) return width;
  const maxDynamic = Math.max(
    MIN_SIDEBAR_WIDTH,
    window.innerWidth - MIN_CANVAS_WIDTH - 8,
  );
  return Math.min(
    MAX_SIDEBAR_WIDTH,
    maxDynamic,
    Math.max(MIN_SIDEBAR_WIDTH, width),
  );
}

const onResize = (e: MouseEvent) => {
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleWindowResize();
};

const stopResize = () => {
  if (!import.meta.client) return;
  window.removeEventListener("mousemove", onResize);
  window.removeEventListener("mouseup", stopResize);
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
};

const startResize = () => {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
  window.addEventListener("mousemove", onResize);
  window.addEventListener("mouseup", stopResize);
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
  [slitMode, lightMode, wavelengthNm, slitSepMm, slitWidthMm, screenDistM, showEnvelope],
  () => {
    updateSceneFull();
    updateChart();
  },
);

watch([showWaveField, showIntensity3D, showProbeRays, showLabels3D], () => {
  syncVisualState();
  rebuildIntensity3D();
  rebuildProbeAndLabels();
});

watch(probeYMm, () => {
  rebuildProbeAndLabels();
  updateChart();
});

watch(locale, () => {
  rebuildProbeAndLabels();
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

  clearGroup(laserGroup);
  clearGroup(barrierGroup);
  clearGroup(screenGroup);
  clearGroup(intensityGroup);
  clearGroup(probeGroup);
  clearGroup(labelsGroup);

  screenTexture?.dispose();
  waveShaderMat?.dispose();
  wavePlaneMesh?.geometry.dispose();
  chartInstance?.destroy();
  controls?.dispose();
  renderer?.dispose();
});
</script>
