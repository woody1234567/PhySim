<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Ladder Static Equilibrium Canvas -->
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
        <span class="loading loading-spinner loading-md text-amber-400 mr-2"></span>
        <span class="text-xs sm:text-sm">{{ ui.loadingEnv }}</span>
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact Physics HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[260px]"
        >
          <div
            class="font-bold text-amber-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon
              name="lucide:scale"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4 items-center">
            <span class="text-slate-300">{{ ui.hudState }}</span>
            <span
              class="font-bold px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] whitespace-nowrap"
              :class="stabilityBadge.className"
            >
              {{ stabilityBadge.label }}
            </span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">f<sub>s1</sub> / f<sub>max</sub></span>
            <span
              class="font-bold"
              :class="isUnstable ? 'text-rose-300' : isNearCritical ? 'text-amber-300' : 'text-emerald-300'"
            >
              {{ eq.fs1.toFixed(1) }} / {{ eq.fs1Max.toFixed(1) }} N
            </span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">θ / θ<sub>crit</sub></span>
            <span class="font-bold text-sky-300">
              {{ currentAngleDeg.toFixed(1) }}° / {{ criticalAngleDeg.toFixed(1) }}°
            </span>
          </div>

          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-emerald-200">
              <span>N<sub>1</sub> ({{ ui.floor }})</span>
              <span>{{ eq.N1.toFixed(1) }} N</span>
            </div>
            <div class="flex justify-between gap-4 text-sky-200">
              <span>N<sub>2</sub> ({{ ui.wall }})</span>
              <span>{{ eq.N2.toFixed(1) }} N</span>
            </div>
            <div class="flex justify-between gap-4 text-amber-200">
              <span>{{ ui.hudCritClimb }}</span>
              <span>
                {{
                  criticalClimbDisplay
                }}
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
              isSlipping
                ? 'btn-error border-error'
                : 'bg-rose-600/85 text-white border-rose-400/50 hover:bg-rose-500'
            "
            :title="ui.simulateSlip"
            @click="triggerSlipSimulation"
          >
            <Icon name="lucide:zap" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.simulateSlipShort }}</span>
          </button>

          <button
            v-if="isSlipping"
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
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800"
            :title="ui.resetViewTitle"
            @click="resetCameraView"
          >
            <Icon name="lucide:focus" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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
            class="btn btn-xs sm:btn-sm btn-circle shadow backdrop-blur bg-slate-900/78 text-slate-100 border border-white/15 hover:bg-slate-800"
            :title="ui.helpBtn"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:help-circle" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <div
          v-if="assetFallbackNotice"
          class="pointer-events-auto rounded-lg bg-amber-950/85 border border-amber-500/40 text-amber-200 px-2.5 py-1 text-[10px] sm:text-xs backdrop-blur-sm"
        >
          {{ ui.fallbackNotice }}
        </div>

        <div
          v-if="hasFallen"
          class="sm:mx-auto rounded-lg bg-rose-950/90 border border-rose-400/50 text-rose-100 px-3 py-1 text-[11px] sm:text-xs font-semibold backdrop-blur-sm flex items-center gap-1.5 shadow-lg"
        >
          <Icon name="lucide:alert-triangle" class="h-3.5 w-3.5 text-rose-300" />
          <span>{{ ui.fallenBanner }}</span>
        </div>

        <!-- Force Legend -->
        <div
          class="self-start sm:self-end sm:ml-auto rounded-lg bg-slate-900/75 border border-white/10 px-2.5 py-1.5 backdrop-blur-sm text-[9px] sm:text-[10px] text-slate-200 flex flex-wrap gap-x-2.5 gap-y-1 font-mono"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-0.5 bg-rose-400"></span>Mg
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-0.5 bg-orange-400"></span>mg
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-0.5 bg-emerald-400"></span>N₁
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-0.5 bg-cyan-400"></span>fₛ₁
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-0.5 bg-sky-400"></span>N₂
          </span>
          <span v-if="mu2 > 0" class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-0.5 bg-violet-400"></span>fₛ₂
          </span>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog :class="['modal', showHelpModal ? 'modal-open' : '']">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6">
          <div class="flex items-center justify-between gap-2 pb-3 border-b border-base-300">
            <h3 class="font-bold text-base sm:text-lg flex items-center gap-2">
              <Icon name="lucide:scale" class="h-5 w-5 text-amber-500" />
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

          <div class="overflow-y-auto max-h-[68dvh] pr-2 space-y-4 pt-3 text-xs sm:text-sm leading-relaxed">
            <p>{{ ui.helpIntro }}</p>

            <div class="rounded-lg bg-base-200 p-3 space-y-2 overflow-x-auto">
              <p class="font-semibold text-xs uppercase tracking-wider text-base-content/70">
                {{ ui.helpEquations }}
              </p>
              <MathLatex
                expression="\sum F_x = 0 \implies f_{s1} = N_2, \qquad \sum F_y = 0 \implies N_1 + f_{s2} = (M+m)g"
                :display-mode="true"
              />
              <MathLatex
                expression="\sum \tau_O = 0 \implies N_2 L\sin\theta + f_{s2} L\cos\theta = \left(\frac{M}{2} + m\frac{x}{L}\right) g L\cos\theta"
                :display-mode="true"
              />
              <MathLatex
                expression="\theta_{\text{crit}} = \arctan\!\left(\frac{\left(\frac{M}{2}+m\frac{x}{L}\right)(1+\mu_1\mu_2)}{\mu_1(M+m)} - \mu_2\right)"
                :display-mode="true"
              />
            </div>

            <div class="space-y-1.5">
              <p class="font-semibold">{{ ui.helpControlsTitle }}</p>
              <ul class="list-disc pl-5 space-y-1 text-base-content/85">
                <li v-for="(item, idx) in ui.helpControls" :key="idx">{{ item }}</li>
              </ul>
            </div>

            <div class="pt-2 border-t border-base-300 text-[11px] text-base-content/70 space-y-1">
              <p class="font-semibold text-base-content/90">{{ ui.creditsTitle }}</p>
              <p>
                {{ ui.creditsDesc }}
                <a
                  href="https://polyfork.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link link-primary"
                >Polyfork</a>
                (CC BY 4.0): <code>lab-floor-tile.glb</code>, <code>timber-crate.glb</code>,
                <code>traffic-cone.glb</code>, <code>teaching-board.glb</code>,
                <code>globe-lamp.glb</code>.
              </p>
            </div>
          </div>

          <div class="modal-action mt-3 pt-2 border-t border-base-300">
            <button
              type="button"
              class="btn btn-sm btn-primary"
              @click="showHelpModal = false"
            >
              {{ ui.close }}
            </button>
          </div>
        </div>
        <div class="modal-backdrop bg-black/50" @click="showHelpModal = false"></div>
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
          <Icon name="lucide:scale" class="h-4 w-4 text-amber-500 shrink-0" />
          <span class="font-bold text-sm truncate">{{ ui.sidebarTitle }}</span>
        </div>
        <span class="badge badge-sm badge-outline font-mono">{{ ui.chapterTag }}</span>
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
          <div class="collapse-content space-y-3 pt-3 lg:pt-1 text-xs">
            <!-- Quick Scenario Presets -->
            <div class="space-y-1">
              <div class="text-[11px] font-semibold text-base-content/70">{{ ui.presetsLabel }}</div>
              <div class="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="activePreset === 'safe' ? 'btn-primary' : 'btn-outline'"
                  @click="applyPreset('safe')"
                >
                  {{ ui.presetSafe }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="activePreset === 'critical' ? 'btn-warning' : 'btn-outline'"
                  @click="applyPreset('critical')"
                >
                  {{ ui.presetCritical }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="activePreset === 'rough' ? 'btn-secondary' : 'btn-outline'"
                  @click="applyPreset('rough')"
                >
                  {{ ui.presetRough }}
                </button>
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                class="btn btn-sm lg:btn-xs btn-error"
                @click="triggerSlipSimulation"
              >
                <Icon name="lucide:zap" class="h-3.5 w-3.5" />
                {{ ui.simulateSlip }}
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs btn-primary"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                {{ ui.restartBtn }}
              </button>
            </div>

            <!-- Ladder Angle θ -->
            <div class="space-y-1">
              <div class="flex justify-between font-medium">
                <span>{{ ui.paramAngle }}</span>
                <span class="font-mono text-primary">{{ angleDeg.toFixed(1) }}°</span>
              </div>
              <input
                v-model.number="angleDeg"
                type="range"
                min="20"
                max="80"
                step="0.5"
                class="range range-primary range-sm lg:range-xs w-full"
                @input="onParamAdjust"
              />
            </div>

            <!-- Climber Position x/L -->
            <div class="space-y-1">
              <div class="flex justify-between font-medium">
                <span>{{ ui.paramClimb }}</span>
                <span class="font-mono text-amber-500">
                  {{ (climbRatio * 100).toFixed(0) }}% ({{ (climbRatio * ladderLength).toFixed(2) }} m)
                </span>
              </div>
              <input
                v-model.number="climbRatio"
                type="range"
                min="0"
                max="1"
                step="0.01"
                class="range range-warning range-sm lg:range-xs w-full"
                @input="onParamAdjust"
              />
            </div>

            <!-- Floor Static Friction μ₁ -->
            <div class="space-y-1">
              <div class="flex justify-between font-medium">
                <span>{{ ui.paramMu1 }}</span>
                <span class="font-mono text-cyan-500">{{ mu1.toFixed(2) }}</span>
              </div>
              <input
                v-model.number="mu1"
                type="range"
                min="0.05"
                max="1"
                step="0.01"
                class="range range-info range-sm lg:range-xs w-full"
                @input="onParamAdjust"
              />
            </div>

            <!-- Wall Static Friction μ₂ -->
            <div class="space-y-1">
              <div class="flex justify-between font-medium">
                <span>{{ ui.paramMu2 }}</span>
                <span class="font-mono text-violet-500">
                  {{ mu2.toFixed(2) }}{{ mu2 === 0 ? ` (${ui.smooth})` : "" }}
                </span>
              </div>
              <input
                v-model.number="mu2"
                type="range"
                min="0"
                max="0.8"
                step="0.01"
                class="range range-secondary range-sm lg:range-xs w-full"
                @input="onParamAdjust"
              />
            </div>

            <!-- Ladder Mass M & Climber Mass m -->
            <div class="grid grid-cols-2 gap-2">
              <div class="space-y-1">
                <div class="flex justify-between text-[11px]">
                  <span>M ({{ ui.ladder }})</span>
                  <span class="font-mono">{{ ladderMass.toFixed(0) }} kg</span>
                </div>
                <input
                  v-model.number="ladderMass"
                  type="range"
                  min="5"
                  max="60"
                  step="1"
                  class="range range-sm lg:range-xs w-full"
                  @input="onParamAdjust"
                />
              </div>
              <div class="space-y-1">
                <div class="flex justify-between text-[11px]">
                  <span>m ({{ ui.climber }})</span>
                  <span class="font-mono">{{ climberMass.toFixed(0) }} kg</span>
                </div>
                <input
                  v-model.number="climberMass"
                  type="range"
                  min="20"
                  max="120"
                  step="1"
                  class="range range-sm lg:range-xs w-full"
                  @input="onParamAdjust"
                />
              </div>
            </div>

            <!-- Visual Toggles -->
            <div class="flex flex-col gap-1.5 pt-1 border-t border-base-300">
              <label class="label cursor-pointer py-0.5 justify-between">
                <span class="label-text text-xs">{{ ui.toggleVectors }}</span>
                <input
                  v-model="showForceVectors"
                  type="checkbox"
                  class="toggle toggle-primary toggle-xs"
                />
              </label>
              <label class="label cursor-pointer py-0.5 justify-between">
                <span class="label-text text-xs">{{ ui.toggleMomentArms }}</span>
                <input
                  v-model="showMomentArms"
                  type="checkbox"
                  class="toggle toggle-warning toggle-xs"
                />
              </label>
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
          <div class="collapse-content space-y-2 pt-3 lg:pt-1">
            <select
              v-model="selectedChart"
              class="select select-bordered select-sm lg:select-xs w-full"
            >
              <option value="friction_vs_pos">{{ ui.chartFrictionVsPos }}</option>
              <option value="angle_stability">{{ ui.chartAngleStability }}</option>
              <option value="slip_time">{{ ui.chartSlipTime }}</option>
            </select>

            <div class="h-60 sm:h-64 lg:h-52 w-full relative">
              <canvas ref="chartCanvasRef"></canvas>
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
          :class="activeMobileTab === 'data' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.dataPanel }}
          </div>
          <div class="collapse-content space-y-2 pt-3 lg:pt-1 text-xs">
            <div class="grid grid-cols-2 gap-1.5 font-mono">
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataTime }}</div>
                <div class="font-bold">{{ simTime.toFixed(2) }} s</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataAngle }}</div>
                <div class="font-bold text-primary">{{ currentAngleDeg.toFixed(1) }}°</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/60 font-sans">N₁ ({{ ui.floor }})</div>
                <div class="font-bold text-emerald-600 dark:text-emerald-400">{{ eq.N1.toFixed(1) }} N</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/60 font-sans">N₂ ({{ ui.wall }})</div>
                <div class="font-bold text-sky-600 dark:text-sky-400">{{ eq.N2.toFixed(1) }} N</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/60 font-sans">f<sub>s1</sub> / f<sub>max</sub></div>
                <div class="font-bold" :class="isUnstable ? 'text-rose-500' : 'text-cyan-600 dark:text-cyan-400'">
                  {{ eq.fs1.toFixed(1) }} / {{ eq.fs1Max.toFixed(1) }}
                </div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/60 font-sans">f<sub>s2</sub> ({{ ui.wall }})</div>
                <div class="font-bold text-violet-600 dark:text-violet-400">{{ eq.fs2.toFixed(1) }} N</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/60 font-sans">τ<sub>CW</sub> ({{ ui.dataWeightTorque }})</div>
                <div class="font-bold text-amber-600 dark:text-amber-400">{{ eq.weightTorque.toFixed(1) }} N·m</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataMargin }}</div>
                <div class="font-bold" :class="eq.safetyMargin >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'">
                  {{ eq.safetyMargin >= 0 ? "+" : "" }}{{ eq.safetyMargin.toFixed(1) }}%
                </div>
              </div>
            </div>

            <div class="text-[11px] text-base-content/65 font-mono flex justify-between px-0.5">
              <span>{{ ui.loggedFrames }}</span>
              <span>{{ simLogs.length }}</span>
            </div>

            <button
              type="button"
              class="btn btn-sm lg:btn-xs btn-outline btn-accent w-full"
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
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as CANNON from "cannon-es";
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  Title,
  Tooltip,
  Legend,
  Filler,
  type ChartConfiguration,
} from "chart.js";
import {
  usePolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  Title,
  Tooltip,
  Legend,
  Filler,
);

type MobilePanelTab = "control" | "chart" | "data";
type ChartMode = "friction_vs_pos" | "angle_stability" | "slip_time";
type PresetId = "safe" | "critical" | "rough" | "custom";

interface LadderEquilibrium {
  N1: number;
  N2: number;
  fs1: number;
  fs1Max: number;
  fs2: number;
  weightTorque: number;
  safetyMargin: number;
  thetaCritDeg: number;
  rCrit: number;
  unstable: boolean;
}

interface SimLogEntry {
  time: number;
  angleDeg: number;
  omegaRadS: number;
  climbRatio: number;
  mu1: number;
  mu2: number;
  N1: number;
  N2: number;
  fs1: number;
  fs1Max: number;
  fs2: number;
  thetaCritDeg: number;
  status: string;
}

const GRAVITY = 9.81;
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const FIXED_DT = 1 / 60;
const LADDER_WIDTH = 0.62;
const LADDER_DEPTH = 0.11;
const MIN_SLIP_ANGLE_RAD = 0.045;

// i18n
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        sidebarTitle: "靜力平衡：梯子靠牆",
        chapterTag: "力學 08",
        loadingEnv: "載入 3D 實驗室場景與模型中…",
        hudTitle: "梯子靜力平衡即時分析",
        hudState: "平衡狀態",
        hudCritClimb: "臨界攀爬高度 x/L",
        floor: "地面",
        wall: "牆面",
        smooth: "光滑",
        ladder: "梯",
        climber: "人",
        stateStable: "穩定平衡",
        stateCritical: "臨界將滑",
        stateUnstable: "失穩滑倒",
        stateSlipping: "滑落中",
        stateFallen: "已倒地",
        simulateSlip: "模擬滑倒",
        simulateSlipShort: "模擬滑倒",
        pause: "暫停",
        resume: "繼續",
        pauseShort: "暫停",
        resumeShort: "繼續",
        resetViewTitle: "重設視角",
        restartTitle: "重置靜力狀態",
        resetShort: "重置",
        restartBtn: "重置模擬",
        helpBtn: "物理說明",
        fallbackNotice: "部分 3D 裝飾模型未載入，已使用簡化幾何體維持模擬正常運作。",
        fallenBanner: "梯子摩擦力不足，已沿牆滑落倒地！可點擊「重置模擬」調整角度或摩擦係數。",
        dragResizeTitle: "拖曳調整側欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        presetsLabel: "情境預設",
        presetSafe: "安全穩定",
        presetCritical: "臨界邊緣",
        presetRough: "粗糙牆面",
        paramAngle: "梯子傾角 θ",
        paramClimb: "攀爬位置 x/L",
        paramMu1: "地面靜摩擦係數 μ₁",
        paramMu2: "牆面靜摩擦係數 μ₂",
        toggleVectors: "顯示作用力向量",
        toggleMomentArms: "顯示支點力臂虛線",
        chartFrictionVsPos: "靜摩擦力需求 fₛ₁ vs 上限 μ₁N₁",
        chartAngleStability: "臨界最小傾角 θcrit vs 攀爬位置",
        chartSlipTime: "滑倒動態：傾角 θ(t) 與角速度",
        exportChartCsv: "匯出圖表 CSV",
        exportLogsCsv: "匯出完整數據 CSV",
        dataTime: "模擬時間",
        dataAngle: "目前傾角 θ",
        dataWeightTorque: "重力力矩",
        dataMargin: "摩擦餘裕",
        loggedFrames: "已記錄影格",
        helpTitle: "靜力平衡：梯子靠牆與摩擦臨界傾角",
        helpIntro:
          "梯子斜靠牆面時，必須同時滿足水平力平衡、垂直力平衡與力矩平衡。選取梯腳接觸點 O 為力矩支點，可消去未知的地面正向力 N₁ 與靜摩擦力 fₛ₁，直接求得牆面正向力 N₂。",
        helpEquations: "核心物理方程式",
        helpControlsTitle: "操作說明",
        helpControls: [
          "拖曳「梯子傾角 θ」與「攀爬位置 x/L」觀察力臂與摩擦力上限變化，梯子上的紅色環帶代表臨界高度。",
          "調整地面 μ₁ 與牆面 μ₂（預設牆面光滑 μ₂ = 0），比較粗糙牆面提供的額外向上摩擦力如何大幅降低傾倒風險。",
          "當需求摩擦力超過上限 fₛ₁ > μ₁N₁，或點擊「模擬滑倒」時，系統會即時演算梯子沿牆滑落倒地的剛體運動。",
          "在 3D 畫面上拖曳可旋轉視角、滾輪可縮放。",
        ],
        creditsTitle: "3D 模型來源（CC BY 4.0）",
        creditsDesc: "本場景使用的低多邊形 3D 模型來自",
        close: "關閉",
        xPosLabel: "人員攀爬位置比例 x / L",
        yForceLabel: "摩擦力 (N)",
        yAngleLabel: "角度 (°)",
        xTimeLabel: "時間 t (s)",
        yOmegaLabel: "角速度 |ω| (rad/s)",
        dsFsReq: "需求 fₛ₁ (N)",
        dsFsMax: "最大靜摩擦 μ₁N₁ (N)",
        dsCurrentPos: "目前位置",
        dsThetaCrit: "臨界最小傾角 θcrit (°)",
        dsCurrentState: "目前狀態 (x/L, θ)",
        dsSlipTheta: "梯子傾角 θ (°)",
        dsSlipOmega: "角速度 |ω| (rad/s)",
      }
    : {
        sidebarTitle: "Static Equilibrium Ladder",
        chapterTag: "Mech 08",
        loadingEnv: "Loading 3D lab scene & assets…",
        hudTitle: "Ladder Equilibrium Analysis",
        hudState: "State",
        hudCritClimb: "Critical Climb x/L",
        floor: "Floor",
        wall: "Wall",
        smooth: "Smooth",
        ladder: "Ladder",
        climber: "Person",
        stateStable: "Stable",
        stateCritical: "Near Slip",
        stateUnstable: "Unstable",
        stateSlipping: "Slipping",
        stateFallen: "Fallen",
        simulateSlip: "Simulate Slip",
        simulateSlipShort: "Slip",
        pause: "Pause",
        resume: "Resume",
        pauseShort: "Pause",
        resumeShort: "Resume",
        resetViewTitle: "Reset Camera",
        restartTitle: "Reset Equilibrium",
        resetShort: "Reset",
        restartBtn: "Reset Sim",
        helpBtn: "Physics Help",
        fallbackNotice: "Some 3D decorative assets fell back to simplified geometry.",
        fallenBanner: "Insufficient friction — ladder slipped and fell! Reset to adjust angle or μ.",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        presetsLabel: "Presets",
        presetSafe: "Safe",
        presetCritical: "Critical",
        presetRough: "Rough Wall",
        paramAngle: "Ladder Angle θ",
        paramClimb: "Climb Position x/L",
        paramMu1: "Floor Friction μ₁",
        paramMu2: "Wall Friction μ₂",
        toggleVectors: "Show Force Vectors",
        toggleMomentArms: "Show Moment Arms",
        chartFrictionVsPos: "Required fₛ₁ vs Limit μ₁N₁",
        chartAngleStability: "Critical Angle θcrit vs Climb x/L",
        chartSlipTime: "Slip Dynamics: θ(t) & Angular Speed",
        exportChartCsv: "Export Chart CSV",
        exportLogsCsv: "Export Simulation CSV",
        dataTime: "Sim Time",
        dataAngle: "Current θ",
        dataWeightTorque: "Weight Torque",
        dataMargin: "Friction Margin",
        loggedFrames: "Logged Frames",
        helpTitle: "Static Equilibrium: Leaning Ladder & Critical Friction",
        helpIntro:
          "For a leaning ladder to remain at rest, net horizontal force, net vertical force, and net torque must all vanish. Choosing the foot contact point O as the pivot eliminates N₁ and fₛ₁, directly yielding the wall normal force N₂.",
        helpEquations: "Governing Equations",
        helpControlsTitle: "How to Explore",
        helpControls: [
          "Adjust ladder angle θ and climb ratio x/L to observe torque lever arms and friction limits. The glowing red ring marks the exact critical climb height.",
          "Tune floor μ₁ and wall μ₂ (default smooth wall μ₂ = 0) to see how upward wall friction lowers the minimum safe angle.",
          "When fₛ₁ > μ₁N₁ or when clicking 'Simulate Slip', the ladder transitions into rigid-body sliding motion down the wall.",
          "Drag to orbit the 3D scene and scroll to zoom.",
        ],
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsDesc: "Low-poly 3D assets sourced from",
        close: "Close",
        xPosLabel: "Climb Position Ratio x / L",
        yForceLabel: "Friction Force (N)",
        yAngleLabel: "Angle (°)",
        xTimeLabel: "Time t (s)",
        yOmegaLabel: "Angular Speed |ω| (rad/s)",
        dsFsReq: "Required fₛ₁ (N)",
        dsFsMax: "Max Friction μ₁N₁ (N)",
        dsCurrentPos: "Current Position",
        dsThetaCrit: "Critical Angle θcrit (°)",
        dsCurrentState: "Current (x/L, θ)",
        dsSlipTheta: "Ladder Angle θ (°)",
        dsSlipOmega: "Angular Speed |ω| (rad/s)",
      },
);

useHead(
  computed(() => ({
    title: isZh.value
      ? "靜力平衡：梯子靠牆與摩擦臨界傾角 | PhySim"
      : "Static Equilibrium Ladder | PhySim",
  })),
);

// Responsive layout state
const isClient = ref(false);
const isLoadingAssets = ref(true);
const assetFallbackNotice = ref(false);
const sidebarWidth = ref(350);
const activeMobileTab = ref<MobilePanelTab>("control");
const showHelpModal = ref(false);

// Physics parameters
const ladderLength = ref(5.0);
const angleDeg = ref(60.0);
const climbRatio = ref(0.5);
const mu1 = ref(0.45);
const mu2 = ref(0.0);
const ladderMass = ref(20);
const climberMass = ref(70);
const showForceVectors = ref(true);
const showMomentArms = ref(true);
const activePreset = ref<PresetId>("safe");
const selectedChart = ref<ChartMode>("friction_vs_pos");

// Dynamic slip simulation state
const isSlipping = ref(false);
const isPaused = ref(false);
const hasFallen = ref(false);
const simTime = ref(0);
const dynamicAngleRad = ref(THREE.MathUtils.degToRad(60));
const dynamicOmegaRadS = ref(0);
const simLogs = ref<SimLogEntry[]>([]);

// Compute exact equilibrium quantities for any (thetaRad, r)
function computeEquilibrium(
  thetaRad: number,
  r: number,
  M: number,
  m: number,
  muFloor: number,
  muWall: number,
  L: number,
): LadderEquilibrium {
  const clampedTheta = Math.max(0.08, Math.min(Math.PI / 2 - 0.02, thetaRad));
  const tanT = Math.tan(clampedTheta);
  const cosT = Math.cos(clampedTheta);
  const totalW = (M + m) * GRAVITY;
  const wEff = (M * 0.5 + m * r) * GRAVITY;

  const denom = Math.max(1e-5, tanT + muWall);
  const N2 = wEff / denom;
  const fs2 = muWall * N2;
  const N1 = Math.max(0, totalW - fs2);
  const fs1 = N2;
  const fs1Max = muFloor * N1;

  const numCrit = wEff * (1 + muFloor * muWall);
  const denCrit = Math.max(1e-5, muFloor * totalW);
  const rhs = numCrit / denCrit - muWall;
  const thetaCritDeg =
    rhs <= 0 ? 0 : THREE.MathUtils.radToDeg(Math.atan(rhs));

  const targetTotalRatio = (muFloor * (tanT + muWall)) / (1 + muFloor * muWall);
  const rCrit =
    m > 0
      ? ((M + m) * targetTotalRatio - 0.5 * M) / m
      : targetTotalRatio >= 0.5
        ? Infinity
        : -Infinity;

  const weightTorque = wEff * L * cosT;
  const safetyMargin = fs1Max > 1e-5 ? ((fs1Max - fs1) / fs1Max) * 100 : -100;
  const unstable = fs1 > fs1Max + 1e-3;

  return {
    N1,
    N2,
    fs1,
    fs1Max,
    fs2,
    weightTorque,
    safetyMargin,
    thetaCritDeg,
    rCrit,
    unstable,
  };
}

const currentAngleDeg = computed(() =>
  isSlipping.value || hasFallen.value
    ? THREE.MathUtils.radToDeg(dynamicAngleRad.value)
    : angleDeg.value,
);

const eq = computed(() =>
  computeEquilibrium(
    THREE.MathUtils.degToRad(currentAngleDeg.value),
    climbRatio.value,
    ladderMass.value,
    climberMass.value,
    mu1.value,
    mu2.value,
    ladderLength.value,
  ),
);

const criticalAngleDeg = computed(() => eq.value.thetaCritDeg);
const isUnstable = computed(() => eq.value.unstable);
const isNearCritical = computed(
  () => !eq.value.unstable && eq.value.safetyMargin < 15,
);

const criticalClimbDisplay = computed(() => {
  const rc = eq.value.rCrit;
  if (rc >= 1) return "> 100% (" + ui.value.stateStable + ")";
  if (rc <= 0) return "< 0% (" + ui.value.stateUnstable + ")";
  return `${(rc * 100).toFixed(0)}% (${(rc * ladderLength.value).toFixed(2)} m)`;
});

const stabilityBadge = computed(() => {
  if (hasFallen.value) {
    return {
      label: ui.value.stateFallen,
      className: "bg-rose-500/25 text-rose-200 border border-rose-400/50",
    };
  }
  if (isSlipping.value) {
    return {
      label: ui.value.stateSlipping,
      className: "bg-rose-500/25 text-rose-200 border border-rose-400/50",
    };
  }
  if (eq.value.unstable) {
    return {
      label: ui.value.stateUnstable,
      className: "bg-rose-500/25 text-rose-200 border border-rose-400/50",
    };
  }
  if (eq.value.safetyMargin < 15) {
    return {
      label: ui.value.stateCritical,
      className: "bg-amber-500/25 text-amber-200 border border-amber-400/50",
    };
  }
  return {
    label: ui.value.stateStable,
    className: "bg-emerald-500/25 text-emerald-200 border border-emerald-400/50",
  };
});

// Template refs
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

// Three.js & Cannon-es handles
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let world: CANNON.World | null = null;
let ladderBody: CANNON.Body | null = null;
let animFrameId: number | null = null;
let frameCounter = 0;
let chartInstance: Chart | null = null;

// Dynamic Three.js groups
let ladderGroup: THREE.Group | null = null;
let climberGroup: THREE.Group | null = null;
let critMarkerGroup: THREE.Group | null = null;
let vectorGroup: THREE.Group | null = null;
let momentArmGroup: THREE.Group | null = null;
let angleArcMesh: THREE.Mesh | null = null;
let wallSurfaceMat: THREE.MeshStandardMaterial | null = null;
let floorSurfaceMat: THREE.MeshStandardMaterial | null = null;
const loadedModels: NormalizedPolyforkModel[] = [];

const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

// Coordinate convention:
// Wall inner face lies on x = 0, floor surface lies on y = 0.
// Ladder leans in +X side: top at (0, L*sin(theta)), foot at (L*cos(theta), 0).
function buildLadderVisual(length: number) {
  if (!scene) return;
  if (ladderGroup) {
    scene.remove(ladderGroup);
    disposeObjectResources(ladderGroup);
  }
  ladderGroup = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xb77b43,
    roughness: 0.72,
    metalness: 0.05,
  });
  const rungMat = new THREE.MeshStandardMaterial({
    color: 0xd4a373,
    roughness: 0.65,
    metalness: 0.05,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.9,
    metalness: 0.1,
  });

  // Rail runs along local +Y from 0 (foot) to length (top)
  const railGeo = new THREE.BoxGeometry(LADDER_DEPTH, length, 0.065);
  const leftRail = new THREE.Mesh(railGeo, woodMat);
  leftRail.position.set(0, length * 0.5, -LADDER_WIDTH * 0.5);
  leftRail.castShadow = true;
  leftRail.receiveShadow = true;

  const rightRail = new THREE.Mesh(railGeo, woodMat);
  rightRail.position.set(0, length * 0.5, LADDER_WIDTH * 0.5);
  rightRail.castShadow = true;
  rightRail.receiveShadow = true;

  ladderGroup.add(leftRail, rightRail);

  // Rubber foot pads & top caps
  const padGeo = new THREE.BoxGeometry(LADDER_DEPTH + 0.025, 0.08, 0.08);
  for (const zSign of [-1, 1]) {
    const footPad = new THREE.Mesh(padGeo, rubberMat);
    footPad.position.set(0, 0.04, zSign * LADDER_WIDTH * 0.5);
    const topCap = new THREE.Mesh(padGeo, rubberMat);
    topCap.position.set(0, length - 0.04, zSign * LADDER_WIDTH * 0.5);
    ladderGroup.add(footPad, topCap);
  }

  // Rungs
  const rungCount = Math.max(8, Math.round(length / 0.36));
  const rungGeo = new THREE.CylinderGeometry(0.022, 0.022, LADDER_WIDTH, 12);
  rungGeo.rotateX(Math.PI / 2);
  for (let i = 1; i < rungCount; i++) {
    const y = (i / rungCount) * length;
    const rung = new THREE.Mesh(rungGeo, rungMat);
    rung.position.set(0, y, 0);
    rung.castShadow = true;
    ladderGroup.add(rung);
  }

  // Center of mass dot marker (Mg)
  const comDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 16, 16),
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xbe123c,
      emissiveIntensity: 0.45,
    }),
  );
  comDot.position.set(0, length * 0.5, LADDER_WIDTH * 0.5 + 0.06);
  ladderGroup.add(comDot);

  // Critical climb marker ring group
  critMarkerGroup = new THREE.Group();
  const markerMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.75,
    transparent: true,
    opacity: 0.9,
  });
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(LADDER_DEPTH + 0.08, 0.06, LADDER_WIDTH + 0.16),
    markerMat,
  );
  critMarkerGroup.add(bar);
  ladderGroup.add(critMarkerGroup);

  scene.add(ladderGroup);
}

function buildClimberVisual() {
  if (!scene) return;
  if (climberGroup) {
    scene.remove(climberGroup);
    disposeObjectResources(climberGroup);
  }
  climberGroup = new THREE.Group();

  const suitMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.65 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.1 });

  // Torso (centered above feet at local y = 0)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.52, 0.34), suitMat);
  torso.position.set(0.18, 0.98, 0);
  torso.castShadow = true;

  // Head + hard hat
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 18), skinMat);
  head.position.set(0.18, 1.38, 0);
  head.castShadow = true;

  const hat = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    helmetMat,
  );
  hat.position.set(0.18, 1.4, 0);
  hat.castShadow = true;

  // Legs
  const legGeo = new THREE.CylinderGeometry(0.055, 0.05, 0.72, 10);
  for (const zSign of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.set(0.12, 0.36, zSign * 0.11);
    leg.rotation.z = 0.12;
    leg.castShadow = true;
    climberGroup.add(leg);
  }

  // Arms reaching toward ladder rails (-X)
  const armGeo = new THREE.CylinderGeometry(0.04, 0.036, 0.46, 10);
  armGeo.rotateZ(Math.PI * 0.35);
  for (const zSign of [-1, 1]) {
    const arm = new THREE.Mesh(armGeo, suitMat);
    arm.position.set(0.02, 1.12, zSign * 0.2);
    arm.castShadow = true;
    climberGroup.add(arm);
  }

  climberGroup.add(torso, head, hat);
  scene.add(climberGroup);
}

function createTextSprite(text: string, color: string): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    const rx = 16;
    ctx.beginPath();
    ctx.roundRect(14, 8, c.width - 28, c.height - 16, rx);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = "bold 26px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, c.width / 2, c.height / 2 + 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.25, 0.31, 1);
  sprite.renderOrder = 20;
  return sprite;
}

function makeForceArrow(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
  colorHex: number,
  label: string,
  labelColor: string,
) {
  if (!vectorGroup || length < 0.08) return;
  const normDir = dir.clone().normalize();
  const clampedLen = Math.min(2.6, Math.max(0.28, length));
  const headLen = Math.min(0.28, clampedLen * 0.32);
  const headW = 0.14;
  const arrow = new THREE.ArrowHelper(normDir, origin, clampedLen, colorHex, headLen, headW);
  vectorGroup.add(arrow);

  const sprite = createTextSprite(label, labelColor);
  sprite.position.copy(origin).addScaledVector(normDir, clampedLen + 0.28);
  vectorGroup.add(sprite);
}

function makeDashedLine(a: THREE.Vector3, b: THREE.Vector3, colorHex: number) {
  if (!momentArmGroup) return;
  const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
  const mat = new THREE.LineDashedMaterial({
    color: colorHex,
    dashSize: 0.14,
    gapSize: 0.1,
    transparent: true,
    opacity: 0.85,
  });
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  momentArmGroup.add(line);
}

function disposeObjectResources(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (m && "map" in m && m.map instanceof THREE.Texture) {
          m.map.dispose();
        }
        m?.dispose();
      });
    } else if (child instanceof THREE.Sprite) {
      child.material.map?.dispose();
      child.material.dispose();
    }
  });
}

function clearGroup(group: THREE.Group | null) {
  if (!group) return;
  while (group.children.length > 0) {
    const child = group.children[0]!;
    group.remove(child);
    disposeObjectResources(child);
  }
}

function updateSceneVisuals() {
  if (!scene || !ladderGroup || !climberGroup || !vectorGroup || !momentArmGroup) return;

  const L = ladderLength.value;
  const theta = THREE.MathUtils.degToRad(currentAngleDeg.value);
  const footX = L * Math.cos(theta);
  const topY = L * Math.sin(theta);

  // Rotate ladder around foot so local +Y leans toward (-cos(theta), sin(theta))
  ladderGroup.position.set(footX, 0, 0);
  ladderGroup.rotation.set(0, 0, Math.PI / 2 - theta);

  // Sync physics body center
  if (ladderBody) {
    ladderBody.position.set(footX * 0.5, topY * 0.5, 0);
    ladderBody.quaternion.setFromEuler(0, 0, Math.PI / 2 - theta);
  }

  // Critical climb warning marker on ladder
  if (critMarkerGroup) {
    const rc = eq.value.rCrit;
    if (rc > 0 && rc <= 1) {
      critMarkerGroup.visible = true;
      critMarkerGroup.position.set(0, rc * L, 0);
    } else {
      critMarkerGroup.visible = false;
    }
  }

  // Climber remains upright at exact point on ladder
  const r = climbRatio.value;
  const cx = footX - r * L * Math.cos(theta);
  const cy = r * L * Math.sin(theta);
  climberGroup.position.set(cx + 0.08, cy, 0);
  climberGroup.rotation.set(0, 0, hasFallen.value ? -Math.PI * 0.4 : 0);

  // Update surface tints from friction values
  if (floorSurfaceMat) {
    const t = THREE.MathUtils.clamp(mu1.value, 0, 1);
    floorSurfaceMat.color.setHex(0x334155).lerp(new THREE.Color(0x5b4632), t * 0.7);
    floorSurfaceMat.roughness = 0.25 + 0.7 * t;
  }
  if (wallSurfaceMat) {
    const t = THREE.MathUtils.clamp(mu2.value / 0.8, 0, 1);
    wallSurfaceMat.color.setHex(0x64748b).lerp(new THREE.Color(0x7c5c43), t * 0.8);
    wallSurfaceMat.roughness = 0.15 + 0.8 * t;
  }

  // Angle arc at ladder foot
  if (angleArcMesh) {
    scene.remove(angleArcMesh);
    angleArcMesh.geometry.dispose();
    (angleArcMesh.material as THREE.Material).dispose();
    angleArcMesh = null;
  }
  const arcGeo = new THREE.RingGeometry(0.68, 0.75, 24, 1, Math.PI - theta, theta);
  const arcMat = new THREE.MeshBasicMaterial({
    color: eq.value.unstable ? 0xf43f5e : 0x38bdf8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.8,
  });
  angleArcMesh = new THREE.Mesh(arcGeo, arcMat);
  angleArcMesh.position.set(footX, 0.03, LADDER_WIDTH * 0.5 + 0.05);
  scene.add(angleArcMesh);

  // Force vectors & moment arms
  clearGroup(vectorGroup);
  clearGroup(momentArmGroup);

  const curEq = eq.value;
  const scale = 1 / Math.max(250, (ladderMass.value + climberMass.value) * GRAVITY * 0.55);

  if (showForceVectors.value && !hasFallen.value) {
    // Mg at ladder center of mass
    const midX = footX * 0.5;
    const midY = topY * 0.5;
    makeForceArrow(
      new THREE.Vector3(midX, midY, 0.42),
      new THREE.Vector3(0, -1, 0),
      ladderMass.value * GRAVITY * scale * 1.4,
      0xf43f5e,
      `Mg ${Math.round(ladderMass.value * GRAVITY)}N`,
      "#fda4af",
    );

    // mg at climber position
    makeForceArrow(
      new THREE.Vector3(cx, cy + 0.75, 0.45),
      new THREE.Vector3(0, -1, 0),
      climberMass.value * GRAVITY * scale * 1.4,
      0xf97316,
      `mg ${Math.round(climberMass.value * GRAVITY)}N`,
      "#fdba74",
    );

    // N1 upward at foot
    makeForceArrow(
      new THREE.Vector3(footX, 0.03, 0.36),
      new THREE.Vector3(0, 1, 0),
      curEq.N1 * scale * 1.4,
      0x10b981,
      `N₁ ${Math.round(curEq.N1)}N`,
      "#6ee7b7",
    );

    // fs1 toward wall (-X) at foot
    makeForceArrow(
      new THREE.Vector3(footX, 0.09, 0.36),
      new THREE.Vector3(-1, 0, 0),
      curEq.fs1 * scale * 1.6,
      0x06b6d4,
      `fₛ₁ ${Math.round(curEq.fs1)}N`,
      "#67e8f9",
    );

    // N2 outward (+X) at wall contact
    makeForceArrow(
      new THREE.Vector3(0.03, topY, 0.36),
      new THREE.Vector3(1, 0, 0),
      curEq.N2 * scale * 1.6,
      0x38bdf8,
      `N₂ ${Math.round(curEq.N2)}N`,
      "#7dd3fc",
    );

    // fs2 upward (+Y) at wall contact if mu2 > 0
    if (mu2.value > 0 && curEq.fs2 > 0.5) {
      makeForceArrow(
        new THREE.Vector3(0.09, topY, 0.36),
        new THREE.Vector3(0, 1, 0),
        curEq.fs2 * scale * 1.8,
        0xa78bfa,
        `fₛ₂ ${Math.round(curEq.fs2)}N`,
        "#c4b5fd",
      );
    }
  }

  if (showMomentArms.value && !hasFallen.value) {
    const pivot = new THREE.Vector3(footX, 0.05, 0.38);
    // Horizontal moment arm to Mg
    makeDashedLine(pivot, new THREE.Vector3(footX * 0.5, 0.05, 0.38), 0xf43f5e);
    // Horizontal moment arm to mg
    makeDashedLine(pivot, new THREE.Vector3(cx, 0.05, 0.42), 0xf97316);
    // Vertical moment arm to N2 line of action
    makeDashedLine(pivot, new THREE.Vector3(footX, topY, 0.38), 0x38bdf8);
    makeDashedLine(
      new THREE.Vector3(footX, topY, 0.38),
      new THREE.Vector3(0.03, topY, 0.38),
      0x38bdf8,
    );
  }
}

function buildWallAndFloor() {
  if (!scene) return;

  // Floor plane
  floorSurfaceMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.7,
    metalness: 0.08,
  });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(14, 0.3, 10), floorSurfaceMat);
  floor.position.set(5, -0.15, 0);
  floor.receiveShadow = true;
  scene.add(floor);

  // Subtle floor grid markings along X
  const gridHelper = new THREE.GridHelper(12, 12, 0x64748b, 0x1e293b);
  gridHelper.position.set(5, 0.008, 0);
  scene.add(gridHelper);

  // Vertical wall at x = 0
  wallSurfaceMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.2,
    metalness: 0.12,
  });
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.2, 6.2), wallSurfaceMat);
  wall.position.set(-0.225, 3.6, 0);
  wall.receiveShadow = true;
  wall.castShadow = true;
  scene.add(wall);

  // Ruler texture on wall side edge
  const rulerCanvas = document.createElement("canvas");
  rulerCanvas.width = 128;
  rulerCanvas.height = 1024;
  const ctx = rulerCanvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, 128, 1024);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 28px ui-monospace, monospace";
    for (let m = 0; m <= 6; m++) {
      const y = 1024 - (m / 7) * 1024;
      ctx.fillRect(0, y - 3, 52, 6);
      ctx.fillText(`${m}m`, 58, y + 8);
      if (m < 6) {
        const yHalf = 1024 - ((m + 0.5) / 7) * 1024;
        ctx.fillRect(0, yHalf - 2, 28, 4);
      }
    }
  }
  const rulerTex = new THREE.CanvasTexture(rulerCanvas);
  rulerTex.colorSpace = THREE.SRGBColorSpace;
  const rulerStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 7.0),
    new THREE.MeshBasicMaterial({ map: rulerTex }),
  );
  rulerStrip.position.set(-0.225, 3.5, 3.12);
  scene.add(rulerStrip);
}

async function loadPolyforkAssets() {
  if (!scene) return;
  isLoadingAssets.value = true;
  let hadFailure = false;

  const jobs = [
    loadPolyforkModel("/models/polyfork/lab-floor-tile.glb", { targetLength: 2.2, alignBottomToZero: true }),
    loadPolyforkModel("/models/polyfork/timber-crate.glb", { targetHeight: 0.72, alignBottomToZero: true }),
    loadPolyforkModel("/models/polyfork/traffic-cone.glb", { targetHeight: 0.62, alignBottomToZero: true }),
    loadPolyforkModel("/models/polyfork/teaching-board.glb", { targetHeight: 2.25, alignBottomToZero: true }),
    loadPolyforkModel("/models/polyfork/globe-lamp.glb", { targetHeight: 2.6, alignBottomToZero: true }),
  ];

  const results = await Promise.allSettled(jobs);
  const models = results.map((res, idx) => {
    if (res.status === "fulfilled") {
      loadedModels.push(res.value);
      return res.value;
    }
    hadFailure = true;
    const fallback = createFallbackModel(
      idx === 0 ? new THREE.Vector3(2.2, 0.08, 2.2) : new THREE.Vector3(0.6, 0.7, 0.6),
      0x475569,
    );
    loadedModels.push(fallback);
    return fallback;
  });

  const [floorTile, crateModel, coneModel, boardModel, lampModel] = models;

  // Decorative crates behind the zone
  if (crateModel) {
    const c1 = crateModel.object.clone();
    c1.position.set(-1.3, 0, -1.6);
    scene.add(c1);
    const c2 = crateModel.object.clone();
    c2.position.set(7.6, 0, -2.5);
    c2.rotation.y = 0.4;
    scene.add(c2);
  }

  // Safety cones framing work area
  if (coneModel) {
    for (const pos of [
      [5.8, 0, 1.9],
      [6.2, 0, -1.9],
    ] as [number, number, number][]) {
      const cone = coneModel.object.clone();
      cone.position.set(...pos);
      scene.add(cone);
    }
  }

  // Teaching board in background
  if (boardModel) {
    boardModel.object.position.set(3.2, 0, -4.1);
    boardModel.object.rotation.y = 0;
    scene.add(boardModel.object);
  }

  // Globe lamp
  if (lampModel) {
    lampModel.object.position.set(8.2, 0, -3.3);
    scene.add(lampModel.object);
  }

  // Accent lab floor tiles near foreground
  if (floorTile) {
    for (let ix = 0; ix < 2; ix++) {
      const tile = floorTile.object.clone();
      tile.position.set(1.8 + ix * 2.3, -0.02, -3.4);
      scene.add(tile);
    }
  }

  assetFallbackNotice.value = hadFailure;
  isLoadingAssets.value = false;
}

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f172a);
  scene.fog = new THREE.Fog(0x0f172a, 18, 42);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);

  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
  renderer = new THREE.WebGLRenderer({ canvas: canvasRef.value, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  controls = new OrbitControls(camera, canvasRef.value);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 4;
  controls.maxDistance = 24;
  controls.maxPolarAngle = Math.PI * 0.49;

  // Lighting
  const hemi = new THREE.HemisphereLight(0xcbd5e1, 0x1e293b, 0.85);
  scene.add(hemi);

  const dir = new THREE.DirectionalLight(0xfff7ed, 1.45);
  dir.position.set(8, 12, 9);
  dir.castShadow = true;
  dir.shadow.mapSize.set(2048, 2048);
  dir.shadow.camera.left = -8;
  dir.shadow.camera.right = 10;
  dir.shadow.camera.top = 10;
  dir.shadow.camera.bottom = -4;
  dir.shadow.bias = -0.0005;
  scene.add(dir);

  const fill = new THREE.DirectionalLight(0x38bdf8, 0.45);
  fill.position.set(-6, 5, -5);
  scene.add(fill);

  vectorGroup = new THREE.Group();
  momentArmGroup = new THREE.Group();
  scene.add(vectorGroup, momentArmGroup);

  buildWallAndFloor();
  buildLadderVisual(ladderLength.value);
  buildClimberVisual();
  resetCameraView();
}

function initPhysics() {
  world = new CANNON.World({
    gravity: new CANNON.Vec3(0, -GRAVITY, 0),
  });
  world.broadphase = new CANNON.NaiveBroadphase();

  const groundBody = new CANNON.Body({
    mass: 0,
    shape: new CANNON.Plane(),
  });
  groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(groundBody);

  ladderBody = new CANNON.Body({
    mass: 0,
    shape: new CANNON.Box(
      new CANNON.Vec3(LADDER_DEPTH * 0.5, ladderLength.value * 0.5, LADDER_WIDTH * 0.5),
    ),
  });
  world.addBody(ladderBody);
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.1, 1.2 / Math.max(0.45, aspect)) : 1;
  const baseZ = 10.6;
  const finalZ = Math.min(controls.maxDistance * 0.9, baseZ * aspectScale);
  camera.position.set(4.8, 4.2, finalZ);
  controls.target.set(2.1, 2.3, 0);
  controls.update();
}

// Logging
function logFrame() {
  const curEq = eq.value;
  simLogs.value.push({
    time: Number(simTime.value.toFixed(4)),
    angleDeg: Number(currentAngleDeg.value.toFixed(2)),
    omegaRadS: Number(dynamicOmegaRadS.value.toFixed(4)),
    climbRatio: Number(climbRatio.value.toFixed(3)),
    mu1: Number(mu1.value.toFixed(2)),
    mu2: Number(mu2.value.toFixed(2)),
    N1: Number(curEq.N1.toFixed(2)),
    N2: Number(curEq.N2.toFixed(2)),
    fs1: Number(curEq.fs1.toFixed(2)),
    fs1Max: Number(curEq.fs1Max.toFixed(2)),
    fs2: Number(curEq.fs2.toFixed(2)),
    thetaCritDeg: Number(curEq.thetaCritDeg.toFixed(2)),
    status: hasFallen.value
      ? "fallen"
      : isSlipping.value
        ? "slipping"
        : curEq.unstable
          ? "unstable"
          : "stable",
  });
}

function clearLogs() {
  simLogs.value = [];
}

function downloadCsv(filename: string, rows: string[][]) {
  if (!import.meta.client) return;
  const csv = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportLogsToCSV() {
  const header = [
    "time_s",
    "angle_deg",
    "omega_rad_s",
    "climb_ratio",
    "mu1",
    "mu2",
    "N1_N",
    "N2_N",
    "fs1_N",
    "fs1_max_N",
    "fs2_N",
    "theta_crit_deg",
    "status",
  ];
  const rows = [
    header,
    ...simLogs.value.map((e) => [
      e.time.toString(),
      e.angleDeg.toString(),
      e.omegaRadS.toString(),
      e.climbRatio.toString(),
      e.mu1.toString(),
      e.mu2.toString(),
      e.N1.toString(),
      e.N2.toString(),
      e.fs1.toString(),
      e.fs1Max.toString(),
      e.fs2.toString(),
      e.thetaCritDeg.toString(),
      e.status,
    ]),
  ];
  downloadCsv("static-equilibrium-ladder-data.csv", rows);
}

function exportChartToCSV() {
  if (selectedChart.value === "friction_vs_pos") {
    const rows = [["climb_ratio", "fs1_required_N", "fs1_max_N"]];
    for (let i = 0; i <= 50; i++) {
      const r = i / 50;
      const e = computeEquilibrium(
        THREE.MathUtils.degToRad(currentAngleDeg.value),
        r,
        ladderMass.value,
        climberMass.value,
        mu1.value,
        mu2.value,
        ladderLength.value,
      );
      rows.push([r.toFixed(2), e.fs1.toFixed(2), e.fs1Max.toFixed(2)]);
    }
    downloadCsv("ladder-friction-vs-climb.csv", rows);
  } else if (selectedChart.value === "angle_stability") {
    const rows = [["climb_ratio", "theta_crit_deg"]];
    for (let i = 0; i <= 50; i++) {
      const r = i / 50;
      const e = computeEquilibrium(
        THREE.MathUtils.degToRad(currentAngleDeg.value),
        r,
        ladderMass.value,
        climberMass.value,
        mu1.value,
        mu2.value,
        ladderLength.value,
      );
      rows.push([r.toFixed(2), e.thetaCritDeg.toFixed(2)]);
    }
    downloadCsv("ladder-critical-angle.csv", rows);
  } else {
    const rows = [
      ["time_s", "angle_deg", "omega_rad_s"],
      ...simLogs.value.map((e) => [
        e.time.toFixed(3),
        e.angleDeg.toFixed(2),
        Math.abs(e.omegaRadS).toFixed(3),
      ]),
    ];
    downloadCsv("ladder-slip-dynamics.csv", rows);
  }
}

// Presets & Actions
function applyPreset(preset: PresetId) {
  activePreset.value = preset;
  if (preset === "safe") {
    angleDeg.value = 62;
    climbRatio.value = 0.45;
    mu1.value = 0.5;
    mu2.value = 0.0;
  } else if (preset === "critical") {
    angleDeg.value = 52;
    climbRatio.value = 0.72;
    mu1.value = 0.45;
    mu2.value = 0.0;
  } else if (preset === "rough") {
    angleDeg.value = 46;
    climbRatio.value = 0.7;
    mu1.value = 0.4;
    mu2.value = 0.35;
  }
  resetSimulation();
}

function onParamAdjust() {
  activePreset.value = "custom";
  if (isSlipping.value || hasFallen.value) {
    isSlipping.value = false;
    hasFallen.value = false;
    isPaused.value = false;
    simTime.value = 0;
    dynamicOmegaRadS.value = 0;
    clearLogs();
  }
  dynamicAngleRad.value = THREE.MathUtils.degToRad(angleDeg.value);
  updateSceneVisuals();
  updateChart();
}

function triggerSlipSimulation() {
  if (hasFallen.value) {
    resetSimulation();
  }
  dynamicAngleRad.value = THREE.MathUtils.degToRad(angleDeg.value);
  dynamicOmegaRadS.value = eq.value.unstable ? -0.15 : -0.45;
  isSlipping.value = true;
  isPaused.value = false;
  hasFallen.value = false;
  simTime.value = 0;
  clearLogs();
  selectedChart.value = "slip_time";
  logFrame();
  updateChart();
}

function togglePause() {
  isPaused.value = !isPaused.value;
  if (isPaused.value) updateChart();
}

function resetSimulation() {
  isSlipping.value = false;
  isPaused.value = false;
  hasFallen.value = false;
  simTime.value = 0;
  dynamicAngleRad.value = THREE.MathUtils.degToRad(angleDeg.value);
  dynamicOmegaRadS.value = 0;
  clearLogs();
  logFrame();
  updateSceneVisuals();
  updateChart();
}

// Step physics (constrained rigid rod ODE + cannon-es fixed timestep)
function stepSimulation() {
  if (world) {
    world.step(FIXED_DT);
  }
  if (!isSlipping.value || isPaused.value || hasFallen.value) return;

  const L = ladderLength.value;
  const M = ladderMass.value;
  const m = climberMass.value;
  const r = climbRatio.value;
  const theta = dynamicAngleRad.value;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  // Effective rotational inertia about instantaneous kinematic relation
  const iRod = (1 / 3) * M * L * L;
  const iClimber =
    m * L * L * (Math.pow(1 - r, 2) * sinT * sinT + r * r * cosT * cosT);
  const iEff = Math.max(0.5, iRod + iClimber);

  // Gravity driving torque minus kinetic friction resisting slip (mu_k ≈ 0.85 * mu_s)
  const wEff = (M * 0.5 + m * r) * GRAVITY;
  const muK1 = mu1.value * 0.85;
  const muK2 = mu2.value * 0.85;
  const gravTorque = wEff * L * cosT;
  const resistFactor = (M + m) * GRAVITY * muK1 * L * sinT;
  const wallResist = (muK2 * wEff * cosT * L) / Math.max(0.3, sinT + muK2 * cosT);
  const netSlipTorque = Math.max(gravTorque * 0.15, gravTorque - resistFactor * 0.5 - wallResist * 0.35);

  const alpha = -netSlipTorque / iEff;
  dynamicOmegaRadS.value += alpha * FIXED_DT;
  dynamicAngleRad.value += dynamicOmegaRadS.value * FIXED_DT;
  simTime.value += FIXED_DT;

  if (dynamicAngleRad.value <= MIN_SLIP_ANGLE_RAD) {
    dynamicAngleRad.value = MIN_SLIP_ANGLE_RAD;
    dynamicOmegaRadS.value = 0;
    isSlipping.value = false;
    hasFallen.value = true;
    logFrame();
    updateSceneVisuals();
    updateChart();
    return;
  }

  logFrame();
  updateSceneVisuals();
  if (frameCounter % 4 === 0) {
    updateChart();
  }
}

// Chart.js setup & dynamic updates
function initChart() {
  if (!chartCanvasRef.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  const config: ChartConfiguration<"line"> = {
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
          labels: { boxWidth: 10, font: { size: 10 } },
        },
        tooltip: { enabled: true },
      },
      scales: {
        x: {
          type: "linear",
          title: { display: true, text: ui.value.xPosLabel, font: { size: 10 } },
          ticks: { font: { size: 10 } },
        },
        y: {
          title: { display: true, text: ui.value.yForceLabel, font: { size: 10 } },
          ticks: { font: { size: 10 } },
        },
      },
    },
  };
  chartInstance = new Chart(chartCanvasRef.value, config);
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;
  const labels = ui.value;
  const L = ladderLength.value;
  const M = ladderMass.value;
  const m = climberMass.value;
  const curThetaRad = THREE.MathUtils.degToRad(currentAngleDeg.value);

  if (selectedChart.value === "friction_vs_pos") {
    const reqPts: { x: number; y: number }[] = [];
    const maxPts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 40; i++) {
      const r = i / 40;
      const e = computeEquilibrium(curThetaRad, r, M, m, mu1.value, mu2.value, L);
      reqPts.push({ x: r, y: e.fs1 });
      maxPts.push({ x: r, y: e.fs1Max });
    }
    const curE = eq.value;
    chartInstance.data.datasets = [
      {
        label: labels.dsFsReq,
        data: reqPts,
        borderColor: "#06b6d4",
        backgroundColor: "rgba(6, 182, 212, 0.12)",
        borderWidth: 2,
        pointRadius: 0,
        fill: false,
      },
      {
        label: labels.dsFsMax,
        data: maxPts,
        borderColor: "#f43f5e",
        borderDash: [5, 4],
        borderWidth: 2,
        pointRadius: 0,
        fill: false,
      },
      {
        label: labels.dsCurrentPos,
        data: [{ x: climbRatio.value, y: curE.fs1 }],
        borderColor: curE.unstable ? "#f43f5e" : "#10b981",
        backgroundColor: curE.unstable ? "#f43f5e" : "#10b981",
        pointRadius: 6,
        showLine: false,
      },
    ];
    chartInstance.options.scales = {
      x: {
        type: "linear",
        min: 0,
        max: 1,
        title: { display: true, text: labels.xPosLabel, font: { size: 10 } },
        ticks: { font: { size: 10 } },
      },
      y: {
        beginAtZero: true,
        title: { display: true, text: labels.yForceLabel, font: { size: 10 } },
        ticks: { font: { size: 10 } },
      },
    };
  } else if (selectedChart.value === "angle_stability") {
    const critPts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 40; i++) {
      const r = i / 40;
      const e = computeEquilibrium(curThetaRad, r, M, m, mu1.value, mu2.value, L);
      critPts.push({ x: r, y: e.thetaCritDeg });
    }
    chartInstance.data.datasets = [
      {
        label: labels.dsThetaCrit,
        data: critPts,
        borderColor: "#f59e0b",
        backgroundColor: "rgba(245, 158, 11, 0.16)",
        borderWidth: 2,
        pointRadius: 0,
        fill: "start",
      },
      {
        label: labels.dsCurrentState,
        data: [{ x: climbRatio.value, y: currentAngleDeg.value }],
        borderColor: eq.value.unstable ? "#f43f5e" : "#10b981",
        backgroundColor: eq.value.unstable ? "#f43f5e" : "#10b981",
        pointRadius: 6,
        showLine: false,
      },
    ];
    chartInstance.options.scales = {
      x: {
        type: "linear",
        min: 0,
        max: 1,
        title: { display: true, text: labels.xPosLabel, font: { size: 10 } },
        ticks: { font: { size: 10 } },
      },
      y: {
        min: 0,
        max: 90,
        title: { display: true, text: labels.yAngleLabel, font: { size: 10 } },
        ticks: { font: { size: 10 } },
      },
    };
  } else {
    chartInstance.data.datasets = [
      {
        label: labels.dsSlipTheta,
        data: simLogs.value.map((e) => ({ x: e.time, y: e.angleDeg })),
        borderColor: "#38bdf8",
        borderWidth: 2,
        pointRadius: 0,
        yAxisID: "y",
      },
      {
        label: labels.dsSlipOmega,
        data: simLogs.value.map((e) => ({ x: e.time, y: Math.abs(e.omegaRadS) })),
        borderColor: "#f43f5e",
        borderDash: [4, 3],
        borderWidth: 1.8,
        pointRadius: 0,
        yAxisID: "y1",
      },
    ];
    chartInstance.options.scales = {
      x: {
        type: "linear",
        beginAtZero: true,
        title: { display: true, text: labels.xTimeLabel, font: { size: 10 } },
        ticks: { font: { size: 10 } },
      },
      y: {
        position: "left",
        min: 0,
        max: 90,
        title: { display: true, text: labels.yAngleLabel, font: { size: 10 } },
        ticks: { font: { size: 10 } },
      },
      y1: {
        position: "right",
        beginAtZero: true,
        grid: { drawOnChartArea: false },
        title: { display: true, text: labels.yOmegaLabel, font: { size: 10 } },
        ticks: { font: { size: 10 } },
      },
    };
  }
  chartInstance.update("none");
}

// Resizing logic
let isResizing = false;
function clampSidebarWidth(w: number) {
  const dynamicMax = Math.max(
    MIN_SIDEBAR_WIDTH,
    Math.min(MAX_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH),
  );
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(dynamicMax, w));
}

function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing = true;
  document.addEventListener("mousemove", onResize);
  document.addEventListener("mouseup", stopResize);
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
}

function onResize(e: MouseEvent) {
  if (!isResizing) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleWindowResize();
}

function stopResize() {
  isResizing = false;
  document.removeEventListener("mousemove", onResize);
  document.removeEventListener("mouseup", stopResize);
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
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

// Render loop
function animate() {
  animFrameId = requestAnimationFrame(animate);
  frameCounter++;
  stepSimulation();
  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// Watchers
watch(locale, () => updateChart());
watch(selectedChart, () => updateChart());
watch([showForceVectors, showMomentArms], () => updateSceneVisuals());
watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

onMounted(async () => {
  isClient.value = true;
  await nextTick();
  initThree();
  initPhysics();
  initChart();
  logFrame();
  updateSceneVisuals();
  window.addEventListener("resize", handleWindowResize);
  animate();
  loadPolyforkAssets();
});

onBeforeUnmount(() => {
  if (animFrameId !== null) cancelAnimationFrame(animFrameId);
  stopResize();
  window.removeEventListener("resize", handleWindowResize);
  controls?.dispose();
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  for (const m of loadedModels) m.dispose();
  loadedModels.length = 0;
  if (scene) disposeObjectResources(scene);
  renderer?.dispose();
  renderer = null;
  scene = null;
  camera = null;
  world = null;
});
</script>

<style scoped>
.collapse-content {
  overflow-x: hidden;
}
</style>
