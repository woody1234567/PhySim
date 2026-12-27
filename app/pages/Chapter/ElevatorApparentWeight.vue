<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Elevator Simulation Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[290px] max-h-[450px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#0b1220]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
      ></canvas>

      <!-- Client Loading Placeholder -->
      <div
        v-if="!isClient || isLoadingAssets"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#0b1220]/90 text-slate-200 backdrop-blur-sm"
      >
        <span class="loading loading-spinner loading-md text-sky-400 mr-2"></span>
        <span class="text-xs sm:text-sm">{{ ui.loadingEnv }}</span>
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact Physics HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[258px]"
        >
          <div
            class="font-bold text-sky-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon
              name="lucide:arrow-up-down"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4 items-center">
            <span class="text-slate-300">{{ ui.hudWeightState }}</span>
            <span
              class="font-bold px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] whitespace-nowrap"
              :class="weightStateBadge.className"
            >
              {{ weightStateBadge.label }}
            </span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudApparentN }}</span>
            <span class="font-bold text-emerald-300">
              {{ apparentWeightN.toFixed(1) }} N ({{ (apparentWeightN / GRAVITY).toFixed(1) }} kg)
            </span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudTrueMg }}</span>
            <span class="font-bold text-rose-300">
              {{ trueWeightN.toFixed(1) }} N ({{ passengerMass.toFixed(0) }} kg)
            </span>
          </div>

          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-sky-200">
              <span>{{ ui.hudVelAccel }}</span>
              <span>
                {{ elevatorVel.toFixed(2) }} m/s | {{ elevatorAccel >= 0 ? "+" : "" }}{{ elevatorAccel.toFixed(2) }} m/s²
              </span>
            </div>
            <div class="flex justify-between gap-4 text-amber-200">
              <span>{{ ui.hudGeff }}</span>
              <span>
                {{ effectiveG.toFixed(2) }} m/s² ({{ gFactor.toFixed(2) }} g)
              </span>
            </div>
            <div class="flex justify-between gap-4 text-violet-200">
              <span>{{ ui.hudPendulumPeriod }}</span>
              <span>
                {{ effectiveG > 0.05 ? pendulumPeriod.toFixed(2) + " s" : "∞ (" + ui.weightlessShort + ")" }}
              </span>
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
              isPaused
                ? 'btn-warning border-warning'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="isPaused ? ui.resume : ui.pause"
            @click="togglePause"
          >
            <Icon
              :name="isPaused ? 'lucide:play' : 'lucide:pause'"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
            <span class="hidden sm:inline">{{
              isPaused ? ui.resumeShort : ui.pauseShort
            }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border bg-sky-600/90 text-white border-sky-400/50 hover:bg-sky-500"
            :title="ui.restartTitle"
            @click="resetSimulation"
          >
            <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.resetShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/78 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.resetCameraTitle"
            @click="resetCameraView"
          >
            <Icon name="lucide:camera" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/78 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.helpTitle"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:help-circle" class="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar (Notices + Vector Legend) -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <div class="flex flex-col gap-1 max-w-full sm:max-w-md">
          <div
            v-if="assetFallbackNotice"
            class="pointer-events-auto flex items-center gap-1.5 rounded-xl bg-slate-900/85 text-amber-200 backdrop-blur-sm px-2.5 py-1 text-[10px] sm:text-xs border border-amber-400/30 shadow"
          >
            <Icon name="lucide:info" class="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span>{{ assetFallbackNotice }}</span>
          </div>

          <div
            v-if="shaftLimitReached"
            class="pointer-events-auto flex items-center gap-1.5 rounded-xl bg-slate-900/85 text-sky-200 backdrop-blur-sm px-2.5 py-1 text-[10px] sm:text-xs border border-sky-400/30 shadow"
          >
            <Icon name="lucide:alert-circle" class="h-3.5 w-3.5 text-sky-400 shrink-0" />
            <span>{{ ui.shaftLimitNotice }}</span>
          </div>
        </div>

        <!-- Force Vector Legend -->
        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-xs border border-white/10 shadow flex flex-wrap items-center gap-x-3 gap-y-1"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-rose-400"></span>
            <span>{{ ui.legendGravity }}</span>
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
            <span>{{ ui.legendNormal }}</span>
          </span>
          <span
            v-if="referenceFrame === 'elevator'"
            class="flex items-center gap-1"
          >
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-amber-400"></span>
            <span>{{ ui.legendFictitious }}</span>
          </span>
          <span class="flex items-center gap-1 text-slate-300">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-sky-400"></span>
            <span>{{ referenceFrame === 'ground' ? ui.frameGroundShort : ui.frameElevatorShort }}</span>
          </span>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog :open="showHelpModal" class="modal modal-middle z-50">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6 bg-base-100 text-base-content">
          <div class="flex items-center justify-between border-b border-base-300 pb-3 mb-3">
            <h3 class="font-bold text-base sm:text-lg flex items-center gap-2 text-primary">
              <Icon name="lucide:book-open" class="h-5 w-5" />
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

          <div class="overflow-y-auto max-h-[68dvh] pr-2 space-y-4 text-xs sm:text-sm leading-relaxed">
            <p>{{ ui.helpIntro }}</p>

            <div class="rounded-xl bg-base-200 p-3 space-y-2 border border-base-300">
              <h4 class="font-bold text-primary flex items-center gap-1.5">
                <Icon name="lucide:sigma" class="h-4 w-4" />
                {{ ui.helpEqHeading }}
              </h4>
              <div class="overflow-x-auto py-1">
                <MathLatex
                  formula="N = m(g + a), \qquad F_{\text{fictitious}} = -ma, \qquad T = 2\pi\sqrt{\frac{L}{g_{\text{eff}}}}"
                  :display-mode="true"
                />
              </div>
              <ul class="list-disc pl-5 space-y-1 text-xs">
                <li><strong>{{ ui.helpInertialTitle }}:</strong> {{ ui.helpInertialDesc }}</li>
                <li><strong>{{ ui.helpNonInertialTitle }}:</strong> {{ ui.helpNonInertialDesc }}</li>
                <li><strong>{{ ui.helpPendulumTitle }}:</strong> {{ ui.helpPendulumDesc }}</li>
              </ul>
            </div>

            <div class="rounded-xl bg-base-200 p-3 space-y-1.5 border border-base-300">
              <h4 class="font-bold text-secondary flex items-center gap-1.5">
                <Icon name="lucide:gamepad-2" class="h-4 w-4" />
                {{ ui.helpControlsHeading }}
              </h4>
              <ul class="list-disc pl-5 space-y-1 text-xs">
                <li>{{ ui.helpControl1 }}</li>
                <li>{{ ui.helpControl2 }}</li>
                <li>{{ ui.helpControl3 }}</li>
              </ul>
            </div>

            <div class="rounded-xl bg-base-200 p-3 space-y-1.5 border border-base-300 text-xs">
              <h4 class="font-bold text-accent flex items-center gap-1.5">
                <Icon name="lucide:box" class="h-4 w-4" />
                {{ ui.creditsHeading }}
              </h4>
              <p class="text-base-content/80">{{ ui.creditsIntro }}</p>
              <ul class="list-disc pl-5 space-y-0.5 text-base-content/75">
                <li>Traveller — <a href="https://polyfork.dev/asset/traveller-92f20c" target="_blank" rel="noopener" class="link link-primary">polyfork.dev/asset/traveller-92f20c</a></li>
                <li>Cannonball — <a href="https://polyfork.dev/asset/cannonball-f87cdc" target="_blank" rel="noopener" class="link link-primary">polyfork.dev/asset/cannonball-f87cdc</a></li>
                <li>Lab Floor Tile — <a href="https://polyfork.dev/asset/lab-floor-tile-ad0da8" target="_blank" rel="noopener" class="link link-primary">polyfork.dev/asset/lab-floor-tile-ad0da8</a></li>
                <li>Teaching Board — <a href="https://polyfork.dev/asset/teaching-board-7ba611" target="_blank" rel="noopener" class="link link-primary">polyfork.dev/asset/teaching-board-7ba611</a></li>
                <li>Globe Lamp — <a href="https://polyfork.dev/asset/globe-lamp-346cb6" target="_blank" rel="noopener" class="link link-primary">polyfork.dev/asset/globe-lamp-346cb6</a></li>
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
        <form method="dialog" class="modal-backdrop bg-black/50" @click="showHelpModal = false">
          <button type="button">close</button>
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
          :class="activeMobileTab === 'control' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Motion Presets -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/75 flex items-center gap-1">
                <Icon name="lucide:sparkles" class="h-3.5 w-3.5 text-primary" />
                {{ ui.presetsLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0"
                  :class="activePreset === 'const_up' ? 'btn-primary' : 'btn-outline'"
                  @click="applyPreset('const_up')"
                >
                  {{ ui.presetConstUp }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0"
                  :class="activePreset === 'accel_up' ? 'btn-primary' : 'btn-outline'"
                  @click="applyPreset('accel_up')"
                >
                  {{ ui.presetAccelUp }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0"
                  :class="activePreset === 'decel_up' ? 'btn-primary' : 'btn-outline'"
                  @click="applyPreset('decel_up')"
                >
                  {{ ui.presetDecelUp }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0"
                  :class="activePreset === 'free_fall' ? 'btn-error' : 'btn-outline btn-error'"
                  @click="applyPreset('free_fall')"
                >
                  {{ ui.presetFreeFall }}
                </button>
              </div>
            </div>

            <!-- Reference Frame Selector -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/75 flex items-center gap-1">
                <Icon name="lucide:eye" class="h-3.5 w-3.5 text-secondary" />
                {{ ui.frameLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0"
                  :class="referenceFrame === 'ground' ? 'btn-secondary' : 'btn-outline'"
                  @click="setReferenceFrame('ground')"
                >
                  {{ ui.frameGround }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0"
                  :class="referenceFrame === 'elevator' ? 'btn-secondary' : 'btn-outline'"
                  @click="setReferenceFrame('elevator')"
                >
                  {{ ui.frameElevator }}
                </button>
              </div>
            </div>

            <!-- Elevator Acceleration Slider -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.accelLabel }}</span>
                <span class="font-mono font-bold text-primary">
                  {{ elevatorAccel >= 0 ? "+" : "" }}{{ elevatorAccel.toFixed(2) }} m/s²
                </span>
              </div>
              <input
                v-model.number="elevatorAccel"
                type="range"
                :min="-GRAVITY"
                :max="GRAVITY"
                step="0.01"
                class="range range-primary range-sm lg:range-xs w-full"
                @input="activePreset = 'custom'"
              />
              <div class="flex justify-between text-[10px] text-base-content/60 font-mono">
                <span>-g (-9.81)</span>
                <span>0</span>
                <span>+g (+9.81)</span>
              </div>
            </div>

            <!-- Passenger Mass Slider -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.massLabel }}</span>
                <span class="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {{ passengerMass.toFixed(0) }} kg
                </span>
              </div>
              <input
                v-model.number="passengerMass"
                type="range"
                min="20"
                max="120"
                step="1"
                class="range range-success range-sm lg:range-xs w-full"
                @input="syncPassengerMass"
              />
            </div>

            <!-- Pendulum Length Slider -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.pendulumLengthLabel }}</span>
                <span class="font-mono font-bold text-violet-600 dark:text-violet-400">
                  {{ pendulumLength.toFixed(2) }} m
                </span>
              </div>
              <input
                v-model.number="pendulumLength"
                type="range"
                min="0.4"
                max="2.0"
                step="0.05"
                class="range range-secondary range-sm lg:range-xs w-full"
                @input="updatePendulumGeometry"
              />
            </div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                class="btn btn-primary btn-sm lg:btn-xs w-full"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                {{ ui.restart }}
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs w-full"
                :class="isPaused ? 'btn-warning' : 'btn-outline'"
                @click="togglePause"
              >
                <Icon :name="isPaused ? 'lucide:play' : 'lucide:pause'" class="h-3.5 w-3.5" />
                {{ isPaused ? ui.resume : ui.pause }}
              </button>
            </div>
          </div>
        </div>

        <!-- PANEL 2: Analysis Charts -->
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
            <div class="flex items-center gap-2">
              <select
                v-model="selectedChartMode"
                class="select select-bordered select-sm lg:select-xs w-full"
                @change="updateChart"
              >
                <option value="forces">{{ ui.chartOptionForces }}</option>
                <option value="kinematics">{{ ui.chartOptionKinematics }}</option>
              </select>
            </div>

            <div class="relative h-60 sm:h-64 lg:h-52 w-full">
              <canvas ref="chartCanvas"></canvas>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-secondary btn-sm lg:btn-xs w-full"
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
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <div class="grid grid-cols-2 gap-1.5 text-xs">
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/65">{{ ui.dataTime }}</div>
                <div class="font-mono font-bold">{{ simTime.toFixed(2) }} s</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/65">{{ ui.dataPosition }}</div>
                <div class="font-mono font-bold">{{ elevatorPos.toFixed(2) }} m</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/65">{{ ui.dataVelocity }}</div>
                <div class="font-mono font-bold">{{ elevatorVel.toFixed(2) }} m/s</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/65">{{ ui.dataAccel }}</div>
                <div class="font-mono font-bold text-primary">
                  {{ elevatorAccel >= 0 ? "+" : "" }}{{ elevatorAccel.toFixed(2) }} m/s²
                </div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/65">{{ ui.dataApparentWeight }}</div>
                <div class="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {{ apparentWeightN.toFixed(1) }} N
                </div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/65">{{ ui.dataFictitious }}</div>
                <div class="font-mono font-bold text-amber-600 dark:text-amber-400">
                  {{ fictitiousForceN >= 0 ? "+" : "" }}{{ fictitiousForceN.toFixed(1) }} N
                </div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/65">{{ ui.dataSpringScale }}</div>
                <div class="font-mono font-bold text-sky-600 dark:text-sky-400">
                  {{ springScaleN.toFixed(2) }} N
                </div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/65">{{ ui.dataPendulumPeriod }}</div>
                <div class="font-mono font-bold text-violet-600 dark:text-violet-400">
                  {{ effectiveG > 0.05 ? pendulumPeriod.toFixed(2) + " s" : "∞" }}
                </div>
              </div>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full"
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
import * as CANNON from "cannon-es";
import Chart from "chart.js/auto";
import {
  usePolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

type MobilePanelTab = "control" | "chart" | "data";
type ReferenceFrame = "ground" | "elevator";
type PresetId = "const_up" | "accel_up" | "decel_up" | "free_fall" | "custom";
type ChartMode = "forces" | "kinematics";

interface LogEntry {
  t: number;
  y: number;
  v: number;
  a: number;
  mg: number;
  N: number;
  fFict: number;
  gEff: number;
  springN: number;
  thetaDeg: number;
}

const GRAVITY = 9.81;
const SPRING_HANG_MASS = 5.0; // kg hanging on the ceiling spring scale
const SPRING_STIFFNESS = 350; // N/m
const SHAFT_MIN_Y = -24;
const SHAFT_MAX_Y = 60;
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const MAX_LOG_POINTS = 600;

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "電梯視重與非慣性座標系（假想力）| PhySim",
        pageDesc:
          "透過 3D 透明電梯廂內的體重計、彈簧秤與單擺，比較地面慣性座標系與電梯非慣性座標系（假想力 -ma）下的超重與失重現象。",
        loadingEnv: "正在載入 3D 電梯與實驗室模型...",
        hudTitle: "電梯視重與假想力",
        hudWeightState: "視重狀態",
        hudApparentN: "體重計視重 N",
        hudTrueMg: "真實重力 mg",
        hudVelAccel: "速度 v | 加速度 a",
        hudGeff: "等效重力 g_eff",
        hudPendulumPeriod: "單擺週期 T",
        weightlessShort: "完全失重",
        stateOverweight: "超重 (N > mg)",
        stateNormal: "正常視重 (N = mg)",
        stateUnderweight: "失重 (N < mg)",
        stateWeightless: "完全失重 (N = 0)",
        pause: "暫停",
        resume: "繼續",
        pauseShort: "暫停",
        resumeShort: "繼續",
        restart: "重新開始",
        restartTitle: "重置電梯模擬",
        resetShort: "重置",
        resetCameraTitle: "重設攝影機視角",
        helpTitle: "物理原理與操作說明",
        dragResizeTitle: "拖曳調整側邊欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        presetsLabel: "運動情境預設",
        presetConstUp: "等速上升",
        presetAccelUp: "加速啟動",
        presetDecelUp: "減速煞停",
        presetFreeFall: "纜繩斷裂",
        frameLabel: "觀察座標系",
        frameGround: "地面慣性系",
        frameElevator: "電梯非慣性系",
        frameGroundShort: "地面座標系",
        frameElevatorShort: "電梯假想力系",
        accelLabel: "電梯加速度 a (向上為正)",
        massLabel: "乘客質量 m",
        pendulumLengthLabel: "單擺擺長 L",
        chartOptionForces: "視重 N(t)、重力 mg 與假想力 -ma",
        chartOptionKinematics: "電梯速度 v(t) 與加速度 a(t)",
        exportChartCsv: "匯出圖表 CSV",
        exportSimCsv: "匯出完整模擬 CSV",
        dataTime: "模擬時間 t",
        dataPosition: "電梯高度 y",
        dataVelocity: "電梯速度 v",
        dataAccel: "加速度 a",
        dataApparentWeight: "視重 N",
        dataFictitious: "假想力 -ma",
        dataSpringScale: "彈簧秤讀數",
        dataPendulumPeriod: "單擺週期 T",
        legendGravity: "重力 mg",
        legendNormal: "正向力 N",
        legendFictitious: "假想力 -ma",
        shaftLimitNotice: "電梯已達井道緩衝極限並停止；點擊重置可重新出發。",
        fallbackNotice: "部分 3D 模型改以幾何替代顯示，物理運算仍精確執行。",
        helpModalTitle: "電梯視重與非慣性座標系（假想力）",
        helpIntro:
          "當電梯以加速度 a 垂直運動時，站在體重計上的乘客所感受到的支持力（正向力 N）即為「視重」。這個模擬讓你同時比較地面慣性座標系與電梯非慣性座標系的解釋方式，並透過內部彈簧秤與單擺觀察等效重力 g_eff = g + a 的變化。",
        helpEqHeading: "核心物理方程式",
        helpInertialTitle: "地面慣性座標系",
        helpInertialDesc:
          "地面觀察者看到乘客受重力 mg 與正向力 N 作用，合力 N - mg = ma 產生加速度 a，因此 N = m(g + a)。",
        helpNonInertialTitle: "電梯非慣性座標系",
        helpNonInertialDesc:
          "電梯內觀察者看到乘客靜止，必須引入向下的假想力 F_fict = -ma 來達成平衡：N + F_fict - mg = 0。",
        helpPendulumTitle: "等效重力與單擺",
        helpPendulumDesc:
          "電梯內等效重力為 g_eff = g + a。加速上升時 g_eff 變大、單擺擺動變快；自由落體時 g_eff = 0，體重計與彈簧秤歸零且單擺不再擺盪。",
        helpControlsHeading: "操作提示",
        helpControl1: "使用四個預設情境快速切換等速上升、超重、失重與自由落體失重。",
        helpControl2: "切換「地面慣性系」與「電梯非慣性系」，觀察攝影機追蹤與假想力 -ma 箭頭變化。",
        helpControl3: "可拖曳滑鼠或雙指縮放自由旋轉 3D 透明電梯廂，觀察體重計、彈簧秤與單擺細節。",
        creditsHeading: "3D 模型授權聲明 (CC BY 4.0)",
        creditsIntro: "本模擬使用的低面數 3D 模型取自 Polyfork (polyfork.dev)，採用 CC BY 4.0 授權：",
        close: "關閉",
        chartTimeAxis: "時間 t (s)",
        chartForceAxis: "力 (N)",
        chartKinematicsAxis: "速度 (m/s) / 加速度 (m/s²)",
        dsApparentN: "視重 N (N)",
        dsTrueMg: "重力 mg (N)",
        dsFictitious: "假想力 -ma (N)",
        dsVelocity: "速度 v (m/s)",
        dsAccel: "加速度 a (m/s²)",
      }
    : {
        pageTitle: "Elevator Apparent Weight & Non-Inertial Frame | PhySim",
        pageDesc:
          "Compare ground inertial and elevator non-inertial frames (fictitious force -ma) with a live bathroom scale, spring scale, and pendulum inside a 3D glass elevator.",
        loadingEnv: "Loading 3D elevator & lab assets...",
        hudTitle: "Elevator Apparent Weight",
        hudWeightState: "State",
        hudApparentN: "Apparent Weight N",
        hudTrueMg: "True Weight mg",
        hudVelAccel: "Velocity v | Accel a",
        hudGeff: "Effective g_eff",
        hudPendulumPeriod: "Pendulum Period T",
        weightlessShort: "Weightless",
        stateOverweight: "Overweight (N > mg)",
        stateNormal: "Normal Weight (N = mg)",
        stateUnderweight: "Underweight (N < mg)",
        stateWeightless: "Weightless (N = 0)",
        pause: "Pause",
        resume: "Resume",
        pauseShort: "Pause",
        resumeShort: "Resume",
        restart: "Start / Restart",
        restartTitle: "Reset elevator simulation",
        resetShort: "Reset",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Physics Guide & Credits",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        presetsLabel: "Motion Presets",
        presetConstUp: "Const. Up",
        presetAccelUp: "Accel. Up",
        presetDecelUp: "Decel. Stop",
        presetFreeFall: "Free Fall",
        frameLabel: "Reference Frame",
        frameGround: "Ground (Inertial)",
        frameElevator: "Elevator (Non-Inertial)",
        frameGroundShort: "Inertial Frame",
        frameElevatorShort: "Non-Inertial Frame",
        accelLabel: "Elevator Acceleration a (+up)",
        massLabel: "Passenger Mass m",
        pendulumLengthLabel: "Pendulum Length L",
        chartOptionForces: "Apparent Weight N(t), mg & F_fict(t)",
        chartOptionKinematics: "Velocity v(t) & Acceleration a(t)",
        exportChartCsv: "Export Chart CSV",
        exportSimCsv: "Export Full Simulation CSV",
        dataTime: "Time t",
        dataPosition: "Position y",
        dataVelocity: "Velocity v",
        dataAccel: "Acceleration a",
        dataApparentWeight: "Apparent Weight N",
        dataFictitious: "Fictitious Force -ma",
        dataSpringScale: "Spring Scale",
        dataPendulumPeriod: "Pendulum Period T",
        legendGravity: "Gravity mg",
        legendNormal: "Normal Force N",
        legendFictitious: "Fictitious -ma",
        shaftLimitNotice: "Elevator reached shaft buffer limit; click Reset to restart.",
        fallbackNotice: "Some 3D models fell back to primitive meshes; physics remains accurate.",
        helpModalTitle: "Elevator Apparent Weight & Fictitious Force",
        helpIntro:
          "When an elevator accelerates vertically with acceleration a, the normal force N exerted by the scale is the passenger's apparent weight. Compare the ground inertial frame and the elevator's non-inertial frame while watching how effective gravity g_eff = g + a governs the scale, spring balance, and pendulum.",
        helpEqHeading: "Governing Equations",
        helpInertialTitle: "Ground Inertial Frame",
        helpInertialDesc:
          "A ground observer sees gravity mg and normal force N produce net acceleration: N - mg = ma, giving N = m(g + a).",
        helpNonInertialTitle: "Elevator Non-Inertial Frame",
        helpNonInertialDesc:
          "Inside the accelerating cabin, the passenger is stationary, so a downward fictitious force F_fict = -ma balances the forces: N + F_fict - mg = 0.",
        helpPendulumTitle: "Effective Gravity & Pendulum",
        helpPendulumDesc:
          "Effective gravity is g_eff = g + a. Upward acceleration increases g_eff and speeds up the pendulum; in free fall (a = -g), g_eff = 0, scales read zero, and the pendulum stops oscillating.",
        helpControlsHeading: "Controls",
        helpControl1: "Use the four presets to test constant speed, upward acceleration, upward braking, and cable-snap free fall.",
        helpControl2: "Toggle between Ground Inertial and Elevator Non-Inertial frames to inspect camera tracking and the -ma fictitious force vector.",
        helpControl3: "Drag or pinch to orbit around the transparent glass elevator cabin and inspect the scale readouts.",
        creditsHeading: "3D Asset Credits (CC BY 4.0)",
        creditsIntro: "Low-poly 3D assets sourced from Polyfork (polyfork.dev) under CC BY 4.0:",
        close: "Close",
        chartTimeAxis: "Time t (s)",
        chartForceAxis: "Force (N)",
        chartKinematicsAxis: "Velocity (m/s) / Accel (m/s²)",
        dsApparentN: "Apparent Weight N (N)",
        dsTrueMg: "Gravity mg (N)",
        dsFictitious: "Fictitious Force -ma (N)",
        dsVelocity: "Velocity v (m/s)",
        dsAccel: "Acceleration a (m/s²)",
      },
);

useHead(() => ({
  title: ui.value.pageTitle,
  meta: [{ name: "description", content: ui.value.pageDesc }],
}));

// DOM & layout refs
const canvasContainer = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvas = ref<HTMLCanvasElement | null>(null);

const isClient = ref(false);
const isLoadingAssets = ref(true);
const assetFallbackNotice = ref("");
const showHelpModal = ref(false);
const sidebarWidth = ref(350);
const activeMobileTab = ref<MobilePanelTab>("control");

// Physics parameters & reactive state
const elevatorAccel = ref(3.5);
const passengerMass = ref(60);
const pendulumLength = ref(1.0);
const referenceFrame = ref<ReferenceFrame>("elevator");
const activePreset = ref<PresetId>("accel_up");
const selectedChartMode = ref<ChartMode>("forces");

const isPaused = ref(false);
const simTime = ref(0);
const elevatorPos = ref(0);
const elevatorVel = ref(0);
const shaftLimitReached = ref(false);

const trueWeightN = computed(() => passengerMass.value * GRAVITY);
const effectiveG = computed(() => Math.max(0, GRAVITY + elevatorAccel.value));
const apparentWeightN = computed(() => passengerMass.value * effectiveG.value);
const fictitiousForceN = computed(() => -passengerMass.value * elevatorAccel.value);
const gFactor = computed(() => effectiveG.value / GRAVITY);
const springScaleN = computed(() => SPRING_HANG_MASS * effectiveG.value);
const pendulumPeriod = computed(() =>
  effectiveG.value > 0.05
    ? 2 * Math.PI * Math.sqrt(pendulumLength.value / effectiveG.value)
    : Infinity,
);

const weightStateBadge = computed(() => {
  const diff = apparentWeightN.value - trueWeightN.value;
  if (apparentWeightN.value <= 0.5) {
    return {
      label: ui.value.stateWeightless,
      className: "bg-rose-500/25 text-rose-300 border border-rose-400/40",
    };
  }
  if (diff > 5) {
    return {
      label: ui.value.stateOverweight,
      className: "bg-amber-500/25 text-amber-300 border border-amber-400/40",
    };
  }
  if (diff < -5) {
    return {
      label: ui.value.stateUnderweight,
      className: "bg-sky-500/25 text-sky-300 border border-sky-400/40",
    };
  }
  return {
    label: ui.value.stateNormal,
    className: "bg-emerald-500/25 text-emerald-300 border border-emerald-400/40",
  };
});

// Internal simulation variables
let initialElevatorVel = 0;
let pendulumAngle = (25 * Math.PI) / 180;
let pendulumOmega = 0;
let logs: LogEntry[] = [];
let frameCounter = 0;
let animFrameId: number | null = null;
let lastElevatorY = 0;

// Three.js objects
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let elevatorGroup: THREE.Group;
let passengerMeshGroup: THREE.Group;
let pendulumPivotGroup: THREE.Group;
let pendulumRodMesh: THREE.Mesh;
let pendulumBobGroup: THREE.Group;
let springHelixMesh: THREE.Mesh;
let springWeightGroup: THREE.Group;

// Dynamic canvas textures for in-scene readouts
let scaleCanvas: HTMLCanvasElement;
let scaleCtx: CanvasRenderingContext2D;
let scaleTexture: THREE.CanvasTexture;

let springDialCanvas: HTMLCanvasElement;
let springDialCtx: CanvasRenderingContext2D;
let springDialTexture: THREE.CanvasTexture;

// Force arrow groups
let arrowGravity: THREE.Group;
let arrowNormal: THREE.Group;
let arrowFictitious: THREE.Group;

// Polyfork loaded models for disposal
const loadedModels: NormalizedPolyforkModel[] = [];

// Cannon-es physics world
let world: CANNON.World;
let elevatorFloorBody: CANNON.Body;
let passengerBody: CANNON.Body;
let passengerHalfHeight = 0.85;

// Chart.js
let chartInstance: Chart | null = null;

// Resizing state
let isResizing = false;

function clampSidebarWidth(w: number) {
  if (!import.meta.client) return w;
  const maxAllowed = Math.min(
    MAX_SIDEBAR_WIDTH,
    window.innerWidth - MIN_CANVAS_WIDTH,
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

function createHelixGeometry(
  turns: number,
  radius: number,
  height: number,
  tubeRadius = 0.016,
) {
  const pts: THREE.Vector3[] = [];
  const segments = 96;
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const angle = u * turns * Math.PI * 2;
    pts.push(
      new THREE.Vector3(
        Math.cos(angle) * radius,
        -u * height,
        Math.sin(angle) * radius,
      ),
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, segments, tubeRadius, 8, false);
}

function createForceArrow(colorHex: number, labelText: string): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });

  const shaftGeo = new THREE.CylinderGeometry(0.032, 0.032, 1, 12);
  shaftGeo.translate(0, 0.5, 0);
  const shaft = new THREE.Mesh(shaftGeo, mat);
  shaft.name = "shaft";
  group.add(shaft);

  const headGeo = new THREE.ConeGeometry(0.085, 0.22, 14);
  headGeo.translate(0, 0.11, 0);
  const head = new THREE.Mesh(headGeo, mat);
  head.name = "head";
  group.add(head);

  // Label sprite
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 80;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.beginPath();
  ctx.roundRect(8, 8, 240, 64, 16);
  ctx.fill();
  ctx.strokeStyle = "#" + colorHex.toString(16).padStart(6, "0");
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 30px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(labelText, 128, 42);

  const tex = new THREE.CanvasTexture(c);
  const spriteMat = new THREE.SpriteMaterial({ map: tex, depthTest: false });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.scale.set(0.75, 0.24, 1);
  sprite.name = "label";
  group.add(sprite);

  return group;
}

function updateArrowLength(
  arrow: THREE.Group,
  signedForceN: number,
  maxRefForce = 1200,
) {
  const mag = Math.abs(signedForceN);
  if (mag < 1) {
    arrow.visible = false;
    return;
  }
  arrow.visible = true;
  const len = Math.max(0.35, Math.min(2.2, (mag / maxRefForce) * 1.65));
  const dir = signedForceN >= 0 ? 1 : -1;

  const shaft = arrow.getObjectByName("shaft") as THREE.Mesh;
  const head = arrow.getObjectByName("head") as THREE.Mesh;
  const label = arrow.getObjectByName("label") as THREE.Sprite;

  const shaftLen = Math.max(0.15, len - 0.22);
  shaft.scale.set(1, shaftLen, 1);
  shaft.rotation.z = dir > 0 ? 0 : Math.PI;
  head.position.set(0, dir * shaftLen, 0);
  head.rotation.z = dir > 0 ? 0 : Math.PI;
  label.position.set(0.45, dir * (len * 0.55), 0);
}

function redrawScaleDisplay() {
  if (!scaleCtx) return;
  const ctx = scaleCtx;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 20px monospace";
  ctx.textAlign = "center";
  ctx.fillText("SCALE READOUT", 128, 30);

  const nVal = apparentWeightN.value;
  ctx.fillStyle = nVal < 1 ? "#fb7185" : "#34d399";
  ctx.font = "bold 38px monospace";
  ctx.fillText(`${nVal.toFixed(0)} N`, 128, 72);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "bold 22px monospace";
  ctx.fillText(`${(nVal / GRAVITY).toFixed(1)} kg`, 128, 108);

  scaleTexture.needsUpdate = true;
}

function redrawSpringDial() {
  if (!springDialCtx) return;
  const ctx = springDialCtx;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 20px monospace";
  ctx.textAlign = "center";
  ctx.fillText("SPRING (5 kg)", 128, 30);

  ctx.fillStyle = "#fbbf24";
  ctx.font = "bold 38px monospace";
  ctx.fillText(`${springScaleN.value.toFixed(1)} N`, 128, 76);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "18px monospace";
  ctx.fillText(`g_eff = ${effectiveG.value.toFixed(2)}`, 128, 110);

  springDialTexture.needsUpdate = true;
}

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);
  scene.fog = new THREE.FogExp2(0x0b1220, 0.014);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);

  camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 200);
  camera.position.set(5.4, 2.3, 6.8);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 2.8;
  controls.maxDistance = 24;
  controls.target.set(0, 1.5, 0);
  controls.update();

  // Lighting
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
  scene.add(hemi);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.35);
  dirLight.position.set(8, 16, 10);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  dirLight.shadow.camera.near = 1;
  dirLight.shadow.camera.far = 50;
  dirLight.shadow.camera.left = -10;
  dirLight.shadow.camera.right = 10;
  dirLight.shadow.camera.top = 15;
  dirLight.shadow.camera.bottom = -15;
  scene.add(dirLight);

  // Ground lab floor & elevator shaft
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.85,
    metalness: 0.1,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);

  const grid = new THREE.GridHelper(40, 40, 0x334155, 0x1e293b);
  grid.position.y = -0.01;
  scene.add(grid);

  // Elevator shaft structural rails & floor markers
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.7,
    roughness: 0.35,
  });
  const shaftHeight = SHAFT_MAX_Y - SHAFT_MIN_Y + 8;
  const shaftCenterY = (SHAFT_MAX_Y + SHAFT_MIN_Y) / 2;
  const railOffsets: [number, number][] = [
    [-1.85, -1.65],
    [1.85, -1.65],
    [-1.85, 1.65],
    [1.85, 1.65],
  ];
  for (const [rx, rz] of railOffsets) {
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, shaftHeight, 10),
      railMat,
    );
    rail.position.set(rx, shaftCenterY, rz);
    scene.add(rail);
  }

  // Floor rings every 4 meters so motion is unmistakably visible
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });
  for (let fy = SHAFT_MIN_Y; fy <= SHAFT_MAX_Y; fy += 4) {
    const ring = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.06, 0.08),
      ringMat,
    );
    ring.position.set(0, fy, -1.68);
    scene.add(ring);

    // Floor marker label
    const fc = document.createElement("canvas");
    fc.width = 128;
    fc.height = 64;
    const fctx = fc.getContext("2d")!;
    fctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    fctx.fillRect(0, 0, 128, 64);
    fctx.fillStyle = fy === 0 ? "#34d399" : "#7dd3fc";
    fctx.font = "bold 26px monospace";
    fctx.textAlign = "center";
    fctx.textBaseline = "middle";
    fctx.fillText(`${fy >= 0 ? "+" : ""}${fy}m`, 64, 34);
    const ftex = new THREE.CanvasTexture(fc);
    const fSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: ftex }),
    );
    fSprite.scale.set(0.9, 0.45, 1);
    fSprite.position.set(-2.35, fy, -1.65);
    scene.add(fSprite);
  }

  // Build transparent glass elevator cabin
  elevatorGroup = new THREE.Group();
  scene.add(elevatorGroup);

  const cabinFrameMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.65,
    roughness: 0.3,
  });
  const cabinFloor = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.14, 3.0),
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.4,
      roughness: 0.5,
    }),
  );
  cabinFloor.position.y = -0.07;
  cabinFloor.receiveShadow = true;
  elevatorGroup.add(cabinFloor);

  const cabinCeiling = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.12, 3.0),
    cabinFrameMat,
  );
  cabinCeiling.position.y = 3.06;
  elevatorGroup.add(cabinCeiling);

  // Corner posts
  const postPositions: [number, number][] = [
    [-1.65, -1.45],
    [1.65, -1.45],
    [-1.65, 1.45],
    [1.65, 1.45],
  ];
  for (const [px, pz] of postPositions) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 3.0, 0.1),
      cabinFrameMat,
    );
    post.position.set(px, 1.5, pz);
    elevatorGroup.add(post);
  }

  // Transparent glass panels (back & sides)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.16,
    roughness: 0.1,
    metalness: 0.05,
    depthWrite: false,
  });
  const backGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 2.9),
    glassMat,
  );
  backGlass.position.set(0, 1.5, -1.45);
  elevatorGroup.add(backGlass);

  const leftGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 2.9),
    glassMat,
  );
  leftGlass.rotation.y = Math.PI / 2;
  leftGlass.position.set(-1.65, 1.5, 0);
  elevatorGroup.add(leftGlass);

  const rightGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 2.9),
    glassMat,
  );
  rightGlass.rotation.y = -Math.PI / 2;
  rightGlass.position.set(1.65, 1.5, 0);
  elevatorGroup.add(rightGlass);

  // Elevator hoist cable above cabin
  const cable = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 40, 8),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 }),
  );
  cable.position.set(0, 23.1, 0);
  elevatorGroup.add(cable);

  // Bathroom scale platform on cabin floor (center x = -0.35)
  const scaleBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.1, 0.9),
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.3,
      roughness: 0.4,
    }),
  );
  scaleBase.position.set(-0.35, 0.05, 0);
  scaleBase.receiveShadow = true;
  elevatorGroup.add(scaleBase);

  scaleCanvas = document.createElement("canvas");
  scaleCanvas.width = 256;
  scaleCanvas.height = 128;
  scaleCtx = scaleCanvas.getContext("2d")!;
  scaleTexture = new THREE.CanvasTexture(scaleCanvas);
  const scaleScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 0.38),
    new THREE.MeshBasicMaterial({ map: scaleTexture }),
  );
  scaleScreen.position.set(-0.35, 0.22, 0.47);
  scaleScreen.rotation.x = -0.35;
  elevatorGroup.add(scaleScreen);

  // Passenger mesh group (will hold Polyfork traveller.glb)
  passengerMeshGroup = new THREE.Group();
  passengerMeshGroup.position.set(-0.35, 0.1, 0);
  scene.add(passengerMeshGroup);

  // Force arrows anchored at passenger center
  arrowGravity = createForceArrow(0xf43f5e, "mg");
  arrowNormal = createForceArrow(0x34d399, "N");
  arrowFictitious = createForceArrow(0xfbbf24, "-ma");
  passengerMeshGroup.add(arrowGravity);
  passengerMeshGroup.add(arrowNormal);
  passengerMeshGroup.add(arrowFictitious);

  // Hanging Spring Scale (left side of cabin: x = -1.25)
  const springAnchor = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.08, 0.18),
    cabinFrameMat,
  );
  springAnchor.position.set(-1.25, 2.96, 0);
  elevatorGroup.add(springAnchor);

  springHelixMesh = new THREE.Mesh(
    createHelixGeometry(7, 0.075, 0.7),
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.7,
      roughness: 0.25,
    }),
  );
  springHelixMesh.position.set(-1.25, 2.92, 0);
  elevatorGroup.add(springHelixMesh);

  springWeightGroup = new THREE.Group();
  const sWeightMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.13, 0.26, 16),
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.6,
      roughness: 0.35,
    }),
  );
  springWeightGroup.add(sWeightMesh);
  springWeightGroup.position.set(-1.25, 2.1, 0);
  elevatorGroup.add(springWeightGroup);

  springDialCanvas = document.createElement("canvas");
  springDialCanvas.width = 256;
  springDialCanvas.height = 128;
  springDialCtx = springDialCanvas.getContext("2d")!;
  springDialTexture = new THREE.CanvasTexture(springDialCanvas);
  const springSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 0.38),
    new THREE.MeshBasicMaterial({ map: springDialTexture }),
  );
  springSign.position.set(-1.25, 2.55, 0.35);
  elevatorGroup.add(springSign);

  // Simple Pendulum inside cabin (right side: x = +0.95)
  pendulumPivotGroup = new THREE.Group();
  pendulumPivotGroup.position.set(0.95, 2.96, 0);
  elevatorGroup.add(pendulumPivotGroup);

  const pivotHub = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 12),
    cabinFrameMat,
  );
  pendulumPivotGroup.add(pivotHub);

  pendulumRodMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 1, 8),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.6 }),
  );
  pendulumPivotGroup.add(pendulumRodMesh);

  pendulumBobGroup = new THREE.Group();
  pendulumPivotGroup.add(pendulumBobGroup);

  updatePendulumGeometry();
  redrawScaleDisplay();
  redrawSpringDial();
}

async function loadPolyforkAssets() {
  const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();
  isLoadingAssets.value = true;
  const fallbackMessages: string[] = [];

  const results = await Promise.allSettled([
    loadPolyforkModel("/models/polyfork/traveller.glb", {
      targetHeight: 1.68,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/cannonball.glb", {
      targetHeight: 0.24,
      alignBottomToZero: false,
    }),
    loadPolyforkModel("/models/polyfork/lab-floor-tile.glb", {
      targetLength: 2.4,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/teaching-board.glb", {
      targetHeight: 1.9,
      alignBottomToZero: true,
      rotationY: Math.PI / 6,
    }),
    loadPolyforkModel("/models/polyfork/globe-lamp.glb", {
      targetHeight: 2.4,
      alignBottomToZero: true,
    }),
  ]);

  // 1. Traveller passenger
  let traveller: NormalizedPolyforkModel;
  if (results[0].status === "fulfilled") {
    traveller = results[0].value;
  } else {
    traveller = createFallbackModel(0.5, 1.68, 0.35, 0x38bdf8, true);
    fallbackMessages.push("traveller.glb");
  }
  loadedModels.push(traveller);
  passengerHalfHeight = traveller.halfExtents.y;
  passengerMeshGroup.add(traveller.object);

  // Sync physics body box to model halfExtents
  if (passengerBody) {
    passengerBody.shapes.length = 0;
    passengerBody.addShape(
      new CANNON.Box(
        new CANNON.Vec3(
          traveller.halfExtents.x,
          traveller.halfExtents.y,
          traveller.halfExtents.z,
        ),
      ),
    );
    passengerBody.updateMassProperties();
  }

  // 2. Cannonball pendulum bob
  let bob: NormalizedPolyforkModel;
  if (results[1].status === "fulfilled") {
    bob = results[1].value;
  } else {
    bob = createFallbackModel(0.24, 0.24, 0.24, 0xa78bfa, false);
    fallbackMessages.push("cannonball.glb");
  }
  loadedModels.push(bob);
  pendulumBobGroup.add(bob.object);

  // 3. Ground lab props (floor tiles, teaching board, globe lamp)
  if (results[2].status === "fulfilled") {
    const tile = results[2].value;
    loadedModels.push(tile);
    const tilePositions: [number, number][] = [
      [-4.2, -3.2],
      [4.2, -3.2],
      [-4.2, 3.2],
      [4.2, 3.2],
    ];
    for (const [tx, tz] of tilePositions) {
      const clone = tile.object.clone();
      clone.position.set(tx, 0, tz);
      scene.add(clone);
    }
  }

  if (results[3].status === "fulfilled") {
    const board = results[3].value;
    loadedModels.push(board);
    board.object.position.set(-4.5, 0, -1.8);
    scene.add(board.object);
  }

  if (results[4].status === "fulfilled") {
    const lamp = results[4].value;
    loadedModels.push(lamp);
    const l1 = lamp.object.clone();
    l1.position.set(4.5, 0, -2.5);
    scene.add(l1);
    const l2 = lamp.object.clone();
    l2.position.set(4.5, 0, 2.5);
    scene.add(l2);
  }

  if (fallbackMessages.length > 0) {
    assetFallbackNotice.value = ui.value.fallbackNotice;
  }
  isLoadingAssets.value = false;
}

function updatePendulumGeometry() {
  if (!pendulumRodMesh || !pendulumBobGroup) return;
  const L = pendulumLength.value;
  pendulumRodMesh.scale.set(1, L, 1);
  pendulumRodMesh.position.set(0, -L / 2, 0);
  pendulumBobGroup.position.set(0, -L, 0);
}

function initPhysics() {
  world = new CANNON.World();
  world.gravity.set(0, -GRAVITY, 0);
  world.broadphase = new CANNON.SAPBroadphase(world);

  // Kinematic elevator floor
  elevatorFloorBody = new CANNON.Body({
    mass: 0,
    type: CANNON.Body.KINEMATIC,
    position: new CANNON.Vec3(0, 0.05, 0),
  });
  elevatorFloorBody.addShape(new CANNON.Box(new CANNON.Vec3(1.7, 0.05, 1.5)));
  world.addBody(elevatorFloorBody);

  // Dynamic passenger body resting on the scale
  passengerBody = new CANNON.Body({
    mass: passengerMass.value,
    position: new CANNON.Vec3(-0.35, 0.1 + passengerHalfHeight, 0),
    linearDamping: 0.0,
    angularDamping: 1.0,
  });
  passengerBody.fixedRotation = true;
  passengerBody.addShape(new CANNON.Box(new CANNON.Vec3(0.25, passengerHalfHeight, 0.2)));
  world.addBody(passengerBody);
}

function syncPassengerMass() {
  if (!passengerBody) return;
  passengerBody.mass = passengerMass.value;
  passengerBody.updateMassProperties();
  redrawScaleDisplay();
}

function applyPreset(preset: PresetId) {
  activePreset.value = preset;
  if (preset === "const_up") {
    elevatorAccel.value = 0;
    initialElevatorVel = 2.5;
  } else if (preset === "accel_up") {
    elevatorAccel.value = 3.5;
    initialElevatorVel = 0;
  } else if (preset === "decel_up") {
    elevatorAccel.value = -3.5;
    initialElevatorVel = 6.0;
  } else if (preset === "free_fall") {
    elevatorAccel.value = -GRAVITY;
    initialElevatorVel = 0;
  }
  resetSimulation();
}

function setReferenceFrame(frame: ReferenceFrame) {
  referenceFrame.value = frame;
  resetCameraView();
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const baseZ = 6.8;
  const finalZ = Math.min(controls.maxDistance * 0.9, baseZ * aspectScale);

  const targetY = elevatorPos.value + 1.5;
  controls.target.set(0, targetY, 0);
  camera.position.set(5.4 * (finalZ / baseZ), targetY + 0.8, finalZ);
  controls.update();
}

function resetSimulation() {
  simTime.value = 0;
  elevatorPos.value = 0;
  elevatorVel.value = initialElevatorVel;
  lastElevatorY = 0;
  shaftLimitReached.value = false;
  pendulumAngle = (25 * Math.PI) / 180;
  pendulumOmega = 0;
  frameCounter = 0;
  clearLogs();

  if (elevatorFloorBody && passengerBody) {
    elevatorFloorBody.position.set(0, 0.05, 0);
    elevatorFloorBody.velocity.set(0, initialElevatorVel, 0);
    passengerBody.position.set(-0.35, 0.1 + passengerHalfHeight, 0);
    passengerBody.velocity.set(0, initialElevatorVel, 0);
  }
  if (elevatorGroup && passengerMeshGroup) {
    elevatorGroup.position.y = 0;
    passengerMeshGroup.position.y = 0.1;
  }

  resetCameraView();
  logFrame();
  updateChart();
  redrawScaleDisplay();
  redrawSpringDial();
}

function togglePause() {
  isPaused.value = !isPaused.value;
  if (isPaused.value) {
    updateChart();
  }
}

function stepSimulation() {
  const dt = 1 / 60;
  simTime.value += dt;

  // Integrate elevator kinematics
  const a = shaftLimitReached.value ? 0 : elevatorAccel.value;
  if (!shaftLimitReached.value) {
    elevatorVel.value += a * dt;
    elevatorPos.value += elevatorVel.value * dt;

    if (elevatorPos.value >= SHAFT_MAX_Y) {
      elevatorPos.value = SHAFT_MAX_Y;
      elevatorVel.value = 0;
      shaftLimitReached.value = true;
    } else if (elevatorPos.value <= SHAFT_MIN_Y) {
      elevatorPos.value = SHAFT_MIN_Y;
      elevatorVel.value = 0;
      shaftLimitReached.value = true;
    }
  }

  // Update Cannon-es kinematic floor & step physics world
  elevatorFloorBody.position.set(0, elevatorPos.value + 0.05, 0);
  elevatorFloorBody.velocity.set(0, elevatorVel.value, 0);
  world.step(dt);

  // Keep passenger aligned on the scale without lateral drift
  passengerBody.position.x = -0.35;
  passengerBody.position.z = 0;
  passengerBody.velocity.x = 0;
  passengerBody.velocity.z = 0;
  const minCenterY = elevatorPos.value + 0.1 + passengerHalfHeight;
  if (passengerBody.position.y < minCenterY) {
    passengerBody.position.y = minCenterY;
    passengerBody.velocity.y = elevatorVel.value;
  }

  // Simple pendulum ODE inside elevator: theta'' = -((g + a) / L) * sin(theta)
  const gEff = shaftLimitReached.value ? GRAVITY : effectiveG.value;
  const alpha = -(gEff / pendulumLength.value) * Math.sin(pendulumAngle);
  pendulumOmega += alpha * dt;
  pendulumAngle += pendulumOmega * dt;

  // Sync Three.js visuals
  elevatorGroup.position.y = elevatorPos.value;
  passengerMeshGroup.position.y =
    passengerBody.position.y - passengerHalfHeight;
  pendulumPivotGroup.rotation.z = pendulumAngle;

  // Spring scale visual extension
  const springExtension = (SPRING_HANG_MASS * gEff) / SPRING_STIFFNESS;
  const springLen = 0.55 + Math.min(0.65, springExtension);
  springHelixMesh.scale.set(1, springLen / 0.7, 1);
  springWeightGroup.position.y = 2.92 - springLen - 0.12;

  // Camera tracking in elevator non-inertial frame vs ground inertial frame
  const deltaY = elevatorPos.value - lastElevatorY;
  lastElevatorY = elevatorPos.value;
  if (referenceFrame.value === "elevator" && deltaY !== 0) {
    camera.position.y += deltaY;
    controls.target.y += deltaY;
  }

  // Update 3D force arrows
  const mg = -trueWeightN.value;
  const nForce = shaftLimitReached.value ? trueWeightN.value : apparentWeightN.value;
  const fFict = shaftLimitReached.value ? 0 : fictitiousForceN.value;

  arrowGravity.position.set(-0.32, 0.9, 0.18);
  arrowNormal.position.set(0.32, 0.9, 0.18);
  arrowFictitious.position.set(0.0, 0.9, -0.25);

  updateArrowLength(arrowGravity, mg);
  updateArrowLength(arrowNormal, nForce);
  if (referenceFrame.value === "elevator") {
    updateArrowLength(arrowFictitious, fFict);
  } else {
    arrowFictitious.visible = false;
  }

  // Refresh in-scene scale & spring dial readouts periodically
  if (frameCounter % 4 === 0) {
    redrawScaleDisplay();
    redrawSpringDial();
  }

  logFrame();
  if (frameCounter % 4 === 0) {
    updateChart();
  }
}

function logFrame() {
  logs.push({
    t: Number(simTime.value.toFixed(3)),
    y: Number(elevatorPos.value.toFixed(3)),
    v: Number(elevatorVel.value.toFixed(3)),
    a: Number((shaftLimitReached.value ? 0 : elevatorAccel.value).toFixed(3)),
    mg: Number(trueWeightN.value.toFixed(2)),
    N: Number(
      (shaftLimitReached.value ? trueWeightN.value : apparentWeightN.value).toFixed(2),
    ),
    fFict: Number(
      (shaftLimitReached.value ? 0 : fictitiousForceN.value).toFixed(2),
    ),
    gEff: Number((shaftLimitReached.value ? GRAVITY : effectiveG.value).toFixed(3)),
    springN: Number(
      (shaftLimitReached.value ? SPRING_HANG_MASS * GRAVITY : springScaleN.value).toFixed(2),
    ),
    thetaDeg: Number(((pendulumAngle * 180) / Math.PI).toFixed(2)),
  });
  if (logs.length > MAX_LOG_POINTS) {
    logs.shift();
  }
}

function clearLogs() {
  logs = [];
}

function initChart() {
  if (!chartCanvas.value) return;
  chartInstance = new Chart(chartCanvas.value, {
    type: "line",
    data: {
      labels: [],
      datasets: [],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          labels: { boxWidth: 10, font: { size: 10 } },
        },
      },
      scales: {
        x: {
          title: { display: true, text: ui.value.chartTimeAxis, font: { size: 10 } },
          ticks: { maxTicksLimit: 6, font: { size: 9 } },
        },
        y: {
          title: { display: true, text: ui.value.chartForceAxis, font: { size: 10 } },
          ticks: { font: { size: 9 } },
        },
      },
    },
  });
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;
  const labels = logs.map((d) => d.t.toFixed(1));
  chartInstance.data.labels = labels;

  if (selectedChartMode.value === "forces") {
    chartInstance.data.datasets = [
      {
        label: ui.value.dsApparentN,
        data: logs.map((d) => d.N),
        borderColor: "#10b981",
        backgroundColor: "rgba(16, 185, 129, 0.15)",
        borderWidth: 2,
        pointRadius: 0,
      },
      {
        label: ui.value.dsTrueMg,
        data: logs.map((d) => d.mg),
        borderColor: "#f43f5e",
        borderDash: [5, 4],
        borderWidth: 1.5,
        pointRadius: 0,
      },
      {
        label: ui.value.dsFictitious,
        data: logs.map((d) => d.fFict),
        borderColor: "#f59e0b",
        borderWidth: 1.8,
        pointRadius: 0,
      },
    ];
    if (chartInstance.options.scales?.y && "title" in chartInstance.options.scales.y) {
      (chartInstance.options.scales.y as { title: { text: string } }).title.text =
        ui.value.chartForceAxis;
    }
  } else {
    chartInstance.data.datasets = [
      {
        label: ui.value.dsVelocity,
        data: logs.map((d) => d.v),
        borderColor: "#38bdf8",
        borderWidth: 2,
        pointRadius: 0,
      },
      {
        label: ui.value.dsAccel,
        data: logs.map((d) => d.a),
        borderColor: "#a855f7",
        borderDash: [4, 4],
        borderWidth: 1.8,
        pointRadius: 0,
      },
    ];
    if (chartInstance.options.scales?.y && "title" in chartInstance.options.scales.y) {
      (chartInstance.options.scales.y as { title: { text: string } }).title.text =
        ui.value.chartKinematicsAxis;
    }
  }

  if (chartInstance.options.scales?.x && "title" in chartInstance.options.scales.x) {
    (chartInstance.options.scales.x as { title: { text: string } }).title.text =
      ui.value.chartTimeAxis;
  }

  chartInstance.update("none");
}

function downloadCSV(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function exportChartToCSV() {
  if (selectedChartMode.value === "forces") {
    const header = "time_s,apparent_weight_N,true_weight_mg_N,fictitious_force_N\n";
    const rows = logs.map((d) => `${d.t},${d.N},${d.mg},${d.fFict}`).join("\n");
    downloadCSV("elevator_forces_chart.csv", header + rows);
  } else {
    const header = "time_s,velocity_m_s,acceleration_m_s2\n";
    const rows = logs.map((d) => `${d.t},${d.v},${d.a}`).join("\n");
    downloadCSV("elevator_kinematics_chart.csv", header + rows);
  }
}

function exportLogsToCSV() {
  const header =
    "time_s,position_m,velocity_m_s,accel_m_s2,true_weight_N,apparent_weight_N,fictitious_force_N,g_eff_m_s2,spring_scale_N,pendulum_angle_deg\n";
  const rows = logs
    .map(
      (d) =>
        `${d.t},${d.y},${d.v},${d.a},${d.mg},${d.N},${d.fFict},${d.gEff},${d.springN},${d.thetaDeg}`,
    )
    .join("\n");
  downloadCSV("elevator_simulation_full_data.csv", header + rows);
}

function animate() {
  animFrameId = requestAnimationFrame(animate);
  if (!isPaused.value) {
    frameCounter++;
    stepSimulation();
  }
  controls?.update();
  renderer?.render(scene, camera);
}

const handleWindowResize = () => {
  if (window.innerWidth >= DESKTOP_BREAKPOINT) {
    sidebarWidth.value = clampSidebarWidth(sidebarWidth.value);
  }
  if (!canvasContainer.value || !renderer || !camera) return;
  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  if (chartInstance && activeMobileTab.value === "chart") {
    chartInstance.resize();
  }
};

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

watch(locale, () => {
  updateChart();
});

watch([elevatorAccel, passengerMass], () => {
  if (isPaused.value) {
    redrawScaleDisplay();
    redrawSpringDial();
  }
});

onMounted(async () => {
  isClient.value = true;
  await nextTick();
  initThree();
  initPhysics();
  initChart();
  await loadPolyforkAssets();
  resetSimulation();
  window.addEventListener("resize", handleWindowResize);
  handleWindowResize();
  animate();
});

onBeforeUnmount(() => {
  if (animFrameId !== null) cancelAnimationFrame(animFrameId);
  window.removeEventListener("resize", handleWindowResize);
  stopResize();

  for (const model of loadedModels) {
    model.dispose();
  }
  loadedModels.length = 0;

  scaleTexture?.dispose();
  springDialTexture?.dispose();
  controls?.dispose();
  renderer?.dispose();
  chartInstance?.destroy();
});
</script>

<style scoped>
/* Custom scrollbar polish for desktop sidebar */
::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-thumb {
  background: rgba(100, 116, 139, 0.35);
  border-radius: 9999px;
}
</style>
