<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Rotating Earth Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#050a18]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none cursor-grab active:cursor-grabbing"
      ></canvas>

      <!-- Loading Indicator -->
      <div
        v-if="!isClient"
        class="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm"
      >
        <div
          class="flex items-center gap-3 rounded-xl bg-slate-900 px-5 py-3 text-slate-100 shadow-xl border border-slate-700"
        >
          <span class="loading loading-spinner loading-md text-cyan-400"></span>
          <span class="text-xs sm:text-sm font-medium">{{ ui.loadingLabel }}</span>
        </div>
      </div>

      <!-- Top Overlay Bar -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD -->
        <div
          class="rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[248px]"
        >
          <div
            class="font-bold text-cyan-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon name="lucide:globe-2" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudFrame }}</span>
            <span class="font-semibold" :class="referenceFrame === 'inertial' ? 'text-sky-300' : 'text-amber-300'">
              {{ referenceFrame === 'inertial' ? ui.frameInertialShort : ui.frameRotatingShort }}
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">λ / φ</span>
            <span class="text-emerald-300 font-semibold">
              {{ formatLat(telemetry.latDeg) }} {{ formatLon(telemetry.lonDeg) }}
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">g<sub>eff</sub></span>
            <span class="text-amber-300 font-semibold">{{ telemetry.gEff.toFixed(3) }} m/s²</span>
          </div>
          <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
            <div class="flex justify-between gap-4 text-rose-300">
              <span>|a<sub>cor,H</sub>|</span>
              <span>{{ telemetry.coriolisHoriz.toFixed(4) }} m/s²</span>
            </div>
            <div class="flex justify-between gap-4 text-violet-300">
              <span>ω / ω<sub>E</sub></span>
              <span>{{ omegaMultiplier.toFixed(1) }}×</span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>{{ ui.hudDeflect }}</span>
              <span>{{ telemetry.deflectionDeg.toFixed(1) }}°</span>
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[40%] sm:max-w-none"
        >
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              referenceFrame === 'inertial'
                ? 'btn-info border-info'
                : 'btn-warning border-warning'
            "
            :title="ui.toggleFrameTitle"
            @click="toggleReferenceFrame"
          >
            <Icon :name="referenceFrame === 'inertial' ? 'lucide:orbit' : 'lucide:compass'" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">
              {{ referenceFrame === 'inertial' ? ui.frameInertialShort : ui.frameRotatingShort }}
            </span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showGravityVectors
                ? 'btn-primary border-primary'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleVectorsTitle"
            @click="showGravityVectors = !showGravityVectors"
          >
            <Icon name="lucide:move-up-right" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.toggleVectors }}</span>
          </button>
          <button
            type="button"
            class="btn btn-circle btn-xs sm:btn-sm bg-slate-900/80 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.resetCameraTitle"
            @click="resetCameraView"
          >
            <Icon name="lucide:video" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            class="btn btn-circle btn-xs sm:btn-sm bg-slate-900/80 text-amber-300 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.helpTitle"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:help-circle" class="h-4 w-4 sm:h-4 sm:w-4" />
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <!-- Pedagogical Insight Pill -->
        <div
          class="sm:mx-auto rounded-full bg-slate-900/82 text-slate-100 border backdrop-blur-sm px-3 py-1 text-[10px] sm:text-xs font-medium shadow-lg flex items-center gap-1.5 max-w-full truncate"
          :class="simMode === 'cyclone' ? 'border-cyan-400/45' : 'border-amber-400/35'"
        >
          <Icon :name="simMode === 'cyclone' ? 'lucide:wind' : 'lucide:sparkles'" class="h-3.5 w-3.5 shrink-0 text-cyan-300" />
          <span class="truncate">{{ insightBannerText }}</span>
        </div>

        <!-- Legend -->
        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-slate-100 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-xs border border-white/10 shadow flex flex-wrap items-center gap-2.5 sm:gap-3"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-sky-400"></span>
            {{ ui.legendInertial }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-amber-400"></span>
            {{ ui.legendSurface }}
          </span>
          <span class="hidden sm:flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-rose-400"></span>
            {{ ui.legendCoriolis }}
          </span>
          <span class="hidden sm:flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-violet-400"></span>
            {{ ui.legendCentrifugal }}
          </span>
        </div>
      </div>

      <!-- Help & Physics Modal -->
      <dialog :class="['modal', { 'modal-open': showHelpModal }]">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6">
          <div class="flex items-center justify-between border-b border-base-300 pb-3 mb-3">
            <h3 class="font-bold text-lg sm:text-xl flex items-center gap-2">
              <Icon name="lucide:globe-2" class="h-5 w-5 text-primary" />
              <span>{{ ui.helpModalTitle }}</span>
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
            <p class="opacity-90">{{ ui.helpIntro }}</p>

            <div class="bg-base-200 rounded-xl p-3 space-y-2 border border-base-300">
              <div class="font-semibold text-primary">{{ ui.helpGeffTitle }}</div>
              <div class="overflow-x-auto py-1">
                <MathLatex
                  formula="g_{\text{eff}}(\lambda) \approx g_0 - \omega^2 R_E \cos^2\lambda, \qquad \tan\delta \approx \frac{\omega^2 R_E \sin\lambda \cos\lambda}{g_0 - \omega^2 R_E \cos^2\lambda}"
                  display
                />
              </div>
              <p class="text-xs opacity-80">{{ ui.helpGeffDesc }}</p>
            </div>

            <div class="bg-base-200 rounded-xl p-3 space-y-2 border border-base-300">
              <div class="font-semibold text-secondary">{{ ui.helpCorTitle }}</div>
              <div class="overflow-x-auto py-1">
                <MathLatex
                  formula="\vec{a}_{\text{cor}} = -2\,\vec{\omega} \times \vec{v}_{\text{rel}}, \qquad f = 2\omega\sin\lambda"
                  display
                />
              </div>
              <ul class="text-xs space-y-1 opacity-85 list-disc pl-5">
                <li>{{ ui.helpNH }}</li>
                <li>{{ ui.helpSH }}</li>
                <li>{{ ui.helpEQ }}</li>
              </ul>
            </div>

            <div class="bg-base-200 rounded-xl p-3 space-y-2 border border-base-300">
              <div class="font-semibold text-accent">{{ ui.helpFramesTitle }}</div>
              <p class="text-xs opacity-80">{{ ui.helpFramesDesc }}</p>
            </div>
          </div>

          <div class="modal-action mt-4">
            <button type="button" class="btn btn-primary btn-sm" @click="showHelpModal = false">
              {{ ui.close }}
            </button>
          </div>
        </div>
        <form method="dialog" class="modal-backdrop">
          <button type="button" @click="showHelpModal = false">close</button>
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
      <div class="hidden lg:flex items-center justify-between px-3 py-2.5 bg-base-100 border-b border-base-300">
        <div class="flex items-center gap-2 min-w-0">
          <Icon name="lucide:globe-2" class="h-4 w-4 text-primary shrink-0" />
          <span class="font-bold text-sm truncate">{{ ui.pageTitle }}</span>
        </div>
        <span class="badge badge-xs badge-secondary font-mono">-2ω×v</span>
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
            <!-- Reference Frame Switch -->
            <div>
              <div class="text-xs font-semibold opacity-75 mb-1.5">{{ ui.frameLabel }}</div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 gap-1"
                  :class="referenceFrame === 'inertial' ? 'btn-info' : 'btn-outline'"
                  @click="setReferenceFrame('inertial')"
                >
                  <Icon name="lucide:orbit" class="h-3 w-3" />
                  {{ ui.frameInertialBtn }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 gap-1"
                  :class="referenceFrame === 'rotating' ? 'btn-warning' : 'btn-outline'"
                  @click="setReferenceFrame('rotating')"
                >
                  <Icon name="lucide:compass" class="h-3 w-3" />
                  {{ ui.frameRotatingBtn }}
                </button>
              </div>
            </div>

            <!-- Experiment Mode -->
            <div>
              <div class="text-xs font-semibold opacity-75 mb-1.5">{{ ui.modeLabel }}</div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 gap-1"
                  :class="simMode === 'projectile' ? 'btn-primary' : 'btn-outline'"
                  @click="setSimMode('projectile')"
                >
                  <Icon name="lucide:navigation" class="h-3 w-3" />
                  {{ ui.modeProjectile }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 gap-1"
                  :class="simMode === 'cyclone' ? 'btn-secondary' : 'btn-outline'"
                  @click="setSimMode('cyclone')"
                >
                  <Icon name="lucide:wind" class="h-3 w-3" />
                  {{ ui.modeCyclone }}
                </button>
              </div>
            </div>

            <!-- Launch Latitude Presets & Slider -->
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.latLabel }}</span>
                <span class="font-mono text-emerald-500 font-semibold">{{ formatLat(launchLatDeg) }}</span>
              </div>
              <input
                v-model.number="launchLatDeg"
                type="range"
                min="-85"
                max="85"
                step="1"
                class="range range-success range-sm lg:range-xs w-full"
                @change="resetSimulation"
              />
              <div class="grid grid-cols-4 gap-1 pt-0.5">
                <button type="button" class="btn btn-ghost btn-xs h-5 min-h-0 px-1 text-[10px]" @click="selectLatitude(80)">
                  {{ ui.latNorthPole }}
                </button>
                <button type="button" class="btn btn-ghost btn-xs h-5 min-h-0 px-1 text-[10px]" @click="selectLatitude(40)">
                  40°N
                </button>
                <button type="button" class="btn btn-ghost btn-xs h-5 min-h-0 px-1 text-[10px]" @click="selectLatitude(0)">
                  {{ ui.latEquator }}
                </button>
                <button type="button" class="btn btn-ghost btn-xs h-5 min-h-0 px-1 text-[10px]" @click="selectLatitude(-40)">
                  40°S
                </button>
              </div>
            </div>

            <!-- Projectile-only Controls -->
            <div v-if="simMode === 'projectile'" class="space-y-2.5">
              <div class="space-y-1">
                <div class="flex justify-between text-xs">
                  <span class="font-medium">{{ ui.azimuthLabel }}</span>
                  <span class="font-mono font-semibold">{{ launchAzimuthDeg }}° ({{ azimuthCompass }})</span>
                </div>
                <input
                  v-model.number="launchAzimuthDeg"
                  type="range"
                  min="0"
                  max="355"
                  step="5"
                  class="range range-info range-sm lg:range-xs w-full"
                  @change="resetSimulation"
                />
                <div class="grid grid-cols-4 gap-1">
                  <button type="button" class="btn btn-ghost btn-xs h-5 min-h-0 px-1 text-[10px]" @click="setAzimuth(0)">N</button>
                  <button type="button" class="btn btn-ghost btn-xs h-5 min-h-0 px-1 text-[10px]" @click="setAzimuth(90)">E</button>
                  <button type="button" class="btn btn-ghost btn-xs h-5 min-h-0 px-1 text-[10px]" @click="setAzimuth(180)">S</button>
                  <button type="button" class="btn btn-ghost btn-xs h-5 min-h-0 px-1 text-[10px]" @click="setAzimuth(270)">W</button>
                </div>
              </div>

              <div class="space-y-1">
                <div class="flex justify-between text-xs">
                  <span class="font-medium">{{ ui.speedLabel }}</span>
                  <span class="font-mono font-semibold text-sky-500">{{ launchSpeedMs }} m/s</span>
                </div>
                <input
                  v-model.number="launchSpeedMs"
                  type="range"
                  min="150"
                  max="1200"
                  step="25"
                  class="range range-info range-sm lg:range-xs w-full"
                  @change="resetSimulation"
                />
              </div>
            </div>

            <!-- Earth Rotation Multiplier -->
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.omegaLabel }}</span>
                <span class="font-mono font-bold text-violet-500">{{ omegaMultiplier.toFixed(1) }}×</span>
              </div>
              <input
                v-model.number="omegaMultiplier"
                type="range"
                min="0"
                max="12"
                step="0.5"
                class="range range-secondary range-sm lg:range-xs w-full"
                @input="onOmegaChanged"
              />
              <div class="grid grid-cols-5 gap-1">
                <button type="button" class="btn btn-ghost btn-xs h-5 min-h-0 px-0.5 text-[10px]" @click="setOmega(0)">0×</button>
                <button type="button" class="btn btn-ghost btn-xs h-5 min-h-0 px-0.5 text-[10px]" @click="setOmega(1)">1×</button>
                <button type="button" class="btn btn-ghost btn-xs h-5 min-h-0 px-0.5 text-[10px]" @click="setOmega(4)">4×</button>
                <button type="button" class="btn btn-ghost btn-xs h-5 min-h-0 px-0.5 text-[10px]" @click="setOmega(8)">8×</button>
                <button type="button" class="btn btn-ghost btn-xs h-5 min-h-0 px-0.5 text-[10px]" @click="setOmega(12)">12×</button>
              </div>
            </div>

            <!-- Visibility Toggles -->
            <div class="grid grid-cols-2 gap-1.5 text-xs">
              <label class="label cursor-pointer justify-start gap-2 py-0.5">
                <input v-model="showInertialTrail" type="checkbox" class="toggle toggle-xs toggle-info" />
                <span class="text-[11px]">{{ ui.showInertialLabel }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-0.5">
                <input v-model="showSurfaceTrail" type="checkbox" class="toggle toggle-xs toggle-warning" />
                <span class="text-[11px]">{{ ui.showSurfaceLabel }}</span>
              </label>
            </div>

            <!-- Primary Playback Controls -->
            <div class="grid grid-cols-2 gap-2 pt-1">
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
                :class="isPaused ? 'btn-success' : 'btn-outline'"
                @click="togglePause"
              >
                <Icon :name="isPaused ? 'lucide:play' : 'lucide:pause'" class="h-3.5 w-3.5" />
                {{ isPaused ? ui.resumeBtn : ui.pauseBtn }}
              </button>
            </div>
          </div>
        </div>

        <!-- PANEL 2: Chart Panel -->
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
              <option value="geffVsLat">{{ ui.chartGeffVsLat }}</option>
              <option value="coriolisVsTime">{{ ui.chartCoriolisVsTime }}</option>
              <option value="deflectionVsTime">{{ ui.chartDeflectionVsTime }}</option>
            </select>

            <div class="h-60 sm:h-64 lg:h-52 w-full">
              <canvas ref="chartCanvasRef"></canvas>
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
          :class="activeMobileTab === 'data' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.dataPanel }}
          </div>
          <div class="collapse-content space-y-2 pt-3 lg:pt-1">
            <div class="overflow-x-auto">
              <table class="table table-xs font-mono">
                <tbody>
                  <tr>
                    <td class="font-sans opacity-75">{{ ui.dataTime }}</td>
                    <td class="text-right">{{ telemetry.timeHr.toFixed(2) }} hr</td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">{{ ui.dataLatLon }}</td>
                    <td class="text-right text-emerald-500 font-semibold">
                      {{ formatLat(telemetry.latDeg) }}, {{ formatLon(telemetry.lonDeg) }}
                    </td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">g<sub>eff</sub>(λ)</td>
                    <td class="text-right text-amber-500 font-bold">{{ telemetry.gEff.toFixed(4) }} m/s²</td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">{{ ui.dataCentrifugal }}</td>
                    <td class="text-right">{{ telemetry.aCentrifugal.toFixed(4) }} m/s²</td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">{{ ui.dataPlumbTilt }}</td>
                    <td class="text-right">{{ telemetry.plumbTiltDeg.toFixed(3) }}°</td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">f = 2ω sin λ</td>
                    <td class="text-right">{{ (telemetry.coriolisParam * 1e4).toFixed(3) }}×10⁻⁴ s⁻¹</td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">{{ ui.dataGroundSpeed }}</td>
                    <td class="text-right">{{ telemetry.groundSpeedMs.toFixed(1) }} m/s</td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">|a<sub>cor,H</sub>|</td>
                    <td class="text-right text-rose-500 font-semibold">{{ telemetry.coriolisHoriz.toFixed(5) }} m/s²</td>
                  </tr>
                  <tr>
                    <td class="font-sans opacity-75">{{ ui.dataDeflection }}</td>
                    <td class="text-right">{{ telemetry.deflectionDeg.toFixed(2) }}° ({{ telemetry.deflectionKm.toFixed(0) }} km)</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full gap-1.5"
              @click="exportLogsToCSV"
            >
              <Icon name="lucide:file-spreadsheet" class="h-3.5 w-3.5" />
              {{ ui.exportLogsCsv }} ({{ logCount }})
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
import * as CANNON from "cannon-es";
import Chart from "chart.js/auto";

type MobilePanelTab = "control" | "chart" | "data";
type ReferenceFrame = "inertial" | "rotating";
type SimMode = "projectile" | "cyclone";
type ChartMode = "geffVsLat" | "coriolisVsTime" | "deflectionVsTime";

interface TelemetryState {
  timeHr: number;
  latDeg: number;
  lonDeg: number;
  gEff: number;
  aCentrifugal: number;
  plumbTiltDeg: number;
  coriolisParam: number;
  groundSpeedMs: number;
  coriolisHoriz: number;
  deflectionDeg: number;
  deflectionKm: number;
}

interface LogEntry {
  timeHr: number;
  latDeg: number;
  lonDeg: number;
  gEff: number;
  aCentrifugal: number;
  plumbTiltDeg: number;
  groundSpeedMs: number;
  coriolisHoriz: number;
  deflectionDeg: number;
  deflectionKm: number;
}

interface CycloneParcel {
  lat: number;
  lon: number;
  vEast: number;
  vNorth: number;
  mesh: THREE.Mesh;
  trailPts: THREE.Vector3[];
  trailLine: THREE.Line;
}

// Physical constants
const R_EARTH_M = 6371000; // m
const G0 = 9.832; // m/s^2 (spherical Earth polar gravity)
const OMEGA_EARTH = 7.2921159e-5; // rad/s
const GLOBE_R = 2.6; // scene units
const SIM_TIME_SCALE = 3600; // 1 simulated hour per real second
const FIXED_DT = 1 / 60;
const MAX_LOGS = 2400;
const MAX_TRAIL_POINTS = 640;
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

// Responsive constants
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "地球自轉與科氏力",
        hudTitle: "自轉座標系監控",
        hudFrame: "參考座標系",
        hudDeflect: "軌跡偏移角",
        loadingLabel: "正在建構 3D 地球儀與網格...",
        frameInertialShort: "太空慣性視角",
        frameRotatingShort: "地表旋轉視角",
        frameInertialBtn: "太空慣性",
        frameRotatingBtn: "地表旋轉",
        toggleFrameTitle: "一鍵切換慣性座標系／地球旋轉座標系",
        toggleVectors: "向量",
        toggleVectorsTitle: "顯示／隱藏等效重力、離心力與科氏力向量",
        resetCameraTitle: "重設視角",
        helpTitle: "物理原理說明",
        legendInertial: "慣性軌跡",
        legendSurface: "地表軌跡",
        legendCoriolis: "科氏力 a_cor",
        legendCentrifugal: "離心 / 重力偏差",
        dragResizeTitle: "拖曳調整側邊欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        frameLabel: "參考座標系切換",
        modeLabel: "模擬模式",
        modeProjectile: "砲彈 / 氣流發射",
        modeCyclone: "氣旋旋轉形成",
        latLabel: "發射 / 中心緯度 λ",
        latNorthPole: "北極",
        latEquator: "赤道",
        azimuthLabel: "發射方位角 α",
        speedLabel: "地表初速 v₀",
        omegaLabel: "地球自轉倍率 ω / ωE",
        showInertialLabel: "顯示慣性大圓",
        showSurfaceLabel: "顯示地表軌跡",
        restartBtn: "重新發射",
        pauseBtn: "暫停",
        resumeBtn: "繼續",
        chartGeffVsLat: "等效重力 vs 緯度 (g_eff vs λ)",
        chartCoriolisVsTime: "科氏加速度與緯度 vs 時間",
        chartDeflectionVsTime: "地表軌跡偏移角度 vs 時間",
        exportChartCsv: "匯出圖表 CSV",
        exportLogsCsv: "匯出完整數據 CSV",
        dataTime: "模擬時間",
        dataLatLon: "當前緯度／經度",
        dataCentrifugal: "離心加速度 ω²Rcosλ",
        dataPlumbTilt: "鉛垂線偏角 δ",
        dataGroundSpeed: "相對地表速率 v",
        dataDeflection: "相對慣性軌跡偏移",
        insightInertial: "太空慣性視角：砲彈沿著純大圓路徑前進，地球只是在它下方自轉！",
        insightRotatingNH: "地表旋轉視角：在北半球，運動物體看起來持續向行進方向「右側」偏折。",
        insightRotatingSH: "地表旋轉視角：在南半球，運動物體看起來持續向行進方向「左側」偏折。",
        insightRotatingEQ: "地表旋轉視角：赤道附近水平科氏參數 f = 2ωsinλ 趨近 0。",
        insightCycloneNH: "北半球低壓氣旋：四周氣流向右偏折，匯聚成「逆時針」旋轉！",
        insightCycloneSH: "南半球低壓氣旋：四周氣流向左偏折，匯聚成「順時針」旋轉！",
        insightCycloneEQ: "赤道無科氏偏轉力（f = 0），因此幾乎無法形成颱風或氣旋！",
        helpModalTitle: "地球自轉、緯度重力與科氏力原理",
        helpIntro:
          "地球是一個以角速度 ω 由西向東自轉的非慣性座標系。因此在地表觀察物體時，會感受到兩項假想慣性力：改變視重與鉛垂方向的「離心力」，以及造成運動軌跡與氣旋偏折的「科氏力」。",
        helpGeffTitle: "1. 緯度與等效重力 g_eff(λ)",
        helpGeffDesc:
          "赤道處離心加速度最大且完全與地心引力反向，使等效重力最小；兩極處 cos λ = 0，離心力為零。放大 ω 倍率即可清楚看見鉛垂線向赤道偏斜。",
        helpCorTitle: "2. 科氏加速度與科氏參數",
        helpNH: "北半球 (λ > 0)：水平科氏力永遠指向相對速度方向的右側。",
        helpSH: "南半球 (λ < 0)：水平科氏力永遠指向相對速度方向的左側。",
        helpEQ: "赤道 (λ = 0)：水平偏轉項 f = 2ω sin λ = 0，無法催生熱帶氣旋。",
        helpFramesTitle: "3. 為什麼需要切換座標系？",
        helpFramesDesc:
          "切換至「太空慣性視角」時，青色軌跡是一條完全不受橫向推力的大圓直線；切換回「地表旋轉視角」後，地球相對固定、黃色地表軌跡便清楚彎折。",
        close: "關閉",
        axisLat: "緯度 λ (°)",
        axisGravity: "等效重力 g_eff (m/s²)",
        axisTime: "時間 t (hr)",
        axisCoriolis: "|a_cor,H| (m/s²)",
        axisDeflection: "偏移角 (°)",
        dsGeffCur: "目前倍率 g_eff",
        dsGeffReal: "真實地球 (1×)",
        dsCurrentLat: "目前位置",
        dsCoriolis: "水平科氏加速度",
        dsLat: "緯度 λ (°)",
        dsDeflection: "軌跡偏移角 (°)",
      }
    : {
        pageTitle: "Earth Rotation & Coriolis",
        hudTitle: "Rotating Frame Monitor",
        hudFrame: "Frame",
        hudDeflect: "Deflection",
        loadingLabel: "Building 3D globe & grid...",
        frameInertialShort: "Inertial Space",
        frameRotatingShort: "Rotating Earth",
        frameInertialBtn: "Inertial",
        frameRotatingBtn: "Rotating",
        toggleFrameTitle: "Switch between inertial space and rotating Earth frames",
        toggleVectors: "Vectors",
        toggleVectorsTitle: "Toggle gravity, centrifugal, and Coriolis vectors",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Physics guide",
        legendInertial: "Inertial Path",
        legendSurface: "Surface Path",
        legendCoriolis: "Coriolis a_cor",
        legendCentrifugal: "Centrifugal / g_eff",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        frameLabel: "Reference Frame",
        modeLabel: "Experiment Mode",
        modeProjectile: "Projectile Launch",
        modeCyclone: "Cyclone Formation",
        latLabel: "Launch / Center Lat λ",
        latNorthPole: "N Pole",
        latEquator: "Eq",
        azimuthLabel: "Launch Azimuth α",
        speedLabel: "Ground Speed v₀",
        omegaLabel: "Rotation Rate ω / ωE",
        showInertialLabel: "Inertial Great Circle",
        showSurfaceLabel: "Surface Trail",
        restartBtn: "Relaunch",
        pauseBtn: "Pause",
        resumeBtn: "Resume",
        chartGeffVsLat: "Effective Gravity vs Latitude",
        chartCoriolisVsTime: "Coriolis Accel & Lat vs Time",
        chartDeflectionVsTime: "Lateral Deflection vs Time",
        exportChartCsv: "Export Chart CSV",
        exportLogsCsv: "Export Simulation Data CSV",
        dataTime: "Elapsed Time",
        dataLatLon: "Current Lat / Lon",
        dataCentrifugal: "Centrifugal ω²Rcosλ",
        dataPlumbTilt: "Plumb-Line Tilt δ",
        dataGroundSpeed: "Ground Speed v",
        dataDeflection: "Surface vs Inertial Offset",
        insightInertial: "Inertial frame: the projectile glides along a pure great circle as Earth spins beneath it.",
        insightRotatingNH: "Rotating frame (NH): objects appear to deflect to the RIGHT of their velocity.",
        insightRotatingSH: "Rotating frame (SH): objects appear to deflect to the LEFT of their velocity.",
        insightRotatingEQ: "Near the equator, horizontal Coriolis parameter f = 2ωsinλ approaches 0.",
        insightCycloneNH: "Northern Hemisphere low: inward air deflects right, swirling COUNTER-CLOCKWISE!",
        insightCycloneSH: "Southern Hemisphere low: inward air deflects left, swirling CLOCKWISE!",
        insightCycloneEQ: "At the equator (f = 0), Coriolis deflection vanishes — cyclones cannot spin up!",
        helpModalTitle: "Earth Rotation, Latitude Gravity & Coriolis Force",
        helpIntro:
          "Because Earth rotates eastward at angular velocity ω, surface observers live in a non-inertial frame. Two apparent accelerations emerge: centrifugal acceleration (lowering effective gravity near the equator) and the Coriolis acceleration (deflecting moving objects and driving cyclone spin).",
        helpGeffTitle: "1. Latitude & Effective Gravity g_eff(λ)",
        helpGeffDesc:
          "Centrifugal acceleration peaks at the equator where it opposes gravity directly, making g_eff smallest there. At the poles, cos λ = 0. Increase ω/ωE to see the plumb line visibly tilt equatorward.",
        helpCorTitle: "2. Coriolis Acceleration",
        helpNH: "Northern Hemisphere (λ > 0): horizontal Coriolis force points to the RIGHT of velocity.",
        helpSH: "Southern Hemisphere (λ < 0): horizontal Coriolis force points to the LEFT of velocity.",
        helpEQ: "Equator (λ = 0): horizontal factor f = 2ω sin λ = 0, suppressing tropical cyclone formation.",
        helpFramesTitle: "3. Why Toggle Reference Frames?",
        helpFramesDesc:
          "In the Inertial Space view, the cyan path is a clean great circle with zero sideways push. Switch to Rotating Earth view to see how the exact same motion bends across the spinning globe.",
        close: "Close",
        axisLat: "Latitude λ (°)",
        axisGravity: "Effective Gravity g_eff (m/s²)",
        axisTime: "Time t (hr)",
        axisCoriolis: "|a_cor,H| (m/s²)",
        axisDeflection: "Deflection (°)",
        dsGeffCur: "Current ω g_eff",
        dsGeffReal: "Real Earth (1×)",
        dsCurrentLat: "Current Lat",
        dsCoriolis: "Horizontal |a_cor|",
        dsLat: "Latitude λ (°)",
        dsDeflection: "Deflection (°)",
      },
);

// Reactive UI state
const isClient = ref(false);
const showHelpModal = ref(false);
const activeMobileTab = ref<MobilePanelTab>("control");
const sidebarWidth = ref(340);

const referenceFrame = ref<ReferenceFrame>("rotating");
const simMode = ref<SimMode>("projectile");
const launchLatDeg = ref(40);
const launchAzimuthDeg = ref(0);
const launchSpeedMs = ref(525);
const omegaMultiplier = ref(1.0);
const showGravityVectors = ref(true);
const showInertialTrail = ref(true);
const showSurfaceTrail = ref(true);
const isPaused = ref(false);
const selectedChartMode = ref<ChartMode>("geffVsLat");

const telemetry = ref<TelemetryState>({
  timeHr: 0,
  latDeg: 40,
  lonDeg: 0,
  gEff: 9.812,
  aCentrifugal: 0.026,
  plumbTiltDeg: 0.097,
  coriolisParam: 2 * OMEGA_EARTH * Math.sin(40 * DEG2RAD),
  groundSpeedMs: 525,
  coriolisHoriz: 2 * OMEGA_EARTH * Math.sin(40 * DEG2RAD) * 525,
  deflectionDeg: 0,
  deflectionKm: 0,
});

const logs: LogEntry[] = [];
const logCount = ref(0);

const azimuthCompass = computed(() => {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const idx = Math.round(((launchAzimuthDeg.value % 360) + 360) % 360 / 45) % 8;
  return dirs[idx];
});

const insightBannerText = computed(() => {
  if (simMode.value === "cyclone") {
    if (Math.abs(launchLatDeg.value) < 6) return ui.value.insightCycloneEQ;
    return launchLatDeg.value > 0 ? ui.value.insightCycloneNH : ui.value.insightCycloneSH;
  }
  if (referenceFrame.value === "inertial") return ui.value.insightInertial;
  if (Math.abs(telemetry.value.latDeg) < 6) return ui.value.insightRotatingEQ;
  return telemetry.value.latDeg > 0 ? ui.value.insightRotatingNH : ui.value.insightRotatingSH;
});

function formatLat(deg: number): string {
  const abs = Math.abs(deg).toFixed(1);
  return deg >= 0 ? `${abs}°N` : `${abs}°S`;
}

function formatLon(deg: number): string {
  const norm = ((((deg + 180) % 360) + 360) % 360) - 180;
  const abs = Math.abs(norm).toFixed(1);
  return norm >= 0 ? `${abs}°E` : `${abs}°W`;
}

function calcGravityAtLat(latRad: number, omegaScale: number) {
  const omega = omegaScale * OMEGA_EARTH;
  const cosL = Math.cos(latRad);
  const sinL = Math.sin(latRad);
  const aCf = omega * omega * R_EARTH_M * cosL; // magnitude perpendicular to spin axis
  const gRad = G0 - aCf * cosL; // inward radial component
  const gTan = aCf * sinL; // equatorward tangential component
  const gEff = Math.hypot(gRad, gTan);
  const plumbTiltDeg = Math.atan2(gTan, Math.max(0.01, gRad)) * RAD2DEG;
  const coriolisParam = 2 * omega * sinL;
  return { gEff, aCf, plumbTiltDeg, coriolisParam, gRad, gTan };
}

// Template refs
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

// Three.js & Cannon-es handles
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let spaceFrameGroup: THREE.Group;
let earthGroup: THREE.Group;
let latRingLine: THREE.LineLoop;
let launchBeacon: THREE.Mesh;
let projectileMesh: THREE.Mesh;
let inertialTrailLine: THREE.Line;
let surfaceTrailLine: THREE.Line;
let velArrow: THREE.ArrowHelper;
let corArrow: THREE.ArrowHelper;
let gTrueArrow: THREE.ArrowHelper;
let gEffArrow: THREE.ArrowHelper;
let cfArrow: THREE.ArrowHelper;
let cycloneGroup: THREE.Group;
let cycloneCenterMarker: THREE.Mesh;
let cycloneParcels: CycloneParcel[] = [];

let physicsWorld: CANNON.World;
let projectileBody: CANNON.Body;

// Inertial great-circle state
let p0Unit = new THREE.Vector3(1, 0, 0);
let rotAxisUnit = new THREE.Vector3(0, 1, 0);
let omegaParticle = 0; // rad/s (physical)
let simTimeS = 0;
let frameCounter = 0;
let rafId: number | null = null;
let chartInstance: Chart | null = null;
let resizing = false;

const inertialPts: THREE.Vector3[] = [];
const surfacePts: THREE.Vector3[] = [];

function latLonToVec3(latRad: number, lonRad: number, radius: number): THREE.Vector3 {
  const cosL = Math.cos(latRad);
  return new THREE.Vector3(
    radius * cosL * Math.cos(lonRad),
    radius * Math.sin(latRad),
    -radius * cosL * Math.sin(lonRad),
  );
}

function vec3ToLatLon(v: THREE.Vector3): { lat: number; lon: number } {
  const n = v.clone().normalize();
  const lat = Math.asin(THREE.MathUtils.clamp(n.y, -1, 1));
  const lon = Math.atan2(-n.z, n.x);
  return { lat, lon };
}

function createGlobeTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext("2d")!;

  const ocean = ctx.createLinearGradient(0, 0, 0, 512);
  ocean.addColorStop(0, "#123f6a");
  ocean.addColorStop(0.5, "#0d4f8a");
  ocean.addColorStop(1, "#0d355a");
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, 1024, 512);

  // Stylized continents aligned with lat/lon texture mapping
  const continents = [
    { x: 250, y: 148, rx: 78, ry: 54, rot: -0.2, color: "#347f4b" },
    { x: 300, y: 230, rx: 28, ry: 22, rot: 0.35, color: "#3f8d4e" },
    { x: 342, y: 332, rx: 46, ry: 72, rot: 0.14, color: "#317a45" },
    { x: 545, y: 142, rx: 56, ry: 34, rot: 0.1, color: "#3c864b" },
    { x: 558, y: 266, rx: 64, ry: 76, rot: 0.04, color: "#bc9d5c" },
    { x: 562, y: 318, rx: 40, ry: 44, rot: -0.1, color: "#357e46" },
    { x: 706, y: 158, rx: 128, ry: 58, rot: -0.08, color: "#378048" },
    { x: 832, y: 346, rx: 52, ry: 34, rot: 0.1, color: "#aa7b46" },
  ];
  for (const m of continents) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.rot);
    ctx.fillStyle = m.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, m.rx, m.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Polar ice caps
  ctx.fillStyle = "rgba(232, 241, 252, 0.9)";
  ctx.fillRect(0, 0, 1024, 30);
  ctx.fillRect(0, 480, 1024, 32);

  // Crisp latitude/longitude grid every 15° (24 meridians, 12 parallels)
  ctx.strokeStyle = "rgba(224, 242, 254, 0.28)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i <= 24; i++) {
    const x = (i / 24) * 1024;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let j = 1; j < 12; j++) {
    const y = (j / 12) * 512;
    ctx.strokeStyle = j === 6 ? "rgba(251, 191, 36, 0.78)" : "rgba(224, 242, 254, 0.26)";
    ctx.lineWidth = j === 6 ? 2.5 : 1.2;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLatitudeRing(latRad: number, radius: number, color: number, opacity: number): THREE.LineLoop {
  const segs = 96;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < segs; i++) {
    pts.push(latLonToVec3(latRad, (i / segs) * Math.PI * 2, radius));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  return new THREE.LineLoop(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
}

function updateLatitudeRing(ring: THREE.LineLoop, latRad: number, radius: number) {
  const segs = 96;
  const pos = ring.geometry.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < segs; i++) {
    const p = latLonToVec3(latRad, (i / segs) * Math.PI * 2, radius);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  pos.needsUpdate = true;
}

function initPhysics() {
  physicsWorld = new CANNON.World({
    gravity: new CANNON.Vec3(0, 0, 0),
  });
  projectileBody = new CANNON.Body({
    mass: 1,
    shape: new CANNON.Sphere(0.1),
    position: new CANNON.Vec3(GLOBE_R, 0, 0),
  });
  physicsWorld.addBody(projectileBody);
}

function initOrbitControls() {
  if (!camera || !renderer) return;
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 4.2;
  controls.maxDistance = 16;
  controls.target.set(0, 0, 0);
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale = aspect < 1.2 ? Math.min(1.9, 1.2 / Math.max(0.5, aspect)) : 1;
  const dist = Math.min(controls.maxDistance * 0.9, 7.6 * aspectScale);
  const latRad = launchLatDeg.value * DEG2RAD;
  const camLat = Math.max(-1.15, Math.min(1.25, latRad * 0.72 + (latRad >= 0 ? 0.28 : -0.28)));
  camera.position.copy(latLonToVec3(camLat, -0.35, dist));
  controls.target.set(0, 0, 0);
  controls.update();
}

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050a18);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 120);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  initOrbitControls();

  // Lights
  scene.add(new THREE.HemisphereLight(0xa5d8ff, 0x0f172a, 1.05));
  const dir = new THREE.DirectionalLight(0xfff7e6, 2.0);
  dir.position.set(10, 6, 8);
  scene.add(dir);

  // Space inertial group (holds starfield & cyan great-circle trail)
  spaceFrameGroup = new THREE.Group();
  scene.add(spaceFrameGroup);

  const starGeo = new THREE.BufferGeometry();
  const starCount = 900;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 36 + Math.random() * 28;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  spaceFrameGroup.add(
    new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xdbeafe, size: 0.16, transparent: true, opacity: 0.72 }),
    ),
  );

  // Inertial trail line (in space frame)
  const iTrailGeo = new THREE.BufferGeometry();
  iTrailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX_TRAIL_POINTS * 3), 3));
  iTrailGeo.setDrawRange(0, 0);
  inertialTrailLine = new THREE.Line(
    iTrailGeo,
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 }),
  );
  spaceFrameGroup.add(inertialTrailLine);

  // Earth rotating frame group
  earthGroup = new THREE.Group();
  scene.add(earthGroup);

  // Earth sphere
  const globeMesh = new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_R, 64, 48),
    new THREE.MeshStandardMaterial({
      map: createGlobeTexture(),
      roughness: 0.72,
      metalness: 0.08,
    }),
  );
  earthGroup.add(globeMesh);

  // Atmosphere glow shell
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_R * 1.03, 40, 28),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.13,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  earthGroup.add(atmo);

  // Spin axis shaft + North Pole arrow
  const axisGeo = new THREE.CylinderGeometry(0.025, 0.025, GLOBE_R * 2.75, 12);
  const axisMesh = new THREE.Mesh(axisGeo, new THREE.MeshBasicMaterial({ color: 0xc4b5fd, transparent: true, opacity: 0.7 }));
  earthGroup.add(axisMesh);
  const omegaArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, GLOBE_R * 1.02, 0), 0.95, 0xa78bfa, 0.25, 0.14);
  earthGroup.add(omegaArrow);

  // Highlighted Equator ring + selected Latitude ring
  earthGroup.add(makeLatitudeRing(0, GLOBE_R * 1.006, 0xfbbf24, 0.55));
  latRingLine = makeLatitudeRing(launchLatDeg.value * DEG2RAD, GLOBE_R * 1.01, 0x22d3ee, 0.75);
  earthGroup.add(latRingLine);

  // Launch beacon marker
  launchBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xfef08a }),
  );
  earthGroup.add(launchBeacon);

  // Earth-surface trail (amber, attached to rotating earthGroup)
  const sTrailGeo = new THREE.BufferGeometry();
  sTrailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAX_TRAIL_POINTS * 3), 3));
  sTrailGeo.setDrawRange(0, 0);
  surfaceTrailLine = new THREE.Line(
    sTrailGeo,
    new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.98 }),
  );
  earthGroup.add(surfaceTrailLine);

  // Projectile marker (attached to earthGroup)
  projectileMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 20, 16),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf59e0b, emissiveIntensity: 0.65, roughness: 0.25 }),
  );
  earthGroup.add(projectileMesh);

  // Vectors in Earth-fixed frame
  velArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 0.9, 0x34d399, 0.22, 0.12);
  corArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 0, -1), new THREE.Vector3(), 0.8, 0xfb7185, 0.22, 0.12);
  gTrueArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 0.95, 0x38bdf8, 0.2, 0.11);
  gEffArrow = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 0.95, 0x34d399, 0.2, 0.11);
  cfArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 0.7, 0xc084fc, 0.2, 0.11);
  earthGroup.add(velArrow, corArrow, gTrueArrow, gEffArrow, cfArrow);

  // Cyclone group (attached to earthGroup)
  cycloneGroup = new THREE.Group();
  cycloneCenterMarker = new THREE.Mesh(
    new THREE.RingGeometry(0.08, 0.14, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
  );
  cycloneGroup.add(cycloneCenterMarker);
  cycloneGroup.visible = false;
  earthGroup.add(cycloneGroup);

  resetCameraView();
}

function clearCycloneParcels() {
  for (const p of cycloneParcels) {
    cycloneGroup.remove(p.mesh, p.trailLine);
    p.mesh.geometry.dispose();
    (p.mesh.material as THREE.Material).dispose();
    p.trailLine.geometry.dispose();
    (p.trailLine.material as THREE.Material).dispose();
  }
  cycloneParcels = [];
}

function initCycloneParcels() {
  clearCycloneParcels();
  const centerLat = launchLatDeg.value * DEG2RAD;
  const centerPos = latLonToVec3(centerLat, 0, GLOBE_R * 1.022);
  cycloneCenterMarker.position.copy(centerPos);
  cycloneCenterMarker.lookAt(centerPos.clone().multiplyScalar(2));

  const parcelCount = 6;
  const ringAngleDeg = 22;
  const ringRad = ringAngleDeg * DEG2RAD;
  const colors = [0x38bdf8, 0x22d3ee, 0x67e8f9, 0x7dd3fc, 0xa5f3fc, 0x34d399];

  for (let i = 0; i < parcelCount; i++) {
    const theta = (i / parcelCount) * Math.PI * 2;
    const dLat = Math.sin(theta) * ringRad;
    const dLon = (Math.cos(theta) * ringRad) / Math.max(0.25, Math.cos(centerLat));
    const lat = THREE.MathUtils.clamp(centerLat + dLat, -1.48, 1.48);
    const lon = dLon;

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 14, 10),
      new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }),
    );
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(260 * 3), 3));
    geo.setDrawRange(0, 0);
    const trailLine = new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({ color: colors[i % colors.length], transparent: true, opacity: 0.88 }),
    );
    cycloneGroup.add(mesh, trailLine);
    cycloneParcels.push({
      lat,
      lon,
      vEast: 0,
      vNorth: 0,
      mesh,
      trailPts: [],
      trailLine,
    });
  }
}

function updateTrailLine(line: THREE.Line, pts: THREE.Vector3[]) {
  const pos = line.geometry.getAttribute("position") as THREE.BufferAttribute;
  const n = Math.min(pts.length, MAX_TRAIL_POINTS);
  for (let i = 0; i < n; i++) {
    const p = pts[i]!;
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  pos.needsUpdate = true;
  line.geometry.setDrawRange(0, n);
}

function resetSimulation() {
  simTimeS = 0;
  frameCounter = 0;
  isPaused.value = false;
  inertialPts.length = 0;
  surfacePts.length = 0;
  logs.length = 0;
  logCount.value = 0;

  const lat0 = launchLatDeg.value * DEG2RAD;
  const omega = omegaMultiplier.value * OMEGA_EARTH;

  if (latRingLine) updateLatitudeRing(latRingLine, lat0, GLOBE_R * 1.01);
  if (launchBeacon) launchBeacon.position.copy(latLonToVec3(lat0, 0, GLOBE_R * 1.02));

  // Initial unit position in both inertial and rotating frames at t=0
  p0Unit = latLonToVec3(lat0, 0, 1);
  const eEast = new THREE.Vector3(0, 0, -1);
  const eNorth = new THREE.Vector3(-Math.sin(lat0), Math.cos(lat0), 0);
  const alpha = launchAzimuthDeg.value * DEG2RAD;
  const vGround = eNorth.clone().multiplyScalar(Math.cos(alpha) * launchSpeedMs.value)
    .add(eEast.clone().multiplyScalar(Math.sin(alpha) * launchSpeedMs.value));

  const omegaVec = new THREE.Vector3(0, omega, 0);
  const p0Meters = p0Unit.clone().multiplyScalar(R_EARTH_M);
  const vInertial = vGround.clone().add(omegaVec.clone().cross(p0Meters));

  const hVec = p0Unit.clone().cross(vInertial);
  if (hVec.lengthSq() > 1e-6) {
    rotAxisUnit = hVec.normalize();
    omegaParticle = vInertial.length() / R_EARTH_M;
  } else {
    rotAxisUnit = eNorth.clone();
    omegaParticle = 0;
  }

  if (simMode.value === "cyclone") {
    projectileMesh.visible = false;
    inertialTrailLine.visible = false;
    surfaceTrailLine.visible = false;
    velArrow.visible = false;
    corArrow.visible = false;
    cycloneGroup.visible = true;
    initCycloneParcels();
  } else {
    projectileMesh.visible = true;
    cycloneGroup.visible = false;
    inertialTrailLine.visible = showInertialTrail.value;
    surfaceTrailLine.visible = showSurfaceTrail.value;
  }

  updateFrameAndVisuals(true);
  updateChart();
}

function updateGravityArrows(latRad: number) {
  const show = showGravityVectors.value;
  gTrueArrow.visible = show;
  gEffArrow.visible = show;
  cfArrow.visible = show;
  if (!show) return;

  const anchor = latLonToVec3(latRad, 0, GLOBE_R * 1.03);
  const uR = anchor.clone().normalize();
  const { aCf } = calcGravityAtLat(latRad, omegaMultiplier.value);

  // True gravity vector (inward radial, blue)
  const gTrueDir = uR.clone().negate();
  gTrueArrow.position.copy(anchor);
  gTrueArrow.setDirection(gTrueDir);
  gTrueArrow.setLength(0.95, 0.2, 0.11);

  // Centrifugal vector (away from spin axis in XZ plane, purple — visually exaggerated for clarity)
  const radialXZ = new THREE.Vector3(anchor.x, 0, anchor.z);
  const visualCfLen = Math.min(0.85, (aCf / G0) * 1.75);
  if (radialXZ.length() > 0.05 && visualCfLen > 0.03) {
    radialXZ.normalize();
    cfArrow.visible = true;
    cfArrow.position.copy(anchor);
    cfArrow.setDirection(radialXZ);
    cfArrow.setLength(visualCfLen, 0.18, 0.1);
  } else {
    cfArrow.visible = false;
  }

  // Effective gravity vector (sum of true gravity + visually scaled centrifugal, emerald)
  const gEffVis = gTrueDir.clone().multiplyScalar(0.95);
  if (radialXZ.length() > 0.05 && visualCfLen > 0.03) {
    gEffVis.add(radialXZ.clone().multiplyScalar(visualCfLen));
  }
  const gEffLen = Math.max(0.25, gEffVis.length());
  gEffArrow.position.copy(anchor);
  gEffArrow.setDirection(gEffVis.normalize());
  gEffArrow.setLength(gEffLen, 0.2, 0.11);
}

function updateFrameAndVisuals(recordPoint: boolean) {
  const omega = omegaMultiplier.value * OMEGA_EARTH;
  const earthAngle = omega * simTimeS;

  // Frame toggle trick: swap which group rotates so OrbitControls stays silky smooth!
  if (referenceFrame.value === "inertial") {
    earthGroup.rotation.y = earthAngle;
    spaceFrameGroup.rotation.y = 0;
  } else {
    earthGroup.rotation.y = 0;
    spaceFrameGroup.rotation.y = -earthAngle;
  }

  if (simMode.value === "projectile") {
    const pInertialUnit = p0Unit.clone().applyAxisAngle(rotAxisUnit, omegaParticle * simTimeS);
    const vInertial = rotAxisUnit.clone().cross(pInertialUnit).multiplyScalar(omegaParticle * R_EARTH_M);

    // Transform to rotating Earth-fixed frame
    const yAxis = new THREE.Vector3(0, 1, 0);
    const pEarthUnit = pInertialUnit.clone().applyAxisAngle(yAxis, -earthAngle);
    const vInertialInEarth = vInertial.clone().applyAxisAngle(yAxis, -earthAngle);
    const omegaVec = new THREE.Vector3(0, omega, 0);
    const pEarthMeters = pEarthUnit.clone().multiplyScalar(R_EARTH_M);
    const vRel = vInertialInEarth.clone().sub(omegaVec.clone().cross(pEarthMeters));

    // Exact Coriolis acceleration and horizontal tangent projection
    const aCor = omegaVec.clone().cross(vRel).multiplyScalar(-2);
    const uR = pEarthUnit.clone().normalize();
    const aCorH = aCor.clone().sub(uR.clone().multiplyScalar(aCor.dot(uR)));

    const { lat, lon } = vec3ToLatLon(pEarthUnit);
    const gStats = calcGravityAtLat(lat, omegaMultiplier.value);

    // Angular separation between Earth-surface position and where the particle would be if Earth hadn't spun
    const deflRad = Math.acos(THREE.MathUtils.clamp(pInertialUnit.dot(pEarthUnit), -1, 1));
    const deflDeg = deflRad * RAD2DEG;
    const deflKm = (deflRad * R_EARTH_M) / 1000;

    // Position projectile mesh & cannon-es body
    const pScene = pEarthUnit.clone().multiplyScalar(GLOBE_R * 1.028);
    projectileMesh.position.copy(pScene);
    if (projectileBody) {
      projectileBody.position.set(pScene.x, pScene.y, pScene.z);
    }

    // Velocity & Coriolis vectors attached to projectile
    const showV = showGravityVectors.value;
    velArrow.visible = showV && vRel.length() > 1;
    corArrow.visible = showV && aCorH.length() > 1e-4;
    if (showV) {
      if (vRel.length() > 1) {
        velArrow.position.copy(pScene);
        velArrow.setDirection(vRel.clone().normalize());
        velArrow.setLength(Math.min(1.05, Math.max(0.45, vRel.length() / 700)), 0.2, 0.11);
      }
      if (aCorH.length() > 1e-4) {
        corArrow.position.copy(pScene);
        corArrow.setDirection(aCorH.clone().normalize());
        corArrow.setLength(Math.min(0.95, Math.max(0.32, aCorH.length() * 6.5)), 0.2, 0.11);
      }
    }

    if (recordPoint) {
      const iPt = pInertialUnit.clone().multiplyScalar(GLOBE_R * 1.024);
      const sPt = pEarthUnit.clone().multiplyScalar(GLOBE_R * 1.028);
      if (inertialPts.length === 0 || iPt.distanceTo(inertialPts[inertialPts.length - 1]!) > 0.04) {
        inertialPts.push(iPt);
        if (inertialPts.length > MAX_TRAIL_POINTS) inertialPts.shift();
        updateTrailLine(inertialTrailLine, inertialPts);
      }
      if (surfacePts.length === 0 || sPt.distanceTo(surfacePts[surfacePts.length - 1]!) > 0.04) {
        surfacePts.push(sPt);
        if (surfacePts.length > MAX_TRAIL_POINTS) surfacePts.shift();
        updateTrailLine(surfaceTrailLine, surfacePts);
      }
    }

    inertialTrailLine.visible = showInertialTrail.value;
    surfaceTrailLine.visible = showSurfaceTrail.value;
    updateGravityArrows(lat);

    telemetry.value = {
      timeHr: simTimeS / 3600,
      latDeg: lat * RAD2DEG,
      lonDeg: lon * RAD2DEG,
      gEff: gStats.gEff,
      aCentrifugal: gStats.aCf,
      plumbTiltDeg: gStats.plumbTiltDeg,
      coriolisParam: gStats.coriolisParam,
      groundSpeedMs: vRel.length(),
      coriolisHoriz: aCorH.length(),
      deflectionDeg: deflDeg,
      deflectionKm: deflKm,
    };
  } else {
    // Cyclone mode telemetry anchored at low-pressure center
    const latRad = launchLatDeg.value * DEG2RAD;
    const gStats = calcGravityAtLat(latRad, omegaMultiplier.value);
    updateGravityArrows(latRad);
    telemetry.value = {
      timeHr: simTimeS / 3600,
      latDeg: launchLatDeg.value,
      lonDeg: 0,
      gEff: gStats.gEff,
      aCentrifugal: gStats.aCf,
      plumbTiltDeg: gStats.plumbTiltDeg,
      coriolisParam: gStats.coriolisParam,
      groundSpeedMs: cycloneParcels.length
        ? Math.hypot(cycloneParcels[0]!.vEast, cycloneParcels[0]!.vNorth)
        : 0,
      coriolisHoriz: cycloneParcels.length
        ? Math.abs(gStats.coriolisParam) * Math.hypot(cycloneParcels[0]!.vEast, cycloneParcels[0]!.vNorth)
        : 0,
      deflectionDeg: 0,
      deflectionKm: 0,
    };
  }
}

function stepCyclone(dtPhys: number) {
  const centerLat = launchLatDeg.value * DEG2RAD;
  const omega = Math.max(0.0, omegaMultiplier.value) * OMEGA_EARTH;
  const pgfAccel = 0.0045; // gentle pressure gradient inward acceleration (m/s^2)
  const drag = 0.000045; // gentle surface friction so spiral stays tight and readable

  for (const p of cycloneParcels) {
    const dLat = centerLat - p.lat;
    const dLon = -p.lon;
    const dx = dLon * Math.cos(p.lat) * R_EARTH_M;
    const dy = dLat * R_EARTH_M;
    const dist = Math.hypot(dx, dy);

    const f = 2 * omega * Math.sin(p.lat);
    let ax = 0;
    let ay = 0;
    if (dist > 180000) {
      ax += (dx / dist) * pgfAccel;
      ay += (dy / dist) * pgfAccel;
    } else {
      // Eye wall gentle swirl & damping
      ax -= p.vEast * drag * 4;
      ay -= p.vNorth * drag * 4;
    }
    // Coriolis acceleration in tangent (East, North) frame:
    // du/dt = +f v,  dv/dt = -f u
    ax += f * p.vNorth - drag * p.vEast;
    ay += -f * p.vEast - drag * p.vNorth;

    p.vEast += ax * dtPhys;
    p.vNorth += ay * dtPhys;

    // Speed clamp for smooth visual clarity
    const spd = Math.hypot(p.vEast, p.vNorth);
    const maxSpd = 120;
    if (spd > maxSpd) {
      p.vEast = (p.vEast / spd) * maxSpd;
      p.vNorth = (p.vNorth / spd) * maxSpd;
    }

    p.lat = THREE.MathUtils.clamp(p.lat + (p.vNorth * dtPhys) / R_EARTH_M, -1.49, 1.49);
    const cosL = Math.max(0.18, Math.cos(p.lat));
    p.lon += (p.vEast * dtPhys) / (R_EARTH_M * cosL);

    const pos = latLonToVec3(p.lat, p.lon, GLOBE_R * 1.028);
    p.mesh.position.copy(pos);
    if (p.trailPts.length === 0 || pos.distanceTo(p.trailPts[p.trailPts.length - 1]!) > 0.03) {
      p.trailPts.push(pos);
      if (p.trailPts.length > 260) p.trailPts.shift();
      const attr = p.trailLine.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < p.trailPts.length; i++) {
        attr.setXYZ(i, p.trailPts[i]!.x, p.trailPts[i]!.y, p.trailPts[i]!.z);
      }
      attr.needsUpdate = true;
      p.trailLine.geometry.setDrawRange(0, p.trailPts.length);
    }
  }
}

function logFrame(state: TelemetryState) {
  if (logs.length >= MAX_LOGS) logs.shift();
  logs.push({
    timeHr: state.timeHr,
    latDeg: state.latDeg,
    lonDeg: state.lonDeg,
    gEff: state.gEff,
    aCentrifugal: state.aCentrifugal,
    plumbTiltDeg: state.plumbTiltDeg,
    groundSpeedMs: state.groundSpeedMs,
    coriolisHoriz: state.coriolisHoriz,
    deflectionDeg: state.deflectionDeg,
    deflectionKm: state.deflectionKm,
  });
  logCount.value = logs.length;
}

function stepSimulation() {
  if (isPaused.value) return;

  const dtPhys = FIXED_DT * SIM_TIME_SCALE;
  simTimeS += dtPhys;

  if (simMode.value === "cyclone") {
    const sub = 6;
    for (let i = 0; i < sub; i++) stepCyclone(dtPhys / sub);
  }

  if (physicsWorld) physicsWorld.step(FIXED_DT);
  updateFrameAndVisuals(true);
  logFrame(telemetry.value);

  frameCounter++;
  if (frameCounter % 4 === 0) {
    updateChart();
  }
}

function setReferenceFrame(frame: ReferenceFrame) {
  referenceFrame.value = frame;
  updateFrameAndVisuals(false);
}

function toggleReferenceFrame() {
  setReferenceFrame(referenceFrame.value === "inertial" ? "rotating" : "inertial");
}

function setSimMode(mode: SimMode) {
  simMode.value = mode;
  resetSimulation();
}

function selectLatitude(lat: number) {
  launchLatDeg.value = lat;
  resetSimulation();
  resetCameraView();
}

function setAzimuth(deg: number) {
  launchAzimuthDeg.value = deg;
  resetSimulation();
}

function setOmega(mult: number) {
  omegaMultiplier.value = mult;
  onOmegaChanged();
}

function onOmegaChanged() {
  updateFrameAndVisuals(false);
  updateChart();
}

function togglePause() {
  isPaused.value = !isPaused.value;
  if (isPaused.value) updateChart();
}

// Chart.js
function initChart() {
  if (!chartCanvasRef.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  chartInstance = new Chart(chartCanvasRef.value, {
    type: "line",
    data: { datasets: [] },
    options: {
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "nearest", intersect: false },
      plugins: {
        legend: { labels: { boxWidth: 10, font: { size: 10 } } },
      },
      scales: {
        x: {
          type: "linear",
          title: { display: true, text: "", font: { size: 10 } },
          ticks: { font: { size: 9 } },
        },
        y: {
          title: { display: true, text: "", font: { size: 10 } },
          ticks: { font: { size: 9 } },
        },
      },
    },
  });
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;
  const mode = selectedChartMode.value;
  const opts = chartInstance.options;

  if (mode === "geffVsLat") {
    const curData: { x: number; y: number }[] = [];
    const realData: { x: number; y: number }[] = [];
    for (let deg = -90; deg <= 90; deg += 3) {
      const latRad = deg * DEG2RAD;
      curData.push({ x: deg, y: Number(calcGravityAtLat(latRad, omegaMultiplier.value).gEff.toFixed(4)) });
      realData.push({ x: deg, y: Number(calcGravityAtLat(latRad, 1).gEff.toFixed(4)) });
    }
    const curLat = telemetry.value.latDeg;
    const curG = telemetry.value.gEff;
    chartInstance.data.datasets = [
      {
        label: ui.value.dsGeffCur,
        data: curData,
        borderColor: "#38bdf8",
        borderWidth: 2.2,
        pointRadius: 0,
      },
      {
        label: ui.value.dsGeffReal,
        data: realData,
        borderColor: "#94a3b8",
        borderDash: [4, 4],
        borderWidth: 1.5,
        pointRadius: 0,
      },
      {
        label: ui.value.dsCurrentLat,
        data: [{ x: Number(curLat.toFixed(1)), y: Number(curG.toFixed(4)) }],
        showLine: false,
        borderColor: "#fbbf24",
        backgroundColor: "#fbbf24",
        pointRadius: 5,
      },
    ];
    if (opts.scales?.x) {
      opts.scales.x.min = -90;
      opts.scales.x.max = 90;
      (opts.scales.x as any).title.text = ui.value.axisLat;
    }
    if (opts.scales?.y) {
      const minG = Math.min(...curData.map((d) => d.y));
      opts.scales.y.min = Number(Math.max(0, minG - (9.832 - minG) * 0.25 - 0.01).toFixed(3));
      opts.scales.y.max = 9.85;
      (opts.scales.y as any).title.text = ui.value.axisGravity;
    }
  } else if (mode === "coriolisVsTime") {
    const stride = Math.max(1, Math.floor(logs.length / 180));
    const sampled = logs.filter((_, i) => i % stride === 0 || i === logs.length - 1);
    chartInstance.data.datasets = [
      {
        label: ui.value.dsCoriolis,
        data: sampled.map((d) => ({ x: d.timeHr, y: d.coriolisHoriz })),
        borderColor: "#fb7185",
        borderWidth: 2,
        pointRadius: 0,
      },
    ];
    if (opts.scales?.x) {
      opts.scales.x.min = undefined;
      opts.scales.x.max = undefined;
      (opts.scales.x as any).title.text = ui.value.axisTime;
    }
    if (opts.scales?.y) {
      opts.scales.y.min = 0;
      opts.scales.y.max = undefined;
      (opts.scales.y as any).title.text = ui.value.axisCoriolis;
    }
  } else {
    const stride = Math.max(1, Math.floor(logs.length / 180));
    const sampled = logs.filter((_, i) => i % stride === 0 || i === logs.length - 1);
    chartInstance.data.datasets = [
      {
        label: ui.value.dsDeflection,
        data: sampled.map((d) => ({ x: d.timeHr, y: d.deflectionDeg })),
        borderColor: "#fbbf24",
        borderWidth: 2,
        pointRadius: 0,
      },
    ];
    if (opts.scales?.x) {
      opts.scales.x.min = undefined;
      opts.scales.x.max = undefined;
      (opts.scales.x as any).title.text = ui.value.axisTime;
    }
    if (opts.scales?.y) {
      opts.scales.y.min = 0;
      opts.scales.y.max = undefined;
      (opts.scales.y as any).title.text = ui.value.axisDeflection;
    }
  }

  chartInstance.update("none");
}

function downloadCSV(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportLogsToCSV() {
  const header = "time_hr,lat_deg,lon_deg,g_eff_ms2,a_centrifugal_ms2,plumb_tilt_deg,ground_speed_ms,a_cor_H_ms2,deflection_deg,deflection_km\n";
  const rows = logs.map((d) =>
    [
      d.timeHr.toFixed(3),
      d.latDeg.toFixed(2),
      d.lonDeg.toFixed(2),
      d.gEff.toFixed(4),
      d.aCentrifugal.toFixed(5),
      d.plumbTiltDeg.toFixed(4),
      d.groundSpeedMs.toFixed(2),
      d.coriolisHoriz.toFixed(6),
      d.deflectionDeg.toFixed(3),
      d.deflectionKm.toFixed(1),
    ].join(","),
  );
  downloadCSV("earth-rotation-coriolis-log.csv", header + rows.join("\n"));
}

function exportChartToCSV() {
  if (selectedChartMode.value === "geffVsLat") {
    const header = "lat_deg,g_eff_current_ms2,g_eff_real_1x_ms2\n";
    const rows: string[] = [];
    for (let deg = -90; deg <= 90; deg += 3) {
      const r = deg * DEG2RAD;
      rows.push(
        `${deg},${calcGravityAtLat(r, omegaMultiplier.value).gEff.toFixed(4)},${calcGravityAtLat(r, 1).gEff.toFixed(4)}`,
      );
    }
    downloadCSV("effective-gravity-vs-latitude.csv", header + rows.join("\n"));
  } else if (selectedChartMode.value === "coriolisVsTime") {
    const header = "time_hr,a_cor_H_ms2,lat_deg\n";
    const rows = logs.map((d) => `${d.timeHr.toFixed(3)},${d.coriolisHoriz.toFixed(6)},${d.latDeg.toFixed(2)}`);
    downloadCSV("coriolis-vs-time.csv", header + rows.join("\n"));
  } else {
    const header = "time_hr,deflection_deg,deflection_km\n";
    const rows = logs.map((d) => `${d.timeHr.toFixed(3)},${d.deflectionDeg.toFixed(3)},${d.deflectionKm.toFixed(1)}`);
    downloadCSV("deflection-vs-time.csv", header + rows.join("\n"));
  }
}

// Render loop
function animate() {
  rafId = requestAnimationFrame(animate);
  stepSimulation();
  if (controls) controls.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// Sidebar resize
function clampSidebarWidth(width: number): number {
  const dynamicMax = Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH);
  return Math.min(Math.max(width, MIN_SIDEBAR_WIDTH), Math.min(MAX_SIDEBAR_WIDTH, dynamicMax));
}

function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  resizing = true;
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
  window.addEventListener("mousemove", onResize);
  window.addEventListener("mouseup", stopResize);
}

function onResize(e: MouseEvent) {
  if (!resizing) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleWindowResize();
}

function stopResize() {
  resizing = false;
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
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

// Watchers
watch(selectedChartMode, () => updateChart());
watch(locale, () => updateChart());
watch([showGravityVectors, showInertialTrail, showSurfaceTrail], () => updateFrameAndVisuals(false));
watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

onMounted(() => {
  isClient.value = true;
  initPhysics();
  initThree();
  initChart();
  resetSimulation();
  window.addEventListener("resize", handleWindowResize);
  animate();
});

onBeforeUnmount(() => {
  if (rafId !== null) cancelAnimationFrame(rafId);
  stopResize();
  window.removeEventListener("resize", handleWindowResize);
  clearCycloneParcels();
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  if (controls) controls.dispose();
  if (scene) {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Points) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && "map" in m && (m as THREE.MeshStandardMaterial).map) {
            (m as THREE.MeshStandardMaterial).map?.dispose();
          }
          m?.dispose();
        }
      }
    });
  }
  if (renderer) renderer.dispose();
});
</script>

<style scoped>
.collapse-content {
  overflow-x: hidden;
}
</style>
