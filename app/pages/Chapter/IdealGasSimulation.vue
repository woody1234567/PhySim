<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- Left (Desktop) / Top (Mobile): 3D Simulation Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#121a2b]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
      ></canvas>

      <!-- Asset Loading Overlay -->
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

      <!-- Unified Top Overlay Bar: HUD + Quick Actions -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact Simulation HUD -->
        <div
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[235px]"
        >
          <div
            class="font-bold text-sky-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon name="lucide:wind" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.statusLabel }}</span>
            <span :class="statusColorClass" class="font-semibold">{{
              simulationStatus
            }}</span>
          </div>
          <div class="hidden sm:flex justify-between gap-4">
            <span class="text-slate-300">{{ ui.modeLabel }}</span>
            <span class="text-amber-200 font-sans font-medium text-xs">{{
              processModeLabel
            }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.timeLabel }}</span>
            <span>{{ liveData.time }} s</span>
          </div>
          <div class="pt-1 mt-1 border-t border-white/15 text-[10px] sm:text-[11px] space-y-0.5">
            <div class="flex justify-between gap-2 sm:gap-4 text-emerald-300">
              <span>P<sub>meas</sub>:</span>
              <span>{{ liveData.pressureMeasured }} Pa</span>
            </div>
            <div class="hidden sm:flex justify-between gap-4 text-sky-200">
              <span>P<sub>ideal</sub>:</span>
              <span>{{ liveData.pressureIdeal }} Pa</span>
            </div>
            <div class="flex justify-between gap-2 sm:gap-4 text-orange-300">
              <span>{{ ui.tempLabel }}</span>
              <span>{{ liveData.temperature }} K</span>
            </div>
            <div class="hidden sm:flex justify-between gap-4 text-slate-200">
              <span>v<sub>rms</sub>:</span>
              <span>{{ liveData.vRms }} m/s</span>
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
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
              showWallGlow
                ? 'btn-secondary border-secondary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleImpactsTitle"
            @click="showWallGlow = !showWallGlow"
          >
            <Icon name="lucide:sparkles" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.impacts }}</span>
          </button>
          <button
            class="btn btn-circle btn-xs sm:btn-sm md:btn-md bg-slate-900/80 text-sky-300 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.helpBtnTitle"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:help-circle" class="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
      </div>

      <!-- Unified Bottom Overlay Bar: Fallback Banner + Speed Legend -->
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

        <!-- Speed Color Scale Legend -->
        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/78 text-slate-100 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] font-mono shadow border border-white/10"
        >
          <div class="flex items-center justify-between gap-3 sm:gap-4 mb-1 text-slate-300">
            <span>{{ ui.molecularSpeed }}</span>
            <span>v / v<sub>rms</sub></span>
          </div>
          <div
            class="h-1.5 sm:h-2 w-32 sm:w-40 rounded-full"
            style="
              background: linear-gradient(
                90deg,
                #38bdf8 0%,
                #22d3ee 25%,
                #4ade80 50%,
                #fbbf24 75%,
                #ef4444 100%
              );
            "
          ></div>
          <div class="flex justify-between text-[9px] sm:text-[10px] text-slate-400 mt-0.5">
            <span>0.2×</span>
            <span>1.0×</span>
            <span>2.0×+</span>
          </div>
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
                  1. 理想氣體狀態方程式
                </h4>
                <p>
                  由 <MathLatex formula="N" /> 個彼此不交互作用的點粒子組成的巨觀氣體，置於體積為
                  <MathLatex formula="V = L^3" />、絕對溫度為
                  <MathLatex formula="T" /> 的容器中時，遵守：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="P \cdot V = n R T = N k T"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  為了讓畫面數值便於閱讀，本模擬採用縮放後的波茲曼常數
                  <MathLatex formula="k = 1.0" />（無因次實驗室單位）。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. 由器壁碰撞計算微觀壓力
                </h4>
                <p>
                  本模擬並非單純由動能推算壓力，而是透過加總每次彈性撞擊器壁所傳遞的動量衝量
                  <MathLatex formula="\Delta p = 2 m |v_{\perp}|" />，除以總表面積
                  <MathLatex formula="A = 6 L^2" />，測量出<strong>真實器壁壓力</strong>：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="P_{\text{meas}} = \frac{1}{A \, \Delta t} \sum_{\text{hits}} 2 m |v_{\perp}|"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  觀察即時讀數與類比壓力計如何圍繞
                  <MathLatex formula="P_{\text{ideal}} = N k T / V" /> 波動 —
                  增加 <MathLatex formula="N" /> 會使相對漲落依
                  <MathLatex formula="1/\sqrt{N}" /> 減小。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. 馬克士威–波茲曼速率分佈
                </h4>
                <p>
                  氣體粒子並<em>非</em>具有單一速率。在熱平衡狀態下，粒子速率遵守 3D 馬克士威–波茲曼分佈，其方均根速率為
                  <MathLatex formula="v_{\text{rms}} = \sqrt{3kT/m}" />：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="f(v) = 4\pi \left(\frac{m}{2\pi k T}\right)^{3/2} v^2 \exp\!\left(-\frac{m v^2}{2 k T}\right)"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  試著切換至<strong>分析圖表 → 速率分佈</strong>，並開關粒子間碰撞，觀察即時直方圖如何貼合理論曲線。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  4. 熱力學過程
                </h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>等溫過程（波以耳定律）：</strong>恆溫器固定
                    <MathLatex formula="T" /> 同時改變
                    <MathLatex formula="V" />，符合
                    <MathLatex formula="P V = \text{const}" />。
                  </li>
                  <li>
                    <strong>等容過程（蓋-呂薩克定律）：</strong>體積
                    <MathLatex formula="V" /> 鎖定同時改變
                    <MathLatex formula="T" />，符合
                    <MathLatex formula="P / T = \text{const}" />。
                  </li>
                  <li>
                    <strong>絕熱過程（絕熱，Q = 0）：</strong>關閉恆溫器。壓縮容器會對氣體作功，使溫度依
                    <MathLatex formula="T V^{\gamma - 1} = \text{const}" /> 與
                    <MathLatex formula="P V^{\gamma} = \text{const}" /> 上升（單原子氣體
                    <MathLatex formula="\gamma = 5/3" />）。
                  </li>
                </ul>
              </section>
            </template>
            <template v-else>
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. Ideal Gas Equation of State
                </h4>
                <p>
                  A macroscopic gas of <MathLatex formula="N" /> non-interacting
                  point-like particles in a container of volume
                  <MathLatex formula="V = L^3" /> at absolute temperature
                  <MathLatex formula="T" /> obeys:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="P \cdot V = n R T = N k T"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  To keep numbers readable on screen, this simulation uses a scaled
                  Boltzmann constant <MathLatex formula="k = 1.0" /> in reduced
                  laboratory units.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. Microscopic Pressure from Wall Collisions
                </h4>
                <p>
                  Rather than computing pressure solely from kinetic energy, this
                  simulation measures <strong>real wall pressure</strong> by
                  summing the momentum impulse
                  <MathLatex formula="\Delta p = 2 m |v_{\perp}|" /> transferred
                  during every elastic wall impact over total surface area
                  <MathLatex formula="A = 6 L^2" />:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="P_{\text{meas}} = \frac{1}{A \, \Delta t} \sum_{\text{hits}} 2 m |v_{\perp}|"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  Watch the live readout and analog pedestal gauge fluctuate
                  around <MathLatex formula="P_{\text{ideal}} = N k T / V" /> —
                  larger <MathLatex formula="N" /> reduces relative fluctuations
                  as <MathLatex formula="1/\sqrt{N}" />.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. Maxwell–Boltzmann Speed Distribution
                </h4>
                <p>
                  Gas particles do <em>not</em> share a single speed. In thermal
                  equilibrium, speeds follow the 3D Maxwell–Boltzmann distribution
                  with RMS speed
                  <MathLatex formula="v_{\text{rms}} = \sqrt{3kT/m}" />:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="f(v) = 4\pi \left(\frac{m}{2\pi k T}\right)^{3/2} v^2 \exp\!\left(-\frac{m v^2}{2 k T}\right)"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  Try switching to <strong>Analysis Charts → Speed Distribution</strong>
                  and toggling particle-particle collisions to watch the live
                  histogram match the theoretical curve.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  4. Thermodynamic Processes
                </h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>Isothermal (Boyle's Law):</strong> Thermostat holds
                    <MathLatex formula="T" /> constant while you vary
                    <MathLatex formula="V" />, yielding
                    <MathLatex formula="P V = \text{const}" />.
                  </li>
                  <li>
                    <strong>Isochoric (Gay-Lussac's Law):</strong> Volume
                    <MathLatex formula="V" /> is locked while you vary
                    <MathLatex formula="T" />, yielding
                    <MathLatex formula="P / T = \text{const}" />.
                  </li>
                  <li>
                    <strong>Adiabatic (Insulated, Q = 0):</strong> Thermostat is
                    turned off. Compressing the container does work on the gas,
                    raising temperature according to
                    <MathLatex formula="T V^{\gamma - 1} = \text{const}" /> and
                    <MathLatex formula="P V^{\gamma} = \text{const}" /> with
                    <MathLatex formula="\gamma = 5/3" /> for a monatomic gas.
                  </li>
                </ul>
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
              <ul class="list-disc ml-5 text-xs space-y-0.5 opacity-80">
                <li>
                  <a
                    href="https://polyfork.dev/asset/lab-floor-tile-ad0da8"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Lab Floor Tile</a
                  >
                  by Polyfork (118 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/lab-bench-740e7b"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Lab Bench</a
                  >
                  by Polyfork (594 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/oscilloscope-bench-station-495b09"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Oscilloscope Bench Station</a
                  >
                  by Polyfork (740 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/gauge-and-valve-panel-f2164c"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Gauge and valve panel</a
                  >
                  by Polyfork (750 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/medical-gas-cylinder-a2d6a7"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Medical Gas Cylinder</a
                  >
                  by Polyfork (522 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/lab-stool-022713"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Lab Stool</a
                  >
                  by Polyfork (642 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/teaching-board-7ba611"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Teaching Board</a
                  >
                  by Polyfork (382 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/globe-lamp-346cb6"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Globe Lamp</a
                  >
                  by Polyfork (486 tris)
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
              <!-- Thermodynamic Process Mode -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-medium">
                    {{ ui.processMode }}
                  </span>
                </label>
                <select
                  v-model="processMode"
                  class="select select-bordered select-sm lg:select-xs w-full"
                  @change="onProcessModeChange"
                >
                  <option value="isothermal">{{ ui.optIsothermal }}</option>
                  <option value="isochoric">{{ ui.optIsochoric }}</option>
                  <option value="adiabatic">{{ ui.optAdiabatic }}</option>
                </select>
              </div>

              <!-- Action Buttons -->
              <div class="flex gap-2">
                <button
                  class="btn btn-primary btn-sm flex-1"
                  @click="resetSimulation"
                >
                  <Icon name="lucide:rotate-ccw" class="h-4 w-4" />
                  {{ hasStarted ? ui.restart : ui.start }}
                </button>
                <button
                  class="btn btn-sm flex-1"
                  :class="isPaused ? 'btn-success' : 'btn-warning'"
                  @click="togglePause"
                >
                  <Icon
                    :name="isPaused ? 'lucide:play' : 'lucide:pause'"
                    class="h-4 w-4"
                  />
                  {{ isPaused ? ui.resume : ui.pause }}
                </button>
              </div>

              <div
                class="divider my-0 text-[11px] uppercase tracking-wider opacity-60"
              >
                {{ ui.gasStateParams }}
              </div>

              <!-- Gas Species Quick Presets -->
              <div class="flex gap-1">
                <button
                  v-for="sp in GAS_SPECIES"
                  :key="sp.key"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 flex-1"
                  :class="
                    Math.abs(particleMass - sp.mass) < 0.05
                      ? 'btn-primary'
                      : 'btn-outline border-base-300'
                  "
                  @click="selectGasSpecies(sp.mass)"
                >
                  {{ sp.label }}
                </button>
              </div>

              <!-- Target Temperature (T) -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-medium">
                    {{ ui.temperatureLabel }}
                    <span
                      v-if="processMode === 'adiabatic'"
                      class="badge badge-xs badge-warning ml-1"
                    >
                      {{ ui.insulatedBadge }}
                    </span>
                  </span>
                  <span class="label-text-alt font-mono font-semibold text-error">
                    {{
                      processMode === "adiabatic"
                        ? measuredTempDisplay.toFixed(1)
                        : targetTemperature.toFixed(0)
                    }}
                    K
                  </span>
                </label>
                <input
                  v-model.number="targetTemperature"
                  type="range"
                  min="50"
                  max="1000"
                  step="10"
                  class="range range-error range-sm lg:range-xs"
                  :disabled="processMode === 'adiabatic'"
                  @input="onTemperatureInput"
                />
              </div>

              <!-- Container Side Length (L -> V = L³) -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-medium">
                    {{ ui.chamberSizeLabel }}
                    <span
                      v-if="processMode === 'isochoric'"
                      class="badge badge-xs badge-info ml-1"
                    >
                      {{ ui.lockedBadge }}
                    </span>
                  </span>
                  <span class="label-text-alt font-mono font-semibold text-info">
                    {{ boxSize.toFixed(1) }} m
                  </span>
                </label>
                <input
                  v-model.number="boxSize"
                  type="range"
                  min="6"
                  max="18"
                  step="0.5"
                  class="range range-info range-sm lg:range-xs"
                  :disabled="processMode === 'isochoric'"
                  @input="onVolumeInput"
                />
                <div class="text-[11px] text-right text-base-content/60 font-mono">
                  V = {{ currentVolume.toFixed(0) }} m³
                </div>
              </div>

              <!-- Particle Count (N) -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-medium">
                    {{ ui.particlesLabel }}
                  </span>
                  <span
                    class="label-text-alt font-mono font-semibold text-success"
                  >
                    {{ particleCount }}
                  </span>
                </label>
                <input
                  v-model.number="particleCount"
                  type="range"
                  min="20"
                  max="300"
                  step="10"
                  class="range range-success range-sm lg:range-xs"
                  @change="resetSimulation"
                />
              </div>

              <!-- Particle Mass (m) -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-medium">
                    {{ ui.particleMassLabel }}
                  </span>
                  <span class="label-text-alt font-mono font-semibold">
                    {{ particleMass.toFixed(1) }} u
                  </span>
                </label>
                <input
                  v-model.number="particleMass"
                  type="range"
                  min="0.5"
                  max="10"
                  step="0.5"
                  class="range range-secondary range-sm lg:range-xs"
                  @input="onMassChange"
                />
              </div>

              <div
                class="divider my-0 text-[11px] uppercase tracking-wider opacity-60"
              >
                {{ ui.simOptions }}
              </div>

              <!-- Particle-Particle Collisions Toggle -->
              <label class="label cursor-pointer py-1 justify-between">
                <span class="label-text text-xs font-medium">
                  {{ ui.elasticCollisions }}
                </span>
                <input
                  v-model="enableParticleCollisions"
                  type="checkbox"
                  class="toggle toggle-xs toggle-primary"
                  @change="onCollisionModeToggle"
                />
              </label>

              <!-- Time Scale -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-medium">
                    {{ ui.timeScale }}
                  </span>
                  <span class="label-text-alt font-mono font-semibold">
                    {{ timeScale.toFixed(2) }}×
                  </span>
                </label>
                <input
                  v-model.number="timeScale"
                  type="range"
                  min="0.25"
                  max="2.5"
                  step="0.25"
                  class="range range-accent range-sm lg:range-xs"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- PANEL 2: Analysis Charts (Live Real-Time) -->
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
                  <span class="label-text text-xs font-medium">
                    {{ ui.plotVariable }}
                  </span>
                </label>
                <select
                  v-model="selectedChartType"
                  class="select select-bordered select-sm lg:select-xs w-full"
                  @change="updateChart(true)"
                >
                  <option value="speedDist">
                    {{ ui.chartOptSpeedDist }}
                  </option>
                  <option value="timeSeries">
                    {{ ui.chartOptTimeSeries }}
                  </option>
                  <option value="PV">
                    {{ ui.chartOptPV }}
                  </option>
                  <option value="PT">
                    {{ ui.chartOptPT }}
                  </option>
                </select>
              </div>

              <div
                class="h-60 sm:h-64 lg:h-52 w-full rounded-lg border border-base-300 bg-base-200/50 p-2"
              >
                <canvas ref="chartCanvasRef"></canvas>
              </div>

              <p class="text-[11px] text-base-content/65 leading-snug">
                {{ chartHintText }}
              </p>

              <div class="flex gap-2">
                <button
                  class="btn btn-outline btn-sm lg:btn-xs flex-1"
                  @click="exportChartData"
                >
                  <Icon name="lucide:download" class="h-3.5 w-3.5" />
                  {{ ui.exportChartCsv }}
                </button>
                <button
                  class="btn btn-ghost btn-sm lg:btn-xs"
                  :title="ui.clearLogsTitle"
                  @click="clearLogsAndChart"
                >
                  <Icon name="lucide:trash-2" class="h-3.5 w-3.5" />
                  {{ ui.clear }}
                </button>
              </div>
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
            <div class="overflow-x-auto pt-1">
              <table class="table table-xs w-full">
                <tbody>
                  <tr>
                    <td class="text-base-content/75">{{ ui.rowElapsedTime }}</td>
                    <td class="font-mono text-right">{{ liveData.time }} s</td>
                  </tr>
                  <tr>
                    <td class="text-base-content/75">{{ ui.rowMeasuredPressure }} (P<sub>meas</sub>)</td>
                    <td class="font-mono font-bold text-right text-success">
                      {{ liveData.pressureMeasured }} Pa
                    </td>
                  </tr>
                  <tr>
                    <td class="text-base-content/75">{{ ui.rowIdealPressure }} (NkT/V)</td>
                    <td class="font-mono text-right text-info">
                      {{ liveData.pressureIdeal }} Pa
                    </td>
                  </tr>
                  <tr>
                    <td class="text-base-content/75">{{ ui.rowTemperature }} (T)</td>
                    <td class="font-mono text-right text-error">
                      {{ liveData.temperature }} K
                    </td>
                  </tr>
                  <tr>
                    <td class="text-base-content/75">{{ ui.rowVolume }} (V = L³)</td>
                    <td class="font-mono text-right">
                      {{ liveData.volume }} m³
                    </td>
                  </tr>
                  <tr>
                    <td class="text-base-content/75">{{ ui.rowRmsSpeed }} (v<sub>rms</sub>)</td>
                    <td class="font-mono text-right">
                      {{ liveData.vRms }} m/s
                    </td>
                  </tr>
                  <tr>
                    <td class="text-base-content/75">{{ ui.rowKineticEnergy }} (K)</td>
                    <td class="font-mono text-right">
                      {{ liveData.kineticEnergy }} J
                    </td>
                  </tr>
                  <tr>
                    <td class="text-base-content/75">{{ ui.rowWallImpacts }}</td>
                    <td class="font-mono text-right">
                      {{ liveData.collisionRate }} Hz
                    </td>
                  </tr>
                  <tr>
                    <td class="text-base-content/75">{{ ui.rowIdealRatio }} (P<sub>meas</sub>V / NkT)</td>
                    <td
                      class="font-mono font-bold text-right"
                      :class="ratioColorClass"
                    >
                      {{ liveData.pvOverNkT }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <button
              class="btn btn-outline btn-sm lg:btn-xs w-full mt-3"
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
  reactive,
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

// --- Types & Physics Constants ---
type MobilePanelTab = "control" | "chart" | "data";
type ProcessMode = "isothermal" | "isochoric" | "adiabatic";
type ChartType = "speedDist" | "timeSeries" | "PV" | "PT";

interface LogEntry {
  time: number;
  processMode: ProcessMode;
  particleCount: number;
  particleMass: number;
  boxSize: number;
  volume: number;
  temperature: number;
  targetTemperature: number;
  pressureMeasured: number;
  pressureIdeal: number;
  pressureKinetic: number;
  kineticEnergy: number;
  vRms: number;
  vAvg: number;
  collisionRate: number;
  pvOverNkT: number;
}

interface CollisionWindowSample {
  dt: number;
  impulse: number;
  hits: number;
}

const GAS_SPECIES = [
  { key: "He", label: "He (1u)", mass: 1.0 },
  { key: "Ne", label: "Ne (3u)", mass: 3.0 },
  { key: "Ar", label: "Ar (6u)", mass: 6.0 },
] as const;

// Reduced simulation constants for readable lab values
const SIM_K = 1.0;
const GAMMA = 5 / 3; // Monatomic ideal gas heat capacity ratio Cp/Cv
const FIXED_DT = 1 / 60;
const SUBSTEPS = 4;
const PRESSURE_WINDOW_SEC = 0.6;
const MAX_LOGS = 1500;
const MAX_VECTOR_ARROWS = 24;
const PEDESTAL_HEIGHT = 1.1;
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const DEFAULT_CAMERA_POS = new THREE.Vector3(24, 19, 28);
const DEFAULT_CAMERA_TARGET = new THREE.Vector3(0, 7.2, -1);

// Physics materials
const particleMaterial = new CANNON.Material("gasParticle");
const wallMaterial = new CANNON.Material("chamberWall");

// --- UI & Reactive State ---
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const isResizing = ref(false);

const isLoadingAssets = ref(true);
const assetLoadError = ref(false);
const showHelpModal = ref(false);
const showVectors = ref(false);
const showWallGlow = ref(true);

const hasStarted = ref(false);
const isPaused = ref(false);

// Control Parameters
const processMode = ref<ProcessMode>("isothermal");
const targetTemperature = ref(300);
const boxSize = ref(12);
const particleCount = ref(120);
const particleMass = ref(1.0);
const enableParticleCollisions = ref(true);
const timeScale = ref(1.0);
const selectedChartType = ref<ChartType>("speedDist");

const measuredTempDisplay = ref(300);

const liveData = reactive({
  time: "0.00",
  pressureMeasured: "0.00",
  pressureIdeal: "0.00",
  temperature: "0.0",
  volume: "1728.0",
  vRms: "0.00",
  kineticEnergy: "0.0",
  collisionRate: "0.0",
  pvOverNkT: "1.000",
});

// Logs
const logs = ref<LogEntry[]>([]);

// Adiabatic / Isothermal Reference for Theoretical Curve Overlay
const refPressure = ref(0);
const refVolume = ref(1728);
const refTemperature = ref(300);

// --- i18n ---
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");
const ui = computed(() =>
  isZh.value
    ? {
        loadingAssets: "正在載入低多邊形 3D 實驗室資源...",
        assetFallback: "部分 3D 模型載入失敗，改用備用幾何體。",
        hudTitle: "理想氣體實驗室",
        statusLabel: "狀態：",
        modeLabel: "模式：",
        timeLabel: "時間：",
        tempLabel: "溫度 T：",
        toggleVectorsTitle: "切換速度向量箭頭",
        vectors: "向量",
        toggleImpactsTitle: "切換器壁碰撞閃光",
        impacts: "碰撞",
        helpBtnTitle: "物理解說與模型致謝",
        molecularSpeed: "分子速率",
        modalTitle: "物理概念：理想氣體與氣體動力論",
        creditsTitle: "3D 模型致謝（CC BY 4.0）",
        creditsIntroBefore: "以下免費低多邊形 .glb 模型來自",
        creditsIntroAfter: "（CC BY 4.0 授權）：",
        gotIt: "了解了！",
        close: "關閉",
        resizeTitle: "拖曳以調整側邊欄寬度",
        sidebarTitle: "氣體動力實驗室",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        resetCamera: "重設相機視角",
        physicsExplanation: "物理解說",
        controlPanel: "控制面板",
        processMode: "熱力學過程模式",
        optIsothermal: "等溫過程 — 波以耳（固定 T）",
        optIsochoric: "等容過程 — 蓋-呂薩克（固定 V）",
        optAdiabatic: "絕熱過程 — 絕熱（Q = 0）",
        start: "開始",
        restart: "重新開始",
        resume: "繼續",
        pause: "暫停",
        gasStateParams: "氣體狀態參數",
        temperatureLabel: "溫度 (T)",
        insulatedBadge: "絕熱",
        chamberSizeLabel: "容器邊長 (L)",
        lockedBadge: "已鎖定",
        particlesLabel: "粒子數 (N)",
        particleMassLabel: "粒子質量 (m)",
        simOptions: "模擬選項",
        elasticCollisions: "粒子間彈性碰撞",
        timeScale: "時間倍率",
        analysisCharts: "分析圖表",
        plotVariable: "繪圖變數",
        chartOptSpeedDist: "馬克士威–波茲曼速率分佈 (N vs m/s)",
        chartOptTimeSeries: "壓力與溫度對時間 (Pa, K vs s)",
        chartOptPV: "壓力對體積 — 波以耳／絕熱線 (Pa vs m³)",
        chartOptPT: "壓力對溫度 — 蓋-呂薩克 (Pa vs K)",
        exportChartCsv: "匯出圖表 CSV",
        clearLogsTitle: "清除紀錄歷史",
        clear: "清除",
        liveData: "即時數據",
        rowElapsedTime: "經過時間 (t)",
        rowMeasuredPressure: "實測壓力",
        rowIdealPressure: "理想壓力",
        rowTemperature: "溫度",
        rowVolume: "體積",
        rowRmsSpeed: "方均根速率",
        rowKineticEnergy: "總動能",
        rowWallImpacts: "每秒撞擊次數",
        rowIdealRatio: "理想氣體比值",
        exportSimCsv: "匯出模擬數據 (CSV)",
        gaugePressure: "壓力",
        modeIsothermalShort: "等溫（T 固定）",
        modeIsochoricShort: "等容（V 固定）",
        modeAdiabaticShort: "絕熱（Q = 0）",
        statusLoading: "載入中...",
        statusPaused: "已暫停",
        statusRunning: "執行中",
        hintSpeedDist: "比較實測粒子速率分佈與當前 T、m 下的理論馬克士威–波茲曼曲線。",
        hintTimeSeries: "真實碰撞壓力會圍繞理想氣體預測值 NkT/V 波動，T 則追蹤熱狀態。",
        hintPV: "執行時拖曳容器邊長 (L) 以描繪波以耳等溫線 (P∝1/V) 或絕熱線 (PV⁵ᐟ³=const)。",
        hintPT: "在等容模式下拖曳溫度 (T) 以描繪蓋-呂薩克線性定律 P = (Nk/V)T。",
        chartSpeedAxis: "分子速率 v (m/s)",
        chartParticleCountAxis: "粒子數量",
        chartMeasuredN: "實測 N",
        chartMaxwellBoltzmann: "馬克士威–波茲曼",
        chartTimeAxis: "時間 (s)",
        chartPressureAxis: "壓力 (Pa)",
        chartTempAxis: "溫度 (K)",
        chartMeasuredPV: "實測 P(V)",
        chartAdiabat: "絕熱線 (PV⁵ᐟ³=const)",
        chartIsotherm: "等溫線 (NkT/V)",
        chartVolumeAxis: "體積 V (m³)",
        chartPressurePAxis: "壓力 P (Pa)",
        chartMeasuredPT: "實測 P(T)",
        chartIdealPT: "理想 P = (Nk/V)T",
        chartTempTAxis: "溫度 T (K)",
      }
    : {
        loadingAssets: "Loading low-poly 3D lab assets...",
        assetFallback: "Some 3D models failed to load; using fallback geometry.",
        hudTitle: "Ideal Gas Lab",
        statusLabel: "Status:",
        modeLabel: "Mode:",
        timeLabel: "Time:",
        tempLabel: "Temp T:",
        toggleVectorsTitle: "Toggle Velocity Vector Arrows",
        vectors: "Vectors",
        toggleImpactsTitle: "Toggle Wall Collision Flashes",
        impacts: "Impacts",
        helpBtnTitle: "Physics Explanation & Credits",
        molecularSpeed: "Molecular Speed",
        modalTitle: "Physics Concepts: Ideal Gas & Kinetic Theory",
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsIntroBefore: "Free low-poly .glb models from",
        creditsIntroAfter: "under CC BY 4.0:",
        gotIt: "Got it!",
        close: "close",
        resizeTitle: "Drag to resize sidebar",
        sidebarTitle: "Kinetic Gas Lab",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        resetCamera: "Reset Camera View",
        physicsExplanation: "Physics Explanation",
        controlPanel: "Control Panel",
        processMode: "Process Mode",
        optIsothermal: "Isothermal — Boyle (T fixed)",
        optIsochoric: "Isochoric — Gay-Lussac (V fixed)",
        optAdiabatic: "Adiabatic — Insulated (Q = 0)",
        start: "Start",
        restart: "Restart",
        resume: "Resume",
        pause: "Pause",
        gasStateParams: "Gas State Parameters",
        temperatureLabel: "Temperature (T)",
        insulatedBadge: "Insulated",
        chamberSizeLabel: "Chamber Size (L)",
        lockedBadge: "Locked",
        particlesLabel: "Particles (N)",
        particleMassLabel: "Particle Mass (m)",
        simOptions: "Simulation Options",
        elasticCollisions: "Elastic Particle–Particle Collisions",
        timeScale: "Time Scale",
        analysisCharts: "Analysis Charts",
        plotVariable: "Plot Variable",
        chartOptSpeedDist: "Maxwell–Boltzmann Speed Distribution (N vs m/s)",
        chartOptTimeSeries: "Pressure & Temperature vs Time (Pa, K vs s)",
        chartOptPV: "Pressure vs Volume — Boyle / Adiabat (Pa vs m³)",
        chartOptPT: "Pressure vs Temperature — Gay-Lussac (Pa vs K)",
        exportChartCsv: "Export Chart CSV",
        clearLogsTitle: "Clear logged history",
        clear: "Clear",
        liveData: "Live Data",
        rowElapsedTime: "Elapsed Time (t)",
        rowMeasuredPressure: "Measured Pressure",
        rowIdealPressure: "Ideal Pressure",
        rowTemperature: "Temperature",
        rowVolume: "Volume",
        rowRmsSpeed: "RMS Speed",
        rowKineticEnergy: "Kinetic Energy",
        rowWallImpacts: "Wall Impacts / s",
        rowIdealRatio: "Ideal Ratio",
        exportSimCsv: "Export Simulation Data (CSV)",
        gaugePressure: "PRESSURE",
        modeIsothermalShort: "Isothermal (T const)",
        modeIsochoricShort: "Isochoric (V const)",
        modeAdiabaticShort: "Adiabatic (Q = 0)",
        statusLoading: "Loading...",
        statusPaused: "Paused",
        statusRunning: "Running",
        hintSpeedDist: "Observed particle speeds vs exact theoretical Maxwell–Boltzmann curve at the current T and m.",
        hintTimeSeries: "Real collision pressure fluctuates around the ideal gas prediction NkT/V while T tracks thermal state.",
        hintPV: "Drag Chamber Size (L) while running to sweep a Boyle isotherm (P∝1/V) or adiabatic curve (PV⁵ᐟ³=const).",
        hintPT: "Drag Temperature (T) in Isochoric mode to trace Gay-Lussac's linear law P = (Nk/V)T.",
        chartSpeedAxis: "Molecular Speed v (m/s)",
        chartParticleCountAxis: "Particle Count",
        chartMeasuredN: "Measured N",
        chartMaxwellBoltzmann: "Maxwell–Boltzmann",
        chartTimeAxis: "Time (s)",
        chartPressureAxis: "Pressure (Pa)",
        chartTempAxis: "Temperature (K)",
        chartMeasuredPV: "Measured P(V)",
        chartAdiabat: "Adiabat (PV⁵ᐟ³=const)",
        chartIsotherm: "Isotherm (NkT/V)",
        chartVolumeAxis: "Volume V (m³)",
        chartPressurePAxis: "Pressure P (Pa)",
        chartMeasuredPT: "Measured P(T)",
        chartIdealPT: "Ideal P = (Nk/V)T",
        chartTempTAxis: "Temperature T (K)",
      }
);

watch(locale, () => {
  updateChart(true);
  drawPressureGaugeCanvas(currentMeasuredPressure, currentIdealPressure);
});

// --- Computed Labels ---
const currentVolume = computed(() => Math.pow(boxSize.value, 3));

const processModeLabel = computed(() => {
  if (processMode.value === "isothermal") return ui.value.modeIsothermalShort;
  if (processMode.value === "isochoric") return ui.value.modeIsochoricShort;
  return ui.value.modeAdiabaticShort;
});

const simulationStatus = computed(() => {
  if (isLoadingAssets.value) return ui.value.statusLoading;
  if (isPaused.value) return ui.value.statusPaused;
  return ui.value.statusRunning;
});

const statusColorClass = computed(() => {
  if (isLoadingAssets.value) return "text-sky-300";
  if (isPaused.value) return "text-amber-300";
  return "text-emerald-400";
});

const ratioColorClass = computed(() => {
  const ratio = Number(liveData.pvOverNkT);
  if (Number.isNaN(ratio) || ratio <= 0) return "text-base-content/50";
  const err = Math.abs(ratio - 1);
  if (err < 0.15) return "text-success";
  if (err < 0.3) return "text-warning";
  return "text-error";
});

const chartHintText = computed(() => {
  switch (selectedChartType.value) {
    case "speedDist":
      return ui.value.hintSpeedDist;
    case "timeSeries":
      return ui.value.hintTimeSeries;
    case "PV":
      return ui.value.hintPV;
    case "PT":
      return ui.value.hintPT;
  }
});

// --- Polyfork Helper ---
const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();
const loadedModels: NormalizedPolyforkModel[] = [];

// --- Three.js Scene Handles ---
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let animFrameId: number | null = null;

// Environment & Chamber Handles
let tileTopY = 0;
let chamberGroup: THREE.Group | null = null;
let thermalPlateMat: THREE.MeshStandardMaterial | null = null;
let thermalBaseMesh: THREE.Mesh | null = null;
let glassFaces: THREE.Mesh[] = [];
let glassFaceMats: THREE.MeshPhysicalMaterial[] = [];
let wallFlashLevels: number[] = [0, 0, 0, 0, 0, 0]; // +X, -X, +Y, -Y, +Z, -Z
let frameEdgesMesh: THREE.LineSegments | null = null;
let pistonLidGroup: THREE.Group | null = null;
let cornerPosts: THREE.Mesh[] = [];
let feedTubesGroup: THREE.Group | null = null;
let particleMesh: THREE.InstancedMesh | null = null;
let velocityArrowGroup: THREE.Group | null = null;
const velocityArrows: THREE.ArrowHelper[] = [];

// Live Analog Gauge CanvasTexture
let gaugeCanvas: HTMLCanvasElement | null = null;
let gaugeCtx: CanvasRenderingContext2D | null = null;
let gaugeTexture: THREE.CanvasTexture | null = null;
let gaugeMesh: THREE.Mesh | null = null;

// Reusable math objects
const dummyObj = new THREE.Object3D();
const tmpColor = new THREE.Color();
const tmpDir = new THREE.Vector3();
const tmpPos = new THREE.Vector3();

// --- Cannon-es World ---
let world: CANNON.World | null = null;
let particles: CANNON.Body[] = [];
let wallBodies: CANNON.Body[] = [];
let particleContactMat: CANNON.ContactMaterial | null = null;

// --- Simulation State Counters ---
let simTime = 0;
let frameCount = 0;
let prevBoxSize = boxSize.value;
let collisionSamples: CollisionWindowSample[] = [];
let currentMeasuredPressure = 0;
let currentCollisionRate = 0;
let currentIdealPressure = 0;
let currentKineticPressure = 0;
let currentKineticEnergy = 0;
let currentAvgSpeed = 0;
let currentRmsSpeed = 0;
let lastPressureGaugeRedraw = 0;

// --- Chart.js ---
let chartInstance: Chart | null = null;
let lastChartMode: ChartType | null = null;

// --- Helpers ---
function computeParticleRadius(mass: number): number {
  // Visual scaling with mild mass dependence (constant-density feel, clamped for clarity)
  return Math.min(0.42, Math.max(0.22, 0.24 * Math.pow(mass, 0.22)));
}

function getChamberCenterY(): number {
  return tileTopY + PEDESTAL_HEIGHT + boxSize.value / 2;
}

function getChamberBaseY(): number {
  return tileTopY + PEDESTAL_HEIGHT;
}

function randomGaussian(): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/** Smooth perceptual color map for speed ratio (v / v_rms). */
function setParticleColorBySpeed(ratio: number, target: THREE.Color) {
  const t = Math.min(1, Math.max(0, (ratio - 0.2) / 1.8));
  if (t < 0.25) {
    target.setRGB(
      0.22 + (0.13 - 0.22) * (t / 0.25),
      0.74 + (0.83 - 0.74) * (t / 0.25),
      0.97 + (0.93 - 0.97) * (t / 0.25)
    );
  } else if (t < 0.5) {
    const k = (t - 0.25) / 0.25;
    target.setRGB(
      0.13 + (0.29 - 0.13) * k,
      0.83 + (0.87 - 0.83) * k,
      0.93 + (0.5 - 0.93) * k
    );
  } else if (t < 0.75) {
    const k = (t - 0.5) / 0.25;
    target.setRGB(
      0.29 + (0.98 - 0.29) * k,
      0.87 + (0.75 - 0.87) * k,
      0.5 + (0.14 - 0.5) * k
    );
  } else {
    const k = (t - 0.75) / 0.25;
    target.setRGB(
      0.98 + (0.94 - 0.98) * k,
      0.75 + (0.27 - 0.75) * k,
      0.14 + (0.27 - 0.14) * k
    );
  }
}

/** Update thermal plate emissive color based on current gas temperature. */
function updateThermalPlateVisual(tempK: number) {
  if (!thermalPlateMat) return;
  const t = Math.min(1, Math.max(0, (tempK - 50) / 950));
  if (t < 0.3) {
    const k = t / 0.3;
    tmpColor.setRGB(0.1 + 0.1 * k, 0.38 + 0.2 * k, 0.78 - 0.22 * k);
  } else if (t < 0.65) {
    const k = (t - 0.3) / 0.35;
    tmpColor.setRGB(0.2 + 0.7 * k, 0.58 - 0.08 * k, 0.56 - 0.42 * k);
  } else {
    const k = (t - 0.65) / 0.35;
    tmpColor.setRGB(0.9 + 0.08 * k, 0.5 - 0.32 * k, 0.14 - 0.06 * k);
  }
  thermalPlateMat.color.copy(tmpColor);
  thermalPlateMat.emissive.copy(tmpColor);
  thermalPlateMat.emissiveIntensity = 0.28 + 0.65 * t;
}

/** Draw live analog pressure dial onto the thermal pedestal front plate. */
function drawPressureGaugeCanvas(pMeas: number, pIdeal: number) {
  if (!gaugeCtx || !gaugeCanvas || !gaugeTexture) return;
  const ctx = gaugeCtx;
  const w = gaugeCanvas.width;
  const h = gaugeCanvas.height;
  const cx = w / 2;
  const cy = h * 0.54;
  const r = w * 0.39;

  ctx.clearRect(0, 0, w, h);

  // Outer brass/steel bezel plate
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  // Dial face
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "#f8fafc";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = "#64748b";
  ctx.stroke();

  // Dynamic scale ceiling so needle sits comfortably mid-arc
  const maxScale = Math.max(20, Math.ceil((Math.max(pIdeal, pMeas, 10) * 1.8) / 10) * 10);
  const startAngle = Math.PI * 0.75;
  const endAngle = Math.PI * 2.25;
  const span = endAngle - startAngle;

  // Color arc zones
  const zones: Array<[number, number, string]> = [
    [0, 0.55, "#22c55e"],
    [0.55, 0.82, "#f59e0b"],
    [0.82, 1.0, "#ef4444"],
  ];
  for (const [z0, z1, col] of zones) {
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.84, startAngle + span * z0, startAngle + span * z1);
    ctx.strokeStyle = col;
    ctx.lineWidth = 10;
    ctx.stroke();
  }

  // Ticks
  for (let i = 0; i <= 10; i++) {
    const frac = i / 10;
    const ang = startAngle + span * frac;
    const inner = i % 2 === 0 ? r * 0.68 : r * 0.76;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
    ctx.lineTo(cx + Math.cos(ang) * (r * 0.9), cy + Math.sin(ang) * (r * 0.9));
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = i % 2 === 0 ? 4 : 2;
    ctx.stroke();
  }

  // Ideal marker triangle (blue)
  const idealFrac = Math.min(1, Math.max(0, pIdeal / maxScale));
  const idealAng = startAngle + span * idealFrac;
  ctx.beginPath();
  ctx.arc(
    cx + Math.cos(idealAng) * (r * 0.84),
    cy + Math.sin(idealAng) * (r * 0.84),
    7,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = "#0284c7";
  ctx.fill();

  // Measured pressure needle (red)
  const measFrac = Math.min(1, Math.max(0, pMeas / maxScale));
  const measAng = startAngle + span * measFrac;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(
    cx + Math.cos(measAng) * (r * 0.74),
    cy + Math.sin(measAng) * (r * 0.74)
  );
  ctx.strokeStyle = "#dc2626";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.stroke();

  // Center cap
  ctx.beginPath();
  ctx.arc(cx, cy, 11, 0, Math.PI * 2);
  ctx.fillStyle = "#0f172a";
  ctx.fill();

  // Labels
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 20px monospace";
  ctx.textAlign = "center";
  ctx.fillText(`${pMeas.toFixed(1)} Pa`, cx, cy + r * 0.42);
  ctx.fillStyle = "#475569";
  ctx.font = "bold 14px sans-serif";
  ctx.fillText(`${ui.value.gaugePressure} (0–${maxScale})`, cx, cy - r * 0.34);

  gaugeTexture.needsUpdate = true;
}

// --- Sidebar Resizing ---
const clampSidebarWidth = (desired: number): number => {
  if (!import.meta.client) return desired;
  const dynamicMax = Math.max(
    MIN_SIDEBAR_WIDTH,
    Math.min(MAX_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH)
  );
  return Math.min(Math.max(desired, MIN_SIDEBAR_WIDTH), dynamicMax);
};

const startResize = () => {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing.value = true;
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
};

const stopResize = () => {
  if (!isResizing.value) return;
  isResizing.value = false;
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
};

const onWindowMouseMove = (e: MouseEvent) => {
  if (!isResizing.value) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleResize();
};

const handleResize = () => {
  if (window.innerWidth >= DESKTOP_BREAKPOINT) {
    sidebarWidth.value = clampSidebarWidth(sidebarWidth.value);
  }
  if (!canvasContainer.value || !renderer || !camera) return;
  const width = Math.max(1, canvasContainer.value.clientWidth);
  const height = Math.max(1, canvasContainer.value.clientHeight);
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  if (chartInstance && activeMobileTab.value === "chart") {
    chartInstance.resize();
  }
};

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart(true);
  }
});

// --- Three.js Initialization ---
function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x131c2e);
  scene.fog = new THREE.FogExp2(0x131c2e, 0.0115);

  const width = Math.max(1, canvasContainer.value.clientWidth);
  const height = Math.max(1, canvasContainer.value.clientHeight);

  camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 250);
  camera.position.copy(DEFAULT_CAMERA_POS);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  // Lighting: clean bright laboratory lighting with warm key & cool sky rim
  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 1.35);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
  keyLight.position.set(22, 34, 24);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 100;
  keyLight.shadow.camera.left = -28;
  keyLight.shadow.camera.right = 28;
  keyLight.shadow.camera.top = 28;
  keyLight.shadow.camera.bottom = -28;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.85);
  rimLight.position.set(-24, 18, -20);
  scene.add(rimLight);

  // Extended matte slate lab floor beneath tiled pad
  const baseFloorGeo = new THREE.PlaneGeometry(180, 180);
  const baseFloorMat = new THREE.MeshStandardMaterial({
    color: 0x1b263b,
    roughness: 0.9,
    metalness: 0.08,
  });
  const baseFloor = new THREE.Mesh(baseFloorGeo, baseFloorMat);
  baseFloor.rotation.x = -Math.PI / 2;
  baseFloor.position.y = -0.01;
  baseFloor.receiveShadow = true;
  scene.add(baseFloor);

  // Chamber visual group (glass faces, corner posts, thermal plate, live dial)
  chamberGroup = new THREE.Group();
  scene.add(chamberGroup);

  // Thermal Base Pedestal
  const pedestalGeo = new THREE.BoxGeometry(1, PEDESTAL_HEIGHT, 1);
  const pedestalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.45,
    metalness: 0.55,
  });
  thermalBaseMesh = new THREE.Mesh(pedestalGeo, pedestalMat);
  thermalBaseMesh.castShadow = true;
  thermalBaseMesh.receiveShadow = true;
  chamberGroup.add(thermalBaseMesh);

  // Glowing thermal top plate
  const hotPlateGeo = new THREE.BoxGeometry(0.92, 0.14, 0.92);
  thermalPlateMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.4,
  });
  const hotPlate = new THREE.Mesh(hotPlateGeo, thermalPlateMat);
  hotPlate.position.y = PEDESTAL_HEIGHT / 2 + 0.01;
  hotPlate.name = "hotPlate";
  thermalBaseMesh.add(hotPlate);

  // Live Analog Pressure Gauge mounted on front of pedestal
  gaugeCanvas = document.createElement("canvas");
  gaugeCanvas.width = 256;
  gaugeCanvas.height = 256;
  gaugeCtx = gaugeCanvas.getContext("2d");
  gaugeTexture = new THREE.CanvasTexture(gaugeCanvas);
  gaugeTexture.colorSpace = THREE.SRGBColorSpace;
  drawPressureGaugeCanvas(0, 20);

  const gaugeGeo = new THREE.PlaneGeometry(3.2, 3.2);
  const gaugeMat = new THREE.MeshStandardMaterial({
    map: gaugeTexture,
    roughness: 0.35,
    metalness: 0.15,
  });
  gaugeMesh = new THREE.Mesh(gaugeGeo, gaugeMat);
  chamberGroup.add(gaugeMesh);

  // 6 individual translucent glass wall faces (+X, -X, +Y, -Y, +Z, -Z)
  glassFaces = [];
  glassFaceMats = [];
  for (let i = 0; i < 6; i++) {
    const faceGeo = new THREE.PlaneGeometry(1, 1);
    const faceMat = new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.075,
      roughness: 0.12,
      metalness: 0.05,
      side: THREE.DoubleSide,
      depthWrite: false,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.05,
    });
    const faceMesh = new THREE.Mesh(faceGeo, faceMat);
    chamberGroup.add(faceMesh);
    glassFaces.push(faceMesh);
    glassFaceMats.push(faceMat);
  }

  // Crisp edge wireframe frame
  const edgesGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
  frameEdgesMesh = new THREE.LineSegments(
    edgesGeo,
    new THREE.LineBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.78 })
  );
  chamberGroup.add(frameEdgesMesh);

  // 4 vertical corner struts + upper piston collar
  cornerPosts = [];
  const postGeo = new THREE.CylinderGeometry(0.14, 0.14, 1, 12);
  const postMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.3,
    metalness: 0.75,
  });
  for (let i = 0; i < 4; i++) {
    const post = new THREE.Mesh(postGeo, postMat);
    post.castShadow = true;
    chamberGroup.add(post);
    cornerPosts.push(post);
  }

  // Upper piston cap rim (moves up/down smoothly as L changes)
  pistonLidGroup = new THREE.Group();
  const rimBarGeo = new THREE.BoxGeometry(1, 0.32, 0.32);
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.32,
    metalness: 0.72,
  });
  const northBar = new THREE.Mesh(rimBarGeo, rimMat);
  northBar.position.z = -0.5;
  const southBar = new THREE.Mesh(rimBarGeo, rimMat);
  southBar.position.z = 0.5;
  const eastBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 1), rimMat);
  eastBar.position.x = 0.5;
  const westBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 1), rimMat);
  westBar.position.x = -0.5;
  pistonLidGroup.add(northBar, southBar, eastBar, westBar);
  chamberGroup.add(pistonLidGroup);

  // Velocity Vector Arrow pool (toggled with top-right Vectors button)
  velocityArrowGroup = new THREE.Group();
  velocityArrowGroup.visible = showVectors.value;
  scene.add(velocityArrowGroup);
  for (let i = 0; i < MAX_VECTOR_ARROWS; i++) {
    const arrow = new THREE.ArrowHelper(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0, 0),
      1.0,
      0x38bdf8,
      0.42,
      0.22
    );
    arrow.visible = false;
    velocityArrows.push(arrow);
    velocityArrowGroup.add(arrow);
  }

  // Gas feed pipe group (created once tank positions are known)
  feedTubesGroup = new THREE.Group();
  scene.add(feedTubesGroup);

  // Build initial chamber geometry layout
  updateChamberVisuals();
}

function initOrbitControls() {
  if (!camera || !renderer) return;
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.copy(DEFAULT_CAMERA_TARGET);
  controls.minDistance = 10;
  controls.maxDistance = 85;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;
  controls.update();
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const offset = DEFAULT_CAMERA_POS.clone().sub(DEFAULT_CAMERA_TARGET);
  const maxDist = controls.maxDistance * 0.9;
  const desiredLen = Math.min(maxDist, offset.length() * aspectScale);
  offset.setLength(desiredLen);
  camera.position.copy(DEFAULT_CAMERA_TARGET).add(offset);
  controls.target.copy(DEFAULT_CAMERA_TARGET);
  controls.update();
}

/** Add two vertical steel support posts from tileTopY up to targetY. */
function addStandLegs(
  x: number,
  z: number,
  span: number,
  rotationY: number,
  topY: number,
  radius = 0.14
) {
  if (!scene) return;
  const height = Math.max(0.2, topY - tileTopY);
  const legGeo = new THREE.CylinderGeometry(radius, radius * 1.15, height, 10);
  const legMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.4,
    metalness: 0.72,
  });
  const footGeo = new THREE.CylinderGeometry(radius * 2.4, radius * 2.8, 0.14, 12);
  const dx = Math.cos(rotationY) * (span * 0.36);
  const dz = -Math.sin(rotationY) * (span * 0.36);

  for (const sign of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(x + dx * sign, tileTopY + height / 2, z + dz * sign);
    leg.castShadow = true;
    leg.receiveShadow = true;
    scene.add(leg);

    const foot = new THREE.Mesh(footGeo, legMat);
    foot.position.set(x + dx * sign, tileTopY + 0.07, z + dz * sign);
    foot.receiveShadow = true;
    scene.add(foot);
  }
}

/** Build brass/steel tubing connecting gas supply cylinders to the chamber base manifold. */
function buildFeedTubes(tankPositions: THREE.Vector3[]) {
  if (!feedTubesGroup) return;
  while (feedTubesGroup.children.length > 0) {
    const child = feedTubesGroup.children.pop()!;
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      (child.material as THREE.Material).dispose();
    }
  }

  const halfSize = boxSize.value / 2;
  const targetX = -(halfSize + 0.65);
  const targetY = tileTopY + PEDESTAL_HEIGHT * 0.55;
  const tubeMat = new THREE.MeshStandardMaterial({
    color: 0xd4a373,
    roughness: 0.3,
    metalness: 0.8,
  });

  tankPositions.forEach((tank, idx) => {
    const zOffset = idx === 0 ? -0.8 : 0.8;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(tank.x, tileTopY + 5.1, tank.z),
      new THREE.Vector3(tank.x + 1.4, tileTopY + 5.2, tank.z + 0.5),
      new THREE.Vector3(tank.x + 2.2, targetY + 0.5, zOffset),
      new THREE.Vector3(targetX, targetY, zOffset),
    ]);
    const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.11, 8, false);
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    tubeMesh.castShadow = true;
    feedTubesGroup!.add(tubeMesh);
  });
}

let tankWorldPositions: THREE.Vector3[] = [];

/** Load and normalize all Polyfork low-poly lab `.glb` assets with graceful fallback. */
async function loadPolyforkAssets() {
  isLoadingAssets.value = true;
  assetLoadError.value = false;

  const jobs = await Promise.allSettled([
    loadPolyforkModel("/models/polyfork/lab-floor-tile.glb", {
      targetLength: 6.0,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/lab-bench.glb", {
      targetLength: 10.5,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/oscilloscope-bench-station.glb", {
      targetLength: 3.4,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/gauge-and-valve-panel.glb", {
      targetLength: 5.2,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/medical-gas-cylinder.glb", {
      targetHeight: 6.2,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/lab-stool.glb", {
      targetHeight: 2.9,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/teaching-board.glb", {
      targetLength: 13.0,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/globe-lamp.glb", {
      targetHeight: 11.5,
      alignBottomToZero: true,
    }),
  ]);

  if (!scene) {
    isLoadingAssets.value = false;
    return;
  }

  let anyFailed = false;
  const pick = (
    idx: number,
    fallbackArgs: [number, number, number, number]
  ): NormalizedPolyforkModel => {
    const res = jobs[idx];
    if (res && res.status === "fulfilled") {
      loadedModels.push(res.value);
      return res.value;
    }
    anyFailed = true;
    const fb = createFallbackModel(...fallbackArgs, true);
    loadedModels.push(fb);
    return fb;
  };

  const floorTile = pick(0, [6, 0.25, 6, 0x334155]);
  const labBench = pick(1, [10.5, 4.6, 3.4, 0x475569]);
  const oscilloscope = pick(2, [3.4, 1.3, 1.0, 0x0ea5e9]);
  const gaugePanel = pick(3, [5.2, 3.1, 1.4, 0x64748b]);
  const gasCylinder = pick(4, [1.8, 6.2, 1.8, 0x10b981]);
  const labStool = pick(5, [2.0, 2.9, 2.0, 0x94a3b8]);
  const teachingBoard = pick(6, [13.0, 4.9, 0.7, 0x1e3a5f]);
  const globeLamp = pick(7, [2.2, 11.5, 2.2, 0xfef3c7]);

  assetLoadError.value = anyFailed;

  // 1. Tiled Laboratory Floor Pad (7 x 7 grid around the chamber)
  tileTopY = floorTile.size.y;
  const tileSpan = Math.max(floorTile.size.x, floorTile.size.z);
  for (let gx = -3; gx <= 3; gx++) {
    for (let gz = -3; gz <= 3; gz++) {
      const tile = floorTile.object.clone();
      tile.position.set(gx * tileSpan, 0, gz * tileSpan);
      scene.add(tile);
    }
  }

  // 2. Pressurized Gas Supply Cylinders (left-back, safely outside max chamber radius)
  tankWorldPositions = [
    new THREE.Vector3(-13.8, tileTopY, -6.5),
    new THREE.Vector3(-12.2, tileTopY, -8.8),
  ];
  tankWorldPositions.forEach((pos, idx) => {
    const tank = gasCylinder.object.clone();
    tank.position.copy(pos);
    tank.rotation.y = idx === 0 ? Math.PI * 0.15 : -Math.PI * 0.1;
    scene!.add(tank);
  });

  // 3. Gauge & Valve Manifold Panel on Steel Stand Legs (left-front)
  const panelPos = new THREE.Vector3(-14.2, tileTopY + 3.2, -0.8);
  const panelRotY = Math.PI * 0.38;
  gaugePanel.object.position.copy(panelPos);
  gaugePanel.object.rotation.y = panelRotY;
  scene.add(gaugePanel.object);
  addStandLegs(panelPos.x, panelPos.z, gaugePanel.size.x, panelRotY, panelPos.y + 0.1);

  // 4. Lab Bench + Oscilloscope (raycasted countertop Y) + Lab Stool (right-back)
  const benchPos = new THREE.Vector3(14.0, tileTopY, -10.6);
  const benchRotY = -Math.PI * 0.22;
  labBench.object.position.copy(benchPos);
  labBench.object.rotation.y = benchRotY;
  scene.add(labBench.object);
  labBench.object.updateMatrixWorld(true);

  // Exact countertop surface height via downward raycast in bench front half
  let counterY = tileTopY + labBench.size.y * 0.62;
  const localHitPt = new THREE.Vector3(0, labBench.size.y + 1.5, labBench.size.z * 0.22);
  localHitPt.applyAxisAngle(new THREE.Vector3(0, 1, 0), benchRotY).add(benchPos);
  const raycaster = new THREE.Raycaster(localHitPt, new THREE.Vector3(0, -1, 0));
  const hits = raycaster.intersectObject(labBench.object, true);
  if (hits.length > 0 && hits[0]) {
    counterY = hits[0].point.y;
  }

  // Place oscilloscope flush on countertop
  const scopeOffset = new THREE.Vector3(-1.4, 0, 0.25).applyAxisAngle(
    new THREE.Vector3(0, 1, 0),
    benchRotY
  );
  oscilloscope.object.position.set(
    benchPos.x + scopeOffset.x,
    counterY,
    benchPos.z + scopeOffset.z
  );
  oscilloscope.object.rotation.y = benchRotY;
  scene.add(oscilloscope.object);

  // Place lab stool in front of the bench
  const stoolOffset = new THREE.Vector3(1.5, 0, 3.0).applyAxisAngle(
    new THREE.Vector3(0, 1, 0),
    benchRotY
  );
  labStool.object.position.set(
    benchPos.x + stoolOffset.x,
    tileTopY,
    benchPos.z + stoolOffset.z
  );
  labStool.object.rotation.y = benchRotY + 0.4;
  scene.add(labStool.object);

  // 5. Physics Teaching Board on Steel Floor Posts (rear backdrop)
  const boardPos = new THREE.Vector3(-1.0, tileTopY + 5.6, -15.5);
  teachingBoard.object.position.copy(boardPos);
  scene.add(teachingBoard.object);
  addStandLegs(boardPos.x, boardPos.z, teachingBoard.size.x, 0, boardPos.y + 0.4, 0.18);

  // 6. Warm Laboratory Corner Globe Lamps
  const lampPositions = [
    new THREE.Vector3(-18.5, tileTopY, -14.2),
    new THREE.Vector3(18.5, tileTopY, -14.2),
  ];
  lampPositions.forEach((pos) => {
    const lamp = globeLamp.object.clone();
    lamp.position.copy(pos);
    scene!.add(lamp);

    const fill = new THREE.PointLight(0xffe8c2, 16, 28, 1.4);
    fill.position.set(pos.x, pos.y + globeLamp.size.y * 0.9, pos.z);
    scene!.add(fill);
  });

  // Reposition chamber cleanly onto tileTopY and connect supply tubes
  updateChamberVisuals();
  buildFeedTubes(tankWorldPositions);
  isLoadingAssets.value = false;
}

/** Update chamber glass faces, pedestal, piston collar, dial position, and feed tubes. */
function updateChamberVisuals() {
  const L = boxSize.value;
  const half = L / 2;
  const baseY = getChamberBaseY();
  const centerY = getChamberCenterY();

  // Thermal base pedestal sits flush on tileTopY
  if (thermalBaseMesh) {
    thermalBaseMesh.scale.set(L + 1.2, 1, L + 1.2);
    thermalBaseMesh.position.set(0, tileTopY + PEDESTAL_HEIGHT / 2, 0);
  }

  // Front analog pressure gauge sits cleanly on the front face of pedestal
  if (gaugeMesh) {
    gaugeMesh.position.set(0, tileTopY + 2.0, half + 0.72);
    gaugeMesh.rotation.set(-0.32, 0, 0);
  }

  // Glass walls: +X, -X, +Y, -Y, +Z, -Z
  const faceConfigs: Array<{ pos: [number, number, number]; rot: [number, number, number] }> = [
    { pos: [half, centerY, 0], rot: [0, Math.PI / 2, 0] },
    { pos: [-half, centerY, 0], rot: [0, -Math.PI / 2, 0] },
    { pos: [0, centerY + half, 0], rot: [-Math.PI / 2, 0, 0] },
    { pos: [0, centerY - half, 0], rot: [Math.PI / 2, 0, 0] },
    { pos: [0, centerY, half], rot: [0, 0, 0] },
    { pos: [0, centerY, -half], rot: [0, Math.PI, 0] },
  ];
  faceConfigs.forEach((cfg, idx) => {
    const face = glassFaces[idx];
    if (!face) return;
    face.scale.set(L, L, 1);
    face.position.set(...cfg.pos);
    face.rotation.set(...cfg.rot);
  });

  // Wireframe edges
  if (frameEdgesMesh) {
    frameEdgesMesh.scale.set(L, L, L);
    frameEdgesMesh.position.set(0, centerY, 0);
  }

  // 4 corner guide posts
  const corners: Array<[number, number]> = [
    [-half, -half],
    [half, -half],
    [-half, half],
    [half, half],
  ];
  cornerPosts.forEach((post, idx) => {
    const c = corners[idx];
    if (!c) return;
    post.scale.set(1, L + 0.35, 1);
    post.position.set(c[0], centerY, c[1]);
  });

  // Upper piston cap collar
  if (pistonLidGroup) {
    pistonLidGroup.scale.set(L + 0.3, 1, L + 0.3);
    pistonLidGroup.position.set(0, baseY + L + 0.14, 0);
  }

  // Update brass feed tubing attachment point
  if (tankWorldPositions.length > 0) {
    buildFeedTubes(tankWorldPositions);
  }

  updateWallBodies();
}

// --- Cannon-es Physics Setup ---
function initPhysics() {
  world = new CANNON.World();
  world.gravity.set(0, 0, 0);
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.allowSleep = false;

  particleContactMat = new CANNON.ContactMaterial(
    particleMaterial,
    particleMaterial,
    {
      friction: 0.0,
      restitution: 1.0,
      contactEquationStiffness: 1e7,
      contactEquationRelaxation: 2,
    }
  );
  world.addContactMaterial(particleContactMat);

  // Define 6 boundary wall planes (collisionResponse=false so exact specular
  // reflection + impulse measurement below avoids double-bouncing & tunneling)
  wallBodies = [];
  for (let i = 0; i < 6; i++) {
    const wb = new CANNON.Body({
      mass: 0,
      material: wallMaterial,
      collisionResponse: false,
    });
    wb.addShape(new CANNON.Plane());
    world.addBody(wb);
    wallBodies.push(wb);
  }
  updateWallBodies();
}

function updateWallBodies() {
  if (wallBodies.length < 6) return;
  const half = boxSize.value / 2;
  const cy = getChamberCenterY();

  // +X, -X, +Y, -Y, +Z, -Z
  wallBodies[0]!.position.set(half, cy, 0);
  wallBodies[0]!.quaternion.setFromEuler(0, -Math.PI / 2, 0);

  wallBodies[1]!.position.set(-half, cy, 0);
  wallBodies[1]!.quaternion.setFromEuler(0, Math.PI / 2, 0);

  wallBodies[2]!.position.set(0, cy + half, 0);
  wallBodies[2]!.quaternion.setFromEuler(Math.PI / 2, 0, 0);

  wallBodies[3]!.position.set(0, cy - half, 0);
  wallBodies[3]!.quaternion.setFromEuler(-Math.PI / 2, 0, 0);

  wallBodies[4]!.position.set(0, cy, half);
  wallBodies[4]!.quaternion.setFromEuler(0, Math.PI, 0);

  wallBodies[5]!.position.set(0, cy, -half);
  wallBodies[5]!.quaternion.setFromEuler(0, 0, 0);
}

/** Reset chamber particles using true 3D Maxwell-Boltzmann velocity sampling. */
function resetSimulation() {
  if (!world || !scene) return;

  // Remove old physics particles
  for (const p of particles) {
    world.removeBody(p);
  }
  particles = [];

  // Rebuild instanced mesh with updated count and particle radius
  if (particleMesh) {
    scene.remove(particleMesh);
    particleMesh.geometry.dispose();
    (particleMesh.material as THREE.Material).dispose();
    particleMesh = null;
  }

  const radius = computeParticleRadius(particleMass.value);
  const sphereGeo = new THREE.SphereGeometry(radius, 12, 10);
  const sphereMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.15,
  });
  particleMesh = new THREE.InstancedMesh(sphereGeo, sphereMat, particleCount.value);
  particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  particleMesh.castShadow = false;
  particleMesh.receiveShadow = false;
  scene.add(particleMesh);

  // Sample Maxwell-Boltzmann velocities: each component ~ N(0, sqrt(kT/m))
  const sigma = Math.sqrt((SIM_K * targetTemperature.value) / particleMass.value);
  const half = boxSize.value / 2 - radius - 0.08;
  const cy = getChamberCenterY();

  let sumVx = 0;
  let sumVy = 0;
  let sumVz = 0;

  for (let i = 0; i < particleCount.value; i++) {
    const body = new CANNON.Body({
      mass: particleMass.value,
      shape: new CANNON.Sphere(radius),
      material: particleMaterial,
      linearDamping: 0,
      angularDamping: 0,
      collisionResponse: enableParticleCollisions.value,
    });

    body.position.set(
      (Math.random() - 0.5) * 2 * half,
      cy + (Math.random() - 0.5) * 2 * half,
      (Math.random() - 0.5) * 2 * half
    );

    const vx = randomGaussian() * sigma;
    const vy = randomGaussian() * sigma;
    const vz = randomGaussian() * sigma;
    body.velocity.set(vx, vy, vz);
    sumVx += vx;
    sumVy += vy;
    sumVz += vz;

    world.addBody(body);
    particles.push(body);
  }

  // Remove net center-of-mass drift and rescale precisely to targetTemperature
  const n = Math.max(1, particles.length);
  const driftX = sumVx / n;
  const driftY = sumVy / n;
  const driftZ = sumVz / n;
  let ke = 0;
  for (const p of particles) {
    p.velocity.x -= driftX;
    p.velocity.y -= driftY;
    p.velocity.z -= driftZ;
    ke += 0.5 * p.mass * p.velocity.lengthSquared();
  }
  const actualT = (2 * ke) / (3 * n * SIM_K);
  if (actualT > 1e-4) {
    const scale = Math.sqrt(targetTemperature.value / actualT);
    for (const p of particles) {
      p.velocity.scale(scale, p.velocity);
    }
  }

  // Reset counters & references
  simTime = 0;
  frameCount = 0;
  prevBoxSize = boxSize.value;
  collisionSamples = [];
  wallFlashLevels = [0, 0, 0, 0, 0, 0];
  measuredTempDisplay.value = targetTemperature.value;
  currentMeasuredPressure =
    (particleCount.value * SIM_K * targetTemperature.value) / currentVolume.value;
  refVolume.value = currentVolume.value;
  refTemperature.value = targetTemperature.value;
  refPressure.value = currentMeasuredPressure;

  clearLogs();
  updateChamberVisuals();
  measureAndUpdateHUD();
  syncParticleMeshes();
  logFrame();
  updateChart(true);
  drawPressureGaugeCanvas(currentMeasuredPressure, currentIdealPressure);
  hasStarted.value = true;
}

/** Smooth Berendsen-style thermostat (active in Isothermal & Isochoric modes). */
function applyThermostat(targetT: number, dt: number) {
  if (particles.length === 0) return;
  let ke = 0;
  for (const p of particles) {
    ke += 0.5 * p.mass * p.velocity.lengthSquared();
  }
  const currentT = (2 * ke) / (3 * particles.length * SIM_K);
  if (currentT < 1e-4) return;

  // Relaxation time ~0.18s gives smooth thermal response while preserving fluctuations
  const tau = 0.18;
  const lambdaSq = Math.max(0.25, 1 + (dt / tau) * (targetT / currentT - 1));
  const scale = Math.sqrt(lambdaSq);
  for (const p of particles) {
    p.velocity.scale(scale, p.velocity);
  }
}

/** Enforce specular boundary reflection and accumulate exact wall impulse Δp = 2m|v⊥|. */
function resolveWallCollisions(): { impulse: number; hits: number } {
  const radius = computeParticleRadius(particleMass.value);
  const half = boxSize.value / 2 - radius;
  const cy = getChamberCenterY();
  const minY = cy - half;
  const maxY = cy + half;

  let impulse = 0;
  let hits = 0;

  for (const p of particles) {
    // +X wall (index 0)
    if (p.position.x > half) {
      p.position.x = half;
      const vn = Math.abs(p.velocity.x);
      p.velocity.x = -vn;
      impulse += 2 * p.mass * vn;
      hits++;
      wallFlashLevels[0] = Math.min(1, wallFlashLevels[0]! + 0.18);
    } else if (p.position.x < -half) {
      // -X wall (index 1)
      p.position.x = -half;
      const vn = Math.abs(p.velocity.x);
      p.velocity.x = vn;
      impulse += 2 * p.mass * vn;
      hits++;
      wallFlashLevels[1] = Math.min(1, wallFlashLevels[1]! + 0.18);
    }

    // +Y wall (index 2)
    if (p.position.y > maxY) {
      p.position.y = maxY;
      const vn = Math.abs(p.velocity.y);
      p.velocity.y = -vn;
      impulse += 2 * p.mass * vn;
      hits++;
      wallFlashLevels[2] = Math.min(1, wallFlashLevels[2]! + 0.18);
    } else if (p.position.y < minY) {
      // -Y wall (index 3)
      p.position.y = minY;
      const vn = Math.abs(p.velocity.y);
      p.velocity.y = vn;
      impulse += 2 * p.mass * vn;
      hits++;
      wallFlashLevels[3] = Math.min(1, wallFlashLevels[3]! + 0.18);
    }

    // +Z wall (index 4)
    if (p.position.z > half) {
      p.position.z = half;
      const vn = Math.abs(p.velocity.z);
      p.velocity.z = -vn;
      impulse += 2 * p.mass * vn;
      hits++;
      wallFlashLevels[4] = Math.min(1, wallFlashLevels[4]! + 0.18);
    } else if (p.position.z < -half) {
      // -Z wall (index 5)
      p.position.z = -half;
      const vn = Math.abs(p.velocity.z);
      p.velocity.z = vn;
      impulse += 2 * p.mass * vn;
      hits++;
      wallFlashLevels[5] = Math.min(1, wallFlashLevels[5]! + 0.18);
    }
  }

  return { impulse, hits };
}

/** Step physics simulation forward by one fixed animation frame. */
function stepSimulation() {
  if (!world || isPaused.value || isLoadingAssets.value) return;

  const frameDt = FIXED_DT * timeScale.value;
  const subDt = frameDt / SUBSTEPS;

  // Save adiabatic energy reference before substeps to prevent solver drift
  let preKe = 0;
  if (processMode.value === "adiabatic") {
    for (const p of particles) preKe += 0.5 * p.mass * p.velocity.lengthSquared();
  } else {
    applyThermostat(targetTemperature.value, frameDt);
  }

  let frameImpulse = 0;
  let frameHits = 0;

  for (let s = 0; s < SUBSTEPS; s++) {
    world.step(subDt);
    const col = resolveWallCollisions();
    frameImpulse += col.impulse;
    frameHits += col.hits;
  }

  // Keep isolated adiabatic gas strictly energy-conserving against GS contact noise
  if (processMode.value === "adiabatic" && preKe > 1e-4) {
    let postKe = 0;
    for (const p of particles) postKe += 0.5 * p.mass * p.velocity.lengthSquared();
    if (postKe > 1e-4) {
      const fix = Math.sqrt(preKe / postKe);
      for (const p of particles) p.velocity.scale(fix, p.velocity);
    }
  }

  // Record wall impulse into rolling window for physical collision pressure
  collisionSamples.push({ dt: frameDt, impulse: frameImpulse, hits: frameHits });
  let totalWindowDt = 0;
  let totalImpulse = 0;
  let totalHits = 0;
  for (let i = collisionSamples.length - 1; i >= 0; i--) {
    const sample = collisionSamples[i]!;
    totalWindowDt += sample.dt;
    totalImpulse += sample.impulse;
    totalHits += sample.hits;
    if (totalWindowDt >= PRESSURE_WINDOW_SEC) {
      collisionSamples.splice(0, i);
      break;
    }
  }

  const area = 6 * boxSize.value * boxSize.value;
  if (totalWindowDt > 0 && area > 0) {
    currentMeasuredPressure = totalImpulse / (area * totalWindowDt);
    currentCollisionRate = totalHits / totalWindowDt;
  }

  simTime += frameDt;
  frameCount++;

  measureAndUpdateHUD();

  // Log data periodically (~6 Hz)
  if (frameCount % 10 === 0) {
    logFrame();
  }

  // Real-time throttled chart redraw (~15 Hz)
  if (frameCount % 4 === 0) {
    updateChart(false);
  }

  // Redraw analog pressure dial ~10 Hz
  const now = performance.now();
  if (now - lastPressureGaugeRedraw > 100) {
    drawPressureGaugeCanvas(currentMeasuredPressure, currentIdealPressure);
    lastPressureGaugeRedraw = now;
  }
}

function measureAndUpdateHUD() {
  const n = Math.max(1, particles.length);
  let ke = 0;
  let sumSpeed = 0;
  for (const p of particles) {
    const v2 = p.velocity.lengthSquared();
    ke += 0.5 * p.mass * v2;
    sumSpeed += Math.sqrt(v2);
  }
  currentKineticEnergy = ke;
  currentAvgSpeed = sumSpeed / n;
  const temp = (2 * (ke / n)) / (3 * SIM_K);
  measuredTempDisplay.value = temp;
  currentRmsSpeed = Math.sqrt((3 * SIM_K * Math.max(temp, 0)) / particleMass.value);

  const vol = currentVolume.value;
  currentIdealPressure = vol > 0 ? (n * SIM_K * temp) / vol : 0;
  currentKineticPressure = vol > 0 ? (2 * ke) / (3 * vol) : 0;

  const nkT = n * SIM_K * Math.max(temp, 1e-4);
  const ratio = nkT > 0 ? (currentMeasuredPressure * vol) / nkT : 0;

  liveData.time = simTime.toFixed(2);
  liveData.pressureMeasured = currentMeasuredPressure.toFixed(2);
  liveData.pressureIdeal = currentIdealPressure.toFixed(2);
  liveData.temperature = temp.toFixed(1);
  liveData.volume = vol.toFixed(0);
  liveData.vRms = currentRmsSpeed.toFixed(2);
  liveData.kineticEnergy = ke.toFixed(0);
  liveData.collisionRate = currentCollisionRate.toFixed(0);
  liveData.pvOverNkT = ratio.toFixed(3);

  updateThermalPlateVisual(temp);
}

function syncParticleMeshes() {
  if (!particleMesh) return;
  const vRef = Math.max(currentRmsSpeed, 1.0);

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i]!;
    dummyObj.position.set(p.position.x, p.position.y, p.position.z);
    dummyObj.updateMatrix();
    particleMesh.setMatrixAt(i, dummyObj.matrix);

    const speed = p.velocity.length();
    setParticleColorBySpeed(speed / vRef, tmpColor);
    particleMesh.setColorAt(i, tmpColor);
  }
  particleMesh.instanceMatrix.needsUpdate = true;
  if (particleMesh.instanceColor) {
    particleMesh.instanceColor.needsUpdate = true;
  }

  // Update sampled velocity vector arrows if visible
  if (showVectors.value && velocityArrowGroup) {
    velocityArrowGroup.visible = true;
    const count = Math.min(MAX_VECTOR_ARROWS, particles.length);
    for (let i = 0; i < MAX_VECTOR_ARROWS; i++) {
      const arrow = velocityArrows[i]!;
      if (i >= count) {
        arrow.visible = false;
        continue;
      }
      const p = particles[i]!;
      const speed = p.velocity.length();
      if (speed < 0.05) {
        arrow.visible = false;
        continue;
      }
      arrow.visible = true;
      tmpPos.set(p.position.x, p.position.y, p.position.z);
      tmpDir.set(p.velocity.x, p.velocity.y, p.velocity.z).normalize();
      arrow.position.copy(tmpPos);
      arrow.setDirection(tmpDir);
      arrow.setLength(Math.min(2.6, Math.max(0.55, (speed / vRef) * 1.1)), 0.36, 0.2);
      setParticleColorBySpeed(speed / vRef, tmpColor);
      arrow.setColor(tmpColor);
    }
  } else if (velocityArrowGroup) {
    velocityArrowGroup.visible = false;
  }

  // Fade wall collision impact glow smoothly
  for (let i = 0; i < 6; i++) {
    wallFlashLevels[i] = Math.max(0, wallFlashLevels[i]! * 0.88);
    const mat = glassFaceMats[i];
    if (!mat) continue;
    const flash = showWallGlow.value ? wallFlashLevels[i]! : 0;
    mat.opacity = 0.065 + flash * 0.22;
    mat.emissiveIntensity = 0.04 + flash * 0.65;
    mat.emissive.setHex(flash > 0.35 ? 0xfbbf24 : 0x38bdf8);
  }
}

// --- Render Loop ---
function animate() {
  animFrameId = requestAnimationFrame(animate);
  stepSimulation();
  syncParticleMeshes();
  if (controls) controls.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// --- UI Handlers ---
function togglePause() {
  isPaused.value = !isPaused.value;
  if (isPaused.value) {
    updateChart(true);
    drawPressureGaugeCanvas(currentMeasuredPressure, currentIdealPressure);
  }
}

function toggleVectors() {
  showVectors.value = !showVectors.value;
  if (velocityArrowGroup) velocityArrowGroup.visible = showVectors.value;
}

function selectGasSpecies(mass: number) {
  particleMass.value = mass;
  onMassChange();
}

function onProcessModeChange() {
  refVolume.value = currentVolume.value;
  refTemperature.value = measuredTempDisplay.value;
  refPressure.value = currentIdealPressure;
  if (processMode.value !== "adiabatic") {
    targetTemperature.value = Math.min(
      1000,
      Math.max(50, Math.round(measuredTempDisplay.value / 10) * 10)
    );
  }
  updateChart(true);
}

function onTemperatureInput() {
  if (processMode.value === "adiabatic") return;
  refTemperature.value = targetTemperature.value;
  refPressure.value = (particles.length * SIM_K * targetTemperature.value) / currentVolume.value;
  if (isPaused.value && particles.length > 0) {
    // Immediate visual feedback even when paused
    applyThermostat(targetTemperature.value, 0.25);
    measureAndUpdateHUD();
    syncParticleMeshes();
  }
  logFrame();
  updateChart(true);
}

function onVolumeInput() {
  const newSize = boxSize.value;
  const oldSize = prevBoxSize;
  if (Math.abs(newSize - oldSize) < 1e-4) return;

  const oldVol = Math.pow(oldSize, 3);
  const newVol = Math.pow(newSize, 3);
  const oldCy = tileTopY + PEDESTAL_HEIGHT + oldSize / 2;
  const newCy = tileTopY + PEDESTAL_HEIGHT + newSize / 2;
  const posRatio = newSize / oldSize;

  // Rescale particle coordinates smoothly with the moving container walls
  for (const p of particles) {
    p.position.x *= posRatio;
    p.position.y = newCy + (p.position.y - oldCy) * posRatio;
    p.position.z *= posRatio;

    // Reversible adiabatic law: T * V^(gamma - 1) = const => v ∝ V^(-1/3) = (oldL / newL)
    if (processMode.value === "adiabatic") {
      p.velocity.scale(oldSize / newSize, p.velocity);
    }
  }

  prevBoxSize = newSize;
  updateChamberVisuals();
  resolveWallCollisions();

  if (oldVol > 0 && newVol > 0) {
    measureAndUpdateHUD();
    syncParticleMeshes();
    drawPressureGaugeCanvas(currentMeasuredPressure, currentIdealPressure);
    logFrame();
    updateChart(true);
  }
}

function onMassChange() {
  const newMass = particleMass.value;
  const newRadius = computeParticleRadius(newMass);

  // Update body masses & visual mesh geometry without losing spatial state
  for (const p of particles) {
    const oldMass = p.mass;
    p.mass = newMass;
    p.updateMassProperties();
    // Preserve current temperature when switching species: v_new = v_old * sqrt(m_old / m_new)
    if (oldMass > 0) {
      p.velocity.scale(Math.sqrt(oldMass / newMass), p.velocity);
    }
    if (p.shapes[0] instanceof CANNON.Sphere) {
      p.shapes[0].radius = newRadius;
      p.updateBoundingRadius();
    }
  }

  if (particleMesh && scene) {
    particleMesh.geometry.dispose();
    particleMesh.geometry = new THREE.SphereGeometry(newRadius, 12, 10);
  }

  measureAndUpdateHUD();
  syncParticleMeshes();
  updateChart(true);
}

function onCollisionModeToggle() {
  for (const p of particles) {
    p.collisionResponse = enableParticleCollisions.value;
  }
}

// --- Data Logging ---
function logFrame() {
  const n = particles.length;
  const vol = currentVolume.value;
  const temp = measuredTempDisplay.value;
  const nkT = n * SIM_K * Math.max(temp, 1e-4);

  logs.value.push({
    time: Number(simTime.toFixed(2)),
    processMode: processMode.value,
    particleCount: n,
    particleMass: Number(particleMass.value.toFixed(2)),
    boxSize: Number(boxSize.value.toFixed(2)),
    volume: Number(vol.toFixed(2)),
    temperature: Number(temp.toFixed(2)),
    targetTemperature: Number(targetTemperature.value.toFixed(2)),
    pressureMeasured: Number(currentMeasuredPressure.toFixed(3)),
    pressureIdeal: Number(currentIdealPressure.toFixed(3)),
    pressureKinetic: Number(currentKineticPressure.toFixed(3)),
    kineticEnergy: Number(currentKineticEnergy.toFixed(2)),
    vRms: Number(currentRmsSpeed.toFixed(3)),
    vAvg: Number(currentAvgSpeed.toFixed(3)),
    collisionRate: Number(currentCollisionRate.toFixed(1)),
    pvOverNkT: Number((nkT > 0 ? (currentMeasuredPressure * vol) / nkT : 0).toFixed(4)),
  });

  if (logs.value.length > MAX_LOGS) {
    logs.value.shift();
  }
}

function clearLogs() {
  logs.value = [];
}

function clearLogsAndChart() {
  clearLogs();
  logFrame();
  updateChart(true);
}

// --- Chart.js Setup & Real-Time Updates ---
function initChart() {
  if (!chartCanvasRef.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  const mode = selectedChartType.value;
  lastChartMode = mode;

  const isLinearX = mode === "PV" || mode === "PT";
  const scales: Record<string, unknown> = {
    x: {
      type: isLinearX ? "linear" : "category",
      title: { display: true, text: ui.value.chartSpeedAxis, font: { size: 11 } },
      ticks: { font: { size: 10 }, maxTicksLimit: isLinearX ? 7 : 8 },
    },
    y: {
      type: "linear",
      beginAtZero: true,
      title: { display: true, text: ui.value.chartParticleCountAxis, font: { size: 11 } },
      ticks: { font: { size: 10 } },
    },
  };
  if (mode === "timeSeries") {
    scales.y1 = {
      type: "linear",
      position: "right",
      beginAtZero: true,
      grid: { drawOnChartArea: false },
      title: { display: true, text: ui.value.chartTempAxis, font: { size: 11 } },
      ticks: { font: { size: 10 } },
    };
  }

  chartInstance = new Chart(chartCanvasRef.value, {
    type: "line",
    data: { labels: [], datasets: [] },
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
      },
      scales: scales as any,
    },
  });
}

function updateChart(force: boolean) {
  if (!force && isPaused.value) return;

  const mode = selectedChartType.value;
  if (!chartInstance || lastChartMode !== mode) {
    initChart();
  }
  if (!chartInstance) return;

  if (mode === "speedDist") {
    const temp = Math.max(10, measuredTempDisplay.value);
    const m = Math.max(0.1, particleMass.value);
    const vRms = Math.sqrt((3 * SIM_K * temp) / m);
    const maxV = Math.max(10, Math.ceil((vRms * 2.5) / 5) * 5);
    const binCount = 16;
    const binWidth = maxV / binCount;
    const counts = new Array<number>(binCount).fill(0);

    for (const p of particles) {
      const s = p.velocity.length();
      const idx = Math.min(binCount - 1, Math.floor(s / binWidth));
      counts[idx] = (counts[idx] ?? 0) + 1;
    }

    const centers: number[] = [];
    const theory: number[] = [];
    const prefactor =
      particles.length *
      binWidth *
      4 *
      Math.PI *
      Math.pow(m / (2 * Math.PI * SIM_K * temp), 1.5);

    for (let i = 0; i < binCount; i++) {
      const v = (i + 0.5) * binWidth;
      centers.push(Number(v.toFixed(1)));
      const fv = prefactor * v * v * Math.exp((-m * v * v) / (2 * SIM_K * temp));
      theory.push(Number(fv.toFixed(2)));
    }

    chartInstance.data = {
      labels: centers,
      datasets: [
        {
          label: ui.value.chartMeasuredN,
          data: counts,
          borderColor: "#0ea5e9",
          backgroundColor: "rgba(14, 165, 233, 0.30)",
          fill: true,
          tension: 0.2,
          pointRadius: 2,
          borderWidth: 2,
        },
        {
          label: ui.value.chartMaxwellBoltzmann,
          data: theory,
          borderColor: "#f59e0b",
          borderDash: [5, 4],
          fill: false,
          tension: 0.35,
          pointRadius: 0,
          borderWidth: 2,
        },
      ],
    };

    chartInstance.options.scales = {
      x: {
        type: "category",
        title: { display: true, text: ui.value.chartSpeedAxis, font: { size: 11 } },
        ticks: { font: { size: 9 }, maxTicksLimit: 8 },
      },
      y: {
        beginAtZero: true,
        title: { display: true, text: ui.value.chartParticleCountAxis, font: { size: 11 } },
        ticks: { font: { size: 10 } },
      },
    };
  } else if (mode === "timeSeries") {
    const recent = logs.value.slice(-160);
    chartInstance.data = {
      labels: recent.map((l) => l.time),
      datasets: [
        {
          label: "P_meas (Pa)",
          data: recent.map((l) => l.pressureMeasured),
          borderColor: "#10b981",
          backgroundColor: "rgba(16, 185, 129, 0.12)",
          tension: 0.15,
          pointRadius: 0,
          borderWidth: 2,
          yAxisID: "y",
        },
        {
          label: "P_ideal (Pa)",
          data: recent.map((l) => l.pressureIdeal),
          borderColor: "#0284c7",
          borderDash: [4, 4],
          tension: 0.15,
          pointRadius: 0,
          borderWidth: 1.5,
          yAxisID: "y",
        },
        {
          label: "T (K)",
          data: recent.map((l) => l.temperature),
          borderColor: "#ef4444",
          tension: 0.15,
          pointRadius: 0,
          borderWidth: 1.5,
          yAxisID: "y1",
        },
      ],
    };

    chartInstance.options.scales = {
      x: {
        type: "category",
        title: { display: true, text: ui.value.chartTimeAxis, font: { size: 11 } },
        ticks: { font: { size: 9 }, maxTicksLimit: 6 },
      },
      y: {
        type: "linear",
        position: "left",
        beginAtZero: true,
        title: { display: true, text: ui.value.chartPressureAxis, font: { size: 11 } },
        ticks: { font: { size: 10 } },
      },
      y1: {
        type: "linear",
        position: "right",
        beginAtZero: true,
        grid: { drawOnChartArea: false },
        title: { display: true, text: ui.value.chartTempAxis, font: { size: 11 } },
        ticks: { font: { size: 10 } },
      },
    };
  } else if (mode === "PV") {
    const recent = logs.value.slice(-240);
    const pts = recent.map((l) => ({ x: l.volume, y: l.pressureMeasured }));

    // Theoretical curve (Isotherm or Adiabat) anchored at reference state
    const curvePts: Array<{ x: number; y: number }> = [];
    const vMin = Math.pow(6, 3);
    const vMax = Math.pow(18, 3);
    const v0 = Math.max(vMin, refVolume.value);
    const p0 =
      processMode.value === "adiabatic"
        ? Math.max(0.1, refPressure.value)
        : (particles.length * SIM_K * Math.max(10, targetTemperature.value)) / v0;

    for (let i = 0; i <= 24; i++) {
      const v = vMin + ((vMax - vMin) * i) / 24;
      const y =
        processMode.value === "adiabatic"
          ? p0 * Math.pow(v0 / v, GAMMA)
          : (particles.length * SIM_K * Math.max(10, targetTemperature.value)) / v;
      curvePts.push({ x: Number(v.toFixed(0)), y: Number(y.toFixed(2)) });
    }

    chartInstance.data = {
      labels: [],
      datasets: [
        {
          label: ui.value.chartMeasuredPV,
          data: pts,
          borderColor: "#10b981",
          backgroundColor: "rgba(16, 185, 129, 0.7)",
          showLine: false,
          pointRadius: 2.5,
        },
        {
          label:
            processMode.value === "adiabatic"
              ? ui.value.chartAdiabat
              : ui.value.chartIsotherm,
          data: curvePts,
          borderColor: "#f59e0b",
          borderDash: [5, 4],
          showLine: true,
          pointRadius: 0,
          borderWidth: 2,
        },
      ],
    };

    chartInstance.options.scales = {
      x: {
        type: "linear",
        min: 0,
        title: { display: true, text: ui.value.chartVolumeAxis, font: { size: 11 } },
        ticks: { font: { size: 10 } },
      },
      y: {
        type: "linear",
        beginAtZero: true,
        title: { display: true, text: ui.value.chartPressurePAxis, font: { size: 11 } },
        ticks: { font: { size: 10 } },
      },
    };
  } else {
    // PT: Pressure vs Temperature (Gay-Lussac's Law)
    const recent = logs.value.slice(-240);
    const pts = recent.map((l) => ({ x: l.temperature, y: l.pressureMeasured }));
    const vol = Math.max(1, currentVolume.value);
    const n = particles.length;
    const linePts = [
      { x: 0, y: 0 },
      { x: 1050, y: Number(((n * SIM_K * 1050) / vol).toFixed(2)) },
    ];

    chartInstance.data = {
      labels: [],
      datasets: [
        {
          label: ui.value.chartMeasuredPT,
          data: pts,
          borderColor: "#0ea5e9",
          backgroundColor: "rgba(14, 165, 233, 0.7)",
          showLine: false,
          pointRadius: 2.5,
        },
        {
          label: ui.value.chartIdealPT,
          data: linePts,
          borderColor: "#f97316",
          borderDash: [5, 4],
          showLine: true,
          pointRadius: 0,
          borderWidth: 2,
        },
      ],
    };

    chartInstance.options.scales = {
      x: {
        type: "linear",
        min: 0,
        max: 1050,
        title: { display: true, text: ui.value.chartTempTAxis, font: { size: 11 } },
        ticks: { font: { size: 10 } },
      },
      y: {
        type: "linear",
        beginAtZero: true,
        title: { display: true, text: ui.value.chartPressurePAxis, font: { size: 11 } },
        ticks: { font: { size: 10 } },
      },
    };
  }

  chartInstance.update("none");
}

// --- CSV Exports ---
function downloadCSV(filename: string, content: string) {
  if (!import.meta.client) return;
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function exportLogsToCSV() {
  const headers = [
    "time_s",
    "process_mode",
    "particle_count",
    "particle_mass_u",
    "box_size_m",
    "volume_m3",
    "temperature_K",
    "target_temperature_K",
    "pressure_measured_Pa",
    "pressure_ideal_Pa",
    "pressure_kinetic_Pa",
    "kinetic_energy_J",
    "v_rms_mps",
    "v_avg_mps",
    "collision_rate_Hz",
    "pv_over_nkt",
  ];
  const rows = logs.value.map((l) =>
    [
      l.time,
      l.processMode,
      l.particleCount,
      l.particleMass,
      l.boxSize,
      l.volume,
      l.temperature,
      l.targetTemperature,
      l.pressureMeasured,
      l.pressureIdeal,
      l.pressureKinetic,
      l.kineticEnergy,
      l.vRms,
      l.vAvg,
      l.collisionRate,
      l.pvOverNkT,
    ].join(",")
  );
  downloadCSV("ideal_gas_simulation_data.csv", [headers.join(","), ...rows].join("\n"));
}

function exportChartData() {
  if (!chartInstance) return;
  const mode = selectedChartType.value;

  if (mode === "speedDist") {
    const labels = (chartInstance.data.labels || []) as number[];
    const measured = (chartInstance.data.datasets[0]?.data || []) as number[];
    const theory = (chartInstance.data.datasets[1]?.data || []) as number[];
    const rows = labels.map((v, i) => `${v},${measured[i] ?? 0},${theory[i] ?? 0}`);
    downloadCSV(
      "ideal_gas_chart_speed_distribution.csv",
      ["speed_bin_center_mps,measured_count,maxwell_boltzmann_theory", ...rows].join("\n")
    );
  } else if (mode === "timeSeries") {
    const labels = (chartInstance.data.labels || []) as number[];
    const pMeas = (chartInstance.data.datasets[0]?.data || []) as number[];
    const pIdeal = (chartInstance.data.datasets[1]?.data || []) as number[];
    const temp = (chartInstance.data.datasets[2]?.data || []) as number[];
    const rows = labels.map(
      (t, i) => `${t},${pMeas[i] ?? 0},${pIdeal[i] ?? 0},${temp[i] ?? 0}`
    );
    downloadCSV(
      "ideal_gas_chart_time_series.csv",
      ["time_s,pressure_measured_Pa,pressure_ideal_Pa,temperature_K", ...rows].join("\n")
    );
  } else {
    const pts = (chartInstance.data.datasets[0]?.data || []) as Array<{ x: number; y: number }>;
    const header =
      mode === "PV" ? "volume_m3,pressure_measured_Pa" : "temperature_K,pressure_measured_Pa";
    const rows = pts.map((pt) => `${pt.x},${pt.y}`);
    downloadCSV(`ideal_gas_chart_${mode}.csv`, [header, ...rows].join("\n"));
  }
}

// --- Lifecycle ---
onMounted(async () => {
  if (!import.meta.client) return;
  sidebarWidth.value = clampSidebarWidth(sidebarWidth.value);

  initThree();
  initOrbitControls();
  initPhysics();
  initChart();

  window.addEventListener("resize", handleResize);
  window.addEventListener("mousemove", onWindowMouseMove);
  window.addEventListener("mouseup", stopResize);

  await loadPolyforkAssets();
  resetSimulation();
  animate();
});

onBeforeUnmount(() => {
  if (animFrameId !== null) {
    cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }

  window.removeEventListener("resize", handleResize);
  window.removeEventListener("mousemove", onWindowMouseMove);
  window.removeEventListener("mouseup", stopResize);
  stopResize();

  // Dispose loaded Polyfork models
  for (const m of loadedModels) {
    m.dispose();
  }
  loadedModels.length = 0;

  // Dispose Three.js scene resources
  if (scene) {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) mat?.dispose();
      }
    });
  }
  if (gaugeTexture) {
    gaugeTexture.dispose();
    gaugeTexture = null;
  }
  if (controls) {
    controls.dispose();
    controls = null;
  }
  if (renderer) {
    renderer.dispose();
    renderer = null;
  }
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
});
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, 0.35);
  border-radius: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(148, 163, 184, 0.6);
}
</style>
