<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Simulation Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-sky-200"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
      ></canvas>

      <!-- Loading Overlay -->
      <div
        v-if="!isClient || isLoadingAssets"
        class="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/75 text-slate-100 backdrop-blur-sm"
      >
        <span class="loading loading-spinner loading-md text-sky-400 mr-2"></span>
        <span class="text-xs sm:text-sm">{{ ui.loadingEnv }}</span>
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[235px]"
        >
          <div
            class="font-bold text-sky-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon name="lucide:compass" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4 items-center">
            <span class="text-slate-300">{{ ui.hudStatus }}</span>
            <span
              class="font-bold px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] whitespace-nowrap"
              :class="statusBadge.className"
            >
              {{ statusBadge.label }}
            </span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">v / R / θ</span>
            <span class="font-semibold text-sky-200">
              {{ speed.toFixed(1) }} m/s · {{ radius.toFixed(1) }} m · {{ thetaDeg.toFixed(0) }}°
            </span>
          </div>

          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">a_c / F_c</span>
            <span class="font-semibold text-violet-300">
              {{ phys.acReq.toFixed(2) }} m/s² · {{ phys.FcReq.toFixed(0) }} N
            </span>
          </div>

          <div class="hidden sm:flex justify-between gap-4 pt-1 mt-1 border-t border-white/15">
            <span class="text-slate-300">{{ ui.hudIdealV }}</span>
            <span class="font-semibold text-emerald-300">
              {{ phys.vIdeal.toFixed(2) }} m/s
            </span>
          </div>

          <div
            v-if="mode === 'banked-friction'"
            class="hidden sm:flex justify-between gap-4"
          >
            <span class="text-slate-300">{{ ui.hudSafeRange }}</span>
            <span class="font-semibold text-amber-300">
              {{ phys.vMin.toFixed(1) }} –
              {{ Number.isFinite(phys.vMax) ? phys.vMax.toFixed(1) : "∞" }} m/s
            </span>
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
            <Icon name="lucide:rotate-cw" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.restartShort }}</span>
          </button>

          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/78 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.resetCameraTitle"
            @click="resetCameraView"
          >
            <Icon name="lucide:video" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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

      <!-- Bottom Overlay Bar (Notices + Legend) -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <div class="flex flex-col gap-1 max-w-full sm:max-w-md">
          <div
            v-if="assetFallbackNotice"
            class="pointer-events-auto flex items-center gap-1.5 rounded-xl bg-slate-900/85 text-amber-200 backdrop-blur-sm px-2.5 py-1 text-[10px] sm:text-xs border border-amber-400/30 shadow"
          >
            <Icon name="lucide:info" class="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span>{{ ui.assetFallback }}</span>
          </div>

          <div
            v-if="skidState === 'outward'"
            class="rounded-xl bg-rose-950/90 text-rose-100 backdrop-blur-sm px-3 py-1.5 text-[10px] sm:text-xs border border-rose-400/50 shadow-lg flex items-center gap-1.5"
          >
            <Icon name="lucide:alert-triangle" class="h-4 w-4 text-rose-300 shrink-0" />
            <span>{{ ui.skidOutwardMsg }}</span>
          </div>

          <div
            v-else-if="skidState === 'inward'"
            class="rounded-xl bg-amber-950/90 text-amber-100 backdrop-blur-sm px-3 py-1.5 text-[10px] sm:text-xs border border-amber-400/50 shadow-lg flex items-center gap-1.5"
          >
            <Icon name="lucide:alert-triangle" class="h-4 w-4 text-amber-300 shrink-0" />
            <span>{{ ui.skidInwardMsg }}</span>
          </div>
        </div>

        <!-- Vector Color Legend -->
        <div
          v-if="showFBD"
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-slate-100 backdrop-blur-sm px-2.5 py-1.5 text-[10px] sm:text-[11px] border border-white/10 shadow flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono"
        >
          <span class="flex items-center gap-1">
            <span class="w-2.5 h-2.5 rounded-full bg-rose-500"></span>mg
          </span>
          <span class="flex items-center gap-1">
            <span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>{{ mode === "conical" ? "T" : "N" }}
          </span>
          <span v-if="mode === 'banked-friction'" class="flex items-center gap-1">
            <span class="w-2.5 h-2.5 rounded-full bg-amber-500"></span>f_s
          </span>
          <span class="flex items-center gap-1">
            <span class="w-2.5 h-2.5 rounded-full bg-violet-500"></span>F_c
          </span>
          <span class="flex items-center gap-1">
            <span class="w-2.5 h-2.5 rounded-full bg-sky-400"></span>v
          </span>
        </div>
      </div>

      <!-- Help Modal -->
      <dialog class="modal" :class="{ 'modal-open': showHelpModal }">
        <div
          class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6 bg-base-100 border border-base-300 text-base-content"
        >
          <h3 class="font-bold text-lg sm:text-xl mb-3 flex items-center gap-2">
            <Icon name="lucide:book-open" class="h-5 w-5 text-primary shrink-0" />
            <span>{{ ui.helpTitle }}</span>
          </h3>

          <div
            v-if="isZh"
            class="space-y-4 text-sm leading-relaxed overflow-y-auto max-h-[68dvh] pr-2"
          >
            <section>
              <h4 class="font-bold text-base text-secondary mb-1">
                1. 核心觀念：向心力不是獨立的新力
              </h4>
              <p>
                等速圓周運動需要指向圓心的淨向心力，它永遠由既有實際受力（張力
                <MathLatex formula="T" />、正向力 <MathLatex formula="N" /> 或靜摩擦力
                <MathLatex formula="f_s" />）的水平分力所提供：
              </p>
              <div class="my-2 p-2.5 rounded-lg bg-base-200 overflow-x-auto text-center">
                <MathLatex
                  display
                  formula="a_c = \frac{v^2}{R} = R\omega^2, \qquad F_{c,\text{req}} = m\frac{v^2}{R}"
                />
              </div>
            </section>

            <section>
              <h4 class="font-bold text-base text-secondary mb-1">
                2. 錐動擺與無摩擦傾斜彎道
              </h4>
              <p>
                無論是細繩張力 <MathLatex formula="T" /> 或路面正向力
                <MathLatex formula="N" />，在鉛直方向平衡重量（<MathLatex formula="F\cos\theta = mg" />），
                水平分力則提供向心力（<MathLatex formula="F\sin\theta = mv^2/R" />），兩式相除即得經典關係：
              </p>
              <div class="my-2 p-2.5 rounded-lg bg-base-200 overflow-x-auto text-center">
                <MathLatex
                  display
                  formula="\tan\theta = \frac{v^2}{gR}, \qquad v_{\text{ideal}} = \sqrt{gR\tan\theta}"
                />
              </div>
            </section>

            <section>
              <h4 class="font-bold text-base text-secondary mb-1">
                3. 有摩擦力的水平／傾斜彎道與打滑條件
              </h4>
              <p>
                當路面傾角為 <MathLatex formula="\theta" /> 且靜摩擦係數為
                <MathLatex formula="\mu_s" />（水平路面即 <MathLatex formula="\theta=0^\circ" />）：
              </p>
              <div class="my-2 p-2.5 rounded-lg bg-base-200 overflow-x-auto text-center">
                <MathLatex
                  display
                  formula="N = mg\cos\theta + \frac{mv^2}{R}\sin\theta, \qquad f_s = \frac{mv^2}{R}\cos\theta - mg\sin\theta"
                />
              </div>
              <p>
                當 <MathLatex formula="|f_s| > f_{s,\max} = \mu_s N" /> 時即超過靜摩擦門檻，車輛將沿切線向外甩出（高速）或沿斜面向內滑落（低速陡坡）：
              </p>
              <div class="my-2 p-2.5 rounded-lg bg-base-200 overflow-x-auto text-center">
                <MathLatex
                  display
                  formula="v_{\max} = \sqrt{gR\frac{\tan\theta + \mu_s}{1 - \mu_s\tan\theta}}, \qquad v_{\min} = \sqrt{gR\frac{\tan\theta - \mu_s}{1 + \mu_s\tan\theta}}"
                />
              </div>
            </section>

            <section class="pt-2 border-t border-base-300 text-xs text-base-content/75">
              <h4 class="font-bold text-sm text-base-content mb-1">
                3D 模型素材致謝（CC BY 4.0）
              </h4>
              <p>
                場景中的低多邊形 3D 模型取自
                <a href="https://polyfork.dev" target="_blank" rel="noopener noreferrer" class="link">Polyfork</a>
                （CC BY 4.0）：
                <a href="https://polyfork.dev/asset/boxy-sedan-70s-7d55f7" target="_blank" rel="noopener noreferrer" class="link">Boxy-sedan-70s</a>、
                <a href="https://polyfork.dev/asset/cannonball-f87cdc" target="_blank" rel="noopener noreferrer" class="link">Cannonball</a>、
                <a href="https://polyfork.dev/asset/traffic-cone-33e81e" target="_blank" rel="noopener noreferrer" class="link">Traffic Cone</a>、
                <a href="https://polyfork.dev/asset/guardrail-d3bd42" target="_blank" rel="noopener noreferrer" class="link">Guardrail</a>、
                <a href="https://polyfork.dev/asset/street-lamp-136745" target="_blank" rel="noopener noreferrer" class="link">Street Lamp</a>、
                <a href="https://polyfork.dev/asset/pine-tree-3ea075" target="_blank" rel="noopener noreferrer" class="link">Pine Tree</a>、
                <a href="https://polyfork.dev/asset/survey-flag-fa500f" target="_blank" rel="noopener noreferrer" class="link">Survey Flag</a>、
                <a href="https://polyfork.dev/asset/display-plinth-7360f7" target="_blank" rel="noopener noreferrer" class="link">Display Plinth</a>、
                <a href="https://polyfork.dev/asset/teaching-board-7ba611" target="_blank" rel="noopener noreferrer" class="link">Teaching Board</a>。
              </p>
            </section>
          </div>

          <div
            v-else
            class="space-y-4 text-sm leading-relaxed overflow-y-auto max-h-[68dvh] pr-2"
          >
            <section>
              <h4 class="font-bold text-base text-secondary mb-1">
                1. Core Concept: Centripetal Force Is Not a Separate Force
              </h4>
              <p>
                Uniform circular motion requires a net center-seeking force supplied by the horizontal
                components of real forces — tension <MathLatex formula="T" />, normal force
                <MathLatex formula="N" />, and static friction <MathLatex formula="f_s" />:
              </p>
              <div class="my-2 p-2.5 rounded-lg bg-base-200 overflow-x-auto text-center">
                <MathLatex
                  display
                  formula="a_c = \frac{v^2}{R} = R\omega^2, \qquad F_{c,\text{req}} = m\frac{v^2}{R}"
                />
              </div>
            </section>

            <section>
              <h4 class="font-bold text-base text-secondary mb-1">
                2. Conical Pendulum &amp; Frictionless Banked Curve
              </h4>
              <p>
                In both systems, the vertical component balances gravity
                (<MathLatex formula="F\cos\theta = mg" />) while the horizontal component supplies
                centripetal force (<MathLatex formula="F\sin\theta = mv^2/R" />):
              </p>
              <div class="my-2 p-2.5 rounded-lg bg-base-200 overflow-x-auto text-center">
                <MathLatex
                  display
                  formula="\tan\theta = \frac{v^2}{gR}, \qquad v_{\text{ideal}} = \sqrt{gR\tan\theta}"
                />
              </div>
            </section>

            <section>
              <h4 class="font-bold text-base text-secondary mb-1">
                3. Flat / Banked Curve with Static Friction
              </h4>
              <p>
                For a road banked at angle <MathLatex formula="\theta" /> with static friction
                coefficient <MathLatex formula="\mu_s" /> (flat curve when
                <MathLatex formula="\theta = 0^\circ" />):
              </p>
              <div class="my-2 p-2.5 rounded-lg bg-base-200 overflow-x-auto text-center">
                <MathLatex
                  display
                  formula="N = mg\cos\theta + \frac{mv^2}{R}\sin\theta, \qquad f_s = \frac{mv^2}{R}\cos\theta - mg\sin\theta"
                />
              </div>
              <p>
                When <MathLatex formula="|f_s| > f_{s,\max} = \mu_s N" />, traction breaks and the
                vehicle skids tangentially outward (too fast) or slides inward down the bank (too slow):
              </p>
              <div class="my-2 p-2.5 rounded-lg bg-base-200 overflow-x-auto text-center">
                <MathLatex
                  display
                  formula="v_{\max} = \sqrt{gR\frac{\tan\theta + \mu_s}{1 - \mu_s\tan\theta}}, \qquad v_{\min} = \sqrt{gR\frac{\tan\theta - \mu_s}{1 + \mu_s\tan\theta}}"
                />
              </div>
            </section>

            <section class="pt-2 border-t border-base-300 text-xs text-base-content/75">
              <h4 class="font-bold text-sm text-base-content mb-1">
                3D Asset Credits (CC BY 4.0)
              </h4>
              <p>
                Low-poly static meshes from
                <a href="https://polyfork.dev" target="_blank" rel="noopener noreferrer" class="link">Polyfork</a>
                (CC BY 4.0):
                <a href="https://polyfork.dev/asset/boxy-sedan-70s-7d55f7" target="_blank" rel="noopener noreferrer" class="link">Boxy-sedan-70s</a>,
                <a href="https://polyfork.dev/asset/cannonball-f87cdc" target="_blank" rel="noopener noreferrer" class="link">Cannonball</a>,
                <a href="https://polyfork.dev/asset/traffic-cone-33e81e" target="_blank" rel="noopener noreferrer" class="link">Traffic Cone</a>,
                <a href="https://polyfork.dev/asset/guardrail-d3bd42" target="_blank" rel="noopener noreferrer" class="link">Guardrail</a>,
                <a href="https://polyfork.dev/asset/street-lamp-136745" target="_blank" rel="noopener noreferrer" class="link">Street Lamp</a>,
                <a href="https://polyfork.dev/asset/pine-tree-3ea075" target="_blank" rel="noopener noreferrer" class="link">Pine Tree</a>,
                <a href="https://polyfork.dev/asset/survey-flag-fa500f" target="_blank" rel="noopener noreferrer" class="link">Survey Flag</a>,
                <a href="https://polyfork.dev/asset/display-plinth-7360f7" target="_blank" rel="noopener noreferrer" class="link">Display Plinth</a>,
                <a href="https://polyfork.dev/asset/teaching-board-7ba611" target="_blank" rel="noopener noreferrer" class="link">Teaching Board</a>.
              </p>
            </section>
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
        <div class="min-w-0">
          <h1 class="text-sm font-bold truncate">{{ ui.title }}</h1>
          <p class="text-[11px] text-base-content/65 truncate">{{ ui.subtitle }}</p>
        </div>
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
          :class="activeMobileTab === 'control' ? 'grid' : 'hidden lg:grid'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Scene Mode Selector -->
            <div class="form-control">
              <label class="label py-1">
                <span class="label-text text-xs font-semibold">{{ ui.modeLabel }}</span>
              </label>
              <select
                v-model="mode"
                class="select select-bordered select-sm lg:select-xs w-full"
                @change="onModeChange"
              >
                <option value="conical">{{ ui.modeConical }}</option>
                <option value="frictionless-bank">{{ ui.modeFrictionless }}</option>
                <option value="banked-friction">{{ ui.modeFriction }}</option>
              </select>
            </div>

            <!-- Quick Presets -->
            <div class="flex flex-wrap gap-1">
              <button
                type="button"
                class="btn btn-outline btn-xs h-7 lg:h-6 min-h-0 flex-1"
                @click="applyPreset('ideal')"
              >
                {{ ui.presetIdeal }}
              </button>
              <button
                v-if="mode === 'banked-friction'"
                type="button"
                class="btn btn-outline btn-xs h-7 lg:h-6 min-h-0 flex-1"
                @click="applyPreset('flat')"
              >
                {{ ui.presetFlat }}
              </button>
              <button
                v-if="mode !== 'conical'"
                type="button"
                class="btn btn-outline btn-error btn-xs h-7 lg:h-6 min-h-0 flex-1"
                @click="applyPreset('skid')"
              >
                {{ ui.presetSkid }}
              </button>
            </div>

            <!-- Speed v -->
            <div>
              <div class="flex justify-between text-xs mb-1">
                <span class="font-medium">{{ ui.speedLabel }}</span>
                <span class="font-mono font-bold text-sky-600">{{ speed.toFixed(1) }} m/s</span>
              </div>
              <input
                v-model.number="speed"
                type="range"
                :min="mode === 'conical' ? 1.0 : 2.0"
                :max="mode === 'conical' ? 14.0 : 35.0"
                step="0.5"
                class="range range-info range-sm lg:range-xs w-full"
                @input="onParameterChange"
              />
            </div>

            <!-- Radius R -->
            <div>
              <div class="flex justify-between text-xs mb-1">
                <span class="font-medium">{{ ui.radiusLabel }}</span>
                <span class="font-mono font-bold text-primary">{{ radius.toFixed(1) }} m</span>
              </div>
              <input
                v-model.number="radius"
                type="range"
                :min="mode === 'conical' ? 1.5 : 8.0"
                :max="mode === 'conical' ? 6.0 : 24.0"
                step="0.5"
                class="range range-primary range-sm lg:range-xs w-full"
                @input="onGeometryChange"
              />
            </div>

            <!-- Angle theta -->
            <div>
              <div class="flex justify-between text-xs mb-1">
                <span class="font-medium">
                  {{ mode === "conical" ? ui.coneAngleLabel : ui.bankAngleLabel }}
                </span>
                <span class="font-mono font-bold text-secondary">
                  {{ thetaDeg.toFixed(0) }}°
                  <span v-if="mode === 'conical'" class="text-[10px] text-base-content/60 font-normal">
                    ({{ ui.idealShort }} {{ phys.thetaEqDeg.toFixed(1) }}°)
                  </span>
                </span>
              </div>
              <input
                v-model.number="thetaDeg"
                type="range"
                :min="mode === 'conical' ? 10 : 0"
                :max="mode === 'conical' ? 75 : 45"
                step="1"
                class="range range-secondary range-sm lg:range-xs w-full"
                @input="onGeometryChange"
              />
            </div>

            <!-- Static Friction Coefficient mu_s -->
            <div v-if="mode === 'banked-friction'">
              <div class="flex justify-between text-xs mb-1">
                <span class="font-medium">{{ ui.muLabel }}</span>
                <span class="font-mono font-bold text-warning">{{ muS.toFixed(2) }}</span>
              </div>
              <input
                v-model.number="muS"
                type="range"
                min="0"
                max="1.2"
                step="0.05"
                class="range range-warning range-sm lg:range-xs w-full"
                @input="onParameterChange"
              />
            </div>

            <!-- Mass m -->
            <div>
              <div class="flex justify-between text-xs mb-1">
                <span class="font-medium">{{ ui.massLabel }}</span>
                <span class="font-mono font-bold">
                  {{ mass.toFixed(mode === "conical" ? 1 : 0) }} kg
                </span>
              </div>
              <input
                v-model.number="mass"
                type="range"
                :min="mode === 'conical' ? 0.5 : 500"
                :max="mode === 'conical' ? 10.0 : 2500"
                :step="mode === 'conical' ? 0.5 : 100"
                class="range range-sm lg:range-xs w-full"
                @input="onParameterChange"
              />
            </div>

            <!-- Visual Toggles -->
            <div class="space-y-1.5 pt-1 border-t border-base-300">
              <label class="flex items-center justify-between cursor-pointer text-xs">
                <span>{{ ui.showFBDLabel }}</span>
                <input v-model="showFBD" type="checkbox" class="toggle toggle-primary toggle-xs" @change="updateVectorsVisibility" />
              </label>
              <label class="flex items-center justify-between cursor-pointer text-xs">
                <span>{{ ui.showComponentsLabel }}</span>
                <input v-model="showComponents" type="checkbox" class="toggle toggle-secondary toggle-xs" @change="updateVectorsVisibility" />
              </label>
            </div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                class="btn btn-primary btn-sm lg:btn-xs w-full"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-cw" class="h-3.5 w-3.5" />
                <span>{{ ui.startRestart }}</span>
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs w-full"
                :class="isPaused ? 'btn-warning' : 'btn-outline'"
                @click="togglePause"
              >
                <Icon :name="isPaused ? 'lucide:play' : 'lucide:pause'" class="h-3.5 w-3.5" />
                <span>{{ isPaused ? ui.resume : ui.pause }}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- PANEL 2: Chart Panel (Analysis Charts) -->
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
              @change="updateChart"
            >
              <option value="safety-curve">{{ ui.chartSafety }}</option>
              <option value="angle-curve">{{ ui.chartAngle }}</option>
              <option value="time-history">{{ ui.chartHistory }}</option>
            </select>

            <div class="relative h-60 sm:h-64 lg:h-52 w-full">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-secondary btn-sm lg:btn-xs w-full"
              @click="exportChartCSV"
            >
              <Icon name="lucide:download" class="h-3.5 w-3.5" />
              <span>{{ ui.exportChartCsv }}</span>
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
            <div class="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
              <div class="p-2 rounded-lg bg-base-200/80 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataTime }}</div>
                <div class="font-bold">{{ simTime.toFixed(2) }} s</div>
              </div>
              <div class="p-2 rounded-lg bg-base-200/80 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataOmega }}</div>
                <div class="font-bold text-sky-600">{{ phys.omega.toFixed(2) }} rad/s</div>
              </div>
              <div class="p-2 rounded-lg bg-base-200/80 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataAc }}</div>
                <div class="font-bold text-violet-600">{{ phys.acReq.toFixed(2) }} m/s²</div>
              </div>
              <div class="p-2 rounded-lg bg-base-200/80 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataFcReq }}</div>
                <div class="font-bold text-violet-600">{{ phys.FcReq.toFixed(1) }} N</div>
              </div>
              <div class="p-2 rounded-lg bg-base-200/80 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">
                  {{ mode === "conical" ? ui.dataTension : ui.dataNormal }}
                </div>
                <div class="font-bold text-emerald-600">
                  {{ (mode === "conical" ? phys.T : phys.N).toFixed(1) }} N
                </div>
              </div>
              <div class="p-2 rounded-lg bg-base-200/80 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataWeight }}</div>
                <div class="font-bold text-rose-600">{{ phys.mg.toFixed(1) }} N</div>
              </div>
              <template v-if="mode === 'banked-friction'">
                <div class="p-2 rounded-lg bg-base-200/80 border border-base-300">
                  <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataFs }}</div>
                  <div class="font-bold text-amber-600">{{ phys.fs.toFixed(1) }} N</div>
                </div>
                <div class="p-2 rounded-lg bg-base-200/80 border border-base-300">
                  <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataFsMax }}</div>
                  <div class="font-bold">{{ phys.fsMax.toFixed(1) }} N</div>
                </div>
              </template>
              <template v-else>
                <div class="p-2 rounded-lg bg-base-200/80 border border-base-300">
                  <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataIdealV }}</div>
                  <div class="font-bold text-emerald-600">{{ phys.vIdeal.toFixed(2) }} m/s</div>
                </div>
                <div class="p-2 rounded-lg bg-base-200/80 border border-base-300">
                  <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataTanTheta }}</div>
                  <div class="font-bold">{{ phys.tanTheta.toFixed(3) }}</div>
                </div>
              </template>
            </div>

            <div class="text-[11px] text-base-content/70 flex justify-between px-1">
              <span>{{ ui.loggedFrames }}</span>
              <span class="font-mono font-semibold">{{ simLogs.length }}</span>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full"
              @click="exportLogsToCSV"
            >
              <Icon name="lucide:file-spreadsheet" class="h-3.5 w-3.5" />
              <span>{{ ui.exportLogsCsv }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  ref,
  computed,
  watch,
  onMounted,
  onBeforeUnmount,
  nextTick,
} from "vue";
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
  type ChartDataset,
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

type SimMode = "conical" | "frictionless-bank" | "banked-friction";
type MobilePanelTab = "control" | "chart" | "data";
type ChartKind = "safety-curve" | "angle-curve" | "time-history";
type SkidState = "none" | "outward" | "inward";

interface LogEntry {
  time: number;
  mode: SimMode;
  v: number;
  R: number;
  thetaDeg: number;
  muS: number;
  mass: number;
  omega: number;
  acReq: number;
  FcReq: number;
  mg: number;
  normalOrTension: number;
  fs: number;
  fsMax: number;
  vIdeal: number;
  vMin: number;
  vMax: number;
  skidState: SkidState;
}

const G = 9.81;
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const MAX_LOGS = 900;
const CAR_LENGTH = 3.8;
const TRACK_WIDTH = 5.4;
const FIXED_DT = 1 / 60;

// i18n
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        title: "錐動擺與傾斜彎道",
        subtitle: "等速圓周運動 · 向心力來源分析",
        loadingEnv: "載入 3D 場景與模型中...",
        assetFallback: "部分 3D 模型載入失敗，已自動切換為簡易幾何體。",
        hudTitle: "等速圓周運動",
        hudStatus: "狀態",
        hudIdealV: "理想無摩擦速率",
        hudSafeRange: "安全速率區間",
        statusSafe: "穩定過彎",
        statusIdeal: "理想平衡",
        statusSkidOut: "向外打滑！",
        statusSlideIn: "向內滑落！",
        statusMismatch: "未達平衡",
        skidOutwardMsg: "超過最大靜摩擦力！車輛沿切線向外打滑飛出。",
        skidInwardMsg: "速率過低且摩擦力不足以抗衡重力下滑分力，車輛向內滑落。",
        pause: "暫停模擬",
        resume: "繼續模擬",
        pauseShort: "暫停",
        resumeShort: "繼續",
        restartShort: "重置",
        restartTitle: "重置並重新開始",
        resetCameraTitle: "重設視角",
        helpTitle: "物理原理與模型說明",
        close: "關閉",
        dragResizeTitle: "拖曳調整側欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "參數控制",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        modeLabel: "場景模式",
        modeConical: "錐動擺（張力提供向心力）",
        modeFrictionless: "無摩擦傾斜彎道（正向力提供）",
        modeFriction: "有摩擦水平／傾斜彎道（N + f_s）",
        presetIdeal: "理想平衡",
        presetFlat: "水平彎道 (0°)",
        presetSkid: "超速打滑",
        speedLabel: "速率 v",
        radiusLabel: "旋轉半徑 R",
        coneAngleLabel: "擺角 θ",
        bankAngleLabel: "路面傾角 θ",
        idealShort: "平衡",
        muLabel: "靜摩擦係數 μ_s",
        massLabel: "質量 m",
        showFBDLabel: "顯示隔離體受力向量 (mg, N, T, f_s)",
        showComponentsLabel: "顯示水平／鉛直分力虛線投影",
        startRestart: "開始 / 重置",
        chartSafety: "速率 v vs 向心力與安全區間",
        chartAngle: "理想傾角 θ vs 速率 v",
        chartHistory: "即時受力時間序列",
        exportChartCsv: "匯出圖表數據 (CSV)",
        exportLogsCsv: "匯出完整模擬數據 (CSV)",
        dataTime: "模擬時間 t",
        dataOmega: "角速度 ω",
        dataAc: "向心加速度 a_c",
        dataFcReq: "所需向心力 F_c",
        dataTension: "繩張力 T",
        dataNormal: "正向力 N",
        dataWeight: "重力 mg",
        dataFs: "靜摩擦力 f_s (+向下)",
        dataFsMax: "最大靜摩擦力 f_s,max",
        dataIdealV: "理想速率 v_ideal",
        dataTanTheta: "tan θ",
        loggedFrames: "已記錄影格數",
        axisSpeed: "速率 v (m/s)",
        axisForce: "力 (N)",
        axisAngle: "傾角 θ (°)",
        axisTime: "時間 t (s)",
        dsFcReq: "所需向心力 mv²/R",
        dsFcMax: "最大向心上限 (Nsinθ+μsNcosθ)",
        dsFcMin: "最小向心下限 (Nsinθ-μsNcosθ)",
        dsOperating: "目前操作點",
        dsIdealCurve: "tan θ = v²/(gR)",
        dsTx: "張力水平分力 T sinθ",
        dsFs: "靜摩擦力 f_s",
        dsFsMax: "最大靜摩擦力 f_s,max",
      }
    : {
        title: "Conical Pendulum & Banked Curve",
        subtitle: "Uniform Circular Motion · Centripetal Forces",
        loadingEnv: "Loading 3D scene and models...",
        assetFallback: "Some 3D models failed to load; using fallback geometry.",
        hudTitle: "Uniform Circular Motion",
        hudStatus: "State",
        hudIdealV: "Ideal no-friction v",
        hudSafeRange: "Safe speed range",
        statusSafe: "Stable Turn",
        statusIdeal: "Equilibrium",
        statusSkidOut: "Skidding Out!",
        statusSlideIn: "Sliding In!",
        statusMismatch: "Unbalanced",
        skidOutwardMsg: "Static friction limit exceeded! Car skids tangentially outward.",
        skidInwardMsg: "Speed too low for steep bank; car slides inward down the slope.",
        pause: "Pause Simulation",
        resume: "Resume Simulation",
        pauseShort: "Pause",
        resumeShort: "Resume",
        restartShort: "Reset",
        restartTitle: "Reset and restart simulation",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Physics Guide & Model Credits",
        close: "Close",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        modeLabel: "Scenario Mode",
        modeConical: "Conical Pendulum (Tension T)",
        modeFrictionless: "Frictionless Banked Curve (Normal N)",
        modeFriction: "Flat / Banked Curve with Friction (N + f_s)",
        presetIdeal: "Ideal Balance",
        presetFlat: "Flat Curve (0°)",
        presetSkid: "Overspeed Skid",
        speedLabel: "Speed v",
        radiusLabel: "Radius R",
        coneAngleLabel: "Cone Angle θ",
        bankAngleLabel: "Bank Angle θ",
        idealShort: "eq",
        muLabel: "Static Friction μ_s",
        massLabel: "Mass m",
        showFBDLabel: "Show Free-Body Vectors (mg, N, T, f_s)",
        showComponentsLabel: "Show Component Projection Dashed Lines",
        startRestart: "Start / Restart",
        chartSafety: "Speed v vs Centripetal & Safe Zone",
        chartAngle: "Ideal Angle θ vs Speed v",
        chartHistory: "Live Force Time History",
        exportChartCsv: "Export Chart Data (CSV)",
        exportLogsCsv: "Export Simulation Data (CSV)",
        dataTime: "Time t",
        dataOmega: "Angular Speed ω",
        dataAc: "Centripetal Accel a_c",
        dataFcReq: "Required F_c",
        dataTension: "Tension T",
        dataNormal: "Normal Force N",
        dataWeight: "Weight mg",
        dataFs: "Static Friction f_s (+down)",
        dataFsMax: "Max Friction f_s,max",
        dataIdealV: "Ideal Speed v_ideal",
        dataTanTheta: "tan θ",
        loggedFrames: "Logged Frames",
        axisSpeed: "Speed v (m/s)",
        axisForce: "Force (N)",
        axisAngle: "Angle θ (°)",
        axisTime: "Time t (s)",
        dsFcReq: "Required Fc = mv²/R",
        dsFcMax: "Max Inward Force",
        dsFcMin: "Min Inward Force",
        dsOperating: "Current Point",
        dsIdealCurve: "tan θ = v²/(gR)",
        dsTx: "Horizontal Tension T sinθ",
        dsFs: "Static Friction f_s",
        dsFsMax: "Max Static Friction f_s,max",
      },
);

useHead(() => ({
  title: `${ui.value.title} — PhySim`,
}));

// Reactive UI & Simulation State
const isClient = ref(false);
const isLoadingAssets = ref(true);
const assetFallbackNotice = ref(false);
const showHelpModal = ref(false);
const isPaused = ref(false);

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const selectedChart = ref<ChartKind>("safety-curve");

const mode = ref<SimMode>("banked-friction");
const speed = ref(16.0);
const radius = ref(15.0);
const thetaDeg = ref(18);
const muS = ref(0.55);
const mass = ref(1200);
const showFBD = ref(true);
const showComponents = ref(true);

const simTime = ref(0);
const skidState = ref<SkidState>("none");
const simLogs = ref<LogEntry[]>([]);

// DOM Refs
const canvasContainer = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

// Derived Physics Quantities
const phys = computed(() => {
  const m = mass.value;
  const R = Math.max(0.5, radius.value);
  const v = Math.max(0, speed.value);
  const theta = (thetaDeg.value * Math.PI) / 180;
  const sinT = Math.sin(theta);
  const cosT = Math.cos(theta);
  const tanT = Math.tan(theta);
  const mu = mode.value === "banked-friction" ? muS.value : 0;

  const mg = m * G;
  const omega = v / R;
  const acReq = (v * v) / R;
  const FcReq = m * acReq;
  const vIdeal = Math.sqrt(Math.max(0, G * R * tanT));
  const thetaEqRad = Math.atan((v * v) / (G * R));
  const thetaEqDeg = (thetaEqRad * 180) / Math.PI;

  // Exact forces for banked / flat curve
  const N = mg * cosT + FcReq * sinT;
  const fs = FcReq * cosT - mg * sinT; // positive = down slope (inward)
  const fsMax = mu * N;

  // Horizontal net force capacity bounds
  const FcCapMax =
    mode.value === "conical"
      ? (mg / Math.max(0.05, cosT)) * sinT
      : N * sinT + fsMax * cosT;
  const FcCapMin =
    mode.value === "conical"
      ? (mg / Math.max(0.05, cosT)) * sinT
      : Math.max(0, N * sinT - fsMax * cosT);

  // Safe speed bounds
  let vMin = 0;
  let vMax = vIdeal;
  if (mode.value === "banked-friction") {
    const denomMax = cosT - mu * sinT;
    vMax =
      denomMax <= 1e-4
        ? Infinity
        : Math.sqrt(Math.max(0, G * R * ((sinT + mu * cosT) / denomMax)));
    const numMin = sinT - mu * cosT;
    vMin =
      numMin <= 0
        ? 0
        : Math.sqrt(Math.max(0, G * R * (numMin / (cosT + mu * sinT))));
  } else if (mode.value === "frictionless-bank") {
    vMin = vIdeal;
    vMax = vIdeal;
  }

  // Conical pendulum tension
  const T = mg / Math.max(0.05, cosT);
  const Tx = T * sinT;
  const Ty = T * cosT;

  const isBalanced = Math.abs(v - vIdeal) < 0.6;
  const willSkidOut =
    mode.value === "conical"
      ? false
      : mode.value === "frictionless-bank"
        ? v > vIdeal + 0.35
        : fs > fsMax + 1e-2;
  const willSlideIn =
    mode.value === "conical"
      ? false
      : mode.value === "frictionless-bank"
        ? thetaDeg.value > 0.5 && v < vIdeal - 0.35
        : fs < -fsMax - 1e-2;

  return {
    m,
    R,
    v,
    theta,
    sinT,
    cosT,
    tanT,
    mu,
    mg,
    omega,
    acReq,
    FcReq,
    vIdeal,
    thetaEqDeg,
    N,
    fs,
    fsMax,
    FcCapMax,
    FcCapMin,
    vMin,
    vMax,
    T,
    Tx,
    Ty,
    isBalanced,
    willSkidOut,
    willSlideIn,
  };
});

const statusBadge = computed(() => {
  if (skidState.value === "outward" || phys.value.willSkidOut) {
    return {
      label: ui.value.statusSkidOut,
      className: "bg-rose-500/25 text-rose-200 border border-rose-400/50",
    };
  }
  if (skidState.value === "inward" || phys.value.willSlideIn) {
    return {
      label: ui.value.statusSlideIn,
      className: "bg-amber-500/25 text-amber-200 border border-amber-400/50",
    };
  }
  if (mode.value === "conical" && !phys.value.isBalanced) {
    return {
      label: ui.value.statusMismatch,
      className: "bg-amber-500/25 text-amber-200 border border-amber-400/40",
    };
  }
  if (phys.value.isBalanced) {
    return {
      label: ui.value.statusIdeal,
      className: "bg-emerald-500/25 text-emerald-200 border border-emerald-400/50",
    };
  }
  return {
    label: ui.value.statusSafe,
    className: "bg-sky-500/25 text-sky-200 border border-sky-400/40",
  };
});

// Three.js / Cannon-es / Chart.js Handles
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let chartInstance: Chart | null = null;
let animationFrameId = 0;
let frameCounter = 0;

// Cannon-es world
let physicsWorld: CANNON.World | null = null;
let actorBody: CANNON.Body | null = null;

// Dynamic kinematics state
let orbitAngle = 0;
let skidTime = 0;
let skidPos = new THREE.Vector3();
let skidVel = new THREE.Vector3();
let skidHeading = 0;

// Scene groups & objects
let carSceneGroup: THREE.Group | null = null;
let conicalSceneGroup: THREE.Group | null = null;
let trackDynamicGroup: THREE.Group | null = null;
let actorRoot: THREE.Group | null = null;
let carHolder: THREE.Group | null = null;
let bobHolder: THREE.Group | null = null;
let stringLine: THREE.Line | null = null;
let coneMesh: THREE.Mesh | null = null;
let groundOrbitCircle: THREE.Line | null = null;
let radiusLine: THREE.Line | null = null;
let plumbLine: THREE.Line | null = null;
let trailLine: THREE.Line | null = null;
const trailPoints: THREE.Vector3[] = [];
const MAX_TRAIL_POINTS = 140;

// Vectors group
let vectorGroup: THREE.Group | null = null;
let componentGroup: THREE.Group | null = null;
let arrowMg: THREE.ArrowHelper | null = null;
let arrowPrimary: THREE.ArrowHelper | null = null; // N or T
let arrowFs: THREE.ArrowHelper | null = null;
let arrowFc: THREE.ArrowHelper | null = null;
let arrowVel: THREE.ArrowHelper | null = null;
let labelMg: THREE.Sprite | null = null;
let labelPrimary: THREE.Sprite | null = null;
let labelFs: THREE.Sprite | null = null;
let labelFc: THREE.Sprite | null = null;
let labelVel: THREE.Sprite | null = null;
let projPrimaryH: THREE.Line | null = null;
let projPrimaryV: THREE.Line | null = null;
let projFsH: THREE.Line | null = null;
let projFsV: THREE.Line | null = null;

// Polyfork models
const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();
const loadedModels: NormalizedPolyforkModel[] = [];
let sedanTemplate: NormalizedPolyforkModel | null = null;
let bobTemplate: NormalizedPolyforkModel | null = null;
let coneTemplate: NormalizedPolyforkModel | null = null;
let guardrailTemplate: NormalizedPolyforkModel | null = null;
let lampTemplate: NormalizedPolyforkModel | null = null;
let pineTemplate: NormalizedPolyforkModel | null = null;
let flagTemplate: NormalizedPolyforkModel | null = null;
let plinthTemplate: NormalizedPolyforkModel | null = null;
let boardTemplate: NormalizedPolyforkModel | null = null;

// Helper to create text sprite labels in 3D
function makeLabelSprite(text: string, color: string): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
  ctx.beginPath();
  ctx.roundRect(12, 10, 136, 44, 14);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 28px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 0.96, 1);
  sprite.renderOrder = 20;
  return sprite;
}

function updateLabelSprite(sprite: THREE.Sprite | null, text: string, color: string) {
  if (!sprite) return;
  const mat = sprite.material as THREE.SpriteMaterial;
  const oldTex = mat.map;
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
  ctx.beginPath();
  ctx.roundRect(12, 10, 136, 44, 14);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 28px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  mat.map = tex;
  mat.needsUpdate = true;
  oldTex?.dispose();
}

function makeDashedLine(color: number, opacity = 0.85): THREE.Line {
  const geo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(),
    new THREE.Vector3(0, 1, 0),
  ]);
  const mat = new THREE.LineDashedMaterial({
    color,
    dashSize: 0.35,
    gapSize: 0.2,
    transparent: true,
    opacity,
    depthTest: false,
  });
  const line = new THREE.Line(geo, mat);
  line.renderOrder = 10;
  return line;
}

function setLinePoints(line: THREE.Line | null, a: THREE.Vector3, b: THREE.Vector3) {
  if (!line) return;
  const pos = line.geometry.getAttribute("position") as THREE.BufferAttribute;
  pos.setXYZ(0, a.x, a.y, a.z);
  pos.setXYZ(1, b.x, b.y, b.z);
  pos.needsUpdate = true;
  line.computeLineDistances();
}

// Track elevation at radial distance r
function getTrackSurfaceY(r: number): number {
  const R = radius.value;
  const innerR = Math.max(2.0, R - TRACK_WIDTH / 2);
  const theta = (thetaDeg.value * Math.PI) / 180;
  return Math.max(0, (r - innerR) * Math.tan(theta)) + 0.03;
}

const carBasisMatrix = new THREE.Matrix4();
const carForwardVec = new THREE.Vector3();
const carUpVec = new THREE.Vector3();
const carRightVec = new THREE.Vector3();

function alignCarToBankedSurface(
  holder: THREE.Group,
  forwardFlat: THREE.Vector3,
  radialInFlat: THREE.Vector3,
  bankAngleRad: number,
  yawOffset = 0,
) {
  carForwardVec.copy(forwardFlat).normalize();
  // Normal pointing upward and tilted inward by bankAngleRad
  carUpVec
    .copy(radialInFlat)
    .normalize()
    .multiplyScalar(Math.sin(bankAngleRad))
    .add(new THREE.Vector3(0, Math.cos(bankAngleRad), 0))
    .normalize();
  // Right-handed basis: forward (+X) × up (+Y) = right (+Z)
  carRightVec.crossVectors(carForwardVec, carUpVec).normalize();
  // Re-orthogonalize forward against up and right (handles yawOffset or skid heading cleanly)
  carForwardVec.crossVectors(carUpVec, carRightVec).normalize();

  carBasisMatrix.makeBasis(carForwardVec, carUpVec, carRightVec);
  holder.quaternion.setFromRotationMatrix(carBasisMatrix);

  if (yawOffset !== 0) {
    const yawQuat = new THREE.Quaternion().setFromAxisAngle(carUpVec, yawOffset);
    holder.quaternion.premultiply(yawQuat);
  }
}

function getActorCarPosition(angle: number, rOverride?: number): THREE.Vector3 {
  const R = rOverride ?? radius.value;
  const y = getTrackSurfaceY(R);
  return new THREE.Vector3(R * Math.cos(angle), y, R * Math.sin(angle));
}

function getConicalPivotHeight(): number {
  const R = radius.value;
  const theta = (thetaDeg.value * Math.PI) / 180;
  const hDrop = R / Math.max(0.15, Math.tan(theta));
  return Math.min(12.5, Math.max(3.2, hDrop + 1.6));
}

function getConicalBobPosition(angle: number): THREE.Vector3 {
  const R = radius.value;
  const theta = (thetaDeg.value * Math.PI) / 180;
  const pivotY = getConicalPivotHeight();
  const hDrop = R / Math.max(0.15, Math.tan(theta));
  const bobY = Math.max(0.7, pivotY - Math.min(hDrop, pivotY - 0.7));
  return new THREE.Vector3(R * Math.cos(angle), bobY, R * Math.sin(angle));
}

function disposeGroup(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0]!;
    group.remove(child);
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        // Only dispose dynamically created geometries (not shared Polyfork template buffers)
        if (!obj.userData.isSharedAsset) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m?.dispose());
        }
      }
    });
  }
}

function markSharedAsset(root: THREE.Object3D) {
  root.traverse((obj) => {
    obj.userData.isSharedAsset = true;
  });
}

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcfe4f7);
  scene.fog = new THREE.Fog(0xcfe4f7, 65, 190);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 400);
  camera.position.set(22, 16, 26);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 4;
  controls.maxDistance = 90;
  controls.maxPolarAngle = Math.PI * 0.49;

  // Lighting
  const hemiLight = new THREE.HemisphereLight(0xf0f7ff, 0x6c8a5c, 1.05);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff6e5, 1.6);
  dirLight.position.set(28, 42, 22);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.near = 5;
  dirLight.shadow.camera.far = 120;
  const d = 38;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  dirLight.shadow.bias = -0.0005;
  scene.add(dirLight);

  // Ground Plane (grass field)
  const groundGeo = new THREE.CircleGeometry(140, 64);
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x7da366,
    roughness: 0.92,
    metalness: 0.02,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Scene sub-groups
  carSceneGroup = new THREE.Group();
  trackDynamicGroup = new THREE.Group();
  carSceneGroup.add(trackDynamicGroup);
  scene.add(carSceneGroup);

  conicalSceneGroup = new THREE.Group();
  scene.add(conicalSceneGroup);

  // Actor root
  actorRoot = new THREE.Group();
  carHolder = new THREE.Group();
  bobHolder = new THREE.Group();
  actorRoot.add(carHolder);
  actorRoot.add(bobHolder);
  scene.add(actorRoot);

  // Radius dashed line & plumb line
  radiusLine = makeDashedLine(0xf8fafc, 0.9);
  scene.add(radiusLine);
  plumbLine = makeDashedLine(0x94a3b8, 0.75);
  scene.add(plumbLine);

  // Trail line
  const trailGeo = new THREE.BufferGeometry();
  const trailMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
  });
  trailLine = new THREE.Line(trailGeo, trailMat);
  scene.add(trailLine);

  // Vectors
  vectorGroup = new THREE.Group();
  componentGroup = new THREE.Group();
  scene.add(vectorGroup);
  scene.add(componentGroup);

  arrowMg = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), 3, 0xef4444, 0.55, 0.35);
  arrowPrimary = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 3, 0x10b981, 0.55, 0.35);
  arrowFs = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 2, 0xf59e0b, 0.5, 0.32);
  arrowFc = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(), 3, 0xa855f7, 0.6, 0.38);
  arrowVel = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(), 3, 0x38bdf8, 0.55, 0.35);

  vectorGroup.add(arrowMg, arrowPrimary, arrowFs, arrowFc, arrowVel);

  labelMg = makeLabelSprite("mg", "#ef4444");
  labelPrimary = makeLabelSprite("N", "#10b981");
  labelFs = makeLabelSprite("f_s", "#f59e0b");
  labelFc = makeLabelSprite("F_c", "#a855f7");
  labelVel = makeLabelSprite("v", "#38bdf8");
  vectorGroup.add(labelMg, labelPrimary, labelFs, labelFc, labelVel);

  projPrimaryH = makeDashedLine(0x10b981, 0.85);
  projPrimaryV = makeDashedLine(0x10b981, 0.85);
  projFsH = makeDashedLine(0xf59e0b, 0.85);
  projFsV = makeDashedLine(0xf59e0b, 0.85);
  componentGroup.add(projPrimaryH, projPrimaryV, projFsH, projFsV);
}

function initPhysics() {
  physicsWorld = new CANNON.World({
    gravity: new CANNON.Vec3(0, -G, 0),
  });
  physicsWorld.broadphase = new CANNON.NaiveBroadphase();

  const groundBody = new CANNON.Body({
    mass: 0,
    shape: new CANNON.Plane(),
  });
  groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  physicsWorld.addBody(groundBody);

  actorBody = new CANNON.Body({
    mass: mass.value,
    shape: new CANNON.Box(new CANNON.Vec3(CAR_LENGTH / 2, 0.7, 0.95)),
    linearDamping: 0.08,
    angularDamping: 0.2,
  });
  physicsWorld.addBody(actorBody);
}

async function loadPolyforkAssets() {
  isLoadingAssets.value = true;
  let hadFailure = false;

  const results = await Promise.allSettled([
    loadPolyforkModel("/models/polyfork/boxy-sedan-70s.glb", {
      targetLength: CAR_LENGTH,
      rotationY: Math.PI / 2,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/cannonball.glb", {
      targetHeight: 0.85,
      alignBottomToZero: false,
    }),
    loadPolyforkModel("/models/polyfork/traffic-cone.glb", {
      targetHeight: 0.85,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/guardrail.glb", {
      targetLength: 5.5,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/street-lamp.glb", {
      targetHeight: 6.5,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/pine-tree.glb", {
      targetHeight: 6.2,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/survey-flag.glb", {
      targetHeight: 2.2,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/display-plinth.glb", {
      targetHeight: 0.85,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/teaching-board.glb", {
      targetHeight: 2.6,
      alignBottomToZero: true,
    }),
  ]);

  const unpack = (
    idx: number,
    fallbackArgs: [number, number, number, number, boolean?],
  ): NormalizedPolyforkModel => {
    const res = results[idx];
    if (res && res.status === "fulfilled") {
      markSharedAsset(res.value.object);
      loadedModels.push(res.value);
      return res.value;
    }
    hadFailure = true;
    const fb = createFallbackModel(...fallbackArgs);
    markSharedAsset(fb.object);
    loadedModels.push(fb);
    return fb;
  };

  sedanTemplate = unpack(0, [CAR_LENGTH, 1.4, 1.8, 0xe11d48, true]);
  bobTemplate = unpack(1, [0.85, 0.85, 0.85, 0x334155, false]);
  coneTemplate = unpack(2, [0.45, 0.85, 0.45, 0xf97316, true]);
  guardrailTemplate = unpack(3, [5.5, 0.9, 0.35, 0x94a3b8, true]);
  lampTemplate = unpack(4, [0.6, 6.5, 0.6, 0x475569, true]);
  pineTemplate = unpack(5, [2.6, 6.2, 2.6, 0x2f6f3e, true]);
  flagTemplate = unpack(6, [0.4, 2.2, 0.4, 0xf59e0b, true]);
  plinthTemplate = unpack(7, [2.0, 0.85, 2.0, 0xcbd5e1, true]);
  boardTemplate = unpack(8, [2.2, 2.6, 0.5, 0x64748b, true]);

  assetFallbackNotice.value = hadFailure;

  // Attach hero car & pendulum bob
  if (carHolder && sedanTemplate) {
    carHolder.add(sedanTemplate.object.clone());
  }
  if (bobHolder && bobTemplate) {
    bobHolder.add(bobTemplate.object.clone());
  }

  // Update cannon-es car shape from normalized model halfExtents
  if (actorBody && sedanTemplate) {
    actorBody.shapes = [];
    actorBody.addShape(
      new CANNON.Box(
        new CANNON.Vec3(
          sedanTemplate.halfExtents.x,
          sedanTemplate.halfExtents.y,
          sedanTemplate.halfExtents.z,
        ),
      ),
    );
    actorBody.updateMassProperties();
  }

  rebuildEnvironment();
  isLoadingAssets.value = false;
}

function rebuildBankedTrack() {
  if (!trackDynamicGroup) return;
  disposeGroup(trackDynamicGroup);

  const R = radius.value;
  const innerR = Math.max(2.0, R - TRACK_WIDTH / 2);
  const outerR = R + TRACK_WIDTH / 2;
  const theta = (thetaDeg.value * Math.PI) / 180;
  const outerY = (outerR - innerR) * Math.tan(theta);

  // Build banked ring geometry
  const segs = 96;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    positions.push(innerR * ca, 0.03, innerR * sa);
    positions.push(outerR * ca, outerY + 0.03, outerR * sa);
    uvs.push(i / segs, 0, i / segs, 1);
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, c, b, b, c, d);
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  roadGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  roadGeo.setIndex(indices);
  roadGeo.computeVertexNormals();

  const roadMat = new THREE.MeshStandardMaterial({
    color: mode.value === "frictionless-bank" ? 0x5c7c99 : 0x3b4252,
    roughness: mode.value === "frictionless-bank" ? 0.22 : 0.85,
    metalness: mode.value === "frictionless-bank" ? 0.35 : 0.08,
    side: THREE.DoubleSide,
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  trackDynamicGroup.add(roadMesh);

  // Embankment outer wall down to ground
  if (outerY > 0.12) {
    const wallPos: number[] = [];
    const wallIdx: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      wallPos.push(outerR * ca, 0, outerR * sa);
      wallPos.push(outerR * ca, outerY + 0.03, outerR * sa);
    }
    for (let i = 0; i < segs; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      wallIdx.push(a, b, c, b, d, c);
    }
    const wallGeo = new THREE.BufferGeometry();
    wallGeo.setAttribute("position", new THREE.Float32BufferAttribute(wallPos, 3));
    wallGeo.setIndex(wallIdx);
    wallGeo.computeVertexNormals();
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.9,
      side: THREE.DoubleSide,
    });
    const wallMesh = new THREE.Mesh(wallGeo, wallMat);
    wallMesh.receiveShadow = true;
    trackDynamicGroup.add(wallMesh);
  }

  // Center dashed line at exact radius R
  const centerPts: THREE.Vector3[] = [];
  const centerY = getTrackSurfaceY(R) + 0.06;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    centerPts.push(new THREE.Vector3(R * Math.cos(a), centerY, R * Math.sin(a)));
  }
  const centerGeo = new THREE.BufferGeometry().setFromPoints(centerPts);
  const centerMat = new THREE.LineDashedMaterial({
    color: 0xfef08a,
    dashSize: 0.9,
    gapSize: 0.7,
  });
  const centerLine = new THREE.Line(centerGeo, centerMat);
  centerLine.computeLineDistances();
  trackDynamicGroup.add(centerLine);

  // Center reference marker (plinth + flag)
  if (plinthTemplate) {
    const plinth = plinthTemplate.object.clone();
    plinth.position.set(0, 0, 0);
    trackDynamicGroup.add(plinth);
  }
  if (flagTemplate) {
    const flag = flagTemplate.object.clone();
    flag.position.set(0, 0.82, 0);
    trackDynamicGroup.add(flag);
  }

  // Inner edge traffic cones
  if (coneTemplate) {
    const numCones = 16;
    for (let i = 0; i < numCones; i++) {
      const a = (i / numCones) * Math.PI * 2;
      const c = coneTemplate.object.clone();
      const cr = innerR - 0.35;
      c.position.set(cr * Math.cos(a), 0, cr * Math.sin(a));
      trackDynamicGroup.add(c);
    }
  }

  // Outer perimeter guardrails
  if (guardrailTemplate) {
    const guardR = outerR + 0.55;
    const circumference = 2 * Math.PI * guardR;
    const count = Math.max(12, Math.floor(circumference / 5.6));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const g = guardrailTemplate.object.clone();
      g.position.set(guardR * Math.cos(a), outerY, guardR * Math.sin(a));
      g.rotation.y = -a + Math.PI / 2;
      trackDynamicGroup.add(g);
    }
  }

  // Street lamps & pine trees around outer ring
  if (lampTemplate) {
    const lampR = outerR + 2.8;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const l = lampTemplate.object.clone();
      l.position.set(lampR * Math.cos(a), 0, lampR * Math.sin(a));
      l.rotation.y = -a + Math.PI;
      trackDynamicGroup.add(l);
    }
  }
  if (pineTemplate) {
    const treeR = outerR + 7.5;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.15;
      const t = pineTemplate.object.clone();
      const s = 0.85 + ((i * 37) % 10) * 0.04;
      t.scale.setScalar(s);
      t.position.set(treeR * Math.cos(a), 0, treeR * Math.sin(a));
      trackDynamicGroup.add(t);
    }
  }
  if (boardTemplate) {
    const b = boardTemplate.object.clone();
    b.position.set(-outerR - 3.6, 0, -outerR * 0.35);
    b.rotation.y = Math.PI / 3;
    trackDynamicGroup.add(b);
  }
}

function rebuildConicalStage() {
  if (!conicalSceneGroup) return;
  disposeGroup(conicalSceneGroup);

  const R = radius.value;
  const pivotY = getConicalPivotHeight();
  const bobPos = getConicalBobPosition(0);

  // Central plinth & vertical pole
  if (plinthTemplate) {
    const p = plinthTemplate.object.clone();
    p.position.set(0, 0, 0);
    conicalSceneGroup.add(p);
  }

  const poleGeo = new THREE.CylinderGeometry(0.11, 0.15, pivotY, 16);
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.7,
    roughness: 0.3,
  });
  const pole = new THREE.Mesh(poleGeo, poleMat);
  pole.position.set(0, pivotY / 2, 0);
  pole.castShadow = true;
  conicalSceneGroup.add(pole);

  // Top pivot sphere
  const pivotGeo = new THREE.SphereGeometry(0.24, 16, 16);
  const pivotMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.6,
    roughness: 0.25,
  });
  const pivotBall = new THREE.Mesh(pivotGeo, pivotMat);
  pivotBall.position.set(0, pivotY, 0);
  conicalSceneGroup.add(pivotBall);

  // Translucent swept cone surface
  const coneHeight = pivotY - bobPos.y;
  const coneGeo = new THREE.ConeGeometry(R, Math.max(0.2, coneHeight), 48, 1, true);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.11,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  coneMesh = new THREE.Mesh(coneGeo, coneMat);
  coneMesh.position.set(0, bobPos.y + coneHeight / 2, 0);
  conicalSceneGroup.add(coneMesh);

  // Ground circle projection of radius R
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    pts.push(new THREE.Vector3(R * Math.cos(a), 0.05, R * Math.sin(a)));
  }
  groundOrbitCircle = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9 }),
  );
  conicalSceneGroup.add(groundOrbitCircle);

  // String line
  const sGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, pivotY, 0),
    bobPos.clone(),
  ]);
  stringLine = new THREE.Line(
    sGeo,
    new THREE.LineBasicMaterial({ color: 0x0f172a, linewidth: 2 }),
  );
  conicalSceneGroup.add(stringLine);

  // Surrounding pine trees & teaching board for scale
  if (pineTemplate) {
    const treeR = Math.max(10, R + 6.5);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const t = pineTemplate.object.clone();
      t.position.set(treeR * Math.cos(a), 0, treeR * Math.sin(a));
      conicalSceneGroup.add(t);
    }
  }
  if (boardTemplate) {
    const b = boardTemplate.object.clone();
    b.position.set(-Math.max(5.5, R + 2.5), 0, -2.5);
    b.rotation.y = Math.PI / 3.5;
    conicalSceneGroup.add(b);
  }
}

function rebuildEnvironment() {
  if (!carSceneGroup || !conicalSceneGroup || !carHolder || !bobHolder) return;
  if (mode.value === "conical") {
    carSceneGroup.visible = false;
    carHolder.visible = false;
    conicalSceneGroup.visible = true;
    bobHolder.visible = true;
    rebuildConicalStage();
    updateLabelSprite(labelPrimary, "T", "#10b981");
  } else {
    carSceneGroup.visible = true;
    carHolder.visible = true;
    conicalSceneGroup.visible = false;
    bobHolder.visible = false;
    rebuildBankedTrack();
    updateLabelSprite(labelPrimary, "N", "#10b981");
  }
  updateVectorsVisibility();
}

function updateVectorsVisibility() {
  if (vectorGroup) vectorGroup.visible = showFBD.value;
  if (componentGroup) componentGroup.visible = showFBD.value && showComponents.value;
  if (arrowFs) arrowFs.visible = showFBD.value && mode.value === "banked-friction";
  if (labelFs) labelFs.visible = showFBD.value && mode.value === "banked-friction";
  if (projFsH) projFsH.visible = showFBD.value && showComponents.value && mode.value === "banked-friction";
  if (projFsV) projFsV.visible = showFBD.value && showComponents.value && mode.value === "banked-friction";
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;

  if (mode.value === "conical") {
    const base = Math.max(10, radius.value * 2.7 + 4);
    camera.position.set(base * 0.72 * aspectScale, base * 0.56, base * 0.85 * aspectScale);
    controls.target.set(0, getConicalPivotHeight() * 0.45, 0);
  } else {
    const base = Math.max(20, radius.value * 1.9 + 6);
    camera.position.set(base * 0.85 * aspectScale, base * 0.62, base * 0.95 * aspectScale);
    controls.target.set(0, 1.2, 0);
  }
  controls.update();
}

function clearLogs() {
  simLogs.value = [];
}

function logFrame() {
  const p = phys.value;
  simLogs.value.push({
    time: Number(simTime.value.toFixed(3)),
    mode: mode.value,
    v: p.v,
    R: p.R,
    thetaDeg: thetaDeg.value,
    muS: p.mu,
    mass: p.m,
    omega: p.omega,
    acReq: p.acReq,
    FcReq: p.FcReq,
    mg: p.mg,
    normalOrTension: mode.value === "conical" ? p.T : p.N,
    fs: p.fs,
    fsMax: p.fsMax,
    vIdeal: p.vIdeal,
    vMin: Number.isFinite(p.vMin) ? p.vMin : 0,
    vMax: Number.isFinite(p.vMax) ? p.vMax : -1,
    skidState: skidState.value,
  });
  if (simLogs.value.length > MAX_LOGS) {
    simLogs.value.shift();
  }
}

function resetSimulation() {
  simTime.value = 0;
  orbitAngle = 0;
  skidState.value = "none";
  skidTime = 0;
  trailPoints.length = 0;
  if (trailLine) {
    trailLine.geometry.setFromPoints([]);
    (trailLine.material as THREE.LineBasicMaterial).color.setHex(0x38bdf8);
  }

  clearLogs();
  if (actorBody) {
    actorBody.velocity.setZero();
    actorBody.angularVelocity.setZero();
    const pos =
      mode.value === "conical"
        ? getConicalBobPosition(orbitAngle)
        : getActorCarPosition(orbitAngle);
    actorBody.position.set(pos.x, pos.y, pos.z);
  }
  updateVisualState();
  logFrame();
  updateChart();
}

function togglePause() {
  isPaused.value = !isPaused.value;
  if (isPaused.value) {
    updateChart();
  }
}

function onModeChange() {
  if (mode.value === "conical") {
    radius.value = Math.min(6, Math.max(1.5, 3.0));
    mass.value = 2.0;
    thetaDeg.value = 35;
    speed.value = Number(Math.sqrt(G * radius.value * Math.tan((thetaDeg.value * Math.PI) / 180)).toFixed(1));
  } else if (mode.value === "frictionless-bank") {
    radius.value = 15.0;
    mass.value = 1200;
    thetaDeg.value = 20;
    speed.value = Number(Math.sqrt(G * radius.value * Math.tan((thetaDeg.value * Math.PI) / 180)).toFixed(1));
  } else {
    radius.value = 15.0;
    mass.value = 1200;
    thetaDeg.value = 18;
    muS.value = 0.55;
    speed.value = 16.0;
  }
  rebuildEnvironment();
  resetCameraView();
  resetSimulation();
}

function onGeometryChange() {
  rebuildEnvironment();
  if (skidState.value !== "none") {
    resetSimulation();
  } else {
    updateVisualState();
    updateChart();
  }
}

function onParameterChange() {
  if (skidState.value !== "none" && !phys.value.willSkidOut && !phys.value.willSlideIn) {
    resetSimulation();
  } else {
    updateVisualState();
    updateChart();
  }
}

function applyPreset(kind: "ideal" | "flat" | "skid") {
  if (kind === "ideal") {
    speed.value = Number(
      Math.min(
        mode.value === "conical" ? 14 : 35,
        Math.max(mode.value === "conical" ? 1 : 2, phys.value.vIdeal),
      ).toFixed(1),
    );
  } else if (kind === "flat") {
    mode.value = "banked-friction";
    thetaDeg.value = 0;
    muS.value = 0.6;
    speed.value = 9.0;
    rebuildEnvironment();
  } else if (kind === "skid") {
    if (mode.value === "banked-friction") {
      muS.value = 0.35;
      const vSafe = phys.value.vMax;
      speed.value = Number(Math.min(35, (Number.isFinite(vSafe) ? vSafe : 18) + 4.5).toFixed(1));
    } else if (mode.value === "frictionless-bank") {
      speed.value = Number(Math.min(35, phys.value.vIdeal + 6.0).toFixed(1));
    }
  }
  resetSimulation();
}

function updateVisualState() {
  if (!actorRoot || !carHolder || !bobHolder) return;
  const p = phys.value;
  let pos: THREE.Vector3;
  let tangentDir: THREE.Vector3;
  let radialInDir: THREE.Vector3;

  if (mode.value === "conical") {
    pos = getConicalBobPosition(orbitAngle);
    tangentDir = new THREE.Vector3(-Math.sin(orbitAngle), 0, Math.cos(orbitAngle));
    radialInDir = new THREE.Vector3(-Math.cos(orbitAngle), 0, -Math.sin(orbitAngle));
    actorRoot.position.copy(pos);
    bobHolder.rotation.set(0, -orbitAngle, 0);

    if (stringLine) {
      const pivotPos = new THREE.Vector3(0, getConicalPivotHeight(), 0);
      setLinePoints(stringLine, pivotPos, pos);
    }
    if (radiusLine) {
      setLinePoints(radiusLine, new THREE.Vector3(0, 0.08, 0), new THREE.Vector3(pos.x, 0.08, pos.z));
    }
    if (plumbLine) {
      plumbLine.visible = true;
      setLinePoints(plumbLine, pos, new THREE.Vector3(pos.x, 0.08, pos.z));
    }
  } else {
    if (skidState.value === "none") {
      pos = getActorCarPosition(orbitAngle);
      tangentDir = new THREE.Vector3(-Math.sin(orbitAngle), 0, Math.cos(orbitAngle));
      radialInDir = new THREE.Vector3(-Math.cos(orbitAngle), 0, -Math.sin(orbitAngle));
      actorRoot.position.copy(pos);

      // Align car flush with the banked road surface (left/outer side higher, right/inner side lower)
      alignCarToBankedSurface(carHolder, tangentDir, radialInDir, p.theta);
    } else {
      pos = skidPos.clone();
      tangentDir =
        skidVel.lengthSq() > 1e-4
          ? skidVel.clone().normalize()
          : new THREE.Vector3(-Math.sin(orbitAngle), 0, Math.cos(orbitAngle));
      const rFlat = new THREE.Vector3(pos.x, 0, pos.z);
      radialInDir = rFlat.lengthSq() > 0.01 ? rFlat.normalize().negate() : new THREE.Vector3(-1, 0, 0);
      actorRoot.position.copy(pos);

      const skidForward = new THREE.Vector3(Math.cos(skidHeading), 0, -Math.sin(skidHeading));
      const yawSlip = skidState.value === "outward" ? Math.min(0.65, skidTime * 0.45) : 0;
      alignCarToBankedSurface(carHolder, skidForward, radialInDir, p.theta, yawSlip);
    }

    if (radiusLine) {
      setLinePoints(radiusLine, new THREE.Vector3(0, 0.12, 0), new THREE.Vector3(pos.x, 0.12, pos.z));
    }
    if (plumbLine) plumbLine.visible = false;
  }

  // Update force vector arrows
  if (vectorGroup && arrowMg && arrowPrimary && arrowFs && arrowFc && arrowVel) {
    const origin = pos.clone().add(new THREE.Vector3(0, mode.value === "conical" ? 0 : 0.9, 0));
    const refMg = Math.max(1, p.mg);
    const scaleLen = mode.value === "conical" ? 2.6 : 4.2;
    const clampLen = (f: number) => Math.min(scaleLen * 2.4, Math.max(0.35, (Math.abs(f) / refMg) * scaleLen));

    // Gravity mg (down)
    const mgDir = new THREE.Vector3(0, -1, 0);
    const mgLen = clampLen(p.mg);
    arrowMg.position.copy(origin);
    arrowMg.setDirection(mgDir);
    arrowMg.setLength(mgLen, 0.5, 0.32);
    labelMg?.position.copy(origin.clone().addScaledVector(mgDir, mgLen + 0.65));

    // Primary force: Tension T (conical) or Normal N (car)
    const primDir = new THREE.Vector3()
      .addScaledVector(radialInDir, p.sinT)
      .addScaledVector(new THREE.Vector3(0, 1, 0), p.cosT)
      .normalize();
    const primMag = mode.value === "conical" ? p.T : p.N;
    const primLen = clampLen(primMag);
    arrowPrimary.position.copy(origin);
    arrowPrimary.setDirection(primDir);
    arrowPrimary.setLength(primLen, 0.5, 0.32);
    labelPrimary?.position.copy(origin.clone().addScaledVector(primDir, primLen + 0.7));

    // Component projections for N / T
    const primTip = origin.clone().addScaledVector(primDir, primLen);
    const primH = new THREE.Vector3(origin.x + radialInDir.x * p.sinT * primLen, origin.y, origin.z + radialInDir.z * p.sinT * primLen);
    const primV = new THREE.Vector3(origin.x, origin.y + p.cosT * primLen, origin.z);
    setLinePoints(projPrimaryH, primTip, primV);
    setLinePoints(projPrimaryV, primTip, primH);

    // Static friction f_s (along bank slope)
    if (mode.value === "banked-friction") {
      const showFs = Math.abs(p.fs) > p.mg * 0.015;
      arrowFs.visible = showFBD.value && showFs;
      if (labelFs) labelFs.visible = showFBD.value && showFs;
      if (showFs) {
        const sign = p.fs >= 0 ? 1 : -1; // +1 = downslope (inward)
        const fsDir = new THREE.Vector3()
          .addScaledVector(radialInDir, sign * p.cosT)
          .addScaledVector(new THREE.Vector3(0, 1, 0), -sign * p.sinT)
          .normalize();
        const fsLen = clampLen(p.fs);
        arrowFs.position.copy(origin);
        arrowFs.setDirection(fsDir);
        arrowFs.setLength(fsLen, 0.45, 0.3);
        labelFs?.position.copy(origin.clone().addScaledVector(fsDir, fsLen + 0.65));

        const fsTip = origin.clone().addScaledVector(fsDir, fsLen);
        const fsV = new THREE.Vector3(origin.x, fsTip.y, origin.z);
        const fsH = new THREE.Vector3(fsTip.x, origin.y, fsTip.z);
        setLinePoints(projFsH, fsTip, fsV);
        setLinePoints(projFsV, fsTip, fsH);
      } else {
        setLinePoints(projFsH, origin, origin);
        setLinePoints(projFsV, origin, origin);
      }
    }

    // Net horizontal centripetal force F_c
    const fcLen = clampLen(p.FcReq);
    arrowFc.position.copy(origin);
    arrowFc.setDirection(radialInDir);
    arrowFc.setLength(fcLen, 0.55, 0.36);
    labelFc?.position.copy(origin.clone().addScaledVector(radialInDir, fcLen + 0.75));

    // Velocity tangent v
    const vScale = mode.value === "conical" ? 0.55 : 0.25;
    const vLen = Math.min(8.5, Math.max(1.2, p.v * vScale));
    arrowVel.position.copy(origin);
    arrowVel.setDirection(tangentDir);
    arrowVel.setLength(vLen, 0.55, 0.36);
    labelVel?.position.copy(origin.clone().addScaledVector(tangentDir, vLen + 0.75));
  }
}

function stepSimulation(dt: number) {
  const p = phys.value;
  simTime.value += dt;

  // Step cannon-es world
  if (physicsWorld) {
    physicsWorld.step(FIXED_DT, dt, 2);
  }

  if (mode.value === "conical") {
    orbitAngle += p.omega * dt;
    skidState.value = "none";
  } else {
    // Check if static friction threshold is exceeded
    if (skidState.value === "none") {
      if (p.willSkidOut) {
        skidState.value = "outward";
        skidTime = 0;
        skidPos = getActorCarPosition(orbitAngle);
        const tDir = new THREE.Vector3(-Math.sin(orbitAngle), 0, Math.cos(orbitAngle));
        skidVel = tDir.multiplyScalar(p.v);
        skidHeading = Math.atan2(-tDir.z, tDir.x);
        if (trailLine) {
          (trailLine.material as THREE.LineBasicMaterial).color.setHex(0xf43f5e);
        }
      } else if (p.willSlideIn) {
        skidState.value = "inward";
        skidTime = 0;
        skidPos = getActorCarPosition(orbitAngle);
        const tDir = new THREE.Vector3(-Math.sin(orbitAngle), 0, Math.cos(orbitAngle));
        skidVel = tDir.multiplyScalar(p.v);
        skidHeading = Math.atan2(-tDir.z, tDir.x);
        if (trailLine) {
          (trailLine.material as THREE.LineBasicMaterial).color.setHex(0xf59e0b);
        }
      }
    }

    if (skidState.value === "none") {
      orbitAngle += p.omega * dt;
    } else {
      skidTime += dt;
      if (skidState.value === "outward") {
        // Tangent skid out toward guardrail with gentle drag deceleration
        const drag = Math.exp(-0.22 * dt);
        skidVel.multiplyScalar(drag);
        skidPos.addScaledVector(skidVel, dt);
        const rNow = Math.hypot(skidPos.x, skidPos.z);
        const maxR = radius.value + TRACK_WIDTH / 2 - 0.8;
        if (rNow > maxR) {
          const clampScale = maxR / rNow;
          skidPos.x *= clampScale;
          skidPos.z *= clampScale;
          // Slide along outer guardrail slightly and stop
          const rad = new THREE.Vector3(skidPos.x, 0, skidPos.z).normalize();
          const vn = skidVel.dot(rad);
          if (vn > 0) skidVel.addScaledVector(rad, -vn);
          skidVel.multiplyScalar(0.85);
        }
        skidPos.y = getTrackSurfaceY(Math.hypot(skidPos.x, skidPos.z));
      } else {
        // Slide inward down the bank
        const radIn = new THREE.Vector3(-skidPos.x, 0, -skidPos.z);
        if (radIn.lengthSq() > 0.01) radIn.normalize();
        const accelIn = G * Math.sin(p.theta) * 0.65;
        skidVel.addScaledVector(radIn, accelIn * dt);
        skidPos.addScaledVector(skidVel, dt);
        const rNow = Math.hypot(skidPos.x, skidPos.z);
        const minR = Math.max(1.5, radius.value - TRACK_WIDTH / 2 + 0.6);
        if (rNow < minR) {
          const clampScale = minR / Math.max(0.01, rNow);
          skidPos.x *= clampScale;
          skidPos.z *= clampScale;
          skidVel.multiplyScalar(0.85);
        }
        skidPos.y = getTrackSurfaceY(Math.hypot(skidPos.x, skidPos.z));
      }
    }
  }

  // Sync cannon-es body position
  if (actorBody && actorRoot) {
    actorBody.position.set(actorRoot.position.x, actorRoot.position.y, actorRoot.position.z);
  }

  updateVisualState();

  // Trail update
  if (actorRoot && trailLine && frameCounter % 2 === 0) {
    const pt = actorRoot.position.clone();
    pt.y += mode.value === "conical" ? 0 : 0.14;
    trailPoints.push(pt);
    if (trailPoints.length > MAX_TRAIL_POINTS) trailPoints.shift();
    trailLine.geometry.setFromPoints(trailPoints);
  }

  logFrame();
  if (frameCounter % 4 === 0 && selectedChart.value === "time-history") {
    updateChart();
  }
}

function animate() {
  animationFrameId = requestAnimationFrame(animate);
  frameCounter++;

  if (!isPaused.value) {
    stepSimulation(FIXED_DT);
  }
  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// Chart.js Setup & Updates
function initChart() {
  if (!chartCanvasRef.value) return;
  chartInstance = new Chart(chartCanvasRef.value, {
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
          title: { display: true, text: ui.value.axisSpeed, font: { size: 10 } },
          ticks: { font: { size: 10 } },
        },
        y: {
          title: { display: true, text: ui.value.axisForce, font: { size: 10 } },
          ticks: { font: { size: 10 } },
        },
      },
    },
  });
  updateChart();
}

function buildChartConfig(): {
  datasets: ChartDataset<"line", { x: number; y: number }[]>[];
  xTitle: string;
  yTitle: string;
} {
  const p = phys.value;
  const maxV = mode.value === "conical" ? 14 : 36;
  const steps = 40;

  if (selectedChart.value === "safety-curve") {
    const reqPts: { x: number; y: number }[] = [];
    const maxPts: { x: number; y: number }[] = [];
    const minPts: { x: number; y: number }[] = [];

    for (let i = 0; i <= steps; i++) {
      const v = (i / steps) * maxV;
      const fc = (p.m * v * v) / p.R;
      const Nv = p.mg * p.cosT + fc * p.sinT;
      const fsMaxV = p.mu * Nv;
      reqPts.push({ x: Number(v.toFixed(2)), y: Number(fc.toFixed(1)) });

      if (mode.value === "conical") {
        maxPts.push({ x: Number(v.toFixed(2)), y: Number(p.Tx.toFixed(1)) });
      } else {
        maxPts.push({
          x: Number(v.toFixed(2)),
          y: Number((Nv * p.sinT + fsMaxV * p.cosT).toFixed(1)),
        });
        if (mode.value === "banked-friction") {
          minPts.push({
            x: Number(v.toFixed(2)),
            y: Number(Math.max(0, Nv * p.sinT - fsMaxV * p.cosT).toFixed(1)),
          });
        }
      }
    }

    const opColor = p.willSkidOut || p.willSlideIn ? "#ef4444" : "#10b981";
    const datasets: ChartDataset<"line", { x: number; y: number }[]>[] = [
      {
        label: ui.value.dsFcReq,
        data: reqPts,
        borderColor: "#0ea5e9",
        backgroundColor: "rgba(14,165,233,0.1)",
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.25,
      },
      {
        label: mode.value === "conical" ? ui.value.dsTx : ui.value.dsFcMax,
        data: maxPts,
        borderColor: "#10b981",
        borderDash: [5, 4],
        borderWidth: 2,
        pointRadius: 0,
      },
    ];

    if (mode.value === "banked-friction") {
      datasets.push({
        label: ui.value.dsFcMin,
        data: minPts,
        borderColor: "#f59e0b",
        borderDash: [4, 4],
        borderWidth: 1.5,
        pointRadius: 0,
      });
    }

    datasets.push({
      label: ui.value.dsOperating,
      data: [{ x: Number(p.v.toFixed(2)), y: Number(p.FcReq.toFixed(1)) }],
      borderColor: opColor,
      backgroundColor: opColor,
      pointRadius: 6,
      showLine: false,
    });

    return {
      datasets,
      xTitle: ui.value.axisSpeed,
      yTitle: ui.value.axisForce,
    };
  }

  if (selectedChart.value === "angle-curve") {
    const curvePts: { x: number; y: number }[] = [];
    for (let i = 0; i <= steps; i++) {
      const v = (i / steps) * maxV;
      const deg = (Math.atan((v * v) / (G * p.R)) * 180) / Math.PI;
      curvePts.push({ x: Number(v.toFixed(2)), y: Number(deg.toFixed(2)) });
    }
    return {
      datasets: [
        {
          label: ui.value.dsIdealCurve,
          data: curvePts,
          borderColor: "#8b5cf6",
          backgroundColor: "rgba(139,92,246,0.12)",
          borderWidth: 2,
          pointRadius: 0,
          fill: true,
        },
        {
          label: ui.value.dsOperating,
          data: [{ x: Number(p.v.toFixed(2)), y: Number(thetaDeg.value.toFixed(1)) }],
          borderColor: "#f59e0b",
          backgroundColor: "#f59e0b",
          pointRadius: 6,
          showLine: false,
        },
      ],
      xTitle: ui.value.axisSpeed,
      yTitle: ui.value.axisAngle,
    };
  }

  // time-history
  const tail = simLogs.value.slice(-160);
  const ds1 = tail.map((e) => ({ x: e.time, y: Number(e.FcReq.toFixed(1)) }));
  const ds2 = tail.map((e) => ({
    x: e.time,
    y: Number((mode.value === "banked-friction" ? e.fs : e.normalOrTension).toFixed(1)),
  }));
  const datasets: ChartDataset<"line", { x: number; y: number }[]>[] = [
    {
      label: ui.value.dsFcReq,
      data: ds1,
      borderColor: "#8b5cf6",
      borderWidth: 2,
      pointRadius: 0,
    },
    {
      label: mode.value === "banked-friction" ? ui.value.dsFs : mode.value === "conical" ? "T" : "N",
      data: ds2,
      borderColor: mode.value === "banked-friction" ? "#f59e0b" : "#10b981",
      borderWidth: 2,
      pointRadius: 0,
    },
  ];
  if (mode.value === "banked-friction") {
    datasets.push({
      label: ui.value.dsFsMax,
      data: tail.map((e) => ({ x: e.time, y: Number(e.fsMax.toFixed(1)) })),
      borderColor: "#ef4444",
      borderDash: [4, 4],
      borderWidth: 1.5,
      pointRadius: 0,
    });
  }
  return {
    datasets,
    xTitle: ui.value.axisTime,
    yTitle: ui.value.axisForce,
  };
}

function updateChart() {
  if (!chartInstance) return;
  const cfg = buildChartConfig();
  chartInstance.data.datasets = cfg.datasets;
  if (chartInstance.options.scales?.x && "title" in chartInstance.options.scales.x) {
    chartInstance.options.scales.x.title!.text = cfg.xTitle;
  }
  if (chartInstance.options.scales?.y && "title" in chartInstance.options.scales.y) {
    chartInstance.options.scales.y.title!.text = cfg.yTitle;
  }
  chartInstance.update();
}

// CSV Export Helpers
function downloadCSV(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function exportLogsToCSV() {
  const header =
    "time_s,mode,v_ms,R_m,theta_deg,mu_s,mass_kg,omega_rads,ac_ms2,Fc_req_N,mg_N,N_or_T_N,fs_N,fs_max_N,v_ideal_ms,v_min_ms,v_max_ms,skid_state";
  const rows = simLogs.value.map((e) =>
    [
      e.time,
      e.mode,
      e.v.toFixed(3),
      e.R.toFixed(3),
      e.thetaDeg.toFixed(2),
      e.muS.toFixed(3),
      e.mass.toFixed(2),
      e.omega.toFixed(4),
      e.acReq.toFixed(4),
      e.FcReq.toFixed(2),
      e.mg.toFixed(2),
      e.normalOrTension.toFixed(2),
      e.fs.toFixed(2),
      e.fsMax.toFixed(2),
      e.vIdeal.toFixed(3),
      e.vMin.toFixed(3),
      e.vMax.toFixed(3),
      e.skidState,
    ].join(","),
  );
  downloadCSV("conical-pendulum-banked-curve-logs.csv", [header, ...rows].join("\n"));
}

function exportChartCSV() {
  const cfg = buildChartConfig();
  const lines: string[] = [`series,${cfg.xTitle},${cfg.yTitle}`];
  for (const ds of cfg.datasets) {
    const name = String(ds.label || "series").replace(/,/g, " ");
    for (const pt of ds.data) {
      lines.push(`${name},${pt.x},${pt.y}`);
    }
  }
  downloadCSV(`conical-banked-${selectedChart.value}.csv`, lines.join("\n"));
}

// Responsive Sidebar Resizing
function clampSidebarWidth(w: number): number {
  if (!import.meta.client) return w;
  const maxAllowed = Math.min(MAX_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH);
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(maxAllowed, w));
}

let isResizing = false;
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
  window.removeEventListener("mousemove", onResize);
  window.removeEventListener("mouseup", stopResize);
}

function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing = true;
  window.addEventListener("mousemove", onResize);
  window.addEventListener("mouseup", stopResize);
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
  if (chartInstance && (activeMobileTab.value === "chart" || window.innerWidth >= DESKTOP_BREAKPOINT)) {
    chartInstance.resize();
  }
}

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

onMounted(async () => {
  isClient.value = true;
  await nextTick();
  initThree();
  initPhysics();
  initChart();
  resetCameraView();
  window.addEventListener("resize", handleWindowResize);
  await loadPolyforkAssets();
  resetSimulation();
  animate();
});

onBeforeUnmount(() => {
  cancelAnimationFrame(animationFrameId);
  stopResize();
  window.removeEventListener("resize", handleWindowResize);

  loadedModels.forEach((m) => m.dispose());
  loadedModels.length = 0;

  if (carSceneGroup) disposeGroup(carSceneGroup);
  if (conicalSceneGroup) disposeGroup(conicalSceneGroup);

  controls?.dispose();
  chartInstance?.destroy();
  renderer?.dispose();
});
</script>

<style scoped>
.range {
  --range-shdw: currentColor;
}
</style>
