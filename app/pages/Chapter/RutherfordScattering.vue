<template>
  <div
    ref="mainContainer"
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- Left (Desktop) / Top (Mobile): 3D Simulation Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#0b1220]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
      ></canvas>

      <!-- Loading Indicator -->
      <div
        v-if="isLoadingAssets"
        class="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm"
      >
        <div
          class="flex items-center gap-3 rounded-xl bg-slate-900 px-5 py-3 text-slate-100 shadow-xl border border-slate-700"
        >
          <span class="loading loading-spinner loading-md text-amber-400"></span>
          <span class="text-sm font-medium">{{ ui.loadingAssets }}</span>
        </div>
      </div>

      <!-- Unified Top Overlay Bar: HUD + Quick Action Pills -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact Simulation HUD -->
        <div
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[235px]"
        >
          <div
            class="font-bold text-amber-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon name="lucide:atom" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.statusLabel }}</span>
            <span :class="statusColorClass" class="font-semibold">{{
              simulationStatus
            }}</span>
          </div>
          <div class="hidden sm:flex justify-between gap-4">
            <span class="text-slate-300">{{ ui.targetLabel }}</span>
            <span class="font-sans text-xs font-medium text-amber-200">{{
              currentPresetLabel
            }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.timeLabel }}</span>
            <span>{{ liveData.t }} s</span>
          </div>
          <div class="pt-1 mt-1 border-t border-white/15 text-[10px] sm:text-[11px] space-y-0.5">
            <div class="hidden sm:flex justify-between gap-4 text-sky-300">
              <span>{{ ui.sepLabel }}</span>
              <span>{{ liveData.r }} m</span>
            </div>
            <div class="flex justify-between gap-2 sm:gap-4 text-emerald-300">
              <span>{{ ui.angleLabel }}</span>
              <span v-if="lastScatteringAngle !== null">
                {{ lastScatteringAngle.toFixed(1) }}° ({{ ui.hitShort }})
              </span>
              <span v-else>{{ liveData.deflDeg }}°</span>
            </div>
            <div class="hidden sm:flex justify-between gap-4 text-amber-300">
              <span>{{ ui.theoryAngleLabel }}</span>
              <span>{{ theoreticalAngleDeg.toFixed(1) }}°</span>
            </div>
            <div class="hidden sm:flex justify-between gap-4 text-rose-200">
              <span>{{ ui.driftLabel }}</span>
              <span>{{ liveData.energyDriftPct }} %</span>
            </div>
          </div>
        </div>

        <!-- Quick Action Pills -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2"
        >
          <button
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showVectors
                ? 'btn-primary border-primary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleVectorsTitle"
            @click="toggleVectors"
          >
            <Icon name="lucide:move-up-right" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.vectors }}</span>
          </button>
          <button
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showTheoryCurve
                ? 'btn-info border-info'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleTheoryTitle"
            @click="toggleTheoryCurve"
          >
            <Icon name="lucide:spline" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.theory }}</span>
          </button>
          <button
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showTrails
                ? 'btn-secondary border-secondary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleTrailsTitle"
            @click="toggleTrails"
          >
            <Icon name="lucide:activity" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.trails }}</span>
          </button>
          <button
            class="btn btn-circle btn-xs sm:btn-sm md:btn-md bg-slate-900/80 text-amber-300 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.helpBtnTitle"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:help-circle" class="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
      </div>

      <!-- Unified Bottom Overlay Bar: Fallback Banner / Camera Hint + Vector Legend -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <!-- Asset Fallback Banner -->
        <div
          v-if="assetLoadError"
          class="pointer-events-auto alert alert-warning py-1.5 px-2.5 sm:py-2 sm:px-3 text-[11px] sm:text-xs max-w-sm shadow-lg"
        >
          <Icon name="lucide:alert-triangle" class="h-4 w-4 shrink-0" />
          <span>{{ ui.assetFallback }}</span>
        </div>

        <!-- Subtle Camera Hint (sm+) -->
        <div
          v-else
          class="rounded-lg bg-slate-900/60 text-slate-300 backdrop-blur-sm px-2.5 py-1 text-[11px] border border-white/10 hidden sm:flex items-center gap-2"
        >
          <span>{{ ui.camOrbit }}</span>
          <span class="opacity-40">•</span>
          <span>{{ ui.camPan }}</span>
          <span class="opacity-40">•</span>
          <span>{{ ui.camZoom }}</span>
        </div>

        <!-- Vector & Cue Legend -->
        <div
          v-if="showVectors || showTheoryCurve"
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-slate-100 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] font-mono shadow border border-white/10 flex flex-wrap gap-x-2.5 sm:gap-x-3 gap-y-0.5 sm:gap-y-1 max-w-full"
        >
          <template v-if="showVectors">
            <span class="flex items-center gap-1.5">
              <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-emerald-400"></span>
              {{ ui.legendV }}
            </span>
            <span class="flex items-center gap-1.5">
              <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-400"></span>
              {{ ui.legendF }}
            </span>
            <span class="hidden sm:flex items-center gap-1.5">
              <span class="inline-block w-2.5 h-2.5 rounded-full bg-fuchsia-400"></span>
              r<sub>min</sub> ({{ ui.legendClosest }})
            </span>
          </template>
          <span v-if="showTheoryCurve" class="flex items-center gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-sky-400"></span>
            {{ ui.legendHyperbola }}
          </span>
          <span class="hidden sm:flex items-center gap-1.5">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-lime-400"></span>
            {{ ui.legendZns }}
          </span>
        </div>
      </div>

      <!-- Physics Help Modal -->
      <dialog class="modal" :class="{ 'modal-open': showHelpModal }">
        <div
          class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6 bg-base-100 border border-base-300 text-base-content"
        >
          <h3 class="font-bold text-2xl mb-4 flex items-center gap-2">
            <Icon name="lucide:graduation-cap" class="text-primary h-7 w-7" />
            {{ ui.modalTitle }}
          </h3>

          <div
            class="space-y-4 text-sm leading-relaxed overflow-y-auto max-h-[68dvh] pr-2"
          >
            <template v-if="isZh">
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. 庫倫排斥力與位能
                </h4>
                <p>
                  在拉塞福金箔散射實驗中，帶正電的 α 粒子（<MathLatex formula="q = +2e" />）會受到固定在原點、帶正電的原子核（<MathLatex formula="Q = +Ze" />）的排斥。靜電排斥力遵守平方反比定律：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\vec{F}(\vec{r}) = \frac{kQq}{r^2}\,\hat{r}, \qquad U(r) = \frac{kQq}{r}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  由於庫倫力屬於保守力，總力學能
                  <MathLatex formula="E = K + U = \tfrac{1}{2}mv^2 + \frac{kQq}{r}" />
                  在整個散射過程中保持守恆。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. 撞擊參數與散射角
                </h4>
                <p>
                  <strong>撞擊參數</strong> <MathLatex formula="b" /> 是入射粒子漸近運動直線與原子核之間的垂直距離。對無窮遠初動能
                  <MathLatex formula="K_0 = \tfrac{1}{2}mv_0^2" /> 而言，精確的拉塞福散射角為：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\theta = 2\operatorname{arccot}\!\left(\frac{2 b K_0}{kQq}\right) = 2\operatorname{atan2}(kQq,\; 2bK_0)"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  當 <MathLatex formula="b = 0" />（正面對撞）時，α 粒子會瞬間停下並以
                  <MathLatex formula="\theta = 180^\circ" /> 反向散射。大多數粒子具有較大的
                  <MathLatex formula="b" />，因此幾乎不偏轉地通過。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. 雙曲線軌道與最近距離
                </h4>
                <p>
                  散射軌跡為雙曲線的一支，其對撞特徵尺度為
                  <MathLatex formula="d = kQq / K_0" />，離心率為
                  <MathLatex formula="e = \sqrt{1 + (2b/d)^2}" />。由能量守恆與角動量守恆
                  <MathLatex formula="L = mv_0b" /> 可得精確的最近距離：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="r_{\min} = \frac{d + \sqrt{d^2 + 4b^2}}{2}"
                    :inline="false"
                  />
                </div>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  4. 探索指南
                </h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>單顆發射 / 粒子束掃描：</strong>發射單顆 α 粒子觀察即時能量轉換，或點擊<em>粒子束掃描 (11 顆 α 粒子)</em> 一次觀察完整雙曲線扇形分布並繪製
                    <MathLatex formula="\theta(b)" /> 曲線。
                  </li>
                  <li>
                    <strong>靶原子核預設：</strong>切換金 (Au)、銀 (Ag)、銅 (Cu)，觀察核電荷
                    <MathLatex formula="Z" /> 如何影響大角度散射機率。
                  </li>
                  <li>
                    <strong>漸近線發射：</strong>開啟時，粒子會從對應能量
                    <MathLatex formula="K_0" /> 的精確雙曲線上出發，使模擬軌跡與解析預覽完全重合；關閉則從準直器沿
                    <MathLatex formula="+\hat{x}" /> 直線射出。
                  </li>
                  <li>
                    <strong>360° 硫化鋅 (ZnS) 偵測環：</strong>綠色螢光閃爍會標記每次撞擊位置，包含大角度背向散射（<MathLatex formula="\theta > 90^\circ" />）。
                  </li>
                </ul>
                <p class="mt-2 text-xs opacity-80">
                  數值積分使用固定影格步長 <code>1/60 s</code> 切分為 24 個辛積分（symplectic）子步，並與
                  <code>cannon-es</code> 同步，確保正面反彈時能量誤差極小。
                </p>
              </section>
            </template>
            <template v-else>
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. Coulomb Repulsion &amp; Potential Energy
                </h4>
                <p>
                  In Rutherford's gold-foil experiment, positively charged alpha
                  particles (<MathLatex formula="q = +2e" />) are scattered by a
                  massive, positively charged atomic nucleus
                  (<MathLatex formula="Q = +Ze" />) fixed at the origin. The
                  electrostatic repulsion follows an inverse-square law:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\vec{F}(\vec{r}) = \frac{kQq}{r^2}\,\hat{r}, \qquad U(r) = \frac{kQq}{r}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  Because the Coulomb force is conservative, total mechanical
                  energy
                  <MathLatex formula="E = K + U = \tfrac{1}{2}mv^2 + \frac{kQq}{r}" />
                  remains constant throughout the encounter.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. Impact Parameter &amp; Scattering Angle
                </h4>
                <p>
                  The <strong>impact parameter</strong>
                  <MathLatex formula="b" /> is the perpendicular offset between
                  the incoming particle's asymptotic line of motion and the
                  nucleus. For an asymptotic kinetic energy
                  <MathLatex formula="K_0 = \tfrac{1}{2}mv_0^2" />, the exact
                  Rutherford scattering angle is:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\theta = 2\operatorname{arccot}\!\left(\frac{2 b K_0}{kQq}\right) = 2\operatorname{atan2}(kQq,\; 2bK_0)"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  When <MathLatex formula="b = 0" /> (head-on collision), the
                  alpha particle momentarily stops and backscatters at
                  <MathLatex formula="\theta = 180^\circ" />. Most particles have
                  large <MathLatex formula="b" /> and pass nearly undeflected.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. Hyperbolic Orbit &amp; Closest Approach
                </h4>
                <p>
                  The trajectory is a branch of a hyperbola with head-on turning
                  scale <MathLatex formula="d = kQq / K_0" /> and eccentricity
                  <MathLatex formula="e = \sqrt{1 + (2b/d)^2}" />. Conserving both
                  energy and angular momentum
                  <MathLatex formula="L = mv_0b" /> yields the exact distance of
                  closest approach:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="r_{\min} = \frac{d + \sqrt{d^2 + 4b^2}}{2}"
                    :inline="false"
                  />
                </div>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  4. How to Explore
                </h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>Launch / Beam Sweep:</strong> Fire a single alpha
                    particle to study energy conversion in real time, or click
                    <em>Beam Sweep (11 α)</em> to observe the full hyperbolic fan
                    and populate the <MathLatex formula="\theta(b)" /> curve.
                  </li>
                  <li>
                    <strong>Target Presets:</strong> Switch between Gold (Au),
                    Silver (Ag), and Copper (Cu) to see how nuclear charge
                    (<MathLatex formula="Z" />) increases large-angle scattering.
                  </li>
                  <li>
                    <strong>Asymptotic Launch:</strong> When enabled, the particle
                    starts on the exact incoming hyperbola for energy
                    <MathLatex formula="K_0" /> so the simulated trajectory matches
                    the analytical preview cleanly; disable it to launch straight
                    along <MathLatex formula="+\hat{x}" /> from the collimator.
                  </li>
                  <li>
                    <strong>360° ZnS Detector Ring:</strong> Glowing green
                    scintillation flashes mark every exit hit, including
                    backscattered (<MathLatex formula="\theta > 90^\circ" />)
                    trajectories.
                  </li>
                </ul>
                <p class="mt-2 text-xs opacity-80">
                  Integration uses a fixed frame step of <code>1/60 s</code> split
                  into 24 symplectic substeps synchronized with
                  <code>cannon-es</code> so energy drift stays tiny even during
                  head-on rebounds.
                </p>
              </section>
            </template>

            <section class="pt-2 border-t border-base-300">
              <h4
                class="font-bold text-base text-secondary flex items-center gap-1.5 mb-1"
              >
                <Icon name="lucide:box" class="h-4 w-4" />
                {{ ui.creditsTitle }}
              </h4>
              <p class="text-xs opacity-80 mb-2">
                {{ ui.creditsIntroBefore }}
                <a
                  href="https://polyfork.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link link-primary"
                  >Polyfork</a
                >
                {{ ui.creditsIntroAfter }}
              </p>
              <ul class="list-disc ml-5 text-xs space-y-0.5 opacity-80 grid grid-cols-1 sm:grid-cols-2 gap-x-4">
                <li v-for="credit in assetCredits" :key="credit.url">
                  <a
                    :href="credit.url"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >{{ credit.name }}</a
                  >
                  ({{ credit.tris }} tris)
                </li>
              </ul>
            </section>
          </div>

          <div class="modal-action mt-6">
            <button class="btn btn-primary" @click="showHelpModal = false">
              {{ ui.gotIt }}
            </button>
          </div>
        </div>
        <form method="dialog" class="modal-backdrop">
          <button @click="showHelpModal = false">{{ ui.close }}</button>
        </form>
      </dialog>
    </div>

    <!-- Draggable Vertical Resizer (Desktop only) -->
    <div
      class="hidden lg:flex w-2 h-full bg-base-300 hover:bg-primary cursor-col-resize items-center justify-center select-none transition-colors shadow-md shrink-0 z-20"
      :title="ui.resizeTitle"
      @mousedown="startResize"
    >
      <div class="h-8 w-1 bg-base-content/25 rounded"></div>
    </div>

    <!-- Right (Desktop) / Bottom (Mobile): Sidebar / Tabbed Controls -->
    <div
      class="flex flex-col w-full lg:h-full lg:w-[var(--sidebar-w)] lg:min-w-[260px] bg-base-100 lg:border-l border-t lg:border-t-0 border-base-300 shadow-2xl shrink-0 z-10"
      :style="{ '--sidebar-w': sidebarWidth + 'px' }"
    >
      <!-- Sidebar Header -->
      <div
        class="p-3 sm:p-4 border-b border-base-300 font-bold text-base sm:text-lg bg-base-200 flex justify-between items-center gap-2"
      >
        <span class="flex items-center gap-2 truncate">
          <Icon name="lucide:sliders-horizontal" class="h-5 w-5 text-primary" />
          {{ ui.sidebarTitle }}
        </span>
        <div class="flex items-center gap-1">
          <button
            class="btn btn-ghost btn-sm lg:btn-xs"
            :title="ui.resetCamera"
            @click="resetCameraView"
          >
            <Icon name="lucide:camera" class="h-4 w-4" />
          </button>
          <button
            class="btn btn-ghost btn-sm lg:btn-xs"
            :title="ui.helpBtnTitle"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:book-open" class="h-4 w-4" />
          </button>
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

      <!-- Scrollable Collapsible Panels (Control -> Chart -> Live Data) -->
      <div class="flex-grow lg:overflow-y-auto p-2 sm:p-3 lg:p-2 space-y-2 custom-scrollbar">
        <!-- PANEL 1: Control Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 border border-base-300 rounded-box"
          :class="activeMobileTab === 'control' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold uppercase tracking-wider items-center gap-2">
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content pt-3 lg:pt-1">
            <div class="flex flex-col gap-3">
              <!-- Target Nucleus Preset -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">
                    {{ ui.targetNucleus }}
                  </span>
                </label>
                <select
                  v-model="selectedPreset"
                  class="select select-bordered select-sm lg:select-xs w-full"
                  @change="applyPreset(selectedPreset)"
                >
                  <option value="gold">{{ ui.presetGold }}</option>
                  <option value="silver">{{ ui.presetSilver }}</option>
                  <option value="copper">{{ ui.presetCopper }}</option>
                  <option value="custom">{{ ui.presetCustom }}</option>
                </select>
              </div>

              <!-- Primary Action Buttons -->
              <div class="flex gap-2">
                <button
                  class="btn btn-primary btn-sm flex-1"
                  @click="startOrRestartSingle"
                >
                  <Icon
                    :name="hasStarted ? 'lucide:rotate-ccw' : 'lucide:rocket'"
                    class="h-4 w-4"
                  />
                  {{ hasStarted ? ui.restart : ui.start }}
                </button>
                <button
                  class="btn btn-sm flex-1"
                  :class="isRunning && !isPaused ? 'btn-warning' : 'btn-success'"
                  :disabled="!isRunning"
                  @click="togglePause"
                >
                  <Icon
                    :name="isRunning && !isPaused ? 'lucide:pause' : 'lucide:play'"
                    class="h-4 w-4"
                  />
                  {{ isRunning && !isPaused ? ui.pause : ui.resume }}
                </button>
              </div>

              <!-- Beam Sweep Button -->
              <button
                class="btn btn-accent btn-outline btn-sm w-full"
                @click="launchBeamSweep"
              >
                <Icon name="lucide:sparkles" class="h-4 w-4" />
                {{ ui.beamSweepBtn }}
              </button>

              <div
                class="divider my-0 text-[11px] uppercase tracking-wider opacity-60"
              >
                {{ ui.beamInteraction }}
              </div>

              <!-- Initial Speed v0 -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-medium">
                    {{ ui.initialSpeed }}
                  </span>
                  <span class="label-text-alt font-mono font-semibold">
                    {{ alphaVelocity.toFixed(1) }} m/s
                  </span>
                </label>
                <input
                  v-model.number="alphaVelocity"
                  type="range"
                  min="4"
                  max="22"
                  step="0.5"
                  class="range range-primary range-sm lg:range-xs"
                  @input="onParameterChange"
                />
              </div>

              <!-- Impact Parameter b -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-medium">
                    {{ ui.impactParam }}
                  </span>
                  <span class="label-text-alt font-mono font-semibold">
                    {{ impactParameter.toFixed(1) }} m
                  </span>
                </label>
                <input
                  v-model.number="impactParameter"
                  type="range"
                  min="0"
                  max="10"
                  step="0.1"
                  class="range range-accent range-sm lg:range-xs"
                  @input="onParameterChange"
                />
                <div
                  class="flex justify-between text-[10px] text-base-content/55 px-0.5"
                >
                  <span>0.0 ({{ ui.headOnShort }})</span>
                  <span>10.0 ({{ ui.grazingShort }})</span>
                </div>
              </div>

              <!-- Coulomb Strength kQq -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-medium">
                    {{ ui.coulombConst }}
                  </span>
                  <span class="label-text-alt font-mono font-semibold">
                    {{ coulombConstant }}
                  </span>
                </label>
                <input
                  v-model.number="coulombConstant"
                  type="range"
                  min="20"
                  max="500"
                  step="5"
                  class="range range-warning range-sm lg:range-xs"
                  @input="onCoulombSliderInput"
                />
              </div>

              <!-- Particle Mass m -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-medium">
                    {{ ui.alphaMass }}
                  </span>
                  <span class="label-text-alt font-mono font-semibold">
                    {{ particleMass.toFixed(2) }} kg
                  </span>
                </label>
                <input
                  v-model.number="particleMass"
                  type="range"
                  min="0.5"
                  max="3.0"
                  step="0.25"
                  class="range range-secondary range-sm lg:range-xs"
                  @input="onParameterChange"
                />
              </div>

              <!-- Time Scale -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-medium">
                    {{ ui.timeScale }}
                  </span>
                  <span class="label-text-alt font-mono font-semibold">
                    {{ simSpeed.toFixed(2) }}×
                  </span>
                </label>
                <input
                  v-model.number="simSpeed"
                  type="range"
                  min="0.25"
                  max="2.5"
                  step="0.25"
                  class="range range-info range-sm lg:range-xs"
                />
              </div>

              <div
                class="divider my-0 text-[11px] uppercase tracking-wider opacity-60"
              >
                {{ ui.sceneOptions }}
              </div>

              <label class="label cursor-pointer py-0.5 justify-between">
                <span class="label-text text-xs font-medium">
                  {{ ui.asymptoticLaunch }}
                </span>
                <input
                  v-model="asymptoticLaunch"
                  type="checkbox"
                  class="toggle toggle-xs toggle-primary"
                  @change="onParameterChange"
                />
              </label>

              <label class="label cursor-pointer py-0.5 justify-between">
                <span class="label-text text-xs font-medium">
                  {{ ui.showFoil }}
                </span>
                <input
                  v-model="showFoil"
                  type="checkbox"
                  class="toggle toggle-xs toggle-warning"
                  @change="updateFoilVisibility"
                />
              </label>

              <button
                class="btn btn-ghost btn-sm lg:btn-xs w-full text-base-content/70"
                :disabled="hitHistory.length === 0"
                @click="clearHitHistory"
              >
                <Icon name="lucide:trash-2" class="h-3.5 w-3.5" />
                {{ ui.clearHistory }} ({{ hitHistory.length }})
              </button>
            </div>
          </div>
        </div>

        <!-- PANEL 2: Chart Panel (Analysis Charts — live real-time) -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 border border-base-300 rounded-box"
          :class="activeMobileTab === 'chart' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold uppercase tracking-wider items-center gap-2">
            <Icon name="lucide:line-chart" class="h-4 w-4 text-secondary" />
            {{ ui.analysisCharts }}
          </div>
          <div class="collapse-content pt-3 lg:pt-1">
            <div class="flex flex-col gap-2.5">
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">
                    {{ ui.plotVariable }}
                  </span>
                </label>
                <select
                  v-model="chartVariable"
                  class="select select-bordered select-sm lg:select-xs w-full"
                >
                  <option value="energy">
                    {{ ui.chartOptEnergy }}
                  </option>
                  <option value="kinematics">
                    {{ ui.chartOptKinematics }}
                  </option>
                  <option value="force">
                    {{ ui.chartOptForce }}
                  </option>
                  <option value="scatteringCurve">
                    {{ ui.chartOptScattering }}
                  </option>
                </select>
              </div>

              <div
                class="h-60 sm:h-64 lg:h-52 w-full bg-white rounded-lg border border-base-300 p-1.5 relative"
              >
                <canvas ref="chartCanvas"></canvas>
              </div>

              <div
                class="text-[11px] text-center text-base-content/65 leading-snug"
              >
                <template v-if="chartVariable === 'scatteringCurve'">
                  {{ ui.hintScattering }}
                </template>
                <template v-else-if="chartVariable === 'energy'">
                  {{ ui.hintEnergy }}
                </template>
                <template v-else-if="chartVariable === 'kinematics'">
                  {{ ui.hintKinematics }}
                </template>
                <template v-else>
                  {{ ui.hintForce }}
                </template>
              </div>

              <button
                class="btn btn-sm lg:btn-xs btn-secondary w-full"
                :disabled="!canExportChart"
                @click="exportChartCSV"
              >
                <Icon name="lucide:download" class="h-3.5 w-3.5" />
                {{ ui.exportChartCsv }}
              </button>
            </div>
          </div>
        </div>

        <!-- PANEL 3: Live Data Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 border border-base-300 rounded-box"
          :class="activeMobileTab === 'data' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold uppercase tracking-wider items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.liveData }}
          </div>
          <div class="collapse-content pt-3 lg:pt-1">
            <div class="space-y-2.5 pt-1">
              <!-- Instantaneous Particle State -->
              <table class="table table-xs table-zebra w-full font-mono">
                <thead>
                  <tr>
                    <th class="font-sans">{{ ui.thParticleState }}</th>
                    <th class="text-right font-sans">{{ ui.thValue }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowTime }}</td>
                    <td class="text-right font-bold">{{ liveData.t }} s</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowSep }}</td>
                    <td class="text-right">{{ liveData.r }} m</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowSpeed }}</td>
                    <td class="text-right">{{ liveData.speed }} m/s</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowCoulombForce }}</td>
                    <td class="text-right">{{ liveData.force }} N</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowAccel }}</td>
                    <td class="text-right">{{ liveData.accel }} m/s²</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowDeflection }}</td>
                    <td class="text-right">{{ liveData.deflDeg }}°</td>
                  </tr>
                </tbody>
              </table>

              <!-- Energy Conservation -->
              <table class="table table-xs table-zebra w-full font-mono">
                <thead>
                  <tr>
                    <th class="font-sans">{{ ui.thEnergyCons }}</th>
                    <th class="text-right font-sans">{{ ui.thValue }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowKE }}</td>
                    <td class="text-right text-emerald-600 dark:text-emerald-400">
                      {{ liveData.ke }} J
                    </td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowPE }}</td>
                    <td class="text-right text-rose-600 dark:text-rose-400">
                      {{ liveData.pe }} J
                    </td>
                  </tr>
                  <tr class="bg-amber-500/10">
                    <td
                      class="font-sans font-semibold text-amber-700 dark:text-amber-300"
                    >
                      {{ ui.rowTotalE }}
                    </td>
                    <td
                      class="text-right font-bold text-amber-700 dark:text-amber-300"
                    >
                      {{ liveData.eTotal }} J
                    </td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowEnergyDrift }}</td>
                    <td class="text-right">{{ liveData.energyDriftPct }} %</td>
                  </tr>
                </tbody>
              </table>

              <!-- Analytical Comparison -->
              <table class="table table-xs table-zebra w-full font-mono">
                <thead>
                  <tr>
                    <th class="font-sans">{{ ui.thScatteringMetrics }}</th>
                    <th class="text-right font-sans">{{ ui.thSimTheory }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowClosest }} r<sub>min</sub></td>
                    <td class="text-right">
                      {{ liveData.rMinSim }} /
                      {{ theoreticalClosestApproach.toFixed(2) }} m
                    </td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowAngle }}</td>
                    <td class="text-right">
                      <span v-if="lastScatteringAngle !== null" class="text-success font-bold">
                        {{ lastScatteringAngle.toFixed(1) }}°
                      </span>
                      <span v-else class="opacity-50">—</span>
                      / {{ theoreticalAngleDeg.toFixed(1) }}°
                    </td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowEccentricity }}</td>
                    <td class="text-right">
                      {{ theoreticalEccentricity.toFixed(2) }}
                    </td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowHeadOnScale }}</td>
                    <td class="text-right">
                      {{ headOnScaleD.toFixed(2) }} m
                    </td>
                  </tr>
                  <tr v-if="angleErrorPct !== null">
                    <td class="font-sans font-semibold">{{ ui.rowAngleError }}</td>
                    <td class="text-right">{{ angleErrorPct.toFixed(2) }} %</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowRecordedHits }}</td>
                    <td class="text-right">{{ hitHistory.length }}</td>
                  </tr>
                </tbody>
              </table>

              <button
                class="btn btn-sm btn-outline w-full"
                :disabled="logCount === 0"
                @click="exportLogsToCSV"
              >
                <Icon name="lucide:file-spreadsheet" class="h-4 w-4" />
                {{ ui.exportSimCsv }}
              </button>
              <div class="text-[10px] text-center text-base-content/55">
                {{ ui.loggedFramesPrefix }} {{ logCount }} {{ ui.loggedFramesSuffix }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  ref,
  reactive,
  computed,
  watch,
  nextTick,
  onMounted,
  onBeforeUnmount,
} from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as CANNON from "cannon-es";
import Chart from "chart.js/auto";
import {
  usePolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

// --- Constants ---
const DESKTOP_BREAKPOINT = 1024;
const CHAMBER_Y = 4.2;
const DETECTOR_RADIUS = 17.5;
const START_X = -15.6;
const FIXED_DT = 1 / 60;
const SUBSTEPS = 24;
const MAX_TRAIL_POINTS = 600;
const MAX_COMPANION_PARTICLES = 10;
const CHART_REDRAW_EVERY_N_FRAMES = 4;
const FLOOR_TILE_SIZE = 10;

type MobilePanelTab = "control" | "chart" | "data";
type NucleusPresetKey = "gold" | "silver" | "copper" | "custom";
type ChartVariableKey =
  | "energy"
  | "kinematics"
  | "force"
  | "scatteringCurve";

interface PresetConfig {
  label: string;
  coulombConstant: number;
  nucleusColor: number;
  emissiveColor: number;
  zNumber: number;
}

const PRESETS: Record<Exclude<NucleusPresetKey, "custom">, PresetConfig> = {
  gold: {
    label: "Gold (Au, Z=79)",
    coulombConstant: 220,
    nucleusColor: 0xfbbf24,
    emissiveColor: 0xb45309,
    zNumber: 79,
  },
  silver: {
    label: "Silver (Ag, Z=47)",
    coulombConstant: 130,
    nucleusColor: 0xdbeafe,
    emissiveColor: 0x3b82f6,
    zNumber: 47,
  },
  copper: {
    label: "Copper (Cu, Z=29)",
    coulombConstant: 80,
    nucleusColor: 0xf97316,
    emissiveColor: 0x9a3412,
    zNumber: 29,
  },
};

const assetCredits = [
  {
    name: "Lab Floor Tile",
    tris: 118,
    url: "https://polyfork.dev/asset/lab-floor-tile-ad0da8",
  },
  {
    name: "Floor Target Ring",
    tris: 864,
    url: "https://polyfork.dev/asset/floor-target-ring-d55035",
  },
  {
    name: "Display Plinth",
    tris: 172,
    url: "https://polyfork.dev/asset/display-plinth-7360f7",
  },
  {
    name: "Celestial Beacon",
    tris: 782,
    url: "https://polyfork.dev/asset/celestial-beacon-1cea46",
  },
  {
    name: "Nav Beacon",
    tris: 556,
    url: "https://polyfork.dev/asset/nav-beacon-1211c9",
  },
  {
    name: "Oscilloscope Bench Station",
    tris: 740,
    url: "https://polyfork.dev/asset/oscilloscope-bench-station-495b09",
  },
  {
    name: "Gauge and Valve Panel",
    tris: 750,
    url: "https://polyfork.dev/asset/gauge-and-valve-panel-f2164c",
  },
  {
    name: "Medical Gas Cylinder",
    tris: 522,
    url: "https://polyfork.dev/asset/medical-gas-cylinder-a2d6a7",
  },
  {
    name: "Lab Bench",
    tris: 594,
    url: "https://polyfork.dev/asset/lab-bench-740e7b",
  },
  {
    name: "Lab Stool",
    tris: 642,
    url: "https://polyfork.dev/asset/lab-stool-022713",
  },
  {
    name: "Globe Lamp",
    tris: 486,
    url: "https://polyfork.dev/asset/globe-lamp-346cb6",
  },
  {
    name: "Teaching Board",
    tris: 382,
    url: "https://polyfork.dev/asset/teaching-board-7ba611",
  },
];

interface LogEntry {
  time: number;
  x: number;
  z: number;
  r: number;
  vx: number;
  vz: number;
  speed: number;
  force: number;
  accel: number;
  deflAngleDeg: number;
  kineticEnergy: number;
  potentialEnergy: number;
  totalEnergy: number;
  energyDriftPct: number;
  impactParameter: number;
  coulombConstant: number;
}

interface HitRecord {
  b: number;
  thetaDeg: number;
  thetaTheoryDeg: number;
  coulombConstant: number;
  v0: number;
  mass: number;
  hitX: number;
  hitZ: number;
}

interface CompanionParticle {
  b: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  active: boolean;
  rMin: number;
  colorHex: number;
  mesh: THREE.Mesh;
  trailLine: THREE.Line;
  trailBuffer: Float32Array;
  trailCount: number;
  lastTrailX: number;
  lastTrailZ: number;
}

interface ScintillationFlash {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  age: number;
  permanent: boolean;
}

// --- Reactive UI State ---
const mainContainer = ref<HTMLElement | null>(null);
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvas = ref<HTMLCanvasElement | null>(null);

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const isLoadingAssets = ref(true);
const assetLoadError = ref(false);
const showHelpModal = ref(false);

const selectedPreset = ref<NucleusPresetKey>("gold");
const alphaVelocity = ref(10.0);
const impactParameter = ref(2.2);
const coulombConstant = ref(220);
const particleMass = ref(1.0);
const simSpeed = ref(1.0);
const asymptoticLaunch = ref(true);
const showFoil = ref(true);

const showVectors = ref(true);
const showTheoryCurve = ref(true);
const showTrails = ref(true);
const chartVariable = ref<ChartVariableKey>("energy");

const isRunning = ref(false);
const isPaused = ref(false);
const hasStarted = ref(false);
const isCompleted = ref(false);
const isBeamSweepMode = ref(false);
const lastScatteringAngle = ref<number | null>(null);
const logCount = ref(0);

const liveData = reactive({
  t: "0.00",
  r: "15.75",
  speed: "10.00",
  force: "0.89",
  accel: "0.89",
  deflDeg: "0.0",
  ke: "50.00",
  pe: "13.97",
  eTotal: "63.97",
  energyDriftPct: "0.000",
  rMinSim: "—",
});

// Plain arrays for fast logging without deep Vue proxy overhead
const dataLog: LogEntry[] = [];
const hitHistory = ref<HitRecord[]>([]);

// --- Derived Analytical Physics ---
const asymptoticKineticEnergy = computed(
  () => 0.5 * particleMass.value * alphaVelocity.value * alphaVelocity.value
);

const headOnScaleD = computed(() => {
  const k0 = Math.max(1e-6, asymptoticKineticEnergy.value);
  return coulombConstant.value / k0;
});

const theoreticalAngleDeg = computed(() => {
  const k0 = Math.max(1e-6, asymptoticKineticEnergy.value);
  const rad =
    2 * Math.atan2(coulombConstant.value, 2 * Math.abs(impactParameter.value) * k0);
  return (rad * 180) / Math.PI;
});

const theoreticalClosestApproach = computed(() => {
  const d = headOnScaleD.value;
  const b = Math.abs(impactParameter.value);
  return 0.5 * (d + Math.sqrt(d * d + 4 * b * b));
});

const theoreticalEccentricity = computed(() => {
  const d = Math.max(1e-6, headOnScaleD.value);
  const b = Math.abs(impactParameter.value);
  return Math.sqrt(1 + Math.pow((2 * b) / d, 2));
});

const angleErrorPct = computed(() => {
  if (lastScatteringAngle.value === null) return null;
  const denom = Math.max(1e-3, theoreticalAngleDeg.value);
  return (
    (Math.abs(lastScatteringAngle.value - theoreticalAngleDeg.value) / denom) *
    100
  );
});

// --- i18n ---
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");
const ui = computed(() =>
  isZh.value
    ? {
        loadingAssets: "正在載入低多邊形實驗室資源...",
        assetFallback: "部分 3D 模型載入失敗，改用備用幾何體。",
        hudTitle: "拉塞福散射實驗室",
        statusLabel: "狀態：",
        targetLabel: "靶核：",
        timeLabel: "時間：",
        sepLabel: "距離 r：",
        angleLabel: "散射角 θ：",
        hitShort: "擊中",
        theoryAngleLabel: "理論 θ：",
        driftLabel: "誤差 ΔE：",
        toggleVectorsTitle: "切換速度、庫倫力與最近距離輔助線",
        vectors: "向量",
        toggleTheoryTitle: "切換解析雙曲線預覽",
        theory: "理論",
        toggleTrailsTitle: "切換軌跡線",
        trails: "軌跡",
        helpBtnTitle: "物理解說與模型致謝",
        legendV: "v (速度)",
        legendF: "F (庫倫力)",
        legendClosest: "最近距離",
        legendHyperbola: "雙曲線",
        legendZns: "ZnS 擊中",
        camOrbit: "拖曳：旋轉",
        camPan: "右鍵拖曳：平移",
        camZoom: "滾輪：縮放",
        modalTitle: "物理概念：拉塞福散射",
        creditsTitle: "3D 模型致謝（CC BY 4.0）",
        creditsIntroBefore: "重複使用的免費低多邊形 .glb 模型來自",
        creditsIntroAfter: "（CC BY 4.0 授權）：",
        gotIt: "了解了！",
        close: "關閉",
        resizeTitle: "拖曳以調整側邊欄寬度",
        sidebarTitle: "散射實驗室",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        resetCamera: "重設相機視角",
        controlPanel: "控制面板",
        targetNucleus: "靶原子核",
        presetGold: "金 (Au, Z = 79)",
        presetSilver: "銀 (Ag, Z = 47)",
        presetCopper: "銅 (Cu, Z = 29)",
        presetCustom: "自訂原子核",
        start: "開始",
        restart: "重新開始",
        pause: "暫停",
        resume: "繼續",
        beamSweepBtn: "粒子束掃描 (11 顆 α 粒子)",
        beamInteraction: "粒子束與交互作用",
        initialSpeed: "初始速率 (v₀)",
        impactParam: "撞擊參數 (b)",
        headOnShort: "正面 180°",
        grazingShort: "掠射",
        coulombConst: "庫倫常數乘積 (kQq)",
        alphaMass: "α 粒子質量 (m)",
        timeScale: "時間倍率",
        sceneOptions: "場景選項",
        asymptoticLaunch: "漸近線發射（精確雙曲線）",
        showFoil: "顯示金箔與等位面",
        clearHistory: "清除偵測器紀錄",
        analysisCharts: "分析圖表",
        plotVariable: "繪圖變數",
        chartOptEnergy: "力學能 K / U / E (J vs s)",
        chartOptKinematics: "距離 r (m) 與速率 |v| (m/s)",
        chartOptForce: "庫倫排斥力 |F| (N vs s)",
        chartOptScattering: "散射角 θ 對撞擊參數 b",
        hintScattering: "模擬偵測器擊中點疊加於精確拉塞福理論曲線上（依當前 v₀、kQq、m 計算）。",
        hintEnergy: "動能在最近距離附近轉為靜電位能，總能量 E 維持平坦守恆。",
        hintKinematics: "距離在接近原子核時達到雙曲線最小值 r_min，同時速率減慢。",
        hintForce: "平方反在庫倫力在最近距離處形成尖銳峰值。",
        exportChartCsv: "匯出圖表數據 (CSV)",
        liveData: "即時數據",
        thParticleState: "粒子狀態",
        thEnergyCons: "能量守恆",
        thScatteringMetrics: "散射指標",
        thValue: "數值",
        thSimTheory: "模擬 / 理論",
        rowTime: "時間 (t)",
        rowSep: "距離 (r)",
        rowSpeed: "速率 (|v|)",
        rowCoulombForce: "庫倫力 (|F|)",
        rowAccel: "加速度 (|a|)",
        rowDeflection: "偏轉角 θ(t)",
        rowKE: "動能 (K)",
        rowPE: "位能 (U)",
        rowTotalE: "總能量 (E)",
        rowEnergyDrift: "能量誤差 (ΔE)",
        rowClosest: "最近距離",
        rowAngle: "散射角 θ",
        rowEccentricity: "離心率 (e)",
        rowHeadOnScale: "對撞尺度 (d)",
        rowAngleError: "角度誤差",
        rowRecordedHits: "已記錄擊中數",
        exportSimCsv: "匯出模擬數據 (CSV)",
        loggedFramesPrefix: "已記錄影格：",
        loggedFramesSuffix: "（匯出所有物理欄位）",
        statusScattered: "已散射",
        statusPaused: "已暫停",
        statusBeamSweep: "粒子束掃描中",
        statusRunning: "執行中",
        statusReady: "準備就緒",
        customPrefix: "自訂",
        chartTimeAxis: "時間 t (s)",
        chartEnergyAxis: "能量 (J)",
        chartImpactAxis: "撞擊參數 b (m)",
        chartAngleAxis: "散射角 θ (°)",
        chartTheoryCurve: "拉塞福理論 θ(b)",
        chartSimHits: "模擬擊中點",
        chartKE: "動能 K (J)",
        chartPE: "位能 U (J)",
        chartTotalE: "總能 E (J)",
        chartSep: "距離 r (m)",
        chartSpeed: "速率 |v| (m/s)",
        chartKinAxis: "距離 (m) / 速率 (m/s)",
        chartForce: "庫倫力 |F| (N)",
        chartForceAxis: "作用力 |F| (N)",
      }
    : {
        loadingAssets: "Loading low-poly lab assets...",
        assetFallback: "Some 3D models failed to load; using fallback geometry.",
        hudTitle: "Rutherford Scattering Lab",
        statusLabel: "Status:",
        targetLabel: "Target:",
        timeLabel: "Time:",
        sepLabel: "Sep r:",
        angleLabel: "Angle θ:",
        hitShort: "hit",
        theoryAngleLabel: "Theory θ:",
        driftLabel: "Drift ΔE:",
        toggleVectorsTitle: "Toggle Velocity, Coulomb Force & Closest-Approach Guides",
        vectors: "Vectors",
        toggleTheoryTitle: "Toggle Analytical Hyperbola Preview",
        theory: "Theory",
        toggleTrailsTitle: "Toggle Trajectory Trails",
        trails: "Trails",
        helpBtnTitle: "Physics Explanation & Credits",
        legendV: "v (Velocity)",
        legendF: "F (Coulomb)",
        legendClosest: "Closest",
        legendHyperbola: "Hyperbola",
        legendZns: "ZnS Hit",
        camOrbit: "Drag: Orbit",
        camPan: "Right-drag: Pan",
        camZoom: "Scroll: Zoom",
        modalTitle: "Physics Concepts: Rutherford Scattering",
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsIntroBefore: "Reused low-poly .glb models from",
        creditsIntroAfter: "under CC BY 4.0:",
        gotIt: "Got it!",
        close: "close",
        resizeTitle: "Drag to resize sidebar",
        sidebarTitle: "Scattering Lab",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        resetCamera: "Reset Camera View",
        controlPanel: "Control Panel",
        targetNucleus: "Target Nucleus",
        presetGold: "Gold (Au, Z = 79)",
        presetSilver: "Silver (Ag, Z = 47)",
        presetCopper: "Copper (Cu, Z = 29)",
        presetCustom: "Custom Nucleus",
        start: "Start",
        restart: "Restart",
        pause: "Pause",
        resume: "Resume",
        beamSweepBtn: "Beam Sweep (11 α Particles)",
        beamInteraction: "Beam & Interaction",
        initialSpeed: "Initial Speed (v₀)",
        impactParam: "Impact Parameter (b)",
        headOnShort: "Head-on 180°",
        grazingShort: "Grazing",
        coulombConst: "Coulomb Constant (kQq)",
        alphaMass: "Alpha Mass (m)",
        timeScale: "Time Scale",
        sceneOptions: "Scene Options",
        asymptoticLaunch: "Asymptotic Launch (Exact Hyperbola)",
        showFoil: "Show Gold Foil & Equipotentials",
        clearHistory: "Clear Detector Hit History",
        analysisCharts: "Analysis Charts",
        plotVariable: "Plot Variable",
        chartOptEnergy: "Mechanical Energy K / U / E (J vs s)",
        chartOptKinematics: "Separation r (m) & Speed |v| (m/s)",
        chartOptForce: "Coulomb Repulsion Force |F| (N vs s)",
        chartOptScattering: "Scattering Angle θ vs Impact Parameter b",
        hintScattering: "Simulated detector hits overlaid on the exact Rutherford curve (for current v₀, kQq, m).",
        hintEnergy: "Kinetic energy dips into electrostatic potential near closest approach while total E stays flat.",
        hintKinematics: "Distance reaches its hyperbolic minimum r_min as speed slows near the nucleus.",
        hintForce: "Sharp inverse-square Coulomb spike peaks at closest approach.",
        exportChartCsv: "Export Chart Data (CSV)",
        liveData: "Live Data",
        thParticleState: "Particle State",
        thEnergyCons: "Energy Conservation",
        thScatteringMetrics: "Scattering Metrics",
        thValue: "Value",
        thSimTheory: "Sim / Theory",
        rowTime: "Time (t)",
        rowSep: "Separation (r)",
        rowSpeed: "Speed (|v|)",
        rowCoulombForce: "Coulomb Force (|F|)",
        rowAccel: "Acceleration (|a|)",
        rowDeflection: "Deflection θ(t)",
        rowKE: "Kinetic Energy (K)",
        rowPE: "Potential Energy (U)",
        rowTotalE: "Total Energy (E)",
        rowEnergyDrift: "Energy Drift (ΔE)",
        rowClosest: "Closest",
        rowAngle: "Angle θ",
        rowEccentricity: "Eccentricity (e)",
        rowHeadOnScale: "Head-on Scale (d)",
        rowAngleError: "Angle Error",
        rowRecordedHits: "Recorded Hits",
        exportSimCsv: "Export Simulation Data (CSV)",
        loggedFramesPrefix: "Logged frames:",
        loggedFramesSuffix: "(exports all physical columns)",
        statusScattered: "Scattered",
        statusPaused: "Paused",
        statusBeamSweep: "Beam Sweep",
        statusRunning: "Running",
        statusReady: "Ready",
        customPrefix: "Custom",
        chartTimeAxis: "Time t (s)",
        chartEnergyAxis: "Energy (J)",
        chartImpactAxis: "Impact Parameter b (m)",
        chartAngleAxis: "Scattering Angle θ (°)",
        chartTheoryCurve: "Rutherford Theory θ(b)",
        chartSimHits: "Simulated Hits",
        chartKE: "Kinetic K (J)",
        chartPE: "Potential U (J)",
        chartTotalE: "Total E (J)",
        chartSep: "Separation r (m)",
        chartSpeed: "Speed |v| (m/s)",
        chartKinAxis: "Distance (m) / Speed (m/s)",
        chartForce: "Coulomb Force |F| (N)",
        chartForceAxis: "Force |F| (N)",
      }
);

watch(locale, () => {
  updateChart();
});

const currentPresetLabel = computed(() => {
  if (selectedPreset.value === "custom") {
    return `${ui.value.customPrefix} (kQq=${coulombConstant.value})`;
  }
  if (selectedPreset.value === "gold") return ui.value.presetGold;
  if (selectedPreset.value === "silver") return ui.value.presetSilver;
  return ui.value.presetCopper;
});

const simulationStatus = computed(() => {
  if (isCompleted.value) return ui.value.statusScattered;
  if (isRunning.value && isPaused.value) return ui.value.statusPaused;
  if (isRunning.value)
    return isBeamSweepMode.value
      ? ui.value.statusBeamSweep
      : ui.value.statusRunning;
  return ui.value.statusReady;
});

const statusColorClass = computed(() => {
  if (isCompleted.value) return "text-lime-300";
  if (isRunning.value && isPaused.value) return "text-amber-300";
  if (isRunning.value) return "text-emerald-400";
  return "text-sky-300";
});

const canExportChart = computed(() => {
  if (chartVariable.value === "scatteringCurve") return true;
  return logCount.value > 0;
});

// --- Polyfork Asset & Disposal Tracking ---
const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();
const loadedModels: NormalizedPolyforkModel[] = [];
const disposedGeometries: THREE.BufferGeometry[] = [];
const disposedMaterials: THREE.Material[] = [];
const disposedTextures: THREE.Texture[] = [];

// --- Non-reactive Three.js & Physics Handles ---
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let resizeObserver: ResizeObserver | null = null;
let chartInstance: Chart | null = null;
let animationFrameId: number | null = null;

// Physics world (cannon-es)
let world: CANNON.World | null = null;
let alphaBody: CANNON.Body | null = null;
let simulationTime = 0;
let frameCounter = 0;
let initialEnergy = 0;
let minDistanceSim = Infinity;
let closestPosSim = new THREE.Vector3();
let simAccumulator = 0;

// Three.js Scene Objects
let nucleusGroup: THREE.Group | null = null;
let nucleusCoreMesh: THREE.Mesh | null = null;
let nucleusCoreMaterial: THREE.MeshStandardMaterial | null = null;
let nucleusLight: THREE.PointLight | null = null;
let nucleusHaloMesh: THREE.Mesh | null = null;
let foilGroup: THREE.Group | null = null;
let equipotentialGroup: THREE.Group | null = null;
let detectorRingGroup: THREE.Group | null = null;
let detectorBeacons: { root: THREE.Object3D; light: THREE.PointLight; angle: number }[] = [];
let emitterAssembly: THREE.Group | null = null;
let alphaMesh: THREE.Mesh | null = null;
let alphaTrailLine: THREE.Line | null = null;
let alphaTrailBuffer: Float32Array | null = null;
let alphaTrailCount = 0;
let lastTrailX = Infinity;
let lastTrailZ = Infinity;

// Visual cues
let velArrow: THREE.ArrowHelper | null = null;
let forceArrow: THREE.ArrowHelper | null = null;
let impactGuideGroup: THREE.Group | null = null;
let impactLine: THREE.Line | null = null;
let closestMarker: THREE.Mesh | null = null;
let closestLine: THREE.Line | null = null;
let theoryLine: THREE.Line | null = null;
let theoryAsymptoteLine: THREE.Line | null = null;
let companions: CompanionParticle[] = [];
const flashes: ScintillationFlash[] = [];
const hitMarkers: THREE.Mesh[] = [];

// Reused scratch vectors for zero-GC updates
const tmpVecA = new THREE.Vector3();
const tmpVecB = new THREE.Vector3();

// --- Helper: Disposal Tracking ---
function trackGeometry<T extends THREE.BufferGeometry>(geo: T): T {
  disposedGeometries.push(geo);
  return geo;
}

function trackMaterial<T extends THREE.Material>(mat: T): T {
  disposedMaterials.push(mat);
  return mat;
}

function trackTexture<T extends THREE.Texture>(tex: T): T {
  disposedTextures.push(tex);
  return tex;
}

// --- Exact Hyperbolic Orbit Math ---
function computeLaunchState(
  b: number,
  v0: number,
  kQq: number,
  m: number,
  useAsymptotic: boolean
): { x: number; z: number; vx: number; vz: number } {
  const kInf = 0.5 * m * v0 * v0;
  const d = kQq / Math.max(1e-6, kInf);
  const startR = DETECTOR_RADIUS - 0.8;

  // Ensure start position is safely outside the head-on turning point
  const effectiveStartX = -Math.max(
    Math.abs(START_X),
    Math.min(DETECTOR_RADIUS - 0.4, d + 2.0)
  );
  const clampedB = Math.max(-DETECTOR_RADIUS + 2.0, Math.min(DETECTOR_RADIUS - 2.0, b));

  if (!useAsymptotic) {
    return {
      x: effectiveStartX,
      z: clampedB,
      vx: v0,
      vz: 0,
    };
  }

  // Exact incoming point on the repulsive Kepler/Rutherford hyperbola
  if (Math.abs(clampedB) < 1e-4) {
    const r0 = Math.max(Math.abs(effectiveStartX), d + 0.5);
    const speedSq = Math.max(0.05, (2 / m) * (kInf - kQq / r0));
    return {
      x: -r0,
      z: 0,
      vx: Math.sqrt(speedSq),
      vz: 0,
    };
  }

  const a = d / 2;
  const e = Math.sqrt(1 + (clampedB * clampedB) / (a * a));
  const p = (clampedB * clampedB) / a;
  const sgn = clampedB >= 0 ? 1 : -1;
  const thetaMax = Math.acos(Math.min(1, 1 / e));
  const phi0 = Math.PI - sgn * thetaMax; // Periapsis angle

  const rAt = (th: number) => p / Math.max(1e-6, e * Math.cos(th) - 1);

  // Choose incoming branch point inside DETECTOR_RADIUS with x <= startX if possible
  const targetX = Math.max(-Math.sqrt(Math.max(4, startR * startR - clampedB * clampedB)), effectiveStartX);
  let lo = 0.02;
  let hi = 0.99995;
  for (let i = 0; i < 48; i++) {
    const mid = 0.5 * (lo + hi);
    const th = sgn * mid * thetaMax;
    const r = rAt(th);
    const cx = r * Math.cos(phi0 + th);
    if (cx > targetX) lo = mid;
    else hi = mid;
  }

  const th = sgn * 0.5 * (lo + hi) * thetaMax;
  const r = Math.min(rAt(th), DETECTOR_RADIUS - 0.5);
  const phi = phi0 + th;
  const x = r * Math.cos(phi);
  const z = r * Math.sin(phi);

  const drdth = (r * r * e * Math.sin(th)) / p;
  const dthSign = -sgn;
  const dx = (drdth * Math.cos(phi) - r * Math.sin(phi)) * dthSign;
  const dz = (drdth * Math.sin(phi) + r * Math.cos(phi)) * dthSign;
  const dlen = Math.max(1e-6, Math.hypot(dx, dz));
  const speedSq = Math.max(0.05, (2 / m) * (kInf - kQq / r));
  const speed = Math.sqrt(speedSq);

  return {
    x,
    z,
    vx: (dx / dlen) * speed,
    vz: (dz / dlen) * speed,
  };
}

function sampleHyperbolaPoints(
  b: number,
  v0: number,
  kQq: number,
  m: number,
  useAsymptotic: boolean
): THREE.Vector3[] {
  const init = computeLaunchState(b, v0, kQq, m, useAsymptotic);
  let x = init.x;
  let z = init.z;
  let vx = init.vx;
  let vz = init.vz;
  const pts: THREE.Vector3[] = [new THREE.Vector3(x, CHAMBER_Y, z)];
  const dt = 1 / 240;
  let t = 0;

  for (let i = 0; i < 6500; i++) {
    const r2 = Math.max(0.04, x * x + z * z);
    const r = Math.sqrt(r2);
    const f = kQq / (r2 * r);
    const vxHalf = vx + 0.5 * ((f * x) / m) * dt;
    const vzHalf = vz + 0.5 * ((f * z) / m) * dt;
    x += vxHalf * dt;
    z += vzHalf * dt;

    const r2n = Math.max(0.04, x * x + z * z);
    const rn = Math.sqrt(r2n);
    const fn = kQq / (r2n * rn);
    vx = vxHalf + 0.5 * ((fn * x) / m) * dt;
    vz = vzHalf + 0.5 * ((fn * z) / m) * dt;
    t += dt;

    if (i % 6 === 0) {
      pts.push(new THREE.Vector3(x, CHAMBER_Y, z));
    }
    if (rn >= DETECTOR_RADIUS && x * vx + z * vz > 0 && t > 0.15) {
      pts.push(new THREE.Vector3(x, CHAMBER_Y, z));
      break;
    }
  }
  return pts;
}

// --- Canvas Texture Helper for Degree Labels ---
function createLabelSprite(
  text: string,
  color = "#cbd5e1",
  bgColor = "rgba(15, 23, 42, 0.72)"
): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(8, 8, 144, 48, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = "bold 28px ui-monospace, SFMono-Regular, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 80, 33);

  const tex = trackTexture(new THREE.CanvasTexture(c));
  const mat = trackMaterial(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.2, 1.28, 1);
  return sprite;
}

// --- Scene Construction ---
function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);
  scene.fog = new THREE.FogExp2(0x0b1220, 0.0085);

  const width = canvasContainer.value.clientWidth || window.innerWidth;
  const height = canvasContainer.value.clientHeight || window.innerHeight;

  camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 250);
  camera.position.set(2, 26, 36);
  camera.lookAt(0, CHAMBER_Y, 0);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  // Lighting
  const hemi = new THREE.HemisphereLight(0xcbe1ff, 0x1e293b, 0.85);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff4df, 1.35);
  keyLight.position.set(16, 34, 20);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 90;
  keyLight.shadow.camera.left = -30;
  keyLight.shadow.camera.right = 30;
  keyLight.shadow.camera.top = 30;
  keyLight.shadow.camera.bottom = -30;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
  rimLight.position.set(-22, 18, -18);
  scene.add(rimLight);

  // Subtle base floor plane beneath tiles
  const floorGeo = trackGeometry(new THREE.PlaneGeometry(180, 180));
  const floorMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.9,
      metalness: 0.1,
    })
  );
  const floorPlane = new THREE.Mesh(floorGeo, floorMat);
  floorPlane.rotation.x = -Math.PI / 2;
  floorPlane.position.y = -0.02;
  floorPlane.receiveShadow = true;
  scene.add(floorPlane);

  // Build scattering chamber primitives & guides
  buildDetectorChamber();
  buildNucleusAssembly();
  buildGoldFoilAndEquipotentials();
  buildEmitterAssembly();
  buildAlphaParticleAndCues();
  buildCompanionParticles();

  initOrbitControls();
}

function initOrbitControls() {
  if (!camera || !renderer) return;
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.set(0, CHAMBER_Y * 0.85, 0);
  controls.minDistance = 8;
  controls.maxDistance = 85;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.update();
}

function buildDetectorChamber() {
  if (!scene) return;
  detectorRingGroup = new THREE.Group();

  // Translucent 360-degree fluorescent ZnS cylindrical screen
  const screenHeight = 3.2;
  const screenGeo = trackGeometry(
    new THREE.CylinderGeometry(
      DETECTOR_RADIUS,
      DETECTOR_RADIUS,
      screenHeight,
      96,
      1,
      true
    )
  );
  const screenMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.16,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      roughness: 0.35,
      metalness: 0.1,
      depthWrite: false,
    })
  );
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.y = CHAMBER_Y;
  detectorRingGroup.add(screenMesh);

  // Top & bottom metallic rims
  const rimGeo = trackGeometry(new THREE.TorusGeometry(DETECTOR_RADIUS, 0.12, 12, 96));
  const rimMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.35,
      metalness: 0.85,
    })
  );
  const topRim = new THREE.Mesh(rimGeo, rimMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = CHAMBER_Y + screenHeight / 2;
  detectorRingGroup.add(topRim);

  const botRim = new THREE.Mesh(rimGeo, rimMat);
  botRim.rotation.x = Math.PI / 2;
  botRim.position.y = CHAMBER_Y - screenHeight / 2;
  detectorRingGroup.add(botRim);

  // Subtle horizontal reference disc (scattering plane grid)
  const polarGrid = new THREE.PolarGridHelper(
    DETECTOR_RADIUS,
    12,
    6,
    64,
    0x334155,
    0x1e293b
  );
  polarGrid.position.y = CHAMBER_Y - 0.02;
  detectorRingGroup.add(polarGrid);

  // Support struts down to floor every 60°
  const strutGeo = trackGeometry(
    new THREE.CylinderGeometry(0.12, 0.16, CHAMBER_Y - screenHeight / 2, 10)
  );
  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3 + Math.PI / 6;
    const strut = new THREE.Mesh(strutGeo, rimMat);
    strut.position.set(
      Math.cos(ang) * DETECTOR_RADIUS,
      (CHAMBER_Y - screenHeight / 2) / 2,
      Math.sin(ang) * DETECTOR_RADIUS
    );
    strut.castShadow = true;
    detectorRingGroup.add(strut);
  }

  // Degree tick marks & labels (0° forward along +X, ±90°, 180° backscatter)
  const ticks = [
    { deg: 0, label: "0°" },
    { deg: 30, label: "30°" },
    { deg: 60, label: "60°" },
    { deg: 90, label: "90°" },
    { deg: 120, label: "120°" },
    { deg: 150, label: "150°" },
    { deg: 180, label: "180°" },
    { deg: -30, label: "30°" },
    { deg: -60, label: "60°" },
    { deg: -90, label: "90°" },
    { deg: -120, label: "120°" },
    { deg: -150, label: "150°" },
  ];
  const tickGeo = trackGeometry(new THREE.BoxGeometry(0.55, 0.14, 0.14));
  const tickMat = trackMaterial(
    new THREE.MeshBasicMaterial({ color: 0x34d399 })
  );

  for (const t of ticks) {
    const rad = (t.deg * Math.PI) / 180;
    const tx = Math.cos(rad) * (DETECTOR_RADIUS + 0.05);
    const tz = Math.sin(rad) * (DETECTOR_RADIUS + 0.05);
    const tick = new THREE.Mesh(tickGeo, tickMat);
    tick.position.set(tx, CHAMBER_Y + screenHeight / 2 + 0.12, tz);
    tick.rotation.y = -rad;
    detectorRingGroup.add(tick);

    const sprite = createLabelSprite(
      t.label,
      t.deg === 180 ? "#fda4af" : t.deg === 0 ? "#6ee7b7" : "#e2e8f0"
    );
    sprite.position.set(
      Math.cos(rad) * (DETECTOR_RADIUS + 1.1),
      CHAMBER_Y + screenHeight / 2 + 1.15,
      Math.sin(rad) * (DETECTOR_RADIUS + 1.1)
    );
    detectorRingGroup.add(sprite);
  }

  scene.add(detectorRingGroup);
}

function buildNucleusAssembly() {
  if (!scene) return;
  nucleusGroup = new THREE.Group();
  nucleusGroup.position.set(0, CHAMBER_Y, 0);

  // Brass stem connecting pedestal to nucleus
  const stemGeo = trackGeometry(new THREE.CylinderGeometry(0.11, 0.16, CHAMBER_Y - 1.2, 16));
  const stemMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.3,
      metalness: 0.85,
    })
  );
  const stem = new THREE.Mesh(stemGeo, stemMat);
  stem.position.y = -(CHAMBER_Y - 1.2) / 2 - 0.5;
  stem.castShadow = true;
  nucleusGroup.add(stem);

  // Glowing nucleus core
  const coreGeo = trackGeometry(new THREE.SphereGeometry(0.95, 32, 32));
  nucleusCoreMaterial = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: PRESETS.gold.nucleusColor,
      emissive: PRESETS.gold.emissiveColor,
      emissiveIntensity: 0.55,
      roughness: 0.25,
      metalness: 0.75,
    })
  );
  nucleusCoreMesh = new THREE.Mesh(coreGeo, nucleusCoreMaterial);
  nucleusCoreMesh.castShadow = true;
  nucleusGroup.add(nucleusCoreMesh);

  // Clustered nucleons (protons & neutrons) around the core
  const nucleonGeo = trackGeometry(new THREE.SphereGeometry(0.32, 14, 14));
  const protonMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xc2410c,
      emissiveIntensity: 0.4,
      roughness: 0.35,
      metalness: 0.4,
    })
  );
  const neutronMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.5,
      metalness: 0.5,
    })
  );
  const goldenRatio = (1 + Math.sqrt(5)) / 2;
  const count = 18;
  for (let i = 0; i < count; i++) {
    const theta = (2 * Math.PI * i) / goldenRatio;
    const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
    const rr = 0.72;
    const nucleon = new THREE.Mesh(
      nucleonGeo,
      i % 2 === 0 ? protonMat : neutronMat
    );
    nucleon.position.set(
      rr * Math.sin(phi) * Math.cos(theta),
      rr * Math.cos(phi),
      rr * Math.sin(phi) * Math.sin(theta)
    );
    nucleusGroup.add(nucleon);
  }

  // Soft electrostatic halo
  const haloGeo = trackGeometry(new THREE.SphereGeometry(1.75, 24, 24));
  const haloMat = trackMaterial(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    })
  );
  nucleusHaloMesh = new THREE.Mesh(haloGeo, haloMat);
  nucleusGroup.add(nucleusHaloMesh);

  // Point light radiating from nucleus
  nucleusLight = new THREE.PointLight(0xfbbf24, 22, 24, 1.5);
  nucleusGroup.add(nucleusLight);

  scene.add(nucleusGroup);
  updateNucleusAppearance();
}

function buildGoldFoilAndEquipotentials() {
  if (!scene) return;
  foilGroup = new THREE.Group();

  // Translucent thin gold foil sheet perpendicular to incoming beam (YZ plane at x = 0)
  const foilGeo = trackGeometry(new THREE.PlaneGeometry(24, 5.2));
  const foilMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0x92400e,
      emissiveIntensity: 0.15,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      roughness: 0.2,
      metalness: 0.9,
      depthWrite: false,
    })
  );
  const foilMesh = new THREE.Mesh(foilGeo, foilMat);
  foilMesh.rotation.y = Math.PI / 2;
  foilMesh.position.y = CHAMBER_Y;
  foilGroup.add(foilMesh);

  // Faint border frame for the foil
  const foilEdges = trackGeometry(new THREE.EdgesGeometry(foilGeo));
  const foilEdgeMat = trackMaterial(
    new THREE.LineBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.28,
    })
  );
  const foilFrame = new THREE.LineSegments(foilEdges, foilEdgeMat);
  foilFrame.rotation.y = Math.PI / 2;
  foilFrame.position.y = CHAMBER_Y;
  foilGroup.add(foilFrame);

  // Equipotential contour rings on scattering plane (radius scaled by d)
  equipotentialGroup = new THREE.Group();
  equipotentialGroup.position.y = CHAMBER_Y + 0.01;
  const ringMat = trackMaterial(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  for (let i = 1; i <= 4; i++) {
    const r = i * 2.2;
    const g = trackGeometry(new THREE.RingGeometry(r - 0.04, r + 0.04, 64));
    const m = new THREE.Mesh(g, ringMat);
    m.rotation.x = -Math.PI / 2;
    equipotentialGroup.add(m);
  }
  foilGroup.add(equipotentialGroup);
  scene.add(foilGroup);
  updateFoilVisibility();
}

function buildEmitterAssembly() {
  if (!scene) return;
  emitterAssembly = new THREE.Group();

  // Horizontal sliding rail bar along Z at x = START_X - 1.1
  const railGeo = trackGeometry(new THREE.BoxGeometry(0.4, 0.28, 22));
  const railMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.45,
      metalness: 0.8,
    })
  );
  const rail = new THREE.Mesh(railGeo, railMat);
  rail.position.set(START_X - 1.2, CHAMBER_Y - 0.65, 0);
  rail.castShadow = true;
  scene.add(rail);

  // Rail end supports down to floor
  const legGeo = trackGeometry(new THREE.CylinderGeometry(0.18, 0.22, CHAMBER_Y - 0.65, 12));
  for (const lz of [-10.2, 10.2]) {
    const leg = new THREE.Mesh(legGeo, railMat);
    leg.position.set(START_X - 1.2, (CHAMBER_Y - 0.65) / 2, lz);
    leg.castShadow = true;
    scene.add(leg);
  }

  // Sliding emitter carriage + brass collimator barrel pointing +X
  const carriageGeo = trackGeometry(new THREE.BoxGeometry(1.1, 0.9, 1.4));
  const carriageMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.75,
    })
  );
  const carriage = new THREE.Mesh(carriageGeo, carriageMat);
  carriage.position.set(-0.6, -0.1, 0);
  carriage.castShadow = true;
  emitterAssembly.add(carriage);

  const barrelGeo = trackGeometry(new THREE.CylinderGeometry(0.28, 0.42, 1.9, 20));
  const barrelMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      roughness: 0.28,
      metalness: 0.88,
    })
  );
  const barrel = new THREE.Mesh(barrelGeo, barrelMat);
  barrel.rotation.z = -Math.PI / 2;
  barrel.position.set(0.55, 0, 0);
  barrel.castShadow = true;
  emitterAssembly.add(barrel);

  const nozzleRingGeo = trackGeometry(new THREE.TorusGeometry(0.3, 0.06, 10, 24));
  const nozzleMat = trackMaterial(
    new THREE.MeshBasicMaterial({ color: 0xf43f5e })
  );
  const nozzleRing = new THREE.Mesh(nozzleRingGeo, nozzleMat);
  nozzleRing.rotation.y = Math.PI / 2;
  nozzleRing.position.set(1.5, 0, 0);
  emitterAssembly.add(nozzleRing);

  emitterAssembly.position.set(START_X - 0.9, CHAMBER_Y, impactParameter.value);
  scene.add(emitterAssembly);
}

function buildAlphaParticleAndCues() {
  if (!scene) return;

  // Hero alpha particle (He-4 nucleus glow)
  const alphaGeo = trackGeometry(new THREE.SphereGeometry(0.42, 24, 24));
  const alphaMat = trackMaterial(
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 0.75,
      roughness: 0.2,
      metalness: 0.3,
    })
  );
  alphaMesh = new THREE.Mesh(alphaGeo, alphaMat);
  alphaMesh.castShadow = true;
  alphaMesh.position.set(START_X, CHAMBER_Y, impactParameter.value);
  scene.add(alphaMesh);

  // Pre-allocated trail buffer for hero particle
  alphaTrailBuffer = new Float32Array(MAX_TRAIL_POINTS * 3);
  const trailGeo = trackGeometry(new THREE.BufferGeometry());
  trailGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(alphaTrailBuffer, 3)
  );
  trailGeo.setDrawRange(0, 0);
  const trailMat = trackMaterial(
    new THREE.LineBasicMaterial({
      color: 0xfb7185,
      transparent: true,
      opacity: 0.95,
    })
  );
  alphaTrailLine = new THREE.Line(trailGeo, trailMat);
  alphaTrailLine.frustumCulled = false;
  scene.add(alphaTrailLine);

  // Velocity (emerald) & Coulomb Force (amber) arrows
  velArrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    alphaMesh.position,
    2.5,
    0x34d399,
    0.55,
    0.32
  );
  forceArrow = new THREE.ArrowHelper(
    new THREE.Vector3(-1, 0, 0),
    alphaMesh.position,
    2.5,
    0xfbbf24,
    0.55,
    0.32
  );
  scene.add(velArrow);
  scene.add(forceArrow);

  // Impact parameter b guide line & closest approach marker
  impactGuideGroup = new THREE.Group();
  const impactGeo = trackGeometry(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, CHAMBER_Y, 0),
      new THREE.Vector3(0, CHAMBER_Y, impactParameter.value),
    ])
  );
  const impactMat = trackMaterial(
    new THREE.LineDashedMaterial({
      color: 0xa78bfa,
      dashSize: 0.45,
      gapSize: 0.25,
    })
  );
  impactLine = new THREE.Line(impactGeo, impactMat);
  impactLine.computeLineDistances();
  impactGuideGroup.add(impactLine);

  const closestGeo = trackGeometry(new THREE.SphereGeometry(0.24, 16, 16));
  const closestMat = trackMaterial(
    new THREE.MeshBasicMaterial({ color: 0xe879f9 })
  );
  closestMarker = new THREE.Mesh(closestGeo, closestMat);
  closestMarker.visible = false;
  impactGuideGroup.add(closestMarker);

  const closestLineGeo = trackGeometry(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, CHAMBER_Y, 0),
      new THREE.Vector3(1, CHAMBER_Y, 0),
    ])
  );
  const closestLineMat = trackMaterial(
    new THREE.LineDashedMaterial({
      color: 0xe879f9,
      dashSize: 0.35,
      gapSize: 0.25,
      transparent: true,
      opacity: 0.75,
    })
  );
  closestLine = new THREE.Line(closestLineGeo, closestLineMat);
  closestLine.visible = false;
  impactGuideGroup.add(closestLine);
  scene.add(impactGuideGroup);

  // Analytical hyperbola preview line
  const theoryGeo = trackGeometry(new THREE.BufferGeometry());
  const theoryMat = trackMaterial(
    new THREE.LineDashedMaterial({
      color: 0x38bdf8,
      dashSize: 0.55,
      gapSize: 0.35,
      transparent: true,
      opacity: 0.85,
    })
  );
  theoryLine = new THREE.Line(theoryGeo, theoryMat);
  theoryLine.frustumCulled = false;
  scene.add(theoryLine);

  // Incoming reference line along z = b
  const asymGeo = trackGeometry(new THREE.BufferGeometry());
  const asymMat = trackMaterial(
    new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.25,
    })
  );
  theoryAsymptoteLine = new THREE.Line(asymGeo, asymMat);
  scene.add(theoryAsymptoteLine);
}

function buildCompanionParticles() {
  if (!scene) return;
  const geo = trackGeometry(new THREE.SphereGeometry(0.28, 16, 16));
  const sweepOffsets = [-8.0, -6.0, -4.2, -2.6, -1.2, 1.2, 2.6, 4.2, 6.0, 8.0];
  const palette = [
    0x38bdf8, 0x22d3ee, 0x34d399, 0xfbbf24, 0xf97316,
    0xf97316, 0xfbbf24, 0x34d399, 0x22d3ee, 0x38bdf8,
  ];

  companions = sweepOffsets.slice(0, MAX_COMPANION_PARTICLES).map((bVal, idx) => {
    const colorHex = palette[idx % palette.length]!;
    const mat = trackMaterial(
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.6,
        roughness: 0.25,
      })
    );
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    scene!.add(mesh);

    const buf = new Float32Array(MAX_TRAIL_POINTS * 3);
    const tGeo = trackGeometry(new THREE.BufferGeometry());
    tGeo.setAttribute("position", new THREE.BufferAttribute(buf, 3));
    tGeo.setDrawRange(0, 0);
    const tMat = trackMaterial(
      new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.72,
      })
    );
    const trailLine = new THREE.Line(tGeo, tMat);
    trailLine.frustumCulled = false;
    trailLine.visible = false;
    scene!.add(trailLine);

    return {
      b: bVal,
      x: START_X,
      z: bVal,
      vx: alphaVelocity.value,
      vz: 0,
      active: false,
      rMin: Infinity,
      colorHex,
      mesh,
      trailLine,
      trailBuffer: buf,
      trailCount: 0,
      lastTrailX: Infinity,
      lastTrailZ: Infinity,
    };
  });
}

// --- Polyfork Asset Loading ---
async function loadPolyforkAssets() {
  if (!scene) return;
  isLoadingAssets.value = true;
  assetLoadError.value = false;

  const assetSpecs = [
    {
      key: "floorTile",
      url: "/models/polyfork/lab-floor-tile.glb",
      opts: {
        targetLength: FLOOR_TILE_SIZE,
        alignBottomToZero: true,
        castShadow: false,
        receiveShadow: true,
      },
      fallback: () =>
        createFallbackModel(FLOOR_TILE_SIZE, 0.08, FLOOR_TILE_SIZE, 0x1e293b, true),
    },
    {
      key: "targetRing",
      url: "/models/polyfork/floor-target-ring.glb",
      opts: {
        targetLength: 14.5,
        alignBottomToZero: true,
        castShadow: false,
        receiveShadow: true,
      },
      fallback: () => createFallbackModel(14, 0.12, 14, 0x334155, true),
    },
    {
      key: "plinth",
      url: "/models/polyfork/display-plinth.glb",
      opts: { targetHeight: 2.5, alignBottomToZero: true },
      fallback: () => createFallbackModel(1.8, 2.5, 1.8, 0x475569, true),
    },
    {
      key: "emitterBeacon",
      url: "/models/polyfork/celestial-beacon.glb",
      opts: { targetHeight: 2.2, alignBottomToZero: true },
      fallback: () => createFallbackModel(1.2, 2.2, 1.2, 0xf59e0b, true),
    },
    {
      key: "navBeacon",
      url: "/models/polyfork/nav-beacon.glb",
      opts: { targetHeight: 3.1, alignBottomToZero: true },
      fallback: () => createFallbackModel(0.8, 3.1, 0.8, 0x10b981, true),
    },
    {
      key: "oscilloscope",
      url: "/models/polyfork/oscilloscope-bench-station.glb",
      opts: { targetLength: 2.6, alignBottomToZero: true },
      fallback: () => createFallbackModel(2.4, 1.2, 1.4, 0x334155, true),
    },
    {
      key: "labBench",
      url: "/models/polyfork/lab-bench.glb",
      opts: { targetLength: 4.8, alignBottomToZero: true },
      fallback: () => createFallbackModel(4.8, 1.8, 2.2, 0x475569, true),
    },
    {
      key: "gaugePanel",
      url: "/models/polyfork/gauge-and-valve-panel.glb",
      opts: { targetHeight: 4.2, alignBottomToZero: true },
      fallback: () => createFallbackModel(2.8, 4.2, 0.8, 0x64748b, true),
    },
    {
      key: "gasCylinder",
      url: "/models/polyfork/medical-gas-cylinder.glb",
      opts: { targetHeight: 3.6, alignBottomToZero: true },
      fallback: () => createFallbackModel(0.9, 3.6, 0.9, 0x0ea5e9, true),
    },
    {
      key: "labStool",
      url: "/models/polyfork/lab-stool.glb",
      opts: { targetHeight: 1.55, alignBottomToZero: true },
      fallback: () => createFallbackModel(0.85, 1.55, 0.85, 0x475569, true),
    },
    {
      key: "globeLamp",
      url: "/models/polyfork/globe-lamp.glb",
      opts: { targetHeight: 5.4, alignBottomToZero: true },
      fallback: () => createFallbackModel(0.7, 5.4, 0.7, 0xfde68a, true),
    },
    {
      key: "teachingBoard",
      url: "/models/polyfork/teaching-board.glb",
      opts: { targetLength: 8.5, alignBottomToZero: true },
      fallback: () => createFallbackModel(8.5, 4.4, 0.5, 0x1e293b, true),
    },
  ] as const;

  const results = await Promise.allSettled(
    assetSpecs.map((spec) => loadPolyforkModel(spec.url, spec.opts))
  );

  const models: Record<string, NormalizedPolyforkModel> = {};
  results.forEach((res, idx) => {
    const spec = assetSpecs[idx]!;
    if (res.status === "fulfilled") {
      models[spec.key] = res.value;
      loadedModels.push(res.value);
    } else {
      assetLoadError.value = true;
      const fb = spec.fallback();
      models[spec.key] = fb;
      loadedModels.push(fb);
    }
  });

  if (!scene) return;

  // Tiled laboratory floor around the chamber
  const floorTile = models.floorTile;
  if (floorTile) {
    for (let ix = -3; ix <= 3; ix++) {
      for (let iz = -3; iz <= 3; iz++) {
        const clone = floorTile.object.clone();
        clone.position.set(ix * FLOOR_TILE_SIZE, 0, iz * FLOOR_TILE_SIZE);
        scene.add(clone);
      }
    }
  }

  // Target reticle ring flat under the gold nucleus
  const targetRing = models.targetRing;
  if (targetRing) {
    targetRing.object.position.set(0, 0.04, 0);
    scene.add(targetRing.object);
  }

  // Central display plinth under the nucleus stem
  const plinth = models.plinth;
  if (plinth) {
    plinth.object.position.set(0, 0.04, 0);
    scene.add(plinth.object);
  }

  // Alpha source beacon beside the emitter rail
  const emitterBeacon = models.emitterBeacon;
  if (emitterBeacon) {
    emitterBeacon.object.position.set(START_X - 4.2, 0.04, -5.0);
    scene.add(emitterBeacon.object);
  }

  // 4 angular scintillation detector beacons at 0°, 90°, 180°, -90°
  const navBeacon = models.navBeacon;
  if (navBeacon) {
    const angles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
    for (const ang of angles) {
      const clone = navBeacon.object.clone();
      const bx = Math.cos(ang) * (DETECTOR_RADIUS + 2.4);
      const bz = Math.sin(ang) * (DETECTOR_RADIUS + 2.4);
      clone.position.set(bx, 0.04, bz);
      clone.rotation.y = -ang + Math.PI / 2;
      scene.add(clone);

      const beaconLight = new THREE.PointLight(0x10b981, 0, 14, 1.8);
      beaconLight.position.set(bx, 3.3, bz);
      scene.add(beaconLight);
      detectorBeacons.push({ root: clone, light: beaconLight, angle: ang });
    }
  }

  // Back-left instrumentation bench with oscilloscope & stool
  const labBench = models.labBench;
  if (labBench) {
    const benchY = labBench.size.y;
    labBench.object.position.set(-18, 0.04, -19.5);
    labBench.object.rotation.y = 0.45;
    scene.add(labBench.object);

    if (models.oscilloscope) {
      models.oscilloscope.object.position.set(-17.8, benchY + 0.04, -19.4);
      models.oscilloscope.object.rotation.y = 0.45;
      scene.add(models.oscilloscope.object);
    }
  }
  if (models.labStool) {
    models.labStool.object.position.set(-16.0, 0.04, -17.0);
    scene.add(models.labStool.object);
  }

  // Back-right vacuum gauge panel & gas cylinders (helium/alpha source)
  if (models.gaugePanel) {
    models.gaugePanel.object.position.set(17.5, 0.04, -19.0);
    models.gaugePanel.object.rotation.y = -0.48;
    scene.add(models.gaugePanel.object);
  }
  if (models.gasCylinder) {
    const cyl1 = models.gasCylinder.object.clone();
    cyl1.position.set(START_X - 4.6, 0.04, 4.2);
    scene.add(cyl1);
    const cyl2 = models.gasCylinder.object.clone();
    cyl2.position.set(START_X - 5.9, 0.04, 5.2);
    cyl2.rotation.y = 0.8;
    scene.add(cyl2);
  }

  // Background teaching board
  if (models.teachingBoard) {
    models.teachingBoard.object.position.set(0, 0.04, -24.5);
    scene.add(models.teachingBoard.object);
  }

  // Four corner globe lamps framing the laboratory stage
  if (models.globeLamp) {
    const lampCoords: [number, number][] = [
      [-23, -13],
      [23, -13],
      [-23, 15],
      [23, 15],
    ];
    for (const [lx, lz] of lampCoords) {
      const lamp = models.globeLamp.object.clone();
      lamp.position.set(lx, 0.04, lz);
      scene.add(lamp);
    }
  }

  isLoadingAssets.value = false;
}

// --- Physics Initialization ---
function initPhysics() {
  world = new CANNON.World();
  world.gravity.set(0, 0, 0);
  world.broadphase = new CANNON.NaiveBroadphase();

  alphaBody = new CANNON.Body({
    mass: particleMass.value,
    shape: new CANNON.Sphere(0.42),
    linearDamping: 0,
    angularDamping: 0,
  });
  world.addBody(alphaBody);

  resetSimulation();
}

// --- Visual Cue Updates ---
function updateNucleusAppearance() {
  if (!nucleusCoreMaterial || !nucleusLight || !nucleusGroup) return;
  const preset =
    selectedPreset.value === "custom" ? null : PRESETS[selectedPreset.value];
  const color = preset ? preset.nucleusColor : 0x38bdf8;
  const emissive = preset ? preset.emissiveColor : 0x0284c7;
  nucleusCoreMaterial.color.setHex(color);
  nucleusCoreMaterial.emissive.setHex(emissive);
  nucleusLight.color.setHex(color);
  if (nucleusHaloMesh) {
    (nucleusHaloMesh.material as THREE.MeshBasicMaterial).color.setHex(color);
  }
  const scale = 0.8 + 0.38 * Math.pow(coulombConstant.value / 220, 1 / 3);
  nucleusGroup.scale.setScalar(scale);
}

function updateFoilVisibility() {
  if (foilGroup) foilGroup.visible = showFoil.value;
}

function updateTheoryCurve() {
  if (!theoryLine || !theoryAsymptoteLine) return;
  theoryLine.visible = showTheoryCurve.value;
  theoryAsymptoteLine.visible = showTheoryCurve.value;

  const pts = sampleHyperbolaPoints(
    impactParameter.value,
    alphaVelocity.value,
    coulombConstant.value,
    particleMass.value,
    asymptoticLaunch.value
  );
  theoryLine.geometry.dispose();
  theoryLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
  theoryLine.computeLineDistances();

  const asymPts = [
    new THREE.Vector3(-DETECTOR_RADIUS, CHAMBER_Y, impactParameter.value),
    new THREE.Vector3(DETECTOR_RADIUS, CHAMBER_Y, impactParameter.value),
  ];
  theoryAsymptoteLine.geometry.dispose();
  theoryAsymptoteLine.geometry = new THREE.BufferGeometry().setFromPoints(asymPts);
}

function updateEquipotentialScale() {
  if (!equipotentialGroup) return;
  const factor = Math.max(0.5, Math.min(2.2, headOnScaleD.value / 4.4));
  equipotentialGroup.scale.set(factor, 1, factor);
}

function updateImpactGuide() {
  if (!impactGuideGroup || !impactLine) return;
  impactGuideGroup.visible = showVectors.value;
  const pts = [
    new THREE.Vector3(0, CHAMBER_Y, 0),
    new THREE.Vector3(0, CHAMBER_Y, impactParameter.value),
  ];
  impactLine.geometry.dispose();
  impactLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
  impactLine.computeLineDistances();
}

function updateVectors(
  x: number,
  z: number,
  vx: number,
  vz: number,
  fx: number,
  fz: number
) {
  if (!velArrow || !forceArrow) return;
  velArrow.visible = showVectors.value;
  forceArrow.visible = showVectors.value;
  if (!showVectors.value) return;

  tmpVecA.set(x, CHAMBER_Y, z);
  const speed = Math.hypot(vx, vz);
  if (speed > 1e-4) {
    tmpVecB.set(vx / speed, 0, vz / speed);
    velArrow.position.copy(tmpVecA);
    velArrow.setDirection(tmpVecB);
    velArrow.setLength(
      Math.max(1.0, Math.min(4.8, speed * 0.24)),
      0.55,
      0.3
    );
  }

  const fMag = Math.hypot(fx, fz);
  if (fMag > 1e-4) {
    tmpVecB.set(fx / fMag, 0, fz / fMag);
    forceArrow.position.copy(tmpVecA);
    forceArrow.setDirection(tmpVecB);
    forceArrow.setLength(
      Math.max(0.9, Math.min(5.2, Math.sqrt(fMag) * 0.72)),
      0.55,
      0.3
    );
  }
}

function spawnScintillationFlash(x: number, z: number, colorHex = 0x4ade80) {
  if (!scene) return;
  const angle = Math.atan2(z, x);
  const rx = Math.cos(angle) * (DETECTOR_RADIUS - 0.1);
  const rz = Math.sin(angle) * (DETECTOR_RADIUS - 0.1);

  // Expanding transient ring flash
  const flashGeo = trackGeometry(new THREE.RingGeometry(0.18, 0.55, 24));
  const flashMat = trackMaterial(
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const flashMesh = new THREE.Mesh(flashGeo, flashMat);
  flashMesh.position.set(rx, CHAMBER_Y, rz);
  flashMesh.lookAt(0, CHAMBER_Y, 0);
  scene.add(flashMesh);
  flashes.push({ mesh: flashMesh, material: flashMat, age: 0, permanent: false });

  // Persistent small ZnS glow dot
  const dotGeo = trackGeometry(new THREE.SphereGeometry(0.22, 12, 12));
  const dotMat = trackMaterial(
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
    })
  );
  const dotMesh = new THREE.Mesh(dotGeo, dotMat);
  dotMesh.position.set(rx, CHAMBER_Y, rz);
  scene.add(dotMesh);
  hitMarkers.push(dotMesh);

  // Pulse closest angular detector beacon
  let bestBeacon: (typeof detectorBeacons)[number] | null = null;
  let bestDiff = Infinity;
  for (const beacon of detectorBeacons) {
    let diff = Math.abs(angle - beacon.angle);
    if (diff > Math.PI) diff = 2 * Math.PI - diff;
    if (diff < bestDiff) {
      bestDiff = diff;
      bestBeacon = beacon;
    }
  }
  if (bestBeacon && bestDiff < 0.75) {
    bestBeacon.light.intensity = 18;
  }
}

// --- Simulation Reset & Controls ---
function resetSimulation() {
  if (!alphaBody) return;
  const init = computeLaunchState(
    impactParameter.value,
    alphaVelocity.value,
    coulombConstant.value,
    particleMass.value,
    asymptoticLaunch.value
  );

  alphaBody.mass = particleMass.value;
  alphaBody.updateMassProperties();
  alphaBody.position.set(init.x, CHAMBER_Y, init.z);
  alphaBody.velocity.set(init.vx, 0, init.vz);
  alphaBody.force.set(0, 0, 0);
  alphaBody.angularVelocity.set(0, 0, 0);

  simulationTime = 0;
  frameCounter = 0;
  simAccumulator = 0;
  lastScatteringAngle.value = null;
  isCompleted.value = false;
  isRunning.value = false;
  isPaused.value = false;
  isBeamSweepMode.value = false;

  const r0 = Math.max(0.05, Math.hypot(init.x, init.z));
  minDistanceSim = r0;
  closestPosSim.set(init.x, CHAMBER_Y, init.z);
  const k0 = 0.5 * particleMass.value * (init.vx * init.vx + init.vz * init.vz);
  const u0 = coulombConstant.value / r0;
  initialEnergy = k0 + u0;

  if (alphaMesh) {
    alphaMesh.position.set(init.x, CHAMBER_Y, init.z);
  }
  if (emitterAssembly) {
    emitterAssembly.position.set(
      Math.min(START_X - 0.9, init.x - 0.9),
      CHAMBER_Y,
      impactParameter.value
    );
  }

  // Reset hero trail
  alphaTrailCount = 0;
  lastTrailX = Infinity;
  lastTrailZ = Infinity;
  pushTrailPoint(init.x, init.z);

  // Reset companion sweep particles
  for (const cp of companions) {
    cp.active = false;
    cp.mesh.visible = false;
    cp.trailLine.visible = false;
    cp.trailCount = 0;
    cp.trailLine.geometry.setDrawRange(0, 0);
  }

  if (closestMarker) closestMarker.visible = false;
  if (closestLine) closestLine.visible = false;

  clearLogs();
  const fMag0 = coulombConstant.value / (r0 * r0);
  const fx0 = (fMag0 * init.x) / r0;
  const fz0 = (fMag0 * init.z) / r0;
  updateVectors(init.x, init.z, init.vx, init.vz, fx0, fz0);
  updateImpactGuide();
  updateTheoryCurve();
  updateEquipotentialScale();
  updateLiveReadout(init.x, init.z, init.vx, init.vz, fMag0, k0, u0);
  updateChart();
}

function startOrRestartSingle() {
  resetSimulation();
  hasStarted.value = true;
  isRunning.value = true;
  isPaused.value = false;
}

function launchBeamSweep() {
  resetSimulation();
  hasStarted.value = true;
  isRunning.value = true;
  isPaused.value = false;
  isBeamSweepMode.value = true;

  for (const cp of companions) {
    const init = computeLaunchState(
      cp.b,
      alphaVelocity.value,
      coulombConstant.value,
      particleMass.value,
      asymptoticLaunch.value
    );
    cp.x = init.x;
    cp.z = init.z;
    cp.vx = init.vx;
    cp.vz = init.vz;
    cp.active = true;
    cp.rMin = Math.hypot(init.x, init.z);
    cp.trailCount = 0;
    cp.lastTrailX = Infinity;
    cp.lastTrailZ = Infinity;
    cp.mesh.position.set(init.x, CHAMBER_Y, init.z);
    cp.mesh.visible = true;
    cp.trailLine.visible = showTrails.value;
    pushCompanionTrail(cp, init.x, init.z);
  }
}

function togglePause() {
  if (!isRunning.value) return;
  isPaused.value = !isPaused.value;
  if (isPaused.value) {
    updateChart();
  }
}

function applyPreset(key: NucleusPresetKey) {
  if (key !== "custom") {
    coulombConstant.value = PRESETS[key].coulombConstant;
  }
  updateNucleusAppearance();
  if (!isRunning.value) {
    resetSimulation();
  } else {
    updateTheoryCurve();
    updateEquipotentialScale();
    updateChart();
  }
}

function onCoulombSliderInput() {
  const match = (
    Object.keys(PRESETS) as Exclude<NucleusPresetKey, "custom">[]
  ).find((k) => PRESETS[k].coulombConstant === coulombConstant.value);
  selectedPreset.value = match ?? "custom";
  updateNucleusAppearance();
  onParameterChange();
}

function onParameterChange() {
  if (!isRunning.value) {
    resetSimulation();
  } else {
    updateTheoryCurve();
    updateEquipotentialScale();
    if (chartVariable.value === "scatteringCurve") updateChart();
  }
}

function clearHitHistory() {
  hitHistory.value = [];
  if (scene) {
    for (const marker of hitMarkers) {
      scene.remove(marker);
      marker.geometry.dispose();
      (marker.material as THREE.Material).dispose();
    }
  }
  hitMarkers.length = 0;
  updateChart();
}

function toggleVectors() {
  showVectors.value = !showVectors.value;
  if (velArrow) velArrow.visible = showVectors.value;
  if (forceArrow) forceArrow.visible = showVectors.value;
  if (impactGuideGroup) impactGuideGroup.visible = showVectors.value;
}

function toggleTheoryCurve() {
  showTheoryCurve.value = !showTheoryCurve.value;
  if (theoryLine) theoryLine.visible = showTheoryCurve.value;
  if (theoryAsymptoteLine) theoryAsymptoteLine.visible = showTheoryCurve.value;
}

function toggleTrails() {
  showTrails.value = !showTrails.value;
  if (alphaTrailLine) alphaTrailLine.visible = showTrails.value;
  for (const cp of companions) {
    cp.trailLine.visible = showTrails.value && cp.trailCount > 0;
  }
}

function resetCameraView() {
  if (!camera || !controls) return;
  const target = new THREE.Vector3(0, CHAMBER_Y * 0.85, 0);
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const offset = new THREE.Vector3(2, 26, 36).sub(target);
  const maxDist = controls.maxDistance * 0.9;
  offset.setLength(Math.min(maxDist, offset.length() * aspectScale));
  camera.position.copy(target).add(offset);
  controls.target.copy(target);
  controls.update();
}

// --- Trail Helpers ---
function pushTrailPoint(x: number, z: number) {
  if (!alphaTrailBuffer || !alphaTrailLine) return;
  if (alphaTrailCount >= MAX_TRAIL_POINTS) return;
  const dist = Math.hypot(x - lastTrailX, z - lastTrailZ);
  if (alphaTrailCount > 0 && dist < 0.14) return;
  const idx = alphaTrailCount * 3;
  alphaTrailBuffer[idx] = x;
  alphaTrailBuffer[idx + 1] = CHAMBER_Y;
  alphaTrailBuffer[idx + 2] = z;
  alphaTrailCount++;
  lastTrailX = x;
  lastTrailZ = z;
  const attr = alphaTrailLine.geometry.getAttribute(
    "position"
  ) as THREE.BufferAttribute;
  attr.needsUpdate = true;
  alphaTrailLine.geometry.setDrawRange(0, alphaTrailCount);
}

function pushCompanionTrail(cp: CompanionParticle, x: number, z: number) {
  if (cp.trailCount >= MAX_TRAIL_POINTS) return;
  const dist = Math.hypot(x - cp.lastTrailX, z - cp.lastTrailZ);
  if (cp.trailCount > 0 && dist < 0.2) return;
  const idx = cp.trailCount * 3;
  cp.trailBuffer[idx] = x;
  cp.trailBuffer[idx + 1] = CHAMBER_Y;
  cp.trailBuffer[idx + 2] = z;
  cp.trailCount++;
  cp.lastTrailX = x;
  cp.lastTrailZ = z;
  const attr = cp.trailLine.geometry.getAttribute(
    "position"
  ) as THREE.BufferAttribute;
  attr.needsUpdate = true;
  cp.trailLine.geometry.setDrawRange(0, cp.trailCount);
}

// --- Physics Step (Symplectic Velocity-Verlet synced to cannon-es body) ---
function stepSimulation() {
  if (!world || !alphaBody || !isRunning.value || isPaused.value) return;

  const dtScaled = FIXED_DT * simSpeed.value;
  simAccumulator += dtScaled;
  const m = particleMass.value;
  const kQq = coulombConstant.value;

  while (simAccumulator >= FIXED_DT) {
    simAccumulator -= FIXED_DT;
    const subDt = FIXED_DT / SUBSTEPS;

    // Step hero particle (only if not yet scattered past detector ring)
    if (!isCompleted.value) {
      let x = alphaBody.position.x;
      let z = alphaBody.position.z;
      let vx = alphaBody.velocity.x;
      let vz = alphaBody.velocity.z;

      for (let s = 0; s < SUBSTEPS; s++) {
        const r2 = Math.max(0.04, x * x + z * z);
        const r = Math.sqrt(r2);
        const f = kQq / (r2 * r);
        const vxHalf = vx + 0.5 * ((f * x) / m) * subDt;
        const vzHalf = vz + 0.5 * ((f * z) / m) * subDt;
        x += vxHalf * subDt;
        z += vzHalf * subDt;

        const r2n = Math.max(0.04, x * x + z * z);
        const rn = Math.sqrt(r2n);
        const fn = kQq / (r2n * rn);
        vx = vxHalf + 0.5 * ((fn * x) / m) * subDt;
        vz = vzHalf + 0.5 * ((fn * z) / m) * subDt;

        if (rn < minDistanceSim) {
          minDistanceSim = rn;
          closestPosSim.set(x, CHAMBER_Y, z);
        }
      }

      // Sync result into cannon-es body and advance world clock
      alphaBody.position.set(x, CHAMBER_Y, z);
      alphaBody.velocity.set(vx, 0, vz);
      const rNow = Math.max(0.05, Math.hypot(x, z));
      const fMagNow = kQq / (rNow * rNow);
      alphaBody.force.set((fMagNow * x) / rNow, 0, (fMagNow * z) / rNow);
      world.step(FIXED_DT);
      // Keep cannon-es body synced without double-integrating the Verlet step
      alphaBody.position.set(x, CHAMBER_Y, z);
      alphaBody.velocity.set(vx, 0, vz);

      simulationTime += FIXED_DT;
      frameCounter++;

      const speed = Math.hypot(vx, vz);
      const ke = 0.5 * m * speed * speed;
      const pe = kQq / rNow;
      const totalE = ke + pe;
      const driftPct =
        Math.abs(initialEnergy) > 1e-6
          ? ((totalE - initialEnergy) / Math.abs(initialEnergy)) * 100
          : 0;
      const cosDefl = Math.max(-1, Math.min(1, vx / Math.max(1e-6, speed)));
      const deflDeg = (Math.acos(cosDefl) * 180) / Math.PI;

      if (alphaMesh) {
        alphaMesh.position.set(x, CHAMBER_Y, z);
      }
      pushTrailPoint(x, z);
      updateVectors(x, z, vx, vz, (fMagNow * x) / rNow, (fMagNow * z) / rNow);

      if (closestMarker && closestLine && showVectors.value) {
        closestMarker.visible = true;
        closestMarker.position.copy(closestPosSim);
        closestLine.visible = true;
        closestLine.geometry.dispose();
        closestLine.geometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, CHAMBER_Y, 0),
          closestPosSim.clone(),
        ]);
        closestLine.computeLineDistances();
      }

      const entry: LogEntry = {
        time: simulationTime,
        x,
        z,
        r: rNow,
        vx,
        vz,
        speed,
        force: fMagNow,
        accel: fMagNow / m,
        deflAngleDeg: deflDeg,
        kineticEnergy: ke,
        potentialEnergy: pe,
        totalEnergy: totalE,
        energyDriftPct: driftPct,
        impactParameter: impactParameter.value,
        coulombConstant: kQq,
      };
      logFrame(entry);
      updateLiveReadout(x, z, vx, vz, fMagNow, ke, pe);

      // Check exit on ANY angle (including backscattering where x < 0!)
      if (rNow >= DETECTOR_RADIUS && x * vx + z * vz > 0 && simulationTime > 0.15) {
        isCompleted.value = true;
        lastScatteringAngle.value = deflDeg;
        spawnScintillationFlash(x, z, 0x4ade80);
        hitHistory.value.push({
          b: Math.abs(impactParameter.value),
          thetaDeg: deflDeg,
          thetaTheoryDeg: theoreticalAngleDeg.value,
          coulombConstant: kQq,
          v0: alphaVelocity.value,
          mass: m,
          hitX: x,
          hitZ: z,
        });
        updateChart();
      } else if (frameCounter % CHART_REDRAW_EVERY_N_FRAMES === 0) {
        updateChart();
      }
    }

    // Step companion particles in Beam Sweep mode
    let anyCompanionActive = false;
    for (const cp of companions) {
      if (!cp.active) continue;
      anyCompanionActive = true;
      for (let s = 0; s < SUBSTEPS; s++) {
        const r2 = Math.max(0.04, cp.x * cp.x + cp.z * cp.z);
        const r = Math.sqrt(r2);
        const f = kQq / (r2 * r);
        const vxHalf = cp.vx + 0.5 * ((f * cp.x) / m) * subDt;
        const vzHalf = cp.vz + 0.5 * ((f * cp.z) / m) * subDt;
        cp.x += vxHalf * subDt;
        cp.z += vzHalf * subDt;

        const r2n = Math.max(0.04, cp.x * cp.x + cp.z * cp.z);
        const rn = Math.sqrt(r2n);
        const fn = kQq / (r2n * rn);
        cp.vx = vxHalf + 0.5 * ((fn * cp.x) / m) * subDt;
        cp.vz = vzHalf + 0.5 * ((fn * cp.z) / m) * subDt;
        cp.rMin = Math.min(cp.rMin, rn);
      }

      cp.mesh.position.set(cp.x, CHAMBER_Y, cp.z);
      pushCompanionTrail(cp, cp.x, cp.z);

      const rn = Math.hypot(cp.x, cp.z);
      if (rn >= DETECTOR_RADIUS && cp.x * cp.vx + cp.z * cp.vz > 0) {
        cp.active = false;
        const spd = Math.max(1e-6, Math.hypot(cp.vx, cp.vz));
        const thDeg =
          (Math.acos(Math.max(-1, Math.min(1, cp.vx / spd))) * 180) / Math.PI;
        const k0 = 0.5 * m * alphaVelocity.value * alphaVelocity.value;
        const thAn =
          (2 * Math.atan2(kQq, 2 * Math.abs(cp.b) * k0) * 180) / Math.PI;
        spawnScintillationFlash(cp.x, cp.z, cp.colorHex);
        hitHistory.value.push({
          b: Math.abs(cp.b),
          thetaDeg: thDeg,
          thetaTheoryDeg: thAn,
          coulombConstant: kQq,
          v0: alphaVelocity.value,
          mass: m,
          hitX: cp.x,
          hitZ: cp.z,
        });
        if (chartVariable.value === "scatteringCurve") {
          updateChart();
        }
      }
    }

    if (isCompleted.value && !anyCompanionActive) {
      isRunning.value = false;
      updateChart();
      break;
    }
  }
}

function updateLiveReadout(
  x: number,
  z: number,
  vx: number,
  vz: number,
  fMag: number,
  ke: number,
  pe: number
) {
  const r = Math.hypot(x, z);
  const speed = Math.hypot(vx, vz);
  const totalE = ke + pe;
  const driftPct =
    Math.abs(initialEnergy) > 1e-6
      ? ((totalE - initialEnergy) / Math.abs(initialEnergy)) * 100
      : 0;
  const deflDeg =
    (Math.acos(Math.max(-1, Math.min(1, vx / Math.max(1e-6, speed)))) * 180) /
    Math.PI;

  liveData.t = simulationTime.toFixed(2);
  liveData.r = r.toFixed(2);
  liveData.speed = speed.toFixed(2);
  liveData.force = fMag.toFixed(2);
  liveData.accel = (fMag / particleMass.value).toFixed(2);
  liveData.deflDeg = deflDeg.toFixed(1);
  liveData.ke = ke.toFixed(2);
  liveData.pe = pe.toFixed(2);
  liveData.eTotal = totalE.toFixed(2);
  liveData.energyDriftPct = driftPct.toFixed(3);
  liveData.rMinSim = Number.isFinite(minDistanceSim)
    ? minDistanceSim.toFixed(2)
    : "—";
}

// --- Data Logging & CSV Export ---
function logFrame(state: LogEntry) {
  dataLog.push(state);
  logCount.value = dataLog.length;
}

function clearLogs() {
  dataLog.length = 0;
  logCount.value = 0;
}

function downloadCSV(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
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
  if (dataLog.length === 0) return;
  const headers = [
    "time_s",
    "x_m",
    "z_m",
    "r_m",
    "vx_mps",
    "vz_mps",
    "speed_mps",
    "force_N",
    "accel_mps2",
    "defl_angle_deg",
    "kinetic_energy_J",
    "potential_energy_J",
    "total_energy_J",
    "energy_drift_pct",
    "impact_parameter_m",
    "coulomb_constant",
  ].join(",");

  const rows = dataLog.map((row) =>
    [
      row.time.toFixed(4),
      row.x.toFixed(4),
      row.z.toFixed(4),
      row.r.toFixed(4),
      row.vx.toFixed(4),
      row.vz.toFixed(4),
      row.speed.toFixed(4),
      row.force.toFixed(4),
      row.accel.toFixed(4),
      row.deflAngleDeg.toFixed(3),
      row.kineticEnergy.toFixed(4),
      row.potentialEnergy.toFixed(4),
      row.totalEnergy.toFixed(4),
      row.energyDriftPct.toFixed(4),
      row.impactParameter.toFixed(3),
      row.coulombConstant,
    ].join(",")
  );
  downloadCSV("rutherford_simulation_data.csv", [headers, ...rows].join("\n"));
}

// --- Chart.js Setup & Real-Time Updates ---
function initChart() {
  if (!chartCanvas.value) return;
  chartInstance = new Chart(chartCanvas.value, {
    type: "line",
    data: {
      datasets: [],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      parsing: false,
      interaction: { mode: "nearest", intersect: false },
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 10, font: { size: 10 } },
        },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const x = ctx.parsed.x ?? 0;
              const y = ctx.parsed.y ?? 0;
              return `${ctx.dataset.label}: (${x.toFixed(2)}, ${y.toFixed(2)})`;
            },
          },
        },
      },
      scales: {
        x: {
          type: "linear",
          title: { display: true, text: ui.value.chartTimeAxis, font: { size: 10 } },
          ticks: { font: { size: 9 } },
        },
        y: {
          title: { display: true, text: ui.value.chartEnergyAxis, font: { size: 10 } },
          ticks: { font: { size: 9 } },
        },
      },
    },
  });
  updateChart();
}

function downsample<T>(arr: T[], maxPoints = 220): T[] {
  if (arr.length <= maxPoints) return arr;
  const step = Math.ceil(arr.length / maxPoints);
  const out: T[] = [];
  for (let i = 0; i < arr.length; i += step) {
    out.push(arr[i]!);
  }
  if (out[out.length - 1] !== arr[arr.length - 1]) {
    out.push(arr[arr.length - 1]!);
  }
  return out;
}

function updateChart() {
  if (!chartInstance) return;
  const mode = chartVariable.value;
  const xScale = chartInstance.options.scales!.x as any;
  const yScale = chartInstance.options.scales!.y as any;

  if (mode === "scatteringCurve") {
    const k0 = Math.max(1e-6, asymptoticKineticEnergy.value);
    const theoryPts: { x: number; y: number }[] = [];
    for (let b = 0; b <= 10.0; b += 0.2) {
      theoryPts.push({
        x: b,
        y: (2 * Math.atan2(coulombConstant.value, 2 * b * k0) * 180) / Math.PI,
      });
    }
    const simPts = [...hitHistory.value]
      .sort((a, b) => a.b - b.b)
      .map((h) => ({ x: h.b, y: h.thetaDeg }));

    chartInstance.data.datasets = [
      {
        label: ui.value.chartTheoryCurve,
        data: theoryPts,
        borderColor: "#0ea5e9",
        backgroundColor: "#0ea5e9",
        borderWidth: 2,
        borderDash: [5, 4],
        pointRadius: 0,
        tension: 0.2,
      },
      {
        label: ui.value.chartSimHits,
        data: simPts,
        borderColor: "#ef4444",
        backgroundColor: "#ef4444",
        showLine: false,
        pointRadius: 4.5,
        pointHoverRadius: 6,
      },
    ];
    xScale.title.text = ui.value.chartImpactAxis;
    xScale.min = 0;
    xScale.max = 10;
    yScale.title.text = ui.value.chartAngleAxis;
    yScale.min = 0;
    yScale.max = 180;
  } else {
    const sampled = downsample(dataLog);
    xScale.min = undefined;
    xScale.max = undefined;
    yScale.min = undefined;
    yScale.max = undefined;
    xScale.title.text = ui.value.chartTimeAxis;

    if (mode === "energy") {
      chartInstance.data.datasets = [
        {
          label: ui.value.chartKE,
          data: sampled.map((d) => ({ x: d.time, y: d.kineticEnergy })),
          borderColor: "#10b981",
          borderWidth: 1.8,
          pointRadius: 0,
        },
        {
          label: ui.value.chartPE,
          data: sampled.map((d) => ({ x: d.time, y: d.potentialEnergy })),
          borderColor: "#f43f5e",
          borderWidth: 1.8,
          pointRadius: 0,
        },
        {
          label: ui.value.chartTotalE,
          data: sampled.map((d) => ({ x: d.time, y: d.totalEnergy })),
          borderColor: "#f59e0b",
          borderWidth: 2,
          borderDash: [4, 3],
          pointRadius: 0,
        },
      ];
      yScale.title.text = ui.value.chartEnergyAxis;
    } else if (mode === "kinematics") {
      chartInstance.data.datasets = [
        {
          label: ui.value.chartSep,
          data: sampled.map((d) => ({ x: d.time, y: d.r })),
          borderColor: "#3b82f6",
          borderWidth: 1.8,
          pointRadius: 0,
        },
        {
          label: ui.value.chartSpeed,
          data: sampled.map((d) => ({ x: d.time, y: d.speed })),
          borderColor: "#10b981",
          borderWidth: 1.8,
          pointRadius: 0,
        },
      ];
      yScale.title.text = ui.value.chartKinAxis;
    } else {
      chartInstance.data.datasets = [
        {
          label: ui.value.chartForce,
          data: sampled.map((d) => ({ x: d.time, y: d.force })),
          borderColor: "#f59e0b",
          backgroundColor: "rgba(245, 158, 11, 0.16)",
          fill: true,
          borderWidth: 2,
          pointRadius: 0,
        },
      ];
      yScale.title.text = ui.value.chartForceAxis;
    }
  }

  chartInstance.update("none");
}

function exportChartCSV() {
  const mode = chartVariable.value;
  if (mode === "scatteringCurve") {
    const k0 = Math.max(1e-6, asymptoticKineticEnergy.value);
    const lines = ["series,impact_parameter_m,scattering_angle_deg"];
    for (let b = 0; b <= 10.0; b += 0.25) {
      const th = (2 * Math.atan2(coulombConstant.value, 2 * b * k0) * 180) / Math.PI;
      lines.push(`theory,${b.toFixed(2)},${th.toFixed(3)}`);
    }
    for (const h of hitHistory.value) {
      lines.push(`simulated_hit,${h.b.toFixed(3)},${h.thetaDeg.toFixed(3)}`);
    }
    downloadCSV("rutherford_angle_vs_impact.csv", lines.join("\n"));
    return;
  }

  if (dataLog.length === 0) return;
  if (mode === "energy") {
    const lines = [
      "time_s,kinetic_energy_J,potential_energy_J,total_energy_J",
      ...dataLog.map(
        (d) =>
          `${d.time.toFixed(4)},${d.kineticEnergy.toFixed(4)},${d.potentialEnergy.toFixed(4)},${d.totalEnergy.toFixed(4)}`
      ),
    ];
    downloadCSV("rutherford_energy_chart.csv", lines.join("\n"));
  } else if (mode === "kinematics") {
    const lines = [
      "time_s,separation_r_m,speed_mps",
      ...dataLog.map(
        (d) => `${d.time.toFixed(4)},${d.r.toFixed(4)},${d.speed.toFixed(4)}`
      ),
    ];
    downloadCSV("rutherford_kinematics_chart.csv", lines.join("\n"));
  } else {
    const lines = [
      "time_s,coulomb_force_N",
      ...dataLog.map((d) => `${d.time.toFixed(4)},${d.force.toFixed(4)}`),
    ];
    downloadCSV("rutherford_force_chart.csv", lines.join("\n"));
  }
}

watch(chartVariable, () => {
  updateChart();
});

// --- Render Loop ---
let lastAnimTime = 0;
function animate(now = 0) {
  animationFrameId = requestAnimationFrame(animate);
  const dtVisual = Math.min(0.05, lastAnimTime ? (now - lastAnimTime) / 1000 : FIXED_DT);
  lastAnimTime = now;

  stepSimulation();

  // Gentle nucleus pulse
  if (nucleusHaloMesh) {
    const pulse = 1 + 0.06 * Math.sin(now * 0.004);
    nucleusHaloMesh.scale.setScalar(pulse);
  }
  if (nucleusGroup) {
    nucleusGroup.rotation.y += dtVisual * 0.15;
  }

  // Animate scintillation flashes & beacon glow decay
  for (let i = flashes.length - 1; i >= 0; i--) {
    const f = flashes[i]!;
    f.age += dtVisual;
    const progress = f.age / 1.1;
    if (progress >= 1) {
      scene?.remove(f.mesh);
      f.mesh.geometry.dispose();
      f.material.dispose();
      flashes.splice(i, 1);
    } else {
      f.mesh.scale.setScalar(1 + progress * 3.0);
      f.material.opacity = 1 - progress;
    }
  }
  for (const beacon of detectorBeacons) {
    if (beacon.light.intensity > 0.05) {
      beacon.light.intensity *= Math.pow(0.08, dtVisual);
    } else {
      beacon.light.intensity = 0;
    }
  }

  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// --- Sidebar Resizing ---
let isResizing = false;
function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing = true;
  document.addEventListener("mousemove", handleMouseMove);
  document.addEventListener("mouseup", stopResize);
  document.body.style.cursor = "col-resize";
}

function handleMouseMove(e: MouseEvent) {
  if (!isResizing || !mainContainer.value) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  const rect = mainContainer.value.getBoundingClientRect();
  const rawWidth = rect.right - e.clientX;
  const maxDynamic = Math.max(260, rect.width - 320);
  sidebarWidth.value = Math.max(260, Math.min(rawWidth, maxDynamic, 600));
  handleResize();
}

function stopResize() {
  if (!isResizing) return;
  isResizing = false;
  document.removeEventListener("mousemove", handleMouseMove);
  document.removeEventListener("mouseup", stopResize);
  document.body.style.cursor = "";
}

function handleResize() {
  if (!canvasContainer.value || !renderer || !camera) return;
  const width = canvasContainer.value.clientWidth;
  const height = canvasContainer.value.clientHeight;
  if (width <= 0 || height <= 0) return;

  // Enforce dynamic sidebar cap on desktop viewports only
  if (window.innerWidth >= DESKTOP_BREAKPOINT && mainContainer.value) {
    const maxDynamic = Math.max(260, mainContainer.value.clientWidth - 320);
    if (sidebarWidth.value > Math.min(600, maxDynamic)) {
      sidebarWidth.value = Math.max(260, Math.min(600, maxDynamic));
    }
  }

  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  if (chartInstance && activeMobileTab.value === "chart") {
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

// --- Lifecycle ---
onMounted(() => {
  if (!import.meta.client) return;
  initThree();
  initPhysics();
  initChart();
  handleResize();

  if (typeof ResizeObserver !== "undefined" && canvasContainer.value) {
    resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(canvasContainer.value);
  }
  window.addEventListener("resize", handleResize);

  void loadPolyforkAssets();
  animate();
});

onBeforeUnmount(() => {
  if (!import.meta.client) return;
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
  window.removeEventListener("resize", handleResize);
  stopResize();
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  if (controls) {
    controls.dispose();
    controls = null;
  }
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  for (const model of loadedModels) {
    model.dispose();
  }
  loadedModels.length = 0;

  for (const dynLine of [theoryLine, theoryAsymptoteLine, impactLine, closestLine]) {
    if (dynLine) {
      dynLine.geometry.dispose();
    }
  }
  for (const f of flashes) {
    f.mesh.geometry.dispose();
    f.material.dispose();
  }
  flashes.length = 0;

  for (const geo of disposedGeometries) {
    geo.dispose();
  }
  disposedGeometries.length = 0;
  for (const mat of disposedMaterials) {
    mat.dispose();
  }
  disposedMaterials.length = 0;
  for (const tex of disposedTextures) {
    tex.dispose();
  }
  disposedTextures.length = 0;

  if (renderer) {
    renderer.dispose();
    renderer = null;
  }
  scene = null;
  camera = null;
  world = null;
  alphaBody = null;
});
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.45);
  border-radius: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(148, 163, 184, 0.7);
}
</style>
