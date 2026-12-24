<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- Left / Top: 3D Simulation Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden bg-sky-100 shrink-0 lg:shrink"
    >
      <canvas ref="canvasRef" class="block h-full w-full outline-none touch-none"></canvas>

      <!-- Lightweight Asset Loading Overlay -->
      <div
        v-if="isLoadingAssets"
        class="absolute inset-0 z-20 flex items-center justify-center bg-base-100/75 backdrop-blur-sm"
      >
        <div
          class="flex items-center gap-3 rounded-xl bg-base-100 px-5 py-3 shadow-lg border border-base-300"
        >
          <span class="loading loading-spinner loading-md text-primary"></span>
          <span class="font-medium text-sm">{{ ui.loadingAssets }}</span>
        </div>
      </div>

      <!-- Top Overlay Bar (HUD + Quick View Toggles) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Overlay HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/78 text-white backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs md:text-sm shadow-lg border border-white/10 space-y-0.5 min-w-0 sm:min-w-[230px] max-w-[60%] sm:max-w-none"
        >
          <div class="font-bold text-cyan-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 truncate">
            <Icon name="lucide:waves" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div>
            {{ ui.hudStatus }}
            <span :class="statusColorClass" class="font-semibold">{{
              simulationStatus
            }}</span>
          </div>
          <div>{{ ui.hudRegime }} <span class="text-amber-300 font-semibold">{{ dampingRegime }}</span></div>
          <div>{{ ui.hudTime }} {{ currentData.time.toFixed(2) }} s</div>
          <div>{{ ui.hudPosition }} {{ currentData.position.toFixed(3) }} m</div>
          <div>{{ ui.hudVelocity }} {{ currentData.velocity.toFixed(3) }} m/s</div>
          <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
            <div class="text-sky-300">
              T<sub>0</sub> = 2π√(m/k): {{ naturalPeriod.toFixed(3) }} s
            </div>
            <div v-if="dampedPeriod !== null" class="text-violet-300">
              {{ ui.hudDampedPeriod }}: {{ dampedPeriod.toFixed(3) }} s
            </div>
            <div class="text-emerald-300">
              T<sub>meas</sub>:
              {{ measuredPeriod !== null ? measuredPeriod.toFixed(3) + " s" : "—" }}
            </div>
            <div class="text-amber-200">
              {{ ui.hudDampingRatio }}: {{ dampingRatio.toFixed(3) }}
            </div>
          </div>
        </div>

        <!-- Top Right Quick View Toggles -->
        <div class="flex items-center flex-wrap justify-end gap-1 sm:gap-2 pointer-events-auto max-w-[40%] sm:max-w-none">
          <button
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showVectors
                ? 'btn-primary border-primary'
                : 'bg-base-100/80 border-base-300 hover:bg-base-200'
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
              showWaveTrail
                ? 'btn-secondary border-secondary'
                : 'bg-base-100/80 border-base-300 hover:bg-base-200'
            "
            :title="ui.toggleWaveTitle"
            @click="toggleWaveTrail"
          >
            <Icon name="lucide:activity" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.toggleWave }}</span>
          </button>
          <button
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showMarkers
                ? 'btn-accent border-accent'
                : 'bg-base-100/80 border-base-300 hover:bg-base-200'
            "
            :title="ui.toggleMarkersTitle"
            @click="toggleMarkers"
          >
            <Icon name="lucide:ruler" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.toggleMarkers }}</span>
          </button>
          <button
            class="btn btn-circle btn-ghost btn-xs sm:btn-md text-primary-focus bg-base-100/80 backdrop-blur hover:bg-base-200 shadow transition-all"
            :title="ui.helpCreditsTitle"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:help-circle" class="h-4 w-4 sm:h-6 sm:w-6" />
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <!-- Non-blocking Asset Fallback Notice -->
        <div
          v-if="assetLoadError"
          class="alert alert-warning py-1.5 px-2.5 sm:py-2 sm:px-3 text-[11px] sm:text-xs max-w-sm shadow pointer-events-auto"
        >
          <Icon name="lucide:alert-triangle" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
          <span>{{ ui.assetFallback }}</span>
        </div>

        <!-- Vector Legend (Bottom Right) -->
        <div
          v-if="showVectors"
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-white backdrop-blur-sm px-2.5 py-1 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] font-mono shadow border border-white/10 flex flex-wrap gap-x-2.5 sm:gap-x-3 gap-y-0.5 sm:gap-y-1"
        >
          <span class="flex items-center gap-1 sm:gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-emerald-400"></span>
            {{ ui.legendVel }}
          </span>
          <span class="flex items-center gap-1 sm:gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-400"></span>
            F<sub>s</sub> {{ ui.legendSpring }}
          </span>
          <span class="flex items-center gap-1 sm:gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-violet-400"></span>
            F<sub>d</sub> {{ ui.legendDamping }}
          </span>
          <span class="flex items-center gap-1 sm:gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-rose-500"></span>
            {{ ui.legendAccel }}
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
                  1. 虎克定律與運動方程式
                </h4>
                <p>
                  質量為 <MathLatex formula="m" /> 的滑車連接至彈性係數為
                  <MathLatex formula="k" /> 的彈簧，並受線性黏滯阻尼
                  <MathLatex formula="c" /> 作用時，遵守：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 space-y-2 overflow-x-auto">
                  <MathLatex
                    formula="F_{\text{net}} = F_s + F_d = -k x - c v"
                    :inline="false"
                  />
                  <MathLatex
                    formula="m\ddot{x} + c\dot{x} + k x = 0"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  當 <MathLatex formula="c = 0" /> 時，回復力恆指向平衡位置（<MathLatex formula="x = 0" />），
                  產生振幅為 <MathLatex formula="A = \sqrt{x_0^2 + (v_0/\omega_0)^2}" /> 的純簡諧運動。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. 自然頻率、週期與阻尼比
                </h4>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 space-y-2 overflow-x-auto">
                  <MathLatex
                    formula="\omega_0 = \sqrt{\frac{k}{m}}, \quad T_0 = 2\pi\sqrt{\frac{m}{k}}"
                    :inline="false"
                  />
                  <MathLatex
                    formula="\zeta = \frac{c}{2\sqrt{km}}, \quad T_d = \frac{2\pi}{\omega_0\sqrt{1-\zeta^2}} \;\;(0 < \zeta < 1)"
                    :inline="false"
                  />
                </div>
                <ul class="list-disc ml-6 space-y-1 text-xs">
                  <li><strong>無阻尼 (<MathLatex formula="\zeta = 0" />)：</strong> 振幅恆定，力學能守恆。</li>
                  <li><strong>欠阻尼 (<MathLatex formula="0 < \zeta < 1" />)：</strong> 振幅呈指數衰減並持續振盪；相空間軌跡向內螺旋收斂。</li>
                  <li><strong>臨界阻尼 (<MathLatex formula="\zeta = 1" />)：</strong> 以最快速度回到平衡點且不產生過衝。</li>
                  <li><strong>過阻尼 (<MathLatex formula="\zeta > 1" />)：</strong> 緩慢指數衰減，不會發生振盪。</li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. 力學能轉換
                </h4>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="E = K + U = \frac{1}{2}mv^2 + \frac{1}{2}kx^2"
                    :inline="false"
                  />
                </div>
                <p>
                  能量在彈性位能 <MathLatex formula="U" />（端點處最大）與動能
                  <MathLatex formula="K" />（平衡點處最大）之間持續互換。當存在阻尼
                  <MathLatex formula="c > 0" /> 時，總能量以
                  <MathLatex formula="\dot{E} = -cv^2 \le 0" /> 的速率耗散。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">4. 3D 實驗室觀察重點</h4>
                <ul class="list-disc ml-6 space-y-1.5 text-xs">
                  <li>
                    <strong>即時 3D 波形帶：</strong> 從振盪滑車後方描繪
                    <MathLatex formula="x(t)" /> 軌跡，可直觀看到正弦波與阻尼衰減。
                  </li>
                  <li>
                    <strong>螺旋彈簧：</strong> 線徑粗細反映彈性係數
                    <MathLatex formula="k" />；顏色從藍灰（中性）轉為琥珀／紅色（伸長）或青色（壓縮）。
                  </li>
                  <li>
                    <strong>氣軌尺規：</strong> 滑車上的指針直接對應翡翠綠零點標記，讀取位移
                    <MathLatex formula="x" />（公尺）。
                  </li>
                </ul>
              </section>
            </template>
            <template v-else>
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. Hooke's Law &amp; Equation of Motion
                </h4>
                <p>
                  A glider of mass <MathLatex formula="m" /> attached to a spring
                  of stiffness <MathLatex formula="k" /> with linear viscous
                  damping <MathLatex formula="c" /> obeys:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 space-y-2 overflow-x-auto">
                  <MathLatex
                    formula="F_{\text{net}} = F_s + F_d = -k x - c v"
                    :inline="false"
                  />
                  <MathLatex
                    formula="m\ddot{x} + c\dot{x} + k x = 0"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  When <MathLatex formula="c = 0" />, the restoring force always
                  points back toward equilibrium (<MathLatex formula="x = 0" />),
                  producing pure sinusoidal motion with amplitude
                  <MathLatex formula="A = \sqrt{x_0^2 + (v_0/\omega_0)^2}" />.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. Natural Frequency, Period &amp; Damping Ratio
                </h4>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 space-y-2 overflow-x-auto">
                  <MathLatex
                    formula="\omega_0 = \sqrt{\frac{k}{m}}, \quad T_0 = 2\pi\sqrt{\frac{m}{k}}"
                    :inline="false"
                  />
                  <MathLatex
                    formula="\zeta = \frac{c}{2\sqrt{km}}, \quad T_d = \frac{2\pi}{\omega_0\sqrt{1-\zeta^2}} \;\;(0 < \zeta < 1)"
                    :inline="false"
                  />
                </div>
                <ul class="list-disc ml-6 space-y-1 text-xs">
                  <li><strong>Undamped (<MathLatex formula="\zeta = 0" />):</strong> Constant amplitude and conserved energy.</li>
                  <li><strong>Underdamped (<MathLatex formula="0 < \zeta < 1" />):</strong> Oscillates with exponentially decaying envelope; phase portrait spirals inward.</li>
                  <li><strong>Critically damped (<MathLatex formula="\zeta = 1" />):</strong> Fastest return to equilibrium without overshooting.</li>
                  <li><strong>Overdamped (<MathLatex formula="\zeta > 1" />):</strong> Sluggish exponential decay with no oscillation.</li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. Mechanical Energy Exchange
                </h4>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="E = K + U = \frac{1}{2}mv^2 + \frac{1}{2}kx^2"
                    :inline="false"
                  />
                </div>
                <p>
                  Energy swaps continuously between elastic potential energy
                  <MathLatex formula="U" /> (peaks at extremes) and kinetic energy
                  <MathLatex formula="K" /> (peaks at equilibrium). With damping
                  <MathLatex formula="c > 0" />, energy dissipates at rate
                  <MathLatex formula="\dot{E} = -cv^2 \le 0" />.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">4. Reading the 3D Lab</h4>
                <ul class="list-disc ml-6 space-y-1.5 text-xs">
                  <li>
                    <strong>Live 3D Wave Ribbon:</strong> Traces
                    <MathLatex formula="x(t)" /> backward from the oscillating
                    glider so you can directly see sine waves and damping decay.
                  </li>
                  <li>
                    <strong>Helical Coil Spring:</strong> Thickness reflects
                    spring constant <MathLatex formula="k" />; tint shifts from
                    slate-blue (neutral) toward amber/red (stretched) or cyan
                    (compressed).
                  </li>
                  <li>
                    <strong>Air-Track Ruler:</strong> Pointer needle on the sled
                    reads displacement <MathLatex formula="x" /> in meters relative
                    to the emerald zero marker.
                  </li>
                </ul>
              </section>
            </template>

            <section class="pt-2 border-t border-base-300">
              <h4 class="font-bold text-sm text-secondary mb-1.5">
                {{ ui.creditsTitle }}
              </h4>
              <p class="text-xs opacity-80 mb-2">
                {{ ui.creditsPrefix }} <code>.glb</code> models from
                <a
                  href="https://polyfork.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link link-primary"
                >Polyfork</a>
                under CC BY 4.0:
              </p>
              <ul class="list-disc ml-5 text-xs space-y-0.5 opacity-80">
                <li>
                  <a href="https://polyfork.dev/asset/timber-crate-ba0739" target="_blank" rel="noopener noreferrer" class="link">Timber Crate</a>
                  by Polyfork (588 tris)
                </li>
                <li>
                  <a href="https://polyfork.dev/asset/display-plinth-7360f7" target="_blank" rel="noopener noreferrer" class="link">Display Plinth</a>
                  by Polyfork (172 tris)
                </li>
                <li>
                  <a href="https://polyfork.dev/asset/lab-floor-tile-ad0da8" target="_blank" rel="noopener noreferrer" class="link">Lab Floor Tile</a>
                  by Polyfork (118 tris)
                </li>
                <li>
                  <a href="https://polyfork.dev/asset/lab-bench-740e7b" target="_blank" rel="noopener noreferrer" class="link">Lab Bench</a>
                  by Polyfork (594 tris)
                </li>
                <li>
                  <a href="https://polyfork.dev/asset/lab-stool-022713" target="_blank" rel="noopener noreferrer" class="link">Lab Stool</a>
                  by Polyfork (642 tris)
                </li>
                <li>
                  <a href="https://polyfork.dev/asset/oscilloscope-bench-station-495b09" target="_blank" rel="noopener noreferrer" class="link">Oscilloscope Bench Station</a>
                  by Polyfork (740 tris)
                </li>
                <li>
                  <a href="https://polyfork.dev/asset/gauge-and-valve-panel-f2164c" target="_blank" rel="noopener noreferrer" class="link">Gauge and Valve Panel</a>
                  by Polyfork (750 tris)
                </li>
                <li>
                  <a href="https://polyfork.dev/asset/teaching-board-7ba611" target="_blank" rel="noopener noreferrer" class="link">Teaching Board</a>
                  by Polyfork (382 tris)
                </li>
                <li>
                  <a href="https://polyfork.dev/asset/brass-and-glass-railing-e6a84e" target="_blank" rel="noopener noreferrer" class="link">Brass and Glass Railing Run</a>
                  by Polyfork (504 tris)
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

    <!-- Draggable Vertical Divider (Desktop only) -->
    <div
      class="hidden lg:flex w-2 h-full bg-base-300 hover:bg-primary cursor-col-resize items-center justify-center select-none transition-colors shadow-md shrink-0 z-20"
      :title="ui.resizeSidebar"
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
        class="px-4 py-2.5 lg:py-4 border-b border-base-300 font-bold text-base sm:text-lg bg-base-200 flex justify-between items-center gap-2"
      >
        <span class="flex items-center gap-2 truncate">
          <Icon name="lucide:sliders-horizontal" class="h-4 w-4 sm:h-5 sm:w-5 text-primary shrink-0" />
          <span class="truncate">{{ ui.sidebarTitle }}</span>
        </span>
        <div class="flex items-center gap-1 shrink-0">
          <button
            class="btn btn-ghost btn-xs"
            :title="ui.frontRulerView"
            @click="setFrontRulerView"
          >
            <Icon name="lucide:scan-line" class="h-4 w-4" />
          </button>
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

      <!-- Three Collapsible DaisyUI Panels (Desktop: all visible; Mobile: Tab-switched) -->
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
          <div class="collapse-content pt-3 lg:pt-0">
            <div class="flex flex-col gap-3 pt-1">
              <!-- Quick Physics Regime Presets -->
              <div class="flex flex-wrap gap-1">
                <button
                  class="btn btn-xs h-7 lg:h-6 min-h-0 btn-outline flex-1 min-w-[68px]"
                  @click="applyPreset('ideal')"
                >
                  {{ ui.presetIdeal }}
                </button>
                <button
                  class="btn btn-xs h-7 lg:h-6 min-h-0 btn-outline flex-1 min-w-[78px]"
                  @click="applyPreset('underdamped')"
                >
                  {{ ui.presetUnderdamped }}
                </button>
                <button
                  class="btn btn-xs h-7 lg:h-6 min-h-0 btn-outline flex-1 min-w-[68px]"
                  @click="applyPreset('critical')"
                >
                  {{ ui.presetCritical }}
                </button>
                <button
                  class="btn btn-xs h-7 lg:h-6 min-h-0 btn-outline flex-1 min-w-[78px]"
                  @click="applyPreset('overdamped')"
                >
                  {{ ui.presetOverdamped }}
                </button>
              </div>

              <!-- Mass (m) -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">{{ ui.massLabel }}</span>
                  <span class="label-text-alt font-mono font-bold text-primary">
                    {{ params.mass.toFixed(1) }} kg
                  </span>
                </label>
                <input
                  v-model.number="params.mass"
                  type="range"
                  min="0.2"
                  max="15.0"
                  step="0.2"
                  class="range range-sm lg:range-xs range-primary"
                  @input="onMassOrSpringChange"
                />
              </div>

              <!-- Spring Constant (k) -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">{{ ui.springConstantLabel }}</span>
                  <span class="label-text-alt font-mono font-bold text-secondary">
                    {{ params.k.toFixed(1) }} N/m
                  </span>
                </label>
                <input
                  v-model.number="params.k"
                  type="range"
                  min="1.0"
                  max="40.0"
                  step="0.5"
                  class="range range-sm lg:range-xs range-secondary"
                  @input="onMassOrSpringChange"
                />
              </div>

              <!-- Damping Coefficient (c) -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">{{ ui.dampingLabel }}</span>
                  <span class="label-text-alt font-mono font-bold text-violet-500">
                    {{ params.damping.toFixed(2) }} N·s/m
                  </span>
                </label>
                <input
                  v-model.number="params.damping"
                  type="range"
                  min="0.0"
                  max="20.0"
                  step="0.1"
                  class="range range-sm lg:range-xs"
                  @input="onDampingChange"
                />
              </div>

              <!-- Initial Displacement (x0) -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">{{ ui.initialPosLabel }}</span>
                  <span class="label-text-alt font-mono font-bold text-accent">
                    {{ params.initialX.toFixed(2) }} m
                  </span>
                </label>
                <input
                  v-model.number="params.initialX"
                  type="range"
                  min="-4.0"
                  max="4.0"
                  step="0.1"
                  class="range range-sm lg:range-xs range-accent"
                  @input="onInitialConditionChange"
                />
              </div>

              <!-- Initial Velocity (v0) -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">{{ ui.initialVelLabel }}</span>
                  <span class="label-text-alt font-mono font-bold text-info">
                    {{ params.initialV.toFixed(1) }} m/s
                  </span>
                </label>
                <input
                  v-model.number="params.initialV"
                  type="range"
                  min="-8.0"
                  max="8.0"
                  step="0.2"
                  class="range range-sm lg:range-xs range-info"
                  @input="onInitialConditionChange"
                />
              </div>

              <div class="divider my-0"></div>

              <!-- Playback Action Buttons -->
              <div class="flex flex-col gap-2">
                <div class="grid grid-cols-2 gap-2">
                  <button
                    class="btn btn-sm btn-primary font-bold"
                    @click="startOrResume"
                  >
                    <Icon name="lucide:play" class="h-4 w-4" />
                    {{ hasStarted ? (isPaused ? ui.resume : ui.statusRunning) : ui.start }}
                  </button>
                  <button
                    class="btn btn-sm btn-error btn-outline font-bold"
                    @click="resetSimulation"
                  >
                    <Icon name="lucide:rotate-ccw" class="h-4 w-4" />
                    {{ ui.restart }}
                  </button>
                </div>
                <button
                  class="btn btn-sm btn-warning w-full font-bold"
                  :disabled="!hasStarted"
                  @click="togglePause"
                >
                  <Icon
                    :name="isPaused ? 'lucide:play' : 'lucide:pause'"
                    class="h-4 w-4"
                  />
                  {{ isPaused ? ui.resumeSim : ui.pauseSim }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- PANEL 2: Chart Panel (Analysis Charts — Live Real-Time) -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 border border-base-300 rounded-box"
          :class="activeMobileTab === 'chart' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold uppercase tracking-wider items-center gap-2">
            <Icon name="lucide:line-chart" class="h-4 w-4 text-secondary" />
            {{ ui.analysisCharts }}
          </div>
          <div class="collapse-content pt-3 lg:pt-0">
            <div class="flex flex-col gap-2.5 pt-1">
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">{{ ui.plotVariable }}</span>
                </label>
                <select
                  v-model="activeChart"
                  class="select select-bordered select-sm lg:select-xs w-full"
                >
                  <option value="x">{{ ui.chartOptX }}</option>
                  <option value="v">{{ ui.chartOptV }}</option>
                  <option value="a">{{ ui.chartOptA }}</option>
                  <option value="energy">{{ ui.chartOptEnergy }}</option>
                  <option value="forces">{{ ui.chartOptForces }}</option>
                  <option value="phaseSpace">{{ ui.chartOptPhase }}</option>
                </select>
              </div>

              <div
                class="h-60 sm:h-64 lg:h-52 w-full bg-white rounded-lg border border-base-300 p-1.5 relative"
              >
                <canvas ref="chartCanvasRef"></canvas>
              </div>

              <button
                class="btn btn-sm lg:btn-xs btn-secondary w-full"
                :disabled="dataLog.length === 0"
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
          <div class="collapse-content pt-3 lg:pt-0">
            <div class="space-y-2.5 pt-1">
              <!-- Key Time-Varying State Table -->
              <div class="overflow-x-auto">
                <table class="table table-xs w-full">
                  <tbody>
                    <tr>
                      <td>{{ ui.tableTime }}</td>
                      <td class="font-mono font-bold text-right">
                        {{ currentData.time.toFixed(2) }} s
                      </td>
                    </tr>
                    <tr>
                      <td>{{ ui.tableDisplacement }}</td>
                      <td class="font-mono font-bold text-right text-primary">
                        {{ currentData.position.toFixed(3) }} m
                      </td>
                    </tr>
                    <tr>
                      <td>{{ ui.tableVelocity }}</td>
                      <td class="font-mono text-right text-emerald-600">
                        {{ currentData.velocity.toFixed(3) }} m/s
                      </td>
                    </tr>
                    <tr>
                      <td>{{ ui.tableAcceleration }}</td>
                      <td class="font-mono text-right text-rose-600">
                        {{ currentData.acceleration.toFixed(3) }} m/s²
                      </td>
                    </tr>
                    <tr>
                      <td>{{ ui.tableSpringForce }} (F<sub>s</sub> = −kx)</td>
                      <td class="font-mono text-right text-amber-600">
                        {{ currentData.fSpring.toFixed(3) }} N
                      </td>
                    </tr>
                    <tr>
                      <td>{{ ui.tableDampingForce }} (F<sub>d</sub> = −cv)</td>
                      <td class="font-mono text-right text-violet-600">
                        {{ currentData.fDamping.toFixed(3) }} N
                      </td>
                    </tr>
                    <tr>
                      <td>{{ ui.tableKE }}</td>
                      <td class="font-mono text-right">
                        {{ currentData.ke.toFixed(3) }} J
                      </td>
                    </tr>
                    <tr>
                      <td>{{ ui.tablePE }}</td>
                      <td class="font-mono text-right">
                        {{ currentData.pe.toFixed(3) }} J
                      </td>
                    </tr>
                    <tr class="font-bold">
                      <td>{{ ui.tableTotalE }}</td>
                      <td class="font-mono text-right text-secondary">
                        {{ currentData.energy.toFixed(3) }} J
                      </td>
                    </tr>
                    <tr>
                      <td>{{ ui.tableDeltaE }}</td>
                      <td
                        class="font-mono text-right"
                        :class="
                          Math.abs(energyDelta) < 0.05
                            ? 'text-success'
                            : 'text-warning'
                        "
                      >
                        {{ energyDelta >= 0 ? "+" : "" }}{{ energyDelta.toFixed(3) }} J
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <!-- Oscillator Characteristics Summary -->
              <div
                class="grid grid-cols-2 gap-1.5 text-[11px] font-mono bg-base-200/70 rounded-lg p-2 border border-base-300"
              >
                <div>
                  <span class="opacity-60">ω₀:</span>
                  <span class="font-bold ml-1">{{ omega0.toFixed(2) }} rad/s</span>
                </div>
                <div>
                  <span class="opacity-60">T₀:</span>
                  <span class="font-bold ml-1">{{ naturalPeriod.toFixed(2) }} s</span>
                </div>
                <div>
                  <span class="opacity-60">ζ:</span>
                  <span class="font-bold ml-1">{{ dampingRatio.toFixed(3) }}</span>
                </div>
                <div>
                  <span class="opacity-60">A<sub>ideal</sub>:</span>
                  <span class="font-bold ml-1">{{ idealAmplitude.toFixed(2) }} m</span>
                </div>
              </div>

              <button
                class="btn btn-sm lg:btn-xs btn-outline btn-primary w-full"
                :disabled="dataLog.length === 0"
                @click="exportLogsToCSV"
              >
                <Icon name="lucide:file-spreadsheet" class="h-3.5 w-3.5" />
                {{ ui.exportSimCsv }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div
        class="p-2 text-center text-[10px] opacity-50 border-t border-base-300 bg-base-200/40"
      >
        {{ ui.footerText }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * Simple Harmonic Motion (Mass–Spring Oscillator) Physics Lab
 *
 * Implements F_net = -k*x - c*v using cannon-es with 240 Hz sub-stepped
 * preStep force integration, rendered inside a cohesive low-poly physics
 * laboratory built with locally hosted Polyfork CC BY 4.0 assets.
 */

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
        loadingAssets: "正在載入低多邊形 3D 實驗室資產...",
        assetFallback: "部分 3D 模型載入失敗，已使用備用幾何體。",
        hudTitle: "質量–彈簧簡諧運動實驗室",
        hudStatus: "狀態：",
        hudRegime: "阻尼類型：",
        hudTime: "時間 t：",
        hudPosition: "位置 x：",
        hudVelocity: "速度 v：",
        hudDampedPeriod: "T_d（阻尼）",
        hudDampingRatio: "ζ（阻尼比）",
        toggleVectors: "向量",
        toggleVectorsTitle: "切換受力與速度向量",
        toggleWave: "波形",
        toggleWaveTitle: "切換 3D 即時波形帶",
        toggleMarkers: "標記",
        toggleMarkersTitle: "切換平衡點與振幅標記",
        helpCreditsTitle: "物理概念說明與致謝",
        legendVel: "v（速度）",
        legendSpring: "（彈力 −kx）",
        legendDamping: "（阻尼 −cv）",
        legendAccel: "a（加速度）",
        modalTitle: "物理概念：簡諧運動 (SHM)",
        creditsTitle: "5. 3D 資產致謝 (CC BY 4.0)",
        creditsPrefix: "免費低多邊形",
        gotIt: "了解！",
        close: "關閉",
        resizeSidebar: "拖曳以調整側邊欄寬度",
        sidebarTitle: "簡諧運動模擬器",
        frontRulerView: "前視尺規視角",
        resetCamera: "重設 3D 相機",
        physicsExplanation: "物理概念說明",
        controlPanel: "控制面板",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        presetIdeal: "理想",
        presetUnderdamped: "欠阻尼",
        presetCritical: "臨界",
        presetOverdamped: "過阻尼",
        massLabel: "質量 (m)",
        springConstantLabel: "彈性係數 (k)",
        dampingLabel: "阻尼係數 (c)",
        initialPosLabel: "初始位置 (x₀)",
        initialVelLabel: "初始速度 (v₀)",
        start: "開始",
        resume: "繼續",
        restart: "重新開始",
        resumeSim: "繼續模擬",
        pauseSim: "暫停模擬",
        statusReady: "準備就緒",
        statusPaused: "已暫停",
        statusRunning: "執行中",
        regimeUndamped: "無阻尼（理想）",
        regimeUnderdamped: "欠阻尼",
        regimeCritical: "臨界阻尼",
        regimeOverdamped: "過阻尼",
        analysisCharts: "分析圖表",
        plotVariable: "繪圖變數",
        chartOptX: "位置 x 對 時間 (m vs s)",
        chartOptV: "速度 v 對 時間 (m/s vs s)",
        chartOptA: "加速度 a 對 時間 (m/s² vs s)",
        chartOptEnergy: "力學能 K / U / E (J vs s)",
        chartOptForces: "受力 Fₛ / F_d / F_net (N vs s)",
        chartOptPhase: "相空間 (v m/s vs x m)",
        exportChartCsv: "匯出圖表資料 (CSV)",
        liveData: "即時數據",
        tableTime: "時間 (t)",
        tableDisplacement: "位移 (x)",
        tableVelocity: "速度 (v)",
        tableAcceleration: "加速度 (a)",
        tableSpringForce: "彈力",
        tableDampingForce: "阻尼力",
        tableKE: "動能 (K)",
        tablePE: "位能 (U)",
        tableTotalE: "總能量 (E)",
        tableDeltaE: "能量變化 (ΔE)",
        exportSimCsv: "匯出模擬資料 (CSV)",
        footerText: "物理：Cannon-es (240 Hz 子步) · 渲染：Three.js · Polyfork CC BY 4.0",
        chartTimeX: "時間 t (s)",
        chartDispY: "位移 x (m)",
        chartPosLabel: "位置 x (m)",
        chartVelY: "速度 v (m/s)",
        chartAccelY: "加速度 a (m/s²)",
        chartEnergyY: "能量 (J)",
        chartKELabel: "動能 K (J)",
        chartPELabel: "位能 U (J)",
        chartTotalELabel: "總能量 E (J)",
        chartForceY: "力 (N)",
        chartSpringLabel: "彈力 Fₛ (N)",
        chartDampingLabel: "阻尼力 F_d (N)",
        chartNetLabel: "合力 F_net (N)",
        chartPhaseLabel: "相軌跡 (v 對 x)",
      }
    : {
        loadingAssets: "Loading low-poly 3D lab assets...",
        assetFallback: "Some 3D models failed to load; using fallback geometry.",
        hudTitle: "Mass-Spring SHM Lab",
        hudStatus: "Status:",
        hudRegime: "Regime:",
        hudTime: "Time t:",
        hudPosition: "Position x:",
        hudVelocity: "Velocity v:",
        hudDampedPeriod: "T_d (damped)",
        hudDampingRatio: "ζ (damping ratio)",
        toggleVectors: "Vectors",
        toggleVectorsTitle: "Toggle Force & Velocity Vectors",
        toggleWave: "Wave",
        toggleWaveTitle: "Toggle 3D Live Wave Ribbon",
        toggleMarkers: "Markers",
        toggleMarkersTitle: "Toggle Equilibrium & Amplitude Markers",
        helpCreditsTitle: "Physics Explanation & Credits",
        legendVel: "v (Velocity)",
        legendSpring: "(Spring −kx)",
        legendDamping: "(Damping −cv)",
        legendAccel: "a (Acceleration)",
        modalTitle: "Physics Concepts: Simple Harmonic Motion (SHM)",
        creditsTitle: "5. 3D Asset Credits (CC BY 4.0)",
        creditsPrefix: "Free low-poly",
        gotIt: "Got it!",
        close: "close",
        resizeSidebar: "Drag to resize sidebar",
        sidebarTitle: "SHM Simulator",
        frontRulerView: "Front Ruler View",
        resetCamera: "Reset 3D Camera",
        physicsExplanation: "Physics Explanation",
        controlPanel: "Control Panel",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        presetIdeal: "Ideal",
        presetUnderdamped: "Underdamp",
        presetCritical: "Critical",
        presetOverdamped: "Overdamp",
        massLabel: "Mass (m)",
        springConstantLabel: "Spring Constant (k)",
        dampingLabel: "Damping (c)",
        initialPosLabel: "Initial Position (x₀)",
        initialVelLabel: "Initial Velocity (v₀)",
        start: "Start",
        resume: "Resume",
        restart: "Restart",
        resumeSim: "Resume Simulation",
        pauseSim: "Pause Simulation",
        statusReady: "Ready",
        statusPaused: "Paused",
        statusRunning: "Running",
        regimeUndamped: "Undamped (Ideal)",
        regimeUnderdamped: "Underdamped",
        regimeCritical: "Critically Damped",
        regimeOverdamped: "Overdamped",
        analysisCharts: "Analysis Charts",
        plotVariable: "Plot Variable",
        chartOptX: "Position x vs Time (m vs s)",
        chartOptV: "Velocity v vs Time (m/s vs s)",
        chartOptA: "Acceleration a vs Time (m/s² vs s)",
        chartOptEnergy: "Mechanical Energy K / U / E (J vs s)",
        chartOptForces: "Forces Fₛ / F_d / F_net (N vs s)",
        chartOptPhase: "Phase Space (v m/s vs x m)",
        exportChartCsv: "Export Chart Data (CSV)",
        liveData: "Live Data",
        tableTime: "Time (t)",
        tableDisplacement: "Displacement (x)",
        tableVelocity: "Velocity (v)",
        tableAcceleration: "Acceleration (a)",
        tableSpringForce: "Spring Force",
        tableDampingForce: "Damping Force",
        tableKE: "Kinetic Energy (K)",
        tablePE: "Potential Energy (U)",
        tableTotalE: "Total Energy (E)",
        tableDeltaE: "Energy Change (ΔE)",
        exportSimCsv: "Export Simulation Data (CSV)",
        footerText: "Physics: Cannon-es (240 Hz substeps) · Render: Three.js · Polyfork CC BY 4.0",
        chartTimeX: "Time t (s)",
        chartDispY: "Displacement x (m)",
        chartPosLabel: "Position x (m)",
        chartVelY: "Velocity v (m/s)",
        chartAccelY: "Acceleration a (m/s²)",
        chartEnergyY: "Energy (J)",
        chartKELabel: "Kinetic K (J)",
        chartPELabel: "Potential U (J)",
        chartTotalELabel: "Total E (J)",
        chartForceY: "Force (N)",
        chartSpringLabel: "Spring Fₛ (N)",
        chartDampingLabel: "Damping F_d (N)",
        chartNetLabel: "Net F_net (N)",
        chartPhaseLabel: "Phase Trajectory (v vs x)",
      }
);

const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

// ==========================================
// CONSTANTS & LAYOUT GEOMETRY (meters)
// ==========================================
const FIXED_TIME_STEP = 1 / 60;
const PHYSICS_SUBSTEPS = 4; // 240 Hz effective integration for crisp energy conservation
const CHART_UPDATE_INTERVAL = 4; // ~15 Hz real-time chart refresh
const MAX_LOG_ENTRIES = 6000;
const MAX_CHART_POINTS = 360;
const WAVE_MAX_SAMPLES = 220;
const WAVE_Z_SPAN = 4.2; // meters back into the lab behind the track
const WAVE_START_Z = -0.58;

const DESKTOP_BREAKPOINT = 1024;
type MobilePanelTab = "control" | "chart" | "data";
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const PLINTH_HEIGHT = 1.0;
const BEAM_HEIGHT = 0.24;
const RAIL_HEIGHT = 0.06;
const TRACK_TOP_Y = PLINTH_HEIGHT + BEAM_HEIGHT + RAIL_HEIGHT; // 1.30 m
const SLED_HEIGHT = 0.14;
const SLED_WIDTH = 1.12;
const SLED_DEPTH = 0.86;
const SLED_HALF_W = SLED_WIDTH / 2;
const DECK_Y = TRACK_TOP_Y + SLED_HEIGHT; // 1.44 m
const WALL_FACE_X = -5.55;
const RIGHT_STOP_X = 5.55;
const MAX_CART_X = RIGHT_STOP_X - SLED_HALF_W - 0.06; // 4.93 m
const MIN_CART_X = WALL_FACE_X + SLED_HALF_W + 0.34; // -4.65 m (keeps coil spring positive)
const SPRING_Y = DECK_Y + 0.34; // 1.78 m
const SPRING_TURNS = 14;
const SPRING_SEGMENTS = 224;
const SPRING_RADIAL_SEGMENTS = 8;

const FLOOR_TILE_SIZE = 2.0;

// ==========================================
// REACTIVE STATE
// ==========================================
const params = reactive({
  mass: 2.0,
  k: 8.0,
  damping: 0.0,
  initialX: 3.0,
  initialV: 0.0,
});

const currentData = reactive({
  time: 0,
  position: 3.0,
  velocity: 0,
  acceleration: 0,
  fSpring: 0,
  fDamping: 0,
  fNet: 0,
  ke: 0,
  pe: 0,
  energy: 0,
});

const initialEnergy = ref(0);
const hasStarted = ref(false);
const isPaused = ref(false);
const showHelpModal = ref(false);
const showVectors = ref(true);
const showWaveTrail = ref(true);
const showMarkers = ref(true);

const isLoadingAssets = ref(true);
const assetLoadError = ref(false);

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
let isResizing = false;

const measuredPeriod = ref<number | null>(null);
let lastPositiveCrossingTime: number | null = null;
let prevPosition = 0;

interface LogEntry {
  time: number;
  x: number;
  v: number;
  a: number;
  fSpring: number;
  fDamping: number;
  fNet: number;
  ke: number;
  pe: number;
  energy: number;
}
const dataLog = ref<LogEntry[]>([]);

type ChartKind = "x" | "v" | "a" | "energy" | "forces" | "phaseSpace";
const activeChart = ref<ChartKind>("x");

// ==========================================
// COMPUTED PHYSICS METRICS
// ==========================================
const omega0 = computed(() => Math.sqrt(params.k / params.mass));
const naturalPeriod = computed(() => (2 * Math.PI) / omega0.value);
const criticalDamping = computed(() => 2 * Math.sqrt(params.k * params.mass));
const dampingRatio = computed(() => params.damping / criticalDamping.value);
const dampedPeriod = computed(() => {
  const z = dampingRatio.value;
  if (z <= 0.0001 || z >= 1) return null;
  return (2 * Math.PI) / (omega0.value * Math.sqrt(1 - z * z));
});
const idealAmplitude = computed(() =>
  Math.hypot(params.initialX, params.initialV / omega0.value)
);
const dampingRegime = computed(() => {
  const z = dampingRatio.value;
  if (z < 0.001) return ui.value.regimeUndamped;
  if (z < 0.98) return ui.value.regimeUnderdamped;
  if (z <= 1.02) return ui.value.regimeCritical;
  return ui.value.regimeOverdamped;
});
const simulationStatus = computed(() => {
  if (!hasStarted.value) return ui.value.statusReady;
  if (isPaused.value) return ui.value.statusPaused;
  return ui.value.statusRunning;
});
const statusColorClass = computed(() => {
  if (!hasStarted.value) return "text-sky-300";
  if (isPaused.value) return "text-amber-300";
  return "text-emerald-300";
});
const energyDelta = computed(() => currentData.energy - initialEnergy.value);

// ==========================================
// THREE.JS & MODEL REFS
// ==========================================
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);

let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let animationFrameId = 0;
let frameCounter = 0;

// Dynamic Scene Objects
let cartGroup: THREE.Group;
let crateMountGroup: THREE.Group;
let springMesh: THREE.Mesh;
let springGeometry: THREE.BufferGeometry;
let springMaterial: THREE.MeshStandardMaterial;
let rulerTexture: THREE.CanvasTexture | null = null;
let boardFormulaTexture: THREE.CanvasTexture | null = null;

// Wave ribbon trail
let waveLine: THREE.Line;
let waveGeometry: THREE.BufferGeometry;
let waveAnchorDot: THREE.Mesh;
let waveConnectorLine: THREE.Line;
let waveConnectorGeometry: THREE.BufferGeometry;
let waveHistory: { x: number; t: number }[] = [];

// Equilibrium & Amplitude markers
let markersGroup: THREE.Group;
let ampMarkerPos: THREE.Group;
let ampMarkerNeg: THREE.Group;

// 3D Vector Arrows
let vectorsGroup: THREE.Group;
let arrowVel: THREE.ArrowHelper;
let arrowSpring: THREE.ArrowHelper;
let arrowDamping: THREE.ArrowHelper;
let arrowAccel: THREE.ArrowHelper;

// Loaded Polyfork models (for clean disposal)
const loadedModels: NormalizedPolyforkModel[] = [];
const customDisposables: { dispose: () => void }[] = [];

// Base normalized crate half-extents (before mass scaling)
const baseCrateHalfExtents = new CANNON.Vec3(0.38, 0.36, 0.38);

// ==========================================
// CANNON-ES PHYSICS REFS
// ==========================================
let world: CANNON.World;
let blockBody: CANNON.Body;
let blockShape: CANNON.Box | null = null;
let preStepHandler: (() => void) | null = null;

// ==========================================
// CHART.JS REFS
// ==========================================
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);
let chartInstance: Chart | null = null;

// ==========================================
// LIFECYCLE
// ==========================================
onMounted(async () => {
  if (!import.meta.client) return;

  initThree();
  initPhysics();
  initOrbitControls();
  initChart();
  syncMassVisualAndBodyScale();
  resetSimulation();

  window.addEventListener("resize", onWindowResize);
  startAnimationLoop();

  await loadPolyforkAssets();
  isLoadingAssets.value = false;
});

onBeforeUnmount(() => {
  if (!import.meta.client) return;

  cancelAnimationFrame(animationFrameId);
  window.removeEventListener("resize", onWindowResize);
  window.removeEventListener("mousemove", onResizerMove);
  window.removeEventListener("mouseup", stopResize);
  document.body.style.cursor = "";
  document.body.style.userSelect = "";

  if (world && preStepHandler) {
    world.removeEventListener("preStep", preStepHandler);
    preStepHandler = null;
  }

  for (const model of loadedModels) {
    model.dispose();
  }
  loadedModels.length = 0;

  for (const d of customDisposables) {
    d.dispose();
  }
  customDisposables.length = 0;

  if (scene) {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.LineSegments) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (mat && typeof mat.dispose === "function") mat.dispose();
        }
      }
    });
  }

  rulerTexture?.dispose();
  boardFormulaTexture?.dispose();
  controls?.dispose();
  renderer?.dispose();
  chartInstance?.destroy();
  chartInstance = null;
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

watch(activeChart, () => {
  updateChart();
});

// ==========================================
// THREE.JS SETUP
// ==========================================
function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe6eef6);
  scene.fog = new THREE.Fog(0xe6eef6, 18, 46);

  const w = canvasContainer.value.clientWidth || 800;
  const h = canvasContainer.value.clientHeight || 600;
  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
  camera.position.set(1.8, 4.6, 11.4);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  // Cohesive Lab Studio Lighting
  const hemiLight = new THREE.HemisphereLight(0xf8fbff, 0x9aaec4, 1.05);
  hemiLight.position.set(0, 14, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffaf0, 1.65);
  sunLight.position.set(8, 13, 9);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 36;
  sunLight.shadow.camera.left = -12;
  sunLight.shadow.camera.right = 12;
  sunLight.shadow.camera.top = 10;
  sunLight.shadow.camera.bottom = -8;
  sunLight.shadow.bias = -0.0004;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0xc7e2ff, 0.55);
  rimLight.position.set(-9, 6, -7);
  scene.add(rimLight);

  // Outer matte studio floor (under tiled lab deck)
  const outerFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshStandardMaterial({ color: 0xd4dee8, roughness: 0.92, metalness: 0.02 })
  );
  outerFloor.rotation.x = -Math.PI / 2;
  outerFloor.position.y = -0.015;
  outerFloor.receiveShadow = true;
  scene.add(outerFloor);

  // Subtle architectural back wall accent
  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 10),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.95 })
  );
  backWall.position.set(0, 4.9, -7.8);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const baseboard = new THREE.Mesh(
    new THREE.BoxGeometry(40, 0.22, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 })
  );
  baseboard.position.set(0, 0.11, -7.73);
  baseboard.receiveShadow = true;
  scene.add(baseboard);

  buildAirTrackApparatus();
  buildHeroCart();
  buildHelicalSpring();
  buildWaveRibbon();
  buildMarkers();
  buildVectorArrows();
}

function createRulerCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;

  // Brushed anodized dark slate scale strip
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, "#1e293b");
  grad.addColorStop(1, "#0f172a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Top & bottom metallic trim lines
  ctx.fillStyle = "#64748b";
  ctx.fillRect(0, 0, canvas.width, 6);
  ctx.fillRect(0, canvas.height - 6, canvas.width, 6);

  // Span maps -5.5 m to +5.5 m across beam width 11.0 m (centered on track)
  const minX = -5.5;
  const maxX = 5.5;
  const toPx = (m: number) => ((m - minX) / (maxX - minX)) * canvas.width;

  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";

  for (let i = -22; i <= 22; i++) {
    const m = i * 0.25;
    const px = toPx(m);
    const isZero = Math.abs(m) < 0.001;
    const isMajor = Math.abs(m - Math.round(m)) < 0.001;
    const isHalf = !isMajor && Math.abs(m * 2 - Math.round(m * 2)) < 0.001;

    ctx.strokeStyle = isZero ? "#34d399" : isMajor ? "#f8fafc" : "#94a3b8";
    ctx.lineWidth = isZero ? 7 : isMajor ? 4 : 2;
    const tickLen = isZero ? 68 : isMajor ? 52 : isHalf ? 34 : 20;

    ctx.beginPath();
    ctx.moveTo(px, 6);
    ctx.lineTo(px, 6 + tickLen);
    ctx.stroke();

    if (isMajor) {
      ctx.fillStyle = isZero ? "#34d399" : "#e2e8f0";
      ctx.font = isZero
        ? "bold 52px ui-monospace, SFMono-Regular, monospace"
        : "bold 42px ui-monospace, SFMono-Regular, monospace";
      const label = isZero ? "0" : (m > 0 ? `+${m}` : `${m}`);
      ctx.fillText(label, px, canvas.height - 26);
    }
  }

  ctx.fillStyle = "#38bdf8";
  ctx.font = "bold 24px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("x (m)", canvas.width - 28, canvas.height - 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createBoardFormulaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#14302b";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle chalk grid
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 2;
  for (let x = 64; x < canvas.width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 64; y < canvas.height; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  ctx.fillStyle = "#e2f5ea";
  ctx.font = "bold 46px ui-serif, Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("Simple Harmonic Motion", canvas.width / 2, 74);

  ctx.strokeStyle = "#6ee7b7";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(190, 96);
  ctx.lineTo(canvas.width - 190, 96);
  ctx.stroke();

  ctx.fillStyle = "#fef08a";
  ctx.font = "bold 52px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText("F = -kx - cv     ω₀ = √(k/m)", canvas.width / 2, 182);

  ctx.fillStyle = "#bae6fd";
  ctx.font = "36px ui-monospace, SFMono-Regular, monospace";
  ctx.fillText("T₀ = 2π√(m/k)   E = ½mv² + ½kx²", canvas.width / 2, 266);

  // Small decorative sine sketch
  ctx.strokeStyle = "#34d399";
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let i = 0; i <= 180; i++) {
    const t = i / 180;
    const x = 180 + t * (canvas.width - 360);
    const y = 330 + Math.sin(t * Math.PI * 6) * 24 * Math.exp(-t * 1.1);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildAirTrackApparatus() {
  // Anodized aluminum precision bed
  const beamMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.65,
  });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(12.2, BEAM_HEIGHT, 0.94), beamMat);
  beam.position.set(0, PLINTH_HEIGHT + BEAM_HEIGHT / 2, 0);
  beam.castShadow = true;
  beam.receiveShadow = true;
  scene.add(beam);

  // Twin brushed steel air-track guide rails
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.25,
    metalness: 0.85,
  });
  for (const zOff of [-0.27, 0.27]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(11.6, RAIL_HEIGHT, 0.14), railMat);
    rail.position.set(0, PLINTH_HEIGHT + BEAM_HEIGHT + RAIL_HEIGHT / 2, zOff);
    rail.castShadow = true;
    rail.receiveShadow = true;
    scene.add(rail);
  }

  // Front meter ruler strip (-5.5 m to +5.5 m)
  rulerTexture = createRulerCanvasTexture();
  const rulerMat = new THREE.MeshStandardMaterial({
    map: rulerTexture,
    roughness: 0.35,
    metalness: 0.2,
  });
  const ruler = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 0.25), rulerMat);
  ruler.position.set(0, PLINTH_HEIGHT + BEAM_HEIGHT / 2 + 0.01, 0.475);
  scene.add(ruler);

  // Left heavy anchor bulkhead wall (spring mounts here)
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.6,
  });
  const wallBlock = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.45, 1.18), wallMat);
  wallBlock.position.set(WALL_FACE_X - 0.21, PLINTH_HEIGHT + 0.725, 0);
  wallBlock.castShadow = true;
  wallBlock.receiveShadow = true;
  scene.add(wallBlock);

  // Brass anchor collar on wall face
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd99b26,
    roughness: 0.32,
    metalness: 0.82,
  });
  const anchorPlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.24, 0.08, 20),
    brassMat
  );
  anchorPlate.rotation.z = Math.PI / 2;
  anchorPlate.position.set(WALL_FACE_X + 0.02, SPRING_Y, 0);
  anchorPlate.castShadow = true;
  scene.add(anchorPlate);

  // Left gusset braces
  for (const zOff of [-0.36, 0.36]) {
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.1), wallMat);
    brace.position.set(WALL_FACE_X - 0.48, PLINTH_HEIGHT + 0.36, zOff);
    brace.rotation.z = -0.35;
    brace.castShadow = true;
    scene.add(brace);
  }

  // Right end-stop bumper block with safety rubber pads
  const rightStop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.78, 1.06), wallMat);
  rightStop.position.set(RIGHT_STOP_X + 0.16, PLINTH_HEIGHT + 0.39, 0);
  rightStop.castShadow = true;
  rightStop.receiveShadow = true;
  scene.add(rightStop);

  const bumperMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.65,
    metalness: 0.08,
  });
  const bumperPad = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.78), bumperMat);
  bumperPad.position.set(RIGHT_STOP_X - 0.02, TRACK_TOP_Y + 0.14, 0);
  scene.add(bumperPad);

  // Equilibrium tick cap on front beam top
  const eqStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.025, 0.96),
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.65,
    })
  );
  eqStrip.position.set(0, PLINTH_HEIGHT + BEAM_HEIGHT + 0.012, 0);
  scene.add(eqStrip);

  // Fallback pedestal blocks (hidden once display-plinth.glb loads)
  // Actually handled cleanly by loadPolyforkAssets() adding models or fallbacks.
}

function buildHeroCart() {
  cartGroup = new THREE.Group();
  cartGroup.position.set(params.initialX, 0, 0);
  scene.add(cartGroup);

  // Machined aluminum glider sled sitting flush on TRACK_TOP_Y
  const sledMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.35,
    metalness: 0.78,
  });
  const sled = new THREE.Mesh(
    new THREE.BoxGeometry(SLED_WIDTH, SLED_HEIGHT, SLED_DEPTH),
    sledMat
  );
  sled.position.y = TRACK_TOP_Y + SLED_HEIGHT / 2;
  sled.castShadow = true;
  sled.receiveShadow = true;
  cartGroup.add(sled);

  // Brass side trim rails on sled
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe5a93c,
    roughness: 0.3,
    metalness: 0.8,
  });
  for (const zSide of [-SLED_DEPTH / 2 - 0.015, SLED_DEPTH / 2 + 0.015]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(SLED_WIDTH - 0.08, 0.04, 0.03), brassMat);
    trim.position.set(0, TRACK_TOP_Y + SLED_HEIGHT * 0.55, zSide);
    cartGroup.add(trim);
  }

  // Spring attachment collar on left edge of sled
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.09, 16),
    brassMat
  );
  collar.rotation.z = Math.PI / 2;
  collar.position.set(-SLED_HALF_W - 0.02, SPRING_Y, 0);
  collar.castShadow = true;
  cartGroup.add(collar);

  // Vertical backing bracket for spring attachment collar (connects collar to sled)
  const bracket = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, SPRING_Y - (TRACK_TOP_Y + SLED_HEIGHT) + 0.16, 0.24),
    sledMat
  );
  bracket.position.set(-SLED_HALF_W + 0.02, (DECK_Y + SPRING_Y) / 2, 0);
  bracket.castShadow = true;
  cartGroup.add(bracket);

  // Precision crimson pointer needle reading directly off the front ruler
  const needleMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.35,
    roughness: 0.3,
  });
  const needleStem = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.28, 0.055), needleMat);
  needleStem.position.set(0, TRACK_TOP_Y - 0.05, 0.485);
  cartGroup.add(needleStem);

  const needleTip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.09, 4), needleMat);
  needleTip.rotation.x = Math.PI;
  needleTip.rotation.y = Math.PI / 4;
  needleTip.position.set(0, TRACK_TOP_Y - 0.22, 0.49);
  cartGroup.add(needleTip);

  // Mount group for Polyfork timber-crate.glb payload (bottom at y = 0 locally)
  crateMountGroup = new THREE.Group();
  crateMountGroup.position.set(0, DECK_Y, 0);
  cartGroup.add(crateMountGroup);
}

function buildHelicalSpring() {
  const vertexCount = (SPRING_SEGMENTS + 1) * (SPRING_RADIAL_SEGMENTS + 1);
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const indices: number[] = [];

  const stride = SPRING_RADIAL_SEGMENTS + 1;
  for (let i = 0; i < SPRING_SEGMENTS; i++) {
    for (let j = 0; j < SPRING_RADIAL_SEGMENTS; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  springGeometry = new THREE.BufferGeometry();
  springGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  springGeometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  springGeometry.setIndex(indices);

  springMaterial = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0x0f172a,
    emissiveIntensity: 0.25,
    roughness: 0.28,
    metalness: 0.85,
  });

  springMesh = new THREE.Mesh(springGeometry, springMaterial);
  springMesh.castShadow = true;
  springMesh.receiveShadow = false;
  scene.add(springMesh);

  updateHelicalSpringGeometry(WALL_FACE_X + 0.04, params.initialX - SLED_HALF_W - 0.04);
}

function updateHelicalSpringGeometry(startX: number, endX: number) {
  const posAttr = springGeometry.getAttribute("position") as THREE.BufferAttribute;
  const arr = posAttr.array as Float32Array;
  const span = Math.max(0.25, endX - startX);

  // Stiffer spring (higher k) visually thickens wire radius and coil radius slightly
  const stiffnessNorm = Math.min(1, Math.max(0, (params.k - 1) / 39));
  const coilRadius = 0.165 + stiffnessNorm * 0.055;
  const wireRadius = 0.026 + stiffnessNorm * 0.022;
  const totalAngle = SPRING_TURNS * Math.PI * 2;
  const stride = SPRING_RADIAL_SEGMENTS + 1;

  for (let i = 0; i <= SPRING_SEGMENTS; i++) {
    const t = i / SPRING_SEGMENTS;
    // Straight lead-in / lead-out ends for realistic bolted mount
    const envelope = Math.min(1, t / 0.06, (1 - t) / 0.06);
    const r = coilRadius * Math.sin((envelope * Math.PI) / 2);
    const theta = t * totalAngle;

    const cx = startX + t * span;
    const cy = SPRING_Y + Math.sin(theta) * r;
    const cz = Math.cos(theta) * r;

    // Approximate tangent for helical curve
    const tx = span;
    const ty = Math.cos(theta) * r * totalAngle;
    const tz = -Math.sin(theta) * r * totalAngle;
    const tLen = Math.hypot(tx, ty, tz) || 1;
    const utx = tx / tLen;
    const uty = ty / tLen;
    const utz = tz / tLen;

    // Stable normal vector perpendicular to tangent
    let nx = 0;
    let ny = Math.sin(theta);
    let nz = Math.cos(theta);
    if (envelope < 0.1) {
      ny = 1;
      nz = 0;
    }
    const dot = nx * utx + ny * uty + nz * utz;
    nx -= dot * utx;
    ny -= dot * uty;
    nz -= dot * utz;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    nx /= nLen;
    ny /= nLen;
    nz /= nLen;

    // Binormal = T x N
    const bx = uty * nz - utz * ny;
    const by = utz * nx - utx * nz;
    const bz = utx * ny - uty * nx;

    const baseIdx = i * stride * 3;
    for (let j = 0; j <= SPRING_RADIAL_SEGMENTS; j++) {
      const phi = (j / SPRING_RADIAL_SEGMENTS) * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);
      const idx = baseIdx + j * 3;
      arr[idx] = cx + wireRadius * (nx * cosP + bx * sinP);
      arr[idx + 1] = cy + wireRadius * (ny * cosP + by * sinP);
      arr[idx + 2] = cz + wireRadius * (nz * cosP + bz * sinP);
    }
  }

  posAttr.needsUpdate = true;
  springGeometry.computeVertexNormals();
  springGeometry.computeBoundingSphere();

  // Dynamic tension/compression tint for instant visual feedback
  const displacement = currentData.position;
  const maxRef = Math.max(1.5, Math.abs(params.initialX), 3.0);
  const stress = Math.min(1, Math.abs(displacement) / maxRef);
  if (displacement >= 0) {
    // Extended: slate -> warm amber/coral
    springMaterial.color.setHex(0x64748b).lerp(new THREE.Color(0xef4444), stress * 0.85);
    springMaterial.emissive.setHex(0x0f172a).lerp(new THREE.Color(0x9a3412), stress * 0.55);
  } else {
    // Compressed: slate -> electric cyan/indigo
    springMaterial.color.setHex(0x64748b).lerp(new THREE.Color(0x06b6d4), stress * 0.85);
    springMaterial.emissive.setHex(0x0f172a).lerp(new THREE.Color(0x0e7490), stress * 0.55);
  }
}

function buildWaveRibbon() {
  // Subtle translucent time-axis grid behind the air track
  const planeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    transparent: true,
    opacity: 0.09,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const wavePlane = new THREE.Mesh(new THREE.PlaneGeometry(10.0, WAVE_Z_SPAN), planeMat);
  wavePlane.rotation.x = -Math.PI / 2;
  wavePlane.position.set(0, SPRING_Y - 0.02, WAVE_START_Z - WAVE_Z_SPAN / 2);
  scene.add(wavePlane);

  const gridLines: number[] = [];
  for (let x = -5; x <= 5; x += 1) {
    gridLines.push(x, SPRING_Y - 0.012, WAVE_START_Z, x, SPRING_Y - 0.012, WAVE_START_Z - WAVE_Z_SPAN);
  }
  for (let i = 0; i <= 6; i++) {
    const z = WAVE_START_Z - (i / 6) * WAVE_Z_SPAN;
    gridLines.push(-5, SPRING_Y - 0.012, z, 5, SPRING_Y - 0.012, z);
  }
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute("position", new THREE.Float32BufferAttribute(gridLines, 3));
  const grid = new THREE.LineSegments(
    gridGeo,
    new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.28 })
  );
  scene.add(grid);

  // Live glowing waveform curve peeling back along -Z
  const pts = new Float32Array(WAVE_MAX_SAMPLES * 3);
  waveGeometry = new THREE.BufferGeometry();
  waveGeometry.setAttribute("position", new THREE.BufferAttribute(pts, 3));
  waveGeometry.setDrawRange(0, 0);

  waveLine = new THREE.Line(
    waveGeometry,
    new THREE.LineBasicMaterial({ color: 0x0284c7, linewidth: 2 })
  );
  scene.add(waveLine);

  // Glowing current sample bead
  waveAnchorDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 16, 16),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );
  waveAnchorDot.position.set(params.initialX, SPRING_Y, WAVE_START_Z);
  scene.add(waveAnchorDot);

  // Short connector from cart back to wave bead
  waveConnectorGeometry = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(params.initialX, SPRING_Y, -SLED_DEPTH / 2),
    new THREE.Vector3(params.initialX, SPRING_Y, WAVE_START_Z),
  ]);
  waveConnectorLine = new THREE.Line(
    waveConnectorGeometry,
    new THREE.LineBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.65 })
  );
  scene.add(waveConnectorLine);
}

function updateWaveRibbon() {
  const show = showWaveTrail.value;
  waveLine.visible = show;
  waveAnchorDot.visible = show;
  waveConnectorLine.visible = show;
  if (!show) return;

  const x = currentData.position;
  waveAnchorDot.position.set(x, SPRING_Y, WAVE_START_Z);

  const cAttr = waveConnectorGeometry.getAttribute("position") as THREE.BufferAttribute;
  cAttr.setXYZ(0, x, SPRING_Y, -SLED_DEPTH / 2);
  cAttr.setXYZ(1, x, SPRING_Y, WAVE_START_Z);
  cAttr.needsUpdate = true;

  const wAttr = waveGeometry.getAttribute("position") as THREE.BufferAttribute;
  const count = waveHistory.length;
  if (count === 0) {
    waveGeometry.setDrawRange(0, 0);
    return;
  }

  const latestSample = waveHistory[count - 1];
  if (!latestSample) {
    waveGeometry.setDrawRange(0, 0);
    return;
  }
  const latestT = latestSample.t;
  const timeWindow = 8.0; // seconds displayed along wave ribbon

  let written = 0;
  for (let i = count - 1; i >= 0 && written < WAVE_MAX_SAMPLES; i--) {
    const sample = waveHistory[i];
    if (!sample) continue;
    const age = latestT - sample.t;
    if (age > timeWindow) break;
    const z = WAVE_START_Z - (age / timeWindow) * WAVE_Z_SPAN;
    wAttr.setXYZ(written, sample.x, SPRING_Y, z);
    written++;
  }
  wAttr.needsUpdate = true;
  waveGeometry.setDrawRange(0, written);
}

function buildMarkers() {
  markersGroup = new THREE.Group();
  scene.add(markersGroup);

  // Translucent emerald equilibrium plane at x = 0
  const eqPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(0.03, 1.35),
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  eqPlane.rotation.y = Math.PI / 2;
  eqPlane.position.set(0, TRACK_TOP_Y + 0.65, 0);
  markersGroup.add(eqPlane);

  const makeAmpFlag = (colorHex: number) => {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 1.15, 10),
      new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.3 })
    );
    pole.position.y = TRACK_TOP_Y + 0.575;
    pole.position.z = -0.44;
    g.add(pole);

    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.12, 0.03),
      new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.35 })
    );
    flag.position.set(0, TRACK_TOP_Y + 1.12, -0.44);
    g.add(flag);
    return g;
  };

  ampMarkerPos = makeAmpFlag(0xf59e0b);
  ampMarkerNeg = makeAmpFlag(0xf59e0b);
  markersGroup.add(ampMarkerPos);
  markersGroup.add(ampMarkerNeg);
  updateAmplitudeMarkers();
}

function updateAmplitudeMarkers() {
  if (!markersGroup) return;
  markersGroup.visible = showMarkers.value;
  const amp = Math.min(4.8, idealAmplitude.value);
  ampMarkerPos.visible = amp > 0.15;
  ampMarkerNeg.visible = amp > 0.15;
  ampMarkerPos.position.x = amp;
  ampMarkerNeg.position.x = -amp;
}

function buildVectorArrows() {
  vectorsGroup = new THREE.Group();
  scene.add(vectorsGroup);

  const dir = new THREE.Vector3(1, 0, 0);
  const origin = new THREE.Vector3(0, 0, 0);

  arrowVel = new THREE.ArrowHelper(dir, origin, 1, 0x10b981, 0.28, 0.16);
  arrowSpring = new THREE.ArrowHelper(dir, origin, 1, 0xf59e0b, 0.28, 0.16);
  arrowDamping = new THREE.ArrowHelper(dir, origin, 1, 0x8b5cf6, 0.26, 0.15);
  arrowAccel = new THREE.ArrowHelper(dir, origin, 1, 0xf43f5e, 0.26, 0.15);

  vectorsGroup.add(arrowVel, arrowSpring, arrowDamping, arrowAccel);
}

function updateVectorArrows() {
  vectorsGroup.visible = showVectors.value;
  if (!showVectors.value) return;

  const x = currentData.position;
  const setArrow = (
    arrow: THREE.ArrowHelper,
    value: number,
    scale: number,
    y: number,
    z: number
  ) => {
    const mag = Math.abs(value) * scale;
    if (mag < 0.08) {
      arrow.visible = false;
      return;
    }
    arrow.visible = true;
    arrow.position.set(x, y, z);
    arrow.setDirection(new THREE.Vector3(value >= 0 ? 1 : -1, 0, 0));
    const len = Math.min(2.8, mag);
    arrow.setLength(len, Math.min(0.28, len * 0.35), Math.min(0.16, len * 0.2));
  };

  setArrow(arrowVel, currentData.velocity, 0.28, DECK_Y + 1.05, 0);
  setArrow(arrowSpring, currentData.fSpring, 0.075, DECK_Y + 0.42, 0.56);
  setArrow(arrowDamping, currentData.fDamping, 0.14, DECK_Y + 0.18, 0.56);
  setArrow(arrowAccel, currentData.acceleration, 0.15, DECK_Y + 0.78, -0.52);
}

function initOrbitControls() {
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.minDistance = 4;
  controls.maxDistance = 28;
  controls.target.set(0, 1.55, -0.6);
  controls.update();
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const finalZ = Math.min(controls.maxDistance * 0.9, 11.4 * aspectScale);
  camera.position.set(1.8, 4.6, finalZ);
  controls.target.set(0, 1.55, -0.6);
  controls.update();
}

function setFrontRulerView() {
  camera.position.set(0, 1.75, 11.8);
  controls.target.set(0, 1.45, 0);
  controls.update();
}

// ==========================================
// POLYFORK LOW-POLY 3D ASSET LOADING
// ==========================================
async function loadPolyforkAssets() {
  const results = await Promise.allSettled([
    loadPolyforkModel("/models/polyfork/timber-crate.glb", {
      targetHeight: 0.72,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/display-plinth.glb", {
      targetHeight: PLINTH_HEIGHT,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/lab-floor-tile.glb", {
      targetLength: FLOOR_TILE_SIZE,
      alignBottomToZero: true,
      castShadow: false,
      receiveShadow: true,
    }),
    loadPolyforkModel("/models/polyfork/lab-bench.glb", {
      targetLength: 2.8,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/lab-stool.glb", {
      targetHeight: 0.85,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/oscilloscope-bench-station.glb", {
      targetLength: 1.05,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/gauge-and-valve-panel.glb", {
      targetLength: 1.85,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/teaching-board.glb", {
      targetLength: 4.8,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/brass-and-glass-railing.glb", {
      targetLength: 2.6,
      alignBottomToZero: true,
    }),
  ]);

  let hadError = false;
  const pick = (
    idx: number,
    fallback: () => NormalizedPolyforkModel
  ): NormalizedPolyforkModel => {
    const res = results[idx];
    if (res && res.status === "fulfilled") {
      loadedModels.push(res.value);
      return res.value;
    }
    hadError = true;
    const fb = fallback();
    loadedModels.push(fb);
    return fb;
  };

  const crateModel = pick(0, () => createFallbackModel(0.74, 0.72, 0.74, 0x3b82f6, true));
  const plinthModel = pick(1, () => createFallbackModel(0.95, PLINTH_HEIGHT, 0.95, 0x64748b, true));
  const tileModel = pick(2, () => createFallbackModel(FLOOR_TILE_SIZE, 0.08, FLOOR_TILE_SIZE, 0xe2e8f0, true));
  const benchModel = pick(3, () => createFallbackModel(2.8, 1.35, 0.9, 0x94a3b8, true));
  const stoolModel = pick(4, () => createFallbackModel(0.55, 0.85, 0.55, 0x475569, true));
  const scopeModel = pick(5, () => createFallbackModel(1.05, 0.42, 0.35, 0x334155, true));
  const gaugeModel = pick(6, () => createFallbackModel(1.85, 1.15, 0.5, 0x64748b, true));
  const boardModel = pick(7, () => createFallbackModel(4.8, 1.85, 0.25, 0x1e3a34, true));
  const railModel = pick(8, () => createFallbackModel(2.6, 1.0, 0.14, 0xcab072, true));

  assetLoadError.value = hadError;

  // 1. Mount hero oscillating mass crate cleanly on top of sled deck
  baseCrateHalfExtents.copy(crateModel.halfExtents);
  crateMountGroup.add(crateModel.object);
  syncMassVisualAndBodyScale();

  // 2. Place 3 sleekly proportioned air-track support plinths (left, center, right)
  for (const px of [-5.2, 0, 5.2]) {
    const p = plinthModel.object.clone();
    p.scale.set(0.62, 1.0, 0.72);
    p.position.set(px, 0, 0);
    scene.add(p);
  }

  // 3. Tiled lab floor zone (flush top at y = 0)
  const tileTopOffset = -tileModel.size.y;
  for (let gx = -4; gx <= 4; gx++) {
    for (let gz = -3; gz <= 2; gz++) {
      const tile = tileModel.object.clone();
      tile.position.set(gx * FLOOR_TILE_SIZE, tileTopOffset, gz * FLOOR_TILE_SIZE - 0.5);
      scene.add(tile);
    }
  }

  // 4. Rear laboratory benches
  const rightBench = benchModel.object.clone();
  rightBench.position.set(5.4, 0, -6.4);
  scene.add(rightBench);

  const leftBench = benchModel.object.clone();
  leftBench.position.set(-5.4, 0, -6.4);
  scene.add(leftBench);

  // 5. Lab stool beside right bench
  const stool1 = stoolModel.object.clone();
  stool1.position.set(4.5, 0, -5.2);
  stool1.rotation.y = -0.35;
  scene.add(stool1);

  const stool2 = stoolModel.object.clone();
  stool2.position.set(-4.3, 0, -5.2);
  stool2.rotation.y = 0.4;
  scene.add(stool2);

  // 6. Display plinth + Oscilloscope station beside right end of apparatus
  const scopePlinth = plinthModel.object.clone();
  scopePlinth.scale.set(0.85, 1.0, 0.55);
  scopePlinth.position.set(6.95, 0, -2.5);
  scene.add(scopePlinth);

  scopeModel.object.position.set(6.95, PLINTH_HEIGHT, -2.5);
  scopeModel.object.rotation.y = -0.42;
  scene.add(scopeModel.object);

  // 7. Gauge & valve air-supply manifold on left rear plinth (feeds compressed air to track)
  const gaugePlinth = plinthModel.object.clone();
  gaugePlinth.scale.set(1.25, 0.9, 0.55);
  gaugePlinth.position.set(-7.1, 0, -2.4);
  scene.add(gaugePlinth);

  gaugeModel.object.position.set(-7.1, PLINTH_HEIGHT * 0.9, -2.4);
  gaugeModel.object.rotation.y = 0.45;
  scene.add(gaugeModel.object);

  // 8. Center teaching board mounted cleanly along the back wall with crisp SHM formulas
  boardModel.object.position.set(0, 1.65, -7.25);
  scene.add(boardModel.object);

  boardFormulaTexture = createBoardFormulaTexture();
  const chalkMat = new THREE.MeshBasicMaterial({ map: boardFormulaTexture });
  const chalkPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.25, 1.48),
    chalkMat
  );
  chalkPlane.position.set(0, 1.65 + boardModel.size.y * 0.51, -7.08);
  scene.add(chalkPlane);

  // 9. Low-profile brass & glass perimeter railing framing left/right rear corners
  for (const rx of [-7.9, 7.9]) {
    const r = railModel.object.clone();
    r.position.set(rx, 0, -6.9);
    scene.add(r);
  }
}

function syncMassVisualAndBodyScale() {
  // Subtle physical mass scaling (volume ∝ m -> linear scale ∝ cbrt(m / 2))
  const scale = Math.min(1.36, Math.max(0.72, Math.cbrt(params.mass / 2.0)));
  if (crateMountGroup) {
    crateMountGroup.scale.setScalar(scale);
  }

  if (world && blockBody) {
    // Rebuild Box shape halfExtents directly from normalized model size + sled height
    const halfX = Math.max(SLED_HALF_W, baseCrateHalfExtents.x * scale);
    const halfY = (SLED_HEIGHT + baseCrateHalfExtents.y * 2 * scale) / 2;
    const halfZ = Math.max(SLED_DEPTH / 2, baseCrateHalfExtents.z * scale);

    if (blockShape) {
      blockBody.removeShape(blockShape);
    }
    blockShape = new CANNON.Box(new CANNON.Vec3(halfX, halfY, halfZ));
    blockBody.addShape(blockShape);
    blockBody.mass = params.mass;
    blockBody.updateMassProperties();
  }
}

// ==========================================
// CANNON-ES PHYSICS ENGINE
// ==========================================
function initPhysics() {
  world = new CANNON.World();
  world.gravity.set(0, 0, 0); // Horizontal air-track constraint cancels gravity & normal force
  world.broadphase = new CANNON.NaiveBroadphase();

  const frictionless = new CANNON.Material("airTrack");
  blockBody = new CANNON.Body({
    mass: params.mass,
    material: frictionless,
    linearDamping: 0,
    angularDamping: 0,
  });
  blockBody.linearFactor.set(1, 0, 0);
  blockBody.angularFactor.set(0, 0, 0);

  blockShape = new CANNON.Box(new CANNON.Vec3(SLED_HALF_W, 0.5, SLED_DEPTH / 2));
  blockBody.addShape(blockShape);
  world.addBody(blockBody);

  // Evaluate Hooke's law + viscous damping on EVERY substep for sharp accuracy
  preStepHandler = () => {
    const x = blockBody.position.x;
    const v = blockBody.velocity.x;
    const fSpring = -params.k * x;
    const fDamping = -params.damping * v;
    blockBody.force.set(fSpring + fDamping, 0, 0);
  };
  world.addEventListener("preStep", preStepHandler);
}

function computeInstantState() {
  const x = blockBody.position.x;
  const v = blockBody.velocity.x;
  const fSpring = -params.k * x;
  const fDamping = -params.damping * v;
  const fNet = fSpring + fDamping;
  const a = fNet / params.mass;
  const ke = 0.5 * params.mass * v * v;
  const pe = 0.5 * params.k * x * x;
  return { x, v, a, fSpring, fDamping, fNet, ke, pe, energy: ke + pe };
}

function applyStateToCurrentData(st: ReturnType<typeof computeInstantState>) {
  currentData.position = st.x;
  currentData.velocity = st.v;
  currentData.acceleration = st.a;
  currentData.fSpring = st.fSpring;
  currentData.fDamping = st.fDamping;
  currentData.fNet = st.fNet;
  currentData.ke = st.ke;
  currentData.pe = st.pe;
  currentData.energy = st.energy;
}

// ==========================================
// SIMULATION LOOP & CONTROLS
// ==========================================
function resetSimulation() {
  hasStarted.value = false;
  isPaused.value = false;
  frameCounter = 0;
  measuredPeriod.value = null;
  lastPositiveCrossingTime = null;

  const clampedX = Math.max(MIN_CART_X, Math.min(MAX_CART_X, params.initialX));
  blockBody.position.set(clampedX, TRACK_TOP_Y + 0.5, 0);
  blockBody.velocity.set(params.initialV, 0, 0);
  blockBody.force.set(0, 0, 0);
  blockBody.mass = params.mass;
  blockBody.updateMassProperties();

  currentData.time = 0;
  prevPosition = clampedX;
  const st = computeInstantState();
  applyStateToCurrentData(st);
  initialEnergy.value = st.energy;

  clearLogs();
  waveHistory = [{ x: st.x, t: 0 }];
  logFrame(st);
  updateAmplitudeMarkers();
  syncVisuals();
  updateChart();
}

function startOrResume() {
  if (!hasStarted.value) {
    hasStarted.value = true;
    isPaused.value = false;
  } else if (isPaused.value) {
    isPaused.value = false;
  }
}

function togglePause() {
  if (!hasStarted.value) return;
  isPaused.value = !isPaused.value;
  if (isPaused.value) {
    updateChart();
  }
}

function applyPreset(name: "ideal" | "underdamped" | "critical" | "overdamped") {
  if (name === "ideal") {
    params.mass = 2.0;
    params.k = 8.0;
    params.damping = 0.0;
    params.initialX = 3.0;
    params.initialV = 0.0;
  } else if (name === "underdamped") {
    params.mass = 2.0;
    params.k = 12.0;
    params.damping = 0.9;
    params.initialX = 3.2;
    params.initialV = 0.0;
  } else if (name === "critical") {
    params.mass = 2.0;
    params.k = 8.0;
    params.damping = Number((2 * Math.sqrt(params.k * params.mass)).toFixed(2));
    params.initialX = 3.2;
    params.initialV = 0.0;
  } else if (name === "overdamped") {
    params.mass = 2.0;
    params.k = 8.0;
    params.damping = 14.0;
    params.initialX = 3.2;
    params.initialV = 0.0;
  }
  syncMassVisualAndBodyScale();
  resetSimulation();
  startOrResume();
}

function onMassOrSpringChange() {
  syncMassVisualAndBodyScale();
  updateAmplitudeMarkers();
  const st = computeInstantState();
  applyStateToCurrentData(st);
  if (!hasStarted.value) {
    initialEnergy.value = st.energy;
    if (dataLog.value.length === 1) {
      dataLog.value[0] = { time: 0, ...st };
    }
    updateChart();
  }
  syncVisuals();
}

function onDampingChange() {
  const st = computeInstantState();
  applyStateToCurrentData(st);
}

function onInitialConditionChange() {
  updateAmplitudeMarkers();
  if (!hasStarted.value) {
    resetSimulation();
  }
}

function toggleVectors() {
  showVectors.value = !showVectors.value;
  updateVectorArrows();
}

function toggleWaveTrail() {
  showWaveTrail.value = !showWaveTrail.value;
  updateWaveRibbon();
}

function toggleMarkers() {
  showMarkers.value = !showMarkers.value;
  updateAmplitudeMarkers();
}

function stepSimulation() {
  if (!hasStarted.value || isPaused.value) return;

  prevPosition = blockBody.position.x;

  // Sub-step cannon-es world (240 Hz effective)
  const subDt = FIXED_TIME_STEP / PHYSICS_SUBSTEPS;
  world.step(subDt, FIXED_TIME_STEP, PHYSICS_SUBSTEPS);

  // Soft elastic bumper guards so extreme initial velocity never pierces bulkhead
  if (blockBody.position.x < MIN_CART_X) {
    blockBody.position.x = MIN_CART_X;
    if (blockBody.velocity.x < 0) blockBody.velocity.x *= -0.82;
  } else if (blockBody.position.x > MAX_CART_X) {
    blockBody.position.x = MAX_CART_X;
    if (blockBody.velocity.x > 0) blockBody.velocity.x *= -0.82;
  }

  currentData.time += FIXED_TIME_STEP;
  const st = computeInstantState();
  applyStateToCurrentData(st);

  // Detect positive-going equilibrium crossings to measure period live
  if (prevPosition < 0 && st.x >= 0 && st.v > 0.05) {
    if (lastPositiveCrossingTime !== null) {
      const dtPeriod = currentData.time - lastPositiveCrossingTime;
      if (dtPeriod > 0.15) {
        measuredPeriod.value = dtPeriod;
      }
    }
    lastPositiveCrossingTime = currentData.time;
  }

  waveHistory.push({ x: st.x, t: currentData.time });
  if (waveHistory.length > WAVE_MAX_SAMPLES * 2) {
    waveHistory.splice(0, waveHistory.length - WAVE_MAX_SAMPLES * 2);
  }

  logFrame(st);
  frameCounter++;
  if (frameCounter % CHART_UPDATE_INTERVAL === 0) {
    updateChart();
  }
}

function syncVisuals() {
  const x = blockBody.position.x;
  cartGroup.position.x = x;
  updateHelicalSpringGeometry(WALL_FACE_X + 0.04, x - SLED_HALF_W - 0.04);
  updateWaveRibbon();
  updateVectorArrows();
}

function startAnimationLoop() {
  const animate = () => {
    animationFrameId = requestAnimationFrame(animate);
    stepSimulation();
    syncVisuals();
    controls.update();
    renderer.render(scene, camera);
  };
  animate();
}

// ==========================================
// DATA LOGGING & CSV EXPORT
// ==========================================
function logFrame(st: ReturnType<typeof computeInstantState>) {
  if (dataLog.value.length >= MAX_LOG_ENTRIES) {
    dataLog.value.shift();
  }
  dataLog.value.push({
    time: currentData.time,
    x: st.x,
    v: st.v,
    a: st.a,
    fSpring: st.fSpring,
    fDamping: st.fDamping,
    fNet: st.fNet,
    ke: st.ke,
    pe: st.pe,
    energy: st.energy,
  });
}

function clearLogs() {
  dataLog.value = [];
}

function exportLogsToCSV() {
  const headers = [
    "Time (s)",
    "Position x (m)",
    "Velocity v (m/s)",
    "Acceleration a (m/s^2)",
    "Spring Force Fs (N)",
    "Damping Force Fd (N)",
    "Net Force Fnet (N)",
    "Kinetic Energy K (J)",
    "Potential Energy U (J)",
    "Total Energy E (J)",
  ];
  const rows = dataLog.value.map((d) => [
    d.time.toFixed(4),
    d.x.toFixed(5),
    d.v.toFixed(5),
    d.a.toFixed(5),
    d.fSpring.toFixed(5),
    d.fDamping.toFixed(5),
    d.fNet.toFixed(5),
    d.ke.toFixed(5),
    d.pe.toFixed(5),
    d.energy.toFixed(5),
  ]);
  downloadCSV(headers, rows, "shm_simulation_data.csv");
}

function exportChartCSV() {
  const logs = dataLog.value;
  if (activeChart.value === "x") {
    downloadCSV(
      ["Time (s)", "Position x (m)"],
      logs.map((d) => [d.time.toFixed(4), d.x.toFixed(5)]),
      "shm_chart_position.csv"
    );
  } else if (activeChart.value === "v") {
    downloadCSV(
      ["Time (s)", "Velocity v (m/s)"],
      logs.map((d) => [d.time.toFixed(4), d.v.toFixed(5)]),
      "shm_chart_velocity.csv"
    );
  } else if (activeChart.value === "a") {
    downloadCSV(
      ["Time (s)", "Acceleration a (m/s^2)"],
      logs.map((d) => [d.time.toFixed(4), d.a.toFixed(5)]),
      "shm_chart_acceleration.csv"
    );
  } else if (activeChart.value === "energy") {
    downloadCSV(
      ["Time (s)", "Kinetic Energy K (J)", "Potential Energy U (J)", "Total Energy E (J)"],
      logs.map((d) => [d.time.toFixed(4), d.ke.toFixed(5), d.pe.toFixed(5), d.energy.toFixed(5)]),
      "shm_chart_energy.csv"
    );
  } else if (activeChart.value === "forces") {
    downloadCSV(
      ["Time (s)", "Spring Force Fs (N)", "Damping Force Fd (N)", "Net Force Fnet (N)"],
      logs.map((d) => [d.time.toFixed(4), d.fSpring.toFixed(5), d.fDamping.toFixed(5), d.fNet.toFixed(5)]),
      "shm_chart_forces.csv"
    );
  } else {
    downloadCSV(
      ["Position x (m)", "Velocity v (m/s)"],
      logs.map((d) => [d.x.toFixed(5), d.v.toFixed(5)]),
      "shm_chart_phase_space.csv"
    );
  }
}

function downloadCSV(headers: string[], rows: (string | number)[][], filename: string) {
  const content = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ==========================================
// CHART.JS SETUP & REAL-TIME UPDATES
// ==========================================
function initChart() {
  if (!chartCanvasRef.value) return;
  chartInstance = new Chart(chartCanvasRef.value, {
    type: "line",
    data: {
      datasets: [],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      parsing: false,
      elements: {
        point: { radius: 0 },
        line: { borderWidth: 2, tension: 0.1 },
      },
      scales: {
        x: {
          type: "linear",
          title: { display: true, text: ui.value.chartTimeX, font: { size: 11, weight: "bold" } },
          ticks: { maxTicksLimit: 6, font: { size: 10 } },
        },
        y: {
          title: { display: true, text: ui.value.chartDispY, font: { size: 11, weight: "bold" } },
          ticks: { maxTicksLimit: 6, font: { size: 10 } },
        },
      },
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 10, font: { size: 10 }, padding: 8 },
        },
      },
    },
  });
}

function sampleLogsForChart(): LogEntry[] {
  const logs = dataLog.value;
  if (logs.length <= MAX_CHART_POINTS) return logs;
  // Show the most recent sliding window for smooth live readability
  return logs.slice(logs.length - MAX_CHART_POINTS);
}

function updateChart() {
  if (!chartInstance) return;
  const src = sampleLogsForChart();
  const kind = activeChart.value;

  const xScale = chartInstance.options.scales!.x as any;
  const yScale = chartInstance.options.scales!.y as any;

  if (kind === "x") {
    xScale.title.text = ui.value.chartTimeX;
    yScale.title.text = ui.value.chartDispY;
    chartInstance.data.datasets = [
      {
        label: ui.value.chartPosLabel,
        data: src.map((d) => ({ x: d.time, y: d.x })),
        borderColor: "#2563eb",
        backgroundColor: "rgba(37, 99, 235, 0.12)",
      },
    ];
  } else if (kind === "v") {
    xScale.title.text = ui.value.chartTimeX;
    yScale.title.text = ui.value.chartVelY;
    chartInstance.data.datasets = [
      {
        label: ui.value.chartVelY,
        data: src.map((d) => ({ x: d.time, y: d.v })),
        borderColor: "#059669",
      },
    ];
  } else if (kind === "a") {
    xScale.title.text = ui.value.chartTimeX;
    yScale.title.text = ui.value.chartAccelY;
    chartInstance.data.datasets = [
      {
        label: ui.value.chartAccelY,
        data: src.map((d) => ({ x: d.time, y: d.a })),
        borderColor: "#e11d48",
      },
    ];
  } else if (kind === "energy") {
    xScale.title.text = ui.value.chartTimeX;
    yScale.title.text = ui.value.chartEnergyY;
    chartInstance.data.datasets = [
      {
        label: ui.value.chartKELabel,
        data: src.map((d) => ({ x: d.time, y: d.ke })),
        borderColor: "#059669",
      },
      {
        label: ui.value.chartPELabel,
        data: src.map((d) => ({ x: d.time, y: d.pe })),
        borderColor: "#d97706",
      },
      {
        label: ui.value.chartTotalELabel,
        data: src.map((d) => ({ x: d.time, y: d.energy })),
        borderColor: "#1e293b",
        borderDash: [5, 4],
      },
    ];
  } else if (kind === "forces") {
    xScale.title.text = ui.value.chartTimeX;
    yScale.title.text = ui.value.chartForceY;
    chartInstance.data.datasets = [
      {
        label: ui.value.chartSpringLabel,
        data: src.map((d) => ({ x: d.time, y: d.fSpring })),
        borderColor: "#d97706",
      },
      {
        label: ui.value.chartDampingLabel,
        data: src.map((d) => ({ x: d.time, y: d.fDamping })),
        borderColor: "#7c3aed",
      },
      {
        label: ui.value.chartNetLabel,
        data: src.map((d) => ({ x: d.time, y: d.fNet })),
        borderColor: "#0284c7",
        borderDash: [4, 3],
      },
    ];
  } else {
    // Phase Space: keep more history so full spiral/ellipse is visible
    const phaseSrc =
      dataLog.value.length > 900
        ? dataLog.value.filter((_, idx) => idx % Math.ceil(dataLog.value.length / 900) === 0)
        : dataLog.value;
    xScale.title.text = ui.value.chartDispY;
    yScale.title.text = ui.value.chartVelY;
    chartInstance.data.datasets = [
      {
        label: ui.value.chartPhaseLabel,
        data: phaseSrc.map((d) => ({ x: d.x, y: d.v })),
        borderColor: "#7c3aed",
        borderWidth: 1.8,
        tension: 0,
      },
    ];
  }

  chartInstance.update("none");
}

// ==========================================
// WINDOW RESIZE & SIDEBAR DRAG RESIZING
// ==========================================
function clampSidebarWidth(target: number): number {
  const dynamicMax = Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH - 8);
  const upper = Math.min(MAX_SIDEBAR_WIDTH, dynamicMax);
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(upper, target));
}

function onWindowResize() {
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
}

function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing = true;
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
  window.addEventListener("mousemove", onResizerMove);
  window.addEventListener("mouseup", stopResize);
}

function onResizerMove(e: MouseEvent) {
  if (!isResizing) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  const requested = window.innerWidth - e.clientX;
  sidebarWidth.value = clampSidebarWidth(requested);
  onWindowResize();
}

function stopResize() {
  if (!isResizing) return;
  isResizing = false;
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
  window.removeEventListener("mousemove", onResizerMove);
  window.removeEventListener("mouseup", stopResize);
  onWindowResize();
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background-color: rgba(100, 116, 139, 0.35);
  border-radius: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background-color: rgba(100, 116, 139, 0.6);
}
</style>
