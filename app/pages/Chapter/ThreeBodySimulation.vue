<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Simulation Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#060a16]"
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
          <span class="loading loading-spinner loading-md text-sky-400"></span>
          <span class="text-sm font-medium">{{ ui.loadingAssets }}</span>
        </div>
      </div>

      <!-- Top Overlay Bar (Anti-Overlap) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact Simulation HUD -->
        <div
          class="rounded-xl bg-slate-900/78 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs md:text-sm shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[230px]"
        >
          <div class="font-bold text-sky-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans">
            <Icon name="lucide:orbit" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudStatus }}</span>
            <span :class="statusColorClass" class="font-semibold">{{
              simulationStatus
            }}</span>
          </div>
          <div class="hidden sm:flex justify-between gap-4">
            <span class="text-slate-300">{{ ui.hudPreset }}</span>
            <span class="text-slate-100 font-medium font-sans text-xs">{{
              currentPresetLabel
            }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudTime }}</span>
            <span>{{ liveData.t }} s</span>
          </div>
          <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
            <div class="flex justify-between gap-4 text-amber-300">
              <span>{{ ui.hudTotalE }}</span>
              <span>{{ liveData.eTotal }} J</span>
            </div>
            <div class="flex justify-between gap-4 text-emerald-300">
              <span>{{ ui.hudDriftE }}</span>
              <span>{{ liveData.energyDriftPct }} %</span>
            </div>
            <div class="flex justify-between gap-4 text-sky-200">
              <span>{{ ui.hudAngMom }}</span>
              <span>{{ liveData.angMom }}</span>
            </div>
          </div>
        </div>

        <!-- Top-Right Action Pills -->
        <div class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2">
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
            <span class="hidden sm:inline">{{ ui.toggleVectors }}</span>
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
            <span class="hidden sm:inline">{{ ui.toggleTrails }}</span>
          </button>
          <button
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showBarycenter
                ? 'btn-accent border-accent'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleCMTitle"
            @click="toggleBarycenter"
          >
            <Icon name="lucide:crosshair" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.toggleCM }}</span>
          </button>
          <button
            class="btn btn-circle btn-xs sm:btn-sm md:btn-md bg-slate-900/80 text-sky-300 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.helpCreditsTitle"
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
        <!-- Asset Fallback Banner -->
        <div
          v-if="assetLoadError"
          class="pointer-events-auto alert alert-warning py-2 px-3 text-xs max-w-sm shadow-lg"
        >
          <Icon name="lucide:alert-triangle" class="h-4 w-4 shrink-0" />
          <span>{{ ui.assetFallback }}</span>
        </div>

        <!-- Vector & Body Legend -->
        <div
          v-if="showVectors || showBarycenter"
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-slate-100 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] font-mono shadow border border-white/10 flex flex-wrap gap-x-3 gap-y-1"
        >
          <template v-if="showVectors">
            <span class="flex items-center gap-1.5">
              <span class="inline-block w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
              {{ ui.legendVel }}
            </span>
            <span class="flex items-center gap-1.5">
              <span class="inline-block w-2.5 h-2.5 rounded-full bg-amber-400"></span>
              {{ ui.legendForce }}
            </span>
          </template>
          <span v-if="showBarycenter" class="flex items-center gap-1.5">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-yellow-300"></span>
            {{ ui.legendCM }}
          </span>
        </div>
      </div>

      <!-- Physics Help Modal -->
      <dialog class="modal" :class="{ 'modal-open': showHelpModal }">
        <div
          class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6 bg-base-100 border border-base-300 text-base-content"
        >
          <h3 class="font-bold text-xl sm:text-2xl mb-4 flex items-center gap-2">
            <Icon name="lucide:graduation-cap" class="text-primary h-6 w-6 sm:h-7 sm:w-7 shrink-0" />
            {{ ui.modalTitle }}
          </h3>

          <div
            class="space-y-4 text-sm leading-relaxed overflow-y-auto max-h-[68dvh] pr-2"
          >
            <template v-if="isZh">
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. 軟化萬有引力定律
                </h4>
                <p>
                  每個天體都會依牛頓萬有引力定律互相吸引。為避免近距離交會時出現數值奇異點，同時保持引力與位能一致，我們加入普魯默軟化長度（Plummer softening length）
                  <MathLatex formula="\varepsilon" />：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\vec{F}_{ij} = G \frac{m_i m_j}{\left(r_{ij}^2 + \varepsilon^2\right)^{3/2}}\,\vec{r}_{ij}, \qquad \vec{F}_i = \sum_{j \neq i} \vec{F}_{ij}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  每顆小行星的視覺半徑依
                  <MathLatex formula="R_i \propto m_i^{1/3}" />（等密度）縮放，因此質量較大的天體看起來也更大。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. 能量、動量與守恆定律
                </h4>
                <p>
                  由於重力是保守的內部連心力，孤立三體系統會守恆總力學能
                  <MathLatex formula="E" />、線動量
                  <MathLatex formula="\vec{P}" /> 與角動量
                  <MathLatex formula="\vec{L}" />：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="E = K + U = \sum_{i=1}^{3} \tfrac{1}{2} m_i v_i^2 - \sum_{i < j} \frac{G m_i m_j}{\sqrt{r_{ij}^2 + \varepsilon^2}}"
                    :inline="false"
                  />
                </div>
                <p>
                  <strong>質心（Barycenter）</strong>會以等速度運動：
                  <MathLatex
                    formula="\vec{r}_{\text{cm}} = \frac{\sum m_i \vec{r}_i}{\sum m_i}"
                  />。開啟「鎖定質心座標系」會在重置時扣除初始質心速度，讓系統保持置中。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. 軌道預設與混沌現象
                </h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>拉格朗日三角形：</strong> 精確的等邊圓形軌道平衡，速率為
                    <MathLatex formula="v = \sqrt{Gm / (\sqrt{3} R)}" />。
                  </li>
                  <li>
                    <strong>8 字型舞步軌道：</strong> 著名的 Chenciner–Montgomery 週期解，三個等質量天體沿著同一個 8 字形軌跡相互追逐。
                  </li>
                  <li>
                    <strong>混沌重力彈弓：</strong> 不對稱質量的擾動交會——質量或
                    <MathLatex formula="\varepsilon" /> 的微小改變都會產生截然不同的軌跡。
                  </li>
                  <li>
                    <strong>太陽–行星–衛星：</strong> 階層式系統，衛星穩定運行於行星的希爾球（Hill sphere）內部。
                  </li>
                </ul>
                <p class="mt-2 text-xs opacity-80">
                  數值積分以固定影格步長 <code>1/60 s</code> 並於 <code>cannon-es</code> 內拆分為 8 個辛子步（symplectic substeps），即使在近距離飛掠時也能將能量漂移降到極低。
                </p>
              </section>
            </template>
            <template v-else>
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. Softened Universal Gravitation
                </h4>
                <p>
                  Every body attracts every other body according to Newton's law
                  of universal gravitation. To prevent numerical singularities
                  during close encounters while keeping force and potential energy
                  consistent, we apply a small Plummer softening length
                  <MathLatex formula="\varepsilon" />:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\vec{F}_{ij} = G \frac{m_i m_j}{\left(r_{ij}^2 + \varepsilon^2\right)^{3/2}}\,\vec{r}_{ij}, \qquad \vec{F}_i = \sum_{j \neq i} \vec{F}_{ij}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  Each asteroid's visual radius scales as
                  <MathLatex formula="R_i \propto m_i^{1/3}" /> (constant bulk
                  density) so heavier bodies look appropriately larger.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. Energy, Momentum &amp; Conservation Laws
                </h4>
                <p>
                  Because gravity is a conservative, internal central force, the
                  isolated three-body system conserves total mechanical energy
                  <MathLatex formula="E" />, linear momentum
                  <MathLatex formula="\vec{P}" />, and angular momentum
                  <MathLatex formula="\vec{L}" />:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="E = K + U = \sum_{i=1}^{3} \tfrac{1}{2} m_i v_i^2 - \sum_{i < j} \frac{G m_i m_j}{\sqrt{r_{ij}^2 + \varepsilon^2}}"
                    :inline="false"
                  />
                </div>
                <p>
                  The <strong>barycenter</strong> (center of mass) moves at a
                  constant velocity
                  <MathLatex
                    formula="\vec{r}_{\text{cm}} = \frac{\sum m_i \vec{r}_i}{\sum m_i}"
                  />. Enabling <em>Lock CM Frame</em> subtracts the initial
                  center-of-mass velocity on reset so the system stays centered.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. Orbital Presets &amp; Chaos
                </h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>Lagrange Triangle:</strong> Exact equilateral circular
                    equilibrium with
                    <MathLatex formula="v = \sqrt{Gm / (\sqrt{3} R)}" />.
                  </li>
                  <li>
                    <strong>Figure-8 Choreography:</strong> The famous periodic
                    Chenciner–Montgomery solution where three equal masses chase
                    one another along the same figure-eight path.
                  </li>
                  <li>
                    <strong>Chaotic Slingshot:</strong> Asymmetric masses in a
                    perturbed encounter — tiny changes in mass or
                    <MathLatex formula="\varepsilon" /> yield dramatically
                    different trajectories.
                  </li>
                  <li>
                    <strong>Sun–Planet–Moon:</strong> A hierarchical system where
                    the moon remains deep inside the planet's Hill sphere.
                  </li>
                </ul>
                <p class="mt-2 text-xs opacity-80">
                  Numerical integration runs at a fixed frame step of
                  <code>1/60 s</code> split into 8 symplectic substeps inside
                  <code>cannon-es</code> to keep energy drift tiny even during
                  close passages.
                </p>
              </section>
            </template>

            <section class="pt-2 border-t border-base-300">
              <h4 class="font-bold text-base text-secondary flex items-center gap-1.5 mb-1">
                <Icon name="lucide:box" class="h-4 w-4" />
                {{ ui.creditsTitle }}
              </h4>
              <p class="text-xs opacity-80 mb-2">
                {{ ui.creditsPrefix }} <code>.glb</code> models from
                <a
                  href="https://polyfork.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link link-primary"
                  >Polyfork</a
                >
                under CC BY 4.0:
              </p>
              <ul class="list-disc ml-5 text-xs space-y-0.5 opacity-80">
                <li>
                  <a
                    href="https://polyfork.dev/asset/large-asteroid-391721"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Large Asteroid</a
                  >
                  by Polyfork (754 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/medium-asteroid-ba674f"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Medium Asteroid</a
                  >
                  by Polyfork (536 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/small-asteroid-7fc86a"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Small Asteroid</a
                  >
                  by Polyfork (530 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/comm-satellite-fdc2cd"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Comm Satellite</a
                  >
                  by Polyfork (702 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/nav-beacon-1211c9"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Nav Beacon</a
                  >
                  by Polyfork (556 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/celestial-beacon-1cea46"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Celestial Beacon</a
                  >
                  by Polyfork (782 tris)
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

    <!-- RESIZER BAR (Desktop only) -->
    <div
      class="hidden lg:flex w-2 h-full bg-base-300 hover:bg-primary cursor-col-resize items-center justify-center select-none transition-colors shadow-md shrink-0 z-30"
      :title="ui.resizeSidebar"
      @mousedown="startResize"
    >
      <div class="h-8 w-0.5 bg-base-content/25 rounded-full"></div>
    </div>

    <!-- RIGHT (Desktop) / BOTTOM (Mobile): Sidebar / Tabbed Controls -->
    <div
      class="flex flex-col w-full lg:h-full lg:w-[var(--sidebar-w)] lg:min-w-[260px] bg-base-100 lg:border-l border-t lg:border-t-0 border-base-300 shadow-2xl shrink-0 z-20"
      :style="{ '--sidebar-w': sidebarWidth + 'px' }"
    >
      <!-- Sidebar Header -->
      <div
        class="px-3 py-2.5 lg:p-4 border-b border-base-300 font-bold text-base lg:text-lg bg-base-200 flex justify-between items-center gap-2"
      >
        <span class="flex items-center gap-2 truncate">
          <Icon name="lucide:sliders-horizontal" class="h-4 w-4 lg:h-5 lg:w-5 text-primary shrink-0" />
          {{ ui.sidebarTitle }}
        </span>
        <div class="flex items-center gap-1">
          <button
            class="btn btn-ghost btn-xs"
            :title="ui.resetCamera"
            @click="resetCameraView"
          >
            <Icon name="lucide:camera" class="h-4 w-4" />
          </button>
          <button
            class="btn btn-ghost btn-xs"
            :title="ui.physicsExplanation"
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

      <!-- Scrollable Collapsible Panels -->
      <div class="flex-grow lg:overflow-y-auto p-2 sm:p-3 lg:p-2 space-y-2 custom-scrollbar">
        <!-- PANEL 1: Control Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'control' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content pt-3 lg:pt-1">
            <div class="flex flex-col gap-3 pt-1">
              <!-- Orbital Preset Selector -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">{{ ui.orbitalPreset }}</span>
                </label>
                <select
                  v-model="selectedPreset"
                  class="select select-bordered select-sm lg:select-xs w-full"
                  @change="applyPreset(selectedPreset)"
                >
                  <option value="figure8">{{ ui.presetFigure8 }}</option>
                  <option value="lagrange">{{ ui.presetLagrange }}</option>
                  <option value="chaotic">{{ ui.presetChaotic }}</option>
                  <option value="hierarchical">{{ ui.presetHierarchical }}</option>
                </select>
              </div>

              <!-- Action Buttons -->
              <div class="flex gap-2">
                <button
                  class="btn btn-primary btn-sm flex-1"
                  @click="restartSimulation"
                >
                  <Icon name="lucide:rotate-ccw" class="h-4 w-4" />
                  {{ hasStarted ? ui.restart : ui.start }}
                </button>
                <button
                  class="btn btn-sm flex-1"
                  :class="isRunning ? 'btn-warning' : 'btn-success'"
                  @click="togglePause"
                >
                  <Icon
                    :name="isRunning ? 'lucide:pause' : 'lucide:play'"
                    class="h-4 w-4"
                  />
                  {{ isRunning ? ui.pause : ui.resume }}
                </button>
              </div>

              <div class="divider my-0 text-[11px] uppercase tracking-wider opacity-60">
                {{ ui.bodyMasses }}
              </div>

              <!-- Body 1 Mass -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-bold flex items-center gap-1.5 text-rose-500">
                    <span class="inline-block w-2 h-2 rounded-full bg-rose-500"></span>
                    {{ ui.body1 }}
                  </span>
                  <span class="label-text-alt font-mono font-semibold">
                    {{ masses[0].toFixed(1) }} kg
                  </span>
                </label>
                <input
                  v-model.number="masses[0]"
                  type="range"
                  min="1"
                  max="100"
                  step="0.5"
                  class="range range-error range-sm lg:range-xs"
                />
              </div>

              <!-- Body 2 Mass -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-bold flex items-center gap-1.5 text-emerald-500">
                    <span class="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
                    {{ ui.body2 }}
                  </span>
                  <span class="label-text-alt font-mono font-semibold">
                    {{ masses[1].toFixed(1) }} kg
                  </span>
                </label>
                <input
                  v-model.number="masses[1]"
                  type="range"
                  min="1"
                  max="100"
                  step="0.5"
                  class="range range-success range-sm lg:range-xs"
                />
              </div>

              <!-- Body 3 Mass -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-bold flex items-center gap-1.5 text-sky-500">
                    <span class="inline-block w-2 h-2 rounded-full bg-sky-500"></span>
                    {{ ui.body3 }}
                  </span>
                  <span class="label-text-alt font-mono font-semibold">
                    {{ masses[2].toFixed(1) }} kg
                  </span>
                </label>
                <input
                  v-model.number="masses[2]"
                  type="range"
                  min="0.5"
                  max="100"
                  step="0.5"
                  class="range range-info range-sm lg:range-xs"
                />
              </div>

              <div class="divider my-0 text-[11px] uppercase tracking-wider opacity-60">
                {{ ui.gravityIntegration }}
              </div>

              <!-- G Constant -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-medium">
                    {{ ui.gConstantLabel }}
                  </span>
                  <span class="label-text-alt font-mono font-semibold">
                    {{ gConstant.toFixed(1) }}
                  </span>
                </label>
                <input
                  v-model.number="gConstant"
                  type="range"
                  min="1"
                  max="20"
                  step="0.5"
                  class="range range-primary range-sm lg:range-xs"
                />
              </div>

              <!-- Softening Length -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-medium">
                    {{ ui.softeningLabel }}
                  </span>
                  <span class="label-text-alt font-mono font-semibold">
                    {{ softening.toFixed(2) }} m
                  </span>
                </label>
                <input
                  v-model.number="softening"
                  type="range"
                  min="0.05"
                  max="2.5"
                  step="0.05"
                  class="range range-secondary range-sm lg:range-xs"
                />
              </div>

              <!-- Time Scale -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-medium">
                    {{ ui.timeScaleLabel }}
                  </span>
                  <span class="label-text-alt font-mono font-semibold">
                    {{ simSpeed.toFixed(2) }}×
                  </span>
                </label>
                <input
                  v-model.number="simSpeed"
                  type="range"
                  min="0.25"
                  max="3"
                  step="0.25"
                  class="range range-accent range-sm lg:range-xs"
                />
              </div>

              <!-- Lock CM Frame -->
              <label class="label cursor-pointer py-1 justify-between">
                <span class="label-text text-xs font-medium">
                  {{ ui.lockCM }}
                </span>
                <input
                  v-model="lockCMFrame"
                  type="checkbox"
                  class="toggle toggle-xs toggle-primary"
                />
              </label>
            </div>
          </div>
        </div>

        <!-- PANEL 2: Analysis Charts (Live Real-Time) -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'chart' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:line-chart" class="h-4 w-4 text-secondary" />
            {{ ui.analysisCharts }}
          </div>
          <div class="collapse-content pt-3 lg:pt-1">
            <div class="flex flex-col gap-2.5 pt-1">
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">{{ ui.plotVariable }}</span>
                </label>
                <select
                  v-model="chartVariable"
                  class="select select-bordered select-sm lg:select-xs w-full"
                >
                  <option value="energy">
                    {{ ui.chartOptEnergy }}
                  </option>
                  <option value="speeds">
                    {{ ui.chartOptSpeeds }}
                  </option>
                  <option value="separations">
                    {{ ui.chartOptSeparations }}
                  </option>
                  <option value="baryDistance">
                    {{ ui.chartOptBaryDist }}
                  </option>
                  <option value="forces">
                    {{ ui.chartOptForces }}
                  </option>
                </select>
              </div>

              <div
                class="h-60 sm:h-64 lg:h-52 w-full bg-white rounded-lg border border-base-300 p-1.5 relative"
              >
                <canvas ref="chartCanvas"></canvas>
              </div>

              <button
                class="btn btn-sm lg:btn-xs btn-secondary w-full"
                :disabled="logCount === 0"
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
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'data' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.liveData }}
          </div>
          <div class="collapse-content pt-3 lg:pt-1">
            <div class="space-y-2.5 pt-1">
              <!-- Conserved System Quantities -->
              <table class="table table-xs table-zebra w-full font-mono">
                <thead>
                  <tr>
                    <th class="font-sans">{{ ui.tableQty }}</th>
                    <th class="text-right font-sans">{{ ui.tableVal }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.tableTime }}</td>
                    <td class="text-right font-bold">{{ liveData.t }} s</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.tableKE }}</td>
                    <td class="text-right text-emerald-600 dark:text-emerald-400">
                      {{ liveData.ke }} J
                    </td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.tablePE }}</td>
                    <td class="text-right text-rose-600 dark:text-rose-400">
                      {{ liveData.pe }} J
                    </td>
                  </tr>
                  <tr class="bg-amber-500/10">
                    <td class="font-sans font-semibold text-amber-700 dark:text-amber-300">
                      {{ ui.tableTotalE }}
                    </td>
                    <td class="text-right font-bold text-amber-700 dark:text-amber-300">
                      {{ liveData.eTotal }} J
                    </td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.tableDriftE }}</td>
                    <td class="text-right">{{ liveData.energyDriftPct }} %</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.tableLinMom }}</td>
                    <td class="text-right">{{ liveData.linMom }} kg·m/s</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.tableAngMom }}</td>
                    <td class="text-right">{{ liveData.angMom }} kg·m²/s</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.tableBarycenter }}</td>
                    <td class="text-right text-[10px]">
                      {{ liveData.cmPos }} m
                    </td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.tableSeparations }}</td>
                    <td class="text-right text-[10px]">
                      {{ liveData.r12 }} / {{ liveData.r13 }} / {{ liveData.r23 }}
                    </td>
                  </tr>
                </tbody>
              </table>

              <!-- Per-Body Kinematics & Force -->
              <div class="grid grid-cols-1 gap-1.5 font-mono text-[11px]">
                <div
                  v-for="(body, idx) in liveData.bodies"
                  :key="body.label"
                  class="rounded-lg border border-base-300 bg-base-200/70 px-2.5 py-1.5"
                >
                  <div class="flex items-center justify-between mb-0.5">
                    <span
                      class="font-sans font-bold flex items-center gap-1.5"
                      :class="BODY_TEXT_CLASSES[idx]"
                    >
                      <span
                        class="inline-block w-2 h-2 rounded-full"
                        :class="BODY_DOT_CLASSES[idx]"
                      ></span>
                      {{ body.label }}
                    </span>
                    <span class="text-[10px] opacity-75">
                      m = {{ (masses[idx] ?? 0).toFixed(1) }} kg
                    </span>
                  </div>
                  <div class="grid grid-cols-3 gap-x-2 text-[10px]">
                    <div>
                      <span class="opacity-65 font-sans">|v|</span>
                      {{ body.speed }}
                    </div>
                    <div>
                      <span class="opacity-65 font-sans">|F|</span>
                      {{ body.force }}
                    </div>
                    <div>
                      <span class="opacity-65 font-sans">|a|</span>
                      {{ body.accel }}
                    </div>
                  </div>
                  <div class="text-[10px] opacity-75 mt-0.5">
                    r = ({{ body.pos }}) m
                  </div>
                </div>
              </div>

              <button
                class="btn btn-sm lg:btn-xs btn-block btn-outline"
                :disabled="logCount === 0"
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

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        loadingAssets: "正在載入低多邊形 3D 資產...",
        assetFallback: "部分 3D 模型載入失敗，已使用備用幾何體。",
        hudTitle: "三體問題模擬",
        hudStatus: "狀態：",
        hudPreset: "預設：",
        hudTime: "時間：",
        hudTotalE: "總能量 E：",
        hudDriftE: "漂移 ΔE：",
        hudAngMom: "|L| 角動量：",
        toggleVectors: "向量",
        toggleVectorsTitle: "切換速度與引力向量",
        toggleTrails: "軌跡",
        toggleTrailsTitle: "切換軌道軌跡",
        toggleCM: "質心",
        toggleCMTitle: "切換質心 (CM) 標記",
        helpCreditsTitle: "物理概念說明與致謝",
        legendVel: "v（速度）",
        legendForce: "F（淨引力）",
        legendCM: "CM（質心）",
        modalTitle: "物理概念：三體問題",
        creditsTitle: "3D 資產致謝 (CC BY 4.0)",
        creditsPrefix: "免費低多邊形",
        gotIt: "了解！",
        close: "關閉",
        resizeSidebar: "拖曳以調整側邊欄寬度",
        sidebarTitle: "軌道實驗室",
        resetCamera: "重設相機視角",
        physicsExplanation: "物理概念說明",
        controlPanel: "控制面板",
        orbitalPreset: "軌道預設",
        presetFigure8: "8 字型舞步軌道",
        presetLagrange: "拉格朗日三角形",
        presetChaotic: "混沌重力彈弓",
        presetHierarchical: "太陽–行星–衛星",
        start: "開始",
        restart: "重新開始",
        pause: "暫停",
        resume: "繼續",
        statusEscaped: "已逃逸",
        statusRunning: "執行中",
        statusPaused: "已暫停",
        statusReady: "準備就緒",
        bodyMasses: "天體質量",
        body1: "天體 1 (Alpha)",
        body2: "天體 2 (Beta)",
        body3: "天體 3 (Gamma)",
        gravityIntegration: "重力與數值積分",
        gConstantLabel: "萬有引力常數 (G)",
        softeningLabel: "軟化長度 (ε)",
        timeScaleLabel: "時間縮放",
        lockCM: "鎖定質心（重置時淨動量歸零）",
        analysisCharts: "分析圖表",
        plotVariable: "繪圖變數",
        chartOptEnergy: "力學能 K / U / E (J vs s)",
        chartOptSpeeds: "軌道速率 |v₁|, |v₂|, |v₃| (m/s vs s)",
        chartOptSeparations: "兩兩間距 r₁₂, r₁₃, r₂₃ (m vs s)",
        chartOptBaryDist: "距質心距離 (m vs s)",
        chartOptForces: "淨引力 |F| (N vs s)",
        exportChartCsv: "匯出圖表資料 (CSV)",
        liveData: "即時數據",
        tableQty: "系統物理量",
        tableVal: "數值",
        tableTime: "時間 (t)",
        tableKE: "動能 (K)",
        tablePE: "位能 (U)",
        tableTotalE: "總能量 (E)",
        tableDriftE: "能量漂移 (ΔE)",
        tableLinMom: "線動量 (|P|)",
        tableAngMom: "角動量 (|L|)",
        tableBarycenter: "質心位置 (r_cm)",
        tableSeparations: "兩兩間距 (r₁₂/₁₃/₂₃)",
        exportSimCsv: "匯出模擬資料 (CSV)",
        chartTimeX: "時間 t (s)",
        chartEnergyY: "能量 (J)",
        chartKELabel: "動能 K (J)",
        chartPELabel: "位能 U (J)",
        chartTotalELabel: "總能量 E (J)",
        chartSpeedY: "速率 |v| (m/s)",
        chartSepY: "間距距離 (m)",
        chartBaryDistY: "距質心距離 (m)",
        chartForceY: "淨引力 |F| (N)",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
      }
    : {
        loadingAssets: "Loading low-poly 3D assets...",
        assetFallback: "Some 3D models failed to load; using fallback geometry.",
        hudTitle: "Three-Body Simulation",
        hudStatus: "Status:",
        hudPreset: "Preset:",
        hudTime: "Time:",
        hudTotalE: "Total E:",
        hudDriftE: "Drift ΔE:",
        hudAngMom: "|L| Mom:",
        toggleVectors: "Vectors",
        toggleVectorsTitle: "Toggle Velocity & Force Vectors",
        toggleTrails: "Trails",
        toggleTrailsTitle: "Toggle Orbital Trails",
        toggleCM: "CM",
        toggleCMTitle: "Toggle Barycenter (Center of Mass)",
        helpCreditsTitle: "Physics Explanation & Credits",
        legendVel: "v (Velocity)",
        legendForce: "F (Net Gravity)",
        legendCM: "CM (Barycenter)",
        modalTitle: "Physics Concepts: The Three-Body Problem",
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsPrefix: "Free low-poly",
        gotIt: "Got it!",
        close: "close",
        resizeSidebar: "Drag to resize sidebar",
        sidebarTitle: "Orbital Lab",
        resetCamera: "Reset Camera View",
        physicsExplanation: "Physics Explanation",
        controlPanel: "Control Panel",
        orbitalPreset: "Orbital Preset",
        presetFigure8: "Figure-8 Choreography",
        presetLagrange: "Lagrange Triangle",
        presetChaotic: "Chaotic Slingshot",
        presetHierarchical: "Sun–Planet–Moon",
        start: "Start",
        restart: "Restart",
        pause: "Pause",
        resume: "Resume",
        statusEscaped: "Escaped",
        statusRunning: "Running",
        statusPaused: "Paused",
        statusReady: "Ready",
        bodyMasses: "Body Masses",
        body1: "Body 1 (Alpha)",
        body2: "Body 2 (Beta)",
        body3: "Body 3 (Gamma)",
        gravityIntegration: "Gravity & Integration",
        gConstantLabel: "Gravitational Constant (G)",
        softeningLabel: "Softening Length (ε)",
        timeScaleLabel: "Time Scale",
        lockCM: "Lock Barycenter (Zero Net P on Reset)",
        analysisCharts: "Analysis Charts",
        plotVariable: "Plot Variable",
        chartOptEnergy: "Mechanical Energy K / U / E (J vs s)",
        chartOptSpeeds: "Orbital Speeds |v₁|, |v₂|, |v₃| (m/s vs s)",
        chartOptSeparations: "Pairwise Separations r₁₂, r₁₃, r₂₃ (m vs s)",
        chartOptBaryDist: "Distance from Barycenter (m vs s)",
        chartOptForces: "Net Gravitational Force |F| (N vs s)",
        exportChartCsv: "Export Chart Data (CSV)",
        liveData: "Live Data",
        tableQty: "System Quantity",
        tableVal: "Value",
        tableTime: "Time (t)",
        tableKE: "Kinetic Energy (K)",
        tablePE: "Potential Energy (U)",
        tableTotalE: "Total Energy (E)",
        tableDriftE: "Energy Drift (ΔE)",
        tableLinMom: "Linear Mom (|P|)",
        tableAngMom: "Angular Mom (|L|)",
        tableBarycenter: "Barycenter (r_cm)",
        tableSeparations: "Separations (r₁₂/₁₃/₂₃)",
        exportSimCsv: "Export Simulation Data (CSV)",
        chartTimeX: "Time t (s)",
        chartEnergyY: "Energy (J)",
        chartKELabel: "Kinetic K (J)",
        chartPELabel: "Potential U (J)",
        chartTotalELabel: "Total E (J)",
        chartSpeedY: "Speed |v| (m/s)",
        chartSepY: "Separation Distance (m)",
        chartBaryDistY: "Distance from CM (m)",
        chartForceY: "Net Gravity Force |F| (N)",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
      }
);

// --- Types ---
type MobilePanelTab = "control" | "chart" | "data";
type PresetKey = "figure8" | "lagrange" | "chaotic" | "hierarchical";
type ChartVarKey =
  | "energy"
  | "speeds"
  | "separations"
  | "baryDistance"
  | "forces";

interface BodyStateSnapshot {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  ax: number;
  ay: number;
  az: number;
  accel: number;
  fx: number;
  fy: number;
  fz: number;
  force: number;
  distCM: number;
}

interface LogEntry {
  t: number;
  ke: number;
  pe: number;
  eTotal: number;
  energyDriftPct: number;
  linMom: number;
  angMom: number;
  cmX: number;
  cmY: number;
  cmZ: number;
  r12: number;
  r13: number;
  r23: number;
  bodies: [BodyStateSnapshot, BodyStateSnapshot, BodyStateSnapshot];
}

// --- Constants & Color Palette ---
const TIME_STEP = 1 / 60;
const SUBSTEPS = 8;
const MAX_TRAIL_POINTS = 600;
const MAX_CM_TRAIL_POINTS = 300;
const MAX_CHART_SAMPLES = 220;
const CHART_UPDATE_INTERVAL = 4; // ~15 Hz redraw at 60 FPS
const LOG_SAMPLE_INTERVAL = 2; // 30 Hz CSV history to balance fidelity & memory
const ESCAPE_RADIUS = 240;

const BODY_LABELS = ["Alpha", "Beta", "Gamma"] as const;
const BODY_HEX = [0xf43f5e, 0x10b981, 0x38bdf8] as const;
const BODY_CSS = ["#f43f5e", "#10b981", "#38bdf8"] as const;
const BODY_TEXT_CLASSES = ["text-rose-500", "text-emerald-500", "text-sky-500"];
const BODY_DOT_CLASSES = ["bg-rose-500", "bg-emerald-500", "bg-sky-500"];

const PRESET_LABELS: Record<PresetKey, string> = {
  figure8: "Figure-8 Choreography",
  lagrange: "Lagrange Triangle",
  chaotic: "Chaotic Slingshot",
  hierarchical: "Sun–Planet–Moon",
};

// --- Reactive UI State ---
const canvasRef = ref<HTMLCanvasElement | null>(null);
const canvasContainer = ref<HTMLElement | null>(null);
const chartCanvas = ref<HTMLCanvasElement | null>(null);

const isLoadingAssets = ref(true);
const assetLoadError = ref(false);
const showHelpModal = ref(false);
const showVectors = ref(true);
const showTrails = ref(true);
const showBarycenter = ref(true);

const isRunning = ref(false);
const hasStarted = ref(false);
const hasEscaped = ref(false);
const simulationTime = ref(0);
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const isResizing = ref(false);

const selectedPreset = ref<PresetKey>("figure8");
const chartVariable = ref<ChartVarKey>("energy");
const masses = reactive<[number, number, number]>([10, 10, 10]);
const gConstant = ref(5);
const softening = ref(0.25);
const simSpeed = ref(1);
const lockCMFrame = ref(true);
const logCount = ref(0);

const liveData = reactive({
  t: "0.00",
  ke: "0.00",
  pe: "0.00",
  eTotal: "0.00",
  energyDriftPct: "0.000",
  linMom: "0.000",
  angMom: "0.00",
  cmPos: "0.0, 0.0, 0.0",
  r12: "0.00",
  r13: "0.00",
  r23: "0.00",
  bodies: BODY_LABELS.map((label) => ({
    label,
    speed: "0.00",
    force: "0.00",
    accel: "0.00",
    pos: "0.0, 0.0, 0.0",
  })),
});

const currentPresetLabel = computed(() => {
  const key = selectedPreset.value;
  if (key === "figure8") return ui.value.presetFigure8;
  if (key === "lagrange") return ui.value.presetLagrange;
  if (key === "chaotic") return ui.value.presetChaotic;
  return ui.value.presetHierarchical;
});
const simulationStatus = computed(() => {
  if (hasEscaped.value) return ui.value.statusEscaped;
  if (isRunning.value) return ui.value.statusRunning;
  if (hasStarted.value) return ui.value.statusPaused;
  return ui.value.statusReady;
});
const statusColorClass = computed(() => {
  if (hasEscaped.value) return "text-rose-400";
  if (isRunning.value) return "text-emerald-400";
  if (hasStarted.value) return "text-amber-300";
  return "text-sky-300";
});

// --- Polyfork Asset Management ---
const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();
const loadedModels: NormalizedPolyforkModel[] = [];
const disposedGeometries: THREE.BufferGeometry[] = [];
const disposedMaterials: THREE.Material[] = [];

// --- Non-reactive Three.js Objects ---
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let resizeObserver: ResizeObserver | null = null;
let animationFrameId: number | null = null;

interface BodyVisual {
  root: THREE.Group;
  modelHolder: THREE.Group;
  baseRadius: number;
  ring: THREE.Mesh;
  halo: THREE.Mesh;
  glowLight: THREE.PointLight;
  velArrow: THREE.ArrowHelper;
  forceArrow: THREE.ArrowHelper;
  tumbleAxis: THREE.Vector3;
  tumbleSpeed: number;
}

const bodyVisuals: BodyVisual[] = [];
const trailLines: THREE.Line[] = [];
const trailPositions: Float32Array[] = [];
const trailLengths = [0, 0, 0];

let barycenterGroup: THREE.Group | null = null;
let cmTrailLine: THREE.Line | null = null;
let cmTrailPositions: Float32Array | null = null;
let cmTrailLength = 0;

interface AmbientProp {
  object: THREE.Object3D;
  kind: "belt" | "satellite" | "beacon";
  angle: number;
  radius: number;
  height: number;
  orbitSpeed: number;
  spinAxis: THREE.Vector3;
  spinSpeed: number;
}
const ambientProps: AmbientProp[] = [];
let starField: THREE.Points | null = null;
let gridHelperRef: THREE.GridHelper | null = null;

// Scratch vectors for zero-GC visual syncing
const tmpVelDir = new THREE.Vector3();
const tmpForceDir = new THREE.Vector3();

// --- Non-reactive Physics State ---
let world: CANNON.World | null = null;
const bodies: CANNON.Body[] = [];
const lastForces: THREE.Vector3[] = [
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3(),
];
const lastAccels: THREE.Vector3[] = [
  new THREE.Vector3(),
  new THREE.Vector3(),
  new THREE.Vector3(),
];
let initialTotalEnergy = 0;
let frameCounter = 0;
let lastChartFrame = 0;

// Pre-allocated scratch vectors for zero-GC physics loop
const tmpDiff = new CANNON.Vec3();
const tmpForce = new CANNON.Vec3();

// --- Data Log & Chart ---
const logs: LogEntry[] = [];
let chartInstance: Chart | null = null;

// --- Lifecycle ---
onMounted(async () => {
  if (!import.meta.client) return;

  initThree();
  initOrbitControls();
  initPhysics();
  initChart();
  handleResize();

  if (canvasContainer.value) {
    resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(canvasContainer.value);
  }
  window.addEventListener("resize", handleResize);
  window.addEventListener("mouseup", stopResize);
  window.addEventListener("mousemove", resizeSidebar);

  await loadPolyforkAssets();

  syncVisualsFromPhysics(0);
  captureAndLogState(true);
  updateChart();

  animationFrameId = requestAnimationFrame(animate);
});

onBeforeUnmount(() => {
  if (!import.meta.client) return;

  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }

  resizeObserver?.disconnect();
  resizeObserver = null;

  window.removeEventListener("resize", handleResize);
  window.removeEventListener("mouseup", stopResize);
  window.removeEventListener("mousemove", resizeSidebar);

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  // Dispose Polyfork models
  for (const model of loadedModels) {
    model.dispose();
  }
  loadedModels.length = 0;

  // Dispose standalone geometries & materials created in this component
  for (const geo of disposedGeometries) geo.dispose();
  disposedGeometries.length = 0;
  for (const mat of disposedMaterials) mat.dispose();
  disposedMaterials.length = 0;

  for (const line of trailLines) {
    line.geometry.dispose();
    (line.material as THREE.Material).dispose();
  }
  trailLines.length = 0;

  if (cmTrailLine) {
    cmTrailLine.geometry.dispose();
    (cmTrailLine.material as THREE.Material).dispose();
    cmTrailLine = null;
  }

  if (starField) {
    starField.geometry.dispose();
    (starField.material as THREE.Material).dispose();
    starField = null;
  }

  for (const bv of bodyVisuals) {
    bv.velArrow.dispose();
    bv.forceArrow.dispose();
  }
  bodyVisuals.length = 0;

  if (gridHelperRef) {
    gridHelperRef.geometry.dispose();
    const gridMats = Array.isArray(gridHelperRef.material)
      ? gridHelperRef.material
      : [gridHelperRef.material];
    for (const m of gridMats) m.dispose();
    gridHelperRef = null;
  }

  controls?.dispose();
  controls = null;

  renderer?.dispose();
  renderer = null;
  scene = null;
  camera = null;
  world = null;
});

// --- Utility: Track Disposable Resources ---
function trackGeo<T extends THREE.BufferGeometry>(g: T): T {
  disposedGeometries.push(g);
  return g;
}
function trackMat<T extends THREE.Material>(m: T): T {
  disposedMaterials.push(m);
  return m;
}

// --- Mass -> Visual Radius (Constant Bulk Density: R ∝ m^(1/3)) ---
function radiusFromMass(m: number): number {
  return Math.max(0.75, Math.min(3.4, 0.58 * Math.cbrt(Math.max(0.5, m))));
}

// --- Three.js Setup ---
function initThree() {
  if (!canvasRef.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060a16);
  scene.fog = new THREE.FogExp2(0x060a16, 0.0042);

  // PerspectiveCamera
  camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 1000);
  camera.position.set(0, 29, 44);
  camera.lookAt(0, 0, 0);

  // WebGLRenderer with ACESFilmicToneMapping & soft shadows
  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Lighting: cool starlight hemisphere + warm key directional + cool rim light
  const hemiLight = new THREE.HemisphereLight(0x9bc2ff, 0x1a1f36, 1.05);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.0);
  keyLight.position.set(32, 48, 28);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 140;
  const d = 38;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.9);
  rimLight.position.set(-34, -14, -30);
  scene.add(rimLight);

  // Deep-space multi-tone starfield
  const starCount = 1400;
  const starPos = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xbfdbfe),
    new THREE.Color(0xfde68a),
    new THREE.Color(0xc4b5fd),
  ];
  for (let i = 0; i < starCount; i++) {
    const r = 110 + Math.random() * 210;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const c = palette[Math.floor(Math.random() * palette.length)]!;
    const brightness = 0.55 + Math.random() * 0.45;
    starColors[i * 3] = c.r * brightness;
    starColors[i * 3 + 1] = c.g * brightness;
    starColors[i * 3 + 2] = c.b * brightness;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starColors, 3));
  const starMat = new THREE.PointsMaterial({
    size: 1.05,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    sizeAttenuation: true,
  });
  starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  // Subtle orbital reference grid & concentric range rings
  gridHelperRef = new THREE.GridHelper(64, 32, 0x2a3b61, 0x151f38);
  gridHelperRef.position.y = -0.05;
  scene.add(gridHelperRef);

  for (const radius of [10, 20, 30]) {
    const ringGeo = trackGeo(new THREE.RingGeometry(radius - 0.05, radius + 0.05, 96));
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: radius === 10 ? 0x38bdf8 : 0x475569,
        transparent: true,
        opacity: radius === 10 ? 0.25 : 0.16,
        side: THREE.DoubleSide,
      })
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = -0.02;
    scene.add(ring);
  }

  // Create body visual containers (populated once Polyfork models load)
  bodyVisuals.length = 0;
  trailLines.length = 0;
  trailPositions.length = 0;

  const sharedHaloGeo = trackGeo(new THREE.SphereGeometry(1, 24, 16));
  const sharedRingGeo = trackGeo(new THREE.TorusGeometry(1.32, 0.045, 10, 48));
  sharedRingGeo.rotateX(Math.PI / 2);

  for (let i = 0; i < 3; i++) {
    const color = BODY_HEX[i]!;
    const root = new THREE.Group();
    const modelHolder = new THREE.Group();
    root.add(modelHolder);

    // Translucent atmospheric glow shell for crisp color identity
    const haloMat = trackMat(
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      })
    );
    const halo = new THREE.Mesh(sharedHaloGeo, haloMat);
    halo.scale.setScalar(1.18);
    root.add(halo);

    // Equatorial identity ring
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.85,
      })
    );
    const ring = new THREE.Mesh(sharedRingGeo, ringMat);
    root.add(ring);

    // Local soft point light so close encounters cast subtle colored light
    const glowLight = new THREE.PointLight(color, 1.4, 24, 1.5);
    root.add(glowLight);

    // Vector arrows (velocity = emerald, net gravitational force = amber)
    const velArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0, 0),
      2,
      0x34d399,
      0.55,
      0.32
    );
    velArrow.visible = showVectors.value;
    root.add(velArrow);

    const forceArrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0, 0),
      2,
      0xfbbf24,
      0.55,
      0.32
    );
    forceArrow.visible = showVectors.value;
    root.add(forceArrow);

    scene.add(root);

    bodyVisuals.push({
      root,
      modelHolder,
      baseRadius: 1,
      ring,
      halo,
      glowLight,
      velArrow,
      forceArrow,
      tumbleAxis: new THREE.Vector3(
        Math.sin(i * 2.1) * 0.4,
        1,
        Math.cos(i * 1.7) * 0.4
      ).normalize(),
      tumbleSpeed: 0.25 + i * 0.12,
    });

    // Pre-allocated orbital trail buffer
    const positions = new Float32Array(MAX_TRAIL_POINTS * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    trailGeo.setDrawRange(0, 0);
    const trailMat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.8,
    });
    const trail = new THREE.Line(trailGeo, trailMat);
    trail.frustumCulled = false;
    trail.visible = showTrails.value;
    scene.add(trail);
    trailLines.push(trail);
    trailPositions.push(positions);
  }

  // Barycenter (Center of Mass) marker container
  barycenterGroup = new THREE.Group();
  const cmBaseGeo = trackGeo(new THREE.RingGeometry(0.45, 0.72, 32));
  cmBaseGeo.rotateX(-Math.PI / 2);
  const cmBaseMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    })
  );
  const cmRing = new THREE.Mesh(cmBaseGeo, cmBaseMat);
  barycenterGroup.add(cmRing);
  barycenterGroup.visible = showBarycenter.value;
  scene.add(barycenterGroup);

  // Barycenter trail
  cmTrailPositions = new Float32Array(MAX_CM_TRAIL_POINTS * 3);
  const cmTrailGeo = new THREE.BufferGeometry();
  cmTrailGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(cmTrailPositions, 3)
  );
  cmTrailGeo.setDrawRange(0, 0);
  const cmTrailMat = new THREE.LineBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.45,
  });
  cmTrailLine = new THREE.Line(cmTrailGeo, cmTrailMat);
  cmTrailLine.frustumCulled = false;
  cmTrailLine.visible = showBarycenter.value && showTrails.value;
  scene.add(cmTrailLine);
}

function initOrbitControls() {
  if (!camera || !renderer) return;
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 8;
  controls.maxDistance = 140;
}

// --- Load Local Polyfork Low-Poly 3D Assets ---
async function loadPolyforkAssets() {
  if (!scene) return;
  isLoadingAssets.value = true;
  assetLoadError.value = false;

  const assetSpecs = [
    {
      url: "/models/polyfork/large-asteroid.glb",
      opts: { targetLength: 2, alignBottomToZero: false },
      fallback: () => createFallbackModel(1.9, 1.9, 1.9, BODY_HEX[0]!, false),
    },
    {
      url: "/models/polyfork/medium-asteroid.glb",
      opts: { targetLength: 2, alignBottomToZero: false },
      fallback: () => createFallbackModel(1.9, 1.9, 1.9, BODY_HEX[1]!, false),
    },
    {
      url: "/models/polyfork/small-asteroid.glb",
      opts: { targetLength: 2, alignBottomToZero: false },
      fallback: () => createFallbackModel(1.9, 1.9, 1.9, BODY_HEX[2]!, false),
    },
    {
      url: "/models/polyfork/comm-satellite.glb",
      opts: { targetLength: 3.4, alignBottomToZero: false },
      fallback: () => createFallbackModel(2.6, 1.4, 1.2, 0x94a3b8, false),
    },
    {
      url: "/models/polyfork/nav-beacon.glb",
      opts: { targetHeight: 3.8, alignBottomToZero: false },
      fallback: () => createFallbackModel(0.9, 3.2, 0.9, 0x64748b, false),
    },
    {
      url: "/models/polyfork/celestial-beacon.glb",
      opts: { targetHeight: 1.5, alignBottomToZero: true },
      fallback: () => createFallbackModel(0.8, 1.3, 0.8, 0xfde047, true),
    },
  ] as const;

  const results = await Promise.allSettled(
    assetSpecs.map((spec) => loadPolyforkModel(spec.url, spec.opts))
  );

  // Bail out if component unmounted while awaiting assets
  if (!scene) {
    for (const r of results) {
      if (r.status === "fulfilled") r.value.dispose();
    }
    return;
  }

  const resolved: NormalizedPolyforkModel[] = results.map((r, idx) => {
    if (r.status === "fulfilled") {
      loadedModels.push(r.value);
      return r.value;
    }
    assetLoadError.value = true;
    console.warn(`[ThreeBody] Failed to load ${assetSpecs[idx]!.url}:`, r.reason);
    const fb = assetSpecs[idx]!.fallback();
    loadedModels.push(fb);
    return fb;
  });

  const [largeAst, medAst, smallAst, commSat, navBeacon, celestialBeacon] =
    resolved;

  // Mount the 3 gravitational hero asteroid models (tinted subtly with body accent color)
  const heroModels = [largeAst!, medAst!, smallAst!];
  for (let i = 0; i < 3; i++) {
    const hero = heroModels[i]!;
    const accent = new THREE.Color(BODY_HEX[i]!);
    hero.object.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const mats = Array.isArray(child.material)
          ? child.material
          : [child.material];
        for (const m of mats) {
          if (m instanceof THREE.MeshStandardMaterial) {
            m.emissive.copy(accent);
            m.emissiveIntensity = 0.22;
            m.roughness = 0.62;
            m.metalness = 0.18;
          }
        }
      }
    });
    const visual = bodyVisuals[i]!;
    visual.baseRadius = Math.max(
      hero.halfExtents.x,
      hero.halfExtents.y,
      hero.halfExtents.z,
      0.5
    );
    visual.modelHolder.add(hero.object);
  }

  // Mount Celestial Beacon on the Barycenter (Center of Mass) marker
  if (barycenterGroup && celestialBeacon) {
    celestialBeacon.object.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const mats = Array.isArray(child.material)
          ? child.material
          : [child.material];
        for (const m of mats) {
          if (m instanceof THREE.MeshStandardMaterial) {
            m.emissive.setHex(0xfacc15);
            m.emissiveIntensity = 0.3;
          }
        }
      }
    });
    barycenterGroup.add(celestialBeacon.object);
  }

  // Scatter cloned distant asteroid belt for depth (outside orbital zone)
  ambientProps.length = 0;
  const beltCount = 16;
  for (let i = 0; i < beltCount; i++) {
    const source = i % 3 === 0 ? medAst! : smallAst!;
    const clone = source.object.clone();
    // Neutral rocky tone for background debris (no bright hero emissive glow)
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        const clonedMat = trackMat(child.material.clone());
        clonedMat.emissive.setHex(0x000000);
        clonedMat.emissiveIntensity = 0;
        clonedMat.color.multiplyScalar(0.75);
        child.material = clonedMat;
        child.castShadow = false;
        child.receiveShadow = false;
      }
    });
    const angle = (i / beltCount) * Math.PI * 2 + (Math.sin(i * 7.3) * 0.18);
    const radius = 44 + ((i * 7) % 16);
    const height = Math.sin(i * 2.9) * 8;
    const scale = 0.45 + ((i * 13) % 10) * 0.08;
    clone.scale.setScalar(scale);
    clone.position.set(
      Math.cos(angle) * radius,
      height,
      Math.sin(angle) * radius
    );
    scene.add(clone);
    ambientProps.push({
      object: clone,
      kind: "belt",
      angle,
      radius,
      height,
      orbitSpeed: 0.015 + (i % 4) * 0.006,
      spinAxis: new THREE.Vector3(
        Math.sin(i * 1.3),
        Math.cos(i * 2.1),
        Math.sin(i * 3.7)
      ).normalize(),
      spinSpeed: 0.18 + (i % 5) * 0.08,
    });
  }

  // Place 2 cloned Comm Satellites slowly orbiting the perimeter
  if (commSat) {
    for (let i = 0; i < 2; i++) {
      const sat = commSat.object.clone();
      const angle = i * Math.PI + 0.65;
      const radius = 34;
      const height = i === 0 ? 5.5 : -4.5;
      sat.position.set(
        Math.cos(angle) * radius,
        height,
        Math.sin(angle) * radius
      );
      scene.add(sat);
      ambientProps.push({
        object: sat,
        kind: "satellite",
        angle,
        radius,
        height,
        orbitSpeed: 0.06,
        spinAxis: new THREE.Vector3(0, 1, 0),
        spinSpeed: 0,
      });
    }
  }

  // Place 4 cloned Nav Beacons anchoring the corners of the tracking arena
  if (navBeacon) {
    const corners: [number, number][] = [
      [28, 28],
      [-28, 28],
      [-28, -28],
      [28, -28],
    ];
    corners.forEach(([x, z], idx) => {
      const beacon = navBeacon.object.clone();
      beacon.position.set(x, 0, z);
      scene?.add(beacon);
      ambientProps.push({
        object: beacon,
        kind: "beacon",
        angle: idx * (Math.PI / 2),
        radius: Math.hypot(x, z),
        height: 0,
        orbitSpeed: 0,
        spinAxis: new THREE.Vector3(0, 1, 0),
        spinSpeed: 0.25,
      });
    });
  }

  updateBodyScales();
  isLoadingAssets.value = false;
}

// --- Preset Initial Conditions ---
function getPresetInitialConditions(preset: PresetKey) {
  const G = gConstant.value;

  if (preset === "figure8") {
    // Classic Chenciner–Montgomery periodic Figure-8 choreography
    const m = masses[0]; // Uses equal mass based on current Body 1 slider (preset sets all equal)
    const L = 10;
    const vScale = Math.sqrt((G * m) / L);
    const v3x = 0.93240737 * vScale;
    const v3z = 0.86473146 * vScale;
    return {
      positions: [
        new CANNON.Vec3(-0.97000436 * L, 0, 0.24308753 * L),
        new CANNON.Vec3(0.97000436 * L, 0, -0.24308753 * L),
        new CANNON.Vec3(0, 0, 0),
      ],
      velocities: [
        new CANNON.Vec3(-v3x / 2, 0, -v3z / 2),
        new CANNON.Vec3(-v3x / 2, 0, -v3z / 2),
        new CANNON.Vec3(v3x, 0, v3z),
      ],
    };
  }

  if (preset === "lagrange") {
    // Exact equilateral Lagrange triangle equilibrium: v = sqrt(G*m / (sqrt(3)*R))
    const R = 10.5;
    const avgM = (masses[0] + masses[1] + masses[2]) / 3;
    const v = Math.sqrt((G * avgM) / (Math.sqrt(3) * R));
    const angles = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
    return {
      positions: angles.map(
        (a) => new CANNON.Vec3(R * Math.cos(a), 0, R * Math.sin(a))
      ),
      velocities: angles.map(
        (a) => new CANNON.Vec3(-v * Math.sin(a), 0, v * Math.cos(a))
      ),
    };
  }

  if (preset === "hierarchical") {
    // Sun (Body 1) – Planet (Body 2) – Moon (Body 3) nested inside Hill sphere
    const M1 = masses[0];
    const M2 = masses[1];
    const M3 = masses[2];
    const rPlanet = 18;
    const rMoon = 3.6;
    const vPlanet = Math.sqrt((G * (M1 + M2)) / rPlanet);
    const vMoonRel = Math.sqrt((G * (M2 + M3)) / rMoon);
    return {
      positions: [
        new CANNON.Vec3(0, 0, 0),
        new CANNON.Vec3(rPlanet, 0, 0),
        new CANNON.Vec3(rPlanet + rMoon, 0, 0),
      ],
      velocities: [
        new CANNON.Vec3(0, 0, 0),
        new CANNON.Vec3(0, 0, vPlanet),
        new CANNON.Vec3(0, 0, vPlanet + vMoonRel),
      ],
    };
  }

  // Chaotic Slingshot (asymmetric perturbed 3D encounter)
  const scale = Math.sqrt(G / 5);
  return {
    positions: [
      new CANNON.Vec3(-9, 1.2, -3.5),
      new CANNON.Vec3(8.5, -1.0, 2.0),
      new CANNON.Vec3(0.5, 2.4, 9.5),
    ],
    velocities: [
      new CANNON.Vec3(0.65 * scale, 0.12 * scale, 1.55 * scale),
      new CANNON.Vec3(-0.95 * scale, -0.18 * scale, -1.45 * scale),
      new CANNON.Vec3(0.85 * scale, -0.25 * scale, -1.25 * scale),
    ],
  };
}

function applyPreset(preset: PresetKey) {
  selectedPreset.value = preset;
  if (preset === "figure8") {
    masses[0] = 10;
    masses[1] = 10;
    masses[2] = 10;
    gConstant.value = 5;
    softening.value = 0.25;
  } else if (preset === "lagrange") {
    masses[0] = 10;
    masses[1] = 10;
    masses[2] = 10;
    gConstant.value = 5;
    softening.value = 0.25;
  } else if (preset === "chaotic") {
    masses[0] = 18;
    masses[1] = 12;
    masses[2] = 6;
    gConstant.value = 5;
    softening.value = 0.45;
  } else if (preset === "hierarchical") {
    masses[0] = 80;
    masses[1] = 10;
    masses[2] = 1;
    gConstant.value = 5;
    softening.value = 0.15;
  }
  resetSimulation(false);
}

// --- Physics Setup ---
function initPhysics() {
  if (!world) {
    world = new CANNON.World();
    world.gravity.set(0, 0, 0);
    world.allowSleep = false;
    world.broadphase = new CANNON.NaiveBroadphase();
  } else {
    for (const b of bodies) world.removeBody(b);
  }
  bodies.length = 0;

  const { positions, velocities } = getPresetInitialConditions(
    selectedPreset.value
  );

  // Optionally shift into Center-of-Mass (zero net linear momentum) inertial frame
  if (lockCMFrame.value) {
    const totalM = masses[0] + masses[1] + masses[2];
    const cmPos = new CANNON.Vec3(0, 0, 0);
    const cmVel = new CANNON.Vec3(0, 0, 0);
    for (let i = 0; i < 3; i++) {
      cmPos.x += masses[i]! * positions[i]!.x;
      cmPos.y += masses[i]! * positions[i]!.y;
      cmPos.z += masses[i]! * positions[i]!.z;
      cmVel.x += masses[i]! * velocities[i]!.x;
      cmVel.y += masses[i]! * velocities[i]!.y;
      cmVel.z += masses[i]! * velocities[i]!.z;
    }
    cmPos.scale(1 / totalM, cmPos);
    cmVel.scale(1 / totalM, cmVel);
    for (let i = 0; i < 3; i++) {
      positions[i]!.vsub(cmPos, positions[i]!);
      velocities[i]!.vsub(cmVel, velocities[i]!);
    }
  }

  for (let i = 0; i < 3; i++) {
    const r = radiusFromMass(masses[i]!);
    const body = new CANNON.Body({
      mass: masses[i]!,
      position: positions[i]!,
      velocity: velocities[i]!,
      shape: new CANNON.Sphere(r),
      linearDamping: 0,
      angularDamping: 0,
      collisionResponse: false, // Pure Newtonian softened gravity on close flybys
    });
    world.addBody(body);
    bodies.push(body);
  }

  computeAndApplyGravity(true);
  const { eTotal } = computeSystemEnergies();
  initialTotalEnergy = eTotal;
  updateBodyScales();
}

function computeAndApplyGravity(recordForce: boolean) {
  const G = gConstant.value;
  const eps2 = softening.value * softening.value;

  for (let i = 0; i < 3; i++) {
    bodies[i]!.force.set(0, 0, 0);
    if (recordForce) {
      lastForces[i]!.set(0, 0, 0);
      lastAccels[i]!.set(0, 0, 0);
    }
  }

  for (let i = 0; i < 3; i++) {
    const bi = bodies[i]!;
    for (let j = i + 1; j < 3; j++) {
      const bj = bodies[j]!;
      bj.position.vsub(bi.position, tmpDiff);
      const r2 = tmpDiff.lengthSquared() + eps2;
      const r = Math.sqrt(r2);
      const fMag = (G * bi.mass * bj.mass) / (r2 * r);

      tmpForce.set(tmpDiff.x * fMag, tmpDiff.y * fMag, tmpDiff.z * fMag);
      bi.force.vadd(tmpForce, bi.force);
      bj.force.vsub(tmpForce, bj.force);
    }
  }

  if (recordForce) {
    for (let i = 0; i < 3; i++) {
      const b = bodies[i]!;
      lastForces[i]!.set(b.force.x, b.force.y, b.force.z);
      lastAccels[i]!.set(
        b.force.x / b.mass,
        b.force.y / b.mass,
        b.force.z / b.mass
      );
    }
  }
}

function computeSystemEnergies() {
  const G = gConstant.value;
  const eps2 = softening.value * softening.value;
  let ke = 0;
  let pe = 0;

  for (let i = 0; i < 3; i++) {
    const b = bodies[i]!;
    ke += 0.5 * b.mass * b.velocity.lengthSquared();
  }
  for (let i = 0; i < 3; i++) {
    for (let j = i + 1; j < 3; j++) {
      const bi = bodies[i]!;
      const bj = bodies[j]!;
      bj.position.vsub(bi.position, tmpDiff);
      const softDist = Math.sqrt(tmpDiff.lengthSquared() + eps2);
      pe -= (G * bi.mass * bj.mass) / softDist;
    }
  }
  return { ke, pe, eTotal: ke + pe };
}

function updateBodyScales() {
  for (let i = 0; i < bodies.length && i < bodyVisuals.length; i++) {
    const r = radiusFromMass(masses[i]!);
    const visual = bodyVisuals[i]!;
    const s = r / visual.baseRadius;
    visual.modelHolder.scale.setScalar(s);
    visual.halo.scale.setScalar(r * 1.15);
    visual.ring.scale.setScalar(r * 1.05);
    // Sync collision shape radius for consistency
    const sphere = bodies[i]!.shapes[0];
    if (sphere instanceof CANNON.Sphere) {
      sphere.radius = r;
      sphere.updateBoundingSphereRadius();
    }
  }
}

// --- Simulation Step ---
function stepSimulation() {
  if (!world || bodies.length < 3) return;

  const subDt = (TIME_STEP * simSpeed.value) / SUBSTEPS;

  for (let s = 0; s < SUBSTEPS; s++) {
    const isLast = s === SUBSTEPS - 1;
    computeAndApplyGravity(isLast);
    world.step(subDt);
  }

  simulationTime.value += TIME_STEP * simSpeed.value;
  frameCounter++;

  // Detect extreme escape slingshot
  let escaped = false;
  for (let i = 0; i < 3; i++) {
    if (bodies[i]!.position.length() > ESCAPE_RADIUS) {
      escaped = true;
      break;
    }
  }
  hasEscaped.value = escaped;

  syncVisualsFromPhysics(TIME_STEP * simSpeed.value);
  appendTrails();

  const shouldRecord = frameCounter % LOG_SAMPLE_INTERVAL === 0;
  captureAndLogState(shouldRecord);

  // Throttled live chart updates (~15 Hz)
  if (frameCounter - lastChartFrame >= CHART_UPDATE_INTERVAL) {
    updateChart();
    lastChartFrame = frameCounter;
  }
}

function syncVisualsFromPhysics(dt: number) {
  let totalM = 0;
  let cmX = 0;
  let cmY = 0;
  let cmZ = 0;

  for (let i = 0; i < bodies.length && i < bodyVisuals.length; i++) {
    const b = bodies[i]!;
    const v = bodyVisuals[i]!;
    const r = radiusFromMass(b.mass);

    totalM += b.mass;
    cmX += b.mass * b.position.x;
    cmY += b.mass * b.position.y;
    cmZ += b.mass * b.position.z;

    v.root.position.set(b.position.x, b.position.y, b.position.z);

    // Gentle axial asteroid tumble
    if (dt > 0) {
      v.modelHolder.rotateOnAxis(v.tumbleAxis, v.tumbleSpeed * dt);
    }

    // Velocity arrow
    tmpVelDir.set(b.velocity.x, b.velocity.y, b.velocity.z);
    const vMag = tmpVelDir.length();
    v.velArrow.visible = showVectors.value && vMag > 0.05;
    if (v.velArrow.visible) {
      v.velArrow.setDirection(tmpVelDir.normalize());
      const len = Math.min(7.5, Math.max(r + 0.8, vMag * 1.45));
      v.velArrow.setLength(len, 0.55, 0.32);
    }

    // Net gravitational force arrow
    tmpForceDir.copy(lastForces[i]!);
    const fMag = tmpForceDir.length();
    v.forceArrow.visible = showVectors.value && fMag > 0.05;
    if (v.forceArrow.visible) {
      v.forceArrow.setDirection(tmpForceDir.normalize());
      const len = Math.min(8.5, Math.max(r + 0.8, Math.sqrt(fMag) * 1.05));
      v.forceArrow.setLength(len, 0.55, 0.32);
    }
  }

  if (barycenterGroup && totalM > 0) {
    barycenterGroup.position.set(cmX / totalM, cmY / totalM, cmZ / totalM);
    barycenterGroup.visible = showBarycenter.value;
    if (dt > 0) {
      barycenterGroup.rotation.y += dt * 0.45;
    }
  }
}

function appendTrails() {
  for (let i = 0; i < 3; i++) {
    const b = bodies[i]!;
    const arr = trailPositions[i]!;
    if (trailLengths[i]! < MAX_TRAIL_POINTS) {
      const idx = trailLengths[i]! * 3;
      arr[idx] = b.position.x;
      arr[idx + 1] = b.position.y;
      arr[idx + 2] = b.position.z;
      trailLengths[i] = trailLengths[i]! + 1;
    } else {
      arr.copyWithin(0, 3);
      const last = (MAX_TRAIL_POINTS - 1) * 3;
      arr[last] = b.position.x;
      arr[last + 1] = b.position.y;
      arr[last + 2] = b.position.z;
    }
    const line = trailLines[i]!;
    line.geometry.setDrawRange(0, trailLengths[i]!);
    line.geometry.attributes.position!.needsUpdate = true;
  }

  if (cmTrailLine && cmTrailPositions && barycenterGroup) {
    const p = barycenterGroup.position;
    if (cmTrailLength < MAX_CM_TRAIL_POINTS) {
      const idx = cmTrailLength * 3;
      cmTrailPositions[idx] = p.x;
      cmTrailPositions[idx + 1] = p.y;
      cmTrailPositions[idx + 2] = p.z;
      cmTrailLength++;
    } else {
      cmTrailPositions.copyWithin(0, 3);
      const last = (MAX_CM_TRAIL_POINTS - 1) * 3;
      cmTrailPositions[last] = p.x;
      cmTrailPositions[last + 1] = p.y;
      cmTrailPositions[last + 2] = p.z;
    }
    cmTrailLine.geometry.setDrawRange(0, cmTrailLength);
    cmTrailLine.geometry.attributes.position!.needsUpdate = true;
  }
}

function clearTrails() {
  for (let i = 0; i < 3; i++) {
    trailLengths[i] = 0;
    if (trailLines[i]) {
      trailLines[i]!.geometry.setDrawRange(0, 0);
    }
  }
  cmTrailLength = 0;
  if (cmTrailLine) {
    cmTrailLine.geometry.setDrawRange(0, 0);
  }
}

// --- Data Logging ---
function captureAndLogState(pushToHistory: boolean) {
  if (bodies.length < 3) return;

  const { ke, pe, eTotal } = computeSystemEnergies();
  const energyDriftPct =
    Math.abs(initialTotalEnergy) > 1e-6
      ? ((eTotal - initialTotalEnergy) / Math.abs(initialTotalEnergy)) * 100
      : 0;

  // Center of mass & total linear momentum
  let totalM = 0;
  let cmX = 0;
  let cmY = 0;
  let cmZ = 0;
  let px = 0;
  let py = 0;
  let pz = 0;
  for (let i = 0; i < 3; i++) {
    const b = bodies[i]!;
    totalM += b.mass;
    cmX += b.mass * b.position.x;
    cmY += b.mass * b.position.y;
    cmZ += b.mass * b.position.z;
    px += b.mass * b.velocity.x;
    py += b.mass * b.velocity.y;
    pz += b.mass * b.velocity.z;
  }
  cmX /= totalM;
  cmY /= totalM;
  cmZ /= totalM;
  const cmVx = px / totalM;
  const cmVy = py / totalM;
  const cmVz = pz / totalM;
  const linMom = Math.hypot(px, py, pz);

  // Total angular momentum about barycenter
  let lx = 0;
  let ly = 0;
  let lz = 0;
  for (let i = 0; i < 3; i++) {
    const b = bodies[i]!;
    const rx = b.position.x - cmX;
    const ry = b.position.y - cmY;
    const rz = b.position.z - cmZ;
    const vx = b.velocity.x - cmVx;
    const vy = b.velocity.y - cmVy;
    const vz = b.velocity.z - cmVz;
    lx += b.mass * (ry * vz - rz * vy);
    ly += b.mass * (rz * vx - rx * vz);
    lz += b.mass * (rx * vy - ry * vx);
  }
  const angMom = Math.hypot(lx, ly, lz);

  const r12 = bodies[0]!.position.distanceTo(bodies[1]!.position);
  const r13 = bodies[0]!.position.distanceTo(bodies[2]!.position);
  const r23 = bodies[1]!.position.distanceTo(bodies[2]!.position);

  const bodySnapshots = bodies.map((b, i): BodyStateSnapshot => {
    const f = lastForces[i]!;
    const a = lastAccels[i]!;
    const speed = b.velocity.length();
    const force = f.length();
    const accel = a.length();
    const distCM = Math.hypot(
      b.position.x - cmX,
      b.position.y - cmY,
      b.position.z - cmZ
    );
    return {
      x: b.position.x,
      y: b.position.y,
      z: b.position.z,
      vx: b.velocity.x,
      vy: b.velocity.y,
      vz: b.velocity.z,
      speed,
      ax: a.x,
      ay: a.y,
      az: a.z,
      accel,
      fx: f.x,
      fy: f.y,
      fz: f.z,
      force,
      distCM,
    };
  }) as [BodyStateSnapshot, BodyStateSnapshot, BodyStateSnapshot];

  const entry: LogEntry = {
    t: simulationTime.value,
    ke,
    pe,
    eTotal,
    energyDriftPct,
    linMom,
    angMom,
    cmX,
    cmY,
    cmZ,
    r12,
    r13,
    r23,
    bodies: bodySnapshots,
  };

  if (pushToHistory) {
    logFrame(entry);
  }

  // Update reactive Live Data table
  liveData.t = entry.t.toFixed(2);
  liveData.ke = ke.toFixed(2);
  liveData.pe = pe.toFixed(2);
  liveData.eTotal = eTotal.toFixed(2);
  liveData.energyDriftPct =
    (energyDriftPct >= 0 ? "+" : "") + energyDriftPct.toFixed(3);
  liveData.linMom = linMom.toFixed(3);
  liveData.angMom = angMom.toFixed(2);
  liveData.cmPos = `${cmX.toFixed(1)}, ${cmY.toFixed(1)}, ${cmZ.toFixed(1)}`;
  liveData.r12 = r12.toFixed(2);
  liveData.r13 = r13.toFixed(2);
  liveData.r23 = r23.toFixed(2);

  for (let i = 0; i < 3; i++) {
    const s = bodySnapshots[i]!;
    const ui = liveData.bodies[i]!;
    ui.speed = s.speed.toFixed(2);
    ui.force = s.force.toFixed(2);
    ui.accel = s.accel.toFixed(2);
    ui.pos = `${s.x.toFixed(1)}, ${s.y.toFixed(1)}, ${s.z.toFixed(1)}`;
  }
}

function logFrame(state: LogEntry) {
  logs.push(state);
  logCount.value = logs.length;
}

function clearLogs() {
  logs.length = 0;
  logCount.value = 0;
}

// --- Ambient Deep-Space Animation ---
function animateAmbientProps(dt: number, elapsedSec: number) {
  const cm = barycenterGroup?.position;
  for (const p of ambientProps) {
    if (p.kind === "belt") {
      p.angle += p.orbitSpeed * dt;
      p.object.position.set(
        Math.cos(p.angle) * p.radius,
        p.height,
        Math.sin(p.angle) * p.radius
      );
      p.object.rotateOnAxis(p.spinAxis, p.spinSpeed * dt);
    } else if (p.kind === "satellite") {
      p.angle += p.orbitSpeed * dt;
      p.object.position.set(
        Math.cos(p.angle) * p.radius,
        p.height + Math.sin(elapsedSec * 0.5 + p.angle) * 0.4,
        Math.sin(p.angle) * p.radius
      );
      if (cm) p.object.lookAt(cm);
    } else if (p.kind === "beacon") {
      p.object.position.y = Math.sin(elapsedSec * 1.1 + p.angle) * 0.35;
      p.object.rotation.y += p.spinSpeed * dt;
    }
  }
}

// --- Render Loop ---
let prevRafMs = 0;
function animate(nowMs: number) {
  animationFrameId = requestAnimationFrame(animate);
  const dt = prevRafMs > 0 ? Math.min(0.05, (nowMs - prevRafMs) / 1000) : 1 / 60;
  prevRafMs = nowMs;

  if (isRunning.value) {
    stepSimulation();
  }
  animateAmbientProps(dt, nowMs / 1000);
  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// --- Control Handlers ---
function restartSimulation() {
  resetSimulation(true);
}

function resetSimulation(autoStart = false) {
  isRunning.value = false;
  hasStarted.value = autoStart;
  hasEscaped.value = false;
  simulationTime.value = 0;
  frameCounter = 0;
  lastChartFrame = 0;

  clearLogs();
  clearTrails();
  initPhysics();
  syncVisualsFromPhysics(0);
  captureAndLogState(true);
  updateChart();

  if (autoStart) {
    isRunning.value = true;
  }
}

function togglePause() {
  if (!hasStarted.value && !isRunning.value) {
    hasStarted.value = true;
    isRunning.value = true;
    return;
  }
  isRunning.value = !isRunning.value;
  if (!isRunning.value) {
    updateChart();
  }
}

function toggleVectors() {
  showVectors.value = !showVectors.value;
  syncVisualsFromPhysics(0);
}

function toggleTrails() {
  showTrails.value = !showTrails.value;
  for (const line of trailLines) {
    line.visible = showTrails.value;
  }
  if (cmTrailLine) {
    cmTrailLine.visible = showTrails.value && showBarycenter.value;
  }
}

function toggleBarycenter() {
  showBarycenter.value = !showBarycenter.value;
  if (barycenterGroup) {
    barycenterGroup.visible = showBarycenter.value;
  }
  if (cmTrailLine) {
    cmTrailLine.visible = showBarycenter.value && showTrails.value;
  }
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const maxDist = controls.maxDistance || 240;
  const finalZ = Math.min(maxDist * 0.9, 44 * aspectScale);
  const finalY = Math.min(maxDist * 0.6, 29 * aspectScale);
  camera.position.set(0, finalY, finalZ);
  controls.target.set(0, 0, 0);
  controls.update();
}

// --- Chart.js Setup & Live Real-Time Updates ---
function getChartConfig(variable: ChartVarKey) {
  if (variable === "energy") {
    return {
      yLabel: ui.value.chartEnergyY,
      datasets: [
        { label: ui.value.chartKELabel, color: "#10b981", extract: (e: LogEntry) => e.ke },
        { label: ui.value.chartPELabel, color: "#f43f5e", extract: (e: LogEntry) => e.pe },
        { label: ui.value.chartTotalELabel, color: "#f59e0b", extract: (e: LogEntry) => e.eTotal },
      ],
    };
  }
  if (variable === "speeds") {
    return {
      yLabel: ui.value.chartSpeedY,
      datasets: BODY_LABELS.map((name, i) => ({
        label: `${name} |v| (m/s)`,
        color: BODY_CSS[i]!,
        extract: (e: LogEntry) => e.bodies[i]!.speed,
      })),
    };
  }
  if (variable === "separations") {
    return {
      yLabel: ui.value.chartSepY,
      datasets: [
        { label: "r₁₂ Alpha–Beta (m)", color: "#a855f7", extract: (e: LogEntry) => e.r12 },
        { label: "r₁₃ Alpha–Gamma (m)", color: "#f43f5e", extract: (e: LogEntry) => e.r13 },
        { label: "r₂₃ Beta–Gamma (m)", color: "#0ea5e9", extract: (e: LogEntry) => e.r23 },
      ],
    };
  }
  if (variable === "baryDistance") {
    return {
      yLabel: ui.value.chartBaryDistY,
      datasets: BODY_LABELS.map((name, i) => ({
        label: `${name} |r − r_cm| (m)`,
        color: BODY_CSS[i]!,
        extract: (e: LogEntry) => e.bodies[i]!.distCM,
      })),
    };
  }
  return {
    yLabel: ui.value.chartForceY,
    datasets: BODY_LABELS.map((name, i) => ({
      label: `${name} |F| (N)`,
      color: BODY_CSS[i]!,
      extract: (e: LogEntry) => e.bodies[i]!.force,
    })),
  };
}

function initChart() {
  if (!chartCanvas.value) return;
  const cfg = getChartConfig(chartVariable.value);
  chartInstance = new Chart(chartCanvas.value, {
    type: "line",
    data: {
      labels: [],
      datasets: cfg.datasets.map((ds) => ({
        label: ds.label,
        data: [],
        borderColor: ds.color,
        backgroundColor: ds.color + "22",
        borderWidth: 1.75,
        pointRadius: 0,
        tension: 0.15,
      })),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 10, font: { size: 10 } },
        },
      },
      scales: {
        x: {
          title: { display: true, text: ui.value.chartTimeX, font: { size: 10 } },
          ticks: { maxTicksLimit: 6, font: { size: 9 } },
        },
        y: {
          title: { display: true, text: cfg.yLabel, font: { size: 10 } },
          ticks: { font: { size: 9 } },
        },
      },
    },
  });
}

function updateChart() {
  if (!chartInstance) return;
  const cfg = getChartConfig(chartVariable.value);
  const step = Math.max(1, Math.floor(logs.length / MAX_CHART_SAMPLES));
  const sampled: LogEntry[] = [];
  for (let i = 0; i < logs.length; i += step) {
    sampled.push(logs[i]!);
  }
  if (logs.length > 0 && sampled[sampled.length - 1] !== logs[logs.length - 1]) {
    sampled.push(logs[logs.length - 1]!);
  }

  chartInstance.data.labels = sampled.map((e) => e.t.toFixed(1));
  chartInstance.data.datasets = cfg.datasets.map((ds) => ({
    label: ds.label,
    data: sampled.map((e) => Number(ds.extract(e).toFixed(4))),
    borderColor: ds.color,
    backgroundColor: ds.color + "22",
    borderWidth: 1.75,
    pointRadius: 0,
    tension: 0.15,
  }));

  const xScale = chartInstance.options.scales?.x;
  if (xScale && "title" in xScale && xScale.title) {
    xScale.title.text = ui.value.chartTimeX;
  }
  const yScale = chartInstance.options.scales?.y;
  if (yScale && "title" in yScale && yScale.title) {
    yScale.title.text = cfg.yLabel;
  }

  chartInstance.update("none");
}

// --- CSV Exports ---
function downloadCSV(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function exportChartCSV() {
  if (logs.length === 0) return;
  const cfg = getChartConfig(chartVariable.value);
  const header = ["time_s", ...cfg.datasets.map((d) => `"${d.label}"`)].join(",");
  const rows = logs.map((entry) =>
    [
      entry.t.toFixed(4),
      ...cfg.datasets.map((d) => d.extract(entry).toFixed(6)),
    ].join(",")
  );
  downloadCSV(
    [header, ...rows].join("\n"),
    `three-body-chart-${chartVariable.value}.csv`
  );
}

function exportLogsToCSV() {
  if (logs.length === 0) return;
  const header = [
    "time_s",
    "kinetic_energy_J",
    "potential_energy_J",
    "total_energy_J",
    "energy_drift_pct",
    "linear_momentum_kgms",
    "angular_momentum_kgm2s",
    "cm_x_m",
    "cm_y_m",
    "cm_z_m",
    "r12_m",
    "r13_m",
    "r23_m",
    ...BODY_LABELS.flatMap((name) => {
      const p = name.toLowerCase();
      return [
        `${p}_x`,
        `${p}_y`,
        `${p}_z`,
        `${p}_vx`,
        `${p}_vy`,
        `${p}_vz`,
        `${p}_speed`,
        `${p}_ax`,
        `${p}_ay`,
        `${p}_az`,
        `${p}_accel`,
        `${p}_fx`,
        `${p}_fy`,
        `${p}_fz`,
        `${p}_force`,
        `${p}_dist_cm`,
      ];
    }),
  ].join(",");

  const rows = logs.map((e) =>
    [
      e.t.toFixed(4),
      e.ke.toFixed(6),
      e.pe.toFixed(6),
      e.eTotal.toFixed(6),
      e.energyDriftPct.toFixed(6),
      e.linMom.toFixed(6),
      e.angMom.toFixed(6),
      e.cmX.toFixed(6),
      e.cmY.toFixed(6),
      e.cmZ.toFixed(6),
      e.r12.toFixed(6),
      e.r13.toFixed(6),
      e.r23.toFixed(6),
      ...e.bodies.flatMap((b) => [
        b.x.toFixed(6),
        b.y.toFixed(6),
        b.z.toFixed(6),
        b.vx.toFixed(6),
        b.vy.toFixed(6),
        b.vz.toFixed(6),
        b.speed.toFixed(6),
        b.ax.toFixed(6),
        b.ay.toFixed(6),
        b.az.toFixed(6),
        b.accel.toFixed(6),
        b.fx.toFixed(6),
        b.fy.toFixed(6),
        b.fz.toFixed(6),
        b.force.toFixed(6),
        b.distCM.toFixed(6),
      ]),
    ].join(",")
  );

  downloadCSV([header, ...rows].join("\n"), "three-body-simulation-data.csv");
}

// --- Sidebar Resizing (Strict Bounds) ---
function clampSidebarWidth(raw: number): number {
  const maxDynamic = Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH - 8);
  const maxAllowed = Math.min(MAX_SIDEBAR_WIDTH, maxDynamic);
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(maxAllowed, raw));
}

function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing.value = true;
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
}

function stopResize() {
  if (!isResizing.value) return;
  isResizing.value = false;
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
}

function resizeSidebar(e: MouseEvent) {
  if (!isResizing.value) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleResize();
}

function handleResize() {
  if (!import.meta.client) return;
  if (window.innerWidth >= DESKTOP_BREAKPOINT) {
    sidebarWidth.value = clampSidebarWidth(sidebarWidth.value);
  }
  if (!canvasContainer.value || !renderer || !camera) return;
  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  if (
    chartInstance &&
    (window.innerWidth >= DESKTOP_BREAKPOINT || activeMobileTab.value === "chart")
  ) {
    chartInstance.resize();
  }
}

// --- Reactive Parameter Watchers ---
watch(
  masses,
  (newMasses) => {
    if (!world || bodies.length < 3) return;
    for (let i = 0; i < 3; i++) {
      bodies[i]!.mass = newMasses[i]!;
      bodies[i]!.updateMassProperties();
    }
    updateBodyScales();
    // Re-baseline energy so live drift reflects subsequent numerical integration
    computeAndApplyGravity(true);
    initialTotalEnergy = computeSystemEnergies().eTotal;
    captureAndLogState(false);
    syncVisualsFromPhysics(0);
  },
  { deep: true }
);

watch([gConstant, softening], () => {
  if (!world || bodies.length < 3) return;
  computeAndApplyGravity(true);
  initialTotalEnergy = computeSystemEnergies().eTotal;
  captureAndLogState(false);
  syncVisualsFromPhysics(0);
});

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

watch(chartVariable, () => {
  updateChart();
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
  background: color-mix(in oklab, var(--color-base-content) 25%, transparent);
  border-radius: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: color-mix(in oklab, var(--color-base-content) 45%, transparent);
}
</style>
