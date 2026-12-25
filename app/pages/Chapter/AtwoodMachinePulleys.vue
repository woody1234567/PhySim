<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Pulley & Atwood Canvas -->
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
        <span class="loading loading-spinner loading-md text-emerald-400 mr-2"></span>
        <span class="text-xs sm:text-sm">{{ ui.loadingEnv }}</span>
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact Physics HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[248px]"
        >
          <div
            class="font-bold text-emerald-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon
              name="lucide:arrow-down-up"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4 items-center">
            <span class="text-slate-300">{{ ui.hudState }}</span>
            <span
              class="font-bold px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] whitespace-nowrap"
              :class="systemStateBadge.className"
            >
              {{ systemStateBadge.label }}
            </span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudTension }}</span>
            <span class="font-bold text-sky-300">
              {{ tensionT1.toFixed(2) }} N
              <span
                v-if="Math.abs(tensionT2 - tensionT1) > 0.05"
                class="text-amber-300 text-[10px]"
              >
                / {{ tensionT2.toFixed(2) }} N
              </span>
            </span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudAccel }}</span>
            <span class="font-bold text-emerald-300">
              {{ accel1.toFixed(2) }}
              <span v-if="mechAdvantage > 1" class="text-amber-200">
                / {{ accel2.toFixed(2) }}
              </span>
              m/s²
            </span>
          </div>

          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-cyan-200">
              <span>m<sub>1</sub>g / m<sub>2</sub>g</span>
              <span>
                {{ (mass1 * gravity).toFixed(1) }} / {{ (mass2 * gravity).toFixed(1) }} N
              </span>
            </div>
            <div class="flex justify-between gap-4 text-amber-200">
              <span>v<sub>1</sub> / v<sub>2</sub></span>
              <span>
                {{ vel1.toFixed(2) }} / {{ vel2.toFixed(2) }} m/s
              </span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>{{ ui.hudMA }}</span>
              <span class="font-bold text-white">{{ mechAdvantage }} : 1</span>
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
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border bg-emerald-600/90 text-white border-emerald-400/50 hover:bg-emerald-500"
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
            v-if="limitReached"
            class="flex items-center gap-1.5 rounded-xl bg-amber-950/90 text-amber-200 backdrop-blur-sm px-2.5 py-1.5 text-[10px] sm:text-xs font-mono border border-amber-400/50 shadow-lg"
          >
            <Icon name="lucide:octagon-alert" class="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span>{{ ui.limitStopBanner }}</span>
          </div>
          <div
            v-else-if="isStaticFrictionHeld"
            class="flex items-center gap-1.5 rounded-xl bg-sky-950/90 text-sky-200 backdrop-blur-sm px-2.5 py-1.5 text-[10px] sm:text-xs font-mono border border-sky-400/50 shadow-lg"
          >
            <Icon name="lucide:lock" class="h-3.5 w-3.5 text-sky-400 shrink-0" />
            <span>{{ ui.staticHeldBanner }}</span>
          </div>
        </div>

        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/78 text-slate-100 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] font-mono shadow border border-white/10 flex flex-wrap gap-x-2.5 gap-y-0.5 sm:gap-x-3"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-1 rounded bg-sky-400"></span>
            {{ ui.legendTension }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-1 rounded bg-rose-400"></span>
            {{ ui.legendWeight }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-1 rounded bg-amber-400"></span>
            {{ ui.legendFriction }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-1 rounded bg-emerald-400"></span>
            {{ ui.legendAccel }}
          </span>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog class="modal" :class="{ 'modal-open': showHelpModal }">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6">
          <div class="flex items-center justify-between gap-2 mb-3">
            <h3 class="text-base sm:text-lg font-bold flex items-center gap-2">
              <Icon name="lucide:book-open" class="h-5 w-5 text-emerald-500" />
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
                  :formula="'a = \\frac{m_2 - m_1}{m_1 + m_2 + \\tfrac{1}{2}m_p} g, \\qquad T = \\frac{2 m_1 m_2}{m_1 + m_2} g \\; (m_p=0)'"
                  :inline="false"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpEq1Desc }}</p>
            </div>

            <div class="rounded-xl bg-base-200/80 p-3 border border-base-300 space-y-2">
              <div class="font-bold text-secondary">{{ ui.helpEq2Title }}</div>
              <div class="overflow-x-auto">
                <MathLatex
                  :formula="'\\text{Table: } a = \\frac{m_2 - \\mu_k m_1}{m_1 + m_2 + \\tfrac{1}{2}m_p} g \\quad (m_2 > \\mu_s m_1)'"
                  :inline="false"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpEq2Desc }}</p>
            </div>

            <div class="rounded-xl bg-base-200/80 p-3 border border-base-300 space-y-2">
              <div class="font-bold text-accent">{{ ui.helpEq3Title }}</div>
              <div class="overflow-x-auto">
                <MathLatex
                  :formula="'n T - m_1 g = m_1 a_1, \\quad m_2 g - T = m_2 (n a_1) \\implies a_1 = \\frac{n m_2 - m_1}{m_1 + n^2 m_2} g'"
                  :inline="false"
                />
              </div>
              <p class="text-xs text-base-content/75">{{ ui.helpEq3Desc }}</p>
            </div>

            <div class="rounded-xl bg-base-200/60 p-3 border border-base-300 text-xs space-y-1">
              <div class="font-bold flex items-center gap-1.5">
                <Icon name="lucide:box" class="h-3.5 w-3.5 text-emerald-500" />
                {{ ui.creditsTitle }}
              </div>
              <p class="text-base-content/75">{{ ui.creditsDesc }}</p>
              <ul class="list-disc list-inside text-[11px] text-base-content/70 space-y-0.5">
                <li>Lab Bench, Lab Stool, Teaching Board, Timber Crate, Globe Lamp — Polyfork (CC BY 4.0)</li>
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
            class="h-7 w-7 rounded-lg bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0"
          >
            <Icon name="lucide:arrow-down-up" class="h-4 w-4" />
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
            <!-- Pulley Configuration Selector -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/75 flex items-center gap-1">
                <Icon name="lucide:settings-2" class="h-3.5 w-3.5 text-primary" />
                {{ ui.configLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1">
                <button
                  v-for="cfg in configOptions"
                  :key="cfg.id"
                  type="button"
                  class="btn btn-xs h-8 lg:h-7 min-h-0 px-1.5 text-[10px]"
                  :class="pulleyConfig === cfg.id ? 'btn-primary' : 'btn-outline'"
                  @click="setPulleyConfig(cfg.id)"
                >
                  <span class="truncate">{{ cfg.label }}</span>
                </button>
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                class="btn btn-primary btn-sm lg:btn-xs gap-1"
                @click="resetSimulation"
              >
                <Icon name="lucide:play" class="h-3.5 w-3.5" />
                {{ ui.restartBtn }}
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

            <!-- Classic Exam Presets -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/75 flex items-center gap-1">
                <Icon name="lucide:sparkles" class="h-3.5 w-3.5 text-amber-500" />
                {{ ui.presetsLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1">
                <button
                  v-for="p in presetList"
                  :key="p.id"
                  type="button"
                  class="btn btn-outline btn-xs h-7 lg:h-6 min-h-0 px-1.5 text-[10px] truncate"
                  :class="activePreset === p.id ? 'btn-secondary' : ''"
                  @click="applyPreset(p.id)"
                >
                  {{ p.label }}
                </button>
              </div>
            </div>

            <div class="divider my-0"></div>

            <!-- Mass m1 -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-sky-600 dark:text-sky-400">
                  {{ pulleyConfig === 'table' ? ui.tableMassLabel : ui.mass1Label }} (m<sub>1</sub>)
                </span>
                <span class="font-mono text-[11px] font-bold">
                  {{ mass1.toFixed(1) }} kg
                </span>
              </div>
              <input
                v-model.number="mass1"
                type="range"
                min="0.5"
                max="15.0"
                step="0.5"
                class="range range-info range-sm lg:range-xs w-full"
                @input="onParamChange"
              />
            </div>

            <!-- Mass m2 -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-orange-600 dark:text-orange-400">
                  {{ ui.mass2Label }} (m<sub>2</sub>)
                </span>
                <span class="font-mono text-[11px] font-bold">
                  {{ mass2.toFixed(1) }} kg
                </span>
              </div>
              <input
                v-model.number="mass2"
                type="range"
                min="0.5"
                max="15.0"
                step="0.5"
                class="range range-warning range-sm lg:range-xs w-full"
                @input="onParamChange"
              />
            </div>

            <!-- Tabletop Friction Controls (when config === 'table') -->
            <div
              v-if="pulleyConfig === 'table'"
              class="rounded-lg bg-base-200/75 p-2 border border-base-300 space-y-1.5"
            >
              <div class="text-xs font-semibold text-base-content/80 flex items-center gap-1">
                <Icon name="lucide:layers" class="h-3.5 w-3.5 text-amber-500" />
                {{ ui.tableFrictionTitle }}
              </div>
              <div class="space-y-0.5">
                <div class="flex justify-between text-[10px] font-mono">
                  <span>{{ ui.muStaticLabel }} (μ<sub>s</sub>)</span>
                  <span class="font-bold">{{ muStatic.toFixed(2) }}</span>
                </div>
                <input
                  v-model.number="muStatic"
                  type="range"
                  min="0.00"
                  max="0.80"
                  step="0.02"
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
                  min="0.00"
                  :max="muStatic"
                  step="0.02"
                  class="range range-xs w-full"
                  @input="onFrictionChange"
                />
              </div>
            </div>

            <!-- Pulley Mass (Ideal vs Massive Pulley) -->
            <div
              v-if="pulleyConfig === 'atwood' || pulleyConfig === 'table'"
              class="rounded-lg bg-base-200/60 p-2 border border-base-300 space-y-1"
            >
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-base-content/80">
                  {{ ui.pulleyMassLabel }} (m<sub>p</sub>)
                </span>
                <span class="font-mono text-[11px] font-bold">
                  {{ pulleyMass.toFixed(1) }} kg
                </span>
              </div>
              <input
                v-model.number="pulleyMass"
                type="range"
                min="0.0"
                max="4.0"
                step="0.5"
                class="range range-xs w-full"
                @input="onParamChange"
              />
              <p class="text-[10px] text-base-content/60">
                {{ pulleyMass === 0 ? ui.idealPulleyHint : ui.massivePulleyHint }}
              </p>
            </div>

            <!-- Gravity g -->
            <div class="space-y-1">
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
                @input="onParamChange"
              />
            </div>

            <div class="divider my-0"></div>

            <!-- Free-Body Diagram Vector Toggles -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/75">
                {{ ui.fbdLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <label class="flex items-center justify-between gap-1 cursor-pointer">
                  <span class="text-[11px] flex items-center gap-1 truncate">
                    <span class="inline-block w-2 h-2 rounded-full bg-sky-400"></span>
                    {{ ui.toggleTension }}
                  </span>
                  <input
                    v-model="showTensionVec"
                    type="checkbox"
                    class="checkbox checkbox-info checkbox-xs"
                  />
                </label>
                <label class="flex items-center justify-between gap-1 cursor-pointer">
                  <span class="text-[11px] flex items-center gap-1 truncate">
                    <span class="inline-block w-2 h-2 rounded-full bg-rose-400"></span>
                    {{ ui.toggleWeight }}
                  </span>
                  <input
                    v-model="showWeightVec"
                    type="checkbox"
                    class="checkbox checkbox-error checkbox-xs"
                  />
                </label>
                <label class="flex items-center justify-between gap-1 cursor-pointer">
                  <span class="text-[11px] flex items-center gap-1 truncate">
                    <span class="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
                    {{ ui.toggleAccel }}
                  </span>
                  <input
                    v-model="showAccelVec"
                    type="checkbox"
                    class="checkbox checkbox-success checkbox-xs"
                  />
                </label>
              </div>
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
                :class="chartMode === 'kinematics' ? 'btn-secondary' : 'btn-outline'"
                @click="chartMode = 'kinematics'"
              >
                {{ ui.chartKinematics }}
              </button>
              <button
                type="button"
                class="btn btn-xs h-7 lg:h-6 min-h-0 px-1 text-[10px]"
                :class="chartMode === 'energy' ? 'btn-secondary' : 'btn-outline'"
                @click="chartMode = 'energy'"
              >
                {{ ui.chartEnergy }}
              </button>
            </div>
            <div class="relative h-60 sm:h-64 lg:h-52 w-full">
              <canvas ref="chartCanvasRef"></canvas>
            </div>
            <p class="text-[10px] text-base-content/60 leading-snug">
              {{ chartMode === 'kinematics' ? ui.chartKinNote : ui.chartEnergyNote }}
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
            <div class="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataTension }} (T)
                </div>
                <div class="font-bold text-sky-600 dark:text-sky-400">
                  {{ tensionT1.toFixed(2) }} N
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataAccel }} (a<sub>1</sub> / a<sub>2</sub>)
                </div>
                <div class="font-bold text-emerald-600 dark:text-emerald-400">
                  {{ accel1.toFixed(2) }} / {{ accel2.toFixed(2) }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataSpeed }} (v<sub>1</sub> / v<sub>2</sub>)
                </div>
                <div class="font-bold">
                  {{ vel1.toFixed(2) }} / {{ vel2.toFixed(2) }} m/s
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataDisp }} (s<sub>1</sub> / s<sub>2</sub>)
                </div>
                <div class="font-bold">
                  {{ disp1.toFixed(2) }} / {{ disp2.toFixed(2) }} m
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  |ΔU<sub>g</sub>|
                </div>
                <div class="font-bold text-amber-600 dark:text-amber-400">
                  {{ potentialDrop.toFixed(2) }} J
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  K<sub>tot</sub> + Q
                </div>
                <div class="font-bold text-purple-600 dark:text-purple-400">
                  {{ (totalKE + frictionHeat).toFixed(2) }} J
                </div>
              </div>
            </div>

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
type PulleyConfig = "atwood" | "table" | "movable" | "block-tackle";
type ChartMode = "kinematics" | "energy";
type PresetId = "equal" | "threeToOne" | "tableFriction" | "movableHalf";

interface LogSample {
  t: number;
  config: PulleyConfig;
  s1: number;
  s2: number;
  v1: number;
  v2: number;
  a1: number;
  a2: number;
  T1: number;
  T2: number;
  potentialDrop: number;
  totalKE: number;
  frictionHeat: number;
}

interface KinPoint {
  t: number;
  v1: number;
  v2: number;
  s1: number;
  s2: number;
}

// =========================================================================
// Constants
// =========================================================================
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const PULLEY_Y = 4.65;
const PULLEY_R = 0.36;
const MAX_STROKE = 2.05;
const MAX_CHART_POINTS = 140;
const MAX_LOG_SAMPLES = 5000;

// =========================================================================
// i18n
// =========================================================================
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "滑輪系統與阿特伍德機",
        pageSubtitle: "連結體張力、加速度與機械利益比較",
        loadingEnv: "正在初始化 3D 滑輪實驗台…",
        hudTitle: "滑輪系統",
        hudState: "系統狀態",
        hudTension: "繩張力 T",
        hudAccel: "加速度 a",
        hudMA: "省力倍率 MA",
        stateEquilibrium: "靜力平衡 (a = 0)",
        stateStaticHeld: "靜摩擦鎖定",
        stateMoving: "加速運動中",
        stateLimit: "已達行程終點",
        pause: "暫停",
        resume: "繼續",
        pauseShort: "暫停",
        resumeShort: "繼續",
        restartBtn: "釋放 / 重置",
        resetShort: "重置",
        restartTitle: "回到初始高度重新釋放",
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
        configLabel: "滑輪配置",
        cfgAtwood: "阿特伍德機",
        cfgTable: "桌面水平拖曳",
        cfgMovable: "單動滑輪 (2:1)",
        cfgCompound: "複合滑輪組 (3:1)",
        presetsLabel: "經典題型預設",
        presetEqual: "等重平衡",
        presetThreeToOne: "m₂ = 3m₁",
        presetTableFriction: "桌面摩擦",
        presetMovableHalf: "動滑輪省力",
        mass1Label: "左側重物",
        tableMassLabel: "桌面滑塊",
        mass2Label: "右側砝碼",
        tableFrictionTitle: "桌面摩擦係數",
        muStaticLabel: "靜摩擦係數",
        muKineticLabel: "動摩擦係數",
        pulleyMassLabel: "定滑輪質量",
        idealPulleyHint: "m_p = 0：理想輕滑輪（兩側張力相等）",
        massivePulleyHint: "有質量滑輪：提供轉動加速使兩側張力不同 (T₁ ≠ T₂)",
        gravityLabel: "重力加速度",
        fbdLabel: "隔離體受力圖（FBD 向量）",
        toggleTension: "張力 T",
        toggleWeight: "重力 mg",
        toggleAccel: "加速度 a",
        legendTension: "張力 T",
        legendWeight: "重力 mg",
        legendFriction: "摩擦力 f",
        legendAccel: "加速度 a",
        limitStopBanner: "砝碼已到達行程安全限位（可點擊重置重新釋放）",
        staticHeldBanner: "靜摩擦力足以平衡重力（m₂ ≤ μs m₁），系統保持靜止",
        chartKinematics: "速度 v(t)",
        chartEnergy: "能量轉換",
        chartKinNote:
          "比較 v₁(t) 與 v₂(t)：在 2:1 動滑輪或 3:1 滑輪組中，右側拉繩速度精確為左側負重的 2 倍或 3 倍。",
        chartEnergyNote:
          "比較重力位能淨減少量 |ΔU_g| 與系統獲得的總動能（含滑輪轉動能與摩擦熱損耗 Q）。",
        chartAxisTime: "時間 t (s)",
        chartAxisSpeed: "速率 v (m/s)",
        chartAxisEnergy: "能量 (J)",
        chartBarDrop: "|ΔU_g| 位能減少",
        chartBarK1: "K₁ (m₁)",
        chartBarK2: "K₂ (m₂)",
        chartBarKp: "K_pulley",
        chartBarHeat: "Q 熱耗散",
        exportChartCsv: "匯出圖表 CSV",
        exportCsv: "匯出完整模擬 CSV",
        dataTension: "繩張力",
        dataAccel: "加速度",
        dataSpeed: "瞬時速率",
        dataDisp: "累積位移",
        assetFallback: "部分實驗室裝飾模型載入失敗，已自動切換為幾何替代模型。",
        helpModalTitle: "滑輪系統與阿特伍德機 — 物理說明",
        helpIntro:
          "透過隔離體受力圖（Free-Body Diagram）分析連結體中的繩張力 T 與約束加速度，徹底破解「張力等於重物重量」的迷思！",
        helpEq1Title: "1. 阿特伍德機（Atwood Machine）",
        helpEq1Desc:
          "當 m₂ > m₁ 時，T 嚴格滿足 m₁g < T < m₂g。只有加速度為零時，張力才會等於物重。",
        helpEq2Title: "2. 桌面水平拖曳與靜／動摩擦",
        helpEq2Desc:
          "只有當垂掛物重量 m₂g 大於桌面最大靜摩擦力 μs m₁g 時，系統才會開始移動。",
        helpEq3Title: "3. 動滑輪與複合滑輪組（省力費時原理）",
        helpEq3Desc:
          "若有 n 股繩支撐動滑輪上的負重 m₁，則平衡只需 m₂ = m₁/n，但拉繩位移與速度必須放大 n 倍（s₂ = n·s₁），總功依然守恆。",
        creditsTitle: "3D 模型授權署名 (CC BY 4.0)",
        creditsDesc:
          "場景輔助道具採用 Polyfork 低多邊形 3D 資產（CC BY 4.0 授權），已於本機託管。",
      }
    : {
        pageTitle: "Atwood Machine & Pulleys",
        pageSubtitle: "Coupled tension, acceleration & mechanical advantage",
        loadingEnv: "Initializing 3D pulley apparatus…",
        hudTitle: "Pulley System",
        hudState: "State",
        hudTension: "Tension T",
        hudAccel: "Accel a",
        hudMA: "Mech. Adv.",
        stateEquilibrium: "Equilibrium (a = 0)",
        stateStaticHeld: "Static Friction Held",
        stateMoving: "Accelerating",
        stateLimit: "Travel Limit Reached",
        pause: "Pause",
        resume: "Resume",
        pauseShort: "Pause",
        resumeShort: "Play",
        restartBtn: "Release / Reset",
        resetShort: "Reset",
        restartTitle: "Reset positions & release",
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
        configLabel: "Pulley Configuration",
        cfgAtwood: "Atwood Machine",
        cfgTable: "Tabletop Drag",
        cfgMovable: "Movable Pulley (2:1)",
        cfgCompound: "Compound Tackle (3:1)",
        presetsLabel: "Classic Presets",
        presetEqual: "Equal m₁=m₂",
        presetThreeToOne: "m₂ = 3m₁",
        presetTableFriction: "Table Friction",
        presetMovableHalf: "2:1 Balance",
        mass1Label: "Left Mass",
        tableMassLabel: "Table Block",
        mass2Label: "Right Mass",
        tableFrictionTitle: "Tabletop Friction",
        muStaticLabel: "Static Friction",
        muKineticLabel: "Kinetic Friction",
        pulleyMassLabel: "Pulley Mass",
        idealPulleyHint: "m_p = 0: Ideal massless pulley (T₁ = T₂)",
        massivePulleyHint: "Massive pulley: rotational inertia causes T₁ ≠ T₂",
        gravityLabel: "Gravity",
        fbdLabel: "Free-Body Diagram Vectors",
        toggleTension: "Tension T",
        toggleWeight: "Weight mg",
        toggleAccel: "Accel a",
        legendTension: "Tension T",
        legendWeight: "Weight mg",
        legendFriction: "Friction f",
        legendAccel: "Accel a",
        limitStopBanner: "Stroke limit reached — click Reset to release again.",
        staticHeldBanner: "Static friction holds the block (m₂ ≤ μs m₁).",
        chartKinematics: "Speed v(t)",
        chartEnergy: "Energy Balance",
        chartKinNote:
          "Compare v₁(t) vs v₂(t): in 2:1 or 3:1 pulley systems, the pull mass moves exactly 2× or 3× faster than the lifted load.",
        chartEnergyNote:
          "Verify energy conservation: net gravitational potential drop |ΔU_g| equals total kinetic energy plus frictional heat Q.",
        chartAxisTime: "Time t (s)",
        chartAxisSpeed: "Speed v (m/s)",
        chartAxisEnergy: "Energy (J)",
        chartBarDrop: "|ΔU_g| Drop",
        chartBarK1: "K₁ (m₁)",
        chartBarK2: "K₂ (m₂)",
        chartBarKp: "K_pulley",
        chartBarHeat: "Q Heat",
        exportChartCsv: "Export Chart CSV",
        exportCsv: "Export Full Simulation CSV",
        dataTension: "Tension",
        dataAccel: "Accel (a₁/a₂)",
        dataSpeed: "Speed (v₁/v₂)",
        dataDisp: "Disp. (s₁/s₂)",
        assetFallback: "Some decorative lab props fell back to geometric placeholders.",
        helpModalTitle: "Atwood Machine & Pulley Systems — Physics Guide",
        helpIntro:
          "Use live Free-Body Diagrams (FBD) to compare rope tension T against gravitational weights mg and see why T ≠ m₂g whenever the system accelerates.",
        helpEq1Title: "1. Atwood Machine",
        helpEq1Desc:
          "When m₂ > m₁, tension T lies strictly between m₁g and m₂g. It equals mg only when acceleration is zero.",
        helpEq2Title: "2. Tabletop Block + Hanging Weight",
        helpEq2Desc:
          "Motion begins only when hanging weight m₂g exceeds maximum static friction μs m₁g.",
        helpEq3Title: "3. Movable & Compound Pulleys (Mechanical Advantage)",
        helpEq3Desc:
          "Supporting m₁ with n rope segments cuts required effort force by n, while multiplying rope travel and speed by n.",
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsDesc:
          "Laboratory environment props are locally hosted CC BY 4.0 low-poly assets from Polyfork.",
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
const pulleyConfig = ref<PulleyConfig>("atwood");
const activePreset = ref<PresetId | null>("threeToOne");
const chartMode = ref<ChartMode>("kinematics");

const mass1 = ref(2.0);
const mass2 = ref(6.0);
const pulleyMass = ref(0.0);
const gravity = ref(9.81);
const muStatic = ref(0.35);
const muKinetic = ref(0.25);

const showTensionVec = ref(true);
const showWeightVec = ref(true);
const showAccelVec = ref(true);

// Dynamic state
const s1 = ref(0); // signed displacement (+ means m1 rises or moves right on table)
const s2 = ref(0); // signed displacement (+ means m2 drops)
const v1 = ref(0);
const v2 = ref(0);
const a1 = ref(0);
const a2 = ref(0);
const tensionT1 = ref(0);
const tensionT2 = ref(0);
const frictionForce = ref(0);
const isStaticFrictionHeld = ref(false);
const limitReached = ref(false);
const pulleyAngle = ref(0);

const potentialDrop = ref(0);
const totalKE = ref(0);
const pulleyKE = ref(0);
const frictionHeat = ref(0);

const mechAdvantage = computed(() => {
  if (pulleyConfig.value === "movable") return 2;
  if (pulleyConfig.value === "block-tackle") return 3;
  return 1;
});

const accel1 = computed(() => a1.value);
const accel2 = computed(() => a2.value);
const vel1 = computed(() => v1.value);
const vel2 = computed(() => v2.value);
const disp1 = computed(() => s1.value);
const disp2 = computed(() => s2.value);

const configOptions = computed(() => [
  { id: "atwood" as PulleyConfig, label: ui.value.cfgAtwood },
  { id: "table" as PulleyConfig, label: ui.value.cfgTable },
  { id: "movable" as PulleyConfig, label: ui.value.cfgMovable },
  { id: "block-tackle" as PulleyConfig, label: ui.value.cfgCompound },
]);

const presetList = computed(() => [
  { id: "equal" as PresetId, label: ui.value.presetEqual },
  { id: "threeToOne" as PresetId, label: ui.value.presetThreeToOne },
  { id: "tableFriction" as PresetId, label: ui.value.presetTableFriction },
  { id: "movableHalf" as PresetId, label: ui.value.presetMovableHalf },
]);

const systemStateBadge = computed(() => {
  if (limitReached.value) {
    return {
      label: ui.value.stateLimit,
      className: "bg-amber-500/20 text-amber-300 border border-amber-400/40",
    };
  }
  if (isStaticFrictionHeld.value) {
    return {
      label: ui.value.stateStaticHeld,
      className: "bg-sky-500/20 text-sky-300 border border-sky-400/40",
    };
  }
  if (Math.abs(a1.value) < 1e-4 && Math.abs(v1.value) < 1e-4) {
    return {
      label: ui.value.stateEquilibrium,
      className: "bg-emerald-500/20 text-emerald-300 border border-emerald-400/40",
    };
  }
  return {
    label: ui.value.stateMoving,
    className: "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40",
  };
});

// =========================================================================
// Three.js / Cannon-es / Chart.js Handles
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
let body1: CANNON.Body;
let body2: CANNON.Body;

let rigGroup: THREE.Group;
let propsGroup: THREE.Group;

let mass1Group: THREE.Group;
let mass2Group: THREE.Group;
let movablePulleyGroup: THREE.Group | null = null;
let topPulley1: THREE.Group | null = null;
let topPulley2: THREE.Group | null = null;
let ropeMeshGroup: THREE.Group;

// FBD Arrows
let arrowT1: THREE.ArrowHelper;
let arrowT1ExtraA: THREE.ArrowHelper;
let arrowT1ExtraB: THREE.ArrowHelper;
let arrowW1: THREE.ArrowHelper;
let arrowFric1: THREE.ArrowHelper;
let arrowA1: THREE.ArrowHelper;
let arrowT2: THREE.ArrowHelper;
let arrowW2: THREE.ArrowHelper;
let arrowA2: THREE.ArrowHelper;

const loadedPolyforkModels: NormalizedPolyforkModel[] = [];
const disposableGeometries: THREE.BufferGeometry[] = [];
const disposableMaterials: THREE.Material[] = [];

const logs: LogSample[] = [];
const kinSeries: KinPoint[] = [];
let frameCounter = 0;
let isResizing = false;

const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

// =========================================================================
// 3D Geometry Builders
// =========================================================================
function createPulleyWheel(radius: number, color = 0x94a3b8): THREE.Group {
  const g = new THREE.Group();

  const rimGeo = new THREE.TorusGeometry(radius, 0.055, 12, 36);
  const rimMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.3,
    metalness: 0.72,
  });
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.castShadow = true;
  g.add(rim);

  const hubGeo = new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, 0.14, 20);
  hubGeo.rotateX(Math.PI / 2);
  const hubMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.4,
    metalness: 0.7,
  });
  const hub = new THREE.Mesh(hubGeo, hubMat);
  g.add(hub);

  // Spokes so rotation speed is immediately visible
  const spokeGeo = new THREE.BoxGeometry(radius * 1.9, 0.045, 0.045);
  const spokeMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.4,
    metalness: 0.3,
  });
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(spokeGeo, spokeMat);
    sp.rotation.z = (i * Math.PI) / 3;
    g.add(sp);
  }

  disposableGeometries.push(rimGeo, hubGeo, spokeGeo);
  disposableMaterials.push(rimMat, hubMat, spokeMat);
  return g;
}

function createWeightBox(color: number, sizeScale = 1): THREE.Group {
  const g = new THREE.Group();
  const w = 0.68 * sizeScale;
  const h = 0.62 * sizeScale;
  const d = 0.68 * sizeScale;

  const boxGeo = new THREE.BoxGeometry(w, h, d);
  const boxMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.35,
    metalness: 0.25,
  });
  const mesh = new THREE.Mesh(boxGeo, boxMat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  g.add(mesh);

  // Top hook loop
  const hookGeo = new THREE.TorusGeometry(0.11, 0.025, 8, 16);
  const hookMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.8,
    roughness: 0.25,
  });
  const hook = new THREE.Mesh(hookGeo, hookMat);
  hook.position.y = h / 2 + 0.07;
  g.add(hook);

  disposableGeometries.push(boxGeo, hookGeo);
  disposableMaterials.push(boxMat, hookMat);
  return g;
}

function addRopeSegment(
  parent: THREE.Group,
  pA: THREE.Vector3,
  pB: THREE.Vector3,
  radius = 0.025,
) {
  const dir = new THREE.Vector3().subVectors(pB, pA);
  const len = dir.length();
  if (len < 1e-4) return;
  const geo = new THREE.CylinderGeometry(radius, radius, len, 8);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xfde68a,
    roughness: 0.65,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(pA).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  parent.add(mesh);
  disposableGeometries.push(geo);
  disposableMaterials.push(mat);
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
  camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 120);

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
  controls.maxDistance = 26;
  controls.maxPolarAngle = Math.PI * 0.485;

  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.9);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.8);
  keyLight.position.set(6, 14, 9);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 36;
  keyLight.shadow.camera.left = -9;
  keyLight.shadow.camera.right = 9;
  keyLight.shadow.camera.top = 9;
  keyLight.shadow.camera.bottom = -9;
  scene.add(keyLight);

  const rim = new THREE.DirectionalLight(0x38bdf8, 0.5);
  rim.position.set(-8, 6, -7);
  scene.add(rim);

  const floorGeo = new THREE.PlaneGeometry(60, 60);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.85,
    metalness: 0.12,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  disposableGeometries.push(floorGeo);
  disposableMaterials.push(floorMat);

  const grid = new THREE.GridHelper(40, 40, 0x334155, 0x1e293b);
  grid.position.y = 0.004;
  scene.add(grid);

  rigGroup = new THREE.Group();
  ropeMeshGroup = new THREE.Group();
  propsGroup = new THREE.Group();
  scene.add(rigGroup, ropeMeshGroup, propsGroup);

  // Create FBD Arrows
  arrowT1 = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, 0x38bdf8, 0.22, 0.12);
  arrowT1ExtraA = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, 0x38bdf8, 0.2, 0.11);
  arrowT1ExtraB = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, 0x38bdf8, 0.2, 0.11);
  arrowW1 = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 1, 0xf43f5e, 0.22, 0.12);
  arrowFric1 = new THREE.ArrowHelper(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(), 1, 0xf59e0b, 0.22, 0.12);
  arrowA1 = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, 0x10b981, 0.22, 0.12);

  arrowT2 = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, 0x38bdf8, 0.22, 0.12);
  arrowW2 = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 1, 0xf43f5e, 0.22, 0.12);
  arrowA2 = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 1, 0x10b981, 0.22, 0.12);

  scene.add(
    arrowT1,
    arrowT1ExtraA,
    arrowT1ExtraB,
    arrowW1,
    arrowFric1,
    arrowA1,
    arrowT2,
    arrowW2,
    arrowA2,
  );

  resetCameraView();
}

function initPhysics() {
  world = new CANNON.World();
  world.gravity.set(0, -gravity.value, 0);
  world.broadphase = new CANNON.SAPBroadphase(world);

  body1 = new CANNON.Body({
    mass: mass1.value,
    shape: new CANNON.Box(new CANNON.Vec3(0.34, 0.31, 0.34)),
  });
  body2 = new CANNON.Body({
    mass: mass2.value,
    shape: new CANNON.Box(new CANNON.Vec3(0.34, 0.31, 0.34)),
  });
  world.addBody(body1, body2);
}

async function loadPolyforkAssets() {
  isLoadingAssets.value = true;
  assetFallbackNotice.value = "";

  const specs = [
    {
      key: "bench",
      url: "/models/polyfork/lab-bench.glb",
      targetLength: 2.8,
      fallback: [2.8, 0.9, 0.9, 0x334155] as const,
    },
    {
      key: "stool",
      url: "/models/polyfork/lab-stool.glb",
      targetHeight: 0.72,
      fallback: [0.5, 0.72, 0.5, 0x475569] as const,
    },
    {
      key: "board",
      url: "/models/polyfork/teaching-board.glb",
      targetHeight: 2.1,
      fallback: [1.8, 2.1, 0.4, 0x1e293b] as const,
    },
    {
      key: "lamp",
      url: "/models/polyfork/globe-lamp.glb",
      targetHeight: 2.2,
      fallback: [0.4, 2.2, 0.4, 0xfef08a] as const,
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

  const map = new Map<string, NormalizedPolyforkModel>();
  let anyFallback = false;

  results.forEach((res, idx) => {
    const spec = specs[idx]!;
    if (res.status === "fulfilled") {
      map.set(spec.key, res.value);
      loadedPolyforkModels.push(res.value);
    } else {
      anyFallback = true;
      const [w, h, d, c] = spec.fallback;
      const fb = createFallbackModel(w, h, d, c, true);
      map.set(spec.key, fb);
      loadedPolyforkModels.push(fb);
    }
  });

  if (anyFallback) assetFallbackNotice.value = ui.value.assetFallback;

  const bench = map.get("bench");
  const stool = map.get("stool");
  const board = map.get("board");
  const lamp = map.get("lamp");

  if (bench) {
    const b = bench.object.clone();
    b.position.set(-4.8, 0, -3.2);
    b.rotation.y = 0.35;
    propsGroup.add(b);
  }
  if (stool) {
    const st = stool.object.clone();
    st.position.set(-3.6, 0, -2.5);
    propsGroup.add(st);
  }
  if (board) {
    const bd = board.object.clone();
    bd.position.set(4.5, 0, -3.4);
    bd.rotation.y = -0.35;
    propsGroup.add(bd);
  }
  if (lamp) {
    const l1 = lamp.object.clone();
    l1.position.set(-4.5, 0, 2.8);
    const l2 = lamp.object.clone();
    l2.position.set(4.5, 0, 2.8);
    propsGroup.add(l1, l2);
  }

  isLoadingAssets.value = false;
}

// =========================================================================
// Apparatus Builder
// =========================================================================
function clearGroup(g: THREE.Group) {
  while (g.children.length > 0) {
    g.remove(g.children[0]!);
  }
}

function rebuildApparatus() {
  if (!rigGroup) return;
  clearGroup(rigGroup);
  movablePulleyGroup = null;
  topPulley1 = null;
  topPulley2 = null;

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.65,
  });
  disposableMaterials.push(frameMat);

  const scale1 = 0.72 + Math.cbrt(mass1.value / 15) * 0.45;
  const scale2 = 0.72 + Math.cbrt(mass2.value / 15) * 0.45;

  mass1Group = createWeightBox(0x0ea5e9, scale1);
  mass2Group = createWeightBox(0xf97316, scale2);
  rigGroup.add(mass1Group, mass2Group);

  if (pulleyConfig.value === "table") {
    // Tabletop deck on left + corner pulley at x = 1.6, y = 2.65
    const tableGeo = new THREE.BoxGeometry(5.2, 0.25, 2.1);
    const tableMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.65,
      metalness: 0.15,
    });
    const tableMesh = new THREE.Mesh(tableGeo, tableMat);
    tableMesh.position.set(-1.0, 2.52, 0);
    tableMesh.castShadow = true;
    tableMesh.receiveShadow = true;
    rigGroup.add(tableMesh);

    const legGeo = new THREE.CylinderGeometry(0.09, 0.09, 2.4, 16);
    for (const [lx, lz] of [
      [-3.3, -0.85],
      [-3.3, 0.85],
      [1.3, -0.85],
      [1.3, 0.85],
    ]) {
      const leg = new THREE.Mesh(legGeo, frameMat);
      leg.position.set(lx, 1.2, lz);
      leg.castShadow = true;
      rigGroup.add(leg);
    }

    topPulley1 = createPulleyWheel(PULLEY_R * 0.85, 0x94a3b8);
    topPulley1.position.set(1.85, 2.85, 0);
    rigGroup.add(topPulley1);

    disposableGeometries.push(tableGeo, legGeo);
    disposableMaterials.push(tableMat);
  } else {
    // Gantry frame for hanging pulleys
    const pillarGeo = new THREE.CylinderGeometry(0.09, 0.11, 5.2, 16);
    const leftPillar = new THREE.Mesh(pillarGeo, frameMat);
    leftPillar.position.set(-2.35, 2.6, 0);
    const rightPillar = new THREE.Mesh(pillarGeo, frameMat);
    rightPillar.position.set(2.35, 2.6, 0);
    const beamGeo = new THREE.BoxGeometry(5.1, 0.2, 0.28);
    const topBeam = new THREE.Mesh(beamGeo, frameMat);
    topBeam.position.set(0, 5.15, 0);
    leftPillar.castShadow = true;
    rightPillar.castShadow = true;
    topBeam.castShadow = true;
    rigGroup.add(leftPillar, rightPillar, topBeam);
    disposableGeometries.push(pillarGeo, beamGeo);

    if (pulleyConfig.value === "atwood") {
      topPulley1 = createPulleyWheel(PULLEY_R, 0x94a3b8);
      topPulley1.position.set(0, PULLEY_Y, 0);
      rigGroup.add(topPulley1);
    } else if (pulleyConfig.value === "movable") {
      // Fixed pulley on right + movable pulley on left
      topPulley1 = createPulleyWheel(PULLEY_R, 0x94a3b8);
      topPulley1.position.set(0.36, PULLEY_Y, 0);
      rigGroup.add(topPulley1);

      movablePulleyGroup = createPulleyWheel(PULLEY_R, 0xfbbf24);
      rigGroup.add(movablePulleyGroup);
    } else {
      // 3:1 Compound block & tackle
      topPulley1 = createPulleyWheel(PULLEY_R, 0x94a3b8);
      topPulley1.position.set(0.0, PULLEY_Y, 0);
      topPulley2 = createPulleyWheel(PULLEY_R * 0.85, 0x64748b);
      topPulley2.position.set(0.75, PULLEY_R + 4.3, 0);
      rigGroup.add(topPulley1, topPulley2);

      movablePulleyGroup = createPulleyWheel(PULLEY_R, 0xfbbf24);
      rigGroup.add(movablePulleyGroup);
    }
  }
}

// =========================================================================
// Physics Calculations & Step
// =========================================================================
function computeInstantaneousDynamics() {
  const m1 = mass1.value;
  const m2 = mass2.value;
  const mp = pulleyConfig.value === "atwood" || pulleyConfig.value === "table" ? pulleyMass.value : 0;
  const g = gravity.value;

  if (pulleyConfig.value === "atwood") {
    const a = ((m2 - m1) / (m1 + m2 + 0.5 * mp)) * g;
    const t1 = m1 * (g + a);
    const t2 = m2 * (g - a);
    return {
      a1: a,
      a2: a,
      T1: t1,
      T2: t2,
      fric: 0,
      held: false,
    };
  }

  if (pulleyConfig.value === "table") {
    if (Math.abs(v1.value) < 1e-4 && m2 <= muStatic.value * m1 + 1e-6) {
      return {
        a1: 0,
        a2: 0,
        T1: m2 * g,
        T2: m2 * g,
        fric: m2 * g,
        held: true,
      };
    }
    const fk = muKinetic.value * m1 * g;
    const a = Math.max(0, (m2 * g - fk) / (m1 + m2 + 0.5 * mp));
    const t2 = m2 * (g - a);
    const t1 = m1 * a + fk;
    return {
      a1: a,
      a2: a,
      T1: t1,
      T2: t2,
      fric: fk,
      held: false,
    };
  }

  // Movable (n=2) or Compound Tackle (n=3)
  const n = mechAdvantage.value;
  const a1Val = ((n * m2 - m1) / (m1 + n * n * m2)) * g;
  const a2Val = n * a1Val;
  const t = m2 * (g - a2Val);
  return {
    a1: a1Val,
    a2: a2Val,
    T1: t,
    T2: t,
    fric: 0,
    held: false,
  };
}

function resetSimulation() {
  simTime.value = 0;
  s1.value = 0;
  s2.value = 0;
  v1.value = 0;
  v2.value = 0;
  pulleyAngle.value = 0;
  limitReached.value = false;
  potentialDrop.value = 0;
  totalKE.value = 0;
  pulleyKE.value = 0;
  frictionHeat.value = 0;

  const dyn = computeInstantaneousDynamics();
  a1.value = dyn.a1;
  a2.value = dyn.a2;
  tensionT1.value = dyn.T1;
  tensionT2.value = dyn.T2;
  frictionForce.value = dyn.fric;
  isStaticFrictionHeld.value = dyn.held;

  logs.length = 0;
  kinSeries.length = 0;
  frameCounter = 0;

  if (world) {
    world.gravity.set(0, -gravity.value, 0);
  }

  rebuildApparatus();
  syncVisuals();
  recordKinPoint();
  updateChart();
}

function stepPhysics(dt: number) {
  if (limitReached.value) return;

  const dyn = computeInstantaneousDynamics();
  a1.value = dyn.a1;
  a2.value = dyn.a2;
  tensionT1.value = dyn.T1;
  tensionT2.value = dyn.T2;
  frictionForce.value = dyn.fric;
  isStaticFrictionHeld.value = dyn.held;

  if (!dyn.held) {
    v1.value += dyn.a1 * dt;
    v2.value += dyn.a2 * dt;
    s1.value += v1.value * dt;
    s2.value += v2.value * dt;
    pulleyAngle.value += (v2.value / PULLEY_R) * dt;
    simTime.value += dt;

    if (pulleyConfig.value === "table") {
      frictionHeat.value += dyn.fric * Math.max(0, v1.value) * dt;
    }

    // Limit check
    const maxS2 = MAX_STROKE;
    const maxS1 = pulleyConfig.value === "table" ? 2.8 : MAX_STROKE;
    if (
      Math.abs(s2.value) >= maxS2 ||
      Math.abs(s1.value) >= maxS1
    ) {
      limitReached.value = true;
      v1.value = 0;
      v2.value = 0;
    }
  } else {
    simTime.value += dt;
  }

  // Energy audit
  const g = gravity.value;
  if (pulleyConfig.value === "table") {
    potentialDrop.value = mass2.value * g * s2.value;
  } else {
    potentialDrop.value = mass2.value * g * s2.value - mass1.value * g * s1.value;
  }

  const mp = pulleyConfig.value === "atwood" || pulleyConfig.value === "table" ? pulleyMass.value : 0;
  pulleyKE.value = 0.25 * mp * v2.value * v2.value;
  totalKE.value =
    0.5 * mass1.value * v1.value * v1.value +
    0.5 * mass2.value * v2.value * v2.value +
    pulleyKE.value;

  if (world) {
    world.step(1 / 60, dt, 2);
  }
}

function syncVisuals() {
  if (!mass1Group || !mass2Group) return;

  clearGroup(ropeMeshGroup);

  const g = gravity.value;
  const fScale = 0.035; // arrow length per Newton
  const aScale = 0.16;  // arrow length per m/s^2

  if (pulleyConfig.value === "atwood") {
    const x1 = -PULLEY_R;
    const x2 = PULLEY_R;
    const y1 = 2.4 + s1.value;
    const y2 = 2.4 - s2.value;

    mass1Group.position.set(x1, y1, 0);
    mass2Group.position.set(x2, y2, 0);
    if (topPulley1) topPulley1.rotation.z = -pulleyAngle.value;

    addRopeSegment(ropeMeshGroup, new THREE.Vector3(x1, y1 + 0.35, 0), new THREE.Vector3(x1, PULLEY_Y, 0));
    addRopeSegment(ropeMeshGroup, new THREE.Vector3(x2, y2 + 0.35, 0), new THREE.Vector3(x2, PULLEY_Y, 0));

    updateFBDArrow(arrowT1, showTensionVec.value, new THREE.Vector3(x1, y1 + 0.35, 0.2), new THREE.Vector3(0, 1, 0), tensionT1.value * fScale);
    arrowT1ExtraA.visible = false;
    arrowT1ExtraB.visible = false;
    updateFBDArrow(arrowW1, showWeightVec.value, new THREE.Vector3(x1, y1 - 0.3, 0.2), new THREE.Vector3(0, -1, 0), mass1.value * g * fScale);
    arrowFric1.visible = false;
    updateFBDArrow(arrowA1, showAccelVec.value && Math.abs(a1.value) > 0.02, new THREE.Vector3(x1 - 0.55, y1, 0), new THREE.Vector3(0, Math.sign(a1.value), 0), Math.abs(a1.value) * aScale);

    updateFBDArrow(arrowT2, showTensionVec.value, new THREE.Vector3(x2, y2 + 0.35, 0.2), new THREE.Vector3(0, 1, 0), tensionT2.value * fScale);
    updateFBDArrow(arrowW2, showWeightVec.value, new THREE.Vector3(x2, y2 - 0.3, 0.2), new THREE.Vector3(0, -1, 0), mass2.value * g * fScale);
    updateFBDArrow(arrowA2, showAccelVec.value && Math.abs(a2.value) > 0.02, new THREE.Vector3(x2 + 0.55, y2, 0), new THREE.Vector3(0, -Math.sign(a2.value), 0), Math.abs(a2.value) * aScale);
  } else if (pulleyConfig.value === "table") {
    const x1 = -1.6 + s1.value;
    const y1 = 2.95;
    const x2 = 2.15;
    const y2 = 2.15 - s2.value;

    mass1Group.position.set(x1, y1, 0);
    mass2Group.position.set(x2, y2, 0);
    if (topPulley1) topPulley1.rotation.z = -pulleyAngle.value;

    addRopeSegment(ropeMeshGroup, new THREE.Vector3(x1 + 0.35, y1 + 0.15, 0), new THREE.Vector3(1.85, 3.15, 0));
    addRopeSegment(ropeMeshGroup, new THREE.Vector3(x2, y2 + 0.35, 0), new THREE.Vector3(x2, 2.85, 0));

    updateFBDArrow(arrowT1, showTensionVec.value, new THREE.Vector3(x1 + 0.35, y1 + 0.15, 0.2), new THREE.Vector3(1, 0, 0), tensionT1.value * fScale);
    arrowT1ExtraA.visible = false;
    arrowT1ExtraB.visible = false;
    updateFBDArrow(arrowW1, showWeightVec.value, new THREE.Vector3(x1, y1 - 0.2, 0.25), new THREE.Vector3(0, -1, 0), mass1.value * g * fScale);
    updateFBDArrow(arrowFric1, frictionForce.value > 0.05, new THREE.Vector3(x1 - 0.35, y1 - 0.25, 0.25), new THREE.Vector3(-1, 0, 0), frictionForce.value * fScale);
    updateFBDArrow(arrowA1, showAccelVec.value && Math.abs(a1.value) > 0.02, new THREE.Vector3(x1, y1 + 0.55, 0), new THREE.Vector3(1, 0, 0), Math.abs(a1.value) * aScale);

    updateFBDArrow(arrowT2, showTensionVec.value, new THREE.Vector3(x2, y2 + 0.35, 0.2), new THREE.Vector3(0, 1, 0), tensionT2.value * fScale);
    updateFBDArrow(arrowW2, showWeightVec.value, new THREE.Vector3(x2, y2 - 0.3, 0.2), new THREE.Vector3(0, -1, 0), mass2.value * g * fScale);
    updateFBDArrow(arrowA2, showAccelVec.value && Math.abs(a2.value) > 0.02, new THREE.Vector3(x2 + 0.55, y2, 0), new THREE.Vector3(0, -1, 0), Math.abs(a2.value) * aScale);
  } else if (pulleyConfig.value === "movable") {
    const pulY = 2.6 + s1.value;
    const pulX = -0.36;
    const y1 = pulY - 0.78;
    const x2 = 0.72;
    const y2 = 2.6 - s2.value;

    mass1Group.position.set(pulX, y1, 0);
    mass2Group.position.set(x2, y2, 0);
    if (movablePulleyGroup) {
      movablePulleyGroup.position.set(pulX, pulY, 0);
      movablePulleyGroup.rotation.z = -pulleyAngle.value * 0.5;
    }
    if (topPulley1) topPulley1.rotation.z = -pulleyAngle.value;

    // 2 rope segments supporting movable pulley + 1 drop to m2
    addRopeSegment(ropeMeshGroup, new THREE.Vector3(pulX - PULLEY_R, pulY, 0), new THREE.Vector3(pulX - PULLEY_R, 5.05, 0));
    addRopeSegment(ropeMeshGroup, new THREE.Vector3(pulX + PULLEY_R, pulY, 0), new THREE.Vector3(pulX + PULLEY_R, PULLEY_Y, 0));
    addRopeSegment(ropeMeshGroup, new THREE.Vector3(x2, y2 + 0.35, 0), new THREE.Vector3(x2, PULLEY_Y, 0));
    // Short hanger link from movable pulley axle to m1
    addRopeSegment(ropeMeshGroup, new THREE.Vector3(pulX, pulY, 0), new THREE.Vector3(pulX, y1 + 0.35, 0), 0.03);

    updateFBDArrow(arrowT1, showTensionVec.value, new THREE.Vector3(pulX - PULLEY_R, pulY + 0.2, 0.2), new THREE.Vector3(0, 1, 0), tensionT1.value * fScale);
    updateFBDArrow(arrowT1ExtraA, showTensionVec.value, new THREE.Vector3(pulX + PULLEY_R, pulY + 0.2, 0.2), new THREE.Vector3(0, 1, 0), tensionT1.value * fScale);
    arrowT1ExtraB.visible = false;
    updateFBDArrow(arrowW1, showWeightVec.value, new THREE.Vector3(pulX, y1 - 0.3, 0.2), new THREE.Vector3(0, -1, 0), mass1.value * g * fScale);
    arrowFric1.visible = false;
    updateFBDArrow(arrowA1, showAccelVec.value && Math.abs(a1.value) > 0.02, new THREE.Vector3(pulX - 0.65, y1, 0), new THREE.Vector3(0, Math.sign(a1.value), 0), Math.abs(a1.value) * aScale);

    updateFBDArrow(arrowT2, showTensionVec.value, new THREE.Vector3(x2, y2 + 0.35, 0.2), new THREE.Vector3(0, 1, 0), tensionT2.value * fScale);
    updateFBDArrow(arrowW2, showWeightVec.value, new THREE.Vector3(x2, y2 - 0.3, 0.2), new THREE.Vector3(0, -1, 0), mass2.value * g * fScale);
    updateFBDArrow(arrowA2, showAccelVec.value && Math.abs(a2.value) > 0.02, new THREE.Vector3(x2 + 0.55, y2, 0), new THREE.Vector3(0, -Math.sign(a2.value), 0), Math.abs(a2.value) * aScale);
  } else {
    // 3:1 Compound block & tackle
    const pulY = 2.6 + s1.value;
    const pulX = -0.35;
    const y1 = pulY - 0.78;
    const x2 = 1.08;
    const y2 = 2.6 - s2.value;

    mass1Group.position.set(pulX, y1, 0);
    mass2Group.position.set(x2, y2, 0);
    if (movablePulleyGroup) {
      movablePulleyGroup.position.set(pulX, pulY, 0);
      movablePulleyGroup.rotation.z = -pulleyAngle.value * 0.33;
    }
    if (topPulley1) topPulley1.rotation.z = -pulleyAngle.value * 0.66;
    if (topPulley2) topPulley2.rotation.z = -pulleyAngle.value;

    // 3 supporting strands on movable pulley + final drop to m2
    addRopeSegment(ropeMeshGroup, new THREE.Vector3(pulX - PULLEY_R, pulY, 0), new THREE.Vector3(pulX - PULLEY_R, 5.05, 0));
    addRopeSegment(ropeMeshGroup, new THREE.Vector3(pulX, pulY + 0.1, 0), new THREE.Vector3(0.0, PULLEY_Y, 0));
    addRopeSegment(ropeMeshGroup, new THREE.Vector3(pulX + PULLEY_R, pulY, 0), new THREE.Vector3(0.45, PULLEY_Y, 0));
    addRopeSegment(ropeMeshGroup, new THREE.Vector3(x2, y2 + 0.35, 0), new THREE.Vector3(x2, PULLEY_Y, 0));
    addRopeSegment(ropeMeshGroup, new THREE.Vector3(pulX, pulY, 0), new THREE.Vector3(pulX, y1 + 0.35, 0), 0.03);

    updateFBDArrow(arrowT1, showTensionVec.value, new THREE.Vector3(pulX - PULLEY_R, pulY + 0.2, 0.2), new THREE.Vector3(0, 1, 0), tensionT1.value * fScale);
    updateFBDArrow(arrowT1ExtraA, showTensionVec.value, new THREE.Vector3(pulX, pulY + 0.25, 0.25), new THREE.Vector3(0, 1, 0), tensionT1.value * fScale);
    updateFBDArrow(arrowT1ExtraB, showTensionVec.value, new THREE.Vector3(pulX + PULLEY_R, pulY + 0.2, 0.2), new THREE.Vector3(0, 1, 0), tensionT1.value * fScale);
    updateFBDArrow(arrowW1, showWeightVec.value, new THREE.Vector3(pulX, y1 - 0.3, 0.2), new THREE.Vector3(0, -1, 0), mass1.value * g * fScale);
    arrowFric1.visible = false;
    updateFBDArrow(arrowA1, showAccelVec.value && Math.abs(a1.value) > 0.02, new THREE.Vector3(pulX - 0.65, y1, 0), new THREE.Vector3(0, Math.sign(a1.value), 0), Math.abs(a1.value) * aScale);

    updateFBDArrow(arrowT2, showTensionVec.value, new THREE.Vector3(x2, y2 + 0.35, 0.2), new THREE.Vector3(0, 1, 0), tensionT2.value * fScale);
    updateFBDArrow(arrowW2, showWeightVec.value, new THREE.Vector3(x2, y2 - 0.3, 0.2), new THREE.Vector3(0, -1, 0), mass2.value * g * fScale);
    updateFBDArrow(arrowA2, showAccelVec.value && Math.abs(a2.value) > 0.02, new THREE.Vector3(x2 + 0.55, y2, 0), new THREE.Vector3(0, -Math.sign(a2.value), 0), Math.abs(a2.value) * aScale);
  }

  if (body1 && body2) {
    body1.position.set(mass1Group.position.x, mass1Group.position.y, 0);
    body2.position.set(mass2Group.position.x, mass2Group.position.y, 0);
  }
}

function updateFBDArrow(
  arrow: THREE.ArrowHelper,
  visible: boolean,
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  rawLen: number,
) {
  if (!visible || rawLen < 0.06) {
    arrow.visible = false;
    return;
  }
  arrow.visible = true;
  arrow.position.copy(origin);
  arrow.setDirection(dir.clone().normalize());
  const len = Math.min(2.6, Math.max(0.28, rawLen));
  arrow.setLength(len, 0.2, 0.11);
}

// =========================================================================
// Presets & Parameter Handlers
// =========================================================================
function setPulleyConfig(next: PulleyConfig) {
  pulleyConfig.value = next;
  activePreset.value = null;
  resetSimulation();
}

function applyPreset(id: PresetId) {
  activePreset.value = id;
  if (id === "equal") {
    pulleyConfig.value = "atwood";
    mass1.value = 3.0;
    mass2.value = 3.0;
    pulleyMass.value = 0.0;
  } else if (id === "threeToOne") {
    pulleyConfig.value = "atwood";
    mass1.value = 2.0;
    mass2.value = 6.0;
    pulleyMass.value = 0.0;
  } else if (id === "tableFriction") {
    pulleyConfig.value = "table";
    mass1.value = 4.0;
    mass2.value = 2.5;
    muStatic.value = 0.35;
    muKinetic.value = 0.25;
    pulleyMass.value = 0.0;
  } else if (id === "movableHalf") {
    pulleyConfig.value = "movable";
    mass1.value = 4.0;
    mass2.value = 3.0;
  }
  resetSimulation();
}

function onParamChange() {
  activePreset.value = null;
  resetSimulation();
}

function onFrictionChange() {
  if (muKinetic.value > muStatic.value) {
    muKinetic.value = muStatic.value;
  }
  activePreset.value = null;
  resetSimulation();
}

function togglePause() {
  isPaused.value = !isPaused.value;
  if (isPaused.value) updateChart();
}

// =========================================================================
// Logging & CSV Export
// =========================================================================
function logFrame() {
  if (logs.length >= MAX_LOG_SAMPLES) return;
  logs.push({
    t: simTime.value,
    config: pulleyConfig.value,
    s1: s1.value,
    s2: s2.value,
    v1: v1.value,
    v2: v2.value,
    a1: a1.value,
    a2: a2.value,
    T1: tensionT1.value,
    T2: tensionT2.value,
    potentialDrop: potentialDrop.value,
    totalKE: totalKE.value,
    frictionHeat: frictionHeat.value,
  });
}

function recordKinPoint() {
  kinSeries.push({
    t: simTime.value,
    v1: v1.value,
    v2: v2.value,
    s1: s1.value,
    s2: s2.value,
  });
  if (kinSeries.length > MAX_CHART_POINTS) kinSeries.shift();
}

function exportLogsToCSV() {
  const header = [
    "time_s",
    "config",
    "s1_m",
    "s2_m",
    "v1_m_s",
    "v2_m_s",
    "a1_m_s2",
    "a2_m_s2",
    "T1_N",
    "T2_N",
    "potential_drop_J",
    "total_KE_J",
    "friction_heat_J",
  ];
  const rows = logs.map((r) => [
    r.t.toFixed(4),
    r.config,
    r.s1.toFixed(4),
    r.s2.toFixed(4),
    r.v1.toFixed(4),
    r.v2.toFixed(4),
    r.a1.toFixed(4),
    r.a2.toFixed(4),
    r.T1.toFixed(4),
    r.T2.toFixed(4),
    r.potentialDrop.toFixed(4),
    r.totalKE.toFixed(4),
    r.frictionHeat.toFixed(4),
  ]);
  downloadCSV("atwood-pulleys-logs.csv", header, rows);
}

function exportChartToCSV() {
  if (chartMode.value === "kinematics") {
    const header = ["time_s", "v1_m_s", "v2_m_s"];
    const rows = kinSeries.map((pt) => [
      pt.t.toFixed(3),
      pt.v1.toFixed(4),
      pt.v2.toFixed(4),
    ]);
    downloadCSV("atwood-velocity-vs-time.csv", header, rows);
  } else {
    const k1 = 0.5 * mass1.value * v1.value * v1.value;
    const k2 = 0.5 * mass2.value * v2.value * v2.value;
    const header = ["term", "energy_J"];
    const rows = [
      ["potential_drop", potentialDrop.value.toFixed(4)],
      ["k1", k1.toFixed(4)],
      ["k2", k2.toFixed(4)],
      ["k_pulley", pulleyKE.value.toFixed(4)],
      ["friction_heat", frictionHeat.value.toFixed(4)],
    ];
    downloadCSV("atwood-energy-balance.csv", header, rows);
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
    chartMode.value === "kinematics"
      ? {
          type: "line",
          data: {
            labels: [],
            datasets: [
              {
                label: "v₁ (m₁)",
                data: [],
                borderColor: "#0ea5e9",
                backgroundColor: "#0ea5e9",
                borderWidth: 2.2,
                pointRadius: 0,
              },
              {
                label: "v₂ (m₂)",
                data: [],
                borderColor: "#f97316",
                backgroundColor: "#f97316",
                borderWidth: 2.2,
                pointRadius: 0,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
              x: {
                title: { display: true, text: ui.value.chartAxisTime, font: { size: 10 } },
                ticks: { maxTicksLimit: 6, font: { size: 10 } },
              },
              y: {
                title: { display: true, text: ui.value.chartAxisSpeed, font: { size: 10 } },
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
          type: "bar",
          data: {
            labels: [
              ui.value.chartBarDrop,
              ui.value.chartBarK1,
              ui.value.chartBarK2,
              ui.value.chartBarKp,
              ui.value.chartBarHeat,
            ],
            datasets: [
              {
                label: ui.value.chartAxisEnergy,
                data: [0, 0, 0, 0, 0],
                backgroundColor: [
                  "#f59e0b",
                  "#0ea5e9",
                  "#f97316",
                  "#a855f7",
                  "#f43f5e",
                ],
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false,
            scales: {
              y: {
                beginAtZero: true,
                title: { display: true, text: ui.value.chartAxisEnergy, font: { size: 10 } },
                ticks: { font: { size: 10 } },
              },
              x: {
                ticks: { font: { size: 9 } },
              },
            },
            plugins: {
              legend: { display: false },
            },
          },
        };

  chartInstance = new Chart(chartCanvasRef.value, config);
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;
  if (chartMode.value === "kinematics") {
    chartInstance.data.labels = kinSeries.map((pt) => pt.t.toFixed(2));
    chartInstance.data.datasets[0]!.data = kinSeries.map((pt) => pt.v1);
    chartInstance.data.datasets[1]!.data = kinSeries.map((pt) => pt.v2);
  } else {
    const k1 = 0.5 * mass1.value * v1.value * v1.value;
    const k2 = 0.5 * mass2.value * v2.value * v2.value;
    chartInstance.data.datasets[0]!.data = [
      Number(Math.abs(potentialDrop.value).toFixed(2)),
      Number(k1.toFixed(2)),
      Number(k2.toFixed(2)),
      Number(pulleyKE.value.toFixed(2)),
      Number(frictionHeat.value.toFixed(2)),
    ];
  }
  chartInstance.update("none");
}

// =========================================================================
// Main Loop & Camera & Resize
// =========================================================================
function animate() {
  animFrameId = requestAnimationFrame(animate);
  if (!renderer || !scene || !camera) return;

  if (!isPaused.value) {
    stepPhysics(1 / 60);
    syncVisuals();

    frameCounter += 1;
    if (frameCounter % 2 === 0) logFrame();
    if (frameCounter % 4 === 0) {
      recordKinPoint();
      updateChart();
    }
  }

  controls?.update();
  renderer.render(scene, camera);
}

function resetCameraView() {
  if (!camera || !controls) return;
  controls.target.set(0, 2.7, 0);
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.1, 1.2 / Math.max(0.45, aspect)) : 1;
  const finalZ = Math.min(controls.maxDistance * 0.9, 8.6 * aspectScale);
  camera.position.set(1.8, 3.8, finalZ);
  controls.update();
}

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
  initChart();
});

onMounted(async () => {
  isClient.value = true;
  await nextTick();
  initThree();
  initPhysics();
  resetSimulation();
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

  for (const model of loadedPolyforkModels) model.dispose();
  for (const g of disposableGeometries) g.dispose();
  for (const m of disposableMaterials) m.dispose();

  controls?.dispose();
  renderer?.dispose();
});
</script>

<style scoped>
::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.35);
  border-radius: 9999px;
}
</style>
