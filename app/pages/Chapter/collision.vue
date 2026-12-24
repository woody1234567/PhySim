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
          class="rounded-xl bg-slate-900/78 text-white backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs md:text-sm shadow-lg border border-white/10 space-y-0.5 min-w-0 sm:min-w-[235px] max-w-[60%] sm:max-w-none"
        >
          <div class="font-bold text-sky-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 truncate">
            <Icon name="lucide:zap" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div>
            {{ ui.statusLabel }}
            <span :class="statusColorClass" class="font-semibold">{{
              simulationStatus
            }}</span>
          </div>
          <div>{{ ui.timeLabel }} {{ liveData.t }} s</div>
          <div>{{ ui.collisionsLabel }} {{ liveData.collisions }}</div>
          <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
            <div class="text-emerald-300">
              |P<sub>tot</sub>|: {{ liveData.pTotMag }} kg·m/s
            </div>
            <div class="text-amber-300">
              K<sub>tot</sub>: {{ liveData.kTot }} J ({{ liveData.kRetainedPct }}%)
            </div>
            <div class="text-rose-200">
              e = {{ params.restitution.toFixed(2) }} ·
              {{ restitutionLabel }}
            </div>
            <div v-if="liveData.lastImpulse > 0" class="text-sky-200">
              {{ ui.lastImpulseLabel }} {{ liveData.lastImpulse.toFixed(2) }} N·s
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
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showCoM
                ? 'btn-accent border-accent'
                : 'bg-base-100/80 border-base-300 hover:bg-base-200'
            "
            :title="ui.toggleComTitle"
            @click="toggleCoM"
          >
            <Icon name="lucide:crosshair" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.com }}</span>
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

        <!-- Impact Flash Callout (Brief Toast) -->
        <transition name="fade">
          <div
            v-if="impactBannerText"
            class="sm:mx-auto rounded-full bg-amber-500/90 text-slate-950 font-mono text-[10px] sm:text-xs font-bold px-3 py-1 sm:px-4 sm:py-1.5 shadow-lg flex items-center gap-1.5 max-w-full"
          >
            <Icon name="lucide:sparkles" class="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
            <span class="truncate">{{ impactBannerText }}</span>
          </div>
        </transition>

        <!-- Legend (Bottom Right) -->
        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-white backdrop-blur-sm px-2.5 py-1 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] font-mono shadow border border-white/10 flex flex-wrap gap-x-2.5 sm:gap-x-3 gap-y-0.5 sm:gap-y-1"
        >
          <span class="flex items-center gap-1 sm:gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-rose-500"></span>
            S1 (m₁)
          </span>
          <span class="flex items-center gap-1 sm:gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-sky-500"></span>
            S2 (m₂)
          </span>
          <span v-if="showCoM" class="flex items-center gap-1 sm:gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-emerald-400"></span>
            {{ ui.com }} (R<sub>cm</sub>)
          </span>
          <span v-if="showVectors" class="flex items-center gap-1 sm:gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-400"></span>
            {{ ui.legendImpulse }}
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
                  1. 線性動量守恆
                </h4>
                <p>
                  當雙球系統不受水平外力作用時（場地圍牆關閉），總動量向量在每次碰撞前後皆嚴格守恆：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\vec{P}_{\text{tot}} = m_1 \vec{v}_1 + m_2 \vec{v}_2 = m_1 \vec{v}_1' + m_2 \vec{v}_2'"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  等價地說，系統<strong>質心 (CoM)</strong> 以等速度
                  <MathLatex
                    formula="\vec{V}_{\text{cm}} = \frac{m_1 \vec{v}_1 + m_2 \vec{v}_2}{m_1 + m_2}"
                  /> 運動。觀察翠綠色質心光球如何在碰撞瞬間直線前進！
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. 恢復係數與能量損耗
                </h4>
                <p>
                  恢復係數 <MathLatex formula="e \in [0, 1]" />
                  衡量碰撞後法線方向分離速率與碰撞前接近速率的比值：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 space-y-2 overflow-x-auto">
                  <MathLatex
                    formula="e = -\frac{(\vec{v}_1' - \vec{v}_2') \cdot \hat{n}}{(\vec{v}_1 - \vec{v}_2) \cdot \hat{n}}"
                    :inline="false"
                  />
                  <MathLatex
                    formula="\Delta K = -\frac{1}{2}\,\frac{m_1 m_2}{m_1 + m_2}\,(1 - e^2)\,v_{n,\text{rel}}^2"
                    :inline="false"
                  />
                </div>
                <ul class="list-disc ml-6 text-xs space-y-1 opacity-90">
                  <li>
                    <strong>彈性碰撞 (<MathLatex formula="e = 1" />)：</strong>
                    總動能 <MathLatex formula="K" /> 守恆（<MathLatex formula="\Delta K = 0" />）。
                  </li>
                  <li>
                    <strong>部分非彈性碰撞 (<MathLatex formula="0 < e < 1" />)：</strong>
                    部分動能轉化為熱能或聲能。
                  </li>
                  <li>
                    <strong>完全非彈性碰撞 (<MathLatex formula="e = 0" />)：</strong>
                    碰撞後法線相對速度為零，在動量守恆下產生最大動能損耗。
                  </li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. 3D 衝量解析
                </h4>
                <p>
                  沿接觸單位法向量
                  <MathLatex formula="\hat{n} = (\vec{r}_1 - \vec{r}_2)/|\vec{r}_1 - \vec{r}_2|" />，碰撞衝量量值
                  <MathLatex formula="J" /> 會瞬時更新兩球速度：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 space-y-2 overflow-x-auto">
                  <MathLatex
                    formula="J = -\frac{(1 + e)\,(\vec{v}_1 - \vec{v}_2)\cdot\hat{n}}{\frac{1}{m_1} + \frac{1}{m_2}}"
                    :inline="false"
                  />
                  <MathLatex
                    formula="\vec{v}_1' = \vec{v}_1 + \frac{J}{m_1}\hat{n}, \qquad \vec{v}_2' = \vec{v}_2 - \frac{J}{m_2}\hat{n}"
                    :inline="false"
                  />
                </div>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">4. 操作說明</h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>情境預設：</strong>快速比較等質量交換、靜止靶球、重撞輕、二維斜向碰撞、完全非彈性與重力彈跳。
                  </li>
                  <li>
                    <strong>撞擊偏移 (<MathLatex formula="b" />)：</strong>
                    沿 Z 軸偏移球體 1 與球體 2，產生 2D/3D 斜向散射碰撞。
                  </li>
                  <li>
                    <strong>場地圍牆：</strong>關閉（預設）可驗證無外力下的精確動量守恆；開啟則讓兩球在玻璃欄杆內持續反彈。
                  </li>
                  <li>
                    <strong>重力開關：</strong>加入地球重力（<MathLatex formula="g = 9.81\text{ m/s}^2" />）與地面反彈，觀察拋物線碰撞與總力學能
                    <MathLatex formula="E = K + U" />。
                  </li>
                </ul>
              </section>
            </template>
            <template v-else>
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. Conservation of Linear Momentum
                </h4>
                <p>
                  When no external horizontal force acts on the two-sphere system
                  (Arena Walls OFF), the total momentum vector is strictly
                  conserved before and after every collision:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\vec{P}_{\text{tot}} = m_1 \vec{v}_1 + m_2 \vec{v}_2 = m_1 \vec{v}_1' + m_2 \vec{v}_2'"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  Equivalently, the <strong>Center of Mass (CoM)</strong> moves at
                  constant velocity
                  <MathLatex
                    formula="\vec{V}_{\text{cm}} = \frac{m_1 \vec{v}_1 + m_2 \vec{v}_2}{m_1 + m_2}"
                  />. Watch the emerald CoM orb glide straight through impact!
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. Coefficient of Restitution &amp; Energy Loss
                </h4>
                <p>
                  The coefficient of restitution <MathLatex formula="e \in [0, 1]" />
                  measures the ratio of normal separation speed to normal approach
                  speed:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 space-y-2 overflow-x-auto">
                  <MathLatex
                    formula="e = -\frac{(\vec{v}_1' - \vec{v}_2') \cdot \hat{n}}{(\vec{v}_1 - \vec{v}_2) \cdot \hat{n}}"
                    :inline="false"
                  />
                  <MathLatex
                    formula="\Delta K = -\frac{1}{2}\,\frac{m_1 m_2}{m_1 + m_2}\,(1 - e^2)\,v_{n,\text{rel}}^2"
                    :inline="false"
                  />
                </div>
                <ul class="list-disc ml-6 text-xs space-y-1 opacity-90">
                  <li>
                    <strong>Elastic (<MathLatex formula="e = 1" />):</strong>
                    Total kinetic energy <MathLatex formula="K" /> is conserved
                    (<MathLatex formula="\Delta K = 0" />).
                  </li>
                  <li>
                    <strong>Partially Inelastic (<MathLatex formula="0 < e < 1" />):</strong>
                    Some kinetic energy transforms into heat/sound.
                  </li>
                  <li>
                    <strong>Perfectly Inelastic (<MathLatex formula="e = 0" />):</strong>
                    Relative normal velocity vanishes after impact, giving the
                    maximum allowed kinetic energy loss while conserving momentum.
                  </li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. 3D Impulse Resolution
                </h4>
                <p>
                  Along the unit contact normal
                  <MathLatex formula="\hat{n} = (\vec{r}_1 - \vec{r}_2)/|\vec{r}_1 - \vec{r}_2|" />,
                  the collision impulse magnitude <MathLatex formula="J" /> updates
                  both velocities instantaneously:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 space-y-2 overflow-x-auto">
                  <MathLatex
                    formula="J = -\frac{(1 + e)\,(\vec{v}_1 - \vec{v}_2)\cdot\hat{n}}{\frac{1}{m_1} + \frac{1}{m_2}}"
                    :inline="false"
                  />
                  <MathLatex
                    formula="\vec{v}_1' = \vec{v}_1 + \frac{J}{m_1}\hat{n}, \qquad \vec{v}_2' = \vec{v}_2 - \frac{J}{m_2}\hat{n}"
                    :inline="false"
                  />
                </div>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">4. Controls Guide</h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>Presets:</strong> Quickly compare Equal Mass Swap,
                    Target at Rest, Heavy vs Light, Glancing 2D, Perfectly
                    Inelastic, and Bouncing Gravity.
                  </li>
                  <li>
                    <strong>Impact Offset (<MathLatex formula="b" />):</strong>
                    Shifts Sphere 1 and Sphere 2 along the Z-axis to create oblique
                    2D/3D scattering collisions.
                  </li>
                  <li>
                    <strong>Arena Walls:</strong> Turn OFF (default) to verify
                    exact momentum conservation with no external forces; turn ON
                    to keep spheres bouncing inside the glass balustrade.
                  </li>
                  <li>
                    <strong>Gravity Toggle:</strong> Adds Earth gravity
                    (<MathLatex formula="g = 9.81\text{ m/s}^2" />) and floor
                    bounces so you can observe parabolic collisions and total
                    mechanical energy <MathLatex formula="E = K + U" />.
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
                    href="https://polyfork.dev/asset/floor-target-ring-d55035"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Floor Target Ring</a
                  >
                  by Polyfork (864 tris)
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
                    href="https://polyfork.dev/asset/traffic-cone-33e81e"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Traffic Cone</a
                  >
                  by Polyfork (200 tris)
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
              <!-- Scenario Presets -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-xs font-semibold uppercase tracking-wide opacity-75">
                    {{ ui.scenarioPresets }}
                  </span>
                </label>
                <div class="grid grid-cols-2 gap-1.5">
                  <button
                    v-for="preset in presets"
                    :key="preset.id"
                    class="btn btn-xs h-auto min-h-7 lg:min-h-6 py-1.5 text-[11px] leading-tight"
                    :class="
                      activePresetId === preset.id
                        ? 'btn-primary'
                        : 'btn-outline'
                    "
                    @click="applyPreset(preset)"
                  >
                    {{ getPresetLabel(preset.id) }}
                  </button>
                </div>
              </div>

              <div class="divider my-0"></div>

              <!-- Coefficient of Restitution -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">
                    {{ ui.restitution }}
                  </span>
                  <span class="label-text-alt font-mono font-bold text-primary">
                    {{ params.restitution.toFixed(2) }}
                  </span>
                </label>
                <input
                  v-model.number="params.restitution"
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  class="range range-sm lg:range-xs range-primary"
                  @input="onParamChange"
                />
                <div class="flex justify-between text-[10px] opacity-60 font-mono mt-0.5">
                  <span>0.0 ({{ ui.inelasticShort }})</span>
                  <span>0.5</span>
                  <span>1.0 ({{ ui.elasticShort }})</span>
                </div>
              </div>

              <!-- Impact Offset b -->
              <div class="form-control w-full">
                <label class="label py-0.5">
                  <span class="label-text text-sm font-medium">
                    {{ ui.impactOffset }}
                  </span>
                  <span class="label-text-alt font-mono font-bold text-accent">
                    {{ params.impactOffset.toFixed(2) }} m
                  </span>
                </label>
                <input
                  v-model.number="params.impactOffset"
                  type="range"
                  min="-2.0"
                  max="2.0"
                  step="0.05"
                  class="range range-sm lg:range-xs range-accent"
                  @input="onParamChange"
                />
                <div class="flex justify-between text-[10px] opacity-60 font-mono mt-0.5">
                  <span>-2.0 m</span>
                  <span>{{ ui.headOnShort }}</span>
                  <span>+2.0 m</span>
                </div>
              </div>

              <!-- Toggles -->
              <div class="grid grid-cols-2 gap-2">
                <label
                  class="label cursor-pointer justify-between gap-2 bg-base-200/70 rounded-lg px-2.5 py-1.5 border border-base-300"
                >
                  <span class="label-text text-xs font-medium">{{ ui.gravity }}</span>
                  <input
                    v-model="params.useGravity"
                    type="checkbox"
                    class="toggle toggle-xs toggle-secondary"
                    @change="onParamChange"
                  />
                </label>
                <label
                  class="label cursor-pointer justify-between gap-2 bg-base-200/70 rounded-lg px-2.5 py-1.5 border border-base-300"
                >
                  <span class="label-text text-xs font-medium">{{ ui.arenaWalls }}</span>
                  <input
                    v-model="params.useWalls"
                    type="checkbox"
                    class="toggle toggle-xs toggle-info"
                    @change="onParamChange"
                  />
                </label>
              </div>

              <!-- Sphere 1 Parameters -->
              <div class="rounded-lg border border-rose-500/30 bg-rose-500/5 p-2.5 space-y-2">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                    <span class="inline-block w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                    {{ ui.sphere1 }}
                  </span>
                  <span class="font-mono text-xs font-bold text-rose-600 dark:text-rose-400">
                    {{ params.body1.mass.toFixed(1) }} kg
                  </span>
                </div>
                <input
                  v-model.number="params.body1.mass"
                  type="range"
                  min="0.5"
                  max="12"
                  step="0.5"
                  class="range range-sm lg:range-xs range-error"
                  @input="onParamChange"
                />
                <div class="grid grid-cols-3 gap-1.5">
                  <div class="form-control">
                    <label class="label py-0"><span class="label-text-alt font-mono text-[10px]">Vx (m/s)</span></label>
                    <input
                      v-model.number="params.body1.vx"
                      type="number"
                      step="0.5"
                      min="-12"
                      max="12"
                      class="input input-bordered input-xs font-mono px-1.5"
                      @change="onParamChange"
                    />
                  </div>
                  <div class="form-control">
                    <label class="label py-0"><span class="label-text-alt font-mono text-[10px]">Vy (m/s)</span></label>
                    <input
                      v-model.number="params.body1.vy"
                      type="number"
                      step="0.5"
                      min="-10"
                      max="12"
                      class="input input-bordered input-xs font-mono px-1.5"
                      @change="onParamChange"
                    />
                  </div>
                  <div class="form-control">
                    <label class="label py-0"><span class="label-text-alt font-mono text-[10px]">Vz (m/s)</span></label>
                    <input
                      v-model.number="params.body1.vz"
                      type="number"
                      step="0.5"
                      min="-10"
                      max="10"
                      class="input input-bordered input-xs font-mono px-1.5"
                      @change="onParamChange"
                    />
                  </div>
                </div>
              </div>

              <!-- Sphere 2 Parameters -->
              <div class="rounded-lg border border-sky-500/30 bg-sky-500/5 p-2.5 space-y-2">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold text-sky-600 dark:text-sky-400 flex items-center gap-1.5">
                    <span class="inline-block w-2.5 h-2.5 rounded-full bg-sky-500"></span>
                    {{ ui.sphere2 }}
                  </span>
                  <span class="font-mono text-xs font-bold text-sky-600 dark:text-sky-400">
                    {{ params.body2.mass.toFixed(1) }} kg
                  </span>
                </div>
                <input
                  v-model.number="params.body2.mass"
                  type="range"
                  min="0.5"
                  max="12"
                  step="0.5"
                  class="range range-sm lg:range-xs range-info"
                  @input="onParamChange"
                />
                <div class="grid grid-cols-3 gap-1.5">
                  <div class="form-control">
                    <label class="label py-0"><span class="label-text-alt font-mono text-[10px]">Vx (m/s)</span></label>
                    <input
                      v-model.number="params.body2.vx"
                      type="number"
                      step="0.5"
                      min="-12"
                      max="12"
                      class="input input-bordered input-xs font-mono px-1.5"
                      @change="onParamChange"
                    />
                  </div>
                  <div class="form-control">
                    <label class="label py-0"><span class="label-text-alt font-mono text-[10px]">Vy (m/s)</span></label>
                    <input
                      v-model.number="params.body2.vy"
                      type="number"
                      step="0.5"
                      min="-10"
                      max="12"
                      class="input input-bordered input-xs font-mono px-1.5"
                      @change="onParamChange"
                    />
                  </div>
                  <div class="form-control">
                    <label class="label py-0"><span class="label-text-alt font-mono text-[10px]">Vz (m/s)</span></label>
                    <input
                      v-model.number="params.body2.vz"
                      type="number"
                      step="0.5"
                      min="-10"
                      max="10"
                      class="input input-bordered input-xs font-mono px-1.5"
                      @change="onParamChange"
                    />
                  </div>
                </div>
              </div>

              <!-- Theoretical Preview Callout -->
              <div
                class="rounded-lg px-3 py-2 text-[11px] bg-base-200 border border-base-300 font-mono space-y-0.5"
              >
                <div class="text-emerald-600 dark:text-emerald-400 font-semibold">
                  V<sub>cm</sub> = ({{ vcmPreview.x.toFixed(2) }}, {{ vcmPreview.y.toFixed(2) }}, {{ vcmPreview.z.toFixed(2) }}) m/s
                </div>
                <div class="opacity-80">
                  {{ ui.initialK0 }} {{ initialKineticEnergy.toFixed(2) }} J
                  <span v-if="params.useWalls" class="text-amber-600 dark:text-amber-400">
                    · {{ ui.wallsOn }}
                  </span>
                </div>
              </div>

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
                        ? ui.runAgain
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
                  v-model="chartVariable"
                  class="select select-bordered select-sm lg:select-xs w-full"
                >
                  <option value="momentum">
                    {{ ui.chartOptMomentum }}
                  </option>
                  <option value="energy">
                    {{ ui.chartOptEnergy }}
                  </option>
                  <option value="velocityX">
                    {{ ui.chartOptVelX }}
                  </option>
                  <option value="speed">
                    {{ ui.chartOptSpeed }}
                  </option>
                  <option value="separation">
                    {{ ui.chartOptSep }}
                  </option>
                  <option value="energyRetained">
                    {{ ui.chartOptRetained }}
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
          <div class="collapse-content pt-3 lg:pt-0">
            <div class="overflow-x-auto pt-1 space-y-2">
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
                  <tr class="bg-emerald-500/10">
                    <td class="font-sans font-semibold text-emerald-700 dark:text-emerald-300">
                      {{ ui.rowTotalMom }}
                    </td>
                    <td class="text-right font-bold text-emerald-700 dark:text-emerald-300">
                      {{ liveData.pTotMag }} kg·m/s
                    </td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowMomX }}</td>
                    <td class="text-right">{{ liveData.pTotX }} kg·m/s</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowComSpeed }}</td>
                    <td class="text-right">{{ liveData.vcmMag }} m/s</td>
                  </tr>
                  <tr class="bg-amber-500/10">
                    <td class="font-sans font-semibold text-amber-700 dark:text-amber-300">
                      {{ ui.rowKE }}
                    </td>
                    <td class="text-right font-bold text-amber-700 dark:text-amber-300">
                      {{ liveData.kTot }} J
                    </td>
                  </tr>
                  <tr v-if="params.useGravity">
                    <td class="font-sans font-semibold">{{ ui.rowMechE }}</td>
                    <td class="text-right">{{ liveData.eMech }} J</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowKeRetained }}</td>
                    <td class="text-right">{{ liveData.kRetainedPct }} %</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowSep }}</td>
                    <td class="text-right">{{ liveData.distance }} m</td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowCollisionsWalls }}</td>
                    <td class="text-right">
                      {{ liveData.collisions }} / {{ liveData.wallHits }}
                    </td>
                  </tr>
                  <tr>
                    <td class="font-sans font-semibold">{{ ui.rowLastImpulse }}</td>
                    <td class="text-right">{{ liveData.lastImpulse.toFixed(2) }} N·s</td>
                  </tr>
                </tbody>
              </table>

              <table class="table table-xs w-full font-mono border border-base-300 rounded-lg overflow-hidden">
                <thead class="bg-base-200">
                  <tr>
                    <th class="font-sans">{{ ui.colBody }}</th>
                    <th class="text-right font-sans">|v| (m/s)</th>
                    <th class="text-right font-sans">|p| (kg·m/s)</th>
                    <th class="text-right font-sans">K (J)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr class="text-rose-600 dark:text-rose-400">
                    <td class="font-bold">S1</td>
                    <td class="text-right">{{ liveData.v1Mag }}</td>
                    <td class="text-right">{{ liveData.p1Mag }}</td>
                    <td class="text-right">{{ liveData.k1 }}</td>
                  </tr>
                  <tr class="text-sky-600 dark:text-sky-400">
                    <td class="font-bold">S2</td>
                    <td class="text-right">{{ liveData.v2Mag }}</td>
                    <td class="text-right">{{ liveData.p2Mag }}</td>
                    <td class="text-right">{{ liveData.k2 }}</td>
                  </tr>
                </tbody>
              </table>

              <button
                class="btn btn-sm lg:btn-xs btn-block btn-outline mt-2"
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
  onMounted,
  onBeforeUnmount,
  nextTick,
} from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as CANNON from "cannon-es";
import Chart from "chart.js/auto";
import {
  usePolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

definePageMeta({
  title: "3D Collision Lab",
  layout: "default",
});

// ==========================================
// TYPES & PRESETS
// ==========================================
type ChartVariable =
  | "momentum"
  | "energy"
  | "velocityX"
  | "speed"
  | "separation"
  | "energyRetained";

interface BodyParams {
  mass: number;
  vx: number;
  vy: number;
  vz: number;
}

interface CollisionPreset {
  id: string;
  label: string;
  restitution: number;
  impactOffset: number;
  useGravity: boolean;
  useWalls: boolean;
  body1: BodyParams;
  body2: BodyParams;
}

interface CollisionState {
  t: number;
  x1: number;
  y1: number;
  z1: number;
  v1x: number;
  v1y: number;
  v1z: number;
  v1Mag: number;
  x2: number;
  y2: number;
  z2: number;
  v2x: number;
  v2y: number;
  v2z: number;
  v2Mag: number;
  p1Mag: number;
  p2Mag: number;
  pTotX: number;
  pTotY: number;
  pTotZ: number;
  pTotMag: number;
  vcmX: number;
  vcmY: number;
  vcmZ: number;
  vcmMag: number;
  k1: number;
  k2: number;
  kTot: number;
  uPot: number;
  eMech: number;
  kRetainedPct: number;
  distance: number;
  collisions: number;
  wallHits: number;
  lastImpulse: number;
}

const presets: CollisionPreset[] = [
  {
    id: "equal-swap",
    label: "Equal Mass Swap",
    restitution: 1.0,
    impactOffset: 0,
    useGravity: false,
    useWalls: false,
    body1: { mass: 2, vx: 5, vy: 0, vz: 0 },
    body2: { mass: 2, vx: -5, vy: 0, vz: 0 },
  },
  {
    id: "target-rest",
    label: "Target at Rest",
    restitution: 1.0,
    impactOffset: 0,
    useGravity: false,
    useWalls: false,
    body1: { mass: 2, vx: 6, vy: 0, vz: 0 },
    body2: { mass: 2, vx: 0, vy: 0, vz: 0 },
  },
  {
    id: "heavy-light",
    label: "Heavy vs Light",
    restitution: 1.0,
    impactOffset: 0,
    useGravity: false,
    useWalls: false,
    body1: { mass: 8, vx: 5, vy: 0, vz: 0 },
    body2: { mass: 1, vx: -2, vy: 0, vz: 0 },
  },
  {
    id: "glancing-2d",
    label: "Glancing 2D",
    restitution: 1.0,
    impactOffset: 0.9,
    useGravity: false,
    useWalls: false,
    body1: { mass: 2, vx: 6, vy: 0, vz: 0 },
    body2: { mass: 2, vx: 0, vy: 0, vz: 0 },
  },
  {
    id: "inelastic",
    label: "Inelastic (e = 0)",
    restitution: 0.0,
    impactOffset: 0,
    useGravity: false,
    useWalls: false,
    body1: { mass: 3, vx: 6, vy: 0, vz: 0 },
    body2: { mass: 2, vx: -2, vy: 0, vz: 0 },
  },
  {
    id: "gravity-bounce",
    label: "Bouncing Gravity",
    restitution: 0.9,
    impactOffset: 0,
    useGravity: true,
    useWalls: true,
    body1: { mass: 2, vx: 5, vy: 5.5, vz: 0 },
    body2: { mass: 3, vx: -4, vy: 4.5, vz: 0 },
  },
];

// ==========================================
// CONSTANTS
// ==========================================
const FIXED_DT = 1 / 60;
const SUBSTEPS = 4;
const GRAVITY_G = 9.81;
const START_HALF_DIST = 5.0;
const ARENA_HALF_X = 9.5;
const ARENA_HALF_Z = 5.6;
const OPEN_LIMIT_X = 14.5;
const OPEN_LIMIT_Z = 10.5;
const MAX_OPEN_TIME = 12.0;
const MAX_TRAIL_POINTS = 260;
const MAX_LOG_ENTRIES = 1200;
const FLOOR_TILE_SIZE = 3.2;

// ==========================================
// UI & REACTIVE STATE
// ==========================================
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

const DESKTOP_BREAKPOINT = 1024;
type MobilePanelTab = "control" | "chart" | "data";
const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const isLoadingAssets = ref(true);
const assetLoadError = ref(false);
const showHelpModal = ref(false);

const showVectors = ref(true);
const showTrail = ref(true);
const showCoM = ref(true);

const hasStarted = ref(false);
const isPaused = ref(false);
const isFinished = ref(false);
const activePresetId = ref("equal-swap");
const chartVariable = ref<ChartVariable>("momentum");
const impactBannerText = ref("");

const params = reactive({
  restitution: 1.0,
  impactOffset: 0.0,
  useGravity: false,
  useWalls: false,
  body1: { mass: 2.0, vx: 5.0, vy: 0.0, vz: 0.0 },
  body2: { mass: 2.0, vx: -5.0, vy: 0.0, vz: 0.0 },
});

const liveData = reactive({
  t: "0.00",
  pTotMag: "0.00",
  pTotX: "0.00",
  vcmMag: "0.00",
  kTot: "0.00",
  eMech: "0.00",
  kRetainedPct: "100.0",
  distance: "10.00",
  v1Mag: "0.00",
  v2Mag: "0.00",
  p1Mag: "0.00",
  p2Mag: "0.00",
  k1: "0.00",
  k2: "0.00",
  collisions: 0,
  wallHits: 0,
  lastImpulse: 0,
});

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
        hudTitle: "3D 碰撞實驗室",
        statusLabel: "狀態：",
        timeLabel: "時間：",
        collisionsLabel: "碰撞次數：",
        lastImpulseLabel: "前次衝量 J：",
        toggleVectorsTitle: "切換速度向量",
        vectors: "向量",
        toggleTrailTitle: "切換軌跡線",
        trail: "軌跡",
        toggleComTitle: "切換質心標記",
        com: "質心",
        physicsExplanation: "物理解說",
        legendImpulse: "J (衝量)",
        modalTitle: "物理概念：3D 碰撞模擬",
        creditsTitle: "5. 3D 模型致謝（CC BY 4.0）",
        creditsIntroBefore: "以下免費低多邊形 .glb 模型來自",
        creditsIntroAfter: "（CC BY 4.0 授權）：",
        gotIt: "了解了！",
        close: "關閉",
        resizeTitle: "拖曳以調整側邊欄寬度",
        sidebarTitle: "碰撞實驗室",
        resetCamera: "重設相機視角",
        controlPanel: "控制面板",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        scenarioPresets: "情境預設",
        restitution: "恢復係數 (e)",
        inelasticShort: "非彈性",
        elasticShort: "彈性",
        impactOffset: "撞擊偏移 (b)",
        headOnShort: "正面 (0)",
        gravity: "重力",
        arenaWalls: "場地圍牆",
        sphere1: "球體 1 (m₁)",
        sphere2: "球體 2 (m₂)",
        initialK0: "初始動能 K₀ =",
        wallsOn: "圍牆開啟",
        runAgain: "再次執行",
        resume: "繼續",
        running: "執行中",
        start: "開始",
        restart: "重新開始",
        resumeSim: "繼續模擬",
        pauseSim: "暫停模擬",
        analysisCharts: "分析圖表",
        plotVariable: "繪圖變數",
        chartOptMomentum: "動量 Pₓ, P_z, |P| 對時間 (kg·m/s)",
        chartOptEnergy: "動能 K₁, K₂, K_tot (J vs s)",
        chartOptVelX: "X 速度 v₁ₓ, v₂ₓ, V_cmₓ (m/s vs s)",
        chartOptSpeed: "速率 |v₁|, |v₂| 對時間 (m/s vs s)",
        chartOptSep: "中心距離 d 對時間 (m vs s)",
        chartOptRetained: "動能保留率 K / K₀ (% vs s)",
        exportChartCsv: "匯出圖表數據 (CSV)",
        liveData: "即時數據",
        colQuantity: "物理量",
        colValue: "數值",
        colBody: "物體",
        rowTime: "時間 (t)",
        rowTotalMom: "總動量 |P|",
        rowMomX: "動量 Pₓ",
        rowComSpeed: "質心速率 |V_cm|",
        rowKE: "動能 K",
        rowMechE: "力學能 E (K+U)",
        rowKeRetained: "動能保留率 (K/K₀)",
        rowSep: "間距 (d)",
        rowCollisionsWalls: "球體碰撞 / 撞牆次數",
        rowLastImpulse: "前次衝量 (J)",
        exportSimCsv: "匯出模擬數據 (CSV)",
        statusReady: "準備就緒",
        statusCompleted: "已完成",
        statusPaused: "已暫停",
        statusRunning: "執行中",
        elasticLabel: "彈性",
        perfectlyInelasticLabel: "完全非彈性",
        inelasticLabel: "非彈性",
        impactWord: "碰撞",
        chartTimeAxis: "時間 (s)",
        chartMomAxis: "動量 (kg·m/s)",
        chartEnergyAxis: "能量 (J)",
        chartVelXAxis: "X 速度 (m/s)",
        chartSpeedAxis: "速率 (m/s)",
        chartDistAxis: "距離 d (m)",
        chartRetainedAxis: "動能保留率 (%)",
      }
    : {
        loadingAssets: "Loading low-poly 3D assets...",
        assetFallback: "Some 3D models failed to load; using fallback geometry.",
        hudTitle: "3D Collision Lab",
        statusLabel: "Status:",
        timeLabel: "Time:",
        collisionsLabel: "Collisions:",
        lastImpulseLabel: "Last J:",
        toggleVectorsTitle: "Toggle Velocity Vectors",
        vectors: "Vectors",
        toggleTrailTitle: "Toggle Trajectory Trails",
        trail: "Trail",
        toggleComTitle: "Toggle Center of Mass Marker",
        com: "CoM",
        physicsExplanation: "Physics Explanation",
        legendImpulse: "J (Impulse)",
        modalTitle: "Physics Concepts: 3D Collisions",
        creditsTitle: "5. 3D Asset Credits (CC BY 4.0)",
        creditsIntroBefore: "Free low-poly .glb models from",
        creditsIntroAfter: "under CC BY 4.0:",
        gotIt: "Got it!",
        close: "close",
        resizeTitle: "Drag to resize sidebar",
        sidebarTitle: "Collision Lab",
        resetCamera: "Reset Camera View",
        controlPanel: "Control Panel",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        scenarioPresets: "Scenario Presets",
        restitution: "Restitution (e)",
        inelasticShort: "Inelastic",
        elasticShort: "Elastic",
        impactOffset: "Impact Offset (b)",
        headOnShort: "Head-on (0)",
        gravity: "Gravity",
        arenaWalls: "Arena Walls",
        sphere1: "Sphere 1 (m₁)",
        sphere2: "Sphere 2 (m₂)",
        initialK0: "Initial K₀ =",
        wallsOn: "Walls ON",
        runAgain: "Run Again",
        resume: "Resume",
        running: "Running",
        start: "Start",
        restart: "Restart",
        resumeSim: "Resume Simulation",
        pauseSim: "Pause Simulation",
        analysisCharts: "Analysis Charts",
        plotVariable: "Plot Variable",
        chartOptMomentum: "Momentum Pₓ, P_z, |P| vs Time (kg·m/s)",
        chartOptEnergy: "Kinetic Energy K₁, K₂, K_tot (J vs s)",
        chartOptVelX: "X-Velocity v₁ₓ, v₂ₓ, V_cmₓ (m/s vs s)",
        chartOptSpeed: "Speed |v₁|, |v₂| vs Time (m/s vs s)",
        chartOptSep: "Center Distance d vs Time (m vs s)",
        chartOptRetained: "KE Retained K / K₀ (% vs s)",
        exportChartCsv: "Export Chart Data (CSV)",
        liveData: "Live Data",
        colQuantity: "Quantity",
        colValue: "Value",
        colBody: "Body",
        rowTime: "Time (t)",
        rowTotalMom: "Total Momentum |P|",
        rowMomX: "Momentum Pₓ",
        rowComSpeed: "CoM Speed |V_cm|",
        rowKE: "Kinetic Energy K",
        rowMechE: "Mech. Energy E (K+U)",
        rowKeRetained: "KE Retained (K/K₀)",
        rowSep: "Separation (d)",
        rowCollisionsWalls: "Collisions / Wall Hits",
        rowLastImpulse: "Last Impulse (J)",
        exportSimCsv: "Export Simulation Data (CSV)",
        statusReady: "READY",
        statusCompleted: "COMPLETED",
        statusPaused: "PAUSED",
        statusRunning: "RUNNING",
        elasticLabel: "Elastic",
        perfectlyInelasticLabel: "Perfectly Inelastic",
        inelasticLabel: "Inelastic",
        impactWord: "Impact",
        chartTimeAxis: "Time (s)",
        chartMomAxis: "Momentum (kg·m/s)",
        chartEnergyAxis: "Energy (J)",
        chartVelXAxis: "X-Velocity (m/s)",
        chartSpeedAxis: "Speed (m/s)",
        chartDistAxis: "Distance d (m)",
        chartRetainedAxis: "KE Retained (%)",
      }
);

const PRESET_LABELS_ZH: Record<string, string> = {
  "equal-swap": "等質量交換",
  "target-rest": "靜止靶球",
  "heavy-light": "重球撞輕球",
  "glancing-2d": "二維斜向碰撞",
  inelastic: "完全非彈性 (e = 0)",
  "gravity-bounce": "重力彈跳",
};

function getPresetLabel(id: string): string {
  if (isZh.value && PRESET_LABELS_ZH[id]) return PRESET_LABELS_ZH[id];
  return presets.find((p) => p.id === id)?.label ?? id;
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

const simulationStatus = computed(() => {
  if (!hasStarted.value) return ui.value.statusReady;
  if (isFinished.value) return ui.value.statusCompleted;
  if (isPaused.value) return ui.value.statusPaused;
  return ui.value.statusRunning;
});

const statusColorClass = computed(() => {
  if (!hasStarted.value) return "text-sky-300";
  if (isFinished.value) return "text-emerald-300";
  if (isPaused.value) return "text-amber-300";
  return "text-lime-300";
});

const restitutionLabel = computed(() => {
  if (params.restitution >= 0.99) return ui.value.elasticLabel;
  if (params.restitution <= 0.01) return ui.value.perfectlyInelasticLabel;
  return ui.value.inelasticLabel;
});

const vcmPreview = computed(() => {
  const m1 = Math.max(0.1, params.body1.mass);
  const m2 = Math.max(0.1, params.body2.mass);
  const total = m1 + m2;
  return {
    x: (m1 * params.body1.vx + m2 * params.body2.vx) / total,
    y: (m1 * params.body1.vy + m2 * params.body2.vy) / total,
    z: (m1 * params.body1.vz + m2 * params.body2.vz) / total,
  };
});

const initialKineticEnergy = computed(() => {
  const m1 = Math.max(0.1, params.body1.mass);
  const m2 = Math.max(0.1, params.body2.mass);
  const v1sq =
    params.body1.vx ** 2 + params.body1.vy ** 2 + params.body1.vz ** 2;
  const v2sq =
    params.body2.vx ** 2 + params.body2.vy ** 2 + params.body2.vz ** 2;
  return 0.5 * m1 * v1sq + 0.5 * m2 * v2sq;
});

function massToRadius(mass: number): number {
  return Math.min(1.35, Math.max(0.62, 0.56 + 0.24 * Math.cbrt(mass)));
}

// ==========================================
// SIDEBAR DRAG RESIZING
// ==========================================
let isDraggingSidebar = false;

function startResize(e: MouseEvent) {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  e.preventDefault();
  isDraggingSidebar = true;
  document.addEventListener("mousemove", onResize);
  document.addEventListener("mouseup", stopResize);
}

function onResize(e: MouseEvent) {
  if (!isDraggingSidebar) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  const maxSidebar = Math.min(600, window.innerWidth - 320);
  const proposed = window.innerWidth - e.clientX;
  sidebarWidth.value = Math.max(260, Math.min(maxSidebar, proposed));
  nextTick(() => handleWindowResize());
}

function stopResize() {
  isDraggingSidebar = false;
  document.removeEventListener("mousemove", onResize);
  document.removeEventListener("mouseup", stopResize);
}

// ==========================================
// THREE.JS & CANNON-ES STATE
// ==========================================
const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

let scene!: THREE.Scene;
let camera!: THREE.PerspectiveCamera;
let renderer!: THREE.WebGLRenderer;
let controls!: OrbitControls;
let animationId = 0;

let world!: CANNON.World;
let sphereMat!: CANNON.Material;
let floorMat!: CANNON.Material;
let wallMat!: CANNON.Material;
let sphereContactMat!: CANNON.ContactMaterial;
let floorContactMat!: CANNON.ContactMaterial;
let wallContactMat!: CANNON.ContactMaterial;

let floorBody!: CANNON.Body;
let wallBodies: CANNON.Body[] = [];
let body1!: CANNON.Body;
let body2!: CANNON.Body;

let radius1 = 0.86;
let radius2 = 0.86;

let sphere1Root!: THREE.Group;
let sphere2Root!: THREE.Group;
let sphere1ModelGroup: THREE.Group | null = null;
let sphere2ModelGroup: THREE.Group | null = null;
let arenaWallGroup!: THREE.Group;

// Visual cues
let comGroup!: THREE.Group;
let comDropLine!: THREE.Line;
let v1Arrow!: THREE.ArrowHelper;
let v2Arrow!: THREE.ArrowHelper;
let vcmArrow!: THREE.ArrowHelper;
let impulseArrow!: THREE.ArrowHelper;
let impactRingMesh!: THREE.Mesh;
let impactRingAge = 99;
let impactBannerTimeout: ReturnType<typeof setTimeout> | null = null;

// Trails
let trail1Line!: THREE.Line;
let trail2Line!: THREE.Line;
let trailComLine!: THREE.Line;
let trail1Points: number[] = [];
let trail2Points: number[] = [];
let trailComPoints: number[] = [];

// Loaded models & disposables
const loadedModels: NormalizedPolyforkModel[] = [];
const proceduralDisposables: Array<{ dispose: () => void }> = [];

let cachedCannonballModel: NormalizedPolyforkModel | null = null;
let cachedTileModel: NormalizedPolyforkModel | null = null;
let cachedTargetRingModel: NormalizedPolyforkModel | null = null;
let cachedRailingModel: NormalizedPolyforkModel | null = null;
let cachedPlinthModel: NormalizedPolyforkModel | null = null;
let cachedLampModel: NormalizedPolyforkModel | null = null;
let cachedBoardModel: NormalizedPolyforkModel | null = null;
let cachedBenchModel: NormalizedPolyforkModel | null = null;
let cachedConeModel: NormalizedPolyforkModel | null = null;
let cachedPineModel: NormalizedPolyforkModel | null = null;

// Simulation runtime counters
let simTime = 0;
let frameCounter = 0;
let initialK0 = 1;
let collisionCount = 0;
let wallHitCount = 0;
let lastImpulseMag = 0;
let lastCollisionTime = -10;
let lastWallHitTime = -10;
let preVel1 = new CANNON.Vec3();
let preVel2 = new CANNON.Vec3();
let pendingImpactCue: {
  point: THREE.Vector3;
  normal: THREE.Vector3;
  impulse: number;
} | null = null;

const logs: CollisionState[] = [];
let chartInstance: Chart | null = null;

function trackDisposable<T extends { dispose: () => void }>(item: T): T {
  proceduralDisposables.push(item);
  return item;
}

// ==========================================
// LIFECYCLE
// ==========================================
onMounted(async () => {
  if (!import.meta.client) return;

  initThree();
  initPhysics();
  await loadPolyforkAssets();
  isLoadingAssets.value = false;

  buildStaticEnvironment();
  buildArenaWallsVisual();
  buildSphereVisuals();
  buildPhysicsCues();
  resetSimulation();
  resetCameraView();
  initChart();

  startRenderLoop();
  window.addEventListener("resize", handleWindowResize);
});

onBeforeUnmount(() => {
  if (animationId) cancelAnimationFrame(animationId);
  if (impactBannerTimeout) clearTimeout(impactBannerTimeout);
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

// ==========================================
// INITIALIZATION: THREE.JS & ORBIT CONTROLS
// ==========================================
function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdce6f2);
  scene.fog = new THREE.FogExp2(0xdce6f2, 0.0085);

  const w = canvasContainer.value.clientWidth || 800;
  const h = canvasContainer.value.clientHeight || 600;
  camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 260);
  camera.position.set(0, 7.6, 17.5);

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
  renderer.toneMappingExposure = 1.06;

  initOrbitControls();

  // Lighting: luminous museum courtyard daylight
  const hemiLight = new THREE.HemisphereLight(0xf8fbff, 0x7a8a9e, 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff9ee, 1.85);
  sunLight.position.set(14, 24, 15);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 70;
  const d = 18;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const rimLight = new THREE.DirectionalLight(0xbde0fe, 0.55);
  rimLight.position.set(-14, 10, -12);
  scene.add(rimLight);

  // Broad exterior courtyard plane slightly beneath marble tiles
  const lawnGeo = trackDisposable(new THREE.PlaneGeometry(160, 160));
  const lawnMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0xcad6c5,
      roughness: 0.95,
      metalness: 0.0,
    })
  );
  const lawn = new THREE.Mesh(lawnGeo, lawnMat);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = -0.03;
  lawn.receiveShadow = true;
  scene.add(lawn);

  // Subtle metric grid flush with arena surface
  const grid = new THREE.GridHelper(20, 20, 0x64748b, 0x94a3b8);
  grid.position.y = 0.012;
  const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
  for (const gm of gridMats) {
    gm.transparent = true;
    gm.opacity = 0.28;
    trackDisposable(gm);
  }
  trackDisposable(grid.geometry);
  scene.add(grid);

  // X-axis head-on collision centerline
  const axisGeo = trackDisposable(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-ARENA_HALF_X, 0.018, 0),
      new THREE.Vector3(ARENA_HALF_X, 0.018, 0),
    ])
  );
  const axisMat = trackDisposable(
    new THREE.LineDashedMaterial({
      color: 0x0f172a,
      dashSize: 0.45,
      gapSize: 0.28,
      transparent: true,
      opacity: 0.45,
    })
  );
  const axisLine = new THREE.Line(axisGeo, axisMat);
  axisLine.computeLineDistances();
  scene.add(axisLine);

  sphere1Root = new THREE.Group();
  sphere2Root = new THREE.Group();
  scene.add(sphere1Root);
  scene.add(sphere2Root);

  arenaWallGroup = new THREE.Group();
  scene.add(arenaWallGroup);
}

function initOrbitControls() {
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 4;
  controls.maxDistance = 48;
}

// ==========================================
// INITIALIZATION: CANNON-ES PHYSICS
// ==========================================
function initPhysics() {
  world = new CANNON.World();
  world.gravity.set(0, 0, 0);
  world.broadphase = new CANNON.SAPBroadphase(world);
  world.allowSleep = false;
  (world.solver as CANNON.GSSolver).iterations = 24;
  (world.solver as CANNON.GSSolver).tolerance = 1e-6;

  sphereMat = new CANNON.Material("sphere");
  floorMat = new CANNON.Material("floor");
  wallMat = new CANNON.Material("wall");

  sphereContactMat = new CANNON.ContactMaterial(sphereMat, sphereMat, {
    friction: 0,
    restitution: params.restitution,
    contactEquationStiffness: 1e9,
    contactEquationRelaxation: 2,
  });
  floorContactMat = new CANNON.ContactMaterial(sphereMat, floorMat, {
    friction: 0,
    restitution: params.restitution,
    contactEquationStiffness: 1e9,
    contactEquationRelaxation: 2,
  });
  wallContactMat = new CANNON.ContactMaterial(sphereMat, wallMat, {
    friction: 0,
    restitution: 1.0,
    contactEquationStiffness: 1e9,
    contactEquationRelaxation: 2,
  });

  world.addContactMaterial(sphereContactMat);
  world.addContactMaterial(floorContactMat);
  world.addContactMaterial(wallContactMat);

  // Ground plane at y = 0
  floorBody = new CANNON.Body({
    mass: 0,
    material: floorMat,
    shape: new CANNON.Plane(),
  });
  floorBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(floorBody);

  // Containment walls (added/removed dynamically based on params.useWalls)
  const wallDefs: Array<{ pos: [number, number, number]; euler: [number, number, number] }> = [
    { pos: [-ARENA_HALF_X, 0, 0], euler: [0, Math.PI / 2, 0] }, // -X
    { pos: [ARENA_HALF_X, 0, 0], euler: [0, -Math.PI / 2, 0] }, // +X
    { pos: [0, 0, -ARENA_HALF_Z], euler: [0, 0, 0] }, // -Z
    { pos: [0, 0, ARENA_HALF_Z], euler: [0, Math.PI, 0] }, // +Z
  ];
  wallBodies = wallDefs.map((w) => {
    const wb = new CANNON.Body({
      mass: 0,
      material: wallMat,
      shape: new CANNON.Plane(),
      position: new CANNON.Vec3(w.pos[0], w.pos[1], w.pos[2]),
    });
    wb.quaternion.setFromEuler(w.euler[0], w.euler[1], w.euler[2]);
    return wb;
  });

  // Create sphere bodies (rebuilt cleanly on resetSimulation)
  body1 = new CANNON.Body({
    mass: params.body1.mass,
    material: sphereMat,
    linearDamping: 0,
    angularDamping: 0,
    shape: new CANNON.Sphere(radius1),
  });
  body2 = new CANNON.Body({
    mass: params.body2.mass,
    material: sphereMat,
    linearDamping: 0,
    angularDamping: 0,
    shape: new CANNON.Sphere(radius2),
  });

  body1.addEventListener("collide", (event: { body: CANNON.Body; contact: CANNON.ContactEquation }) => {
    handleBodyCollide(event.body, event.contact);
  });
  body2.addEventListener("collide", (event: { body: CANNON.Body; contact: CANNON.ContactEquation }) => {
    if (event.body !== body1) {
      handleBodyCollide(event.body, event.contact);
    }
  });

  world.addBody(body1);
  world.addBody(body2);
}

function handleBodyCollide(
  other: CANNON.Body,
  contact: CANNON.ContactEquation
) {
  if (other === body1 || other === body2) {
    if (simTime - lastCollisionTime < 0.04) return;
    lastCollisionTime = simTime;
    collisionCount += 1;

    // Analytical normal from body2 -> body1
    const nx = body1.position.x - body2.position.x;
    const ny = body1.position.y - body2.position.y;
    const nz = body1.position.z - body2.position.z;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    const unitN = new THREE.Vector3(nx / nLen, ny / nLen, nz / nLen);

    const dvx = preVel1.x - preVel2.x;
    const dvy = preVel1.y - preVel2.y;
    const dvz = preVel1.z - preVel2.z;
    const vn = dvx * unitN.x + dvy * unitN.y + dvz * unitN.z;
    const reducedMass = (body1.mass * body2.mass) / (body1.mass + body2.mass);
    const jEst = Math.abs((1 + params.restitution) * vn * reducedMass);
    const jRaw = Math.abs(contact.getImpactVelocityAlongNormal() * reducedMass * (1 + params.restitution));
    const J = Math.max(jEst, jRaw);
    lastImpulseMag = J;

    const midX = (body1.position.x * radius2 + body2.position.x * radius1) / (radius1 + radius2);
    const midY = (body1.position.y * radius2 + body2.position.y * radius1) / (radius1 + radius2);
    const midZ = (body1.position.z * radius2 + body2.position.z * radius1) / (radius1 + radius2);

    pendingImpactCue = {
      point: new THREE.Vector3(midX, midY, midZ),
      normal: unitN,
      impulse: J,
    };
  } else if (wallBodies.includes(other)) {
    if (simTime - lastWallHitTime > 0.08) {
      lastWallHitTime = simTime;
      wallHitCount += 1;
    }
  }
}

// ==========================================
// POLYFORK ASSET LOADING
// ==========================================
async function loadPolyforkAssets() {
  const results = await Promise.allSettled([
    loadPolyforkModel("/models/polyfork/cannonball.glb", {
      targetHeight: 2.0, // diameter = 2.0 -> radius = 1.0 unit base
      alignBottomToZero: false,
    }),
    loadPolyforkModel("/models/polyfork/marble-inlay-floor-tile.glb", {
      targetLength: FLOOR_TILE_SIZE,
      alignBottomToZero: true,
      castShadow: false,
      receiveShadow: true,
    }),
    loadPolyforkModel("/models/polyfork/floor-target-ring.glb", {
      targetLength: 2.8,
      alignBottomToZero: true,
      castShadow: false,
      receiveShadow: true,
    }),
    loadPolyforkModel("/models/polyfork/brass-and-glass-railing.glb", {
      targetLength: 3.16,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/display-plinth.glb", {
      targetHeight: 1.05,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/globe-lamp.glb", {
      targetHeight: 4.1,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/teaching-board.glb", {
      targetLength: 3.4,
      alignBottomToZero: false,
    }),
    loadPolyforkModel("/models/polyfork/granite-plaza-bench.glb", {
      targetLength: 2.7,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/traffic-cone.glb", {
      targetHeight: 0.72,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/pine-tree.glb", {
      targetHeight: 6.8,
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

  cachedCannonballModel = pick(0, () =>
    createFallbackModel(2.0, 2.0, 2.0, 0x334155, false)
  );
  cachedTileModel = pick(1, () =>
    createFallbackModel(FLOOR_TILE_SIZE, 0.04, FLOOR_TILE_SIZE, 0xe5e7eb, true)
  );
  cachedTargetRingModel = pick(2, () =>
    createFallbackModel(2.8, 0.05, 2.8, 0x0284c7, true)
  );
  cachedRailingModel = pick(3, () =>
    createFallbackModel(3.16, 1.25, 0.14, 0xc9963b, true)
  );
  cachedPlinthModel = pick(4, () =>
    createFallbackModel(0.95, 1.05, 0.95, 0xd1d5db, true)
  );
  cachedLampModel = pick(5, () =>
    createFallbackModel(0.7, 4.1, 0.7, 0x1e293b, true)
  );
  cachedBoardModel = pick(6, () =>
    createFallbackModel(3.4, 1.35, 0.18, 0x1f3a34, false)
  );
  cachedBenchModel = pick(7, () =>
    createFallbackModel(2.7, 0.48, 0.65, 0x9ca3af, true)
  );
  cachedConeModel = pick(8, () =>
    createFallbackModel(0.4, 0.72, 0.4, 0xf97316, true)
  );
  cachedPineModel = pick(9, () =>
    createFallbackModel(2.3, 6.8, 2.3, 0x365314, true)
  );

  if (hadError) {
    assetLoadError.value = true;
  }
}

// ==========================================
// STATIC OBSERVATORY ARENA ENVIRONMENT
// ==========================================
function createBoardFormulaOverlay(): THREE.Mesh {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#16302a";
  ctx.fillRect(0, 0, 640, 256);

  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 620, 236);

  ctx.fillStyle = "#fde68a";
  ctx.font = "bold 34px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("Conservation Laws", 320, 56);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 36px ui-monospace, monospace";
  ctx.fillText("m₁v₁ + m₂v₂ = m₁v₁' + m₂v₂'", 320, 118);

  ctx.fillStyle = "#7dd3fc";
  ctx.font = "28px ui-monospace, monospace";
  ctx.fillText("e = −(v₁' − v₂')ₙ / (v₁ − v₂)ₙ", 320, 168);

  ctx.fillStyle = "#a7f3d0";
  ctx.font = "26px ui-monospace, monospace";
  ctx.fillText("ΔK = −½ μ (1 − e²) vₙ²", 320, 214);

  const tex = trackDisposable(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  const geo = trackDisposable(new THREE.PlaneGeometry(3.0, 1.15));
  const mat = trackDisposable(new THREE.MeshBasicMaterial({ map: tex }));
  return new THREE.Mesh(geo, mat);
}

function buildStaticEnvironment() {
  // Marble inlay floor across the collision arena
  if (cachedTileModel) {
    const cols = 7;
    const rows = 4;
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

  // Origin floor target ring at (0, 0.005, 0)
  if (cachedTargetRingModel) {
    const ring = cachedTargetRingModel.object.clone();
    ring.position.set(0, 0.005, 0);
    scene.add(ring);
  }

  // Rear brass-and-glass balustrade
  if (cachedRailingModel) {
    const xs = [-7.9, -4.74, -1.58, 1.58, 4.74, 7.9];
    for (const x of xs) {
      const rail = cachedRailingModel.object.clone();
      rail.position.set(x, 0, -ARENA_HALF_Z - 0.35);
      scene.add(rail);
    }
  }

  // Corner plinths + globe lamps framing the arena
  if (cachedPlinthModel && cachedLampModel) {
    const corners: Array<[number, number]> = [
      [-ARENA_HALF_X - 0.5, -ARENA_HALF_Z - 0.45],
      [ARENA_HALF_X + 0.5, -ARENA_HALF_Z - 0.45],
    ];
    for (const [cx, cz] of corners) {
      const plinth = cachedPlinthModel.object.clone();
      plinth.position.set(cx, 0, cz);
      scene.add(plinth);
    }
    const lampLeft = cachedLampModel.object.clone();
    lampLeft.position.set(-ARENA_HALF_X - 0.5, 0, -ARENA_HALF_Z - 2.3);
    scene.add(lampLeft);

    const lampRight = cachedLampModel.object.clone();
    lampRight.position.set(ARENA_HALF_X + 0.5, 0, -ARENA_HALF_Z - 2.3);
    scene.add(lampRight);
  }

  // Teaching board on rear-right terrace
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
    for (const sx of [-1.35, 1.35]) {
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
    boardMesh.position.set(0, 1.78, 0);
    boardGroup.add(boardMesh);

    const plaque = createBoardFormulaOverlay();
    plaque.position.set(0, 1.78, 0.15);
    boardGroup.add(plaque);

    boardGroup.position.set(6.4, 0, -8.3);
    boardGroup.rotation.y = -0.25;
    scene.add(boardGroup);
  }

  // Visitor benches
  if (cachedBenchModel) {
    const benchL = cachedBenchModel.object.clone();
    benchL.position.set(-4.2, 0, -8.4);
    scene.add(benchL);

    const benchR = cachedBenchModel.object.clone();
    benchR.position.set(0.6, 0, -8.4);
    scene.add(benchR);
  }

  // Distance marker traffic cones along the front baseline (x = -5, +5 m launch points)
  if (cachedConeModel) {
    for (const cx of [-START_HALF_DIST, START_HALF_DIST]) {
      const cone = cachedConeModel.object.clone();
      cone.position.set(cx, 0, ARENA_HALF_Z - 0.5);
      scene.add(cone);
    }
  }

  // Courtyard pine trees in the background
  if (cachedPineModel) {
    const treeCoords: Array<[number, number, number]> = [
      [-15, -12, 1.0],
      [-11, -14.5, 0.85],
      [-5, -15, 1.1],
      [4, -14.8, 0.95],
      [11.5, -14, 1.08],
      [15.5, -11.5, 0.92],
    ];
    for (const [tx, tz, sc] of treeCoords) {
      const tree = cachedPineModel.object.clone();
      tree.position.set(tx, -0.02, tz);
      tree.scale.multiplyScalar(sc);
      tree.rotation.y = (tx * 0.7) % Math.PI;
      scene.add(tree);
    }
  }
}

function buildArenaWallsVisual() {
  const glassMat = trackDisposable(
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      roughness: 0.1,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })
  );
  const railEdgeMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.75,
      roughness: 0.3,
    })
  );
  const wallH = 1.65;

  const sideGeo = trackDisposable(
    new THREE.PlaneGeometry(ARENA_HALF_Z * 2, wallH)
  );
  const fbGeo = trackDisposable(
    new THREE.PlaneGeometry(ARENA_HALF_X * 2, wallH)
  );
  const sideBarGeo = trackDisposable(
    new THREE.BoxGeometry(0.12, 0.1, ARENA_HALF_Z * 2)
  );
  const fbBarGeo = trackDisposable(
    new THREE.BoxGeometry(ARENA_HALF_X * 2, 0.1, 0.12)
  );

  // -X and +X glass bumpers
  for (const sx of [-1, 1]) {
    const pane = new THREE.Mesh(sideGeo, glassMat);
    pane.position.set(sx * ARENA_HALF_X, wallH / 2, 0);
    pane.rotation.y = Math.PI / 2;
    arenaWallGroup.add(pane);

    const topBar = new THREE.Mesh(sideBarGeo, railEdgeMat);
    topBar.position.set(sx * ARENA_HALF_X, wallH, 0);
    arenaWallGroup.add(topBar);
  }

  // -Z and +Z glass bumpers
  for (const sz of [-1, 1]) {
    const pane = new THREE.Mesh(fbGeo, glassMat);
    pane.position.set(0, wallH / 2, sz * ARENA_HALF_Z);
    arenaWallGroup.add(pane);

    const topBar = new THREE.Mesh(fbBarGeo, railEdgeMat);
    topBar.position.set(0, wallH, sz * ARENA_HALF_Z);
    arenaWallGroup.add(topBar);
  }

  arenaWallGroup.visible = params.useWalls;
}

function createColoredCannonballGroup(
  accentHex: number,
  tintHex: number
): THREE.Group {
  const group = new THREE.Group();

  if (cachedCannonballModel) {
    const clone = cachedCannonballModel.object.clone();
    // Apply subtle metallic tint so S1 and S2 are unmistakably distinct
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const origMat = child.material as THREE.MeshStandardMaterial;
        if (origMat && origMat.clone) {
          const mat = trackDisposable(origMat.clone());
          mat.color.lerp(new THREE.Color(tintHex), 0.58);
          mat.roughness = 0.28;
          mat.metalness = 0.45;
          child.material = mat;
        }
      }
    });
    group.add(clone);
  }

  // Crisp glowing color-coded equatorial collar ring (radius = 1.03 in unit sphere space)
  const ringGeo = trackDisposable(new THREE.TorusGeometry(1.01, 0.065, 16, 48));
  const ringMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.3,
    })
  );
  const eqRing = new THREE.Mesh(ringGeo, ringMat);
  eqRing.rotation.x = Math.PI / 2;
  group.add(eqRing);

  const vertRing = new THREE.Mesh(ringGeo, ringMat);
  group.add(vertRing);

  return group;
}

function buildSphereVisuals() {
  sphere1ModelGroup = createColoredCannonballGroup(0xf43f5e, 0xe11d48);
  sphere2ModelGroup = createColoredCannonballGroup(0x0ea5e9, 0x0284c7);
  sphere1Root.add(sphere1ModelGroup);
  sphere2Root.add(sphere2ModelGroup);
}

function buildPhysicsCues() {
  // Center of Mass marker (emerald orb + drop line)
  comGroup = new THREE.Group();
  const comGeo = trackDisposable(new THREE.OctahedronGeometry(0.28, 1));
  const comMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.65,
      roughness: 0.2,
    })
  );
  comGroup.add(new THREE.Mesh(comGeo, comMat));
  scene.add(comGroup);

  const dropGeo = trackDisposable(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 1, 0),
    ])
  );
  const dropMat = trackDisposable(
    new THREE.LineDashedMaterial({
      color: 0x10b981,
      dashSize: 0.16,
      gapSize: 0.12,
      transparent: true,
      opacity: 0.75,
    })
  );
  comDropLine = new THREE.Line(dropGeo, dropMat);
  comDropLine.computeLineDistances();
  scene.add(comDropLine);

  // Velocity vector arrows & impulse flash arrow
  v1Arrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(),
    1,
    0xf43f5e,
    0.45,
    0.26
  );
  v2Arrow = new THREE.ArrowHelper(
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(),
    1,
    0x0ea5e9,
    0.45,
    0.26
  );
  vcmArrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(),
    1,
    0x10b981,
    0.35,
    0.2
  );
  impulseArrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(),
    1.5,
    0xf59e0b,
    0.45,
    0.28
  );
  impulseArrow.visible = false;
  scene.add(v1Arrow, v2Arrow, vcmArrow, impulseArrow);

  // Expanding amber impact ring flash
  const ringGeo = trackDisposable(new THREE.RingGeometry(0.45, 0.62, 48));
  const ringMat = trackDisposable(
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
    })
  );
  impactRingMesh = new THREE.Mesh(ringGeo, ringMat);
  impactRingMesh.visible = false;
  scene.add(impactRingMesh);

  // Trajectory trails
  trail1Line = createTrailLine(0xf43f5e, 0.85);
  trail2Line = createTrailLine(0x0ea5e9, 0.85);
  trailComLine = createTrailLine(0x10b981, 0.75);
  scene.add(trail1Line, trail2Line, trailComLine);
}

function createTrailLine(colorHex: number, opacity: number): THREE.Line {
  const geo = trackDisposable(new THREE.BufferGeometry());
  geo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(new Float32Array(MAX_TRAIL_POINTS * 3), 3)
  );
  geo.setDrawRange(0, 0);
  const mat = trackDisposable(
    new THREE.LineBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity,
    })
  );
  return new THREE.Line(geo, mat);
}

// ==========================================
// CONTROLS & PRESETS
// ==========================================
function applyPreset(preset: CollisionPreset) {
  activePresetId.value = preset.id;
  params.restitution = preset.restitution;
  params.impactOffset = preset.impactOffset;
  params.useGravity = preset.useGravity;
  params.useWalls = preset.useWalls;
  params.body1 = { ...preset.body1 };
  params.body2 = { ...preset.body2 };
  resetSimulation();
}

function onParamChange() {
  activePresetId.value = "";
  resetSimulation();
}

function startOrResume() {
  if (isFinished.value) {
    resetSimulation();
  }
  hasStarted.value = true;
  isPaused.value = false;
  isFinished.value = false;
}

function togglePause() {
  if (!hasStarted.value || isFinished.value) return;
  isPaused.value = !isPaused.value;
  if (isPaused.value) {
    updateChart();
  }
}

function toggleVectors() {
  showVectors.value = !showVectors.value;
  updateVisualCues();
}

function toggleTrail() {
  showTrail.value = !showTrail.value;
  trail1Line.visible = showTrail.value;
  trail2Line.visible = showTrail.value;
  trailComLine.visible = showTrail.value && showCoM.value;
}

function toggleCoM() {
  showCoM.value = !showCoM.value;
  comGroup.visible = showCoM.value;
  comDropLine.visible = showCoM.value;
  trailComLine.visible = showTrail.value && showCoM.value;
  vcmArrow.visible = showVectors.value && showCoM.value;
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const finalZ = Math.min(controls.maxDistance * 0.9, 17.5 * aspectScale);
  camera.position.set(0, 7.2, finalZ);
  controls.target.set(0, 1.1, 0);
  controls.update();
}

// ==========================================
// SIMULATION RESET & STEPPING
// ==========================================
function syncWallBodies() {
  for (const wb of wallBodies) {
    world.removeBody(wb);
  }
  if (params.useWalls) {
    for (const wb of wallBodies) {
      world.addBody(wb);
    }
  }
  if (arenaWallGroup) {
    arenaWallGroup.visible = params.useWalls;
  }
}

function resetSimulation() {
  if (!world || !body1 || !body2) return;

  hasStarted.value = false;
  isPaused.value = false;
  isFinished.value = false;
  simTime = 0;
  frameCounter = 0;
  collisionCount = 0;
  wallHitCount = 0;
  lastImpulseMag = 0;
  lastCollisionTime = -10;
  lastWallHitTime = -10;
  pendingImpactCue = null;
  impactRingAge = 99;
  impactRingMesh.visible = false;
  impulseArrow.visible = false;
  impactBannerText.value = "";
  clearLogs();

  // Clamp masses safely
  const m1 = Math.max(0.1, Number(params.body1.mass) || 1);
  const m2 = Math.max(0.1, Number(params.body2.mass) || 1);
  radius1 = massToRadius(m1);
  radius2 = massToRadius(m2);

  // Update world physics parameters
  world.gravity.set(0, params.useGravity ? -GRAVITY_G : 0, 0);
  sphereContactMat.restitution = params.restitution;
  floorContactMat.restitution = params.useGravity
    ? Math.max(0.65, params.restitution)
    : params.restitution;
  syncWallBodies();

  // Rebuild body1
  body1.mass = m1;
  body1.shapes = [];
  body1.shapeOffsets = [];
  body1.shapeOrientations = [];
  body1.addShape(new CANNON.Sphere(radius1));
  body1.updateMassProperties();
  body1.position.set(-START_HALF_DIST, radius1, params.impactOffset / 2);
  body1.velocity.set(params.body1.vx, params.body1.vy, params.body1.vz);
  body1.angularVelocity.set(0, 0, 0);
  body1.quaternion.set(0, 0, 0, 1);

  // Rebuild body2
  body2.mass = m2;
  body2.shapes = [];
  body2.shapeOffsets = [];
  body2.shapeOrientations = [];
  body2.addShape(new CANNON.Sphere(radius2));
  body2.updateMassProperties();
  body2.position.set(START_HALF_DIST, radius2, -params.impactOffset / 2);
  body2.velocity.set(params.body2.vx, params.body2.vy, params.body2.vz);
  body2.angularVelocity.set(0, 0, 0);
  body2.quaternion.set(0, 0, 0, 1);

  // Sync cannonball visual mesh scales precisely to physics radius
  if (sphere1ModelGroup) sphere1ModelGroup.scale.setScalar(radius1);
  if (sphere2ModelGroup) sphere2ModelGroup.scale.setScalar(radius2);

  const state = computeState();
  initialK0 = Math.max(state.kTot, 1e-6);
  state.kRetainedPct = state.kTot > 0 ? 100 : 0;

  resetTrails();
  appendTrailPoints(state);
  updateVisuals();
  updateLiveDisplay(state);
  logFrame(state);
  updateChart();
}

function stepSimulation() {
  const subDt = FIXED_DT / SUBSTEPS;

  for (let s = 0; s < SUBSTEPS; s++) {
    preVel1.copy(body1.velocity);
    preVel2.copy(body2.velocity);
    world.step(subDt);
  }

  simTime += FIXED_DT;
  frameCounter += 1;

  // Trigger visual impact cue if a collision occurred this frame
  if (pendingImpactCue) {
    triggerImpactVisual(pendingImpactCue);
    pendingImpactCue = null;
  }

  // Stop condition when arena walls are off so conservation plots stay clean
  if (!params.useWalls) {
    const out1 =
      Math.abs(body1.position.x) > OPEN_LIMIT_X ||
      Math.abs(body1.position.z) > OPEN_LIMIT_Z;
    const out2 =
      Math.abs(body2.position.x) > OPEN_LIMIT_X ||
      Math.abs(body2.position.z) > OPEN_LIMIT_Z;
    if ((out1 && out2) || simTime >= MAX_OPEN_TIME) {
      isFinished.value = true;
    }
  }

  const state = computeState();
  updateVisuals();
  appendTrailPoints(state);
  updateLiveDisplay(state);
  logFrame(state);

  // Throttle chart redraws (~15 Hz) for crisp 60 FPS WebGL rendering
  if (frameCounter % 4 === 0 || isFinished.value) {
    updateChart();
  }
}

function triggerImpactVisual(cue: {
  point: THREE.Vector3;
  normal: THREE.Vector3;
  impulse: number;
}) {
  impactRingAge = 0;
  impactRingMesh.visible = true;
  impactRingMesh.position.copy(cue.point);
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 0, 1),
    cue.normal
  );
  impactRingMesh.quaternion.copy(quat);
  impactRingMesh.scale.setScalar(0.5);

  impulseArrow.visible = showVectors.value;
  impulseArrow.position.copy(cue.point);
  impulseArrow.setDirection(cue.normal);
  const len = Math.min(3.5, Math.max(0.8, cue.impulse * 0.14));
  impulseArrow.setLength(len, 0.42, 0.25);

  impactBannerText.value = `${ui.value.impactWord} #${collisionCount} · J = ${cue.impulse.toFixed(2)} N·s`;
  if (impactBannerTimeout) clearTimeout(impactBannerTimeout);
  impactBannerTimeout = setTimeout(() => {
    impactBannerText.value = "";
  }, 1900);
}

function computeState(): CollisionState {
  const m1 = body1.mass;
  const m2 = body2.mass;
  const totalM = m1 + m2;

  const v1x = body1.velocity.x;
  const v1y = body1.velocity.y;
  const v1z = body1.velocity.z;
  const v2x = body2.velocity.x;
  const v2y = body2.velocity.y;
  const v2z = body2.velocity.z;

  const v1Mag = Math.hypot(v1x, v1y, v1z);
  const v2Mag = Math.hypot(v2x, v2y, v2z);

  const p1Mag = m1 * v1Mag;
  const p2Mag = m2 * v2Mag;
  const pTotX = m1 * v1x + m2 * v2x;
  const pTotY = m1 * v1y + m2 * v2y;
  const pTotZ = m1 * v1z + m2 * v2z;
  const pTotMag = Math.hypot(pTotX, pTotY, pTotZ);

  const vcmX = pTotX / totalM;
  const vcmY = pTotY / totalM;
  const vcmZ = pTotZ / totalM;
  const vcmMag = Math.hypot(vcmX, vcmY, vcmZ);

  const k1 = 0.5 * m1 * v1Mag * v1Mag;
  const k2 = 0.5 * m2 * v2Mag * v2Mag;
  const kTot = k1 + k2;

  const h1 = Math.max(0, body1.position.y - radius1);
  const h2 = Math.max(0, body2.position.y - radius2);
  const uPot = params.useGravity ? GRAVITY_G * (m1 * h1 + m2 * h2) : 0;
  const eMech = kTot + uPot;

  const kRetainedPct = initialK0 > 1e-5 ? (kTot / initialK0) * 100 : 100;

  const distance = Math.hypot(
    body2.position.x - body1.position.x,
    body2.position.y - body1.position.y,
    body2.position.z - body1.position.z
  );

  return {
    t: simTime,
    x1: body1.position.x,
    y1: body1.position.y,
    z1: body1.position.z,
    v1x,
    v1y,
    v1z,
    v1Mag,
    x2: body2.position.x,
    y2: body2.position.y,
    z2: body2.position.z,
    v2x,
    v2y,
    v2z,
    v2Mag,
    p1Mag,
    p2Mag,
    pTotX,
    pTotY,
    pTotZ,
    pTotMag,
    vcmX,
    vcmY,
    vcmZ,
    vcmMag,
    k1,
    k2,
    kTot,
    uPot,
    eMech,
    kRetainedPct,
    distance,
    collisions: collisionCount,
    wallHits: wallHitCount,
    lastImpulse: lastImpulseMag,
  };
}

function updateVisuals() {
  sphere1Root.position.set(body1.position.x, body1.position.y, body1.position.z);
  sphere1Root.quaternion.set(
    body1.quaternion.x,
    body1.quaternion.y,
    body1.quaternion.z,
    body1.quaternion.w
  );

  sphere2Root.position.set(body2.position.x, body2.position.y, body2.position.z);
  sphere2Root.quaternion.set(
    body2.quaternion.x,
    body2.quaternion.y,
    body2.quaternion.z,
    body2.quaternion.w
  );

  updateVisualCues();
}

function updateVisualCues() {
  if (!comGroup || !v1Arrow || !v2Arrow || !vcmArrow) return;

  const totalM = body1.mass + body2.mass;
  const cmX = (body1.mass * body1.position.x + body2.mass * body2.position.x) / totalM;
  const cmY = (body1.mass * body1.position.y + body2.mass * body2.position.y) / totalM;
  const cmZ = (body1.mass * body1.position.z + body2.mass * body2.position.z) / totalM;

  comGroup.visible = showCoM.value;
  comGroup.position.set(cmX, cmY, cmZ);

  comDropLine.visible = showCoM.value;
  const dropPos = comDropLine.geometry.getAttribute(
    "position"
  ) as THREE.BufferAttribute;
  dropPos.setXYZ(0, cmX, 0.02, cmZ);
  dropPos.setXYZ(1, cmX, cmY, cmZ);
  dropPos.needsUpdate = true;
  comDropLine.computeLineDistances();

  const arrowScale = 0.42;

  const setVecArrow = (
    arrow: THREE.ArrowHelper,
    ox: number,
    oy: number,
    oz: number,
    vx: number,
    vy: number,
    vz: number,
    visibleFlag: boolean
  ) => {
    const mag = Math.hypot(vx, vy, vz);
    if (!visibleFlag || mag < 0.08) {
      arrow.visible = false;
      return;
    }
    arrow.visible = true;
    arrow.position.set(ox, oy, oz);
    arrow.setDirection(new THREE.Vector3(vx / mag, vy / mag, vz / mag));
    const len = Math.min(4.8, Math.max(0.65, mag * arrowScale));
    arrow.setLength(len, 0.36, 0.22);
  };

  setVecArrow(
    v1Arrow,
    body1.position.x,
    body1.position.y + radius1 * 0.2,
    body1.position.z,
    body1.velocity.x,
    body1.velocity.y,
    body1.velocity.z,
    showVectors.value
  );
  setVecArrow(
    v2Arrow,
    body2.position.x,
    body2.position.y + radius2 * 0.2,
    body2.position.z,
    body2.velocity.x,
    body2.velocity.y,
    body2.velocity.z,
    showVectors.value
  );

  const vcmX = (body1.mass * body1.velocity.x + body2.mass * body2.velocity.x) / totalM;
  const vcmY = (body1.mass * body1.velocity.y + body2.mass * body2.velocity.y) / totalM;
  const vcmZ = (body1.mass * body1.velocity.z + body2.mass * body2.velocity.z) / totalM;
  setVecArrow(
    vcmArrow,
    cmX,
    cmY + 0.15,
    cmZ,
    vcmX,
    vcmY,
    vcmZ,
    showVectors.value && showCoM.value
  );

  // Animate impact ring flash
  if (impactRingAge < 0.65) {
    impactRingAge += FIXED_DT;
    const progress = impactRingAge / 0.65;
    impactRingMesh.visible = true;
    impactRingMesh.scale.setScalar(0.5 + progress * 3.4);
    (impactRingMesh.material as THREE.MeshBasicMaterial).opacity =
      (1 - progress) * 0.9;
    impulseArrow.visible = showVectors.value && progress < 0.8;
  } else {
    impactRingMesh.visible = false;
    impulseArrow.visible = false;
  }
}

function resetTrails() {
  trail1Points = [];
  trail2Points = [];
  trailComPoints = [];
  for (const line of [trail1Line, trail2Line, trailComLine]) {
    if (line) line.geometry.setDrawRange(0, 0);
  }
}

function pushTrail(line: THREE.Line, buffer: number[], x: number, y: number, z: number) {
  buffer.push(x, y, z);
  if (buffer.length > MAX_TRAIL_POINTS * 3) {
    buffer.splice(0, 3);
  }
  const attr = line.geometry.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < buffer.length; i++) {
    attr.array[i] = buffer[i]!;
  }
  attr.needsUpdate = true;
  line.geometry.setDrawRange(0, buffer.length / 3);
}

function appendTrailPoints(s: CollisionState) {
  if (!trail1Line) return;
  pushTrail(trail1Line, trail1Points, s.x1, s.y1, s.z1);
  pushTrail(trail2Line, trail2Points, s.x2, s.y2, s.z2);

  const totalM = body1.mass + body2.mass;
  const cmX = (body1.mass * s.x1 + body2.mass * s.x2) / totalM;
  const cmY = (body1.mass * s.y1 + body2.mass * s.y2) / totalM;
  const cmZ = (body1.mass * s.z1 + body2.mass * s.z2) / totalM;
  pushTrail(trailComLine, trailComPoints, cmX, cmY, cmZ);

  trail1Line.visible = showTrail.value;
  trail2Line.visible = showTrail.value;
  trailComLine.visible = showTrail.value && showCoM.value;
}

function updateLiveDisplay(s: CollisionState) {
  liveData.t = s.t.toFixed(2);
  liveData.pTotMag = s.pTotMag.toFixed(2);
  liveData.pTotX = s.pTotX.toFixed(2);
  liveData.vcmMag = s.vcmMag.toFixed(2);
  liveData.kTot = s.kTot.toFixed(2);
  liveData.eMech = s.eMech.toFixed(2);
  liveData.kRetainedPct = s.kRetainedPct.toFixed(1);
  liveData.distance = s.distance.toFixed(2);
  liveData.v1Mag = s.v1Mag.toFixed(2);
  liveData.v2Mag = s.v2Mag.toFixed(2);
  liveData.p1Mag = s.p1Mag.toFixed(2);
  liveData.p2Mag = s.p2Mag.toFixed(2);
  liveData.k1 = s.k1.toFixed(2);
  liveData.k2 = s.k2.toFixed(2);
  liveData.collisions = s.collisions;
  liveData.wallHits = s.wallHits;
  liveData.lastImpulse = s.lastImpulse;
}

// ==========================================
// RENDER LOOP & RESIZE
// ==========================================
function startRenderLoop() {
  const tick = () => {
    animationId = requestAnimationFrame(tick);

    if (hasStarted.value && !isPaused.value && !isFinished.value) {
      stepSimulation();
    } else if (impactRingAge < 0.65) {
      updateVisualCues();
    }

    if (comGroup && showCoM.value) {
      comGroup.rotation.y += 0.025;
    }

    controls.update();
    renderer.render(scene, camera);
  };
  tick();
}

function handleWindowResize() {
  if (window.innerWidth >= DESKTOP_BREAKPOINT) {
    const maxSidebar = Math.max(260, Math.min(600, window.innerWidth - 320));
    if (sidebarWidth.value > maxSidebar) {
      sidebarWidth.value = maxSidebar;
    }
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

// ==========================================
// DATA LOGGING & CSV EXPORT
// ==========================================
function logFrame(state: CollisionState) {
  logs.push(state);
  if (logs.length > MAX_LOG_ENTRIES) {
    logs.shift();
  }
}

function clearLogs() {
  logs.length = 0;
}

function downloadCSV(filename: string, content: string) {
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

function exportLogsToCSV() {
  if (logs.length === 0) return;
  const headers = [
    "t_s",
    "x1_m",
    "y1_m",
    "z1_m",
    "v1x_ms",
    "v1y_ms",
    "v1z_ms",
    "v1_mag_ms",
    "x2_m",
    "y2_m",
    "z2_m",
    "v2x_ms",
    "v2y_ms",
    "v2z_ms",
    "v2_mag_ms",
    "p1_mag_kgms",
    "p2_mag_kgms",
    "pTot_x_kgms",
    "pTot_y_kgms",
    "pTot_z_kgms",
    "pTot_mag_kgms",
    "vcm_x_ms",
    "vcm_y_ms",
    "vcm_z_ms",
    "vcm_mag_ms",
    "k1_J",
    "k2_J",
    "kTot_J",
    "uPot_J",
    "eMech_J",
    "kRetained_pct",
    "distance_m",
    "collisions",
    "wallHits",
    "lastImpulse_Ns",
  ];
  const rows = logs.map((e) =>
    [
      e.t.toFixed(4),
      e.x1.toFixed(4),
      e.y1.toFixed(4),
      e.z1.toFixed(4),
      e.v1x.toFixed(4),
      e.v1y.toFixed(4),
      e.v1z.toFixed(4),
      e.v1Mag.toFixed(4),
      e.x2.toFixed(4),
      e.y2.toFixed(4),
      e.z2.toFixed(4),
      e.v2x.toFixed(4),
      e.v2y.toFixed(4),
      e.v2z.toFixed(4),
      e.v2Mag.toFixed(4),
      e.p1Mag.toFixed(4),
      e.p2Mag.toFixed(4),
      e.pTotX.toFixed(4),
      e.pTotY.toFixed(4),
      e.pTotZ.toFixed(4),
      e.pTotMag.toFixed(4),
      e.vcmX.toFixed(4),
      e.vcmY.toFixed(4),
      e.vcmZ.toFixed(4),
      e.vcmMag.toFixed(4),
      e.k1.toFixed(4),
      e.k2.toFixed(4),
      e.kTot.toFixed(4),
      e.uPot.toFixed(4),
      e.eMech.toFixed(4),
      e.kRetainedPct.toFixed(2),
      e.distance.toFixed(4),
      e.collisions,
      e.wallHits,
      e.lastImpulse.toFixed(4),
    ].join(",")
  );
  downloadCSV("collision_simulation_data.csv", [headers.join(","), ...rows].join("\n"));
}

// ==========================================
// CHART.JS VISUALIZATION (REAL-TIME)
// ==========================================
function initChart() {
  if (!chartCanvasRef.value) return;
  const ctx = chartCanvasRef.value.getContext("2d");
  if (!ctx) return;

  chartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: [],
      datasets: [],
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
          title: { display: true, text: ui.value.chartTimeAxis, font: { size: 10 } },
          ticks: { maxTicksLimit: 6, font: { size: 9 } },
        },
        y: {
          title: { display: true, text: ui.value.colValue, font: { size: 10 } },
          ticks: { font: { size: 9 } },
        },
      },
    },
  });

  updateChart();
}

function getChartPayload() {
  const labels = logs.map((l) => l.t.toFixed(2));
  const common = { borderWidth: 2, pointRadius: 0, tension: 0.1 };

  switch (chartVariable.value) {
    case "momentum":
      return {
        labels,
        yLabel: ui.value.chartMomAxis,
        datasets: [
          {
            ...common,
            label: "|P_tot|",
            data: logs.map((l) => Number(l.pTotMag.toFixed(3))),
            borderColor: "#10b981",
            backgroundColor: "rgba(16,185,129,0.1)",
          },
          {
            ...common,
            label: "P_x",
            data: logs.map((l) => Number(l.pTotX.toFixed(3))),
            borderColor: "#6366f1",
            borderDash: [4, 3],
          },
          {
            ...common,
            label: "P_z",
            data: logs.map((l) => Number(l.pTotZ.toFixed(3))),
            borderColor: "#f59e0b",
            borderDash: [2, 2],
          },
        ],
      };
    case "energy":
      return {
        labels,
        yLabel: ui.value.chartEnergyAxis,
        datasets: [
          {
            ...common,
            label: "K₁ (S1)",
            data: logs.map((l) => Number(l.k1.toFixed(3))),
            borderColor: "#f43f5e",
          },
          {
            ...common,
            label: "K₂ (S2)",
            data: logs.map((l) => Number(l.k2.toFixed(3))),
            borderColor: "#0ea5e9",
          },
          {
            ...common,
            label: "K_tot",
            data: logs.map((l) => Number(l.kTot.toFixed(3))),
            borderColor: "#f59e0b",
          },
          ...(params.useGravity
            ? [
                {
                  ...common,
                  label: "E (K+U)",
                  data: logs.map((l) => Number(l.eMech.toFixed(3))),
                  borderColor: "#10b981",
                  borderDash: [4, 3],
                },
              ]
            : []),
        ],
      };
    case "velocityX":
      return {
        labels,
        yLabel: ui.value.chartVelXAxis,
        datasets: [
          {
            ...common,
            label: "v₁ₓ (S1)",
            data: logs.map((l) => Number(l.v1x.toFixed(3))),
            borderColor: "#f43f5e",
          },
          {
            ...common,
            label: "v₂ₓ (S2)",
            data: logs.map((l) => Number(l.v2x.toFixed(3))),
            borderColor: "#0ea5e9",
          },
          {
            ...common,
            label: "V_cmₓ",
            data: logs.map((l) => Number(l.vcmX.toFixed(3))),
            borderColor: "#10b981",
            borderDash: [4, 3],
          },
        ],
      };
    case "speed":
      return {
        labels,
        yLabel: ui.value.chartSpeedAxis,
        datasets: [
          {
            ...common,
            label: "|v₁| (S1)",
            data: logs.map((l) => Number(l.v1Mag.toFixed(3))),
            borderColor: "#f43f5e",
          },
          {
            ...common,
            label: "|v₂| (S2)",
            data: logs.map((l) => Number(l.v2Mag.toFixed(3))),
            borderColor: "#0ea5e9",
          },
        ],
      };
    case "separation":
      return {
        labels,
        yLabel: ui.value.chartDistAxis,
        datasets: [
          {
            ...common,
            label: "|r₂ − r₁|",
            data: logs.map((l) => Number(l.distance.toFixed(3))),
            borderColor: "#8b5cf6",
          },
        ],
      };
    case "energyRetained":
      return {
        labels,
        yLabel: ui.value.chartRetainedAxis,
        datasets: [
          {
            ...common,
            label: "K / K₀ (%)",
            data: logs.map((l) => Number(l.kRetainedPct.toFixed(2))),
            borderColor: "#d97706",
          },
        ],
      };
  }
}

function updateChart() {
  if (!chartInstance) return;
  const payload = getChartPayload();
  chartInstance.data.labels = payload.labels;
  chartInstance.data.datasets = payload.datasets;
  const xScale = chartInstance.options.scales?.x as
    | { title?: { text?: string } }
    | undefined;
  if (xScale?.title) xScale.title.text = ui.value.chartTimeAxis;
  const yScale = chartInstance.options.scales?.y as
    | { title?: { text?: string }; min?: number; max?: number }
    | undefined;
  if (yScale) {
    if (yScale.title) yScale.title.text = payload.yLabel;
    if (chartVariable.value === "energyRetained") {
      yScale.min = 0;
      yScale.max = 110;
    } else {
      yScale.min = undefined;
      yScale.max = undefined;
    }
  }
  chartInstance.update();
}

function exportChartCSV() {
  if (!chartInstance || logs.length === 0) return;
  const labels = chartInstance.data.labels || [];
  const datasets = chartInstance.data.datasets || [];
  const header = ["Time_s", ...datasets.map((ds) => ds.label || "Series")].join(",");
  const rows = labels.map((t, i) => {
    const vals = datasets.map((ds) => ds.data[i] ?? "");
    return [t, ...vals].join(",");
  });
  downloadCSV(
    `collision_chart_${chartVariable.value}.csv`,
    [header, ...rows].join("\n")
  );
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
  background: rgba(148, 163, 184, 0.45);
  border-radius: 9999px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(100, 116, 139, 0.65);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
