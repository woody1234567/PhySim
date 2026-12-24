<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- Left Panel (Desktop) / Top Panel (Mobile): 3D Simulation Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-sky-100"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
      ></canvas>

      <!-- Loading Indicator -->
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

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Overlay HUD -->
        <div
          class="rounded-xl bg-slate-900/78 text-white backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs md:text-sm shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[225px]"
        >
          <div
            class="font-bold text-amber-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5"
          >
            <Icon name="lucide:circle-dashed" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div>
            {{ ui.statusLabel }}
            <span :class="statusColorClass" class="font-semibold">{{
              simulationStatus
            }}</span>
          </div>
          <div>{{ ui.timeLabel }} {{ liveData.t }} s</div>
          <div>{{ ui.heightLabel }} {{ liveData.y }} m</div>
          <div>{{ ui.speedLabel }} {{ liveData.speed }} m/s</div>
          <div>{{ ui.normalLabel }} {{ liveData.normalForce }} N</div>
          <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
            <div class="text-sky-300">
              {{ ui.totalELabel }} {{ liveData.eTotal }} J
            </div>
            <div v-if="isCircularBowl" class="text-emerald-300">
              v<sub>circ</sub>: {{ circularOrbitSpeed.toFixed(2) }} m/s
            </div>
            <div v-else class="text-amber-200">
              {{ ui.ratioLabel }} {{ (params.a / params.b).toFixed(2) }}
            </div>
            <div class="text-rose-200">
              {{ ui.driftLabel }} {{ liveData.energyDrift }}%
            </div>
          </div>
        </div>

        <!-- Top Right Actions -->
        <div class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2">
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
            <span class="hidden sm:inline">{{ ui.vectors }}</span>
          </button>
          <button
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showTrail
                ? 'btn-secondary border-secondary'
                : 'bg-base-100/80 border-base-300 hover:bg-base-200'
            "
            :title="ui.toggleTrailTitle"
            @click="toggleTrail"
          >
            <Icon name="lucide:activity" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.trail }}</span>
          </button>
          <button
            class="btn btn-circle btn-ghost btn-xs sm:btn-md text-primary-focus bg-base-100/80 backdrop-blur hover:bg-base-200 shadow transition-all"
            :title="ui.physicsExplanation"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:help-circle" class="h-4 w-4 sm:h-6 sm:w-6" />
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar (Asset Notice + Vector Legend) -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <!-- Asset Fallback Banner -->
        <div
          v-if="assetLoadError"
          class="pointer-events-auto alert alert-warning py-1.5 px-2.5 sm:py-2 sm:px-3 text-[10px] sm:text-xs max-w-sm shadow"
        >
          <Icon name="lucide:alert-triangle" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
          <span>{{ ui.assetFallback }}</span>
        </div>

        <!-- Vector Legend -->
        <div
          v-if="showVectors"
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-white backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] font-mono shadow border border-white/10 flex flex-wrap gap-x-2.5 gap-y-0.5 sm:gap-x-3 sm:gap-y-1"
        >
          <span class="flex items-center gap-1 sm:gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-emerald-400"></span>
            {{ ui.legendV }}
          </span>
          <span class="flex items-center gap-1 sm:gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-400"></span>
            {{ ui.legendN }}
          </span>
          <span class="flex items-center gap-1 sm:gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-rose-500"></span>
            {{ ui.legendG }}
          </span>
          <span
            v-if="params.frictionEnabled"
            class="flex items-center gap-1 sm:gap-1.5"
          >
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-purple-400"></span>
            F<sub>f</sub> ({{ ui.legendF }})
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
                  1. 拋物面幾何結構
                </h4>
                <p>
                  質量為 <MathLatex formula="m" /> 的質點受限於光滑橢圓拋物面盆內滑動，其垂直高度
                  <MathLatex formula="y" />（採用 Three.js Y 軸向上座標系）定義為：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="y = a x^2 + b z^2"
                    :inline="false"
                  />
                </div>
                <p>
                  其中 <MathLatex formula="a > 0" /> 與
                  <MathLatex formula="b > 0" /> 分別控制沿
                  <MathLatex formula="x" /> 軸與 <MathLatex formula="z" /> 軸的曲率。向內的單位法向量為：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\hat{\mathbf{n}} = \frac{(-2ax,\; 1,\; -2bz)}{\sqrt{1 + 4a^2x^2 + 4b^2z^2}}"
                    :inline="false"
                  />
                </div>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. 拉格朗日約束與正向力
                </h4>
                <p>
                  將牛頓第二定律投影至曲面法線方向，可消去切線加速度並得到精確的正向反作用力：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="N = \frac{m\left(g + 2a\dot{x}^2 + 2b\dot{z}^2\right)}{\sqrt{1 + 4a^2x^2 + 4b^2z^2}}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  注意曲率項
                  <MathLatex formula="2a\dot{x}^2 + 2b\dot{z}^2" />：當球高速通過碗底時，正向力
                  <MathLatex formula="N" /> 會遠大於其重量 <MathLatex formula="mg" />。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. 圓形軌道與利薩如曲線
                </h4>
                <p>
                  對於無摩擦的圓形碗（<MathLatex formula="a = b" />），從高度
                  <MathLatex formula="y_0" /> 沿切線發射時，形成完美水平圓形軌道的條件為：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="v_{\text{circ}} = \sqrt{2 g y_0}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  值得注意的是，<MathLatex formula="v_{\text{circ}}" /> 僅與重力及高度有關，與曲率
                  <MathLatex formula="a" /> 無關。當 <MathLatex formula="a \ne b" /> 時，正交方向的振盪週期不同，俯視圖會呈現豐富的玫瑰線／利薩如曲線。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  4. 能量守恆與摩擦
                </h4>
                <p>
                  以碗底頂點（<MathLatex formula="y = 0" />）為高度基準，滑動質點的力學能為：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="E = K + U = \frac{1}{2}m|\mathbf{v}|^2 + mgy"
                    :inline="false"
                  />
                </div>
                <p>
                  開啟庫倫動摩擦 <MathLatex formula="F_f = \mu N" /> 時，力學能會平順地以熱能
                  <MathLatex formula="Q = |W_f| = \int \mu N \, ds" /> 耗散，總能量
                  <MathLatex formula="E + Q" /> 保持守恆。模擬採用四階龍格–庫塔法（RK4）子步長整合精確的拉格朗日方程式，並同步
                  <code>cannon-es</code> 物理世界。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">5. 操作說明</h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>初始高度 (<MathLatex formula="y_0" />)：</strong>設定球在碗 +X 軸上的起始高度。
                  </li>
                  <li>
                    <strong>切線速率 (<MathLatex formula="v_{t,0}" />)：</strong>加入沿 Z 軸的切線初速。當
                    <MathLatex formula="a = b" /> 時，可點擊<em>圓形軌道</em>預設值。
                  </li>
                  <li>
                    <strong>曲率 (<MathLatex formula="a, b" />)：</strong>即時改變橢圓拋物面的形狀與等高線環。
                  </li>
                  <li>
                    <strong>摩擦力 (<MathLatex formula="\mu" />)：</strong>啟用動摩擦力，觀察軌道向內螺旋減速至靜止。
                  </li>
                </ul>
              </section>
            </template>
            <template v-else>
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. Paraboloid Surface Geometry
                </h4>
                <p>
                  A particle of mass <MathLatex formula="m" /> is constrained to
                  slide on a smooth elliptic paraboloid basin defined in vertical
                  height <MathLatex formula="y" /> (using Three.js Y-up
                  coordinates):
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="y = a x^2 + b z^2"
                    :inline="false"
                  />
                </div>
                <p>
                  where <MathLatex formula="a > 0" /> and
                  <MathLatex formula="b > 0" /> control curvature along the
                  <MathLatex formula="x" />- and <MathLatex formula="z" />-axes
                  respectively. The inward unit normal vector is:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\hat{\mathbf{n}} = \frac{(-2ax,\; 1,\; -2bz)}{\sqrt{1 + 4a^2x^2 + 4b^2z^2}}"
                    :inline="false"
                  />
                </div>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. Lagrangian Constraint &amp; Normal Force
                </h4>
                <p>
                  Projecting Newton's second law onto the surface normal cancels
                  tangential acceleration and yields the exact normal reaction
                  force:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="N = \frac{m\left(g + 2a\dot{x}^2 + 2b\dot{z}^2\right)}{\sqrt{1 + 4a^2x^2 + 4b^2z^2}}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  Notice the curvature term
                  <MathLatex formula="2a\dot{x}^2 + 2b\dot{z}^2" />: as the ball
                  speeds through the bottom of the bowl, <MathLatex formula="N" />
                  rises well above its weight <MathLatex formula="mg" />.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. Circular Orbits &amp; Lissajous Motion
                </h4>
                <p>
                  For a circular bowl (<MathLatex formula="a = b" />) with zero
                  friction, launching tangentially at height
                  <MathLatex formula="y_0" /> achieves a perfectly level circular
                  orbit when:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="v_{\text{circ}} = \sqrt{2 g y_0}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  Remarkably, <MathLatex formula="v_{\text{circ}}" /> depends only
                  on gravity and height — not on the curvature
                  <MathLatex formula="a" />. When <MathLatex formula="a \ne b" />,
                  the orthogonal oscillation periods differ and the top-down chart
                  reveals rich rosette / Lissajous curves.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  4. Energy Conservation &amp; Friction
                </h4>
                <p>
                  Measuring height from the bowl vertex (<MathLatex formula="y = 0" />),
                  the mechanical energy of the sliding particle is:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="E = K + U = \frac{1}{2}m|\mathbf{v}|^2 + mgy"
                    :inline="false"
                  />
                </div>
                <p>
                  When kinetic friction <MathLatex formula="F_f = \mu N" /> is
                  enabled, mechanical energy dissipates smoothly as heat
                  <MathLatex formula="Q = |W_f| = \int \mu N \, ds" />, while the
                  accounted sum <MathLatex formula="E + Q" /> remains constant.
                  The simulation integrates the exact Lagrangian equations with
                  4th-order Runge-Kutta (RK4) sub-steps alongside a synchronized
                  <code>cannon-es</code> world.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">5. Controls Guide</h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>Initial Height (<MathLatex formula="y_0" />):</strong>
                    Sets the starting elevation on the bowl's +X axis.
                  </li>
                  <li>
                    <strong>Launch Speed (<MathLatex formula="v_{t,0}" />):</strong>
                    Adds tangential velocity along the Z-axis. Try clicking
                    <em>Circular Orbit</em> when <MathLatex formula="a = b" />.
                  </li>
                  <li>
                    <strong>Curvature (<MathLatex formula="a, b" />):</strong>
                    Reshapes the elliptic paraboloid basin and updates contour
                    rings in real time.
                  </li>
                  <li>
                    <strong>Friction (<MathLatex formula="\mu" />):</strong>
                    Enables Coulomb kinetic friction so orbits spiral inward to
                    rest.
                  </li>
                </ul>
              </section>
            </template>

            <section class="pt-2 border-t border-base-300">
              <h4 class="font-bold text-sm text-secondary mb-1.5">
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
                    href="https://polyfork.dev/asset/cannonball-f87cdc"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Cannonball</a
                  >
                  by Polyfork (338 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/brass-and-glass-railing-e6a84e"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Brass and Glass Railing Run</a
                  >
                  by Polyfork (504 tris)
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
                <li>
                  <a
                    href="https://polyfork.dev/asset/display-plinth-7360f7"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Display Plinth</a
                  >
                  by Polyfork (172 tris)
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
                    href="https://polyfork.dev/asset/marble-inlay-floor-tile-12f451"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Marble Inlay Floor Tile</a
                  >
                  by Polyfork (368 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/granite-plaza-bench-bd4b97"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Granite Plaza Bench</a
                  >
                  by Polyfork (406 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/pine-tree-3ea075"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Pine Tree</a
                  >
                  by Polyfork (70 tris)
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

    <!-- Draggable Resizer Handle (Desktop only) -->
    <div
      class="hidden lg:flex w-2 h-full bg-base-300 hover:bg-primary cursor-col-resize items-center justify-center select-none transition-colors shadow-md shrink-0 z-20"
      :title="ui.resizeTitle"
      @mousedown="startResize"
    >
      <div class="h-8 w-1 bg-base-content/25 rounded"></div>
    </div>

    <!-- Right Panel (Desktop) / Bottom Tabbed Panel (Mobile): Sidebar -->
    <div
      class="flex flex-col w-full lg:h-full lg:w-[var(--sidebar-w)] lg:min-w-[260px] bg-base-100 lg:border-l border-t lg:border-t-0 border-base-300 shadow-2xl shrink-0 z-10"
      :style="{ '--sidebar-w': sidebarWidth + 'px' }"
    >
      <div
        class="p-3 sm:p-4 border-b border-base-300 font-bold text-base sm:text-lg bg-base-200 flex justify-between items-center gap-2"
      >
        <span class="flex items-center gap-2 truncate">
          <Icon name="lucide:sliders-horizontal" class="h-5 w-5 text-primary shrink-0" />
          <span class="truncate">{{ ui.sidebarTitle }}</span>
        </span>
        <div class="flex items-center gap-1 shrink-0">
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
            <div class="flex flex-col gap-3.5">
              <!-- Initial Height -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">
                    {{ ui.initialHeight }}
                  </span>
                  <span class="label-text-alt font-mono font-bold text-primary">
                    {{ params.startHeight.toFixed(2) }} m
                  </span>
                </label>
                <input
                  v-model.number="params.startHeight"
                  type="range"
                  min="0.6"
                  max="4.6"
                  step="0.1"
                  class="range range-sm lg:range-xs range-primary"
                  @input="onInitialParamChange"
                />
              </div>

              <!-- Initial Tangential Speed -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">
                    {{ ui.tangentialSpeed }} (v<sub>t,0</sub>)
                  </span>
                  <span class="label-text-alt font-mono font-bold text-secondary">
                    {{ params.initialSpeed.toFixed(2) }} m/s
                  </span>
                </label>
                <input
                  v-model.number="params.initialSpeed"
                  type="range"
                  min="0"
                  max="12"
                  step="0.1"
                  class="range range-sm lg:range-xs range-secondary"
                  @input="onInitialParamChange"
                />
                <div class="flex gap-1 mt-1.5">
                  <button
                    class="btn btn-xs h-7 lg:h-6 min-h-0 flex-1"
                    :class="
                      Math.abs(params.initialSpeed) < 0.05
                        ? 'btn-secondary'
                        : 'btn-outline'
                    "
                    @click="setLaunchSpeed(0)"
                  >
                    {{ ui.dropPreset }}
                  </button>
                  <button
                    class="btn btn-xs h-7 lg:h-6 min-h-0 flex-1"
                    :class="
                      isCircularBowl &&
                      Math.abs(params.initialSpeed - circularOrbitSpeed) < 0.1
                        ? 'btn-success'
                        : 'btn-outline'
                    "
                    @click="applyCircularOrbitPreset"
                  >
                    {{ ui.circularOrbitPreset }}
                  </button>
                </div>
              </div>

              <!-- Curvature a & b -->
              <div class="grid grid-cols-2 gap-2.5">
                <div class="form-control w-full">
                  <label class="label py-0.5">
                    <span class="label-text text-xs font-medium">
                      {{ ui.curvatureA }}
                    </span>
                    <span class="label-text-alt font-mono text-[11px] font-bold">
                      {{ params.a.toFixed(2) }}
                    </span>
                  </label>
                  <input
                    v-model.number="params.a"
                    type="range"
                    min="0.08"
                    max="0.28"
                    step="0.01"
                    class="range range-sm lg:range-xs range-accent"
                    @input="onGeometryChange"
                  />
                </div>
                <div class="form-control w-full">
                  <label class="label py-0.5">
                    <span class="label-text text-xs font-medium">
                      {{ ui.curvatureB }}
                    </span>
                    <span class="label-text-alt font-mono text-[11px] font-bold">
                      {{ params.b.toFixed(2) }}
                    </span>
                  </label>
                  <input
                    v-model.number="params.b"
                    type="range"
                    min="0.08"
                    max="0.28"
                    step="0.01"
                    class="range range-sm lg:range-xs range-accent"
                    @input="onGeometryChange"
                  />
                </div>
              </div>

              <!-- Bowl Shape Presets -->
              <div class="flex gap-1">
                <button
                  class="btn btn-xs h-7 lg:h-6 min-h-0 flex-1"
                  :class="
                    Math.abs(params.a - 0.12) < 0.005 &&
                    Math.abs(params.b - 0.12) < 0.005
                      ? 'btn-accent'
                      : 'btn-outline'
                  "
                  @click="setBowlShape(0.12, 0.12)"
                >
                  {{ ui.shapeCircular }}
                </button>
                <button
                  class="btn btn-xs h-7 lg:h-6 min-h-0 flex-1"
                  :class="
                    Math.abs(params.a - 0.09) < 0.005 &&
                    Math.abs(params.b - 0.22) < 0.005
                      ? 'btn-accent'
                      : 'btn-outline'
                  "
                  @click="setBowlShape(0.09, 0.22)"
                >
                  {{ ui.shapeElliptical }}
                </button>
                <button
                  class="btn btn-xs h-7 lg:h-6 min-h-0 flex-1"
                  :class="
                    Math.abs(params.a - 0.24) < 0.005 &&
                    Math.abs(params.b - 0.24) < 0.005
                      ? 'btn-accent'
                      : 'btn-outline'
                  "
                  @click="setBowlShape(0.24, 0.24)"
                >
                  {{ ui.shapeDeep }}
                </button>
              </div>

              <!-- Ball Mass -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">{{ ui.ballMass }}</span>
                  <span class="label-text-alt font-mono font-bold">
                    {{ params.mass.toFixed(1) }} kg
                  </span>
                </label>
                <input
                  v-model.number="params.mass"
                  type="range"
                  min="0.5"
                  max="10"
                  step="0.5"
                  class="range range-sm lg:range-xs"
                  @input="onMassChange"
                />
              </div>

              <!-- Gravity -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">{{ ui.gravity }}</span>
                  <span class="label-text-alt font-mono font-bold text-info">
                    {{ params.gravity.toFixed(2) }} m/s²
                  </span>
                </label>
                <input
                  v-model.number="params.gravity"
                  type="range"
                  min="1"
                  max="25"
                  step="0.05"
                  class="range range-sm lg:range-xs range-info"
                  @input="onGravityChange"
                />
                <div class="flex gap-1 mt-1.5">
                  <button
                    class="btn btn-xs h-7 lg:h-6 min-h-0 flex-1"
                    :class="
                      Math.abs(params.gravity - 9.81) < 0.05
                        ? 'btn-info'
                        : 'btn-outline'
                    "
                    @click="setGravity(9.81)"
                  >
                    {{ ui.earth }}
                  </button>
                  <button
                    class="btn btn-xs h-7 lg:h-6 min-h-0 flex-1"
                    :class="
                      Math.abs(params.gravity - 3.72) < 0.05
                        ? 'btn-info'
                        : 'btn-outline'
                    "
                    @click="setGravity(3.72)"
                  >
                    {{ ui.mars }}
                  </button>
                  <button
                    class="btn btn-xs h-7 lg:h-6 min-h-0 flex-1"
                    :class="
                      Math.abs(params.gravity - 1.62) < 0.05
                        ? 'btn-info'
                        : 'btn-outline'
                    "
                    @click="setGravity(1.62)"
                  >
                    {{ ui.moon }}
                  </button>
                </div>
              </div>

              <!-- Friction -->
              <div class="form-control">
                <label class="label cursor-pointer py-0.5">
                  <span class="label-text text-sm font-medium">
                    {{ ui.enableFriction }}
                  </span>
                  <input
                    v-model="params.frictionEnabled"
                    type="checkbox"
                    class="toggle toggle-sm toggle-primary"
                    @change="onFrictionToggle"
                  />
                </label>
              </div>

              <div v-if="params.frictionEnabled" class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">
                    {{ ui.frictionCoeff }}
                  </span>
                  <span class="label-text-alt font-mono font-bold text-primary">
                    {{ params.mu.toFixed(2) }}
                  </span>
                </label>
                <input
                  v-model.number="params.mu"
                  type="range"
                  min="0.01"
                  max="0.6"
                  step="0.01"
                  class="range range-sm lg:range-xs range-primary"
                />
              </div>

              <!-- Physics Insight Badge -->
              <div
                class="rounded-lg px-3 py-2 text-xs flex items-center gap-2 border"
                :class="
                  isCircularBowl
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                    : 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30'
                "
              >
                <Icon name="lucide:sparkles" class="h-4 w-4 shrink-0" />
                <span v-if="isCircularBowl">
                  {{ ui.insightCircular }}
                  <strong>v<sub>circ</sub> = {{ circularOrbitSpeed.toFixed(2) }} m/s</strong>
                </span>
                <span v-else>
                  {{ ui.insightAsymmetric }}
                  (<strong>T<sub>x</sub>={{ periodX.toFixed(2) }}s</strong>,
                  <strong>T<sub>z</sub>={{ periodZ.toFixed(2) }}s</strong>).
                </span>
              </div>

              <div class="divider my-0.5"></div>

              <!-- Action Buttons -->
              <div class="flex flex-col gap-2">
                <div class="grid grid-cols-2 gap-2">
                  <button
                    class="btn btn-sm btn-success font-bold"
                    :disabled="hasStarted && !isPaused && !isFinished"
                    @click="startOrResume"
                  >
                    <Icon name="lucide:play" class="h-4 w-4" />
                    {{
                      isFinished
                        ? ui.start
                        : hasStarted
                          ? isPaused
                            ? ui.resume
                            : ui.running
                          : ui.start
                    }}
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
                  :disabled="!hasStarted || isFinished"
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

        <!-- PANEL 2: Chart Panel (Live Real-Time) -->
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
                  <span class="label-text text-sm font-medium">{{ ui.plotVariable }}</span>
                </label>
                <select
                  v-model="chartVariable"
                  class="select select-bordered select-sm lg:select-xs w-full"
                >
                  <option value="energy">
                    {{ ui.chartOptEnergy }}
                  </option>
                  <option value="height">{{ ui.chartOptHeight }}</option>
                  <option value="speed">{{ ui.chartOptSpeed }}</option>
                  <option value="normal">
                    {{ ui.chartOptNormal }}
                  </option>
                  <option value="trajectory">
                    {{ ui.chartOptTrajectory }}
                  </option>
                  <option value="phaseSpace">
                    {{ ui.chartOptPhaseSpace }}
                  </option>
                </select>
              </div>

              <div
                class="h-60 sm:h-64 lg:h-52 w-full bg-white rounded-lg border border-base-300 p-1.5 relative"
              >
                <canvas ref="chartCanvasRef"></canvas>
              </div>

              <button
                class="btn btn-sm lg:btn-xs btn-secondary w-full"
                :disabled="logs.length === 0"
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
            <div class="overflow-x-auto">
              <table class="table table-xs table-zebra w-full font-mono">
                <thead>
                  <tr>
                    <th class="font-sans">{{ ui.colQuantity }}</th>
                    <th class="text-right font-sans">{{ ui.colValue }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowTime }}</td>
                    <td class="text-right font-bold">{{ liveData.t }} s</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowHeight }}</td>
                    <td class="text-right text-sky-600 dark:text-sky-400 font-bold">
                      {{ liveData.y }} m
                    </td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowHorizontal }}</td>
                    <td class="text-right">{{ liveData.xz }} m</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowSpeed }}</td>
                    <td class="text-right text-emerald-600 dark:text-emerald-400">
                      {{ liveData.speed }} m/s
                    </td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowAccel }}</td>
                    <td class="text-right">{{ liveData.accel }} m/s²</td>
                  </tr>
                  <tr class="bg-amber-500/10">
                    <td class="font-sans font-semibold text-amber-700 dark:text-amber-300">
                      {{ ui.rowNormalForce }}
                    </td>
                    <td class="text-right font-bold text-amber-700 dark:text-amber-300">
                      {{ liveData.normalForce }} N
                    </td>
                  </tr>
                  <tr v-if="params.frictionEnabled">
                    <td class="font-sans font-semibold text-purple-600 dark:text-purple-400">
                      {{ ui.rowFriction }} (F<sub>f</sub>)
                    </td>
                    <td class="text-right">{{ liveData.frictionForce }} N</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowKE }}</td>
                    <td class="text-right">{{ liveData.ke }} J</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowPE }}</td>
                    <td class="text-right">{{ liveData.pe }} J</td>
                  </tr>
                  <tr v-if="params.frictionEnabled">
                    <td class="font-sans font-semibold">{{ ui.rowFrictionLoss }}</td>
                    <td class="text-right">{{ liveData.frictionLoss }} J</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowTotalE }}</td>
                    <td class="text-right font-bold">{{ liveData.eTotal }} J</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowConserved }}</td>
                    <td class="text-right">{{ liveData.eConserved }} J</td>
                  </tr>
                </tbody>
              </table>

              <button
                class="btn btn-sm lg:btn-xs btn-block btn-outline mt-3"
                :disabled="logs.length === 0"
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
import Chart, { type ChartDataset } from "chart.js/auto";
import {
  usePolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

// ==========================================
// TYPES & CONSTANTS
// ==========================================
interface BowlState {
  t: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  accel: number;
  normalForce: number;
  frictionForce: number;
  ke: number;
  pe: number;
  frictionLoss: number;
  eTotal: number;
  eConserved: number;
  energyDriftPct: number;
}

type ChartVariable =
  | "energy"
  | "height"
  | "speed"
  | "normal"
  | "trajectory"
  | "phaseSpace";

type MobilePanelTab = "control" | "chart" | "data";

const DESKTOP_BREAKPOINT = 1024;
const FIXED_TIME_STEP = 1 / 60;
const RK4_SUBSTEPS = 8;
const BOWL_RIM_HEIGHT = 5.2;
const BOWL_VERTEX_Y = 0.72;
const FLOOR_TILE_SIZE = 4.0;
const PLINTH_HEIGHT = 1.05;
const MAX_TRAIL_POINTS = 700;
const MAX_LOG_ENTRIES = 3600;
const CHART_UPDATE_INTERVAL = 4;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const RADIAL_SEGMENTS = 28;
const ANGULAR_SEGMENTS = 64;

// ==========================================
// REACTIVE UI STATE
// ==========================================
const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const isResizing = ref(false);
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

const isLoadingAssets = ref(true);
const assetLoadError = ref(false);
const showHelpModal = ref(false);
const showVectors = ref(true);
const showTrail = ref(true);

const hasStarted = ref(false);
const isRunning = ref(false);
const isPaused = ref(false);
const isFinished = ref(false);
const finishReason = ref<"rest" | "rim" | null>(null);

const chartVariable = ref<ChartVariable>("energy");

const params = reactive({
  a: 0.12,
  b: 0.12,
  startHeight: 3.6,
  initialSpeed: 0,
  mass: 2.0,
  gravity: 9.81,
  frictionEnabled: false,
  mu: 0.08,
});

const liveData = reactive({
  t: "0.00",
  y: "3.60",
  xz: "(5.48, 0.00)",
  speed: "0.00",
  accel: "0.00",
  normalForce: "0.00",
  frictionForce: "0.00",
  ke: "0.00",
  pe: "0.00",
  frictionLoss: "0.00",
  eTotal: "0.00",
  eConserved: "0.00",
  energyDrift: "0.000",
});

const logs = ref<BowlState[]>([]);

const isCircularBowl = computed(() => Math.abs(params.a - params.b) < 0.001);

const circularOrbitSpeed = computed(() =>
  Math.sqrt(2 * params.gravity * params.startHeight)
);

const periodX = computed(
  () => (2 * Math.PI) / Math.sqrt(2 * params.a * params.gravity)
);
const periodZ = computed(
  () => (2 * Math.PI) / Math.sqrt(2 * params.b * params.gravity)
);

// ==========================================
// i18n
// ==========================================
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");
const ui = computed(() =>
  isZh.value
    ? {
        loadingAssets: "正在載入低多邊形 3D 資源...",
        assetFallback: "部分 3D 模型載入失敗，改用備用幾何體。",
        hudTitle: "拋物面碗實驗室",
        statusLabel: "狀態：",
        timeLabel: "時間：",
        heightLabel: "高度 y：",
        speedLabel: "速率 |v|：",
        normalLabel: "正向力 N：",
        totalELabel: "總能量 E：",
        ratioLabel: "曲率比 a/b：",
        driftLabel: "誤差 ΔE：",
        toggleVectorsTitle: "切換向量箭頭",
        vectors: "向量",
        toggleTrailTitle: "切換軌跡線",
        trail: "軌跡",
        physicsExplanation: "物理解說",
        legendV: "v (速度)",
        legendN: "N (正向力)",
        legendG: "mg (重力)",
        legendF: "摩擦力",
        modalTitle: "物理概念：拋物面碗運動模擬",
        creditsTitle: "6. 3D 模型致謝（CC BY 4.0）",
        creditsIntroBefore: "以下免費低多邊形 .glb 模型來自",
        creditsIntroAfter: "（CC BY 4.0 授權）：",
        gotIt: "了解了！",
        close: "關閉",
        resizeTitle: "拖曳以調整側邊欄寬度",
        sidebarTitle: "拋物面實驗室",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        resetCamera: "重設相機視角",
        controlPanel: "控制面板",
        initialHeight: "初始高度 (y₀)",
        tangentialSpeed: "切線速率",
        dropPreset: "靜止釋放 (0)",
        circularOrbitPreset: "圓形軌道",
        curvatureA: "曲率 a (X)",
        curvatureB: "曲率 b (Z)",
        shapeCircular: "圓形",
        shapeElliptical: "橢圓",
        shapeDeep: "深碗",
        ballMass: "球體質量 (m)",
        gravity: "重力加速度 (g)",
        earth: "地球",
        mars: "火星",
        moon: "月球",
        enableFriction: "啟用動摩擦力",
        frictionCoeff: "摩擦係數 (μ)",
        insightCircular: "精確圓形軌道：",
        insightAsymmetric: "非對稱碗：X/Z 小角度振盪週期不同",
        start: "開始",
        resume: "繼續",
        running: "執行中",
        restart: "重新開始",
        resumeSim: "繼續模擬",
        pauseSim: "暫停模擬",
        analysisCharts: "分析圖表",
        plotVariable: "繪圖變數",
        chartOptEnergy: "力學能 K / U / E (J vs s)",
        chartOptHeight: "高度 y 對時間 (m vs s)",
        chartOptSpeed: "速率 |v| 對時間 (m/s vs s)",
        chartOptNormal: "正向力 N 對時間 (N vs s)",
        chartOptTrajectory: "俯視軌跡 (z vs x, m)",
        chartOptPhaseSpace: "相空間 (vₓ m/s vs x m)",
        exportChartCsv: "匯出圖表數據 (CSV)",
        liveData: "即時數據",
        colQuantity: "物理量",
        colValue: "數值",
        rowTime: "時間 (t)",
        rowHeight: "高度 (y)",
        rowHorizontal: "水平座標 (x, z)",
        rowSpeed: "速率 (|v|)",
        rowAccel: "加速度 (|a|)",
        rowNormalForce: "正向力 (N)",
        rowFriction: "摩擦力",
        rowKE: "動能 (K)",
        rowPE: "位能 (U)",
        rowFrictionLoss: "摩擦耗損 (Q)",
        rowTotalE: "總力學能 (E)",
        rowConserved: "守恆總量 (E + Q)",
        exportSimCsv: "匯出模擬數據 (CSV)",
        statusRim: "已達碗緣",
        statusRest: "已靜止",
        statusReady: "準備就緒",
        statusPaused: "已暫停",
        statusRunning: "執行中",
        chartTimeAxis: "時間 t (s)",
        chartEnergyAxis: "能量 (J)",
        chartHeightAxis: "高度 y (m)",
        chartSpeedAxis: "速率 |v| (m/s)",
        chartForceAxis: "力 (N)",
        chartPosXAxis: "位置 x (m)",
        chartPosZAxis: "位置 z (m)",
        chartVelXAxis: "速度 vₓ (m/s)",
        chartPE: "位能 PE (U)",
        chartKE: "動能 KE (K)",
        chartTotalE: "總能 E",
        chartNormalN: "正向力 N (N)",
        chartWeight: "重量 mg (N)",
        chartOrbitPath: "軌道路徑 (z vs x)",
        chartPhasePortrait: "相圖 (vₓ vs x)",
      }
    : {
        loadingAssets: "Loading low-poly 3D assets...",
        assetFallback: "Some 3D models failed to load; using fallback geometry.",
        hudTitle: "Parabolic Bowl Lab",
        statusLabel: "Status:",
        timeLabel: "Time:",
        heightLabel: "Height y:",
        speedLabel: "Speed |v|:",
        normalLabel: "Normal N:",
        totalELabel: "Total E:",
        ratioLabel: "Ratio a/b:",
        driftLabel: "Drift ΔE:",
        toggleVectorsTitle: "Toggle Vector Arrows",
        vectors: "Vectors",
        toggleTrailTitle: "Toggle Trajectory Trail",
        trail: "Trail",
        physicsExplanation: "Physics Explanation",
        legendV: "v (Velocity)",
        legendN: "N (Normal)",
        legendG: "mg (Gravity)",
        legendF: "Friction",
        modalTitle: "Physics Concepts: Parabolic Bowl Simulation",
        creditsTitle: "6. 3D Asset Credits (CC BY 4.0)",
        creditsIntroBefore: "Free low-poly .glb models from",
        creditsIntroAfter: "under CC BY 4.0:",
        gotIt: "Got it!",
        close: "close",
        resizeTitle: "Drag to resize sidebar",
        sidebarTitle: "Bowl Lab",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        resetCamera: "Reset Camera View",
        controlPanel: "Control Panel",
        initialHeight: "Initial Height (y₀)",
        tangentialSpeed: "Tangential Speed",
        dropPreset: "Drop (0)",
        circularOrbitPreset: "Circular Orbit",
        curvatureA: "Curvature a (X)",
        curvatureB: "Curvature b (Z)",
        shapeCircular: "Circular",
        shapeElliptical: "Elliptical",
        shapeDeep: "Deep",
        ballMass: "Ball Mass (m)",
        gravity: "Gravity (g)",
        earth: "Earth",
        mars: "Mars",
        moon: "Moon",
        enableFriction: "Enable Kinetic Friction",
        frictionCoeff: "Friction Coefficient (μ)",
        insightCircular: "Exact circular orbit:",
        insightAsymmetric: "Asymmetric bowl: X/Z small-angle periods differ",
        start: "Start",
        resume: "Resume",
        running: "Running",
        restart: "Restart",
        resumeSim: "Resume Simulation",
        pauseSim: "Pause Simulation",
        analysisCharts: "Analysis Charts",
        plotVariable: "Plot Variable",
        chartOptEnergy: "Mechanical Energy K / U / E (J vs s)",
        chartOptHeight: "Height y vs Time (m vs s)",
        chartOptSpeed: "Speed |v| vs Time (m/s vs s)",
        chartOptNormal: "Normal Force N vs Time (N vs s)",
        chartOptTrajectory: "Top-Down Trajectory (z vs x, m)",
        chartOptPhaseSpace: "Phase Space (vₓ m/s vs x m)",
        exportChartCsv: "Export Chart Data (CSV)",
        liveData: "Live Data",
        colQuantity: "Quantity",
        colValue: "Value",
        rowTime: "Time (t)",
        rowHeight: "Height (y)",
        rowHorizontal: "Horizontal (x, z)",
        rowSpeed: "Speed (|v|)",
        rowAccel: "Acceleration (|a|)",
        rowNormalForce: "Normal Force (N)",
        rowFriction: "Friction",
        rowKE: "Kinetic Energy (K)",
        rowPE: "Potential Energy (U)",
        rowFrictionLoss: "Friction Loss (Q)",
        rowTotalE: "Total Energy (E)",
        rowConserved: "Conserved (E + Q)",
        exportSimCsv: "Export Simulation Data (CSV)",
        statusRim: "Rim Reached",
        statusRest: "At Rest",
        statusReady: "Ready",
        statusPaused: "Paused",
        statusRunning: "Running",
        chartTimeAxis: "Time t (s)",
        chartEnergyAxis: "Energy (J)",
        chartHeightAxis: "Height y (m)",
        chartSpeedAxis: "Speed |v| (m/s)",
        chartForceAxis: "Force (N)",
        chartPosXAxis: "Position x (m)",
        chartPosZAxis: "Position z (m)",
        chartVelXAxis: "Velocity vₓ (m/s)",
        chartPE: "PE (U)",
        chartKE: "KE (K)",
        chartTotalE: "Total E",
        chartNormalN: "Normal N (N)",
        chartWeight: "Weight mg (N)",
        chartOrbitPath: "Orbit Path (z vs x)",
        chartPhasePortrait: "Phase Portrait (vₓ vs x)",
      }
);

watch(locale, () => {
  updateChart();
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

const simulationStatus = computed(() => {
  if (isFinished.value) {
    return finishReason.value === "rim" ? ui.value.statusRim : ui.value.statusRest;
  }
  if (!hasStarted.value) return ui.value.statusReady;
  if (isPaused.value) return ui.value.statusPaused;
  return ui.value.statusRunning;
});

const statusColorClass = computed(() => {
  if (isFinished.value) return "text-amber-300";
  if (!hasStarted.value) return "text-sky-300";
  if (isPaused.value) return "text-yellow-300";
  return "text-emerald-300";
});

// ==========================================
// INTERNAL SIMULATION & THREE.JS STATE
// ==========================================
const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let animationId = 0;

let world: CANNON.World;
let ballBody: CANNON.Body;
let bowlBody: CANNON.Body | null = null;

// Asset cache & disposal tracking
const loadedModels: NormalizedPolyforkModel[] = [];
const proceduralDisposables: Array<{ dispose: () => void }> = [];
let cachedBallModel: NormalizedPolyforkModel | null = null;
let cachedTileModel: NormalizedPolyforkModel | null = null;
let cachedRailingModel: NormalizedPolyforkModel | null = null;
let cachedLampModel: NormalizedPolyforkModel | null = null;
let cachedPlinthModel: NormalizedPolyforkModel | null = null;
let cachedBoardModel: NormalizedPolyforkModel | null = null;
let cachedBenchModel: NormalizedPolyforkModel | null = null;
let cachedPineModel: NormalizedPolyforkModel | null = null;

// Scene groups & dynamic visuals
let bowlGroup: THREE.Group;
let dynamicPropsGroup: THREE.Group;
let ballRoot: THREE.Group;
let ballModelHolder: THREE.Group;
let contactMarker: THREE.Mesh;
let startMarker: THREE.Mesh;
let traceLine: THREE.Line;
let traceGeometry: THREE.BufferGeometry;
let tracePositions: number[] = [];

// Force / Velocity vector arrows
let velocityArrow: THREE.ArrowHelper;
let normalArrow: THREE.ArrowHelper;
let gravityArrow: THREE.ArrowHelper;
let frictionArrow: THREE.ArrowHelper;

// Generalized Lagrangian state (x, z, vx, vz) on y = a*x^2 + b*z^2
let simState = {
  x: 0,
  z: 0,
  vx: 0,
  vz: 0,
  frictionLoss: 0,
};

let totalTime = 0;
let initialEnergy = 0;
let frameCounter = 0;
let currentBallRadius = 0.36;
let lastState: BowlState | null = null;
let chartInstance: Chart | null = null;

// Shared reusable materials for dynamic bowl geometry
let bowlSurfaceMat: THREE.MeshStandardMaterial;
let bowlWireMat: THREE.MeshBasicMaterial;
let contourLineMat: THREE.LineBasicMaterial;
let startContourMat: THREE.LineBasicMaterial;
let rimMat: THREE.MeshStandardMaterial;

// ==========================================
// HELPERS
// ==========================================
function trackDisposable<T extends { dispose: () => void }>(item: T): T {
  proceduralDisposables.push(item);
  return item;
}

function computeBallRadius(mass: number): number {
  return Math.max(0.28, Math.min(0.48, 0.25 + 0.1 * Math.cbrt(mass)));
}

function surfaceY(x: number, z: number): number {
  return params.a * x * x + params.b * z * z;
}

function surfaceNormal(x: number, z: number): {
  nx: number;
  ny: number;
  nz: number;
  gradLen: number;
  fx: number;
  fz: number;
} {
  const fx = 2 * params.a * x;
  const fz = 2 * params.b * z;
  const gradLen = Math.sqrt(1 + fx * fx + fz * fz);
  return {
    nx: -fx / gradLen,
    ny: 1 / gradLen,
    nz: -fz / gradLen,
    gradLen,
    fx,
    fz,
  };
}

function computeDerivatives(
  x: number,
  z: number,
  vx: number,
  vz: number
): {
  ax: number;
  az: number;
  ay: number;
  normalForce: number;
  frictionForce: number;
  fxVec: number;
  fyVec: number;
  fzVec: number;
  speed: number;
} {
  const m = params.mass;
  const g = params.gravity;
  const { nx, ny, nz, gradLen, fx, fz } = surfaceNormal(x, z);
  const vy = fx * vx + fz * vz;
  const speed = Math.sqrt(vx * vx + vy * vy + vz * vz);

  // Exact Lagrangian normal force including centripetal curvature term
  const curvatureTerm = 2 * params.a * vx * vx + 2 * params.b * vz * vz;
  const normalForce = (m * (g + curvatureTerm)) / gradLen;

  let fxVec = 0;
  let fyVec = 0;
  let fzVec = 0;
  let frictionForce = 0;

  if (params.frictionEnabled && speed > 1e-4) {
    frictionForce = params.mu * normalForce;
    fxVec = (-frictionForce * vx) / speed;
    fyVec = (-frictionForce * vy) / speed;
    fzVec = (-frictionForce * vz) / speed;
  }

  const ax = (normalForce * nx + fxVec) / m;
  const az = (normalForce * nz + fzVec) / m;
  const ay = fx * ax + fz * az + curvatureTerm;

  return {
    ax,
    az,
    ay,
    normalForce,
    frictionForce,
    fxVec,
    fyVec,
    fzVec,
    speed,
  };
}

// ==========================================
// LIFECYCLE
// ==========================================
onMounted(async () => {
  if (!import.meta.client) return;

  initThree();
  initOrbitControls();
  initPhysics();

  await loadPolyforkAssets();
  isLoadingAssets.value = false;

  buildStaticEnvironment();
  rebuildBowlGeometryAndBody();
  rebuildBallScale();
  resetSimulation();
  resetCameraView();
  initChart();

  startRenderLoop();
  window.addEventListener("resize", handleWindowResize);
});

onBeforeUnmount(() => {
  cancelAnimationFrame(animationId);
  window.removeEventListener("resize", handleWindowResize);
  window.removeEventListener("mousemove", handleResize);
  window.removeEventListener("mouseup", stopResize);

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  if (controls) {
    controls.dispose();
  }

  for (const model of loadedModels) {
    model.dispose();
  }
  loadedModels.length = 0;

  clearGroup(bowlGroup);
  clearGroup(dynamicPropsGroup);

  for (const item of proceduralDisposables) {
    item.dispose();
  }
  proceduralDisposables.length = 0;

  if (renderer) {
    renderer.dispose();
  }
});

// ==========================================
// THREE.JS & ORBIT CONTROLS
// ==========================================
function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcfe7fb);
  scene.fog = new THREE.Fog(0xdbeafe, 32, 90);

  const w = canvasContainer.value.clientWidth || 800;
  const h = canvasContainer.value.clientHeight || 600;

  camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 200);
  camera.position.set(14.5, 11.2, 16.5);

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
  renderer.toneMappingExposure = 1.05;

  // Lighting: bright courtyard sky + warm sunlight + cool rim light
  const hemiLight = new THREE.HemisphereLight(0xeef6ff, 0x7c8c6e, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff6e5, 1.35);
  sunLight.position.set(14, 22, 12);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 65;
  const frustum = 18;
  sunLight.shadow.camera.left = -frustum;
  sunLight.shadow.camera.right = frustum;
  sunLight.shadow.camera.top = frustum;
  sunLight.shadow.camera.bottom = -frustum;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
  rimLight.position.set(-14, 10, -14);
  scene.add(rimLight);

  // Lawn ground beyond the marble observatory terrace
  const lawnGeo = trackDisposable(new THREE.CircleGeometry(75, 48));
  lawnGeo.rotateX(-Math.PI / 2);
  const lawnMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0x86a96f,
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  const lawn = new THREE.Mesh(lawnGeo, lawnMat);
  lawn.position.y = -0.06;
  lawn.receiveShadow = true;
  scene.add(lawn);

  // Shared materials for the sculpted paraboloid bowl
  bowlSurfaceMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.32,
      metalness: 0.18,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
    })
  );
  bowlWireMat = trackDisposable(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    })
  );
  contourLineMat = trackDisposable(
    new THREE.LineBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.55,
    })
  );
  startContourMat = trackDisposable(
    new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.9,
    })
  );
  rimMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0xb48436,
      roughness: 0.35,
      metalness: 0.78,
    })
  );

  // Scene hierarchy
  bowlGroup = new THREE.Group();
  scene.add(bowlGroup);

  dynamicPropsGroup = new THREE.Group();
  scene.add(dynamicPropsGroup);

  // Ball root (position tracks ball center, inner holder rolls smoothly)
  ballRoot = new THREE.Group();
  ballModelHolder = new THREE.Group();
  ballRoot.add(ballModelHolder);
  scene.add(ballRoot);

  // Contact point highlight ring sitting tangent to the surface
  const contactGeo = trackDisposable(new THREE.RingGeometry(0.14, 0.24, 24));
  const contactMat = trackDisposable(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    })
  );
  contactMarker = new THREE.Mesh(contactGeo, contactMat);
  scene.add(contactMarker);

  // Start release marker ring
  const startGeo = trackDisposable(new THREE.RingGeometry(0.24, 0.38, 28));
  const startMat = trackDisposable(
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
  );
  startMarker = new THREE.Mesh(startGeo, startMat);
  scene.add(startMarker);

  // Trajectory trail line
  traceGeometry = trackDisposable(new THREE.BufferGeometry());
  const traceMat = trackDisposable(
    new THREE.LineBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.95,
    })
  );
  traceLine = new THREE.Line(traceGeometry, traceMat);
  traceLine.frustumCulled = false;
  scene.add(traceLine);

  // Vector Arrows
  velocityArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(),
    1.5,
    0x10b981,
    0.42,
    0.22
  );
  normalArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(),
    1.8,
    0xf59e0b,
    0.42,
    0.22
  );
  gravityArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(),
    1.5,
    0xf43f5e,
    0.42,
    0.22
  );
  frictionArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(),
    1.2,
    0xa855f7,
    0.38,
    0.2
  );
  scene.add(velocityArrow, normalArrow, gravityArrow, frictionArrow);
}

function initOrbitControls() {
  if (!camera || !canvasRef.value) return;
  controls = new OrbitControls(camera, canvasRef.value);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 4;
  controls.maxDistance = 48;
  controls.target.set(0, BOWL_VERTEX_Y + 1.9, 0);
  controls.update();
}

function resetCameraView() {
  if (!camera || !controls) return;
  const maxR = Math.max(
    Math.sqrt(BOWL_RIM_HEIGHT / params.a),
    Math.sqrt(BOWL_RIM_HEIGHT / params.b)
  );
  const baseDist = Math.max(15, maxR * 2.35);
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const dist = Math.min(controls.maxDistance * 0.9, baseDist * aspectScale);
  camera.position.set(dist * 0.72, dist * 0.56, dist * 0.82);
  controls.target.set(0, BOWL_VERTEX_Y + 1.9, 0);
  controls.update();
}

// ==========================================
// CANNON-ES PHYSICS WORLD
// ==========================================
function initPhysics() {
  world = new CANNON.World();
  world.gravity.set(0, -params.gravity, 0);
  world.broadphase = new CANNON.NaiveBroadphase();

  // Floor plane grounding the observatory terrace
  const floorBody = new CANNON.Body({
    mass: 0,
    shape: new CANNON.Plane(),
  });
  floorBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(floorBody);

  // Ball rigid body (synced with high-precision RK4 Lagrangian solver)
  ballBody = new CANNON.Body({
    mass: params.mass,
    type: CANNON.Body.KINEMATIC,
    shape: new CANNON.Sphere(currentBallRadius),
  });
  world.addBody(ballBody);
}

function rebuildBowlTrimeshBody() {
  if (!world) return;
  if (bowlBody) {
    world.removeBody(bowlBody);
    bowlBody = null;
  }

  // Lightweight collision mesh matching y = a*x^2 + b*z^2
  const rSegs = 12;
  const tSegs = 24;
  const vertices: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= rSegs; i++) {
    const r = i / rSegs;
    for (let j = 0; j < tSegs; j++) {
      const theta = (j / tSegs) * Math.PI * 2;
      const x = r * Math.sqrt(BOWL_RIM_HEIGHT / params.a) * Math.cos(theta);
      const z = r * Math.sqrt(BOWL_RIM_HEIGHT / params.b) * Math.sin(theta);
      const y = BOWL_VERTEX_Y + r * r * BOWL_RIM_HEIGHT;
      vertices.push(x, y, z);
    }
  }

  for (let i = 0; i < rSegs; i++) {
    for (let j = 0; j < tSegs; j++) {
      const nextJ = (j + 1) % tSegs;
      const a = i * tSegs + j;
      const b = i * tSegs + nextJ;
      const c = (i + 1) * tSegs + j;
      const d = (i + 1) * tSegs + nextJ;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const trimesh = new CANNON.Trimesh(vertices, indices);
  bowlBody = new CANNON.Body({ mass: 0, shape: trimesh });
  world.addBody(bowlBody);
}

// ==========================================
// POLYFORK ASSET LOADING
// ==========================================
async function loadPolyforkAssets() {
  const results = await Promise.allSettled([
    loadPolyforkModel("/models/polyfork/cannonball.glb", {
      targetHeight: 1.0,
      alignBottomToZero: false,
    }),
    loadPolyforkModel("/models/polyfork/marble-inlay-floor-tile.glb", {
      targetLength: FLOOR_TILE_SIZE,
      alignBottomToZero: true,
      castShadow: false,
      receiveShadow: true,
    }),
    loadPolyforkModel("/models/polyfork/brass-and-glass-railing.glb", {
      targetLength: 2.6,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/globe-lamp.glb", {
      targetHeight: 3.9,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/display-plinth.glb", {
      targetHeight: PLINTH_HEIGHT,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/teaching-board.glb", {
      targetLength: 3.1,
      alignBottomToZero: false,
    }),
    loadPolyforkModel("/models/polyfork/granite-plaza-bench.glb", {
      targetLength: 2.6,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/pine-tree.glb", {
      targetHeight: 5.5,
      alignBottomToZero: true,
    }),
  ]);

  let anyFailed = false;

  const unwrap = (
    idx: number,
    fallback: () => NormalizedPolyforkModel
  ): NormalizedPolyforkModel => {
    const res = results[idx];
    if (res && res.status === "fulfilled") {
      loadedModels.push(res.value);
      return res.value;
    }
    anyFailed = true;
    const fb = fallback();
    loadedModels.push(fb);
    return fb;
  };

  cachedBallModel = unwrap(0, () =>
    createFallbackModel(1.0, 1.0, 1.0, 0x475569, false)
  );
  cachedTileModel = unwrap(1, () =>
    createFallbackModel(FLOOR_TILE_SIZE, 0.12, FLOOR_TILE_SIZE, 0xe2e8f0, true)
  );
  cachedRailingModel = unwrap(2, () =>
    createFallbackModel(2.6, 1.0, 0.18, 0xcab072, true)
  );
  cachedLampModel = unwrap(3, () =>
    createFallbackModel(0.45, 3.9, 0.45, 0x334155, true)
  );
  cachedPlinthModel = unwrap(4, () =>
    createFallbackModel(0.95, PLINTH_HEIGHT, 0.95, 0xd6d3d1, true)
  );
  cachedBoardModel = unwrap(5, () =>
    createFallbackModel(3.1, 1.3, 0.12, 0x1f3a34, false)
  );
  cachedBenchModel = unwrap(6, () =>
    createFallbackModel(2.6, 0.6, 0.7, 0x94a3b8, true)
  );
  cachedPineModel = unwrap(7, () =>
    createFallbackModel(2.2, 5.5, 2.2, 0x3f6f46, true)
  );

  // Attach cannonball clone inside ballModelHolder
  const ballClone = cachedBallModel.object.clone();
  ballModelHolder.add(ballClone);

  if (anyFailed) {
    assetLoadError.value = true;
  }
}

function createBoardFormulaOverlay(): THREE.Mesh {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 240;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#1f3a34";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(255,255,255,0.22)";
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

  ctx.fillStyle = "#fef3c7";
  ctx.font = "bold 36px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("Parabolic Bowl", 320, 58);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 44px ui-monospace, monospace";
  ctx.fillText("y = a x² + b z²", 320, 126);

  ctx.fillStyle = "#a7f3d0";
  ctx.font = "28px ui-monospace, monospace";
  ctx.fillText("v_circ = √(2 g y₀)", 320, 188);

  const tex = trackDisposable(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = trackDisposable(new THREE.PlaneGeometry(2.75, 0.92));
  const mat = trackDisposable(new THREE.MeshBasicMaterial({ map: tex }));
  return new THREE.Mesh(geo, mat);
}

// ==========================================
// STATIC OBSERVATORY ENVIRONMENT
// ==========================================
function buildStaticEnvironment() {
  // Marble inlay floor terrace (6 × 6 grid covering 24 × 24 m)
  if (cachedTileModel) {
    const cols = 6;
    const rows = 6;
    const startX = -((cols - 1) * FLOOR_TILE_SIZE) / 2;
    const startZ = -((rows - 1) * FLOOR_TILE_SIZE) / 2;
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        const tile = cachedTileModel.object.clone();
        tile.position.set(
          startX + c * FLOOR_TILE_SIZE,
          0,
          startZ + r * FLOOR_TILE_SIZE
        );
        scene.add(tile);
      }
    }
  }

  // Rear brass-and-glass balustrade
  if (cachedRailingModel) {
    const railXs = [-9.1, -6.5, -3.9, -1.3, 1.3, 3.9, 6.5, 9.1];
    for (const x of railXs) {
      const rail = cachedRailingModel.object.clone();
      rail.position.set(x, 0, -10.8);
      scene.add(rail);
    }
  }

  // Four corner observatory globe lamps
  if (cachedLampModel) {
    const lampCoords = [
      { x: -10.2, z: -9.8 },
      { x: 10.2, z: -9.8 },
      { x: -10.2, z: 9.8 },
      { x: 10.2, z: 9.8 },
    ];
    for (const lp of lampCoords) {
      const lamp = cachedLampModel.object.clone();
      lamp.position.set(lp.x, 0, lp.z);
      scene.add(lamp);
    }
  }

  // Teaching chalkboard with parabolic bowl equations (rear-right)
  if (cachedBoardModel) {
    const boardGroup = new THREE.Group();
    const legMat = trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        metalness: 0.7,
        roughness: 0.4,
      })
    );
    const legGeo = trackDisposable(new THREE.BoxGeometry(0.11, 2.35, 0.11));
    const footGeo = trackDisposable(new THREE.BoxGeometry(0.16, 0.08, 0.75));
    for (const sx of [-1.25, 1.25]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(sx, 1.175, 0);
      leg.castShadow = true;
      boardGroup.add(leg);
      const foot = new THREE.Mesh(footGeo, legMat);
      foot.position.set(sx, 0.04, 0);
      foot.castShadow = true;
      boardGroup.add(foot);
    }
    const boardMesh = cachedBoardModel.object.clone();
    boardMesh.position.set(0, 1.72, 0);
    boardGroup.add(boardMesh);

    const plaque = createBoardFormulaOverlay();
    plaque.position.set(0, 1.72, 0.15);
    boardGroup.add(plaque);

    boardGroup.position.set(8.8, 0, -9.2);
    boardGroup.rotation.y = -0.35;
    scene.add(boardGroup);
  }

  // Visitor benches on rear-left terrace
  if (cachedBenchModel) {
    const benchLeft = cachedBenchModel.object.clone();
    benchLeft.position.set(-7.2, 0, -9.4);
    benchLeft.rotation.y = 0.25;
    scene.add(benchLeft);
  }

  // Framing pine trees beyond the marble terrace
  if (cachedPineModel) {
    const trees = [
      { x: -16.5, z: -15.5, s: 1.15, r: 0.4 },
      { x: -11.5, z: -17.5, s: 0.95, r: 1.7 },
      { x: -4.5, z: -18.5, s: 1.25, r: 2.3 },
      { x: 4.5, z: -18.0, s: 1.1, r: 0.8 },
      { x: 11.8, z: -16.8, s: 1.3, r: 2.8 },
      { x: 17.0, z: -14.0, s: 1.0, r: 1.2 },
      { x: -17.5, z: -4.5, s: 1.1, r: 0.6 },
      { x: 17.8, z: -3.0, s: 1.2, r: 2.1 },
    ];
    for (const tp of trees) {
      const pine = cachedPineModel.object.clone();
      pine.position.set(tp.x, 0, tp.z);
      pine.scale.setScalar(tp.s);
      pine.rotation.y = tp.r;
      scene.add(pine);
    }
  }

  // Subtle brass equilibrium medallion directly beneath the bowl vertex
  const pedestalRingGeo = trackDisposable(
    new THREE.CylinderGeometry(1.1, 1.35, BOWL_VERTEX_Y, 24)
  );
  const pedestalMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.45,
      metalness: 0.55,
    })
  );
  const centerPedestal = new THREE.Mesh(pedestalRingGeo, pedestalMat);
  centerPedestal.position.y = BOWL_VERTEX_Y / 2;
  centerPedestal.castShadow = true;
  centerPedestal.receiveShadow = true;
  scene.add(centerPedestal);
}

// ==========================================
// DYNAMIC BOWL GEOMETRY & BALL SCALING
// ==========================================
function clearGroup(group: THREE.Group) {
  if (!group) return;
  while (group.children.length > 0) {
    const child = group.children[0]!;
    group.remove(child);
    if (child.userData.procedural) {
      child.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.Line ||
          obj instanceof THREE.LineLoop
        ) {
          obj.geometry?.dispose();
        }
      });
    }
  }
}

function rebuildBowlGeometryAndBody() {
  clearGroup(bowlGroup);
  clearGroup(dynamicPropsGroup);

  const rxMax = Math.sqrt(BOWL_RIM_HEIGHT / params.a);
  const rzMax = Math.sqrt(BOWL_RIM_HEIGHT / params.b);

  // Parametric elliptic paraboloid mesh so the rim sits at constant height
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const colorBottom = new THREE.Color(0x1e3a8a); // deep indigo vertex
  const colorMid = new THREE.Color(0x0284c7); // crisp cobalt/sky
  const colorRim = new THREE.Color(0x38bdf8); // bright cyan rim
  const tmpColor = new THREE.Color();

  for (let i = 0; i <= RADIAL_SEGMENTS; i++) {
    const r = i / RADIAL_SEGMENTS;
    const hNorm = r * r; // y / BOWL_RIM_HEIGHT
    if (hNorm < 0.5) {
      tmpColor.lerpColors(colorBottom, colorMid, hNorm * 2);
    } else {
      tmpColor.lerpColors(colorMid, colorRim, (hNorm - 0.5) * 2);
    }

    for (let j = 0; j < ANGULAR_SEGMENTS; j++) {
      const theta = (j / ANGULAR_SEGMENTS) * Math.PI * 2;
      const x = r * rxMax * Math.cos(theta);
      const z = r * rzMax * Math.sin(theta);
      const y = BOWL_VERTEX_Y + hNorm * BOWL_RIM_HEIGHT;
      positions.push(x, y, z);
      colors.push(tmpColor.r, tmpColor.g, tmpColor.b);
    }
  }

  for (let i = 0; i < RADIAL_SEGMENTS; i++) {
    for (let j = 0; j < ANGULAR_SEGMENTS; j++) {
      const nextJ = (j + 1) % ANGULAR_SEGMENTS;
      const aIdx = i * ANGULAR_SEGMENTS + j;
      const bIdx = i * ANGULAR_SEGMENTS + nextJ;
      const cIdx = (i + 1) * ANGULAR_SEGMENTS + j;
      const dIdx = (i + 1) * ANGULAR_SEGMENTS + nextJ;
      indices.push(aIdx, cIdx, bIdx);
      indices.push(bIdx, cIdx, dIdx);
    }
  }

  const bowlGeo = new THREE.BufferGeometry();
  bowlGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );
  bowlGeo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  bowlGeo.setIndex(indices);
  bowlGeo.computeVertexNormals();

  const surfaceMesh = new THREE.Mesh(bowlGeo, bowlSurfaceMat);
  surfaceMesh.receiveShadow = true;
  surfaceMesh.userData.procedural = true;
  bowlGroup.add(surfaceMesh);

  // Subtle architectural wireframe overlay for curvature legibility
  const wireMesh = new THREE.Mesh(bowlGeo.clone(), bowlWireMat);
  wireMesh.position.y = 0.008;
  wireMesh.userData.procedural = true;
  bowlGroup.add(wireMesh);

  // Equipotential height contour rings at y = 1, 2, 3, 4, 5 m
  for (let h = 1; h <= 5; h++) {
    if (h >= BOWL_RIM_HEIGHT) continue;
    const contour = buildContourLoop(h, contourLineMat, 0.014);
    bowlGroup.add(contour);
  }

  // Highlighted brass outer rim tube tracing the level lip at y = BOWL_RIM_HEIGHT
  const rimCurvePts: THREE.Vector3[] = [];
  for (let j = 0; j < ANGULAR_SEGMENTS; j++) {
    const theta = (j / ANGULAR_SEGMENTS) * Math.PI * 2;
    rimCurvePts.push(
      new THREE.Vector3(
        rxMax * Math.cos(theta),
        BOWL_VERTEX_Y + BOWL_RIM_HEIGHT,
        rzMax * Math.sin(theta)
      )
    );
  }
  const rimCurve = new THREE.CatmullRomCurve3(rimCurvePts, true);
  const rimGeo = new THREE.TubeGeometry(rimCurve, 96, 0.12, 10, true);
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.castShadow = true;
  rimMesh.userData.procedural = true;
  bowlGroup.add(rimMesh);

  // Four structural support columns resting on cloned Display Plinths under the bowl
  const strutMat = bowlRimSteelMaterial();
  const supportAngles = [
    Math.PI * 0.25,
    Math.PI * 0.75,
    Math.PI * 1.25,
    Math.PI * 1.75,
  ];
  const supportHeightFrac = 0.78;
  const sr = Math.sqrt(supportHeightFrac);
  for (const ang of supportAngles) {
    const sx = sr * rxMax * Math.cos(ang);
    const sz = sr * rzMax * Math.sin(ang);
    const syTop = BOWL_VERTEX_Y + supportHeightFrac * BOWL_RIM_HEIGHT - 0.08;

    if (cachedPlinthModel) {
      const plinth = cachedPlinthModel.object.clone();
      plinth.position.set(sx, 0, sz);
      dynamicPropsGroup.add(plinth);
    }

    const colHeight = Math.max(0.2, syTop - PLINTH_HEIGHT);
    const colGeo = new THREE.CylinderGeometry(0.14, 0.18, colHeight, 10);
    const col = new THREE.Mesh(colGeo, strutMat);
    col.position.set(sx, PLINTH_HEIGHT + colHeight / 2, sz);
    col.castShadow = true;
    col.userData.procedural = true;
    dynamicPropsGroup.add(col);
  }

  // Initial-height equipotential ring & start marker
  rebuildStartHeightOverlay();

  // Bottom equilibrium target dot
  const dotGeo = new THREE.CircleGeometry(0.28, 24);
  dotGeo.rotateX(-Math.PI / 2);
  const dotMesh = new THREE.Mesh(dotGeo, rimMat);
  dotMesh.position.y = BOWL_VERTEX_Y + 0.016;
  dotMesh.userData.procedural = true;
  bowlGroup.add(dotMesh);

  // Rebuild Cannon-es Trimesh collider
  rebuildBowlTrimeshBody();
}

let cachedStrutMat: THREE.MeshStandardMaterial | null = null;
function bowlRimSteelMaterial(): THREE.MeshStandardMaterial {
  if (!cachedStrutMat) {
    cachedStrutMat = trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x475569,
        metalness: 0.72,
        roughness: 0.35,
      })
    );
  }
  return cachedStrutMat;
}

function buildContourLoop(
  height: number,
  mat: THREE.LineBasicMaterial,
  yOffset = 0.02
): THREE.LineLoop {
  const rx = Math.sqrt(height / params.a);
  const rz = Math.sqrt(height / params.b);
  const pts: THREE.Vector3[] = [];
  for (let j = 0; j < ANGULAR_SEGMENTS; j++) {
    const theta = (j / ANGULAR_SEGMENTS) * Math.PI * 2;
    pts.push(
      new THREE.Vector3(
        rx * Math.cos(theta),
        BOWL_VERTEX_Y + height + yOffset,
        rz * Math.sin(theta)
      )
    );
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const loop = new THREE.LineLoop(geo, mat);
  loop.userData.procedural = true;
  return loop;
}

let startHeightContour: THREE.LineLoop | null = null;
function rebuildStartHeightOverlay() {
  if (startHeightContour) {
    bowlGroup.remove(startHeightContour);
    startHeightContour.geometry.dispose();
    startHeightContour = null;
  }
  startHeightContour = buildContourLoop(
    params.startHeight,
    startContourMat,
    0.025
  );
  bowlGroup.add(startHeightContour);

  const x0 = Math.sqrt(params.startHeight / params.a);
  const y0 = BOWL_VERTEX_Y + params.startHeight;
  const { nx, ny, nz } = surfaceNormal(x0, 0);
  startMarker.position.set(x0 + nx * 0.03, y0 + ny * 0.03, nz * 0.03);
  startMarker.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(nx, ny, nz)
  );
}

function rebuildBallScale() {
  currentBallRadius = computeBallRadius(params.mass);
  if (cachedBallModel) {
    // Derive scale directly from normalized model's measured halfExtents
    const baseRadius = Math.max(0.01, cachedBallModel.halfExtents.y);
    const scale = currentBallRadius / baseRadius;
    ballModelHolder.scale.setScalar(scale);
  }
  if (ballBody) {
    ballBody.shapes = [];
    ballBody.addShape(new CANNON.Sphere(currentBallRadius));
    ballBody.mass = params.mass;
    ballBody.updateMassProperties();
  }
}

// ==========================================
// CONTROL HANDLERS
// ==========================================
function setGravity(g: number) {
  params.gravity = g;
  onGravityChange();
}

function setLaunchSpeed(v: number) {
  params.initialSpeed = v;
  onInitialParamChange();
}

function applyCircularOrbitPreset() {
  if (!isCircularBowl.value) {
    params.b = params.a;
    rebuildBowlGeometryAndBody();
  }
  params.initialSpeed = Number(circularOrbitSpeed.value.toFixed(2));
  resetSimulation();
}

function setBowlShape(a: number, b: number) {
  params.a = a;
  params.b = b;
  rebuildBowlGeometryAndBody();
  resetSimulation();
  resetCameraView();
}

function onInitialParamChange() {
  rebuildStartHeightOverlay();
  if (!hasStarted.value) {
    resetSimulation();
  }
}

function onGeometryChange() {
  rebuildBowlGeometryAndBody();
  resetSimulation();
}

function onMassChange() {
  rebuildBallScale();
  if (!hasStarted.value) {
    resetSimulation();
  }
}

function onGravityChange() {
  if (world) {
    world.gravity.set(0, -params.gravity, 0);
  }
  if (!hasStarted.value) {
    resetSimulation();
  }
}

function onFrictionToggle() {
  if (!hasStarted.value) {
    resetSimulation();
  }
  updateChart();
}

function toggleVectors() {
  showVectors.value = !showVectors.value;
  if (lastState) {
    updateVisuals(lastState, false);
  }
}

function toggleTrail() {
  showTrail.value = !showTrail.value;
  if (traceLine) {
    traceLine.visible = showTrail.value;
  }
}

function startOrResume() {
  if (isFinished.value) {
    resetSimulation();
  }
  hasStarted.value = true;
  isRunning.value = true;
  isPaused.value = false;
}

function togglePause() {
  if (!hasStarted.value || isFinished.value) return;
  isPaused.value = !isPaused.value;
  isRunning.value = !isPaused.value;
  if (isPaused.value) {
    updateChart();
  }
}

// ==========================================
// SIMULATION RESET & RK4 STEPPING
// ==========================================
function resetSimulation() {
  hasStarted.value = false;
  isRunning.value = false;
  isPaused.value = false;
  isFinished.value = false;
  finishReason.value = null;

  totalTime = 0;
  frameCounter = 0;
  tracePositions = [];

  if (traceGeometry) {
    traceGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute([], 3)
    );
  }

  // Exact tangent initial state at (+x0, y0, 0) moving along +Z
  const x0 = Math.sqrt(params.startHeight / params.a);
  simState = {
    x: x0,
    z: 0,
    vx: 0,
    vz: params.initialSpeed,
    frictionLoss: 0,
  };

  ballModelHolder.quaternion.identity();

  const state0 = computeState();
  initialEnergy = state0.eTotal;
  state0.energyDriftPct = 0;

  if (world) {
    world.gravity.set(0, -params.gravity, 0);
  }
  syncCannonBody(state0);

  clearLogs();
  logFrame(state0);
  updateLiveDataUI(state0);
  updateVisuals(state0, false);

  if (chartInstance) {
    updateChart();
  }
}

function syncCannonBody(state: BowlState) {
  if (!ballBody) return;
  const { nx, ny, nz } = surfaceNormal(state.x, state.z);
  ballBody.position.set(
    state.x + currentBallRadius * nx,
    BOWL_VERTEX_Y + state.y + currentBallRadius * ny,
    state.z + currentBallRadius * nz
  );
  ballBody.velocity.set(state.vx, state.vy, state.vz);
}

function computeState(): BowlState {
  const { x, z, vx, vz, frictionLoss } = simState;
  const { fx, fz } = surfaceNormal(x, z);
  const y = surfaceY(x, z);
  const vy = fx * vx + fz * vz;

  const deriv = computeDerivatives(x, z, vx, vz);
  const accel = Math.sqrt(
    deriv.ax * deriv.ax + deriv.ay * deriv.ay + deriv.az * deriv.az
  );

  const pe = params.mass * params.gravity * y;
  const ke = 0.5 * params.mass * deriv.speed * deriv.speed;
  const eTotal = pe + ke;
  const eConserved = eTotal + frictionLoss;
  const driftPct =
    initialEnergy > 1e-6
      ? ((eConserved - initialEnergy) / initialEnergy) * 100
      : 0;

  return {
    t: totalTime,
    x,
    y,
    z,
    vx,
    vy,
    vz,
    speed: deriv.speed,
    accel,
    normalForce: deriv.normalForce,
    frictionForce: deriv.frictionForce,
    ke,
    pe,
    frictionLoss,
    eTotal,
    eConserved,
    energyDriftPct: driftPct,
  };
}

function stepSimulation() {
  const h = FIXED_TIME_STEP / RK4_SUBSTEPS;
  const prevX = simState.x;
  const prevZ = simState.z;

  for (let i = 0; i < RK4_SUBSTEPS; i++) {
    const { x, z, vx, vz } = simState;

    const k1 = computeDerivatives(x, z, vx, vz);
    const k1x = vx;
    const k1z = vz;
    const k1vx = k1.ax;
    const k1vz = k1.az;

    const k2 = computeDerivatives(
      x + 0.5 * h * k1x,
      z + 0.5 * h * k1z,
      vx + 0.5 * h * k1vx,
      vz + 0.5 * h * k1vz
    );
    const k2x = vx + 0.5 * h * k1vx;
    const k2z = vz + 0.5 * h * k1vz;
    const k2vx = k2.ax;
    const k2vz = k2.az;

    const k3 = computeDerivatives(
      x + 0.5 * h * k2x,
      z + 0.5 * h * k2z,
      vx + 0.5 * h * k2vx,
      vz + 0.5 * h * k2vz
    );
    const k3x = vx + 0.5 * h * k2vx;
    const k3z = vz + 0.5 * h * k2vz;
    const k3vx = k3.ax;
    const k3vz = k3.az;

    const k4 = computeDerivatives(
      x + h * k3x,
      z + h * k3z,
      vx + h * k3vx,
      vz + h * k3vz
    );
    const k4x = vx + h * k3vx;
    const k4z = vz + h * k3vz;
    const k4vx = k4.ax;
    const k4vz = k4.az;

    simState.x += (h / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
    simState.z += (h / 6) * (k1z + 2 * k2z + 2 * k3z + k4z);
    simState.vx += (h / 6) * (k1vx + 2 * k2vx + 2 * k3vx + k4vx);
    simState.vz += (h / 6) * (k1vz + 2 * k2vz + 2 * k3vz + k4vz);

    if (params.frictionEnabled) {
      const powerLoss =
        (k1.frictionForce * k1.speed +
          2 * k2.frictionForce * k2.speed +
          2 * k3.frictionForce * k3.speed +
          k4.frictionForce * k4.speed) /
        6;
      simState.frictionLoss += powerLoss * h;

      // Static rest check when friction halts the particle near the vertex
      const check = computeDerivatives(
        simState.x,
        simState.z,
        simState.vx,
        simState.vz
      );
      if (check.speed < 0.03) {
        const { fx, fz, gradLen } = surfaceNormal(simState.x, simState.z);
        const slopeGravity =
          (params.mass * params.gravity * Math.sqrt(fx * fx + fz * fz)) /
          gradLen;
        const maxStatic = params.mu * check.normalForce;
        if (slopeGravity <= maxStatic) {
          simState.vx = 0;
          simState.vz = 0;
          totalTime += FIXED_TIME_STEP;
          finishSimulation("rest");
          return;
        }
      }
    }

    // Rim stop check so the particle never escapes the sculpted bowl
    if (surfaceY(simState.x, simState.z) >= BOWL_RIM_HEIGHT - 0.02) {
      const scale = Math.sqrt(
        (BOWL_RIM_HEIGHT - 0.02) / surfaceY(simState.x, simState.z)
      );
      simState.x *= scale;
      simState.z *= scale;
      totalTime += FIXED_TIME_STEP;
      finishSimulation("rim");
      return;
    }
  }

  totalTime += FIXED_TIME_STEP;
  frameCounter++;

  const state = computeState();

  // Synchronize cannon-es world step cleanly at fixed 1/60s
  syncCannonBody(state);
  world.step(FIXED_TIME_STEP);

  // Subtle visual rolling quaternion: ω_roll = (n × v) / R
  const dsX = simState.x - prevX;
  const dsZ = simState.z - prevZ;
  if (Math.hypot(dsX, dsZ) > 1e-6) {
    const { nx, ny, nz, fx, fz } = surfaceNormal(state.x, state.z);
    const dsY = fx * dsX + fz * dsZ;
    const axis = new THREE.Vector3(nx, ny, nz).cross(
      new THREE.Vector3(dsX, dsY, dsZ)
    );
    const dist = Math.sqrt(dsX * dsX + dsY * dsY + dsZ * dsZ);
    if (axis.lengthSq() > 1e-10) {
      axis.normalize();
      const qDelta = new THREE.Quaternion().setFromAxisAngle(
        axis,
        dist / currentBallRadius
      );
      ballModelHolder.quaternion.premultiply(qDelta);
    }
  }

  logFrame(state);
  updateVisuals(state, true);

  // Throttle UI table & live Chart.js redraws (~15 Hz) for smooth 60 FPS 3D
  if (frameCounter % CHART_UPDATE_INTERVAL === 0) {
    updateLiveDataUI(state);
    updateChart();
  }
}

function finishSimulation(reason: "rest" | "rim") {
  isRunning.value = false;
  isPaused.value = false;
  isFinished.value = true;
  finishReason.value = reason;

  const finalState = computeState();
  syncCannonBody(finalState);
  logFrame(finalState);
  updateLiveDataUI(finalState);
  updateVisuals(finalState, true);
  updateChart();
}

// ==========================================
// VISUAL SYNCHRONIZATION
// ==========================================
function updateVisuals(state: BowlState, appendTrail: boolean) {
  lastState = state;
  const { nx, ny, nz } = surfaceNormal(state.x, state.z);
  const surfWorldY = BOWL_VERTEX_Y + state.y;

  // Position ball tangent to the paraboloid surface
  const bx = state.x + currentBallRadius * nx;
  const by = surfWorldY + currentBallRadius * ny;
  const bz = state.z + currentBallRadius * nz;
  ballRoot.position.set(bx, by, bz);

  // Contact marker disc tangent right below the ball
  contactMarker.position.set(
    state.x + 0.025 * nx,
    surfWorldY + 0.025 * ny,
    state.z + 0.025 * nz
  );
  contactMarker.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(nx, ny, nz)
  );

  // Trail update
  traceLine.visible = showTrail.value;
  if (appendTrail) {
    tracePositions.push(
      state.x + 0.04 * nx,
      surfWorldY + 0.04 * ny,
      state.z + 0.04 * nz
    );
    if (tracePositions.length > MAX_TRAIL_POINTS * 3) {
      tracePositions.splice(0, 3);
    }
    traceGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(tracePositions, 3)
    );
    traceGeometry.computeBoundingSphere();
  }

  // Force & Velocity Vectors
  const origin = new THREE.Vector3(bx, by, bz);
  const visible = showVectors.value;
  const weight = Math.max(0.1, params.mass * params.gravity);

  // Velocity (emerald)
  if (visible && state.speed > 0.06) {
    velocityArrow.visible = true;
    velocityArrow.position.copy(origin);
    velocityArrow.setDirection(
      new THREE.Vector3(state.vx, state.vy, state.vz).normalize()
    );
    velocityArrow.setLength(Math.min(4.0, 0.4 + state.speed * 0.28), 0.4, 0.22);
  } else {
    velocityArrow.visible = false;
  }

  // Normal Force (amber)
  if (visible && state.normalForce > 0.05) {
    normalArrow.visible = true;
    normalArrow.position.copy(origin);
    normalArrow.setDirection(new THREE.Vector3(nx, ny, nz));
    normalArrow.setLength(
      Math.min(4.4, 0.55 + (state.normalForce / weight) * 1.35),
      0.42,
      0.23
    );
  } else {
    normalArrow.visible = false;
  }

  // Gravity mg (rose)
  if (visible) {
    gravityArrow.visible = true;
    gravityArrow.position.copy(origin);
    gravityArrow.setDirection(new THREE.Vector3(0, -1, 0));
    gravityArrow.setLength(1.65, 0.42, 0.23);
  } else {
    gravityArrow.visible = false;
  }

  // Kinetic Friction (purple)
  if (visible && params.frictionEnabled && state.frictionForce > 0.05 && state.speed > 0.02) {
    frictionArrow.visible = true;
    frictionArrow.position.copy(origin);
    frictionArrow.setDirection(
      new THREE.Vector3(-state.vx, -state.vy, -state.vz).normalize()
    );
    frictionArrow.setLength(
      Math.min(3.5, 0.45 + (state.frictionForce / weight) * 2.2),
      0.38,
      0.2
    );
  } else {
    frictionArrow.visible = false;
  }
}

// ==========================================
// RENDER LOOP
// ==========================================
function startRenderLoop() {
  const tick = () => {
    animationId = requestAnimationFrame(tick);

    if (isRunning.value && !isPaused.value && !isFinished.value) {
      stepSimulation();
    }

    if (controls) controls.update();
    if (renderer && scene && camera) {
      renderer.render(scene, camera);
    }
  };
  tick();
}

// ==========================================
// DATA LOGGING & CSV EXPORT
// ==========================================
function logFrame(state: BowlState) {
  logs.value.push(state);
  if (logs.value.length > MAX_LOG_ENTRIES) {
    logs.value.shift();
  }
}

function clearLogs() {
  logs.value = [];
}

function updateLiveDataUI(state: BowlState) {
  liveData.t = state.t.toFixed(2);
  liveData.y = state.y.toFixed(2);
  liveData.xz = `(${state.x.toFixed(2)}, ${state.z.toFixed(2)})`;
  liveData.speed = state.speed.toFixed(2);
  liveData.accel = state.accel.toFixed(2);
  liveData.normalForce = state.normalForce.toFixed(2);
  liveData.frictionForce = state.frictionForce.toFixed(2);
  liveData.ke = state.ke.toFixed(2);
  liveData.pe = state.pe.toFixed(2);
  liveData.frictionLoss = state.frictionLoss.toFixed(2);
  liveData.eTotal = state.eTotal.toFixed(2);
  liveData.eConserved = state.eConserved.toFixed(2);
  liveData.energyDrift = state.energyDriftPct.toFixed(3);
}

function downloadCSV(filename: string, csvLines: string[]) {
  const blob = new Blob([csvLines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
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
  if (logs.value.length === 0) return;

  const header = [
    "t_s",
    "x_m",
    "y_m",
    "z_m",
    "vx_mps",
    "vy_mps",
    "vz_mps",
    "speed_mps",
    "accel_mps2",
    "normal_force_N",
    "friction_force_N",
    "kinetic_energy_J",
    "potential_energy_J",
    "friction_loss_J",
    "total_energy_J",
    "conserved_sum_J",
    "energy_drift_pct",
  ].join(",");

  const rows = logs.value.map((d) =>
    [
      d.t.toFixed(4),
      d.x.toFixed(4),
      d.y.toFixed(4),
      d.z.toFixed(4),
      d.vx.toFixed(4),
      d.vy.toFixed(4),
      d.vz.toFixed(4),
      d.speed.toFixed(4),
      d.accel.toFixed(4),
      d.normalForce.toFixed(4),
      d.frictionForce.toFixed(4),
      d.ke.toFixed(4),
      d.pe.toFixed(4),
      d.frictionLoss.toFixed(4),
      d.eTotal.toFixed(4),
      d.eConserved.toFixed(4),
      d.energyDriftPct.toFixed(5),
    ].join(",")
  );

  downloadCSV("bowl_simulation_data.csv", [header, ...rows]);
}

// ==========================================
// CHART.JS (REAL-TIME ANALYSIS)
// ==========================================
watch(chartVariable, () => {
  updateChart();
});

function initChart() {
  if (!chartCanvasRef.value) return;

  chartInstance = new Chart(chartCanvasRef.value, {
    type: "line",
    data: {
      labels: [],
      datasets: [],
    },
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
      scales: {
        x: {
          type: "linear",
          title: { display: true, text: "Time (s)", font: { size: 10 } },
          ticks: { font: { size: 9 } },
        },
        y: {
          title: { display: true, text: "Energy (J)", font: { size: 10 } },
          ticks: { font: { size: 9 } },
        },
      },
    },
  });

  updateChart();
}

function getDownsampledLogs(maxPoints = 240): BowlState[] {
  const arr = logs.value;
  if (arr.length <= maxPoints) return arr;
  const stride = Math.ceil(arr.length / maxPoints);
  const result: BowlState[] = [];
  for (let i = 0; i < arr.length; i += stride) {
    result.push(arr[i]!);
  }
  const last = arr[arr.length - 1];
  if (last && result[result.length - 1] !== last) {
    result.push(last);
  }
  return result;
}

function updateChart() {
  if (!chartInstance) return;
  const data = getDownsampledLogs(260);
  const xScale = chartInstance.options.scales?.x as
    | { title?: { text?: string }; min?: number; max?: number }
    | undefined;
  const yScale = chartInstance.options.scales?.y as
    | { title?: { text?: string }; min?: number; max?: number }
    | undefined;

  if (xScale) {
    xScale.min = undefined;
    xScale.max = undefined;
  }
  if (yScale) {
    yScale.min = undefined;
    yScale.max = undefined;
  }

  const datasets: ChartDataset<"line", { x: number; y: number }[]>[] = [];
  switch (chartVariable.value) {
    case "energy": {
      if (xScale?.title) xScale.title.text = ui.value.chartTimeAxis;
      if (yScale?.title) yScale.title.text = ui.value.chartEnergyAxis;
      datasets.push(
        {
          label: ui.value.chartPE,
          data: data.map((d) => ({ x: d.t, y: d.pe })),
          borderColor: "#0284c7",
          backgroundColor: "#0284c7",
          borderWidth: 1.8,
          pointRadius: 0,
        },
        {
          label: ui.value.chartKE,
          data: data.map((d) => ({ x: d.t, y: d.ke })),
          borderColor: "#10b981",
          backgroundColor: "#10b981",
          borderWidth: 1.8,
          pointRadius: 0,
        },
        {
          label: ui.value.chartTotalE,
          data: data.map((d) => ({ x: d.t, y: d.eTotal })),
          borderColor: "#7c3aed",
          backgroundColor: "#7c3aed",
          borderWidth: 2.2,
          pointRadius: 0,
        }
      );
      if (params.frictionEnabled) {
        datasets.push({
          label: "E + Q",
          data: data.map((d) => ({ x: d.t, y: d.eConserved })),
          borderColor: "#f59e0b",
          backgroundColor: "#f59e0b",
          borderWidth: 1.6,
          pointRadius: 0,
        });
      }
      break;
    }

    case "height": {
      if (xScale?.title) xScale.title.text = ui.value.chartTimeAxis;
      if (yScale?.title) yScale.title.text = ui.value.chartHeightAxis;
      if (yScale) {
        yScale.min = 0;
        yScale.max = BOWL_RIM_HEIGHT;
      }
      datasets.push({
        label: ui.value.chartHeightAxis,
        data: data.map((d) => ({ x: d.t, y: d.y })),
        borderColor: "#0284c7",
        backgroundColor: "rgba(2, 132, 199, 0.14)",
        fill: true,
        borderWidth: 2,
        pointRadius: 0,
      });
      break;
    }

    case "speed": {
      if (xScale?.title) xScale.title.text = ui.value.chartTimeAxis;
      if (yScale?.title) yScale.title.text = ui.value.chartSpeedAxis;
      datasets.push({
        label: ui.value.chartSpeedAxis,
        data: data.map((d) => ({ x: d.t, y: d.speed })),
        borderColor: "#10b981",
        backgroundColor: "rgba(16, 185, 129, 0.14)",
        fill: true,
        borderWidth: 2,
        pointRadius: 0,
      });
      break;
    }

    case "normal": {
      if (xScale?.title) xScale.title.text = ui.value.chartTimeAxis;
      if (yScale?.title) yScale.title.text = ui.value.chartForceAxis;
      const weight = params.mass * params.gravity;
      datasets.push(
        {
          label: ui.value.chartNormalN,
          data: data.map((d) => ({ x: d.t, y: d.normalForce })),
          borderColor: "#f59e0b",
          backgroundColor: "#f59e0b",
          borderWidth: 2,
          pointRadius: 0,
        },
        {
          label: ui.value.chartWeight,
          data: data.map((d) => ({ x: d.t, y: weight })),
          borderColor: "#94a3b8",
          backgroundColor: "#94a3b8",
          borderWidth: 1.4,
          borderDash: [4, 4],
          pointRadius: 0,
        }
      );
      break;
    }

    case "trajectory": {
      const rxMax = Math.sqrt(BOWL_RIM_HEIGHT / params.a);
      const rzMax = Math.sqrt(BOWL_RIM_HEIGHT / params.b);
      const bound = Math.ceil(Math.max(rxMax, rzMax) * 1.05);
      if (xScale) {
        if (xScale.title) xScale.title.text = ui.value.chartPosXAxis;
        xScale.min = -bound;
        xScale.max = bound;
      }
      if (yScale) {
        if (yScale.title) yScale.title.text = ui.value.chartPosZAxis;
        yScale.min = -bound;
        yScale.max = bound;
      }
      datasets.push({
        label: ui.value.chartOrbitPath,
        data: data.map((d) => ({ x: d.x, y: d.z })),
        borderColor: "#f97316",
        backgroundColor: "#f97316",
        borderWidth: 1.8,
        pointRadius: 0,
        showLine: true,
      });
      break;
    }

    case "phaseSpace": {
      if (xScale?.title) xScale.title.text = ui.value.chartPosXAxis;
      if (yScale?.title) yScale.title.text = ui.value.chartVelXAxis;
      datasets.push({
        label: ui.value.chartPhasePortrait,
        data: data.map((d) => ({ x: d.x, y: d.vx })),
        borderColor: "#8b5cf6",
        backgroundColor: "#8b5cf6",
        borderWidth: 1.8,
        pointRadius: 0,
        showLine: true,
      });
      break;
    }
  }
  chartInstance.data.datasets = datasets;

  chartInstance.update();
}

function exportChartCSV() {
  if (logs.value.length === 0) return;

  switch (chartVariable.value) {
    case "energy": {
      const header = params.frictionEnabled
        ? "t_s,potential_energy_J,kinetic_energy_J,total_energy_J,conserved_sum_J"
        : "t_s,potential_energy_J,kinetic_energy_J,total_energy_J";
      const rows = logs.value.map((d) =>
        params.frictionEnabled
          ? `${d.t.toFixed(4)},${d.pe.toFixed(4)},${d.ke.toFixed(4)},${d.eTotal.toFixed(4)},${d.eConserved.toFixed(4)}`
          : `${d.t.toFixed(4)},${d.pe.toFixed(4)},${d.ke.toFixed(4)},${d.eTotal.toFixed(4)}`
      );
      downloadCSV("bowl_energy_chart.csv", [header, ...rows]);
      break;
    }
    case "height": {
      const rows = logs.value.map(
        (d) => `${d.t.toFixed(4)},${d.y.toFixed(4)}`
      );
      downloadCSV("bowl_height_chart.csv", ["t_s,height_m", ...rows]);
      break;
    }
    case "speed": {
      const rows = logs.value.map(
        (d) => `${d.t.toFixed(4)},${d.speed.toFixed(4)}`
      );
      downloadCSV("bowl_speed_chart.csv", ["t_s,speed_mps", ...rows]);
      break;
    }
    case "normal": {
      const weight = (params.mass * params.gravity).toFixed(4);
      const rows = logs.value.map(
        (d) => `${d.t.toFixed(4)},${d.normalForce.toFixed(4)},${weight}`
      );
      downloadCSV("bowl_normal_force_chart.csv", [
        "t_s,normal_force_N,weight_N",
        ...rows,
      ]);
      break;
    }
    case "trajectory": {
      const rows = logs.value.map(
        (d) => `${d.x.toFixed(4)},${d.z.toFixed(4)}`
      );
      downloadCSV("bowl_trajectory_chart.csv", ["x_m,z_m", ...rows]);
      break;
    }
    case "phaseSpace": {
      const rows = logs.value.map(
        (d) => `${d.x.toFixed(4)},${d.vx.toFixed(4)}`
      );
      downloadCSV("bowl_phase_space_chart.csv", ["x_m,vx_mps", ...rows]);
      break;
    }
  }
}

// ==========================================
// SIDEBAR RESIZING & WINDOW RESIZE
// ==========================================
function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing.value = true;
  window.addEventListener("mousemove", handleResize);
  window.addEventListener("mouseup", stopResize);
}

function handleResize(e: MouseEvent) {
  if (!isResizing.value) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  const maxDynamic = window.innerWidth - MIN_CANVAS_WIDTH;
  const maxAllowed = Math.min(MAX_SIDEBAR_WIDTH, maxDynamic);
  const nextWidth = window.innerWidth - e.clientX;
  sidebarWidth.value = Math.max(
    MIN_SIDEBAR_WIDTH,
    Math.min(nextWidth, maxAllowed)
  );
  handleWindowResize();
}

function stopResize() {
  isResizing.value = false;
  window.removeEventListener("mousemove", handleResize);
  window.removeEventListener("mouseup", stopResize);
}

function handleWindowResize() {
  if (!canvasContainer.value || !renderer || !camera) return;
  if (window.innerWidth >= DESKTOP_BREAKPOINT) {
    const maxDynamic = window.innerWidth - MIN_CANVAS_WIDTH;
    const maxAllowed = Math.min(MAX_SIDEBAR_WIDTH, maxDynamic);
    if (sidebarWidth.value > maxAllowed) {
      sidebarWidth.value = Math.max(MIN_SIDEBAR_WIDTH, maxAllowed);
    }
  }

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  if (chartInstance && activeMobileTab.value === "chart") {
    chartInstance.resize();
  }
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
  background-color: rgba(148, 163, 184, 0.45);
  border-radius: 9999px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background-color: rgba(100, 116, 139, 0.7);
}
</style>
