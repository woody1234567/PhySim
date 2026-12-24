<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 text-base-content font-sans"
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
        class="absolute inset-0 z-20 flex items-center justify-center bg-base-100/70 backdrop-blur-sm"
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
        <!-- Overlay Info -->
        <div
          class="rounded-xl bg-slate-900/75 text-white backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs md:text-sm shadow-lg border border-white/10 space-y-0.5 max-w-[62%] sm:max-w-none"
        >
          <div class="font-bold text-sky-300 tracking-wide mb-0.5 sm:mb-1 truncate">
            {{ ui.overlayTitle }}
          </div>
          <div>
            {{ ui.statusLabel }}:
            <span :class="overlayStatusColor" class="font-semibold">{{
              simulationStatus
            }}</span>
          </div>
          <div>{{ ui.timeLabel }}: {{ currentTime.toFixed(2) }} s</div>
          <div>{{ ui.distanceLabel }}: {{ currentDistance.toFixed(2) }} m</div>
          <div>{{ ui.speedLabel }}: {{ liveData.v }} m/s</div>
          <div class="hidden sm:block text-amber-300">
            {{ ui.criticalAngle }}: {{ criticalAngleDeg.toFixed(1) }}° (arctan μ)
          </div>
        </div>

        <!-- Top Right Actions -->
        <div class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2">
          <button
            @click="showForceVectors = !showForceVectors"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showForceVectors
                ? 'btn-primary border-primary'
                : 'bg-base-100/80 border-base-300 hover:bg-base-200'
            "
            :title="ui.toggleForceVectors"
          >
            <Icon name="lucide:move-up-right" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.forces }}</span>
          </button>
          <button
            @click="showHelpModal = true"
            class="btn btn-circle btn-ghost btn-xs sm:btn-md text-primary-focus bg-base-100/75 backdrop-blur hover:bg-base-200 shadow transition-all"
            :title="ui.physicsExplanation"
          >
            <Icon name="heroicons:question-mark-circle" class="text-xl sm:text-3xl" />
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

        <!-- Force Vector Legend -->
        <div
          v-if="showForceVectors"
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/70 text-white backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] font-mono shadow border border-white/10 flex flex-wrap gap-x-2.5 gap-y-0.5 sm:gap-x-3 sm:gap-y-1"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-red-500"></span>
            {{ ui.legendGravity }}
          </span>
          <span class="flex items-center gap-1">
            <span
              class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-emerald-400"
            ></span>
            {{ ui.legendNormal }}
          </span>
          <span class="flex items-center gap-1">
            <span
              class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-sky-400"
            ></span>
            {{ ui.legendParallel }}
          </span>
          <span class="flex items-center gap-1">
            <span
              class="inline-block w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-400"
            ></span>
            {{ ui.legendFriction }}
          </span>
        </div>
      </div>

      <!-- Physics Help Modal -->
      <dialog class="modal" :class="{ 'modal-open': showHelpModal }">
        <div
          class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6 bg-base-100 border border-base-300 text-base-content"
        >
          <h3 class="font-bold text-xl sm:text-2xl mb-4 flex items-center gap-2">
            <Icon name="heroicons:academic-cap" class="text-primary text-2xl sm:text-3xl shrink-0" />
            {{ ui.helpTitle }}
          </h3>

          <div
            v-if="isZh"
            class="space-y-4 text-sm leading-relaxed overflow-y-auto max-h-[68dvh] pr-2"
          >
            <section>
              <h4 class="font-bold text-lg text-secondary">
                1. 力的分解
              </h4>
              <p>
                當木箱置於傾角為 <MathLatex formula="\theta" /> 的斜面上時，其重量
                <MathLatex formula="W = m g" /> 可分解為兩個分量：
              </p>
              <ul class="list-disc ml-6 mt-2 space-y-1">
                <li>
                  <strong>平行分量：</strong>
                  <MathLatex formula="F_{\parallel} = m g \sin\theta" />
                  — 拉動木箱沿斜面下滑。
                </li>
                <li>
                  <strong>垂直分量：</strong>
                  <MathLatex formula="F_{\perp} = m g \cos\theta" />
                  — 與斜面正向力 <MathLatex formula="N = m g \cos\theta" /> 平衡。
                </li>
              </ul>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">
                2. 摩擦力與加速度
              </h4>
              <p>
                當靜摩擦力足以平衡 <MathLatex formula="F_{\parallel}" />，即
                <MathLatex formula="\tan\theta \le \mu" />（小於臨界角
                <MathLatex formula="\theta_c = \arctan(\mu)" />）時，木箱保持靜止。一旦開始滑動，動摩擦力
                <MathLatex formula="f_k = \mu N = \mu m g \cos\theta" /> 會阻礙運動：
              </p>
              <div
                class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 italic overflow-x-auto"
              >
                <MathLatex
                  formula="a = g(\sin\theta - \mu \cos\theta)"
                  :inline="false"
                />
              </div>
              <p class="text-xs italic opacity-75">
                注意質量會互相消去！在相同的傾角與摩擦係數下，輕重不同的木箱會有完全相同的加速度。
              </p>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">
                3. 力學能守恆與損耗
              </h4>
              <p>
                無摩擦時（<MathLatex formula="\mu = 0" />），力學能保持不變：
              </p>
              <div
                class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 italic overflow-x-auto"
              >
                <MathLatex
                  formula="E = K + U = \frac{1}{2}mv^2 + mgh"
                  :inline="false"
                />
              </div>
              <p>
                有摩擦時，力學能會隨滑行距離 <MathLatex formula="d" /> 因克服摩擦力作功
                <MathLatex formula="W_f = f_k \cdot d" /> 而減少。
              </p>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">4. 操作說明</h4>
              <ul class="list-disc ml-6 space-y-1.5">
                <li>
                  <strong>斜面傾角（<MathLatex formula="\theta" />）：</strong>
                  調整斜坡陡峭程度；支撐架與 3D 量角器弧線會同步更新。
                </li>
                <li>
                  <strong>摩擦係數（<MathLatex formula="\mu" />）：</strong>
                  控制木箱與斜坡板面之間的表面摩擦力。
                </li>
                <li>
                  <strong>木箱質量 (m)：</strong> 改變受力大小（<MathLatex
                    formula="mg, N, f"
                  />）與能量（<MathLatex formula="K, U" />），但不影響加速度。
                </li>
                <li>
                  <strong>重力加速度 (g)：</strong> 可切換地球、月球、火星或自訂重力，觀察斜面運動的變化。
                </li>
              </ul>
            </section>

            <section class="pt-2 border-t border-base-300">
              <h4 class="font-bold text-sm text-secondary mb-1.5">
                5. 3D 素材來源 (CC BY 4.0)
              </h4>
              <p class="text-xs opacity-80 mb-2">
                免費低面數 <code>.glb</code> 模型由
                <a
                  href="https://polyfork.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link link-primary"
                  >Polyfork</a
                >
                以 CC BY 4.0 授權提供：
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
                    href="https://polyfork.dev/asset/timber-eur-pallet-a1f655"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Timber EUR Pallet</a
                  >
                  by Polyfork (816 tris)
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
                    href="https://polyfork.dev/asset/guardrail-d3bd42"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Guardrail</a
                  >
                  by Polyfork (146 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/street-lamp-136745"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Street Lamp</a
                  >
                  by Polyfork (344 tris)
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
          <div
            v-else
            class="space-y-4 text-sm leading-relaxed overflow-y-auto max-h-[68dvh] pr-2"
          >
            <section>
              <h4 class="font-bold text-lg text-secondary">
                1. Force Decomposition
              </h4>
              <p>
                When a crate rests on an inclined plane at angle
                <MathLatex formula="\theta" />, its weight
                <MathLatex formula="W = m g" /> decomposes into two components:
              </p>
              <ul class="list-disc ml-6 mt-2 space-y-1">
                <li>
                  <strong>Parallel component:</strong>
                  <MathLatex formula="F_{\parallel} = m g \sin\theta" />
                  — pulls the crate down the slope.
                </li>
                <li>
                  <strong>Perpendicular component:</strong>
                  <MathLatex formula="F_{\perp} = m g \cos\theta" />
                  — balanced by the normal force
                  <MathLatex formula="N = m g \cos\theta" />.
                </li>
              </ul>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">
                2. Friction & Acceleration
              </h4>
              <p>
                The crate remains stationary when static friction balances
                <MathLatex formula="F_{\parallel}" />, i.e. when
                <MathLatex formula="\tan\theta \le \mu" /> (below the critical
                angle <MathLatex formula="\theta_c = \arctan(\mu)" />). Once it
                slides, kinetic friction
                <MathLatex formula="f_k = \mu N = \mu m g \cos\theta" /> opposes
                motion:
              </p>
              <div
                class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 italic overflow-x-auto"
              >
                <MathLatex
                  formula="a = g(\sin\theta - \mu \cos\theta)"
                  :inline="false"
                />
              </div>
              <p class="text-xs italic opacity-75">
                Notice mass cancels out! Heavy and light crates slide at the
                exact same acceleration for a given angle and friction
                coefficient.
              </p>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">
                3. Energy Conservation & Loss
              </h4>
              <p>
                Without friction (<MathLatex formula="\mu = 0" />), mechanical
                energy stays constant:
              </p>
              <div
                class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 italic overflow-x-auto"
              >
                <MathLatex
                  formula="E = K + U = \frac{1}{2}mv^2 + mgh"
                  :inline="false"
                />
              </div>
              <p>
                With friction, mechanical energy decreases over distance
                <MathLatex formula="d" /> by the work done against friction
                <MathLatex formula="W_f = f_k \cdot d" />.
              </p>
            </section>

            <section>
              <h4 class="font-bold text-lg text-secondary">4. Controls Guide</h4>
              <ul class="list-disc ml-6 space-y-1.5">
                <li>
                  <strong>Incline Angle (<MathLatex formula="\theta" />):</strong>
                  Adjusts slope steepness; the support trestle and 3D protractor
                  arc update dynamically.
                </li>
                <li>
                  <strong>Friction Coeff (<MathLatex formula="\mu" />):</strong>
                  Controls surface friction between the timber crate and deck.
                </li>
                <li>
                  <strong>Crate Mass (m):</strong> Scales forces (<MathLatex
                    formula="mg, N, f"
                  />) and energies (<MathLatex formula="K, U" />), without
                  changing acceleration.
                </li>
                <li>
                  <strong>Gravity (g):</strong> Switch between Earth, Moon, Mars,
                  or custom gravity to observe how slope motion scales.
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
                    href="https://polyfork.dev/asset/timber-eur-pallet-a1f655"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Timber EUR Pallet</a
                  >
                  by Polyfork (816 tris)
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
                    href="https://polyfork.dev/asset/guardrail-d3bd42"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Guardrail</a
                  >
                  by Polyfork (146 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/street-lamp-136745"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Street Lamp</a
                  >
                  by Polyfork (344 tris)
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

    <!-- Draggable Divider (Desktop only) -->
    <div
      class="hidden lg:flex w-2 bg-base-300 hover:bg-primary cursor-col-resize items-center justify-center transition-colors z-20 select-none shrink-0"
      :title="ui.dragToResize"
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
          <span class="truncate">{{ ui.settingsAndData }}</span>
        </h1>
        <button
          class="btn btn-ghost btn-sm lg:btn-xs shrink-0"
          :title="ui.resetCamera"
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
          <div class="collapse-content space-y-3.5 pt-3 lg:pt-1">
            <!-- Incline Angle -->
            <div class="form-control w-full">
              <label class="label py-1">
                <span class="label-text text-sm">{{ ui.inclineAngle }}</span>
                <span class="label-text-alt font-mono font-bold"
                  >{{ params.angle }}°</span
                >
              </label>
              <input
                type="range"
                min="0"
                max="70"
                step="1"
                class="range range-primary range-sm lg:range-xs"
                v-model.number="params.angle"
                @input="onParamInput"
              />
            </div>

            <!-- Friction Coefficient -->
            <div class="form-control w-full">
              <label class="label py-1">
                <span class="label-text text-sm">{{ ui.frictionCoeff }}</span>
                <span class="label-text-alt font-mono font-bold">{{
                  params.friction.toFixed(2)
                }}</span>
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                class="range range-secondary range-sm lg:range-xs"
                v-model.number="params.friction"
                @input="onParamInput"
              />
            </div>

            <!-- Mass -->
            <div class="form-control w-full">
              <label class="label py-1">
                <span class="label-text text-sm">{{ ui.crateMass }}</span>
                <span class="label-text-alt font-mono font-bold"
                  >{{ params.mass.toFixed(1) }} kg</span
                >
              </label>
              <input
                type="range"
                min="0.5"
                max="20"
                step="0.5"
                class="range range-accent range-sm lg:range-xs"
                v-model.number="params.mass"
                @input="onParamInput"
              />
            </div>

            <!-- Gravity -->
            <div class="form-control w-full">
              <label class="label py-1">
                <span class="label-text text-sm">{{ ui.gravity }}</span>
                <span class="label-text-alt font-mono font-bold"
                  >{{ params.gravity.toFixed(2) }} m/s²</span
                >
              </label>
              <input
                type="range"
                min="1"
                max="25"
                step="0.1"
                class="range range-info range-sm lg:range-xs"
                v-model.number="params.gravity"
                @input="onParamInput"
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

            <!-- Equilibrium Hint -->
            <div
              class="rounded-lg px-3 py-2 text-xs flex items-center gap-2"
              :class="
                willSlide
                  ? 'bg-success/10 text-success border border-success/30'
                  : 'bg-warning/10 text-warning border border-warning/30'
              "
            >
              <Icon
                :name="
                  willSlide
                    ? 'lucide:trending-down'
                    : 'lucide:shield-alert'
                "
                class="h-4 w-4 shrink-0"
              />
              <span v-if="willSlide">
                {{ ui.willSlidePrefix }}: a = {{ theoreticalAccel.toFixed(2) }} m/s²
              </span>
              <span v-else>
                {{ ui.staticHoldPrefix }}: tan({{ params.angle }}°) ≤
                {{ params.friction.toFixed(2) }}
              </span>
            </div>

            <div class="divider my-1"></div>

            <!-- Action Buttons -->
            <div class="flex flex-col gap-2">
              <div class="grid grid-cols-2 gap-2">
                <button
                  class="btn btn-success btn-sm"
                  @click="startSimulation"
                  :disabled="isRunning && !needsReset"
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
              <label class="label py-1">
                <span class="label-text text-sm">{{ ui.plotVariable }}</span>
              </label>
              <select
                class="select select-bordered select-sm lg:select-xs w-full"
                v-model="chartConfig.variable"
              >
                <option value="distance">{{ ui.optDistance }}</option>
                <option value="velocity">{{ ui.optVelocity }}</option>
                <option value="acceleration">
                  {{ ui.optAcceleration }}
                </option>
                <option value="height">{{ ui.optHeight }}</option>
                <option value="energy">
                  {{ ui.optEnergy }}
                </option>
              </select>
            </div>

            <div class="w-full h-60 sm:h-64 lg:h-52 bg-white rounded-lg p-1.5 mb-2 border border-base-300">
              <canvas ref="chartCanvas"></canvas>
            </div>

            <button
              class="btn btn-secondary btn-sm lg:btn-xs w-full"
              @click="exportChartCSV"
              :disabled="!hasPlottedChart"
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
                    <td class="font-semibold">{{ ui.rowDistance }}</td>
                    <td class="font-mono text-right">{{ liveData.d }} m</td>
                  </tr>
                  <tr>
                    <td class="font-semibold">{{ ui.rowHeight }}</td>
                    <td class="font-mono text-right">{{ liveData.h }} m</td>
                  </tr>
                  <tr>
                    <td class="font-semibold">{{ ui.rowSpeed }}</td>
                    <td class="font-mono text-right">{{ liveData.v }} m/s</td>
                  </tr>
                  <tr>
                    <td class="font-semibold">{{ ui.rowAcceleration }}</td>
                    <td class="font-mono text-right">{{ liveData.a }} m/s²</td>
                  </tr>
                  <tr>
                    <td class="font-semibold">{{ ui.rowParallel }}</td>
                    <td class="font-mono text-right">
                      {{ liveData.fParallel }} N
                    </td>
                  </tr>
                  <tr>
                    <td class="font-semibold">{{ ui.rowNormal }}</td>
                    <td class="font-mono text-right">
                      {{ liveData.fNormal }} N
                    </td>
                  </tr>
                  <tr>
                    <td class="font-semibold">{{ ui.rowFriction }}</td>
                    <td class="font-mono text-right">
                      {{ liveData.fFriction }} N
                    </td>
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
                    <td class="font-semibold">{{ ui.rowEtot }}</td>
                    <td class="font-mono text-right">{{ liveData.eTot }} J</td>
                  </tr>
                  <tr>
                    <td class="font-semibold">{{ ui.rowWloss }}</td>
                    <td class="font-mono text-right">{{ liveData.wLoss }} J</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <button
              class="btn btn-outline btn-sm lg:btn-xs w-full mt-3"
              @click="exportLogsToCSV"
              :disabled="logs.length === 0"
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
  nextTick,
  onMounted,
  onBeforeUnmount,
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

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");
const ui = computed(() =>
  isZh.value
    ? {
        loadingAssets: "正在載入低面數 3D 模型素材...",
        assetFallback: "部分 3D 模型載入失敗，已改用替代幾何體顯示。",
        overlayTitle: "斜面運動模擬",
        statusLabel: "狀態",
        timeLabel: "時間",
        distanceLabel: "距離",
        speedLabel: "速率",
        criticalAngle: "臨界角",
        legendGravity: "mg (重力)",
        legendNormal: "N (正向力)",
        legendParallel: "F∥ (平行分力)",
        legendFriction: "f (摩擦力)",
        toggleForceVectors: "切換力向量顯示",
        forces: "力向量",
        physicsExplanation: "物理原理說明",
        helpTitle: "物理概念：斜面運動",
        gotIt: "了解了！",
        close: "關閉",
        dragToResize: "拖曳調整側邊欄寬度",
        settingsAndData: "設定與數據",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        resetCamera: "重設相機視角",
        controlPanel: "控制面板",
        inclineAngle: "斜面傾角 (θ)",
        frictionCoeff: "摩擦係數 (μ)",
        crateMass: "木箱質量 (m)",
        gravity: "重力加速度 (g)",
        earth: "地球",
        mars: "火星",
        moon: "月球",
        willSlidePrefix: "會下滑",
        staticHoldPrefix: "靜止平衡",
        start: "開始",
        restart: "重新開始",
        resume: "繼續",
        pause: "暫停",
        analysisCharts: "分析圖表",
        plotVariable: "繪圖變數",
        optDistance: "距離對時間 (m vs s)",
        optVelocity: "速率對時間 (m/s vs s)",
        optAcceleration: "加速度對時間 (m/s² vs s)",
        optHeight: "高度對時間 (m vs s)",
        optEnergy: "能量 K / U / E 對時間 (J vs s)",
        exportChartCsv: "匯出圖表數據 (CSV)",
        liveData: "即時數據",
        rowTime: "時間 (t)",
        rowDistance: "距離 (d)",
        rowHeight: "高度 (h)",
        rowSpeed: "速率 (v)",
        rowAcceleration: "加速度 (a)",
        rowParallel: "平行分力 (F∥)",
        rowNormal: "正向力 (N)",
        rowFriction: "摩擦力 (f)",
        rowKe: "動能 (K)",
        rowPe: "位能 (U)",
        rowEtot: "力學能 (E)",
        rowWloss: "摩擦損耗 (Wf)",
        exportSimCsv: "匯出模擬數據 (CSV)",
        statusNeedsReset: "參數已變更（需重新開始）",
        statusFinished: "已完成",
        statusPaused: "已暫停",
        statusSliding: "滑動中",
        statusStatic: "靜止（未滑動）",
        statusReady: "準備就緒",
        chartTimeAxis: "時間 (s)",
        chartValue: "數值",
        chartEnergyY: "能量 (J)",
        chartKe: "動能 K (J)",
        chartPe: "位能 U (J)",
        chartEtot: "總力學能 E (J)",
        chartDistLabel: "距離 d (m)",
        chartDistY: "沿斜面距離 (m)",
        chartVelLabel: "速率 v (m/s)",
        chartVelY: "速率 (m/s)",
        chartAccLabel: "加速度 a (m/s²)",
        chartAccY: "加速度 (m/s²)",
        chartHeightLabel: "高度 h (m)",
        chartHeightY: "垂直高度 (m)",
      }
    : {
        loadingAssets: "Loading low-poly 3D assets...",
        assetFallback: "Some 3D models failed to load; using fallback geometry.",
        overlayTitle: "Inclined Plane Simulation",
        statusLabel: "Status",
        timeLabel: "Time",
        distanceLabel: "Distance",
        speedLabel: "Speed",
        criticalAngle: "Critical Angle",
        legendGravity: "mg (Gravity)",
        legendNormal: "N (Normal)",
        legendParallel: "F∥ (Parallel)",
        legendFriction: "f (Friction)",
        toggleForceVectors: "Toggle Force Vectors",
        forces: "Forces",
        physicsExplanation: "Physics Explanation",
        helpTitle: "Physics Concepts: Inclined Plane",
        gotIt: "Got it!",
        close: "close",
        dragToResize: "Drag to resize sidebar",
        settingsAndData: "Settings & Data",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        resetCamera: "Reset camera view",
        controlPanel: "Control Panel",
        inclineAngle: "Incline Angle (θ)",
        frictionCoeff: "Friction Coeff (μ)",
        crateMass: "Crate Mass (m)",
        gravity: "Gravity (g)",
        earth: "Earth",
        mars: "Mars",
        moon: "Moon",
        willSlidePrefix: "Will slide",
        staticHoldPrefix: "Static hold",
        start: "Start",
        restart: "Restart",
        resume: "Resume",
        pause: "Pause",
        analysisCharts: "Analysis Charts",
        plotVariable: "Plot Variable",
        optDistance: "Distance vs Time (m vs s)",
        optVelocity: "Speed vs Time (m/s vs s)",
        optAcceleration: "Acceleration vs Time (m/s² vs s)",
        optHeight: "Height vs Time (m vs s)",
        optEnergy: "Energy K / U / E vs Time (J vs s)",
        exportChartCsv: "Export Chart Data (CSV)",
        liveData: "Live Data",
        rowTime: "Time (t)",
        rowDistance: "Distance (d)",
        rowHeight: "Height (h)",
        rowSpeed: "Speed (v)",
        rowAcceleration: "Acceleration (a)",
        rowParallel: "Parallel Force (F∥)",
        rowNormal: "Normal Force (N)",
        rowFriction: "Friction Force (f)",
        rowKe: "Kinetic Energy (K)",
        rowPe: "Potential Energy (U)",
        rowEtot: "Mechanical Energy (E)",
        rowWloss: "Friction Loss (Wf)",
        exportSimCsv: "Export Simulation Data (CSV)",
        statusNeedsReset: "Changed (Restart Needed)",
        statusFinished: "Finished",
        statusPaused: "Paused",
        statusSliding: "Sliding",
        statusStatic: "Static (Held)",
        statusReady: "Ready",
        chartTimeAxis: "Time (s)",
        chartValue: "Value",
        chartEnergyY: "Energy (J)",
        chartKe: "Kinetic K (J)",
        chartPe: "Potential U (J)",
        chartEtot: "Total E (J)",
        chartDistLabel: "Distance d (m)",
        chartDistY: "Distance along Slope (m)",
        chartVelLabel: "Speed v (m/s)",
        chartVelY: "Speed (m/s)",
        chartAccLabel: "Acceleration a (m/s²)",
        chartAccY: "Acceleration (m/s²)",
        chartHeightLabel: "Height h (m)",
        chartHeightY: "Vertical Height (m)",
      }
);

// --- Types ---
type ChartVariable =
  | "distance"
  | "velocity"
  | "acceleration"
  | "height"
  | "energy";

interface SimulationLog {
  t: number;
  distance: number;
  height: number;
  x: number;
  y: number;
  speed: number;
  vx: number;
  vy: number;
  acceleration: number;
  fParallel: number;
  fNormal: number;
  fFriction: number;
  ke: number;
  pe: number;
  eTotal: number;
  wLoss: number;
}

// --- Constants ---
const RAMP_LENGTH = 20;
const RAMP_WIDTH = 4.2;
const RAMP_THICKNESS = 0.36;
const START_MARGIN = 1.4;
const CRATE_TARGET_HEIGHT = 1.15;
const FIXED_TIME_STEP = 1 / 60;
type MobilePanelTab = "control" | "chart" | "data";
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const RESIZER_WIDTH = 8;

const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();

// --- UI State ---
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvas = ref<HTMLCanvasElement | null>(null);
const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
let isResizing = false;

const isLoadingAssets = ref(true);
const assetLoadError = ref(false);
const showHelpModal = ref(false);
const showForceVectors = ref(true);
const hasPlottedChart = ref(false);

// --- Simulation State ---
const isRunning = ref(false);
const isPaused = ref(false);
const needsReset = ref(false);
const hasFinished = ref(false);
const currentTime = ref(0);
const currentDistance = ref(0);
const logs = ref<SimulationLog[]>([]);

const params = reactive({
  angle: 30,
  friction: 0.2,
  mass: 5.0,
  gravity: 9.81,
});

const liveData = reactive({
  t: "0.00",
  d: "0.00",
  h: "0.00",
  v: "0.00",
  a: "0.00",
  fParallel: "0.00",
  fNormal: "0.00",
  fFriction: "0.00",
  ke: "0.00",
  pe: "0.00",
  eTot: "0.00",
  wLoss: "0.00",
});

const chartConfig = reactive<{ variable: ChartVariable }>({
  variable: "distance",
});

const angleRad = computed(() => (params.angle * Math.PI) / 180);
const criticalAngleDeg = computed(
  () => (Math.atan(params.friction) * 180) / Math.PI
);
const theoreticalAccel = computed(() => {
  const net =
    params.gravity *
    (Math.sin(angleRad.value) - params.friction * Math.cos(angleRad.value));
  return Math.max(0, net);
});
const willSlide = computed(
  () =>
    params.angle > 0 &&
    Math.tan(angleRad.value) > params.friction + 1e-6 &&
    theoreticalAccel.value > 0
);

const simulationStatus = computed(() => {
  if (needsReset.value) return ui.value.statusNeedsReset;
  if (hasFinished.value) return ui.value.statusFinished;
  if (isPaused.value) return ui.value.statusPaused;
  if (isRunning.value) return willSlide.value ? ui.value.statusSliding : ui.value.statusStatic;
  return ui.value.statusReady;
});

const overlayStatusColor = computed(() => {
  if (needsReset.value) return "text-amber-300";
  if (hasFinished.value) return "text-emerald-300";
  if (isPaused.value) return "text-sky-300";
  if (isRunning.value)
    return willSlide.value ? "text-emerald-300" : "text-amber-300";
  return "text-slate-200";
});

// --- Three.js & Cannon-es References ---
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let world: CANNON.World;

let rampGroup: THREE.Group;
let rampBody: CANNON.Body;
let crateGroup: THREE.Group;
let crateVisualPivot: THREE.Object3D | null = null;
let crateBody: CANNON.Body;
let crateHalfExtents = new CANNON.Vec3(0.6, 0.575, 0.6);

let rampMaterial: CANNON.Material;
let crateMaterial: CANNON.Material;
let contactMaterial: CANNON.ContactMaterial;

let trestleGroup: THREE.Group;
let protractorGroup: THREE.Group;
let angleLabelSprite: THREE.Sprite | null = null;
let angleLabelTexture: THREE.CanvasTexture | null = null;

// Force Vector Arrows
let arrowsGroup: THREE.Group;
let arrowGravity: THREE.ArrowHelper;
let arrowNormal: THREE.ArrowHelper;
let arrowParallel: THREE.ArrowHelper;
let arrowFriction: THREE.ArrowHelper;

// Loaded Polyfork models to dispose on unmount
const loadedModels: NormalizedPolyforkModel[] = [];
const envGroup = new THREE.Group();

// Simulation Loop Variables
let animationFrameId = 0;
let chartInstance: Chart | null = null;
let initialPosVec = new CANNON.Vec3();
let initialHeight = 0;
let initialTotalEnergy = 0;
let maxSlideDistance = RAMP_LENGTH - START_MARGIN - 0.6;
let prevSpeed = 0;
let smoothedAccel = 0;
let plottedVariable: ChartVariable = "distance";
let chartFrameCounter = 0;
const CHART_UPDATE_INTERVAL = 4; // Redraw live chart every 4 physics frames (~15 Hz)

// --- Watchers ---
watch(showForceVectors, (visible) => {
  if (arrowsGroup) {
    arrowsGroup.visible = visible;
  }
});

watch(
  () => chartConfig.variable,
  () => {
    if (logs.value.length > 0) {
      updateChart();
    }
  }
);

watch(locale, () => {
  if (!chartInstance) return;
  const scales = chartInstance.options.scales as any;
  if (scales?.x?.title) scales.x.title.text = ui.value.chartTimeAxis;
  if (logs.value.length > 0) {
    updateChart();
  } else {
    if (scales?.y?.title) scales.y.title.text = ui.value.chartValue;
    chartInstance.update();
  }
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    if (logs.value.length > 0) {
      updateChart();
    } else if (chartInstance) {
      chartInstance.update();
    }
  }
});

// --- Lifecycle ---
onMounted(async () => {
  if (!import.meta.client) return;

  initThree();
  initOrbitControls();
  initPhysics();
  initChart();
  window.addEventListener("resize", handleResize);
  document.addEventListener("mousemove", handleMouseMove);
  document.addEventListener("mouseup", handleMouseUp);
  handleResize();

  renderLoop();

  await loadPolyforkAssets();
  alignObjects();
  updateForceDisplay(0);
  updateStaticReadout();
});

onBeforeUnmount(() => {
  if (!import.meta.client) return;

  cancelAnimationFrame(animationFrameId);
  window.removeEventListener("resize", handleResize);
  document.removeEventListener("mousemove", handleMouseMove);
  document.removeEventListener("mouseup", handleMouseUp);

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  for (const model of loadedModels) {
    model.dispose();
  }
  loadedModels.length = 0;

  if (angleLabelTexture) {
    angleLabelTexture.dispose();
    angleLabelTexture = null;
  }

  if (scene) {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material)
          ? obj.material
          : [obj.material];
        for (const m of mats) {
          if (!m) continue;
          if ("map" in m && m.map instanceof THREE.Texture) {
            m.map.dispose();
          }
          m.dispose();
        }
      }
      if (obj instanceof THREE.Sprite) {
        obj.material?.map?.dispose();
        obj.material?.dispose();
      }
    });
  }

  controls?.dispose();
  renderer?.dispose();
});

// --- Helper Textures ---
function createDeckTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  // Base industrial wood-slate deck
  ctx.fillStyle = "#525e70";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle plank lines
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 2;
  for (let y = 0; y < canvas.height; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Yellow safety stripes along top & bottom edges
  ctx.fillStyle = "#eab308";
  ctx.fillRect(0, 0, canvas.width, 14);
  ctx.fillRect(0, canvas.height - 14, canvas.width, 14);

  // Distance tick marks (0 to 20 m; left = top/start, right = bottom/0m)
  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 24px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let m = 0; m <= RAMP_LENGTH; m += 2) {
    const x = ((RAMP_LENGTH - m) / RAMP_LENGTH) * canvas.width;
    ctx.fillStyle = m === 0 ? "#22c55e" : "rgba(248,250,252,0.75)";
    const tickW = m % 4 === 0 ? 5 : 3;
    const tickH = m % 4 === 0 ? 44 : 24;
    ctx.fillRect(x - tickW / 2, 16, tickW, tickH);
    ctx.fillRect(x - tickW / 2, canvas.height - 16 - tickH, tickW, tickH);
    if (m % 4 === 0 && m > 0 && m < RAMP_LENGTH) {
      ctx.fillStyle = "rgba(248,250,252,0.9)";
      ctx.fillText(`${m}m`, x, canvas.height / 2);
    }
  }

  // Checkered finish strip at right edge (bottom of ramp)
  const sq = 16;
  const finishX = canvas.width - 32;
  for (let row = 0; row < canvas.height / sq; row++) {
    for (let col = 0; col < 2; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? "#ffffff" : "#111827";
      ctx.fillRect(finishX + col * sq, row * sq, sq, sq);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createAngleSpriteTexture(angleDeg: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 96;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
  ctx.beginPath();
  ctx.roundRect(12, 14, 168, 68, 16);
  ctx.fill();
  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = "#fde68a";
  ctx.font = "bold 36px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`θ=${angleDeg}°`, canvas.width / 2, canvas.height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// --- Three.js Setup ---
function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  const width = canvasContainer.value.clientWidth || 800;
  const height = canvasContainer.value.clientHeight || 600;

  // Scene & Daylight Sky
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbfe0f7);
  scene.fog = new THREE.Fog(0xbfe0f7, 45, 130);

  // Camera
  camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 250);
  camera.position.set(-4, 11, 26);

  // Renderer
  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  // Lighting
  const hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x5c7a49, 0.9);
  hemiLight.position.set(0, 40, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff7e6, 1.8);
  sunLight.position.set(14, 28, 18);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 85;
  sunLight.shadow.camera.left = -28;
  sunLight.shadow.camera.right = 18;
  sunLight.shadow.camera.top = 24;
  sunLight.shadow.camera.bottom = -18;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Ground Meadow
  const grassGeo = new THREE.PlaneGeometry(180, 180);
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x74a35d,
    roughness: 0.95,
    metalness: 0.0,
  });
  const grassMesh = new THREE.Mesh(grassGeo, grassMat);
  grassMesh.rotation.x = -Math.PI / 2;
  grassMesh.position.y = -0.02;
  grassMesh.receiveShadow = true;
  scene.add(grassMesh);

  // Concrete Test Pad
  const padGeo = new THREE.BoxGeometry(36, 0.04, 14);
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.88,
    metalness: 0.05,
  });
  const padMesh = new THREE.Mesh(padGeo, padMat);
  padMesh.position.set(-7, -0.02, 0);
  padMesh.receiveShadow = true;
  scene.add(padMesh);

  // Anchor block at bottom edge (origin 0,0,0)
  const anchorGeo = new THREE.BoxGeometry(1.1, 0.48, RAMP_WIDTH + 0.5);
  const anchorMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.8,
    metalness: 0.15,
  });
  const anchorMesh = new THREE.Mesh(anchorGeo, anchorMat);
  anchorMesh.position.set(0.35, -0.22, 0);
  anchorMesh.receiveShadow = true;
  anchorMesh.castShadow = true;
  scene.add(anchorMesh);

  // Ramp Group (synced with rampBody)
  rampGroup = new THREE.Group();
  const deckTex = createDeckTexture();
  const deckSideMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.65,
    metalness: 0.35,
  });
  const deckTopMat = new THREE.MeshStandardMaterial({
    map: deckTex,
    roughness: 0.72,
    metalness: 0.08,
  });
  const deckGeo = new THREE.BoxGeometry(
    RAMP_LENGTH,
    RAMP_THICKNESS,
    RAMP_WIDTH
  );
  const deckMesh = new THREE.Mesh(deckGeo, [
    deckSideMat,
    deckSideMat,
    deckTopMat, // +Y face
    deckSideMat,
    deckSideMat,
    deckSideMat,
  ]);
  deckMesh.castShadow = true;
  deckMesh.receiveShadow = true;
  rampGroup.add(deckMesh);

  // Low steel side curbs on ramp edges
  const curbGeo = new THREE.BoxGeometry(RAMP_LENGTH, 0.14, 0.12);
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.45,
    metalness: 0.5,
  });
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(curbGeo, curbMat);
    curb.position.set(0, RAMP_THICKNESS / 2 + 0.06, side * (RAMP_WIDTH / 2 - 0.06));
    curb.castShadow = true;
    rampGroup.add(curb);
  }
  scene.add(rampGroup);

  // Support trestle group (updated dynamically in alignObjects)
  trestleGroup = new THREE.Group();
  scene.add(trestleGroup);

  // 3D Protractor arc group (updated dynamically in alignObjects)
  protractorGroup = new THREE.Group();
  scene.add(protractorGroup);

  // Sliding Crate Group (synced with crateBody)
  crateGroup = new THREE.Group();
  const initialFallback = createFallbackModel(
    crateHalfExtents.x * 2,
    crateHalfExtents.y * 2,
    crateHalfExtents.z * 2,
    0xb45309,
    true
  );
  loadedModels.push(initialFallback);
  crateVisualPivot = initialFallback.object;
  crateVisualPivot.position.y = -crateHalfExtents.y;
  crateGroup.add(crateVisualPivot);
  scene.add(crateGroup);

  // Force Vector Arrows Group (positioned at crate center)
  arrowsGroup = new THREE.Group();
  arrowGravity = new THREE.ArrowHelper(
    new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(),
    2,
    0xef4444,
    0.45,
    0.24
  );
  arrowNormal = new THREE.ArrowHelper(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(),
    2,
    0x10b981,
    0.45,
    0.24
  );
  arrowParallel = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(),
    1.5,
    0x38bdf8,
    0.4,
    0.22
  );
  arrowFriction = new THREE.ArrowHelper(
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(),
    1.2,
    0xf59e0b,
    0.4,
    0.22
  );
  arrowsGroup.add(arrowGravity, arrowNormal, arrowParallel, arrowFriction);
  arrowsGroup.visible = showForceVectors.value;
  scene.add(arrowsGroup);

  // Environment prop container
  scene.add(envGroup);
}

function initOrbitControls() {
  if (!camera || !renderer) return;
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI / 2 - 0.03;
  controls.minDistance = 6;
  controls.maxDistance = 65;
  controls.target.set(-7, 4, 0);
  controls.update();
}

function resetCameraView() {
  if (!camera || !controls) return;
  const rad = angleRad.value;
  const midX = (-RAMP_LENGTH * Math.cos(rad)) / 2;
  const midY = (RAMP_LENGTH * Math.sin(rad)) / 2;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const target = new THREE.Vector3(midX, Math.max(2, midY), 0);
  const basePos = new THREE.Vector3(midX + 6, Math.max(8, midY + 7), 25);
  const offset = basePos.sub(target);
  const finalDist = Math.min(
    controls.maxDistance * 0.9,
    offset.length() * aspectScale
  );
  offset.setLength(finalDist);
  camera.position.copy(target).add(offset);
  controls.target.copy(target);
  controls.update();
}

// --- Load Local Polyfork GLB Assets ---
async function loadPolyforkAssets() {
  isLoadingAssets.value = true;
  assetLoadError.value = false;

  const results = await Promise.allSettled([
    loadPolyforkModel("/models/polyfork/timber-crate.glb", {
      targetHeight: CRATE_TARGET_HEIGHT,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/timber-eur-pallet.glb", {
      targetLength: 1.5,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/oak-barrel.glb", {
      targetHeight: 1.05,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/traffic-cone.glb", {
      targetHeight: 0.72,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/guardrail.glb", {
      targetLength: 4.4,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/street-lamp.glb", {
      targetHeight: 5.5,
      alignBottomToZero: true,
    }),
    loadPolyforkModel("/models/polyfork/pine-tree.glb", {
      targetHeight: 6.2,
      alignBottomToZero: true,
    }),
  ]);

  const anyFailed = results.some((r) => r.status === "rejected");
  if (anyFailed) {
    assetLoadError.value = true;
  }

  // 1. Timber Crate (hero sliding block)
  const crateRes = results[0];
  let crateModel: NormalizedPolyforkModel;
  if (crateRes.status === "fulfilled") {
    crateModel = crateRes.value;
    loadedModels.push(crateModel);
  } else {
    crateModel = createFallbackModel(1.2, CRATE_TARGET_HEIGHT, 1.2, 0xb45309);
    loadedModels.push(crateModel);
  }

  // Replace fallback crate mesh and align cannon-es Box halfExtents
  if (crateVisualPivot) {
    crateGroup.remove(crateVisualPivot);
  }
  crateHalfExtents = crateModel.halfExtents.clone();
  crateVisualPivot = crateModel.object;
  crateVisualPivot.position.set(0, -crateHalfExtents.y, 0);
  crateGroup.add(crateVisualPivot);

  // Rebuild crateBody shape to match normalized GLB bounds exactly
  crateBody.shapes = [];
  crateBody.shapeOffsets = [];
  crateBody.shapeOrientations = [];
  crateBody.addShape(new CANNON.Box(crateHalfExtents));
  crateBody.updateMassProperties();
  crateBody.updateBoundingRadius();

  // 2. Pallets near landing zone
  const palletRes = results[1];
  if (palletRes.status === "fulfilled") {
    loadedModels.push(palletRes.value);
    const palletPositions: Array<[number, number, number]> = [
      [5.5, 4.2, 0.1],
      [7.2, 4.2, -0.15],
      [5.5, 4.2, 0.25], // stacked
    ];
    palletPositions.forEach(([x, z, rotY], idx) => {
      const p = palletRes.value.object.clone();
      p.position.set(x, idx === 2 ? palletRes.value.size.y : 0, z);
      p.rotation.y = rotY;
      envGroup.add(p);
    });
  }

  // 3. Oak Barrels beside pallets
  const barrelRes = results[2];
  if (barrelRes.status === "fulfilled") {
    loadedModels.push(barrelRes.value);
    const barrelCoords: Array<[number, number, number]> = [
      [4.0, 4.8, 0.2],
      [4.7, 5.2, 1.4],
      [-21.2, -4.6, 0.8],
    ];
    for (const [x, z, rotY] of barrelCoords) {
      const b = barrelRes.value.object.clone();
      b.position.set(x, 0, z);
      b.rotation.y = rotY;
      envGroup.add(b);
    }
  }

  // 4. Traffic Cones framing test pad
  const coneRes = results[3];
  if (coneRes.status === "fulfilled") {
    loadedModels.push(coneRes.value);
    const coneCoords: Array<[number, number]> = [
      [2.2, 3.3],
      [2.2, -3.3],
      [-4.0, 4.0],
      [-10.0, 4.0],
      [-16.0, 4.0],
      [-22.0, 3.8],
    ];
    for (const [x, z] of coneCoords) {
      const c = coneRes.value.object.clone();
      c.position.set(x, 0, z);
      envGroup.add(c);
    }
  }

  // 5. Guardrails along the back edge of the concrete test pad
  const railRes = results[4];
  if (railRes.status === "fulfilled") {
    loadedModels.push(railRes.value);
    for (let x = -21; x <= 7; x += 4.6) {
      const r = railRes.value.object.clone();
      r.position.set(x, 0, -6.4);
      envGroup.add(r);
    }
  }

  // 6. Street Lamps behind guardrails
  const lampRes = results[5];
  if (lampRes.status === "fulfilled") {
    loadedModels.push(lampRes.value);
    for (const x of [-18, -6, 6]) {
      const l = lampRes.value.object.clone();
      l.position.set(x, 0, -8.2);
      envGroup.add(l);
    }
  }

  // 7. Pine Trees scattered across background meadow
  const treeRes = results[6];
  if (treeRes.status === "fulfilled") {
    loadedModels.push(treeRes.value);
    const treePlacements: Array<[number, number, number]> = [
      [-29, -11, 1.15],
      [-23, -15, 0.95],
      [-15, -14, 1.25],
      [-8, -17, 1.0],
      [0, -14, 1.1],
      [9, -13, 1.3],
      [15, -10, 0.9],
      [-29, 4, 1.0],
      [-26, 11, 1.2],
      [14, 6, 1.05],
    ];
    for (const [x, z, scale] of treePlacements) {
      const t = treeRes.value.object.clone();
      t.position.set(x, 0, z);
      t.scale.setScalar(scale);
      t.rotation.y = ((x * 13 + z * 7) % 10) * 0.6;
      envGroup.add(t);
    }
  }

  isLoadingAssets.value = false;
}

// --- Physics Setup ---
function initPhysics() {
  world = new CANNON.World();
  world.gravity.set(0, -params.gravity, 0);
  world.broadphase = new CANNON.SAPBroadphase(world);
  (world.solver as CANNON.GSSolver).iterations = 12;

  rampMaterial = new CANNON.Material("ramp");
  crateMaterial = new CANNON.Material("crate");
  // Set engine contact friction to 0 to avoid cannon-es Box-vs-Box 4-point
  // GSSolver friction lockup; exact kinetic friction f_k = μmg cos(θ) is applied
  // explicitly in stepSimulation().
  contactMaterial = new CANNON.ContactMaterial(rampMaterial, crateMaterial, {
    friction: 0,
    restitution: 0.0,
    contactEquationStiffness: 1e7,
    contactEquationRelaxation: 3,
  });
  world.addContactMaterial(contactMaterial);

  // Static Ramp Body
  const rampShape = new CANNON.Box(
    new CANNON.Vec3(RAMP_LENGTH / 2, RAMP_THICKNESS / 2, RAMP_WIDTH / 2)
  );
  rampBody = new CANNON.Body({ mass: 0, material: rampMaterial });
  rampBody.addShape(rampShape);
  world.addBody(rampBody);

  // Dynamic Sliding Crate Body (rotation locked so it cleanly slides)
  crateBody = new CANNON.Body({
    mass: params.mass,
    material: crateMaterial,
    linearDamping: 0,
    angularDamping: 1,
  });
  crateBody.addShape(new CANNON.Box(crateHalfExtents));
  crateBody.angularFactor.set(0, 0, 0);
  world.addBody(crateBody);

  alignObjects();
}

function updateSupportTrestle(rad: number) {
  // Clean previous trestle meshes
  while (trestleGroup.children.length > 0) {
    const child = trestleGroup.children.pop()!;
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
    }
  }

  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.5,
    metalness: 0.65,
  });

  const footerMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.6,
    metalness: 0.25,
  });

  // Add two pairs of vertical struts under the ramp
  for (const frac of [0.42, 0.84]) {
    const distFromOrigin = RAMP_LENGTH * frac;
    const pillarX = -distFromOrigin * Math.cos(rad);
    const undersideY =
      distFromOrigin * Math.sin(rad) - RAMP_THICKNESS * Math.cos(rad);

    if (undersideY < 0.2) continue;

    for (const side of [-1, 1]) {
      const z = side * (RAMP_WIDTH / 2 - 0.35);
      const colGeo = new THREE.BoxGeometry(0.28, undersideY, 0.28);
      const col = new THREE.Mesh(colGeo, steelMat);
      col.position.set(pillarX, undersideY / 2, z);
      col.castShadow = true;
      col.receiveShadow = true;
      trestleGroup.add(col);

      const footGeo = new THREE.BoxGeometry(0.56, 0.14, 0.56);
      const foot = new THREE.Mesh(footGeo, footerMat);
      foot.position.set(pillarX, 0.07, z);
      foot.receiveShadow = true;
      trestleGroup.add(foot);
    }

    // Horizontal cross-beam tying the pair together
    const beamGeo = new THREE.BoxGeometry(0.22, 0.22, RAMP_WIDTH - 0.6);
    const beam = new THREE.Mesh(beamGeo, steelMat);
    beam.position.set(pillarX, Math.max(0.35, undersideY * 0.55), 0);
    beam.castShadow = true;
    trestleGroup.add(beam);
  }
}

function updateProtractor(rad: number) {
  while (protractorGroup.children.length > 0) {
    const child = protractorGroup.children.pop()!;
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
    }
  }
  if (angleLabelTexture) {
    angleLabelTexture.dispose();
    angleLabelTexture = null;
  }

  const z = RAMP_WIDTH / 2 + 0.18;
  const arcRadius = 3.2;

  // Baseline reference along -X
  const baseGeo = new THREE.BoxGeometry(arcRadius + 0.6, 0.06, 0.06);
  const baseMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.set(-(arcRadius + 0.6) / 2, 0.04, z);
  protractorGroup.add(baseMesh);

  if (rad > 0.02) {
    // Filled translucent wedge
    const wedgeGeo = new THREE.CircleGeometry(
      arcRadius,
      24,
      Math.PI - rad,
      rad
    );
    const wedgeMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    });
    const wedge = new THREE.Mesh(wedgeGeo, wedgeMat);
    wedge.position.set(0, 0.02, z);
    protractorGroup.add(wedge);

    // Outer arc rim
    const rimGeo = new THREE.RingGeometry(
      arcRadius - 0.08,
      arcRadius,
      32,
      1,
      Math.PI - rad,
      rad
    );
    const rimMat = new THREE.MeshBasicMaterial({
      color: 0xd97706,
      side: THREE.DoubleSide,
    });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.set(0, 0.02, z + 0.01);
    protractorGroup.add(rim);
  }

  // Sprite angle label
  angleLabelTexture = createAngleSpriteTexture(params.angle);
  const spriteMat = new THREE.SpriteMaterial({
    map: angleLabelTexture,
    transparent: true,
  });
  angleLabelSprite = new THREE.Sprite(spriteMat);
  const labelAngle = Math.PI - Math.max(rad / 2, 0.16);
  const labelR = arcRadius + 1.05;
  angleLabelSprite.position.set(
    Math.cos(labelAngle) * labelR,
    Math.max(0.7, Math.sin(labelAngle) * labelR),
    z + 0.1
  );
  angleLabelSprite.scale.set(2.4, 1.2, 1);
  protractorGroup.add(angleLabelSprite);
}

/**
 * Align the ramp so its top-surface bottom edge sits at world (0, 0, 0)
 * and rises upward into negative X (-X, +Y). Place the crate at the top edge.
 */
function alignObjects() {
  if (!world || !rampBody || !crateBody || !rampGroup || !crateGroup) return;

  world.gravity.set(0, -params.gravity, 0);
  crateBody.mass = params.mass;
  crateBody.updateMassProperties();
  // Engine contact stays frictionless; kinetic friction is applied explicitly each step
  contactMaterial.friction = 0;

  const rad = angleRad.value;
  const quat = new CANNON.Quaternion();
  quat.setFromAxisAngle(new CANNON.Vec3(0, 0, 1), -rad);

  // Local point at bottom-right corner of the TOP face: (+L/2, +t/2, 0)
  const localBottomTopEdge = new CANNON.Vec3(
    RAMP_LENGTH / 2,
    RAMP_THICKNESS / 2,
    0
  );
  const worldOffset = quat.vmult(localBottomTopEdge);
  const rampCenter = new CANNON.Vec3(
    -worldOffset.x,
    -worldOffset.y,
    -worldOffset.z
  );

  rampBody.position.copy(rampCenter);
  rampBody.quaternion.copy(quat);

  rampGroup.position.set(rampCenter.x, rampCenter.y, rampCenter.z);
  rampGroup.quaternion.set(quat.x, quat.y, quat.z, quat.w);

  // Crate start position near top edge of ramp
  const localCrateStart = new CANNON.Vec3(
    -RAMP_LENGTH / 2 + START_MARGIN,
    RAMP_THICKNESS / 2 + crateHalfExtents.y + 0.004,
    0
  );
  const crateWorldOffset = quat.vmult(localCrateStart);
  const startPos = rampCenter.vadd(crateWorldOffset);

  crateBody.position.copy(startPos);
  crateBody.quaternion.copy(quat);
  crateBody.velocity.set(0, 0, 0);
  crateBody.angularVelocity.set(0, 0, 0);
  crateBody.force.set(0, 0, 0);
  crateBody.torque.set(0, 0, 0);

  initialPosVec.copy(startPos);
  initialHeight = Math.max(0, startPos.y - crateHalfExtents.y * Math.cos(rad));
  initialTotalEnergy = params.mass * params.gravity * initialHeight;
  maxSlideDistance = RAMP_LENGTH - START_MARGIN - crateHalfExtents.x - 0.1;

  crateGroup.position.set(startPos.x, startPos.y, startPos.z);
  crateGroup.quaternion.set(quat.x, quat.y, quat.z, quat.w);

  updateSupportTrestle(rad);
  updateProtractor(rad);
  updateForceDisplay(0);
}

function updateForceDisplay(currentSpeed: number) {
  if (!arrowsGroup || !crateBody) return;

  const rad = angleRad.value;
  const weight = params.mass * params.gravity;
  const fNormal = weight * Math.cos(rad);
  const fParallel = weight * Math.sin(rad);
  const fFriction =
    willSlide.value || currentSpeed > 0.02
      ? Math.min(params.friction * fNormal, currentSpeed > 0.02 ? params.friction * fNormal : fParallel)
      : fParallel;

  // Normalize arrow scale cleanly relative to weight
  const scale = 2.6 / Math.max(weight, 1e-3);
  const origin = new THREE.Vector3(
    crateBody.position.x,
    crateBody.position.y,
    crateBody.position.z
  );
  arrowsGroup.position.copy(origin);

  const downDir = new THREE.Vector3(0, -1, 0);
  const normalDir = new THREE.Vector3(Math.sin(rad), Math.cos(rad), 0);
  const downSlopeDir = new THREE.Vector3(Math.cos(rad), -Math.sin(rad), 0);
  const upSlopeDir = new THREE.Vector3(-Math.cos(rad), Math.sin(rad), 0);

  arrowGravity.setDirection(downDir);
  arrowGravity.setLength(Math.max(0.2, weight * scale), 0.4, 0.22);

  arrowNormal.setDirection(normalDir);
  arrowNormal.setLength(Math.max(0.2, fNormal * scale), 0.4, 0.22);

  if (fParallel > 0.01) {
    arrowParallel.visible = true;
    arrowParallel.setDirection(downSlopeDir);
    arrowParallel.setLength(Math.max(0.18, fParallel * scale), 0.36, 0.2);
  } else {
    arrowParallel.visible = false;
  }

  if (fFriction > 0.01) {
    arrowFriction.visible = true;
    arrowFriction.setDirection(upSlopeDir);
    arrowFriction.setLength(Math.max(0.18, fFriction * scale), 0.36, 0.2);
  } else {
    arrowFriction.visible = false;
  }
}

function updateStaticReadout() {
  const rad = angleRad.value;
  const weight = params.mass * params.gravity;
  const fNormal = weight * Math.cos(rad);
  const fParallel = weight * Math.sin(rad);
  const fFriction = willSlide.value ? params.friction * fNormal : fParallel;

  liveData.t = "0.00";
  liveData.d = "0.00";
  liveData.h = initialHeight.toFixed(2);
  liveData.v = "0.00";
  liveData.a = (willSlide.value ? theoreticalAccel.value : 0).toFixed(2);
  liveData.fParallel = fParallel.toFixed(2);
  liveData.fNormal = fNormal.toFixed(2);
  liveData.fFriction = fFriction.toFixed(2);
  liveData.ke = "0.00";
  liveData.pe = initialTotalEnergy.toFixed(2);
  liveData.eTot = initialTotalEnergy.toFixed(2);
  liveData.wLoss = "0.00";
}

// --- Simulation Controls ---
function onParamInput() {
  if (isRunning.value) {
    needsReset.value = true;
  } else {
    resetSimulation();
  }
}

function setGravity(g: number) {
  params.gravity = g;
  onParamInput();
}

function startSimulation() {
  if (needsReset.value || hasFinished.value) {
    resetSimulation();
  }
  isRunning.value = true;
  isPaused.value = false;
  needsReset.value = false;
  hasFinished.value = false;
}

function togglePause() {
  if (!isRunning.value) return;
  isPaused.value = !isPaused.value;
  if (isPaused.value && logs.value.length > 0) {
    updateChart();
  }
}

function resetSimulation() {
  isRunning.value = false;
  isPaused.value = false;
  needsReset.value = false;
  hasFinished.value = false;
  currentTime.value = 0;
  currentDistance.value = 0;
  prevSpeed = 0;
  smoothedAccel = 0;
  chartFrameCounter = 0;
  clearLogs();
  resetChart();
  alignObjects();
  updateStaticReadout();
}

function stepSimulation() {
  if (!isRunning.value || isPaused.value || !world || !crateBody) return;

  // Enforce clean static hold when tan(theta) <= mu so tiny solver creep doesn't occur
  if (!willSlide.value) {
    currentTime.value += FIXED_TIME_STEP;
    crateBody.velocity.set(0, 0, 0);
    updateForceDisplay(0);
    logFrame(buildCurrentState(0, 0));
    return;
  }

  // Apply exact kinetic friction up the slope: f_k = μ * m * g * cos(θ)
  const rad = angleRad.value;
  const fKinetic = params.friction * params.mass * params.gravity * Math.cos(rad);
  crateBody.force.set(
    -Math.cos(rad) * fKinetic,
    Math.sin(rad) * fKinetic,
    0
  );

  world.step(FIXED_TIME_STEP);
  currentTime.value += FIXED_TIME_STEP;

  // Calculate slide distance along ramp surface
  const dist = crateBody.position.distanceTo(initialPosVec);
  currentDistance.value = Math.min(dist, maxSlideDistance);

  // Sync visual crate
  crateGroup.position.set(
    crateBody.position.x,
    crateBody.position.y,
    crateBody.position.z
  );
  crateGroup.quaternion.set(
    crateBody.quaternion.x,
    crateBody.quaternion.y,
    crateBody.quaternion.z,
    crateBody.quaternion.w
  );

  const speed = crateBody.velocity.length();
  const rawAccel = (speed - prevSpeed) / FIXED_TIME_STEP;
  smoothedAccel = smoothedAccel * 0.8 + rawAccel * 0.2;
  prevSpeed = speed;

  updateForceDisplay(speed);
  logFrame(buildCurrentState(speed, Math.max(0, smoothedAccel)));

  // Stop condition when crate reaches the bottom finish line
  if (dist >= maxSlideDistance) {
    isRunning.value = false;
    isPaused.value = false;
    hasFinished.value = true;
    updateChart();
  }
}

function buildCurrentState(speed: number, accel: number): SimulationLog {
  const rad = angleRad.value;
  const height = Math.max(
    0,
    crateBody.position.y - crateHalfExtents.y * Math.cos(rad)
  );
  const weight = params.mass * params.gravity;
  const fNormal = weight * Math.cos(rad);
  const fParallel = weight * Math.sin(rad);
  const fFriction = willSlide.value ? params.friction * fNormal : fParallel;
  const ke = 0.5 * params.mass * speed * speed;
  const pe = params.mass * params.gravity * height;
  const eTotal = ke + pe;
  const wLoss = Math.max(0, initialTotalEnergy - eTotal);

  return {
    t: currentTime.value,
    distance: currentDistance.value,
    height,
    x: crateBody.position.x,
    y: crateBody.position.y,
    speed,
    vx: crateBody.velocity.x,
    vy: crateBody.velocity.y,
    acceleration: accel,
    fParallel,
    fNormal,
    fFriction,
    ke,
    pe,
    eTotal,
    wLoss,
  };
}

// --- Data Logging ---
function logFrame(state: SimulationLog) {
  logs.value.push(state);

  liveData.t = state.t.toFixed(2);
  liveData.d = state.distance.toFixed(2);
  liveData.h = state.height.toFixed(2);
  liveData.v = state.speed.toFixed(2);
  liveData.a = state.acceleration.toFixed(2);
  liveData.fParallel = state.fParallel.toFixed(2);
  liveData.fNormal = state.fNormal.toFixed(2);
  liveData.fFriction = state.fFriction.toFixed(2);
  liveData.ke = state.ke.toFixed(2);
  liveData.pe = state.pe.toFixed(2);
  liveData.eTot = state.eTotal.toFixed(2);
  liveData.wLoss = state.wLoss.toFixed(2);

  // Live real-time chart update (throttled for smooth 60 FPS rendering)
  chartFrameCounter++;
  if (chartFrameCounter >= CHART_UPDATE_INTERVAL || logs.value.length === 1) {
    chartFrameCounter = 0;
    updateChart();
  }
}

function clearLogs() {
  logs.value = [];
}

function exportLogsToCSV() {
  if (logs.value.length === 0) return;

  const headers = [
    "time_s",
    "distance_m",
    "height_m",
    "x_m",
    "y_m",
    "speed_m_s",
    "vx_m_s",
    "vy_m_s",
    "acceleration_m_s2",
    "f_parallel_N",
    "f_normal_N",
    "f_friction_N",
    "kinetic_energy_J",
    "potential_energy_J",
    "total_energy_J",
    "friction_loss_J",
  ];
  const rows = logs.value.map((l) =>
    [
      l.t.toFixed(4),
      l.distance.toFixed(4),
      l.height.toFixed(4),
      l.x.toFixed(4),
      l.y.toFixed(4),
      l.speed.toFixed(4),
      l.vx.toFixed(4),
      l.vy.toFixed(4),
      l.acceleration.toFixed(4),
      l.fParallel.toFixed(4),
      l.fNormal.toFixed(4),
      l.fFriction.toFixed(4),
      l.ke.toFixed(4),
      l.pe.toFixed(4),
      l.eTotal.toFixed(4),
      l.wLoss.toFixed(4),
    ].join(",")
  );
  downloadFile([headers.join(","), ...rows].join("\n"), "incline_logs.csv");
}

// --- Render Loop ---
function renderLoop() {
  animationFrameId = requestAnimationFrame(renderLoop);
  stepSimulation();
  controls?.update();
  renderer?.render(scene, camera);
}

// --- Chart.js ---
function initChart() {
  if (!chartCanvas.value) return;

  chartInstance = new Chart(chartCanvas.value, {
    type: "line",
    data: {
      labels: [],
      datasets: [],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      scales: {
        x: {
          title: { display: true, text: ui.value.chartTimeAxis },
          ticks: { maxTicksLimit: 8 },
        },
        y: {
          title: { display: true, text: ui.value.chartValue },
        },
      },
      plugins: {
        legend: { display: true, position: "top" },
      },
    },
  });
}

function resetChart() {
  hasPlottedChart.value = false;
  if (!chartInstance) return;
  chartInstance.data.labels = [];
  chartInstance.data.datasets = [];
  chartInstance.update();
}

function updateChart() {
  if (!chartInstance || logs.value.length === 0) return;

  const step = Math.max(1, Math.ceil(logs.value.length / 280));
  const sampled: SimulationLog[] = [];
  for (let i = 0; i < logs.value.length; i += step) {
    sampled.push(logs.value[i]!);
  }
  const last = logs.value[logs.value.length - 1]!;
  if (sampled[sampled.length - 1] !== last) {
    sampled.push(last);
  }

  const labels = sampled.map((l) => l.t.toFixed(2));
  plottedVariable = chartConfig.variable;

  let yTitle = ui.value.chartValue;
  if (plottedVariable === "energy") {
    yTitle = ui.value.chartEnergyY;
    chartInstance.data.datasets = [
      {
        label: ui.value.chartKe,
        data: sampled.map((l) => l.ke),
        borderColor: "#10b981",
        backgroundColor: "rgba(16,185,129,0.12)",
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.15,
      },
      {
        label: ui.value.chartPe,
        data: sampled.map((l) => l.pe),
        borderColor: "#3b82f6",
        backgroundColor: "rgba(59,130,246,0.12)",
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.15,
      },
      {
        label: ui.value.chartEtot,
        data: sampled.map((l) => l.eTotal),
        borderColor: "#f59e0b",
        backgroundColor: "rgba(245,158,11,0.1)",
        borderWidth: 2,
        borderDash: [5, 4],
        pointRadius: 0,
        tension: 0.15,
      },
    ];
  } else {
    let label = "";
    let color = "#3b82f6";
    let values: number[] = [];

    switch (plottedVariable) {
      case "distance":
        label = ui.value.chartDistLabel;
        yTitle = ui.value.chartDistY;
        color = "#3b82f6";
        values = sampled.map((l) => l.distance);
        break;
      case "velocity":
        label = ui.value.chartVelLabel;
        yTitle = ui.value.chartVelY;
        color = "#10b981";
        values = sampled.map((l) => l.speed);
        break;
      case "acceleration":
        label = ui.value.chartAccLabel;
        yTitle = ui.value.chartAccY;
        color = "#f97316";
        values = sampled.map((l) => l.acceleration);
        break;
      case "height":
        label = ui.value.chartHeightLabel;
        yTitle = ui.value.chartHeightY;
        color = "#8b5cf6";
        values = sampled.map((l) => l.height);
        break;
    }

    chartInstance.data.datasets = [
      {
        label,
        data: values,
        borderColor: color,
        backgroundColor: color + "20",
        borderWidth: 2,
        pointRadius: 0,
        fill: true,
        tension: 0.15,
      },
    ];
  }

  chartInstance.data.labels = labels;
  if (chartInstance.options.scales?.y) {
    (chartInstance.options.scales.y as { title?: { display: boolean; text: string } }).title = { display: true, text: yTitle };
  }
  chartInstance.update();
  hasPlottedChart.value = true;
}

function exportChartCSV() {
  if (!chartInstance || !hasPlottedChart.value) return;
  const labels = (chartInstance.data.labels as string[]) || [];
  const datasets = chartInstance.data.datasets;
  if (datasets.length === 0) return;

  const header = ["time_s", ...datasets.map((d) => d.label || "value")].join(
    ","
  );
  const rows = labels.map((t, i) => {
    const vals = datasets.map((d) => {
      const v = d.data[i];
      return typeof v === "number" ? v.toFixed(4) : String(v ?? "");
    });
    return [t, ...vals].join(",");
  });

  downloadFile([header, ...rows].join("\n"), `incline_chart_${plottedVariable}.csv`);
}

function downloadFile(content: string, filename: string) {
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

// --- Sidebar Resize Logic (strict pixel clamping) ---
function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing = true;
  document.body.style.cursor = "col-resize";
}

function handleMouseMove(e: MouseEvent) {
  if (!isResizing) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    handleMouseUp();
    return;
  }
  const maxDynamic = window.innerWidth - MIN_CANVAS_WIDTH - RESIZER_WIDTH;
  const maxAllowed = Math.max(
    MIN_SIDEBAR_WIDTH,
    Math.min(MAX_SIDEBAR_WIDTH, maxDynamic)
  );
  const desired = window.innerWidth - e.clientX;
  sidebarWidth.value = Math.min(maxAllowed, Math.max(MIN_SIDEBAR_WIDTH, desired));
  handleResize();
}

function handleMouseUp() {
  if (!isResizing) return;
  isResizing = false;
  document.body.style.cursor = "";
}

function handleResize() {
  if (!canvasContainer.value || !renderer || !camera) return;

  if (window.innerWidth >= DESKTOP_BREAKPOINT) {
    const maxDynamic = window.innerWidth - MIN_CANVAS_WIDTH - RESIZER_WIDTH;
    const maxAllowed = Math.max(
      MIN_SIDEBAR_WIDTH,
      Math.min(MAX_SIDEBAR_WIDTH, maxDynamic)
    );
    if (sidebarWidth.value > maxAllowed) {
      sidebarWidth.value = maxAllowed;
    }
  }

  const width = canvasContainer.value.clientWidth;
  const height = canvasContainer.value.clientHeight;
  if (width <= 0 || height <= 0) return;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
  if (chartInstance && activeMobileTab.value === "chart") {
    chartInstance.resize();
  }
}
</script>

<style scoped>
canvas {
  display: block;
}
::-webkit-scrollbar {
  width: 8px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background-color: rgba(156, 163, 175, 0.5);
  border-radius: 4px;
}
</style>
