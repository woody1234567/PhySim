<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Simulation Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#07101f]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
        :class="
          isDraggingProbe
            ? 'cursor-grabbing'
            : isHoveringProbe
              ? 'cursor-grab'
              : 'cursor-default'
        "
      ></canvas>

      <!-- SSR Placeholder -->
      <div
        v-if="!isClient"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#07101f] text-slate-200"
      >
        <span class="loading loading-spinner loading-md text-sky-400 mr-2"></span>
        {{ ui.loadingEnv }}
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[235px]"
        >
          <div
            class="font-bold text-cyan-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon name="lucide:magnet" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-slate-300">
            <span>{{ ui.hudProbe }}</span>
            <span>({{ probeCm.x }}, {{ probeCm.y }}, {{ probeCm.z }}) cm</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-cyan-300">
            <span>|B|</span>
            <span>{{ probeMetrics.bMag.toFixed(2) }} µT</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-amber-300">
            <span>{{ ui.hudCurrent }}</span>
            <span>{{ currentDisplayLabel }}</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-sky-300">
              <span>(B<sub>x</sub>, B<sub>y</sub>, B<sub>z</sub>)</span>
              <span>
                ({{ formatSigned(probeMetrics.bx, 1) }}, {{ formatSigned(probeMetrics.by, 1) }},
                {{ formatSigned(probeMetrics.bz, 1) }}) µT
              </span>
            </div>
            <div
              v-if="mode === 'parallel'"
              class="flex justify-between gap-4"
              :class="parallelForcePerM >= 0 ? 'text-rose-300' : 'text-emerald-300'"
            >
              <span>F / L</span>
              <span>
                {{ Math.abs(parallelForcePerM).toFixed(2) }} µN/m ·
                {{ parallelForceStatus }}
              </span>
            </div>
            <div v-else class="flex justify-between gap-4 text-emerald-300">
              <span>{{ ui.hudTheory }}</span>
              <span>{{ theoryComparison.label }}</span>
            </div>
          </div>
        </div>

        <!-- Top Right Quick Action Pills -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[40%] sm:max-w-none"
        >
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showFieldLines
                ? 'btn-info border-info'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleFieldLinesTitle"
            @click="showFieldLines = !showFieldLines"
          >
            <Icon name="lucide:waves" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.layerLines }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showCompasses
                ? 'btn-error border-error'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleCompassesTitle"
            @click="showCompasses = !showCompasses"
          >
            <Icon name="lucide:compass" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.layerCompasses }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showRightHand
                ? 'btn-warning border-warning'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleRightHandTitle"
            @click="showRightHand = !showRightHand"
          >
            <Icon name="lucide:hand" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.layerRightHand }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showParticles
                ? 'btn-primary border-primary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleParticlesTitle"
            @click="showParticles = !showParticles"
          >
            <Icon name="lucide:sparkles" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.layerParticles }}</span>
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/75 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.resetCameraTitle"
            @click="resetCameraView"
          >
            <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/75 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.helpTitle"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:help-circle" class="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar (Interaction Hint + Legend) -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <div
          class="rounded-xl backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2 font-mono text-[10px] sm:text-xs shadow-lg border flex items-center gap-1.5 max-w-full bg-slate-900/75 text-slate-200 border-white/10"
        >
          <Icon
            :name="isDraggingProbe ? 'lucide:move' : 'lucide:pointer'"
            class="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-400 shrink-0"
          />
          <span class="leading-snug">{{ isDraggingProbe ? ui.draggingProbeHint : ui.dragProbeHint }}</span>
        </div>

        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-white backdrop-blur-sm px-2.5 py-1 sm:px-3 sm:py-1.5 text-[10px] sm:text-[11px] font-mono shadow border border-white/10 flex flex-wrap items-center gap-x-2.5 sm:gap-x-3 gap-y-0.5 sm:gap-y-1"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
            {{ ui.legendProbe }}
          </span>
          <span v-if="showParticles" class="flex items-center gap-1">
            <span
              class="inline-block w-2 h-2 rounded-full"
              :class="flowType === 'conventional' ? 'bg-amber-400' : 'bg-cyan-300'"
            ></span>
            {{ flowType === 'conventional' ? ui.legendConvCurrent : ui.legendElectronFlow }}
          </span>
          <span v-if="showCompasses" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-rose-500"></span>N
            <span class="inline-block w-2 h-2 rounded-full bg-slate-300"></span>S
          </span>
          <span v-if="showFieldLines" class="flex items-center gap-1.5">
            <span class="text-sky-300">|B|</span>
            <span
              class="inline-block w-14 h-2 rounded-full"
              style="background: linear-gradient(90deg, #0ea5e9, #6366f1, #d946ef, #f59e0b)"
            ></span>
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
              class="text-primary h-6 w-6 sm:h-7 sm:w-7 shrink-0"
            />
            {{ ui.modalTitle }}
          </h3>

          <div class="space-y-4 text-sm leading-relaxed overflow-y-auto max-h-[68dvh] pr-2">
            <template v-if="isZh">
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. 必歐–沙伐定律（Biot–Savart Law）
                </h4>
                <p class="text-xs opacity-85">
                  本模擬針對圓形線圈與螺線管採用真實的 3D 必歐–沙伐數值積分，即時計算空間中每一點的磁場向量
                  <MathLatex formula="\vec{B}(\vec{r})" />（單位：<MathLatex formula="\mu\text{T}" />）：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\vec{B}(\vec{r}) = \frac{\mu_0}{4\pi} \int \frac{I \, d\vec{l} \times (\vec{r} - \vec{r}')}{|\vec{r} - \vec{r}'|^3}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  其中真空磁導率
                  <MathLatex formula="\mu_0 = 4\pi \times 10^{-7}\ \text{T}\cdot\text{m/A}" />。
                  場景比例為 <MathLatex formula="1\ \text{格} = 10\ \text{cm}\ (0.1\ \text{m})" />。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. 四種經典導體磁場公式
                </h4>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 space-y-2 overflow-x-auto">
                  <MathLatex
                    formula="B_{\text{wire}} = \frac{\mu_0 I}{2\pi r}, \qquad B_{\text{loop, center}} = \frac{\mu_0 N I}{2 R}"
                    :inline="false"
                  />
                  <MathLatex
                    formula="B_{\text{solenoid}} = \mu_0 n I = \mu_0 \frac{N}{L} I, \qquad \frac{F}{L} = \frac{\mu_0 I_1 I_2}{2\pi d}"
                    :inline="false"
                  />
                </div>
                <ul class="list-disc ml-5 space-y-1 text-xs opacity-85">
                  <li><strong>長直導線</strong>：磁場強度與垂直距離成反比（<MathLatex formula="B \propto 1/r" />），磁場線為同心圓。</li>
                  <li><strong>圓形載流線圈</strong>：中心軸線上的磁場符合 <MathLatex formula="B(y) = \frac{\mu_0 N I R^2}{2(R^2 + y^2)^{3/2}}" />，中央最強。</li>
                  <li><strong>螺線管</strong>：內部磁場接近均勻平行，越接近兩端開口衰減至內部值的一半（邊緣效應）。</li>
                  <li><strong>雙平行導線</strong>：電流<strong>同向相吸</strong>、<strong>反向相斥</strong>，同向時兩線中央存在零磁場點（<MathLatex formula="B = 0" />）。</li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. 安培右手定則（Ampère's Right-Hand Rule）
                </h4>
                <p class="text-xs opacity-85">
                  開啟工具列的「<strong>右手定則</strong>」3D 示意手勢：
                </p>
                <ul class="list-disc ml-5 space-y-1 text-xs opacity-85">
                  <li><strong>直導線／雙導線</strong>：大拇指指向傳統電流 <MathLatex formula="I" /> 方向，四指彎曲方向即為磁場線環繞方向。</li>
                  <li><strong>圓形線圈／螺線管</strong>：四指順著線圈電流方向彎曲，大拇指所指方向即為線圈內部磁場方向（指向 <strong>N 極</strong>）。</li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">4. 操作說明</h4>
                <ul class="list-disc ml-5 space-y-1 text-xs">
                  <li><strong>拖曳探測計</strong>：直接拖曳綠色 3D 磁場探測計，在水平面上讀取各點 <MathLatex formula="\vec{B}" /> 向量與強度，並可在右側調整探測高度 <MathLatex formula="y" />。</li>
                  <li><strong>切換電流方向</strong>：點擊「反轉電流」可立即觀察磁場線箭頭、小磁針 N 極與右手定則同步翻轉。</li>
                  <li><strong>傳統電流／電子流</strong>：電子流方向與傳統電流相反，但磁場方向仍須以<strong>傳統電流</strong>套用安培右手定則。</li>
                  <li><strong>分析圖表</strong>：可即時查看空間磁場分佈曲線（<MathLatex formula="B(r)" />、<MathLatex formula="B(x)" />、<MathLatex formula="B(y)" />）並標註探測計目前位置，或切換至時間紀錄曲線，並支援匯出 CSV。</li>
                </ul>
              </section>
            </template>

            <template v-else>
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. Biot–Savart Law
                </h4>
                <p class="text-xs opacity-85">
                  For circular loops and helical solenoids, this simulation evaluates the 3D Biot–Savart integral numerically to obtain the true magnetic field
                  <MathLatex formula="\vec{B}(\vec{r})" /> in <MathLatex formula="\mu\text{T}" />:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\vec{B}(\vec{r}) = \frac{\mu_0}{4\pi} \int \frac{I \, d\vec{l} \times (\vec{r} - \vec{r}')}{|\vec{r} - \vec{r}'|^3}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  With vacuum permeability
                  <MathLatex formula="\mu_0 = 4\pi \times 10^{-7}\ \text{T}\cdot\text{m/A}" />.
                  Scene scale: <MathLatex formula="1\ \text{grid unit} = 10\ \text{cm}\ (0.1\ \text{m})" />.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. Key Field Formulas
                </h4>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 space-y-2 overflow-x-auto">
                  <MathLatex
                    formula="B_{\text{wire}} = \frac{\mu_0 I}{2\pi r}, \qquad B_{\text{loop, center}} = \frac{\mu_0 N I}{2 R}"
                    :inline="false"
                  />
                  <MathLatex
                    formula="B_{\text{solenoid}} = \mu_0 n I = \mu_0 \frac{N}{L} I, \qquad \frac{F}{L} = \frac{\mu_0 I_1 I_2}{2\pi d}"
                    :inline="false"
                  />
                </div>
                <ul class="list-disc ml-5 space-y-1 text-xs opacity-85">
                  <li><strong>Straight wire</strong>: Field decays as <MathLatex formula="1/r" /> with concentric circular field lines.</li>
                  <li><strong>Circular loop</strong>: On-axis field follows <MathLatex formula="B(y) = \frac{\mu_0 N I R^2}{2(R^2 + y^2)^{3/2}}" />.</li>
                  <li><strong>Solenoid</strong>: Nearly uniform inside the bore and drops to ~half at the open ends (fringe effect).</li>
                  <li><strong>Parallel wires</strong>: Same-direction currents attract; opposite-direction currents repel.</li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. Ampère's Right-Hand Rule
                </h4>
                <p class="text-xs opacity-85">
                  Toggle the 3D <strong>Right-Hand</strong> guide in the canvas toolbar:
                </p>
                <ul class="list-disc ml-5 space-y-1 text-xs opacity-85">
                  <li><strong>Straight / Parallel wires</strong>: Thumb points along conventional current <MathLatex formula="I" />; curled fingers show the direction of <MathLatex formula="\vec{B}" />.</li>
                  <li><strong>Loop / Solenoid</strong>: Fingers curl along conventional current <MathLatex formula="I" />; thumb points along internal <MathLatex formula="\vec{B}" /> toward the <strong>N pole</strong>.</li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">4. Controls</h4>
                <ul class="list-disc ml-5 space-y-1 text-xs">
                  <li><strong>Drag probe</strong>: Drag the emerald 3D Hall probe across the horizontal plane to measure <MathLatex formula="\vec{B}" />, and use the height slider for <MathLatex formula="y" />.</li>
                  <li><strong>Reverse current</strong>: Flip <MathLatex formula="I \to -I" /> to watch field arrows, compass needles, and the right-hand guide respond together.</li>
                  <li><strong>Flow display</strong>: Switch between conventional current (<MathLatex formula="I" />) and electron flow (<MathLatex formula="e^-" />).</li>
                  <li><strong>Charts &amp; CSV</strong>: Inspect spatial field profiles (<MathLatex formula="B(r)" />, <MathLatex formula="B(x)" />, <MathLatex formula="B(y)" />) with a live probe marker or time-series traces, and export CSV data.</li>
                </ul>
              </section>
            </template>
          </div>

          <div class="modal-action">
            <button type="button" class="btn btn-primary btn-sm" @click="showHelpModal = false">
              {{ ui.close }}
            </button>
          </div>
        </div>
        <form method="dialog" class="modal-backdrop" @click="showHelpModal = false">
          <button type="button">{{ ui.close }}</button>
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
      <!-- Sidebar Title Header (Desktop) -->
      <div
        class="hidden lg:flex items-center justify-between px-3 py-2.5 bg-base-100 border-b border-base-300 shrink-0"
      >
        <div class="flex items-center gap-2 min-w-0">
          <Icon name="lucide:magnet" class="h-4 w-4 text-primary shrink-0" />
          <h1 class="text-sm font-bold truncate">{{ ui.title }}</h1>
        </div>
        <span class="badge badge-xs badge-outline badge-info shrink-0">
          {{ ui.domainBadge }}
        </span>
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

      <!-- Panels Wrapper -->
      <div class="flex-grow lg:overflow-y-auto p-2 sm:p-3 lg:p-2 space-y-2">
        <!-- PANEL 1: CONTROL PANEL -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'control' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Geometry Mode Selector -->
            <div class="space-y-1.5">
              <div class="text-xs font-bold text-base-content/80 flex items-center gap-1.5">
                <Icon name="lucide:shapes" class="h-3.5 w-3.5 text-primary" />
                {{ ui.geometryLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="item in modeOptions"
                  :key="item.id"
                  type="button"
                  class="btn btn-sm lg:btn-xs h-8 lg:h-7 min-h-0 text-[11px] justify-start gap-1.5 px-2"
                  :class="mode === item.id ? 'btn-primary' : 'btn-outline border-base-300'"
                  @click="selectMode(item.id)"
                >
                  <Icon :name="item.icon" class="h-3.5 w-3.5 shrink-0" />
                  <span class="truncate">{{ item.label }}</span>
                </button>
              </div>
            </div>

            <!-- Current Controls -->
            <div class="p-2.5 rounded-lg bg-base-200/60 border border-base-300 space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold flex items-center gap-1">
                  <Icon name="lucide:zap" class="h-3.5 w-3.5 text-amber-500" />
                  {{ mode === 'parallel' ? ui.current1Label : ui.currentLabel }}
                </span>
                <span class="font-mono text-xs font-bold text-primary">
                  {{ formatSigned(currentI, 1) }} A
                </span>
              </div>
              <input
                v-model.number="currentI"
                type="range"
                min="-10"
                max="10"
                step="0.5"
                class="range range-primary range-sm lg:range-xs"
              />

              <!-- Second wire current (parallel mode) -->
              <template v-if="mode === 'parallel'">
                <div class="flex items-center justify-between gap-2 pt-1">
                  <span class="text-xs font-bold">{{ ui.current2Label }}</span>
                  <span class="font-mono text-xs font-bold text-secondary">
                    {{ formatSigned(currentI2, 1) }} A
                  </span>
                </div>
                <input
                  v-model.number="currentI2"
                  type="range"
                  min="-10"
                  max="10"
                  step="0.5"
                  class="range range-secondary range-sm lg:range-xs"
                />
                <div class="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    class="btn btn-xs btn-outline border-emerald-500/50 text-emerald-600 dark:text-emerald-400 h-7 lg:h-6 min-h-0"
                    @click="setParallelDirection('same')"
                  >
                    <Icon name="lucide:arrow-down-up" class="h-3 w-3" />
                    {{ ui.btnSameDir }}
                  </button>
                  <button
                    type="button"
                    class="btn btn-xs btn-outline border-rose-500/50 text-rose-600 dark:text-rose-400 h-7 lg:h-6 min-h-0"
                    @click="setParallelDirection('opposite')"
                  >
                    <Icon name="lucide:move-vertical" class="h-3 w-3" />
                    {{ ui.btnOppDir }}
                  </button>
                </div>
              </template>

              <button
                type="button"
                class="btn btn-sm lg:btn-xs btn-outline btn-warning w-full gap-1.5"
                @click="reverseCurrent"
              >
                <Icon name="lucide:repeat" class="h-3.5 w-3.5" />
                {{ ui.btnReverseCurrent }}
              </button>

              <!-- Conventional vs Electron Flow -->
              <div class="grid grid-cols-2 gap-1.5 pt-0.5">
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 text-[11px]"
                  :class="
                    flowType === 'conventional'
                      ? 'btn-warning'
                      : 'btn-ghost bg-base-100 border border-base-300'
                  "
                  @click="flowType = 'conventional'"
                >
                  {{ ui.convCurrent }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 text-[11px]"
                  :class="
                    flowType === 'electron'
                      ? 'btn-info'
                      : 'btn-ghost bg-base-100 border border-base-300'
                  "
                  @click="flowType = 'electron'"
                >
                  {{ ui.electronFlow }}
                </button>
              </div>
            </div>

            <!-- Geometry-Specific Parameters -->
            <div
              v-if="mode === 'loop'"
              class="p-2.5 rounded-lg bg-base-200/60 border border-base-300 space-y-2"
            >
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.loopRadiusLabel }}</span>
                <span class="font-mono font-bold">{{ (loopRadius * 10).toFixed(1) }} cm</span>
              </div>
              <input
                v-model.number="loopRadius"
                type="range"
                min="0.8"
                max="2.5"
                step="0.1"
                class="range range-info range-sm lg:range-xs"
              />
              <div class="flex justify-between text-xs pt-1">
                <span class="font-medium">{{ ui.turnsLabel }}</span>
                <span class="font-mono font-bold">{{ loopTurns }}</span>
              </div>
              <input
                v-model.number="loopTurns"
                type="range"
                min="1"
                max="10"
                step="1"
                class="range range-info range-sm lg:range-xs"
              />
            </div>

            <div
              v-else-if="mode === 'solenoid'"
              class="p-2.5 rounded-lg bg-base-200/60 border border-base-300 space-y-2"
            >
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.turnsLabel }}</span>
                <span class="font-mono font-bold">{{ solenoidTurns }}</span>
              </div>
              <input
                v-model.number="solenoidTurns"
                type="range"
                min="6"
                max="30"
                step="1"
                class="range range-info range-sm lg:range-xs"
              />
              <div class="flex justify-between text-xs pt-1">
                <span class="font-medium">{{ ui.solenoidLengthLabel }}</span>
                <span class="font-mono font-bold">{{ (solenoidLength * 10).toFixed(0) }} cm</span>
              </div>
              <input
                v-model.number="solenoidLength"
                type="range"
                min="3.0"
                max="7.0"
                step="0.2"
                class="range range-info range-sm lg:range-xs"
              />
              <div class="flex justify-between text-xs pt-1">
                <span class="font-medium">{{ ui.solenoidRadiusLabel }}</span>
                <span class="font-mono font-bold">{{ (solenoidRadius * 10).toFixed(1) }} cm</span>
              </div>
              <input
                v-model.number="solenoidRadius"
                type="range"
                min="0.7"
                max="1.6"
                step="0.1"
                class="range range-info range-sm lg:range-xs"
              />
            </div>

            <div
              v-else-if="mode === 'parallel'"
              class="p-2.5 rounded-lg bg-base-200/60 border border-base-300 space-y-2"
            >
              <div class="flex justify-between text-xs">
                <span class="font-medium">{{ ui.wireSepLabel }}</span>
                <span class="font-mono font-bold">{{ (wireSeparation * 10).toFixed(0) }} cm</span>
              </div>
              <input
                v-model.number="wireSeparation"
                type="range"
                min="1.6"
                max="4.6"
                step="0.2"
                class="range range-info range-sm lg:range-xs"
              />
            </div>

            <!-- Probe Position Sliders -->
            <div class="p-2.5 rounded-lg bg-base-200/60 border border-base-300 space-y-1.5">
              <div class="flex items-center justify-between text-xs font-bold">
                <span class="flex items-center gap-1.5">
                  <Icon name="lucide:crosshair" class="h-3.5 w-3.5 text-emerald-500" />
                  {{ ui.probeControlsTitle }}
                </span>
                <button
                  type="button"
                  class="btn btn-ghost btn-xs h-5 min-h-0 px-1.5 text-[10px]"
                  @click="resetProbe"
                >
                  {{ ui.resetProbe }}
                </button>
              </div>
              <div class="space-y-1">
                <div class="flex justify-between text-[11px] font-mono">
                  <span>x</span>
                  <span>{{ probeCm.x }} cm</span>
                </div>
                <input
                  v-model.number="probePos.x"
                  type="range"
                  min="-4.5"
                  max="4.5"
                  step="0.05"
                  class="range range-success range-sm lg:range-xs"
                />
              </div>
              <div class="space-y-1">
                <div class="flex justify-between text-[11px] font-mono">
                  <span>y ({{ ui.heightLabel }})</span>
                  <span>{{ probeCm.y }} cm</span>
                </div>
                <input
                  v-model.number="probePos.y"
                  type="range"
                  min="-2.5"
                  max="2.5"
                  step="0.05"
                  class="range range-success range-sm lg:range-xs"
                />
              </div>
              <div class="space-y-1">
                <div class="flex justify-between text-[11px] font-mono">
                  <span>z</span>
                  <span>{{ probeCm.z }} cm</span>
                </div>
                <input
                  v-model.number="probePos.z"
                  type="range"
                  min="-4.5"
                  max="4.5"
                  step="0.05"
                  class="range range-success range-sm lg:range-xs"
                />
              </div>
            </div>

            <!-- Visual Layer Toggles -->
            <div class="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
              <label class="label cursor-pointer justify-start gap-2 py-1">
                <input
                  v-model="showFieldLines"
                  type="checkbox"
                  class="toggle toggle-info toggle-xs"
                />
                <span>{{ ui.layerLines }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-1">
                <input
                  v-model="showCompasses"
                  type="checkbox"
                  class="toggle toggle-error toggle-xs"
                />
                <span>{{ ui.layerCompasses }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-1">
                <input
                  v-model="showRightHand"
                  type="checkbox"
                  class="toggle toggle-warning toggle-xs"
                />
                <span>{{ ui.layerRightHand }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-1">
                <input
                  v-model="showParticles"
                  type="checkbox"
                  class="toggle toggle-primary toggle-xs"
                />
                <span>{{ ui.layerParticles }}</span>
              </label>
            </div>

            <!-- Playback Buttons -->
            <div class="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                class="btn btn-sm lg:btn-xs btn-primary gap-1"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                {{ ui.btnRestart }}
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs gap-1"
                :class="isPaused ? 'btn-success' : 'btn-outline border-base-300'"
                @click="togglePause"
              >
                <Icon
                  :name="isPaused ? 'lucide:play' : 'lucide:pause'"
                  class="h-3.5 w-3.5"
                />
                {{ isPaused ? ui.btnResume : ui.btnPause }}
              </button>
            </div>
          </div>
        </div>

        <!-- PANEL 2: ANALYSIS CHARTS -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'chart' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:line-chart" class="h-4 w-4 text-secondary" />
            {{ ui.chartPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <div class="flex items-center gap-2">
              <select
                v-model="chartMode"
                class="select select-bordered select-sm lg:select-xs flex-1 text-xs"
              >
                <option value="spatial">{{ spatialChartOptionLabel }}</option>
                <option value="time">{{ ui.chartOptTime }}</option>
              </select>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs btn-outline btn-secondary gap-1 shrink-0"
                :title="ui.exportChartCsv"
                @click="exportChartCsv"
              >
                <Icon name="lucide:download" class="h-3.5 w-3.5" />
                CSV
              </button>
            </div>
            <div class="relative h-60 sm:h-64 lg:h-52 w-full">
              <canvas ref="chartCanvasRef"></canvas>
            </div>
            <p class="text-[10px] leading-snug text-base-content/65">
              {{ chartCaption }}
            </p>
          </div>
        </div>

        <!-- PANEL 3: LIVE DATA PANEL -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'data' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.dataPanel }}
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <div class="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
              <div class="p-2 rounded-lg bg-base-200/70 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataTime }}</div>
                <div class="font-bold">{{ simTime.toFixed(2) }} s</div>
              </div>
              <div class="p-2 rounded-lg bg-base-200/70 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataBMag }}</div>
                <div class="font-bold text-cyan-600 dark:text-cyan-400">
                  {{ probeMetrics.bMag.toFixed(2) }} µT
                </div>
              </div>
              <div class="p-2 rounded-lg bg-base-200/70 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">B<sub>x</sub></div>
                <div class="font-bold">{{ formatSigned(probeMetrics.bx, 2) }} µT</div>
              </div>
              <div class="p-2 rounded-lg bg-base-200/70 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">B<sub>y</sub></div>
                <div class="font-bold">{{ formatSigned(probeMetrics.by, 2) }} µT</div>
              </div>
              <div class="p-2 rounded-lg bg-base-200/70 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">B<sub>z</sub></div>
                <div class="font-bold">{{ formatSigned(probeMetrics.bz, 2) }} µT</div>
              </div>
              <div class="p-2 rounded-lg bg-base-200/70 border border-base-300">
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataProbePos }}</div>
                <div class="font-bold text-[10px]">
                  ({{ probeCm.x }}, {{ probeCm.y }}, {{ probeCm.z }}) cm
                </div>
              </div>
              <div
                v-if="mode === 'solenoid'"
                class="p-2 rounded-lg bg-base-200/70 border border-base-300"
              >
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataDensity }}</div>
                <div class="font-bold">{{ solenoidTurnDensity.toFixed(1) }} m⁻¹</div>
              </div>
              <div
                v-if="mode === 'solenoid'"
                class="p-2 rounded-lg bg-base-200/70 border border-base-300"
              >
                <div class="text-[10px] text-base-content/60 font-sans">{{ ui.dataIdealCenter }}</div>
                <div class="font-bold text-emerald-600 dark:text-emerald-400">
                  {{ solenoidIdealB.toFixed(1) }} µT
                </div>
              </div>
              <div
                v-if="mode === 'parallel'"
                class="col-span-2 p-2 rounded-lg bg-base-200/70 border border-base-300 flex items-center justify-between"
              >
                <span class="text-[10px] text-base-content/60 font-sans">
                  {{ ui.dataForcePerLength }}
                </span>
                <span
                  class="font-bold"
                  :class="
                    parallelForcePerM > 0
                      ? 'text-rose-500'
                      : parallelForcePerM < 0
                        ? 'text-emerald-500'
                        : ''
                  "
                >
                  {{ Math.abs(parallelForcePerM).toFixed(2) }} µN/m · {{ parallelForceStatus }}
                </span>
              </div>
              <div
                v-if="mode !== 'parallel'"
                class="col-span-2 p-2 rounded-lg bg-base-200/70 border border-base-300 flex items-center justify-between"
              >
                <span class="text-[10px] text-base-content/60 font-sans">{{ ui.dataTheory }}</span>
                <span class="font-bold text-emerald-600 dark:text-emerald-400">
                  {{ theoryComparison.label }}
                </span>
              </div>
            </div>

            <div class="flex items-center justify-between text-[11px] text-base-content/65 px-0.5">
              <span>{{ ui.loggedFrames }}</span>
              <span class="font-mono font-semibold">{{ simLogs.length }}</span>
            </div>

            <button
              type="button"
              class="btn btn-sm lg:btn-xs btn-outline btn-accent w-full gap-1.5"
              @click="exportLogsToCSV"
            >
              <Icon name="lucide:file-spreadsheet" class="h-3.5 w-3.5" />
              {{ ui.exportAllCsv }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import Chart from "chart.js/auto";

type GeometryMode = "wire" | "loop" | "solenoid" | "parallel";
type FlowType = "conventional" | "electron";
type ChartMode = "spatial" | "time";
type MobilePanelTab = "control" | "chart" | "data";

interface CurrentSegment {
  mx: number; // midpoint in meters
  my: number;
  mz: number;
  dlx: number; // dl vector in meters
  dly: number;
  dlz: number;
  weight: number; // turn multiplicity
}

interface SimLogEntry {
  t: number;
  mode: GeometryMode;
  I1: number;
  I2: number;
  probeX_cm: number;
  probeY_cm: number;
  probeZ_cm: number;
  Bx_uT: number;
  By_uT: number;
  Bz_uT: number;
  Bmag_uT: number;
  Btheory_uT: number;
  forcePerLength_uN_m: number;
}

interface CompassItem {
  group: THREE.Group;
  position: THREE.Vector3; // in world units
  currentDir: THREE.Vector3;
  targetDir: THREE.Vector3;
  angVel: THREE.Vector3;
}

// ---------- Constants ----------
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const FIXED_DT = 1 / 60;
const MAX_LOGS = 2400;
const WORLD_TO_METER = 0.1; // 1 scene unit = 10 cm = 0.1 m
const MU0_OVER_4PI_UT = 0.1; // (1e-7 T·m/A) * 1e6 µT/T
const MU0 = 4 * Math.PI * 1e-7;
const SOFTENING_M = 0.012; // 1.2 cm core radius prevents singularity
const SOFTENING_SQ = SOFTENING_M * SOFTENING_M;

// ---------- i18n ----------
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        title: "載流導線與螺線管磁場",
        domainBadge: "電磁學",
        loadingEnv: "正在初始化 3D 磁場實驗室...",
        hudTitle: "磁場探測計",
        hudProbe: "座標",
        hudCurrent: "電流",
        hudTheory: "理論值",
        dragResizeTitle: "拖曳調整側邊欄寬度",
        resetCameraTitle: "重設視角",
        helpTitle: "物理原理與操作說明",
        close: "關閉",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "參數控制",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        geometryLabel: "導體幾何模型",
        modeWire: "長直導線",
        modeLoop: "圓形線圈",
        modeSolenoid: "螺線管",
        modeParallel: "雙平行導線",
        currentLabel: "電流 I",
        current1Label: "左導線電流 I₁",
        current2Label: "右導線電流 I₂",
        btnSameDir: "同向（相吸）",
        btnOppDir: "反向（相斥）",
        btnReverseCurrent: "反轉電流方向",
        convCurrent: "傳統電流 I",
        electronFlow: "電子流 e⁻",
        loopRadiusLabel: "線圈半徑 R",
        turnsLabel: "匝數 N",
        solenoidLengthLabel: "螺線管長度 L",
        solenoidRadiusLabel: "螺線管半徑 R",
        wireSepLabel: "導線間距 d",
        probeControlsTitle: "3D 磁場探測計座標",
        resetProbe: "重設位置",
        heightLabel: "高度",
        layerLines: "磁場線",
        layerCompasses: "小磁針",
        layerRightHand: "右手定則",
        layerParticles: "電流粒子",
        toggleFieldLinesTitle: "顯示 / 隱藏依強度著色的磁場線",
        toggleCompassesTitle: "顯示 / 隱藏 3D 小磁針陣列",
        toggleRightHandTitle: "顯示 / 隱藏安培右手定則 3D 手勢示意",
        toggleParticlesTitle: "顯示 / 隱藏導線中的流動電荷",
        btnRestart: "開始 / 重置",
        btnPause: "暫停",
        btnResume: "繼續",
        dragProbeHint: "拖曳綠色 3D 探測計可即時讀取空間各點的磁場強度與向量",
        draggingProbeHint: "正在移動磁場探測計...",
        legendProbe: "探測計",
        legendConvCurrent: "傳統電流",
        legendElectronFlow: "電子流",
        chartOptTime: "時間紀錄 B(t) 與分量",
        exportChartCsv: "匯出圖表 CSV",
        exportAllCsv: "匯出完整模擬紀錄 (CSV)",
        dataTime: "模擬時間",
        dataBMag: "磁場強度 |B|",
        dataProbePos: "探測位置",
        dataDensity: "單位長度匝數 n",
        dataIdealCenter: "理想中心 B=μ₀nI",
        dataForcePerLength: "單位長度受力 F/L",
        dataTheory: "理論比較",
        loggedFrames: "已紀錄筆數",
        modalTitle: "載流導線與螺線管磁場 — 物理原理",
        forceAttract: "相吸",
        forceRepel: "相斥",
        forceZero: "無受力",
        axisDistWire: "徑向距離 r (cm)",
        axisLoopY: "軸線高度 y (cm)",
        axisSolenoidX: "軸線位置 x (cm)",
        axisParallelX: "水平位置 x (cm)",
        axisTime: "時間 t (s)",
        axisB: "磁場強度 B (µT)",
        axisBSigned: "磁場分量 (µT)",
        dsSpatial: "空間磁場分佈",
        dsTheoryCurve: "理論參考值",
        dsProbeMarker: "探測計位置",
        spatialWireOption: "徑向衰減曲線 B(r) ∝ 1/r",
        spatialLoopOption: "軸線磁場分佈 B(y)",
        spatialSolenoidOption: "螺線管軸線分佈 B(x)",
        spatialParallelOption: "雙導線合成 Bz(x) 分佈",
        captionWire: "理論值 B = μ₀I/(2πr) 隨距離呈反比衰減，圓點代表探測計目前的徑向距離。",
        captionLoop: "顯示通過線圈圓心的垂直軸線磁場 B(y)，中心點 (y=0) 達最大值 μ₀NI/(2R)。",
        captionSolenoid: "虛線為理想無限長螺線管 B=μ₀nI；實線為有限長必歐–沙伐積分，邊緣降至約一半。",
        captionParallel: "顯示兩導線連線 (y=0, z=0) 上的合成 Bz(x)；同向電流在中央存在零磁場點。",
        captionTime: "即時記錄拖曳探測計或反轉電流時的 |B| 與 (Bx, By, Bz) 變化。",
      }
    : {
        title: "Magnetic Field of Currents",
        domainBadge: "EM Lab",
        loadingEnv: "Initializing 3D magnetic lab...",
        hudTitle: "Field Probe",
        hudProbe: "Pos",
        hudCurrent: "Current",
        hudTheory: "Theory",
        dragResizeTitle: "Drag to resize sidebar",
        resetCameraTitle: "Reset camera",
        helpTitle: "Physics Guide & Controls",
        close: "Close",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        geometryLabel: "Conductor Geometry",
        modeWire: "Straight Wire",
        modeLoop: "Circular Loop",
        modeSolenoid: "Solenoid",
        modeParallel: "Parallel Wires",
        currentLabel: "Current I",
        current1Label: "Left Wire I₁",
        current2Label: "Right Wire I₂",
        btnSameDir: "Same (Attract)",
        btnOppDir: "Opp. (Repel)",
        btnReverseCurrent: "Reverse Current",
        convCurrent: "Conventional I",
        electronFlow: "Electron e⁻",
        loopRadiusLabel: "Loop Radius R",
        turnsLabel: "Turns N",
        solenoidLengthLabel: "Length L",
        solenoidRadiusLabel: "Radius R",
        wireSepLabel: "Separation d",
        probeControlsTitle: "3D Field Probe",
        resetProbe: "Reset",
        heightLabel: "height",
        layerLines: "Field Lines",
        layerCompasses: "Compasses",
        layerRightHand: "Right-Hand",
        layerParticles: "Current Flow",
        toggleFieldLinesTitle: "Toggle intensity-colored magnetic field lines",
        toggleCompassesTitle: "Toggle 3D compass needle array",
        toggleRightHandTitle: "Toggle 3D Ampère right-hand rule guide",
        toggleParticlesTitle: "Toggle animated charge carriers inside conductors",
        btnRestart: "Start / Restart",
        btnPause: "Pause",
        btnResume: "Resume",
        dragProbeHint: "Drag the green 3D probe to sample B vector & magnitude anywhere",
        draggingProbeHint: "Moving magnetic field probe...",
        legendProbe: "Probe",
        legendConvCurrent: "Conventional I",
        legendElectronFlow: "Electron e⁻",
        chartOptTime: "Time Trace B(t) & Components",
        exportChartCsv: "Export Chart CSV",
        exportAllCsv: "Export All Simulation Data (CSV)",
        dataTime: "Sim Time",
        dataBMag: "Magnitude |B|",
        dataProbePos: "Probe Pos",
        dataDensity: "Turn Density n",
        dataIdealCenter: "Ideal B=μ₀nI",
        dataForcePerLength: "Force / Length F/L",
        dataTheory: "Theory Check",
        loggedFrames: "Logged Frames",
        modalTitle: "Magnetic Field of Currents — Physics Guide",
        forceAttract: "Attracting",
        forceRepel: "Repelling",
        forceZero: "No Force",
        axisDistWire: "Radial Distance r (cm)",
        axisLoopY: "Axis Height y (cm)",
        axisSolenoidX: "Axis Position x (cm)",
        axisParallelX: "Horizontal x (cm)",
        axisTime: "Time t (s)",
        axisB: "Field Strength B (µT)",
        axisBSigned: "Field Component (µT)",
        dsSpatial: "Spatial Profile",
        dsTheoryCurve: "Ideal Reference",
        dsProbeMarker: "Probe Position",
        spatialWireOption: "Radial Decay B(r) ∝ 1/r",
        spatialLoopOption: "Axial Profile B(y)",
        spatialSolenoidOption: "Solenoid Axis B(x)",
        spatialParallelOption: "Parallel Bz(x) Profile",
        captionWire: "Exact straight-wire law B = μ₀I/(2πr). The dot tracks the probe's radial distance.",
        captionLoop: "Axial field B(y) through the loop center, peaking at μ₀NI/(2R) when y = 0.",
        captionSolenoid: "Dashed line shows ideal μ₀nI; solid curve shows finite Biot–Savart drop-off at the ends.",
        captionParallel: "Combined Bz(x) along y=0, z=0. Same-direction currents create a zero-field null point.",
        captionTime: "Live trace of |B| and (Bx, By, Bz) as you drag the probe or reverse current.",
      },
);

useHead(
  computed(() => ({
    title: `${ui.value.title} | PhySim`,
  })),
);

const modeOptions = computed<Array<{ id: GeometryMode; label: string; icon: string }>>(() => [
  { id: "wire", label: ui.value.modeWire, icon: "lucide:minus" },
  { id: "loop", label: ui.value.modeLoop, icon: "lucide:circle" },
  { id: "solenoid", label: ui.value.modeSolenoid, icon: "lucide:cylinder" },
  { id: "parallel", label: ui.value.modeParallel, icon: "lucide:equal" },
]);

// ---------- Reactive State ----------
const isClient = ref(false);
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

const sidebarWidth = ref(345);
const activeMobileTab = ref<MobilePanelTab>("control");
const showHelpModal = ref(false);

const mode = ref<GeometryMode>("wire");
const currentI = ref(5.0);
const currentI2 = ref(5.0);
const flowType = ref<FlowType>("conventional");
const loopRadius = ref(1.5); // 15 cm
const loopTurns = ref(3);
const solenoidTurns = ref(16);
const solenoidLength = ref(5.0); // 50 cm
const solenoidRadius = ref(1.0); // 10 cm
const wireSeparation = ref(3.0); // 30 cm

const showFieldLines = ref(true);
const showCompasses = ref(true);
const showRightHand = ref(true);
const showParticles = ref(true);

const chartMode = ref<ChartMode>("spatial");
const isPaused = ref(false);
const simTime = ref(0);

const probePos = reactive({ x: 1.5, y: 0.4, z: 0.8 });
const isHoveringProbe = ref(false);
const isDraggingProbe = ref(false);

const simLogs = ref<SimLogEntry[]>([]);
let frameCounter = 0;
let rafId: number | null = null;
let lastPerfTime = 0;
let accumulator = 0;
let particlePhase = 0;

// ---------- Precomputed Biot–Savart Segments ----------
let currentSegments: CurrentSegment[] = [];

function rebuildSegments() {
  const segs: CurrentSegment[] = [];
  if (mode.value === "loop") {
    const N = 96;
    const Rm = loopRadius.value * WORLD_TO_METER;
    for (let i = 0; i < N; i++) {
      const t0 = (i / N) * Math.PI * 2;
      const t1 = ((i + 1) / N) * Math.PI * 2;
      const x0 = Rm * Math.cos(t0);
      const z0 = -Rm * Math.sin(t0);
      const x1 = Rm * Math.cos(t1);
      const z1 = -Rm * Math.sin(t1);
      segs.push({
        mx: 0.5 * (x0 + x1),
        my: 0,
        mz: 0.5 * (z0 + z1),
        dlx: x1 - x0,
        dly: 0,
        dlz: z1 - z0,
        weight: loopTurns.value,
      });
    }
  } else if (mode.value === "solenoid") {
    const turns = Math.round(solenoidTurns.value);
    const totalSegs = Math.max(120, turns * 18);
    const Lm = solenoidLength.value * WORLD_TO_METER;
    const Rm = solenoidRadius.value * WORLD_TO_METER;
    for (let i = 0; i < totalSegs; i++) {
      const u0 = i / totalSegs;
      const u1 = (i + 1) / totalSegs;
      const th0 = u0 * turns * Math.PI * 2;
      const th1 = u1 * turns * Math.PI * 2;
      // Right-hand helix: positive I flows +X overall, creating N pole at +X
      const x0 = -0.5 * Lm + u0 * Lm;
      const y0 = Rm * Math.cos(th0);
      const z0 = Rm * Math.sin(th0);
      const x1 = -0.5 * Lm + u1 * Lm;
      const y1 = Rm * Math.cos(th1);
      const z1 = Rm * Math.sin(th1);
      segs.push({
        mx: 0.5 * (x0 + x1),
        my: 0.5 * (y0 + y1),
        mz: 0.5 * (z0 + z1),
        dlx: x1 - x0,
        dly: y1 - y0,
        dlz: z1 - z0,
        weight: 1,
      });
    }
  }
  currentSegments = segs;
}

// ---------- Exact Magnetic Field Evaluation (returns µT) ----------
function evalMagneticField(wx: number, wy: number, wz: number, out?: THREE.Vector3): THREE.Vector3 {
  const res = out ?? new THREE.Vector3();
  let bx = 0;
  let by = 0;
  let bz = 0;

  const px = wx * WORLD_TO_METER;
  const py = wy * WORLD_TO_METER;
  const pz = wz * WORLD_TO_METER;

  if (mode.value === "wire") {
    const I = currentI.value;
    const r2 = px * px + pz * pz + SOFTENING_SQ;
    // B = (mu0 * I / (2*pi*r^2)) * (y_hat x r_perp) = 2 * MU0_OVER_4PI_UT * I / r2 * (pz, 0, -px)
    const factor = (2 * MU0_OVER_4PI_UT * I) / r2;
    bx = factor * pz;
    by = 0;
    bz = -factor * px;
  } else if (mode.value === "parallel") {
    const halfD = 0.5 * wireSeparation.value * WORLD_TO_METER;
    // Wire 1 at x = -halfD, Wire 2 at x = +halfD
    const dx1 = px + halfD;
    const r1sq = dx1 * dx1 + pz * pz + SOFTENING_SQ;
    const f1 = (2 * MU0_OVER_4PI_UT * currentI.value) / r1sq;
    bx += f1 * pz;
    bz += -f1 * dx1;

    const dx2 = px - halfD;
    const r2sq = dx2 * dx2 + pz * pz + SOFTENING_SQ;
    const f2 = (2 * MU0_OVER_4PI_UT * currentI2.value) / r2sq;
    bx += f2 * pz;
    bz += -f2 * dx2;
  } else {
    const I = currentI.value;
    const pref = MU0_OVER_4PI_UT * I;
    for (let i = 0; i < currentSegments.length; i++) {
      const s = currentSegments[i]!;
      const rx = px - s.mx;
      const ry = py - s.my;
      const rz = pz - s.mz;
      const r2 = rx * rx + ry * ry + rz * rz + SOFTENING_SQ;
      const invR3 = s.weight / (r2 * Math.sqrt(r2));
      // dl x r
      bx += (s.dly * rz - s.dlz * ry) * invR3;
      by += (s.dlz * rx - s.dlx * rz) * invR3;
      bz += (s.dlx * ry - s.dly * rx) * invR3;
    }
    bx *= pref;
    by *= pref;
    bz *= pref;
  }

  return res.set(bx, by, bz);
}

// ---------- Computed Readouts ----------
function formatSigned(val: number, digits = 2): string {
  const fixed = val.toFixed(digits);
  return val > 0 ? `+${fixed}` : fixed;
}

const probeCm = computed(() => ({
  x: (probePos.x * 10).toFixed(1),
  y: (probePos.y * 10).toFixed(1),
  z: (probePos.z * 10).toFixed(1),
}));

const probeMetrics = computed(() => {
  // Explicitly touch reactive geometry params so computed updates live
  void mode.value;
  void currentI.value;
  void currentI2.value;
  void loopRadius.value;
  void loopTurns.value;
  void solenoidTurns.value;
  void solenoidLength.value;
  void solenoidRadius.value;
  void wireSeparation.value;
  rebuildSegments();
  const b = evalMagneticField(probePos.x, probePos.y, probePos.z);
  return { bx: b.x, by: b.y, bz: b.z, bMag: b.length() };
});

const solenoidTurnDensity = computed(
  () => solenoidTurns.value / (solenoidLength.value * WORLD_TO_METER),
);

const solenoidIdealB = computed(
  () => MU0 * solenoidTurnDensity.value * Math.abs(currentI.value) * 1e6,
);

const parallelForcePerM = computed(() => {
  // Positive = attracting (I1*I2 > 0), negative = repelling (I1*I2 < 0)
  const dm = wireSeparation.value * WORLD_TO_METER;
  if (dm <= 0) return 0;
  return ((MU0 * currentI.value * currentI2.value) / (2 * Math.PI * dm)) * 1e6;
});

const parallelForceStatus = computed(() => {
  if (Math.abs(parallelForcePerM.value) < 1e-4) return ui.value.forceZero;
  return parallelForcePerM.value > 0 ? ui.value.forceAttract : ui.value.forceRepel;
});

const currentDisplayLabel = computed(() => {
  if (mode.value === "parallel") {
    return `I₁=${formatSigned(currentI.value, 1)}A, I₂=${formatSigned(currentI2.value, 1)}A`;
  }
  return `${formatSigned(currentI.value, 1)} A`;
});

const theoryComparison = computed(() => {
  if (mode.value === "wire") {
    const rm = Math.max(SOFTENING_M, Math.hypot(probePos.x, probePos.z) * WORLD_TO_METER);
    const val = ((MU0 * Math.abs(currentI.value)) / (2 * Math.PI * rm)) * 1e6;
    return { value: val, label: `${val.toFixed(2)} µT` };
  }
  if (mode.value === "loop") {
    const Rm = loopRadius.value * WORLD_TO_METER;
    const ym = probePos.y * WORLD_TO_METER;
    const val =
      ((MU0 * loopTurns.value * Math.abs(currentI.value) * Rm * Rm) /
        (2 * Math.pow(Rm * Rm + ym * ym, 1.5))) *
      1e6;
    return { value: val, label: `${val.toFixed(2)} µT (axis)` };
  }
  if (mode.value === "solenoid") {
    const val = solenoidIdealB.value;
    return { value: val, label: `${val.toFixed(1)} µT (μ₀nI)` };
  }
  return { value: 0, label: "—" };
});

const spatialChartOptionLabel = computed(() => {
  if (mode.value === "wire") return ui.value.spatialWireOption;
  if (mode.value === "loop") return ui.value.spatialLoopOption;
  if (mode.value === "solenoid") return ui.value.spatialSolenoidOption;
  return ui.value.spatialParallelOption;
});

const chartCaption = computed(() => {
  if (chartMode.value === "time") return ui.value.captionTime;
  if (mode.value === "wire") return ui.value.captionWire;
  if (mode.value === "loop") return ui.value.captionLoop;
  if (mode.value === "solenoid") return ui.value.captionSolenoid;
  return ui.value.captionParallel;
});

// ---------- Three.js State ----------
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;

let conductorGroup: THREE.Group | null = null;
let fieldLinesGroup: THREE.Group | null = null;
let compassGroup: THREE.Group | null = null;
let rightHandGroup: THREE.Group | null = null;
let particleGroup: THREE.Group | null = null;
let forceArrowsGroup: THREE.Group | null = null;
let poleSpritesGroup: THREE.Group | null = null;
let probeGroup: THREE.Group | null = null;
let probeHandleMesh: THREE.Mesh | null = null;
let probeArrowGroup: THREE.Group | null = null;

let compassItems: CompassItem[] = [];
let particleMeshes: THREE.Mesh[] = [];
let particleCurves: THREE.Curve<THREE.Vector3>[] = [];

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const tempVec = new THREE.Vector3();
const tempVec2 = new THREE.Vector3();
const UP_VEC = new THREE.Vector3(0, 1, 0);

// Color ramp for field intensity (normalized 0..1)
function sampleFieldColor(t: number): THREE.Color {
  const clamped = Math.max(0, Math.min(1, t));
  const c = new THREE.Color();
  if (clamped < 0.35) {
    c.lerpColors(new THREE.Color(0x0ea5e9), new THREE.Color(0x6366f1), clamped / 0.35);
  } else if (clamped < 0.72) {
    c.lerpColors(new THREE.Color(0x6366f1), new THREE.Color(0xd946ef), (clamped - 0.35) / 0.37);
  } else {
    c.lerpColors(new THREE.Color(0xd946ef), new THREE.Color(0xf59e0b), (clamped - 0.72) / 0.28);
  }
  return c;
}

function disposeGroupChildren(group: THREE.Group | null) {
  if (!group) return;
  while (group.children.length > 0) {
    const child = group.children[0]!;
    group.remove(child);
    child.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line || obj instanceof THREE.Sprite) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m) continue;
          if (m instanceof THREE.SpriteMaterial && m.map) {
            m.map.dispose();
          }
          m.dispose();
        }
      }
    });
  }
}

function createTextSprite(text: string, color: string, bg: string, scale = 0.65): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 160, 160);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(80, 80, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = "bold 76px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 80, 84);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale, scale, 1);
  return sprite;
}

function createThickArrow(colorHex: number, shaftRadius = 0.045, headRadius = 0.11, headLen = 0.28) {
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.2,
  });
  const shaftGeo = new THREE.CylinderGeometry(shaftRadius, shaftRadius, 1, 14);
  shaftGeo.translate(0, 0.5, 0);
  const shaft = new THREE.Mesh(shaftGeo, mat);
  shaft.name = "shaft";
  const headGeo = new THREE.ConeGeometry(headRadius, headLen, 16);
  headGeo.translate(0, headLen * 0.5, 0);
  const head = new THREE.Mesh(headGeo, mat);
  head.name = "head";
  grp.add(shaft, head);
  grp.userData.headLen = headLen;
  return grp;
}

function updateThickArrow(grp: THREE.Group, dir: THREE.Vector3, length: number) {
  const mag = dir.length();
  if (mag < 1e-6 || length < 0.08) {
    grp.visible = false;
    return;
  }
  grp.visible = true;
  const headLen = (grp.userData.headLen as number) || 0.26;
  const actualHead = Math.min(headLen, length * 0.55);
  const shaftLen = Math.max(0.02, length - actualHead);
  const shaft = grp.getObjectByName("shaft") as THREE.Mesh;
  const head = grp.getObjectByName("head") as THREE.Mesh;
  shaft.scale.set(1, shaftLen, 1);
  head.position.set(0, shaftLen, 0);
  head.scale.set(1, actualHead / headLen, 1);
  tempVec.copy(dir).divideScalar(mag);
  grp.quaternion.setFromUnitVectors(UP_VEC, tempVec);
}

// ---------- Build Conductor Geometry & Charge Carrier Curves ----------
function buildConductorMeshes() {
  disposeGroupChildren(conductorGroup);
  disposeGroupChildren(poleSpritesGroup);
  disposeGroupChildren(forceArrowsGroup);
  disposeGroupChildren(particleGroup);
  particleMeshes = [];
  particleCurves = [];

  if (!conductorGroup || !particleGroup || !poleSpritesGroup || !forceArrowsGroup) return;

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97745,
    metalness: 0.78,
    roughness: 0.28,
    emissive: 0x3b1708,
    emissiveIntensity: 0.25,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc8a24a,
    metalness: 0.8,
    roughness: 0.3,
  });
  const basePlateMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.3,
    roughness: 0.6,
    transparent: true,
    opacity: 0.65,
  });

  if (mode.value === "wire") {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 8.2, 24), copperMat);
    wire.castShadow = true;
    conductorGroup.add(wire);

    // Subtle translucent acrylic reference plane at y = 0
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 0.04, 48), basePlateMat);
    plate.position.y = -0.02;
    plate.receiveShadow = true;
    conductorGroup.add(plate);

    // End caps
    for (const yPos of [-4.1, 4.1]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.2, 20), brassMat);
      cap.position.y = yPos;
      conductorGroup.add(cap);
    }

    particleCurves.push(
      new THREE.LineCurve3(new THREE.Vector3(0, -4.0, 0), new THREE.Vector3(0, 4.0, 0)),
    );
  } else if (mode.value === "loop") {
    const R = loopRadius.value;
    const tubeR = 0.095;
    const torus = new THREE.Mesh(new THREE.TorusGeometry(R, tubeR, 20, 80), copperMat);
    torus.rotation.x = Math.PI / 2;
    torus.castShadow = true;
    conductorGroup.add(torus);

    // Decorative stacked rings when N > 1
    const visualRings = Math.min(loopTurns.value, 5);
    if (visualRings > 1) {
      const spacing = 0.055;
      for (let i = 0; i < visualRings; i++) {
        if (i === Math.floor(visualRings / 2)) continue;
        const rOff = (i - (visualRings - 1) / 2) * spacing;
        const extra = new THREE.Mesh(new THREE.TorusGeometry(R + rOff * 0.65, 0.045, 12, 72), copperMat);
        extra.rotation.x = Math.PI / 2;
        extra.position.y = rOff;
        conductorGroup.add(extra);
      }
    }

    // Feed posts going down softly
    const postMat = brassMat.clone();
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.45), postMat);
    stand.position.set(R, -2.55, 0);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 12), postMat);
    stem.position.set(R, -1.25, 0);
    conductorGroup.add(stand, stem);

    const pts: THREE.Vector3[] = [];
    const N = 64;
    for (let i = 0; i <= N; i++) {
      const th = (i / N) * Math.PI * 2;
      pts.push(new THREE.Vector3(R * Math.cos(th), 0, -R * Math.sin(th)));
    }
    particleCurves.push(new THREE.CatmullRomCurve3(pts, true));

    // Pole badges N/S along Y
    if (Math.abs(currentI.value) > 0.1) {
      const dir = currentI.value >= 0 ? 1 : -1;
      const nSpr = createTextSprite("N", "#fecaca", "rgba(225,29,72,0.88)", 0.62);
      nSpr.position.set(0, dir * 1.45, 0);
      const sSpr = createTextSprite("S", "#bae6fd", "rgba(2,132,199,0.88)", 0.62);
      sSpr.position.set(0, -dir * 1.45, 0);
      poleSpritesGroup.add(nSpr, sSpr);
    }
  } else if (mode.value === "solenoid") {
    const L = solenoidLength.value;
    const R = solenoidRadius.value;
    const turns = Math.round(solenoidTurns.value);
    const helixPts: THREE.Vector3[] = [];
    const samples = turns * 20;
    for (let i = 0; i <= samples; i++) {
      const u = i / samples;
      const th = u * turns * Math.PI * 2;
      helixPts.push(new THREE.Vector3(-0.5 * L + u * L, R * Math.cos(th), R * Math.sin(th)));
    }
    const curve = new THREE.CatmullRomCurve3(helixPts, false);
    const tubeGeo = new THREE.TubeGeometry(curve, Math.min(480, turns * 18), 0.055, 10, false);
    const mesh = new THREE.Mesh(tubeGeo, copperMat);
    mesh.castShadow = true;
    conductorGroup.add(mesh);

    // Translucent glass bobbin cylinder
    const bobbinGeo = new THREE.CylinderGeometry(R * 0.92, R * 0.92, L, 36, 1, true);
    bobbinGeo.rotateZ(Math.PI / 2);
    const bobbinMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.1,
      roughness: 0.2,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    conductorGroup.add(new THREE.Mesh(bobbinGeo, bobbinMat));

    // End rings
    for (const side of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 0.98, 0.04, 12, 48), brassMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = side * (L * 0.5 + 0.04);
      conductorGroup.add(ring);
    }

    // Center axis dashed line
    const axisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-L * 0.9, 0, 0),
      new THREE.Vector3(L * 0.9, 0, 0),
    ]);
    const axisLine = new THREE.Line(
      axisGeo,
      new THREE.LineDashedMaterial({ color: 0x64748b, dashSize: 0.2, gapSize: 0.15 }),
    );
    axisLine.computeLineDistances();
    conductorGroup.add(axisLine);

    particleCurves.push(curve);

    if (Math.abs(currentI.value) > 0.1) {
      const dir = currentI.value >= 0 ? 1 : -1;
      const nSpr = createTextSprite("N", "#fecaca", "rgba(225,29,72,0.88)", 0.72);
      nSpr.position.set(dir * (L * 0.5 + 0.75), 0, 0);
      const sSpr = createTextSprite("S", "#bae6fd", "rgba(2,132,199,0.88)", 0.72);
      sSpr.position.set(-dir * (L * 0.5 + 0.75), 0, 0);
      poleSpritesGroup.add(nSpr, sSpr);
    }
  } else if (mode.value === "parallel") {
    const halfD = wireSeparation.value * 0.5;
    for (const xPos of [-halfD, halfD]) {
      const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 7.6, 20), copperMat);
      wire.position.x = xPos;
      wire.castShadow = true;
      conductorGroup.add(wire);

      for (const yPos of [-3.8, 3.8]) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 18), brassMat);
        cap.position.set(xPos, yPos, 0);
        conductorGroup.add(cap);
      }

      particleCurves.push(
        new THREE.LineCurve3(new THREE.Vector3(xPos, -3.7, 0), new THREE.Vector3(xPos, 3.7, 0)),
      );
    }

    // Translucent reference plane
    const plate = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.04, 6.2), basePlateMat);
    plate.position.y = -0.02;
    plate.receiveShadow = true;
    conductorGroup.add(plate);

    // Force arrows (attractive = inward toward x=0, repulsive = outward)
    const fVal = parallelForcePerM.value;
    if (Math.abs(fVal) > 0.05) {
      const isAttract = fVal > 0;
      const color = isAttract ? 0x10b981 : 0xf43f5e;
      const len = Math.min(1.6, 0.45 + Math.abs(fVal) * 0.035);
      for (const yPos of [-1.2, 1.2]) {
        const leftArrow = createThickArrow(color, 0.048, 0.12, 0.28);
        leftArrow.position.set(-halfD, yPos, 0);
        updateThickArrow(leftArrow, new THREE.Vector3(isAttract ? 1 : -1, 0, 0), len);
        forceArrowsGroup.add(leftArrow);

        const rightArrow = createThickArrow(color, 0.048, 0.12, 0.28);
        rightArrow.position.set(halfD, yPos, 0);
        updateThickArrow(rightArrow, new THREE.Vector3(isAttract ? -1 : 1, 0, 0), len);
        forceArrowsGroup.add(rightArrow);
      }
    }
  }

  // Create animated charge carrier spheres
  const particleColor = flowType.value === "conventional" ? 0xfbbf24 : 0x22d3ee;
  const pMat = new THREE.MeshBasicMaterial({ color: particleColor });
  const pGeo = new THREE.SphereGeometry(mode.value === "solenoid" ? 0.085 : 0.12, 10, 10);
  const countPerCurve = mode.value === "solenoid" ? Math.min(48, Math.round(solenoidTurns.value) * 2) : mode.value === "loop" ? 16 : 12;

  for (let cIdx = 0; cIdx < particleCurves.length; cIdx++) {
    for (let i = 0; i < countPerCurve; i++) {
      const m = new THREE.Mesh(pGeo, pMat);
      m.userData.curveIdx = cIdx;
      m.userData.offset = i / countPerCurve;
      particleGroup.add(m);
      particleMeshes.push(m);
    }
  }
  particleGroup.visible = showParticles.value;
  updateCurrentParticles(0);
}

// ---------- Build Intensity-Colored 3D Field Lines ----------
function traceRK4FieldLine(
  start: THREE.Vector3,
  direction: 1 | -1,
  stepSize: number,
  maxSteps: number,
  stopNearStart = true,
): { points: THREE.Vector3[]; mags: number[] } {
  const pts: THREE.Vector3[] = [start.clone()];
  const mags: number[] = [evalMagneticField(start.x, start.y, start.z).length()];
  const p = start.clone();
  const k1 = new THREE.Vector3();
  const k2 = new THREE.Vector3();
  const k3 = new THREE.Vector3();
  const k4 = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  const unitB = (pos: THREE.Vector3, out: THREE.Vector3): number => {
    evalMagneticField(pos.x, pos.y, pos.z, out);
    const m = out.length();
    if (m < 1e-5) {
      out.set(0, 0, 0);
      return 0;
    }
    out.divideScalar(m / direction);
    return m;
  };

  for (let i = 0; i < maxSteps; i++) {
    const m1 = unitB(p, k1);
    if (m1 < 1e-4) break;
    tmp.copy(p).addScaledVector(k1, 0.5 * stepSize);
    unitB(tmp, k2);
    tmp.copy(p).addScaledVector(k2, 0.5 * stepSize);
    unitB(tmp, k3);
    tmp.copy(p).addScaledVector(k3, stepSize);
    unitB(tmp, k4);

    p.x += (stepSize / 6) * (k1.x + 2 * k2.x + 2 * k3.x + k4.x);
    p.y += (stepSize / 6) * (k1.y + 2 * k2.y + 2 * k3.y + k4.y);
    p.z += (stepSize / 6) * (k1.z + 2 * k2.z + 2 * k3.z + k4.z);

    if (p.length() > 8.5) break;
    pts.push(p.clone());
    mags.push(evalMagneticField(p.x, p.y, p.z).length());

    if (stopNearStart && i > 18 && p.distanceTo(start) < stepSize * 1.15) {
      pts.push(start.clone());
      mags.push(mags[0]!);
      break;
    }
  }
  return { points: pts, mags };
}

function addColoredFieldLine(
  points: THREE.Vector3[],
  mags: number[],
  refMax: number,
  arrowIndices: number[],
  arrowDirSign: 1 | -1 = 1,
) {
  if (!fieldLinesGroup || points.length < 3) return;
  const positions: number[] = [];
  const colors: number[] = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i]!;
    positions.push(p.x, p.y, p.z);
    const norm = Math.pow(Math.min(1, mags[i]! / Math.max(1e-3, refMax)), 0.55);
    const col = sampleFieldColor(norm);
    colors.push(col.r, col.g, col.b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const mat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
  });
  fieldLinesGroup.add(new THREE.Line(geo, mat));

  for (const idx of arrowIndices) {
    if (idx < 1 || idx >= points.length - 1) continue;
    const p = points[idx]!;
    const tang = new THREE.Vector3().subVectors(points[idx + 1]!, points[idx - 1]!);
    if (arrowDirSign < 0) tang.negate();
    if (tang.lengthSq() < 1e-8) continue;
    tang.normalize();
    const norm = Math.pow(Math.min(1, mags[idx]! / Math.max(1e-3, refMax)), 0.55);
    const col = sampleFieldColor(norm);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.085, 0.24, 10),
      new THREE.MeshBasicMaterial({ color: col }),
    );
    cone.position.copy(p);
    cone.quaternion.setFromUnitVectors(UP_VEC, tang);
    fieldLinesGroup.add(cone);
  }
}

function buildFieldLines() {
  disposeGroupChildren(fieldLinesGroup);
  if (!fieldLinesGroup) return;
  fieldLinesGroup.visible = showFieldLines.value;
  if (!showFieldLines.value) return;

  if (mode.value === "wire") {
    if (Math.abs(currentI.value) < 0.05) return;
    const radii = [0.75, 1.4, 2.2, 3.1];
    const heights = [-1.4, 0, 1.4];
    const refMax = Math.max(1, (2 * MU0_OVER_4PI_UT * Math.abs(currentI.value)) / (0.75 * WORLD_TO_METER));
    const sign = currentI.value >= 0 ? 1 : -1;

    for (const y of heights) {
      for (const r of radii) {
        const pts: THREE.Vector3[] = [];
        const mags: number[] = [];
        const segs = 64;
        const bVal = (2 * MU0_OVER_4PI_UT * Math.abs(currentI.value)) / (r * WORLD_TO_METER);
        for (let i = 0; i <= segs; i++) {
          const th = (i / segs) * Math.PI * 2 * sign;
          pts.push(new THREE.Vector3(r * Math.cos(th), y, -r * Math.sin(th)));
          mags.push(bVal);
        }
        addColoredFieldLine(pts, mags, refMax, [8, 24, 40, 56]);
      }
    }
  } else if (mode.value === "loop") {
    if (Math.abs(currentI.value) < 0.05) return;
    const R = loopRadius.value;
    const centerB = Math.max(1, evalMagneticField(0, 0, 0).length());
    const startRadii = [0, 0.35 * R, 0.65 * R];
    const angles = [0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, (4 * Math.PI) / 3, (5 * Math.PI) / 3];

    // Central axis line
    const axisPts: THREE.Vector3[] = [];
    const axisMags: number[] = [];
    const sign = currentI.value >= 0 ? 1 : -1;
    for (let i = 0; i <= 40; i++) {
      const y = -3.8 + (i / 40) * 7.6;
      axisPts.push(new THREE.Vector3(0, y, 0));
      axisMags.push(evalMagneticField(0, y, 0).length());
    }
    addColoredFieldLine(axisPts, axisMags, centerB, [10, 20, 30], sign);

    for (const sr of startRadii) {
      if (sr === 0) continue;
      for (const a of angles) {
        const start = new THREE.Vector3(sr * Math.cos(a), 0, sr * Math.sin(a));
        const fwd = traceRK4FieldLine(start, 1, 0.14, 150, true);
        if (fwd.points.length > 20 && fwd.points[fwd.points.length - 1]!.distanceTo(start) < 0.35) {
          addColoredFieldLine(fwd.points, fwd.mags, centerB, [
            Math.floor(fwd.points.length * 0.25),
            Math.floor(fwd.points.length * 0.65),
          ]);
        } else {
          const bwd = traceRK4FieldLine(start, -1, 0.14, 90, false);
          bwd.points.reverse();
          bwd.mags.reverse();
          const mergedPts = bwd.points.concat(fwd.points.slice(1));
          const mergedMags = bwd.mags.concat(fwd.mags.slice(1));
          addColoredFieldLine(mergedPts, mergedMags, centerB, [
            Math.floor(mergedPts.length * 0.35),
            Math.floor(mergedPts.length * 0.7),
          ]);
        }
      }
    }
  } else if (mode.value === "solenoid") {
    if (Math.abs(currentI.value) < 0.05) return;
    const R = solenoidRadius.value;
    const centerB = Math.max(1, evalMagneticField(0, 0, 0).length());
    const sign = currentI.value >= 0 ? 1 : -1;

    // Straight central axis line
    const axisPts: THREE.Vector3[] = [];
    const axisMags: number[] = [];
    for (let i = 0; i <= 48; i++) {
      const x = -5.2 + (i / 48) * 10.4;
      axisPts.push(new THREE.Vector3(x, 0, 0));
      axisMags.push(evalMagneticField(x, 0, 0).length());
    }
    addColoredFieldLine(axisPts, axisMags, centerB, [12, 24, 36], sign);

    // 4 azimuth planes × 2 radial offsets
    const azimuths = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
    const offsets = [0.35 * R, 0.68 * R];
    for (const az of azimuths) {
      for (const ro of offsets) {
        const start = new THREE.Vector3(0, ro * Math.cos(az), ro * Math.sin(az));
        const fwd = traceRK4FieldLine(start, 1, 0.16, 170, true);
        if (fwd.points.length > 25 && fwd.points[fwd.points.length - 1]!.distanceTo(start) < 0.5) {
          addColoredFieldLine(fwd.points, fwd.mags, centerB, [
            Math.floor(fwd.points.length * 0.16),
            Math.floor(fwd.points.length * 0.5),
            Math.floor(fwd.points.length * 0.84),
          ]);
        } else {
          const bwd = traceRK4FieldLine(start, -1, 0.16, 95, false);
          bwd.points.reverse();
          bwd.mags.reverse();
          const mergedPts = bwd.points.concat(fwd.points.slice(1));
          const mergedMags = bwd.mags.concat(fwd.mags.slice(1));
          addColoredFieldLine(mergedPts, mergedMags, centerB, [
            Math.floor(mergedPts.length * 0.3),
            Math.floor(mergedPts.length * 0.5),
            Math.floor(mergedPts.length * 0.7),
          ]);
        }
      }
    }
  } else if (mode.value === "parallel") {
    if (Math.abs(currentI.value) < 0.05 && Math.abs(currentI2.value) < 0.05) return;
    const halfD = wireSeparation.value * 0.5;
    const refMax = Math.max(
      1,
      (2 * MU0_OVER_4PI_UT * Math.max(Math.abs(currentI.value), Math.abs(currentI2.value))) / 0.08,
    );
    const seedRadii = [0.6, 1.15, 1.85, 2.75];
    const seeds: THREE.Vector3[] = [];
    for (const r of seedRadii) {
      seeds.push(new THREE.Vector3(-halfD, 0, r));
      seeds.push(new THREE.Vector3(-halfD, 0, -r));
      seeds.push(new THREE.Vector3(halfD, 0, r));
      seeds.push(new THREE.Vector3(halfD, 0, -r));
    }
    // Outer loop seeds
    seeds.push(new THREE.Vector3(0, 0, 2.3));
    seeds.push(new THREE.Vector3(0, 0, 3.4));

    const yLevels = [0];
    for (const y of yLevels) {
      for (const s of seeds) {
        const start = new THREE.Vector3(s.x, y, s.z);
        const tr = traceRK4FieldLine(start, 1, 0.11, 180, true);
        if (tr.points.length < 10) continue;
        addColoredFieldLine(tr.points, tr.mags, refMax, [
          Math.floor(tr.points.length * 0.25),
          Math.floor(tr.points.length * 0.72),
        ]);
      }
    }
  }
}

// ---------- Build 3D Compass Needle Array ----------
function createCompassNeedleMesh(): THREE.Group {
  const grp = new THREE.Group();
  const northGeo = new THREE.ConeGeometry(0.068, 0.24, 6);
  northGeo.translate(0, 0.12, 0);
  const northMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0x7f1d1d,
    emissiveIntensity: 0.35,
    roughness: 0.35,
    metalness: 0.2,
  });
  const southGeo = new THREE.ConeGeometry(0.068, 0.24, 6);
  southGeo.rotateX(Math.PI);
  southGeo.translate(0, -0.12, 0);
  const southMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.45,
    metalness: 0.3,
  });
  const pivot = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 8, 8),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.25 }),
  );
  grp.add(new THREE.Mesh(northGeo, northMat), new THREE.Mesh(southGeo, southMat), pivot);
  return grp;
}

function buildCompassGrid() {
  disposeGroupChildren(compassGroup);
  compassItems = [];
  if (!compassGroup) return;
  compassGroup.visible = showCompasses.value;

  const positions: THREE.Vector3[] = [];
  if (mode.value === "solenoid") {
    for (let x = -3.6; x <= 3.61; x += 1.2) {
      for (let z = -2.4; z <= 2.41; z += 1.2) {
        if (Math.abs(x) < solenoidLength.value * 0.52 && Math.abs(z) < solenoidRadius.value + 0.35) {
          continue;
        }
        positions.push(new THREE.Vector3(x, 0, z));
      }
    }
    // Interior needles along axis
    for (let x = -solenoidLength.value * 0.36; x <= solenoidLength.value * 0.361; x += 1.0) {
      positions.push(new THREE.Vector3(x, 0, 0));
    }
  } else if (mode.value === "loop") {
    for (let x = -3.0; x <= 3.01; x += 1.2) {
      for (let z = -3.0; z <= 3.01; z += 1.2) {
        const r = Math.hypot(x, z);
        if (Math.abs(r - loopRadius.value) < 0.35) continue;
        positions.push(new THREE.Vector3(x, 0, z));
      }
    }
    // Vertical axis needles
    for (const y of [-1.4, -0.7, 0.7, 1.4]) {
      positions.push(new THREE.Vector3(0, y, 0));
    }
  } else {
    const halfD = wireSeparation.value * 0.5;
    for (let x = -3.6; x <= 3.61; x += 1.2) {
      for (let z = -3.6; z <= 3.61; z += 1.2) {
        if (mode.value === "wire" && Math.hypot(x, z) < 0.45) continue;
        if (
          mode.value === "parallel" &&
          (Math.hypot(x + halfD, z) < 0.45 || Math.hypot(x - halfD, z) < 0.45)
        ) {
          continue;
        }
        positions.push(new THREE.Vector3(x, 0.05, z));
      }
    }
  }

  for (const pos of positions) {
    const mesh = createCompassNeedleMesh();
    mesh.position.copy(pos);
    const b = evalMagneticField(pos.x, pos.y, pos.z);
    const dir = b.lengthSq() > 1e-8 ? b.clone().normalize() : new THREE.Vector3(0, 1, 0);
    mesh.quaternion.setFromUnitVectors(UP_VEC, dir);
    compassGroup.add(mesh);
    compassItems.push({
      group: mesh,
      position: pos,
      currentDir: dir.clone(),
      targetDir: dir.clone(),
      angVel: new THREE.Vector3(),
    });
  }
}

function updateCompassTargets() {
  for (const item of compassItems) {
    const b = evalMagneticField(item.position.x, item.position.y, item.position.z, tempVec);
    if (b.lengthSq() > 1e-8) {
      item.targetDir.copy(b).normalize();
    }
  }
}

function stepCompassDynamics(dt: number) {
  if (!showCompasses.value) return;
  // Smooth damped torque alignment toward target B direction
  const blend = 1 - Math.exp(-9.5 * dt);
  for (const item of compassItems) {
    const dot = item.currentDir.dot(item.targetDir);
    if (dot < -0.999) {
      // Avoid zero-axis lock when reversing 180°
      item.currentDir.x += 0.05;
      item.currentDir.normalize();
    }
    item.currentDir.lerp(item.targetDir, blend).normalize();
    item.group.quaternion.setFromUnitVectors(UP_VEC, item.currentDir);
  }
}

// ---------- Stylized 3D Right-Hand Rule Indicator ----------
function createStylizedRightHand(): THREE.Group {
  const hand = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0x92400e,
    emissiveIntensity: 0.28,
    transparent: true,
    opacity: 0.52,
    roughness: 0.45,
    metalness: 0.1,
  });
  const thumbRingMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

  // Palm block around local Z+ offset (wraps around origin wire along Y axis!)
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.16), skinMat);
  palm.position.set(0.36, 0.0, 0.34);
  hand.add(palm);

  // Thumb pointing UP along +Y axis
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.48, 6, 12), skinMat);
  thumb.position.set(0.42, 0.62, 0.28);
  hand.add(thumb);

  // Glowing ring near thumb tip
  const thumbArrow = createThickArrow(0xfef08a, 0.04, 0.1, 0.24);
  thumbArrow.position.set(0.42, 0.94, 0.28);
  updateThickArrow(thumbArrow, new THREE.Vector3(0, 1, 0), 0.55);
  hand.add(thumbArrow);

  // 4 curled fingers wrapping CCW around Y axis (right-hand rule with thumb along +Y)
  for (let i = 0; i < 4; i++) {
    const y = -0.22 + i * 0.16;
    const fingerPivot = new THREE.Group();
    fingerPivot.position.y = y;
    // Start fingers at the palm (front-right) and curl CCW around the wire toward -Z and -X
    fingerPivot.rotation.y = -Math.PI * 0.18;

    const fingerArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.068, 8, 22, Math.PI * 1.28),
      skinMat,
    );
    // -PI/2 maps (cos u, sin u, 0) -> (cos u, 0, -sin u), which curls CCW when viewed from +Y
    fingerArc.rotation.x = -Math.PI / 2;
    fingerPivot.add(fingerArc);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), thumbRingMat);
    const endAngle = Math.PI * 1.28;
    tip.position.set(0.38 * Math.cos(endAngle), 0, -0.38 * Math.sin(endAngle));
    fingerPivot.add(tip);

    hand.add(fingerPivot);
  }

  return hand;
}

function rebuildRightHandGuide() {
  disposeGroupChildren(rightHandGroup);
  if (!rightHandGroup) return;
  rightHandGroup.visible = showRightHand.value;
  if (!showRightHand.value || Math.abs(currentI.value) < 0.05) return;

  if (mode.value === "wire") {
    const h = createStylizedRightHand();
    h.position.set(0, 2.0, 0);
    if (currentI.value < 0) {
      h.rotation.z = Math.PI; // Flip thumb downward while keeping right-hand chirality!
    }
    rightHandGroup.add(h);
  } else if (mode.value === "loop") {
    const h = createStylizedRightHand();
    h.scale.setScalar(1.15);
    h.position.set(0, 0.2, 0);
    if (currentI.value < 0) {
      h.rotation.z = Math.PI;
    }
    rightHandGroup.add(h);
  } else if (mode.value === "solenoid") {
    const h = createStylizedRightHand();
    h.scale.setScalar(1.25);
    // Align local +Y (thumb) with +X (N pole) or -X when reversed
    h.rotation.z = currentI.value >= 0 ? -Math.PI / 2 : Math.PI / 2;
    h.position.set(currentI.value >= 0 ? 1.8 : -1.8, 0, 0);
    rightHandGroup.add(h);
  } else if (mode.value === "parallel") {
    const halfD = wireSeparation.value * 0.5;
    if (Math.abs(currentI.value) > 0.05) {
      const h1 = createStylizedRightHand();
      h1.scale.setScalar(0.85);
      h1.position.set(-halfD, 2.2, 0);
      if (currentI.value < 0) h1.rotation.z = Math.PI;
      rightHandGroup.add(h1);
    }
    if (Math.abs(currentI2.value) > 0.05) {
      const h2 = createStylizedRightHand();
      h2.scale.setScalar(0.85);
      h2.position.set(halfD, 2.2, 0);
      if (currentI2.value < 0) h2.rotation.z = Math.PI;
      rightHandGroup.add(h2);
    }
  }
}

// ---------- Build Draggable 3D Hall Probe ----------
function buildProbe() {
  if (!scene) return;
  probeGroup = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x047857,
    emissiveIntensity: 0.5,
    roughness: 0.25,
    metalness: 0.3,
  });
  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 20), bodyMat);
  handle.castShadow = true;
  probeHandleMesh = handle;
  probeGroup.add(handle);

  // Subtle horizontal halo ring for click visibility
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.38, 32),
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
    }),
  );
  halo.rotation.x = -Math.PI / 2;
  probeGroup.add(halo);

  // Vertical projection guide stick to ground plane
  const dropLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, -1, 0),
  ]);
  const dropLine = new THREE.Line(
    dropLineGeo,
    new THREE.LineDashedMaterial({ color: 0x34d399, transparent: true, opacity: 0.5, dashSize: 0.12, gapSize: 0.1 }),
  );
  dropLine.name = "dropLine";
  probeGroup.add(dropLine);

  // Local B-field arrow on probe
  probeArrowGroup = createThickArrow(0x22d3ee, 0.055, 0.135, 0.32);
  probeGroup.add(probeArrowGroup);

  scene.add(probeGroup);
  updateProbeVisuals();
}

function updateProbeVisuals() {
  if (!probeGroup || !probeArrowGroup) return;
  probeGroup.position.set(probePos.x, probePos.y, probePos.z);

  const dropLine = probeGroup.getObjectByName("dropLine") as THREE.Line | undefined;
  if (dropLine) {
    const pos = dropLine.geometry.getAttribute("position") as THREE.BufferAttribute;
    pos.setXYZ(1, 0, -probePos.y, 0);
    pos.needsUpdate = true;
    dropLine.computeLineDistances();
  }

  const b = evalMagneticField(probePos.x, probePos.y, probePos.z, tempVec2);
  const mag = b.length();
  // Logarithmic visual scaling so both weak and strong fields stay legible
  const arrowLen = mag < 0.05 ? 0 : Math.min(2.1, 0.38 + Math.log10(1 + mag) * 0.62);
  updateThickArrow(probeArrowGroup, b, arrowLen);
}

// ---------- Animate Flowing Charge Particles ----------
function updateCurrentParticles(dt: number) {
  if (!particleGroup || !showParticles.value || particleMeshes.length === 0) return;
  const dirSign = flowType.value === "conventional" ? 1 : -1;

  for (const m of particleMeshes) {
    const cIdx = (m.userData.curveIdx as number) || 0;
    const curve = particleCurves[cIdx];
    if (!curve) continue;
    const wireI = mode.value === "parallel" && cIdx === 1 ? currentI2.value : currentI.value;
    const speed = wireI * dirSign * (mode.value === "solenoid" ? 0.009 : 0.07);
    const baseOffset = (m.userData.offset as number) || 0;
    let u = (baseOffset + particlePhase * speed) % 1;
    if (u < 0) u += 1;
    curve.getPointAt(u, m.position);
    m.visible = Math.abs(wireI) > 0.05;
  }
  particlePhase += dt;
}

// ---------- Data Logging & CSV Export ----------
function logFrame() {
  const b = probeMetrics.value;
  simLogs.value.push({
    t: Number(simTime.value.toFixed(3)),
    mode: mode.value,
    I1: Number(currentI.value.toFixed(2)),
    I2: mode.value === "parallel" ? Number(currentI2.value.toFixed(2)) : 0,
    probeX_cm: Number((probePos.x * 10).toFixed(2)),
    probeY_cm: Number((probePos.y * 10).toFixed(2)),
    probeZ_cm: Number((probePos.z * 10).toFixed(2)),
    Bx_uT: Number(b.bx.toFixed(3)),
    By_uT: Number(b.by.toFixed(3)),
    Bz_uT: Number(b.bz.toFixed(3)),
    Bmag_uT: Number(b.bMag.toFixed(3)),
    Btheory_uT: Number(theoryComparison.value.value.toFixed(3)),
    forcePerLength_uN_m: mode.value === "parallel" ? Number(parallelForcePerM.value.toFixed(3)) : 0,
  });
  if (simLogs.value.length > MAX_LOGS) {
    simLogs.value.shift();
  }
}

function clearLogs() {
  simLogs.value = [];
}

function downloadCsv(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function exportLogsToCSV() {
  const header =
    "time_s,mode,I1_A,I2_A,probe_x_cm,probe_y_cm,probe_z_cm,Bx_uT,By_uT,Bz_uT,Bmag_uT,Btheory_uT,force_per_length_uN_m\n";
  const rows = simLogs.value
    .map(
      (r) =>
        `${r.t},${r.mode},${r.I1},${r.I2},${r.probeX_cm},${r.probeY_cm},${r.probeZ_cm},${r.Bx_uT},${r.By_uT},${r.Bz_uT},${r.Bmag_uT},${r.Btheory_uT},${r.forcePerLength_uN_m}`,
    )
    .join("\n");
  downloadCsv(`magnetic-field-${mode.value}-logs.csv`, header + rows);
}

// ---------- Chart.js Setup & Real-Time Update ----------
let chartInstance: Chart | null = null;
let lastSpatialSamples: Array<{ x: number; y: number; ref?: number }> = [];

function buildSpatialProfileData() {
  const samples: Array<{ x: number; y: number; ref?: number }> = [];
  let probeCoord = 0;
  let probeVal = 0;
  let xLabel = ui.value.axisDistWire;
  let yLabel = ui.value.axisB;

  if (mode.value === "wire") {
    xLabel = ui.value.axisDistWire;
    const I = Math.abs(currentI.value);
    for (let r = 0.25; r <= 4.51; r += 0.12) {
      const bVal = ((MU0 * I) / (2 * Math.PI * (r * WORLD_TO_METER))) * 1e6;
      samples.push({ x: Number((r * 10).toFixed(1)), y: Number(bVal.toFixed(2)) });
    }
    probeCoord = Math.hypot(probePos.x, probePos.z) * 10;
    probeVal = probeMetrics.value.bMag;
  } else if (mode.value === "loop") {
    xLabel = ui.value.axisLoopY;
    const Rm = loopRadius.value * WORLD_TO_METER;
    for (let y = -3.5; y <= 3.51; y += 0.15) {
      const bVec = evalMagneticField(0, y, 0);
      const exact =
        ((MU0 * loopTurns.value * Math.abs(currentI.value) * Rm * Rm) /
          (2 * Math.pow(Rm * Rm + Math.pow(y * WORLD_TO_METER, 2), 1.5))) *
        1e6;
      samples.push({
        x: Number((y * 10).toFixed(1)),
        y: Number(bVec.length().toFixed(2)),
        ref: Number(exact.toFixed(2)),
      });
    }
    probeCoord = probePos.y * 10;
    probeVal = evalMagneticField(0, probePos.y, 0).length();
  } else if (mode.value === "solenoid") {
    xLabel = ui.value.axisSolenoidX;
    const ideal = solenoidIdealB.value;
    for (let x = -4.6; x <= 4.61; x += 0.18) {
      const bVec = evalMagneticField(x, 0, 0);
      const refVal = Math.abs(x) <= solenoidLength.value * 0.5 ? ideal : 0;
      samples.push({
        x: Number((x * 10).toFixed(1)),
        y: Number(bVec.length().toFixed(2)),
        ref: Number(refVal.toFixed(2)),
      });
    }
    probeCoord = probePos.x * 10;
    probeVal = evalMagneticField(probePos.x, 0, 0).length();
  } else {
    xLabel = ui.value.axisParallelX;
    yLabel = ui.value.axisBSigned;
    for (let x = -4.2; x <= 4.21; x += 0.12) {
      const bVec = evalMagneticField(x, 0, 0);
      samples.push({
        x: Number((x * 10).toFixed(1)),
        y: Number(Math.max(-80, Math.min(80, bVec.z)).toFixed(2)),
      });
    }
    probeCoord = probePos.x * 10;
    probeVal = Math.max(-80, Math.min(80, probeMetrics.value.bz));
  }

  lastSpatialSamples = samples;
  return { samples, probeCoord, probeVal, xLabel, yLabel };
}

function initChart() {
  if (!chartCanvasRef.value) return;
  chartInstance?.destroy();
  chartInstance = new Chart(chartCanvasRef.value, {
    type: "scatter",
    data: { datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      parsing: false,
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 10, font: { size: 10 }, color: "#94a3b8" },
        },
        tooltip: {
          mode: "nearest",
          intersect: false,
        },
      },
      scales: {
        x: {
          type: "linear",
          title: { display: true, text: "", color: "#94a3b8", font: { size: 10 } },
          ticks: { color: "#94a3b8", font: { size: 10 } },
          grid: { color: "rgba(148, 163, 184, 0.14)" },
        },
        y: {
          title: { display: true, text: "", color: "#94a3b8", font: { size: 10 } },
          ticks: { color: "#94a3b8", font: { size: 10 } },
          grid: { color: "rgba(148, 163, 184, 0.14)" },
        },
      },
    },
  });
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;
  const xScale = chartInstance.options.scales?.x as { title?: { text?: string } } | undefined;
  const yScale = chartInstance.options.scales?.y as { title?: { text?: string } } | undefined;

  if (chartMode.value === "spatial") {
    const { samples, probeCoord, probeVal, xLabel, yLabel } = buildSpatialProfileData();
    const datasets: any[] = [
      {
        label: ui.value.dsSpatial,
        data: samples.map((s) => ({ x: s.x, y: s.y })),
        showLine: true,
        borderColor: "#38bdf8",
        backgroundColor: "rgba(56, 189, 248, 0.15)",
        fill: mode.value !== "parallel",
        pointRadius: 0,
        borderWidth: 2,
        tension: 0.25,
      },
      {
        label: ui.value.dsProbeMarker,
        data: [{ x: Number(probeCoord.toFixed(1)), y: Number(probeVal.toFixed(2)) }],
        showLine: false,
        pointRadius: 6,
        pointHoverRadius: 7,
        backgroundColor: "#10b981",
        borderColor: "#ecfdf5",
        borderWidth: 2,
      },
    ];
    if (mode.value === "solenoid" || mode.value === "loop") {
      datasets.splice(1, 0, {
        label: ui.value.dsTheoryCurve,
        data: samples.map((s) => ({ x: s.x, y: s.ref ?? 0 })),
        showLine: true,
        borderColor: "#f59e0b",
        borderDash: [5, 4],
        pointRadius: 0,
        borderWidth: 1.6,
        tension: 0,
      });
    }
    chartInstance.data.datasets = datasets;
    if (xScale?.title) xScale.title.text = xLabel;
    if (yScale?.title) yScale.title.text = yLabel;
  } else {
    const slice = simLogs.value.slice(-180);
    chartInstance.data.datasets = [
      {
        label: "|B| (µT)",
        data: slice.map((r) => ({ x: r.t, y: r.Bmag_uT })),
        showLine: true,
        borderColor: "#22d3ee",
        pointRadius: 0,
        borderWidth: 2,
      },
      {
        label: "Bx",
        data: slice.map((r) => ({ x: r.t, y: r.Bx_uT })),
        showLine: true,
        borderColor: "#f43f5e",
        pointRadius: 0,
        borderWidth: 1.2,
      },
      {
        label: "By",
        data: slice.map((r) => ({ x: r.t, y: r.By_uT })),
        showLine: true,
        borderColor: "#34d399",
        pointRadius: 0,
        borderWidth: 1.2,
      },
      {
        label: "Bz",
        data: slice.map((r) => ({ x: r.t, y: r.Bz_uT })),
        showLine: true,
        borderColor: "#fbbf24",
        pointRadius: 0,
        borderWidth: 1.2,
      },
    ];
    if (xScale?.title) xScale.title.text = ui.value.axisTime;
    if (yScale?.title) yScale.title.text = ui.value.axisBSigned;
  }

  chartInstance.update("none");
}

function exportChartCsv() {
  if (chartMode.value === "spatial") {
    const header = "axis_coord_cm,B_uT,B_ideal_uT\n";
    const rows = lastSpatialSamples
      .map((s) => `${s.x},${s.y},${s.ref ?? ""}`)
      .join("\n");
    downloadCsv(`magnetic-field-${mode.value}-spatial.csv`, header + rows);
  } else {
    const slice = simLogs.value.slice(-180);
    const header = "time_s,Bmag_uT,Bx_uT,By_uT,Bz_uT\n";
    const rows = slice
      .map((r) => `${r.t},${r.Bmag_uT},${r.Bx_uT},${r.By_uT},${r.Bz_uT}`)
      .join("\n");
    downloadCsv(`magnetic-field-${mode.value}-time.csv`, header + rows);
  }
}

// ---------- Mode & Control Actions ----------
function rebuildAllGeometry() {
  rebuildSegments();
  buildConductorMeshes();
  buildFieldLines();
  buildCompassGrid();
  rebuildRightHandGuide();
  updateProbeVisuals();
  updateChart();
}

function updateFieldOnly() {
  rebuildSegments();
  buildFieldLines();
  updateCompassTargets();
  rebuildRightHandGuide();
  if (mode.value === "parallel" || mode.value === "loop" || mode.value === "solenoid") {
    // Update N/S pole sprites and parallel force arrows
    buildConductorMeshes();
  }
  updateProbeVisuals();
  updateChart();
}

function selectMode(next: GeometryMode) {
  mode.value = next;
  resetProbe();
  rebuildAllGeometry();
  resetCameraView();
}

function resetProbe() {
  if (mode.value === "wire") {
    probePos.x = 1.5;
    probePos.y = 0.4;
    probePos.z = 0.8;
  } else if (mode.value === "loop") {
    probePos.x = 0;
    probePos.y = 0.5;
    probePos.z = 0;
  } else if (mode.value === "solenoid") {
    probePos.x = 0.0;
    probePos.y = 0.0;
    probePos.z = 0.0;
  } else {
    probePos.x = 0.0;
    probePos.y = 0.3;
    probePos.z = 1.2;
  }
  updateProbeVisuals();
  updateChart();
}

function reverseCurrent() {
  currentI.value = -currentI.value;
  if (mode.value === "parallel") {
    currentI2.value = -currentI2.value;
  }
}

function setParallelDirection(dir: "same" | "opposite") {
  const mag = Math.max(2, Math.abs(currentI.value));
  currentI.value = mag;
  currentI2.value = dir === "same" ? mag : -mag;
}

function resetSimulation() {
  simTime.value = 0;
  particlePhase = 0;
  frameCounter = 0;
  isPaused.value = false;
  clearLogs();
  logFrame();
  rebuildAllGeometry();
  updateChart();
}

function togglePause() {
  isPaused.value = !isPaused.value;
  if (isPaused.value) updateChart();
}

// ---------- Pointer Dragging for 3D Probe ----------
function updatePointerNDC(e: PointerEvent) {
  if (!canvasRef.value) return;
  const rect = canvasRef.value.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function onPointerDown(e: PointerEvent) {
  if (!camera || !probeHandleMesh || !canvasRef.value) return;
  updatePointerNDC(e);
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObject(probeHandleMesh, false);
  if (hits.length > 0) {
    isDraggingProbe.value = true;
    dragPlane.setFromNormalAndCoplanarPoint(UP_VEC, new THREE.Vector3(0, probePos.y, 0));
    if (controls) controls.enabled = false;
    canvasRef.value.setPointerCapture(e.pointerId);
    e.stopPropagation();
  }
}

function onPointerMove(e: PointerEvent) {
  if (!camera || !probeHandleMesh) return;
  updatePointerNDC(e);
  raycaster.setFromCamera(pointerNDC, camera);

  if (isDraggingProbe.value) {
    const pt = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(dragPlane, pt)) {
      probePos.x = Math.max(-4.5, Math.min(4.5, pt.x));
      probePos.z = Math.max(-4.5, Math.min(4.5, pt.z));
      updateProbeVisuals();
      if (chartMode.value === "spatial") updateChart();
    }
    return;
  }

  const hits = raycaster.intersectObject(probeHandleMesh, false);
  isHoveringProbe.value = hits.length > 0;
}

function onPointerUp(e: PointerEvent) {
  if (isDraggingProbe.value) {
    isDraggingProbe.value = false;
    if (controls) controls.enabled = true;
    if (canvasRef.value?.hasPointerCapture(e.pointerId)) {
      canvasRef.value.releasePointerCapture(e.pointerId);
    }
    updateChart();
  }
}

// ---------- Camera & Sidebar Resizing ----------
function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale = aspect < 1.2 ? Math.min(2.0, 1.2 / Math.max(0.45, aspect)) : 1;

  let basePos = new THREE.Vector3(5.6, 4.4, 6.2);
  if (mode.value === "loop") {
    basePos = new THREE.Vector3(4.8, 4.8, 5.4);
  } else if (mode.value === "solenoid") {
    basePos = new THREE.Vector3(4.6, 3.8, 7.6);
  } else if (mode.value === "parallel") {
    basePos = new THREE.Vector3(4.8, 5.6, 6.8);
  }
  const dist = Math.min(controls.maxDistance * 0.9, basePos.length() * aspectScale);
  camera.position.copy(basePos.normalize().multiplyScalar(dist));
  controls.target.set(0, 0, 0);
  controls.update();
}

function clampSidebarWidth(w: number): number {
  if (!import.meta.client) return w;
  const maxDynamic = Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH);
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, maxDynamic, w));
}

let isResizing = false;
const startResize = () => {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing = true;
  document.body.style.cursor = "col-resize";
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
  document.body.style.cursor = "";
  window.removeEventListener("mousemove", onResize);
  window.removeEventListener("mouseup", stopResize);
};

function handleWindowResize() {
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
  if (chartInstance && (window.innerWidth >= DESKTOP_BREAKPOINT || activeMobileTab.value === "chart")) {
    chartInstance.resize();
  }
}

// ---------- Three.js & Loop Initialization ----------
function initPhysics() {
  simTime.value = 0;
  rebuildSegments();
  logFrame();
}

function initOrbitControls() {
  if (!camera || !renderer) return;
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 2.8;
  controls.maxDistance = 22;
}

function initThree() {
  if (!canvasContainer.value || !canvasRef.value) return;
  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07101f);
  scene.fog = new THREE.FogExp2(0x07101f, 0.032);

  camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 100);
  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  initOrbitControls();

  // Studio Lighting
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 1.15);
  scene.add(hemi);
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.45);
  dirLight.position.set(6, 10, 7);
  dirLight.castShadow = true;
  scene.add(dirLight);
  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
  rimLight.position.set(-7, 3, -6);
  scene.add(rimLight);

  // Subtle Reference Grid on y = -2.6 (or floor reference)
  const grid = new THREE.GridHelper(14, 14, 0x1e3a5f, 0x0f213d);
  grid.position.y = -2.6;
  scene.add(grid);

  conductorGroup = new THREE.Group();
  fieldLinesGroup = new THREE.Group();
  compassGroup = new THREE.Group();
  rightHandGroup = new THREE.Group();
  particleGroup = new THREE.Group();
  forceArrowsGroup = new THREE.Group();
  poleSpritesGroup = new THREE.Group();
  scene.add(
    conductorGroup,
    fieldLinesGroup,
    compassGroup,
    rightHandGroup,
    particleGroup,
    forceArrowsGroup,
    poleSpritesGroup,
  );

  buildProbe();
  rebuildAllGeometry();
  resetCameraView();

  canvasRef.value.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
}

function stepSimulation(dt: number) {
  simTime.value += dt;
  updateCurrentParticles(dt);
  stepCompassDynamics(dt);
  frameCounter++;
  if (frameCounter % 4 === 0) {
    logFrame();
    if (chartMode.value === "time") {
      updateChart();
    }
  }
}

function renderLoop(now: number) {
  rafId = requestAnimationFrame(renderLoop);
  if (!renderer || !scene || !camera) return;

  const delta = lastPerfTime ? Math.min(0.05, (now - lastPerfTime) / 1000) : FIXED_DT;
  lastPerfTime = now;

  if (!isPaused.value) {
    accumulator += delta;
    while (accumulator >= FIXED_DT) {
      stepSimulation(FIXED_DT);
      accumulator -= FIXED_DT;
    }
  }

  controls?.update();
  renderer.render(scene, camera);
}

// ---------- Watchers ----------
watch([currentI, currentI2], () => {
  updateFieldOnly();
});

watch([loopRadius, loopTurns, solenoidTurns, solenoidLength, solenoidRadius, wireSeparation], () => {
  rebuildAllGeometry();
});

watch(flowType, () => {
  buildConductorMeshes();
});

watch(showFieldLines, (val) => {
  if (fieldLinesGroup) {
    fieldLinesGroup.visible = val;
    if (val && fieldLinesGroup.children.length === 0) buildFieldLines();
  }
});

watch(showCompasses, (val) => {
  if (compassGroup) {
    compassGroup.visible = val;
    if (val) updateCompassTargets();
  }
});

watch(showRightHand, (val) => {
  if (rightHandGroup) {
    rightHandGroup.visible = val;
    if (val) rebuildRightHandGuide();
  }
});

watch(showParticles, (val) => {
  if (particleGroup) particleGroup.visible = val;
});

watch([() => probePos.x, () => probePos.y, () => probePos.z], () => {
  updateProbeVisuals();
  if (chartMode.value === "spatial") updateChart();
});

watch(chartMode, () => {
  updateChart();
});

watch(locale, () => {
  updateChart();
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    chartInstance?.resize();
    updateChart();
  }
});

// ---------- Lifecycle ----------
onMounted(async () => {
  isClient.value = true;
  await nextTick();
  initPhysics();
  initThree();
  initChart();
  window.addEventListener("resize", handleWindowResize);
  lastPerfTime = performance.now();
  rafId = requestAnimationFrame(renderLoop);
});

onBeforeUnmount(() => {
  if (rafId !== null) cancelAnimationFrame(rafId);
  stopResize();
  window.removeEventListener("resize", handleWindowResize);
  window.removeEventListener("pointermove", onPointerMove);
  window.removeEventListener("pointerup", onPointerUp);
  canvasRef.value?.removeEventListener("pointerdown", onPointerDown);

  disposeGroupChildren(conductorGroup);
  disposeGroupChildren(fieldLinesGroup);
  disposeGroupChildren(compassGroup);
  disposeGroupChildren(rightHandGroup);
  disposeGroupChildren(particleGroup);
  disposeGroupChildren(forceArrowsGroup);
  disposeGroupChildren(poleSpritesGroup);
  disposeGroupChildren(probeGroup);

  controls?.dispose();
  chartInstance?.destroy();
  renderer?.dispose();
  scene = null;
  camera = null;
  renderer = null;
  controls = null;
  chartInstance = null;
});
</script>

<style scoped>
.collapse-title {
  min-height: 2.5rem;
  padding-top: 0.65rem;
  padding-bottom: 0.65rem;
}
</style>
