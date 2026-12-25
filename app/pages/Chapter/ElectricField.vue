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
        :class="canvasCursorClass"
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
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[225px]"
        >
          <div
            class="font-bold text-sky-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon name="lucide:sparkles" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-slate-300">
            <span>{{ ui.hudProbe }}</span>
            <span>({{ probe.x.toFixed(1) }}, {{ probe.z.toFixed(1) }}) m</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-amber-300">
            <span>|E|</span>
            <span>{{ probeMetrics.eMag.toFixed(2) }} V/m</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4" :class="probeMetrics.v >= 0 ? 'text-rose-300' : 'text-sky-300'">
            <span>V</span>
            <span>{{ formatSigned(probeMetrics.v, 2) }} V</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-slate-300">
              <span>{{ ui.hudCharges }}</span>
              <span>{{ charges.length }} (Σq={{ formatSigned(netCharge, 1) }} nC)</span>
            </div>
            <div class="flex justify-between gap-4 text-emerald-300">
              <span>{{ ui.hudTestStatus }}</span>
              <span>{{ testStatusText }}</span>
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
                ? 'btn-primary border-primary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleFieldLinesTitle"
            @click="showFieldLines = !showFieldLines"
          >
            <Icon name="lucide:spline" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.layerLines }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showVectors
                ? 'btn-warning border-warning'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleVectorsTitle"
            @click="showVectors = !showVectors"
          >
            <Icon name="lucide:move-up-right" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.layerVectors }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showEquipotential
                ? 'btn-info border-info'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleEquipotentialTitle"
            @click="showEquipotential = !showEquipotential"
          >
            <Icon name="lucide:layers" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.layerContours }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showSurface
                ? 'btn-secondary border-secondary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleSurfaceTitle"
            @click="showSurface = !showSurface"
          >
            <Icon name="lucide:mountain" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.layerTerrain }}</span>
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

      <!-- Bottom Overlay Bar (Placement hint / Status + Legend) -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <!-- Interaction Mode / Hint Badge -->
        <div
          class="rounded-xl backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2 font-mono text-[10px] sm:text-xs shadow-lg border flex items-center gap-1.5 max-w-full"
          :class="
            interactionBadge.classes
          "
        >
          <Icon :name="interactionBadge.icon" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
          <span class="leading-snug">{{ interactionBadge.text }}</span>
        </div>

        <!-- Colorbar & Legend -->
        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-white backdrop-blur-sm px-2.5 py-1 sm:px-3 sm:py-1.5 text-[10px] sm:text-[11px] font-mono shadow border border-white/10 flex flex-wrap items-center gap-x-2.5 sm:gap-x-3 gap-y-0.5 sm:gap-y-1"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-rose-500"></span>
            +q
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2.5 h-2.5 rounded-full bg-sky-500"></span>
            -q
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
            {{ ui.legendProbe }}
          </span>
          <span v-if="showEquipotential || showSurface" class="flex items-center gap-1.5">
            <span class="text-sky-300">-V</span>
            <span
              class="inline-block w-14 h-2 rounded-full"
              style="background: linear-gradient(90deg, #0284c7, #38bdf8, #0f172a, #fb7185, #ef4444)"
            ></span>
            <span class="text-rose-300">+V</span>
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

          <div
            class="space-y-4 text-sm leading-relaxed overflow-y-auto max-h-[68dvh] pr-2"
          >
            <template v-if="isZh">
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. 庫侖定律與疊加原理
                </h4>
                <p>
                  多顆點電荷 <MathLatex formula="q_i" /> 位於位置
                  <MathLatex formula="\vec{r}_i" /> 時，空間任一點
                  <MathLatex formula="\vec{r}" /> 的電場與電位為所有電荷貢獻的疊加：
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg text-center my-2 space-y-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="\vec{E}(\vec{r}) = \sum_i \frac{k q_i}{|\vec{r}-\vec{r}_i|^2}\,\hat{r}_i"
                    :inline="false"
                  />
                  <MathLatex
                    formula="V(\vec{r}) = \sum_i \frac{k q_i}{|\vec{r}-\vec{r}_i|}, \qquad \vec{E} = -\nabla V"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  其中庫侖常數
                  <MathLatex formula="k = 8.988 \times 10^9\ \text{N}\cdot\text{m}^2/\text{C}^2" />。
                  本模擬採用真實比例單位：電荷單位為 <MathLatex formula="\text{nC}" />，距離為
                  <MathLatex formula="\text{m}" />，因此電位為 <MathLatex formula="\text{V}" />、電場強度為
                  <MathLatex formula="\text{V/m}" />。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. 為什麼電力線總是垂直等位線？
                </h4>
                <p class="text-xs opacity-85">
                  沿著等位線移動時電位變化量 <MathLatex formula="dV = 0" />。由於
                  <MathLatex formula="dV = -\vec{E} \cdot d\vec{r}" />，因此電場向量
                  <MathLatex formula="\vec{E}" /> 必須處處垂直於等位線，並指向電位下降最快的方向（負梯度方向）。切換「<strong>3D 地形</strong>」時，正電荷是山峰、負電荷是深谷，電力線與正測試電荷會自然順著坡度「往低電位滑落」。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. 測試電荷與力學能守恆
                </h4>
                <div
                  class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="\vec{F} = q_0 \vec{E}, \qquad E_{\text{tot}} = K + U = \frac{1}{2}m_0 v^2 + q_0 V"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  當阻尼係數設為 <MathLatex formula="0" /> 時，靜電場為保守場，總力學能
                  <MathLatex formula="E_{\text{tot}}" /> 維持守恆（能量圖表呈水平線）。測試電荷質量取
                  <MathLatex formula="m_0 = 1\ \text{ng}" />，因此能量單位為 <MathLatex formula="\text{nJ}" />、受力為 <MathLatex formula="\text{nN}" />。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  4. 操作說明
                </h4>
                <ul class="list-disc ml-6 space-y-1 text-xs">
                  <li><strong>拖曳電荷：</strong>在 3D 畫面中直接點擊並拖曳任一點電荷，所有電力線、等位線與地形會即時重算。</li>
                  <li><strong>新增／刪除電荷：</strong>使用右側面板的「新增 +q / -q」或點擊放置模式；選取電荷後可微調電量大小或反轉正負號。</li>
                  <li><strong>拖曳探測器：</strong>拖曳綠色環形探測器可即時讀取該點電場分量與電位，並同步更新 <MathLatex formula="z" /> 軸截線圖。</li>
                  <li><strong>測試電荷：</strong>在控制面板設定電荷量、初速度與阻尼後，點擊「發射測試電荷」觀察即時受力與軌跡。</li>
                </ul>
              </section>
            </template>

            <template v-else>
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. Coulomb's Law &amp; Superposition
                </h4>
                <p>
                  For point charges <MathLatex formula="q_i" /> located at
                  <MathLatex formula="\vec{r}_i" />, the net electric field and
                  electric potential at any point <MathLatex formula="\vec{r}" />
                  are the superposition of each charge's contribution:
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg text-center my-2 space-y-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="\vec{E}(\vec{r}) = \sum_i \frac{k q_i}{|\vec{r}-\vec{r}_i|^2}\,\hat{r}_i"
                    :inline="false"
                  />
                  <MathLatex
                    formula="V(\vec{r}) = \sum_i \frac{k q_i}{|\vec{r}-\vec{r}_i|}, \qquad \vec{E} = -\nabla V"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  With Coulomb's constant
                  <MathLatex formula="k = 8.988 \times 10^9\ \text{N}\cdot\text{m}^2/\text{C}^2" />,
                  charges are in <MathLatex formula="\text{nC}" /> and distances in
                  <MathLatex formula="\text{m}" />, giving exact SI readouts in
                  <MathLatex formula="\text{V}" /> and <MathLatex formula="\text{V/m}" />.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. Why Field Lines Are Perpendicular to Equipotentials
                </h4>
                <p class="text-xs opacity-85">
                  Moving along an equipotential contour means
                  <MathLatex formula="dV = -\vec{E} \cdot d\vec{r} = 0" />, so
                  <MathLatex formula="\vec{E}" /> must always be perpendicular to
                  the contour and point down the steepest potential slope. Switch on
                  <strong>Terrain</strong> to view positive charges as hills and
                  negative charges as wells.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. Test Charge Dynamics &amp; Energy
                </h4>
                <div
                  class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="\vec{F} = q_0 \vec{E}, \qquad E_{\text{tot}} = K + U = \frac{1}{2}m_0 v^2 + q_0 V"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  With zero damping, the electrostatic field is conservative so
                  total mechanical energy <MathLatex formula="E_{\text{tot}}" />
                  remains constant (mass <MathLatex formula="m_0 = 1\ \text{ng}" />,
                  forces in <MathLatex formula="\text{nN}" />, energies in
                  <MathLatex formula="\text{nJ}" />).
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  4. Controls
                </h4>
                <ul class="list-disc ml-6 space-y-1 text-xs">
                  <li><strong>Drag charges:</strong> Click and drag any sphere on the horizontal plane to recompute field lines, contours, and terrain in real time.</li>
                  <li><strong>Add / edit charges:</strong> Use the sidebar buttons or click-to-place mode. Select a charge to adjust its magnitude, flip sign, or remove it.</li>
                  <li><strong>Probe sensor:</strong> Drag the green probe ring to inspect local <MathLatex formula="\vec{E}" /> and <MathLatex formula="V" /> and slice the cross-section profile chart.</li>
                  <li><strong>Test charge:</strong> Configure <MathLatex formula="q_0" />, launch speed, angle, and damping, then launch to trace its force vector and trajectory.</li>
                </ul>
              </section>
            </template>
          </div>

          <div class="modal-action">
            <button
              type="button"
              class="btn btn-primary btn-sm"
              @click="showHelpModal = false"
            >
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
          <Icon name="lucide:sparkles" class="h-4 w-4 text-primary shrink-0" />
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
        <!-- PANEL 1: CONTROLS -->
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
            <!-- Presets -->
            <div class="space-y-1.5">
              <div class="text-xs font-bold text-base-content/80 flex items-center gap-1.5">
                <Icon name="lucide:layout-grid" class="h-3.5 w-3.5 text-primary" />
                {{ ui.presetsLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="preset in presetList"
                  :key="preset.id"
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 justify-start gap-1"
                  :class="activePreset === preset.id ? 'btn-primary' : 'btn-outline border-base-300'"
                  @click="applyPreset(preset.id)"
                >
                  <Icon :name="preset.icon" class="h-3 w-3 shrink-0" />
                  <span class="truncate">{{ preset.label }}</span>
                </button>
              </div>
            </div>

            <!-- Add / Place Charges -->
            <div class="space-y-1.5 border-t border-base-200 pt-2.5">
              <div class="text-xs font-bold text-base-content/80 flex items-center justify-between">
                <span class="flex items-center gap-1.5">
                  <Icon name="lucide:plus-circle" class="h-3.5 w-3.5 text-rose-400" />
                  {{ ui.chargesSection }}
                </span>
                <span class="font-mono text-[10px] opacity-70">
                  {{ charges.length }} / {{ MAX_CHARGES }}
                </span>
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs gap-1"
                  :class="placementMode === 'pos' ? 'btn-error' : 'btn-outline btn-error'"
                  :disabled="charges.length >= MAX_CHARGES"
                  @click="togglePlacementMode('pos')"
                >
                  <Icon name="lucide:plus" class="h-3.5 w-3.5" />
                  {{ ui.addPosBtn }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs gap-1"
                  :class="placementMode === 'neg' ? 'btn-info' : 'btn-outline btn-info'"
                  :disabled="charges.length >= MAX_CHARGES"
                  @click="togglePlacementMode('neg')"
                >
                  <Icon name="lucide:minus" class="h-3.5 w-3.5" />
                  {{ ui.addNegBtn }}
                </button>
              </div>
              <div class="flex gap-1.5">
                <button
                  type="button"
                  class="btn btn-ghost btn-xs flex-1 border border-base-300"
                  :disabled="charges.length >= MAX_CHARGES"
                  @click="quickAddCharge(3)"
                >
                  +3 nC
                </button>
                <button
                  type="button"
                  class="btn btn-ghost btn-xs flex-1 border border-base-300"
                  :disabled="charges.length >= MAX_CHARGES"
                  @click="quickAddCharge(-3)"
                >
                  -3 nC
                </button>
                <button
                  type="button"
                  class="btn btn-ghost btn-xs text-error border border-base-300"
                  :disabled="charges.length === 0"
                  :title="ui.clearAllTitle"
                  @click="clearAllCharges"
                >
                  <Icon name="lucide:trash-2" class="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <!-- Selected Charge Editor -->
            <div
              v-if="selectedCharge"
              class="rounded-lg bg-base-200/70 border border-base-300 p-2.5 space-y-2"
            >
              <div class="flex items-center justify-between text-xs font-bold">
                <span class="flex items-center gap-1.5">
                  <span
                    class="inline-block w-2.5 h-2.5 rounded-full"
                    :class="selectedCharge.q >= 0 ? 'bg-rose-500' : 'bg-sky-500'"
                  ></span>
                  {{ ui.selectedCharge }} #{{ selectedCharge.id }}
                </span>
                <span class="font-mono text-[11px] opacity-75">
                  ({{ selectedCharge.x.toFixed(1) }}, {{ selectedCharge.z.toFixed(1) }}) m
                </span>
              </div>

              <label class="block space-y-1">
                <div class="flex justify-between text-[11px]">
                  <span>{{ ui.chargeMagLabel }}</span>
                  <span class="font-mono font-semibold" :class="selectedCharge.q >= 0 ? 'text-error' : 'text-info'">
                    {{ formatSigned(selectedCharge.q, 1) }} nC
                  </span>
                </div>
                <input
                  type="range"
                  min="-8"
                  max="8"
                  step="0.5"
                  class="range range-sm lg:range-xs w-full"
                  :class="selectedCharge.q >= 0 ? 'range-error' : 'range-info'"
                  :value="selectedCharge.q"
                  @input="onSelectedChargeInput"
                />
              </label>

              <div class="flex gap-1.5">
                <button
                  type="button"
                  class="btn btn-xs flex-1 btn-outline border-base-300 gap-1"
                  @click="flipSelectedChargeSign"
                >
                  <Icon name="lucide:arrow-left-right" class="h-3 w-3" />
                  {{ ui.flipSign }}
                </button>
                <button
                  type="button"
                  class="btn btn-xs btn-outline btn-error gap-1"
                  @click="deleteSelectedCharge"
                >
                  <Icon name="lucide:trash-2" class="h-3 w-3" />
                  {{ ui.deleteBtn }}
                </button>
              </div>
            </div>
            <div
              v-else
              class="rounded-lg bg-base-200/40 border border-dashed border-base-300 px-2.5 py-2 text-[11px] opacity-75"
            >
              {{ ui.noChargeSelected }}
            </div>

            <!-- Visualization Layer Toggles -->
            <div class="space-y-1.5 border-t border-base-200 pt-2.5">
              <div class="text-xs font-bold text-base-content/80 flex items-center gap-1.5">
                <Icon name="lucide:eye" class="h-3.5 w-3.5 text-secondary" />
                {{ ui.layersSection }}
              </div>
              <div class="grid grid-cols-2 gap-x-2 gap-y-1.5 text-xs">
                <label class="flex items-center gap-2 cursor-pointer">
                  <input v-model="showFieldLines" type="checkbox" class="toggle toggle-xs toggle-primary" />
                  <span>{{ ui.layerLines }}</span>
                </label>
                <label class="flex items-center gap-2 cursor-pointer">
                  <input v-model="showVectors" type="checkbox" class="toggle toggle-xs toggle-warning" />
                  <span>{{ ui.layerVectors }}</span>
                </label>
                <label class="flex items-center gap-2 cursor-pointer">
                  <input v-model="showEquipotential" type="checkbox" class="toggle toggle-xs toggle-info" />
                  <span>{{ ui.layerContours }}</span>
                </label>
                <label class="flex items-center gap-2 cursor-pointer">
                  <input v-model="showSurface" type="checkbox" class="toggle toggle-xs toggle-secondary" />
                  <span>{{ ui.layerTerrain }}</span>
                </label>
              </div>
              <label class="block space-y-1 pt-1">
                <div class="flex justify-between text-[11px]">
                  <span>{{ ui.contourStepLabel }}</span>
                  <span class="font-mono">{{ contourStep.toFixed(1) }} V</span>
                </div>
                <input
                  v-model.number="contourStep"
                  type="range"
                  min="1"
                  max="10"
                  step="0.5"
                  class="range range-info range-sm lg:range-xs w-full"
                />
              </label>
            </div>

            <!-- Test Charge Controls -->
            <div class="space-y-2 border-t border-base-200 pt-2.5">
              <div class="text-xs font-bold text-base-content/80 flex items-center justify-between">
                <span class="flex items-center gap-1.5">
                  <Icon name="lucide:play-circle" class="h-3.5 w-3.5 text-emerald-400" />
                  {{ ui.testChargeSection }}
                </span>
                <span class="badge badge-xs" :class="testStatusBadgeClass">
                  {{ testStatusText }}
                </span>
              </div>

              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs btn-success gap-1"
                  @click="launchTestCharge"
                >
                  <Icon name="lucide:play" class="h-3.5 w-3.5" />
                  {{ ui.launchTestBtn }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs btn-outline border-base-300 gap-1"
                  :disabled="testState !== 'running' && testState !== 'paused'"
                  @click="toggleTestPause"
                >
                  <Icon :name="testState === 'running' ? 'lucide:pause' : 'lucide:play'" class="h-3.5 w-3.5" />
                  {{ testState === 'running' ? ui.pause : ui.resume }}
                </button>
              </div>
              <button
                type="button"
                class="btn btn-xs w-full btn-outline border-base-300 gap-1"
                :class="placementMode === 'test' ? 'btn-accent' : ''"
                @click="togglePlacementMode('test')"
              >
                <Icon name="lucide:crosshair" class="h-3.5 w-3.5" />
                {{ placementMode === 'test' ? ui.clickCanvasToPlace : ui.placeTestOnCanvas }}
              </button>

              <label class="block space-y-1">
                <div class="flex justify-between text-[11px]">
                  <span>{{ ui.testQLabel }}</span>
                  <span class="font-mono" :class="testParams.q0 >= 0 ? 'text-error' : 'text-info'">
                    {{ formatSigned(testParams.q0, 1) }} nC
                  </span>
                </div>
                <input
                  v-model.number="testParams.q0"
                  type="range"
                  min="-2"
                  max="2"
                  step="0.5"
                  class="range range-accent range-sm lg:range-xs w-full"
                />
              </label>

              <div class="grid grid-cols-2 gap-2">
                <label class="block space-y-1">
                  <div class="flex justify-between text-[10px]">
                    <span>{{ ui.initSpeedLabel }}</span>
                    <span class="font-mono">{{ testParams.v0.toFixed(1) }}</span>
                  </div>
                  <input
                    v-model.number="testParams.v0"
                    type="range"
                    min="0"
                    max="6"
                    step="0.2"
                    class="range range-sm lg:range-xs w-full"
                  />
                </label>
                <label class="block space-y-1">
                  <div class="flex justify-between text-[10px]">
                    <span>{{ ui.initAngleLabel }}</span>
                    <span class="font-mono">{{ testParams.angleDeg }}°</span>
                  </div>
                  <input
                    v-model.number="testParams.angleDeg"
                    type="range"
                    min="-180"
                    max="180"
                    step="5"
                    class="range range-sm lg:range-xs w-full"
                  />
                </label>
              </div>

              <label class="block space-y-1">
                <div class="flex justify-between text-[11px]">
                  <span>{{ ui.dampingLabel }}</span>
                  <span class="font-mono">{{ testParams.damping.toFixed(2) }} s⁻¹</span>
                </div>
                <input
                  v-model.number="testParams.damping"
                  type="range"
                  min="0"
                  max="1.5"
                  step="0.05"
                  class="range range-sm lg:range-xs w-full"
                />
              </label>

              <button
                type="button"
                class="btn btn-xs btn-ghost w-full border border-base-300 gap-1"
                @click="clearTestCharge"
              >
                <Icon name="lucide:eraser" class="h-3 w-3" />
                {{ ui.clearTrailBtn }}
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
            <div class="join grid grid-cols-2 w-full">
              <button
                type="button"
                class="btn btn-xs join-item"
                :class="chartMode === 'profile' ? 'btn-secondary' : 'btn-outline border-base-300'"
                @click="chartMode = 'profile'"
              >
                {{ ui.chartTabProfile }}
              </button>
              <button
                type="button"
                class="btn btn-xs join-item"
                :class="chartMode === 'energy' ? 'btn-secondary' : 'btn-outline border-base-300'"
                @click="chartMode = 'energy'"
              >
                {{ ui.chartTabEnergy }}
              </button>
            </div>
            <div class="text-[11px] opacity-75">
              {{ chartMode === 'profile' ? ui.chartProfileDesc.replace('{z}', probe.z.toFixed(1)) : ui.chartEnergyDesc }}
            </div>
            <div class="h-60 sm:h-64 lg:h-52 w-full relative">
              <canvas ref="chartCanvasRef"></canvas>
            </div>
          </div>
        </div>

        <!-- PANEL 3: LIVE DATA -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'data' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.dataPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Probe Readouts -->
            <div class="space-y-1 text-[11px] font-mono">
              <div class="font-sans font-bold text-xs text-base-content/80 flex items-center gap-1.5">
                <span class="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
                {{ ui.probeDataHeader }}
              </div>
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.positionLabel }}</span>
                <span>({{ probe.x.toFixed(2) }}, {{ probe.z.toFixed(2) }}) m</span>
              </div>
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">E<sub>x</sub> / E<sub>z</sub></span>
                <span>{{ formatSigned(probeMetrics.ex, 2) }} / {{ formatSigned(probeMetrics.ez, 2) }} V/m</span>
              </div>
              <div class="flex justify-between text-amber-500">
                <span class="font-sans text-base-content/70">{{ ui.eMagLabel }}</span>
                <span class="font-semibold">{{ probeMetrics.eMag.toFixed(2) }} V/m</span>
              </div>
              <div class="flex justify-between" :class="probeMetrics.v >= 0 ? 'text-rose-500' : 'text-sky-500'">
                <span class="font-sans text-base-content/70">{{ ui.potentialLabel }}</span>
                <span class="font-semibold">{{ formatSigned(probeMetrics.v, 2) }} V</span>
              </div>
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.directionLabel }}</span>
                <span>{{ probeMetrics.angleDeg.toFixed(1) }}°</span>
              </div>
            </div>

            <!-- Test Charge Readouts -->
            <div class="space-y-1 text-[11px] font-mono border-t border-base-200 pt-2">
              <div class="font-sans font-bold text-xs text-base-content/80 flex items-center justify-between">
                <span>{{ ui.testDataHeader }}</span>
                <span class="badge badge-xs" :class="testStatusBadgeClass">{{ testStatusText }}</span>
              </div>
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.positionLabel }}</span>
                <span>({{ testReadout.x }}, {{ testReadout.z }}) m</span>
              </div>
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.speedLabel }}</span>
                <span>{{ testReadout.speed }} m/s</span>
              </div>
              <div class="flex justify-between text-amber-500">
                <span class="font-sans text-base-content/70">|F| = |q<sub>0</sub>E|</span>
                <span>{{ testReadout.fMag }} nN</span>
              </div>
              <div class="flex justify-between text-emerald-500">
                <span class="font-sans text-base-content/70">{{ ui.kineticLabel }}</span>
                <span>{{ testReadout.ke }} nJ</span>
              </div>
              <div class="flex justify-between text-sky-500">
                <span class="font-sans text-base-content/70">{{ ui.potentialEnergyLabel }}</span>
                <span>{{ testReadout.pe }} nJ</span>
              </div>
              <div class="flex justify-between font-semibold">
                <span class="font-sans text-base-content/70">{{ ui.totalEnergyLabel }}</span>
                <span>{{ testReadout.totalE }} nJ</span>
              </div>
            </div>

            <!-- System Summary -->
            <div class="space-y-1 text-[11px] font-mono border-t border-base-200 pt-2">
              <div class="font-sans font-bold text-xs text-base-content/80">
                {{ ui.systemDataHeader }}
              </div>
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.netChargeLabel }}</span>
                <span>{{ formatSigned(netCharge, 1) }} nC</span>
              </div>
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.dipoleMomentLabel }}</span>
                <span>{{ dipoleMomentMag.toFixed(2) }} nC·m</span>
              </div>
            </div>

            <!-- Export CSV -->
            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full gap-1.5"
              @click="exportCsv"
            >
              <Icon name="lucide:download" class="h-3.5 w-3.5" />
              {{ testHistory.length > 0 ? ui.exportTestCsv : ui.exportProfileCsv }}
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
  nextTick,
} from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import Chart from "chart.js/auto";

type MobilePanelTab = "control" | "chart" | "data";
type ChartMode = "profile" | "energy";
type PresetId = "dipole" | "like" | "plates" | "quadrupole" | "single";
type PlacementMode = "none" | "pos" | "neg" | "test";
type TestState = "idle" | "running" | "paused" | "captured" | "exited";

interface ChargeItem {
  id: number;
  x: number;
  z: number;
  q: number; // nC
}

interface TestSample {
  t: number;
  x: number;
  z: number;
  speed: number;
  fMag: number;
  ke: number;
  pe: number;
  totalE: number;
}

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

// Exact SI Coulomb constant scaled for q in [nC], r in [m]:
// k * 1 nC = 8.98755 V·m  ->  V in [V], E in [V/m]
const K_NC = 8.98755;
const FIELD_HALF_SIZE = 9; // [-9, 9] m square arena
const MAX_CHARGES = 24;
const CHARGE_RADIUS = 0.44;
const SURFACE_SEGMENTS = 92;
const SURFACE_V_CLAMP = 24; // V soft clamp for tanh terrain height
const SURFACE_MAX_HEIGHT = 3.2; // m max visual peak/well height
const TEX_RES = 200; // Equipotential canvas texture resolution
const VECTOR_GRID_N = 13;
const PROFILE_SAMPLES = 121;
const TEST_MASS_NG = 1.0; // 1 ng = 1e-9 kg -> F[nN], E[nJ], a[m/s²]
const TEST_SOFTENING = 0.34;
const TEST_CAPTURE_RADIUS = 0.56;
const MAX_TEST_TRAIL = 1200;
const MAX_TEST_HISTORY = 320;

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        metaTitle: "點電荷電場線與等位線 - PhySim",
        metaDesc:
          "互動式 3D 靜電學模擬：自由新增與拖曳正負點電荷，即時觀察電力線、電場向量場、彩色等位線、3D 電位高度地形與測試電荷軌跡。",
        title: "點電荷電場與等位線",
        domainBadge: "電磁學",
        loadingEnv: "正在初始化 3D 靜電場環境...",
        hudTitle: "靜電場監控",
        hudProbe: "探測位置",
        hudCharges: "點電荷數",
        hudTestStatus: "測試電荷",
        layerLines: "電力線",
        layerVectors: "向量場",
        layerContours: "等位線",
        layerTerrain: "3D 地形",
        toggleFieldLinesTitle: "顯示 / 隱藏連續電力線",
        toggleVectorsTitle: "顯示 / 隱藏 3D 電場向量箭頭",
        toggleEquipotentialTitle: "顯示 / 隱藏彩色等位線",
        toggleSurfaceTitle: "切換 3D 電位高度地形",
        resetCameraTitle: "重設視角",
        helpTitle: "物理原理與說明",
        dragResizeTitle: "拖曳調整側邊欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        presetsLabel: "經典情境預設",
        presetDipole: "電偶極",
        presetLike: "同性電荷",
        presetPlates: "平行帶電板",
        presetQuadrupole: "四極電荷",
        presetSingle: "單一點電荷",
        chargesSection: "點電荷編輯",
        addPosBtn: "點選新增 +q",
        addNegBtn: "點選新增 -q",
        clearAllTitle: "清除所有點電荷",
        selectedCharge: "已選電荷",
        chargeMagLabel: "電量大小 q",
        flipSign: "反轉正負",
        deleteBtn: "刪除",
        noChargeSelected: "點擊 3D 畫面中的任一點電荷即可選取並調整電量，或直接拖曳改變位置。",
        layersSection: "視覺化圖層",
        contourStepLabel: "等位線間距 ΔV",
        testChargeSection: "測試電荷互動",
        launchTestBtn: "發射測試電荷",
        pause: "暫停",
        resume: "繼續",
        placeTestOnCanvas: "點選畫面放置起點",
        clickCanvasToPlace: "請點擊平面放置（再點取消）",
        testQLabel: "測試電荷 q₀",
        initSpeedLabel: "初速率 v₀ (m/s)",
        initAngleLabel: "發射角 θ",
        dampingLabel: "阻尼係數",
        clearTrailBtn: "清除測試電荷與軌跡",
        chartTabProfile: "截線 V(x), |E(x)|",
        chartTabEnergy: "測試電荷能量",
        chartProfileDesc: "沿水平線 z = {z} m 顯示電位 V 與電場強度 |E| 的剖面曲線。",
        chartEnergyDesc: "即時追蹤測試電荷的動能 K、電位能 U 與總力學能 K + U。",
        probeDataHeader: "探測器即時讀數",
        testDataHeader: "測試電荷狀態",
        systemDataHeader: "電荷系統摘要",
        positionLabel: "位置 (x, z)",
        eMagLabel: "電場強度 |E|",
        potentialLabel: "電位 V",
        directionLabel: "電場方向角",
        speedLabel: "速率 |v|",
        kineticLabel: "動能 K",
        potentialEnergyLabel: "電位能 U",
        totalEnergyLabel: "總力學能 E_tot",
        netChargeLabel: "總電量 Σq",
        dipoleMomentLabel: "電偶極矩 |p|",
        exportTestCsv: "匯出測試電荷軌跡 CSV",
        exportProfileCsv: "匯出截線資料 CSV",
        legendProbe: "探測",
        modalTitle: "點電荷電場與等位線：物理原理",
        close: "關閉",
        statusIdle: "待命",
        statusRunning: "運動中",
        statusPaused: "已暫停",
        statusCaptured: "已被吸引捕獲",
        statusExited: "已離開區域",
        hintDefault: "拖曳電荷或綠色探測器，拖曳空白處旋轉視角",
        hintPlacePos: "點擊平面放置正電荷 (+3 nC)",
        hintPlaceNeg: "點擊平面放置負電荷 (-3 nC)",
        hintPlaceTest: "點擊平面指定測試電荷起點並發射",
        axisX: "位置 x (m)",
        axisV: "電位 V (V)",
        axisE: "電場 |E| (V/m)",
        axisTime: "時間 t (s)",
        axisEnergy: "能量 (nJ)",
      }
    : {
        metaTitle: "Point Charge Electric Field - PhySim",
        metaDesc:
          "Interactive 3D electrostatics simulation: add and drag positive/negative point charges to visualize field lines, vector arrows, equipotential contours, 3D potential terrain, and test charge motion.",
        title: "Electric Field & Equipotential",
        domainBadge: "Electromagnetism",
        loadingEnv: "Initializing 3D electrostatic field...",
        hudTitle: "Field Monitor",
        hudProbe: "Probe",
        hudCharges: "Charges",
        hudTestStatus: "Test q₀",
        layerLines: "Field Lines",
        layerVectors: "Vectors",
        layerContours: "Contours",
        layerTerrain: "Terrain",
        toggleFieldLinesTitle: "Show / Hide continuous electric field lines",
        toggleVectorsTitle: "Show / Hide 3D electric field vector arrows",
        toggleEquipotentialTitle: "Show / Hide color-mapped equipotential contours",
        toggleSurfaceTitle: "Toggle 3D potential height terrain",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Physics guide & controls",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        presetsLabel: "Classic Presets",
        presetDipole: "Electric Dipole",
        presetLike: "Like Charges",
        presetPlates: "Parallel Plates",
        presetQuadrupole: "Quadrupole",
        presetSingle: "Single Charge",
        chargesSection: "Point Charges",
        addPosBtn: "Place +q",
        addNegBtn: "Place -q",
        clearAllTitle: "Clear all charges",
        selectedCharge: "Selected Charge",
        chargeMagLabel: "Magnitude q",
        flipSign: "Flip Sign",
        deleteBtn: "Delete",
        noChargeSelected: "Click any charge sphere in 3D to select and edit q, or drag directly to reposition.",
        layersSection: "Visualization Layers",
        contourStepLabel: "Contour Spacing ΔV",
        testChargeSection: "Interactive Test Charge",
        launchTestBtn: "Launch Test Charge",
        pause: "Pause",
        resume: "Resume",
        placeTestOnCanvas: "Click Plane to Place & Launch",
        clickCanvasToPlace: "Click plane to place (click to cancel)",
        testQLabel: "Test Charge q₀",
        initSpeedLabel: "Speed v₀ (m/s)",
        initAngleLabel: "Angle θ",
        dampingLabel: "Damping",
        clearTrailBtn: "Clear Test Charge & Trail",
        chartTabProfile: "Profile V(x), |E(x)|",
        chartTabEnergy: "Test Energy",
        chartProfileDesc: "Cross-section along z = {z} m plotting potential V and field magnitude |E|.",
        chartEnergyDesc: "Live tracking of test charge kinetic energy K, potential energy U, and total K + U.",
        probeDataHeader: "Probe Sensor Readout",
        testDataHeader: "Test Charge State",
        systemDataHeader: "System Summary",
        positionLabel: "Position (x, z)",
        eMagLabel: "Field |E|",
        potentialLabel: "Potential V",
        directionLabel: "Field Angle",
        speedLabel: "Speed |v|",
        kineticLabel: "Kinetic K",
        potentialEnergyLabel: "Potential U",
        totalEnergyLabel: "Total E_tot",
        netChargeLabel: "Net Charge Σq",
        dipoleMomentLabel: "Dipole Moment |p|",
        exportTestCsv: "Export Trajectory CSV",
        exportProfileCsv: "Export Profile CSV",
        legendProbe: "Probe",
        modalTitle: "Electric Field & Equipotential: Physics Guide",
        close: "Close",
        statusIdle: "Idle",
        statusRunning: "Moving",
        statusPaused: "Paused",
        statusCaptured: "Captured",
        statusExited: "Exited",
        hintDefault: "Drag charges or green probe; drag empty space to orbit",
        hintPlacePos: "Click on the plane to place a positive charge (+3 nC)",
        hintPlaceNeg: "Click on the plane to place a negative charge (-3 nC)",
        hintPlaceTest: "Click on the plane to launch the test charge",
        axisX: "Position x (m)",
        axisV: "Potential V (V)",
        axisE: "Field |E| (V/m)",
        axisTime: "Time t (s)",
        axisEnergy: "Energy (nJ)",
      },
);

useHead(() => ({
  title: ui.value.metaTitle,
  meta: [{ name: "description", content: ui.value.metaDesc }],
}));

// Layout state
const isClient = ref(false);
const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const showHelpModal = ref(false);
const chartMode = ref<ChartMode>("profile");

// Layer toggles
const showFieldLines = ref(true);
const showVectors = ref(true);
const showEquipotential = ref(true);
const showSurface = ref(false);
const contourStep = ref(3);

// Interaction state
const activePreset = ref<PresetId>("dipole");
const placementMode = ref<PlacementMode>("none");
const selectedChargeId = ref<number | null>(null);
const hoveredTarget = ref<"none" | "charge" | "probe">("none");
let nextChargeId = 1;

const charges = ref<ChargeItem[]>([]);
const probe = reactive({ x: 0, z: 2.0 });

// Test charge state
const testParams = reactive({
  q0: 1.0, // nC
  v0: 1.6, // m/s
  angleDeg: 25,
  damping: 0.0,
});
const testState = ref<TestState>("idle");
const testReadout = reactive({
  x: "0.00",
  z: "0.00",
  speed: "0.00",
  fMag: "0.00",
  ke: "0.00",
  pe: "0.00",
  totalE: "0.00",
});
const testHistory = ref<TestSample[]>([]);

// Refs
const canvasContainer = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

// Computed lists & physics summaries
const presetList = computed(() => [
  { id: "dipole" as PresetId, label: ui.value.presetDipole, icon: "lucide:magnet" },
  { id: "like" as PresetId, label: ui.value.presetLike, icon: "lucide:unfold-horizontal" },
  { id: "plates" as PresetId, label: ui.value.presetPlates, icon: "lucide:align-justify" },
  { id: "quadrupole" as PresetId, label: ui.value.presetQuadrupole, icon: "lucide:grid-2x2" },
  { id: "single" as PresetId, label: ui.value.presetSingle, icon: "lucide:circle-dot" },
]);

const selectedCharge = computed(() =>
  charges.value.find((c) => c.id === selectedChargeId.value) ?? null,
);

const netCharge = computed(() => charges.value.reduce((acc, c) => acc + c.q, 0));

const dipoleMomentMag = computed(() => {
  let px = 0;
  let pz = 0;
  for (const c of charges.value) {
    px += c.q * c.x;
    pz += c.q * c.z;
  }
  return Math.hypot(px, pz);
});

const probeMetrics = computed(() => {
  const { ex, ez, v } = evalFieldAndPotential(probe.x, probe.z, 0.2);
  const eMag = Math.hypot(ex, ez);
  const angleDeg = (Math.atan2(ez, ex) * 180) / Math.PI;
  return { ex, ez, eMag, v, angleDeg };
});

const testStatusText = computed(() => {
  switch (testState.value) {
    case "running":
      return ui.value.statusRunning;
    case "paused":
      return ui.value.statusPaused;
    case "captured":
      return ui.value.statusCaptured;
    case "exited":
      return ui.value.statusExited;
    default:
      return ui.value.statusIdle;
  }
});

const testStatusBadgeClass = computed(() => {
  switch (testState.value) {
    case "running":
      return "badge-success";
    case "paused":
      return "badge-warning";
    case "captured":
      return "badge-error";
    case "exited":
      return "badge-neutral";
    default:
      return "badge-ghost";
  }
});

const interactionBadge = computed(() => {
  if (placementMode.value === "pos") {
    return {
      icon: "lucide:plus-circle",
      text: ui.value.hintPlacePos,
      classes: "bg-rose-950/85 text-rose-200 border-rose-400/50",
    };
  }
  if (placementMode.value === "neg") {
    return {
      icon: "lucide:minus-circle",
      text: ui.value.hintPlaceNeg,
      classes: "bg-sky-950/85 text-sky-200 border-sky-400/50",
    };
  }
  if (placementMode.value === "test") {
    return {
      icon: "lucide:crosshair",
      text: ui.value.hintPlaceTest,
      classes: "bg-emerald-950/85 text-emerald-200 border-emerald-400/50",
    };
  }
  return {
    icon: "lucide:hand",
    text: ui.value.hintDefault,
    classes: "bg-slate-900/75 text-slate-200 border-white/10",
  };
});

const canvasCursorClass = computed(() => {
  if (placementMode.value !== "none") return "cursor-crosshair";
  if (draggingKind !== "none") return "cursor-grabbing";
  if (hoveredTarget.value !== "none") return "cursor-grab";
  return "cursor-default";
});

function formatSigned(val: number, digits = 2): string {
  const rounded = Math.abs(val) < Math.pow(10, -digits - 1) ? 0 : val;
  return `${rounded >= 0 ? "+" : ""}${rounded.toFixed(digits)}`;
}

// ---------- Physics Core ----------
function evalFieldAndPotential(
  x: number,
  z: number,
  softening = 0.08,
): { ex: number; ez: number; v: number } {
  let ex = 0;
  let ez = 0;
  let v = 0;
  const eps2 = softening * softening;
  for (let i = 0; i < charges.value.length; i++) {
    const c = charges.value[i]!;
    const dx = x - c.x;
    const dz = z - c.z;
    const r2 = dx * dx + dz * dz + eps2;
    const r = Math.sqrt(r2);
    const invR3 = 1 / (r2 * r);
    const kq = K_NC * c.q;
    ex += kq * dx * invR3;
    ez += kq * dz * invR3;
    v += kq / r;
  }
  return { ex, ez, v };
}

function surfaceHeightAt(x: number, z: number): number {
  if (!showSurface.value) return 0;
  const { v } = evalFieldAndPotential(x, z, 0.35);
  return SURFACE_MAX_HEIGHT * Math.tanh(v / SURFACE_V_CLAMP);
}

// Smooth diverging colormap: blue (negative V) -> dark slate (0) -> rose/red (positive V)
function samplePotentialColor(vNorm: number): [number, number, number] {
  const t = Math.max(-1, Math.min(1, vNorm));
  if (t >= 0) {
    // slate #0f172a -> rose #f43f5e -> bright coral #fca5a5
    if (t < 0.65) {
      const u = t / 0.65;
      return [
        Math.round(15 + (244 - 15) * u),
        Math.round(23 + (63 - 23) * u),
        Math.round(42 + (94 - 42) * u),
      ];
    }
    const u = (t - 0.65) / 0.35;
    return [
      Math.round(244 + (254 - 244) * u),
      Math.round(63 + (195 - 63) * u),
      Math.round(94 + (175 - 94) * u),
    ];
  } else {
    // slate #0f172a -> sky #0284c7 -> cyan #7dd3fc
    const a = -t;
    if (a < 0.65) {
      const u = a / 0.65;
      return [
        Math.round(15 + (2 - 15) * u),
        Math.round(23 + (132 - 23) * u),
        Math.round(42 + (199 - 42) * u),
      ];
    }
    const u = (a - 0.65) / 0.35;
    return [
      Math.round(2 + (125 - 2) * u),
      Math.round(132 + (211 - 132) * u),
      Math.round(199 + (252 - 199) * u),
    ];
  }
}

function rk4UnitFieldStep(
  x: number,
  z: number,
  ds: number,
  dir: 1 | -1,
): [number, number] | null {
  const unit = (px: number, pz: number): [number, number] | null => {
    const { ex, ez } = evalFieldAndPotential(px, pz, 0.04);
    const m = Math.hypot(ex, ez);
    if (m < 1e-4) return null;
    return [(dir * ex) / m, (dir * ez) / m];
  };

  const k1 = unit(x, z);
  if (!k1) return null;
  const k2 = unit(x + 0.5 * ds * k1[0], z + 0.5 * ds * k1[1]);
  if (!k2) return null;
  const k3 = unit(x + 0.5 * ds * k2[0], z + 0.5 * ds * k2[1]);
  if (!k3) return null;
  const k4 = unit(x + ds * k3[0], z + ds * k3[1]);
  if (!k4) return null;

  return [
    x + (ds / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]),
    z + (ds / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]),
  ];
}

// ---------- Three.js State ----------
let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let controls: OrbitControls | null = null;
let animFrameId: number | null = null;
let lastFrameTime = 0;

let fieldSurfaceMesh: THREE.Mesh | null = null;
let fieldSurfaceWire: THREE.Mesh | null = null;
let equipCanvas: HTMLCanvasElement | null = null;
let equipCtx: CanvasRenderingContext2D | null = null;
let equipTexture: THREE.CanvasTexture | null = null;
let baseGridHelper: THREE.GridHelper | null = null;

let chargeGroup: THREE.Group | null = null;
const chargeMeshMap = new Map<number, THREE.Mesh>();
let selectionRing: THREE.Mesh | null = null;

let fieldLinesGroup: THREE.Group | null = null;
let vectorShaftsInst: THREE.InstancedMesh | null = null;
let vectorHeadsInst: THREE.InstancedMesh | null = null;

let probeGroup: THREE.Group | null = null;
let probeArrow: { group: THREE.Group; shaft: THREE.Mesh; head: THREE.Mesh } | null = null;

let testGroup: THREE.Group | null = null;
let testMesh: THREE.Mesh | null = null;
let testHalo: THREE.Mesh | null = null;
let testTrailLine: THREE.Line | null = null;
let testForceArrow: { group: THREE.Group; shaft: THREE.Mesh; head: THREE.Mesh } | null = null;
let testVelArrow: { group: THREE.Group; shaft: THREE.Mesh; head: THREE.Mesh } | null = null;

// Shared geometries/materials for dynamic rebuilds
const sharedChargeGeo = new THREE.SphereGeometry(CHARGE_RADIUS, 28, 28);
const sharedPosMat = new THREE.MeshStandardMaterial({
  color: 0xef4444,
  emissive: 0xdc2626,
  emissiveIntensity: 0.45,
  roughness: 0.25,
  metalness: 0.15,
});
const sharedNegMat = new THREE.MeshStandardMaterial({
  color: 0x0ea5e9,
  emissive: 0x0284c7,
  emissiveIntensity: 0.45,
  roughness: 0.25,
  metalness: 0.15,
});
const sharedNeutralMat = new THREE.MeshStandardMaterial({
  color: 0x94a3b8,
  roughness: 0.4,
  metalness: 0.2,
});
const lineArrowGeo = new THREE.ConeGeometry(0.11, 0.28, 10);
const lineArrowMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
const fieldLineMat = new THREE.LineBasicMaterial({
  color: 0x7dd3fc,
  transparent: true,
  opacity: 0.85,
});

// Raycasting & Dragging
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const dragHit = new THREE.Vector3();
let draggingKind: "none" | "charge" | "probe" = "none";
let draggedChargeId: number | null = null;
let pointerDownPos = { x: 0, y: 0 };

// Test charge kinematics
const testPos = { x: -1.5, z: 2.2 };
const testVel = { x: 0, z: 0 };
let testTime = 0;
let lastTestSampleTime = -1;
let testTrailPoints: THREE.Vector3[] = [];
let lastChartRefreshMs = 0;

// Chart.js
let chartInstance: Chart | null = null;

// Reusable Three.js scratch objects
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();

// ---------- Helpers ----------
function createThickArrow(colorHex: number, radius = 0.06) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 1, 10),
    mat,
  );
  const head = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 2.5, 0.34, 12),
    mat,
  );
  group.add(shaft, head);
  group.visible = false;
  return { group, shaft, head };
}

function updateThickArrow(
  arrow: { group: THREE.Group; shaft: THREE.Mesh; head: THREE.Mesh },
  origin: THREE.Vector3,
  dx: number,
  dy: number,
  dz: number,
  scale = 1,
  minLen = 0.08,
  maxLen = 3.2,
) {
  const rawLen = Math.hypot(dx, dy, dz) * scale;
  if (rawLen < minLen) {
    arrow.group.visible = false;
    return;
  }
  const len = Math.min(maxLen, rawLen);
  const headLen = Math.min(0.34, len * 0.42);
  const shaftLen = Math.max(0.05, len - headLen);

  arrow.group.visible = true;
  arrow.group.position.copy(origin);
  _dir.set(dx, dy, dz).normalize();
  arrow.group.quaternion.setFromUnitVectors(_up, _dir);

  arrow.shaft.scale.set(1, shaftLen, 1);
  arrow.shaft.position.set(0, shaftLen * 0.5, 0);
  arrow.head.scale.set(1, headLen / 0.34, 1);
  arrow.head.position.set(0, shaftLen + headLen * 0.5, 0);
}

function createChargeLabelSprite(q: number): THREE.Sprite {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.font = "bold 76px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 8;
  ctx.fillText(q > 0 ? "+" : q < 0 ? "−" : "0", 64, 68);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    depthTest: false,
    transparent: true,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.65, 0.65, 1);
  sprite.renderOrder = 10;
  return sprite;
}

// ---------- Scene Rebuilds ----------
function rebuildChargeMeshes() {
  if (!chargeGroup) return;

  // Dispose previous sprites/materials inside chargeGroup
  while (chargeGroup.children.length > 0) {
    const child = chargeGroup.children[0]!;
    chargeGroup.remove(child);
    child.traverse((obj) => {
      if (obj instanceof THREE.Sprite) {
        obj.material.map?.dispose();
        obj.material.dispose();
      }
    });
  }
  chargeMeshMap.clear();

  for (const c of charges.value) {
    const mat =
      c.q > 0 ? sharedPosMat : c.q < 0 ? sharedNegMat : sharedNeutralMat;
    const mesh = new THREE.Mesh(sharedChargeGeo, mat);
    const scale = 0.72 + Math.min(8, Math.abs(c.q)) * 0.085;
    mesh.scale.setScalar(scale);
    const h = surfaceHeightAt(c.x, c.z);
    mesh.position.set(c.x, h + 0.05, c.z);
    mesh.userData = { chargeId: c.id };

    const label = createChargeLabelSprite(c.q);
    label.position.set(0, 0.0, 0);
    mesh.add(label);

    chargeGroup.add(mesh);
    chargeMeshMap.set(c.id, mesh);
  }

  updateSelectionRing();
}

function updateChargePositionsAndHeights() {
  for (const c of charges.value) {
    const mesh = chargeMeshMap.get(c.id);
    if (!mesh) continue;
    const h = surfaceHeightAt(c.x, c.z);
    mesh.position.set(c.x, h + 0.05, c.z);
  }
  updateSelectionRing();
}

function updateSelectionRing() {
  if (!selectionRing) return;
  const sel = selectedCharge.value;
  if (!sel) {
    selectionRing.visible = false;
    return;
  }
  const mesh = chargeMeshMap.get(sel.id);
  const scale = mesh ? mesh.scale.x : 1;
  selectionRing.visible = true;
  selectionRing.position.set(
    sel.x,
    surfaceHeightAt(sel.x, sel.z) + 0.05,
    sel.z,
  );
  selectionRing.scale.setScalar(scale * 1.18);
}

function updatePotentialSurfaceAndTexture() {
  if (!fieldSurfaceMesh || !equipCtx || !equipTexture) return;

  // 1. Update vertex heights of the plane (rotated -PI/2 around X)
  const geo = fieldSurfaceMesh.geometry as THREE.PlaneGeometry;
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    // Because PlaneGeometry is rotated -PI/2 around X, local Y maps to -world Z
    const localY = posAttr.getY(i);
    const wz = -localY;
    posAttr.setZ(i, showSurface.value ? surfaceHeightAt(vx, wz) : 0);
  }
  posAttr.needsUpdate = true;
  geo.computeVertexNormals();

  if (fieldSurfaceWire) {
    fieldSurfaceWire.visible = showSurface.value;
  }
  if (baseGridHelper) {
    baseGridHelper.position.y = showSurface.value ? -SURFACE_MAX_HEIGHT - 0.15 : -0.02;
  }

  // 2. Render color-mapped equipotential contours texture
  const size = FIELD_HALF_SIZE * 2;
  const imgData = equipCtx.createImageData(TEX_RES, TEX_RES);
  const data = imgData.data;

  // Precompute V grid for crisp isoline gradient detection
  const vGrid = new Float32Array(TEX_RES * TEX_RES);
  for (let py = 0; py < TEX_RES; py++) {
    // Canvas y=0 corresponds to UV v=1 -> local Y = +size/2 -> world Z = -size/2
    const wz = -FIELD_HALF_SIZE + (py / (TEX_RES - 1)) * size;
    for (let px = 0; px < TEX_RES; px++) {
      const wx = -FIELD_HALF_SIZE + (px / (TEX_RES - 1)) * size;
      vGrid[py * TEX_RES + px] = evalFieldAndPotential(wx, wz, 0.28).v;
    }
  }

  const dV = Math.max(0.5, contourStep.value);
  for (let py = 0; py < TEX_RES; py++) {
    for (let px = 0; px < TEX_RES; px++) {
      const idx = py * TEX_RES + px;
      const pIdx = idx * 4;

      if (!showEquipotential.value && !showSurface.value) {
        data[pIdx] = 11;
        data[pIdx + 1] = 23;
        data[pIdx + 2] = 46;
        data[pIdx + 3] = 200;
        continue;
      }

      const v = vGrid[idx]!;
      const vNorm = Math.tanh(v / SURFACE_V_CLAMP);
      let [r, g, b] = samplePotentialColor(vNorm);

      // Draw anti-aliased equipotential contour lines
      if (showEquipotential.value && charges.value.length > 0) {
        const vxR = px < TEX_RES - 1 ? vGrid[idx + 1]! : v;
        const vxL = px > 0 ? vGrid[idx - 1]! : v;
        const vzD = py < TEX_RES - 1 ? vGrid[idx + TEX_RES]! : v;
        const vzU = py > 0 ? vGrid[idx - TEX_RES]! : v;
        const grad = Math.hypot((vxR - vxL) * 0.5, (vzD - vzU) * 0.5);

        const scaled = v / dV;
        const distToLine = Math.abs(scaled - Math.round(scaled));
        const pxDist = grad > 1e-4 ? (distToLine * dV) / grad : 99;

        // Emphasize V = 0 line slightly brighter
        const isZeroLine = Math.abs(Math.round(scaled)) === 0;
        const lineAlpha =
          pxDist < 1.15 ? Math.max(0, 1 - pxDist / 1.15) : 0;
        if (lineAlpha > 0 && Math.abs(v) < 85) {
          const lr = isZeroLine ? 248 : 226;
          const lg = isZeroLine ? 250 : 232;
          const lb = isZeroLine ? 252 : 240;
          const mix = lineAlpha * (isZeroLine ? 0.72 : 0.62);
          r = Math.round(r * (1 - mix) + lr * mix);
          g = Math.round(g * (1 - mix) + lg * mix);
          b = Math.round(b * (1 - mix) + lb * mix);
        }
      }

      data[pIdx] = r;
      data[pIdx + 1] = g;
      data[pIdx + 2] = b;
      data[pIdx + 3] = showSurface.value ? 236 : showEquipotential.value ? 215 : 185;
    }
  }

  equipCtx.putImageData(imgData, 0, 0);
  equipTexture.needsUpdate = true;

  const mat = fieldSurfaceMesh.material as THREE.MeshStandardMaterial;
  mat.roughness = showSurface.value ? 0.42 : 0.9;
  mat.metalness = showSurface.value ? 0.08 : 0.0;
  mat.opacity = showSurface.value ? 0.92 : showEquipotential.value ? 0.88 : 0.65;
  mat.needsUpdate = true;
}

function rebuildVectorField() {
  if (!vectorShaftsInst || !vectorHeadsInst) return;
  const visible = showVectors.value && charges.value.length > 0;
  vectorShaftsInst.visible = visible;
  vectorHeadsInst.visible = visible;
  if (!visible) return;

  const step = (FIELD_HALF_SIZE * 2 - 2.0) / (VECTOR_GRID_N - 1);
  const start = -FIELD_HALF_SIZE + 1.0;
  let count = 0;

  for (let iz = 0; iz < VECTOR_GRID_N; iz++) {
    const z = start + iz * step;
    for (let ix = 0; ix < VECTOR_GRID_N; ix++) {
      const x = start + ix * step;

      // Skip arrows sitting right on top of a charge sphere
      let tooClose = false;
      for (const c of charges.value) {
        if (Math.hypot(x - c.x, z - c.z) < 0.72) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const { ex, ez } = evalFieldAndPotential(x, z, 0.25);
      const mag = Math.hypot(ex, ez);
      if (mag < 0.05) continue;

      // Log-scaled length so weak outer vectors stay visible without exploding near charges
      const logNorm = Math.min(1, Math.log1p(mag * 0.45) / Math.log1p(18));
      const len = 0.26 + logNorm * 0.78;
      const headLen = Math.min(0.24, len * 0.42);
      const shaftLen = Math.max(0.05, len - headLen);

      const yBase = surfaceHeightAt(x, z) + 0.14;
      _dir.set(ex / mag, 0, ez / mag);

      // Compute slight slope angle if terrain is on so arrow hugs the surface
      if (showSurface.value) {
        const h1 = surfaceHeightAt(x + _dir.x * 0.15, z + _dir.z * 0.15);
        const h0 = surfaceHeightAt(x - _dir.x * 0.15, z - _dir.z * 0.15);
        const slopeY = (h1 - h0) / 0.3;
        _dir.set(_dir.x, slopeY * 0.4, _dir.z).normalize();
      }

      // Color gradient: cool teal (weak) -> amber -> bright coral (strong)
      if (logNorm < 0.5) {
        _color.setRGB(
          0.22 + (0.98 - 0.22) * (logNorm * 2),
          0.74 + (0.75 - 0.74) * (logNorm * 2),
          0.97 + (0.14 - 0.97) * (logNorm * 2),
        );
      } else {
        const u = (logNorm - 0.5) * 2;
        _color.setRGB(
          0.98 + (0.98 - 0.98) * u,
          0.75 + (0.35 - 0.75) * u,
          0.14 + (0.35 - 0.14) * u,
        );
      }

      // Shaft transform
      _dummy.position.set(
        x + _dir.x * shaftLen * 0.5,
        yBase + _dir.y * shaftLen * 0.5,
        z + _dir.z * shaftLen * 0.5,
      );
      _dummy.quaternion.setFromUnitVectors(_up, _dir);
      _dummy.scale.set(1, shaftLen, 1);
      _dummy.updateMatrix();
      vectorShaftsInst.setMatrixAt(count, _dummy.matrix);
      vectorShaftsInst.setColorAt(count, _color);

      // Head transform
      _dummy.position.set(
        x + _dir.x * (shaftLen + headLen * 0.5),
        yBase + _dir.y * (shaftLen + headLen * 0.5),
        z + _dir.z * (shaftLen + headLen * 0.5),
      );
      _dummy.scale.set(1, headLen / 0.24, 1);
      _dummy.updateMatrix();
      vectorHeadsInst.setMatrixAt(count, _dummy.matrix);
      vectorHeadsInst.setColorAt(count, _color);

      count++;
    }
  }

  vectorShaftsInst.count = count;
  vectorHeadsInst.count = count;
  vectorShaftsInst.instanceMatrix.needsUpdate = true;
  vectorHeadsInst.instanceMatrix.needsUpdate = true;
  if (vectorShaftsInst.instanceColor) vectorShaftsInst.instanceColor.needsUpdate = true;
  if (vectorHeadsInst.instanceColor) vectorHeadsInst.instanceColor.needsUpdate = true;
}

function rebuildFieldLines() {
  if (!fieldLinesGroup) return;

  // Clear and dispose line geometries (shared materials remain alive)
  while (fieldLinesGroup.children.length > 0) {
    const child = fieldLinesGroup.children[0]!;
    fieldLinesGroup.remove(child);
    if (child instanceof THREE.Line) {
      child.geometry.dispose();
    }
  }

  if (!showFieldLines.value || charges.value.length === 0) return;

  const totalAbsQ = charges.value.reduce((acc, c) => acc + Math.abs(c.q), 0);
  const maxLinesBudget = 110;
  const ds = 0.16;
  const maxSteps = 180;
  const yLift = showSurface.value ? 0.18 : 0.08;

  const traceFromCharge = (src: ChargeItem, dir: 1 | -1, nSeeds: number) => {
    for (let s = 0; s < nSeeds; s++) {
      const ang = (s / nSeeds) * Math.PI * 2 + 0.17;
      let cx = src.x + Math.cos(ang) * (CHARGE_RADIUS + 0.08);
      let cz = src.z + Math.sin(ang) * (CHARGE_RADIUS + 0.08);

      const pts: THREE.Vector3[] = [];
      pts.push(new THREE.Vector3(cx, surfaceHeightAt(cx, cz) + yLift, cz));

      let valid = true;
      for (let step = 0; step < maxSteps; step++) {
        const next = rk4UnitFieldStep(cx, cz, ds, dir);
        if (!next) break;
        cx = next[0];
        cz = next[1];

        if (Math.abs(cx) > FIELD_HALF_SIZE - 0.1 || Math.abs(cz) > FIELD_HALF_SIZE - 0.1) {
          pts.push(new THREE.Vector3(cx, surfaceHeightAt(cx, cz) + yLift, cz));
          break;
        }

        // Stop if absorbed into any opposite charge (or any other charge)
        let hitCharge = false;
        for (const c of charges.value) {
          if (Math.hypot(cx - c.x, cz - c.z) < CHARGE_RADIUS * 0.92) {
            hitCharge = true;
            if (dir === -1 && c.q > 0 && c.id !== src.id) {
              // Avoid duplicating lines that already start from positive charges
              valid = false;
            }
            pts.push(new THREE.Vector3(cx, surfaceHeightAt(cx, cz) + yLift, cz));
            break;
          }
        }
        if (hitCharge) break;
        pts.push(new THREE.Vector3(cx, surfaceHeightAt(cx, cz) + yLift, cz));
      }

      if (!valid || pts.length < 4) continue;

      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(geo, fieldLineMat);
      fieldLinesGroup!.add(line);

      // Add directional arrow cone(s) pointing along +E
      const arrowIndices: number[] = [];
      if (pts.length > 18) arrowIndices.push(Math.floor(pts.length * 0.35));
      if (pts.length > 48) arrowIndices.push(Math.floor(pts.length * 0.7));
      for (const idx of arrowIndices) {
        const pA = pts[Math.max(0, idx - 1)]!;
        const pB = pts[Math.min(pts.length - 1, idx + 1)]!;
        const tangent = new THREE.Vector3().subVectors(pB, pA);
        if (dir === -1) tangent.negate();
        if (tangent.lengthSq() < 1e-6) continue;
        tangent.normalize();
        const cone = new THREE.Mesh(lineArrowGeo, lineArrowMat);
        cone.position.copy(pts[idx]!);
        cone.quaternion.setFromUnitVectors(_up, tangent);
        fieldLinesGroup!.add(cone);
      }
    }
  };

  for (const c of charges.value) {
    if (Math.abs(c.q) < 0.1) continue;
    const rawSeeds = Math.round(
      Math.max(4, Math.min(14, (Math.abs(c.q) / Math.max(1, totalAbsQ)) * maxLinesBudget)),
    );
    const nSeeds = charges.value.length <= 2 ? Math.min(14, Math.max(8, Math.round(Math.abs(c.q) * 2.5))) : rawSeeds;
    if (c.q > 0) {
      traceFromCharge(c, 1, nSeeds);
    } else {
      // Trace backwards from negative charges to cover unmatched sink lines
      traceFromCharge(c, -1, nSeeds);
    }
  }
}

function updateProbeVisuals() {
  if (!probeGroup || !probeArrow) return;
  const h = surfaceHeightAt(probe.x, probe.z);
  probeGroup.position.set(probe.x, h + 0.12, probe.z);
  const { ex, ez } = evalFieldAndPotential(probe.x, probe.z, 0.2);
  const mag = Math.hypot(ex, ez);
  const visualScale = mag > 0.05 ? Math.min(2.6, 0.35 + Math.log1p(mag * 0.6) * 0.65) / mag : 0;
  updateThickArrow(
    probeArrow,
    new THREE.Vector3(probe.x, h + 0.16, probe.z),
    ex,
    0,
    ez,
    visualScale,
    0.05,
    2.6,
  );
}

function rebuildAllFieldVisuals() {
  updatePotentialSurfaceAndTexture();
  updateChargePositionsAndHeights();
  rebuildVectorField();
  rebuildFieldLines();
  updateProbeVisuals();
  updateTestVisuals();
  if (chartMode.value === "profile") {
    updateChart();
  }
}

// ---------- Presets & Charge Editing ----------
function applyPreset(id: PresetId) {
  activePreset.value = id;
  placementMode.value = "none";
  nextChargeId = 1;
  const make = (x: number, z: number, q: number): ChargeItem => ({
    id: nextChargeId++,
    x,
    z,
    q,
  });

  if (id === "dipole") {
    charges.value = [make(-2.6, 0, 4), make(2.6, 0, -4)];
    probe.x = 0;
    probe.z = 2.0;
  } else if (id === "like") {
    charges.value = [make(-2.6, 0, 4), make(2.6, 0, 4)];
    probe.x = 0;
    probe.z = 1.6;
  } else if (id === "plates") {
    const arr: ChargeItem[] = [];
    for (let i = -3; i <= 3; i++) {
      arr.push(make(-3.2, i * 0.95, 2));
      arr.push(make(3.2, i * 0.95, -2));
    }
    charges.value = arr;
    probe.x = 0;
    probe.z = 0;
  } else if (id === "quadrupole") {
    charges.value = [
      make(-2.4, -2.4, 4),
      make(2.4, -2.4, -4),
      make(2.4, 2.4, 4),
      make(-2.4, 2.4, -4),
    ];
    probe.x = 0;
    probe.z = 2.4;
  } else {
    charges.value = [make(0, 0, 5)];
    probe.x = 2.6;
    probe.z = 0;
  }

  selectedChargeId.value = charges.value[0]?.id ?? null;
  clearTestCharge();
  rebuildChargeMeshes();
  rebuildAllFieldVisuals();
}

function togglePlacementMode(mode: PlacementMode) {
  placementMode.value = placementMode.value === mode ? "none" : mode;
}

function addChargeAt(x: number, z: number, q: number) {
  if (charges.value.length >= MAX_CHARGES) return;
  const cx = Math.max(-FIELD_HALF_SIZE + 0.8, Math.min(FIELD_HALF_SIZE - 0.8, x));
  const cz = Math.max(-FIELD_HALF_SIZE + 0.8, Math.min(FIELD_HALF_SIZE - 0.8, z));
  const item: ChargeItem = {
    id: nextChargeId++,
    x: Math.round(cx * 10) / 10,
    z: Math.round(cz * 10) / 10,
    q,
  };
  charges.value.push(item);
  selectedChargeId.value = item.id;
  rebuildChargeMeshes();
  rebuildAllFieldVisuals();
}

function quickAddCharge(q: number) {
  const angle = Math.random() * Math.PI * 2;
  const r = 1.6 + Math.random() * 2.5;
  addChargeAt(Math.cos(angle) * r, Math.sin(angle) * r, q);
}

function clearAllCharges() {
  charges.value = [];
  selectedChargeId.value = null;
  clearTestCharge();
  rebuildChargeMeshes();
  rebuildAllFieldVisuals();
}

function onSelectedChargeInput(e: Event) {
  const target = e.target as HTMLInputElement;
  const val = parseFloat(target.value);
  const sel = selectedCharge.value;
  if (!sel || Number.isNaN(val)) return;
  sel.q = val;
  rebuildChargeMeshes();
  rebuildAllFieldVisuals();
}

function flipSelectedChargeSign() {
  const sel = selectedCharge.value;
  if (!sel) return;
  sel.q = -sel.q;
  rebuildChargeMeshes();
  rebuildAllFieldVisuals();
}

function deleteSelectedCharge() {
  if (selectedChargeId.value === null) return;
  charges.value = charges.value.filter((c) => c.id !== selectedChargeId.value);
  selectedChargeId.value = charges.value[0]?.id ?? null;
  rebuildChargeMeshes();
  rebuildAllFieldVisuals();
}

// ---------- Test Charge Dynamics ----------
function startTestChargeAt(x: number, z: number) {
  const rad = (testParams.angleDeg * Math.PI) / 180;
  testPos.x = x;
  testPos.z = z;
  testVel.x = Math.cos(rad) * testParams.v0;
  testVel.z = Math.sin(rad) * testParams.v0;
  testTime = 0;
  lastTestSampleTime = -1;
  testTrailPoints = [
    new THREE.Vector3(x, surfaceHeightAt(x, z) + 0.24, z),
  ];
  testHistory.value = [];
  testState.value = "running";
  recordTestSample();
  updateTestVisuals();
  chartMode.value = "energy";
  updateChart();
}

function launchTestCharge() {
  startTestChargeAt(probe.x, probe.z);
}

function toggleTestPause() {
  if (testState.value === "running") {
    testState.value = "paused";
  } else if (testState.value === "paused") {
    testState.value = "running";
  }
}

function clearTestCharge() {
  testState.value = "idle";
  testTrailPoints = [];
  testHistory.value = [];
  testTime = 0;
  lastTestSampleTime = -1;
  testReadout.x = "0.00";
  testReadout.z = "0.00";
  testReadout.speed = "0.00";
  testReadout.fMag = "0.00";
  testReadout.ke = "0.00";
  testReadout.pe = "0.00";
  testReadout.totalE = "0.00";
  updateTestVisuals();
  if (chartMode.value === "energy") {
    updateChart();
  }
}

function testAccelAt(x: number, z: number, vx: number, vz: number) {
  const { ex, ez } = evalFieldAndPotential(x, z, TEST_SOFTENING);
  const fx = testParams.q0 * ex;
  const fz = testParams.q0 * ez;
  return {
    ax: fx / TEST_MASS_NG - testParams.damping * vx,
    az: fz / TEST_MASS_NG - testParams.damping * vz,
    fx,
    fz,
  };
}

function stepTestCharge(dt: number) {
  const substeps = 6;
  const h = dt / substeps;

  for (let s = 0; s < substeps; s++) {
    // RK4 integration for position & velocity
    const a1 = testAccelAt(testPos.x, testPos.z, testVel.x, testVel.z);
    const k1x = testVel.x;
    const k1z = testVel.z;

    const v2x = testVel.x + 0.5 * h * a1.ax;
    const v2z = testVel.z + 0.5 * h * a1.az;
    const a2 = testAccelAt(
      testPos.x + 0.5 * h * k1x,
      testPos.z + 0.5 * h * k1z,
      v2x,
      v2z,
    );

    const v3x = testVel.x + 0.5 * h * a2.ax;
    const v3z = testVel.z + 0.5 * h * a2.az;
    const a3 = testAccelAt(
      testPos.x + 0.5 * h * v2x,
      testPos.z + 0.5 * h * v2z,
      v3x,
      v3z,
    );

    const v4x = testVel.x + h * a3.ax;
    const v4z = testVel.z + h * a3.az;
    const a4 = testAccelAt(
      testPos.x + h * v3x,
      testPos.z + h * v3z,
      v4x,
      v4z,
    );

    testPos.x += (h / 6) * (k1x + 2 * v2x + 2 * v3x + v4x);
    testPos.z += (h / 6) * (k1z + 2 * v2z + 2 * v3z + v4z);
    testVel.x += (h / 6) * (a1.ax + 2 * a2.ax + 2 * a3.ax + a4.ax);
    testVel.z += (h / 6) * (a1.az + 2 * a2.az + 2 * a3.az + a4.az);
    testTime += h;

    // Boundary check
    if (
      Math.abs(testPos.x) > FIELD_HALF_SIZE + 0.2 ||
      Math.abs(testPos.z) > FIELD_HALF_SIZE + 0.2
    ) {
      testState.value = "exited";
      break;
    }

    // Check capture by opposite-sign charge
    for (const c of charges.value) {
      const dist = Math.hypot(testPos.x - c.x, testPos.z - c.z);
      if (dist < TEST_CAPTURE_RADIUS && c.q * testParams.q0 < 0) {
        testState.value = "captured";
        break;
      }
    }
    if (testState.value !== "running") break;
  }

  const pt = new THREE.Vector3(
    testPos.x,
    surfaceHeightAt(testPos.x, testPos.z) + 0.24,
    testPos.z,
  );
  const last = testTrailPoints[testTrailPoints.length - 1];
  if (!last || last.distanceToSquared(pt) > 0.008) {
    testTrailPoints.push(pt);
    if (testTrailPoints.length > MAX_TEST_TRAIL) {
      testTrailPoints.shift();
    }
  }

  if (testTime - lastTestSampleTime >= 0.05) {
    recordTestSample();
  }
}

function recordTestSample() {
  lastTestSampleTime = testTime;
  const { ex, ez, v } = evalFieldAndPotential(testPos.x, testPos.z, TEST_SOFTENING);
  const speed = Math.hypot(testVel.x, testVel.z);
  const fMag = Math.abs(testParams.q0) * Math.hypot(ex, ez);
  const ke = 0.5 * TEST_MASS_NG * speed * speed;
  const pe = testParams.q0 * v;
  const totalE = ke + pe;

  testReadout.x = testPos.x.toFixed(2);
  testReadout.z = testPos.z.toFixed(2);
  testReadout.speed = speed.toFixed(2);
  testReadout.fMag = fMag.toFixed(2);
  testReadout.ke = ke.toFixed(2);
  testReadout.pe = pe.toFixed(2);
  testReadout.totalE = totalE.toFixed(2);

  testHistory.value.push({
    t: testTime,
    x: testPos.x,
    z: testPos.z,
    speed,
    fMag,
    ke,
    pe,
    totalE,
  });
  if (testHistory.value.length > MAX_TEST_HISTORY) {
    testHistory.value.shift();
  }
}

function updateTestVisuals() {
  if (!testGroup || !testMesh || !testHalo || !testTrailLine || !testForceArrow || !testVelArrow) {
    return;
  }

  const active = testState.value !== "idle";
  testGroup.visible = active;
  testTrailLine.visible = testTrailPoints.length > 1;

  if (testTrailPoints.length > 1) {
    // Re-project trail Y onto current surface height if terrain toggled
    const yOff = 0.24;
    const pts = testTrailPoints.map(
      (p) => new THREE.Vector3(p.x, surfaceHeightAt(p.x, p.z) + yOff, p.z),
    );
    testTrailLine.geometry.dispose();
    testTrailLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
  }

  if (!active) {
    testForceArrow.group.visible = false;
    testVelArrow.group.visible = false;
    return;
  }

  const h = surfaceHeightAt(testPos.x, testPos.z) + 0.26;
  testGroup.position.set(testPos.x, h, testPos.z);

  const isPos = testParams.q0 >= 0;
  const mat = testMesh.material as THREE.MeshStandardMaterial;
  mat.color.setHex(isPos ? 0xfb7185 : 0x38bdf8);
  mat.emissive.setHex(isPos ? 0xe11d48 : 0x0284c7);
  const hMat = testHalo.material as THREE.MeshBasicMaterial;
  hMat.color.setHex(isPos ? 0xfda4af : 0x7dd3fc);

  const { ex, ez } = evalFieldAndPotential(testPos.x, testPos.z, TEST_SOFTENING);
  const fx = testParams.q0 * ex;
  const fz = testParams.q0 * ez;
  const origin = new THREE.Vector3(testPos.x, h, testPos.z);
  updateThickArrow(testForceArrow, origin, fx, 0, fz, 0.22, 0.08, 2.8);
  updateThickArrow(testVelArrow, origin, testVel.x, 0, testVel.z, 0.45, 0.08, 2.6);
}

// ---------- Chart.js ----------
function buildChart() {
  if (!chartCanvasRef.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  const ctx = chartCanvasRef.value.getContext("2d");
  if (!ctx) return;

  if (chartMode.value === "profile") {
    chartInstance = new Chart(ctx, {
      type: "line",
      data: {
        labels: [],
        datasets: [
          {
            label: "V(x) [V]",
            data: [],
            borderColor: "#f43f5e",
            backgroundColor: "rgba(244, 63, 94, 0.14)",
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.2,
            yAxisID: "yV",
          },
          {
            label: "|E(x)| [V/m]",
            data: [],
            borderColor: "#fbbf24",
            backgroundColor: "rgba(251, 191, 36, 0.1)",
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.2,
            yAxisID: "yE",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { labels: { boxWidth: 10, font: { size: 10 } } },
        },
        scales: {
          x: {
            title: { display: true, text: ui.value.axisX, font: { size: 10 } },
            ticks: { maxTicksLimit: 7, font: { size: 9 } },
          },
          yV: {
            type: "linear",
            position: "left",
            title: { display: true, text: ui.value.axisV, font: { size: 10 }, color: "#f43f5e" },
            ticks: { font: { size: 9 }, maxTicksLimit: 6 },
          },
          yE: {
            type: "linear",
            position: "right",
            grid: { drawOnChartArea: false },
            title: { display: true, text: ui.value.axisE, font: { size: 10 }, color: "#fbbf24" },
            ticks: { font: { size: 9 }, maxTicksLimit: 6 },
            min: 0,
          },
        },
      },
    });
  } else {
    chartInstance = new Chart(ctx, {
      type: "line",
      data: {
        labels: [],
        datasets: [
          {
            label: "K [nJ]",
            data: [],
            borderColor: "#10b981",
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.15,
          },
          {
            label: "U [nJ]",
            data: [],
            borderColor: "#38bdf8",
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.15,
          },
          {
            label: "E_tot [nJ]",
            data: [],
            borderColor: "#f8fafc",
            borderDash: [5, 4],
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.15,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { labels: { boxWidth: 10, font: { size: 10 } } },
        },
        scales: {
          x: {
            title: { display: true, text: ui.value.axisTime, font: { size: 10 } },
            ticks: { maxTicksLimit: 6, font: { size: 9 } },
          },
          y: {
            title: { display: true, text: ui.value.axisEnergy, font: { size: 10 } },
            ticks: { font: { size: 9 }, maxTicksLimit: 6 },
          },
        },
      },
    });
  }

  updateChart();
}

function updateChart() {
  if (!chartInstance) return;

  if (chartMode.value === "profile") {
    const labels: string[] = [];
    const vData: number[] = [];
    const eData: number[] = [];
    const minX = -FIELD_HALF_SIZE;
    const maxX = FIELD_HALF_SIZE;
    for (let i = 0; i < PROFILE_SAMPLES; i++) {
      const x = minX + (i / (PROFILE_SAMPLES - 1)) * (maxX - minX);
      const { ex, ez, v } = evalFieldAndPotential(x, probe.z, 0.35);
      labels.push(x.toFixed(1));
      vData.push(Math.max(-60, Math.min(60, Number(v.toFixed(2)))));
      eData.push(Math.min(60, Number(Math.hypot(ex, ez).toFixed(2))));
    }
    chartInstance.data.labels = labels;
    chartInstance.data.datasets[0]!.data = vData;
    chartInstance.data.datasets[1]!.data = eData;
  } else {
    const hist = testHistory.value;
    chartInstance.data.labels = hist.map((s) => s.t.toFixed(2));
    chartInstance.data.datasets[0]!.data = hist.map((s) => Number(s.ke.toFixed(3)));
    chartInstance.data.datasets[1]!.data = hist.map((s) => Number(s.pe.toFixed(3)));
    chartInstance.data.datasets[2]!.data = hist.map((s) => Number(s.totalE.toFixed(3)));
  }

  chartInstance.update("none");
}

function exportCsv() {
  if (!import.meta.client) return;
  let csv = "";
  let filename = "";

  if (testHistory.value.length > 0) {
    csv = "t_s,x_m,z_m,speed_ms,F_nN,K_nJ,U_nJ,E_tot_nJ\n";
    csv += testHistory.value
      .map(
        (s) =>
          `${s.t.toFixed(3)},${s.x.toFixed(4)},${s.z.toFixed(4)},${s.speed.toFixed(4)},${s.fMag.toFixed(4)},${s.ke.toFixed(4)},${s.pe.toFixed(4)},${s.totalE.toFixed(4)}`,
      )
      .join("\n");
    filename = "electric-field-test-charge.csv";
  } else {
    csv = `x_m,z_m,V_V,Ex_Vm,Ez_Vm,Emag_Vm\n`;
    const rows: string[] = [];
    for (let i = 0; i < PROFILE_SAMPLES; i++) {
      const x = -FIELD_HALF_SIZE + (i / (PROFILE_SAMPLES - 1)) * FIELD_HALF_SIZE * 2;
      const { ex, ez, v } = evalFieldAndPotential(x, probe.z, 0.35);
      rows.push(
        `${x.toFixed(3)},${probe.z.toFixed(3)},${v.toFixed(4)},${ex.toFixed(4)},${ez.toFixed(4)},${Math.hypot(ex, ez).toFixed(4)}`,
      );
    }
    csv += rows.join("\n");
    filename = "electric-field-profile.csv";
  }

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

// ---------- Pointer Raycasting ----------
function updatePointerNDC(e: PointerEvent) {
  if (!canvasRef.value) return;
  const rect = canvasRef.value.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function hitPlaneXZ(): THREE.Vector3 | null {
  if (!camera) return null;
  raycaster.setFromCamera(pointerNDC, camera);
  const out = new THREE.Vector3();
  const ok = raycaster.ray.intersectPlane(dragPlane, out);
  if (!ok) return null;
  out.x = Math.max(-FIELD_HALF_SIZE + 0.5, Math.min(FIELD_HALF_SIZE - 0.5, out.x));
  out.z = Math.max(-FIELD_HALF_SIZE + 0.5, Math.min(FIELD_HALF_SIZE - 0.5, out.z));
  return out;
}

function onPointerDown(e: PointerEvent) {
  if (!camera || !chargeGroup || !probeGroup) return;
  if (e.button !== 0 && e.pointerType === "mouse") return;
  updatePointerNDC(e);
  pointerDownPos = { x: e.clientX, y: e.clientY };

  if (placementMode.value !== "none") {
    const pt = hitPlaneXZ();
    if (pt) {
      if (placementMode.value === "pos") {
        addChargeAt(pt.x, pt.z, 3);
      } else if (placementMode.value === "neg") {
        addChargeAt(pt.x, pt.z, -3);
      } else if (placementMode.value === "test") {
        startTestChargeAt(pt.x, pt.z);
      }
      placementMode.value = "none";
    }
    return;
  }

  raycaster.setFromCamera(pointerNDC, camera);

  // Check charges first
  const chargeHits = raycaster.intersectObjects(chargeGroup.children, false);
  if (chargeHits.length > 0) {
    const id = chargeHits[0]!.object.userData.chargeId as number | undefined;
    if (typeof id === "number") {
      selectedChargeId.value = id;
      draggedChargeId = id;
      draggingKind = "charge";
      updateSelectionRing();
      if (controls) controls.enabled = false;
      canvasRef.value?.setPointerCapture(e.pointerId);
      return;
    }
  }

  // Check probe marker
  const probeHits = raycaster.intersectObjects(probeGroup.children, true);
  if (probeHits.length > 0) {
    draggingKind = "probe";
    if (controls) controls.enabled = false;
    canvasRef.value?.setPointerCapture(e.pointerId);
  }
}

function onPointerMove(e: PointerEvent) {
  if (!camera || !chargeGroup || !probeGroup) return;
  updatePointerNDC(e);

  if (draggingKind === "charge" && draggedChargeId !== null) {
    raycaster.setFromCamera(pointerNDC, camera);
    if (raycaster.ray.intersectPlane(dragPlane, dragHit)) {
      const target = charges.value.find((c) => c.id === draggedChargeId);
      if (target) {
        target.x = Math.max(-FIELD_HALF_SIZE + 0.6, Math.min(FIELD_HALF_SIZE - 0.6, dragHit.x));
        target.z = Math.max(-FIELD_HALF_SIZE + 0.6, Math.min(FIELD_HALF_SIZE - 0.6, dragHit.z));
        rebuildAllFieldVisuals();
      }
    }
    return;
  }

  if (draggingKind === "probe") {
    raycaster.setFromCamera(pointerNDC, camera);
    if (raycaster.ray.intersectPlane(dragPlane, dragHit)) {
      probe.x = Math.max(-FIELD_HALF_SIZE + 0.4, Math.min(FIELD_HALF_SIZE - 0.4, dragHit.x));
      probe.z = Math.max(-FIELD_HALF_SIZE + 0.4, Math.min(FIELD_HALF_SIZE - 0.4, dragHit.z));
      updateProbeVisuals();
      if (chartMode.value === "profile") updateChart();
    }
    return;
  }

  // Hover feedback
  if (placementMode.value === "none") {
    raycaster.setFromCamera(pointerNDC, camera);
    if (raycaster.intersectObjects(chargeGroup.children, false).length > 0) {
      hoveredTarget.value = "charge";
    } else if (raycaster.intersectObjects(probeGroup.children, true).length > 0) {
      hoveredTarget.value = "probe";
    } else {
      hoveredTarget.value = "none";
    }
  }
}

function onPointerUp(e: PointerEvent) {
  if (draggingKind !== "none") {
    const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (draggingKind === "charge" && moved < 3) {
      // Just selected
      updateSelectionRing();
    }
    draggingKind = "none";
    draggedChargeId = null;
    if (controls) controls.enabled = true;
    if (canvasRef.value?.hasPointerCapture(e.pointerId)) {
      canvasRef.value.releasePointerCapture(e.pointerId);
    }
  }
}

// ---------- Resize Logic ----------
function clampSidebarWidth(w: number) {
  const maxAllowed = Math.min(
    MAX_SIDEBAR_WIDTH,
    Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH),
  );
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(maxAllowed, w));
}

const onResize = (e: MouseEvent) => {
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleWindowResize();
};

const stopResize = () => {
  if (!import.meta.client) return;
  window.removeEventListener("mousemove", onResize);
  window.removeEventListener("mouseup", stopResize);
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
};

const startResize = () => {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
  window.addEventListener("mousemove", onResize);
  window.addEventListener("mouseup", stopResize);
};

function handleWindowResize() {
  if (window.innerWidth >= DESKTOP_BREAKPOINT) {
    sidebarWidth.value = clampSidebarWidth(sidebarWidth.value);
  }
  if (!canvasContainer.value || !renderer || !camera) return;
  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  if (chartInstance && (activeMobileTab.value === "chart" || window.innerWidth >= DESKTOP_BREAKPOINT)) {
    chartInstance.resize();
  }
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const baseZ = 14.5;
  const baseY = 12.2;
  controls.target.set(0, 0, 0);
  camera.position.set(0, baseY * (0.85 + 0.15 * aspectScale), Math.min(controls.maxDistance * 0.85, baseZ * aspectScale));
  controls.update();
}

// ---------- Three.js Initialization ----------
function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;
  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07101f);
  scene.fog = new THREE.Fog(0x07101f, 34, 72);

  camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 150);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 5;
  controls.maxDistance = 42;
  resetCameraView();

  // Lighting
  const ambient = new THREE.AmbientLight(0xdbeafe, 0.72);
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
  dirLight.position.set(10, 18, 12);
  const backLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
  backLight.position.set(-12, 8, -10);
  scene.add(ambient, dirLight, backLight);

  // Reference subtle grid below terrain
  baseGridHelper = new THREE.GridHelper(FIELD_HALF_SIZE * 2, 18, 0x334155, 0x1e293b);
  baseGridHelper.position.y = -0.02;
  scene.add(baseGridHelper);

  // Equipotential contour texture canvas
  equipCanvas = document.createElement("canvas");
  equipCanvas.width = TEX_RES;
  equipCanvas.height = TEX_RES;
  equipCtx = equipCanvas.getContext("2d");
  equipTexture = new THREE.CanvasTexture(equipCanvas);
  equipTexture.colorSpace = THREE.SRGBColorSpace;
  equipTexture.anisotropy = 4;

  // Potential height / contour plane
  const surfGeo = new THREE.PlaneGeometry(
    FIELD_HALF_SIZE * 2,
    FIELD_HALF_SIZE * 2,
    SURFACE_SEGMENTS,
    SURFACE_SEGMENTS,
  );
  const surfMat = new THREE.MeshStandardMaterial({
    map: equipTexture,
    transparent: true,
    opacity: 0.88,
    roughness: 0.9,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
  fieldSurfaceMesh = new THREE.Mesh(surfGeo, surfMat);
  fieldSurfaceMesh.rotation.x = -Math.PI / 2;
  scene.add(fieldSurfaceMesh);

  fieldSurfaceWire = new THREE.Mesh(
    surfGeo,
    new THREE.MeshBasicMaterial({
      color: 0x94a3b8,
      wireframe: true,
      transparent: true,
      opacity: 0.08,
    }),
  );
  fieldSurfaceWire.rotation.x = -Math.PI / 2;
  fieldSurfaceWire.position.y = 0.01;
  fieldSurfaceWire.visible = false;
  scene.add(fieldSurfaceWire);

  // Border frame around field plane
  const borderPts = [
    new THREE.Vector3(-FIELD_HALF_SIZE, 0.02, -FIELD_HALF_SIZE),
    new THREE.Vector3(FIELD_HALF_SIZE, 0.02, -FIELD_HALF_SIZE),
    new THREE.Vector3(FIELD_HALF_SIZE, 0.02, FIELD_HALF_SIZE),
    new THREE.Vector3(-FIELD_HALF_SIZE, 0.02, FIELD_HALF_SIZE),
    new THREE.Vector3(-FIELD_HALF_SIZE, 0.02, -FIELD_HALF_SIZE),
  ];
  const borderLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(borderPts),
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 }),
  );
  scene.add(borderLine);

  // Charges group & selection ring
  chargeGroup = new THREE.Group();
  scene.add(chargeGroup);

  selectionRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.05, 12, 36),
    new THREE.MeshBasicMaterial({ color: 0xfef08a }),
  );
  selectionRing.rotation.x = Math.PI / 2;
  selectionRing.visible = false;
  scene.add(selectionRing);

  // Field lines group
  fieldLinesGroup = new THREE.Group();
  scene.add(fieldLinesGroup);

  // Vector field InstancedMesh (max VECTOR_GRID_N^2 arrows)
  const maxArrows = VECTOR_GRID_N * VECTOR_GRID_N;
  const shaftGeo = new THREE.CylinderGeometry(0.032, 0.032, 1, 8);
  const headGeo = new THREE.ConeGeometry(0.095, 0.24, 10);
  const instMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.88,
  });
  vectorShaftsInst = new THREE.InstancedMesh(shaftGeo, instMat, maxArrows);
  vectorHeadsInst = new THREE.InstancedMesh(headGeo, instMat, maxArrows);
  vectorShaftsInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  vectorHeadsInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(vectorShaftsInst, vectorHeadsInst);

  // Probe marker + probe E-field arrow
  probeGroup = new THREE.Group();
  const probeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.055, 12, 28),
    new THREE.MeshBasicMaterial({ color: 0x34d399 }),
  );
  probeRing.rotation.x = Math.PI / 2;
  const probeCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0x6ee7b7 }),
  );
  // Larger invisible hit helper for easy mobile/mouse dragging
  const probeHit = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  probeGroup.add(probeRing, probeCore, probeHit);
  scene.add(probeGroup);

  probeArrow = createThickArrow(0x34d399, 0.052);
  scene.add(probeArrow.group);

  // Test charge sphere, halo, trail, force & velocity arrows
  testGroup = new THREE.Group();
  testMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 24, 24),
    new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xe11d48,
      emissiveIntensity: 0.7,
      roughness: 0.2,
    }),
  );
  testHalo = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 18, 18),
    new THREE.MeshBasicMaterial({
      color: 0xfda4af,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );
  testGroup.add(testMesh, testHalo);
  testGroup.visible = false;
  scene.add(testGroup);

  testTrailLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.92 }),
  );
  scene.add(testTrailLine);

  testForceArrow = createThickArrow(0xf59e0b, 0.048);
  testVelArrow = createThickArrow(0x10b981, 0.045);
  scene.add(testForceArrow.group, testVelArrow.group);

  // Pointer listeners
  renderer.domElement.addEventListener("pointerdown", onPointerDown);
  renderer.domElement.addEventListener("pointermove", onPointerMove);
  renderer.domElement.addEventListener("pointerup", onPointerUp);
  renderer.domElement.addEventListener("pointercancel", onPointerUp);
}

function animate(now: number) {
  animFrameId = requestAnimationFrame(animate);
  const dt = Math.min(0.04, Math.max(0, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  // Subtle pulse on selection ring
  if (selectionRing && selectionRing.visible) {
    const pulse = 1 + Math.sin(now * 0.005) * 0.06;
    const sel = selectedCharge.value;
    const mesh = sel ? chargeMeshMap.get(sel.id) : null;
    selectionRing.scale.setScalar((mesh ? mesh.scale.x : 1) * 1.18 * pulse);
  }

  if (testState.value === "running" && dt > 0) {
    stepTestCharge(dt);
    updateTestVisuals();
    if (chartMode.value === "energy" && now - lastChartRefreshMs >= 80) {
      updateChart();
      lastChartRefreshMs = now;
    }
  }

  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// ---------- Watchers ----------
watch([showFieldLines, showVectors, showEquipotential, showSurface, contourStep], () => {
  rebuildAllFieldVisuals();
});

watch(chartMode, async () => {
  await nextTick();
  buildChart();
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

watch(locale, () => {
  buildChart();
});

onMounted(async () => {
  isClient.value = true;
  await nextTick();

  initThree();
  applyPreset("dipole");
  buildChart();

  window.addEventListener("resize", handleWindowResize);
  lastFrameTime = performance.now();
  animate(lastFrameTime);
});

onBeforeUnmount(() => {
  if (animFrameId !== null) {
    cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }
  stopResize();
  window.removeEventListener("resize", handleWindowResize);

  if (renderer?.domElement) {
    renderer.domElement.removeEventListener("pointerdown", onPointerDown);
    renderer.domElement.removeEventListener("pointermove", onPointerMove);
    renderer.domElement.removeEventListener("pointerup", onPointerUp);
    renderer.domElement.removeEventListener("pointercancel", onPointerUp);
  }

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  controls?.dispose();

  if (equipTexture) {
    equipTexture.dispose();
    equipTexture = null;
  }

  if (scene) {
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).geometry) {
        (obj as THREE.Mesh).geometry.dispose();
      }
      const mat = (obj as THREE.Mesh).material;
      const disposeMat = (m: THREE.Material) => {
        if ("map" in m && m.map instanceof THREE.Texture) {
          m.map.dispose();
        }
        m.dispose();
      };
      if (Array.isArray(mat)) {
        mat.forEach(disposeMat);
      } else if (mat) {
        disposeMat(mat);
      }
    });
  }

  sharedChargeGeo.dispose();
  sharedPosMat.dispose();
  sharedNegMat.dispose();
  sharedNeutralMat.dispose();
  lineArrowGeo.dispose();
  lineArrowMat.dispose();
  fieldLineMat.dispose();

  renderer?.dispose();
});
</script>
