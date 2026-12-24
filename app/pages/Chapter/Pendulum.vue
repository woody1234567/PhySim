<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- Left / Top Panel: 3D Simulation Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden bg-sky-100 shrink-0 lg:shrink"
    >
      <canvas ref="canvasRef" class="block h-full w-full outline-none touch-none"></canvas>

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
        <!-- Overlay HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/78 text-white backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs md:text-sm shadow-lg border border-white/10 space-y-0.5 min-w-0 sm:min-w-[215px] max-w-[60%] sm:max-w-none"
        >
          <div class="font-bold text-amber-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 truncate">
            <Icon name="lucide:timer" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div>
            {{ ui.statusLabel }}:
            <span :class="statusColorClass" class="font-semibold">{{
              simulationStatus
            }}</span>
          </div>
          <div>{{ ui.hudTime }}: {{ liveData.t }} s</div>
          <div>{{ ui.hudAngle }}: {{ liveData.angleDeg }}°</div>
          <div>{{ ui.hudTension }}: {{ liveData.tension }} N</div>
          <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
            <div class="text-sky-300">
              T<sub>SHM</sub>: {{ theoreticalPeriodSHM.toFixed(3) }} s
            </div>
            <div class="text-emerald-300">
              T<sub>exact</sub>: {{ theoreticalPeriodExact.toFixed(3) }} s
            </div>
            <div class="text-amber-200">
              T<sub>meas</sub>:
              {{ measuredPeriod !== null ? measuredPeriod.toFixed(3) + " s" : "—" }}
            </div>
          </div>
        </div>

        <!-- Top Right Actions -->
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
            :title="ui.helpTitle"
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
        <!-- Asset Fallback Banner -->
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
            {{ ui.legendVelocity }}
          </span>
          <span class="flex items-center gap-1 sm:gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-rose-500"></span>
            {{ ui.legendAccel }}
          </span>
          <span class="flex items-center gap-1 sm:gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-400"></span>
            {{ ui.legendTension }}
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
                  1. Equation of Motion &amp; Period
                </h4>
                <p>
                  A mass <MathLatex formula="m" /> suspended on a light,
                  inextensible cable of length <MathLatex formula="L" /> obeys the
                  nonlinear pendulum equation:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\ddot{\theta} + b\,\dot{\theta} + \frac{g}{L}\sin(\theta) = 0"
                    :inline="false"
                  />
                </div>
                <p>
                  For small angles (<MathLatex formula="\sin\theta \approx \theta" />),
                  the motion approximates Simple Harmonic Motion (SHM) with period:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="T_{\text{SHM}} = 2\pi \sqrt{\frac{L}{g}}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  At larger amplitudes, the true period is longer and is computed in
                  the HUD via the exact complete elliptic integral:
                  <MathLatex
                    formula="T_{\text{exact}} = 4\sqrt{\frac{L}{g}}\,K\!\left(\sin\frac{\theta_0}{2}\right)"
                  />.
                  Try comparing <MathLatex formula="\theta_0 = 15^\circ" /> vs.
                  <MathLatex formula="85^\circ" />!
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. Restoring Force &amp; Cable Tension
                </h4>
                <p>
                  Gravity decomposes into a tangential restoring force and a radial
                  component balanced by the cable tension
                  <MathLatex formula="T" />:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 space-y-2 overflow-x-auto">
                  <MathLatex
                    formula="F_{\text{restore}} = -m g \sin(\theta)"
                    :inline="false"
                  />
                  <MathLatex
                    formula="T = m g \cos(\theta) + m \frac{v^2}{L}"
                    :inline="false"
                  />
                </div>
                <p>
                  Tension always peaks at the lowest point
                  (<MathLatex formula="\theta = 0" />), where speed
                  <MathLatex formula="v" /> is maximum and the full weight aligns
                  with the cable.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. Mechanical Energy &amp; Damping
                </h4>
                <p>
                  Taking the equilibrium height
                  (<MathLatex formula="\theta = 0" />) as zero potential energy:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="E = K + U = \frac{1}{2}mv^2 + mgL(1 - \cos\theta)"
                    :inline="false"
                  />
                </div>
                <p>
                  With zero air damping, <MathLatex formula="E" /> remains constant
                  while <MathLatex formula="K" /> and <MathLatex formula="U" />
                  exchange smoothly. Increasing damping dissipates energy and causes
                  the <strong>Phase Space (ω vs θ)</strong> chart to spiral inward.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">4. Controls Guide</h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>Wire Length (<MathLatex formula="L" />):</strong>
                    Dynamically scales the observatory gantry height and sets the
                    oscillation period.
                  </li>
                  <li>
                    <strong>Bob Mass (<MathLatex formula="m" />):</strong> Scales
                    the cannonball size subtly, tension, and energies—without
                    changing the period of an ideal pendulum.
                  </li>
                  <li>
                    <strong>Initial Angle (<MathLatex formula="\theta_0" />):</strong>
                    Sets the release angle on the 3D brass protractor.
                  </li>
                  <li>
                    <strong>Gravity (<MathLatex formula="g" />):</strong> Use
                    Earth, Mars, or Moon presets to compare swing cadence.
                  </li>
                  <li>
                    <strong>Air Damping:</strong> Adds linear drag to observe
                    amplitude decay and energy loss.
                  </li>
                </ul>
              </section>

              <section class="pt-2 border-t border-base-300">
                <h4 class="font-bold text-sm text-secondary mb-1.5">
                  5. 3D Asset Credits (CC BY 4.0)
                </h4>
                <p class="text-xs opacity-80 mb-2">
                  Free low-poly <code>.glb</code> models from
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
                      href="https://polyfork.dev/asset/station-clock-post-eaaf63"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Station Clock Post</a
                    >
                    by Polyfork (880 tris)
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
            </template>
            <template v-else>
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. 運動方程式與週期
                </h4>
                <p>
                  質量為 <MathLatex formula="m" /> 的擺錘懸掛於長度為
                  <MathLatex formula="L" /> 的輕質不可伸長細繩上，其非線性單擺運動方程式為：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\ddot{\theta} + b\,\dot{\theta} + \frac{g}{L}\sin(\theta) = 0"
                    :inline="false"
                  />
                </div>
                <p>
                  在小角度近似（<MathLatex formula="\sin\theta \approx \theta" />）下，
                  運動可視為簡諧運動（SHM），其週期公式為：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="T_{\text{SHM}} = 2\pi \sqrt{\frac{L}{g}}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  在較大擺角下，實際週期會變長；上方 HUD 會以第一類完全橢圓積分計算精確週期：
                  <MathLatex
                    formula="T_{\text{exact}} = 4\sqrt{\frac{L}{g}}\,K\!\left(\sin\frac{\theta_0}{2}\right)"
                  />。
                  試著比較 <MathLatex formula="\theta_0 = 15^\circ" /> 與
                  <MathLatex formula="85^\circ" /> 的差異！
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. 回復力與繩張力
                </h4>
                <p>
                  重力可分解為切線方向的回復力，以及與繩張力
                  <MathLatex formula="T" /> 共同提供向心力的徑向分量：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 space-y-2 overflow-x-auto">
                  <MathLatex
                    formula="F_{\text{restore}} = -m g \sin(\theta)"
                    :inline="false"
                  />
                  <MathLatex
                    formula="T = m g \cos(\theta) + m \frac{v^2}{L}"
                    :inline="false"
                  />
                </div>
                <p>
                  繩張力永遠在最低點（<MathLatex formula="\theta = 0" />）達到最大值，
                  因為此時速率 <MathLatex formula="v" /> 最大，且重力完全沿著擺繩方向。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. 力學能與阻尼
                </h4>
                <p>
                  取平衡位置高度（<MathLatex formula="\theta = 0" />）作為零位能面：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="E = K + U = \frac{1}{2}mv^2 + mgL(1 - \cos\theta)"
                    :inline="false"
                  />
                </div>
                <p>
                  當空氣阻尼為零時，總力學能 <MathLatex formula="E" /> 保持守恆，
                  動能 <MathLatex formula="K" /> 與位能 <MathLatex formula="U" />
                  平順交換。增加阻尼會耗散能量，使
                  <strong>相空間圖（ω vs θ）</strong> 呈現向內收斂的螺旋。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">4. 操作指南</h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>擺長（<MathLatex formula="L" />）：</strong>
                    動態調整觀測台龍門架高度，並決定擺動週期。
                  </li>
                  <li>
                    <strong>擺錘質量（<MathLatex formula="m" />）：</strong>
                    微幅縮放砲彈大小並影響張力與能量，但不會改變理想單擺的週期。
                  </li>
                  <li>
                    <strong>初始擺角（<MathLatex formula="\theta_0" />）：</strong>
                    設定 3D 黃銅量角器上的釋放角度。
                  </li>
                  <li>
                    <strong>重力加速度（<MathLatex formula="g" />）：</strong>
                    可透過地球、火星、月球預設值比較擺動快慢。
                  </li>
                  <li>
                    <strong>空氣阻尼：</strong>
                    加入線性阻力以觀察振幅衰減與能量損耗。
                  </li>
                </ul>
              </section>

              <section class="pt-2 border-t border-base-300">
                <h4 class="font-bold text-sm text-secondary mb-1.5">
                  5. 3D 素材授權聲明（CC BY 4.0）
                </h4>
                <p class="text-xs opacity-80 mb-2">
                  免費低多邊形 <code>.glb</code> 模型來自
                  <a
                    href="https://polyfork.dev"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link link-primary"
                    >Polyfork</a
                  >
                  （CC BY 4.0）：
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
                      href="https://polyfork.dev/asset/station-clock-post-eaaf63"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Station Clock Post</a
                    >
                    by Polyfork (880 tris)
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

    <!-- Draggable Resizer Handle (Desktop only) -->
    <div
      class="hidden lg:flex w-2 h-full bg-base-300 hover:bg-primary cursor-col-resize items-center justify-center select-none transition-colors shadow-md shrink-0 z-20"
      :title="ui.dragResizeTitle"
      @mousedown="startResize"
    >
      <div class="h-8 w-1 bg-base-content/25 rounded"></div>
    </div>

    <!-- Right (Desktop) / Bottom (Mobile): Sidebar / Tabbed Controls -->
    <div
      class="flex flex-col w-full lg:h-full lg:w-[var(--sidebar-w)] lg:min-w-[260px] bg-base-100 lg:border-l border-t lg:border-t-0 border-base-300 shadow-2xl shrink-0 z-10"
      :style="{ '--sidebar-w': sidebarWidth + 'px' }"
    >
      <div
        class="px-4 py-2.5 lg:py-4 border-b border-base-300 font-bold text-base sm:text-lg bg-base-200 flex justify-between items-center gap-2"
      >
        <span class="flex items-center gap-2 truncate">
          <Icon name="lucide:sliders-horizontal" class="h-4 w-4 sm:h-5 sm:w-5 text-primary shrink-0" />
          {{ ui.sidebarTitle }}
        </span>
        <div class="flex items-center gap-1 shrink-0">
          <button
            class="btn btn-ghost btn-xs"
            :title="ui.resetCameraTitle"
            @click="resetCameraView"
          >
            <Icon name="lucide:camera" class="h-4 w-4" />
          </button>
          <button
            class="btn btn-ghost btn-xs"
            :title="ui.helpTitle"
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
          <div class="collapse-content pt-3 lg:pt-0">
            <div class="flex flex-col gap-3.5 pt-1">
              <!-- Wire Length -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">{{ ui.wireLength }}</span>
                  <span class="label-text-alt font-mono font-bold text-primary">
                    {{ params.length.toFixed(1) }} m
                  </span>
                </label>
                <input
                  v-model.number="params.length"
                  type="range"
                  min="1"
                  max="12"
                  step="0.2"
                  class="range range-sm lg:range-xs range-primary"
                  @input="onParamChange"
                />
              </div>

              <!-- Bob Mass -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">{{ ui.bobMass }}</span>
                  <span class="label-text-alt font-mono font-bold text-secondary">
                    {{ params.mass.toFixed(1) }} kg
                  </span>
                </label>
                <input
                  v-model.number="params.mass"
                  type="range"
                  min="0.5"
                  max="20"
                  step="0.5"
                  class="range range-sm lg:range-xs range-secondary"
                  @input="onParamChange"
                />
              </div>

              <!-- Initial Angle -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">{{ ui.initialAngle }}</span>
                  <span class="label-text-alt font-mono font-bold text-accent">
                    {{ params.angle.toFixed(0) }}°
                  </span>
                </label>
                <input
                  v-model.number="params.angle"
                  type="range"
                  min="-90"
                  max="90"
                  step="1"
                  class="range range-sm lg:range-xs range-accent"
                  @input="onParamChange"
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
                  @input="onParamChange"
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

              <!-- Air Damping -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">{{ ui.airDamping }}</span>
                  <span class="label-text-alt font-mono font-bold">
                    {{ params.damping.toFixed(3) }}
                  </span>
                </label>
                <input
                  v-model.number="params.damping"
                  type="range"
                  min="0"
                  max="0.25"
                  step="0.005"
                  class="range range-sm lg:range-xs"
                  @input="onDampingChange"
                />
              </div>

              <!-- Period Deviation Insight -->
              <div
                class="rounded-lg px-3 py-2 text-xs flex items-center gap-2 border"
                :class="
                  periodDeviationPct > 2
                    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
                    : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                "
              >
                <Icon
                  :name="
                    periodDeviationPct > 2
                      ? 'lucide:info'
                      : 'lucide:check-circle-2'
                  "
                  class="h-4 w-4 shrink-0"
                />
                <span>
                  {{ ui.shmErrorPrefix }} {{ Math.abs(params.angle).toFixed(0) }}°:
                  <strong>+{{ periodDeviationPct.toFixed(2) }}%</strong>
                </span>
              </div>

              <div class="divider my-0.5"></div>

              <!-- Action Buttons -->
              <div class="flex flex-col gap-2">
                <div class="grid grid-cols-2 gap-2">
                  <button
                    class="btn btn-sm btn-success font-bold"
                    :disabled="hasStarted && !isPaused"
                    @click="startOrResume"
                  >
                    <Icon name="lucide:play" class="h-4 w-4" />
                    {{ hasStarted ? (isPaused ? ui.resume : ui.running) : ui.start }}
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
          <div class="collapse-content pt-3 lg:pt-0">
            <div class="flex flex-col gap-2.5 pt-1">
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">{{ ui.plotVariable }}</span>
                </label>
                <select
                  v-model="chartVariable"
                  class="select select-bordered select-sm lg:select-xs w-full"
                >
                  <option value="angle">{{ ui.optAngle }}</option>
                  <option value="tension">{{ ui.optTension }}</option>
                  <option value="energy">{{ ui.optEnergy }}</option>
                  <option value="omega">{{ ui.optOmega }}</option>
                  <option value="speed">{{ ui.optSpeed }}</option>
                  <option value="phaseSpace">{{ ui.optPhaseSpace }}</option>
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
          <div class="collapse-content pt-3 lg:pt-0">
            <div class="overflow-x-auto pt-1">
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
                    <td class="font-sans font-semibold">{{ ui.rowAngle }}</td>
                    <td class="text-right text-sky-600 dark:text-sky-400 font-bold">
                      {{ liveData.angleDeg }}°
                    </td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowOmega }}</td>
                    <td class="text-right">{{ liveData.omega }} rad/s</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowAlpha }}</td>
                    <td class="text-right">{{ liveData.alpha }} rad/s²</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowSpeed }}</td>
                    <td class="text-right text-emerald-600 dark:text-emerald-400">
                      {{ liveData.speed }} m/s
                    </td>
                  </tr>
                  <tr class="bg-amber-500/10">
                    <td class="font-sans font-semibold text-amber-700 dark:text-amber-300">
                      {{ ui.rowTension }}
                    </td>
                    <td class="text-right font-bold text-amber-700 dark:text-amber-300">
                      {{ liveData.tension }} N
                    </td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowRestore }}</td>
                    <td class="text-right">{{ liveData.fRestore }} N</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowKe }}</td>
                    <td class="text-right">{{ liveData.ke }} J</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowPe }}</td>
                    <td class="text-right">{{ liveData.pe }} J</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowTotalE }}</td>
                    <td class="text-right font-bold">{{ liveData.eTotal }} J</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowHeight }}</td>
                    <td class="text-right">{{ liveData.height }} m</td>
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
import Chart from "chart.js/auto";
import {
  usePolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

// ==========================================
// TYPES
// ==========================================
type ChartVariable =
  | "angle"
  | "tension"
  | "energy"
  | "omega"
  | "speed"
  | "phaseSpace";

interface PendulumState {
  t: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  ax: number;
  ay: number;
  az: number;
  angleRad: number;
  angleDeg: number;
  omega: number;
  alpha: number;
  speed: number;
  height: number;
  tension: number;
  fRestore: number;
  ke: number;
  pe: number;
  eTotal: number;
}

const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");
const ui = computed(() =>
  isZh.value
    ? {
        loadingAssets: "正在載入低多邊形 3D 模型...",
        assetFallback: "部分 3D 模型載入失敗，已改用替代幾何模型。",
        hudTitle: "單擺實驗室",
        statusLabel: "狀態",
        statusReady: "準備中",
        statusPaused: "已暫停",
        statusRunning: "模擬中",
        hudTime: "時間",
        hudAngle: "擺角 θ",
        hudTension: "繩張力",
        toggleVectorsTitle: "切換向量箭頭",
        vectors: "向量",
        toggleTrailTitle: "切換軌跡",
        trail: "軌跡",
        helpTitle: "物理解說",
        legendVelocity: "v（速度）",
        legendAccel: "a（加速度）",
        legendTension: "T（繩張力）",
        modalTitle: "物理概念：單擺運動",
        gotIt: "了解！",
        close: "關閉",
        dragResizeTitle: "拖曳以調整側邊欄寬度",
        sidebarTitle: "單擺實驗室",
        resetCameraTitle: "重設相機視角",
        controlPanel: "控制面板",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        wireLength: "擺長 (L)",
        bobMass: "擺錘質量 (m)",
        initialAngle: "初始擺角 (θ₀)",
        gravity: "重力加速度 (g)",
        earth: "地球",
        mars: "火星",
        moon: "月球",
        airDamping: "空氣阻尼",
        shmErrorPrefix: "SHM 近似誤差（θ₀ =",
        start: "開始",
        resume: "繼續",
        running: "模擬中",
        restart: "重新開始",
        resumeSim: "繼續模擬",
        pauseSim: "暫停模擬",
        analysisCharts: "分析圖表",
        plotVariable: "繪圖變數",
        optAngle: "擺角 θ 對時間 (deg vs s)",
        optTension: "繩張力 T 對時間 (N vs s)",
        optEnergy: "力學能 K / U / E (J vs s)",
        optOmega: "角速度 ω 對時間 (rad/s vs s)",
        optSpeed: "速率 |v| 對時間 (m/s vs s)",
        optPhaseSpace: "相空間圖 (ω rad/s vs θ deg)",
        exportChartCsv: "匯出圖表資料 (CSV)",
        liveData: "即時數據",
        colQuantity: "物理量",
        colValue: "數值",
        rowTime: "時間 (t)",
        rowAngle: "擺角 (θ)",
        rowOmega: "角速度 (ω)",
        rowAlpha: "角加速度 (α)",
        rowSpeed: "速率 (|v|)",
        rowTension: "繩張力 (T)",
        rowRestore: "回復力",
        rowKe: "動能 (K)",
        rowPe: "位能 (U)",
        rowTotalE: "總能量 (E)",
        rowHeight: "高度 (h)",
        exportSimCsv: "匯出模擬數據 (CSV)",
        chartTimeAxis: "時間 t (s)",
        chartValueAxis: "數值",
        chartPhaseLabel: "相空間圖 (ω vs θ)",
        chartAngleAxis: "擺角 θ (deg)",
        chartOmegaAxis: "角速度 ω (rad/s)",
        chartKeLabel: "動能 K (J)",
        chartPeLabel: "位能 U (J)",
        chartTotalELabel: "總能量 E (J)",
        chartEnergyAxis: "能量 (J)",
        chartTensionLabel: "繩張力 T (N)",
        chartTensionAxis: "繩張力 T (N)",
        chartOmegaLabel: "角速度 ω (rad/s)",
        chartSpeedLabel: "速率 |v| (m/s)",
        chartSpeedAxis: "速率 (m/s)",
      }
    : {
        loadingAssets: "Loading low-poly 3D assets...",
        assetFallback: "Some 3D models failed to load; using fallback geometry.",
        hudTitle: "Simple Pendulum Lab",
        statusLabel: "Status",
        statusReady: "Ready",
        statusPaused: "Paused",
        statusRunning: "Running",
        hudTime: "Time",
        hudAngle: "Angle θ",
        hudTension: "Tension",
        toggleVectorsTitle: "Toggle Vector Arrows",
        vectors: "Vectors",
        toggleTrailTitle: "Toggle Trajectory Trail",
        trail: "Trail",
        helpTitle: "Physics Explanation",
        legendVelocity: "v (Velocity)",
        legendAccel: "a (Acceleration)",
        legendTension: "T (Tension)",
        modalTitle: "Physics Concepts: Simple Pendulum",
        gotIt: "Got it!",
        close: "close",
        dragResizeTitle: "Drag to resize sidebar",
        sidebarTitle: "Pendulum Lab",
        resetCameraTitle: "Reset Camera View",
        controlPanel: "Control Panel",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        wireLength: "Wire Length (L)",
        bobMass: "Bob Mass (m)",
        initialAngle: "Initial Angle (θ₀)",
        gravity: "Gravity (g)",
        earth: "Earth",
        mars: "Mars",
        moon: "Moon",
        airDamping: "Air Damping",
        shmErrorPrefix: "SHM error at",
        start: "Start",
        resume: "Resume",
        running: "Running",
        restart: "Restart",
        resumeSim: "Resume Simulation",
        pauseSim: "Pause Simulation",
        analysisCharts: "Analysis Charts",
        plotVariable: "Plot Variable",
        optAngle: "Angle θ vs Time (deg vs s)",
        optTension: "Cable Tension T vs Time (N vs s)",
        optEnergy: "Mechanical Energy K / U / E (J vs s)",
        optOmega: "Angular Velocity ω vs Time (rad/s vs s)",
        optSpeed: "Speed |v| vs Time (m/s vs s)",
        optPhaseSpace: "Phase Space (ω rad/s vs θ deg)",
        exportChartCsv: "Export Chart Data (CSV)",
        liveData: "Live Data",
        colQuantity: "Quantity",
        colValue: "Value",
        rowTime: "Time (t)",
        rowAngle: "Angle (θ)",
        rowOmega: "Angular Vel (ω)",
        rowAlpha: "Angular Accel (α)",
        rowSpeed: "Speed (|v|)",
        rowTension: "Cable Tension (T)",
        rowRestore: "Restoring Force",
        rowKe: "Kinetic Energy (K)",
        rowPe: "Potential Energy (U)",
        rowTotalE: "Total Energy (E)",
        rowHeight: "Height (h)",
        exportSimCsv: "Export Simulation Data (CSV)",
        chartTimeAxis: "Time t (s)",
        chartValueAxis: "Value",
        chartPhaseLabel: "Phase Portrait (ω vs θ)",
        chartAngleAxis: "Angle θ (deg)",
        chartOmegaAxis: "Angular Velocity ω (rad/s)",
        chartKeLabel: "Kinetic K (J)",
        chartPeLabel: "Potential U (J)",
        chartTotalELabel: "Total E (J)",
        chartEnergyAxis: "Energy (J)",
        chartTensionLabel: "Tension T (N)",
        chartTensionAxis: "Tension T (N)",
        chartOmegaLabel: "Angular Vel ω (rad/s)",
        chartSpeedLabel: "Speed |v| (m/s)",
        chartSpeedAxis: "Speed (m/s)",
      }
);

// ==========================================
// CONSTANTS
// ==========================================
const FIXED_TIME_STEP = 1 / 60;
const PHYSICS_SUBSTEPS = 4;
const MAX_TRACE_POINTS = 1800;
const MAX_LOG_ENTRIES = 12000;
const CHART_UPDATE_INTERVAL = 4; // ~15 Hz chart refresh
const MAX_CHART_POINTS = 400;
const PLINTH_HEIGHT = 0.72;
const FLOOR_TILE_SIZE = 2.4;

// ==========================================
// REACTIVE UI STATE
// ==========================================
const DESKTOP_BREAKPOINT = 1024;
type MobilePanelTab = "control" | "chart" | "data";
const sidebarWidth = ref(350);
const activeMobileTab = ref<MobilePanelTab>("control");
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

const params = reactive({
  length: 6.0,
  mass: 2.0,
  angle: 45,
  gravity: 9.81,
  damping: 0.0,
});

const liveData = reactive({
  t: "0.00",
  angleDeg: "45.0",
  omega: "0.00",
  alpha: "0.00",
  speed: "0.00",
  tension: "0.00",
  fRestore: "0.00",
  ke: "0.00",
  pe: "0.00",
  eTotal: "0.00",
  height: "0.00",
});

const logs = ref<PendulumState[]>([]);
const chartVariable = ref<ChartVariable>("angle");
const measuredPeriod = ref<number | null>(null);

// Exact AGM complete elliptic integral period calculator
function computeExactPeriod(length: number, g: number, angleDeg: number): number {
  const t0 = 2 * Math.PI * Math.sqrt(length / g);
  const k = Math.abs(Math.sin((angleDeg * Math.PI) / 360));
  if (k < 1e-6) return t0;
  let a = 1;
  let b = Math.sqrt(Math.max(0, 1 - k * k));
  for (let i = 0; i < 10; i++) {
    const nextA = (a + b) * 0.5;
    b = Math.sqrt(a * b);
    a = nextA;
    if (Math.abs(a - b) < 1e-12) break;
  }
  return t0 / a;
}

const theoreticalPeriodSHM = computed(
  () => 2 * Math.PI * Math.sqrt(params.length / params.gravity)
);
const theoreticalPeriodExact = computed(() =>
  computeExactPeriod(params.length, params.gravity, params.angle)
);
const periodDeviationPct = computed(
  () =>
    ((theoreticalPeriodExact.value - theoreticalPeriodSHM.value) /
      theoreticalPeriodSHM.value) *
    100
);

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

// ==========================================
// NON-REACTIVE ENGINE STATE
// ==========================================
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let animationId = 0;
let chartInstance: Chart | null = null;
let frameCounter = 0;
let totalTime = 0;

// Period measurement tracker (positive-going zero crossings of angle)
let prevAngleRad = 0;
let lastCrossingTime: number | null = null;

// Physics
let world: CANNON.World;
let pivotBody: CANNON.Body;
let bobBody: CANNON.Body;
let wireConstraint: CANNON.DistanceConstraint;
let currentPivotY = 8.4;
let currentBobRadius = 0.47;

// Loaded Polyfork Models for cleanup
const loadedModels: NormalizedPolyforkModel[] = [];

// Shared gantry materials (created once in initThree, disposed on unmount)
let gantrySteelMat: THREE.MeshStandardMaterial;
let gantryBrassMat: THREE.MeshStandardMaterial;
let lastState: PendulumState | null = null;

// Scene Dynamic Groups & Meshes
const gantryGroup = new THREE.Group();
const dynamicPropsGroup = new THREE.Group();
const bobRoot = new THREE.Group();
let bobModelInstance: NormalizedPolyforkModel | null = null;
let bobEyeletMesh: THREE.Mesh;
let wireCylinder: THREE.Mesh;
let pivotAxleGroup: THREE.Group;
let protractorGroup: THREE.Group;
let angleWedgeMesh: THREE.Mesh;
let equilibriumLine: THREE.Line;
let ghostGroup: THREE.Group;
let floorMarkerMesh: THREE.Mesh;

// Trace Trail
let traceGeometry: THREE.BufferGeometry;
let traceLine: THREE.Line;
const tracePositions: number[] = [];

// Vector Arrows
let velocityArrow: THREE.ArrowHelper;
let accelArrow: THREE.ArrowHelper;
let tensionArrow: THREE.ArrowHelper;

// Cached reusable models for dynamic gantry plinths
let cachedPlinthModel: NormalizedPolyforkModel | null = null;
let cachedLampModel: NormalizedPolyforkModel | null = null;
let cachedRailingModel: NormalizedPolyforkModel | null = null;
let cachedClockModel: NormalizedPolyforkModel | null = null;
let cachedBoardModel: NormalizedPolyforkModel | null = null;
let cachedBenchModel: NormalizedPolyforkModel | null = null;
let cachedTileModel: NormalizedPolyforkModel | null = null;
let cachedPineModel: NormalizedPolyforkModel | null = null;

// Helper geometry & materials created procedurally (for easy tracking/disposal)
const proceduralDisposables: { dispose: () => void }[] = [];

function trackDisposable<T extends { dispose: () => void }>(item: T): T {
  proceduralDisposables.push(item);
  return item;
}

// ==========================================
// DIMENSION HELPERS
// ==========================================
function computePivotY(length: number): number {
  return Math.max(8.5, length + 2.4);
}

function computeGantryHalfSpan(length: number): number {
  return Math.max(6.2, length + 1.8);
}

function computeBobRadius(mass: number): number {
  return 0.36 + 0.085 * Math.cbrt(mass);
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
  rebuildGantryAndRig();
  resetSimulation();
  resetCameraView();
  initChart();

  startRenderLoop();
  window.addEventListener("resize", handleWindowResize);
});

onBeforeUnmount(() => {
  if (animationId) cancelAnimationFrame(animationId);
  window.removeEventListener("resize", handleWindowResize);
  document.removeEventListener("mousemove", onResize);
  document.removeEventListener("mouseup", stopResize);

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  for (const model of loadedModels) {
    model.dispose();
  }
  loadedModels.length = 0;

  for (const d of proceduralDisposables) {
    d.dispose();
  }
  proceduralDisposables.length = 0;

  if (controls) controls.dispose();
  if (renderer) renderer.dispose();
});

watch(chartVariable, () => {
  updateChart();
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

// ==========================================
// INITIALIZATION: THREE.JS
// ==========================================
function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  // Luminous museum atrium sky palette
  scene.background = new THREE.Color(0xdce6f2);
  scene.fog = new THREE.FogExp2(0xdce6f2, 0.011);

  const w = canvasContainer.value.clientWidth || 800;
  const h = canvasContainer.value.clientHeight || 600;
  camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 250);
  camera.position.set(0, 6.2, 18.5);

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
  renderer.toneMappingExposure = 1.05;

  // Lighting: sky hemisphere + warm shadow-casting key + cool rim fill
  const hemiLight = new THREE.HemisphereLight(0xf8fbff, 0x8b95a5, 0.95);
  hemiLight.position.set(0, 40, 0);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.8);
  keyLight.position.set(16, 26, 18);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 75;
  const d = 22;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xb8d4ff, 0.55);
  fillLight.position.set(-14, 10, -12);
  scene.add(fillLight);

  // Outer courtyard ground plane
  const groundGeo = trackDisposable(new THREE.CircleGeometry(95, 64));
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0xbac7b8,
      roughness: 0.95,
      metalness: 0.0,
    })
  );
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.position.y = -0.03;
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // Stone plaza terrace beneath the pendulum observatory
  const plazaGeo = trackDisposable(new THREE.BoxGeometry(34, 0.14, 24));
  const plazaMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0xd8d5ce,
      roughness: 0.85,
      metalness: 0.05,
    })
  );
  const plazaMesh = new THREE.Mesh(plazaGeo, plazaMat);
  plazaMesh.position.set(0, -0.07, -2);
  plazaMesh.receiveShadow = true;
  scene.add(plazaMesh);

  // Shared metallic materials reused by gantry rebuilds
  gantrySteelMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.72,
      roughness: 0.34,
    })
  );
  gantryBrassMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0xc9963b,
      metalness: 0.8,
      roughness: 0.28,
    })
  );

  // Containers
  scene.add(gantryGroup);
  scene.add(dynamicPropsGroup);
  scene.add(bobRoot);

  // Brass attachment collar/eyelet on top of cannonball bob
  const eyeletMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0xd4a44a,
      metalness: 0.85,
      roughness: 0.25,
    })
  );
  const eyeletGeo = trackDisposable(new THREE.TorusGeometry(0.11, 0.03, 12, 24));
  bobEyeletMesh = new THREE.Mesh(eyeletGeo, eyeletMat);
  bobEyeletMesh.castShadow = true;
  bobRoot.add(bobEyeletMesh);

  // Metallic wire cylinder (far crisper than 1px WebGL LineBasicMaterial)
  const wireGeo = trackDisposable(
    new THREE.CylinderGeometry(0.035, 0.035, 1, 10)
  );
  const wireMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.85,
      roughness: 0.28,
    })
  );
  wireCylinder = new THREE.Mesh(wireGeo, wireMat);
  wireCylinder.castShadow = true;
  scene.add(wireCylinder);

  // Brass pivot axle yoke
  pivotAxleGroup = new THREE.Group();
  const hubGeo = trackDisposable(new THREE.CylinderGeometry(0.24, 0.24, 0.72, 20));
  hubGeo.rotateX(Math.PI / 2);
  const hubMesh = new THREE.Mesh(hubGeo, eyeletMat);
  hubMesh.castShadow = true;
  pivotAxleGroup.add(hubMesh);

  const collarGeo = trackDisposable(new THREE.SphereGeometry(0.18, 16, 16));
  const darkSteelMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.75,
      roughness: 0.35,
    })
  );
  const frontCap = new THREE.Mesh(collarGeo, darkSteelMat);
  frontCap.position.z = 0.36;
  pivotAxleGroup.add(frontCap);
  const backCap = frontCap.clone();
  backCap.position.z = -0.36;
  pivotAxleGroup.add(backCap);
  scene.add(pivotAxleGroup);

  // 3D Brass Protractor mounted at pivot
  protractorGroup = createProtractorArc(2.0);
  scene.add(protractorGroup);

  // Swept angle sector wedge
  const wedgeGeo = trackDisposable(new THREE.BufferGeometry());
  const wedgeMat = trackDisposable(
    new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.18,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  angleWedgeMesh = new THREE.Mesh(wedgeGeo, wedgeMat);
  scene.add(angleWedgeMesh);

  // Dashed vertical equilibrium reference line
  const eqGeo = trackDisposable(new THREE.BufferGeometry());
  const eqMat = trackDisposable(
    new THREE.LineDashedMaterial({
      color: 0x475569,
      dashSize: 0.28,
      gapSize: 0.2,
    })
  );
  equilibriumLine = new THREE.Line(eqGeo, eqMat);
  scene.add(equilibriumLine);

  // Ghost release indicator showing initial angle θ₀
  ghostGroup = new THREE.Group();
  const ghostBobGeo = trackDisposable(new THREE.SphereGeometry(0.35, 20, 20));
  const ghostBobMat = trackDisposable(
    new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      transparent: true,
      opacity: 0.22,
      wireframe: true,
    })
  );
  const ghostBob = new THREE.Mesh(ghostBobGeo, ghostBobMat);
  ghostBob.name = "ghostBob";
  ghostGroup.add(ghostBob);
  scene.add(ghostGroup);

  // Floor projection ruler under the swing plane
  floorMarkerMesh = createFloorAngleMarker();
  floorMarkerMesh.position.set(0, 0.085, 0);
  scene.add(floorMarkerMesh);

  // Trace trail
  traceGeometry = trackDisposable(new THREE.BufferGeometry());
  const traceMat = trackDisposable(
    new THREE.LineBasicMaterial({
      color: 0xe11d48,
      transparent: true,
      opacity: 0.85,
    })
  );
  traceLine = new THREE.Line(traceGeometry, traceMat);
  traceLine.frustumCulled = false;
  scene.add(traceLine);

  // Force & Kinematic Vector Arrows
  velocityArrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(),
    1,
    0x10b981,
    0.45,
    0.24
  );
  accelArrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(),
    1,
    0xe11d48,
    0.45,
    0.24
  );
  tensionArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(),
    1,
    0xf59e0b,
    0.45,
    0.24
  );
  scene.add(velocityArrow, accelArrow, tensionArrow);
}

function initOrbitControls() {
  if (!camera || !renderer) return;
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 4;
  controls.maxDistance = 58;
  controls.maxPolarAngle = Math.PI * 0.49;
}

function resetCameraView() {
  if (!camera || !controls) return;
  const baseDist = Math.max(16.5, params.length * 2.55);
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const finalZ = Math.min(controls.maxDistance * 0.9, baseDist * aspectScale);
  const centerY = currentPivotY * 0.46;
  camera.position.set(0, centerY + 1.8, finalZ);
  controls.target.set(0, centerY, 0);
  controls.update();
}

// ==========================================
// PROCEDURAL ARCHITECTURAL & MEASUREMENT AIDS
// ==========================================
function createProtractorArc(radius: number): THREE.Group {
  const group = new THREE.Group();
  const brassMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0xc9963b,
      metalness: 0.78,
      roughness: 0.3,
    })
  );

  // Semicircle rim from -90° to +90° (bottom arc below pivot)
  const arcGeo = trackDisposable(
    new THREE.TorusGeometry(radius, 0.032, 10, 64, Math.PI)
  );
  arcGeo.rotateZ(Math.PI);
  const arcMesh = new THREE.Mesh(arcGeo, brassMat);
  arcMesh.position.z = -0.18;
  group.add(arcMesh);

  // Tick marks every 15°, thicker every 30°
  for (let deg = -90; deg <= 90; deg += 15) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 30 === 0;
    const tickLen = isMajor ? 0.3 : 0.16;
    const tickW = isMajor ? 0.04 : 0.022;
    const tickGeo = trackDisposable(
      new THREE.BoxGeometry(tickW, tickLen, 0.04)
    );
    const tick = new THREE.Mesh(tickGeo, brassMat);
    const rMid = radius - tickLen / 2;
    tick.position.set(
      Math.sin(rad) * rMid,
      -Math.cos(rad) * rMid,
      -0.18
    );
    tick.rotation.z = rad;
    group.add(tick);
  }

  // Soft translucent label sprite at 0°, ±45°, ±90°
  const labelAngles = [-90, -45, 0, 45, 90];
  for (const deg of labelAngles) {
    const rad = (deg * Math.PI) / 180;
    const sprite = makeTextSprite(`${deg}°`, "#1e293b", "#fef3c7");
    sprite.scale.set(0.95, 0.48, 1);
    const rLabel = radius + 0.42;
    sprite.position.set(
      Math.sin(rad) * rLabel,
      -Math.cos(rad) * rLabel,
      -0.16
    );
    group.add(sprite);
  }

  return group;
}

function makeTextSprite(
  text: string,
  textColor: string,
  bgColor: string
): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 80;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.roundRect(12, 12, 136, 56, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(180,130,40,0.55)";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = "bold 34px ui-monospace, SFMono-Regular, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 80, 42);

  const tex = trackDisposable(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = trackDisposable(
    new THREE.SpriteMaterial({ map: tex, transparent: true })
  );
  return new THREE.Sprite(mat);
}

function createFloorAngleMarker(): THREE.Mesh {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle brass measurement rail across X
  ctx.strokeStyle = "rgba(160, 118, 42, 0.7)";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(40, 96);
  ctx.lineTo(984, 96);
  ctx.stroke();

  // Center equilibrium diamond
  ctx.fillStyle = "#b45309";
  ctx.beginPath();
  ctx.moveTo(512, 54);
  ctx.lineTo(526, 96);
  ctx.lineTo(512, 138);
  ctx.lineTo(498, 96);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#334155";
  ctx.font = "bold 28px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText("x = 0", 512, 174);

  const tex = trackDisposable(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = trackDisposable(new THREE.PlaneGeometry(14, 2.6));
  geo.rotateX(-Math.PI / 2);
  const mat = trackDisposable(
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    })
  );
  return new THREE.Mesh(geo, mat);
}

function createBoardFormulaOverlay(): THREE.Mesh {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 240;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#1f3a34";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(255,255,255,0.2)";
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

  ctx.fillStyle = "#fef3c7";
  ctx.font = "bold 36px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("Simple Pendulum", 320, 62);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 46px ui-monospace, monospace";
  ctx.fillText("T = 2π √(L / g)", 320, 132);

  ctx.fillStyle = "#a7f3d0";
  ctx.font = "28px ui-monospace, monospace";
  ctx.fillText("T = mg cos θ + mv² / L", 320, 192);

  const tex = trackDisposable(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = trackDisposable(new THREE.PlaneGeometry(2.75, 0.92));
  const mat = trackDisposable(new THREE.MeshBasicMaterial({ map: tex }));
  return new THREE.Mesh(geo, mat);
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
    loadPolyforkModel("/models/polyfork/brass-and-glass-railing.glb", {
      targetLength: 2.6,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/globe-lamp.glb", {
      targetHeight: 4.1,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/display-plinth.glb", {
      targetHeight: PLINTH_HEIGHT,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/station-clock-post.glb", {
      targetHeight: 3.9,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/teaching-board.glb", {
      targetLength: 3.1,
      alignBottomToZero: false,
    }),
    loadPolyforkModel("/models/polyfork/marble-inlay-floor-tile.glb", {
      targetLength: FLOOR_TILE_SIZE,
      alignBottomToZero: true,
      castShadow: false,
      receiveShadow: true,
    }),
    loadPolyforkModel("/models/polyfork/granite-plaza-bench.glb", {
      targetLength: 2.6,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/pine-tree.glb", {
      targetHeight: 7.0,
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

  bobModelInstance = pick(0, () =>
    createFallbackModel(0.95, 0.95, 0.95, 0x334155, false)
  );
  cachedRailingModel = pick(1, () =>
    createFallbackModel(2.6, 1.3, 0.14, 0xc9963b, true)
  );
  cachedLampModel = pick(2, () =>
    createFallbackModel(0.7, 4.1, 0.7, 0x1e293b, true)
  );
  cachedPlinthModel = pick(3, () =>
    createFallbackModel(1.2, PLINTH_HEIGHT, 1.2, 0xd1d5db, true)
  );
  cachedClockModel = pick(4, () =>
    createFallbackModel(1.2, 3.9, 0.35, 0x1e293b, true)
  );
  cachedBoardModel = pick(5, () =>
    createFallbackModel(3.1, 1.2, 0.18, 0x1f3a34, false)
  );
  cachedTileModel = pick(6, () =>
    createFallbackModel(FLOOR_TILE_SIZE, 0.06, FLOOR_TILE_SIZE, 0xe5e7eb, true)
  );
  cachedBenchModel = pick(7, () =>
    createFallbackModel(2.6, 0.48, 0.65, 0x9ca3af, true)
  );
  cachedPineModel = pick(8, () =>
    createFallbackModel(2.4, 7.0, 2.4, 0x365314, true)
  );

  if (hadError) {
    assetLoadError.value = true;
  }

  // Attach cannonball bob mesh to bobRoot (centered at physics body origin)
  bobRoot.add(bobModelInstance.object);
}

// ==========================================
// STATIC OBSERVATORY GALLERY ENVIRONMENT
// ==========================================
function buildStaticEnvironment() {
  // Marble inlay gallery runner directly beneath the swing plane
  if (cachedTileModel) {
    const cols = 7;
    const rows = 3;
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

  // Rear brass-and-glass observation balustrade
  if (cachedRailingModel) {
    const railPositions = [-7.8, -5.2, -2.6, 0, 2.6, 5.2, 7.8];
    for (const x of railPositions) {
      const rail = cachedRailingModel.object.clone();
      rail.position.set(x, 0, -5.4);
      scene.add(rail);
    }
  }

  // Station clock post (rear-left terrace, echoes timekeeping theme)
  if (cachedClockModel) {
    const clock = cachedClockModel.object.clone();
    clock.position.set(-5.6, 0, -6.9);
    clock.rotation.y = 0.25;
    scene.add(clock);
  }

  // Teaching chalkboard on freestanding steel legs (rear-right terrace)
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

    boardGroup.position.set(5.8, 0, -6.9);
    boardGroup.rotation.y = -0.26;
    scene.add(boardGroup);
  }

  // Visitor granite benches facing the pendulum
  if (cachedBenchModel) {
    const benchLeft = cachedBenchModel.object.clone();
    benchLeft.position.set(-3.2, 0, -8.2);
    scene.add(benchLeft);

    const benchRight = cachedBenchModel.object.clone();
    benchRight.position.set(3.2, 0, -8.2);
    scene.add(benchRight);
  }

  // Distant courtyard pine trees framing the terrace backdrop
  if (cachedPineModel) {
    const treePlacements = [
      { x: -16, z: -14, s: 1.15, r: 0.4 },
      { x: -11, z: -16.5, s: 0.95, r: 1.6 },
      { x: -4.5, z: -18, s: 1.25, r: 2.3 },
      { x: 4.5, z: -17.5, s: 1.1, r: 0.8 },
      { x: 11.5, z: -16, s: 1.3, r: 2.9 },
      { x: 16.5, z: -13.5, s: 1.0, r: 1.1 },
    ];
    for (const tp of treePlacements) {
      const pine = cachedPineModel.object.clone();
      pine.position.set(tp.x, 0, tp.z);
      pine.scale.setScalar(tp.s);
      pine.rotation.y = tp.r;
      scene.add(pine);
    }
  }
}

// ==========================================
// DYNAMIC GANTRY RIG (scales cleanly with L)
// ==========================================
function clearGroup(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0]!;
    group.remove(child);
    // Dispose only procedural geometries attached inside dynamic groups
    if (child.userData.procedural) {
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) {
            if (m && obj.userData.ownMat) m.dispose();
          }
        }
      });
    }
  }
}

function rebuildGantryAndRig() {
  currentPivotY = computePivotY(params.length);
  currentBobRadius = computeBobRadius(params.mass);
  const halfSpan = computeGantryHalfSpan(params.length);

  clearGroup(gantryGroup);
  clearGroup(dynamicPropsGroup);

  // Two H-beam steel towers mounted on cloned Display Plinths at y = 0
  const colHeight = currentPivotY - PLINTH_HEIGHT + 0.35;
  for (const side of [-1, 1]) {
    const tx = side * halfSpan;

    if (cachedPlinthModel) {
      const plinth = cachedPlinthModel.object.clone();
      plinth.position.set(tx, 0, 0);
      gantryGroup.add(plinth);
    }

    const colGeo = new THREE.BoxGeometry(0.46, colHeight, 0.46);
    const col = new THREE.Mesh(colGeo, gantrySteelMat);
    col.position.set(tx, PLINTH_HEIGHT + colHeight / 2, 0);
    col.castShadow = true;
    col.receiveShadow = true;
    col.userData.procedural = true;
    gantryGroup.add(col);

    // Subtle brass capital ring near top of tower
    const capGeo = new THREE.BoxGeometry(0.58, 0.14, 0.58);
    const cap = new THREE.Mesh(capGeo, gantryBrassMat);
    cap.position.set(tx, currentPivotY - 0.35, 0);
    cap.userData.procedural = true;
    gantryGroup.add(cap);

    // Rear angled stabilizing strut resting on its own plinth for authentic engineering
    const strutZ = -1.7;
    if (cachedPlinthModel) {
      const backPlinth = cachedPlinthModel.object.clone();
      backPlinth.scale.set(0.65, 0.75, 0.65);
      backPlinth.position.set(tx, 0, strutZ);
      gantryGroup.add(backPlinth);
    }

    const strutStart = new THREE.Vector3(tx, PLINTH_HEIGHT * 0.75, strutZ);
    const strutEnd = new THREE.Vector3(tx, currentPivotY - 0.5, 0);
    const strutVec = strutEnd.clone().sub(strutStart);
    const strutGeo = new THREE.CylinderGeometry(0.11, 0.14, strutVec.length(), 10);
    const strut = new THREE.Mesh(strutGeo, gantrySteelMat);
    strut.position.copy(strutStart).addScaledVector(strutVec, 0.5);
    strut.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      strutVec.clone().normalize()
    );
    strut.castShadow = true;
    strut.userData.procedural = true;
    gantryGroup.add(strut);
  }

  // Overhead crossbeam spanning between towers at pivotY + 0.32
  const beamLen = halfSpan * 2 + 0.9;
  const beamGeo = new THREE.BoxGeometry(beamLen, 0.48, 0.58);
  const beam = new THREE.Mesh(beamGeo, gantrySteelMat);
  beam.position.set(0, currentPivotY + 0.32, 0);
  beam.castShadow = true;
  beam.receiveShadow = true;
  beam.userData.procedural = true;
  gantryGroup.add(beam);

  // Brass accent flange underneath center crossbeam
  const flangeGeo = new THREE.BoxGeometry(1.4, 0.16, 0.66);
  const flange = new THREE.Mesh(flangeGeo, gantryBrassMat);
  flange.position.set(0, currentPivotY + 0.04, 0);
  flange.userData.procedural = true;
  gantryGroup.add(flange);

  // Globe lamps flanking the towers outside the swing zone
  if (cachedLampModel) {
    const lampSpots = [
      { x: -halfSpan - 1.6, z: -5.0 },
      { x: halfSpan + 1.6, z: -5.0 },
      { x: -halfSpan - 1.9, z: 3.4 },
      { x: halfSpan + 1.9, z: 3.4 },
    ];
    for (const s of lampSpots) {
      const lamp = cachedLampModel.object.clone();
      lamp.position.set(s.x, 0, s.z);
      dynamicPropsGroup.add(lamp);
    }
  }

  // Position pivot axle & protractor
  pivotAxleGroup.position.set(0, currentPivotY, 0);
  protractorGroup.position.set(0, currentPivotY, 0);
  const proScale = Math.max(0.85, Math.min(1.5, params.length * 0.25));
  protractorGroup.scale.setScalar(proScale);

  // Scale cannonball bob visually to match physics radius
  if (bobModelInstance) {
    const diameter = currentBobRadius * 2;
    bobModelInstance.object.scale.setScalar(diameter);
  }
  bobEyeletMesh.position.set(0, currentBobRadius + 0.07, 0);

  // Vertical equilibrium dashed line from pivot down to near floor
  const eqPoints = [
    new THREE.Vector3(0, currentPivotY, -0.05),
    new THREE.Vector3(0, Math.max(0.18, currentPivotY - params.length - 0.6), -0.05),
  ];
  equilibriumLine.geometry.setFromPoints(eqPoints);
  equilibriumLine.computeLineDistances();

  // Ghost marker at initial release angle θ₀
  const theta0 = (params.angle * Math.PI) / 180;
  const gx = params.length * Math.sin(theta0);
  const gy = currentPivotY - params.length * Math.cos(theta0);
  ghostGroup.position.set(gx, gy, 0);
  const ghostBob = ghostGroup.getObjectByName("ghostBob");
  if (ghostBob) {
    ghostBob.scale.setScalar(currentBobRadius / 0.35);
  }
}

// ==========================================
// PHYSICS: CANNON-ES
// ==========================================
function initPhysics() {
  world = new CANNON.World();
  world.gravity.set(0, -params.gravity, 0);
  const solver = world.solver as CANNON.GSSolver;
  solver.iterations = 40;
  solver.tolerance = 1e-6;
}

function resetSimulation() {
  hasStarted.value = false;
  isRunning.value = false;
  isPaused.value = false;
  totalTime = 0;
  frameCounter = 0;
  lastCrossingTime = null;
  measuredPeriod.value = null;

  clearLogs();
  tracePositions.length = 0;
  traceGeometry.setFromPoints([]);

  if (!world) return;

  rebuildGantryAndRig();
  world.gravity.set(0, -params.gravity, 0);

  // Clear existing physics bodies & constraints cleanly
  while (world.bodies.length > 0) {
    world.removeBody(world.bodies[0]!);
  }
  while (world.constraints.length > 0) {
    world.removeConstraint(world.constraints[0]!);
  }

  // Static pivot anchor
  const pivotPos = new CANNON.Vec3(0, currentPivotY, 0);
  pivotBody = new CANNON.Body({ mass: 0 });
  pivotBody.position.copy(pivotPos);
  world.addBody(pivotBody);

  // Dynamic bob placed at exact initial angle θ₀
  const theta0 = (params.angle * Math.PI) / 180;
  prevAngleRad = theta0;
  const bx = params.length * Math.sin(theta0);
  const by = currentPivotY - params.length * Math.cos(theta0);

  bobBody = new CANNON.Body({
    mass: params.mass,
    position: new CANNON.Vec3(bx, by, 0),
    shape: new CANNON.Sphere(currentBobRadius),
    linearDamping: params.damping,
    angularDamping: 0.99,
    fixedRotation: true,
  });
  world.addBody(bobBody);

  // Rigid light cable constraint
  wireConstraint = new CANNON.DistanceConstraint(
    pivotBody,
    bobBody,
    params.length,
    1e9
  );
  world.addConstraint(wireConstraint);

  const initialState = computeState(
    new CANNON.Vec3(
      -params.gravity * Math.sin(theta0) * Math.cos(theta0),
      -params.gravity * Math.sin(theta0) * Math.sin(theta0),
      0
    )
  );
  updateVisuals(initialState);
  updateLiveDataUI(initialState);
  updateChart();
}

function computeState(accelVec: CANNON.Vec3): PendulumState {
  const dx = bobBody.position.x - pivotBody.position.x;
  const dy = bobBody.position.y - pivotBody.position.y;
  const angleRad = Math.atan2(dx, -dy);
  const angleDeg = (angleRad * 180) / Math.PI;

  const vx = bobBody.velocity.x;
  const vy = bobBody.velocity.y;
  const vz = bobBody.velocity.z;
  const speedSq = vx * vx + vy * vy + vz * vz;
  const speed = Math.sqrt(speedSq);

  // Tangential unit vector pointing in direction of increasing θ: (cos θ, sin θ)
  const tx = Math.cos(angleRad);
  const ty = Math.sin(angleRad);
  const vTan = vx * tx + vy * ty;
  const omega = vTan / params.length;

  const aTan = accelVec.x * tx + accelVec.y * ty;
  const alpha = aTan / params.length;

  // Height above lowest equilibrium point (y_min = pivotY - L)
  const height = Math.max(0, params.length * (1 - Math.cos(angleRad)));
  const ke = 0.5 * params.mass * speedSq;
  const pe = params.mass * params.gravity * height;
  const eTotal = ke + pe;

  // Radial cable tension: T = m g cos(θ) + m v² / L
  const tension = Math.max(
    0,
    params.mass *
      (params.gravity * Math.cos(angleRad) + speedSq / params.length)
  );
  const fRestore = -params.mass * params.gravity * Math.sin(angleRad);

  return {
    t: totalTime,
    x: dx,
    y: bobBody.position.y,
    z: bobBody.position.z,
    vx,
    vy,
    vz,
    ax: accelVec.x,
    ay: accelVec.y,
    az: accelVec.z,
    angleRad,
    angleDeg,
    omega,
    alpha,
    speed,
    height,
    tension,
    fRestore,
    ke,
    pe,
    eTotal,
  };
}

function stepSimulation() {
  if (!world || !bobBody || !pivotBody) return;

  const subDt = FIXED_TIME_STEP / PHYSICS_SUBSTEPS;
  const vPrev = new CANNON.Vec3();

  for (let i = 0; i < PHYSICS_SUBSTEPS; i++) {
    vPrev.copy(bobBody.velocity);
    world.step(subDt);
    // Guard against floating-point Z drift in planar simple pendulum
    bobBody.position.z = 0;
    bobBody.velocity.z = 0;
  }

  totalTime += FIXED_TIME_STEP;
  frameCounter++;

  // Instantaneous net acceleration from final substep
  const accelVec = bobBody.velocity.vsub(vPrev).scale(1 / subDt);
  const state = computeState(accelVec);

  // Detect positive-going zero crossings of θ to measure full oscillation period
  if (prevAngleRad < 0 && state.angleRad >= 0 && state.omega > 0) {
    const frac = -prevAngleRad / (state.angleRad - prevAngleRad || 1e-6);
    const crossingTime = totalTime - FIXED_TIME_STEP * (1 - frac);
    if (lastCrossingTime !== null) {
      const candidate = crossingTime - lastCrossingTime;
      if (candidate > 0.3) {
        measuredPeriod.value = candidate;
      }
    }
    lastCrossingTime = crossingTime;
  }
  prevAngleRad = state.angleRad;

  logFrame(state);
  updateVisuals(state);

  // Throttle UI table & live Chart.js updates (~15 Hz) to maintain smooth 60 FPS 3D
  if (frameCounter % CHART_UPDATE_INTERVAL === 0) {
    updateLiveDataUI(state);
    updateChart();
  }
}

// ==========================================
// VISUAL SYNCHRONIZATION
// ==========================================
function updateVisuals(state: PendulumState) {
  lastState = state;
  const bx = bobBody.position.x;
  const by = bobBody.position.y;
  const bz = bobBody.position.z;

  // Position & align cannonball bob with the cable angle
  bobRoot.position.set(bx, by, bz);
  bobRoot.rotation.set(0, 0, state.angleRad);

  // Metallic wire cylinder stretched strictly from pivot to bob center
  const pivotVec = new THREE.Vector3(0, currentPivotY, 0);
  const bobAttachVec = new THREE.Vector3(bx, by, bz);
  const diff = bobAttachVec.clone().sub(pivotVec);
  const dist = diff.length();
  wireCylinder.position.copy(pivotVec).addScaledVector(diff, 0.5);
  wireCylinder.scale.set(1, Math.max(0.01, dist), 1);
  wireCylinder.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    diff.normalize()
  );

  // Dynamic angle sector wedge between vertical equilibrium and wire
  updateAngleWedge(state.angleRad);

  // Trajectory trail
  traceLine.visible = showTrail.value;
  if (isRunning.value && !isPaused.value) {
    tracePositions.push(bx, by, bz);
    if (tracePositions.length > MAX_TRACE_POINTS * 3) {
      tracePositions.splice(0, 3);
    }
    traceGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(tracePositions, 3)
    );
    traceGeometry.computeBoundingSphere();
  }

  // Vector Arrows
  const bobPos = new THREE.Vector3(bx, by, bz);
  const visible = showVectors.value;

  // Velocity (emerald)
  if (visible && state.speed > 0.05) {
    velocityArrow.visible = true;
    velocityArrow.position.copy(bobPos);
    velocityArrow.setDirection(
      new THREE.Vector3(state.vx, state.vy, 0).normalize()
    );
    velocityArrow.setLength(Math.min(4.2, 0.35 + state.speed * 0.28), 0.4, 0.22);
  } else {
    velocityArrow.visible = false;
  }

  // Total Acceleration (rose)
  const aMag = Math.hypot(state.ax, state.ay);
  if (visible && aMag > 0.05) {
    accelArrow.visible = true;
    accelArrow.position.copy(bobPos);
    accelArrow.setDirection(
      new THREE.Vector3(state.ax, state.ay, 0).normalize()
    );
    accelArrow.setLength(Math.min(4.2, 0.35 + aMag * 0.16), 0.4, 0.22);
  } else {
    accelArrow.visible = false;
  }

  // Cable Tension (amber, pointing from bob toward pivot)
  if (visible && state.tension > 0.05) {
    tensionArrow.visible = true;
    tensionArrow.position.copy(bobPos);
    const toPivot = new THREE.Vector3(-bx, currentPivotY - by, 0).normalize();
    tensionArrow.setDirection(toPivot);
    const scaledTension = state.tension / Math.max(1, params.mass * params.gravity);
    tensionArrow.setLength(
      Math.min(4.5, 0.5 + scaledTension * 1.4),
      0.42,
      0.24
    );
  } else {
    tensionArrow.visible = false;
  }
}

function updateAngleWedge(angleRad: number) {
  const radius = Math.max(1.5, Math.min(2.6, params.length * 0.38));
  if (Math.abs(angleRad) < 0.01) {
    angleWedgeMesh.visible = false;
    return;
  }
  angleWedgeMesh.visible = true;

  const segments = 24;
  const verts: number[] = [];
  for (let i = 0; i < segments; i++) {
    const a0 = (angleRad * i) / segments;
    const a1 = (angleRad * (i + 1)) / segments;
    verts.push(0, currentPivotY, -0.14);
    verts.push(
      Math.sin(a0) * radius,
      currentPivotY - Math.cos(a0) * radius,
      -0.14
    );
    verts.push(
      Math.sin(a1) * radius,
      currentPivotY - Math.cos(a1) * radius,
      -0.14
    );
  }
  angleWedgeMesh.geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(verts, 3)
  );
  angleWedgeMesh.geometry.computeVertexNormals();
}

// ==========================================
// RENDER LOOP
// ==========================================
function startRenderLoop() {
  const tick = () => {
    animationId = requestAnimationFrame(tick);

    if (isRunning.value && !isPaused.value) {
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
function logFrame(state: PendulumState) {
  logs.value.push(state);
  if (logs.value.length > MAX_LOG_ENTRIES) {
    logs.value.shift();
  }
}

function clearLogs() {
  logs.value = [];
}

function updateLiveDataUI(state: PendulumState) {
  liveData.t = state.t.toFixed(2);
  liveData.angleDeg = state.angleDeg.toFixed(1);
  liveData.omega = state.omega.toFixed(2);
  liveData.alpha = state.alpha.toFixed(2);
  liveData.speed = state.speed.toFixed(2);
  liveData.tension = state.tension.toFixed(2);
  liveData.fRestore = state.fRestore.toFixed(2);
  liveData.ke = state.ke.toFixed(2);
  liveData.pe = state.pe.toFixed(2);
  liveData.eTotal = state.eTotal.toFixed(2);
  liveData.height = state.height.toFixed(2);
}

function exportLogsToCSV() {
  if (logs.value.length === 0) return;

  const header = [
    "t_s",
    "angle_deg",
    "angle_rad",
    "omega_rad_s",
    "alpha_rad_s2",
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
    "height_m",
    "tension_N",
    "restoring_force_N",
    "KE_J",
    "PE_J",
    "E_total_J",
  ];

  const rows = logs.value.map((r) =>
    [
      r.t.toFixed(4),
      r.angleDeg.toFixed(4),
      r.angleRad.toFixed(5),
      r.omega.toFixed(4),
      r.alpha.toFixed(4),
      r.x.toFixed(4),
      r.y.toFixed(4),
      r.z.toFixed(4),
      r.vx.toFixed(4),
      r.vy.toFixed(4),
      r.vz.toFixed(4),
      r.speed.toFixed(4),
      r.ax.toFixed(4),
      r.ay.toFixed(4),
      r.az.toFixed(4),
      r.height.toFixed(4),
      r.tension.toFixed(4),
      r.fRestore.toFixed(4),
      r.ke.toFixed(4),
      r.pe.toFixed(4),
      r.eTotal.toFixed(4),
    ].join(",")
  );

  downloadCSV([header.join(","), ...rows].join("\n"), "pendulum_simulation_data.csv");
}

function downloadCSV(content: string, fileName: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ==========================================
// REAL-TIME CHART.JS VISUALIZATION
// ==========================================
function sampleLogs(source: PendulumState[]): PendulumState[] {
  if (source.length <= MAX_CHART_POINTS) return source;
  const stride = Math.ceil(source.length / MAX_CHART_POINTS);
  return source.filter((_, idx) => idx % stride === 0 || idx === source.length - 1);
}

function initChart() {
  if (!chartCanvasRef.value) return;
  if (chartInstance) {
    chartInstance.destroy();
  }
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
          title: { display: true, text: ui.value.chartTimeAxis, font: { size: 10 } },
          ticks: { maxTicksLimit: 6, font: { size: 10 } },
        },
        y: {
          title: { display: true, text: ui.value.chartValueAxis, font: { size: 10 } },
          ticks: { maxTicksLimit: 6, font: { size: 10 } },
        },
      },
    },
  });
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;

  const sampled = sampleLogs(logs.value);
  const v = chartVariable.value;

  if (v === "phaseSpace") {
    chartInstance.data.labels = [];
    chartInstance.data.datasets = [
      {
        label: ui.value.chartPhaseLabel,
        data: sampled.map((d) => ({ x: d.angleDeg, y: d.omega })),
        borderColor: "#7c3aed",
        backgroundColor: "rgba(124, 58, 237, 0.15)",
        borderWidth: 2,
        pointRadius: 0,
        tension: 0,
        showLine: true,
      } as any,
    ];
    const xScale = chartInstance.options.scales?.x as any;
    if (xScale) {
      xScale.type = "linear";
      xScale.title = { display: true, text: ui.value.chartAngleAxis, font: { size: 10 } };
    }
    const yScale = chartInstance.options.scales?.y as any;
    if (yScale) {
      yScale.title = { display: true, text: ui.value.chartOmegaAxis, font: { size: 10 } };
    }
    chartInstance.update("none");
    return;
  }

  const xScale = chartInstance.options.scales?.x as any;
  if (xScale) {
    xScale.type = "category";
    xScale.title = { display: true, text: ui.value.chartTimeAxis, font: { size: 10 } };
  }

  chartInstance.data.labels = sampled.map((d) => d.t.toFixed(2));
  const yScale = chartInstance.options.scales?.y as any;

  if (v === "energy") {
    chartInstance.data.datasets = [
      {
        label: ui.value.chartKeLabel,
        data: sampled.map((d) => d.ke),
        borderColor: "#10b981",
        borderWidth: 1.8,
        pointRadius: 0,
        tension: 0.1,
      },
      {
        label: ui.value.chartPeLabel,
        data: sampled.map((d) => d.pe),
        borderColor: "#0ea5e9",
        borderWidth: 1.8,
        pointRadius: 0,
        tension: 0.1,
      },
      {
        label: ui.value.chartTotalELabel,
        data: sampled.map((d) => d.eTotal),
        borderColor: "#1e293b",
        borderDash: [4, 3],
        borderWidth: 1.8,
        pointRadius: 0,
        tension: 0.1,
      },
    ];
    if (yScale) {
      yScale.title = { display: true, text: ui.value.chartEnergyAxis, font: { size: 10 } };
    }
  } else if (v === "angle") {
    chartInstance.data.datasets = [
      {
        label: ui.value.chartAngleAxis,
        data: sampled.map((d) => d.angleDeg),
        borderColor: "#0284c7",
        backgroundColor: "rgba(2, 132, 199, 0.12)",
        fill: true,
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.15,
      },
    ];
    if (yScale) {
      yScale.title = { display: true, text: ui.value.chartAngleAxis, font: { size: 10 } };
    }
  } else if (v === "tension") {
    chartInstance.data.datasets = [
      {
        label: ui.value.chartTensionLabel,
        data: sampled.map((d) => d.tension),
        borderColor: "#d97706",
        backgroundColor: "rgba(217, 119, 6, 0.12)",
        fill: true,
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.15,
      },
    ];
    if (yScale) {
      yScale.title = { display: true, text: ui.value.chartTensionAxis, font: { size: 10 } };
    }
  } else if (v === "omega") {
    chartInstance.data.datasets = [
      {
        label: ui.value.chartOmegaLabel,
        data: sampled.map((d) => d.omega),
        borderColor: "#8b5cf6",
        backgroundColor: "rgba(139, 92, 246, 0.12)",
        fill: true,
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.15,
      },
    ];
    if (yScale) {
      yScale.title = { display: true, text: "ω (rad/s)", font: { size: 10 } };
    }
  } else if (v === "speed") {
    chartInstance.data.datasets = [
      {
        label: ui.value.chartSpeedLabel,
        data: sampled.map((d) => d.speed),
        borderColor: "#059669",
        backgroundColor: "rgba(5, 150, 105, 0.12)",
        fill: true,
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.15,
      },
    ];
    if (yScale) {
      yScale.title = { display: true, text: ui.value.chartSpeedAxis, font: { size: 10 } };
    }
  }

  chartInstance.update("none");
}

function exportChartCSV() {
  if (logs.value.length === 0) return;

  const v = chartVariable.value;
  if (v === "energy") {
    const header = "time_s,KE_J,PE_J,E_total_J";
    const rows = logs.value.map(
      (l) => `${l.t.toFixed(4)},${l.ke.toFixed(4)},${l.pe.toFixed(4)},${l.eTotal.toFixed(4)}`
    );
    downloadCSV([header, ...rows].join("\n"), "pendulum_energy_chart.csv");
    return;
  }

  if (v === "phaseSpace") {
    const header = "angle_deg,omega_rad_s,time_s";
    const rows = logs.value.map(
      (l) => `${l.angleDeg.toFixed(4)},${l.omega.toFixed(4)},${l.t.toFixed(4)}`
    );
    downloadCSV([header, ...rows].join("\n"), "pendulum_phase_space.csv");
    return;
  }

  const colMap: Record<Exclude<ChartVariable, "energy" | "phaseSpace">, { col: string; get: (l: PendulumState) => number }> = {
    angle: { col: "angle_deg", get: (l) => l.angleDeg },
    tension: { col: "tension_N", get: (l) => l.tension },
    omega: { col: "omega_rad_s", get: (l) => l.omega },
    speed: { col: "speed_m_s", get: (l) => l.speed },
  };
  const cfg = colMap[v];
  const header = `time_s,${cfg.col}`;
  const rows = logs.value.map(
    (l) => `${l.t.toFixed(4)},${cfg.get(l).toFixed(4)}`
  );
  downloadCSV([header, ...rows].join("\n"), `pendulum_${v}_chart.csv`);
}

// ==========================================
// UI CONTROLS & SIDEBAR RESIZER
// ==========================================
function startOrResume() {
  if (!hasStarted.value) {
    hasStarted.value = true;
    isRunning.value = true;
    isPaused.value = false;
    return;
  }
  if (isPaused.value) {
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

function onParamChange() {
  resetSimulation();
}

function onDampingChange() {
  if (bobBody) {
    bobBody.linearDamping = params.damping;
  }
}

function setGravity(g: number) {
  params.gravity = g;
  resetSimulation();
}

function toggleVectors() {
  showVectors.value = !showVectors.value;
  if (bobBody && lastState) {
    updateVisuals(lastState);
  }
}

function toggleTrail() {
  showTrail.value = !showTrail.value;
  if (traceLine) {
    traceLine.visible = showTrail.value;
  }
}

function startResize(e: MouseEvent) {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  e.preventDefault();
  document.addEventListener("mousemove", onResize);
  document.addEventListener("mouseup", stopResize);
  document.body.style.cursor = "col-resize";
}

function onResize(e: MouseEvent) {
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  const newSidebarW = window.innerWidth - e.clientX;
  const maxAllowed = Math.min(600, window.innerWidth - 320);
  sidebarWidth.value = Math.max(260, Math.min(newSidebarW, maxAllowed));
  handleWindowResize();
}

function stopResize() {
  document.removeEventListener("mousemove", onResize);
  document.removeEventListener("mouseup", stopResize);
  document.body.style.cursor = "";
}

function handleWindowResize() {
  if (window.innerWidth >= DESKTOP_BREAKPOINT) {
    const maxAllowed = Math.max(260, Math.min(600, window.innerWidth - 320));
    if (sidebarWidth.value > maxAllowed) {
      sidebarWidth.value = maxAllowed;
    }
  }
  if (!canvasContainer.value || !camera || !renderer) return;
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
  background: rgba(100, 116, 139, 0.45);
  border-radius: 10px;
}
canvas {
  display: block;
}
</style>
