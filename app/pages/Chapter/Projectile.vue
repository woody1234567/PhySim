<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT / TOP: 3D Simulation Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden bg-sky-200 shrink-0 lg:shrink"
    >
      <canvas ref="canvasRef" class="block h-full w-full outline-none touch-none"></canvas>

      <!-- SSR Placeholder -->
      <div
        v-if="!isClient"
        class="absolute inset-0 z-30 flex items-center justify-center bg-sky-100 text-slate-700"
      >
        <span class="loading loading-spinner loading-md text-primary mr-2"></span>
        {{ ui.loadingEnv }}
      </div>

      <!-- Asset Loading Overlay -->
      <div
        v-if="isClient && isLoadingAssets"
        class="absolute inset-0 z-20 flex items-center justify-center bg-base-100/70 backdrop-blur-sm"
      >
        <div
          class="flex items-center gap-3 rounded-xl bg-base-100 px-5 py-3 shadow-lg border border-base-300"
        >
          <span class="loading loading-spinner loading-md text-primary"></span>
          <span class="font-medium text-sm">{{ ui.loadingAssets }}</span>
        </div>
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions, flex layout prevents overlap on narrow screens) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Overlay HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/78 text-white backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs md:text-sm shadow-lg border border-white/10 space-y-0.5 min-w-0 sm:min-w-[225px] max-w-[60%] sm:max-w-none"
        >
          <div
            class="font-bold text-amber-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 truncate"
          >
            <Icon name="lucide:crosshair" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div>
            {{ ui.statusLabel }}:
            <span :class="statusColorClass" class="font-semibold">{{
              simulationStatus
            }}</span>
          </div>
          <div>{{ ui.hudTime }}: {{ liveData.t }} s</div>
          <div>{{ ui.hudSpeed }}: {{ liveData.speed }} m/s</div>
          <div>{{ ui.hudHeight }}: {{ liveData.y }} m</div>
          <div>{{ ui.hudRange }}: {{ liveData.range }} m</div>
          <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
            <div class="text-sky-300">
              {{ ui.predRange }}: {{ theoreticalMetrics.range.toFixed(2) }} m
            </div>
            <div class="text-emerald-300">
              {{ ui.predPeakH }}: {{ theoreticalMetrics.maxHeight.toFixed(2) }} m
            </div>
            <div class="text-amber-200">
              {{ ui.predFlightT }}: {{ theoreticalMetrics.flightTime.toFixed(2) }} s
            </div>
          </div>
        </div>

        <!-- Top Right Quick Actions -->
        <div class="flex items-center flex-wrap justify-end gap-1 sm:gap-2 pointer-events-auto max-w-[40%] sm:max-w-none">
          <button
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showVectors
                ? 'btn-primary border-primary'
                : 'bg-base-100/80 border-base-300 hover:bg-base-200'
            "
            :title="ui.toggleVectorsTitle"
            @click="showVectors = !showVectors"
          >
            <Icon name="lucide:move-up-right" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.vectors }}</span>
          </button>
          <button
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showPreviewArc
                ? 'btn-secondary border-secondary'
                : 'bg-base-100/80 border-base-300 hover:bg-base-200'
            "
            :title="ui.toggleArcTitle"
            @click="showPreviewArc = !showPreviewArc"
          >
            <Icon name="lucide:spline" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.arc }}</span>
          </button>
          <button
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              followCamera
                ? 'btn-accent border-accent'
                : 'bg-base-100/80 border-base-300 hover:bg-base-200'
            "
            :title="ui.toggleFollowTitle"
            @click="followCamera = !followCamera"
          >
            <Icon name="lucide:video" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.follow }}</span>
          </button>
          <button
            class="btn btn-circle btn-ghost btn-xs sm:btn-md text-primary-focus bg-base-100/80 backdrop-blur hover:bg-base-200 shadow transition-all"
            :title="ui.resetCameraTitle"
            @click="resetCameraView"
          >
            <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5 sm:h-5 sm:w-5" />
          </button>
          <button
            class="btn btn-circle btn-ghost btn-xs sm:btn-md text-primary-focus bg-base-100/80 backdrop-blur hover:bg-base-200 shadow transition-all"
            :title="ui.helpTitle"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:help-circle" class="h-4 w-4 sm:h-6 sm:w-6" />
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar (prevents overlap between notices, impact badge, and legend) -->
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

        <!-- Impact Badge -->
        <div
          v-if="impactSummary"
          class="sm:mx-auto rounded-xl bg-emerald-900/85 text-white backdrop-blur-sm px-2.5 py-1.5 sm:px-4 sm:py-2 font-mono text-[10px] sm:text-xs shadow-lg border border-emerald-400/40 flex items-center gap-2 max-w-full"
        >
          <Icon name="lucide:target" class="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-300 shrink-0" />
          <span class="leading-snug">
            {{ ui.impactPrefix }} {{ ui.impactRange }}: <strong>{{ impactSummary.range.toFixed(2) }} m</strong>
            · {{ ui.impactPeak }}: <strong>{{ impactSummary.maxHeight.toFixed(2) }} m</strong>
            · {{ ui.impactFlight }}: <strong>{{ impactSummary.flightTime.toFixed(2) }} s</strong>
            <span v-if="!params.enableDrag" class="text-emerald-200">
              ({{ ui.impactErr }} {{ impactSummary.rangeErrorPct.toFixed(1) }}%)
            </span>
            <span v-else class="text-amber-200">
              ({{ ui.impactVsVacuum }} {{ impactSummary.vacuumRange.toFixed(1) }} m)
            </span>
          </span>
        </div>

        <!-- Vector Legend -->
        <div
          v-if="showVectors"
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-white backdrop-blur-sm px-2.5 py-1 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] font-mono shadow border border-white/10 flex flex-wrap gap-x-2.5 sm:gap-x-3 gap-y-0.5 sm:gap-y-1"
        >
          <span class="flex items-center gap-1 sm:gap-1.5">
            <span
              class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-emerald-400"
            ></span>
            {{ ui.legendVelocity }}
          </span>
          <span class="flex items-center gap-1 sm:gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-sky-400"></span>
            {{ ui.legendComponents }}
          </span>
          <span class="flex items-center gap-1 sm:gap-1.5">
            <span
              class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-rose-500"
            ></span>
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
            <template v-if="!isZh">
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. Independence of Motion
                </h4>
                <p>
                  Neglecting air resistance, a projectile moves under constant
                  downward gravity (<MathLatex formula="g" />). Horizontal and
                  vertical motions are completely independent:
                </p>
                <ul class="list-disc ml-6 mt-2 space-y-1">
                  <li>
                    <strong>Horizontal (x):</strong> Constant velocity
                    (<MathLatex formula="a_x = 0" />).
                  </li>
                  <li>
                    <strong>Vertical (y):</strong> Uniform acceleration
                    (<MathLatex formula="a_y = -g" />).
                  </li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. Trajectory &amp; Range Equations
                </h4>
                <p>
                  From launch origin
                  <MathLatex formula="(x_0, y_0)" /> with speed
                  <MathLatex formula="v_0" /> and elevation angle
                  <MathLatex formula="\theta" />:
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 space-y-1 overflow-x-auto"
                >
                  <MathLatex
                    formula="x(t) = x_0 + v_0 \cos(\theta)\,t"
                    :inline="false"
                  />
                  <MathLatex
                    formula="y(t) = y_0 + v_0 \sin(\theta)\,t - \frac{1}{2} g t^2"
                    :inline="false"
                  />
                  <MathLatex
                    formula="t_f = \frac{v_0 \sin\theta + \sqrt{(v_0\sin\theta)^2 + 2g(y_0 - r)}}{g}"
                    :inline="false"
                  />
                  <MathLatex
                    formula="H_{\max} = y_0 + \frac{(v_0\sin\theta)^2}{2g}, \quad R = v_0 \cos(\theta)\,t_f"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-75">
                  Here <MathLatex formula="r" /> is the cannonball radius, so
                  impact occurs when the bottom of the ball touches ground level
                  <MathLatex formula="y = 0" />. On level ground
                  (<MathLatex formula="y_0 = r" />), launch angle
                  <MathLatex formula="\theta = 45^\circ" /> maximizes horizontal
                  range, and complementary angles (e.g., 30° &amp; 60°) share the
                  same range.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. Mechanical Energy &amp; Air Resistance
                </h4>
                <p>
                  In a vacuum, total mechanical energy is conserved throughout
                  flight:
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="E = KE + PE = \frac{1}{2}mv^2 + mgy = \text{const.}"
                    :inline="false"
                  />
                </div>
                <p>
                  When <strong>Air Drag</strong> is enabled, a quadratic drag
                  force opposes the velocity:
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="\vec{F}_d = -c_d \, |\vec{v}|\,\vec{v}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-75">
                  Air drag breaks parabolic symmetry, lowers peak height and
                  range, and dissipates mechanical energy into heat. Because
                  deceleration scales with <MathLatex formula="c_d / m" />, heavier
                  cannonballs retain their speed better.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  4. Visual Guide &amp; Controls
                </h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>Dashed Sky Arc:</strong> Theoretical vacuum parabola
                    updated live as you aim.
                  </li>
                  <li>
                    <strong>Glowing Target Ring:</strong> Predicted ground impact
                    marker along the firing lane.
                  </li>
                  <li>
                    <strong>Ghost Trails:</strong> Keep previous shots to compare
                    angles (e.g., 30° vs 45° vs 60°) or vacuum vs air drag.
                  </li>
                </ul>
              </section>

              <section class="pt-3 border-t border-base-300">
                <h4
                  class="font-bold text-sm text-base-content/80 mb-1 flex items-center gap-1.5"
                >
                  <Icon name="lucide:box" class="h-4 w-4 text-primary" />
                  3D Asset Credits (CC BY 4.0)
                </h4>
                <p class="text-xs opacity-75">
                  Low-poly models provided by
                  <a
                    href="https://polyfork.dev"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link link-primary"
                    >Polyfork</a
                  >
                  under CC BY 4.0:
                  <a
                    href="https://polyfork.dev/asset/historic-fortress-garrison-cannon-4995b7"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Historic Fortress Garrison Cannon</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/cannonball-f87cdc"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Cannonball</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/archery-target-762034"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Archery Target</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/floor-target-ring-d55035"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Floor Target Ring</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/sandbag-wall-section-7075ee"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Sandbag Wall Section</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/survey-flag-fa500f"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Survey Flag</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/pine-tree-3ea075"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Pine Tree</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/timber-crate-ba0739"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Timber Crate</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/oak-barrel-b65311"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Oak Barrel</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/traffic-cone-33e81e"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Traffic Cone</a
                  >.
                </p>
              </section>
            </template>
            <template v-else>
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. 運動的獨立性
                </h4>
                <p>
                  忽略空氣阻力時，拋體僅受恆定向下的重力（<MathLatex formula="g" />）作用。
                  水平與垂直方向的運動彼此完全獨立：
                </p>
                <ul class="list-disc ml-6 mt-2 space-y-1">
                  <li>
                    <strong>水平方向（x）：</strong>等速度運動（<MathLatex formula="a_x = 0" />）。
                  </li>
                  <li>
                    <strong>垂直方向（y）：</strong>等加速度運動（<MathLatex formula="a_y = -g" />）。
                  </li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. 軌跡與射程方程式
                </h4>
                <p>
                  從發射原點 <MathLatex formula="(x_0, y_0)" /> 以初速度
                  <MathLatex formula="v_0" /> 與仰角 <MathLatex formula="\theta" /> 發射：
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 space-y-1 overflow-x-auto"
                >
                  <MathLatex
                    formula="x(t) = x_0 + v_0 \cos(\theta)\,t"
                    :inline="false"
                  />
                  <MathLatex
                    formula="y(t) = y_0 + v_0 \sin(\theta)\,t - \frac{1}{2} g t^2"
                    :inline="false"
                  />
                  <MathLatex
                    formula="t_f = \frac{v_0 \sin\theta + \sqrt{(v_0\sin\theta)^2 + 2g(y_0 - r)}}{g}"
                    :inline="false"
                  />
                  <MathLatex
                    formula="H_{\max} = y_0 + \frac{(v_0\sin\theta)^2}{2g}, \quad R = v_0 \cos(\theta)\,t_f"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-75">
                  其中 <MathLatex formula="r" /> 為砲彈半徑，因此當球底觸及地面
                  <MathLatex formula="y = 0" /> 時即視為著地。在水平地面上（<MathLatex formula="y_0 = r" />），
                  仰角 <MathLatex formula="\theta = 45^\circ" /> 會有最大水平射程，
                  且互餘角度（如 30° 與 60°）具有相同的射程。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. 力學能與空氣阻力
                </h4>
                <p>
                  在真空中，總力學能在整個飛行過程中保持守恆：
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="E = KE + PE = \frac{1}{2}mv^2 + mgy = \text{const.}"
                    :inline="false"
                  />
                </div>
                <p>
                  啟用<strong>空氣阻力</strong>後，會加入與速度方向相反的二次阻力：
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="\vec{F}_d = -c_d \, |\vec{v}|\,\vec{v}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-75">
                  空氣阻力會破壞拋物線的對稱性，降低最大高度與射程，並將力學能轉化為熱能散失。
                  由於減速度正比於 <MathLatex formula="c_d / m" />，較重的砲彈能更有效維持速度。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  4. 視覺導引與操作
                </h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>天藍色虛線弧：</strong>隨瞄準角度即時更新的理論真空拋物線。
                  </li>
                  <li>
                    <strong>發光標靶環：</strong>沿射道標示預測的地面落點位置。
                  </li>
                  <li>
                    <strong>殘影軌跡：</strong>保留前幾次射擊紀錄，方便比較不同角度（如 30° / 45° / 60°）或有無空氣阻力。
                  </li>
                </ul>
              </section>

              <section class="pt-3 border-t border-base-300">
                <h4
                  class="font-bold text-sm text-base-content/80 mb-1 flex items-center gap-1.5"
                >
                  <Icon name="lucide:box" class="h-4 w-4 text-primary" />
                  3D 素材授權聲明（CC BY 4.0）
                </h4>
                <p class="text-xs opacity-75">
                  低多邊形模型由
                  <a
                    href="https://polyfork.dev"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link link-primary"
                    >Polyfork</a
                  >
                  依 CC BY 4.0 授權提供：
                  <a
                    href="https://polyfork.dev/asset/historic-fortress-garrison-cannon-4995b7"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Historic Fortress Garrison Cannon</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/cannonball-f87cdc"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Cannonball</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/archery-target-762034"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Archery Target</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/floor-target-ring-d55035"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Floor Target Ring</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/sandbag-wall-section-7075ee"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Sandbag Wall Section</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/survey-flag-fa500f"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Survey Flag</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/pine-tree-3ea075"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Pine Tree</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/timber-crate-ba0739"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Timber Crate</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/oak-barrel-b65311"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Oak Barrel</a
                  >,
                  <a
                    href="https://polyfork.dev/asset/traffic-cone-33e81e"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Traffic Cone</a
                  >.
                </p>
              </section>
            </template>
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
      <!-- Sidebar Header -->
      <div
        class="px-4 py-2.5 lg:py-3 bg-base-100 border-b border-base-300 flex justify-between items-center shadow-sm"
      >
        <h1 class="text-sm sm:text-base font-bold flex items-center gap-2">
          <Icon name="lucide:move-up-right" class="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
          {{ ui.sidebarTitle }}
        </h1>
        <button
          class="btn btn-ghost btn-xs btn-circle"
          :title="ui.helpTitle"
          @click="showHelpModal = true"
        >
          <Icon name="lucide:book-open" class="h-4 w-4" />
        </button>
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

      <!-- 3 Collapsible DaisyUI Panels (Desktop: all visible; Mobile: Tab-switched) -->
      <div class="flex-grow lg:overflow-y-auto p-2 sm:p-3 lg:p-2 space-y-2">
        <!-- PANEL 1: CONTROL PANEL -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'control' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div
            class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2"
          >
            <Icon
              name="lucide:sliders-horizontal"
              class="h-4 w-4 text-primary"
            />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Initial Speed -->
            <div class="form-control w-full">
              <label class="label py-0.5">
                <span class="label-text text-xs font-medium"
                  >{{ ui.initialSpeed }}</span
                >
                <span class="label-text-alt font-mono text-xs"
                  >{{ params.speed.toFixed(1) }} m/s</span
                >
              </label>
              <input
                v-model.number="params.speed"
                type="range"
                min="2"
                max="50"
                step="0.5"
                class="range range-primary range-sm lg:range-xs"
                :disabled="isSimulating"
              />
            </div>

            <!-- Launch Angle -->
            <div class="form-control w-full">
              <label class="label py-0.5">
                <span class="label-text text-xs font-medium"
                  >{{ ui.launchAngle }}</span
                >
                <span class="label-text-alt font-mono text-xs"
                  >{{ params.angle.toFixed(0) }}°</span
                >
              </label>
              <input
                v-model.number="params.angle"
                type="range"
                min="0"
                max="90"
                step="1"
                class="range range-secondary range-sm lg:range-xs"
                :disabled="isSimulating"
              />
              <div class="flex justify-between text-[10px] opacity-55 px-0.5">
                <span>0°</span>
                <span>30°</span>
                <span>45°</span>
                <span>60°</span>
                <span>90°</span>
              </div>
            </div>

            <!-- Gravity -->
            <div class="form-control w-full">
              <label class="label py-0.5">
                <span class="label-text text-xs font-medium">{{ ui.gravity }}</span>
                <span class="label-text-alt font-mono text-xs"
                  >{{ params.gravity.toFixed(2) }} m/s²</span
                >
              </label>
              <input
                v-model.number="params.gravity"
                type="range"
                min="1"
                max="25"
                step="0.01"
                class="range range-accent range-sm lg:range-xs"
                :disabled="isSimulating"
              />
              <div class="grid grid-cols-4 gap-1 mt-1">
                <button
                  v-for="preset in gravityPresets"
                  :key="preset.label"
                  class="btn btn-xs text-[10px] px-1 h-7 lg:h-6 min-h-0"
                  :class="
                    Math.abs(params.gravity - preset.value) < 0.05
                      ? 'btn-accent'
                      : 'btn-ghost border border-base-300'
                  "
                  :disabled="isSimulating"
                  @click="params.gravity = preset.value"
                >
                  {{ getGravityLabel(preset.label) }}
                </button>
              </div>
            </div>

            <!-- Launch Platform Elevation -->
            <div class="form-control w-full">
              <label class="label py-0.5">
                <span class="label-text text-xs font-medium"
                  >{{ ui.platformElevation }}</span
                >
                <span class="label-text-alt font-mono text-xs"
                  >{{ params.elevation.toFixed(1) }} m</span
                >
              </label>
              <input
                v-model.number="params.elevation"
                type="range"
                min="0"
                max="15"
                step="0.5"
                class="range range-info range-sm lg:range-xs"
                :disabled="isSimulating"
              />
            </div>

            <!-- Mass -->
            <div class="form-control w-full">
              <label class="label py-0.5">
                <span class="label-text text-xs font-medium"
                  >{{ ui.projectileMass }}</span
                >
                <span class="label-text-alt font-mono text-xs"
                  >{{ params.mass.toFixed(1) }} kg</span
                >
              </label>
              <input
                v-model.number="params.mass"
                type="range"
                min="0.5"
                max="20"
                step="0.5"
                class="range range-sm lg:range-xs"
                :disabled="isSimulating"
              />
            </div>

            <!-- Air Resistance Toggle -->
            <div class="rounded-lg bg-base-200/70 p-2 space-y-2">
              <label class="flex items-center justify-between cursor-pointer">
                <span class="text-xs font-medium flex items-center gap-1.5">
                  <Icon name="lucide:wind" class="h-3.5 w-3.5 text-info" />
                  {{ ui.airResistance }}
                </span>
                <input
                  v-model="params.enableDrag"
                  type="checkbox"
                  class="toggle toggle-info toggle-xs"
                  :disabled="isSimulating"
                />
              </label>
              <div v-if="params.enableDrag" class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-[11px]"
                    >{{ ui.dragCoeff }} (c<sub>d</sub>)</span
                  >
                  <span class="label-text-alt font-mono text-[11px]"
                    >{{ params.dragCoeff.toFixed(3) }} kg/m</span
                  >
                </label>
                <input
                  v-model.number="params.dragCoeff"
                  type="range"
                  min="0.005"
                  max="0.2"
                  step="0.005"
                  class="range range-info range-sm lg:range-xs"
                  :disabled="isSimulating"
                />
              </div>
            </div>

            <!-- Ghost Trails Comparison -->
            <div class="flex items-center justify-between text-xs px-0.5">
              <label class="flex items-center gap-2 cursor-pointer">
                <input
                  v-model="keepGhostTrails"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-primary"
                />
                <span>{{ ui.keepPreviousShots }} ({{ ghostTrailCount }}/4)</span>
              </label>
              <button
                class="btn btn-ghost btn-xs text-[11px] h-6 min-h-0"
                :disabled="ghostTrailCount === 0"
                @click="clearGhostTrails"
              >
                {{ ui.clear }}
              </button>
            </div>

            <!-- Primary Action Buttons -->
            <div class="grid grid-cols-2 gap-2 pt-1">
              <button
                class="btn btn-success btn-sm gap-1.5"
                @click="startRestartSimulation"
              >
                <Icon
                  :name="
                    isSimulating || isFinished
                      ? 'lucide:rotate-ccw'
                      : 'lucide:play'
                  "
                  class="h-4 w-4"
                />
                {{ isSimulating || isFinished ? ui.restart : ui.fire }}
              </button>

              <button
                class="btn btn-warning btn-sm gap-1.5"
                :disabled="!isSimulating || isFinished"
                @click="togglePause"
              >
                <Icon
                  :name="isPaused ? 'lucide:play' : 'lucide:pause'"
                  class="h-4 w-4"
                />
                {{ isPaused ? ui.resume : ui.pause }}
              </button>
            </div>

            <button
              class="btn btn-outline btn-sm lg:btn-xs w-full gap-1.5"
              @click="resetSimulation"
            >
              <Icon name="lucide:undo-2" class="h-3.5 w-3.5" />
              {{ ui.resetToFiringLine }}
            </button>
          </div>
        </div>

        <!-- PANEL 2: CHART PANEL (Analysis Charts - Live Real-time) -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'chart' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div
            class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2"
          >
            <Icon name="lucide:line-chart" class="h-4 w-4 text-secondary" />
            {{ ui.analysisCharts }}
          </div>
          <div class="collapse-content pt-3 lg:pt-1 space-y-2">
            <div class="form-control w-full">
              <select
                v-model="selectedChartMode"
                class="select select-bordered select-sm lg:select-xs w-full"
              >
                <option value="trajectory">{{ ui.optTrajectory }}</option>
                <option value="position">{{ ui.optPosition }}</option>
                <option value="velocity">{{ ui.optVelocity }}</option>
                <option value="energy">{{ ui.optEnergy }}</option>
                <option value="acceleration">{{ ui.optAcceleration }}</option>
              </select>
            </div>

            <div
              class="h-60 sm:h-64 lg:h-52 w-full bg-white rounded-lg p-1.5 border border-base-300"
            >
              <canvas ref="chartCanvas"></canvas>
            </div>

            <button
              class="btn btn-outline btn-secondary btn-sm lg:btn-xs w-full gap-1.5"
              :disabled="dataLogs.length === 0"
              @click="exportChartCSV"
            >
              <Icon name="lucide:download" class="h-3.5 w-3.5" />
              {{ ui.exportChartCsv }}
            </button>
          </div>
        </div>

        <!-- PANEL 3: LIVE DATA PANEL -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'data' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div
            class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2"
          >
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.liveData }}
          </div>
          <div class="collapse-content pt-3 lg:pt-1 space-y-2">
            <div class="overflow-x-auto">
              <table class="table table-xs table-zebra w-full font-mono">
                <tbody>
                  <tr>
                    <th class="font-sans">{{ ui.rowFlightTime }}</th>
                    <td class="text-right">{{ liveData.t }} s</td>
                  </tr>
                  <tr>
                    <th class="font-sans">{{ ui.rowRange }}</th>
                    <td class="text-right">{{ liveData.range }} m</td>
                  </tr>
                  <tr>
                    <th class="font-sans">{{ ui.rowHeight }}</th>
                    <td class="text-right">{{ liveData.y }} m</td>
                  </tr>
                  <tr>
                    <th class="font-sans">{{ ui.rowPeakHeight }} (H<sub>max</sub>)</th>
                    <td class="text-right">{{ liveData.maxHeight }} m</td>
                  </tr>
                  <tr>
                    <th class="font-sans">{{ ui.rowVelocity }} (vₓ, vᵧ)</th>
                    <td class="text-right">
                      {{ liveData.vx }}, {{ liveData.vy }} m/s
                    </td>
                  </tr>
                  <tr>
                    <th class="font-sans">{{ ui.rowSpeed }}</th>
                    <td class="text-right">{{ liveData.speed }} m/s</td>
                  </tr>
                  <tr>
                    <th class="font-sans">{{ ui.rowAccel }} (aₓ, aᵧ)</th>
                    <td class="text-right">
                      {{ liveData.ax }}, {{ liveData.ay }} m/s²
                    </td>
                  </tr>
                  <tr>
                    <th class="font-sans">{{ ui.rowKe }}</th>
                    <td class="text-right">{{ liveData.ke }} J</td>
                  </tr>
                  <tr>
                    <th class="font-sans">{{ ui.rowPe }}</th>
                    <td class="text-right">{{ liveData.pe }} J</td>
                  </tr>
                  <tr>
                    <th class="font-sans font-semibold">{{ ui.rowTotalE }}</th>
                    <td class="text-right font-semibold">
                      {{ liveData.totalE }} J
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <button
              class="btn btn-outline btn-info btn-sm lg:btn-xs w-full gap-1.5"
              :disabled="dataLogs.length === 0"
              @click="exportLogsToCSV"
            >
              <Icon name="lucide:file-spreadsheet" class="h-3.5 w-3.5" />
              {{ ui.exportSimCsv }}
            </button>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div
        class="p-2 text-center text-[11px] text-base-content/55 bg-base-300 border-t border-base-300"
      >
        Nuxt 4 • Three.js • Cannon-es • Polyfork (CC BY 4.0)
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

// ==========================================
// TYPES & CONSTANTS
// ==========================================

type ChartMode =
  | "trajectory"
  | "position"
  | "velocity"
  | "energy"
  | "acceleration";

type MobilePanelTab = "control" | "chart" | "data";

interface DataPoint {
  t: number;
  range: number;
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
  dragForce: number;
  ke: number;
  pe: number;
  totalE: number;
}

interface ImpactSummary {
  range: number;
  maxHeight: number;
  flightTime: number;
  vacuumRange: number;
  rangeErrorPct: number;
}

interface SmokeParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  age: number;
  life: number;
}

const FIXED_TIME_STEP = 1 / 60;
const DESKTOP_BREAKPOINT = 1024; // Tailwind `lg`
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const MAX_GHOST_TRAILS = 4;
const CHART_UPDATE_INTERVAL = 4; // ~15 Hz real-time chart updates
const CANNON_TARGET_LENGTH = 3.4;
const CANNON_LOCAL_TRUNNION_Y = 0.966; // from GLB node matrix
const CANNON_LOCAL_TRUNNION_Z = -0.02;
const CANNON_LOCAL_MUZZLE_LEN = 1.18; // barrel front tip distance from trunnion
const MAX_BARREL_VISUAL_TILT_DEG = 72; // prevent barrel breech clipping carriage

const gravityPresets = [
  { label: "Moon", value: 1.62 },
  { label: "Mars", value: 3.72 },
  { label: "Earth", value: 9.81 },
  { label: "Jup.", value: 24.79 },
];

const ghostPalette = [0xf59e0b, 0x38bdf8, 0xa855f7, 0xf43f5e];

// ==========================================
// REACTIVE UI & SIMULATION STATE
// ==========================================

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");
const ui = computed(() =>
  isZh.value
    ? {
        loadingEnv: "正在載入 3D 環境...",
        loadingAssets: "正在載入低多邊形 3D 模型...",
        assetFallback: "部分 3D 模型載入失敗，已改用替代幾何模型。",
        hudTitle: "拋體彈道靶場",
        statusLabel: "狀態",
        statusLanded: "已著地",
        statusPaused: "已暫停",
        statusInFlight: "飛行中",
        statusReady: "準備中",
        hudTime: "時間",
        hudSpeed: "速率 |v|",
        hudHeight: "高度 y",
        hudRange: "射程 Δx",
        predRange: "預測射程",
        predPeakH: "預測最大高度",
        predFlightT: "預測飛行時間",
        toggleVectorsTitle: "切換向量箭頭",
        vectors: "向量",
        toggleArcTitle: "切換理論真空拋物線",
        arc: "拋物線",
        toggleFollowTitle: "切換追蹤鏡頭",
        follow: "追蹤",
        resetCameraTitle: "重設相機視角",
        helpTitle: "物理解說",
        legendVelocity: "v（速度）",
        legendComponents: "vₓ, vᵧ（分量）",
        legendAccel: "a（加速度）",
        impactPrefix: "著地！",
        impactRange: "射程",
        impactPeak: "最大高度",
        impactFlight: "飛行時間",
        impactErr: "誤差",
        impactVsVacuum: "相較真空",
        modalTitle: "物理概念：拋體運動",
        gotIt: "了解！",
        close: "關閉",
        dragResizeTitle: "拖曳以調整側邊欄寬度",
        sidebarTitle: "拋體運動",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        initialSpeed: "初速度 (v₀)",
        launchAngle: "發射仰角 (θ)",
        gravity: "重力加速度 (g)",
        platformElevation: "發射台高度 (h₀)",
        projectileMass: "砲彈質量 (m)",
        airResistance: "空氣阻力（二次阻力）",
        dragCoeff: "阻力係數",
        keepPreviousShots: "保留前次射擊軌跡",
        clear: "清除",
        restart: "重新開始",
        fire: "發射",
        resume: "繼續",
        pause: "暫停",
        resetToFiringLine: "重置回發射線",
        analysisCharts: "分析圖表",
        optTrajectory: "軌跡：高度 y 對射程 Δx (m)",
        optPosition: "位置對時間：Δx 與 y (m vs s)",
        optVelocity: "速度對時間：vₓ、vᵧ 與 |v| (m/s vs s)",
        optEnergy: "能量對時間：KE、PE 與總能量 E (J vs s)",
        optAcceleration: "加速度對時間：aₓ 與 aᵧ (m/s² vs s)",
        exportChartCsv: "匯出圖表資料 (CSV)",
        liveData: "即時數據",
        rowFlightTime: "飛行時間 (t)",
        rowRange: "射程 (Δx)",
        rowHeight: "高度 (y)",
        rowPeakHeight: "最大高度",
        rowVelocity: "速度",
        rowSpeed: "速率 (|v|)",
        rowAccel: "加速度",
        rowKe: "動能 (KE)",
        rowPe: "位能 (PE)",
        rowTotalE: "總能量 (E)",
        exportSimCsv: "匯出模擬數據 (CSV)",
        chartMeasuredPath: "實測軌跡",
        chartVacuumRef: "真空參考線",
        chartRangeXAxis: "水平射程 Δx (m)",
        chartHeightYAxis: "高度 y (m)",
        chartRangeLabel: "射程 Δx (m)",
        chartHeightLabel: "高度 y (m)",
        chartTimeAxis: "時間 t (s)",
        chartPosAxis: "位置 (m)",
        chartSpeedLabel: "速率 |v| (m/s)",
        chartVelAxis: "速度 (m/s)",
        chartTotalELabel: "總能量 E (J)",
        chartEnergyAxis: "能量 (J)",
        chartAccelAxis: "加速度 (m/s²)",
      }
    : {
        loadingEnv: "Loading 3D Environment...",
        loadingAssets: "Loading low-poly 3D assets...",
        assetFallback: "Some 3D models failed to load; using fallback geometry.",
        hudTitle: "Projectile Ballistics Range",
        statusLabel: "Status",
        statusLanded: "Landed",
        statusPaused: "Paused",
        statusInFlight: "In Flight",
        statusReady: "Ready",
        hudTime: "Time",
        hudSpeed: "Speed |v|",
        hudHeight: "Height y",
        hudRange: "Range Δx",
        predRange: "Pred. Range",
        predPeakH: "Pred. Peak H",
        predFlightT: "Pred. Flight t",
        toggleVectorsTitle: "Toggle Vector Arrows",
        vectors: "Vectors",
        toggleArcTitle: "Toggle Theoretical Vacuum Arc",
        arc: "Arc",
        toggleFollowTitle: "Toggle Follow Camera",
        follow: "Follow",
        resetCameraTitle: "Reset Camera",
        helpTitle: "Physics Explanation",
        legendVelocity: "v (Velocity)",
        legendComponents: "vₓ, vᵧ (Components)",
        legendAccel: "a (Acceleration)",
        impactPrefix: "Impact!",
        impactRange: "Range",
        impactPeak: "Peak",
        impactFlight: "Flight",
        impactErr: "err",
        impactVsVacuum: "vs vacuum",
        modalTitle: "Physics Concepts: Projectile Motion",
        gotIt: "Got it!",
        close: "close",
        dragResizeTitle: "Drag to resize sidebar",
        sidebarTitle: "Projectile Motion",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        initialSpeed: "Initial Speed (v₀)",
        launchAngle: "Launch Angle (θ)",
        gravity: "Gravity (g)",
        platformElevation: "Platform Elevation (h₀)",
        projectileMass: "Projectile Mass (m)",
        airResistance: "Air Resistance (Quadratic Drag)",
        dragCoeff: "Drag Coefficient",
        keepPreviousShots: "Keep previous shots",
        clear: "Clear",
        restart: "Restart",
        fire: "Fire",
        resume: "Resume",
        pause: "Pause",
        resetToFiringLine: "Reset to Firing Line",
        analysisCharts: "Analysis Charts",
        optTrajectory: "Trajectory: Height y vs Range Δx (m)",
        optPosition: "Position vs Time: Δx & y (m vs s)",
        optVelocity: "Velocity vs Time: vₓ, vᵧ & |v| (m/s vs s)",
        optEnergy: "Energy vs Time: KE, PE & Total E (J vs s)",
        optAcceleration: "Acceleration vs Time: aₓ & aᵧ (m/s² vs s)",
        exportChartCsv: "Export Chart Data (CSV)",
        liveData: "Live Data",
        rowFlightTime: "Flight Time (t)",
        rowRange: "Range (Δx)",
        rowHeight: "Height (y)",
        rowPeakHeight: "Peak Height",
        rowVelocity: "Velocity",
        rowSpeed: "Speed (|v|)",
        rowAccel: "Acceleration",
        rowKe: "Kinetic Energy (KE)",
        rowPe: "Potential Energy (PE)",
        rowTotalE: "Total Energy (E)",
        exportSimCsv: "Export Simulation Data (CSV)",
        chartMeasuredPath: "Measured Path",
        chartVacuumRef: "Vacuum Ref.",
        chartRangeXAxis: "Horizontal Range Δx (m)",
        chartHeightYAxis: "Height y (m)",
        chartRangeLabel: "Range Δx (m)",
        chartHeightLabel: "Height y (m)",
        chartTimeAxis: "Time t (s)",
        chartPosAxis: "Position (m)",
        chartSpeedLabel: "Speed |v| (m/s)",
        chartVelAxis: "Velocity (m/s)",
        chartTotalELabel: "Total E (J)",
        chartEnergyAxis: "Energy (J)",
        chartAccelAxis: "Acceleration (m/s²)",
      }
);

const getGravityLabel = (label: string) => {
  if (!isZh.value) return label;
  const map: Record<string, string> = {
    Moon: "月球",
    Mars: "火星",
    Earth: "地球",
    "Jup.": "木星",
  };
  return map[label] ?? label;
};

const isClient = ref(false);
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvas = ref<HTMLCanvasElement | null>(null);

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const showHelpModal = ref(false);
const isLoadingAssets = ref(true);
const assetLoadError = ref(false);

const isSimulating = ref(false);
const isPaused = ref(false);
const isFinished = ref(false);

const showVectors = ref(true);
const showPreviewArc = ref(true);
const followCamera = ref(false);
const keepGhostTrails = ref(true);
const ghostTrailCount = ref(0);
const selectedChartMode = ref<ChartMode>("trajectory");

const impactSummary = ref<ImpactSummary | null>(null);

const params = reactive({
  speed: 22,
  angle: 45,
  gravity: 9.81,
  elevation: 0,
  mass: 2.0,
  radius: 0.32,
  enableDrag: false,
  dragCoeff: 0.04,
});

const liveData = reactive({
  t: "0.00",
  range: "0.00",
  y: "0.00",
  maxHeight: "0.00",
  vx: "0.00",
  vy: "0.00",
  speed: "0.00",
  ax: "0.00",
  ay: "0.00",
  ke: "0.00",
  pe: "0.00",
  totalE: "0.00",
});

// Track measured peak and dynamic launch origin
const measuredMaxHeight = ref(0);
const launchOrigin = reactive({ x: 1.0, y: 1.3 });
const dataLogs: DataPoint[] = [];

const simulationStatus = computed(() => {
  if (isFinished.value) return ui.value.statusLanded;
  if (isSimulating.value && isPaused.value) return ui.value.statusPaused;
  if (isSimulating.value) return ui.value.statusInFlight;
  return ui.value.statusReady;
});

const statusColorClass = computed(() => {
  if (isFinished.value) return "text-emerald-300";
  if (isSimulating.value && isPaused.value) return "text-amber-300";
  if (isSimulating.value) return "text-sky-300";
  return "text-slate-200";
});

// Analytical vacuum projectile predictions from the exact launch origin
const theoreticalMetrics = computed(() => {
  const rad = (params.angle * Math.PI) / 180;
  const v0x = params.speed * Math.cos(rad);
  const v0y = params.speed * Math.sin(rad);
  const g = Math.max(0.01, params.gravity);
  const dy = Math.max(0, launchOrigin.y - params.radius);

  const disc = Math.max(0, v0y * v0y + 2 * g * dy);
  const flightTime = (v0y + Math.sqrt(disc)) / g;
  const range = v0x * flightTime;
  const maxHeight = launchOrigin.y + (v0y * v0y) / (2 * g);

  return { v0x, v0y, flightTime, range, maxHeight };
});

// ==========================================
// THREE.JS, CANNON-ES, CHART.JS GLOBALS
// ==========================================

const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let resizeObserver: ResizeObserver | null = null;
let animationFrameId = 0;

let world: CANNON.World;
let ballBody: CANNON.Body;
let groundBody: CANNON.Body;

let chartInstance: Chart | null = null;
let frameCounter = 0;
let simTime = 0;
let cannonScaleFactor = 1;
let recoilOffset = 0;
let muzzleFlashTimer = 0;
let lastBallPosForFollow = new THREE.Vector3();

// Loaded Polyfork models (tracked for clean disposal)
const loadedModels: NormalizedPolyforkModel[] = [];
let fallbackBallModel: NormalizedPolyforkModel | null = null;
let ballVisual: THREE.Object3D;
let cannonGroup: THREE.Group;
let cannonPivotObj: THREE.Object3D | null = null;
let cannonBarrelNode: THREE.Object3D | null = null;
let cannonBarrelBaseX = 0;
let cannonBarrelBaseY = 0;
let cannonBarrelBaseZ = 0;
let pedestalGroup: THREE.Group;
let pedestalBodyMesh: THREE.Mesh;
let landingRingObj: THREE.Object3D | null = null;
let targetStandObj: THREE.Object3D | null = null;
let firingLinePropsGroup: THREE.Group;

// Visual cues & FX
let trajectoryLine: THREE.Line;
let previewArcLine: THREE.Line;
let velocityArrow: THREE.ArrowHelper;
let vxArrow: THREE.ArrowHelper;
let vyArrow: THREE.ArrowHelper;
let accelArrow: THREE.ArrowHelper;
let launchAimArrow: THREE.ArrowHelper;
let muzzleFlashLight: THREE.PointLight;
let muzzleFlashMesh: THREE.Mesh;
let impactRingMesh: THREE.Mesh;
const ghostTrailLines: THREE.Line[] = [];
const smokeParticles: SmokeParticle[] = [];
const smokeGeo = new THREE.DodecahedronGeometry(0.28, 0);
const disposableTextures: THREE.Texture[] = [];
const disposableGeometries: THREE.BufferGeometry[] = [];
const disposableMaterials: THREE.Material[] = [];

// ==========================================
// SIDEBAR RESIZING (STRICT BOUNDS)
// ==========================================

const clampSidebarWidth = (desired: number) => {
  const dynamicMax = Math.max(
    MIN_SIDEBAR_WIDTH,
    window.innerWidth - MIN_CANVAS_WIDTH
  );
  const maxAllowed = Math.min(MAX_SIDEBAR_WIDTH, dynamicMax);
  return Math.min(maxAllowed, Math.max(MIN_SIDEBAR_WIDTH, desired));
};

const startResize = () => {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
  window.addEventListener("mousemove", onResize);
  window.addEventListener("mouseup", stopResize);
};

const onResize = (e: MouseEvent) => {
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleWindowResize();
};

const stopResize = () => {
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
  window.removeEventListener("mousemove", onResize);
  window.removeEventListener("mouseup", stopResize);
};

// ==========================================
// PROCEDURAL CANVAS TEXTURES
// ==========================================

const createRangeLaneTexture = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Compacted sand / gravel firing lane
  ctx.fillStyle = "#cfc3a6";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle horizontal gravel bands
  ctx.fillStyle = "rgba(155, 138, 108, 0.25)";
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(0, i * 44, canvas.width, 16);
  }

  // White lane borders
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  ctx.fillRect(0, 12, canvas.width, 6);
  ctx.fillRect(0, canvas.height - 18, canvas.width, 6);

  // Distance tick marks from 0m to 260m
  const maxMeters = 260;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let m = 0; m <= maxMeters; m += 5) {
    const px = (m / maxMeters) * canvas.width;
    const isMajor = m % 20 === 0;
    ctx.fillStyle = isMajor
      ? "rgba(30, 41, 59, 0.82)"
      : "rgba(51, 65, 85, 0.4)";
    ctx.fillRect(px - (isMajor ? 2 : 1), 18, isMajor ? 4 : 2, isMajor ? 34 : 18);
    ctx.fillRect(
      px - (isMajor ? 2 : 1),
      canvas.height - (isMajor ? 52 : 36),
      isMajor ? 4 : 2,
      isMajor ? 34 : 18
    );

    if (isMajor && m > 0) {
      ctx.font = "bold 36px monospace";
      ctx.fillStyle = "rgba(30, 41, 59, 0.72)";
      ctx.fillText(`${m}m`, px, canvas.height / 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  disposableTextures.push(tex);
  return tex;
};

// ==========================================
// THREE.JS INITIALIZATION
// ==========================================

const initOrbitControls = () => {
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 4;
  controls.maxDistance = 180;
  controls.target.set(22, 6, 0);
  controls.update();
};

const initThree = () => {
  if (!canvasContainer.value || !canvasRef.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcde7f8);
  scene.fog = new THREE.Fog(0xd9ecf8, 120, 380);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 600);
  camera.position.set(16, 15, 48);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  initOrbitControls();

  // Bright outdoor daytime lighting
  const hemiLight = new THREE.HemisphereLight(0xeef8ff, 0x6f8b52, 0.95);
  hemiLight.position.set(0, 80, 0);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff6e5, 1.5);
  dirLight.position.set(35, 65, 45);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(2048, 2048);
  dirLight.shadow.camera.near = 5;
  dirLight.shadow.camera.far = 220;
  dirLight.shadow.camera.left = -25;
  dirLight.shadow.camera.right = 140;
  dirLight.shadow.camera.top = 55;
  dirLight.shadow.camera.bottom = -45;
  dirLight.shadow.bias = -0.0005;
  scene.add(dirLight);

  // Grassy ground field
  const grassGeo = new THREE.PlaneGeometry(600, 400);
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x7da45c,
    roughness: 0.92,
    metalness: 0.0,
  });
  disposableGeometries.push(grassGeo);
  disposableMaterials.push(grassMat);
  const grassMesh = new THREE.Mesh(grassGeo, grassMat);
  grassMesh.rotation.x = -Math.PI / 2;
  grassMesh.position.set(110, 0, 0);
  grassMesh.receiveShadow = true;
  scene.add(grassMesh);

  // Gravel firing lane with distance markings (0m -> 260m)
  const laneTex = createRangeLaneTexture();
  const laneGeo = new THREE.PlaneGeometry(260, 10);
  const laneMat = new THREE.MeshStandardMaterial({
    map: laneTex || undefined,
    color: laneTex ? 0xffffff : 0xcfc3a6,
    roughness: 0.9,
  });
  disposableGeometries.push(laneGeo);
  disposableMaterials.push(laneMat);
  const laneMesh = new THREE.Mesh(laneGeo, laneMat);
  laneMesh.rotation.x = -Math.PI / 2;
  laneMesh.position.set(130, 0.02, 0);
  laneMesh.receiveShadow = true;
  scene.add(laneMesh);

  // Subtle firing line bar at x = 0
  const lineBarGeo = new THREE.BoxGeometry(0.18, 0.04, 10);
  const lineBarMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.5,
  });
  disposableGeometries.push(lineBarGeo);
  disposableMaterials.push(lineBarMat);
  const firingLineBar = new THREE.Mesh(lineBarGeo, lineBarMat);
  firingLineBar.position.set(0, 0.03, 0);
  firingLineBar.receiveShadow = true;
  scene.add(firingLineBar);

  // Cannon & elevation pedestal groups
  pedestalGroup = new THREE.Group();
  const pedGeo = new THREE.BoxGeometry(4.4, 1, 4.4);
  const pedMat = new THREE.MeshStandardMaterial({
    color: 0x8b7e6b,
    roughness: 0.88,
  });
  disposableGeometries.push(pedGeo);
  disposableMaterials.push(pedMat);
  pedestalBodyMesh = new THREE.Mesh(pedGeo, pedMat);
  pedestalBodyMesh.castShadow = true;
  pedestalBodyMesh.receiveShadow = true;
  pedestalGroup.add(pedestalBodyMesh);
  pedestalGroup.visible = false;
  scene.add(pedestalGroup);

  cannonGroup = new THREE.Group();
  scene.add(cannonGroup);

  firingLinePropsGroup = new THREE.Group();
  scene.add(firingLinePropsGroup);

  // Placeholder projectile sphere until cannonball.glb loads
  fallbackBallModel = createFallbackModel(
    params.radius * 2,
    params.radius * 2,
    params.radius * 2,
    0x27272a,
    false
  );
  ballVisual = fallbackBallModel.object;
  scene.add(ballVisual);

  // Live trajectory arc (yellow-orange solid line)
  const trajGeo = new THREE.BufferGeometry();
  const trajMat = new THREE.LineBasicMaterial({
    color: 0xf97316,
    linewidth: 2,
  });
  disposableGeometries.push(trajGeo);
  disposableMaterials.push(trajMat);
  trajectoryLine = new THREE.Line(trajGeo, trajMat);
  scene.add(trajectoryLine);

  // Theoretical vacuum parabola preview (dashed sky-blue line)
  const previewGeo = new THREE.BufferGeometry();
  const previewMat = new THREE.LineDashedMaterial({
    color: 0x0284c7,
    dashSize: 1.2,
    gapSize: 0.7,
    transparent: true,
    opacity: 0.85,
  });
  disposableGeometries.push(previewGeo);
  disposableMaterials.push(previewMat);
  previewArcLine = new THREE.Line(previewGeo, previewMat);
  scene.add(previewArcLine);

  // Vector Arrows
  velocityArrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(),
    1,
    0x10b981,
    0.75,
    0.45
  );
  vxArrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(),
    1,
    0x0ea5e9,
    0.55,
    0.32
  );
  vyArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(),
    1,
    0x38bdf8,
    0.55,
    0.32
  );
  accelArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(),
    1,
    0xef4444,
    0.65,
    0.38
  );
  launchAimArrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 1, 0).normalize(),
    new THREE.Vector3(),
    3,
    0xf59e0b,
    0.8,
    0.45
  );
  scene.add(velocityArrow, vxArrow, vyArrow, accelArrow, launchAimArrow);

  // Muzzle flash FX
  muzzleFlashLight = new THREE.PointLight(0xffb74d, 0, 14);
  scene.add(muzzleFlashLight);
  const flashGeo = new THREE.IcosahedronGeometry(0.55, 0);
  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xffd54f,
    transparent: true,
    opacity: 0.9,
  });
  disposableGeometries.push(flashGeo);
  disposableMaterials.push(flashMat);
  muzzleFlashMesh = new THREE.Mesh(flashGeo, flashMat);
  muzzleFlashMesh.visible = false;
  scene.add(muzzleFlashMesh);

  // Ground impact ring FX
  const ringGeo = new THREE.RingGeometry(0.4, 0.9, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0,
  });
  disposableGeometries.push(ringGeo);
  disposableMaterials.push(ringMat);
  impactRingMesh = new THREE.Mesh(ringGeo, ringMat);
  impactRingMesh.rotation.x = -Math.PI / 2;
  impactRingMesh.position.y = 0.05;
  scene.add(impactRingMesh);

  // Update visual geometry right away
  updateCannonAndLaunchOrigin();
  updateTheoreticalPreview();
};

// ==========================================
// POLYFORK ASSET LOADING & SCENE DRESSING
// ==========================================

const loadPolyforkAssets = async () => {
  isLoadingAssets.value = true;
  assetLoadError.value = false;

  const assetSpecs = [
    {
      key: "cannon",
      url: "/models/polyfork/garrison-cannon.glb",
      opts: {
        targetLength: CANNON_TARGET_LENGTH,
        rotationY: Math.PI / 2, // Local +Z muzzle -> World +X launch axis
        alignBottomToZero: true,
      },
      fallback: () => createFallbackModel(3.4, 1.5, 2.0, 0x4b5563),
    },
    {
      key: "cannonball",
      url: "/models/polyfork/cannonball.glb",
      opts: {
        targetHeight: params.radius * 2,
        alignBottomToZero: false, // Centered on physics sphere center
      },
      fallback: () =>
        createFallbackModel(
          params.radius * 2,
          params.radius * 2,
          params.radius * 2,
          0x27272a,
          false
        ),
    },
    {
      key: "target",
      url: "/models/polyfork/archery-target.glb",
      opts: {
        targetHeight: 2.8,
        rotationY: -Math.PI / 2, // Bullseye (+Z) -> World -X facing cannon
        alignBottomToZero: true,
      },
      fallback: () => createFallbackModel(0.8, 2.6, 1.8, 0xdc2626),
    },
    {
      key: "ring",
      url: "/models/polyfork/floor-target-ring.glb",
      opts: {
        targetLength: 3.4,
        alignBottomToZero: true,
      },
      fallback: () => createFallbackModel(3.2, 0.08, 3.2, 0x0284c7),
    },
    {
      key: "sandbag",
      url: "/models/polyfork/sandbag-wall.glb",
      opts: {
        targetLength: 4.5,
        rotationY: Math.PI / 2,
        alignBottomToZero: true,
      },
      fallback: () => createFallbackModel(0.7, 1.2, 4.5, 0xc2b280),
    },
    {
      key: "flag",
      url: "/models/polyfork/survey-flag.glb",
      opts: {
        targetHeight: 2.2,
        alignBottomToZero: true,
      },
      fallback: () => createFallbackModel(0.3, 2.0, 0.6, 0xf97316),
    },
    {
      key: "tree",
      url: "/models/polyfork/pine-tree.glb",
      opts: {
        targetHeight: 7.5,
        alignBottomToZero: true,
      },
      fallback: () => createFallbackModel(2.2, 7.0, 2.2, 0x2f6f3e),
    },
    {
      key: "crate",
      url: "/models/polyfork/timber-crate.glb",
      opts: {
        targetHeight: 1.0,
        alignBottomToZero: true,
      },
      fallback: () => createFallbackModel(1.0, 1.0, 1.0, 0x92623a),
    },
    {
      key: "barrel",
      url: "/models/polyfork/oak-barrel.glb",
      opts: {
        targetHeight: 1.05,
        alignBottomToZero: true,
      },
      fallback: () => createFallbackModel(0.75, 1.05, 0.75, 0x7c4a21),
    },
    {
      key: "cone",
      url: "/models/polyfork/traffic-cone.glb",
      opts: {
        targetHeight: 0.75,
        alignBottomToZero: true,
      },
      fallback: () => createFallbackModel(0.45, 0.75, 0.45, 0xf97316),
    },
  ];

  const results = await Promise.allSettled(
    assetSpecs.map((spec) => loadPolyforkModel(spec.url, spec.opts))
  );

  const models: Record<string, NormalizedPolyforkModel> = {};
  results.forEach((res, idx) => {
    const spec = assetSpecs[idx]!;
    if (res.status === "fulfilled") {
      models[spec.key] = res.value;
    } else {
      console.warn(`Failed to load ${spec.url}:`, res.reason);
      assetLoadError.value = true;
      models[spec.key] = spec.fallback();
    }
    loadedModels.push(models[spec.key]!);
  });

  // 1. Mount Garrison Cannon & grab rigged barrel pivot
  const cannonModel = models.cannon!;
  cannonScaleFactor = cannonModel.size.x / 2.6; // authored Z length = 2.6m -> rotated to X
  cannonPivotObj = cannonModel.object;
  cannonBarrelNode = cannonPivotObj.getObjectByName("barrel") || null;
  if (cannonBarrelNode) {
    cannonBarrelBaseX = cannonBarrelNode.position.x;
    cannonBarrelBaseY = cannonBarrelNode.position.y;
    cannonBarrelBaseZ = cannonBarrelNode.position.z;
  }
  cannonGroup.add(cannonPivotObj);

  // 2. Replace placeholder projectile mesh with Cannonball GLB
  if (ballVisual) {
    scene.remove(ballVisual);
  }
  if (fallbackBallModel) {
    fallbackBallModel.dispose();
    fallbackBallModel = null;
  }
  ballVisual = models.cannonball!.object;
  scene.add(ballVisual);

  // 3. Tint Floor Target Ring accent so it reads cleanly against the gravel lane
  landingRingObj = models.ring!.object;
  landingRingObj.position.set(0, 0.04, 0);
  landingRingObj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      const n = child.name.toLowerCase();
      if (n.includes("accent")) {
        child.material = new THREE.MeshStandardMaterial({
          color: 0x0ea5e9,
          emissive: 0x0284c7,
          emissiveIntensity: 1.4,
          roughness: 0.3,
        });
        disposableMaterials.push(child.material);
      }
    }
  });
  scene.add(landingRingObj);

  // 4. Stand-up Archery Target behind the landing ring edge (offset slightly so it doesn't block center)
  targetStandObj = models.target!.object;
  targetStandObj.position.set(0, 0, -2.9);
  scene.add(targetStandObj);

  // 5. Sandbag revetments behind & flanking the firing battery (on pedestal or ground)
  const sandbagModel = models.sandbag!.object;
  const sandbagPositions = [
    { x: -3.2, z: -2.4, ry: 0 },
    { x: -3.2, z: 2.4, ry: 0 },
  ];
  for (const sp of sandbagPositions) {
    const clone = sandbagModel.clone();
    clone.position.set(sp.x, 0, sp.z);
    clone.rotation.y = sp.ry;
    firingLinePropsGroup.add(clone);
  }

  // 6. Ammo crates & powder barrels flanking the cannon
  const crateClone1 = models.crate!.object.clone();
  crateClone1.position.set(-1.6, 0, 3.6);
  crateClone1.rotation.y = 0.25;
  scene.add(crateClone1);

  const crateClone2 = models.crate!.object.clone();
  crateClone2.position.set(-1.4, 0, 4.7);
  crateClone2.rotation.y = -0.18;
  scene.add(crateClone2);

  const barrelClone1 = models.barrel!.object.clone();
  barrelClone1.position.set(-0.5, 0, -3.5);
  scene.add(barrelClone1);

  const barrelClone2 = models.barrel!.object.clone();
  barrelClone2.position.set(-1.35, 0, -3.9);
  scene.add(barrelClone2);

  // 7. Traffic cones marking firing line safety perimeter
  for (const cz of [-5.8, -4.6, 4.6, 5.8]) {
    const cone = models.cone!.object.clone();
    cone.position.set(0.3, 0, cz);
    scene.add(cone);
  }

  // 8. Survey flags every 20m along both edges of the firing lane
  for (let dist = 20; dist <= 220; dist += 20) {
    for (const side of [-1, 1]) {
      const flag = models.flag!.object.clone();
      flag.position.set(dist, 0, side * 5.6);
      flag.rotation.y = side === -1 ? Math.PI : 0;
      scene.add(flag);
    }
  }

  // 9. Cloned pine tree line framing the proving ground
  const treeCoords: Array<[number, number, number]> = [
    [-12, -16, 1.0],
    [-8, -28, 1.25],
    [14, -22, 0.95],
    [34, -25, 1.15],
    [52, -19, 0.85],
    [76, -24, 1.3],
    [98, -21, 1.1],
    [125, -26, 1.2],
    [152, -20, 1.05],
    [180, -24, 1.35],
    [210, -22, 1.1],
    [-14, 18, 1.1],
    [24, -36, 1.4],
    [66, -38, 1.3],
    [112, -35, 1.25],
    [164, -37, 1.45],
  ];
  for (const [tx, tz, scale] of treeCoords) {
    const tree = models.tree!.object.clone();
    tree.position.set(tx, 0, tz);
    tree.scale.setScalar(scale);
    tree.rotation.y = (tx * 0.7 + tz) % (Math.PI * 2);
    scene.add(tree);
  }

  // Sync cannon elevation, muzzle origin, and target markers with loaded geometry
  updateCannonAndLaunchOrigin();
  updateTheoreticalPreview();
  if (!isSimulating.value && !isFinished.value) {
    syncBallToMuzzle();
  }

  isLoadingAssets.value = false;
};

// ==========================================
// CANNON-ES PHYSICS INITIALIZATION
// ==========================================

const initPhysics = () => {
  world = new CANNON.World();
  world.gravity.set(0, -params.gravity, 0);
  world.broadphase = new CANNON.NaiveBroadphase();

  const groundMaterial = new CANNON.Material("ground");
  const ballMaterial = new CANNON.Material("ball");
  const contactMaterial = new CANNON.ContactMaterial(
    groundMaterial,
    ballMaterial,
    {
      friction: 0.45,
      restitution: 0.0,
    }
  );
  world.addContactMaterial(contactMaterial);

  groundBody = new CANNON.Body({ mass: 0, material: groundMaterial });
  groundBody.addShape(new CANNON.Plane());
  groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(groundBody);

  ballBody = new CANNON.Body({
    mass: params.mass,
    material: ballMaterial,
    linearDamping: 0, // Zero artificial damping so vacuum matches textbook parabola
    angularDamping: 0.02,
  });
  ballBody.addShape(new CANNON.Sphere(params.radius));
  world.addBody(ballBody);
};

// ==========================================
// GEOMETRY / LAUNCH ORIGIN SYNCHRONIZATION
// ==========================================

const updateCannonAndLaunchOrigin = () => {
  if (!cannonGroup || !pedestalGroup) return;

  const h0 = params.elevation;
  cannonGroup.position.set(0, h0, 0);

  if (h0 > 0.01) {
    pedestalGroup.visible = true;
    pedestalBodyMesh.scale.set(1, h0, 1);
    pedestalBodyMesh.position.set(0, h0 / 2, 0);
  } else {
    pedestalGroup.visible = false;
  }

  // Apply barrel elevation angle (clamped visually so breech stays clear of carriage)
  const rad = (params.angle * Math.PI) / 180;
  const visualTiltRad = (Math.min(params.angle, MAX_BARREL_VISUAL_TILT_DEG) * Math.PI) / 180;

  if (cannonBarrelNode) {
    cannonBarrelNode.rotation.x = -visualTiltRad;
    cannonBarrelNode.position.set(
      cannonBarrelBaseX,
      cannonBarrelBaseY,
      cannonBarrelBaseZ - recoilOffset
    );
  }

  // Compute exact trunnion & muzzle launch origin for physics & preview
  const trunnionY = h0 + CANNON_LOCAL_TRUNNION_Y * cannonScaleFactor;
  const trunnionX = CANNON_LOCAL_TRUNNION_Z * cannonScaleFactor;
  const muzzleLen = CANNON_LOCAL_MUZZLE_LEN * cannonScaleFactor;

  const muzzleX = trunnionX + Math.cos(rad) * muzzleLen;
  const muzzleY = Math.max(params.radius, trunnionY + Math.sin(rad) * muzzleLen);

  launchOrigin.x = muzzleX;
  launchOrigin.y = muzzleY;

  // Update aim preview arrow at the muzzle
  if (launchAimArrow) {
    const dir = new THREE.Vector3(Math.cos(rad), Math.sin(rad), 0);
    const arrowLen = Math.max(1.8, params.speed * 0.14);
    launchAimArrow.position.set(muzzleX, muzzleY, 0);
    launchAimArrow.setDirection(dir);
    launchAimArrow.setLength(arrowLen, 0.7, 0.38);
    launchAimArrow.visible = !isSimulating.value && !isFinished.value && showVectors.value;
  }
};

const syncBallToMuzzle = () => {
  if (!ballBody || !ballVisual) return;
  ballBody.position.set(launchOrigin.x, launchOrigin.y, 0);
  ballBody.velocity.set(0, 0, 0);
  ballBody.angularVelocity.set(0, 0, 0);
  ballBody.force.set(0, 0, 0);
  ballVisual.position.set(launchOrigin.x, launchOrigin.y, 0);
  ballVisual.quaternion.identity();
  lastBallPosForFollow.set(launchOrigin.x, launchOrigin.y, 0);
};

const updateTheoreticalPreview = () => {
  if (!previewArcLine) return;

  const m = theoreticalMetrics.value;
  const g = Math.max(0.01, params.gravity);
  const steps = 64;
  const pts: THREE.Vector3[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = (m.flightTime * i) / steps;
    const x = launchOrigin.x + m.v0x * t;
    const y = Math.max(
      params.radius,
      launchOrigin.y + m.v0y * t - 0.5 * g * t * t
    );
    pts.push(new THREE.Vector3(x, y, 0));
  }

  previewArcLine.geometry.dispose();
  const nextGeo = new THREE.BufferGeometry().setFromPoints(pts);
  previewArcLine.geometry = nextGeo;
  previewArcLine.computeLineDistances();
  previewArcLine.visible = showPreviewArc.value;

  // Position glowing floor target ring & archery target at predicted landing range
  const landingX = launchOrigin.x + m.range;
  if (landingRingObj) {
    landingRingObj.position.set(landingX, 0.04, 0);
    landingRingObj.visible = showPreviewArc.value;
  }
  if (targetStandObj) {
    targetStandObj.position.set(Math.max(6, landingX), 0, -2.9);
  }
};

// ==========================================
// FX HELPERS (MUZZLE FLASH, SMOKE, GHOSTS)
// ==========================================

const triggerMuzzleFX = () => {
  recoilOffset = 0.24;
  muzzleFlashTimer = 0.14;
  muzzleFlashLight.position.set(launchOrigin.x, launchOrigin.y, 0);
  muzzleFlashLight.intensity = 10;
  muzzleFlashMesh.position.set(launchOrigin.x, launchOrigin.y, 0);
  muzzleFlashMesh.scale.setScalar(1);
  muzzleFlashMesh.visible = true;

  const rad = (params.angle * Math.PI) / 180;
  const fwdX = Math.cos(rad);
  const fwdY = Math.sin(rad);

  for (let i = 0; i < 9; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: i < 3 ? 0xe5e7eb : 0xcbd5e1,
      transparent: true,
      opacity: 0.72,
      roughness: 1,
    });
    const mesh = new THREE.Mesh(smokeGeo, mat);
    mesh.position.set(
      launchOrigin.x + fwdX * (Math.random() * 0.4),
      launchOrigin.y + fwdY * (Math.random() * 0.4),
      (Math.random() - 0.5) * 0.35
    );
    const s = 0.6 + Math.random() * 0.7;
    mesh.scale.setScalar(s);
    scene.add(mesh);

    const speed = 2.0 + Math.random() * 3.5;
    smokeParticles.push({
      mesh,
      vel: new THREE.Vector3(
        fwdX * speed + (Math.random() - 0.5) * 1.6,
        fwdY * speed + 1.0 + Math.random() * 1.2,
        (Math.random() - 0.5) * 2.2
      ),
      age: 0,
      life: 0.8 + Math.random() * 0.65,
    });
  }
};

const updateFX = (dt: number) => {
  if (recoilOffset > 0.001) {
    recoilOffset = Math.max(0, recoilOffset - dt * 0.85);
    if (cannonBarrelNode) {
      cannonBarrelNode.position.set(
        cannonBarrelBaseX,
        cannonBarrelBaseY,
        cannonBarrelBaseZ - recoilOffset
      );
    }
  }

  if (muzzleFlashTimer > 0) {
    muzzleFlashTimer -= dt;
    const t = Math.max(0, muzzleFlashTimer / 0.14);
    muzzleFlashLight.intensity = t * 10;
    muzzleFlashMesh.scale.setScalar(0.8 + (1 - t) * 1.4);
    if (muzzleFlashTimer <= 0) {
      muzzleFlashMesh.visible = false;
      muzzleFlashLight.intensity = 0;
    }
  }

  for (let i = smokeParticles.length - 1; i >= 0; i--) {
    const p = smokeParticles[i]!;
    p.age += dt;
    if (p.age >= p.life) {
      scene.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
      smokeParticles.splice(i, 1);
      continue;
    }
    const progress = p.age / p.life;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.vel.multiplyScalar(0.94);
    p.mesh.scale.addScalar(dt * 1.1);
    const mat = p.mesh.material as THREE.MeshStandardMaterial;
    mat.opacity = 0.72 * (1 - progress);
  }

  // Subtle fade-out expansion on impact ring
  const ringMat = impactRingMesh?.material as THREE.MeshBasicMaterial | undefined;
  if (ringMat && ringMat.opacity > 0.01 && isFinished.value) {
    impactRingMesh.scale.setScalar(
      Math.min(2.6, impactRingMesh.scale.x + dt * 0.9)
    );
    ringMat.opacity = Math.max(0.28, ringMat.opacity - dt * 0.55);
  }
};

const saveGhostTrail = () => {
  if (!keepGhostTrails.value || dataLogs.length < 3) return;
  const pts = dataLogs.map((d) => new THREE.Vector3(d.x, d.y, d.z));
  const color = ghostPalette[ghostTrailLines.length % ghostPalette.length]!;
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.45,
  });
  const line = new THREE.Line(geo, mat);
  scene.add(line);
  ghostTrailLines.push(line);

  while (ghostTrailLines.length > MAX_GHOST_TRAILS) {
    const oldest = ghostTrailLines.shift()!;
    scene.remove(oldest);
    oldest.geometry.dispose();
    (oldest.material as THREE.Material).dispose();
  }
  ghostTrailCount.value = ghostTrailLines.length;
};

const clearGhostTrails = () => {
  while (ghostTrailLines.length > 0) {
    const line = ghostTrailLines.pop()!;
    scene.remove(line);
    line.geometry.dispose();
    (line.material as THREE.Material).dispose();
  }
  ghostTrailCount.value = 0;
};

// ==========================================
// DATA LOGGING & LIVE READOUTS
// ==========================================

const clearLogs = () => {
  dataLogs.length = 0;
  frameCounter = 0;
  simTime = 0;
  measuredMaxHeight.value = launchOrigin.y;
  impactSummary.value = null;
};

const logFrame = (entry: DataPoint) => {
  dataLogs.push(entry);
  if (entry.y > measuredMaxHeight.value) {
    measuredMaxHeight.value = entry.y;
  }
};

const updateLiveData = (d: DataPoint) => {
  liveData.t = d.t.toFixed(2);
  liveData.range = d.range.toFixed(2);
  liveData.y = d.y.toFixed(2);
  liveData.maxHeight = measuredMaxHeight.value.toFixed(2);
  liveData.vx = d.vx.toFixed(2);
  liveData.vy = d.vy.toFixed(2);
  liveData.speed = d.speed.toFixed(2);
  liveData.ax = d.ax.toFixed(2);
  liveData.ay = d.ay.toFixed(2);
  liveData.ke = d.ke.toFixed(1);
  liveData.pe = d.pe.toFixed(1);
  liveData.totalE = d.totalE.toFixed(1);
};

const updateVectors = (vel: CANNON.Vec3, accel: CANNON.Vec3) => {
  const show = showVectors.value && (isSimulating.value || isFinished.value);
  const pos = ballVisual.position;

  if (!show) {
    velocityArrow.visible = false;
    vxArrow.visible = false;
    vyArrow.visible = false;
    accelArrow.visible = false;
    return;
  }

  const vScale = 0.22;
  const vLen = vel.length();
  if (vLen > 0.05) {
    velocityArrow.visible = true;
    velocityArrow.position.copy(pos);
    velocityArrow.setDirection(new THREE.Vector3(vel.x, vel.y, vel.z).normalize());
    velocityArrow.setLength(Math.max(0.5, vLen * vScale), 0.65, 0.35);
  } else {
    velocityArrow.visible = false;
  }

  if (Math.abs(vel.x) > 0.05) {
    vxArrow.visible = true;
    vxArrow.position.copy(pos);
    vxArrow.setDirection(new THREE.Vector3(Math.sign(vel.x), 0, 0));
    vxArrow.setLength(Math.max(0.35, Math.abs(vel.x) * vScale), 0.45, 0.26);
  } else {
    vxArrow.visible = false;
  }

  if (Math.abs(vel.y) > 0.05) {
    vyArrow.visible = true;
    vyArrow.position.copy(pos);
    vyArrow.setDirection(new THREE.Vector3(0, Math.sign(vel.y), 0));
    vyArrow.setLength(Math.max(0.35, Math.abs(vel.y) * vScale), 0.45, 0.26);
  } else {
    vyArrow.visible = false;
  }

  const aLen = accel.length();
  if (aLen > 0.05) {
    accelArrow.visible = true;
    accelArrow.position.copy(pos);
    accelArrow.setDirection(new THREE.Vector3(accel.x, accel.y, accel.z).normalize());
    accelArrow.setLength(Math.max(0.5, aLen * 0.28), 0.55, 0.32);
  } else {
    accelArrow.visible = false;
  }
};

const updateTrajectoryLine = () => {
  const pts = dataLogs.map((d) => new THREE.Vector3(d.x, d.y, d.z));
  trajectoryLine.geometry.dispose();
  trajectoryLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
};

// ==========================================
// CHART.JS SETUP & LIVE REAL-TIME UPDATES
// ==========================================

const getChartConfig = () => {
  const mode = selectedChartMode.value;

  if (mode === "trajectory") {
    const datasets: any[] = [
      {
        label: ui.value.chartMeasuredPath,
        data: dataLogs.map((d) => ({ x: d.range, y: d.y })),
        borderColor: "#f97316",
        backgroundColor: "rgba(249, 115, 22, 0.15)",
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.1,
      },
    ];
    if (params.enableDrag) {
      const m = theoreticalMetrics.value;
      const g = Math.max(0.01, params.gravity);
      const refPts = [];
      for (let i = 0; i <= 40; i++) {
        const t = (m.flightTime * i) / 40;
        refPts.push({
          x: m.v0x * t,
          y: Math.max(params.radius, launchOrigin.y + m.v0y * t - 0.5 * g * t * t),
        });
      }
      datasets.push({
        label: ui.value.chartVacuumRef,
        data: refPts,
        borderColor: "#0284c7",
        borderDash: [5, 4],
        borderWidth: 1.5,
        pointRadius: 0,
        tension: 0.1,
      });
    }
    return {
      type: "line" as const,
      datasets,
      xTitle: ui.value.chartRangeXAxis,
      yTitle: ui.value.chartHeightYAxis,
      parsing: false,
    };
  }

  if (mode === "position") {
    return {
      type: "line" as const,
      datasets: [
        {
          label: ui.value.chartRangeLabel,
          data: dataLogs.map((d) => ({ x: d.t, y: d.range })),
          borderColor: "#0ea5e9",
          borderWidth: 2,
          pointRadius: 0,
        },
        {
          label: ui.value.chartHeightLabel,
          data: dataLogs.map((d) => ({ x: d.t, y: d.y })),
          borderColor: "#f97316",
          borderWidth: 2,
          pointRadius: 0,
        },
      ],
      xTitle: ui.value.chartTimeAxis,
      yTitle: ui.value.chartPosAxis,
      parsing: false,
    };
  }

  if (mode === "velocity") {
    return {
      type: "line" as const,
      datasets: [
        {
          label: "vₓ (m/s)",
          data: dataLogs.map((d) => ({ x: d.t, y: d.vx })),
          borderColor: "#0ea5e9",
          borderWidth: 2,
          pointRadius: 0,
        },
        {
          label: "vᵧ (m/s)",
          data: dataLogs.map((d) => ({ x: d.t, y: d.vy })),
          borderColor: "#f43f5e",
          borderWidth: 2,
          pointRadius: 0,
        },
        {
          label: ui.value.chartSpeedLabel,
          data: dataLogs.map((d) => ({ x: d.t, y: d.speed })),
          borderColor: "#10b981",
          borderWidth: 2,
          pointRadius: 0,
        },
      ],
      xTitle: ui.value.chartTimeAxis,
      yTitle: ui.value.chartVelAxis,
      parsing: false,
    };
  }

  if (mode === "energy") {
    return {
      type: "line" as const,
      datasets: [
        {
          label: "KE (J)",
          data: dataLogs.map((d) => ({ x: d.t, y: d.ke })),
          borderColor: "#10b981",
          borderWidth: 2,
          pointRadius: 0,
        },
        {
          label: "PE (J)",
          data: dataLogs.map((d) => ({ x: d.t, y: d.pe })),
          borderColor: "#3b82f6",
          borderWidth: 2,
          pointRadius: 0,
        },
        {
          label: ui.value.chartTotalELabel,
          data: dataLogs.map((d) => ({ x: d.t, y: d.totalE })),
          borderColor: "#111827",
          borderDash: [4, 3],
          borderWidth: 2,
          pointRadius: 0,
        },
      ],
      xTitle: ui.value.chartTimeAxis,
      yTitle: ui.value.chartEnergyAxis,
      parsing: false,
    };
  }

  // acceleration
  return {
    type: "line" as const,
    datasets: [
      {
        label: "aₓ (m/s²)",
        data: dataLogs.map((d) => ({ x: d.t, y: d.ax })),
        borderColor: "#0ea5e9",
        borderWidth: 2,
        pointRadius: 0,
      },
      {
        label: "aᵧ (m/s²)",
        data: dataLogs.map((d) => ({ x: d.t, y: d.ay })),
        borderColor: "#ef4444",
        borderWidth: 2,
        pointRadius: 0,
      },
    ],
    xTitle: ui.value.chartTimeAxis,
    yTitle: ui.value.chartAccelAxis,
    parsing: false,
  };
};

const initChart = () => {
  if (!chartCanvas.value) return;
  const ctx = chartCanvas.value.getContext("2d");
  if (!ctx) return;

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  const cfg = getChartConfig();
  chartInstance = new Chart(ctx, {
    type: cfg.type,
    data: { datasets: cfg.datasets },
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
      },
      scales: {
        x: {
          type: "linear",
          title: { display: true, text: cfg.xTitle, font: { size: 10 } },
          ticks: { font: { size: 9 }, maxTicksLimit: 6 },
        },
        y: {
          title: { display: true, text: cfg.yTitle, font: { size: 10 } },
          ticks: { font: { size: 9 }, maxTicksLimit: 6 },
        },
      },
    },
  });
};

const updateChart = () => {
  if (!chartCanvas.value) return;
  if (!chartInstance) {
    initChart();
    return;
  }
  const cfg = getChartConfig();
  chartInstance.data.datasets = cfg.datasets;
  const xScale = chartInstance.options.scales?.x as { title?: { text: string } } | undefined;
  if (xScale?.title) {
    xScale.title.text = cfg.xTitle;
  }
  const yScale = chartInstance.options.scales?.y as { title?: { text: string } } | undefined;
  if (yScale?.title) {
    yScale.title.text = cfg.yTitle;
  }
  chartInstance.update("none");
};

// ==========================================
// CSV EXPORTS
// ==========================================

const triggerCSVDownload = (content: string, filename: string) => {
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
};

const exportLogsToCSV = () => {
  if (dataLogs.length === 0) return;
  const headers = [
    "time_s",
    "range_dx_m",
    "x_m",
    "y_m",
    "z_m",
    "vx_m_s",
    "vy_m_s",
    "vz_m_s",
    "speed_m_s",
    "ax_m_s2",
    "ay_m_s2",
    "az_m_s2",
    "drag_force_N",
    "ke_J",
    "pe_J",
    "total_energy_J",
  ];
  const rows = dataLogs.map((d) =>
    [
      d.t,
      d.range,
      d.x,
      d.y,
      d.z,
      d.vx,
      d.vy,
      d.vz,
      d.speed,
      d.ax,
      d.ay,
      d.az,
      d.dragForce,
      d.ke,
      d.pe,
      d.totalE,
    ].join(",")
  );
  triggerCSVDownload(
    [headers.join(","), ...rows].join("\n"),
    `projectile_simulation_${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}.csv`
  );
};

const exportChartCSV = () => {
  if (dataLogs.length === 0) return;
  const mode = selectedChartMode.value;
  let headers: string[] = [];
  let rows: string[] = [];

  if (mode === "trajectory") {
    headers = ["range_dx_m", "height_y_m"];
    rows = dataLogs.map((d) => `${d.range},${d.y}`);
  } else if (mode === "position") {
    headers = ["time_s", "range_dx_m", "height_y_m"];
    rows = dataLogs.map((d) => `${d.t},${d.range},${d.y}`);
  } else if (mode === "velocity") {
    headers = ["time_s", "vx_m_s", "vy_m_s", "speed_m_s"];
    rows = dataLogs.map((d) => `${d.t},${d.vx},${d.vy},${d.speed}`);
  } else if (mode === "energy") {
    headers = ["time_s", "ke_J", "pe_J", "total_energy_J"];
    rows = dataLogs.map((d) => `${d.t},${d.ke},${d.pe},${d.totalE}`);
  } else {
    headers = ["time_s", "ax_m_s2", "ay_m_s2"];
    rows = dataLogs.map((d) => `${d.t},${d.ax},${d.ay}`);
  }

  triggerCSVDownload(
    [headers.join(","), ...rows].join("\n"),
    `projectile_chart_${mode}_${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}.csv`
  );
};

// ==========================================
// SIMULATION CONTROLS & STEPPING
// ==========================================

const createFrameEntry = (
  t: number,
  pos: CANNON.Vec3,
  vel: CANNON.Vec3,
  ax: number,
  ay: number,
  az: number,
  dragForce: number
): DataPoint => {
  const speed = Math.sqrt(vel.x * vel.x + vel.y * vel.y + vel.z * vel.z);
  const ke = 0.5 * params.mass * speed * speed;
  const pe = params.mass * params.gravity * Math.max(0, pos.y);
  return {
    t: Number(t.toFixed(4)),
    range: Number((pos.x - launchOrigin.x).toFixed(4)),
    x: Number(pos.x.toFixed(4)),
    y: Number(pos.y.toFixed(4)),
    z: Number(pos.z.toFixed(4)),
    vx: Number(vel.x.toFixed(4)),
    vy: Number(vel.y.toFixed(4)),
    vz: Number(vel.z.toFixed(4)),
    speed: Number(speed.toFixed(4)),
    ax: Number(ax.toFixed(4)),
    ay: Number(ay.toFixed(4)),
    az: Number(az.toFixed(4)),
    dragForce: Number(dragForce.toFixed(4)),
    ke: Number(ke.toFixed(3)),
    pe: Number(pe.toFixed(3)),
    totalE: Number((ke + pe).toFixed(3)),
  };
};

const resetSimulation = () => {
  isSimulating.value = false;
  isPaused.value = false;
  isFinished.value = false;

  clearLogs();
  world.gravity.set(0, -params.gravity, 0);
  ballBody.mass = params.mass;
  ballBody.updateMassProperties();

  updateCannonAndLaunchOrigin();
  syncBallToMuzzle();
  updateTheoreticalPreview();

  trajectoryLine.geometry.dispose();
  trajectoryLine.geometry = new THREE.BufferGeometry();

  const ringMat = impactRingMesh.material as THREE.MeshBasicMaterial;
  ringMat.opacity = 0;

  const rad = (params.angle * Math.PI) / 180;
  const initEntry = createFrameEntry(
    0,
    ballBody.position,
    new CANNON.Vec3(0, 0, 0),
    0,
    -params.gravity,
    0,
    0
  );
  updateLiveData(initEntry);
  liveData.vx = (params.speed * Math.cos(rad)).toFixed(2);
  liveData.vy = (params.speed * Math.sin(rad)).toFixed(2);
  liveData.speed = params.speed.toFixed(2);
  updateVectors(new CANNON.Vec3(0, 0, 0), new CANNON.Vec3(0, -params.gravity, 0));
  updateChart();
};

const startRestartSimulation = () => {
  if (dataLogs.length > 0) {
    saveGhostTrail();
  }

  clearLogs();
  world.gravity.set(0, -params.gravity, 0);
  ballBody.mass = params.mass;
  ballBody.updateMassProperties();

  updateCannonAndLaunchOrigin();
  syncBallToMuzzle();
  updateTheoreticalPreview();

  const rad = (params.angle * Math.PI) / 180;
  const vx0 = params.speed * Math.cos(rad);
  const vy0 = params.speed * Math.sin(rad);
  ballBody.velocity.set(vx0, vy0, 0);

  // Initial log entry at t = 0
  const initSpeed = params.speed;
  const initDrag = params.enableDrag
    ? params.dragCoeff * initSpeed * initSpeed
    : 0;
  const initAx = params.enableDrag
    ? (-params.dragCoeff * initSpeed * vx0) / params.mass
    : 0;
  const initAy =
    -params.gravity +
    (params.enableDrag ? (-params.dragCoeff * initSpeed * vy0) / params.mass : 0);

  const first = createFrameEntry(
    0,
    ballBody.position,
    ballBody.velocity,
    initAx,
    initAy,
    0,
    initDrag
  );
  logFrame(first);
  updateLiveData(first);
  updateTrajectoryLine();
  updateVectors(ballBody.velocity, new CANNON.Vec3(initAx, initAy, 0));
  updateChart();

  const ringMat = impactRingMesh.material as THREE.MeshBasicMaterial;
  ringMat.opacity = 0;

  isFinished.value = false;
  isPaused.value = false;
  isSimulating.value = true;
  launchAimArrow.visible = false;

  triggerMuzzleFX();
};

const togglePause = () => {
  if (!isSimulating.value || isFinished.value) return;
  isPaused.value = !isPaused.value;
  if (isPaused.value) {
    updateChart();
  }
};

const resetCameraView = () => {
  if (!camera || !controls) return;
  const predRange = Math.max(20, theoreticalMetrics.value.range);
  const targetX = Math.min(110, launchOrigin.x + predRange * 0.45);
  const aspect = camera.aspect || 1;
  // Pull camera slightly further back on narrow/portrait canvases so the arc fits horizontally
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const baseZ = Math.max(32, Math.min(120, predRange * 1.15));
  const finalZ = Math.min(controls.maxDistance * 0.9, baseZ * aspectScale);

  controls.target.set(
    targetX,
    Math.max(4, theoreticalMetrics.value.maxHeight * 0.35),
    0
  );
  camera.position.set(
    targetX - 8,
    Math.max(12, theoreticalMetrics.value.maxHeight * 0.75 + 6),
    finalZ
  );
  controls.update();
};

const stepSimulation = () => {
  if (!isSimulating.value || isPaused.value || isFinished.value) return;

  const vPrev = ballBody.velocity.clone();
  const prevPos = ballBody.position.clone();
  let dragForceMag = 0;
  let ax = 0;
  let ay = -params.gravity;
  let az = 0;

  // Apply quadratic aerodynamic drag: F_d = -c_d * |v| * v
  if (params.enableDrag) {
    const speed = ballBody.velocity.length();
    if (speed > 0.001) {
      const fx = -params.dragCoeff * speed * ballBody.velocity.x;
      const fy = -params.dragCoeff * speed * ballBody.velocity.y;
      const fz = -params.dragCoeff * speed * ballBody.velocity.z;
      ballBody.force.set(fx, fy, fz);
      dragForceMag = Math.sqrt(fx * fx + fy * fy + fz * fz);
      ax = fx / params.mass;
      ay = -params.gravity + fy / params.mass;
      az = fz / params.mass;
    }
  } else {
    ballBody.force.set(0, 0, 0);
  }

  world.step(FIXED_TIME_STEP);
  simTime += FIXED_TIME_STEP;
  frameCounter += 1;

  // Check ground impact and linearly interpolate exact landing point
  const hitGround =
    ballBody.position.y <= params.radius &&
    (ballBody.velocity.y <= 0 || vPrev.y <= 0) &&
    simTime > FIXED_TIME_STEP;

  if (hitGround) {
    const dyPrev = prevPos.y - params.radius;
    const dyCurr = ballBody.position.y - params.radius;
    const frac =
      Math.abs(dyPrev - dyCurr) > 1e-6
        ? Math.min(1, Math.max(0, dyPrev / (dyPrev - dyCurr)))
        : 1;

    const exactX = prevPos.x + (ballBody.position.x - prevPos.x) * frac;
    const exactVx = vPrev.x + (ballBody.velocity.x - vPrev.x) * frac;
    const exactVy = vPrev.y + (ballBody.velocity.y - vPrev.y) * frac;
    const exactT = simTime - FIXED_TIME_STEP + FIXED_TIME_STEP * frac;

    ballBody.position.set(exactX, params.radius, 0);
    ballBody.velocity.set(exactVx, exactVy, 0);
    ballVisual.position.set(exactX, params.radius, 0);

    const finalEntry = createFrameEntry(
      exactT,
      ballBody.position,
      ballBody.velocity,
      ax,
      ay,
      az,
      dragForceMag
    );
    logFrame(finalEntry);
    updateLiveData(finalEntry);
    updateTrajectoryLine();
    updateVectors(ballBody.velocity, new CANNON.Vec3(ax, ay, az));
    updateChart();

    // Stop motion cleanly on landing
    ballBody.velocity.set(0, 0, 0);
    isFinished.value = true;
    isSimulating.value = false;

    const vacRange = theoreticalMetrics.value.range;
    const errPct =
      vacRange > 0.01 ? ((finalEntry.range - vacRange) / vacRange) * 100 : 0;

    impactSummary.value = {
      range: finalEntry.range,
      maxHeight: measuredMaxHeight.value,
      flightTime: finalEntry.t,
      vacuumRange: vacRange,
      rangeErrorPct: errPct,
    };

    // Place impact ring flash
    impactRingMesh.position.set(exactX, 0.05, 0);
    impactRingMesh.scale.setScalar(1);
    (impactRingMesh.material as THREE.MeshBasicMaterial).opacity = 0.9;
    return;
  }

  // Sync visual cannonball mesh
  ballVisual.position.set(
    ballBody.position.x,
    ballBody.position.y,
    ballBody.position.z
  );
  ballVisual.quaternion.set(
    ballBody.quaternion.x,
    ballBody.quaternion.y,
    ballBody.quaternion.z,
    ballBody.quaternion.w
  );

  // Subtle follow camera tracking
  if (followCamera.value) {
    const delta = new THREE.Vector3()
      .copy(ballVisual.position)
      .sub(lastBallPosForFollow);
    camera.position.add(delta);
    controls.target.add(delta);
  }
  lastBallPosForFollow.copy(ballVisual.position);

  const frameData = createFrameEntry(
    simTime,
    ballBody.position,
    ballBody.velocity,
    ax,
    ay,
    az,
    dragForceMag
  );
  logFrame(frameData);
  updateLiveData(frameData);
  updateVectors(ballBody.velocity, new CANNON.Vec3(ax, ay, az));

  if (frameCounter % 2 === 0) {
    updateTrajectoryLine();
  }
  if (frameCounter % CHART_UPDATE_INTERVAL === 0) {
    updateChart();
  }
};

// ==========================================
// RENDER LOOP & RESIZE
// ==========================================

const renderLoop = () => {
  animationFrameId = requestAnimationFrame(renderLoop);
  if (isSimulating.value && !isPaused.value) {
    stepSimulation();
  }
  updateFX(FIXED_TIME_STEP);
  if (controls) controls.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
};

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

// ==========================================
// WATCHERS
// ==========================================

watch(
  () => [
    params.speed,
    params.angle,
    params.gravity,
    params.elevation,
    params.mass,
    params.enableDrag,
    params.dragCoeff,
  ],
  () => {
    if (!import.meta.client || !scene || !world) return;
    if (!isSimulating.value) {
      world.gravity.set(0, -params.gravity, 0);
      ballBody.mass = params.mass;
      ballBody.updateMassProperties();
      updateCannonAndLaunchOrigin();
      updateTheoreticalPreview();
      if (!isFinished.value) {
        syncBallToMuzzle();
        const rad = (params.angle * Math.PI) / 180;
        liveData.y = launchOrigin.y.toFixed(2);
        liveData.vx = (params.speed * Math.cos(rad)).toFixed(2);
        liveData.vy = (params.speed * Math.sin(rad)).toFixed(2);
        liveData.speed = params.speed.toFixed(2);
        liveData.pe = (
          params.mass *
          params.gravity *
          launchOrigin.y
        ).toFixed(1);
        liveData.ke = (0.5 * params.mass * params.speed * params.speed).toFixed(
          1
        );
        liveData.totalE = (
          Number(liveData.ke) + Number(liveData.pe)
        ).toFixed(1);
      }
      if (selectedChartMode.value === "trajectory") {
        updateChart();
      }
    }
  }
);

watch(selectedChartMode, () => {
  updateChart();
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) {
      chartInstance.resize();
    }
    updateChart();
  }
});

watch(locale, () => {
  updateChart();
});

watch(showPreviewArc, () => {
  if (previewArcLine) previewArcLine.visible = showPreviewArc.value;
  if (landingRingObj) landingRingObj.visible = showPreviewArc.value;
});

watch(showVectors, () => {
  if (!isSimulating.value && !isFinished.value && launchAimArrow) {
    launchAimArrow.visible = showVectors.value;
  } else {
    updateVectors(ballBody.velocity, new CANNON.Vec3(0, -params.gravity, 0));
  }
});

// ==========================================
// LIFECYCLE
// ==========================================

onMounted(async () => {
  isClient.value = true;
  sidebarWidth.value = clampSidebarWidth(sidebarWidth.value);

  initThree();
  initPhysics();
  initChart();
  resetSimulation();

  window.addEventListener("resize", handleWindowResize);
  if (canvasContainer.value) {
    resizeObserver = new ResizeObserver(() => handleWindowResize());
    resizeObserver.observe(canvasContainer.value);
  }

  renderLoop();
  await loadPolyforkAssets();
  resetSimulation();
  resetCameraView();
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", handleWindowResize);
  stopResize();
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
  cancelAnimationFrame(animationFrameId);

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  clearGhostTrails();

  for (const p of smokeParticles) {
    scene?.remove(p.mesh);
    (p.mesh.material as THREE.Material).dispose();
  }
  smokeParticles.length = 0;
  smokeGeo.dispose();

  if (trajectoryLine) {
    trajectoryLine.geometry.dispose();
  }
  if (previewArcLine) {
    previewArcLine.geometry.dispose();
  }
  if (fallbackBallModel) {
    fallbackBallModel.dispose();
    fallbackBallModel = null;
  }

  for (const model of loadedModels) {
    model.dispose();
  }
  loadedModels.length = 0;

  for (const tex of disposableTextures) {
    tex.dispose();
  }
  for (const geo of disposableGeometries) {
    geo.dispose();
  }
  for (const mat of disposableMaterials) {
    mat.dispose();
  }

  if (controls) {
    controls.dispose();
  }
  if (renderer) {
    renderer.dispose();
  }
});
</script>

<style scoped>
canvas {
  width: 100% !important;
  height: 100% !important;
}
</style>
