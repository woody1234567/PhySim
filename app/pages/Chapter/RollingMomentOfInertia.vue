<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Incline Rolling Race Canvas -->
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
        <!-- Compact Race HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[248px]"
        >
          <div
            class="font-bold text-amber-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon
              name="lucide:trophy"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4 items-center">
            <span class="text-slate-300">{{ ui.hudState }}</span>
            <span
              class="font-bold px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] whitespace-nowrap"
              :class="raceStatusBadge.className"
            >
              {{ raceStatusBadge.label }}
            </span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">t / θ / h</span>
            <span class="font-semibold text-sky-300">
              {{ simTime.toFixed(2) }}s · {{ rampAngleDeg.toFixed(0) }}° · {{ rampHeight.toFixed(1) }}m
            </span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudRampLen }}</span>
            <span class="font-semibold text-slate-100">
              {{ rampLength.toFixed(2) }} m
            </span>
          </div>

          <!-- Top 3 / Active Racers Quick Leaderboard -->
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div
              v-for="r in leaderboardRacers"
              :key="r.id"
              class="flex items-center justify-between gap-3"
            >
              <span class="flex items-center gap-1.5 truncate">
                <span
                  class="inline-block w-2 h-2 rounded-full shrink-0"
                  :style="{ backgroundColor: r.colorHex }"
                ></span>
                <span class="truncate">{{ r.shortName }}</span>
                <span class="text-[10px] text-slate-400">
                  ({{ r.cLabel }})
                </span>
              </span>
              <span class="font-bold whitespace-nowrap">
                <template v-if="r.finishTime !== null">
                  <span class="text-amber-300">#{{ r.rank }}</span>
                  <span class="text-emerald-300 ml-1">{{ r.finishTime.toFixed(2) }}s</span>
                </template>
                <template v-else>
                  <span :class="r.isSlipping ? 'text-rose-300' : 'text-slate-200'">
                    {{ r.v.toFixed(2) }} m/s
                  </span>
                </template>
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
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border bg-amber-600/90 text-white border-amber-400/50 hover:bg-amber-500"
            :title="ui.restartTitle"
            @click="resetAndStart"
          >
            <Icon name="lucide:flag" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.startShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/78 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.resetCameraTitle"
            @click="resetCameraView"
          >
            <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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

      <!-- Bottom Overlay Bar (Asset Fallback + Slipping Notice + Legend) -->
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
            v-if="anySlipping"
            class="flex items-center gap-1.5 rounded-xl bg-rose-950/90 text-rose-200 backdrop-blur-sm px-2.5 py-1.5 text-[10px] sm:text-xs font-mono border border-rose-400/50 shadow-lg"
          >
            <Icon
              name="lucide:flame"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 text-rose-400 shrink-0"
            />
            <span class="truncate">{{ ui.slippingBanner(slippingNamesText) }}</span>
          </div>
        </div>

        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/78 text-slate-100 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] font-mono shadow border border-white/10 flex flex-wrap gap-x-2.5 gap-y-0.5 sm:gap-x-3"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-1 rounded bg-emerald-400"></span>
            {{ ui.legendVelocity }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-1 rounded bg-amber-400"></span>
            {{ ui.legendFriction }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-rose-400"></span>
            {{ ui.legendSlip }}
          </span>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog class="modal" :class="{ 'modal-open': showHelpModal }">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6">
          <div class="flex items-center justify-between gap-2 mb-3">
            <h3 class="text-base sm:text-lg font-bold flex items-center gap-2">
              <Icon name="lucide:book-open" class="h-5 w-5 text-amber-500" />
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
            <p class="text-base-content/85">{{ ui.helpIntro }}</p>

            <div class="rounded-xl bg-base-200/80 p-3 border border-base-300 space-y-2">
              <div class="font-bold text-primary">{{ ui.helpEq1Title }}</div>
              <div class="overflow-x-auto">
                <MathLatex
                  :formula="'I = c m R^2, \\qquad mgh = \\frac{1}{2}mv^2 + \\frac{1}{2}I\\omega^2 = \\frac{1}{2}(1+c)mv^2'"
                  :inline="false"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpEq1Desc }}</p>
            </div>

            <div class="rounded-xl bg-base-200/80 p-3 border border-base-300 space-y-2">
              <div class="font-bold text-secondary">{{ ui.helpEq2Title }}</div>
              <div class="overflow-x-auto">
                <MathLatex
                  :formula="'a_{\\text{roll}} = \\frac{g \\sin\\theta}{1 + c}, \\qquad v_{\\text{bottom}} = \\sqrt{\\frac{2gh}{1+c}}'"
                  :inline="false"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpEq2Desc }}</p>
            </div>

            <div class="rounded-xl bg-base-200/80 p-3 border border-base-300 space-y-2">
              <div class="font-bold text-accent">{{ ui.helpEq3Title }}</div>
              <div class="overflow-x-auto">
                <MathLatex
                  :formula="'\\mu_{s,\\min} = \\frac{c}{1+c}\\tan\\theta, \\qquad \\text{Slipping: } a = g(\\sin\\theta - \\mu_k\\cos\\theta),\\; \\alpha = \\frac{\\mu_k g\\cos\\theta}{cR}'"
                  :inline="false"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpEq3Desc }}</p>
            </div>

            <div class="space-y-1.5">
              <div class="font-bold">{{ ui.helpShapeTableTitle }}</div>
              <div class="overflow-x-auto">
                <table class="table table-xs border border-base-300">
                  <thead>
                    <tr class="bg-base-200">
                      <th>{{ ui.helpColShape }}</th>
                      <th>c = I / mR²</th>
                      <th>K<sub>trans</sub> / K</th>
                      <th>K<sub>rot</sub> / K</th>
                    </tr>
                  </thead>
                  <tbody class="font-mono text-xs">
                    <tr>
                      <td class="font-sans">{{ ui.shapeBlock }}</td>
                      <td>0</td>
                      <td>100.0%</td>
                      <td>0.0%</td>
                    </tr>
                    <tr>
                      <td class="font-sans">{{ ui.shapeSolidSphere }}</td>
                      <td>2/5 (0.400)</td>
                      <td>71.4%</td>
                      <td>28.6%</td>
                    </tr>
                    <tr>
                      <td class="font-sans">{{ ui.shapeSolidCylinder }}</td>
                      <td>1/2 (0.500)</td>
                      <td>66.7%</td>
                      <td>33.3%</td>
                    </tr>
                    <tr>
                      <td class="font-sans">{{ ui.shapeHollowSphere }}</td>
                      <td>2/3 (0.667)</td>
                      <td>60.0%</td>
                      <td>40.0%</td>
                    </tr>
                    <tr>
                      <td class="font-sans">{{ ui.shapeHollowHoop }}</td>
                      <td>1 (1.000)</td>
                      <td>50.0%</td>
                      <td>50.0%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div class="rounded-xl bg-base-200/60 p-3 border border-base-300 text-xs space-y-1">
              <div class="font-bold flex items-center gap-1.5">
                <Icon name="lucide:box" class="h-3.5 w-3.5 text-amber-500" />
                {{ ui.creditsTitle }}
              </div>
              <p class="text-base-content/75">{{ ui.creditsDesc }}</p>
              <ul class="list-disc list-inside text-[11px] text-base-content/70 space-y-0.5">
                <li>Traffic Cone, Survey Flag, Guardrail, Teaching Board, Pine Tree — Polyfork (CC BY 4.0)</li>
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
      <!-- Sidebar Title Header -->
      <div
        class="px-3 py-2.5 bg-base-100 border-b border-base-300 flex items-center justify-between gap-2 shrink-0"
      >
        <div class="flex items-center gap-2 min-w-0">
          <div
            class="h-7 w-7 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0"
          >
            <Icon name="lucide:disc" class="h-4 w-4" />
          </div>
          <div class="min-w-0">
            <h1 class="text-sm font-bold leading-tight truncate">
              {{ ui.pageTitle }}
            </h1>
            <p class="text-[11px] text-base-content/60 truncate">
              {{ ui.pageSubtitle }}
            </p>
          </div>
        </div>
      </div>

      <!-- Mobile Tab Bar (< lg) -->
      <div
        role="tablist"
        class="grid grid-cols-3 lg:hidden bg-base-100 border-b border-base-300 px-2 pt-2 gap-1 shrink-0"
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
        <!-- 1. CONTROL PANEL -->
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
            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                class="btn btn-primary btn-sm lg:btn-xs gap-1"
                @click="resetAndStart"
              >
                <Icon name="lucide:flag" class="h-3.5 w-3.5" />
                {{ ui.startBtn }}
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs gap-1"
                :class="isPaused ? 'btn-warning' : 'btn-outline'"
                @click="togglePause"
              >
                <Icon
                  :name="isPaused ? 'lucide:play' : 'lucide:pause'"
                  class="h-3.5 w-3.5"
                />
                {{ isPaused ? ui.resume : ui.pause }}
              </button>
            </div>

            <!-- Ramp Angle θ -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-base-content/80">
                  {{ ui.rampAngleLabel }} (θ)
                </span>
                <span class="font-mono text-[11px] font-bold text-primary">
                  {{ rampAngleDeg.toFixed(0) }}°
                </span>
              </div>
              <input
                v-model.number="rampAngleDeg"
                type="range"
                min="10"
                max="42"
                step="1"
                class="range range-primary range-sm lg:range-xs w-full"
                @input="onEnvironmentChange"
              />
            </div>

            <!-- Ramp Height h -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-base-content/80">
                  {{ ui.rampHeightLabel }} (h)
                </span>
                <span class="font-mono text-[11px] font-bold text-secondary">
                  {{ rampHeight.toFixed(1) }} m
                </span>
              </div>
              <input
                v-model.number="rampHeight"
                type="range"
                min="1.5"
                max="5.0"
                step="0.25"
                class="range range-secondary range-sm lg:range-xs w-full"
                @input="onEnvironmentChange"
              />
            </div>

            <!-- Gravity g -->
            <div class="space-y-1.5">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-base-content/80">
                  {{ ui.gravityLabel }} (g)
                </span>
                <span class="font-mono text-[11px] font-bold">
                  {{ gravity.toFixed(2) }} m/s²
                </span>
              </div>
              <input
                v-model.number="gravity"
                type="range"
                min="1.6"
                max="24.8"
                step="0.1"
                class="range range-accent range-sm lg:range-xs w-full"
                @input="onEnvironmentChange"
              />
              <div class="grid grid-cols-4 gap-1">
                <button
                  v-for="planet in gravityPresets"
                  :key="planet.id"
                  type="button"
                  class="btn btn-xs h-6 min-h-0 px-1 text-[10px]"
                  :class="
                    Math.abs(gravity - planet.g) < 0.1
                      ? 'btn-accent'
                      : 'btn-ghost border border-base-300'
                  "
                  @click="setGravityPreset(planet.g)"
                >
                  {{ planet.label }}
                </button>
              </div>
            </div>

            <!-- Friction Regime -->
            <div class="rounded-lg bg-base-200/75 p-2 border border-base-300 space-y-2">
              <div class="text-xs font-semibold text-base-content/80 flex items-center gap-1.5">
                <Icon name="lucide:shield-alert" class="h-3.5 w-3.5 text-amber-500" />
                {{ ui.frictionModeLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 px-1 text-[10px]"
                  :class="frictionMode === 'ideal' ? 'btn-primary' : 'btn-outline'"
                  @click="setFrictionMode('ideal')"
                >
                  {{ ui.frictionIdeal }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 px-1 text-[10px]"
                  :class="frictionMode === 'limited' ? 'btn-warning' : 'btn-outline'"
                  @click="setFrictionMode('limited')"
                >
                  {{ ui.frictionLimited }}
                </button>
              </div>

              <div v-if="frictionMode === 'limited'" class="space-y-1.5 pt-1">
                <div class="space-y-0.5">
                  <div class="flex justify-between text-[10px] font-mono">
                    <span>{{ ui.muStaticLabel }} (μ<sub>s</sub>)</span>
                    <span class="font-bold">{{ muStatic.toFixed(2) }}</span>
                  </div>
                  <input
                    v-model.number="muStatic"
                    type="range"
                    min="0.02"
                    max="0.60"
                    step="0.01"
                    class="range range-warning range-xs w-full"
                    @input="onFrictionChange"
                  />
                </div>
                <div class="space-y-0.5">
                  <div class="flex justify-between text-[10px] font-mono">
                    <span>{{ ui.muKineticLabel }} (μ<sub>k</sub>)</span>
                    <span class="font-bold">{{ muKinetic.toFixed(2) }}</span>
                  </div>
                  <input
                    v-model.number="muKinetic"
                    type="range"
                    min="0.01"
                    :max="muStatic"
                    step="0.01"
                    class="range range-xs w-full"
                    @input="onFrictionChange"
                  />
                </div>
                <div class="text-[10px] text-base-content/70 leading-tight">
                  {{ ui.muReqHint(hoopMuMin) }}
                </div>
              </div>
            </div>

            <!-- Playback Speed -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-base-content/80 flex items-center gap-1">
                  <Icon name="lucide:gauge" class="h-3.5 w-3.5 text-info" />
                  {{ ui.playbackSpeedLabel }}
                </span>
                <span class="font-mono text-[11px] font-bold text-info">
                  {{ timeScale.toFixed(2) }}×
                </span>
              </div>
              <input
                v-model.number="timeScale"
                type="range"
                min="0.2"
                max="2.0"
                step="0.05"
                class="range range-info range-sm lg:range-xs w-full"
              />
            </div>

            <div class="divider my-0"></div>

            <!-- Racer Selection & Individual Mass/Radius Controls -->
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-1">
                <span class="text-xs font-semibold text-base-content/80">
                  {{ ui.racersLabel }}
                </span>
                <div class="flex gap-1">
                  <button
                    type="button"
                    class="btn btn-ghost btn-xs h-6 min-h-0 px-1.5 text-[10px] border border-base-300"
                    :title="ui.equalizeMassRadiusTitle"
                    @click="equalizeAllMassRadius"
                  >
                    {{ ui.equalBtn }}
                  </button>
                  <button
                    type="button"
                    class="btn btn-ghost btn-xs h-6 min-h-0 px-1.5 text-[10px] border border-base-300"
                    :title="ui.randomizeMassRadiusTitle"
                    @click="randomizeMassRadius"
                  >
                    {{ ui.randomizeBtn }}
                  </button>
                </div>
              </div>

              <div class="space-y-1.5">
                <div
                  v-for="r in racerConfigs"
                  :key="r.id"
                  class="rounded-lg border border-base-300 bg-base-200/50 p-2 space-y-1.5"
                >
                  <div class="flex items-center justify-between gap-2">
                    <label class="flex items-center gap-2 cursor-pointer min-w-0 flex-1">
                      <input
                        v-model="r.enabled"
                        type="checkbox"
                        class="checkbox checkbox-xs"
                        :disabled="r.enabled && enabledRacerCount <= 1"
                        @change="onRacerToggle"
                      />
                      <span
                        class="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                        :style="{ backgroundColor: r.colorHex }"
                      ></span>
                      <span class="text-xs font-semibold truncate">
                        {{ getRacerName(r.id) }}
                      </span>
                    </label>
                    <span class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-base-100 border border-base-300 shrink-0">
                      c={{ r.cLabel }}
                    </span>
                  </div>

                  <div v-if="r.enabled" class="grid grid-cols-2 gap-2 pt-0.5">
                    <div>
                      <div class="flex justify-between text-[10px] font-mono text-base-content/70">
                        <span>m</span>
                        <span>{{ r.mass.toFixed(1) }} kg</span>
                      </div>
                      <input
                        v-model.number="r.mass"
                        type="range"
                        min="0.5"
                        max="10.0"
                        step="0.5"
                        class="range range-xs w-full"
                        @input="onRacerDimChange"
                      />
                    </div>
                    <div>
                      <div class="flex justify-between text-[10px] font-mono text-base-content/70">
                        <span>R</span>
                        <span>{{ r.radius.toFixed(2) }} m</span>
                      </div>
                      <input
                        v-model.number="r.radius"
                        type="range"
                        min="0.22"
                        max="0.50"
                        step="0.02"
                        class="range range-xs w-full"
                        @input="onRacerDimChange"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="divider my-0"></div>

            <!-- Visual Vector Toggles -->
            <div class="grid grid-cols-2 gap-2">
              <label class="flex items-center justify-between gap-1 cursor-pointer">
                <span class="text-[11px] flex items-center gap-1 truncate">
                  <span class="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
                  {{ ui.toggleVelocity }}
                </span>
                <input
                  v-model="showVelocityVec"
                  type="checkbox"
                  class="checkbox checkbox-success checkbox-xs"
                />
              </label>
              <label class="flex items-center justify-between gap-1 cursor-pointer">
                <span class="text-[11px] flex items-center gap-1 truncate">
                  <span class="inline-block w-2 h-2 rounded-full bg-amber-400"></span>
                  {{ ui.toggleFriction }}
                </span>
                <input
                  v-model="showFrictionVec"
                  type="checkbox"
                  class="checkbox checkbox-warning checkbox-xs"
                />
              </label>
            </div>
          </div>
        </div>

        <!-- 2. CHART PANEL -->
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
            <div class="grid grid-cols-2 gap-1">
              <button
                type="button"
                class="btn btn-xs h-7 lg:h-6 min-h-0 px-1 text-[10px]"
                :class="chartMode === 'energy' ? 'btn-secondary' : 'btn-outline'"
                @click="chartMode = 'energy'"
              >
                {{ ui.chartEnergy }}
              </button>
              <button
                type="button"
                class="btn btn-xs h-7 lg:h-6 min-h-0 px-1 text-[10px]"
                :class="chartMode === 'velocity' ? 'btn-secondary' : 'btn-outline'"
                @click="chartMode = 'velocity'"
              >
                {{ ui.chartVelocity }}
              </button>
            </div>
            <div class="relative h-60 sm:h-64 lg:h-52 w-full">
              <canvas ref="chartCanvasRef"></canvas>
            </div>
            <p class="text-[10px] text-base-content/60 leading-snug">
              {{ chartMode === 'energy' ? ui.chartEnergyNote : ui.chartVelocityNote }}
            </p>
            <button
              type="button"
              class="btn btn-outline btn-secondary btn-sm lg:btn-xs w-full gap-1.5"
              @click="exportChartToCSV"
            >
              <Icon name="lucide:file-spreadsheet" class="h-3.5 w-3.5" />
              {{ ui.exportChartCsv }}
            </button>
          </div>
        </div>

        <!-- 3. LIVE DATA PANEL -->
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
            <!-- Each Enabled Racer Live Card -->
            <div class="space-y-1.5">
              <div
                v-for="r in liveRacers"
                :key="r.id"
                class="rounded-lg bg-base-200/80 p-2 border border-base-300 text-[11px] space-y-1"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="font-bold flex items-center gap-1.5 truncate">
                    <span
                      class="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                      :style="{ backgroundColor: r.colorHex }"
                    ></span>
                    <span class="truncate">{{ r.name }}</span>
                  </span>
                  <span
                    class="badge badge-xs font-mono"
                    :class="
                      r.finishTime !== null
                        ? 'badge-success'
                        : r.isSlipping
                          ? 'badge-error'
                          : 'badge-ghost'
                    "
                  >
                    <template v-if="r.finishTime !== null">
                      #{{ r.rank }} · {{ r.finishTime.toFixed(2) }}s
                    </template>
                    <template v-else-if="r.isSlipping">
                      {{ ui.statusSlipping }}
                    </template>
                    <template v-else>
                      {{ r.c === 0 ? ui.statusSliding : ui.statusPureRolling }}
                    </template>
                  </span>
                </div>

                <div class="grid grid-cols-3 gap-1 font-mono text-[10px]">
                  <div>
                    <span class="text-base-content/60">a:</span>
                    <span class="font-bold ml-0.5">{{ r.a.toFixed(2) }}</span>
                  </div>
                  <div>
                    <span class="text-base-content/60">v:</span>
                    <span class="font-bold text-emerald-600 dark:text-emerald-400 ml-0.5">{{ r.v.toFixed(2) }}</span>
                  </div>
                  <div>
                    <span class="text-base-content/60">ω:</span>
                    <span class="font-bold text-sky-600 dark:text-sky-400 ml-0.5">{{ r.omega.toFixed(1) }}</span>
                  </div>
                  <div>
                    <span class="text-base-content/60">K<sub>tr</sub>:</span>
                    <span class="font-bold ml-0.5">{{ r.kTransRatio.toFixed(0) }}%</span>
                  </div>
                  <div>
                    <span class="text-base-content/60">K<sub>rot</sub>:</span>
                    <span class="font-bold ml-0.5">{{ r.kRotRatio.toFixed(0) }}%</span>
                  </div>
                  <div>
                    <span class="text-base-content/60">μ<sub>min</sub>:</span>
                    <span class="font-bold ml-0.5">{{ r.muMin.toFixed(2) }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Export Full Simulation Logs CSV -->
            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full gap-1.5"
              @click="exportLogsToCSV"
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
import * as CANNON from "cannon-es";
import Chart from "chart.js/auto";
import type { ChartConfiguration } from "chart.js";
import {
  usePolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

type MobilePanelTab = "control" | "chart" | "data";
type RacerId =
  | "block"
  | "solid-sphere"
  | "solid-cylinder"
  | "hollow-sphere"
  | "hollow-hoop";
type FrictionMode = "ideal" | "limited";
type ChartMode = "energy" | "velocity";

interface RacerConfig {
  id: RacerId;
  c: number;
  cLabel: string;
  colorNum: number;
  colorHex: string;
  enabled: boolean;
  mass: number;
  radius: number;
}

interface RacerSimState {
  id: RacerId;
  s: number; // distance along ramp (0 -> rampLength, > rampLength = horizontal runout)
  v: number; // translational speed along track
  a: number; // current linear acceleration
  omega: number; // angular velocity (rad/s)
  phi: number; // accumulated roll angle (rad)
  heatLoss: number; // cumulative frictional thermal energy Q (J)
  isSlipping: boolean;
  finishTime: number | null;
  finishSpeed: number | null;
  rank: number | null;
  frictionForce: number;
  // Energy snapshot
  u: number;
  kTrans: number;
  kRot: number;
  eTotal0: number;
}

interface LogSample {
  t: number;
  racerId: RacerId;
  s: number;
  h: number;
  v: number;
  a: number;
  omega: number;
  u: number;
  kTrans: number;
  kRot: number;
  heatLoss: number;
  isSlipping: boolean;
}

interface VelocitySeriesPoint {
  t: number;
  values: Record<RacerId, number | null>;
}

// =========================================================================
// Constants
// =========================================================================
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const LANE_SPACING = 1.65;
const FLAT_RUNOUT_LEN = 5.5;
const MAX_VELOCITY_POINTS = 140;
const MAX_LOG_SAMPLES = 6000;

// =========================================================================
// i18n
// =========================================================================
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "轉動慣量與斜面滾動賽跑",
        pageSubtitle: "剛體質量分佈、滾動動能與打滑門檻",
        loadingEnv: "正在初始化 3D 賽道與模型…",
        hudTitle: "斜面滾動賽跑",
        hudState: "賽況",
        hudRampLen: "斜面長度",
        stateRunning: "競速中",
        statePaused: "已暫停",
        stateFinished: "全員完賽",
        pause: "暫停",
        resume: "繼續",
        pauseShort: "暫停",
        resumeShort: "繼續",
        startBtn: "重新起跑",
        startShort: "起跑",
        restartTitle: "重置並重新起跑",
        resetCameraTitle: "重置視角",
        helpTitle: "物理原理與操作說明",
        close: "關閉",
        dragResizeTitle: "拖曳調整側欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        rampAngleLabel: "斜面傾角",
        rampHeightLabel: "斜面高度",
        gravityLabel: "重力加速度",
        planetEarth: "地球",
        planetMoon: "月球",
        planetMars: "火星",
        planetJupiter: "木星",
        frictionModeLabel: "摩擦與滾動條件",
        frictionIdeal: "理想純滾動",
        frictionLimited: "有限摩擦（可打滑）",
        muStaticLabel: "靜摩擦係數",
        muKineticLabel: "動摩擦係數",
        muReqHint: (muMin: number) =>
          `空心圓環純滾動需 μs ≥ ${muMin.toFixed(2)}（c=1 時門檻最高）`,
        playbackSpeedLabel: "播放倍率（慢動作）",
        racersLabel: "參賽剛體（可單獨調整 m 與 R）",
        equalBtn: "統一 m,R",
        randomizeBtn: "隨機 m,R",
        equalizeMassRadiusTitle: "全部設為相同質量與半徑",
        randomizeMassRadiusTitle: "隨機設定各選手質量與半徑（驗證結果無關）",
        toggleVelocity: "速度向量",
        toggleFriction: "摩擦力向量",
        legendVelocity: "質心速度 v",
        legendFriction: "靜／動摩擦力 f",
        legendSlip: "打滑熱損耗",
        slippingBanner: (names: string) => `打滑中（滾動不同步）：${names}`,
        statusPureRolling: "純滾動",
        statusSliding: "無摩擦滑動",
        statusSlipping: "打滑中",
        chartEnergy: "能量拆解",
        chartVelocity: "速率 v(t)",
        chartEnergyNote:
          "比較各選手的能量分配：質量越靠外（c 越大），越多位能轉為轉動動能 K_rot，平移動能 K_trans 就越小。",
        chartVelocityNote:
          "斜率即為加速度 a = g sinθ / (1 + c)；觀察相同形狀在任意 m、R 下曲線完全重合。",
        chartAxisEnergy: "能量百分比 / 分配 (% of mgh)",
        chartAxisSpeed: "質心速率 v (m/s)",
        chartAxisTime: "時間 t (s)",
        chartDatasetU: "重力位能 U (%)",
        chartDatasetKt: "平移動能 K_trans (%)",
        chartDatasetKr: "轉動動能 K_rot (%)",
        chartDatasetQ: "摩擦熱能 Q (%)",
        exportChartCsv: "匯出圖表 CSV",
        exportCsv: "匯出完整模擬 CSV",
        shapeBlock: "無摩擦滑塊",
        shapeSolidSphere: "實心球",
        shapeSolidCylinder: "實心圓柱",
        shapeHollowSphere: "空心球殼",
        shapeHollowHoop: "空心圓環",
        shortBlock: "滑塊",
        shortSolidSphere: "實心球",
        shortSolidCylinder: "實心柱",
        shortHollowSphere: "空心球",
        shortHollowHoop: "空心環",
        startBanner: "START",
        finishBanner: "FINISH",
        assetFallback: "部分裝飾 3D 模型載入失敗，已自動切換為幾何替代模型。",
        helpModalTitle: "轉動慣量與斜面滾動賽跑 — 物理說明",
        helpIntro:
          "從同一高度 h 的斜面由靜止釋放不同形狀的剛體，誰會先抵達終點？關鍵不在質量 m 或半徑 R，而在於描述質量分布的轉動慣量係數 c。",
        helpEq1Title: "1. 力學能守恆與轉動慣量係數 c",
        helpEq1Desc:
          "物體同時擁有平移與轉動動能。純滾動（v = ωR）時，總動能與 (1 + c) 成正比，因此 c 越大的物體必須分出越多能量去「自轉」。",
        helpEq2Title: "2. 斜面純滾動加速度與末速",
        helpEq2Desc:
          "注意質量 m 與半徑 R 在聯立方程式中完全消去！因此無論是大實心球還是小實心球、重圓柱還是輕圓柱，加速度與抵達時間完全相同。",
        helpEq3Title: "3. 靜摩擦門檻與打滑機制",
        helpEq3Desc:
          "維持純滾動需要足夠的靜摩擦力提供力矩。若地面靜摩擦係數 μs 小於臨界值，物體將開始打滑（v > ωR），並因動摩擦產生熱能損耗 Q。",
        helpShapeTableTitle: "常見幾何形狀係數與底端動能比例（純滾動）",
        helpColShape: "剛體形狀",
        creditsTitle: "3D 模型授權署名 (CC BY 4.0)",
        creditsDesc:
          "場景輔助道具採用 Polyfork 低多邊形 3D 資產（CC BY 4.0 授權），已於本機託管。",
      }
    : {
        pageTitle: "Rolling & Moment of Inertia",
        pageSubtitle: "Rotational inertia race, energy split & slip threshold",
        loadingEnv: "Initializing 3D track & models…",
        hudTitle: "Rolling Race",
        hudState: "Status",
        hudRampLen: "Ramp Length",
        stateRunning: "Racing",
        statePaused: "Paused",
        stateFinished: "Finished",
        pause: "Pause",
        resume: "Resume",
        pauseShort: "Pause",
        resumeShort: "Play",
        startBtn: "Restart Race",
        startShort: "Restart",
        restartTitle: "Reset to top & start race",
        resetCameraTitle: "Reset camera",
        helpTitle: "Physics & Controls Guide",
        close: "Close",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        rampAngleLabel: "Incline Angle",
        rampHeightLabel: "Ramp Height",
        gravityLabel: "Gravity",
        planetEarth: "Earth",
        planetMoon: "Moon",
        planetMars: "Mars",
        planetJupiter: "Jupiter",
        frictionModeLabel: "Friction & Rolling Regime",
        frictionIdeal: "Pure Rolling",
        frictionLimited: "Finite Friction",
        muStaticLabel: "Static Friction",
        muKineticLabel: "Kinetic Friction",
        muReqHint: (muMin: number) =>
          `Hollow hoop needs μs ≥ ${muMin.toFixed(2)} for pure rolling`,
        playbackSpeedLabel: "Playback Speed",
        racersLabel: "Racers (adjust m & R independently)",
        equalBtn: "Equal m,R",
        randomizeBtn: "Random m,R",
        equalizeMassRadiusTitle: "Set identical mass & radius for all racers",
        randomizeMassRadiusTitle:
          "Randomize mass & radius to prove race outcome is independent of m and R",
        toggleVelocity: "Velocity v",
        toggleFriction: "Friction f",
        legendVelocity: "CoM Velocity v",
        legendFriction: "Friction f",
        legendSlip: "Slipping Heat",
        slippingBanner: (names: string) => `Slipping (v > ωR): ${names}`,
        statusPureRolling: "Pure Roll",
        statusSliding: "Frictionless",
        statusSlipping: "Slipping",
        chartEnergy: "Energy Split",
        chartVelocity: "Speed v(t)",
        chartEnergyNote:
          "Mass farther from the center (larger c) diverts more potential energy into K_rot, leaving less for K_trans.",
        chartVelocityNote:
          "Slope equals acceleration a = g sinθ / (1 + c), completely independent of mass m and radius R.",
        chartAxisEnergy: "Energy Share (% of mgh)",
        chartAxisSpeed: "CoM Speed v (m/s)",
        chartAxisTime: "Time t (s)",
        chartDatasetU: "Potential U (%)",
        chartDatasetKt: "Translational K_trans (%)",
        chartDatasetKr: "Rotational K_rot (%)",
        chartDatasetQ: "Thermal Loss Q (%)",
        exportChartCsv: "Export Chart CSV",
        exportCsv: "Export Full Simulation CSV",
        shapeBlock: "Frictionless Block",
        shapeSolidSphere: "Solid Sphere",
        shapeSolidCylinder: "Solid Cylinder",
        shapeHollowSphere: "Hollow Sphere",
        shapeHollowHoop: "Hollow Hoop",
        shortBlock: "Block",
        shortSolidSphere: "Solid Sph.",
        shortSolidCylinder: "Solid Cyl.",
        shortHollowSphere: "Hollow Sph.",
        shortHollowHoop: "Hoop",
        startBanner: "START",
        finishBanner: "FINISH",
        assetFallback: "Some decorative 3D props fell back to geometric placeholders.",
        helpModalTitle: "Moment of Inertia & Rolling Race — Physics Guide",
        helpIntro:
          "Release different rigid bodies from rest at height h on an incline. Which reaches the bottom first? The winner depends solely on the dimensionless shape factor c, not mass m or radius R.",
        helpEq1Title: "1. Energy Conservation & Shape Factor c",
        helpEq1Desc:
          "Total kinetic energy splits between translation and rotation. For pure rolling (v = ωR), larger c means a larger fraction of mgh is stored in rotation.",
        helpEq2Title: "2. Acceleration & Bottom Speed",
        helpEq2Desc:
          "Both mass m and radius R cancel out completely! A heavy large sphere and a light small sphere tie every time.",
        helpEq3Title: "3. Static Friction Threshold & Slipping",
        helpEq3Desc:
          "Pure rolling requires static friction to supply angular acceleration. When μs is below the threshold, the body slips (v > ωR) and dissipates mechanical energy as heat Q.",
        helpShapeTableTitle: "Shape Factors & Energy Split at Bottom (Pure Rolling)",
        helpColShape: "Shape",
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsDesc:
          "Decorative trackside props are locally hosted CC BY 4.0 low-poly assets from Polyfork.",
      },
);

// =========================================================================
// Reactive State
// =========================================================================
const isClient = ref(false);
const isLoadingAssets = ref(true);
const assetFallbackNotice = ref("");
const showHelpModal = ref(false);
const activeMobileTab = ref<MobilePanelTab>("control");
const sidebarWidth = ref(350);

const isPaused = ref(false);
const simTime = ref(0);
const timeScale = ref(1.0);

const rampAngleDeg = ref(24);
const rampHeight = ref(3.0);
const gravity = ref(9.81);
const frictionMode = ref<FrictionMode>("ideal");
const muStatic = ref(0.25);
const muKinetic = ref(0.18);

const showVelocityVec = ref(true);
const showFrictionVec = ref(true);
const chartMode = ref<ChartMode>("energy");

const racerConfigs = ref<RacerConfig[]>([
  {
    id: "block",
    c: 0,
    cLabel: "0",
    colorNum: 0x38bdf8,
    colorHex: "#38bdf8",
    enabled: true,
    mass: 2.0,
    radius: 0.34,
  },
  {
    id: "solid-sphere",
    c: 2 / 5,
    cLabel: "2/5",
    colorNum: 0xf97316,
    colorHex: "#f97316",
    enabled: true,
    mass: 2.0,
    radius: 0.34,
  },
  {
    id: "solid-cylinder",
    c: 1 / 2,
    cLabel: "1/2",
    colorNum: 0x10b981,
    colorHex: "#10b981",
    enabled: true,
    mass: 2.0,
    radius: 0.34,
  },
  {
    id: "hollow-sphere",
    c: 2 / 3,
    cLabel: "2/3",
    colorNum: 0xa855f7,
    colorHex: "#a855f7",
    enabled: true,
    mass: 2.0,
    radius: 0.34,
  },
  {
    id: "hollow-hoop",
    c: 1,
    cLabel: "1",
    colorNum: 0xf59e0b,
    colorHex: "#f59e0b",
    enabled: true,
    mass: 2.0,
    radius: 0.34,
  },
]);

const racerStates = reactive<Record<RacerId, RacerSimState>>({
  block: createInitialState("block"),
  "solid-sphere": createInitialState("solid-sphere"),
  "solid-cylinder": createInitialState("solid-cylinder"),
  "hollow-sphere": createInitialState("hollow-sphere"),
  "hollow-hoop": createInitialState("hollow-hoop"),
});

function createInitialState(id: RacerId): RacerSimState {
  return {
    id,
    s: 0,
    v: 0,
    a: 0,
    omega: 0,
    phi: 0,
    heatLoss: 0,
    isSlipping: false,
    finishTime: null,
    finishSpeed: null,
    rank: null,
    frictionForce: 0,
    u: 0,
    kTrans: 0,
    kRot: 0,
    eTotal0: 1,
  };
}

const gravityPresets = computed(() => [
  { id: "earth", label: ui.value.planetEarth, g: 9.81 },
  { id: "moon", label: ui.value.planetMoon, g: 1.62 },
  { id: "mars", label: ui.value.planetMars, g: 3.72 },
  { id: "jupiter", label: ui.value.planetJupiter, g: 24.79 },
]);

const rampAngleRad = computed(() => (rampAngleDeg.value * Math.PI) / 180);
const rampLength = computed(() => rampHeight.value / Math.sin(rampAngleRad.value));
const enabledRacerCount = computed(
  () => racerConfigs.value.filter((r) => r.enabled).length,
);
const hoopMuMin = computed(() => (1 / 2) * Math.tan(rampAngleRad.value));

function getRacerName(id: RacerId): string {
  switch (id) {
    case "block":
      return ui.value.shapeBlock;
    case "solid-sphere":
      return ui.value.shapeSolidSphere;
    case "solid-cylinder":
      return ui.value.shapeSolidCylinder;
    case "hollow-sphere":
      return ui.value.shapeHollowSphere;
    case "hollow-hoop":
      return ui.value.shapeHollowHoop;
  }
}

function getRacerShortName(id: RacerId): string {
  switch (id) {
    case "block":
      return ui.value.shortBlock;
    case "solid-sphere":
      return ui.value.shortSolidSphere;
    case "solid-cylinder":
      return ui.value.shortSolidCylinder;
    case "hollow-sphere":
      return ui.value.shortHollowSphere;
    case "hollow-hoop":
      return ui.value.shortHollowHoop;
  }
}

const liveRacers = computed(() => {
  const tanTheta = Math.tan(rampAngleRad.value);
  return racerConfigs.value
    .filter((cfg) => cfg.enabled)
    .map((cfg) => {
      const st = racerStates[cfg.id];
      const kSum = st.kTrans + st.kRot;
      const kTransRatio = kSum > 1e-6 ? (st.kTrans / kSum) * 100 : cfg.c === 0 ? 100 : (1 / (1 + cfg.c)) * 100;
      const kRotRatio = kSum > 1e-6 ? (st.kRot / kSum) * 100 : cfg.c === 0 ? 0 : (cfg.c / (1 + cfg.c)) * 100;
      const muMin = cfg.c === 0 ? 0 : (cfg.c / (1 + cfg.c)) * tanTheta;
      return {
        id: cfg.id,
        c: cfg.c,
        cLabel: cfg.cLabel,
        colorHex: cfg.colorHex,
        name: getRacerName(cfg.id),
        shortName: getRacerShortName(cfg.id),
        ...st,
        kTransRatio,
        kRotRatio,
        muMin,
      };
    });
});

const leaderboardRacers = computed(() => {
  return [...liveRacers.value].sort((a, b) => {
    if (a.rank !== null && b.rank !== null) return a.rank - b.rank;
    if (a.rank !== null) return -1;
    if (b.rank !== null) return 1;
    return b.s - a.s;
  });
});

const allFinished = computed(
  () =>
    liveRacers.value.length > 0 &&
    liveRacers.value.every((r) => r.finishTime !== null),
);

const anySlipping = computed(() =>
  liveRacers.value.some((r) => r.isSlipping && r.finishTime === null),
);

const slippingNamesText = computed(() =>
  liveRacers.value
    .filter((r) => r.isSlipping && r.finishTime === null)
    .map((r) => r.shortName)
    .join(", "),
);

const raceStatusBadge = computed(() => {
  if (allFinished.value) {
    return {
      label: ui.value.stateFinished,
      className: "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40",
    };
  }
  if (isPaused.value) {
    return {
      label: ui.value.statePaused,
      className: "bg-amber-500/20 text-amber-300 border border-amber-400/40",
    };
  }
  return {
    label: ui.value.stateRunning,
    className: "bg-sky-500/20 text-sky-300 border border-sky-400/40",
  };
});

// =========================================================================
// Refs & Three.js / Cannon-es / Chart.js Handles
// =========================================================================
const canvasContainer = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let animFrameId: number | null = null;
let chartInstance: Chart | null = null;

let world: CANNON.World;
const cannonBodies = new Map<RacerId, CANNON.Body>();

// Scene groups
let trackGroup: THREE.Group;
let racersGroup: THREE.Group;
let propsGroup: THREE.Group;
const racerVisuals = new Map<
  RacerId,
  {
    root: THREE.Group;
    spinNode: THREE.Group;
    velArrow: THREE.ArrowHelper;
    fricArrow: THREE.ArrowHelper;
    slipRing: THREE.Mesh;
    laneLabelSprite: THREE.Sprite;
  }
>();
const loadedPolyforkModels: NormalizedPolyforkModel[] = [];
const disposableMaterials: THREE.Material[] = [];
const disposableGeometries: THREE.BufferGeometry[] = [];
const disposableTextures: THREE.Texture[] = [];

// Logs & chart data
const logs: LogSample[] = [];
const velocitySeries: VelocitySeriesPoint[] = [];
let finishCounter = 0;
let frameCounter = 0;
let isResizing = false;

const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

// =========================================================================
// Texture & Label Helpers
// =========================================================================
function createStripedTexture(
  primaryHex: string,
  secondaryHex: string,
  stripes = 6,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const stripeW = canvas.width / (stripes * 2);
  ctx.fillStyle = secondaryHex;
  for (let i = 0; i < stripes * 2; i += 2) {
    ctx.fillRect(i * stripeW, 0, stripeW, canvas.height);
  }

  // Equator / center high-contrast band
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, canvas.height * 0.44, canvas.width, canvas.height * 0.12);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, canvas.height * 0.48, canvas.width, canvas.height * 0.04);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  disposableTextures.push(tex);
  return tex;
}

function createRadialCapTexture(
  primaryHex: string,
  accentHex: string,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const cx = 128;
  const cy = 128;

  ctx.fillStyle = primaryHex;
  ctx.beginPath();
  ctx.arc(cx, cy, 126, 0, Math.PI * 2);
  ctx.fill();

  // Radial spokes so rotation speed is visually obvious
  const spokes = 6;
  for (let i = 0; i < spokes; i++) {
    if (i % 2 === 0) {
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(
        cx,
        cy,
        118,
        (i * Math.PI * 2) / spokes,
        ((i + 1) * Math.PI * 2) / spokes,
      );
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(cx, cy, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 120, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  disposableTextures.push(tex);
  return tex;
}

function createFinishCheckerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const n = 8;
  const sz = canvas.width / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#f8fafc" : "#0f172a";
      ctx.fillRect(x * sz, y * sz, sz, sz);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  disposableTextures.push(tex);
  return tex;
}

function createSpriteBadge(
  text: string,
  subtext = "",
  borderColor = "#38bdf8",
): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 104;
  const ctx = canvas.getContext("2d")!;

  drawBadgeCanvas(ctx, canvas.width, canvas.height, text, subtext, borderColor);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  disposableTextures.push(tex);

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  disposableMaterials.push(mat);

  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.55, 0.5, 1);
  sprite.userData = { canvas, tex, borderColor };
  return sprite;
}

function drawBadgeCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  text: string,
  subtext: string,
  borderColor: string,
) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(4, 4, w - 8, h - 8, 16);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 28px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, subtext ? h * 0.38 : h * 0.5, w - 28);

  if (subtext) {
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 21px ui-monospace, monospace";
    ctx.fillText(subtext, w / 2, h * 0.72, w - 28);
  }
}

function updateSpriteBadge(sprite: THREE.Sprite, text: string, subtext: string) {
  const data = sprite.userData as {
    canvas?: HTMLCanvasElement;
    tex?: THREE.CanvasTexture;
    borderColor?: string;
  };
  if (!data.canvas || !data.tex) return;
  const ctx = data.canvas.getContext("2d");
  if (!ctx) return;
  drawBadgeCanvas(
    ctx,
    data.canvas.width,
    data.canvas.height,
    text,
    subtext,
    data.borderColor ?? "#38bdf8",
  );
  data.tex.needsUpdate = true;
}

// =========================================================================
// 3D Racer Mesh Builders
// =========================================================================
function buildRacerMesh(cfg: RacerConfig): THREE.Group {
  const spinNode = new THREE.Group();
  const r = cfg.radius;

  if (cfg.id === "block") {
    // Ice-blue low-friction block with bottom glide pad
    const w = r * 2.2;
    const h = r * 2.0;
    const d = r * 1.9;
    const bodyGeo = new THREE.BoxGeometry(w, h, d);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.25,
      metalness: 0.15,
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    spinNode.add(bodyMesh);

    const padGeo = new THREE.BoxGeometry(w * 1.04, h * 0.14, d * 1.04);
    const padMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.1,
    });
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.position.y = -h * 0.44;
    spinNode.add(padMesh);
    disposableGeometries.push(bodyGeo, padGeo);
    disposableMaterials.push(bodyMat, padMat);
  } else if (cfg.id === "solid-sphere") {
    const geo = new THREE.SphereGeometry(r, 32, 24);
    const tex = createStripedTexture("#f97316", "#ffedd5", 5);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.38,
      metalness: 0.1,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    spinNode.add(mesh);
    disposableGeometries.push(geo);
    disposableMaterials.push(mat);
  } else if (cfg.id === "solid-cylinder") {
    const widthZ = r * 1.9;
    const sideGeo = new THREE.CylinderGeometry(r, r, widthZ, 32, 1, true);
    sideGeo.rotateX(Math.PI / 2);
    const sideTex = createStripedTexture("#10b981", "#d1fae5", 6);
    const sideMat = new THREE.MeshStandardMaterial({
      map: sideTex,
      roughness: 0.4,
      metalness: 0.12,
    });
    const sideMesh = new THREE.Mesh(sideGeo, sideMat);
    sideMesh.castShadow = true;
    sideMesh.receiveShadow = true;
    spinNode.add(sideMesh);

    const capGeo = new THREE.CircleGeometry(r, 32);
    const capTex = createRadialCapTexture("#059669", "#a7f3d0");
    const capMat = new THREE.MeshStandardMaterial({
      map: capTex,
      roughness: 0.38,
    });
    const frontCap = new THREE.Mesh(capGeo, capMat);
    frontCap.position.z = widthZ / 2 + 0.002;
    const backCap = new THREE.Mesh(capGeo, capMat);
    backCap.rotation.y = Math.PI;
    backCap.position.z = -widthZ / 2 - 0.002;
    spinNode.add(frontCap, backCap);

    disposableGeometries.push(sideGeo, capGeo);
    disposableMaterials.push(sideMat, capMat);
  } else if (cfg.id === "hollow-sphere") {
    // Translucent outer shell + wireframe ribs + empty inner cavity cue
    const outerGeo = new THREE.SphereGeometry(r, 32, 24);
    const outerTex = createStripedTexture("#a855f7", "#f3e8ff", 4);
    const outerMat = new THREE.MeshStandardMaterial({
      map: outerTex,
      transparent: true,
      opacity: 0.62,
      roughness: 0.25,
      metalness: 0.18,
    });
    const outerMesh = new THREE.Mesh(outerGeo, outerMat);
    outerMesh.castShadow = true;
    spinNode.add(outerMesh);

    // Inner thin boundary ring + glowing hollow interior marker
    const innerGeo = new THREE.SphereGeometry(r * 0.82, 20, 14);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x3b0764,
      wireframe: true,
      transparent: true,
      opacity: 0.48,
    });
    const innerWire = new THREE.Mesh(innerGeo, innerMat);
    spinNode.add(innerWire);

    // Equator belt ring so rotation is crisp
    const beltGeo = new THREE.TorusGeometry(r * 1.005, r * 0.06, 10, 32);
    const beltMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.35,
    });
    const belt = new THREE.Mesh(beltGeo, beltMat);
    spinNode.add(belt);

    disposableGeometries.push(outerGeo, innerGeo, beltGeo);
    disposableMaterials.push(outerMat, innerMat, beltMat);
  } else if (cfg.id === "hollow-hoop") {
    // Extruded thin-walled cylindrical hoop along Z so hollow core is unmistakable
    const outerR = r;
    const innerR = r * 0.78;
    const depth = r * 1.65;

    const shape = new THREE.Shape();
    shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    shape.holes.push(hole);

    const hoopGeo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: r * 0.04,
      bevelSize: r * 0.03,
      bevelSegments: 2,
      curveSegments: 36,
    });
    hoopGeo.translate(0, 0, -depth / 2);

    const hoopMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.32,
      metalness: 0.45,
    });
    const hoopMesh = new THREE.Mesh(hoopGeo, hoopMat);
    hoopMesh.castShadow = true;
    hoopMesh.receiveShadow = true;
    spinNode.add(hoopMesh);

    // High-contrast spoke notches on rim so angular rotation is unmistakable
    const notchGeo = new THREE.BoxGeometry(r * 0.14, r * 0.18, depth * 1.05);
    const notchMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.5,
    });
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      const notch = new THREE.Mesh(notchGeo, notchMat);
      notch.position.set(
        Math.cos(ang) * (outerR * 0.94),
        Math.sin(ang) * (outerR * 0.94),
        0,
      );
      notch.rotation.z = ang;
      spinNode.add(notch);
    }

    disposableGeometries.push(hoopGeo, notchGeo);
    disposableMaterials.push(hoopMat, notchMat);
  }

  return spinNode;
}

// =========================================================================
// Three.js & Cannon-es Initialization
// =========================================================================
function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);
  scene.fog = new THREE.FogExp2(0x0b1220, 0.022);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 150);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 4;
  controls.maxDistance = 36;
  controls.maxPolarAngle = Math.PI * 0.485;

  // Lighting
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfffbeb, 1.85);
  sun.position.set(8, 16, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 45;
  sun.shadow.camera.left = -14;
  sun.shadow.camera.right = 14;
  sun.shadow.camera.top = 12;
  sun.shadow.camera.bottom = -12;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.5);
  rimLight.position.set(-10, 6, -8);
  scene.add(rimLight);

  // Ground deck
  const floorGeo = new THREE.PlaneGeometry(80, 60);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.88,
    metalness: 0.1,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  disposableGeometries.push(floorGeo);
  disposableMaterials.push(floorMat);

  const grid = new THREE.GridHelper(60, 60, 0x334155, 0x1e293b);
  grid.position.y = 0.005;
  scene.add(grid);

  trackGroup = new THREE.Group();
  racersGroup = new THREE.Group();
  propsGroup = new THREE.Group();
  scene.add(trackGroup, racersGroup, propsGroup);

  resetCameraView();
}

function initPhysics() {
  world = new CANNON.World();
  world.gravity.set(0, -gravity.value, 0);
  world.broadphase = new CANNON.SAPBroadphase(world);

  const groundBody = new CANNON.Body({
    mass: 0,
    shape: new CANNON.Plane(),
  });
  groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(groundBody);
}

async function loadPolyforkAssets() {
  isLoadingAssets.value = true;
  assetFallbackNotice.value = "";

  const specs = [
    {
      key: "cone",
      url: "/models/polyfork/traffic-cone.glb",
      targetHeight: 0.68,
      fallback: [0.42, 0.68, 0.42, 0xf97316] as const,
    },
    {
      key: "flag",
      url: "/models/polyfork/survey-flag.glb",
      targetHeight: 1.45,
      fallback: [0.18, 1.45, 0.18, 0xef4444] as const,
    },
    {
      key: "guardrail",
      url: "/models/polyfork/guardrail.glb",
      targetLength: 2.2,
      fallback: [2.2, 0.75, 0.25, 0x94a3b8] as const,
    },
    {
      key: "board",
      url: "/models/polyfork/teaching-board.glb",
      targetHeight: 2.1,
      fallback: [1.8, 2.1, 0.4, 0x334155] as const,
    },
    {
      key: "tree",
      url: "/models/polyfork/pine-tree.glb",
      targetHeight: 3.1,
      fallback: [1.2, 3.1, 1.2, 0x15803d] as const,
    },
  ];

  const results = await Promise.allSettled(
    specs.map((s) =>
      loadPolyforkModel(s.url, {
        targetHeight: s.targetHeight,
        targetLength: s.targetLength,
        alignBottomToZero: true,
      }),
    ),
  );

  const assetMap = new Map<string, NormalizedPolyforkModel>();
  let anyFallback = false;

  results.forEach((res, idx) => {
    const spec = specs[idx]!;
    if (res.status === "fulfilled") {
      assetMap.set(spec.key, res.value);
      loadedPolyforkModels.push(res.value);
    } else {
      anyFallback = true;
      const [fw, fh, fd, fc] = spec.fallback;
      const fb = createFallbackModel(fw, fh, fd, fc, true);
      assetMap.set(spec.key, fb);
      loadedPolyforkModels.push(fb);
    }
  });

  if (anyFallback) {
    assetFallbackNotice.value = ui.value.assetFallback;
  }

  placeEnvironmentProps(assetMap);
  isLoadingAssets.value = false;
}

function placeEnvironmentProps(assetMap: Map<string, NormalizedPolyforkModel>) {
  while (propsGroup.children.length > 0) {
    propsGroup.remove(propsGroup.children[0]!);
  }

  const cone = assetMap.get("cone");
  const flag = assetMap.get("flag");
  const guardrail = assetMap.get("guardrail");
  const board = assetMap.get("board");
  const tree = assetMap.get("tree");

  const enabled = racerConfigs.value.filter((r) => r.enabled);
  const totalWidth = Math.max(2.6, enabled.length * LANE_SPACING + 0.8);
  const halfW = totalWidth / 2;

  // Finish line cones & flags at x = 0
  if (cone) {
    for (const zSign of [-1, 1]) {
      const c1 = cone.object.clone();
      c1.position.set(0.15, 0, zSign * (halfW + 0.45));
      propsGroup.add(c1);

      const c2 = cone.object.clone();
      c2.position.set(FLAT_RUNOUT_LEN - 0.35, 0, zSign * (halfW + 0.45));
      propsGroup.add(c2);
    }
  }

  if (flag) {
    for (const zSign of [-1, 1]) {
      const f = flag.object.clone();
      f.position.set(0, 0, zSign * (halfW + 0.95));
      propsGroup.add(f);
    }
  }

  // End-of-runout guardrails at x = FLAT_RUNOUT_LEN
  if (guardrail) {
    const railCount = Math.max(2, Math.ceil(totalWidth / 2.1));
    for (let i = 0; i < railCount; i++) {
      const z = -halfW + ((i + 0.5) * totalWidth) / railCount;
      const g = guardrail.object.clone();
      g.rotation.y = Math.PI / 2;
      g.position.set(FLAT_RUNOUT_LEN + 0.25, 0, z);
      propsGroup.add(g);
    }
  }

  // Teaching board beside the track
  if (board) {
    const b = board.object.clone();
    b.position.set(-1.6, 0, -halfW - 2.3);
    b.rotation.y = 0.3;
    propsGroup.add(b);
  }

  // Background pine trees
  if (tree) {
    const spots: [number, number][] = [
      [-8.5, -halfW - 3.6],
      [-4.2, -halfW - 4.4],
      [2.8, -halfW - 3.9],
      [-6.5, halfW + 4.1],
      [3.5, halfW + 3.8],
    ];
    for (const [tx, tz] of spots) {
      const t = tree.object.clone();
      t.position.set(tx, 0, tz);
      propsGroup.add(t);
    }
  }
}

// =========================================================================
// Track & Racer Scene Builder
// =========================================================================
function clearGroup(group: THREE.Group) {
  while (group.children.length > 0) {
    group.remove(group.children[0]!);
  }
}

function getLaneZ(index: number, count: number): number {
  return (index - (count - 1) / 2) * LANE_SPACING;
}

function rebuildTrackAndRacers() {
  if (!trackGroup || !racersGroup) return;

  clearGroup(trackGroup);
  clearGroup(racersGroup);
  racerVisuals.clear();
  cannonBodies.clear();

  // Recreate Cannon bodies for active racers
  if (world) {
    world.bodies
      .filter((b) => b.mass > 0)
      .forEach((b) => world.removeBody(b));
  }

  const enabled = racerConfigs.value.filter((r) => r.enabled);
  const count = enabled.length;
  const totalWidth = Math.max(2.6, count * LANE_SPACING + 0.8);
  const theta = rampAngleRad.value;
  const L = rampLength.value;
  const h = rampHeight.value;
  const horizLen = L * Math.cos(theta);

  // Ramp wedge (extruded side profile along Z so it rests flush on y = 0)
  const rampShape = new THREE.Shape();
  rampShape.moveTo(-horizLen, 0);
  rampShape.lineTo(0, 0);
  rampShape.lineTo(-horizLen, h);
  rampShape.closePath();

  const wedgeGeo = new THREE.ExtrudeGeometry(rampShape, {
    depth: totalWidth,
    bevelEnabled: false,
  });
  wedgeGeo.translate(0, 0, -totalWidth / 2);

  const wedgeMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.72,
    metalness: 0.15,
  });
  const wedgeMesh = new THREE.Mesh(wedgeGeo, wedgeMat);
  wedgeMesh.receiveShadow = true;
  wedgeMesh.castShadow = true;
  trackGroup.add(wedgeMesh);
  disposableGeometries.push(wedgeGeo);
  disposableMaterials.push(wedgeMat);

  // Ramp sloped surface top deck
  const deckGeo = new THREE.BoxGeometry(L + 0.1, 0.06, totalWidth + 0.04);
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.55,
    metalness: 0.15,
  });
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.set(-horizLen / 2, h / 2, 0);
  deckMesh.rotation.z = -theta;
  deckMesh.receiveShadow = true;
  trackGroup.add(deckMesh);
  disposableGeometries.push(deckGeo);
  disposableMaterials.push(deckMat);

  // Horizontal runout slab from x = 0 to x = FLAT_RUNOUT_LEN
  const runoutGeo = new THREE.BoxGeometry(FLAT_RUNOUT_LEN, 0.06, totalWidth + 0.04);
  const runoutMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.65,
    metalness: 0.1,
  });
  const runoutMesh = new THREE.Mesh(runoutGeo, runoutMat);
  runoutMesh.position.set(FLAT_RUNOUT_LEN / 2, 0.02, 0);
  runoutMesh.receiveShadow = true;
  trackGroup.add(runoutMesh);
  disposableGeometries.push(runoutGeo);
  disposableMaterials.push(runoutMat);

  // Finish line checkered strip at x = 0
  const finishTex = createFinishCheckerTexture();
  const finishGeo = new THREE.PlaneGeometry(0.45, totalWidth);
  const finishMat = new THREE.MeshBasicMaterial({ map: finishTex });
  const finishLine = new THREE.Mesh(finishGeo, finishMat);
  finishLine.rotation.x = -Math.PI / 2;
  finishLine.position.set(0.22, 0.055, 0);
  trackGroup.add(finishLine);
  disposableGeometries.push(finishGeo);
  disposableMaterials.push(finishMat);

  // Side height indicator posts + Start & Finish banners
  const heightPostGeo = new THREE.CylinderGeometry(0.035, 0.035, h, 10);
  const heightPostMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.2,
  });
  const heightPost = new THREE.Mesh(heightPostGeo, heightPostMat);
  heightPost.position.set(-horizLen, h / 2, -totalWidth / 2 - 0.15);
  trackGroup.add(heightPost);
  disposableGeometries.push(heightPostGeo);
  disposableMaterials.push(heightPostMat);

  const startSprite = createSpriteBadge(
    ui.value.startBanner,
    `h = ${h.toFixed(1)} m`,
    "#38bdf8",
  );
  startSprite.position.set(-horizLen, h + 1.15, 0);
  trackGroup.add(startSprite);

  const finishSprite = createSpriteBadge(
    ui.value.finishBanner,
    `θ = ${rampAngleDeg.value.toFixed(0)}°`,
    "#10b981",
  );
  finishSprite.position.set(0.22, 1.35, 0);
  trackGroup.add(finishSprite);

  // Build individual lanes + racers
  enabled.forEach((cfg, idx) => {
    const z = getLaneZ(idx, count);

    // Colored lane stripe along ramp & flat runout
    const stripeRampGeo = new THREE.BoxGeometry(L, 0.015, 0.16);
    const stripeMat = new THREE.MeshStandardMaterial({
      color: cfg.colorNum,
      emissive: cfg.colorNum,
      emissiveIntensity: 0.22,
      roughness: 0.4,
    });
    const stripeRamp = new THREE.Mesh(stripeRampGeo, stripeMat);
    stripeRamp.position.set(-horizLen / 2, h / 2 + 0.032, z);
    stripeRamp.rotation.z = -theta;
    trackGroup.add(stripeRamp);

    const stripeFlatGeo = new THREE.BoxGeometry(FLAT_RUNOUT_LEN, 0.015, 0.16);
    const stripeFlat = new THREE.Mesh(stripeFlatGeo, stripeMat);
    stripeFlat.position.set(FLAT_RUNOUT_LEN / 2, 0.052, z);
    trackGroup.add(stripeFlat);

    // Lane divider line
    if (idx < count - 1) {
      const divZ = z + LANE_SPACING / 2;
      const divGeo = new THREE.BoxGeometry(L, 0.02, 0.03);
      const divMat = new THREE.MeshBasicMaterial({ color: 0x475569 });
      const divRamp = new THREE.Mesh(divGeo, divMat);
      divRamp.position.set(-horizLen / 2, h / 2 + 0.032, divZ);
      divRamp.rotation.z = -theta;
      trackGroup.add(divRamp);
      disposableGeometries.push(divGeo);
      disposableMaterials.push(divMat);
    }

    disposableGeometries.push(stripeRampGeo, stripeFlatGeo);
    disposableMaterials.push(stripeMat);

    // Racer Three.js hierarchy
    const root = new THREE.Group();
    const spinNode = buildRacerMesh(cfg);
    root.add(spinNode);

    const velArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0, 0),
      0.8,
      0x10b981,
      0.22,
      0.12,
    );
    const fricArrow = new THREE.ArrowHelper(
      new THREE.Vector3(-1, 0, 0),
      new THREE.Vector3(0, 0, 0),
      0.6,
      0xf59e0b,
      0.2,
      0.11,
    );
    root.add(velArrow, fricArrow);

    // Slipping glow ring under contact point
    const slipGeo = new THREE.RingGeometry(cfg.radius * 0.65, cfg.radius * 1.15, 24);
    slipGeo.rotateX(-Math.PI / 2);
    const slipMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const slipRing = new THREE.Mesh(slipGeo, slipMat);
    slipRing.visible = false;
    root.add(slipRing);
    disposableGeometries.push(slipGeo);
    disposableMaterials.push(slipMat);

    const laneLabelSprite = createSpriteBadge(
      getRacerShortName(cfg.id),
      `c=${cfg.cLabel}`,
      cfg.colorHex,
    );
    laneLabelSprite.scale.set(1.25, 0.42, 1);
    laneLabelSprite.position.set(0, cfg.radius + 0.58, 0);
    root.add(laneLabelSprite);

    racersGroup.add(root);
    racerVisuals.set(cfg.id, {
      root,
      spinNode,
      velArrow,
      fricArrow,
      slipRing,
      laneLabelSprite,
    });

    // Cannon-es body mirrored with exact physical state
    if (world) {
      const shape =
        cfg.id === "block"
          ? new CANNON.Box(
              new CANNON.Vec3(cfg.radius * 1.1, cfg.radius, cfg.radius * 0.95),
            )
          : new CANNON.Sphere(cfg.radius);
      const body = new CANNON.Body({
        mass: cfg.mass,
        shape,
        linearDamping: 0,
        angularDamping: 0,
      });
      world.addBody(body);
      cannonBodies.set(cfg.id, body);
    }
  });
}

// =========================================================================
// Physics Simulation Step
// =========================================================================
function computeRacerPosition(
  s: number,
  radius: number,
  theta: number,
  L: number,
): { x: number; y: number; slopeAngle: number; hCur: number } {
  if (s <= L) {
    const rem = L - s;
    const xContact = -rem * Math.cos(theta);
    const yContact = rem * Math.sin(theta) + 0.04;
    return {
      x: xContact + radius * Math.sin(theta),
      y: yContact + radius * Math.cos(theta),
      slopeAngle: theta,
      hCur: rem * Math.sin(theta),
    };
  }
  // Smooth blend from inclined normal to horizontal normal over 0.45 m past x = 0
  const d = s - L;
  const blendDist = Math.max(0.25, radius * 1.1);
  const tBlend = Math.min(1, d / blendDist);
  const curSlope = theta * (1 - tBlend);
  const xBase = d;
  const yBase = 0.05;
  return {
    x: xBase + radius * Math.sin(curSlope),
    y: yBase + radius * Math.cos(curSlope),
    slopeAngle: curSlope,
    hCur: 0,
  };
}

function resetRacersState() {
  simTime.value = 0;
  finishCounter = 0;
  logs.length = 0;
  velocitySeries.length = 0;
  frameCounter = 0;

  const g = gravity.value;
  const h = rampHeight.value;

  for (const cfg of racerConfigs.value) {
    const st = racerStates[cfg.id];
    st.s = 0;
    st.v = 0;
    st.a = 0;
    st.omega = 0;
    st.phi = 0;
    st.heatLoss = 0;
    st.isSlipping = false;
    st.finishTime = null;
    st.finishSpeed = null;
    st.rank = null;
    st.frictionForce = 0;
    st.eTotal0 = cfg.mass * g * h;
    st.u = st.eTotal0;
    st.kTrans = 0;
    st.kRot = 0;
  }

  syncThreeAndCannon();
  recordVelocityPoint();
  updateChart();
}

function stepPhysics(dt: number) {
  if (allFinished.value) {
    // Still let objects glide to rest gently on the flat runout even after everyone crosses finish
  }

  const g = gravity.value;
  const theta = rampAngleRad.value;
  const L = rampLength.value;
  const h = rampHeight.value;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const tanT = Math.tan(theta);

  let anyMoving = false;

  for (const cfg of racerConfigs.value) {
    if (!cfg.enabled) continue;
    const st = racerStates[cfg.id];
    const m = cfg.mass;
    const R = cfg.radius;
    const c = cfg.c;
    const I = c * m * R * R;

    if (st.s < L) {
      anyMoving = true;
      let a = 0;
      let alpha = 0;
      let f = 0;
      let slipping = false;

      if (c === 0) {
        // Frictionless block
        a = g * sinT;
        alpha = 0;
        f = 0;
      } else {
        const muMin = (c / (1 + c)) * tanT;
        if (frictionMode.value === "ideal" || muStatic.value >= muMin) {
          // Pure rolling: v = omega * R
          a = (g * sinT) / (1 + c);
          alpha = a / R;
          f = (c / (1 + c)) * m * g * sinT;
          slipping = false;
        } else {
          // Slipping: kinetic friction f_k = mu_k * m * g * cos(theta)
          slipping = true;
          f = muKinetic.value * m * g * cosT;
          a = Math.max(0, g * (sinT - muKinetic.value * cosT));
          alpha = (f * R) / I;
        }
      }

      const prevS = st.s;
      const prevV = st.v;
      const prevT = simTime.value;

      st.a = a;
      st.frictionForce = f;
      st.isSlipping = slipping;

      st.v += a * dt;
      st.s += prevV * dt + 0.5 * a * dt * dt;

      if (c === 0) {
        st.omega = 0;
      } else if (!slipping) {
        st.omega = st.v / R;
        st.phi += st.omega * dt;
      } else {
        st.omega += alpha * dt;
        // Clamp omega if rolling catches up (unlikely on constant slope while accelerating)
        if (st.omega * R > st.v) {
          st.omega = st.v / R;
        }
        st.phi += st.omega * dt;
        const vSlip = Math.max(0, st.v - st.omega * R);
        st.heatLoss += f * vSlip * dt;
      }

      // Check finish line crossing with linear/kinematic interpolation for accurate split time
      if (st.s >= L && st.finishTime === null) {
        const ds = Math.max(1e-9, st.s - prevS);
        const frac = Math.min(1, Math.max(0, (L - prevS) / ds));
        finishCounter += 1;
        st.finishTime = prevT + frac * dt;
        st.finishSpeed = prevV + frac * (st.v - prevV);
        st.rank = finishCounter;
      }
    } else {
      // On horizontal runout (x >= 0): gentle rolling/braking stop before guardrail
      st.isSlipping = false;
      st.frictionForce = 0;
      if (st.v > 0.01) {
        anyMoving = true;
        const distLeft = Math.max(0.1, FLAT_RUNOUT_LEN - 0.55 - (st.s - L));
        const decel = distLeft < 1.5 ? Math.max(2.5, (st.v * st.v) / (2 * distLeft)) : 0.9;
        st.a = -decel;
        st.v = Math.max(0, st.v - decel * dt);
        st.s = Math.min(L + FLAT_RUNOUT_LEN - 0.55, st.s + st.v * dt);
        if (c > 0) {
          st.omega = st.v / R;
          st.phi += st.omega * dt;
        }
      } else {
        st.v = 0;
        st.a = 0;
        st.omega = 0;
      }
    }

    const hCur = st.s < L ? Math.max(0, h - st.s * sinT) : 0;
    st.u = m * g * hCur;
    st.kTrans = 0.5 * m * st.v * st.v;
    st.kRot = 0.5 * I * st.omega * st.omega;
  }

  if (anyMoving) {
    simTime.value += dt;
  }

  // Step Cannon world cleanly
  if (world) {
    world.step(1 / 60, dt, 3);
  }
}

function syncThreeAndCannon() {
  const enabled = racerConfigs.value.filter((r) => r.enabled);
  const count = enabled.length;
  const theta = rampAngleRad.value;
  const L = rampLength.value;

  enabled.forEach((cfg, idx) => {
    const st = racerStates[cfg.id];
    const vis = racerVisuals.get(cfg.id);
    if (!vis) return;

    const z = getLaneZ(idx, count);
    const pos = computeRacerPosition(st.s, cfg.radius, theta, L);

    vis.root.position.set(pos.x, pos.y, z);

    if (cfg.id === "block") {
      vis.spinNode.rotation.set(0, 0, -pos.slopeAngle);
    } else {
      vis.spinNode.rotation.set(0, 0, -st.phi);
    }

    // Velocity vector along track direction
    if (showVelocityVec.value && st.v > 0.05) {
      vis.velArrow.visible = true;
      const dir = new THREE.Vector3(
        Math.cos(pos.slopeAngle),
        -Math.sin(pos.slopeAngle),
        0,
      ).normalize();
      vis.velArrow.setDirection(dir);
      const len = Math.min(2.2, 0.35 + st.v * 0.22);
      vis.velArrow.setLength(len, 0.2, 0.11);
    } else {
      vis.velArrow.visible = false;
    }

    // Friction vector (acts uphill along slope at contact point)
    if (showFrictionVec.value && st.frictionForce > 0.05 && st.s < L) {
      vis.fricArrow.visible = true;
      const contactOffset = new THREE.Vector3(
        -cfg.radius * Math.sin(pos.slopeAngle),
        -cfg.radius * Math.cos(pos.slopeAngle),
        0,
      );
      vis.fricArrow.position.copy(contactOffset);
      const upDir = new THREE.Vector3(
        -Math.cos(pos.slopeAngle),
        Math.sin(pos.slopeAngle),
        0,
      ).normalize();
      vis.fricArrow.setDirection(upDir);
      const fLen = Math.min(1.6, 0.3 + (st.frictionForce / (cfg.mass * gravity.value)) * 1.8);
      vis.fricArrow.setLength(fLen, 0.18, 0.1);
    } else {
      vis.fricArrow.visible = false;
    }

    // Slipping glow ring under contact point
    if (st.isSlipping && st.s < L) {
      vis.slipRing.visible = true;
      vis.slipRing.position.set(
        -cfg.radius * Math.sin(pos.slopeAngle),
        -cfg.radius * Math.cos(pos.slopeAngle) + 0.02,
        0,
      );
      vis.slipRing.rotation.z = -pos.slopeAngle;
    } else {
      vis.slipRing.visible = false;
    }

    // Update lane rank badge
    const sub =
      st.rank !== null && st.finishTime !== null
        ? `#${st.rank} · ${st.finishTime.toFixed(2)}s`
        : st.isSlipping
          ? ui.value.statusSlipping
          : `c=${cfg.cLabel}`;
    updateSpriteBadge(vis.laneLabelSprite, getRacerShortName(cfg.id), sub);

    // Sync Cannon body pose
    const body = cannonBodies.get(cfg.id);
    if (body) {
      body.position.set(pos.x, pos.y, z);
      body.velocity.set(
        st.v * Math.cos(pos.slopeAngle),
        -st.v * Math.sin(pos.slopeAngle),
        0,
      );
      body.angularVelocity.set(0, 0, -st.omega);
    }
  });
}

// =========================================================================
// Logging & CSV Export
// =========================================================================
function logFrame() {
  if (logs.length >= MAX_LOG_SAMPLES) return;
  const theta = rampAngleRad.value;
  const sinT = Math.sin(theta);

  for (const cfg of racerConfigs.value) {
    if (!cfg.enabled) continue;
    const st = racerStates[cfg.id];
    const hCur = st.s < rampLength.value ? Math.max(0, rampHeight.value - st.s * sinT) : 0;
    logs.push({
      t: simTime.value,
      racerId: cfg.id,
      s: st.s,
      h: hCur,
      v: st.v,
      a: st.a,
      omega: st.omega,
      u: st.u,
      kTrans: st.kTrans,
      kRot: st.kRot,
      heatLoss: st.heatLoss,
      isSlipping: st.isSlipping,
    });
  }
}

function recordVelocityPoint() {
  const values: Record<RacerId, number | null> = {
    block: null,
    "solid-sphere": null,
    "solid-cylinder": null,
    "hollow-sphere": null,
    "hollow-hoop": null,
  };
  for (const cfg of racerConfigs.value) {
    if (cfg.enabled) {
      values[cfg.id] = racerStates[cfg.id].v;
    }
  }
  velocitySeries.push({ t: simTime.value, values });
  if (velocitySeries.length > MAX_VELOCITY_POINTS) {
    velocitySeries.shift();
  }
}

function exportLogsToCSV() {
  const header = [
    "time_s",
    "racer_id",
    "distance_m",
    "height_m",
    "speed_m_s",
    "accel_m_s2",
    "omega_rad_s",
    "potential_J",
    "k_trans_J",
    "k_rot_J",
    "heat_loss_J",
    "is_slipping",
  ];
  const rows = logs.map((row) => [
    row.t.toFixed(4),
    row.racerId,
    row.s.toFixed(4),
    row.h.toFixed(4),
    row.v.toFixed(4),
    row.a.toFixed(4),
    row.omega.toFixed(4),
    row.u.toFixed(4),
    row.kTrans.toFixed(4),
    row.kRot.toFixed(4),
    row.heatLoss.toFixed(4),
    row.isSlipping ? "1" : "0",
  ]);
  downloadCSV("rolling-moment-of-inertia-logs.csv", header, rows);
}

function exportChartToCSV() {
  if (chartMode.value === "energy") {
    const header = [
      "racer",
      "c_factor",
      "potential_pct",
      "k_trans_pct",
      "k_rot_pct",
      "heat_loss_pct",
    ];
    const rows = liveRacers.value.map((r) => {
      const denom = Math.max(1e-6, r.eTotal0);
      return [
        r.name,
        r.cLabel,
        ((r.u / denom) * 100).toFixed(2),
        ((r.kTrans / denom) * 100).toFixed(2),
        ((r.kRot / denom) * 100).toFixed(2),
        ((r.heatLoss / denom) * 100).toFixed(2),
      ];
    });
    downloadCSV("rolling-energy-breakdown.csv", header, rows);
  } else {
    const enabled = racerConfigs.value.filter((r) => r.enabled);
    const header = ["time_s", ...enabled.map((r) => `${r.id}_v_m_s`)];
    const rows = velocitySeries.map((pt) => [
      pt.t.toFixed(3),
      ...enabled.map((r) => (pt.values[r.id] ?? 0).toFixed(4)),
    ]);
    downloadCSV("rolling-velocity-vs-time.csv", header, rows);
  }
}

function downloadCSV(filename: string, header: string[], rows: string[][]) {
  const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

// =========================================================================
// Chart.js Setup & Update
// =========================================================================
function initChart() {
  if (!chartCanvasRef.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  const config: ChartConfiguration =
    chartMode.value === "energy"
      ? {
          type: "bar",
          data: {
            labels: [],
            datasets: [
              {
                label: ui.value.chartDatasetKt,
                data: [],
                backgroundColor: "#10b981",
              },
              {
                label: ui.value.chartDatasetKr,
                data: [],
                backgroundColor: "#f59e0b",
              },
              {
                label: ui.value.chartDatasetU,
                data: [],
                backgroundColor: "#38bdf8",
              },
              {
                label: ui.value.chartDatasetQ,
                data: [],
                backgroundColor: "#f43f5e",
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
              x: {
                stacked: true,
                ticks: { font: { size: 10 } },
              },
              y: {
                stacked: true,
                min: 0,
                max: 100,
                title: {
                  display: true,
                  text: ui.value.chartAxisEnergy,
                  font: { size: 10 },
                },
                ticks: { font: { size: 10 } },
              },
            },
            plugins: {
              legend: {
                position: "bottom",
                labels: { boxWidth: 10, font: { size: 10 } },
              },
            },
          },
        }
      : {
          type: "line",
          data: {
            labels: [],
            datasets: racerConfigs.value
              .filter((r) => r.enabled)
              .map((r) => ({
                label: getRacerShortName(r.id),
                data: [],
                borderColor: r.colorHex,
                backgroundColor: r.colorHex,
                borderWidth: 2,
                pointRadius: 0,
                tension: 0.15,
              })),
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
              x: {
                title: {
                  display: true,
                  text: ui.value.chartAxisTime,
                  font: { size: 10 },
                },
                ticks: { maxTicksLimit: 6, font: { size: 10 } },
              },
              y: {
                min: 0,
                title: {
                  display: true,
                  text: ui.value.chartAxisSpeed,
                  font: { size: 10 },
                },
                ticks: { font: { size: 10 } },
              },
            },
            plugins: {
              legend: {
                position: "bottom",
                labels: { boxWidth: 10, font: { size: 10 } },
              },
            },
          },
        };

  chartInstance = new Chart(chartCanvasRef.value, config);
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;

  if (chartMode.value === "energy") {
    const racers = liveRacers.value;
    chartInstance.data.labels = racers.map((r) => r.shortName);
    const ds = chartInstance.data.datasets;
    if (ds.length >= 4) {
      ds[0]!.label = ui.value.chartDatasetKt;
      ds[1]!.label = ui.value.chartDatasetKr;
      ds[2]!.label = ui.value.chartDatasetU;
      ds[3]!.label = ui.value.chartDatasetQ;

      ds[0]!.data = racers.map((r) =>
        Number(((r.kTrans / Math.max(1e-6, r.eTotal0)) * 100).toFixed(1)),
      );
      ds[1]!.data = racers.map((r) =>
        Number(((r.kRot / Math.max(1e-6, r.eTotal0)) * 100).toFixed(1)),
      );
      ds[2]!.data = racers.map((r) =>
        Number(((r.u / Math.max(1e-6, r.eTotal0)) * 100).toFixed(1)),
      );
      ds[3]!.data = racers.map((r) =>
        Number(((r.heatLoss / Math.max(1e-6, r.eTotal0)) * 100).toFixed(1)),
      );
    }
  } else {
    const enabled = racerConfigs.value.filter((r) => r.enabled);
    chartInstance.data.labels = velocitySeries.map((pt) => pt.t.toFixed(2));
    chartInstance.data.datasets = enabled.map((cfg) => ({
      label: getRacerShortName(cfg.id),
      data: velocitySeries.map((pt) => pt.values[cfg.id] ?? 0),
      borderColor: cfg.colorHex,
      backgroundColor: cfg.colorHex,
      borderWidth: 2,
      pointRadius: 0,
      tension: 0.15,
    }));
  }

  chartInstance.update("none");
}

// =========================================================================
// Main Loop & Controls
// =========================================================================
function animate() {
  animFrameId = requestAnimationFrame(animate);
  if (!renderer || !scene || !camera) return;

  if (!isPaused.value) {
    const dt = (1 / 60) * timeScale.value;
    stepPhysics(dt);
    syncThreeAndCannon();

    frameCounter += 1;
    if (frameCounter % 2 === 0) {
      logFrame();
    }
    if (frameCounter % 4 === 0) {
      recordVelocityPoint();
      updateChart();
    }
  }

  controls?.update();
  renderer.render(scene, camera);
}

function resetAndStart() {
  isPaused.value = false;
  rebuildTrackAndRacers();
  resetRacersState();
}

function togglePause() {
  isPaused.value = !isPaused.value;
  if (isPaused.value) {
    updateChart();
  }
}

function setGravityPreset(g: number) {
  gravity.value = g;
  onEnvironmentChange();
}

function setFrictionMode(mode: FrictionMode) {
  frictionMode.value = mode;
  resetAndStart();
}

function onFrictionChange() {
  if (muKinetic.value > muStatic.value) {
    muKinetic.value = muStatic.value;
  }
  resetAndStart();
}

function onEnvironmentChange() {
  if (world) {
    world.gravity.set(0, -gravity.value, 0);
  }
  rebuildTrackAndRacers();
  resetRacersState();
}

function onRacerToggle() {
  rebuildTrackAndRacers();
  resetRacersState();
}

function onRacerDimChange() {
  rebuildTrackAndRacers();
  resetRacersState();
}

function equalizeAllMassRadius() {
  for (const r of racerConfigs.value) {
    r.mass = 2.0;
    r.radius = 0.34;
  }
  rebuildTrackAndRacers();
  resetRacersState();
}

function randomizeMassRadius() {
  for (const r of racerConfigs.value) {
    r.mass = Number((0.8 + Math.random() * 6.5).toFixed(1));
    r.radius = Number((0.24 + Math.random() * 0.22).toFixed(2));
  }
  rebuildTrackAndRacers();
  resetRacersState();
}

function resetCameraView() {
  if (!camera || !controls) return;
  const horizLen = rampLength.value * Math.cos(rampAngleRad.value);
  const targetX = -horizLen * 0.28;
  const targetY = rampHeight.value * 0.34;
  controls.target.set(targetX, targetY, 0);

  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const baseZ = Math.max(10.5, horizLen * 0.85 + 4.5);
  const finalZ = Math.min(controls.maxDistance * 0.9, baseZ * aspectScale);

  camera.position.set(targetX + 2.8, targetY + 4.8, finalZ);
  controls.update();
}

// =========================================================================
// Responsive Sidebar & Window Resize
// =========================================================================
function clampSidebarWidth(raw: number): number {
  if (!import.meta.client) return raw;
  const dynamicMax = Math.max(
    MIN_SIDEBAR_WIDTH,
    Math.min(MAX_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH),
  );
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(dynamicMax, raw));
}

function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing = true;
  document.body.style.cursor = "col-resize";
  window.addEventListener("mousemove", onResize);
  window.addEventListener("mouseup", stopResize);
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
  document.body.style.cursor = "";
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

// =========================================================================
// Watchers & Lifecycle
// =========================================================================
watch(chartMode, async () => {
  await nextTick();
  initChart();
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

watch(locale, () => {
  if (trackGroup) {
    rebuildTrackAndRacers();
    syncThreeAndCannon();
  }
  initChart();
});

onMounted(async () => {
  isClient.value = true;
  await nextTick();
  initThree();
  initPhysics();
  rebuildTrackAndRacers();
  resetRacersState();
  initChart();
  await loadPolyforkAssets();
  window.addEventListener("resize", handleWindowResize);
  animate();
});

onBeforeUnmount(() => {
  if (animFrameId !== null) cancelAnimationFrame(animFrameId);
  stopResize();
  window.removeEventListener("resize", handleWindowResize);

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  for (const model of loadedPolyforkModels) {
    model.dispose();
  }
  for (const g of disposableGeometries) g.dispose();
  for (const m of disposableMaterials) m.dispose();
  for (const t of disposableTextures) t.dispose();

  controls?.dispose();
  renderer?.dispose();
});
</script>

<style scoped>
/* Custom thin scrollbar for sidebar panels */
::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.35);
  border-radius: 9999px;
}
</style>
