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
          isDraggingObject
            ? 'cursor-grabbing'
            : isHoveringObject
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
              name="lucide:focus"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ activeElementMeta.label }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-amber-300">
            <span>p / f</span>
            <span>{{ objectDistCm.toFixed(1) }} / {{ signedFocalCm >= 0 ? "+" : "" }}{{ signedFocalCm.toFixed(1) }} cm</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-sky-300">
            <span>q</span>
            <span>{{ formattedImageDist }}</span>
          </div>
          <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
            <div class="flex justify-between gap-4 text-emerald-300">
              <span>M</span>
              <span>{{ formattedMagnification }}</span>
            </div>
            <div class="flex justify-between gap-4 text-rose-300">
              <span>h<sub>o</sub> / h<sub>i</sub></span>
              <span>{{ objectHeightCm.toFixed(1) }} / {{ formattedImageHeight }}</span>
            </div>
            <div class="flex justify-between gap-4 pt-0.5">
              <span class="text-slate-300">{{ ui.imageNatureShort }}</span>
              <span :class="natureBadgeColor" class="font-sans font-semibold text-right">
                {{ imageNatureText }}
              </span>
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
              showPrincipalRays
                ? 'btn-primary border-primary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleRaysTitle"
            @click="showPrincipalRays = !showPrincipalRays"
          >
            <Icon name="lucide:sun-medium" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.principalRays }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showExtensions
                ? 'btn-info border-info'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleExtTitle"
            @click="showExtensions = !showExtensions"
          >
            <Icon name="lucide:git-commit-horizontal" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.virtualExt }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showPulses
                ? 'btn-secondary border-secondary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.togglePulsesTitle"
            @click="showPulses = !showPulses"
          >
            <Icon name="lucide:sparkles" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.lightPulses }}</span>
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

      <!-- Bottom Overlay Bar (Drag Hint + Image Nature Badge + Ray Legend) -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <!-- Drag Hint (Desktop / Tablet) -->
        <div
          class="hidden sm:flex items-center gap-1.5 rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-3 py-1.5 text-[11px] border border-white/10 shadow-lg"
        >
          <Icon name="lucide:move" class="h-3.5 w-3.5 text-amber-400" />
          <span>{{ ui.dragObjectHint }}</span>
        </div>

        <!-- Image Nature Pill -->
        <div
          class="rounded-xl backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[10px] sm:text-xs shadow-lg border flex items-center gap-1.5 max-w-full sm:mx-auto font-semibold"
          :class="naturePillClass"
        >
          <Icon :name="naturePillIcon" class="h-3.5 w-3.5 shrink-0" />
          <span class="truncate">{{ imageNatureBadgeFull }}</span>
        </div>

        <!-- Compact Ray Legend -->
        <div
          class="hidden md:flex items-center gap-2.5 rounded-xl bg-slate-900/75 text-slate-200 backdrop-blur-sm px-3 py-1.5 text-[11px] border border-white/10 shadow-lg self-start sm:self-end sm:ml-auto"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-amber-400"></span>
            {{ ui.ray1Short }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-emerald-400"></span>
            {{ ui.ray2Short }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-sky-400"></span>
            {{ ui.ray3Short }}
          </span>
          <span class="flex items-center gap-1 text-slate-300">
            <span class="inline-block h-0.5 w-3 border-t-2 border-dashed border-slate-300"></span>
            {{ ui.virtualShort }}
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
              <Icon name="lucide:focus" class="h-5 w-5 text-primary" />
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
                  formula="\frac{1}{p} + \frac{1}{q} = \frac{1}{f}"
                />
              </div>
              <p class="text-xs text-base-content/75">
                {{ ui.helpEquationNote }}
              </p>
              <div class="overflow-x-auto">
                <MathLatex
                  :inline="false"
                  formula="M = -\frac{q}{p} = \frac{h_i}{h_o}, \qquad f = \frac{R}{2}"
                />
              </div>
              <p class="text-xs text-base-content/75">
                {{ ui.helpSignConvention }}
              </p>
            </div>

            <div class="rounded-xl bg-base-200 p-3 sm:p-4 space-y-2">
              <h4 class="font-bold text-sm flex items-center gap-1.5">
                <Icon name="lucide:sun-medium" class="h-4 w-4 text-amber-500" />
                {{ ui.helpRaysTitle }}
              </h4>
              <ul class="space-y-1.5 text-xs text-base-content/85">
                <li class="flex items-start gap-2">
                  <span class="mt-1 inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400"></span>
                  <span>{{ ui.helpRay1 }}</span>
                </li>
                <li class="flex items-start gap-2">
                  <span class="mt-1 inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400"></span>
                  <span>{{ ui.helpRay2 }}</span>
                </li>
                <li class="flex items-start gap-2">
                  <span class="mt-1 inline-block h-2.5 w-2.5 shrink-0 rounded-full bg-sky-400"></span>
                  <span>{{ ui.helpRay3 }}</span>
                </li>
              </ul>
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
              <span class="font-semibold text-base-content/90">{{ ui.helpRenderingNoteTitle }}</span>
              {{ ui.helpRenderingNote }}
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
          <Icon name="lucide:focus" class="h-4 w-4 text-primary shrink-0" />
          <h1 class="text-sm font-bold truncate">{{ ui.title }}</h1>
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
        <!-- Panel 1: Control Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'control' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Optical Element Selector -->
            <div class="space-y-1.5">
              <label class="text-xs font-semibold text-base-content/80 flex items-center gap-1.5">
                <Icon name="lucide:layers" class="h-3.5 w-3.5 text-primary" />
                {{ ui.elementType }}
              </label>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="opt in elementOptions"
                  :key="opt.id"
                  type="button"
                  class="btn btn-sm lg:btn-xs justify-start gap-1.5 px-2 normal-case"
                  :class="
                    elementType === opt.id
                      ? 'btn-primary'
                      : 'btn-outline border-base-300 hover:bg-base-200'
                  "
                  @click="elementType = opt.id"
                >
                  <Icon :name="opt.icon" class="h-3.5 w-3.5 shrink-0" />
                  <span class="truncate text-[11px]">{{ opt.label }}</span>
                </button>
              </div>
            </div>

            <!-- Object Style (Candle / Arrow) -->
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-base-content/80">
                {{ ui.objectStyle }}
              </span>
              <div class="join">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs join-item gap-1"
                  :class="objectStyle === 'candle' ? 'btn-accent' : 'btn-ghost border border-base-300'"
                  @click="objectStyle = 'candle'"
                >
                  <Icon name="lucide:flame" class="h-3.5 w-3.5" />
                  <span>{{ ui.candle }}</span>
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs join-item gap-1"
                  :class="objectStyle === 'arrow' ? 'btn-accent' : 'btn-ghost border border-base-300'"
                  @click="objectStyle = 'arrow'"
                >
                  <Icon name="lucide:arrow-up" class="h-3.5 w-3.5" />
                  <span>{{ ui.arrow }}</span>
                </button>
              </div>
            </div>

            <!-- Focal Length Slider -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-semibold text-base-content/80">{{ ui.focalLength }} (|f|)</span>
                <span class="font-mono font-bold text-primary">
                  {{ signedFocalCm >= 0 ? "+" : "" }}{{ signedFocalCm.toFixed(0) }} cm
                </span>
              </div>
              <input
                v-model.number="focalMagCm"
                type="range"
                min="15"
                max="45"
                step="1"
                class="range range-primary range-sm lg:range-xs w-full"
              />
              <div class="flex justify-between text-[10px] text-base-content/50 font-mono">
                <span>15 cm</span>
                <span>{{ isLens ? ui.thinLensNote : `R = ${Math.abs(2 * signedFocalCm).toFixed(0)} cm` }}</span>
                <span>45 cm</span>
              </div>
            </div>

            <!-- Object Distance Slider -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-semibold text-base-content/80">{{ ui.objectDistance }} (p)</span>
                <span class="font-mono font-bold text-amber-500">
                  {{ objectDistCm.toFixed(1) }} cm
                </span>
              </div>
              <input
                v-model.number="objectDistCm"
                type="range"
                min="5"
                max="95"
                step="0.5"
                class="range range-warning range-sm lg:range-xs w-full"
              />
              <div class="flex justify-between text-[10px] text-base-content/50 font-mono">
                <span>5 cm</span>
                <span>F: {{ focalMagCm }} / 2F: {{ focalMagCm * 2 }}</span>
                <span>95 cm</span>
              </div>
            </div>

            <!-- Object Height Slider -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-semibold text-base-content/80">{{ ui.objectHeight }} (h<sub>o</sub>)</span>
                <span class="font-mono font-bold text-emerald-500">
                  {{ objectHeightCm.toFixed(1) }} cm
                </span>
              </div>
              <input
                v-model.number="objectHeightCm"
                type="range"
                min="6"
                max="30"
                step="0.5"
                class="range range-success range-sm lg:range-xs w-full"
              />
            </div>

            <!-- Classic Textbook Position Presets -->
            <div class="space-y-1">
              <div class="text-[11px] font-semibold text-base-content/70">
                {{ ui.quickPositions }}
              </div>
              <div class="grid grid-cols-5 gap-1">
                <button
                  v-for="preset in positionPresets"
                  :key="preset.key"
                  type="button"
                  class="btn btn-outline border-base-300 hover:btn-primary h-7 lg:h-6 min-h-0 px-1 text-[10px] font-mono"
                  @click="applyPositionPreset(preset.factor)"
                >
                  {{ preset.label }}
                </button>
              </div>
            </div>

            <!-- Display Toggles -->
            <div class="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-1 border-t border-base-200 text-xs">
              <label class="flex items-center gap-2 cursor-pointer select-none">
                <input
                  v-model="showPrincipalRays"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-primary"
                />
                <span>{{ ui.principalRays }}</span>
              </label>
              <label class="flex items-center gap-2 cursor-pointer select-none">
                <input
                  v-model="showExtensions"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-info"
                />
                <span>{{ ui.virtualExt }}</span>
              </label>
              <label class="flex items-center gap-2 cursor-pointer select-none">
                <input
                  v-model="showFocalMarkers"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-warning"
                />
                <span>{{ ui.focalMarkers }}</span>
              </label>
              <label class="flex items-center gap-2 cursor-pointer select-none">
                <input
                  v-model="showRuler"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-accent"
                />
                <span>{{ ui.benchRuler }}</span>
              </label>
              <label class="flex items-center gap-2 cursor-pointer select-none">
                <input
                  v-model="showPulses"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-secondary"
                />
                <span>{{ ui.lightPulses }}</span>
              </label>
              <label class="flex items-center gap-2 cursor-pointer select-none">
                <input
                  v-model="showLabels3D"
                  type="checkbox"
                  class="checkbox checkbox-xs"
                />
                <span>{{ ui.labels3D }}</span>
              </label>
            </div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                class="btn btn-primary btn-sm lg:btn-xs gap-1"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                {{ ui.reset }}
              </button>
              <button
                type="button"
                class="btn btn-outline btn-sm lg:btn-xs gap-1"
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

        <!-- Panel 2: Analysis Charts -->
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
              v-model="chartMode"
              class="select select-bordered select-sm lg:select-xs w-full"
            >
              <option value="q-vs-p">{{ ui.chartQvsP }}</option>
              <option value="m-vs-p">{{ ui.chartMvsP }}</option>
            </select>

            <div class="h-60 sm:h-64 lg:h-52 w-full">
              <canvas ref="chartCanvas"></canvas>
            </div>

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

        <!-- Panel 3: Live Data & Experiment Log -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'data' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.liveDataPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <!-- Readout Grid -->
            <div class="grid grid-cols-2 gap-1.5 text-xs">
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] text-base-content/60">{{ ui.dataObjectDist }}</div>
                <div class="font-mono font-bold text-amber-500">
                  {{ objectDistCm.toFixed(1) }} cm
                </div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] text-base-content/60">{{ ui.dataImageDist }}</div>
                <div class="font-mono font-bold text-sky-500">
                  {{ formattedImageDist }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] text-base-content/60">{{ ui.dataFocalLen }}</div>
                <div class="font-mono font-bold text-primary">
                  {{ signedFocalCm >= 0 ? "+" : "" }}{{ signedFocalCm.toFixed(1) }} cm
                </div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] text-base-content/60">{{ ui.dataMagnification }}</div>
                <div class="font-mono font-bold text-emerald-500">
                  {{ formattedMagnification }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] text-base-content/60">{{ ui.dataObjectHeight }}</div>
                <div class="font-mono font-bold">
                  +{{ objectHeightCm.toFixed(1) }} cm
                </div>
              </div>
              <div class="rounded-lg bg-base-200 px-2.5 py-1.5">
                <div class="text-[10px] text-base-content/60">{{ ui.dataImageHeight }}</div>
                <div class="font-mono font-bold text-rose-500">
                  {{ formattedImageHeight }}
                </div>
              </div>
            </div>

            <!-- Thin Lens Formula Verification Box -->
            <div class="rounded-lg bg-base-200/80 border border-base-300 px-2.5 py-2 text-[11px] font-mono space-y-0.5">
              <div class="text-base-content/60 font-sans font-semibold text-[10px]">
                {{ ui.equationCheck }}
              </div>
              <div class="flex justify-between">
                <span>1/p + 1/q</span>
                <span class="font-bold">{{ lhsInvCm.toFixed(4) }} cm⁻¹</span>
              </div>
              <div class="flex justify-between text-primary">
                <span>1/f</span>
                <span class="font-bold">{{ rhsInvCm.toFixed(4) }} cm⁻¹</span>
              </div>
            </div>

            <!-- Image Classification Badge -->
            <div class="rounded-lg border px-2.5 py-2 text-xs font-semibold flex items-center justify-between gap-2" :class="natureSummaryClass">
              <span>{{ ui.imageNatureShort }}</span>
              <span class="text-right">{{ imageNatureText }}</span>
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

type OpticalElementType =
  | "convex-lens"
  | "concave-lens"
  | "concave-mirror"
  | "convex-mirror";

type ObjectStyle = "candle" | "arrow";
type ChartMode = "q-vs-p" | "m-vs-p";
type MobilePanelTab = "control" | "chart" | "data";

interface OpticsLogEntry {
  timestamp: string;
  element: OpticalElementType;
  focalCm: number;
  objectDistCm: number;
  imageDistCm: number | null;
  magnification: number | null;
  objectHeightCm: number;
  imageHeightCm: number | null;
  nature: string;
}

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        title: "薄透鏡與面鏡成像",
        domainBadge: "光學",
        loadingEnv: "正在載入 3D 光學實驗台…",
        dragResizeTitle: "拖曳以調整側邊欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        liveDataPanel: "即時數據",
        elementType: "光學元件類型",
        convexLens: "凸透鏡",
        concaveLens: "凹透鏡",
        concaveMirror: "凹面鏡",
        convexMirror: "凸面鏡",
        objectStyle: "物體樣式",
        candle: "蠟燭",
        arrow: "箭頭",
        focalLength: "焦距",
        thinLensNote: "薄透鏡近似",
        objectDistance: "物距",
        objectHeight: "物高",
        quickPositions: "經典物距預設",
        principalRays: "三條光線",
        virtualExt: "虛線延長",
        focalMarkers: "焦點標記",
        benchRuler: "刻度尺",
        lightPulses: "光波脈衝",
        labels3D: "3D 標籤",
        reset: "重置",
        pause: "暫停",
        resume: "繼續",
        toggleRaysTitle: "顯示／隱藏三條特殊光線",
        toggleExtTitle: "顯示／隱藏虛像與虛焦點延長線",
        togglePulsesTitle: "顯示／隱藏光線行進脈衝",
        resetCameraTitle: "重設相機視角",
        helpTitle: "物理說明與操作指南",
        dragObjectHint: "拖曳蠟燭／箭頭左右移動物距、上下調整高度",
        ray1Short: "平行→焦點",
        ray2Short: "過鏡心/頂點",
        ray3Short: "過焦點→平行",
        virtualShort: "虛延長",
        imageNatureShort: "成像性質",
        atInfinity: "無窮遠 (∞)",
        real: "實像",
        virtual: "虛像",
        inverted: "倒立",
        upright: "正立",
        magnified: "放大",
        diminished: "縮小",
        sameSize: "等大",
        noImageAtFocus: "位於焦點：出射光平行（不成像）",
        chartQvsP: "像距 q — 物距 p 關係曲線",
        chartMvsP: "放大率 M — 物距 p 關係曲線",
        chartAxisP: "物距 p (cm)",
        chartAxisQ: "像距 q (cm)",
        chartAxisM: "橫向放大率 M",
        chartRealCurve: "實像 (q > 0)",
        chartVirtualCurve: "虛像 (q < 0)",
        chartMagCurve: "放大率 M(p)",
        chartCurrentPoint: "目前位置",
        exportChartCsv: "匯出圖表 CSV",
        dataObjectDist: "物距 (p)",
        dataImageDist: "像距 (q)",
        dataFocalLen: "焦距 (f)",
        dataMagnification: "放大率 (M)",
        dataObjectHeight: "物高 (h₀)",
        dataImageHeight: "像高 (hᵢ)",
        equationCheck: "高斯成像公式驗證",
        recordPoint: "紀錄實驗點",
        clearLogsTitle: "清除紀錄",
        exportSimCsv: "匯出實驗紀錄 CSV",
        helpModalTitle: "薄透鏡與面鏡成像 — 物理原理與說明",
        helpOverview:
          "本模擬器在 3D 光學實驗台上即時繪製薄透鏡（凸透鏡、凹透鏡）與球面鏡（凹面鏡、凸面鏡）的三條特殊光線，幫助觀察實像、虛像、放大／縮小與正立／倒立隨物距 p 的連續變化。",
        helpEquationsTitle: "核心公式",
        helpEquationNote:
          "高斯成像公式適用於近軸薄透鏡與小孔徑球面鏡。當 p = f 時，1/q = 0，出射光互相平行並於無窮遠處交會。",
        helpSignConvention:
          "符號約定（物體在左側，p > 0）：會聚元件（凸透鏡、凹面鏡）f > 0；發散元件（凹透鏡、凸面鏡）f < 0。q > 0 為實像（透鏡在右側、面鏡在左側），q < 0 為虛像（透鏡在左側、面鏡在鏡後）。M < 0 代表倒立，M > 0 代表正立。",
        helpRaysTitle: "三條特殊光線",
        helpRay1: "光線 1（琥珀色）：平行主軸入射，折射／反射後通過焦點 F（發散元件則反向延長通過虛焦點）。",
        helpRay2: "光線 2（翡翠綠）：透鏡過鏡心 O 直行不偏折；面鏡射向頂點 V 依反射定律對稱反射。",
        helpRay3: "光線 3（天藍色）：通過物側焦點（或朝向遠側虛焦點）入射，折射／反射後平行主軸。",
        helpControlsTitle: "互動操作",
        helpControl1: "直接在 3D 畫布上按住並拖曳蠟燭或箭頭，可即時改變物距 p 與物高 h₀。",
        helpControl2: "點擊「經典物距預設」（<F、F、1.5F、2F、2.8F）快速對照課本成像規律。",
        helpControl3: "拖曳空白區域可旋轉 3D 視角、滾輪縮放；點擊右上角重設按鈕可回到正視光學台角度。",
        helpControl4: "在「分析圖表」可即時觀察當前狀態落在 q(p) 與 M(p) 曲線的位置，並支援匯出 CSV。",
        helpRenderingNoteTitle: "3D 模型說明：",
        helpRenderingNote:
          "光學元件（雙凸／雙凹玻璃透鏡、鍍銀凹／凸面鏡）、光學導軌、刻度尺與蠟燭火焰皆以 Three.js 即時程序化幾何建立，確保幾何曲率與物理主平面精準對齊，未使用外部 3D 模型。",
        close: "關閉",
        labelObject: "物體",
        labelImageReal: "實像",
        labelImageVirtual: "虛像",
        csvColTime: "Timestamp",
        csvColElement: "Element",
        csvColF: "f (cm)",
        csvColP: "p (cm)",
        csvColQ: "q (cm)",
        csvColM: "M",
        csvColHo: "ho (cm)",
        csvColHi: "hi (cm)",
        csvColNature: "Image Nature",
      }
    : {
        title: "Thin Lens & Mirror Imaging",
        domainBadge: "Optics",
        loadingEnv: "Loading 3D optical bench…",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        liveDataPanel: "Live Data",
        elementType: "Optical Element",
        convexLens: "Convex Lens",
        concaveLens: "Concave Lens",
        concaveMirror: "Concave Mirror",
        convexMirror: "Convex Mirror",
        objectStyle: "Object Style",
        candle: "Candle",
        arrow: "Arrow",
        focalLength: "Focal Length",
        thinLensNote: "Thin lens approx.",
        objectDistance: "Object Distance",
        objectHeight: "Object Height",
        quickPositions: "Classic Position Presets",
        principalRays: "3 Rays",
        virtualExt: "Extensions",
        focalMarkers: "F / 2F",
        benchRuler: "Ruler",
        lightPulses: "Pulses",
        labels3D: "3D Labels",
        reset: "Reset",
        pause: "Pause",
        resume: "Resume",
        toggleRaysTitle: "Toggle the 3 principal rays",
        toggleExtTitle: "Toggle virtual ray extension lines",
        togglePulsesTitle: "Toggle animated light pulses",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Physics Guide & Help",
        dragObjectHint: "Drag candle/arrow left-right for p and up-down for height",
        ray1Short: "Parallel → F",
        ray2Short: "Center / Vertex",
        ray3Short: "F → Parallel",
        virtualShort: "Virtual",
        imageNatureShort: "Image Nature",
        atInfinity: "Infinity (∞)",
        real: "Real",
        virtual: "Virtual",
        inverted: "Inverted",
        upright: "Upright",
        magnified: "Magnified",
        diminished: "Diminished",
        sameSize: "Same Size",
        noImageAtFocus: "At focal point: parallel outgoing rays (no image)",
        chartQvsP: "Image Distance q vs. Object Distance p",
        chartMvsP: "Magnification M vs. Object Distance p",
        chartAxisP: "Object Distance p (cm)",
        chartAxisQ: "Image Distance q (cm)",
        chartAxisM: "Lateral Magnification M",
        chartRealCurve: "Real (q > 0)",
        chartVirtualCurve: "Virtual (q < 0)",
        chartMagCurve: "Magnification M(p)",
        chartCurrentPoint: "Current State",
        exportChartCsv: "Export Chart CSV",
        dataObjectDist: "Object Dist. (p)",
        dataImageDist: "Image Dist. (q)",
        dataFocalLen: "Focal Length (f)",
        dataMagnification: "Magnification (M)",
        dataObjectHeight: "Object Height (h₀)",
        dataImageHeight: "Image Height (hᵢ)",
        equationCheck: "Gaussian Equation Check",
        recordPoint: "Log Point",
        clearLogsTitle: "Clear logged points",
        exportSimCsv: "Export Experiment CSV",
        helpModalTitle: "Thin Lens & Mirror Imaging — Physics Guide",
        helpOverview:
          "This interactive 3D optical bench traces the three principal rays through thin lenses (convex, concave) and spherical mirrors (concave, convex) so you can watch real and virtual images shift, invert, and magnify in real time.",
        helpEquationsTitle: "Core Equations",
        helpEquationNote:
          "The Gaussian imaging equation holds in the paraxial thin-lens and small-aperture mirror approximation. When p = f, 1/q = 0 and outgoing rays leave parallel to each other.",
        helpSignConvention:
          "Sign convention (object on the left, p > 0): converging elements (convex lens, concave mirror) have f > 0; diverging elements (concave lens, convex mirror) have f < 0. q > 0 forms a real image (right of a lens, in front of a mirror), while q < 0 forms a virtual image (left of a lens, behind a mirror). M < 0 is inverted; M > 0 is upright.",
        helpRaysTitle: "The Three Principal Rays",
        helpRay1: "Ray 1 (Amber): Parallel to the optical axis, refracting/reflecting through focal point F (or appearing to diverge from virtual F).",
        helpRay2: "Ray 2 (Emerald): Passes straight through optical center O of a lens, or reflects symmetrically at vertex V of a mirror.",
        helpRay3: "Ray 3 (Sky): Aimed through the object-side focal point (or toward the virtual focus) and exits parallel to the optical axis.",
        helpControlsTitle: "Interactions",
        helpControl1: "Click and drag the candle or arrow directly in the 3D scene to change object distance p and height h₀.",
        helpControl2: "Use the classic preset buttons (<F, F, 1.5F, 2F, 2.8F) to jump between textbook imaging cases.",
        helpControl3: "Drag empty space to orbit, scroll to zoom, and click Reset Camera to return to the front optical bench view.",
        helpControl4: "Switch the Analysis Chart between q(p) and M(p) to inspect asymptotes and export curves or logged experiments to CSV.",
        helpRenderingNoteTitle: "3D Geometry Note: ",
        helpRenderingNote:
          "All optical elements (biconvex/biconcave glass lenses, silvered concave/convex mirrors), optical rail, ruler markings, and animated candle are procedurally generated with Three.js so curved surfaces align exactly with the principal plane.",
        close: "Close",
        labelObject: "Object",
        labelImageReal: "Real Image",
        labelImageVirtual: "Virtual Image",
        csvColTime: "Timestamp",
        csvColElement: "Element",
        csvColF: "f (cm)",
        csvColP: "p (cm)",
        csvColQ: "q (cm)",
        csvColM: "M",
        csvColHo: "ho (cm)",
        csvColHi: "hi (cm)",
        csvColNature: "Image Nature",
      },
);

useHead({
  title: computed(() => `${ui.value.title} | PhySim`),
});

useSeoMeta({
  description: computed(() => ui.value.helpOverview),
});

// Layout & Responsive State (physim-responsive)
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const isClient = ref(false);
const showHelpModal = ref(false);

// Scene & Physics Constants (1 Three.js unit = 10 cm)
const CM_TO_UNIT = 0.1;
const BENCH_HALF_W = 10.2; // 102 cm each side
const RAY_EXTENT_X = 10.2;
const APERTURE_HALF_H = 3.55; // optical element half-height (35.5 cm)
const MAX_DISPLAY_Q_CM = 450;

// Simulation Reactive Parameters
const elementType = ref<OpticalElementType>("convex-lens");
const objectStyle = ref<ObjectStyle>("candle");
const focalMagCm = ref(25);
const objectDistCm = ref(60);
const objectHeightCm = ref(18);

const showPrincipalRays = ref(true);
const showExtensions = ref(true);
const showFocalMarkers = ref(true);
const showRuler = ref(true);
const showPulses = ref(true);
const showLabels3D = ref(true);
const isPaused = ref(false);

const chartMode = ref<ChartMode>("q-vs-p");
const simLogs = ref<OpticsLogEntry[]>([]);

// Pointer drag state
const isHoveringObject = ref(false);
const isDraggingObject = ref(false);
let dragMode: "both" | "horizontal" = "both";

// Derived Optics Properties
const isLens = computed(
  () =>
    elementType.value === "convex-lens" || elementType.value === "concave-lens",
);
const isConverging = computed(
  () =>
    elementType.value === "convex-lens" ||
    elementType.value === "concave-mirror",
);
const signedFocalCm = computed(() =>
  isConverging.value ? focalMagCm.value : -focalMagCm.value,
);

const elementOptions = computed(() => [
  { id: "convex-lens" as const, label: ui.value.convexLens, icon: "lucide:circle-dot" },
  { id: "concave-lens" as const, label: ui.value.concaveLens, icon: "lucide:unfold-horizontal" },
  { id: "concave-mirror" as const, label: ui.value.concaveMirror, icon: "lucide:parentheses" },
  { id: "convex-mirror" as const, label: ui.value.convexMirror, icon: "lucide:shield" },
]);

const activeElementMeta = computed(
  () =>
    elementOptions.value.find((e) => e.id === elementType.value) ||
    elementOptions.value[0]!,
);

const positionPresets = computed(() => [
  { key: "sub-f", label: "0.6F", factor: 0.6 },
  { key: "at-f", label: "F", factor: 1.0 },
  { key: "mid", label: "1.5F", factor: 1.5 },
  { key: "at-2f", label: "2F", factor: 2.0 },
  { key: "far", label: "2.8F", factor: 2.8 },
]);

interface OpticsResult {
  fCm: number;
  pCm: number;
  qCm: number | null;
  m: number | null;
  hiCm: number | null;
  isAtFocus: boolean;
  isReal: boolean;
  isUpright: boolean;
  sizeClass: "magnified" | "diminished" | "same" | "none";
  imageXUnit: number | null;
  imageHUnit: number | null;
}

const optics = computed<OpticsResult>(() => {
  const f = signedFocalCm.value;
  const p = objectDistCm.value;
  const ho = objectHeightCm.value;
  const denom = p - f;

  if (Math.abs(denom) < 0.08) {
    return {
      fCm: f,
      pCm: p,
      qCm: null,
      m: null,
      hiCm: null,
      isAtFocus: true,
      isReal: false,
      isUpright: true,
      sizeClass: "none",
      imageXUnit: null,
      imageHUnit: null,
    };
  }

  const q = (p * f) / denom;
  const m = -q / p;
  const hi = m * ho;
  const absM = Math.abs(m);
  const sizeClass =
    absM > 1.03 ? "magnified" : absM < 0.97 ? "diminished" : "same";
  const imageXCm = isLens.value ? q : -q;

  return {
    fCm: f,
    pCm: p,
    qCm: q,
    m,
    hiCm: hi,
    isAtFocus: false,
    isReal: q > 0,
    isUpright: m > 0,
    sizeClass,
    imageXUnit: imageXCm * CM_TO_UNIT,
    imageHUnit: hi * CM_TO_UNIT,
  };
});

const formattedImageDist = computed(() => {
  if (optics.value.isAtFocus || optics.value.qCm === null) {
    return ui.value.atInfinity;
  }
  const q = optics.value.qCm;
  if (Math.abs(q) > MAX_DISPLAY_Q_CM) {
    return `${q > 0 ? "+" : "−"}${ui.value.atInfinity}`;
  }
  return `${q >= 0 ? "+" : ""}${q.toFixed(1)} cm`;
});

const formattedMagnification = computed(() => {
  if (optics.value.isAtFocus || optics.value.m === null) return "∞";
  const m = optics.value.m;
  return `${m >= 0 ? "+" : ""}${m.toFixed(2)}×`;
});

const formattedImageHeight = computed(() => {
  if (optics.value.isAtFocus || optics.value.hiCm === null) return "∞";
  const hi = optics.value.hiCm;
  if (Math.abs(hi) > 300) return `${hi > 0 ? "+" : "−"}∞`;
  return `${hi >= 0 ? "+" : ""}${hi.toFixed(1)} cm`;
});

const lhsInvCm = computed(() => {
  const invP = 1 / objectDistCm.value;
  const invQ =
    optics.value.isAtFocus || optics.value.qCm === null
      ? 0
      : 1 / optics.value.qCm;
  return invP + invQ;
});
const rhsInvCm = computed(() => 1 / signedFocalCm.value);

const imageNatureText = computed(() => {
  if (optics.value.isAtFocus) return ui.value.atInfinity;
  const rv = optics.value.isReal ? ui.value.real : ui.value.virtual;
  const ori = optics.value.isUpright ? ui.value.upright : ui.value.inverted;
  const sz =
    optics.value.sizeClass === "magnified"
      ? ui.value.magnified
      : optics.value.sizeClass === "diminished"
        ? ui.value.diminished
        : ui.value.sameSize;
  return isZh.value ? `${ori}・${sz}・${rv}` : `${rv} · ${ori} · ${sz}`;
});

const imageNatureBadgeFull = computed(() =>
  optics.value.isAtFocus ? ui.value.noImageAtFocus : imageNatureText.value,
);

const natureBadgeColor = computed(() => {
  if (optics.value.isAtFocus) return "text-amber-300";
  return optics.value.isReal ? "text-emerald-300" : "text-violet-300";
});

const naturePillClass = computed(() => {
  if (optics.value.isAtFocus) {
    return "bg-amber-950/80 border-amber-400/50 text-amber-200";
  }
  if (optics.value.isReal) {
    return "bg-emerald-950/80 border-emerald-400/50 text-emerald-200";
  }
  return "bg-violet-950/80 border-violet-400/50 text-violet-200";
});

const naturePillIcon = computed(() => {
  if (optics.value.isAtFocus) return "lucide:infinity";
  return optics.value.isReal ? "lucide:check-circle-2" : "lucide:ghost";
});

const natureSummaryClass = computed(() => {
  if (optics.value.isAtFocus) {
    return "bg-amber-500/10 border-amber-500/35 text-amber-700 dark:text-amber-300";
  }
  if (optics.value.isReal) {
    return "bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-300";
  }
  return "bg-violet-500/10 border-violet-500/35 text-violet-700 dark:text-violet-300";
});

// DOM & Three.js refs
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvas = ref<HTMLCanvasElement | null>(null);

let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let chartInstance: Chart | null = null;
let animFrameId: number | null = null;
let simTime = 0;
let lastFrameTime = 0;

// Scene groups
let elementGroup: THREE.Group | null = null;
let objectGroup: THREE.Group | null = null;
let imageGroup: THREE.Group | null = null;
let raysGroup: THREE.Group | null = null;
let focalGroup: THREE.Group | null = null;
let rulerGroup: THREE.Group | null = null;
let labelsGroup: THREE.Group | null = null;
let pulsesGroup: THREE.Group | null = null;
let flameMeshRef: THREE.Mesh | null = null;
let flameGlowRef: THREE.Mesh | null = null;

interface RayPulsePath {
  points: THREE.Vector3[];
  lengths: number[];
  totalLen: number;
  color: string;
  meshes: THREE.Mesh[];
  speed: number;
}
const activePulsePaths: RayPulsePath[] = [];

// Raycasting helpers
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const dragIntersect = new THREE.Vector3();

// Colors for the 3 principal rays
const RAY_COLORS = {
  ray1: "#fbbf24", // Amber: Parallel -> F
  ray2: "#34d399", // Emerald: Optical Center / Vertex
  ray3: "#38bdf8", // Sky: F -> Parallel
};

function clearGroup(group: THREE.Group | null) {
  if (!group) return;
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
        const mats = Array.isArray(obj.material)
          ? obj.material
          : [obj.material];
        for (const m of mats) m?.dispose();
      } else if (obj instanceof THREE.Sprite) {
        const map = obj.material.map;
        map?.dispose();
        obj.material.dispose();
      }
    });
  }
}

function makeTextSprite(
  text: string,
  opts: {
    color?: string;
    bgColor?: string;
    borderColor?: string;
    fontSize?: number;
    scale?: number;
  } = {},
): THREE.Sprite {
  const {
    color = "#f8fafc",
    bgColor = "rgba(15, 23, 42, 0.85)",
    borderColor = "rgba(148, 163, 184, 0.35)",
    fontSize = 30,
    scale = 0.48,
  } = opts;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  const font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`;
  ctx.font = font;
  const metrics = ctx.measureText(text);
  const padX = 20;
  const padY = 12;
  const w = Math.ceil(metrics.width + padX * 2);
  const h = Math.ceil(fontSize + padY * 2);
  canvas.width = w;
  canvas.height = h;

  ctx.font = font;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // Rounded pill background
  const r = 14;
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(w - r, 0);
  ctx.quadraticCurveTo(w, 0, w, r);
  ctx.lineTo(w, h - r);
  ctx.quadraticCurveTo(w, h, w - r, h);
  ctx.lineTo(r, h);
  ctx.quadraticCurveTo(0, h, 0, h - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();
  ctx.fill();

  ctx.lineWidth = 3;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.fillText(text, w / 2, h / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  const aspect = w / h;
  sprite.scale.set(scale * aspect, scale, 1);
  sprite.renderOrder = 20;
  return sprite;
}

// Build realistic 3D optical bench & ruler
function buildOpticalBench() {
  if (!scene) return;

  // Main horizontal optical axis line
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-BENCH_HALF_W - 0.6, 0, 0),
    new THREE.Vector3(BENCH_HALF_W + 0.6, 0, 0),
  ]);
  const axisMat = new THREE.LineDashedMaterial({
    color: "#cbd5e1",
    dashSize: 0.25,
    gapSize: 0.16,
    transparent: true,
    opacity: 0.55,
  });
  const axisLine = new THREE.Line(axisGeo, axisMat);
  axisLine.computeLineDistances();
  scene.add(axisLine);

  // Subtle background reference grid
  const bgGrid = new THREE.GridHelper(22, 22, "#1e293b", "#0f172a");
  bgGrid.rotation.x = Math.PI / 2;
  bgGrid.position.z = -1.8;
  scene.add(bgGrid);

  // Optical Bench Rail Base beneath axis
  const railY = -4.25;
  const railMat = new THREE.MeshStandardMaterial({
    color: "#1e293b",
    metalness: 0.65,
    roughness: 0.35,
  });
  const railBody = new THREE.Mesh(
    new THREE.BoxGeometry(BENCH_HALF_W * 2 + 1.0, 0.36, 1.5),
    railMat,
  );
  railBody.position.set(0, railY, 0);
  scene.add(railBody);

  // Brushed metallic top tracks
  const trackMat = new THREE.MeshStandardMaterial({
    color: "#64748b",
    metalness: 0.85,
    roughness: 0.22,
  });
  for (const zOff of [-0.52, 0.52]) {
    const track = new THREE.Mesh(
      new THREE.BoxGeometry(BENCH_HALF_W * 2 + 0.9, 0.08, 0.18),
      trackMat,
    );
    track.position.set(0, railY + 0.21, zOff);
    scene.add(track);
  }

  // End-caps / legs
  const legMat = new THREE.MeshStandardMaterial({
    color: "#0f172a",
    metalness: 0.5,
    roughness: 0.6,
  });
  for (const xLeg of [-BENCH_HALF_W + 0.4, 0, BENCH_HALF_W - 0.4]) {
    const leg = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 1.1, 1.75),
      legMat,
    );
    leg.position.set(xLeg, railY - 0.72, 0);
    scene.add(leg);
  }

  // Subtle floor plane
  const labFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 26),
    new THREE.MeshStandardMaterial({
      color: "#091326",
      metalness: 0.1,
      roughness: 0.85,
    }),
  );
  labFloor.rotation.x = -Math.PI / 2;
  labFloor.position.y = railY - 1.27;
  scene.add(labFloor);
}

// Rebuild ruler tick marks along the optical bench
function rebuildRuler() {
  if (!rulerGroup) return;
  clearGroup(rulerGroup);
  if (!showRuler.value) return;

  const railTopY = -4.04;
  const tickPoints: THREE.Vector3[] = [];
  for (let cm = -100; cm <= 100; cm += 5) {
    const x = cm * CM_TO_UNIT;
    const isMajor = cm % 20 === 0;
    const isMid = cm % 10 === 0;
    const tickH = isMajor ? 0.28 : isMid ? 0.18 : 0.1;
    tickPoints.push(
      new THREE.Vector3(x, railTopY, 0.78),
      new THREE.Vector3(x, railTopY - tickH, 0.78),
    );
    if (isMajor && cm !== 0) {
      const sp = makeTextSprite(`${Math.abs(cm)}`, {
        color: "#cbd5e1",
        bgColor: "rgba(15, 23, 42, 0.6)",
        borderColor: "rgba(100, 116, 139, 0.3)",
        fontSize: 24,
        scale: 0.32,
      });
      sp.position.set(x, railTopY - 0.56, 0.8);
      rulerGroup.add(sp);
    }
  }
  const tickGeo = new THREE.BufferGeometry().setFromPoints(tickPoints);
  const tickMat = new THREE.LineBasicMaterial({
    color: "#94a3b8",
    transparent: true,
    opacity: 0.75,
  });
  rulerGroup.add(new THREE.LineSegments(tickGeo, tickMat));
}

// Build 3D Optical Element (Convex/Concave Lens or Concave/Convex Mirror)
function rebuildOpticalElement() {
  if (!elementGroup) return;
  clearGroup(elementGroup);

  const fUnit = focalMagCm.value * CM_TO_UNIT;
  const H = APERTURE_HALF_H;
  const curveDepth = THREE.MathUtils.clamp(0.45 + 0.9 / Math.max(1.5, fUnit), 0.28, 0.92);

  // Brass/steel pedestal connecting element to optical rail
  const mountMat = new THREE.MeshStandardMaterial({
    color: "#334155",
    metalness: 0.75,
    roughness: 0.3,
  });
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 0.7, 16),
    mountMat,
  );
  stem.position.set(0, -H - 0.28, 0);
  elementGroup.add(stem);

  const carriage = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.36, 1.56),
    new THREE.MeshStandardMaterial({
      color: "#475569",
      metalness: 0.7,
      roughness: 0.35,
    }),
  );
  carriage.position.set(0, -4.08, 0);
  elementGroup.add(carriage);

  // Principal plane dashed vertical reference line
  const planeLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, -H - 0.1, -0.02),
    new THREE.Vector3(0, H + 0.55, -0.02),
  ]);
  const planeLineMat = new THREE.LineDashedMaterial({
    color: "#38bdf8",
    dashSize: 0.18,
    gapSize: 0.12,
    transparent: true,
    opacity: 0.45,
  });
  const planeLine = new THREE.Line(planeLineGeo, planeLineMat);
  planeLine.computeLineDistances();
  elementGroup.add(planeLine);

  const rimMat = new THREE.MeshStandardMaterial({
    color: "#94a3b8",
    metalness: 0.85,
    roughness: 0.22,
  });

  if (isLens.value) {
    // 2D cross-section profile rotated via LatheGeometry around Y axis (wait: Lathe rotates around Y; we want optical axis along X!)
    // So build cross-section profile in (radius=r, y=height), then rotate Z by Math.PI/2? No! Optical axis is X, lens plane is YZ!
    // If we lathe a circular disc centered at origin with normal along Y, rotating Z by -PI/2 aligns its normal along X!
    const profile: THREE.Vector2[] = [];
    const steps = 24;
    if (elementType.value === "convex-lens") {
      // Biconvex: thick center, thin edge
      const halfCenter = curveDepth * 0.62;
      const halfEdge = 0.08;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps; // 0 (center) -> 1 (rim)
        const r = Math.max(0.003, t * H);
        const y = halfEdge + (halfCenter - halfEdge) * Math.sqrt(Math.max(0, 1 - t * t));
        profile.push(new THREE.Vector2(r, y));
      }
      for (let i = steps; i >= 0; i--) {
        const t = i / steps;
        const r = Math.max(0.003, t * H);
        const y = -(halfEdge + (halfCenter - halfEdge) * Math.sqrt(Math.max(0, 1 - t * t)));
        profile.push(new THREE.Vector2(r, y));
      }
    } else {
      // Biconcave: thin center, thick edge
      const halfCenter = 0.1;
      const halfEdge = curveDepth * 0.72;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const r = Math.max(0.003, t * H);
        const y = halfCenter + (halfEdge - halfCenter) * t * t;
        profile.push(new THREE.Vector2(r, y));
      }
      for (let i = steps; i >= 0; i--) {
        const t = i / steps;
        const r = Math.max(0.003, t * H);
        const y = -(halfCenter + (halfEdge - halfCenter) * t * t);
        profile.push(new THREE.Vector2(r, y));
      }
    }

    const lensGeo = new THREE.LatheGeometry(profile, 48);
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: "#7dd3fc",
      transparent: true,
      opacity: 0.32,
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.2,
      ior: 1.5,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const lensMesh = new THREE.Mesh(lensGeo, lensMat);
    lensMesh.rotation.z = -Math.PI / 2;
    elementGroup.add(lensMesh);

    // Subtle crisp glass rim ring
    const ringGeo = new THREE.TorusGeometry(H, 0.065, 14, 64);
    const ring = new THREE.Mesh(ringGeo, rimMat);
    ring.rotation.y = Math.PI / 2;
    elementGroup.add(ring);

    // Highlighted XY cross-section edge so textbook lens shape reads clearly from front view
    const crossPts: THREE.Vector3[] = [];
    const nCurve = 32;
    if (elementType.value === "convex-lens") {
      const halfCenter = curveDepth * 0.62;
      const halfEdge = 0.08;
      for (let i = 0; i <= nCurve; i++) {
        const y = -H + (2 * H * i) / nCurve;
        const t = Math.abs(y) / H;
        const x = halfEdge + (halfCenter - halfEdge) * Math.sqrt(Math.max(0, 1 - t * t));
        crossPts.push(new THREE.Vector3(x, y, 0));
      }
      for (let i = nCurve; i >= 0; i--) {
        const y = -H + (2 * H * i) / nCurve;
        const t = Math.abs(y) / H;
        const x = -(halfEdge + (halfCenter - halfEdge) * Math.sqrt(Math.max(0, 1 - t * t)));
        crossPts.push(new THREE.Vector3(x, y, 0));
      }
      crossPts.push(crossPts[0]!.clone());
    } else {
      const halfCenter = 0.1;
      const halfEdge = curveDepth * 0.72;
      for (let i = 0; i <= nCurve; i++) {
        const y = -H + (2 * H * i) / nCurve;
        const t = Math.abs(y) / H;
        const x = halfCenter + (halfEdge - halfCenter) * t * t;
        crossPts.push(new THREE.Vector3(x, y, 0));
      }
      for (let i = nCurve; i >= 0; i--) {
        const y = -H + (2 * H * i) / nCurve;
        const t = Math.abs(y) / H;
        const x = -(halfCenter + (halfEdge - halfCenter) * t * t);
        crossPts.push(new THREE.Vector3(x, y, 0));
      }
      crossPts.push(crossPts[0]!.clone());
    }
    const outline = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(crossPts),
      new THREE.LineBasicMaterial({
        color: "#bae6fd",
        transparent: true,
        opacity: 0.9,
      }),
    );
    elementGroup.add(outline);
  } else {
    // Spherical Mirror (Concave curves open toward -x; Convex bulges toward -x)
    const dir = elementType.value === "concave-mirror" ? -1 : 1; // edge x relative to vertex
    const mirrorDepth = curveDepth * 0.85;
    const thickness = 0.18;
    const steps = 24;

    const frontProfile: THREE.Vector2[] = [];
    const backProfile: THREE.Vector2[] = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const r = Math.max(0.003, t * H);
      const yVal = dir * mirrorDepth * t * t;
      frontProfile.push(new THREE.Vector2(r, yVal));
      backProfile.push(new THREE.Vector2(r, yVal + thickness));
    }

    const frontGeo = new THREE.LatheGeometry(frontProfile, 48);
    const mirrorMat = new THREE.MeshStandardMaterial({
      color: "#e2e8f0",
      metalness: 0.92,
      roughness: 0.08,
      side: THREE.DoubleSide,
    });
    const frontMesh = new THREE.Mesh(frontGeo, mirrorMat);
    frontMesh.rotation.z = -Math.PI / 2;
    elementGroup.add(frontMesh);

    const backGeo = new THREE.LatheGeometry(backProfile, 48);
    const backMat = new THREE.MeshStandardMaterial({
      color: "#334155",
      metalness: 0.35,
      roughness: 0.72,
      side: THREE.DoubleSide,
    });
    const backMesh = new THREE.Mesh(backGeo, backMat);
    backMesh.rotation.z = -Math.PI / 2;
    elementGroup.add(backMesh);

    // Edge rim
    const ringGeo = new THREE.TorusGeometry(H, 0.09, 14, 64);
    const ring = new THREE.Mesh(ringGeo, rimMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = dir * mirrorDepth + thickness * 0.5;
    elementGroup.add(ring);

    // Hatch lines along back of cross-section so front view unmistakably reads as a mirror
    const hatchPts: THREE.Vector3[] = [];
    const arcPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const y = -H + (2 * H * i) / 24;
      const t = Math.abs(y) / H;
      const x = dir * mirrorDepth * t * t;
      arcPts.push(new THREE.Vector3(x, y, 0.02));
      if (i % 2 === 0) {
        hatchPts.push(
          new THREE.Vector3(x + thickness * 0.6, y, 0.02),
          new THREE.Vector3(x + thickness + 0.22, y - 0.18, 0.02),
        );
      }
    }
    elementGroup.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(arcPts),
        new THREE.LineBasicMaterial({ color: "#f8fafc" }),
      ),
    );
    elementGroup.add(
      new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(hatchPts),
        new THREE.LineBasicMaterial({
          color: "#94a3b8",
          transparent: true,
          opacity: 0.75,
        }),
      ),
    );
  }
}

// Helper to build either a Candle or an Arrow upright of height hUnit (from y=0 to y=hUnit)
function buildOpticalFigure(
  heightUnit: number,
  opts: {
    style: ObjectStyle;
    isGhost?: boolean;
    colorHex?: string;
    nameTag?: string;
  },
): { group: THREE.Group; flame?: THREE.Mesh; glow?: THREE.Mesh } {
  const {
    style,
    isGhost = false,
    colorHex = "#f59e0b",
    nameTag = "optical-object",
  } = opts;
  const g = new THREE.Group();
  g.name = nameTag;

  const sign = heightUnit >= 0 ? 1 : -1;
  const absH = Math.max(0.25, Math.abs(heightUnit));
  const opacity = isGhost ? 0.45 : 1.0;

  if (style === "candle") {
    const flameH = Math.min(0.65, Math.max(0.32, absH * 0.28));
    const waxH = Math.max(0.12, absH - flameH);

    // Wax cylinder
    const waxMat = new THREE.MeshStandardMaterial({
      color: isGhost ? "#c4b5fd" : "#fef3c7",
      roughness: 0.65,
      metalness: 0.05,
      transparent: isGhost,
      opacity,
      depthWrite: !isGhost,
    });
    const wax = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.2, waxH, 20),
      waxMat,
    );
    wax.position.y = waxH / 2;
    g.add(wax);

    // Small brass holder base
    const holderMat = new THREE.MeshStandardMaterial({
      color: isGhost ? "#8b5cf6" : "#b45309",
      metalness: 0.75,
      roughness: 0.3,
      transparent: isGhost,
      opacity: isGhost ? 0.38 : 1,
      depthWrite: !isGhost,
    });
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.34, 0.14, 20),
      holderMat,
    );
    base.position.y = 0.07;
    g.add(base);

    // Wick
    const wick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.12, 8),
      new THREE.MeshBasicMaterial({
        color: "#1e293b",
        transparent: isGhost,
        opacity,
      }),
    );
    wick.position.y = waxH + 0.04;
    g.add(wick);

    // Teardrop flame profile reaching exact tip y = absH
    const flameGeo = new THREE.ConeGeometry(0.16, flameH, 16);
    const flameMat = new THREE.MeshBasicMaterial({
      color: isGhost ? "#ddd6fe" : "#fb923c",
      transparent: true,
      opacity: isGhost ? 0.55 : 0.96,
      depthWrite: !isGhost,
    });
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.y = waxH + flameH / 2;
    g.add(flame);

    // Soft glow sphere inside flame
    const glowMat = new THREE.MeshBasicMaterial({
      color: isGhost ? "#c4b5fd" : "#fef08a",
      transparent: true,
      opacity: isGhost ? 0.32 : 0.55,
      depthWrite: false,
    });
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 16),
      glowMat,
    );
    glow.position.y = waxH + flameH * 0.35;
    g.add(glow);

    if (sign < 0) {
      g.scale.y = -1;
    }

    // Subtle tip marker dot for ray convergence clarity
    const tipDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 12, 12),
      new THREE.MeshBasicMaterial({
        color: isGhost ? "#c4b5fd" : "#fde047",
      }),
    );
    tipDot.position.y = absH;
    g.add(tipDot);

    return { group: g, flame, glow };
  } else {
    // Classic Physics Vector Arrow
    const headH = Math.min(0.55, Math.max(0.24, absH * 0.25));
    const shaftH = Math.max(0.08, absH - headH);
    const shaftR = 0.08;
    const headR = 0.22;

    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: isGhost ? 0.25 : 0.4,
      roughness: 0.3,
      metalness: 0.2,
      transparent: isGhost,
      opacity,
      depthWrite: !isGhost,
    });
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(shaftR, shaftR, shaftH, 16),
      mat,
    );
    shaft.position.y = shaftH / 2;
    g.add(shaft);

    const head = new THREE.Mesh(
      new THREE.ConeGeometry(headR, headH, 18),
      mat,
    );
    head.position.y = shaftH + headH / 2;
    g.add(head);

    if (sign < 0) g.scale.y = -1;
    return { group: g };
  }
}

// Add glowing multi-layer cylinder ray segment
function createRaySegment(
  start: THREE.Vector3,
  end: THREE.Vector3,
  colorHex: string,
  opts: { dashed?: boolean; opacity?: number; zOffset?: number; withArrow?: boolean } = {},
): THREE.Object3D | null {
  const { dashed = false, opacity = 0.92, zOffset = 0, withArrow = false } = opts;
  const p0 = new THREE.Vector3(start.x, start.y, zOffset);
  const p1 = new THREE.Vector3(end.x, end.y, zOffset);
  const dir = new THREE.Vector3().subVectors(p1, p0);
  const len = dir.length();
  if (len < 0.02 || !Number.isFinite(len)) return null;

  if (dashed) {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([p0, p1]),
      new THREE.LineDashedMaterial({
        color: colorHex,
        dashSize: 0.24,
        gapSize: 0.16,
        transparent: true,
        opacity: opacity * 0.72,
      }),
    );
    line.computeLineDistances();
    return line;
  }

  const container = new THREE.Group();
  const dirNorm = dir.clone().normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dirNorm,
  );
  const mid = p0.clone().add(p1).multiplyScalar(0.5);

  // Inner bright core
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.028, len, 8),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity,
    }),
  );
  core.position.copy(mid);
  core.quaternion.copy(quat);
  container.add(core);

  // Outer soft glow halo
  const halo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.075, len, 8),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: opacity * 0.22,
      depthWrite: false,
    }),
  );
  halo.position.copy(mid);
  halo.quaternion.copy(quat);
  container.add(halo);

  // Directional arrowhead at midpoint
  if (withArrow && len > 1.1) {
    const arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.28, 12),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity }),
    );
    arrow.position.copy(p0).lerp(p1, 0.54);
    arrow.quaternion.copy(quat);
    container.add(arrow);
  }

  return container;
}

function registerPulsePath(pts: THREE.Vector3[], color: string) {
  if (!pulsesGroup || pts.length < 2) return;
  const lengths: number[] = [0];
  let totalLen = 0;
  for (let i = 1; i < pts.length; i++) {
    totalLen += pts[i]!.distanceTo(pts[i - 1]!);
    lengths.push(totalLen);
  }
  if (totalLen < 0.2) return;

  const count = Math.max(2, Math.min(5, Math.floor(totalLen / 3.8)));
  const meshes: THREE.Mesh[] = [];
  for (let i = 0; i < count; i++) {
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 10, 10),
      new THREE.MeshBasicMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: 0.9,
      }),
    );
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 10, 10),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    );
    bead.add(halo);
    pulsesGroup.add(bead);
    meshes.push(bead);
  }
  activePulsePaths.push({ points: pts, lengths, totalLen, color, meshes, speed: 4.8 });
}

function samplePath(path: RayPulsePath, dist: number, out: THREE.Vector3) {
  const d = ((dist % path.totalLen) + path.totalLen) % path.totalLen;
  for (let i = 1; i < path.lengths.length; i++) {
    if (d <= path.lengths[i]!) {
      const segStart = path.lengths[i - 1]!;
      const segLen = Math.max(1e-6, path.lengths[i]! - segStart);
      const t = (d - segStart) / segLen;
      out.lerpVectors(path.points[i - 1]!, path.points[i]!, t);
      return;
    }
  }
  out.copy(path.points[path.points.length - 1]!);
}

// Compute and rebuild entire dynamic optical state (object, image, F/2F markers, 3 principal rays, pulses, labels)
function updateOpticalScene() {
  if (!scene || !objectGroup || !imageGroup || !raysGroup || !focalGroup || !labelsGroup || !pulsesGroup) {
    return;
  }

  clearGroup(objectGroup);
  clearGroup(imageGroup);
  clearGroup(raysGroup);
  clearGroup(focalGroup);
  clearGroup(labelsGroup);
  clearGroup(pulsesGroup);
  activePulsePaths.length = 0;
  flameMeshRef = null;
  flameGlowRef = null;

  const pU = objectDistCm.value * CM_TO_UNIT;
  const hU = objectHeightCm.value * CM_TO_UNIT;
  const fSignedU = signedFocalCm.value * CM_TO_UNIT;
  const fMagU = focalMagCm.value * CM_TO_UNIT;
  const xObj = -pU;
  const yTip = hU;

  // 1. Focal & 2F / C Markers
  if (showFocalMarkers.value) {
    const markerDefs: Array<{ x: number; label: string; color: string }> = isLens.value
      ? [
          { x: -fMagU, label: isConverging.value ? "F" : "F'", color: "#fbbf24" },
          { x: fMagU, label: isConverging.value ? "F'" : "F", color: "#fbbf24" },
          { x: -2 * fMagU, label: "2F", color: "#94a3b8" },
          { x: 2 * fMagU, label: "2F'", color: "#94a3b8" },
        ]
      : [
          {
            x: isConverging.value ? -fMagU : fMagU,
            label: "F",
            color: "#fbbf24",
          },
          {
            x: isConverging.value ? -2 * fMagU : 2 * fMagU,
            label: "C (2F)",
            color: "#94a3b8",
          },
        ];

    for (const m of markerDefs) {
      if (Math.abs(m.x) > BENCH_HALF_W + 0.3) continue;
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 14, 14),
        new THREE.MeshBasicMaterial({ color: m.color }),
      );
      dot.position.set(m.x, 0, 0.05);
      focalGroup.add(dot);

      if (showLabels3D.value) {
        const sp = makeTextSprite(m.label, {
          color: m.color,
          bgColor: "rgba(15, 23, 42, 0.85)",
          borderColor: m.color === "#fbbf24" ? "rgba(251, 191, 36, 0.45)" : "rgba(148, 163, 184, 0.35)",
          fontSize: 26,
          scale: 0.38,
        });
        sp.position.set(m.x, -0.58, 0.12);
        focalGroup.add(sp);
      }
    }

    // Center O / Vertex V label
    if (showLabels3D.value) {
      const ov = makeTextSprite(isLens.value ? "O" : "V", {
        color: "#e2e8f0",
        bgColor: "rgba(15, 23, 42, 0.82)",
        borderColor: "rgba(56, 189, 248, 0.45)",
        fontSize: 24,
        scale: 0.34,
      });
      ov.position.set(0, -0.56, 0.12);
      focalGroup.add(ov);
    }
  }

  // 2. Optical Object (draggable)
  const objBuild = buildOpticalFigure(hU, {
    style: objectStyle.value,
    isGhost: false,
    colorHex: "#f59e0b",
    nameTag: "draggable-object",
  });
  objBuild.group.position.set(xObj, 0, 0);
  objectGroup.add(objBuild.group);
  flameMeshRef = objBuild.flame || null;
  flameGlowRef = objBuild.glow || null;

  // Invisible wider hitbox cylinder for smooth mouse/touch dragging
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.58, Math.max(1.2, hU + 0.6), 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitMesh.name = "object-drag-hitbox";
  hitMesh.position.set(xObj, hU / 2, 0);
  objectGroup.add(hitMesh);

  // Small carriage connecting object to optical rail
  const objStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 4.02, 10),
    new THREE.MeshStandardMaterial({
      color: "#64748b",
      metalness: 0.7,
      roughness: 0.35,
      transparent: true,
      opacity: 0.55,
    }),
  );
  objStand.position.set(xObj, -2.01, 0);
  objectGroup.add(objStand);

  const objKnob = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.24, 0.9),
    new THREE.MeshStandardMaterial({
      color: "#f59e0b",
      metalness: 0.35,
      roughness: 0.45,
    }),
  );
  objKnob.name = "object-drag-carriage";
  objKnob.position.set(xObj, -4.02, 0);
  objectGroup.add(objKnob);

  if (showLabels3D.value) {
    const objLbl = makeTextSprite(ui.value.labelObject, {
      color: "#fde68a",
      bgColor: "rgba(120, 53, 15, 0.78)",
      borderColor: "rgba(251, 191, 36, 0.55)",
      fontSize: 24,
      scale: 0.38,
    });
    objLbl.position.set(xObj, hU + 0.52, 0.12);
    labelsGroup.add(objLbl);
  }

  // 3. Formed Image (Real or Virtual, clipped cleanly to bench bounds)
  const opt = optics.value;
  if (!opt.isAtFocus && opt.imageXUnit !== null && opt.imageHUnit !== null) {
    const xImg = opt.imageXUnit;
    const hImg = opt.imageHUnit;
    const clampedOnBench = Math.abs(xImg) <= BENCH_HALF_W + 4.5 && Math.abs(hImg) <= 7.5;

    if (clampedOnBench) {
      const imgBuild = buildOpticalFigure(hImg, {
        style: objectStyle.value,
        isGhost: !opt.isReal,
        colorHex: opt.isReal ? "#10b981" : "#a78bfa",
        nameTag: "formed-image",
      });
      imgBuild.group.position.set(xImg, 0, 0);
      imageGroup.add(imgBuild.group);

      if (showLabels3D.value) {
        const lblText = opt.isReal
          ? ui.value.labelImageReal
          : ui.value.labelImageVirtual;
        const lblColor = opt.isReal ? "#a7f3d0" : "#ddd6fe";
        const bgCol = opt.isReal
          ? "rgba(6, 78, 59, 0.8)"
          : "rgba(76, 29, 149, 0.8)";
        const borderCol = opt.isReal
          ? "rgba(16, 185, 129, 0.55)"
          : "rgba(167, 139, 250, 0.55)";
        const imgLbl = makeTextSprite(lblText, {
          color: lblColor,
          bgColor: bgCol,
          borderColor: borderCol,
          fontSize: 24,
          scale: 0.38,
        });
        const yOff = hImg >= 0 ? hImg + 0.52 : hImg - 0.52;
        imgLbl.position.set(xImg, yOff, 0.12);
        labelsGroup.add(imgLbl);
      }
    }
  }

  // 4. Three Principal Rays
  if (!showPrincipalRays.value) return;

  const addSeg = (
    p0: THREE.Vector3,
    p1: THREE.Vector3,
    color: string,
    opts: { dashed?: boolean; opacity?: number; zOffset?: number; withArrow?: boolean } = {},
  ) => {
    const seg = createRaySegment(p0, p1, color, opts);
    if (seg) raysGroup!.add(seg);
  };

  // Clamp helper for outgoing ray endpoints so they stay neatly inside view
  const clampPointX = (
    x0: number,
    y0: number,
    slope: number,
    targetX: number,
  ): THREE.Vector3 => {
    const yMax = 7.2;
    let x = targetX;
    let y = y0 + slope * (x - x0);
    if (Math.abs(y) > yMax && Math.abs(slope) > 1e-4) {
      y = Math.sign(y) * yMax;
      x = x0 + (y - y0) / slope;
    }
    return new THREE.Vector3(x, y, 0);
  };

  const pStart = new THREE.Vector3(xObj, yTip, 0);
  const imgPt =
    !opt.isAtFocus && opt.imageXUnit !== null && opt.imageHUnit !== null
      ? new THREE.Vector3(
          THREE.MathUtils.clamp(opt.imageXUnit, -14.5, 14.5),
          THREE.MathUtils.clamp(opt.imageHUnit, -7.2, 7.2),
          0,
        )
      : null;

  if (isLens.value) {
    // --- LENS RAY TRACING ---
    // Ray 1 (Amber): Parallel to optical axis -> through F' (fSignedU, 0)
    const r1Hit = new THREE.Vector3(0, yTip, 0);
    const m1 = -yTip / fSignedU;
    const r1End = clampPointX(0, yTip, m1, RAY_EXTENT_X);
    addSeg(pStart, r1Hit, RAY_COLORS.ray1, { zOffset: 0.03, withArrow: true });
    addSeg(r1Hit, r1End, RAY_COLORS.ray1, { zOffset: 0.03, withArrow: true });
    if (showPulses.value) registerPulsePath([pStart, r1Hit, r1End], RAY_COLORS.ray1);
    if (showExtensions.value) {
      if (fSignedU < 0) {
        // Concave lens: virtual backward extension passes through virtual focus (fSignedU, 0)
        const targetExtX = imgPt ? Math.min(fSignedU, imgPt.x) : fSignedU;
        const extEnd = clampPointX(0, yTip, m1, targetExtX);
        addSeg(r1Hit, extEnd, RAY_COLORS.ray1, { dashed: true, zOffset: 0.03 });
      } else if (!opt.isReal && imgPt) {
        // Convex lens virtual image (p < f)
        addSeg(r1Hit, imgPt, RAY_COLORS.ray1, { dashed: true, zOffset: 0.03 });
      }
    }

    // Ray 2 (Emerald): Straight through optical center O(0, 0)
    const r2Hit = new THREE.Vector3(0, 0, 0);
    const m2 = -yTip / pU;
    const r2End = clampPointX(0, 0, m2, RAY_EXTENT_X);
    addSeg(pStart, r2Hit, RAY_COLORS.ray2, { zOffset: 0.05, withArrow: true });
    addSeg(r2Hit, r2End, RAY_COLORS.ray2, { zOffset: 0.05, withArrow: true });
    if (showPulses.value) registerPulsePath([pStart, r2Hit, r2End], RAY_COLORS.ray2);
    if (showExtensions.value && !opt.isReal && imgPt && imgPt.x < xObj) {
      addSeg(pStart, imgPt, RAY_COLORS.ray2, { dashed: true, zOffset: 0.05 });
    }

    // Ray 3 (Sky): Through near focal point (-fSignedU, 0) -> Parallel
    if (!opt.isAtFocus && Math.abs(pU - fSignedU) > 0.12) {
      const yHit3 = (-yTip * fSignedU) / (pU - fSignedU);
      if (Math.abs(yHit3) <= 6.8) {
        const r3Hit = new THREE.Vector3(0, yHit3, 0);
        const r3End = new THREE.Vector3(RAY_EXTENT_X, yHit3, 0);
        addSeg(pStart, r3Hit, RAY_COLORS.ray3, { zOffset: 0.07, withArrow: true });
        addSeg(r3Hit, r3End, RAY_COLORS.ray3, { zOffset: 0.07, withArrow: true });
        if (showPulses.value) registerPulsePath([pStart, r3Hit, r3End], RAY_COLORS.ray3);

        if (showExtensions.value) {
          if (fSignedU > 0 && pU < fSignedU) {
            // Convex lens, object inside F: dashed back to near focus + back to virtual image
            addSeg(pStart, new THREE.Vector3(-fSignedU, 0, 0), RAY_COLORS.ray3, {
              dashed: true,
              zOffset: 0.07,
            });
            if (imgPt) {
              addSeg(r3Hit, imgPt, RAY_COLORS.ray3, { dashed: true, zOffset: 0.07 });
            }
          } else if (fSignedU < 0) {
            // Concave lens: dashed forward toward far virtual focus (-fSignedU, 0) & backward horizontally to virtual image
            addSeg(r3Hit, new THREE.Vector3(-fSignedU, 0, 0), RAY_COLORS.ray3, {
              dashed: true,
              zOffset: 0.07,
            });
            if (imgPt) {
              addSeg(r3Hit, imgPt, RAY_COLORS.ray3, { dashed: true, zOffset: 0.07 });
            }
          }
        }
      }
    }
  } else {
    // --- SPHERICAL MIRROR RAY TRACING ---
    // Focus F sits at x = -fSignedU (concave mirror f > 0 -> left; convex f < 0 -> right)
    const xFocus = -fSignedU;

    // Ray 1 (Amber): Parallel to axis -> reflects along line through F(xFocus, 0)
    const r1Hit = new THREE.Vector3(0, yTip, 0);
    const m1 = yTip / fSignedU; // dy/dx
    const r1End = clampPointX(0, yTip, m1, -RAY_EXTENT_X);
    addSeg(pStart, r1Hit, RAY_COLORS.ray1, { zOffset: 0.03, withArrow: true });
    addSeg(r1Hit, r1End, RAY_COLORS.ray1, { zOffset: 0.03, withArrow: true });
    if (showPulses.value) registerPulsePath([pStart, r1Hit, r1End], RAY_COLORS.ray1);
    if (showExtensions.value) {
      if (fSignedU < 0) {
        // Convex mirror: dashed behind mirror to virtual F
        addSeg(r1Hit, new THREE.Vector3(xFocus, 0, 0), RAY_COLORS.ray1, {
          dashed: true,
          zOffset: 0.03,
        });
      } else if (!opt.isReal && imgPt) {
        // Concave mirror virtual image behind mirror
        addSeg(r1Hit, imgPt, RAY_COLORS.ray1, { dashed: true, zOffset: 0.03 });
      }
    }

    // Ray 2 (Emerald): Hits vertex V(0, 0), reflects symmetrically across optical axis
    const r2Hit = new THREE.Vector3(0, 0, 0);
    const m2 = yTip / pU; // reflected slope going left (y = m2 * x < 0 for x < 0)
    const r2End = clampPointX(0, 0, m2, -RAY_EXTENT_X);
    addSeg(pStart, r2Hit, RAY_COLORS.ray2, { zOffset: 0.05, withArrow: true });
    addSeg(r2Hit, r2End, RAY_COLORS.ray2, { zOffset: 0.05, withArrow: true });
    if (showPulses.value) registerPulsePath([pStart, r2Hit, r2End], RAY_COLORS.ray2);
    if (showExtensions.value && !opt.isReal && imgPt) {
      addSeg(r2Hit, imgPt, RAY_COLORS.ray2, { dashed: true, zOffset: 0.05 });
    }

    // Ray 3 (Sky): Aimed through F(xFocus, 0) -> reflects parallel to axis
    if (!opt.isAtFocus && Math.abs(pU - fSignedU) > 0.12) {
      const yHit3 = (-yTip * fSignedU) / (pU - fSignedU);
      if (Math.abs(yHit3) <= 6.8) {
        const r3Hit = new THREE.Vector3(0, yHit3, 0);
        const r3End = new THREE.Vector3(-RAY_EXTENT_X, yHit3, 0);
        addSeg(pStart, r3Hit, RAY_COLORS.ray3, { zOffset: 0.07, withArrow: true });
        addSeg(r3Hit, r3End, RAY_COLORS.ray3, { zOffset: 0.07, withArrow: true });
        if (showPulses.value) registerPulsePath([pStart, r3Hit, r3End], RAY_COLORS.ray3);

        if (showExtensions.value) {
          if (fSignedU > 0 && pU < fSignedU) {
            // Concave mirror inside F: dashed back to F, dashed behind mirror to virtual image
            addSeg(pStart, new THREE.Vector3(xFocus, 0, 0), RAY_COLORS.ray3, {
              dashed: true,
              zOffset: 0.07,
            });
            if (imgPt) {
              addSeg(r3Hit, imgPt, RAY_COLORS.ray3, { dashed: true, zOffset: 0.07 });
            }
          } else if (fSignedU < 0) {
            // Convex mirror: dashed behind mirror toward virtual F
            addSeg(r3Hit, new THREE.Vector3(xFocus, 0, 0), RAY_COLORS.ray3, {
              dashed: true,
              zOffset: 0.07,
            });
            if (imgPt) {
              addSeg(r3Hit, imgPt, RAY_COLORS.ray3, { dashed: true, zOffset: 0.07 });
            }
          }
        }
      }
    }
  }
}

// --- Chart.js Setup & Updates ---
function getChartSeries() {
  const f = signedFocalCm.value;
  const pMin = 5;
  const pMax = 95;
  const realPts: Array<{ x: number; y: number | null }> = [];
  const virtPts: Array<{ x: number; y: number | null }> = [];
  const magPts: Array<{ x: number; y: number | null }> = [];

  for (let p = pMin; p <= pMax; p += 1) {
    const denom = p - f;
    if (Math.abs(denom) < 1.2) {
      realPts.push({ x: p, y: null });
      virtPts.push({ x: p, y: null });
      magPts.push({ x: p, y: null });
      continue;
    }
    const q = (p * f) / denom;
    const m = -q / p;
    const clampedQ = Math.abs(q) > 220 ? null : q;
    const clampedM = Math.abs(m) > 6 ? null : m;

    if (q > 0) {
      realPts.push({ x: p, y: clampedQ });
      virtPts.push({ x: p, y: null });
    } else {
      realPts.push({ x: p, y: null });
      virtPts.push({ x: p, y: clampedQ });
    }
    magPts.push({ x: p, y: clampedM });
  }

  return { realPts, virtPts, magPts };
}

function updateChart() {
  if (!chartCanvas.value) return;
  const { realPts, virtPts, magPts } = getChartSeries();
  const opt = optics.value;

  const isDark =
    typeof document !== "undefined" &&
    document.documentElement.getAttribute("data-theme") !== "light";
  const tickColor = isDark ? "#cbd5e1" : "#475569";
  const gridColor = isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(71, 85, 105, 0.14)";

  const currentPointData: Array<{ x: number; y: number }> = [];
  if (!opt.isAtFocus) {
    if (chartMode.value === "q-vs-p" && opt.qCm !== null && Math.abs(opt.qCm) <= 220) {
      currentPointData.push({ x: opt.pCm, y: opt.qCm });
    } else if (chartMode.value === "m-vs-p" && opt.m !== null && Math.abs(opt.m) <= 6) {
      currentPointData.push({ x: opt.pCm, y: opt.m });
    }
  }

  const datasets =
    chartMode.value === "q-vs-p"
      ? [
          {
            label: ui.value.chartRealCurve,
            data: realPts,
            borderColor: "#10b981",
            backgroundColor: "#10b981",
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.2,
            spanGaps: false,
          },
          {
            label: ui.value.chartVirtualCurve,
            data: virtPts,
            borderColor: "#a78bfa",
            backgroundColor: "#a78bfa",
            borderWidth: 2,
            borderDash: [5, 4],
            pointRadius: 0,
            tension: 0.2,
            spanGaps: false,
          },
          {
            label: ui.value.chartCurrentPoint,
            data: currentPointData,
            borderColor: "#fbbf24",
            backgroundColor: "#fbbf24",
            pointRadius: 6,
            pointHoverRadius: 7,
            showLine: false,
          },
        ]
      : [
          {
            label: ui.value.chartMagCurve,
            data: magPts,
            borderColor: "#38bdf8",
            backgroundColor: "#38bdf8",
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.2,
            spanGaps: false,
          },
          {
            label: ui.value.chartCurrentPoint,
            data: currentPointData,
            borderColor: "#fbbf24",
            backgroundColor: "#fbbf24",
            pointRadius: 6,
            pointHoverRadius: 7,
            showLine: false,
          },
        ];

  const yTitle = chartMode.value === "q-vs-p" ? ui.value.chartAxisQ : ui.value.chartAxisM;
  const yMin = chartMode.value === "q-vs-p" ? -200 : -6;
  const yMax = chartMode.value === "q-vs-p" ? 200 : 6;

  if (!chartInstance) {
    chartInstance = new Chart(chartCanvas.value, {
      type: "line",
      data: { datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        parsing: false,
        plugins: {
          legend: {
            display: true,
            position: "top",
            labels: {
              color: tickColor,
              boxWidth: 10,
              font: { size: 10 },
            },
          },
        },
        scales: {
          x: {
            type: "linear",
            min: 5,
            max: 95,
            title: { display: true, text: ui.value.chartAxisP, color: tickColor, font: { size: 11 } },
            ticks: { color: tickColor, font: { size: 10 } },
            grid: { color: gridColor },
          },
          y: {
            min: yMin,
            max: yMax,
            title: { display: true, text: yTitle, color: tickColor, font: { size: 11 } },
            ticks: { color: tickColor, font: { size: 10 } },
            grid: { color: gridColor },
          },
        },
      },
    });
  } else {
    chartInstance.data.datasets = datasets;
    const xScale = chartInstance.options.scales?.x;
    const yScale = chartInstance.options.scales?.y;
    if (xScale && "title" in xScale && xScale.title) {
      xScale.title.text = ui.value.chartAxisP;
      xScale.title.color = tickColor;
    }
    if (yScale && "title" in yScale && yScale.title) {
      yScale.min = yMin;
      yScale.max = yMax;
      yScale.title.text = yTitle;
      yScale.title.color = tickColor;
    }
    if (chartInstance.options.plugins?.legend?.labels) {
      chartInstance.options.plugins.legend.labels.color = tickColor;
    }
    chartInstance.update();
  }
}

// --- Data Logging & CSV Export ---
function captureSnapshot() {
  const opt = optics.value;
  simLogs.value.push({
    timestamp: new Date().toISOString(),
    element: elementType.value,
    focalCm: Number(opt.fCm.toFixed(2)),
    objectDistCm: Number(opt.pCm.toFixed(2)),
    imageDistCm: opt.qCm === null ? null : Number(opt.qCm.toFixed(2)),
    magnification: opt.m === null ? null : Number(opt.m.toFixed(3)),
    objectHeightCm: Number(objectHeightCm.value.toFixed(2)),
    imageHeightCm: opt.hiCm === null ? null : Number(opt.hiCm.toFixed(2)),
    nature: imageNatureText.value,
  });
}

function clearLogs() {
  simLogs.value = [];
}

function downloadCSV(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function exportChartCSV() {
  const f = signedFocalCm.value;
  const rows: string[] = [
    chartMode.value === "q-vs-p"
      ? "p_cm,f_cm,q_cm,nature"
      : "p_cm,f_cm,magnification_M",
  ];
  for (let p = 5; p <= 95; p += 1) {
    const denom = p - f;
    if (Math.abs(denom) < 0.08) {
      rows.push(
        chartMode.value === "q-vs-p" ? `${p},${f},Infinity,None` : `${p},${f},Infinity`,
      );
      continue;
    }
    const q = (p * f) / denom;
    const m = -q / p;
    if (chartMode.value === "q-vs-p") {
      rows.push(`${p},${f},${q.toFixed(3)},${q > 0 ? "Real" : "Virtual"}`);
    } else {
      rows.push(`${p},${f},${m.toFixed(4)}`);
    }
  }
  downloadCSV(`thin-lens-${elementType.value}-${chartMode.value}.csv`, rows.join("\n"));
}

function exportLogsToCSV() {
  if (simLogs.value.length === 0) {
    captureSnapshot();
  }
  const header = [
    ui.value.csvColTime,
    ui.value.csvColElement,
    ui.value.csvColF,
    ui.value.csvColP,
    ui.value.csvColQ,
    ui.value.csvColM,
    ui.value.csvColHo,
    ui.value.csvColHi,
    ui.value.csvColNature,
  ].join(",");
  const rows = simLogs.value.map((r) =>
    [
      r.timestamp,
      r.element,
      r.focalCm,
      r.objectDistCm,
      r.imageDistCm ?? "Infinity",
      r.magnification ?? "Infinity",
      r.objectHeightCm,
      r.imageHeightCm ?? "Infinity",
      `"${r.nature.replace(/"/g, '""')}"`,
    ].join(","),
  );
  downloadCSV(`thin-lens-experiments-${elementType.value}.csv`, [header, ...rows].join("\n"));
}

// --- Preset & Reset Helpers ---
function applyPositionPreset(factor: number) {
  const target = THREE.MathUtils.clamp(focalMagCm.value * factor, 5, 95);
  objectDistCm.value = Number(target.toFixed(1));
}

function resetSimulation() {
  elementType.value = "convex-lens";
  focalMagCm.value = 25;
  objectDistCm.value = 60;
  objectHeightCm.value = 18;
  isPaused.value = false;
  simTime = 0;
  clearLogs();
  resetCameraView();
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const baseZ = 18.2;
  const finalZ = Math.min(controls.maxDistance * 0.9, baseZ * aspectScale);
  camera.position.set(0, 0.9, finalZ);
  controls.target.set(0, -0.35, 0);
  controls.update();
}

// --- Pointer Drag Interaction for Object ---
function updatePointerNDC(e: PointerEvent) {
  if (!renderer) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function hitTestObject(e: PointerEvent): THREE.Intersection | null {
  if (!camera || !objectGroup) return null;
  updatePointerNDC(e);
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObjects(objectGroup.children, true);
  return hits.length > 0 ? hits[0]! : null;
}

function onPointerDown(e: PointerEvent) {
  if (e.button !== 0 || !controls) return;
  const hit = hitTestObject(e);
  if (hit) {
    isDraggingObject.value = true;
    dragMode =
      hit.object.name === "object-drag-carriage" || hit.point.y < 0.25
        ? "horizontal"
        : "both";
    controls.enabled = false;
    e.stopPropagation();
  }
}

function onPointerMove(e: PointerEvent) {
  if (!camera) return;
  if (isDraggingObject.value) {
    updatePointerNDC(e);
    raycaster.setFromCamera(pointerNDC, camera);
    if (raycaster.ray.intersectPlane(dragPlane, dragIntersect)) {
      const nextPCm = THREE.MathUtils.clamp(-dragIntersect.x / CM_TO_UNIT, 5, 95);
      objectDistCm.value = Number(nextPCm.toFixed(1));
      if (dragMode === "both") {
        const nextHCm = THREE.MathUtils.clamp(dragIntersect.y / CM_TO_UNIT, 6, 30);
        objectHeightCm.value = Number(nextHCm.toFixed(1));
      }
    }
    return;
  }
  isHoveringObject.value = hitTestObject(e) !== null;
}

function onPointerUp() {
  if (isDraggingObject.value) {
    isDraggingObject.value = false;
    if (controls) controls.enabled = true;
  }
}

// --- Three.js Initialization & Render Loop ---
function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color("#07101f");
  scene.fog = new THREE.Fog("#07101f", 34, 70);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 120);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 6;
  controls.maxDistance = 44;
  resetCameraView();

  // Studio Optical Lab Lighting
  scene.add(new THREE.HemisphereLight("#e2e8f0", "#0f172a", 1.1));
  const keyLight = new THREE.DirectionalLight("#f8fafc", 1.35);
  keyLight.position.set(6, 10, 12);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight("#38bdf8", 0.65);
  rimLight.position.set(-8, 4, -8);
  scene.add(rimLight);
  const warmFill = new THREE.PointLight("#fbbf24", 0.8, 22);
  warmFill.position.set(-6, 3, 4);
  scene.add(warmFill);

  // Scene layer groups
  elementGroup = new THREE.Group();
  objectGroup = new THREE.Group();
  imageGroup = new THREE.Group();
  raysGroup = new THREE.Group();
  focalGroup = new THREE.Group();
  rulerGroup = new THREE.Group();
  labelsGroup = new THREE.Group();
  pulsesGroup = new THREE.Group();
  scene.add(
    rulerGroup,
    focalGroup,
    elementGroup,
    objectGroup,
    imageGroup,
    raysGroup,
    pulsesGroup,
    labelsGroup,
  );

  buildOpticalBench();
  rebuildRuler();
  rebuildOpticalElement();
  updateOpticalScene();
  updateChart();

  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  lastFrameTime = performance.now();
  const tempPos = new THREE.Vector3();

  const animate = (now: number) => {
    animFrameId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (!isPaused.value) {
      simTime += dt;

      // Subtle candle flame flicker
      if (flameMeshRef) {
        const flicker = 1 + 0.08 * Math.sin(simTime * 11.5) + 0.04 * Math.sin(simTime * 23.0);
        flameMeshRef.scale.set(1 / Math.sqrt(flicker), flicker, 1 / Math.sqrt(flicker));
      }
      if (flameGlowRef) {
        const glowScale = 1 + 0.1 * Math.sin(simTime * 9.0 + 1.1);
        flameGlowRef.scale.setScalar(glowScale);
      }

      // Advance light pulses along the 3 principal ray paths
      if (showPulses.value) {
        for (const path of activePulsePaths) {
          const spacing = path.totalLen / path.meshes.length;
          for (let i = 0; i < path.meshes.length; i++) {
            samplePath(path, simTime * path.speed + i * spacing, tempPos);
            path.meshes[i]!.position.copy(tempPos);
          }
        }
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
  return Math.min(MAX_SIDEBAR_WIDTH, maxDynamic, Math.max(MIN_SIDEBAR_WIDTH, width));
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
watch([elementType, focalMagCm], () => {
  rebuildOpticalElement();
  updateOpticalScene();
  updateChart();
});

watch(
  [
    objectStyle,
    objectDistCm,
    objectHeightCm,
    showPrincipalRays,
    showExtensions,
    showFocalMarkers,
    showPulses,
    showLabels3D,
  ],
  () => {
    updateOpticalScene();
    updateChart();
  },
);

watch(showRuler, () => {
  rebuildRuler();
});

watch([chartMode, locale], () => {
  updateOpticalScene();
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

  clearGroup(elementGroup);
  clearGroup(objectGroup);
  clearGroup(imageGroup);
  clearGroup(raysGroup);
  clearGroup(focalGroup);
  clearGroup(rulerGroup);
  clearGroup(labelsGroup);
  clearGroup(pulsesGroup);
  chartInstance?.destroy();
  controls?.dispose();
  renderer?.dispose();
});
</script>

<style scoped>
/* Ensure smooth custom scroll inside desktop sidebar */
</style>
