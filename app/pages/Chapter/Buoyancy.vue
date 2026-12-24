<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- Left (Desktop) / Top (Mobile): 3D Simulation Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-sky-200"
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
          class="rounded-xl bg-slate-900/78 text-white backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs md:text-sm shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none sm:min-w-[230px]"
        >
          <div
            class="font-bold text-sky-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5"
          >
            <Icon name="lucide:droplets" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div>
            {{ ui.statusLabel }}:
            <span :class="statusColorClass" class="font-semibold">{{
              simulationStatus
            }}</span>
          </div>
          <div>{{ ui.hudTime }}: {{ liveData.t }} s</div>
          <div>{{ ui.hudCenterY }}: {{ liveData.y }} m</div>
          <div>{{ ui.hudSubmerged }}: {{ liveData.submergedPct }}%</div>
          <div class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5">
            <div class="text-sky-200">
              {{ ui.hudRatio }} ρ<sub>b</sub>/ρ<sub>f</sub>:
              {{ (params.blockDensity / params.fluidDensity).toFixed(2) }}
            </div>
            <div
              :class="
                buoyancyRegime === 'float'
                  ? 'text-emerald-300'
                  : buoyancyRegime === 'neutral'
                    ? 'text-amber-300'
                    : 'text-rose-300'
              "
            >
              {{ regimeSummaryText }}
            </div>
          </div>
        </div>

        <!-- Top Right Action Buttons -->
        <div class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2">
          <button
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showVectors
                ? 'btn-primary border-primary'
                : 'bg-base-100/80 border-base-300 hover:bg-base-200'
            "
            :title="ui.toggleForcesTitle"
            @click="showVectors = !showVectors"
          >
            <Icon name="lucide:move-up-right" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.forces }}</span>
          </button>
          <button
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showEqMarker
                ? 'btn-secondary border-secondary'
                : 'bg-base-100/80 border-base-300 hover:bg-base-200'
            "
            :title="ui.toggleTargetTitle"
            @click="toggleEqMarker"
          >
            <Icon name="lucide:target" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.target }}</span>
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
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-rose-500"></span>
            F<sub>g</sub> ({{ ui.legendWeight }})
          </span>
          <span class="flex items-center gap-1 sm:gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-sky-400"></span>
            F<sub>b</sub> ({{ ui.legendBuoyancy }})
          </span>
          <span class="flex items-center gap-1 sm:gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-400"></span>
            F<sub>d</sub> ({{ ui.legendDrag }})
          </span>
          <span class="flex items-center gap-1 sm:gap-1.5">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-emerald-400"></span>
            N ({{ ui.legendNormal }})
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
                  1. Archimedes' Principle
                </h4>
                <p>
                  Any object wholly or partially immersed in a fluid experiences
                  an upward buoyant force equal to the weight of the fluid it
                  displaces:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="F_b = \rho_f \, g \, V_{\text{sub}}"
                    :inline="false"
                  />
                </div>
                <p>
                  where <MathLatex formula="\rho_f" /> is the fluid density,
                  <MathLatex formula="g" /> is gravitational acceleration, and
                  <MathLatex formula="V_{\text{sub}}" /> is the submerged volume
                  below the waterline (<MathLatex formula="y = 0" />).
                </p>
                <p class="text-xs opacity-80 mt-2">
                  For uniform-height objects (crate, barrel, buoy, duck, anchor),
                  submerged volume scales linearly with submerged depth ratio
                  <MathLatex formula="u = h / H" />. For the spherical
                  <strong>Iron Cannonball</strong>, the exact spherical-cap
                  volume is used:
                  <MathLatex formula="V_{\text{sub}} = V \cdot u^2 (3 - 2u)" />.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. Equations of Motion &amp; Contact
                </h4>
                <p>
                  The vertical dynamics are simulated inside a synchronized
                  <code>cannon-es</code> rigid-body world with 4 sub-steps per
                  frame and solid tank-floor collision at
                  <MathLatex formula="y_{\text{floor}} = -3.2\text{ m}" />:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="m \, a_y = F_b - F_g + F_d + N"
                    :inline="false"
                  />
                </div>
                <ul class="list-disc ml-6 mt-2 space-y-1">
                  <li>
                    <strong>Weight:</strong>
                    <MathLatex formula="F_g = m g = \rho_b V g" />
                  </li>
                  <li>
                    <strong>Buoyancy:</strong>
                    <MathLatex formula="F_b = \rho_f g V_{\text{sub}}" />
                  </li>
                  <li>
                    <strong>Submerged Drag:</strong>
                    <MathLatex
                      formula="F_d = -\left(c \, f_{\text{sub}} + 0.5(1 - f_{\text{sub}})\right) v_y"
                    />
                    (full fluid drag applies only to the submerged fraction; air
                    drag is minimal above the surface)
                  </li>
                  <li>
                    <strong>Floor Normal / Apparent Weight:</strong>
                    when a sinking object rests on the tank bottom,
                    <MathLatex formula="N = \max(0,\, F_g - F_b)" /> balances the
                    net downward force so <MathLatex formula="F_{\text{net}} = 0" />.
                  </li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. Floating, Neutral, and Sinking Regimes
                </h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>Floating</strong>
                    (<MathLatex formula="\rho_b < \rho_f" />): oscillates and
                    settles at equilibrium with submerged fraction
                    <MathLatex formula="f_{\text{eq}} = \rho_b / \rho_f" />.
                  </li>
                  <li>
                    <strong>Neutral Buoyancy</strong>
                    (<MathLatex formula="\rho_b = \rho_f" />): when fully
                    submerged, <MathLatex formula="F_b = F_g" /> and the object
                    hovers at any depth once drag stops its motion.
                  </li>
                  <li>
                    <strong>Sinking</strong>
                    (<MathLatex formula="\rho_b > \rho_f" />): gravity exceeds
                    maximum buoyancy <MathLatex formula="\rho_f V g" />, so the
                    object descends until resting on the tank floor.
                  </li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  4. Mechanical Energy Note
                </h4>
                <p>
                  Gravitational potential energy is referenced to the tank floor
                  (<MathLatex formula="U = m g (y - y_{\text{floor}})" />) and
                  kinetic energy is
                  <MathLatex formula="K = \frac{1}{2} m v_y^2" />. Because fluid
                  buoyancy and drag do external work on the object, total
                  mechanical energy <MathLatex formula="E = K + U" /> decreases as
                  oscillations damp toward equilibrium.
                </p>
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
                      href="https://polyfork.dev/asset/timber-crate-ba0739"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Timber Crate</a
                    >
                    by Polyfork (588 tris)
                  </li>
                  <li>
                    <a
                      href="https://polyfork.dev/asset/oak-barrel-b65311"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Oak Barrel</a
                    >
                    by Polyfork (666 tris)
                  </li>
                  <li>
                    <a
                      href="https://polyfork.dev/asset/mooring-buoy-41c141"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Mooring Buoy</a
                    >
                    by Polyfork (1,130 tris)
                  </li>
                  <li>
                    <a
                      href="https://polyfork.dev/asset/rubber-duck-e41831"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Rubber Duck</a
                    >
                    by Polyfork (600 tris)
                  </li>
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
                      href="https://polyfork.dev/asset/admiralty-anchor-bd6882"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Admiralty Anchor</a
                    >
                    by Polyfork (560 tris)
                  </li>
                  <li>
                    <a
                      href="https://polyfork.dev/asset/lifebuoy-on-a-post-57421b"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Lifebuoy on a Post</a
                    >
                    by Polyfork (837 tris)
                  </li>
                  <li>
                    <a
                      href="https://polyfork.dev/asset/mooring-bollard-2d4bc9"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Mooring Bollard</a
                    >
                    by Polyfork (770 tris)
                  </li>
                  <li>
                    <a
                      href="https://polyfork.dev/asset/pier-rope-railing-616f5d"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Pier Rope Railing</a
                    >
                    by Polyfork (598 tris)
                  </li>
                  <li>
                    <a
                      href="https://polyfork.dev/asset/dive-marker-buoy-21beb7"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Dive Marker Buoy</a
                    >
                    by Polyfork (514 tris)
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
                  1. 阿基米德原理
                </h4>
                <p>
                  任何完全或部分浸入流體中的物體，都會受到一個向上的浮力，其大小等於該物體所排開的流體重量：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="F_b = \rho_f \, g \, V_{\text{sub}}"
                    :inline="false"
                  />
                </div>
                <p>
                  其中 <MathLatex formula="\rho_f" /> 為流體密度、
                  <MathLatex formula="g" /> 為重力加速度、
                  <MathLatex formula="V_{\text{sub}}" /> 為水面（<MathLatex formula="y = 0" />）以下的沒入體積。
                </p>
                <p class="text-xs opacity-80 mt-2">
                  對於等截面高度的物體（木箱、橡木桶、浮標、小鴨、錨），沒入體積與沒入深度比例
                  <MathLatex formula="u = h / H" /> 成線性關係；
                  對於球形的<strong>鐵砲彈</strong>，則採用精確的球冠體積公式：
                  <MathLatex formula="V_{\text{sub}} = V \cdot u^2 (3 - 2u)" />。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. 運動方程式與接觸力
                </h4>
                <p>
                  垂直方向的動力學在同步的 <code>cannon-es</code> 剛體物理世界中以每幀 4 個子步模擬，
                  並在槽底 <MathLatex formula="y_{\text{floor}} = -3.2\text{ m}" /> 處理碰撞：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="m \, a_y = F_b - F_g + F_d + N"
                    :inline="false"
                  />
                </div>
                <ul class="list-disc ml-6 mt-2 space-y-1">
                  <li>
                    <strong>重量：</strong>
                    <MathLatex formula="F_g = m g = \rho_b V g" />
                  </li>
                  <li>
                    <strong>浮力：</strong>
                    <MathLatex formula="F_b = \rho_f g V_{\text{sub}}" />
                  </li>
                  <li>
                    <strong>水中阻力：</strong>
                    <MathLatex
                      formula="F_d = -\left(c \, f_{\text{sub}} + 0.5(1 - f_{\text{sub}})\right) v_y"
                    />
                    （完整流體阻力僅作用於沒入部分，空氣阻力在水面以上極小）
                  </li>
                  <li>
                    <strong>槽底正向力 / 視重：</strong>
                    當下沉物體靜止於槽底時，
                    <MathLatex formula="N = \max(0,\, F_g - F_b)" /> 會平衡向下的淨力，使
                    <MathLatex formula="F_{\text{net}} = 0" />。
                  </li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. 上浮、懸浮與下沉
                </h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>上浮</strong>
                    （<MathLatex formula="\rho_b < \rho_f" />）：物體震盪後在平衡位置穩定浮起，
                    平衡沒入比例為 <MathLatex formula="f_{\text{eq}} = \rho_b / \rho_f" />。
                  </li>
                  <li>
                    <strong>中性浮力（懸浮）</strong>
                    （<MathLatex formula="\rho_b = \rho_f" />）：完全沒入時
                    <MathLatex formula="F_b = F_g" />，阻力使速度歸零後可在任意深度靜止懸浮。
                  </li>
                  <li>
                    <strong>下沉</strong>
                    （<MathLatex formula="\rho_b > \rho_f" />）：重力大於最大浮力
                    <MathLatex formula="\rho_f V g" />，物體會沉降至水槽底部。
                  </li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  4. 力學能說明
                </h4>
                <p>
                  重力位能以水槽底部作為零位能面（<MathLatex formula="U = m g (y - y_{\text{floor}})" />），
                  動能為 <MathLatex formula="K = \frac{1}{2} m v_y^2" />。
                  由於流體浮力與阻力對物體作外功，總力學能
                  <MathLatex formula="E = K + U" /> 會隨震盪衰減至平衡而減少。
                </p>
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
                      href="https://polyfork.dev/asset/timber-crate-ba0739"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Timber Crate</a
                    >
                    by Polyfork (588 tris)
                  </li>
                  <li>
                    <a
                      href="https://polyfork.dev/asset/oak-barrel-b65311"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Oak Barrel</a
                    >
                    by Polyfork (666 tris)
                  </li>
                  <li>
                    <a
                      href="https://polyfork.dev/asset/mooring-buoy-41c141"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Mooring Buoy</a
                    >
                    by Polyfork (1,130 tris)
                  </li>
                  <li>
                    <a
                      href="https://polyfork.dev/asset/rubber-duck-e41831"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Rubber Duck</a
                    >
                    by Polyfork (600 tris)
                  </li>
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
                      href="https://polyfork.dev/asset/admiralty-anchor-bd6882"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Admiralty Anchor</a
                    >
                    by Polyfork (560 tris)
                  </li>
                  <li>
                    <a
                      href="https://polyfork.dev/asset/lifebuoy-on-a-post-57421b"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Lifebuoy on a Post</a
                    >
                    by Polyfork (837 tris)
                  </li>
                  <li>
                    <a
                      href="https://polyfork.dev/asset/mooring-bollard-2d4bc9"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Mooring Bollard</a
                    >
                    by Polyfork (770 tris)
                  </li>
                  <li>
                    <a
                      href="https://polyfork.dev/asset/pier-rope-railing-616f5d"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Pier Rope Railing</a
                    >
                    by Polyfork (598 tris)
                  </li>
                  <li>
                    <a
                      href="https://polyfork.dev/asset/dive-marker-buoy-21beb7"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="link"
                      >Dive Marker Buoy</a
                    >
                    by Polyfork (514 tris)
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

    <!-- Draggable Divider (Desktop only) -->
    <div
      class="hidden lg:flex w-2 bg-base-300 hover:bg-primary cursor-col-resize items-center justify-center transition-colors z-20 select-none shrink-0"
      :title="ui.dragResizeTitle"
      @mousedown="startResize"
    >
      <div class="w-1 h-8 bg-base-content/25 rounded"></div>
    </div>

    <!-- Right (Desktop) / Bottom Tabbed (Mobile): Sidebar -->
    <div
      class="flex flex-col w-full lg:h-full lg:w-[var(--sidebar-w)] lg:min-w-[260px] bg-base-100 lg:border-l border-t lg:border-t-0 border-base-300 shadow-xl z-10 shrink-0"
      :style="{ '--sidebar-w': sidebarWidth + 'px' }"
    >
      <div
        class="p-3 sm:p-4 border-b border-base-300 bg-base-200 flex items-center justify-between gap-2"
      >
        <h1 class="text-base sm:text-lg font-bold flex items-center gap-2 truncate">
          <Icon name="lucide:sliders-horizontal" class="h-5 w-5 text-primary shrink-0" />
          <span class="truncate">{{ ui.sidebarTitle }}</span>
        </h1>
        <button
          class="btn btn-ghost btn-sm lg:btn-xs shrink-0"
          :title="ui.resetCameraTitle"
          @click="resetCameraView"
        >
          <Icon name="lucide:camera" class="h-4 w-4" />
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

      <div class="flex-grow lg:overflow-y-auto p-2 sm:p-3 lg:p-2 space-y-2">
        <!-- PANEL 1: Control Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 border border-base-300 rounded-box"
          :class="activeMobileTab === 'control' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-base font-semibold items-center gap-2">
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Action Buttons -->
            <div class="flex flex-col gap-2">
              <div class="grid grid-cols-2 gap-2">
                <button
                  class="btn btn-success btn-sm"
                  @click="startSimulation"
                  :disabled="isRunning && !isPaused"
                >
                  <Icon name="lucide:play" class="h-4 w-4" />
                  {{ ui.start }}
                </button>
                <button class="btn btn-error btn-sm" @click="resetSimulation">
                  <Icon name="lucide:rotate-ccw" class="h-4 w-4" />
                  {{ ui.restart }}
                </button>
              </div>
              <button
                class="btn btn-warning btn-sm w-full"
                @click="togglePause"
                :disabled="!isRunning"
              >
                <Icon
                  :name="isPaused ? 'lucide:play' : 'lucide:pause'"
                  class="h-4 w-4"
                />
                {{ isPaused ? ui.resume : ui.pause }}
              </button>
            </div>

            <div class="divider my-0.5 text-xs font-semibold opacity-70">
              {{ ui.testObject }}
            </div>

            <!-- Object Selector -->
            <div class="form-control w-full">
              <select
                v-model="params.objectType"
                class="select select-bordered select-sm lg:select-xs w-full"
                @change="onObjectTypeChange"
              >
                <option
                  v-for="opt in OBJECT_OPTIONS"
                  :key="opt.id"
                  :value="opt.id"
                >
                  {{ getObjectLabel(opt.id) }} ({{ ui.defaultLabel }} {{ opt.defaultDensity }} kg/m³)
                </option>
              </select>
            </div>

            <!-- Object Density -->
            <div class="form-control w-full">
              <label class="label py-0.5">
                <span class="label-text text-xs">{{ ui.objectDensity }} (ρ<sub>b</sub>)</span>
                <span class="label-text-alt font-mono font-bold text-xs"
                  >{{ params.blockDensity }} kg/m³</span
                >
              </label>
              <input
                v-model.number="params.blockDensity"
                type="range"
                min="100"
                max="8000"
                step="10"
                class="range range-secondary range-sm lg:range-xs"
                @input="onParamChange"
              />
            </div>

            <!-- Object Volume -->
            <div class="form-control w-full">
              <label class="label py-0.5">
                <span class="label-text text-xs">{{ ui.objectVolume }} (V)</span>
                <span class="label-text-alt font-mono font-bold text-xs"
                  >{{ params.volume.toFixed(1) }} m³ ({{
                    objectMass.toFixed(0)
                  }}
                  kg)</span
                >
              </label>
              <input
                v-model.number="params.volume"
                type="range"
                min="0.2"
                max="2.0"
                step="0.1"
                class="range range-accent range-sm lg:range-xs"
                @input="onVolumeChange"
              />
            </div>

            <!-- Initial Height -->
            <div class="form-control w-full">
              <label class="label py-0.5">
                <span class="label-text text-xs">{{ ui.initialHeight }} (y<sub>0</sub>)</span>
                <span class="label-text-alt font-mono font-bold text-xs"
                  >{{ params.initialHeight.toFixed(1) }} m</span
                >
              </label>
              <input
                v-model.number="params.initialHeight"
                type="range"
                min="-2.2"
                max="3.0"
                step="0.1"
                class="range range-sm lg:range-xs"
                @input="onParamChange"
              />
            </div>

            <div class="divider my-0.5 text-xs font-semibold opacity-70">
              {{ ui.fluidAndEnv }}
            </div>

            <!-- Fluid Density -->
            <div class="form-control w-full">
              <label class="label py-0.5">
                <span class="label-text text-xs">{{ ui.fluidDensity }} (ρ<sub>f</sub>)</span>
                <span class="label-text-alt font-mono font-bold text-xs"
                  >{{ params.fluidDensity }} kg/m³</span
                >
              </label>
              <input
                v-model.number="params.fluidDensity"
                type="range"
                min="500"
                max="2500"
                step="10"
                class="range range-info range-sm lg:range-xs"
                @input="onFluidChange"
              />
              <div class="grid grid-cols-4 gap-1 mt-1.5">
                <button
                  v-for="preset in FLUID_PRESETS"
                  :key="preset.label"
                  class="btn btn-xs h-7 lg:h-6 min-h-0"
                  :class="
                    Math.abs(params.fluidDensity - preset.density) < 5
                      ? 'btn-info'
                      : 'btn-outline'
                  "
                  @click="setFluidPreset(preset.density)"
                >
                  {{ getFluidLabel(preset.label) }}
                </button>
              </div>
            </div>

            <!-- Drag Coefficient -->
            <div class="form-control w-full">
              <label class="label py-0.5">
                <span class="label-text text-xs">{{ ui.dragCoeff }} (c)</span>
                <span class="label-text-alt font-mono font-bold text-xs"
                  >{{ params.dragCoeff }} N·s/m</span
                >
              </label>
              <input
                v-model.number="params.dragCoeff"
                type="range"
                min="50"
                max="1500"
                step="25"
                class="range range-primary range-sm lg:range-xs"
                @input="onParamChange"
              />
            </div>

            <!-- Gravity -->
            <div class="form-control w-full">
              <label class="label py-0.5">
                <span class="label-text text-xs">{{ ui.gravity }} (g)</span>
                <span class="label-text-alt font-mono font-bold text-xs"
                  >{{ params.gravity.toFixed(2) }} m/s²</span
                >
              </label>
              <input
                v-model.number="params.gravity"
                type="range"
                min="1"
                max="25"
                step="0.1"
                class="range range-sm lg:range-xs range-warning"
                @input="onParamChange"
              />
              <div class="flex gap-1 mt-1.5">
                <button
                  class="btn btn-xs h-7 lg:h-6 min-h-0 flex-1"
                  :class="
                    Math.abs(params.gravity - 9.81) < 0.05
                      ? 'btn-warning'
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
                      ? 'btn-warning'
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
                      ? 'btn-warning'
                      : 'btn-outline'
                  "
                  @click="setGravity(1.62)"
                >
                  {{ ui.moon }}
                </button>
              </div>
            </div>

            <!-- Equilibrium Prediction Banner -->
            <div
              class="rounded-lg px-3 py-2 text-xs flex items-start gap-2 border"
              :class="
                buoyancyRegime === 'float'
                  ? 'bg-success/10 text-success border-success/30'
                  : buoyancyRegime === 'neutral'
                    ? 'bg-warning/10 text-warning border-warning/30'
                    : 'bg-error/10 text-error border-error/30'
              "
            >
              <Icon
                :name="
                  buoyancyRegime === 'float'
                    ? 'lucide:arrow-up-from-line'
                    : buoyancyRegime === 'neutral'
                      ? 'lucide:equal'
                      : 'lucide:arrow-down-to-line'
                "
                class="h-4 w-4 shrink-0 mt-0.5"
              />
              <span class="leading-snug">{{ regimeSummaryText }}</span>
            </div>
          </div>
        </div>

        <!-- PANEL 2: Chart Panel (Live Real-Time) -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 border border-base-300 rounded-box"
          :class="activeMobileTab === 'chart' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-base font-semibold items-center gap-2">
            <Icon name="lucide:line-chart" class="h-4 w-4 text-secondary" />
            {{ ui.analysisCharts }}
          </div>
          <div class="collapse-content pt-3 lg:pt-1">
            <div class="form-control w-full mb-2">
              <label class="label py-0.5">
                <span class="label-text text-xs">{{ ui.plotVariable }}</span>
              </label>
              <select
                v-model="chartConfig.variable"
                class="select select-bordered select-sm lg:select-xs w-full"
                @change="updateChart"
              >
                <option value="position">{{ ui.optPosition }}</option>
                <option value="velocity">{{ ui.optVelocity }}</option>
                <option value="forces">{{ ui.optForces }}</option>
                <option value="submerged">{{ ui.optSubmerged }}</option>
                <option value="energy">{{ ui.optEnergy }}</option>
              </select>
            </div>

            <div
              class="w-full h-60 sm:h-64 lg:h-52 bg-white rounded-lg p-1.5 mb-2 border border-base-300"
            >
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <button
              class="btn btn-secondary btn-sm lg:btn-xs w-full"
              :disabled="logs.length === 0"
              @click="exportChartCSV"
            >
              <Icon name="lucide:download" class="h-3.5 w-3.5" />
              {{ ui.exportChartCsv }}
            </button>
          </div>
        </div>

        <!-- PANEL 3: Live Data Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 border border-base-300 rounded-box"
          :class="activeMobileTab === 'data' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-base font-semibold items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.liveData }}
          </div>
          <div class="collapse-content pt-3 lg:pt-1">
            <div class="overflow-x-auto">
              <table class="table table-xs w-full">
                <tbody>
                  <tr>
                    <td class="font-semibold">{{ ui.rowTime }}</td>
                    <td class="font-mono text-right">{{ liveData.t }} s</td>
                  </tr>
                  <tr>
                    <td class="font-semibold">{{ ui.rowCenterY }}</td>
                    <td class="font-mono text-right">{{ liveData.y }} m</td>
                  </tr>
                  <tr>
                    <td class="font-semibold">{{ ui.rowVelocity }} (v<sub>y</sub>)</td>
                    <td class="font-mono text-right">{{ liveData.vy }} m/s</td>
                  </tr>
                  <tr>
                    <td class="font-semibold">{{ ui.rowAccel }} (a<sub>y</sub>)</td>
                    <td class="font-mono text-right">{{ liveData.ay }} m/s²</td>
                  </tr>
                  <tr>
                    <td class="font-semibold">{{ ui.rowSubmergedVol }} (V<sub>sub</sub>)</td>
                    <td class="font-mono text-right">
                      {{ liveData.vSub }} m³ ({{ liveData.submergedPct }}%)
                    </td>
                  </tr>
                  <tr class="text-error">
                    <td class="font-semibold">{{ ui.rowWeight }} (F<sub>g</sub>)</td>
                    <td class="font-mono text-right">{{ liveData.fg }} N</td>
                  </tr>
                  <tr class="text-info">
                    <td class="font-semibold">{{ ui.rowBuoyancy }} (F<sub>b</sub>)</td>
                    <td class="font-mono text-right">{{ liveData.fb }} N</td>
                  </tr>
                  <tr class="text-warning">
                    <td class="font-semibold">{{ ui.rowDrag }} (F<sub>d</sub>)</td>
                    <td class="font-mono text-right">{{ liveData.fd }} N</td>
                  </tr>
                  <tr class="text-success">
                    <td class="font-semibold">{{ ui.rowNormal }} / W<sub>app</sub></td>
                    <td class="font-mono text-right">{{ liveData.normal }} N</td>
                  </tr>
                  <tr class="font-bold">
                    <td>{{ ui.rowNetForce }} (F<sub>net</sub>)</td>
                    <td class="font-mono text-right">{{ liveData.fnet }} N</td>
                  </tr>
                  <tr>
                    <td class="font-semibold">{{ ui.rowKe }}</td>
                    <td class="font-mono text-right">{{ liveData.ke }} J</td>
                  </tr>
                  <tr>
                    <td class="font-semibold">{{ ui.rowPe }}</td>
                    <td class="font-mono text-right">{{ liveData.pe }} J</td>
                  </tr>
                  <tr>
                    <td class="font-semibold">{{ ui.rowTotalE }}</td>
                    <td class="font-mono text-right">{{ liveData.eTotal }} J</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <button
              class="btn btn-outline btn-sm lg:btn-xs w-full mt-3"
              :disabled="logs.length === 0"
              @click="exportLogsToCSV"
            >
              <Icon name="lucide:download" class="h-4 w-4" />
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
  ref,
  reactive,
  computed,
  watch,
  onMounted,
  onBeforeUnmount,
  shallowRef,
  nextTick,
} from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as CANNON from "cannon-es";
import { Chart, registerables } from "chart.js";
import {
  usePolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

if (import.meta.client) {
  Chart.register(...registerables);
}

// --- Types & Constants ---
type TestObjectId =
  | "crate"
  | "barrel"
  | "buoy"
  | "duck"
  | "cannonball"
  | "anchor";

interface TestObjectOption {
  id: TestObjectId;
  label: string;
  modelUrl: string;
  baseHeight: number; // height at V = 1.0 m³
  defaultDensity: number;
  rotationY: number;
  fallbackColor: number;
  isSphere?: boolean;
}

interface LogEntry {
  time: number;
  position: number;
  eqHeight: number | null;
  velocity: number;
  acceleration: number;
  vSub: number;
  submergedPct: number;
  fg: number;
  fb: number;
  fd: number;
  normal: number;
  fnet: number;
  ke: number;
  pe: number;
  eTotal: number;
}

const FIXED_DT = 1 / 60;
const SUB_STEPS = 4;
const WATER_SURFACE_Y = 0;
const TANK_WIDTH = 5.0;
const TANK_DEPTH = 5.0;
const TANK_FLOOR_Y = -3.2;
const DECK_Y = 0.25;
const CHART_UPDATE_INTERVAL = 4;
const MAX_CHART_POINTS = 400;

const DEFAULT_CAMERA_POS = new THREE.Vector3(6.4, 2.7, 9.6);
const DEFAULT_CAMERA_TARGET = new THREE.Vector3(0, -0.55, 0);

const OBJECT_OPTIONS: TestObjectOption[] = [
  {
    id: "crate",
    label: "Timber Crate",
    modelUrl: "/models/polyfork/timber-crate.glb",
    baseHeight: 1.0,
    defaultDensity: 550,
    rotationY: 0,
    fallbackColor: 0xb67a45,
  },
  {
    id: "barrel",
    label: "Oak Barrel",
    modelUrl: "/models/polyfork/oak-barrel.glb",
    baseHeight: 1.25,
    defaultDensity: 650,
    rotationY: 0,
    fallbackColor: 0x8f562e,
  },
  {
    id: "buoy",
    label: "Mooring Buoy",
    modelUrl: "/models/polyfork/mooring-buoy.glb",
    baseHeight: 1.45,
    defaultDensity: 400,
    rotationY: 0,
    fallbackColor: 0xd9483b,
  },
  {
    id: "duck",
    label: "Rubber Duck",
    modelUrl: "/models/polyfork/rubber-duck.glb",
    baseHeight: 0.95,
    defaultDensity: 300,
    rotationY: 0,
    fallbackColor: 0xf4c430,
  },
  {
    id: "cannonball",
    label: "Iron Cannonball",
    modelUrl: "/models/polyfork/cannonball.glb",
    baseHeight: 1.0,
    defaultDensity: 7870,
    rotationY: 0,
    fallbackColor: 0x3f464e,
    isSphere: true,
  },
  {
    id: "anchor",
    label: "Admiralty Anchor",
    modelUrl: "/models/polyfork/admiralty-anchor.glb",
    baseHeight: 1.45,
    defaultDensity: 2600,
    rotationY: 0,
    fallbackColor: 0x4b5563,
  },
];

const FLUID_PRESETS = [
  { label: "Oil", density: 800 },
  { label: "Water", density: 1000 },
  { label: "Sea", density: 1025 },
  { label: "Brine", density: 1240 },
];

// --- Refs & Reactive State ---
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");
const ui = computed(() =>
  isZh.value
    ? {
        loadingAssets: "正在載入低多邊形 3D 模型...",
        assetFallback: "部分 3D 模型載入失敗，已改用替代幾何模型。",
        hudTitle: "浮力與阿基米德實驗室",
        statusLabel: "狀態",
        statusReady: "準備中",
        statusPaused: "已暫停",
        statusRunning: "模擬中",
        hudTime: "時間",
        hudCenterY: "中心高度 y",
        hudSubmerged: "沒入比例",
        hudRatio: "密度比",
        toggleForcesTitle: "切換受力向量",
        forces: "受力",
        toggleTargetTitle: "切換平衡位置標記",
        target: "目標",
        helpTitle: "物理解說",
        legendWeight: "重量",
        legendBuoyancy: "浮力",
        legendDrag: "阻力",
        legendNormal: "槽底正向力",
        modalTitle: "物理概念：浮力與阿基米德原理",
        gotIt: "了解！",
        close: "關閉",
        dragResizeTitle: "拖曳以調整側邊欄寬度",
        sidebarTitle: "設定與數據",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        resetCameraTitle: "重設相機視角",
        controlPanel: "控制面板",
        start: "開始",
        restart: "重新開始",
        resume: "繼續",
        pause: "暫停",
        testObject: "測試物體",
        defaultLabel: "預設",
        objectDensity: "物體密度",
        objectVolume: "物體體積",
        initialHeight: "初始高度",
        fluidAndEnv: "流體與環境",
        fluidDensity: "流體密度",
        dragCoeff: "流體阻力係數",
        gravity: "重力加速度",
        earth: "地球",
        mars: "火星",
        moon: "月球",
        analysisCharts: "分析圖表",
        plotVariable: "繪圖變數",
        optPosition: "位置 y 與平衡位置對時間 (m vs s)",
        optVelocity: "垂直速度 v 對時間 (m/s vs s)",
        optForces: "受力 Fg / Fb / Fd / Fnet 對時間 (N vs s)",
        optSubmerged: "沒入比例對時間 (% vs s)",
        optEnergy: "能量 K / U / E 對時間 (J vs s)",
        exportChartCsv: "匯出圖表資料 (CSV)",
        liveData: "即時數據",
        rowTime: "時間 (t)",
        rowCenterY: "中心位置 (y)",
        rowVelocity: "速度",
        rowAccel: "加速度",
        rowSubmergedVol: "沒入體積",
        rowWeight: "重量",
        rowBuoyancy: "浮力",
        rowDrag: "阻力",
        rowNormal: "槽底正向力",
        rowNetForce: "合力",
        rowKe: "動能 (K)",
        rowPe: "位能 (U)",
        rowTotalE: "力學能 (E)",
        exportSimCsv: "匯出模擬數據 (CSV)",
        chartTimeAxis: "時間 t (s)",
        chartValueAxis: "數值",
        chartPosYAxis: "中心位置 y (m)",
        chartWaterline: "水面 (0 m)",
        chartEqLine: "平衡位置 y_eq (m)",
        chartVelYAxis: "速度 v_y (m/s)",
        chartForceAxis: "力 (N)",
        chartSubAxis: "沒入比例 (%)",
        chartSubLabel: "沒入比例 (%)",
        chartEnergyAxis: "能量 (J)",
      }
    : {
        loadingAssets: "Loading low-poly 3D assets...",
        assetFallback: "Some 3D models failed to load; using fallback geometry.",
        hudTitle: "Buoyancy & Archimedes Lab",
        statusLabel: "Status",
        statusReady: "READY",
        statusPaused: "PAUSED",
        statusRunning: "RUNNING",
        hudTime: "Time",
        hudCenterY: "Center y",
        hudSubmerged: "Submerged",
        hudRatio: "Ratio",
        toggleForcesTitle: "Toggle Force Vectors",
        forces: "Forces",
        toggleTargetTitle: "Toggle Equilibrium Marker",
        target: "Target",
        helpTitle: "Physics Explanation",
        legendWeight: "Weight",
        legendBuoyancy: "Buoyancy",
        legendDrag: "Drag",
        legendNormal: "Floor Normal",
        modalTitle: "Physics Concepts: Buoyancy & Archimedes' Principle",
        gotIt: "Got it!",
        close: "close",
        dragResizeTitle: "Drag to resize sidebar",
        sidebarTitle: "Settings & Data",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        resetCameraTitle: "Reset camera view",
        controlPanel: "Control Panel",
        start: "Start",
        restart: "Restart",
        resume: "Resume",
        pause: "Pause",
        testObject: "Test Object",
        defaultLabel: "default",
        objectDensity: "Object Density",
        objectVolume: "Object Volume",
        initialHeight: "Initial Height",
        fluidAndEnv: "Fluid & Environment",
        fluidDensity: "Fluid Density",
        dragCoeff: "Fluid Drag Coeff",
        gravity: "Gravity",
        earth: "Earth",
        mars: "Mars",
        moon: "Moon",
        analysisCharts: "Analysis Charts",
        plotVariable: "Plot Variable",
        optPosition: "Position y & Equilibrium vs Time (m vs s)",
        optVelocity: "Vertical Velocity v vs Time (m/s vs s)",
        optForces: "Forces Fg / Fb / Fd / Fnet vs Time (N vs s)",
        optSubmerged: "Submerged Fraction vs Time (% vs s)",
        optEnergy: "Energy K / U / E vs Time (J vs s)",
        exportChartCsv: "Export Chart Data (CSV)",
        liveData: "Live Data",
        rowTime: "Time (t)",
        rowCenterY: "Center Position (y)",
        rowVelocity: "Velocity",
        rowAccel: "Acceleration",
        rowSubmergedVol: "Submerged Volume",
        rowWeight: "Weight",
        rowBuoyancy: "Buoyancy",
        rowDrag: "Drag",
        rowNormal: "Floor Normal",
        rowNetForce: "Net Force",
        rowKe: "Kinetic Energy (K)",
        rowPe: "Potential Energy (U)",
        rowTotalE: "Mechanical Energy (E)",
        exportSimCsv: "Export Simulation Data (CSV)",
        chartTimeAxis: "Time t (s)",
        chartValueAxis: "Value",
        chartPosYAxis: "Center Position y (m)",
        chartWaterline: "Waterline (0 m)",
        chartEqLine: "Equilibrium y_eq (m)",
        chartVelYAxis: "Velocity v_y (m/s)",
        chartForceAxis: "Force (N)",
        chartSubAxis: "Submerged Fraction (%)",
        chartSubLabel: "Submerged (%)",
        chartEnergyAxis: "Energy (J)",
      }
);

function getObjectLabel(id: TestObjectId): string {
  if (!isZh.value) {
    return OBJECT_OPTIONS.find((o) => o.id === id)?.label ?? id;
  }
  const map: Record<TestObjectId, string> = {
    crate: "木箱",
    barrel: "橡木桶",
    buoy: "繫泊浮標",
    duck: "橡膠小鴨",
    cannonball: "鐵砲彈",
    anchor: "海軍錨",
  };
  return map[id];
}

function getFluidLabel(label: string): string {
  if (!isZh.value) return label;
  const map: Record<string, string> = {
    Oil: "油",
    Water: "淡水",
    Sea: "海水",
    Brine: "濃鹽水",
  };
  return map[label] ?? label;
}

const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

type MobilePanelTab = "control" | "chart" | "data";
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const isResizing = ref(false);
const isLoadingAssets = ref(true);
const assetLoadError = ref(false);
const showHelpModal = ref(false);
const showVectors = ref(true);
const showEqMarker = ref(true);

const isRunning = ref(false);
const isPaused = ref(false);
const simTime = ref(0);
let frameCounter = 0;

const params = reactive({
  objectType: "crate" as TestObjectId,
  fluidDensity: 1000,
  blockDensity: 550,
  volume: 1.0,
  initialHeight: 1.8,
  dragCoeff: 450,
  gravity: 9.81,
});

const liveData = reactive({
  t: "0.00",
  y: "1.800",
  vy: "0.000",
  ay: "0.000",
  vSub: "0.000",
  submergedPct: "0.0",
  fg: "0.0",
  fb: "0.0",
  fd: "0.0",
  normal: "0.0",
  fnet: "0.0",
  ke: "0.0",
  pe: "0.0",
  eTotal: "0.0",
});

const chartConfig = reactive({
  variable: "position" as
    | "position"
    | "velocity"
    | "forces"
    | "submerged"
    | "energy",
});

const logs = ref<LogEntry[]>([]);

// --- Derived Physics Computations ---
const activeOption = computed(
  () =>
    OBJECT_OPTIONS.find((o) => o.id === params.objectType) ??
    OBJECT_OPTIONS[0]!
);

const objectMass = computed(() => params.blockDensity * params.volume);

const activeObjectHeight = computed(() => {
  return activeOption.value.baseHeight * Math.cbrt(params.volume);
});

const buoyancyRegime = computed<"float" | "neutral" | "sink">(() => {
  const diff = params.blockDensity - params.fluidDensity;
  if (Math.abs(diff) < 1) return "neutral";
  return diff < 0 ? "float" : "sink";
});

function solveSphereCapFraction(targetFraction: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) * 0.5;
    const f = mid * mid * (3 - 2 * mid);
    if (f < targetFraction) lo = mid;
    else hi = mid;
  }
  return (lo + hi) * 0.5;
}

const equilibriumCenterY = computed<number | null>(() => {
  const H = activeObjectHeight.value;
  const minY = TANK_FLOOR_Y + H / 2;
  if (buoyancyRegime.value === "sink") return minY;
  if (buoyancyRegime.value === "neutral") return null;
  const frac = params.blockDensity / params.fluidDensity;
  const u = activeOption.value.isSphere
    ? solveSphereCapFraction(frac)
    : frac;
  const yEq = WATER_SURFACE_Y - H / 2 + u * H;
  return Math.max(minY, yEq);
});

const regimeSummaryText = computed(() => {
  const ratio = params.blockDensity / params.fluidDensity;
  if (buoyancyRegime.value === "float") {
    const yEq = equilibriumCenterY.value ?? 0;
    return isZh.value
      ? `上浮：沒入 ${(ratio * 100).toFixed(1)}%（平衡位置 y = ${yEq.toFixed(2)} m）`
      : `Floats: ${(ratio * 100).toFixed(1)}% submerged (eq. y = ${yEq.toFixed(2)} m)`;
  }
  if (buoyancyRegime.value === "neutral") {
    return isZh.value
      ? "中性浮力：速度歸零後將在水中懸浮。"
      : "Neutral buoyancy: hovers submerged when velocity reaches 0.";
  }
  const apparentWeight =
    (params.blockDensity - params.fluidDensity) *
    params.volume *
    params.gravity;
  return isZh.value
    ? `下沉：將沉至槽底（視重 W_app = ${apparentWeight.toFixed(0)} N）`
    : `Sinks: settles on tank floor (W_app = ${apparentWeight.toFixed(0)} N)`;
});

const simulationStatus = computed(() => {
  if (!isRunning.value) return ui.value.statusReady;
  if (isPaused.value) return ui.value.statusPaused;
  return ui.value.statusRunning;
});

const statusColorClass = computed(() => {
  if (!isRunning.value) return "text-sky-300";
  if (isPaused.value) return "text-amber-300";
  return "text-emerald-300";
});

// --- Polyfork Helper & Loaded Models ---
const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();
const loadedModels: NormalizedPolyforkModel[] = [];
const objectModels = new Map<TestObjectId, NormalizedPolyforkModel>();

// --- Three.js & Cannon-es Handles ---
const scene = shallowRef<THREE.Scene | null>(null);
const camera = shallowRef<THREE.PerspectiveCamera | null>(null);
const renderer = shallowRef<THREE.WebGLRenderer | null>(null);
const controls = shallowRef<OrbitControls | null>(null);

let world: CANNON.World | null = null;
let objectBody: CANNON.Body | null = null;
let tankFloorBody: CANNON.Body | null = null;
let activeHalfExtents = new CANNON.Vec3(0.5, 0.5, 0.5);

let activeVisualRoot: THREE.Group | null = null;
let waterVolumeMat: THREE.MeshPhysicalMaterial | null = null;
let waterSurfaceMesh: THREE.Mesh | null = null;
let waterSurfaceMat: THREE.MeshStandardMaterial | null = null;
let waterBasePositions: Float32Array | null = null;
let eqMarkerGroup: THREE.Group | null = null;
let arrowFg: THREE.ArrowHelper | null = null;
let arrowFb: THREE.ArrowHelper | null = null;
let arrowFd: THREE.ArrowHelper | null = null;
let arrowN: THREE.ArrowHelper | null = null;

// Ripple & splash state
let rippleRing: THREE.Mesh | null = null;
let rippleAge = 999;
let prevSubmergedFraction = 0;
interface Droplet {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}
const droplets: Droplet[] = [];
let dropletGeo: THREE.SphereGeometry | null = null;
let dropletMat: THREE.MeshStandardMaterial | null = null;

// Track runtime state for rendering & forces
let currentState = {
  position: params.initialHeight,
  velocity: 0,
  acceleration: 0,
  vSub: 0,
  submergedFraction: 0,
  fg: 0,
  fb: 0,
  fd: 0,
  normal: 0,
  fnet: 0,
  ke: 0,
  pe: 0,
  eTotal: 0,
};

let chartInstance: Chart | null = null;
let animationFrameId: number | null = null;
let waveTime = 0;
let lastWaterHitContact = false;

// Track extra procedural resources for clean disposal
const disposableTextures: THREE.Texture[] = [];
const disposableGeometries: THREE.BufferGeometry[] = [];
const disposableMaterials: THREE.Material[] = [];

watch(locale, () => {
  updateChart();
});

// --- Lifecycle ---
onMounted(async () => {
  if (!import.meta.client) return;
  initThree();
  initPhysics();
  initChart();
  window.addEventListener("resize", handleResize);
  window.addEventListener("mousemove", handleResizeMove);
  window.addEventListener("mouseup", stopResize);
  renderLoop();

  await loadPolyforkAssets();
  attachActiveObjectMesh();
  resetSimulation();
  isLoadingAssets.value = false;
});

onBeforeUnmount(() => {
  if (!import.meta.client) return;
  if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
  window.removeEventListener("resize", handleResize);
  window.removeEventListener("mousemove", handleResizeMove);
  window.removeEventListener("mouseup", stopResize);

  for (const m of loadedModels) m.dispose();
  loadedModels.length = 0;
  objectModels.clear();

  for (const t of disposableTextures) t.dispose();
  for (const g of disposableGeometries) g.dispose();
  for (const m of disposableMaterials) m.dispose();

  controls.value?.dispose();
  chartInstance?.destroy();
  renderer.value?.dispose();
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

// --- Sidebar Resizing ---
function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing.value = true;
}

function stopResize() {
  isResizing.value = false;
}

function handleResizeMove(e: MouseEvent) {
  if (!isResizing.value) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  const resizerWidth = 8;
  const maxSidebar = Math.min(
    MAX_SIDEBAR_WIDTH,
    window.innerWidth - MIN_CANVAS_WIDTH - resizerWidth
  );
  const nextWidth = Math.max(
    MIN_SIDEBAR_WIDTH,
    Math.min(maxSidebar, window.innerWidth - e.clientX)
  );
  sidebarWidth.value = nextWidth;
  nextTick(() => handleResize());
}

// --- Three.js Helpers ---
function createDepthRulerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f1f5f9";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Underwater tint below y = 0 (midway down texture if range is [-3.2, +3.2])
  ctx.fillStyle = "#dbeafe";
  ctx.fillRect(0, canvas.height / 2, canvas.width, canvas.height / 2);

  // Border
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);

  const yMin = -3.2;
  const yMax = 3.2;
  for (let y = -3.0; y <= 3.01; y += 0.25) {
    const t = (yMax - y) / (yMax - yMin);
    const py = t * canvas.height;
    const isMajor = Math.abs(y - Math.round(y)) < 0.01;
    const isZero = Math.abs(y) < 0.01;

    ctx.strokeStyle = isZero ? "#0284c7" : isMajor ? "#0f172a" : "#64748b";
    ctx.lineWidth = isZero ? 8 : isMajor ? 5 : 2;
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(isMajor ? 92 : 48, py);
    ctx.stroke();

    if (isMajor) {
      ctx.fillStyle = isZero ? "#0369a1" : "#0f172a";
      ctx.font = isZero
        ? "bold 36px monospace"
        : "bold 32px monospace";
      const label = isZero ? "0 m" : `${y > 0 ? "+" : ""}${y.toFixed(0)} m`;
      ctx.fillText(label, 102, py + 11);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  disposableTextures.push(tex);
  return tex;
}

function createTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#cfd8e3";
  ctx.fillRect(0, 0, 512, 512);

  const step = 64;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      ctx.fillStyle = ((x / step + y / step) % 2 === 0) ? "#e2e8f0" : "#d5e0eb";
      ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  disposableTextures.push(tex);
  return tex;
}

function createWoodDeckTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#9c724c";
  ctx.fillRect(0, 0, 512, 512);

  const plankCount = 8;
  const plankH = 512 / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const shade = i % 2 === 0 ? "#a97e55" : "#966d48";
    ctx.fillStyle = shade;
    ctx.fillRect(0, i * plankH + 2, 512, plankH - 4);
    ctx.fillStyle = "#6c4b30";
    ctx.fillRect(0, i * plankH, 512, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  disposableTextures.push(tex);
  return tex;
}

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  const width = canvasContainer.value.clientWidth || window.innerWidth - sidebarWidth.value;
  const height = canvasContainer.value.clientHeight || window.innerHeight;

  const sc = new THREE.Scene();
  sc.background = new THREE.Color(0xcde7f7);
  sc.fog = new THREE.Fog(0xcde7f7, 26, 72);
  scene.value = sc;

  const cam = new THREE.PerspectiveCamera(45, width / height, 0.1, 140);
  cam.position.copy(DEFAULT_CAMERA_POS);
  camera.value = cam;

  const ren = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  ren.setSize(width, height);
  ren.shadowMap.enabled = true;
  ren.shadowMap.type = THREE.PCFSoftShadowMap;
  ren.toneMapping = THREE.ACESFilmicToneMapping;
  ren.toneMappingExposure = 1.05;
  renderer.value = ren;

  // OrbitControls
  const ctrl = new OrbitControls(cam, ren.domElement);
  ctrl.enableDamping = true;
  ctrl.dampingFactor = 0.06;
  ctrl.maxDistance = 32;
  ctrl.minDistance = 4;
  ctrl.target.copy(DEFAULT_CAMERA_TARGET);
  ctrl.update();
  controls.value = ctrl;

  // Lighting
  const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x7c8a6e, 1.0);
  hemi.position.set(0, 20, 0);
  sc.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff6e5, 1.5);
  sun.position.set(8, 16, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 42;
  sun.shadow.camera.left = -12;
  sun.shadow.camera.right = 12;
  sun.shadow.camera.top = 12;
  sun.shadow.camera.bottom = -12;
  sun.shadow.bias = -0.0005;
  sc.add(sun);

  const fillLight = new THREE.DirectionalLight(0xbfe4ff, 0.45);
  fillLight.position.set(-10, 4, -8);
  sc.add(fillLight);

  // Build Harbor Pier & Recessed Tank
  buildTankAndPier(sc);

  // Active Object Root (syncs with cannon-es)
  activeVisualRoot = new THREE.Group();
  sc.add(activeVisualRoot);

  // Force Vectors
  arrowFg = new THREE.ArrowHelper(
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(0, 0, 0),
    1.2,
    0xef4444,
    0.26,
    0.16
  );
  arrowFb = new THREE.ArrowHelper(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0.45, 0, 0),
    1.2,
    0x0ea5e9,
    0.26,
    0.16
  );
  arrowFd = new THREE.ArrowHelper(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(-0.45, 0, 0),
    0.8,
    0xf59e0b,
    0.22,
    0.14
  );
  arrowN = new THREE.ArrowHelper(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, 0, 0.45),
    0.9,
    0x10b981,
    0.24,
    0.15
  );
  sc.add(arrowFg, arrowFb, arrowFd, arrowN);

  // Equilibrium dashed ring marker
  eqMarkerGroup = new THREE.Group();
  const eqPts = [
    new THREE.Vector3(-1.35, 0, -1.35),
    new THREE.Vector3(1.35, 0, -1.35),
    new THREE.Vector3(1.35, 0, 1.35),
    new THREE.Vector3(-1.35, 0, 1.35),
    new THREE.Vector3(-1.35, 0, -1.35),
  ];
  const eqGeo = new THREE.BufferGeometry().setFromPoints(eqPts);
  const eqMat = new THREE.LineDashedMaterial({
    color: 0x10b981,
    dashSize: 0.2,
    gapSize: 0.12,
    transparent: true,
    opacity: 0.9,
  });
  const eqLine = new THREE.Line(eqGeo, eqMat);
  eqLine.computeLineDistances();
  eqMarkerGroup.add(eqLine);
  disposableGeometries.push(eqGeo);
  disposableMaterials.push(eqMat);
  sc.add(eqMarkerGroup);

  // Ripple ring on waterline
  const ringGeo = new THREE.RingGeometry(0.45, 0.62, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  rippleRing = new THREE.Mesh(ringGeo, ringMat);
  rippleRing.position.y = WATER_SURFACE_Y + 0.02;
  disposableGeometries.push(ringGeo);
  disposableMaterials.push(ringMat);
  sc.add(rippleRing);

  // Splash droplet pool
  dropletGeo = new THREE.SphereGeometry(0.06, 8, 8);
  dropletMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.1,
    metalness: 0.0,
    transparent: true,
    opacity: 0.85,
  });
  disposableGeometries.push(dropletGeo);
  disposableMaterials.push(dropletMat);
  for (let i = 0; i < 16; i++) {
    const dm = new THREE.Mesh(dropletGeo, dropletMat);
    dm.visible = false;
    sc.add(dm);
    droplets.push({ mesh: dm, vel: new THREE.Vector3(), life: 0 });
  }
}

function buildTankAndPier(sc: THREE.Scene) {
  const halfW = TANK_WIDTH / 2;
  const halfD = TANK_DEPTH / 2;
  const tankH = 0.45 - TANK_FLOOR_Y; // from -3.2 up to +0.45

  // Outer harbor seabed
  const bedGeo = new THREE.PlaneGeometry(120, 120);
  bedGeo.rotateX(-Math.PI / 2);
  const bedMat = new THREE.MeshStandardMaterial({
    color: 0xaab9c2,
    roughness: 0.95,
  });
  const bed = new THREE.Mesh(bedGeo, bedMat);
  bed.position.y = TANK_FLOOR_Y - 0.35;
  bed.receiveShadow = true;
  sc.add(bed);
  disposableGeometries.push(bedGeo);
  disposableMaterials.push(bedMat);

  // Tank tiled interior floor
  const tileTex = createTileTexture();
  const floorGeo = new THREE.BoxGeometry(TANK_WIDTH + 0.25, 0.3, TANK_DEPTH + 0.25);
  const floorMat = new THREE.MeshStandardMaterial({
    map: tileTex,
    roughness: 0.5,
    metalness: 0.05,
  });
  const tankFloor = new THREE.Mesh(floorGeo, floorMat);
  tankFloor.position.set(0, TANK_FLOOR_Y - 0.15, 0);
  tankFloor.receiveShadow = true;
  sc.add(tankFloor);
  disposableGeometries.push(floorGeo);
  disposableMaterials.push(floorMat);

  // Tank back/left/right opaque structural walls? Better: clear glass walls with crisp metal corner mullions!
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.4,
    metalness: 0.65,
  });
  disposableMaterials.push(frameMat);

  const postGeo = new THREE.BoxGeometry(0.14, tankH, 0.14);
  disposableGeometries.push(postGeo);
  const corners = [
    [-halfW, -halfD],
    [halfW, -halfD],
    [-halfW, halfD],
    [halfW, halfD],
  ];
  for (const [cx, cz] of corners) {
    const post = new THREE.Mesh(postGeo, frameMat);
    post.position.set(cx!, TANK_FLOOR_Y + tankH / 2, cz!);
    post.castShadow = true;
    post.receiveShadow = true;
    sc.add(post);
  }

  // Rim frame along top of glass tank (y = 0.45)
  const rimBarX = new THREE.BoxGeometry(TANK_WIDTH + 0.16, 0.12, 0.16);
  const rimBarZ = new THREE.BoxGeometry(0.16, 0.12, TANK_DEPTH + 0.16);
  disposableGeometries.push(rimBarX, rimBarZ);
  for (const zPos of [-halfD, halfD]) {
    const bar = new THREE.Mesh(rimBarX, frameMat);
    bar.position.set(0, 0.45, zPos);
    sc.add(bar);
  }
  for (const xPos of [-halfW, halfW]) {
    const bar = new THREE.Mesh(rimBarZ, frameMat);
    bar.position.set(xPos, 0.45, 0);
    sc.add(bar);
  }

  // Glass panels (front, back, left, right)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6f7ff,
    roughness: 0.08,
    metalness: 0,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glassXGeo = new THREE.PlaneGeometry(TANK_WIDTH, tankH);
  const glassZGeo = new THREE.PlaneGeometry(TANK_DEPTH, tankH);
  disposableGeometries.push(glassXGeo, glassZGeo);
  disposableMaterials.push(glassMat);

  const frontGlass = new THREE.Mesh(glassXGeo, glassMat);
  frontGlass.position.set(0, TANK_FLOOR_Y + tankH / 2, halfD);
  const backGlass = new THREE.Mesh(glassXGeo, glassMat);
  backGlass.position.set(0, TANK_FLOOR_Y + tankH / 2, -halfD);
  const leftGlass = new THREE.Mesh(glassZGeo, glassMat);
  leftGlass.position.set(-halfW, TANK_FLOOR_Y + tankH / 2, 0);
  leftGlass.rotation.y = Math.PI / 2;
  const rightGlass = new THREE.Mesh(glassZGeo, glassMat);
  rightGlass.position.set(halfW, TANK_FLOOR_Y + tankH / 2, 0);
  rightGlass.rotation.y = Math.PI / 2;
  sc.add(frontGlass, backGlass, leftGlass, rightGlass);

  // Depth Ruler Board inside back-right wall (spans y = -3.2 to +3.2)
  const rulerTex = createDepthRulerTexture();
  const rulerGeo = new THREE.PlaneGeometry(0.9, 6.4);
  const rulerMat = new THREE.MeshStandardMaterial({
    map: rulerTex,
    roughness: 0.6,
  });
  const ruler = new THREE.Mesh(rulerGeo, rulerMat);
  ruler.position.set(halfW - 0.55, 0, -halfD + 0.04);
  sc.add(ruler);
  disposableGeometries.push(rulerGeo);
  disposableMaterials.push(rulerMat);

  // Subtle depth measurement pole holding ruler
  const poleGeo = new THREE.BoxGeometry(0.08, 6.6, 0.08);
  const pole = new THREE.Mesh(poleGeo, frameMat);
  pole.position.set(halfW - 0.12, 0.05, -halfD + 0.04);
  sc.add(pole);
  disposableGeometries.push(poleGeo);

  // Water Volume (semi-transparent box below y = 0)
  const waterVolH = WATER_SURFACE_Y - TANK_FLOOR_Y;
  const waterVolGeo = new THREE.BoxGeometry(
    TANK_WIDTH - 0.04,
    waterVolH,
    TANK_DEPTH - 0.04
  );
  waterVolumeMat = new THREE.MeshPhysicalMaterial({
    color: 0x0ea5e9,
    roughness: 0.15,
    metalness: 0.0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const waterVol = new THREE.Mesh(waterVolGeo, waterVolumeMat);
  waterVol.position.set(0, TANK_FLOOR_Y + waterVolH / 2, 0);
  waterVol.renderOrder = 2;
  sc.add(waterVol);
  disposableGeometries.push(waterVolGeo);
  disposableMaterials.push(waterVolumeMat);

  // Animated Water Surface Plane (crisp waves visible from both above & below)
  const surfaceGeo = new THREE.PlaneGeometry(
    TANK_WIDTH - 0.04,
    TANK_DEPTH - 0.04,
    24,
    24
  );
  surfaceGeo.rotateX(-Math.PI / 2);
  waterBasePositions = new Float32Array(
    surfaceGeo.attributes.position!.array
  );
  waterSurfaceMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.12,
    metalness: 0.18,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  waterSurfaceMesh = new THREE.Mesh(surfaceGeo, waterSurfaceMat);
  waterSurfaceMesh.position.y = WATER_SURFACE_Y;
  waterSurfaceMesh.renderOrder = 3;
  sc.add(waterSurfaceMesh);
  disposableGeometries.push(surfaceGeo);
  disposableMaterials.push(waterSurfaceMat);

  // Wooden Pier Deck surrounding back, left, and right sides
  const woodTex = createWoodDeckTexture();
  const deckMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.78,
    metalness: 0.04,
  });
  disposableMaterials.push(deckMat);

  const deckThick = 0.28;
  const backDeckGeo = new THREE.BoxGeometry(15.0, deckThick, 5.2);
  const backDeck = new THREE.Mesh(backDeckGeo, deckMat);
  backDeck.position.set(0, DECK_Y - deckThick / 2, -halfD - 2.6);
  backDeck.receiveShadow = true;
  backDeck.castShadow = true;

  const sideDeckGeo = new THREE.BoxGeometry(5.0, deckThick, TANK_DEPTH);
  const leftDeck = new THREE.Mesh(sideDeckGeo, deckMat);
  leftDeck.position.set(-halfW - 2.5, DECK_Y - deckThick / 2, 0);
  leftDeck.receiveShadow = true;
  leftDeck.castShadow = true;

  const rightDeck = new THREE.Mesh(sideDeckGeo, deckMat);
  rightDeck.position.set(halfW + 2.5, DECK_Y - deckThick / 2, 0);
  rightDeck.receiveShadow = true;
  rightDeck.castShadow = true;

  sc.add(backDeck, leftDeck, rightDeck);
  disposableGeometries.push(backDeckGeo, sideDeckGeo);

  // Timber Pilings supporting the pier deck
  const pilingGeo = new THREE.CylinderGeometry(0.2, 0.22, DECK_Y - (TANK_FLOOR_Y - 0.35), 10);
  const pilingMat = new THREE.MeshStandardMaterial({
    color: 0x5f432b,
    roughness: 0.9,
  });
  disposableGeometries.push(pilingGeo);
  disposableMaterials.push(pilingMat);

  const pilingCoords: [number, number][] = [
    [-7.1, -7.3],
    [-3.5, -7.3],
    [0, -7.3],
    [3.5, -7.3],
    [7.1, -7.3],
    [-7.1, -2.5],
    [-7.1, 2.2],
    [7.1, -2.5],
    [7.1, 2.2],
  ];
  for (const [px, pz] of pilingCoords) {
    const piling = new THREE.Mesh(pilingGeo, pilingMat);
    piling.position.set(px, (DECK_Y + TANK_FLOOR_Y - 0.35) / 2, pz);
    piling.castShadow = true;
    piling.receiveShadow = true;
    sc.add(piling);
  }

  // Green grassy embankment behind the pier for background trees
  const bankGeo = new THREE.BoxGeometry(36, 0.9, 10);
  const bankMat = new THREE.MeshStandardMaterial({
    color: 0x6c9a5e,
    roughness: 0.95,
  });
  const bank = new THREE.Mesh(bankGeo, bankMat);
  bank.position.set(0, -0.15, -12.8);
  bank.receiveShadow = true;
  sc.add(bank);
  disposableGeometries.push(bankGeo);
  disposableMaterials.push(bankMat);

  // Distant subtle ocean plane outside pier
  const seaGeo = new THREE.PlaneGeometry(120, 120);
  seaGeo.rotateX(-Math.PI / 2);
  const seaMat = new THREE.MeshStandardMaterial({
    color: 0x60a5c8,
    roughness: 0.45,
    metalness: 0.15,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  // Cut out a ring? No — place distant harbor horizon strip behind the pier
  const seaBack = new THREE.Mesh(new THREE.PlaneGeometry(120, 50), seaMat);
  seaBack.rotation.x = -Math.PI / 2;
  seaBack.position.set(0, TANK_FLOOR_Y - 0.2, -40);
  sc.add(seaBack);
  disposableGeometries.push(seaGeo, seaBack.geometry);
  disposableMaterials.push(seaMat);

  updateFluidAppearance();
}

function updateFluidAppearance() {
  if (!waterVolumeMat || !waterSurfaceMat) return;
  const d = params.fluidDensity;
  if (d <= 860) {
    // Oil: warm golden amber
    waterVolumeMat.color.setHex(0xd99b26);
    waterSurfaceMat.color.setHex(0xfbbf24);
    waterVolumeMat.opacity = 0.4;
  } else if (d <= 1015) {
    // Fresh water: bright crystal sky blue
    waterVolumeMat.color.setHex(0x0ea5e9);
    waterSurfaceMat.color.setHex(0x38bdf8);
    waterVolumeMat.opacity = 0.34;
  } else if (d <= 1120) {
    // Seawater: rich ocean teal
    waterVolumeMat.color.setHex(0x0284c7);
    waterSurfaceMat.color.setHex(0x06b6d4);
    waterVolumeMat.opacity = 0.42;
  } else if (d <= 1450) {
    // Brine / saturated salt: deep emerald-blue
    waterVolumeMat.color.setHex(0x0d9488);
    waterSurfaceMat.color.setHex(0x2dd4bf);
    waterVolumeMat.opacity = 0.46;
  } else {
    // Heavy viscous fluid / syrup: deep indigo-violet
    waterVolumeMat.color.setHex(0x4f46e5);
    waterSurfaceMat.color.setHex(0x818cf8);
    waterVolumeMat.opacity = 0.52;
  }
}

// --- Polyfork Asset Loading ---
async function loadPolyforkAssets() {
  const sc = scene.value;
  if (!sc) return;

  const objectJobs = OBJECT_OPTIONS.map((opt) =>
    loadPolyforkModel(opt.modelUrl, {
      targetHeight: opt.baseHeight,
      rotationY: opt.rotationY,
      alignBottomToZero: true,
    })
  );

  const propSpecs = [
    { key: "lifebuoy", url: "/models/polyfork/lifebuoy-on-a-post.glb", h: 1.75 },
    { key: "bollard", url: "/models/polyfork/mooring-bollard.glb", h: 0.72 },
    { key: "railing", url: "/models/polyfork/pier-rope-railing.glb", h: 0.95 },
    { key: "diveBuoy", url: "/models/polyfork/dive-marker-buoy.glb", h: 1.65 },
    { key: "lamp", url: "/models/polyfork/globe-lamp.glb", h: 2.55 },
    { key: "board", url: "/models/polyfork/teaching-board.glb", h: 1.85 },
    { key: "pine", url: "/models/polyfork/pine-tree.glb", h: 3.6 },
  ] as const;

  const propJobs = propSpecs.map((p) =>
    loadPolyforkModel(p.url, { targetHeight: p.h, alignBottomToZero: true })
  );

  const results = await Promise.allSettled([...objectJobs, ...propJobs]);

  // Register test objects (with fallback)
  OBJECT_OPTIONS.forEach((opt, idx) => {
    const res = results[idx]!;
    let model: NormalizedPolyforkModel;
    if (res.status === "fulfilled") {
      model = res.value;
    } else {
      assetLoadError.value = true;
      model = createFallbackModel(
        opt.baseHeight * 0.85,
        opt.baseHeight,
        opt.baseHeight * 0.85,
        opt.fallbackColor,
        true
      );
    }
    loadedModels.push(model);
    objectModels.set(opt.id, model);
  });

  // Helper to get loaded prop model
  const propMap = new Map<string, NormalizedPolyforkModel>();
  propSpecs.forEach((spec, idx) => {
    const res = results[OBJECT_OPTIONS.length + idx]!;
    if (res.status === "fulfilled") {
      loadedModels.push(res.value);
      propMap.set(spec.key, res.value);
    } else {
      assetLoadError.value = true;
    }
  });

  // Place harbor & lab props on pier deck (cloned for repeated items)
  const addClone = (
    key: string,
    x: number,
    y: number,
    z: number,
    rotY = 0,
    scale = 1
  ) => {
    const base = propMap.get(key);
    if (!base) return;
    const clone = base.object.clone();
    clone.position.set(x, y, z);
    clone.rotation.y = rotY;
    if (scale !== 1) clone.scale.setScalar(scale);
    sc.add(clone);
  };

  // Lifebuoy on right pier beside tank
  addClone("lifebuoy", 3.9, DECK_Y, 1.15, -Math.PI * 0.35);

  // Mooring bollards along pier front corners & back
  addClone("bollard", -4.1, DECK_Y, 1.8, Math.PI * 0.1);
  addClone("bollard", 4.1, DECK_Y, 1.8, -Math.PI * 0.2);
  addClone("bollard", -6.2, DECK_Y, -3.5, Math.PI * 0.5);
  addClone("bollard", 6.2, DECK_Y, -3.5, -Math.PI * 0.5);

  // Pier rope railings along rear edge
  addClone("railing", -5.2, DECK_Y, -7.45, 0);
  addClone("railing", 0, DECK_Y, -7.45, 0);
  addClone("railing", 5.2, DECK_Y, -7.45, 0);

  // Globe lamps lighting the deck
  addClone("lamp", -5.5, DECK_Y, -2.1, 0);
  addClone("lamp", 5.5, DECK_Y, -2.1, 0);

  // Teaching board on back-left pier
  addClone("board", -3.9, DECK_Y, -4.4, Math.PI * 0.22);

  // Dive marker buoy floating on far background deck corner (as reference prop)
  addClone("diveBuoy", 3.95, DECK_Y, -4.6, 0.4);

  // Decorative background pine trees on embankment
  const treePlacements: [number, number, number][] = [
    [-9.2, -10.8, 1.05],
    [-6.0, -11.6, 0.88],
    [-2.4, -12.4, 1.15],
    [2.6, -12.0, 0.95],
    [6.3, -11.4, 1.12],
    [9.4, -10.6, 0.9],
  ];
  for (const [tx, tz, ts] of treePlacements) {
    addClone("pine", tx, 0.3, tz, (tx * 1.7) % (Math.PI * 2), ts);
  }
}

function attachActiveObjectMesh() {
  if (!activeVisualRoot) return;
  while (activeVisualRoot.children.length > 0) {
    activeVisualRoot.remove(activeVisualRoot.children[0]!);
  }
  const base = objectModels.get(params.objectType);
  if (!base) return;

  const scaleFactor = Math.cbrt(params.volume);
  const clone = base.object.clone();
  clone.scale.setScalar(scaleFactor);
  activeVisualRoot.add(clone);
  activeVisualRoot.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(activeVisualRoot);
  const size = new THREE.Vector3();
  box.getSize(size);

  activeHalfExtents = new CANNON.Vec3(size.x / 2, size.y / 2, size.z / 2);
  rebuildPhysicsObjectShape();
}

// --- Cannon-es Physics ---
function initPhysics() {
  world = new CANNON.World();
  world.gravity.set(0, -params.gravity, 0);
  world.broadphase = new CANNON.NaiveBroadphase();
  (world.solver as CANNON.GSSolver).iterations = 10;

  // Static Tank Floor collider (top face at y = TANK_FLOOR_Y)
  const floorHalfH = 0.25;
  tankFloorBody = new CANNON.Body({
    mass: 0,
    shape: new CANNON.Box(
      new CANNON.Vec3(TANK_WIDTH / 2, floorHalfH, TANK_DEPTH / 2)
    ),
    position: new CANNON.Vec3(0, TANK_FLOOR_Y - floorHalfH, 0),
  });
  world.addBody(tankFloorBody);

  // Dynamic test object body
  objectBody = new CANNON.Body({
    mass: objectMass.value,
    position: new CANNON.Vec3(0, params.initialHeight, 0),
    linearDamping: 0,
    angularDamping: 1,
    fixedRotation: true,
  });
  objectBody.linearFactor.set(0, 1, 0);
  objectBody.angularFactor.set(0, 0, 0);
  objectBody.addShape(new CANNON.Box(new CANNON.Vec3(0.5, 0.5, 0.5)));

  objectBody.addEventListener("collide", () => {
    lastWaterHitContact = true;
  });

  world.addBody(objectBody);
}

function rebuildPhysicsObjectShape() {
  if (!objectBody) return;
  while (objectBody.shapes.length > 0) {
    objectBody.removeShape(objectBody.shapes[0]!);
  }
  if (activeOption.value.isSphere) {
    objectBody.addShape(new CANNON.Sphere(activeHalfExtents.y));
  } else {
    objectBody.addShape(
      new CANNON.Box(
        new CANNON.Vec3(
          activeHalfExtents.x,
          activeHalfExtents.y,
          activeHalfExtents.z
        )
      )
    );
  }
  objectBody.updateMassProperties();
  objectBody.updateBoundingRadius();
}

function computeSubmergedState(yCenter: number): {
  submergedFraction: number;
  vSub: number;
} {
  const H = activeHalfExtents.y * 2;
  const yBottom = yCenter - activeHalfExtents.y;
  const h = Math.max(0, Math.min(H, WATER_SURFACE_Y - yBottom));
  const u = H > 0 ? h / H : 0;
  const submergedFraction = activeOption.value.isSphere
    ? u * u * (3 - 2 * u)
    : u;
  return {
    submergedFraction,
    vSub: submergedFraction * params.volume,
  };
}

function evaluateForcesAtState(yCenter: number, vy: number) {
  const m = objectMass.value;
  const g = params.gravity;
  const { submergedFraction, vSub } = computeSubmergedState(yCenter);
  const fg = m * g; // positive magnitude downward
  const fb = params.fluidDensity * g * vSub; // positive upward
  const effDrag =
    params.dragCoeff * submergedFraction + 0.5 * (1 - submergedFraction);
  const fd = -effDrag * vy; // signed vertical

  const floorCenterY = TANK_FLOOR_Y + activeHalfExtents.y;
  const onFloor = yCenter <= floorCenterY + 0.008;
  let normal = 0;
  if (onFloor && vy <= 0.02 && fb + fd - fg <= 0) {
    normal = Math.max(0, fg - fb);
  }
  const fnet = fb + fd + normal - fg;
  const acceleration = fnet / m;

  return {
    submergedFraction,
    vSub,
    fg,
    fb,
    fd,
    normal,
    fnet,
    acceleration,
  };
}

function syncCurrentStateFromBody() {
  if (!objectBody) return;
  const floorCenterY = TANK_FLOOR_Y + activeHalfExtents.y;
  if (objectBody.position.y < floorCenterY) {
    objectBody.position.y = floorCenterY;
    if (objectBody.velocity.y < 0) objectBody.velocity.y = 0;
  }

  const y = objectBody.position.y;
  const vy = objectBody.velocity.y;
  const evalF = evaluateForcesAtState(y, vy);

  const m = objectMass.value;
  const ke = 0.5 * m * vy * vy;
  const pe = m * params.gravity * Math.max(0, y - TANK_FLOOR_Y);

  currentState = {
    position: y,
    velocity: vy,
    acceleration: evalF.acceleration,
    vSub: evalF.vSub,
    submergedFraction: evalF.submergedFraction,
    fg: evalF.fg,
    fb: evalF.fb,
    fd: evalF.fd,
    normal: evalF.normal,
    fnet: evalF.fnet,
    ke,
    pe,
    eTotal: ke + pe,
  };
}

function triggerSplash(speed: number) {
  rippleAge = 0;
  if (!dropletGeo || !dropletMat) return;
  const intensity = Math.min(2.2, Math.max(0.5, Math.abs(speed) * 0.45));
  for (const d of droplets) {
    const angle = Math.random() * Math.PI * 2;
    const rad = 0.4 + Math.random() * 0.4;
    d.mesh.position.set(
      Math.cos(angle) * rad,
      WATER_SURFACE_Y + 0.08,
      Math.sin(angle) * rad
    );
    d.vel.set(
      Math.cos(angle) * (0.9 + Math.random() * 1.1) * intensity,
      (2.0 + Math.random() * 1.8) * intensity,
      Math.sin(angle) * (0.9 + Math.random() * 1.1) * intensity
    );
    d.life = 0.55 + Math.random() * 0.3;
    d.mesh.visible = true;
  }
}

function stepSimulation() {
  if (!world || !objectBody) return;

  const subDt = FIXED_DT / SUB_STEPS;
  world.gravity.set(0, -params.gravity, 0);
  objectBody.mass = objectMass.value;
  objectBody.updateMassProperties();

  const floorCenterY = TANK_FLOOR_Y + activeHalfExtents.y;
  lastWaterHitContact = false;

  for (let i = 0; i < SUB_STEPS; i++) {
    const y = objectBody.position.y;
    const vy = objectBody.velocity.y;
    const { submergedFraction, vSub } = computeSubmergedState(y);
    const fb = params.fluidDensity * params.gravity * vSub;
    const effDrag =
      params.dragCoeff * submergedFraction + 0.5 * (1 - submergedFraction);
    const fd = -effDrag * vy;

    objectBody.force.set(0, fb + fd, 0);
    world.step(subDt);

    // Clamp rigorously against floor plane to prevent micro-tunneling
    if (objectBody.position.y < floorCenterY) {
      objectBody.position.y = floorCenterY;
      if (objectBody.velocity.y < 0) objectBody.velocity.y = 0;
    }
  }

  const prevFrac = prevSubmergedFraction;
  syncCurrentStateFromBody();
  prevSubmergedFraction = currentState.submergedFraction;

  // Trigger splash when plunging into water
  if (
    prevFrac === 0 &&
    currentState.submergedFraction > 0 &&
    currentState.velocity < -0.5
  ) {
    triggerSplash(currentState.velocity);
  } else if (lastWaterHitContact && currentState.submergedFraction > 0 && rippleAge > 1.0) {
    rippleAge = 0;
  }

  simTime.value += FIXED_DT;
  frameCounter++;

  logFrame(currentState);
  updateLiveDataUI();
  updateVisuals();

  if (frameCounter % CHART_UPDATE_INTERVAL === 0) {
    updateChart();
  }
}

function resetSimulation() {
  isRunning.value = false;
  isPaused.value = false;
  simTime.value = 0;
  frameCounter = 0;
  clearLogs();

  if (world && objectBody) {
    world.gravity.set(0, -params.gravity, 0);
    objectBody.mass = objectMass.value;
    objectBody.updateMassProperties();

    const floorCenterY = TANK_FLOOR_Y + activeHalfExtents.y;
    const startY = Math.max(floorCenterY, params.initialHeight);
    objectBody.position.set(0, startY, 0);
    objectBody.velocity.set(0, 0, 0);
    objectBody.angularVelocity.set(0, 0, 0);
    objectBody.force.set(0, 0, 0);
  }

  syncCurrentStateFromBody();
  prevSubmergedFraction = currentState.submergedFraction;
  updateFluidAppearance();
  updateLiveDataUI();
  updateVisuals();
  logFrame(currentState);
  updateChart();
}

function startSimulation() {
  if (!isRunning.value) {
    isRunning.value = true;
    isPaused.value = false;
  } else if (isPaused.value) {
    isPaused.value = false;
  }
}

function togglePause() {
  if (!isRunning.value) return;
  isPaused.value = !isPaused.value;
  if (isPaused.value) updateChart();
}

function onParamChange() {
  resetSimulation();
}

function onFluidChange() {
  updateFluidAppearance();
  resetSimulation();
}

function setFluidPreset(density: number) {
  params.fluidDensity = density;
  onFluidChange();
}

function setGravity(g: number) {
  params.gravity = g;
  resetSimulation();
}

function onVolumeChange() {
  attachActiveObjectMesh();
  resetSimulation();
}

function onObjectTypeChange() {
  params.blockDensity = activeOption.value.defaultDensity;
  attachActiveObjectMesh();
  resetSimulation();
}

function toggleEqMarker() {
  showEqMarker.value = !showEqMarker.value;
  if (eqMarkerGroup) {
    eqMarkerGroup.visible =
      showEqMarker.value && equilibriumCenterY.value !== null;
  }
}

function resetCameraView() {
  if (!camera.value || !controls.value) return;
  const aspect = camera.value.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const offset = DEFAULT_CAMERA_POS.clone().sub(DEFAULT_CAMERA_TARGET);
  const baseDist = offset.length();
  const finalDist = Math.min(
    controls.value.maxDistance * 0.9,
    baseDist * aspectScale
  );
  offset.setLength(finalDist);
  camera.value.position.copy(DEFAULT_CAMERA_TARGET).add(offset);
  controls.value.target.copy(DEFAULT_CAMERA_TARGET);
  controls.value.update();
}

// --- Visuals & Animation ---
function scaleArrowLength(forceMagnitude: number): number {
  const absF = Math.abs(forceMagnitude);
  if (absF < 1) return 0;
  // Smooth log-scaled length so 50 N and 77,000 N remain clearly legible
  return Math.min(2.6, Math.max(0.35, Math.log10(absF + 10) * 0.56));
}

function updateVisuals() {
  if (activeVisualRoot) {
    // alignBottomToZero: offset downward by halfExtents.y
    activeVisualRoot.position.set(
      0,
      currentState.position - activeHalfExtents.y,
      0
    );

    // Subtle floating bob tilt when moving near waterline
    const nearWater =
      currentState.submergedFraction > 0.05 &&
      currentState.submergedFraction < 0.99;
    if (nearWater && isRunning.value && !isPaused.value) {
      const swayAmp = Math.min(0.06, Math.abs(currentState.velocity) * 0.025 + 0.015);
      activeVisualRoot.rotation.z = Math.sin(waveTime * 2.2) * swayAmp;
      activeVisualRoot.rotation.x = Math.cos(waveTime * 1.7) * swayAmp * 0.7;
    } else {
      activeVisualRoot.rotation.z *= 0.9;
      activeVisualRoot.rotation.x *= 0.9;
    }
  }

  // Equilibrium marker
  if (eqMarkerGroup) {
    const eqY = equilibriumCenterY.value;
    eqMarkerGroup.visible = showEqMarker.value && eqY !== null;
    if (eqY !== null) {
      eqMarkerGroup.position.y = eqY;
    }
  }

  // Force Vector Arrows
  const cy = currentState.position;
  if (arrowFg) {
    arrowFg.visible = showVectors.value && currentState.fg > 1;
    if (arrowFg.visible) {
      arrowFg.position.set(0, cy, 0);
      arrowFg.setLength(scaleArrowLength(currentState.fg), 0.24, 0.14);
    }
  }
  if (arrowFb) {
    arrowFb.visible = showVectors.value && currentState.fb > 1;
    if (arrowFb.visible) {
      arrowFb.position.set(activeHalfExtents.x + 0.22, cy, 0);
      arrowFb.setLength(scaleArrowLength(currentState.fb), 0.24, 0.14);
    }
  }
  if (arrowFd) {
    arrowFd.visible = showVectors.value && Math.abs(currentState.fd) > 5;
    if (arrowFd.visible) {
      arrowFd.position.set(-activeHalfExtents.x - 0.22, cy, 0);
      arrowFd.setDirection(
        new THREE.Vector3(0, currentState.fd >= 0 ? 1 : -1, 0)
      );
      arrowFd.setLength(scaleArrowLength(currentState.fd), 0.22, 0.13);
    }
  }
  if (arrowN) {
    arrowN.visible = showVectors.value && currentState.normal > 1;
    if (arrowN.visible) {
      arrowN.position.set(0, cy - activeHalfExtents.y, activeHalfExtents.z + 0.18);
      arrowN.setLength(scaleArrowLength(currentState.normal), 0.24, 0.14);
    }
  }
}

function updateWaterAndEffects(dt: number) {
  waveTime += dt;

  // Vertex wave ripples on water surface
  if (waterSurfaceMesh && waterBasePositions) {
    const posAttr = waterSurfaceMesh.geometry.attributes
      .position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const rippleStrength = rippleAge < 1.8 ? Math.exp(-rippleAge * 1.4) * 0.08 : 0;

    for (let i = 0; i < arr.length; i += 3) {
      const bx = waterBasePositions[i]!;
      const bz = waterBasePositions[i + 2]!;
      const dist = Math.hypot(bx, bz);
      const ambientWave =
        Math.sin(bx * 1.2 + waveTime * 1.6) * 0.025 +
        Math.cos(bz * 1.5 + waveTime * 1.2) * 0.02;
      const entryWave =
        rippleStrength * Math.sin(dist * 5.0 - rippleAge * 10.0);
      arr[i + 1] = ambientWave + entryWave;
    }
    posAttr.needsUpdate = true;
    waterSurfaceMesh.geometry.computeVertexNormals();
  }

  // Expanding splash ring
  if (rippleRing) {
    rippleAge += dt;
    const mat = rippleRing.material as THREE.MeshBasicMaterial;
    if (rippleAge < 1.2) {
      const t = rippleAge / 1.2;
      const s = 0.9 + t * 2.4;
      rippleRing.scale.set(s, 1, s);
      mat.opacity = (1 - t) * 0.65;
      rippleRing.visible = true;
    } else {
      rippleRing.visible = false;
      mat.opacity = 0;
    }
  }

  // Droplets ballistic motion
  for (const d of droplets) {
    if (!d.mesh.visible) continue;
    d.life -= dt;
    d.vel.y -= params.gravity * dt;
    d.mesh.position.addScaledVector(d.vel, dt);
    if (d.life <= 0 || d.mesh.position.y < WATER_SURFACE_Y - 0.1) {
      d.mesh.visible = false;
    }
  }
}

function updateLiveDataUI() {
  liveData.t = simTime.value.toFixed(2);
  liveData.y = currentState.position.toFixed(3);
  liveData.vy = currentState.velocity.toFixed(3);
  liveData.ay = currentState.acceleration.toFixed(3);
  liveData.vSub = currentState.vSub.toFixed(3);
  liveData.submergedPct = (currentState.submergedFraction * 100).toFixed(1);
  liveData.fg = currentState.fg.toFixed(1);
  liveData.fb = currentState.fb.toFixed(1);
  liveData.fd = currentState.fd.toFixed(1);
  liveData.normal = currentState.normal.toFixed(1);
  liveData.fnet = currentState.fnet.toFixed(1);
  liveData.ke = currentState.ke.toFixed(1);
  liveData.pe = currentState.pe.toFixed(1);
  liveData.eTotal = currentState.eTotal.toFixed(1);
}

// --- Render Loop ---
function renderLoop() {
  animationFrameId = requestAnimationFrame(renderLoop);
  if (isRunning.value && !isPaused.value) {
    stepSimulation();
  }
  updateWaterAndEffects(FIXED_DT);
  controls.value?.update();
  if (renderer.value && scene.value && camera.value) {
    renderer.value.render(scene.value, camera.value);
  }
}

function handleResize() {
  if (!renderer.value || !camera.value || !canvasContainer.value) return;
  if (window.innerWidth >= DESKTOP_BREAKPOINT) {
    const resizerWidth = 8;
    const maxSidebar = Math.min(
      MAX_SIDEBAR_WIDTH,
      window.innerWidth - MIN_CANVAS_WIDTH - resizerWidth
    );
    if (sidebarWidth.value > maxSidebar) {
      sidebarWidth.value = Math.max(MIN_SIDEBAR_WIDTH, maxSidebar);
    }
  }
  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera.value.aspect = w / h;
  camera.value.updateProjectionMatrix();
  renderer.value.setSize(w, h);
  if (chartInstance && activeMobileTab.value === "chart") {
    chartInstance.resize();
  }
}

// --- Data Logging ---
function logFrame(state: typeof currentState) {
  logs.value.push({
    time: simTime.value,
    position: state.position,
    eqHeight: equilibriumCenterY.value,
    velocity: state.velocity,
    acceleration: state.acceleration,
    vSub: state.vSub,
    submergedPct: state.submergedFraction * 100,
    fg: state.fg,
    fb: state.fb,
    fd: state.fd,
    normal: state.normal,
    fnet: state.fnet,
    ke: state.ke,
    pe: state.pe,
    eTotal: state.eTotal,
  });
}

function clearLogs() {
  logs.value = [];
}

function triggerCSVDownload(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function exportLogsToCSV() {
  if (logs.value.length === 0) return;
  const headers = [
    "time_s",
    "position_y_m",
    "eq_height_m",
    "velocity_y_m_s",
    "acceleration_y_m_s2",
    "submerged_volume_m3",
    "submerged_pct",
    "fg_N",
    "fb_N",
    "fd_N",
    "normal_N",
    "fnet_N",
    "ke_J",
    "pe_J",
    "e_total_J",
  ];
  const rows = logs.value.map((l) =>
    [
      l.time.toFixed(4),
      l.position.toFixed(4),
      l.eqHeight === null ? "" : l.eqHeight.toFixed(4),
      l.velocity.toFixed(4),
      l.acceleration.toFixed(4),
      l.vSub.toFixed(4),
      l.submergedPct.toFixed(2),
      l.fg.toFixed(2),
      l.fb.toFixed(2),
      l.fd.toFixed(2),
      l.normal.toFixed(2),
      l.fnet.toFixed(2),
      l.ke.toFixed(2),
      l.pe.toFixed(2),
      l.eTotal.toFixed(2),
    ].join(",")
  );
  triggerCSVDownload(
    "buoyancy_simulation_log.csv",
    [headers.join(","), ...rows].join("\n")
  );
}

// --- Chart.js Setup & Real-Time Updates ---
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
          ticks: { maxTicksLimit: 7, font: { size: 9 } },
        },
        y: {
          title: { display: true, text: ui.value.chartValueAxis, font: { size: 10 } },
          ticks: { font: { size: 9 } },
        },
      },
    },
  });
}

function getDownsampledLogs(): LogEntry[] {
  const arr = logs.value;
  if (arr.length <= MAX_CHART_POINTS) return arr;
  const step = Math.ceil(arr.length / MAX_CHART_POINTS);
  const out: LogEntry[] = [];
  for (let i = 0; i < arr.length; i += step) out.push(arr[i]!);
  if (out[out.length - 1] !== arr[arr.length - 1]) out.push(arr[arr.length - 1]!);
  return out;
}

function updateChart() {
  if (!chartInstance) return;
  const data = getDownsampledLogs();
  const labels = data.map((l) => l.time.toFixed(2));
  const xScale = chartInstance.options.scales!.x as {
    title?: { display: boolean; text: string; font: { size: number } };
  };
  if (xScale.title) xScale.title.text = ui.value.chartTimeAxis;

  const yScale = chartInstance.options.scales!.y as {
    title?: { display: boolean; text: string; font: { size: number } };
  };

  let datasets: Array<{
    label: string;
    data: (number | null)[];
    borderColor: string;
    borderWidth: number;
    pointRadius: number;
    tension: number;
    borderDash?: number[];
  }> = [];

  switch (chartConfig.variable) {
    case "position":
      if (yScale.title) yScale.title.text = ui.value.chartPosYAxis;
      datasets = [
        {
          label: "y (m)",
          data: data.map((l) => l.position),
          borderColor: "#0284c7",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.1,
        },
        {
          label: ui.value.chartWaterline,
          data: data.map(() => 0),
          borderColor: "#94a3b8",
          borderWidth: 1,
          borderDash: [4, 4],
          pointRadius: 0,
          tension: 0,
        },
      ];
      if (equilibriumCenterY.value !== null) {
        datasets.push({
          label: ui.value.chartEqLine,
          data: data.map(() => equilibriumCenterY.value),
          borderColor: "#10b981",
          borderWidth: 1.5,
          borderDash: [6, 3],
          pointRadius: 0,
          tension: 0,
        });
      }
      break;
    case "velocity":
      if (yScale.title) yScale.title.text = ui.value.chartVelYAxis;
      datasets = [
        {
          label: "v_y (m/s)",
          data: data.map((l) => l.velocity),
          borderColor: "#f59e0b",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.1,
        },
      ];
      break;
    case "forces":
      if (yScale.title) yScale.title.text = ui.value.chartForceAxis;
      datasets = [
        {
          label: "Fg (N)",
          data: data.map((l) => l.fg),
          borderColor: "#ef4444",
          borderWidth: 1.8,
          pointRadius: 0,
          tension: 0.1,
        },
        {
          label: "Fb (N)",
          data: data.map((l) => l.fb),
          borderColor: "#0ea5e9",
          borderWidth: 1.8,
          pointRadius: 0,
          tension: 0.1,
        },
        {
          label: "Fd (N)",
          data: data.map((l) => l.fd),
          borderColor: "#f59e0b",
          borderWidth: 1.5,
          pointRadius: 0,
          tension: 0.1,
        },
        {
          label: "Fnet (N)",
          data: data.map((l) => l.fnet),
          borderColor: "#10b981",
          borderWidth: 1.8,
          pointRadius: 0,
          tension: 0.1,
        },
      ];
      break;
    case "submerged":
      if (yScale.title) yScale.title.text = ui.value.chartSubAxis;
      datasets = [
        {
          label: ui.value.chartSubLabel,
          data: data.map((l) => l.submergedPct),
          borderColor: "#0891b2",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.1,
        },
      ];
      break;
    case "energy":
      if (yScale.title) yScale.title.text = ui.value.chartEnergyAxis;
      datasets = [
        {
          label: "K (J)",
          data: data.map((l) => l.ke),
          borderColor: "#f97316",
          borderWidth: 1.8,
          pointRadius: 0,
          tension: 0.1,
        },
        {
          label: "U (J)",
          data: data.map((l) => l.pe),
          borderColor: "#0284c7",
          borderWidth: 1.8,
          pointRadius: 0,
          tension: 0.1,
        },
        {
          label: "E = K + U (J)",
          data: data.map((l) => l.eTotal),
          borderColor: "#10b981",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.1,
        },
      ];
      break;
  }

  chartInstance.data.labels = labels;
  chartInstance.data.datasets = datasets;
  chartInstance.update();
}

function exportChartCSV() {
  if (logs.value.length === 0) return;
  const arr = logs.value;
  let headers: string[] = [];
  let rows: string[] = [];

  switch (chartConfig.variable) {
    case "position":
      headers = ["time_s", "position_y_m", "waterline_m", "eq_height_m"];
      rows = arr.map((l) =>
        [
          l.time.toFixed(4),
          l.position.toFixed(4),
          "0",
          l.eqHeight === null ? "" : l.eqHeight.toFixed(4),
        ].join(",")
      );
      break;
    case "velocity":
      headers = ["time_s", "velocity_y_m_s"];
      rows = arr.map((l) =>
        [l.time.toFixed(4), l.velocity.toFixed(4)].join(",")
      );
      break;
    case "forces":
      headers = ["time_s", "fg_N", "fb_N", "fd_N", "fnet_N"];
      rows = arr.map((l) =>
        [
          l.time.toFixed(4),
          l.fg.toFixed(2),
          l.fb.toFixed(2),
          l.fd.toFixed(2),
          l.fnet.toFixed(2),
        ].join(",")
      );
      break;
    case "submerged":
      headers = ["time_s", "submerged_pct"];
      rows = arr.map((l) =>
        [l.time.toFixed(4), l.submergedPct.toFixed(2)].join(",")
      );
      break;
    case "energy":
      headers = ["time_s", "ke_J", "pe_J", "e_total_J"];
      rows = arr.map((l) =>
        [
          l.time.toFixed(4),
          l.ke.toFixed(2),
          l.pe.toFixed(2),
          l.eTotal.toFixed(2),
        ].join(",")
      );
      break;
  }

  triggerCSVDownload(
    `buoyancy_chart_${chartConfig.variable}.csv`,
    [headers.join(","), ...rows].join("\n")
  );
}
</script>

<style scoped></style>
