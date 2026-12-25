<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Simulation Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[290px] max-h-[450px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#0b1220]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
      ></canvas>

      <!-- Client Loading Placeholder -->
      <div
        v-if="!isClient"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#0b1220] text-slate-200"
      >
        <span class="loading loading-spinner loading-md text-sky-400 mr-2"></span>
        {{ ui.loadingEnv }}
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact Physics HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[235px]"
        >
          <div
            class="font-bold text-sky-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon
              name="lucide:refresh-cw"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 items-center">
            <span class="text-slate-300">{{ ui.hudRegime }}</span>
            <span
              class="font-bold px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] whitespace-nowrap"
              :class="regimeInfo.badgeClass"
            >
              {{ regimeInfo.shortLabel }}
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">θ / h</span>
            <span class="font-semibold text-amber-200">
              {{ displayThetaDeg.toFixed(1) }}° / {{ curHeight.toFixed(2) }} m
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">v</span>
            <span class="font-bold text-emerald-300">
              {{ curSpeed.toFixed(2) }} m/s
              <span class="hidden sm:inline text-slate-400 font-normal">
                ({{ curSpeedRatio.toFixed(2) }}√gR)
              </span>
            </span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4">
              <span class="text-slate-300">{{ radialForceSymbol }}</span>
              <span
                class="font-bold"
                :class="
                  curRadialForce < -0.05
                    ? 'text-amber-300'
                    : curRadialForce <= 0.05 && motionState !== 'circular'
                      ? 'text-rose-300'
                      : 'text-sky-300'
                "
              >
                {{ curRadialForce.toFixed(2) }} N
              </span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>v<sub>min,bot</sub></span>
              <span class="text-cyan-300">
                {{ vMinBottom.toFixed(2) }} m/s ({{ minBottomRatioLabel }})
              </span>
            </div>
            <div
              v-if="predictedDetachDeg !== null"
              class="flex justify-between gap-4 text-amber-300"
            >
              <span>θ<sub>detach</sub></span>
              <span>{{ predictedDetachDeg.toFixed(1) }}°</span>
            </div>
          </div>
        </div>

        <!-- Top Right Quick Actions -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[40%] sm:max-w-none"
        >
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              isPaused
                ? 'btn-warning border-warning'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="isPaused ? ui.resume : ui.pause"
            @click="togglePause"
          >
            <Icon
              :name="isPaused ? 'lucide:play' : 'lucide:pause'"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
            <span class="hidden sm:inline">{{
              isPaused ? ui.resumeShort : ui.pauseShort
            }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border bg-sky-600/85 text-white border-sky-400/50 hover:bg-sky-500"
            :title="ui.relaunchTitle"
            @click="resetAndLaunch"
          >
            <Icon name="lucide:rocket" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.launchShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/78 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.resetCameraTitle"
            @click="resetCameraView"
          >
            <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/78 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.helpTitle"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:help-circle" class="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar (Status Toast + Legend) -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <!-- Detachment / Derailment Event Badge -->
        <div
          v-if="hasDetachedEvent"
          class="flex items-center gap-1.5 rounded-xl bg-amber-950/90 text-amber-200 backdrop-blur-sm px-2.5 py-1.5 text-[10px] sm:text-xs font-mono border border-amber-400/50 shadow-lg max-w-full"
        >
          <Icon
            name="lucide:alert-triangle"
            class="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-400 shrink-0"
          />
          <span class="truncate">
            {{
              mode === 'coaster'
                ? ui.derailBadge(lastDetachAngleDeg)
                : ui.slackBadge(lastDetachAngleDeg)
            }}
          </span>
        </div>
        <div
          v-else-if="mode === 'rod' && curRadialForce < -0.05"
          class="flex items-center gap-1.5 rounded-xl bg-amber-950/85 text-amber-200 backdrop-blur-sm px-2.5 py-1.5 text-[10px] sm:text-xs font-mono border border-amber-400/40 shadow-lg max-w-full"
        >
          <Icon
            name="lucide:arrow-up-from-dot"
            class="h-3.5 w-3.5 text-amber-400 shrink-0"
          />
          <span>{{ ui.rodCompressionBadge }}</span>
        </div>

        <!-- Legend -->
        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/78 text-slate-100 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] font-mono shadow border border-white/10 flex flex-wrap gap-x-2.5 gap-y-0.5 sm:gap-x-3"
        >
          <span v-if="showVelocityVec" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
            v&#x20d7;
          </span>
          <span v-if="showGravityVec" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-rose-400"></span>
            mg&#x20d7;
          </span>
          <span v-if="showRadialVec" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-sky-400"></span>
            {{ radialForceSymbol }}&#x20d7;
          </span>
          <span v-if="showWeightComponents" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-purple-400"></span>
            mg sinθ
          </span>
          <span v-if="showWeightComponents" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-amber-400"></span>
            mg cosθ
          </span>
          <span v-if="showTrail" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-amber-500"></span>
            {{ ui.legendProjectile }}
          </span>
        </div>
      </div>

      <!-- Physics Help Modal -->
      <dialog class="modal" :class="{ 'modal-open': showHelpModal }">
        <div
          class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6 bg-base-100 border border-base-300 text-base-content"
        >
          <h3 class="font-bold text-xl sm:text-2xl mb-4 flex items-center gap-2">
            <Icon
              name="lucide:graduation-cap"
              class="text-primary text-2xl sm:text-3xl shrink-0"
            />
            {{ ui.helpTitle }}
          </h3>

          <div
            v-if="isZh"
            class="space-y-4 text-sm leading-relaxed overflow-y-auto max-h-[68dvh] pr-2"
          >
            <section>
              <h4 class="font-bold text-base sm:text-lg text-secondary">
                1. 力學能守恆與速度關係
              </h4>
              <p>
                設最低點角度為 <MathLatex formula="\theta = 0" />（高度 <MathLatex formula="h = 0" />），最高點為 <MathLatex formula="\theta = \pi" />（高度 <MathLatex formula="h = 2R" />）。忽略空氣阻力時，任一角度的瞬時速率由力學能守恆決定：
              </p>
              <div
                class="bg-base-200 p-3 rounded-lg my-2 text-center overflow-x-auto"
              >
                <MathLatex
                  formula="\frac{1}{2}mv_0^2 = \frac{1}{2}mv^2 + mgR(1-\cos\theta) \implies v(\theta) = \sqrt{v_0^2 - 2gR(1-\cos\theta)}"
                  :inline="false"
                />
              </div>
            </section>

            <section>
              <h4 class="font-bold text-base sm:text-lg text-secondary">
                2. 徑向受力與臨界條件（細繩／雲霄飛車內軌）
              </h4>
              <p>
                指向圓心方向為正，張力 <MathLatex formula="T" /> 或正向力 <MathLatex formula="N" /> 與重力徑向分力共同提供向心力：
              </p>
              <div
                class="bg-base-200 p-3 rounded-lg my-2 text-center overflow-x-auto"
              >
                <MathLatex
                  formula="T\text{ (或 }N\text{)} = m\left(\frac{v^2}{R} + g\cos\theta\right) = m\left(\frac{v_0^2}{R} - 2g + 3g\cos\theta\right)"
                  :inline="false"
                />
              </div>
              <ul class="list-disc ml-6 space-y-1">
                <li>
                  <strong>最高點臨界速度：</strong>細繩與雲霄飛車內軌只能「拉」或「推向圓心」，不能提供離心力，故最高點須滿足 <MathLatex formula="T, N \ge 0 \implies v_{\text{top}} \ge \sqrt{gR}" />。
                </li>
                <li>
                  <strong>最低點最小初速：</strong>代回能量守恆得 <MathLatex formula="v_{\text{bottom}} = \sqrt{5gR} \approx 2.236\sqrt{gR}" />。
                </li>
                <li>
                  <strong>剛性輕桿模式：</strong>輕桿可承受<strong>壓力</strong>（<MathLatex formula="T < 0" />，以琥珀色顯示），因此只需在最高點速率 <MathLatex formula="v_{\text{top}} \ge 0" />，最低點最小初速降為 <MathLatex formula="v_{\text{bottom}} = \sqrt{4gR} = 2\sqrt{gR}" />。
                </li>
              </ul>
            </section>

            <section>
              <h4 class="font-bold text-base sm:text-lg text-secondary">
                3. 失去張力／脫軌角度與斜拋軌跡
              </h4>
              <p>
                當細繩或內軌模式的初速介於 <MathLatex formula="\sqrt{2gR} < v_0 < \sqrt{5gR}" /> 之間，物體雖能越過水平高度（<MathLatex formula="\theta = 90^\circ" />），但會在到達最高點前失去接觸（<MathLatex formula="T = 0" /> 或 <MathLatex formula="N = 0" />）：
              </p>
              <div
                class="bg-base-200 p-3 rounded-lg my-2 text-center overflow-x-auto"
              >
                <MathLatex
                  formula="\cos\theta_{\text{detach}} = \frac{2}{3} - \frac{v_0^2}{3gR}, \qquad v_{\text{detach}} = \sqrt{\frac{v_0^2 - 2gR}{3}}"
                  :inline="false"
                />
              </div>
              <p class="text-xs opacity-80">
                脫離瞬間後，軌跡立即由青色圓周轉為<strong>琥珀色拋物線（斜拋運動）</strong>；細繩模式會呈現鬆弛下垂的虛線，並在再次拉直時（<MathLatex formula="|\vec{r}| = R" />）模擬非彈性繃緊。當 <MathLatex formula="v_0 \le \sqrt{2gR}" /> 時，物體不會超過水平面，而是在下半圓如單擺般往復擺盪。
              </p>
            </section>

            <section>
              <h4 class="font-bold text-base sm:text-lg text-secondary">
                4. 互動操作說明
              </h4>
              <ul class="list-disc ml-6 space-y-1">
                <li>切換「細繩繫球」、「雲霄飛車軌道」與「剛性輕桿」，比較三種約束的差異。</li>
                <li>點選底部初速快捷按鈕（如 <MathLatex formula="2.15\sqrt{gR}" /> 脫軌示範或 <MathLatex formula="\sqrt{5gR}" /> 臨界通過），並開啟「慢動作」觀察最高點與脫軌瞬間。</li>
                <li>拖曳 3D 畫面可旋轉視角，滾輪縮放；在右側圖表切換「能量長條圖」、「角度曲線」與「即時時間序列」。</li>
              </ul>
            </section>
          </div>

          <div
            v-else
            class="space-y-4 text-sm leading-relaxed overflow-y-auto max-h-[68dvh] pr-2"
          >
            <section>
              <h4 class="font-bold text-base sm:text-lg text-secondary">
                1. Conservation of Energy &amp; Speed
              </h4>
              <p>
                Measuring angle <MathLatex formula="\theta = 0" /> at the bottom
                (<MathLatex formula="h = 0" />) and <MathLatex formula="\theta = \pi" />
                at the top (<MathLatex formula="h = 2R" />), mechanical energy
                conservation gives the speed at any angle (neglecting air drag):
              </p>
              <div
                class="bg-base-200 p-3 rounded-lg my-2 text-center overflow-x-auto"
              >
                <MathLatex
                  formula="\frac{1}{2}mv_0^2 = \frac{1}{2}mv^2 + mgR(1-\cos\theta) \implies v(\theta) = \sqrt{v_0^2 - 2gR(1-\cos\theta)}"
                  :inline="false"
                />
              </div>
            </section>

            <section>
              <h4 class="font-bold text-base sm:text-lg text-secondary">
                2. Radial Force Balance &amp; Critical Speeds
              </h4>
              <p>
                Taking the inward radial direction as positive, tension
                <MathLatex formula="T" /> (or normal force <MathLatex formula="N" />)
                plus the radial component of gravity supplies centripetal force:
              </p>
              <div
                class="bg-base-200 p-3 rounded-lg my-2 text-center overflow-x-auto"
              >
                <MathLatex
                  formula="T\text{ (or }N\text{)} = m\left(\frac{v^2}{R} + g\cos\theta\right) = m\left(\frac{v_0^2}{R} - 2g + 3g\cos\theta\right)"
                  :inline="false"
                />
              </div>
              <ul class="list-disc ml-6 space-y-1">
                <li>
                  <strong>Critical top speed (string / loop):</strong> Neither a
                  string nor the inside of a track can push outward, so
                  <MathLatex formula="T, N \ge 0 \implies v_{\text{top}} \ge \sqrt{gR}" />.
                </li>
                <li>
                  <strong>Minimum bottom launch speed:</strong> Substituting into
                  energy conservation yields
                  <MathLatex formula="v_{\text{bottom}} = \sqrt{5gR} \approx 2.236\sqrt{gR}" />.
                </li>
                <li>
                  <strong>Rigid rod mode:</strong> A rod can support
                  <strong>compression</strong> (<MathLatex formula="T < 0" />,
                  highlighted in amber), so it only requires
                  <MathLatex formula="v_{\text{top}} \ge 0" /> and
                  <MathLatex formula="v_{\text{bottom}} = \sqrt{4gR} = 2\sqrt{gR}" />.
                </li>
              </ul>
            </section>

            <section>
              <h4 class="font-bold text-base sm:text-lg text-secondary">
                3. Loss of Tension, Derailment &amp; Projectile Arc
              </h4>
              <p>
                For <MathLatex formula="\sqrt{2gR} < v_0 < \sqrt{5gR}" />, the
                object rises past the horizontal (<MathLatex formula="90^\circ" />)
                but detaches in the upper half when <MathLatex formula="T" /> or
                <MathLatex formula="N" /> drops to zero:
              </p>
              <div
                class="bg-base-200 p-3 rounded-lg my-2 text-center overflow-x-auto"
              >
                <MathLatex
                  formula="\cos\theta_{\text{detach}} = \frac{2}{3} - \frac{v_0^2}{3gR}, \qquad v_{\text{detach}} = \sqrt{\frac{v_0^2 - 2gR}{3}}"
                  :inline="false"
                />
              </div>
              <p class="text-xs opacity-80">
                Upon detachment, the glowing trail switches from cyan (circular)
                to <strong>amber (true parabolic projectile motion)</strong>. In
                string mode, the slack tether drapes as a dashed curve and
                realistically snaps taut again when <MathLatex formula="|\vec{r}| = R" />.
                If <MathLatex formula="v_0 \le \sqrt{2gR}" />, it simply swings
                back and forth like a pendulum.
              </p>
            </section>

            <section>
              <h4 class="font-bold text-base sm:text-lg text-secondary">
                4. Controls
              </h4>
              <ul class="list-disc ml-6 space-y-1">
                <li>Switch between <strong>String &amp; Ball</strong>, <strong>Roller Coaster Loop</strong>, and <strong>Rigid Rod</strong> to compare unilateral vs bilateral constraints.</li>
                <li>Use quick launch-speed ratio buttons (e.g., <MathLatex formula="2.15\sqrt{gR}" /> derail demo or <MathLatex formula="\sqrt{5gR}" /> exact critical) and slow motion (<MathLatex formula="0.1\times" />–<MathLatex formula="2\times" />).</li>
                <li>Drag to orbit, scroll to zoom, and switch Chart.js between live energy bars, force/speed vs angle <MathLatex formula="\theta" />, and time series.</li>
              </ul>
            </section>
          </div>

          <div class="modal-action mt-4">
            <button
              type="button"
              class="btn btn-primary btn-sm"
              @click="showHelpModal = false"
            >
              {{ ui.close }}
            </button>
          </div>
        </div>
        <form method="dialog" class="modal-backdrop">
          <button type="button" @click="showHelpModal = false">close</button>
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
      <!-- Sidebar Title Header -->
      <div
        class="px-3 py-2.5 bg-base-100 border-b border-base-300 flex items-center justify-between gap-2 shrink-0"
      >
        <div class="flex items-center gap-2 min-w-0">
          <div
            class="h-7 w-7 rounded-lg bg-sky-500/15 text-sky-500 flex items-center justify-center shrink-0"
          >
            <Icon name="lucide:refresh-cw" class="h-4 w-4" />
          </div>
          <div class="min-w-0">
            <h1 class="text-sm font-bold leading-tight truncate">
              {{ ui.pageTitle }}
            </h1>
            <p class="text-[11px] text-base-content/60 truncate">
              {{ ui.pageSubtitle }}
            </p>
          </div>
        </div>
      </div>

      <!-- Mobile Tab Bar (< lg) -->
      <div
        role="tablist"
        class="grid grid-cols-3 lg:hidden bg-base-100 border-b border-base-300 px-2 pt-2 gap-1 shrink-0"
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

      <!-- Panels Wrapper -->
      <div class="flex-grow lg:overflow-y-auto p-2 sm:p-3 lg:p-2 space-y-2">
        <!-- 1. CONTROL PANEL -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'control' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div
            class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2"
          >
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Mode Selector -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/75 flex items-center gap-1">
                <Icon name="lucide:layers" class="h-3.5 w-3.5 text-primary" />
                {{ ui.modeLabel }}
              </div>
              <div class="grid grid-cols-3 gap-1">
                <button
                  v-for="m in modeOptions"
                  :key="m.id"
                  type="button"
                  class="btn btn-xs h-8 lg:h-7 min-h-0 px-1 text-[10px] flex-nowrap gap-1"
                  :class="mode === m.id ? 'btn-primary' : 'btn-outline'"
                  @click="setMode(m.id)"
                >
                  <Icon :name="m.icon" class="h-3 w-3 shrink-0" />
                  <span class="truncate">{{ m.label }}</span>
                </button>
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                class="btn btn-primary btn-sm lg:btn-xs gap-1"
                @click="resetAndLaunch"
              >
                <Icon name="lucide:rocket" class="h-3.5 w-3.5" />
                {{ ui.launchBtn }}
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs gap-1"
                :class="isPaused ? 'btn-warning' : 'btn-outline'"
                @click="togglePause"
              >
                <Icon
                  :name="isPaused ? 'lucide:play' : 'lucide:pause'"
                  class="h-3.5 w-3.5"
                />
                {{ isPaused ? ui.resume : ui.pause }}
              </button>
            </div>

            <!-- Scenario Presets -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/75 flex items-center gap-1">
                <Icon name="lucide:sparkles" class="h-3.5 w-3.5 text-amber-500" />
                {{ ui.presetsLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1">
                <button
                  v-for="p in presetList"
                  :key="p.id"
                  type="button"
                  class="btn btn-outline btn-xs h-7 lg:h-6 min-h-0 px-1.5 text-[10px] font-medium truncate"
                  :class="activePresetId === p.id ? 'btn-secondary' : ''"
                  @click="applyPreset(p.id)"
                >
                  {{ p.label }}
                </button>
              </div>
            </div>

            <div class="divider my-0"></div>

            <!-- Bottom Launch Speed v0 -->
            <div class="space-y-1.5">
              <div class="flex items-center justify-between gap-1 text-xs">
                <span class="font-semibold text-base-content/80">
                  {{ ui.launchSpeedLabel }} (v<sub>0</sub>)
                </span>
                <span class="font-mono text-[11px] font-bold text-primary">
                  {{ launchSpeed.toFixed(2) }} m/s
                  <span class="text-base-content/60 font-normal">
                    ({{ launchSpeedRatio.toFixed(2) }}√gR)
                  </span>
                </span>
              </div>
              <input
                v-model.number="launchSpeed"
                type="range"
                :min="minLaunchSpeed"
                :max="maxLaunchSpeed"
                step="0.05"
                class="range range-primary range-sm lg:range-xs w-full"
                @input="onSpeedSliderInput"
              />
              <!-- Quick Ratio Chips -->
              <div class="grid grid-cols-5 gap-1">
                <button
                  v-for="q in speedRatioPresets"
                  :key="q.id"
                  type="button"
                  class="btn btn-xs h-6 min-h-0 px-0.5 font-mono text-[9.5px]"
                  :class="
                    Math.abs(launchSpeedRatio - q.ratio) < 0.03
                      ? 'btn-info'
                      : 'btn-ghost border border-base-300'
                  "
                  @click="setSpeedRatio(q.ratio)"
                >
                  {{ q.label }}
                </button>
              </div>
            </div>

            <!-- Radius R -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-base-content/80">
                  {{ ui.radiusLabel }} (R)
                </span>
                <span class="font-mono text-[11px] font-bold">
                  {{ radius.toFixed(2) }} m
                </span>
              </div>
              <input
                v-model.number="radius"
                type="range"
                min="1.5"
                max="5.0"
                step="0.1"
                class="range range-secondary range-sm lg:range-xs w-full"
                @input="onGeometryParamChange"
              />
            </div>

            <!-- Gravity g -->
            <div class="space-y-1.5">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-base-content/80">
                  {{ ui.gravityLabel }} (g)
                </span>
                <span class="font-mono text-[11px] font-bold">
                  {{ gravity.toFixed(2) }} m/s²
                </span>
              </div>
              <input
                v-model.number="gravity"
                type="range"
                min="1.0"
                max="25.0"
                step="0.05"
                class="range range-accent range-sm lg:range-xs w-full"
                @input="onPhysicsParamChange"
              />
              <div class="grid grid-cols-4 gap-1">
                <button
                  v-for="planet in gravityPresets"
                  :key="planet.id"
                  type="button"
                  class="btn btn-xs h-6 min-h-0 px-1 text-[10px]"
                  :class="
                    Math.abs(gravity - planet.g) < 0.05
                      ? 'btn-accent'
                      : 'btn-ghost border border-base-300'
                  "
                  @click="setGravityPreset(planet.g)"
                >
                  {{ planet.label }}
                </button>
              </div>
            </div>

            <!-- Mass m -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-base-content/80">
                  {{ ui.massLabel }} (m)
                </span>
                <span class="font-mono text-[11px] font-bold">
                  {{ mass.toFixed(1) }} kg
                </span>
              </div>
              <input
                v-model.number="mass"
                type="range"
                min="0.5"
                max="10.0"
                step="0.5"
                class="range range-sm lg:range-xs w-full"
              />
            </div>

            <!-- Playback Speed (Slow-Mo) -->
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-base-content/80 flex items-center gap-1">
                  <Icon name="lucide:gauge" class="h-3.5 w-3.5 text-info" />
                  {{ ui.playbackSpeedLabel }}
                </span>
                <span class="font-mono text-[11px] font-bold text-info">
                  {{ timeScale.toFixed(2) }}×
                </span>
              </div>
              <input
                v-model.number="timeScale"
                type="range"
                min="0.1"
                max="2.0"
                step="0.05"
                class="range range-info range-sm lg:range-xs w-full"
              />
            </div>

            <!-- Air Damping Toggle -->
            <div class="rounded-lg bg-base-200/70 p-2 border border-base-300 space-y-1.5">
              <label class="flex items-center justify-between cursor-pointer text-xs">
                <span class="font-semibold flex items-center gap-1.5">
                  <Icon name="lucide:wind" class="h-3.5 w-3.5 text-base-content/70" />
                  {{ ui.dampingLabel }}
                </span>
                <input
                  v-model="enableDamping"
                  type="checkbox"
                  class="toggle toggle-xs toggle-primary"
                />
              </label>
              <div v-if="enableDamping" class="space-y-1">
                <div class="flex justify-between text-[10px] font-mono text-base-content/70">
                  <span>γ</span>
                  <span>{{ dampingCoeff.toFixed(2) }} s⁻¹</span>
                </div>
                <input
                  v-model.number="dampingCoeff"
                  type="range"
                  min="0.02"
                  max="0.30"
                  step="0.01"
                  class="range range-xs w-full"
                />
              </div>
            </div>

            <div class="divider my-0"></div>

            <!-- Vector & Overlay Toggles -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/75">
                {{ ui.visualsLabel }}
              </div>
              <div class="grid grid-cols-2 gap-x-2 gap-y-1.5">
                <label class="flex items-center justify-between gap-1 cursor-pointer">
                  <span class="text-[11px] truncate flex items-center gap-1">
                    <span class="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
                    {{ ui.toggleVelocity }}
                  </span>
                  <input
                    v-model="showVelocityVec"
                    type="checkbox"
                    class="checkbox checkbox-success checkbox-xs"
                  />
                </label>
                <label class="flex items-center justify-between gap-1 cursor-pointer">
                  <span class="text-[11px] truncate flex items-center gap-1">
                    <span class="inline-block w-2 h-2 rounded-full bg-rose-400"></span>
                    {{ ui.toggleGravity }}
                  </span>
                  <input
                    v-model="showGravityVec"
                    type="checkbox"
                    class="checkbox checkbox-error checkbox-xs"
                  />
                </label>
                <label class="flex items-center justify-between gap-1 cursor-pointer">
                  <span class="text-[11px] truncate flex items-center gap-1">
                    <span class="inline-block w-2 h-2 rounded-full bg-sky-400"></span>
                    {{ ui.toggleRadial }}
                  </span>
                  <input
                    v-model="showRadialVec"
                    type="checkbox"
                    class="checkbox checkbox-info checkbox-xs"
                  />
                </label>
                <label class="flex items-center justify-between gap-1 cursor-pointer">
                  <span class="text-[11px] truncate flex items-center gap-1">
                    <span class="inline-block w-2 h-2 rounded-full bg-purple-400"></span>
                    {{ ui.toggleComponents }}
                  </span>
                  <input
                    v-model="showWeightComponents"
                    type="checkbox"
                    class="checkbox checkbox-secondary checkbox-xs"
                  />
                </label>
                <label class="flex items-center justify-between gap-1 cursor-pointer">
                  <span class="text-[11px] truncate">{{ ui.toggleTrail }}</span>
                  <input
                    v-model="showTrail"
                    type="checkbox"
                    class="checkbox checkbox-warning checkbox-xs"
                  />
                </label>
                <label class="flex items-center justify-between gap-1 cursor-pointer">
                  <span class="text-[11px] truncate">{{ ui.toggleMarkers }}</span>
                  <input
                    v-model="showCriticalMarkers"
                    type="checkbox"
                    class="checkbox checkbox-accent checkbox-xs"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. CHART PANEL -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'chart' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div
            class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2"
          >
            <Icon name="lucide:line-chart" class="h-4 w-4 text-secondary" />
            {{ ui.chartPanel }}
          </div>
          <div class="collapse-content space-y-2 pt-3 lg:pt-1">
            <div class="grid grid-cols-3 gap-1">
              <button
                type="button"
                class="btn btn-xs h-7 lg:h-6 min-h-0 px-1 text-[10px]"
                :class="chartMode === 'energy' ? 'btn-secondary' : 'btn-outline'"
                @click="chartMode = 'energy'"
              >
                {{ ui.chartEnergy }}
              </button>
              <button
                type="button"
                class="btn btn-xs h-7 lg:h-6 min-h-0 px-1 text-[10px]"
                :class="chartMode === 'angle' ? 'btn-secondary' : 'btn-outline'"
                @click="chartMode = 'angle'"
              >
                {{ ui.chartAngle }}
              </button>
              <button
                type="button"
                class="btn btn-xs h-7 lg:h-6 min-h-0 px-1 text-[10px]"
                :class="chartMode === 'time' ? 'btn-secondary' : 'btn-outline'"
                @click="chartMode = 'time'"
              >
                {{ ui.chartTime }}
              </button>
            </div>
            <div class="relative h-60 sm:h-64 lg:h-52 w-full">
              <canvas ref="chartCanvasRef"></canvas>
            </div>
            <p class="text-[10px] text-base-content/60 leading-snug">
              {{ chartNote }}
            </p>
          </div>
        </div>

        <!-- 3. LIVE DATA PANEL -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'data' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div
            class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2"
          >
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.dataPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <!-- Regime Banner -->
            <div
              class="rounded-lg px-2.5 py-2 border flex items-center justify-between gap-2 text-xs font-semibold"
              :class="regimeInfo.panelClass"
            >
              <span class="flex items-center gap-1.5 min-w-0">
                <Icon :name="regimeInfo.icon" class="h-4 w-4 shrink-0" />
                <span class="truncate">{{ regimeInfo.fullLabel }}</span>
              </span>
              <span class="font-mono text-[10px] shrink-0">
                t = {{ simTime.toFixed(2) }} s
              </span>
            </div>

            <!-- Readouts Grid -->
            <div class="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataAngle }} (θ)
                </div>
                <div class="font-bold text-amber-600 dark:text-amber-400">
                  {{ displayThetaDeg.toFixed(1) }}°
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataHeight }} (h)
                </div>
                <div class="font-bold">
                  {{ curHeight.toFixed(2) }} m
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataSpeed }} (v)
                </div>
                <div class="font-bold text-emerald-600 dark:text-emerald-400">
                  {{ curSpeed.toFixed(2) }} m/s
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataSpeedRatio }}
                </div>
                <div class="font-bold text-cyan-600 dark:text-cyan-400">
                  {{ curSpeedRatio.toFixed(2) }} √gR
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ radialForceLabel }} ({{ radialForceSymbol }})
                </div>
                <div
                  class="font-bold"
                  :class="
                    curRadialForce < -0.05
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-sky-600 dark:text-sky-400'
                  "
                >
                  {{ curRadialForce.toFixed(2) }} N
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataCentripetal }} (a<sub>c</sub>)
                </div>
                <div class="font-bold">
                  {{ curAc.toFixed(2) }} m/s²
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  K / U
                </div>
                <div class="font-bold text-[10px]">
                  <span class="text-emerald-600 dark:text-emerald-400">{{ curKE.toFixed(1) }}</span>
                  /
                  <span class="text-sky-600 dark:text-sky-400">{{ curPE.toFixed(1) }}</span> J
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataTotalEnergy }} (E<sub>tot</sub>)
                </div>
                <div class="font-bold text-amber-600 dark:text-amber-400">
                  {{ curTE.toFixed(2) }} J
                </div>
              </div>
            </div>

            <!-- Critical Reference Summary -->
            <div class="rounded-lg bg-base-200/70 p-2 border border-base-300 text-[10px] font-mono space-y-1">
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.refVminBottom }}</span>
                <span class="font-bold text-cyan-600 dark:text-cyan-400">
                  {{ vMinBottom.toFixed(2) }} m/s ({{ minBottomRatioLabel }})
                </span>
              </div>
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.refVtopCrit }}</span>
                <span class="font-bold text-emerald-600 dark:text-emerald-400">
                  {{ vTopCrit.toFixed(2) }} m/s ({{ mode === 'rod' ? '0' : '√gR' }})
                </span>
              </div>
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.refDetachAngle }}</span>
                <span
                  class="font-bold"
                  :class="predictedDetachDeg !== null ? 'text-amber-600 dark:text-amber-400' : 'text-base-content/60'"
                >
                  {{
                    predictedDetachDeg !== null
                      ? `${predictedDetachDeg.toFixed(1)}°`
                      : ui.noneLabel
                  }}
                </span>
              </div>
            </div>

            <!-- Export CSV -->
            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full gap-1.5"
              @click="exportCSV"
            >
              <Icon name="lucide:download" class="h-3.5 w-3.5" />
              {{ ui.exportCsv }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import Chart from "chart.js/auto";
import type { ChartConfiguration } from "chart.js";

type MobilePanelTab = "control" | "chart" | "data";
type SimMode = "string" | "coaster" | "rod";
type MotionState = "circular" | "detached" | "settled";
type ChartMode = "energy" | "angle" | "time";
type PresetId = "critical" | "derail" | "fastLoop" | "pendulum" | "rodTop";

interface CsvSample {
  t: number;
  mode: SimMode;
  state: MotionState;
  thetaDeg: number;
  x: number;
  y: number;
  h: number;
  v: number;
  radialF: number;
  ac: number;
  ke: number;
  pe: number;
  te: number;
}

interface TimeSeriesPoint {
  t: number;
  v: number;
  f: number;
}

// =========================================================================
// Layout Constants (physim-responsive)
// =========================================================================
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const Y_BOTTOM_OFFSET = 0.55; // bottom of loop sits 0.55 m above floor deck (y = 0)
const MAX_TRAIL_POINTS = 260;
const MAX_TIME_POINTS = 140;
const MAX_CSV_SAMPLES = 4000;

// =========================================================================
// i18n
// =========================================================================
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "垂直圓周運動模擬",
        pageSubtitle: "雲霄飛車／細繩繫球／剛性輕桿",
        loadingEnv: "正在初始化 3D 物理場景…",
        hudTitle: "垂直圓周運動",
        hudRegime: "運動狀態",
        pause: "暫停",
        resume: "繼續",
        pauseShort: "暫停",
        resumeShort: "繼續",
        launchBtn: "發射 / 重置",
        launchShort: "發射",
        relaunchTitle: "回到最低點重新發射",
        resetCameraTitle: "重置視角",
        helpTitle: "物理原理與操作說明",
        close: "關閉",
        dragResizeTitle: "拖曳調整側欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        modeLabel: "約束模式",
        modeString: "細繩",
        modeCoaster: "飛車",
        modeRod: "輕桿",
        presetsLabel: "情境預設",
        presetCritical: "臨界通過 √5gR",
        presetDerail: "脫軌示範 2.10√gR",
        presetFast: "高速迴轉 2.80√gR",
        presetPendulum: "單擺往復 1.20√gR",
        presetRodTop: "輕桿頂停 2.00√gR",
        launchSpeedLabel: "最低點初速",
        radiusLabel: "軌道半徑",
        gravityLabel: "重力加速度",
        massLabel: "物體質量",
        playbackSpeedLabel: "播放倍率（慢動作）",
        dampingLabel: "空氣阻力阻尼",
        visualsLabel: "向量與視覺輔助",
        toggleVelocity: "速度",
        toggleGravity: "重力",
        toggleRadial: "張/正向力",
        toggleComponents: "mg 分力",
        toggleTrail: "運動軌跡",
        toggleMarkers: "臨界/脫軌標記",
        legendProjectile: "斜拋脫離",
        planetEarth: "地球",
        planetMoon: "月球",
        planetMars: "火星",
        planetJupiter: "木星",
        chartEnergy: "能量",
        chartAngle: "受力-θ",
        chartTime: "時序",
        chartEnergyNote: "K（動能）+ U（位能）= E（總力學能）。未開阻尼時總高度保持不變。",
        chartAngleNote: "虛線為 T/N = 0 臨界線；圓點代表目前即時角度與徑向力。",
        chartTimeNote: "即時追蹤速率 v(t) 與張力／正向力變化。",
        chartLabelK: "動能 K",
        chartLabelU: "位能 U",
        chartLabelE: "總能 E",
        chartLabelEnergyAxis: "能量 (J)",
        chartLabelRadialAxis: "張力/正向力 (N)",
        chartLabelSpeedAxis: "速率 (m/s)",
        chartLabelAngleAxis: "角度 θ (°)",
        chartLabelTimeAxis: "時間 t (s)",
        chartLabelCurrent: "目前位置",
        chartLabelDetach: "預測脫軌點",
        dataAngle: "角度",
        dataHeight: "高度",
        dataSpeed: "瞬時速率",
        dataSpeedRatio: "速率比值",
        dataTension: "繩張力",
        dataNormal: "軌道正向力",
        dataRodForce: "桿內軸力",
        dataCentripetal: "向心加速度",
        dataTotalEnergy: "總力學能",
        refVminBottom: "最低點最小初速",
        refVtopCrit: "最高點臨界速率",
        refDetachAngle: "預測脫軌角度",
        noneLabel: "無（不脫離）",
        exportCsv: "匯出 CSV 數據",
        derailBadge: (deg: number) => `已於 θ = ${deg.toFixed(1)}° 脫離軌道 (N = 0)`,
        slackBadge: (deg: number) => `已於 θ = ${deg.toFixed(1)}° 失去張力 (T = 0)`,
        rodCompressionBadge: "輕桿承受壓力（T < 0，向外支撐）",
        spriteTop: "最高點 h = 2R",
        spriteMid: "h = R",
        spriteBottom: "h = 0",
        spriteDetach: "脫離點 T/N=0",
        regimeLoopShort: "完整圓周",
        regimeLoopFull: "完整圓周運動",
        regimeCritShort: "臨界通過",
        regimeCritFull: "臨界速度通過最高點",
        regimeWillDetachShort: "將會脫離",
        regimeWillDetachFull: "上半圓將失去張力／脫軌",
        regimeDetachedShort: "已脫離",
        regimeDetachedFull: "自由斜拋運動中",
        regimePendulumShort: "擺盪",
        regimePendulumFull: "下半圓單擺往復",
        regimeRodCompShort: "受壓通過",
        regimeRodCompFull: "剛性輕桿（頂部受壓）",
        regimeSettledShort: "已著地",
        regimeSettledFull: "脫軌著地靜止",
      }
    : {
        pageTitle: "Vertical Circular Motion",
        pageSubtitle: "Roller Coaster / String Ball / Rigid Rod",
        loadingEnv: "Initializing 3D physics scene…",
        hudTitle: "Vertical Loop",
        hudRegime: "Regime",
        pause: "Pause",
        resume: "Resume",
        pauseShort: "Pause",
        resumeShort: "Play",
        launchBtn: "Launch / Reset",
        launchShort: "Launch",
        relaunchTitle: "Reset to bottom & relaunch",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Physics Guide & Controls",
        close: "Close",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        modeLabel: "Constraint Mode",
        modeString: "String",
        modeCoaster: "Coaster",
        modeRod: "Rod",
        presetsLabel: "Scenario Presets",
        presetCritical: "Critical √5gR",
        presetDerail: "Derail 2.10√gR",
        presetFast: "Fast Loop 2.80√gR",
        presetPendulum: "Pendulum 1.20√gR",
        presetRodTop: "Rod Top 2.00√gR",
        launchSpeedLabel: "Bottom Speed",
        radiusLabel: "Loop Radius",
        gravityLabel: "Gravity",
        massLabel: "Mass",
        playbackSpeedLabel: "Playback (Slow-Mo)",
        dampingLabel: "Air Damping",
        visualsLabel: "Vectors & Overlays",
        toggleVelocity: "Velocity",
        toggleGravity: "Gravity",
        toggleRadial: "T / N",
        toggleComponents: "mg Comp.",
        toggleTrail: "Motion Trail",
        toggleMarkers: "Critical Markers",
        legendProjectile: "Projectile Arc",
        planetEarth: "Earth",
        planetMoon: "Moon",
        planetMars: "Mars",
        planetJupiter: "Jupiter",
        chartEnergy: "Energy",
        chartAngle: "F vs θ",
        chartTime: "Time",
        chartEnergyNote: "K (kinetic) + U (potential) = E (total). Conserved without damping.",
        chartAngleNote: "Dashed line marks T/N = 0; dot tracks the live angle and force.",
        chartTimeNote: "Live time series of speed v(t) and radial force T/N(t).",
        chartLabelK: "Kinetic K",
        chartLabelU: "Potential U",
        chartLabelE: "Total E",
        chartLabelEnergyAxis: "Energy (J)",
        chartLabelRadialAxis: "Tension / Normal (N)",
        chartLabelSpeedAxis: "Speed (m/s)",
        chartLabelAngleAxis: "Angle θ (°)",
        chartLabelTimeAxis: "Time t (s)",
        chartLabelCurrent: "Current State",
        chartLabelDetach: "Detach Point",
        dataAngle: "Angle",
        dataHeight: "Height",
        dataSpeed: "Speed",
        dataSpeedRatio: "Speed Ratio",
        dataTension: "Tension",
        dataNormal: "Normal Force",
        dataRodForce: "Rod Axial Force",
        dataCentripetal: "Centripetal Acc.",
        dataTotalEnergy: "Total Energy",
        refVminBottom: "Min Bottom Speed",
        refVtopCrit: "Critical Top Speed",
        refDetachAngle: "Detach Angle",
        noneLabel: "None (stays on loop)",
        exportCsv: "Export CSV Data",
        derailBadge: (deg: number) => `Derailed at θ = ${deg.toFixed(1)}° (N = 0)`,
        slackBadge: (deg: number) => `String went slack at θ = ${deg.toFixed(1)}° (T = 0)`,
        rodCompressionBadge: "Rod under compression (T < 0, pushing outward)",
        spriteTop: "Top h = 2R",
        spriteMid: "h = R",
        spriteBottom: "h = 0",
        spriteDetach: "Detach T/N=0",
        regimeLoopShort: "Full Loop",
        regimeLoopFull: "Full Vertical Loop",
        regimeCritShort: "Critical",
        regimeCritFull: "Critical Top Crossing",
        regimeWillDetachShort: "Will Detach",
        regimeWillDetachFull: "Will Lose Contact in Upper Half",
        regimeDetachedShort: "Detached",
        regimeDetachedFull: "Free Projectile Motion",
        regimePendulumShort: "Pendulum",
        regimePendulumFull: "Lower-Half Pendulum Swing",
        regimeRodCompShort: "Rod Comp.",
        regimeRodCompFull: "Rigid Rod (Compression at Top)",
        regimeSettledShort: "Landed",
        regimeSettledFull: "Derailed & Settled on Floor",
      },
);

useHead(() => ({
  title: `${ui.value.pageTitle} | PhySim`,
  meta: [
    {
      name: "description",
      content: isZh.value
        ? "互動式 3D 垂直圓周運動模擬：切換細繩繫球、雲霄飛車軌道與剛性輕桿，觀察臨界速度 √(5gR)、脫軌角度與斜拋軌跡。"
        : "Interactive 3D vertical circular motion simulation: switch between string, roller coaster loop, and rigid rod to explore √(5gR) critical speeds and derailment.",
    },
  ],
}));

// =========================================================================
// Reactive State & Physics Parameters
// =========================================================================
const isClient = ref(false);
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

const sidebarWidth = ref(348);
const activeMobileTab = ref<MobilePanelTab>("control");
const showHelpModal = ref(false);
const chartMode = ref<ChartMode>("energy");

const mode = ref<SimMode>("coaster");
const activePresetId = ref<PresetId | null>("derail");
const radius = ref(3.0);
const gravity = ref(9.81);
const mass = ref(2.0);
// Default launch speed = 2.10 * sqrt(gR) so students immediately see derailment drama!
const launchSpeed = ref(Number((2.1 * Math.sqrt(9.81 * 3.0)).toFixed(2)));
const timeScale = ref(0.75);
const enableDamping = ref(false);
const dampingCoeff = ref(0.06);
const isPaused = ref(false);

// Visual toggles
const showVelocityVec = ref(true);
const showGravityVec = ref(true);
const showRadialVec = ref(true);
const showWeightComponents = ref(false);
const showTrail = ref(true);
const showCriticalMarkers = ref(true);

// Live physics state (reactive refs updated from animation loop)
const simTime = ref(0);
const motionState = ref<MotionState>("circular");
const curTheta = ref(0); // radians, 0 at bottom, pi at top
const curHeight = ref(0);
const curSpeed = ref(launchSpeed.value);
const curRadialForce = ref(0);
const curAc = ref(0);
const curKE = ref(0);
const curPE = ref(0);
const curTE = ref(0);
const hasDetachedEvent = ref(false);
const lastDetachAngleDeg = ref(0);

// Internal high-precision integration state
let stateTheta = 0;
let stateOmega = 0; // d(theta)/dt
let posX = 0;
let posY = Y_BOTTOM_OFFSET; // world Y
let velX = 0;
let velY = 0;
let detachElapsed = 0;
let detachWorldX = 0;
let detachWorldY = 0;
let sparkTimer = 0; // >0 while burst ring animates
let lastChartUpdateMs = 0;
let lastCsvSampleT = -1;
let initialEnergy = 0;

// History buffers
const circularTrailPts: THREE.Vector3[] = [];
const projectileTrailPts: THREE.Vector3[] = [];
const timeSeriesData: TimeSeriesPoint[] = [];
const csvSamples: CsvSample[] = [];

// =========================================================================
// Derived Physics Quantities
// =========================================================================
const sqrtGR = computed(() => Math.sqrt(Math.max(0.001, gravity.value * radius.value)));
const minLaunchSpeed = computed(() => Number((0.4 * sqrtGR.value).toFixed(2)));
const maxLaunchSpeed = computed(() => Number((3.6 * sqrtGR.value).toFixed(2)));
const launchSpeedRatio = computed(() => launchSpeed.value / sqrtGR.value);
const curSpeedRatio = computed(() => curSpeed.value / sqrtGR.value);

const vMinBottom = computed(() =>
  mode.value === "rod" ? 2 * sqrtGR.value : Math.sqrt(5) * sqrtGR.value,
);
const vTopCrit = computed(() => (mode.value === "rod" ? 0 : sqrtGR.value));
const minBottomRatioLabel = computed(() => (mode.value === "rod" ? "2√gR" : "√5gR"));

// Theoretical detachment angle (degrees, 90..180) when undamped in string/coaster mode
const predictedDetachRad = computed<number | null>(() => {
  if (mode.value === "rod") return null;
  const ratioSq = (launchSpeed.value * launchSpeed.value) / (gravity.value * radius.value);
  if (ratioSq <= 2.0001 || ratioSq >= 4.9999) return null;
  const cosTheta = Math.max(-1, Math.min(1, (2 - ratioSq) / 3));
  return Math.acos(cosTheta);
});

const predictedDetachDeg = computed<number | null>(() =>
  predictedDetachRad.value !== null
    ? (predictedDetachRad.value * 180) / Math.PI
    : null,
);

const displayThetaDeg = computed(() => {
  let deg = ((curTheta.value * 180) / Math.PI) % 360;
  if (deg < 0) deg += 360;
  return deg;
});

const radialForceSymbol = computed(() =>
  mode.value === "coaster" ? "N" : "T",
);

const radialForceLabel = computed(() => {
  if (mode.value === "coaster") return ui.value.dataNormal;
  if (mode.value === "rod") return ui.value.dataRodForce;
  return ui.value.dataTension;
});

const modeOptions = computed<Array<{ id: SimMode; label: string; icon: string }>>(() => [
  { id: "string", label: ui.value.modeString, icon: "lucide:circle-dot" },
  { id: "coaster", label: ui.value.modeCoaster, icon: "lucide:train-front" },
  { id: "rod", label: ui.value.modeRod, icon: "lucide:minus" },
]);

const presetList = computed<Array<{ id: PresetId; label: string }>>(() => [
  { id: "critical", label: ui.value.presetCritical },
  { id: "derail", label: ui.value.presetDerail },
  { id: "fastLoop", label: ui.value.presetFast },
  { id: "pendulum", label: ui.value.presetPendulum },
  { id: "rodTop", label: ui.value.presetRodTop },
]);

const speedRatioPresets = [
  { id: "p12", ratio: 1.2, label: "1.2" },
  { id: "p20", ratio: 2.0, label: "2.0" },
  { id: "p215", ratio: 2.15, label: "2.15" },
  { id: "pSqrt5", ratio: Math.sqrt(5), label: "√5" },
  { id: "p28", ratio: 2.8, label: "2.8" },
];

const gravityPresets = computed(() => [
  { id: "earth", label: ui.value.planetEarth, g: 9.81 },
  { id: "moon", label: ui.value.planetMoon, g: 1.62 },
  { id: "mars", label: ui.value.planetMars, g: 3.72 },
  { id: "jupiter", label: ui.value.planetJupiter, g: 24.79 },
]);

const regimeInfo = computed(() => {
  if (motionState.value === "settled") {
    return {
      shortLabel: ui.value.regimeSettledShort,
      fullLabel: ui.value.regimeSettledFull,
      badgeClass: "bg-slate-600/70 text-slate-100",
      panelClass: "bg-slate-500/15 border-slate-500/40 text-base-content",
      icon: "lucide:square",
    };
  }
  if (motionState.value === "detached") {
    return {
      shortLabel: ui.value.regimeDetachedShort,
      fullLabel: ui.value.regimeDetachedFull,
      badgeClass: "bg-amber-500/25 text-amber-300 border border-amber-400/40",
      panelClass: "bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300",
      icon: "lucide:alert-triangle",
    };
  }
  const r = launchSpeedRatio.value;
  if (r <= Math.sqrt(2) + 0.005) {
    return {
      shortLabel: ui.value.regimePendulumShort,
      fullLabel: ui.value.regimePendulumFull,
      badgeClass: "bg-indigo-500/25 text-indigo-300 border border-indigo-400/40",
      panelClass: "bg-indigo-500/15 border-indigo-500/40 text-indigo-700 dark:text-indigo-300",
      icon: "lucide:arrow-left-right",
    };
  }
  if (mode.value === "rod") {
    if (r >= 1.995 && r < Math.sqrt(5)) {
      return {
        shortLabel: ui.value.regimeRodCompShort,
        fullLabel: ui.value.regimeRodCompFull,
        badgeClass: "bg-amber-500/25 text-amber-300 border border-amber-400/40",
        panelClass: "bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300",
        icon: "lucide:arrow-up-from-dot",
      };
    }
    if (r >= Math.sqrt(5)) {
      return {
        shortLabel: ui.value.regimeLoopShort,
        fullLabel: ui.value.regimeLoopFull,
        badgeClass: "bg-emerald-500/25 text-emerald-300 border border-emerald-400/40",
        panelClass: "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300",
        icon: "lucide:check-circle-2",
      };
    }
    return {
      shortLabel: ui.value.regimePendulumShort,
      fullLabel: ui.value.regimePendulumFull,
      badgeClass: "bg-indigo-500/25 text-indigo-300 border border-indigo-400/40",
      panelClass: "bg-indigo-500/15 border-indigo-500/40 text-indigo-700 dark:text-indigo-300",
      icon: "lucide:arrow-left-right",
    };
  }
  if (r < Math.sqrt(5) - 0.008) {
    return {
      shortLabel: ui.value.regimeWillDetachShort,
      fullLabel: ui.value.regimeWillDetachFull,
      badgeClass: "bg-amber-500/25 text-amber-300 border border-amber-400/40",
      panelClass: "bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300",
      icon: "lucide:alert-circle",
    };
  }
  if (r <= Math.sqrt(5) + 0.05) {
    return {
      shortLabel: ui.value.regimeCritShort,
      fullLabel: ui.value.regimeCritFull,
      badgeClass: "bg-cyan-500/25 text-cyan-300 border border-cyan-400/40",
      panelClass: "bg-cyan-500/15 border-cyan-500/40 text-cyan-700 dark:text-cyan-300",
      icon: "lucide:target",
    };
  }
  return {
    shortLabel: ui.value.regimeLoopShort,
    fullLabel: ui.value.regimeLoopFull,
    badgeClass: "bg-emerald-500/25 text-emerald-300 border border-emerald-400/40",
    panelClass: "bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300",
    icon: "lucide:check-circle-2",
  };
});

const chartNote = computed(() => {
  if (chartMode.value === "energy") return ui.value.chartEnergyNote;
  if (chartMode.value === "angle") return ui.value.chartAngleNote;
  return ui.value.chartTimeNote;
});

// =========================================================================
// Three.js Scene Objects & Disposables
// =========================================================================
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let animFrameId: number | null = null;
let lastFrameTime = 0;

// Dynamic groups rebuilt when radius changes
let structureGroup: THREE.Group | null = null;
let markerGroup: THREE.Group | null = null;
let previewGroup: THREE.Group | null = null;

// Track/Mode sub-groups
let standWrapperRef: THREE.Group | null = null;

// Dynamic connectors & movers
let tautStringLine: THREE.Mesh | null = null;
let slackStringLine: THREE.Line | null = null;
let rigidRodMesh: THREE.Mesh | null = null;
let rigidRodMat: THREE.MeshStandardMaterial | null = null;
let ballMeshGroup: THREE.Group | null = null;
let coasterCartGroup: THREE.Group | null = null;
let sparkRingMesh: THREE.Mesh | null = null;
let sparkRingMat: THREE.MeshBasicMaterial | null = null;
let detachEventDot: THREE.Mesh | null = null;

// Trails
let circularTrailLine: THREE.Line | null = null;
let projectileTrailLine: THREE.Line | null = null;

// Custom sleek 3D vector arrows
interface SleekArrow {
  group: THREE.Group;
  shaft: THREE.Mesh;
  head: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
}

let vecVelocity: SleekArrow | null = null;
let vecGravity: SleekArrow | null = null;
let vecRadial: SleekArrow | null = null;
let vecMgSin: SleekArrow | null = null;
let vecMgCos: SleekArrow | null = null;

const disposableGeos: THREE.BufferGeometry[] = [];
const disposableMats: THREE.Material[] = [];
const disposableTextures: THREE.Texture[] = [];

function trackGeo<T extends THREE.BufferGeometry>(g: T): T {
  disposableGeos.push(g);
  return g;
}

function trackMat<T extends THREE.Material>(m: T): T {
  disposableMats.push(m);
  return m;
}

function disposeGroupChildren(group: THREE.Group) {
  while (group.children.length > 0) {
    const child = group.children[0]!;
    group.remove(child);
    child.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) {
        (obj as THREE.Mesh).geometry.dispose();
      }
      if ((obj as THREE.Sprite).material) {
        const mat = (obj as THREE.Sprite).material as THREE.SpriteMaterial;
        mat.map?.dispose();
        mat.dispose();
      } else if ((obj as THREE.Mesh).material) {
        const m = (obj as THREE.Mesh).material;
        if (Array.isArray(m)) m.forEach((item) => item.dispose());
        else m.dispose();
      }
    });
  }
}

function makeTextSprite(
  text: string,
  color = "#e2e8f0",
  bgColor = "rgba(15, 23, 42, 0.82)",
  borderColor = "rgba(148, 163, 184, 0.45)",
  fontSize = 26,
): THREE.Sprite {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;
  ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  const metrics = ctx.measureText(text);
  const padX = 18;
  const padY = 10;
  canvas.width = Math.ceil(metrics.width + padX * 2);
  canvas.height = Math.ceil(fontSize + padY * 2);

  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;
  const r = 10;
  const w = canvas.width;
  const h = canvas.height;
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.lineTo(w - r, 0);
  ctx.quadraticCurveTo(w, 0, w, r);
  ctx.lineTo(w, h - r);
  ctx.quadraticCurveTo(w, h, w - r, h);
  ctx.lineTo(r, h);
  ctx.quadraticCurveTo(0, h, 0, h - r);
  ctx.lineTo(0, r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.font = `700 ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  const scale = 0.0115;
  sprite.scale.set(w * scale, h * scale, 1);
  sprite.renderOrder = 20;
  return sprite;
}

function createSleekArrow(colorHex: number, radiusScale = 1): SleekArrow {
  const group = new THREE.Group();
  const mat = trackMat(
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.38,
      roughness: 0.25,
      metalness: 0.35,
    }),
  );
  const shaftGeo = trackGeo(
    new THREE.CylinderGeometry(0.042 * radiusScale, 0.042 * radiusScale, 1, 12),
  );
  shaftGeo.translate(0, 0.5, 0);
  const headGeo = trackGeo(
    new THREE.ConeGeometry(0.115 * radiusScale, 0.32 * radiusScale, 16),
  );
  headGeo.translate(0, 0.16 * radiusScale, 0);

  const shaft = new THREE.Mesh(shaftGeo, mat);
  const head = new THREE.Mesh(headGeo, mat);
  group.add(shaft, head);
  group.visible = false;
  return { group, shaft, head, mat };
}

const UP_VEC = new THREE.Vector3(0, 1, 0);
const tmpDir = new THREE.Vector3();

function updateSleekArrow(
  arrow: SleekArrow | null,
  originX: number,
  originY: number,
  originZ: number,
  dirX: number,
  dirY: number,
  length: number,
  visible: boolean,
  colorHex?: number,
) {
  if (!arrow) return;
  if (!visible || length < 0.06 || !Number.isFinite(length)) {
    arrow.group.visible = false;
    return;
  }
  const len = Math.min(3.8, length);
  const headLen = Math.min(0.32, len * 0.45);
  const shaftLen = Math.max(0.02, len - headLen);

  arrow.group.visible = true;
  arrow.group.position.set(originX, originY, originZ);
  tmpDir.set(dirX, dirY, 0).normalize();
  arrow.group.quaternion.setFromUnitVectors(UP_VEC, tmpDir);

  arrow.shaft.scale.set(1, shaftLen, 1);
  arrow.head.position.set(0, shaftLen, 0);
  arrow.head.scale.set(1, headLen / 0.32, 1);

  if (colorHex !== undefined) {
    arrow.mat.color.setHex(colorHex);
    arrow.mat.emissive.setHex(colorHex);
  }
}

// =========================================================================
// Build 3D Geometry (rebuilt cleanly whenever radius or locale changes)
// =========================================================================
function getCenterY() {
  return Y_BOTTOM_OFFSET + radius.value;
}

function buildStructures() {
  if (!structureGroup || !markerGroup) return;
  disposeGroupChildren(structureGroup);
  disposeGroupChildren(markerGroup);

  const R = radius.value;
  const cy = getCenterY();

  // ---- Shared Floor Deck & Height Reference Lines ----
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x111a2e,
    roughness: 0.85,
    metalness: 0.18,
  });
  const deckW = Math.max(12, R * 4.2);
  const deckGeo = new THREE.BoxGeometry(deckW, 0.16, 6.2);
  const deck = new THREE.Mesh(deckGeo, floorMat);
  deck.position.set(0, -0.08, 0);
  deck.receiveShadow = true;
  structureGroup.add(deck);

  const grid = new THREE.GridHelper(deckW, 24, 0x334155, 0x1e293b);
  grid.position.set(0, 0.005, 0);
  structureGroup.add(grid);

  // Subtle vertical centerline and horizontal height ticks (h = 0, R, 2R)
  const guideMat = new THREE.LineDashedMaterial({
    color: 0x64748b,
    dashSize: 0.2,
    gapSize: 0.18,
    transparent: true,
    opacity: 0.38,
  });
  const refHeights = [
    { y: Y_BOTTOM_OFFSET, label: ui.value.spriteBottom, color: "#94a3b8" },
    { y: cy, label: ui.value.spriteMid, color: "#94a3b8" },
    { y: cy + R, label: ui.value.spriteTop, color: "#38bdf8" },
  ];
  for (const h of refHeights) {
    const pts = [
      new THREE.Vector3(-(R + 1.6), h.y, -0.6),
      new THREE.Vector3(R + 1.6, h.y, -0.6),
    ];
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const line = new THREE.Line(lineGeo, guideMat.clone());
    line.computeLineDistances();
    structureGroup.add(line);

    const lbl = makeTextSprite(
      h.label,
      h.color,
      "rgba(15, 23, 42, 0.72)",
      "rgba(71, 85, 105, 0.5)",
      22,
    );
    lbl.position.set(-(R + 2.35), h.y, -0.6);
    markerGroup.add(lbl);
  }

  // ---- Mode-specific Group 1: Roller Coaster Dual-Rail Loop ----
  coasterModeGroup = new THREE.Group();
  const railMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.78,
    roughness: 0.26,
  });
  const railAccentMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.32,
    metalness: 0.55,
    roughness: 0.3,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.65,
    roughness: 0.42,
  });
  const tieMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.6,
    roughness: 0.45,
  });

  // Outer dual rails sit at R + 0.14 so coaster cart wheels hug the inside cleanly at R
  const railRadius = R + 0.16;
  const railHalfZ = 0.34;
  for (const zSign of [-1, 1]) {
    const torusGeo = new THREE.TorusGeometry(railRadius, 0.058, 16, 96);
    const rail = new THREE.Mesh(torusGeo, railMat);
    rail.position.set(0, cy, zSign * railHalfZ);
    rail.castShadow = true;
    coasterModeGroup.add(rail);

    // Subtle inner cyan guide rail
    const guideGeo = new THREE.TorusGeometry(railRadius - 0.04, 0.018, 10, 96);
    const innerGlow = new THREE.Mesh(guideGeo, railAccentMat);
    innerGlow.position.set(0, cy, zSign * (railHalfZ - 0.08));
    coasterModeGroup.add(innerGlow);
  }

  // Spine tube outside the dual rails + cross ties every 12 deg
  const spineGeo = new THREE.TorusGeometry(railRadius + 0.24, 0.085, 14, 72);
  const spine = new THREE.Mesh(spineGeo, steelMat);
  spine.position.set(0, cy, 0);
  spine.castShadow = true;
  coasterModeGroup.add(spine);

  const tieCount = 30;
  for (let i = 0; i < tieCount; i++) {
    const a = (i / tieCount) * Math.PI * 2;
    const tx = Math.sin(a) * (railRadius + 0.04);
    const ty = cy - Math.cos(a) * (railRadius + 0.04);

    // Transverse tie bar along Z
    const crossGeo = new THREE.BoxGeometry(0.06, 0.06, railHalfZ * 2 + 0.14);
    const cross = new THREE.Mesh(crossGeo, tieMat);
    cross.position.set(tx, ty, 0);
    cross.rotation.z = a;
    coasterModeGroup.add(cross);

    // Radial strut linking cross-tie to outer spine
    const strutGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8);
    const strut = new THREE.Mesh(strutGeo, tieMat);
    const sx = Math.sin(a) * (railRadius + 0.14);
    const sy = cy - Math.cos(a) * (railRadius + 0.14);
    strut.position.set(sx, sy, 0);
    strut.rotation.z = a;
    coasterModeGroup.add(strut);
  }

  // Entry & exit tangent launch rails on bottom
  const tangLen = R * 1.35 + 1.8;
  for (const zSign of [-1, 1]) {
    const entryGeo = new THREE.CylinderGeometry(0.052, 0.052, tangLen, 12);
    entryGeo.rotateZ(Math.PI / 2);
    const entry = new THREE.Mesh(entryGeo, railMat);
    entry.position.set(0, Y_BOTTOM_OFFSET - 0.16, zSign * railHalfZ);
    entry.receiveShadow = true;
    coasterModeGroup.add(entry);
  }
  const deckPadGeo = new THREE.BoxGeometry(tangLen * 0.42, 0.14, 1.35);
  const deckPad = new THREE.Mesh(deckPadGeo, steelMat);
  deckPad.position.set(0, 0.14, 0);
  coasterModeGroup.add(deckPad);

  // Diagonal tubular support columns anchoring loop to floor deck
  const supportAngles = [-2.25, -1.65, -0.85, 0.85, 1.65, 2.25];
  for (const a of supportAngles) {
    const px = Math.sin(a) * (railRadius + 0.24);
    const py = cy - Math.cos(a) * (railRadius + 0.24);
    const footX = px + Math.sign(px) * 0.65;
    const footZ = a < 0 ? -1.45 : 1.45;
    const pTop = new THREE.Vector3(px, py, 0);
    const pBot = new THREE.Vector3(footX, 0, footZ);
    const seg = pBot.clone().sub(pTop);
    const len = seg.length();
    const colGeo = new THREE.CylinderGeometry(0.058, 0.082, len, 10);
    const col = new THREE.Mesh(colGeo, steelMat);
    col.position.copy(pTop).addScaledVector(seg, 0.5);
    col.quaternion.setFromUnitVectors(UP_VEC, seg.clone().normalize());
    col.castShadow = true;
    coasterModeGroup.add(col);
  }
  structureGroup.add(coasterModeGroup);

  // ---- Mode-specific Group 2 & 3: A-frame Pivot Stand (for String & Rigid Rod) ----
  const standMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.72,
    roughness: 0.34,
  });
  const pivotStand = new THREE.Group();

  // Rear A-frame gantry positioned behind z = -0.58 so ball swings cleanly in z = 0
  const rearZ = -0.68;
  const spreadX = Math.max(1.8, R * 0.62);
  for (const xSign of [-1, 1]) {
    const topP = new THREE.Vector3(0, cy, rearZ);
    const botP = new THREE.Vector3(xSign * spreadX, 0, rearZ - 0.55);
    const diff = botP.clone().sub(topP);
    const legGeo = new THREE.CylinderGeometry(0.072, 0.095, diff.length(), 12);
    const leg = new THREE.Mesh(legGeo, standMat);
    leg.position.copy(topP).addScaledVector(diff, 0.5);
    leg.quaternion.setFromUnitVectors(UP_VEC, diff.clone().normalize());
    leg.castShadow = true;
    pivotStand.add(leg);

    const braceTop = new THREE.Vector3(0, cy, rearZ);
    const braceBot = new THREE.Vector3(xSign * (spreadX * 0.85), 0, rearZ - 1.35);
    const bDiff = braceBot.clone().sub(braceTop);
    const braceGeo = new THREE.CylinderGeometry(0.048, 0.06, bDiff.length(), 10);
    const brace = new THREE.Mesh(braceGeo, standMat);
    brace.position.copy(braceTop).addScaledVector(bDiff, 0.5);
    brace.quaternion.setFromUnitVectors(UP_VEC, bDiff.clone().normalize());
    pivotStand.add(brace);
  }
  // Horizontal axle pin extending forward to z = 0
  const axleGeo = new THREE.CylinderGeometry(0.085, 0.085, Math.abs(rearZ) + 0.16, 20);
  axleGeo.rotateX(Math.PI / 2);
  const axle = new THREE.Mesh(
    axleGeo,
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.18 }),
  );
  axle.position.set(0, cy, rearZ / 2 + 0.04);
  pivotStand.add(axle);

  // Subtle dashed reference circle showing path radius R
  const refPts: THREE.Vector3[] = [];
  const segs = 96;
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    refPts.push(new THREE.Vector3(Math.sin(a) * R, cy - Math.cos(a) * R, -0.02));
  }
  const refCircGeo = new THREE.BufferGeometry().setFromPoints(refPts);
  const refCirc = new THREE.Line(
    refCircGeo,
    new THREE.LineDashedMaterial({
      color: 0x38bdf8,
      dashSize: 0.22,
      gapSize: 0.16,
      transparent: true,
      opacity: 0.45,
    }),
  );
  refCirc.computeLineDistances();
  pivotStand.add(refCirc);

  // Pivot hub cap in front
  const hubGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.12, 24);
  hubGeo.rotateX(Math.PI / 2);
  const hub = new THREE.Mesh(
    hubGeo,
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.25,
      metalness: 0.8,
      roughness: 0.25,
    }),
  );
  hub.position.set(0, cy, 0);
  pivotStand.add(hub);

  // Shared stand wrapped inside stringModeGroup / rodModeGroup visibility toggle via a separate ref
  standWrapperRef = pivotStand;
  structureGroup.add(pivotStand);

  // ---- Critical Top Point Marker Ring (theta = 180 deg) ----
  const topRingGeo = new THREE.TorusGeometry(0.32, 0.032, 12, 32);
  const topRingMat = new THREE.MeshBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.78,
  });
  const topRing = new THREE.Mesh(topRingGeo, topRingMat);
  topRing.position.set(0, cy + R, 0);
  markerGroup.add(topRing);

  // Sync mode visibility
  syncModeVisibility();
  updatePredictionPreview();
}

let coasterModeGroup: THREE.Group | null = null;

function syncModeVisibility() {
  const isCoaster = mode.value === "coaster";
  const isString = mode.value === "string";
  const isRod = mode.value === "rod";

  if (coasterModeGroup) coasterModeGroup.visible = isCoaster;
  if (standWrapperRef) standWrapperRef.visible = isString || isRod;

  if (coasterCartGroup) coasterCartGroup.visible = isCoaster;
  if (ballMeshGroup) ballMeshGroup.visible = isString || isRod;

  if (tautStringLine) tautStringLine.visible = isString && motionState.value === "circular";
  if (slackStringLine) slackStringLine.visible = isString && motionState.value !== "circular";
  if (rigidRodMesh) rigidRodMesh.visible = isRod;

  if (markerGroup) markerGroup.visible = showCriticalMarkers.value;
  if (previewGroup) previewGroup.visible = showCriticalMarkers.value;
}

// Predicted detachment point marker + parabolic preview arc
function updatePredictionPreview() {
  if (!previewGroup) return;
  disposeGroupChildren(previewGroup);

  const detRad = predictedDetachRad.value;
  if (detRad === null || mode.value === "rod") return;

  const R = radius.value;
  const g = gravity.value;
  const cy = getCenterY();

  const dx = Math.sin(detRad) * R;
  const dy = cy - Math.cos(detRad) * R;
  const vDet = Math.sqrt(Math.max(0, (launchSpeed.value * launchSpeed.value - 2 * g * R) / 3));
  // Going CCW (increasing theta): tangent is (cos theta, sin theta)
  const vx = vDet * Math.cos(detRad);
  const vy = vDet * Math.sin(detRad);

  // Marker ring at predicted detach angle
  const dRingGeo = new THREE.TorusGeometry(0.28, 0.036, 12, 32);
  const dRingMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.92,
  });
  const dRing = new THREE.Mesh(dRingGeo, dRingMat);
  dRing.position.set(dx, dy, 0.05);
  previewGroup.add(dRing);

  const lbl = makeTextSprite(
    `${ui.value.spriteDetach} (${((detRad * 180) / Math.PI).toFixed(1)}°)`,
    "#fde68a",
    "rgba(120, 53, 15, 0.85)",
    "rgba(251, 191, 36, 0.7)",
    22,
  );
  lbl.position.set(dx + 0.95, dy + 0.58, 0.12);
  previewGroup.add(lbl);

  // Dashed predicted parabola preview
  const arcPts: THREE.Vector3[] = [];
  const tMax = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * g * (dy - Y_BOTTOM_OFFSET)))) / g;
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * tMax;
    const px = dx + vx * t;
    const py = dy + vy * t - 0.5 * g * t * t;
    if (py < 0.12) break;
    arcPts.push(new THREE.Vector3(px, py, 0.02));
  }
  if (arcPts.length > 1) {
    const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPts);
    const arcLine = new THREE.Line(
      arcGeo,
      new THREE.LineDashedMaterial({
        color: 0xf59e0b,
        dashSize: 0.18,
        gapSize: 0.15,
        transparent: true,
        opacity: 0.65,
      }),
    );
    arcLine.computeLineDistances();
    previewGroup.add(arcLine);
  }
}

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;
  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);
  scene.fog = new THREE.FogExp2(0x0b1220, 0.018);

  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 120);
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
  renderer.toneMappingExposure = 1.08;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 4.0;
  controls.maxDistance = 36;
  controls.maxPolarAngle = Math.PI * 0.56;

  // Lighting
  const hemi = new THREE.HemisphereLight(0xcbe8ff, 0x0f172a, 0.95);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
  keyLight.position.set(8, 14, 10);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 36;
  keyLight.shadow.camera.left = -9;
  keyLight.shadow.camera.right = 9;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -4;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.72);
  rimLight.position.set(-10, 6, -8);
  scene.add(rimLight);

  // Groups
  structureGroup = new THREE.Group();
  markerGroup = new THREE.Group();
  previewGroup = new THREE.Group();
  scene.add(structureGroup, markerGroup, previewGroup);

  // ---- Dynamic Connectors ----
  // 1) Taut String Cylinder
  const strGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 1, 10));
  strGeo.translate(0, 0.5, 0);
  const strMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.5,
      roughness: 0.25,
    }),
  );
  tautStringLine = new THREE.Mesh(strGeo, strMat);
  scene.add(tautStringLine);

  // 2) Slack Dashed String (quadratic curve updated dynamically)
  const slackGeo = trackGeo(new THREE.BufferGeometry());
  const slackMat = trackMat(
    new THREE.LineDashedMaterial({
      color: 0xfbbf24,
      dashSize: 0.14,
      gapSize: 0.12,
      transparent: true,
      opacity: 0.9,
    }),
  );
  slackStringLine = new THREE.Line(slackGeo, slackMat);
  slackStringLine.visible = false;
  scene.add(slackStringLine);

  // 3) Rigid Anodized Rod (color flips cyan tension <-> amber compression)
  const rodGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 1, 16));
  rodGeo.translate(0, 0.5, 0);
  rigidRodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      metalness: 0.68,
      roughness: 0.24,
    }),
  );
  rigidRodMesh = new THREE.Mesh(rodGeo, rigidRodMat);
  rigidRodMesh.castShadow = true;
  scene.add(rigidRodMesh);

  // ---- Mover 1: Glowing Metallic Sphere (for String & Rigid Rod) ----
  ballMeshGroup = new THREE.Group();
  const sphereGeo = trackGeo(new THREE.SphereGeometry(0.28, 32, 24));
  const sphereMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0369a1,
      emissiveIntensity: 0.42,
      metalness: 0.58,
      roughness: 0.2,
    }),
  );
  const sphere = new THREE.Mesh(sphereGeo, sphereMat);
  sphere.castShadow = true;
  ballMeshGroup.add(sphere);

  const haloGeo = trackGeo(new THREE.SphereGeometry(0.38, 20, 16));
  const haloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    }),
  );
  ballMeshGroup.add(new THREE.Mesh(haloGeo, haloMat));
  scene.add(ballMeshGroup);

  // ---- Mover 2: Sleek Roller Coaster Cart ----
  coasterCartGroup = new THREE.Group();
  const bodyGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.30, 0.58));
  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.3,
      metalness: 0.62,
      roughness: 0.24,
    }),
  );
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.set(0, 0.04, 0);
  body.castShadow = true;
  coasterCartGroup.add(body);

  // Glowing canopy stripe
  const noseGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.14, 0.44));
  const noseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.18,
    }),
  );
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.set(0.30, 0.08, 0);
  coasterCartGroup.add(nose);

  // 4 steel wheel bogies riding against the dual rails (at local -Y side toward loop outside)
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.09, 16));
  wheelGeo.rotateX(Math.PI / 2);
  const wheelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xb45309,
      emissiveIntensity: 0.3,
      metalness: 0.78,
      roughness: 0.22,
    }),
  );
  for (const wx of [-0.24, 0.24]) {
    for (const wz of [-0.33, 0.33]) {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.set(wx, -0.11, wz);
      coasterCartGroup.add(wheel);
    }
  }
  scene.add(coasterCartGroup);

  // ---- Spark Burst Ring & Detach Event Dot ----
  const sparkGeo = trackGeo(new THREE.RingGeometry(0.26, 0.42, 32));
  sparkRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  sparkRingMesh = new THREE.Mesh(sparkGeo, sparkRingMat);
  sparkRingMesh.visible = false;
  scene.add(sparkRingMesh);

  const dotGeo = trackGeo(new THREE.SphereGeometry(0.11, 16, 12));
  const dotMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xf59e0b }),
  );
  detachEventDot = new THREE.Mesh(dotGeo, dotMat);
  detachEventDot.visible = false;
  scene.add(detachEventDot);

  // ---- Dual-Color Motion Trails ----
  const circTrailGeo = trackGeo(new THREE.BufferGeometry());
  const circTrailMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.85,
    }),
  );
  circularTrailLine = new THREE.Line(circTrailGeo, circTrailMat);
  scene.add(circularTrailLine);

  const projTrailGeo = trackGeo(new THREE.BufferGeometry());
  const projTrailMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.95,
    }),
  );
  projectileTrailLine = new THREE.Line(projTrailGeo, projTrailMat);
  scene.add(projectileTrailLine);

  // ---- Live 3D Vector Arrows ----
  vecVelocity = createSleekArrow(0x34d399, 1.0); // Emerald
  vecGravity = createSleekArrow(0xfb7185, 1.0); // Rose
  vecRadial = createSleekArrow(0x38bdf8, 1.05); // Sky (Amber when compressing!)
  vecMgSin = createSleekArrow(0xc084fc, 0.82); // Purple
  vecMgCos = createSleekArrow(0xfbbf24, 0.82); // Amber
  scene.add(
    vecVelocity.group,
    vecGravity.group,
    vecRadial.group,
    vecMgSin.group,
    vecMgCos.group,
  );

  // Build loop geometry and launch
  buildStructures();
  resetAndLaunch();
  resetCameraView();

  lastFrameTime = performance.now();
  animate();
}

function resetCameraView() {
  if (!camera || !controls) return;
  const R = radius.value;
  const cy = getCenterY();
  const baseZ = Math.max(10.5, R * 3.85);
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const finalZ = Math.min(controls.maxDistance * 0.9, baseZ * aspectScale);
  camera.position.set(R * 0.65, cy + R * 0.28, finalZ);
  controls.target.set(0, cy - 0.1, 0);
  controls.update();
}

// =========================================================================
// Physics Integration (RK4 on Circle + Exact Detach + Projectile Motion)
// =========================================================================
function resetAndLaunch() {
  simTime.value = 0;
  motionState.value = "circular";
  hasDetachedEvent.value = false;
  lastDetachAngleDeg.value = 0;
  detachElapsed = 0;
  sparkTimer = 0;

  stateTheta = 0;
  stateOmega = launchSpeed.value / radius.value;
  posX = 0;
  posY = Y_BOTTOM_OFFSET;
  velX = launchSpeed.value;
  velY = 0;

  initialEnergy = 0.5 * mass.value * launchSpeed.value * launchSpeed.value;
  circularTrailPts.length = 0;
  projectileTrailPts.length = 0;
  timeSeriesData.length = 0;
  csvSamples.length = 0;
  lastCsvSampleT = -1;

  if (sparkRingMesh) sparkRingMesh.visible = false;
  if (detachEventDot) detachEventDot.visible = false;

  circularTrailPts.push(new THREE.Vector3(posX, posY, 0.04));
  updatePredictionPreview();
  syncLiveReadouts();
  syncVisualsFromState();
  syncModeVisibility();
  updateChart();
}

function circularAccel(omega: number, theta: number): number {
  const g = gravity.value;
  const R = radius.value;
  const drag = enableDamping.value ? dampingCoeff.value * omega : 0;
  return -(g / R) * Math.sin(theta) - drag;
}

function rk4StepCircular(theta: number, omega: number, dt: number): [number, number] {
  const k1t = omega;
  const k1w = circularAccel(omega, theta);

  const k2t = omega + 0.5 * dt * k1w;
  const k2w = circularAccel(omega + 0.5 * dt * k1w, theta + 0.5 * dt * k1t);

  const k3t = omega + 0.5 * dt * k2w;
  const k3w = circularAccel(omega + 0.5 * dt * k2w, theta + 0.5 * dt * k2t);

  const k4t = omega + dt * k3w;
  const k4w = circularAccel(omega + dt * k3w, theta + dt * k3t);

  return [
    theta + (dt / 6) * (k1t + 2 * k2t + 2 * k3t + k4t),
    omega + (dt / 6) * (k1w + 2 * k2w + 2 * k3w + k4w),
  ];
}

function radialForceAt(theta: number, omega: number): number {
  const R = radius.value;
  const v = R * omega;
  return mass.value * ((v * v) / R + gravity.value * Math.cos(theta));
}

function triggerDetach(thetaExact: number, omegaExact: number) {
  const R = radius.value;
  const cy = getCenterY();
  motionState.value = "detached";
  hasDetachedEvent.value = true;
  detachElapsed = 0;

  let deg = ((thetaExact * 180) / Math.PI) % 360;
  if (deg < 0) deg += 360;
  lastDetachAngleDeg.value = deg;

  posX = R * Math.sin(thetaExact);
  posY = cy - R * Math.cos(thetaExact);
  const v = R * omegaExact;
  velX = v * Math.cos(thetaExact);
  velY = v * Math.sin(thetaExact);

  detachWorldX = posX;
  detachWorldY = posY;
  sparkTimer = 0.85;

  if (sparkRingMesh) {
    sparkRingMesh.position.set(detachWorldX, detachWorldY, 0.12);
    sparkRingMesh.visible = true;
  }
  if (detachEventDot) {
    detachEventDot.position.set(detachWorldX, detachWorldY, 0.08);
    detachEventDot.visible = true;
  }

  projectileTrailPts.push(new THREE.Vector3(posX, posY, 0.06));
  syncModeVisibility();
}

function stepPhysics(frameDt: number) {
  const scaledDt = Math.min(0.05, frameDt) * timeScale.value;
  if (scaledDt <= 0) return;

  const substeps = 12;
  const dt = scaledDt / substeps;
  const R = radius.value;
  const g = gravity.value;
  const cy = getCenterY();
  const gamma = enableDamping.value ? dampingCoeff.value : 0;

  for (let i = 0; i < substeps; i++) {
    simTime.value += dt;

    if (motionState.value === "circular") {
      const prevTheta = stateTheta;
      const prevOmega = stateOmega;
      const prevF = radialForceAt(prevTheta, prevOmega);

      const [nextTheta, nextOmega] = rk4StepCircular(prevTheta, prevOmega, dt);
      const nextF = radialForceAt(nextTheta, nextOmega);

      // Check unilateral constraint loss (T = 0 / N = 0) in upper half
      if (
        mode.value !== "rod" &&
        prevF > 0 &&
        nextF <= 0 &&
        Math.cos(nextTheta) < 0 &&
        Math.abs(nextOmega) > 1e-4
      ) {
        const frac = Math.max(0, Math.min(1, prevF / Math.max(1e-9, prevF - nextF)));
        const tDet = prevTheta + frac * (nextTheta - prevTheta);
        const wDet = prevOmega + frac * (nextOmega - prevOmega);
        stateTheta = tDet;
        stateOmega = wDet;
        triggerDetach(tDet, wDet);
        continue;
      }

      stateTheta = nextTheta;
      stateOmega = nextOmega;
      posX = R * Math.sin(stateTheta);
      posY = cy - R * Math.cos(stateTheta);
      const v = R * stateOmega;
      velX = v * Math.cos(stateTheta);
      velY = v * Math.sin(stateTheta);
    } else if (motionState.value === "detached") {
      detachElapsed += dt;
      // Semi-implicit Euler with optional linear drag
      velX += -gamma * velX * dt;
      velY += (-g - gamma * velY) * dt;
      posX += velX * dt;
      posY += velY * dt;

      // In string mode, check if string snaps taut again (|r| >= R moving outward)
      if (mode.value === "string" && detachElapsed > 0.08) {
        const rx = posX;
        const ry = posY - cy;
        const dist = Math.hypot(rx, ry);
        const vDotR = (rx * velX + ry * velY) / Math.max(1e-6, dist);
        if (dist >= R && vDotR > 0) {
          // Project back onto circle & kill radial velocity (inelastic taut jerk!)
          const thetaNew = Math.atan2(rx, -ry);
          const tx = Math.cos(thetaNew);
          const ty = Math.sin(thetaNew);
          const vTang = velX * tx + velY * ty;
          stateTheta = thetaNew;
          stateOmega = vTang / R;
          posX = R * Math.sin(stateTheta);
          posY = cy - R * Math.cos(stateTheta);
          velX = vTang * tx;
          velY = vTang * ty;
          motionState.value = "circular";
          syncModeVisibility();
          continue;
        }
      }

      // Ground bounce on floor deck
      const floorY = 0.24;
      if (posY <= floorY) {
        posY = floorY;
        if (Math.abs(velY) > 0.55) {
          velY = -velY * 0.42;
          velX *= 0.82;
        } else {
          velY = 0;
          velX *= 0.9;
          if (Math.abs(velX) < 0.08) {
            velX = 0;
            motionState.value = "settled";
          }
        }
      }
    }
  }

  // Record trails (decimated slightly)
  if (motionState.value === "circular") {
    const last = circularTrailPts[circularTrailPts.length - 1];
    if (!last || last.distanceToSquared(new THREE.Vector3(posX, posY, 0.04)) > 0.008) {
      circularTrailPts.push(new THREE.Vector3(posX, posY, 0.04));
      if (circularTrailPts.length > MAX_TRAIL_POINTS) circularTrailPts.shift();
    }
  } else if (motionState.value === "detached") {
    const last = projectileTrailPts[projectileTrailPts.length - 1];
    if (!last || last.distanceToSquared(new THREE.Vector3(posX, posY, 0.06)) > 0.008) {
      projectileTrailPts.push(new THREE.Vector3(posX, posY, 0.06));
      if (projectileTrailPts.length > MAX_TRAIL_POINTS) projectileTrailPts.shift();
    }
  }

  // Record time series & CSV at ~20 Hz simulated
  if (simTime.value - lastCsvSampleT >= 0.05) {
    lastCsvSampleT = simTime.value;
    syncLiveReadouts();
    timeSeriesData.push({
      t: simTime.value,
      v: curSpeed.value,
      f: curRadialForce.value,
    });
    if (timeSeriesData.length > MAX_TIME_POINTS) timeSeriesData.shift();

    if (csvSamples.length < MAX_CSV_SAMPLES) {
      csvSamples.push({
        t: simTime.value,
        mode: mode.value,
        state: motionState.value,
        thetaDeg: displayThetaDeg.value,
        x: posX,
        y: posY - Y_BOTTOM_OFFSET,
        h: curHeight.value,
        v: curSpeed.value,
        radialF: curRadialForce.value,
        ac: curAc.value,
        ke: curKE.value,
        pe: curPE.value,
        te: curTE.value,
      });
    }
  } else {
    syncLiveReadouts();
  }
}

function syncLiveReadouts() {
  const R = radius.value;
  const g = gravity.value;
  const m = mass.value;
  const cy = getCenterY();

  const h = Math.max(-Y_BOTTOM_OFFSET, posY - Y_BOTTOM_OFFSET);
  const v = Math.hypot(velX, velY);
  const ke = 0.5 * m * v * v;
  const pe = m * g * Math.max(0, h);

  let fRad = 0;
  let ac = 0;
  if (motionState.value === "circular") {
    ac = (v * v) / R;
    fRad = radialForceAt(stateTheta, stateOmega);
    if (mode.value !== "rod") fRad = Math.max(0, fRad);
    curTheta.value = stateTheta;
  } else {
    curTheta.value = Math.atan2(posX, -(posY - cy));
    fRad = 0;
    ac = 0;
  }

  curHeight.value = h;
  curSpeed.value = v;
  curRadialForce.value = fRad;
  curAc.value = ac;
  curKE.value = ke;
  curPE.value = pe;
  curTE.value = ke + pe;
}

function syncVisualsFromState() {
  const cy = getCenterY();
  const R = radius.value;

  // Move ball / cart
  if (ballMeshGroup) {
    ballMeshGroup.position.set(posX, posY, 0);
  }
  if (coasterCartGroup) {
    coasterCartGroup.position.set(posX, posY, 0);
    if (motionState.value === "circular") {
      coasterCartGroup.rotation.z = stateTheta;
    } else if (Math.hypot(velX, velY) > 0.25) {
      coasterCartGroup.rotation.z = Math.atan2(velY, velX);
    }
  }

  // String / Rigid Rod connector
  const dx = posX;
  const dy = posY - cy;
  const dist = Math.hypot(dx, dy);

  if (mode.value === "string") {
    if (motionState.value === "circular" && tautStringLine) {
      tautStringLine.visible = true;
      tautStringLine.position.set(0, cy, 0);
      tautStringLine.quaternion.setFromUnitVectors(UP_VEC, new THREE.Vector3(dx, dy, 0).normalize());
      tautStringLine.scale.set(1, dist, 1);
      if (slackStringLine) slackStringLine.visible = false;
    } else if (slackStringLine) {
      if (tautStringLine) tautStringLine.visible = false;
      slackStringLine.visible = true;
      // Limp catenary sag between pivot (0, cy) and ball (posX, posY)
      const sag = Math.max(0.15, (R - Math.min(R, dist)) * 0.72 + 0.22);
      const midX = dx * 0.5;
      const midY = (cy + posY) * 0.5 - sag;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, cy, 0),
        new THREE.Vector3(midX, midY, 0.04),
        new THREE.Vector3(posX, posY, 0),
      );
      const pts = curve.getPoints(24);
      slackStringLine.geometry.dispose();
      slackStringLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
      slackStringLine.computeLineDistances();
    }
  }

  if (mode.value === "rod" && rigidRodMesh && rigidRodMat) {
    rigidRodMesh.visible = true;
    rigidRodMesh.position.set(0, cy, 0);
    rigidRodMesh.quaternion.setFromUnitVectors(UP_VEC, new THREE.Vector3(dx, dy, 0).normalize());
    rigidRodMesh.scale.set(1, Math.max(0.05, dist), 1);
    const isCompressing = curRadialForce.value < -0.05;
    rigidRodMat.color.setHex(isCompressing ? 0xf59e0b : 0x38bdf8);
    rigidRodMat.emissive.setHex(isCompressing ? 0xb45309 : 0x0284c7);
  }

  // Vector Arrows scaling relative to characteristic speed/weight
  const mg = mass.value * gravity.value;
  const forceScale = 1.15 / Math.max(1, mg);
  const velScale = 0.22 * (1.8 / Math.max(1.2, sqrtGR.value / 3.0));

  // 1) Velocity vector v
  updateSleekArrow(
    vecVelocity,
    posX,
    posY,
    0.34,
    velX,
    velY,
    curSpeed.value * velScale,
    showVelocityVec.value && curSpeed.value > 0.08,
  );

  // 2) Gravity vector mg (straight down)
  updateSleekArrow(
    vecGravity,
    posX,
    posY,
    0.26,
    0,
    -1,
    mg * forceScale,
    showGravityVec.value,
  );

  // 3) Tension / Normal / Rod Force vector (inward when positive, outward when negative/compressive)
  if (motionState.value === "circular") {
    const fVal = curRadialForce.value;
    const inX = -Math.sin(stateTheta);
    const inY = Math.cos(stateTheta);
    const sign = fVal >= 0 ? 1 : -1;
    updateSleekArrow(
      vecRadial,
      posX,
      posY,
      0.30,
      inX * sign,
      inY * sign,
      Math.abs(fVal) * forceScale,
      showRadialVec.value && Math.abs(fVal) > 0.08,
      fVal < 0 ? 0xf59e0b : 0x38bdf8,
    );
  } else {
    updateSleekArrow(vecRadial, posX, posY, 0.30, 0, 1, 0, false);
  }

  // 4) Optional mg sinθ (tangential) and mg cosθ (outward radial) components
  if (showWeightComponents.value && motionState.value === "circular") {
    // mg points (0, -mg): projection onto -t_hat (restoring down) is mg sinθ
    const sinT = Math.sin(stateTheta);
    const cosT = Math.cos(stateTheta);
    // Tangential component of mg: (0,-mg)·t_hat * t_hat = -mg sinθ * (cosθ, sinθ)
    const tanMag = Math.abs(mg * sinT);
    const tanDirX = -Math.sign(sinT || 1) * cosT;
    const tanDirY = -Math.sign(sinT || 1) * sinT;
    updateSleekArrow(
      vecMgSin,
      posX,
      posY,
      0.22,
      tanDirX,
      tanDirY,
      tanMag * forceScale,
      tanMag > 0.08,
    );
    // Radial component of mg: (0,-mg)·r_hat * r_hat = mg cosθ * (sinθ, -cosθ)
    const radMag = Math.abs(mg * cosT);
    const radDirX = Math.sign(cosT || 1) * sinT;
    const radDirY = -Math.sign(cosT || 1) * cosT;
    updateSleekArrow(
      vecMgCos,
      posX,
      posY,
      0.22,
      radDirX,
      radDirY,
      radMag * forceScale,
      radMag > 0.08,
    );
  } else {
    updateSleekArrow(vecMgSin, posX, posY, 0.22, 0, 1, 0, false);
    updateSleekArrow(vecMgCos, posX, posY, 0.22, 0, 1, 0, false);
  }

  // Spark burst animation at derailment/slack point
  if (sparkRingMesh && sparkRingMat && sparkTimer > 0) {
    sparkTimer = Math.max(0, sparkTimer - 0.016);
    const p = 1 - sparkTimer / 0.85;
    sparkRingMesh.scale.setScalar(1 + p * 3.8);
    sparkRingMat.opacity = (1 - p) * 0.9;
    if (sparkTimer <= 0) sparkRingMesh.visible = false;
  }

  // Motion trails
  if (circularTrailLine) {
    circularTrailLine.visible = showTrail.value && circularTrailPts.length > 1;
    if (circularTrailLine.visible) {
      circularTrailLine.geometry.setFromPoints(circularTrailPts);
    }
  }
  if (projectileTrailLine) {
    projectileTrailLine.visible = showTrail.value && projectileTrailPts.length > 1;
    if (projectileTrailLine.visible) {
      projectileTrailLine.geometry.setFromPoints(projectileTrailPts);
    }
  }
}

function animate() {
  animFrameId = requestAnimationFrame(animate);
  const now = performance.now();
  const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;

  if (!isPaused.value) {
    stepPhysics(dt);
  }
  syncVisualsFromState();

  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }

  // Throttle Chart.js updates (~14 Hz) when visible
  if (
    now - lastChartUpdateMs > 72 &&
    (window.innerWidth >= DESKTOP_BREAKPOINT || activeMobileTab.value === "chart")
  ) {
    lastChartUpdateMs = now;
    updateChart();
  }
}

// =========================================================================
// Control Actions
// =========================================================================
function setMode(next: SimMode) {
  mode.value = next;
  activePresetId.value = null;
  resetAndLaunch();
}

function togglePause() {
  isPaused.value = !isPaused.value;
}

function setSpeedRatio(ratio: number) {
  activePresetId.value = null;
  launchSpeed.value = Number((ratio * sqrtGR.value).toFixed(2));
  resetAndLaunch();
}

function onSpeedSliderInput() {
  activePresetId.value = null;
  resetAndLaunch();
}

function onGeometryParamChange() {
  activePresetId.value = null;
  buildStructures();
  resetAndLaunch();
}

function onPhysicsParamChange() {
  activePresetId.value = null;
  launchSpeed.value = Math.max(
    minLaunchSpeed.value,
    Math.min(maxLaunchSpeed.value, launchSpeed.value),
  );
  resetAndLaunch();
}

function setGravityPreset(g: number) {
  const prevRatio = launchSpeedRatio.value;
  gravity.value = g;
  launchSpeed.value = Number((prevRatio * Math.sqrt(g * radius.value)).toFixed(2));
  activePresetId.value = null;
  resetAndLaunch();
}

function applyPreset(id: PresetId) {
  activePresetId.value = id;
  enableDamping.value = false;
  isPaused.value = false;
  if (id === "critical") {
    mode.value = "coaster";
    launchSpeed.value = Number((Math.sqrt(5) * sqrtGR.value).toFixed(2));
    timeScale.value = 0.7;
  } else if (id === "derail") {
    mode.value = "coaster";
    launchSpeed.value = Number((2.1 * sqrtGR.value).toFixed(2));
    timeScale.value = 0.7;
  } else if (id === "fastLoop") {
    mode.value = "coaster";
    launchSpeed.value = Number((2.8 * sqrtGR.value).toFixed(2));
    timeScale.value = 0.85;
  } else if (id === "pendulum") {
    mode.value = "string";
    launchSpeed.value = Number((1.2 * sqrtGR.value).toFixed(2));
    timeScale.value = 0.85;
  } else if (id === "rodTop") {
    mode.value = "rod";
    // Tiny nudge over 2.0 to smoothly glide right across top peak!
    launchSpeed.value = Number((2.008 * sqrtGR.value).toFixed(2));
    timeScale.value = 0.65;
  }
  resetAndLaunch();
}

// =========================================================================
// Chart.js (3 Live Modes: Energy Bars / Force & Speed vs θ / Time Series)
// =========================================================================
let chartInstance: Chart | null = null;
let chartInstanceMode: ChartMode | null = null;

function buildChartConfig(cMode: ChartMode): ChartConfiguration {
  const textColor = "#94a3b8";
  const gridColor = "rgba(148, 163, 184, 0.16)";

  if (cMode === "energy") {
    const eMax = Math.max(
      10,
      initialEnergy * 1.15,
      curTE.value * 1.15,
    );
    return {
      type: "bar",
      data: {
        labels: [ui.value.chartLabelK, ui.value.chartLabelU, ui.value.chartLabelE],
        datasets: [
          {
            label: ui.value.chartLabelEnergyAxis,
            data: [curKE.value, curPE.value, curTE.value],
            backgroundColor: [
              "rgba(52, 211, 153, 0.78)",
              "rgba(56, 189, 248, 0.78)",
              "rgba(251, 191, 36, 0.78)",
            ],
            borderColor: ["#34d399", "#38bdf8", "#fbbf24"],
            borderWidth: 2,
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `${Number(ctx.parsed.y ?? 0).toFixed(2)} J`,
            },
          },
        },
        scales: {
          x: {
            ticks: { color: textColor, font: { size: 11 } },
            grid: { display: false },
          },
          y: {
            min: 0,
            max: eMax,
            title: {
              display: true,
              text: ui.value.chartLabelEnergyAxis,
              color: textColor,
              font: { size: 10 },
            },
            ticks: { color: textColor, font: { size: 10 } },
            grid: { color: gridColor },
          },
        },
      },
    };
  }

  if (cMode === "angle") {
    // Sample theoretical undamped T/N(θ) and v(θ) for 0..360 deg
    const ptsF: Array<{ x: number; y: number }> = [];
    const ptsV: Array<{ x: number; y: number }> = [];
    const v0 = launchSpeed.value;
    const g = gravity.value;
    const R = radius.value;
    const m = mass.value;
    for (let deg = 0; deg <= 360; deg += 5) {
      const th = (deg * Math.PI) / 180;
      const vSq = v0 * v0 - 2 * g * R * (1 - Math.cos(th));
      if (vSq >= 0) {
        ptsV.push({ x: deg, y: Math.sqrt(vSq) });
        const f = m * (vSq / R + g * Math.cos(th));
        ptsF.push({ x: deg, y: mode.value === "rod" ? f : Math.max(0, f) });
      }
    }
    const zeroLine = [
      { x: 0, y: 0 },
      { x: 360, y: 0 },
    ];
    const curPoint = [{ x: displayThetaDeg.value, y: curRadialForce.value }];

    const datasets: ChartConfiguration<"line">["data"]["datasets"] = [
      {
        label: `${radialForceSymbol.value}(θ)`,
        data: ptsF,
        borderColor: "#38bdf8",
        backgroundColor: "rgba(56, 189, 248, 0.14)",
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.2,
        yAxisID: "y",
      },
      {
        label: "v(θ)",
        data: ptsV,
        borderColor: "#34d399",
        borderWidth: 1.8,
        borderDash: [4, 3],
        pointRadius: 0,
        tension: 0.2,
        yAxisID: "y1",
      },
      {
        label: `${radialForceSymbol.value} = 0`,
        data: zeroLine,
        borderColor: "rgba(244, 63, 94, 0.65)",
        borderWidth: 1.2,
        borderDash: [5, 5],
        pointRadius: 0,
        yAxisID: "y",
      },
      {
        label: ui.value.chartLabelCurrent,
        data: curPoint,
        borderColor: "#fde047",
        backgroundColor: "#f59e0b",
        pointRadius: 6,
        pointHoverRadius: 7,
        showLine: false,
        yAxisID: "y",
      },
    ];

    if (predictedDetachDeg.value !== null) {
      datasets.push({
        label: ui.value.chartLabelDetach,
        data: [{ x: predictedDetachDeg.value, y: 0 }],
        borderColor: "#fb7185",
        backgroundColor: "#fb7185",
        pointStyle: "triangle",
        pointRadius: 6,
        showLine: false,
        yAxisID: "y",
      });
    }

    return {
      type: "line",
      data: { datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        parsing: false,
        plugins: {
          legend: {
            display: true,
            labels: {
              color: textColor,
              boxWidth: 10,
              font: { size: 9.5 },
              padding: 6,
            },
          },
        },
        scales: {
          x: {
            type: "linear",
            min: 0,
            max: 360,
            title: {
              display: true,
              text: ui.value.chartLabelAngleAxis,
              color: textColor,
              font: { size: 10 },
            },
            ticks: { color: textColor, stepSize: 90, font: { size: 10 } },
            grid: { color: gridColor },
          },
          y: {
            position: "left",
            title: {
              display: true,
              text: ui.value.chartLabelRadialAxis,
              color: "#38bdf8",
              font: { size: 9.5 },
            },
            ticks: { color: "#38bdf8", font: { size: 9.5 } },
            grid: { color: gridColor },
          },
          y1: {
            position: "right",
            min: 0,
            title: {
              display: true,
              text: ui.value.chartLabelSpeedAxis,
              color: "#34d399",
              font: { size: 9.5 },
            },
            ticks: { color: "#34d399", font: { size: 9.5 } },
            grid: { drawOnChartArea: false },
          },
        },
      },
    };
  }

  // Time series mode
  return {
    type: "line",
    data: {
      datasets: [
        {
          label: `${radialForceSymbol.value}(t)`,
          data: timeSeriesData.map((p) => ({ x: p.t, y: p.f })),
          borderColor: "#38bdf8",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.18,
          yAxisID: "y",
        },
        {
          label: "v(t)",
          data: timeSeriesData.map((p) => ({ x: p.t, y: p.v })),
          borderColor: "#34d399",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.18,
          yAxisID: "y1",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      parsing: false,
      plugins: {
        legend: {
          display: true,
          labels: { color: textColor, boxWidth: 10, font: { size: 10 } },
        },
      },
      scales: {
        x: {
          type: "linear",
          title: {
            display: true,
            text: ui.value.chartLabelTimeAxis,
            color: textColor,
            font: { size: 10 },
          },
          ticks: { color: textColor, font: { size: 9.5 } },
          grid: { color: gridColor },
        },
        y: {
          position: "left",
          title: {
            display: true,
            text: ui.value.chartLabelRadialAxis,
            color: "#38bdf8",
            font: { size: 9.5 },
          },
          ticks: { color: "#38bdf8", font: { size: 9.5 } },
          grid: { color: gridColor },
        },
        y1: {
          position: "right",
          min: 0,
          title: {
            display: true,
            text: ui.value.chartLabelSpeedAxis,
            color: "#34d399",
            font: { size: 9.5 },
          },
          ticks: { color: "#34d399", font: { size: 9.5 } },
          grid: { drawOnChartArea: false },
        },
      },
    },
  };
}

function updateChart() {
  if (!chartCanvasRef.value || !import.meta.client) return;
  const cMode = chartMode.value;
  if (chartInstance && chartInstanceMode !== cMode) {
    chartInstance.destroy();
    chartInstance = null;
  }
  const config = buildChartConfig(cMode);
  if (chartInstance) {
    chartInstance.data = config.data;
    if (config.options?.scales) {
      chartInstance.options.scales = config.options.scales;
    }
    chartInstance.update();
  } else {
    chartInstance = new Chart(chartCanvasRef.value, config);
    chartInstanceMode = cMode;
  }
}

// =========================================================================
// CSV Export
// =========================================================================
function exportCSV() {
  if (!import.meta.client) return;
  const header = "t_s,mode,state,theta_deg,x_m,y_m,h_m,v_ms,F_rad_N,ac_ms2,KE_J,PE_J,TE_J";
  const rows = csvSamples.map((s) =>
    [
      s.t.toFixed(3),
      s.mode,
      s.state,
      s.thetaDeg.toFixed(2),
      s.x.toFixed(3),
      s.y.toFixed(3),
      s.h.toFixed(3),
      s.v.toFixed(3),
      s.radialF.toFixed(3),
      s.ac.toFixed(3),
      s.ke.toFixed(3),
      s.pe.toFixed(3),
      s.te.toFixed(3),
    ].join(","),
  );
  const blob = new Blob([[header, ...rows].join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `vertical-circular-motion-${mode.value}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// =========================================================================
// Sidebar Resizer (Desktop only)
// =========================================================================
let isResizing = false;
function clampSidebarWidth(w: number) {
  const maxAllowed = Math.min(
    MAX_SIDEBAR_WIDTH,
    Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH),
  );
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(maxAllowed, w));
}

const startResize = () => {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing = true;
  window.addEventListener("mousemove", onResize);
  window.addEventListener("mouseup", stopResize);
};

const onResize = (e: MouseEvent) => {
  if (!isResizing) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleWindowResize();
};

const stopResize = () => {
  isResizing = false;
  window.removeEventListener("mousemove", onResize);
  window.removeEventListener("mouseup", stopResize);
};

const handleWindowResize = () => {
  if (!import.meta.client) return;
  if (window.innerWidth >= DESKTOP_BREAKPOINT) {
    sidebarWidth.value = clampSidebarWidth(sidebarWidth.value);
  }
  if (!canvasContainer.value || !renderer || !camera) return;
  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  if (
    chartInstance &&
    (window.innerWidth >= DESKTOP_BREAKPOINT || activeMobileTab.value === "chart")
  ) {
    chartInstance.resize();
  }
};

// =========================================================================
// Watchers & Lifecycle
// =========================================================================
watch(locale, () => {
  buildStructures();
  updateChart();
});

watch(showCriticalMarkers, (val) => {
  if (markerGroup) markerGroup.visible = val;
  if (previewGroup) previewGroup.visible = val;
});

watch(mass, () => {
  initialEnergy = 0.5 * mass.value * launchSpeed.value * launchSpeed.value;
  syncLiveReadouts();
  updateChart();
});

watch(chartMode, () => {
  updateChart();
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

onMounted(() => {
  isClient.value = true;
  nextTick(() => {
    initThree();
    window.addEventListener("resize", handleWindowResize);
  });
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", handleWindowResize);
  stopResize();
  if (animFrameId !== null) cancelAnimationFrame(animFrameId);
  if (structureGroup) disposeGroupChildren(structureGroup);
  if (markerGroup) disposeGroupChildren(markerGroup);
  if (previewGroup) disposeGroupChildren(previewGroup);
  for (const t of disposableTextures) t.dispose();
  for (const g of disposableGeos) g.dispose();
  for (const m of disposableMats) m.dispose();
  chartInstance?.destroy();
  controls?.dispose();
  renderer?.dispose();
});
</script>
