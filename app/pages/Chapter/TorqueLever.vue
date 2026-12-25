<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Seesaw / Lever Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[290px] max-h-[450px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#0b1220]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
        :class="canvasCursorClass"
        @pointerdown="onCanvasPointerDown"
        @pointermove="onCanvasPointerMove"
        @pointerup="onCanvasPointerUp"
        @pointercancel="onCanvasPointerUp"
        @pointerleave="onCanvasPointerLeave"
      ></canvas>

      <!-- Client Loading Placeholder -->
      <div
        v-if="!isClient"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#0b1220] text-slate-200"
      >
        <span class="loading loading-spinner loading-md text-amber-400 mr-2"></span>
        {{ ui.loadingEnv }}
      </div>

      <!-- Top Overlay Bar (HUD + Quick Actions) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact Physics HUD (Top Left) -->
        <div
          class="rounded-xl bg-slate-900/82 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[238px]"
        >
          <div
            class="font-bold text-amber-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon
              name="lucide:scale"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0"
            />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 items-center">
            <span class="text-slate-300">{{ ui.hudState }}</span>
            <span
              class="font-bold px-1.5 py-0.5 rounded text-[9px] sm:text-[11px]"
              :class="equilibriumStatus.badgeClass"
            >
              {{ equilibriumStatus.shortLabel }}
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">τ<sub>net</sub></span>
            <span
              class="font-bold"
              :class="
                isBalanced
                  ? 'text-emerald-300'
                  : netTorque > 0
                    ? 'text-cyan-300'
                    : 'text-rose-300'
              "
            >
              {{ formatSigned(netTorque, 2) }} N·m
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudTilt }}</span>
            <span class="font-semibold text-amber-200">
              {{ formatSigned(tiltAngleDeg, 1) }}°
            </span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-emerald-300">
              <span>+Στ<sub>CCW</sub></span>
              <span>{{ ccwTorqueMag.toFixed(2) }} N·m</span>
            </div>
            <div class="flex justify-between gap-4 text-rose-300">
              <span>−|Στ<sub>CW</sub>|</span>
              <span>{{ cwTorqueMag.toFixed(2) }} N·m</span>
            </div>
            <div class="flex justify-between gap-4 text-sky-300">
              <span>N<sub>fulcrum</sub></span>
              <span>{{ normalForceY.toFixed(1) }} N</span>
            </div>
            <div class="flex justify-between gap-4 text-yellow-300">
              <span>x<sub>CoM</sub> / x<sub>p</sub></span>
              <span>
                {{ centerOfMassX.toFixed(2) }} / {{ fulcrumX.toFixed(2) }} m
              </span>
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
              lockBeam
                ? 'btn-warning border-warning'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="lockBeam ? ui.unlockBeamTitle : ui.lockBeamTitle"
            @click="toggleBeamLock"
          >
            <Icon
              :name="lockBeam ? 'lucide:lock' : 'lucide:unlock'"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
            <span class="hidden sm:inline">{{
              lockBeam ? ui.lockedShort : ui.freeTiltShort
            }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              enableAppliedForce
                ? 'btn-secondary border-secondary'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleAppliedForceTitle"
            @click="enableAppliedForce = !enableAppliedForce"
          >
            <Icon
              name="lucide:move-down-left"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
            <span class="hidden sm:inline">{{ ui.angledForceShort }}</span>
          </button>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-xs sm:btn-sm bg-slate-900/78 text-slate-100 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.levelBeamTitle"
            @click="levelBeam"
          >
            <Icon name="lucide:align-horizontal-space-around" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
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

      <!-- Bottom Overlay Bar (Drag Hint + Legend) -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <div
          class="hidden md:flex items-center gap-1.5 rounded-xl bg-slate-900/78 text-slate-200 backdrop-blur-sm px-2.5 py-1.5 text-[11px] border border-white/10 shadow-lg"
        >
          <Icon name="lucide:hand" class="h-3.5 w-3.5 text-amber-400 shrink-0" />
          <span>{{ ui.dragHint }}</span>
        </div>

        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/78 text-slate-100 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-[11px] font-mono shadow border border-white/10 flex flex-wrap gap-x-2.5 gap-y-0.5 sm:gap-x-3"
        >
          <span v-if="showForceVectors" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-rose-400"></span>
            {{ ui.legendWeight }}
          </span>
          <span v-if="showForceVectors" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-sky-400"></span>
            {{ ui.legendNormal }}
          </span>
          <span v-if="showMomentArms" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
            {{ ui.legendArm }}
          </span>
          <span v-if="enableAppliedForce" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-fuchsia-400"></span>
            F<sub>ext</sub>
          </span>
          <span v-if="showCoM" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-yellow-300"></span>
            {{ ui.legendCom }}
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
                1. 力矩定義與垂直力臂
              </h4>
              <p>
                力矩（Torque）描述力使物體繞支點轉動的效應，等於位置向量與施力向量的外積：
              </p>
              <div
                class="bg-base-200 p-3 rounded-lg my-2 text-center overflow-x-auto"
              >
                <MathLatex
                  formula="\vec{\tau} = \vec{r} \times \vec{F}, \qquad \tau = r F \sin\theta = d_{\perp} F = r F_{\perp}"
                  :inline="false"
                />
              </div>
              <ul class="list-disc ml-6 space-y-1">
                <li>
                  <strong>正負號約定：</strong>依右手定則，逆時針（CCW）為正（<MathLatex
                    formula="+\tau"
                  />），順時針（CW）為負（<MathLatex formula="-\tau" />）。
                </li>
                <li>
                  <strong>垂直力臂：</strong><MathLatex
                    formula="d_{\perp} = |r|\sin\theta"
                  />
                  為支點到「力作用線」的垂直距離，而非沿槓桿的斜距。
                </li>
                <li>
                  <strong>垂直分力：</strong>當外力 <MathLatex
                    formula="\vec{F}"
                  /> 與槓桿夾角為 <MathLatex formula="\theta" /> 時，只有垂直於槓桿的分量
                  <MathLatex formula="F_{\perp} = F\sin\theta" /> 能產生力矩。
                </li>
              </ul>
            </section>

            <section>
              <h4 class="font-bold text-base sm:text-lg text-secondary">
                2. 靜力平衡條件與支點反作用力
              </h4>
              <p>槓桿達到平衡時，必須同時滿足力平衡與力矩平衡：</p>
              <div
                class="bg-base-200 p-3 rounded-lg my-2 text-center overflow-x-auto"
              >
                <MathLatex
                  formula="\sum \tau = 0, \qquad N_y = m_{\text{beam}}g + \sum m_i g - F_{\text{ext},y}"
                  :inline="false"
                />
              </div>
              <p class="text-xs opacity-80">
                註：當無斜向外力作用時，系統平衡（<MathLatex
                  formula="\sum \tau = 0"
                />）等價於<strong>總質心 <MathLatex formula="x_{\text{CoM}}" /> 正好位於支點 <MathLatex formula="x_p" /> 正上方</strong>。且在本模擬採用經典槓桿模型（作用點位於槓桿軸線），兩側力矩同時乘以 <MathLatex formula="\cos\alpha" />，因此平衡時在任意傾角皆保持隨遇平衡。
              </p>
            </section>

            <section>
              <h4 class="font-bold text-base sm:text-lg text-secondary">
                3. 轉動動力學
              </h4>
              <p>當淨力矩不為零時，槓桿依轉動牛頓第二定律產生角加速度（並計入均勻桿平行軸定理轉動慣量）：</p>
              <div
                class="bg-base-200 p-3 rounded-lg my-2 text-center overflow-x-auto"
              >
                <MathLatex
                  formula="I\ddot{\alpha} = \sum\tau - c\dot{\alpha}, \qquad I = \frac{1}{12}m_{\text{beam}}L^2 + m_{\text{beam}}x_p^2 + \sum m_i (x_i - x_p)^2"
                  :inline="false"
                />
              </div>
            </section>

            <section>
              <h4 class="font-bold text-base sm:text-lg text-secondary">
                4. 互動操作說明
              </h4>
              <ul class="list-disc ml-6 space-y-1">
                <li><strong>拖曳砝碼：</strong>直接在 3D 場景中按住砝碼或外力箭頭並左右拖曳，可即時改變位置與力臂。</li>
                <li><strong>選取與編輯：</strong>點擊任一砝碼可選取，再以滑桿微調位置或刪除；空白處拖曳可旋轉視角，滾輪縮放。</li>
                <li><strong>斜向施力：</strong>開啟上方「斜向力」按鈕（或選取「斜向施力」預設），調整角度 <MathLatex formula="\theta" /> 觀察 <MathLatex formula="F_{\perp}" /> 與虛線垂直力臂 <MathLatex formula="d_{\perp}" /> 的即時變化。</li>
              </ul>
            </section>
          </div>

          <div
            v-else
            class="space-y-4 text-sm leading-relaxed overflow-y-auto max-h-[68dvh] pr-2"
          >
            <section>
              <h4 class="font-bold text-base sm:text-lg text-secondary">
                1. Torque &amp; Perpendicular Moment Arm
              </h4>
              <p>
                Torque measures how effectively a force causes rotation about a
                fulcrum, given by the cross product:
              </p>
              <div
                class="bg-base-200 p-3 rounded-lg my-2 text-center overflow-x-auto"
              >
                <MathLatex
                  formula="\vec{\tau} = \vec{r} \times \vec{F}, \qquad \tau = r F \sin\theta = d_{\perp} F = r F_{\perp}"
                  :inline="false"
                />
              </div>
              <ul class="list-disc ml-6 space-y-1">
                <li>
                  <strong>Sign convention:</strong> By the right-hand rule,
                  counter-clockwise (CCW) torque is positive (<MathLatex
                    formula="+\tau"
                  />) and clockwise (CW) torque is negative (<MathLatex
                    formula="-\tau"
                  />).
                </li>
                <li>
                  <strong>Moment arm:</strong>
                  <MathLatex formula="d_{\perp} = |r|\sin\theta" /> is the
                  perpendicular distance from the fulcrum to the force's line of
                  action.
                </li>
                <li>
                  <strong>Perpendicular component:</strong> When an external
                  force <MathLatex formula="\vec{F}" /> makes an angle
                  <MathLatex formula="\theta" /> with the lever arm, only
                  <MathLatex formula="F_{\perp} = F\sin\theta" /> produces
                  torque.
                </li>
              </ul>
            </section>

            <section>
              <h4 class="font-bold text-base sm:text-lg text-secondary">
                2. Static Equilibrium &amp; Fulcrum Reaction
              </h4>
              <p>A rigid lever is in equilibrium when both net torque and net force vanish:</p>
              <div
                class="bg-base-200 p-3 rounded-lg my-2 text-center overflow-x-auto"
              >
                <MathLatex
                  formula="\sum \tau = 0, \qquad N_y = m_{\text{beam}}g + \sum m_i g - F_{\text{ext},y}"
                  :inline="false"
                />
              </div>
              <p class="text-xs opacity-80">
                Note: Without external forces, rotational equilibrium occurs
                precisely when the system <strong>Center of Mass (<MathLatex
                  formula="x_{\text{CoM}}"
                />) aligns directly above the fulcrum (<MathLatex
                  formula="x_p"
                />)</strong>. Because weights act along the beam's centerline axis, both sides scale by <MathLatex formula="\cos\alpha" />, producing true neutral equilibrium when balanced.
              </p>
            </section>

            <section>
              <h4 class="font-bold text-base sm:text-lg text-secondary">
                3. Rotational Dynamics
              </h4>
              <p>
                When unbalanced, the beam tilts smoothly under rotational
                Newton's second law using the parallel-axis theorem for a
                uniform beam:
              </p>
              <div
                class="bg-base-200 p-3 rounded-lg my-2 text-center overflow-x-auto"
              >
                <MathLatex
                  formula="I\ddot{\alpha} = \sum\tau - c\dot{\alpha}, \qquad I = \frac{1}{12}m_{\text{beam}}L^2 + m_{\text{beam}}x_p^2 + \sum m_i (x_i - x_p)^2"
                  :inline="false"
                />
              </div>
            </section>

            <section>
              <h4 class="font-bold text-base sm:text-lg text-secondary">
                4. Controls
              </h4>
              <ul class="list-disc ml-6 space-y-1">
                <li><strong>Drag weights:</strong> Press and drag any cylinder or the external force handle directly along the 3D ruler beam.</li>
                <li><strong>Select &amp; edit:</strong> Click a weight to select it for fine position tuning or removal; drag empty space to orbit and scroll to zoom.</li>
                <li><strong>Angled force:</strong> Toggle the angled force button (or pick the <em>Angled Force</em> preset) and sweep <MathLatex formula="\theta" /> to watch <MathLatex formula="F_{\perp}" /> and the dashed moment arm <MathLatex formula="d_{\perp}" /> update live.</li>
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
            class="h-7 w-7 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0"
          >
            <Icon name="lucide:scale" class="h-4 w-4" />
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
          <Icon name="lucide:bar-chart-3" class="h-3.5 w-3.5" />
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
            <!-- Scenario Presets -->
            <div class="space-y-1.5">
              <div class="text-xs font-semibold text-base-content/75 flex items-center gap-1">
                <Icon name="lucide:sparkles" class="h-3.5 w-3.5 text-amber-500" />
                {{ ui.presetsLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1">
                <button
                  v-for="preset in presetList"
                  :key="preset.id"
                  type="button"
                  class="btn btn-outline btn-xs h-7 lg:h-6 min-h-0 px-1.5 text-[10px] font-medium truncate"
                  :class="activePresetId === preset.id ? 'btn-primary' : ''"
                  @click="applyPreset(preset.id)"
                >
                  {{ preset.label }}
                </button>
              </div>
            </div>

            <div class="divider my-0"></div>

            <!-- Add Weights -->
            <div class="space-y-1.5">
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold text-base-content/75 flex items-center gap-1">
                  <Icon name="lucide:weight" class="h-3.5 w-3.5 text-primary" />
                  {{ ui.addWeightsLabel }}
                </span>
                <span class="text-[10px] font-mono text-base-content/55">
                  {{ weights.length }}/{{ MAX_WEIGHTS }}
                </span>
              </div>
              <div class="grid grid-cols-5 gap-1">
                <button
                  v-for="tier in MASS_TIERS"
                  :key="tier.mass"
                  type="button"
                  class="btn btn-xs h-8 lg:h-7 min-h-0 px-0.5 text-[11px] font-mono font-bold border text-slate-900"
                  :style="{
                    backgroundColor: tier.uiBg,
                    borderColor: tier.uiBorder,
                  }"
                  :disabled="weights.length >= MAX_WEIGHTS"
                  :title="`${ui.addMassHint} ${tier.mass} kg`"
                  @click="addWeight(tier.mass)"
                >
                  {{ tier.mass }}kg
                </button>
              </div>
              <div class="flex items-center justify-between gap-1.5 pt-0.5">
                <label class="text-[11px] text-base-content/70 flex items-center gap-1">
                  <span>{{ ui.snapLabel }}</span>
                </label>
                <select
                  v-model.number="snapStep"
                  class="select select-bordered select-sm lg:select-xs w-28 text-[11px]"
                >
                  <option :value="0">{{ ui.snapContinuous }}</option>
                  <option :value="0.25">0.25 m</option>
                  <option :value="0.5">0.50 m</option>
                </select>
              </div>
            </div>

            <!-- Selected Weight Editor -->
            <div
              v-if="selectedWeight"
              class="rounded-lg bg-base-200/80 border border-primary/40 p-2 space-y-1.5"
            >
              <div class="flex items-center justify-between gap-1">
                <div class="flex items-center gap-1.5 text-xs font-bold">
                  <span
                    class="inline-block h-2.5 w-2.5 rounded-full"
                    :style="{ backgroundColor: getMassTier(selectedWeight.mass).uiBg }"
                  ></span>
                  <span>{{ selectedWeight.label }} ({{ selectedWeight.mass }} kg)</span>
                </div>
                <div class="flex items-center gap-1">
                  <button
                    type="button"
                    class="btn btn-ghost btn-xs h-6 min-h-0 px-1.5 text-error"
                    :title="ui.removeSelected"
                    @click="removeWeight(selectedWeight.id)"
                  >
                    <Icon name="lucide:trash-2" class="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div class="flex justify-between text-[11px] font-mono">
                <span>{{ ui.positionLabel }} (x)</span>
                <span class="font-bold text-primary">
                  {{ formatSigned(selectedWeight.x, 2) }} m
                </span>
              </div>
              <input
                v-model.number="selectedWeight.x"
                type="range"
                :min="-MAX_WEIGHT_X"
                :max="MAX_WEIGHT_X"
                :step="snapStep > 0 ? snapStep : 0.05"
                class="range range-primary range-sm lg:range-xs w-full"
                @input="onManualWeightChange"
              />
              <div class="flex justify-between text-[10px] font-mono text-base-content/65">
                <span>r = x − x<sub>p</sub> = {{ formatSigned(selectedWeight.x - fulcrumX, 2) }} m</span>
                <span>τ = {{ formatSigned(getWeightTorque(selectedWeight), 2) }} N·m</span>
              </div>
            </div>

            <!-- Action Row (Clear / Level) -->
            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                class="btn btn-outline btn-sm lg:btn-xs gap-1"
                @click="levelBeam"
              >
                <Icon name="lucide:align-horizontal-space-around" class="h-3.5 w-3.5" />
                {{ ui.levelBtn }}
              </button>
              <button
                type="button"
                class="btn btn-outline btn-error btn-sm lg:btn-xs gap-1"
                :disabled="weights.length === 0"
                @click="clearWeights"
              >
                <Icon name="lucide:eraser" class="h-3.5 w-3.5" />
                {{ ui.clearBtn }}
              </button>
            </div>

            <div class="divider my-0"></div>

            <!-- Fulcrum Position -->
            <div class="space-y-1">
              <div class="flex justify-between text-xs font-mono">
                <span class="font-sans font-semibold flex items-center gap-1">
                  <Icon name="lucide:triangle" class="h-3.5 w-3.5 text-sky-500" />
                  {{ ui.fulcrumLabel }} (x<sub>p</sub>)
                </span>
                <span class="font-bold text-sky-600 dark:text-sky-400">
                  {{ formatSigned(fulcrumX, 2) }} m
                </span>
              </div>
              <input
                v-model.number="fulcrumX"
                type="range"
                :min="-MAX_FULCRUM_X"
                :max="MAX_FULCRUM_X"
                step="0.05"
                class="range range-info range-sm lg:range-xs w-full"
                @input="activePresetId = ''"
              />
              <div class="flex justify-between gap-1">
                <button
                  type="button"
                  class="btn btn-ghost btn-xs h-5 min-h-0 px-1.5 text-[10px]"
                  @click="fulcrumX = -1.0; activePresetId = ''"
                >
                  −1.0 m
                </button>
                <button
                  type="button"
                  class="btn btn-ghost btn-xs h-5 min-h-0 px-1.5 text-[10px]"
                  @click="fulcrumX = 0.0; activePresetId = ''"
                >
                  0.0 m
                </button>
                <button
                  type="button"
                  class="btn btn-ghost btn-xs h-5 min-h-0 px-1.5 text-[10px]"
                  @click="fulcrumX = 1.0; activePresetId = ''"
                >
                  +1.0 m
                </button>
              </div>
            </div>

            <!-- Beam Mass & Gravity -->
            <div class="space-y-2">
              <label class="label cursor-pointer py-0 justify-between">
                <span class="text-xs font-semibold flex items-center gap-1.5">
                  <Icon name="lucide:ruler" class="h-3.5 w-3.5 text-amber-500" />
                  {{ ui.beamMassToggle }}
                </span>
                <input
                  v-model="useBeamMass"
                  type="checkbox"
                  class="toggle toggle-warning toggle-xs"
                  @change="activePresetId = ''"
                />
              </label>
              <div v-if="useBeamMass" class="space-y-1 pl-1">
                <div class="flex justify-between text-[11px] font-mono">
                  <span class="font-sans text-base-content/70">{{ ui.beamMassLabel }} (m<sub>beam</sub>)</span>
                  <span class="font-bold">{{ beamMass.toFixed(1) }} kg</span>
                </div>
                <input
                  v-model.number="beamMass"
                  type="range"
                  min="1"
                  max="20"
                  step="0.5"
                  class="range range-warning range-sm lg:range-xs w-full"
                  @input="activePresetId = ''"
                />
              </div>

              <div class="space-y-1">
                <div class="flex justify-between text-[11px] font-mono">
                  <span class="font-sans font-semibold text-base-content/80">
                    {{ ui.gravityLabel }} (g)
                  </span>
                  <span class="font-bold">{{ gravity.toFixed(2) }} m/s²</span>
                </div>
                <input
                  v-model.number="gravity"
                  type="range"
                  min="1"
                  max="25"
                  step="0.01"
                  class="range range-sm lg:range-xs w-full"
                />
                <div class="grid grid-cols-4 gap-1">
                  <button
                    v-for="planet in gravityPresets"
                    :key="planet.id"
                    type="button"
                    class="btn btn-xs h-6 min-h-0 px-1 text-[10px]"
                    :class="
                      Math.abs(gravity - planet.g) < 0.05
                        ? 'btn-neutral'
                        : 'btn-ghost border border-base-300'
                    "
                    @click="gravity = planet.g"
                  >
                    {{ planet.label }}
                  </button>
                </div>
              </div>
            </div>

            <div class="divider my-0"></div>

            <!-- Applied Angled Force (sin θ demo) -->
            <div class="space-y-2 rounded-lg bg-base-200/60 p-2 border border-base-300">
              <label class="label cursor-pointer py-0 justify-between">
                <span class="text-xs font-semibold flex items-center gap-1.5">
                  <Icon name="lucide:move-down-left" class="h-3.5 w-3.5 text-fuchsia-500" />
                  {{ ui.appliedForceToggle }}
                </span>
                <input
                  v-model="enableAppliedForce"
                  type="checkbox"
                  class="toggle toggle-secondary toggle-xs"
                />
              </label>

              <template v-if="enableAppliedForce">
                <div class="grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    class="btn btn-xs h-6 min-h-0"
                    :class="appliedForceDir === 'push' ? 'btn-secondary' : 'btn-outline'"
                    @click="appliedForceDir = 'push'"
                  >
                    <Icon name="lucide:arrow-down" class="h-3 w-3" />
                    {{ ui.forcePush }}
                  </button>
                  <button
                    type="button"
                    class="btn btn-xs h-6 min-h-0"
                    :class="appliedForceDir === 'pull' ? 'btn-secondary' : 'btn-outline'"
                    @click="appliedForceDir = 'pull'"
                  >
                    <Icon name="lucide:arrow-up" class="h-3 w-3" />
                    {{ ui.forcePull }}
                  </button>
                </div>

                <div class="space-y-0.5">
                  <div class="flex justify-between text-[11px] font-mono">
                    <span class="font-sans text-base-content/75">{{ ui.forceMagLabel }} (F)</span>
                    <span class="font-bold text-fuchsia-600 dark:text-fuchsia-400">
                      {{ appliedForceN.toFixed(1) }} N
                    </span>
                  </div>
                  <input
                    v-model.number="appliedForceN"
                    type="range"
                    min="0"
                    max="200"
                    step="1"
                    class="range range-secondary range-sm lg:range-xs w-full"
                    @input="activePresetId = ''"
                  />
                </div>

                <div class="space-y-0.5">
                  <div class="flex justify-between text-[11px] font-mono">
                    <span class="font-sans text-base-content/75">{{ ui.forcePosLabel }} (x<sub>F</sub>)</span>
                    <span class="font-bold">{{ formatSigned(appliedForceX, 2) }} m</span>
                  </div>
                  <input
                    v-model.number="appliedForceX"
                    type="range"
                    :min="-MAX_WEIGHT_X"
                    :max="MAX_WEIGHT_X"
                    :step="snapStep > 0 ? snapStep : 0.05"
                    class="range range-secondary range-sm lg:range-xs w-full"
                    @input="activePresetId = ''"
                  />
                </div>

                <div class="space-y-0.5">
                  <div class="flex justify-between text-[11px] font-mono">
                    <span class="font-sans text-base-content/75">{{ ui.forceAngleLabel }} (θ)</span>
                    <span class="font-bold text-amber-600 dark:text-amber-400">
                      {{ appliedForceAngleDeg }}° (sin θ = {{ Math.sin((appliedForceAngleDeg * Math.PI) / 180).toFixed(2) }})
                    </span>
                  </div>
                  <input
                    v-model.number="appliedForceAngleDeg"
                    type="range"
                    min="10"
                    max="170"
                    step="1"
                    class="range range-accent range-sm lg:range-xs w-full"
                    @input="activePresetId = ''"
                  />
                </div>

                <div
                  class="grid grid-cols-2 gap-1 text-[10px] font-mono bg-base-100 rounded p-1.5 border border-base-300"
                >
                  <div>
                    <span class="text-base-content/60">F<sub>⊥</sub>: </span>
                    <span class="font-bold text-emerald-600 dark:text-emerald-400">
                      {{ appliedForceStats.fPerp.toFixed(1) }} N
                    </span>
                  </div>
                  <div>
                    <span class="text-base-content/60">d<sub>⊥</sub>: </span>
                    <span class="font-bold text-emerald-600 dark:text-emerald-400">
                      {{ appliedForceStats.dPerp.toFixed(2) }} m
                    </span>
                  </div>
                  <div class="col-span-2">
                    <span class="text-base-content/60">τ<sub>ext</sub>: </span>
                    <span class="font-bold">
                      {{ formatSigned(appliedForceStats.torque, 2) }} N·m
                    </span>
                  </div>
                </div>
              </template>
            </div>

            <div class="divider my-0"></div>

            <!-- Visual Overlay Toggles -->
            <div class="space-y-1.5 text-xs">
              <div class="font-semibold text-base-content/75 flex items-center gap-1">
                <Icon name="lucide:eye" class="h-3.5 w-3.5" />
                {{ ui.overlaysLabel }}
              </div>
              <div class="grid grid-cols-2 gap-x-2 gap-y-1.5">
                <label class="flex items-center justify-between gap-1 cursor-pointer">
                  <span class="text-[11px] truncate">{{ ui.toggleLockBeam }}</span>
                  <input
                    v-model="lockBeam"
                    type="checkbox"
                    class="checkbox checkbox-warning checkbox-xs"
                    @change="onBeamLockToggle"
                  />
                </label>
                <label class="flex items-center justify-between gap-1 cursor-pointer">
                  <span class="text-[11px] truncate">{{ ui.toggleForces }}</span>
                  <input
                    v-model="showForceVectors"
                    type="checkbox"
                    class="checkbox checkbox-primary checkbox-xs"
                  />
                </label>
                <label class="flex items-center justify-between gap-1 cursor-pointer">
                  <span class="text-[11px] truncate">{{ ui.toggleMomentArms }}</span>
                  <input
                    v-model="showMomentArms"
                    type="checkbox"
                    class="checkbox checkbox-success checkbox-xs"
                  />
                </label>
                <label class="flex items-center justify-between gap-1 cursor-pointer">
                  <span class="text-[11px] truncate">{{ ui.toggleCom }}</span>
                  <input
                    v-model="showCoM"
                    type="checkbox"
                    class="checkbox checkbox-warning checkbox-xs"
                  />
                </label>
                <label class="flex items-center justify-between gap-1 cursor-pointer col-span-2">
                  <span class="text-[11px] truncate">{{ ui.toggleLevels }}</span>
                  <input
                    v-model="showLevelGuides"
                    type="checkbox"
                    class="checkbox checkbox-info checkbox-xs"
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
            <Icon name="lucide:bar-chart-3" class="h-4 w-4 text-secondary" />
            {{ ui.chartPanel }}
          </div>
          <div class="collapse-content space-y-2 pt-3 lg:pt-1">
            <div class="grid grid-cols-2 gap-1">
              <button
                type="button"
                class="btn btn-xs h-7 lg:h-6 min-h-0"
                :class="chartMode === 'summary' ? 'btn-secondary' : 'btn-outline'"
                @click="chartMode = 'summary'"
              >
                {{ ui.chartModeSummary }}
              </button>
              <button
                type="button"
                class="btn btn-xs h-7 lg:h-6 min-h-0"
                :class="chartMode === 'breakdown' ? 'btn-secondary' : 'btn-outline'"
                @click="chartMode = 'breakdown'"
              >
                {{ ui.chartModeBreakdown }}
              </button>
            </div>
            <div class="relative h-60 sm:h-64 lg:h-52 w-full">
              <canvas ref="chartCanvasRef"></canvas>
            </div>
            <p class="text-[10px] text-base-content/60 leading-snug">
              {{ chartMode === 'summary' ? ui.chartSummaryNote : ui.chartBreakdownNote }}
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
            <!-- Status Banner -->
            <div
              class="rounded-lg px-2.5 py-2 border flex items-center justify-between gap-2 text-xs font-semibold"
              :class="equilibriumStatus.panelClass"
            >
              <span class="flex items-center gap-1.5">
                <Icon :name="equilibriumStatus.icon" class="h-4 w-4 shrink-0" />
                {{ equilibriumStatus.fullLabel }}
              </span>
              <span class="font-mono text-[11px]">
                Στ = {{ formatSigned(netTorque, 2) }}
              </span>
            </div>

            <!-- Readouts Grid -->
            <div class="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataCcw }}
                </div>
                <div class="font-bold text-emerald-600 dark:text-emerald-400">
                  +{{ ccwTorqueMag.toFixed(2) }} N·m
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataCw }}
                </div>
                <div class="font-bold text-rose-600 dark:text-rose-400">
                  −{{ cwTorqueMag.toFixed(2) }} N·m
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataNormal }} (N<sub>y</sub>)
                </div>
                <div class="font-bold text-sky-600 dark:text-sky-400">
                  {{ normalForceY.toFixed(2) }} N
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataCom }} (x<sub>CoM</sub>)
                </div>
                <div class="font-bold text-amber-600 dark:text-amber-400">
                  {{ formatSigned(centerOfMassX, 2) }} m
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataTilt }} (α / ω)
                </div>
                <div class="font-bold">
                  {{ formatSigned(tiltAngleDeg, 1) }}° / {{ formatSigned(angularVel, 2) }}
                </div>
              </div>
              <div class="rounded-lg bg-base-200/80 p-2 border border-base-300">
                <div class="text-[10px] font-sans text-base-content/65">
                  {{ ui.dataInertia }} (I)
                </div>
                <div class="font-bold">{{ totalInertia.toFixed(2) }} kg·m²</div>
              </div>
            </div>

            <div
              v-if="enableAppliedForce && Math.abs(reactionForceX) > 0.05"
              class="text-[10px] font-mono bg-base-200/70 rounded px-2 py-1 border border-base-300 flex justify-between"
            >
              <span class="font-sans text-base-content/70">{{ ui.dataPinRx }}</span>
              <span class="font-semibold text-fuchsia-600 dark:text-fuchsia-400">
                {{ formatSigned(reactionForceX, 2) }} N
              </span>
            </div>

            <!-- Per-Item Torque Breakdown Table -->
            <div class="space-y-1">
              <div class="text-[11px] font-semibold text-base-content/75">
                {{ ui.breakdownTableTitle }}
              </div>
              <div
                class="max-h-44 overflow-auto rounded-lg border border-base-300 bg-base-200/50"
              >
                <table class="table table-xs font-mono text-[10px]">
                  <thead class="bg-base-200 sticky top-0 z-10">
                    <tr>
                      <th>{{ ui.colItem }}</th>
                      <th class="text-right">x / r</th>
                      <th class="text-right">d<sub>⊥</sub></th>
                      <th class="text-right">τ (N·m)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-if="torqueBreakdownRows.length === 0">
                      <td colspan="4" class="text-center font-sans text-base-content/55 py-2">
                        {{ ui.noTorqueItems }}
                      </td>
                    </tr>
                    <tr
                      v-for="row in torqueBreakdownRows"
                      :key="row.key"
                      :class="[
                        row.selectable ? 'cursor-pointer hover:bg-base-300/70' : '',
                        row.weightId !== undefined && row.weightId === selectedWeightId
                          ? 'bg-primary/15 font-bold'
                          : '',
                      ]"
                      @click="row.weightId !== undefined ? (selectedWeightId = row.weightId) : null"
                    >
                      <td class="whitespace-nowrap">
                        <span class="inline-flex items-center gap-1">
                          <span
                            class="inline-block h-2 w-2 rounded-full shrink-0"
                            :style="{ backgroundColor: row.color }"
                          ></span>
                          <span>{{ row.name }}</span>
                        </span>
                      </td>
                      <td class="text-right whitespace-nowrap">
                        {{ row.x.toFixed(2) }}/{{ formatSigned(row.r, 2) }}
                      </td>
                      <td class="text-right whitespace-nowrap">
                        {{ row.dPerp.toFixed(2) }}
                      </td>
                      <td
                        class="text-right whitespace-nowrap font-semibold"
                        :class="
                          Math.abs(row.torque) < 0.05
                            ? 'text-base-content/55'
                            : row.torque > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                        "
                      >
                        {{ formatSigned(row.torque, 2) }}
                      </td>
                    </tr>
                  </tbody>
                </table>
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
type ChartMode = "summary" | "breakdown";
type ForceDir = "push" | "pull";

interface MassTier {
  mass: number;
  radius: number;
  height: number;
  colorHex: number;
  labelColor: string;
  uiBg: string;
  uiBorder: string;
  metalness: number;
  roughness: number;
}

interface PlacedWeight {
  id: number;
  label: string;
  mass: number;
  x: number; // position along beam ruler coordinate [-3.0, 3.0] m
}

interface WeightMeshRecord {
  group: THREE.Group;
  bodyMesh: THREE.Mesh;
  selectRing: THREE.Mesh;
  forceGroup: THREE.Group;
  forceArrow: THREE.Group;
  armGroup: THREE.Group;
  armLine: THREE.Line;
  armDropLine: THREE.Line;
  armTick: THREE.Line;
  mass: number;
}

interface BreakdownRow {
  key: string;
  name: string;
  color: string;
  massOrForce: string;
  x: number;
  r: number;
  dPerp: number;
  fPerp: number;
  angleDeg: number;
  torque: number;
  selectable: boolean;
  weightId?: number;
}

// Physical & Geometry Constants
const BEAM_LENGTH = 6.4; // visual beam spans [-3.2, +3.2] m
const BEAM_HALF_H = 0.075;
const BEAM_DEPTH = 0.72;
const Y_PIVOT = 1.78; // height of pivot axle above floor (y = 0)
const FLOOR_PAD_TOP = 0.08;
const MAX_WEIGHT_X = 3.0;
const MAX_FULCRUM_X = 2.0;
const MAX_ABS_TILT_DEG = 30;
const MAX_WEIGHTS = 10;
const EQUILIBRIUM_EPS = 0.35; // N·m tolerance for "Balanced" display
const MIN_INERTIA = 2.5; // kg·m² floor so massless beam animates smoothly

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const MASS_TIERS: MassTier[] = [
  {
    mass: 1,
    radius: 0.145,
    height: 0.22,
    colorHex: 0xcbd5e1,
    labelColor: "#0f172a",
    uiBg: "#cbd5e1",
    uiBorder: "#94a3b8",
    metalness: 0.65,
    roughness: 0.3,
  },
  {
    mass: 2,
    radius: 0.175,
    height: 0.27,
    colorHex: 0x2dd4bf,
    labelColor: "#042f2e",
    uiBg: "#5eead4",
    uiBorder: "#14b8a6",
    metalness: 0.45,
    roughness: 0.32,
  },
  {
    mass: 5,
    radius: 0.21,
    height: 0.33,
    colorHex: 0x38bdf8,
    labelColor: "#082f49",
    uiBg: "#7dd3fc",
    uiBorder: "#0284c7",
    metalness: 0.48,
    roughness: 0.3,
  },
  {
    mass: 10,
    radius: 0.25,
    height: 0.4,
    colorHex: 0xf59e0b,
    labelColor: "#451a03",
    uiBg: "#fcd34d",
    uiBorder: "#d97706",
    metalness: 0.72,
    roughness: 0.24,
  },
  {
    mass: 20,
    radius: 0.295,
    height: 0.48,
    colorHex: 0xf43f5e,
    labelColor: "#fff1f2",
    uiBg: "#fda4af",
    uiBorder: "#e11d48",
    metalness: 0.52,
    roughness: 0.28,
  },
];

function getMassTier(mass: number): MassTier {
  return MASS_TIERS.find((t) => t.mass === mass) ?? MASS_TIERS[2]!;
}

// i18n
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "力矩與槓桿平衡",
        pageSubtitle: "3D 翹翹板靜力與轉動模擬",
        metaTitle: "力矩與槓桿平衡（翹翹板） | PhySim",
        metaDesc:
          "互動式 3D 槓桿與翹翹板實驗室：拖曳砝碼、移動支點、演示斜向施力 sin θ 垂直分力與力臂，即時比較順／逆時針力矩。",
        loadingEnv: "正在初始化 3D 槓桿實驗室…",
        hudTitle: "力矩與槓桿",
        hudState: "狀態",
        hudTilt: "傾角 α",
        balancedShort: "平衡",
        ccwShort: "逆時針 ↺",
        cwShort: "順時針 ↻",
        balancedFull: "力矩平衡 (Στ = 0)",
        ccwFull: "逆時針傾斜 (CCW > CW)",
        cwFull: "順時針傾斜 (CW > CCW)",
        lockedShort: "已鎖定",
        freeTiltShort: "自由傾斜",
        lockBeamTitle: "鎖定槓桿於水平 (0°)",
        unlockBeamTitle: "解鎖自由傾斜物理動畫",
        angledForceShort: "斜向力",
        toggleAppliedForceTitle: "顯示／隱藏外加斜向施力 (sin θ)",
        levelBeamTitle: "歸零槓桿傾角 (0°)",
        resetCameraTitle: "重置視角",
        helpTitle: "物理原理與操作說明",
        dragHint: "直接拖曳砝碼或外力箭頭沿刻度尺移動；拖曳空白處旋轉視角",
        legendWeight: "重力 F=mg",
        legendNormal: "正向力 N",
        legendArm: "力臂 d⊥",
        legendCom: "質心 CoM",
        dragResizeTitle: "拖曳調整側欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "參數控制",
        chartPanel: "力矩比較圖表",
        dataPanel: "即時數據",
        presetsLabel: "經典情境預設",
        presetEqual: "等距對稱平衡",
        presetAsym: "1:2 不等臂平衡",
        presetFulcrum: "偏心支點槓桿",
        presetHeavyBeam: "考量桿重平衡",
        presetAngled: "斜向施力 sin θ",
        presetUnbalanced: "失衡動態傾斜",
        addWeightsLabel: "新增砝碼",
        addMassHint: "新增",
        snapLabel: "刻度吸附",
        snapContinuous: "連續自由",
        positionLabel: "位置",
        removeSelected: "移除此砝碼",
        levelBtn: "水平歸零",
        clearBtn: "清空砝碼",
        fulcrumLabel: "支點位置",
        beamMassToggle: "計入槓桿自身質量",
        beamMassLabel: "槓桿質量",
        gravityLabel: "重力加速度",
        gEarth: "地球",
        gMoon: "月球",
        gMars: "火星",
        gJupiter: "木星",
        appliedForceToggle: "外加斜向施力 (sin θ)",
        forcePush: "下壓",
        forcePull: "上拉",
        forceMagLabel: "施力大小",
        forcePosLabel: "施力點",
        forceAngleLabel: "夾角",
        overlaysLabel: "視覺輔助圖層",
        toggleLockBeam: "鎖定水平",
        toggleForces: "受力向量",
        toggleMomentArms: "力臂虛線",
        toggleCom: "質心標記",
        toggleLevels: "水平參考線",
        chartModeSummary: "總和比較",
        chartModeBreakdown: "分項力矩",
        chartSummaryNote: "比較逆時針（+Στ_CCW）、順時針（|Στ_CW|）與淨力矩（τ_net）。平衡時兩者等高、淨力矩歸零。",
        chartBreakdownNote: "正值（綠）代表逆時針力矩，負值（紅）代表順時針力矩。",
        chartLabelCcw: "逆時針 +Στ",
        chartLabelCw: "順時針 |Στ|",
        chartLabelNet: "淨力矩 τ_net",
        chartAxisTorque: "力矩 τ (N·m)",
        chartAxisTorqueMag: "力矩大小 / 淨值 (N·m)",
        chartBeamName: "槓桿重力",
        chartExtName: "外力 F_ext",
        dataCcw: "逆時針總力矩",
        dataCw: "順時針總力矩",
        dataNormal: "支點垂直正向力",
        dataCom: "系統質心",
        dataTilt: "傾角 / 角速度",
        dataInertia: "轉動慣量",
        dataPinRx: "支點水平反作用力 (Rₓ)",
        breakdownTableTitle: "各作用力矩明細（點擊選取砝碼）",
        colItem: "項目",
        noTorqueItems: "目前無作用力，請新增砝碼或開啟外力。",
        exportCsv: "匯出 CSV 數據",
        close: "關閉",
        rulerUnitLabel: "刻度單位: 公尺 (m)",
      }
    : {
        pageTitle: "Torque & Lever Balance",
        pageSubtitle: "3D Seesaw Statics & Rotation Lab",
        metaTitle: "Torque & Lever Balance (Seesaw) | PhySim",
        metaDesc:
          "Interactive 3D lever and seesaw simulation: drag weights along a graduated beam, move the fulcrum, explore angled force sin θ components and moment arms, and compare CCW vs CW torques live.",
        loadingEnv: "Initializing 3D Lever Lab…",
        hudTitle: "Torque & Lever",
        hudState: "State",
        hudTilt: "Tilt α",
        balancedShort: "Balanced",
        ccwShort: "CCW ↺",
        cwShort: "CW ↻",
        balancedFull: "Equilibrium (Στ = 0)",
        ccwFull: "Tilting CCW (CCW > CW)",
        cwFull: "Tilting CW (CW > CCW)",
        lockedShort: "Locked",
        freeTiltShort: "Free Tilt",
        lockBeamTitle: "Lock beam horizontal (0°)",
        unlockBeamTitle: "Unlock free-tilt rotational dynamics",
        angledForceShort: "Angled F",
        toggleAppliedForceTitle: "Toggle external angled force (sin θ)",
        levelBeamTitle: "Level beam to 0°",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Physics Guide & Controls",
        dragHint: "Drag weights or the external force handle along the beam; drag empty space to orbit",
        legendWeight: "Weight F=mg",
        legendNormal: "Normal N",
        legendArm: "Arm d⊥",
        legendCom: "CoM",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Torque Analysis",
        dataPanel: "Live Data",
        presetsLabel: "Classic Presets",
        presetEqual: "Equal Balance",
        presetAsym: "1:2 Asymmetric",
        presetFulcrum: "Off-Center Fulcrum",
        presetHeavyBeam: "Heavy Beam",
        presetAngled: "Angled Force sin θ",
        presetUnbalanced: "Unbalanced Tilt",
        addWeightsLabel: "Add Weights",
        addMassHint: "Add",
        snapLabel: "Snap Grid",
        snapContinuous: "Continuous",
        positionLabel: "Position",
        removeSelected: "Remove selected weight",
        levelBtn: "Level 0°",
        clearBtn: "Clear All",
        fulcrumLabel: "Fulcrum",
        beamMassToggle: "Include Beam Mass",
        beamMassLabel: "Beam Mass",
        gravityLabel: "Gravity",
        gEarth: "Earth",
        gMoon: "Moon",
        gMars: "Mars",
        gJupiter: "Jupiter",
        appliedForceToggle: "Applied Angled Force (sin θ)",
        forcePush: "Push",
        forcePull: "Pull",
        forceMagLabel: "Magnitude",
        forcePosLabel: "Point",
        forceAngleLabel: "Angle",
        overlaysLabel: "Visual Overlays",
        toggleLockBeam: "Lock Beam",
        toggleForces: "Force Vectors",
        toggleMomentArms: "Moment Arms",
        toggleCom: "CoM Marker",
        toggleLevels: "Level Guides",
        chartModeSummary: "CCW vs CW",
        chartModeBreakdown: "Per Item",
        chartSummaryNote: "Compare counter-clockwise (+Στ_CCW), clockwise (|Στ_CW|), and net torque (τ_net). Equal bars mean balance.",
        chartBreakdownNote: "Positive (green) bars drive CCW rotation; negative (rose) bars drive CW rotation.",
        chartLabelCcw: "CCW +Στ",
        chartLabelCw: "CW |Στ|",
        chartLabelNet: "Net τ_net",
        chartAxisTorque: "Torque τ (N·m)",
        chartAxisTorqueMag: "Torque (N·m)",
        chartBeamName: "Beam Wt",
        chartExtName: "Force F_ext",
        dataCcw: "CCW Torque",
        dataCw: "CW Torque",
        dataNormal: "Fulcrum Normal",
        dataCom: "Center of Mass",
        dataTilt: "Tilt / Ang. Vel",
        dataInertia: "Inertia",
        dataPinRx: "Horizontal Pin Force (Rₓ)",
        breakdownTableTitle: "Torque Breakdown (click row to select)",
        colItem: "Item",
        noTorqueItems: "No forces applied yet. Add a weight or enable external force.",
        exportCsv: "Export CSV",
        close: "Close",
        rulerUnitLabel: "Scale: meters (m)",
      },
);

useHead(() => ({
  title: ui.value.metaTitle,
}));

useSeoMeta({
  description: () => ui.value.metaDesc,
});

// Layout & UI State
const isClient = ref(false);
const sidebarWidth = ref(348);
const activeMobileTab = ref<MobilePanelTab>("control");
const showHelpModal = ref(false);
const chartMode = ref<ChartMode>("summary");
const activePresetId = ref("asym");

// Refs
const canvasContainer = ref<HTMLDivElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

// Simulation Parameters (Reactive)
const weights = ref<PlacedWeight[]>([
  { id: 1, label: "m₁", mass: 10, x: -1.5 },
  { id: 2, label: "m₂", mass: 5, x: 3.0 },
]);
let nextWeightId = 3;
const selectedWeightId = ref<number | null>(1);
const snapStep = ref(0.25);

const fulcrumX = ref(0.0);
const useBeamMass = ref(false);
const beamMass = ref(10.0);
const gravity = ref(9.81);

// External Applied Force (for sin θ demo)
const enableAppliedForce = ref(false);
const appliedForceN = ref(100);
const appliedForceX = ref(2.5);
const appliedForceAngleDeg = ref(45);
const appliedForceDir = ref<ForceDir>("push");

// Dynamics & Overlays
const lockBeam = ref(false);
const showForceVectors = ref(true);
const showMomentArms = ref(true);
const showCoM = ref(true);
const showLevelGuides = ref(true);

// Dynamic angle state (radians; +CCW, -CW matching right-hand rule around +Z)
const tiltAngleRad = ref(0);
const angularVel = ref(0);

// Pointer hover/drag UI state
const hoveredKind = ref<"none" | "weight" | "ext">("none");
const isDraggingItem = ref(false);

const canvasCursorClass = computed(() => {
  if (isDraggingItem.value) return "cursor-grabbing";
  if (hoveredKind.value !== "none") return "cursor-grab";
  return "cursor-grab active:cursor-grabbing";
});

const gravityPresets = computed(() => [
  { id: "earth", label: ui.value.gEarth, g: 9.81 },
  { id: "moon", label: ui.value.gMoon, g: 1.62 },
  { id: "mars", label: ui.value.gMars, g: 3.72 },
  { id: "jupiter", label: ui.value.gJupiter, g: 24.79 },
]);

const presetList = computed(() => [
  { id: "equal", label: ui.value.presetEqual },
  { id: "asym", label: ui.value.presetAsym },
  { id: "fulcrum", label: ui.value.presetFulcrum },
  { id: "heavy", label: ui.value.presetHeavyBeam },
  { id: "angled", label: ui.value.presetAngled },
  { id: "unbalanced", label: ui.value.presetUnbalanced },
]);

// Helpers
function formatSigned(val: number, decimals = 2): string {
  const rounded = Math.abs(val) < Math.pow(10, -decimals) / 2 ? 0 : val;
  return `${rounded > 0 ? "+" : ""}${rounded.toFixed(decimals)}`;
}

function snapValue(val: number, min: number, max: number): number {
  const clamped = Math.max(min, Math.min(max, val));
  if (snapStep.value <= 0) return Math.round(clamped * 100) / 100;
  const snapped = Math.round(clamped / snapStep.value) * snapStep.value;
  return Math.max(min, Math.min(max, Math.round(snapped * 100) / 100));
}

function getEffectiveBeamMass(): number {
  return useBeamMass.value ? beamMass.value : 0;
}

function getMaxTiltBoundsRad(xp: number): { min: number; max: number } {
  const maxAbs = (MAX_ABS_TILT_DEG * Math.PI) / 180;
  const clearance = Math.max(0.2, Y_PIVOT - FLOOR_PAD_TOP - BEAM_HALF_H - 0.04);
  const leftArm = BEAM_LENGTH / 2 + xp; // distance from fulcrum to left end
  const rightArm = BEAM_LENGTH / 2 - xp; // distance from fulcrum to right end
  const maxCCW = Math.min(maxAbs, Math.asin(Math.min(1, clearance / Math.max(0.5, leftArm))));
  const maxCW = -Math.min(maxAbs, Math.asin(Math.min(1, clearance / Math.max(0.5, rightArm))));
  return { min: maxCW, max: maxCCW };
}

// Physics Computations
function getWeightTorque(w: PlacedWeight, alpha = tiltAngleRad.value): number {
  const s = w.x - fulcrumX.value;
  // Exact cross product r x F along beam centerline: r = (s cos α, s sin α), F = (0, -mg)
  return -s * Math.cos(alpha) * w.mass * gravity.value;
}

const selectedWeight = computed(() =>
  weights.value.find((w) => w.id === selectedWeightId.value) ?? null,
);

const beamTorque = computed(() => {
  const mBeam = getEffectiveBeamMass();
  if (mBeam <= 0) return 0;
  const sBeam = -fulcrumX.value; // beam CoM is at x = 0
  return -sBeam * Math.cos(tiltAngleRad.value) * mBeam * gravity.value;
});

const appliedForceStats = computed(() => {
  if (!enableAppliedForce.value || appliedForceN.value <= 0) {
    return {
      s: appliedForceX.value - fulcrumX.value,
      fPerp: 0,
      fPar: 0,
      dPerp: 0,
      fxWorld: 0,
      fyWorld: 0,
      fxLocal: 0,
      fyLocal: 0,
      torque: 0,
    };
  }
  const s = appliedForceX.value - fulcrumX.value;
  const theta = (appliedForceAngleDeg.value * Math.PI) / 180;
  const f = appliedForceN.value;
  const fPerp = f * Math.sin(theta);
  const fPar = f * Math.cos(theta);
  const dPerp = Math.abs(s) * Math.sin(theta);
  // Dir: push presses downward into beam (-Y_local), pull lifts upward (+Y_local)
  const dirSign = appliedForceDir.value === "push" ? -1 : 1;
  // Angle θ is measured from outward radial vector along beam (away from fulcrum)
  const radialSign = s >= 0 ? 1 : -1;
  const fxLocal = radialSign * fPar;
  const fyLocal = dirSign * fPerp;

  const alpha = tiltAngleRad.value;
  const ca = Math.cos(alpha);
  const sa = Math.sin(alpha);
  const fxWorld = fxLocal * ca - fyLocal * sa;
  const fyWorld = fxLocal * sa + fyLocal * ca;

  // Torque in 2D cross product r_local x F_local = s * fyLocal
  const torque = s * fyLocal;

  return {
    s,
    fPerp,
    fPar,
    dPerp,
    fxWorld,
    fyWorld,
    fxLocal,
    fyLocal,
    torque,
  };
});

const torqueBreakdownRows = computed<BreakdownRow[]>(() => {
  const rows: BreakdownRow[] = [];
  const ca = Math.cos(tiltAngleRad.value);

  for (const w of weights.value) {
    const r = w.x - fulcrumX.value;
    const f = w.mass * gravity.value;
    const t = -r * ca * f;
    rows.push({
      key: `w-${w.id}`,
      name: `${w.label} (${w.mass}kg)`,
      color: getMassTier(w.mass).uiBg,
      massOrForce: `${w.mass} kg`,
      x: w.x,
      r,
      dPerp: Math.abs(r * ca),
      fPerp: f * Math.abs(ca),
      angleDeg: 90,
      torque: t,
      selectable: true,
      weightId: w.id,
    });
  }

  const mBeam = getEffectiveBeamMass();
  if (mBeam > 0) {
    const rBeam = -fulcrumX.value;
    const fBeam = mBeam * gravity.value;
    rows.push({
      key: "beam",
      name: ui.value.chartBeamName,
      color: "#d99b52",
      massOrForce: `${mBeam.toFixed(1)} kg`,
      x: 0,
      r: rBeam,
      dPerp: Math.abs(rBeam * ca),
      fPerp: fBeam * Math.abs(ca),
      angleDeg: 90,
      torque: beamTorque.value,
      selectable: false,
    });
  }

  if (enableAppliedForce.value && appliedForceN.value > 0) {
    const s = appliedForceStats.value;
    rows.push({
      key: "ext",
      name: ui.value.chartExtName,
      color: "#e879f9",
      massOrForce: `${appliedForceN.value.toFixed(0)} N`,
      x: appliedForceX.value,
      r: s.s,
      dPerp: s.dPerp,
      fPerp: s.fPerp,
      angleDeg: appliedForceAngleDeg.value,
      torque: s.torque,
      selectable: false,
    });
  }

  return rows;
});

const ccwTorqueMag = computed(() =>
  torqueBreakdownRows.value
    .filter((r) => r.torque > 0)
    .reduce((acc, r) => acc + r.torque, 0),
);

const cwTorqueMag = computed(() =>
  torqueBreakdownRows.value
    .filter((r) => r.torque < 0)
    .reduce((acc, r) => acc + Math.abs(r.torque), 0),
);

const netTorque = computed(() => ccwTorqueMag.value - cwTorqueMag.value);

const isBalanced = computed(() => Math.abs(netTorque.value) <= EQUILIBRIUM_EPS);

const equilibriumStatus = computed(() => {
  if (isBalanced.value) {
    return {
      shortLabel: ui.value.balancedShort,
      fullLabel: ui.value.balancedFull,
      badgeClass: "bg-emerald-500/25 text-emerald-300 border border-emerald-400/40",
      panelClass: "bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-emerald-300",
      icon: "lucide:check-circle-2",
    };
  }
  if (netTorque.value > 0) {
    return {
      shortLabel: ui.value.ccwShort,
      fullLabel: ui.value.ccwFull,
      badgeClass: "bg-cyan-500/25 text-cyan-300 border border-cyan-400/40",
      panelClass: "bg-cyan-500/10 border-cyan-500/35 text-cyan-700 dark:text-cyan-300",
      icon: "lucide:rotate-ccw",
    };
  }
  return {
    shortLabel: ui.value.cwShort,
    fullLabel: ui.value.cwFull,
    badgeClass: "bg-rose-500/25 text-rose-300 border border-rose-400/40",
    panelClass: "bg-rose-500/10 border-rose-500/35 text-rose-700 dark:text-rose-300",
    icon: "lucide:rotate-cw",
  };
});

const normalForceY = computed(() => {
  const mTotal =
    getEffectiveBeamMass() + weights.value.reduce((acc, w) => acc + w.mass, 0);
  return Math.max(0, mTotal * gravity.value - appliedForceStats.value.fyWorld);
});

const reactionForceX = computed(() => -appliedForceStats.value.fxWorld);

const centerOfMassX = computed(() => {
  const mBeam = getEffectiveBeamMass();
  const mTotal = mBeam + weights.value.reduce((acc, w) => acc + w.mass, 0);
  if (mTotal <= 0) return 0;
  const weightedSum = weights.value.reduce((acc, w) => acc + w.mass * w.x, 0);
  return weightedSum / mTotal;
});

const totalInertia = computed(() => {
  const mBeam = getEffectiveBeamMass();
  const iBeam =
    (1 / 12) * mBeam * BEAM_LENGTH * BEAM_LENGTH +
    mBeam * fulcrumX.value * fulcrumX.value;
  const iWeights = weights.value.reduce((acc, w) => {
    const r = w.x - fulcrumX.value;
    return acc + w.mass * r * r;
  }, 0);
  return Math.max(MIN_INERTIA, iBeam + iWeights);
});

const tiltAngleDeg = computed(() => (tiltAngleRad.value * 180) / Math.PI);

// Exact torque computation for physics stepping (non-reactive hot path)
function computeNetTorqueAt(alpha: number): number {
  const ca = Math.cos(alpha);
  const xp = fulcrumX.value;
  const g = gravity.value;
  let sum = 0;

  for (const w of weights.value) {
    sum += -(w.x - xp) * ca * w.mass * g;
  }

  const mBeam = getEffectiveBeamMass();
  if (mBeam > 0) {
    sum += xp * ca * mBeam * g;
  }

  if (enableAppliedForce.value && appliedForceN.value > 0) {
    const s = appliedForceX.value - xp;
    const theta = (appliedForceAngleDeg.value * Math.PI) / 180;
    const dirSign = appliedForceDir.value === "push" ? -1 : 1;
    sum += s * dirSign * appliedForceN.value * Math.sin(theta);
  }

  return sum;
}

// Actions
function addWeight(mass: number) {
  if (weights.value.length >= MAX_WEIGHTS) return;
  activePresetId.value = "";

  // Choose an uncluttered default position alternating left/right
  const candidates = [-1.5, 1.5, -2.25, 2.25, -0.75, 0.75, -2.75, 2.75, -1.25, 1.25];
  let chosenX = 0;
  for (const c of candidates) {
    const worldClear = weights.value.every((w) => Math.abs(w.x - c) >= 0.42);
    if (worldClear && Math.abs(c - fulcrumX.value) >= 0.15) {
      chosenX = c;
      break;
    }
  }
  const subDigits = ["₀", "₁", "₂", "₃", "₄", "₅", "₆", "₇", "₈", "₉"];
  const idx = nextWeightId++;
  const sub = String(idx)
    .split("")
    .map((d) => subDigits[Number(d)] ?? d)
    .join("");
  const newWeight: PlacedWeight = {
    id: idx,
    label: `m${sub}`,
    mass,
    x: snapValue(chosenX, -MAX_WEIGHT_X, MAX_WEIGHT_X),
  };
  weights.value.push(newWeight);
  selectedWeightId.value = newWeight.id;
  syncWeightMeshes();
  updateChart();
}

function removeWeight(id: number) {
  activePresetId.value = "";
  weights.value = weights.value.filter((w) => w.id !== id);
  if (selectedWeightId.value === id) {
    selectedWeightId.value = weights.value[0]?.id ?? null;
  }
  syncWeightMeshes();
  updateChart();
}

function clearWeights() {
  activePresetId.value = "";
  weights.value = [];
  selectedWeightId.value = null;
  syncWeightMeshes();
  updateChart();
}

function onManualWeightChange() {
  activePresetId.value = "";
  if (selectedWeight.value) {
    selectedWeight.value.x = Math.max(
      -MAX_WEIGHT_X,
      Math.min(MAX_WEIGHT_X, selectedWeight.value.x),
    );
  }
  updateChart();
}

function levelBeam() {
  tiltAngleRad.value = 0;
  angularVel.value = 0;
}

function toggleBeamLock() {
  lockBeam.value = !lockBeam.value;
  onBeamLockToggle();
}

function onBeamLockToggle() {
  if (lockBeam.value) {
    levelBeam();
  }
}

function applyPreset(id: string) {
  activePresetId.value = id;
  levelBeam();
  gravity.value = 9.81;
  lockBeam.value = false;
  enableAppliedForce.value = false;
  useBeamMass.value = false;
  appliedForceDir.value = "push";

  if (id === "equal") {
    fulcrumX.value = 0.0;
    weights.value = [
      { id: 1, label: "m₁", mass: 5, x: -2.0 },
      { id: 2, label: "m₂", mass: 5, x: 2.0 },
    ];
    nextWeightId = 3;
    selectedWeightId.value = 1;
  } else if (id === "asym") {
    fulcrumX.value = 0.0;
    weights.value = [
      { id: 1, label: "m₁", mass: 10, x: -1.5 },
      { id: 2, label: "m₂", mass: 5, x: 3.0 },
    ];
    nextWeightId = 3;
    selectedWeightId.value = 1;
  } else if (id === "fulcrum") {
    fulcrumX.value = -1.0;
    weights.value = [
      { id: 1, label: "m₁", mass: 20, x: -2.0 },
      { id: 2, label: "m₂", mass: 10, x: 1.0 },
    ];
    nextWeightId = 3;
    selectedWeightId.value = 1;
  } else if (id === "heavy") {
    fulcrumX.value = -1.0;
    useBeamMass.value = true;
    beamMass.value = 10.0;
    weights.value = [{ id: 1, label: "m₁", mass: 5, x: -3.0 }];
    nextWeightId = 2;
    selectedWeightId.value = 1;
  } else if (id === "angled") {
    fulcrumX.value = 0.0;
    weights.value = [{ id: 1, label: "m₁", mass: 10, x: -1.5 }];
    nextWeightId = 2;
    selectedWeightId.value = 1;
    enableAppliedForce.value = true;
    appliedForceX.value = 2.5;
    appliedForceAngleDeg.value = 30;
    appliedForceDir.value = "push";
    // Balance: 10 * 9.81 * 1.5 = F * sin(30°) * 2.5 => F = 117.72 -> 118 N
    appliedForceN.value = Math.round((10 * 9.81 * 1.5) / (Math.sin(Math.PI / 6) * 2.5));
  } else if (id === "unbalanced") {
    fulcrumX.value = 0.0;
    weights.value = [
      { id: 1, label: "m₁", mass: 10, x: -2.25 },
      { id: 2, label: "m₂", mass: 5, x: 1.5 },
    ];
    nextWeightId = 3;
    selectedWeightId.value = 1;
  }

  syncWeightMeshes();
  updateChart();
}

function exportCSV() {
  const lines = [
    ["Parameter", "Value", "Unit"].join(","),
    ["Fulcrum_x_p", fulcrumX.value.toFixed(3), "m"].join(","),
    ["Beam_Mass", getEffectiveBeamMass().toFixed(2), "kg"].join(","),
    ["Gravity_g", gravity.value.toFixed(3), "m/s^2"].join(","),
    ["Tilt_Angle_alpha", tiltAngleDeg.value.toFixed(2), "deg"].join(","),
    ["CCW_Torque_Sum", ccwTorqueMag.value.toFixed(3), "N*m"].join(","),
    ["CW_Torque_Sum", cwTorqueMag.value.toFixed(3), "N*m"].join(","),
    ["Net_Torque", netTorque.value.toFixed(3), "N*m"].join(","),
    ["Fulcrum_Normal_Ny", normalForceY.value.toFixed(3), "N"].join(","),
    ["Fulcrum_Pin_Rx", reactionForceX.value.toFixed(3), "N"].join(","),
    ["Center_of_Mass_x", centerOfMassX.value.toFixed(3), "m"].join(","),
    ["Total_Inertia_I", totalInertia.value.toFixed(3), "kg*m^2"].join(","),
    "",
    ["Item", "Mass_or_Force", "x_m", "r_m", "d_perp_m", "F_perp_N", "Angle_deg", "Torque_Nm"].join(","),
    ...torqueBreakdownRows.value.map((r) =>
      [
        `"${r.name}"`,
        `"${r.massOrForce}"`,
        r.x.toFixed(3),
        r.r.toFixed(3),
        r.dPerp.toFixed(3),
        r.fPerp.toFixed(3),
        r.angleDeg.toFixed(1),
        r.torque.toFixed(3),
      ].join(","),
    ),
  ];

  const blob = new Blob(["\uFEFF" + lines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `torque-lever-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// =========================================================================
// Three.js Scene Setup & Helpers
// =========================================================================
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;
let animFrameId: number | null = null;
let lastFrameTime = 0;

// Structural groups
let fulcrumGroup: THREE.Group;
let beamPivotGroup: THREE.Group; // placed at (fulcrumX, Y_PIVOT, 0), rotated by tiltAngleRad
let beamVisualGroup: THREE.Group; // offset inside pivot by (-fulcrumX, 0, 0) so beam local x = world ruler x
let beamMesh: THREE.Mesh;
let rulerTopMat: THREE.MeshStandardMaterial;
let rulerFrontMat: THREE.MeshStandardMaterial;
let normalArrowGroup: THREE.Group;
let beamWeightArrowGroup: THREE.Group;
let beamWeightArmGroup: THREE.Group;
let beamWeightArmLine: THREE.Line;
let comGroup: THREE.Group;
let comBadge: THREE.Sprite;
let comLine: THREE.Line;
let levelGuideGroup: THREE.Group;
let tiltArcLine: THREE.Line;
let extForceGroup: THREE.Group;
let extForceArrow: THREE.Group;
let extPerpArrow: THREE.Group;
let extParLine: THREE.Line;
let extActionLine: THREE.Line;
let extArmLine: THREE.Line;
let extRightAngleLine: THREE.Line;
let extAngleArcLine: THREE.Line;
let extHandleMesh: THREE.Mesh;

const weightMeshMap = new Map<number, WeightMeshRecord>();

// Disposal tracking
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
function trackTex<T extends THREE.Texture>(t: T): T {
  disposableTextures.push(t);
  return t;
}

// Create a crisp arrow group pointing along +Y with base at origin (total height = 1.0 unit when scaled)
function createVectorArrow(colorHex: number, shaftRadius = 0.026): THREE.Group {
  const g = new THREE.Group();
  const mat = trackMat(
    new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.15,
    }),
  );
  const shaftGeo = trackGeo(new THREE.CylinderGeometry(shaftRadius, shaftRadius, 1, 14));
  shaftGeo.translate(0, 0.5, 0);
  const shaft = new THREE.Mesh(shaftGeo, mat);
  shaft.name = "shaft";

  const headGeo = trackGeo(new THREE.ConeGeometry(shaftRadius * 2.55, 0.22, 16));
  headGeo.translate(0, 0.11, 0);
  const head = new THREE.Mesh(headGeo, mat);
  head.name = "head";

  g.add(shaft, head);
  return g;
}

function setArrowVector(
  arrow: THREE.Group,
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  length: number,
) {
  if (length < 0.08 || dir.lengthSq() < 1e-8) {
    arrow.visible = false;
    return;
  }
  arrow.visible = true;
  arrow.position.copy(origin);
  const up = new THREE.Vector3(0, 1, 0);
  const nd = dir.clone().normalize();
  arrow.quaternion.setFromUnitVectors(up, nd);

  const headLen = Math.min(0.24, length * 0.38);
  const shaftLen = Math.max(0.02, length - headLen);
  const shaft = arrow.getObjectByName("shaft") as THREE.Mesh;
  const head = arrow.getObjectByName("head") as THREE.Mesh;
  shaft.scale.set(1, shaftLen, 1);
  head.position.set(0, shaftLen, 0);
  head.scale.set(1, headLen / 0.22, 1);
}

// Create high-res ruler texture for front or top face of beam
function buildRulerTexture(face: "front" | "top"): THREE.CanvasTexture {
  const w = 1536;
  const h = face === "front" ? 192 : 256;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Warm walnut/honey wood grain base
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (face === "top") {
    grad.addColorStop(0, "#a86d35");
    grad.addColorStop(0.5, "#c6894b");
    grad.addColorStop(1, "#9a602c");
  } else {
    grad.addColorStop(0, "#d49857");
    grad.addColorStop(0.45, "#b87838");
    grad.addColorStop(1, "#7d4c20");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle wood grain fibers
  ctx.strokeStyle = "rgba(69, 26, 3, 0.14)";
  for (let i = 0; i < 42; i++) {
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    const y0 = (i / 42) * h;
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(
      w * 0.3,
      y0 + Math.sin(i * 1.7) * 6,
      w * 0.7,
      y0 - Math.cos(i * 1.3) * 6,
      w,
      y0,
    );
    ctx.stroke();
  }

  // Ruler centerline & graduations spanning [-3.2, +3.2] m
  const pxPerM = w / BEAM_LENGTH;
  const midX = w / 2;

  for (let q = -12; q <= 12; q++) {
    const m = q * 0.25;
    const x = midX + m * pxPerM;
    const isMajor = q % 4 === 0;
    const isHalf = q % 2 === 0;

    ctx.strokeStyle = isMajor
      ? "rgba(255, 251, 235, 0.96)"
      : isHalf
        ? "rgba(254, 243, 199, 0.78)"
        : "rgba(254, 243, 199, 0.42)";
    ctx.lineWidth = isMajor ? 5 : isHalf ? 3 : 2;

    if (face === "front") {
      const tickLen = isMajor ? 58 : isHalf ? 36 : 20;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, tickLen);
      ctx.stroke();

      if (isMajor) {
        ctx.fillStyle = "#fffbeb";
        ctx.font = "bold 46px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        const label = m === 0 ? "0" : m > 0 ? `+${m}` : `${m}`;
        ctx.fillText(label, x, 72);
      }
    } else {
      const tickLen = isMajor ? 52 : isHalf ? 32 : 18;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, tickLen);
      ctx.moveTo(x, h);
      ctx.lineTo(x, h - tickLen);
      ctx.stroke();

      if (isMajor) {
        ctx.fillStyle = "rgba(255, 251, 235, 0.92)";
        ctx.font = "bold 44px ui-monospace, SFMono-Regular, Menlo, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const label = m === 0 ? "0" : m > 0 ? `+${m}` : `${m}`;
        ctx.fillText(label, x, h / 2);
      }
    }
  }

  // Subtle brass end stripes & unit note
  ctx.fillStyle = "rgba(245, 158, 11, 0.45)";
  ctx.fillRect(0, 0, 14, h);
  ctx.fillRect(w - 14, 0, 14, h);

  if (face === "front") {
    ctx.fillStyle = "rgba(255, 251, 235, 0.72)";
    ctx.font = "600 22px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillText(ui.value.rulerUnitLabel, w - 26, h - 12);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildWeightLabelTexture(tier: MassTier): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext("2d")!;

  const hex = `#${tier.colorHex.toString(16).padStart(6, "0")}`;
  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle brushed metal band
  const g = ctx.createLinearGradient(0, 0, 0, c.height);
  g.addColorStop(0, "rgba(255,255,255,0.28)");
  g.addColorStop(0.25, "rgba(255,255,255,0.02)");
  g.addColorStop(0.75, "rgba(0,0,0,0.05)");
  g.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.fillStyle = tier.labelColor;
  ctx.font = "800 58px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Repeat label around cylinder circumference so visible from front & back
  ctx.fillText(`${tier.mass} kg`, 128, c.height / 2);
  ctx.fillText(`${tier.mass} kg`, 384, c.height / 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

function buildComSpriteTexture(): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d")!;
  const r = 48;
  const cx = s / 2;
  const cy = s / 2;

  // Classic physics CoM quadrant circle
  ctx.beginPath();
  ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.fill();

  const quads = [
    { start: 0, end: Math.PI / 2, color: "#facc15" },
    { start: Math.PI / 2, end: Math.PI, color: "#0f172a" },
    { start: Math.PI, end: (Math.PI * 3) / 2, color: "#facc15" },
    { start: (Math.PI * 3) / 2, end: Math.PI * 2, color: "#0f172a" },
  ];
  for (const q of quads) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, q.start, q.end);
    ctx.closePath();
    ctx.fillStyle = q.color;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = "#fef08a";
  ctx.lineWidth = 4;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return trackTex(tex);
}

function createDashedLine(colorHex: number, dashSize = 0.14, gapSize = 0.09): THREE.Line {
  const geo = trackGeo(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]),
  );
  const mat = trackMat(
    new THREE.LineDashedMaterial({
      color: colorHex,
      dashSize,
      gapSize,
      transparent: true,
      opacity: 0.92,
      depthTest: true,
    }),
  );
  const line = new THREE.Line(geo, mat);
  line.computeLineDistances();
  return line;
}

function setLineSegment(line: THREE.Line, a: THREE.Vector3, b: THREE.Vector3) {
  const pos = line.geometry.getAttribute("position") as THREE.BufferAttribute;
  pos.setXYZ(0, a.x, a.y, a.z);
  pos.setXYZ(1, b.x, b.y, b.z);
  pos.needsUpdate = true;
  line.computeLineDistances();
}

function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;
  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);
  scene.fog = new THREE.Fog(0x0b1220, 14, 34);

  camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minDistance = 4.2;
  controls.maxDistance = 18;
  controls.target.set(0, 1.55, 0);

  // Lighting
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.9);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.65);
  keyLight.position.set(5.5, 9.5, 7.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -5.5;
  keyLight.shadow.camera.right = 5.5;
  keyLight.shadow.camera.top = 5.5;
  keyLight.shadow.camera.bottom = -2.5;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
  rimLight.position.set(-6, 5, -6);
  scene.add(rimLight);

  // Studio Lab Floor & Subtle Grid
  const floorGeo = trackGeo(new THREE.PlaneGeometry(40, 40));
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.88,
      metalness: 0.12,
    }),
  );
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(24, 24, 0x334155, 0x1e293b);
  grid.position.y = 0.004;
  scene.add(grid);

  // Fixed Steel Linear Track Rail (supports sliding fulcrum)
  const railMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.65,
      roughness: 0.38,
    }),
  );
  const railBase = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.2, FLOOR_PAD_TOP, 1.15)),
    railMat,
  );
  railBase.position.set(0, FLOOR_PAD_TOP / 2, 0);
  railBase.receiveShadow = true;
  railBase.castShadow = true;
  scene.add(railBase);

  // Twin chrome slide rails for fulcrum pedestal
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.85,
      roughness: 0.22,
    }),
  );
  for (const rz of [-0.34, 0.34]) {
    const rod = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 5.2, 16)),
      chromeMat,
    );
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, FLOOR_PAD_TOP + 0.025, rz);
    scene.add(rod);
  }

  // Rubber bumper stop strips along ends of rail
  const bumperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.9,
    }),
  );
  for (const bx of [-3.15, 3.15]) {
    const pad = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.45, 0.035, 0.9)),
      bumperMat,
    );
    pad.position.set(bx, FLOOR_PAD_TOP + 0.017, 0);
    scene.add(pad);
  }

  // Fulcrum Pedestal Group (slides along X)
  fulcrumGroup = new THREE.Group();
  const triShape = new THREE.Shape();
  triShape.moveTo(-0.46, 0);
  triShape.lineTo(0.46, 0);
  triShape.lineTo(0.06, Y_PIVOT - FLOOR_PAD_TOP - BEAM_HALF_H - 0.04);
  triShape.lineTo(-0.06, Y_PIVOT - FLOOR_PAD_TOP - BEAM_HALF_H - 0.04);
  triShape.closePath();

  const triGeo = trackGeo(
    new THREE.ExtrudeGeometry(triShape, {
      depth: 0.62,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    }),
  );
  triGeo.translate(0, 0, -0.31);
  const fulcrumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.72,
      roughness: 0.3,
    }),
  );
  const pedestal = new THREE.Mesh(triGeo, fulcrumMat);
  pedestal.position.y = FLOOR_PAD_TOP;
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  fulcrumGroup.add(pedestal);

  // Fulcrum saddle base carriage
  const carriage = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.06, 0.1, 0.92)),
    railMat,
  );
  carriage.position.y = FLOOR_PAD_TOP + 0.05;
  carriage.castShadow = true;
  fulcrumGroup.add(carriage);

  // Pivot axle bearing pin
  const axle = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.09, 0.09, BEAM_DEPTH + 0.24, 24)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        metalness: 0.8,
        roughness: 0.2,
      }),
    ),
  );
  axle.rotation.x = Math.PI / 2;
  axle.position.y = Y_PIVOT;
  fulcrumGroup.add(axle);

  // Fulcrum Normal Force arrow (in world space, attached to fulcrumGroup)
  normalArrowGroup = createVectorArrow(0x38bdf8, 0.032);
  fulcrumGroup.add(normalArrowGroup);

  // Level Reference Guides (attached to fulcrumGroup)
  levelGuideGroup = new THREE.Group();
  const hRefLine = createDashedLine(0x94a3b8, 0.18, 0.14);
  setLineSegment(
    hRefLine,
    new THREE.Vector3(-3.3, Y_PIVOT, 0.42),
    new THREE.Vector3(3.3, Y_PIVOT, 0.42),
  );
  levelGuideGroup.add(hRefLine);

  const arcGeo = trackGeo(new THREE.BufferGeometry());
  const arcMat = trackMat(
    new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.95 }),
  );
  tiltArcLine = new THREE.Line(arcGeo, arcMat);
  levelGuideGroup.add(tiltArcLine);
  fulcrumGroup.add(levelGuideGroup);

  scene.add(fulcrumGroup);

  // Beam Pivot Hierarchy
  beamPivotGroup = new THREE.Group();
  beamPivotGroup.position.set(fulcrumX.value, Y_PIVOT, 0);
  beamVisualGroup = new THREE.Group();
  beamVisualGroup.position.set(-fulcrumX.value, 0, 0);
  beamPivotGroup.add(beamVisualGroup);
  scene.add(beamPivotGroup);

  // Wooden Ruler Beam with CanvasTexture on front/back/top faces
  const woodSideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x784421,
      roughness: 0.55,
      metalness: 0.08,
    }),
  );
  const topTex = buildRulerTexture("top");
  const frontTex = buildRulerTexture("front");
  rulerTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: topTex,
      roughness: 0.48,
      metalness: 0.06,
    }),
  );
  rulerFrontMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: frontTex,
      roughness: 0.48,
      metalness: 0.06,
    }),
  );

  const beamGeo = trackGeo(
    new THREE.BoxGeometry(BEAM_LENGTH, BEAM_HALF_H * 2, BEAM_DEPTH),
  );
  // BoxGeometry material order: +x, -x, +y, -y, +z, -z
  beamMesh = new THREE.Mesh(beamGeo, [
    woodSideMat,
    woodSideMat,
    rulerTopMat,
    woodSideMat,
    rulerFrontMat,
    rulerFrontMat,
  ]);
  beamMesh.castShadow = true;
  beamMesh.receiveShadow = true;
  beamVisualGroup.add(beamMesh);

  // Subtle brass end caps
  const capMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.78,
      roughness: 0.25,
    }),
  );
  for (const cx of [-BEAM_LENGTH / 2 - 0.015, BEAM_LENGTH / 2 + 0.015]) {
    const cap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.03, BEAM_HALF_H * 2 + 0.012, BEAM_DEPTH + 0.012)),
      capMat,
    );
    cap.position.x = cx;
    beamVisualGroup.add(cap);
  }

  // Beam self-weight arrow & moment arm (world space)
  beamWeightArrowGroup = createVectorArrow(0xf59e0b, 0.025);
  scene.add(beamWeightArrowGroup);
  beamWeightArmGroup = new THREE.Group();
  beamWeightArmLine = createDashedLine(0xfbbf24, 0.12, 0.08);
  beamWeightArmGroup.add(beamWeightArmLine);
  scene.add(beamWeightArmGroup);

  // Center of Mass Marker (world space)
  comGroup = new THREE.Group();
  const comTex = buildComSpriteTexture();
  comBadge = new THREE.Sprite(
    trackMat(new THREE.SpriteMaterial({ map: comTex, depthTest: false })),
  );
  comBadge.scale.set(0.32, 0.32, 1);
  comBadge.renderOrder = 10;
  comLine = createDashedLine(0xfacc15, 0.09, 0.07);
  comGroup.add(comLine, comBadge);
  scene.add(comGroup);

  // External Applied Angled Force Group (world space)
  extForceGroup = new THREE.Group();
  extForceArrow = createVectorArrow(0xe879f9, 0.032);
  extPerpArrow = createVectorArrow(0x34d399, 0.022);
  extParLine = createDashedLine(0xc084fc, 0.09, 0.06);
  extActionLine = createDashedLine(0xe879f9, 0.12, 0.1);
  (extActionLine.material as THREE.LineDashedMaterial).opacity = 0.55;
  extArmLine = createDashedLine(0x34d399, 0.11, 0.07);
  extRightAngleLine = new THREE.Line(
    trackGeo(new THREE.BufferGeometry()),
    trackMat(new THREE.LineBasicMaterial({ color: 0x34d399 })),
  );
  extAngleArcLine = new THREE.Line(
    trackGeo(new THREE.BufferGeometry()),
    trackMat(new THREE.LineBasicMaterial({ color: 0xfbbf24 })),
  );
  extHandleMesh = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.11, 18, 18)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        emissive: 0xa21caf,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.4,
      }),
    ),
  );
  extHandleMesh.userData = { dragType: "ext" };
  extForceGroup.add(
    extForceArrow,
    extPerpArrow,
    extParLine,
    extActionLine,
    extArmLine,
    extRightAngleLine,
    extAngleArcLine,
    extHandleMesh,
  );
  scene.add(extForceGroup);

  syncWeightMeshes();
  resetCameraView();
  lastFrameTime = performance.now();
  animate();
}

function updateRulerTextures() {
  if (!rulerTopMat || !rulerFrontMat) return;
  const oldTop = rulerTopMat.map;
  const oldFront = rulerFrontMat.map;
  rulerTopMat.map = buildRulerTexture("top");
  rulerFrontMat.map = buildRulerTexture("front");
  rulerTopMat.needsUpdate = true;
  rulerFrontMat.needsUpdate = true;
  oldTop?.dispose();
  oldFront?.dispose();
}

function createWeightMeshRecord(w: PlacedWeight): WeightMeshRecord {
  const tier = getMassTier(w.mass);
  const group = new THREE.Group();
  const labelTex = buildWeightLabelTexture(tier);

  const sideMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: labelTex,
      metalness: tier.metalness,
      roughness: tier.roughness,
    }),
  );
  const capMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: tier.colorHex,
      metalness: tier.metalness + 0.08,
      roughness: Math.max(0.18, tier.roughness - 0.05),
    }),
  );

  // Cylinder body
  const bodyGeo = trackGeo(new THREE.CylinderGeometry(tier.radius, tier.radius * 1.04, tier.height, 28));
  const bodyMesh = new THREE.Mesh(bodyGeo, [sideMat, capMat, capMat]);
  bodyMesh.position.y = tier.height / 2;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyMesh.userData = { dragType: "weight", weightId: w.id };
  group.add(bodyMesh);

  // Top handle knob
  const knobGeo = trackGeo(new THREE.CylinderGeometry(tier.radius * 0.24, tier.radius * 0.34, 0.09, 18));
  const knob = new THREE.Mesh(knobGeo, capMat);
  knob.position.y = tier.height + 0.045;
  knob.userData = { dragType: "weight", weightId: w.id };
  group.add(knob);

  const knobTop = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(tier.radius * 0.29, 16, 12)),
    capMat,
  );
  knobTop.position.y = tier.height + 0.1;
  knobTop.userData = { dragType: "weight", weightId: w.id };
  group.add(knobTop);

  // Glowing selection ring around base
  const ringGeo = trackGeo(new THREE.RingGeometry(tier.radius * 1.08, tier.radius * 1.32, 32));
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    }),
  );
  const selectRing = new THREE.Mesh(ringGeo, ringMat);
  selectRing.position.y = 0.012;
  selectRing.visible = false;
  group.add(selectRing);

  beamVisualGroup.add(group);

  // World-space force vector & moment arm overlay
  const forceGroup = new THREE.Group();
  const forceArrow = createVectorArrow(0xfb7185, 0.025);
  forceGroup.add(forceArrow);
  scene.add(forceGroup);

  const armGroup = new THREE.Group();
  const armLine = createDashedLine(0x34d399, 0.11, 0.07);
  const armDropLine = createDashedLine(0x34d399, 0.08, 0.06);
  (armDropLine.material as THREE.LineDashedMaterial).opacity = 0.5;
  const armTick = createDashedLine(0xfef3c7, 0.5, 0);
  armGroup.add(armLine, armDropLine, armTick);
  scene.add(armGroup);

  return {
    group,
    bodyMesh,
    selectRing,
    forceGroup,
    forceArrow,
    armGroup,
    armLine,
    armDropLine,
    armTick,
    mass: w.mass,
  };
}

function syncWeightMeshes() {
  if (!beamVisualGroup || !scene) return;
  const activeIds = new Set(weights.value.map((w) => w.id));

  // Remove stale
  for (const [id, rec] of weightMeshMap.entries()) {
    if (!activeIds.has(id)) {
      beamVisualGroup.remove(rec.group);
      scene.remove(rec.forceGroup);
      scene.remove(rec.armGroup);
      weightMeshMap.delete(id);
    }
  }

  // Add missing
  for (const w of weights.value) {
    if (!weightMeshMap.has(w.id)) {
      weightMeshMap.set(w.id, createWeightMeshRecord(w));
    }
  }
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const baseZ = 8.4;
  const aspectScale =
    aspect < 1.25 ? Math.min(2.0, 1.25 / Math.max(0.48, aspect)) : 1;
  const finalZ = Math.min(controls.maxDistance * 0.9, baseZ * aspectScale);
  camera.position.set(0.35, 3.05, finalZ);
  controls.target.set(0, 1.5, 0);
  controls.update();
}

// =========================================================================
// Raycasting Drag Interaction Along the Beam
// =========================================================================
const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); // z = 0 plane
const hitPoint = new THREE.Vector3();
let activeDrag:
  | { type: "weight"; id: number }
  | { type: "ext" }
  | null = null;

function updatePointerNdc(e: PointerEvent) {
  if (!canvasRef.value) return;
  const rect = canvasRef.value.getBoundingClientRect();
  pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function getInteractiveObjects(): THREE.Object3D[] {
  const objs: THREE.Object3D[] = [];
  for (const rec of weightMeshMap.values()) {
    objs.push(...rec.group.children.filter((c) => c.userData?.dragType === "weight"));
  }
  if (enableAppliedForce.value && extHandleMesh) {
    objs.push(extHandleMesh);
  }
  return objs;
}

function pickBeamXFromPointer(): number | null {
  if (!camera) return null;
  raycaster.setFromCamera(pointerNdc, camera);
  if (!raycaster.ray.intersectPlane(dragPlane, hitPoint)) return null;
  // Convert world (hitPoint.x, hitPoint.y) into beam-local ruler coordinate
  const dx = hitPoint.x - fulcrumX.value;
  const dy = hitPoint.y - Y_PIVOT;
  const ca = Math.cos(-tiltAngleRad.value);
  const sa = Math.sin(-tiltAngleRad.value);
  const localS = dx * ca - dy * sa;
  return fulcrumX.value + localS;
}

function onCanvasPointerDown(e: PointerEvent) {
  if (!camera || !canvasRef.value || e.button !== 0) return;
  updatePointerNdc(e);
  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObjects(getInteractiveObjects(), false);
  if (hits.length > 0) {
    const data = hits[0]!.object.userData;
    if (data.dragType === "weight") {
      activeDrag = { type: "weight", id: data.weightId };
      selectedWeightId.value = data.weightId;
    } else if (data.dragType === "ext") {
      activeDrag = { type: "ext" };
    }
    if (activeDrag) {
      isDraggingItem.value = true;
      controls.enabled = false;
      canvasRef.value.setPointerCapture(e.pointerId);
      e.stopPropagation();
    }
  }
}

function onCanvasPointerMove(e: PointerEvent) {
  if (!camera) return;
  updatePointerNdc(e);

  if (activeDrag) {
    const beamX = pickBeamXFromPointer();
    if (beamX !== null) {
      const snapped = snapValue(beamX, -MAX_WEIGHT_X, MAX_WEIGHT_X);
      if (activeDrag.type === "weight") {
        const dragId = activeDrag.id;
        const w = weights.value.find((item) => item.id === dragId);
        if (w && w.x !== snapped) {
          w.x = snapped;
          activePresetId.value = "";
        }
      } else {
        if (appliedForceX.value !== snapped) {
          appliedForceX.value = snapped;
          activePresetId.value = "";
        }
      }
    }
    return;
  }

  // Hover feedback
  raycaster.setFromCamera(pointerNdc, camera);
  const hits = raycaster.intersectObjects(getInteractiveObjects(), false);
  if (hits.length > 0) {
    hoveredKind.value = hits[0]!.object.userData.dragType === "ext" ? "ext" : "weight";
  } else {
    hoveredKind.value = "none";
  }
}

function onCanvasPointerUp(e: PointerEvent) {
  if (activeDrag) {
    activeDrag = null;
    isDraggingItem.value = false;
    controls.enabled = true;
    try {
      canvasRef.value?.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if not captured
    }
    updateChart();
  }
}

function onCanvasPointerLeave() {
  if (!activeDrag) hoveredKind.value = "none";
}

// =========================================================================
// Physics Stepping & 3D Synchronization Loop
// =========================================================================
function stepPhysics(dt: number) {
  const bounds = getMaxTiltBoundsRad(fulcrumX.value);
  if (lockBeam.value) {
    tiltAngleRad.value = 0;
    angularVel.value = 0;
    return;
  }

  const substeps = 4;
  const h = dt / substeps;
  const I = totalInertia.value;
  // Viscous damping tuned to feel like a weighty real seesaw
  const damping = 1.65 * Math.sqrt(I);

  let alpha = tiltAngleRad.value;
  let omega = angularVel.value;

  for (let i = 0; i < substeps; i++) {
    const tauNet = computeNetTorqueAt(alpha);
    const acc = (tauNet - damping * omega) / I;
    omega += acc * h;
    alpha += omega * h;

    if (alpha > bounds.max) {
      alpha = bounds.max;
      omega = omega > 0.12 ? -omega * 0.22 : 0;
    } else if (alpha < bounds.min) {
      alpha = bounds.min;
      omega = omega < -0.12 ? -omega * 0.22 : 0;
    }
  }

  // Tiny settle threshold
  if (Math.abs(omega) < 1e-4 && Math.abs(computeNetTorqueAt(alpha)) < 0.05) {
    omega = 0;
  }

  tiltAngleRad.value = alpha;
  angularVel.value = omega;
}

function updateSceneVisuals() {
  if (!fulcrumGroup || !beamPivotGroup) return;

  const xp = fulcrumX.value;
  const alpha = tiltAngleRad.value;
  const ca = Math.cos(alpha);
  const sa = Math.sin(alpha);
  const g = gravity.value;

  // Position fulcrum & beam pivot
  fulcrumGroup.position.x = xp;
  beamPivotGroup.position.set(xp, Y_PIVOT, 0);
  beamVisualGroup.position.set(-xp, 0, 0);
  beamPivotGroup.rotation.z = alpha;

  // Normal Force vector on fulcrum (points straight up)
  const nLen = Math.min(1.65, normalForceY.value / 150);
  normalArrowGroup.visible = showForceVectors.value && normalForceY.value > 0.5;
  if (normalArrowGroup.visible) {
    setArrowVector(
      normalArrowGroup,
      new THREE.Vector3(0, FLOOR_PAD_TOP + 0.08, 0.36),
      new THREE.Vector3(0, 1, 0),
      Math.max(0.35, nLen),
    );
  }

  // Level reference & tilt protractor arc
  levelGuideGroup.visible = showLevelGuides.value;
  if (showLevelGuides.value) {
    const arcPts: THREE.Vector3[] = [];
    const segs = 20;
    const rad = 1.15;
    if (Math.abs(alpha) > 0.008) {
      for (let i = 0; i <= segs; i++) {
        const a = (alpha * i) / segs;
        arcPts.push(new THREE.Vector3(Math.cos(a) * rad, Y_PIVOT + Math.sin(a) * rad, 0.43));
      }
      // Also mirror on left side for visual symmetry
      const arcPts2: THREE.Vector3[] = [];
      for (let i = 0; i <= segs; i++) {
        const a = Math.PI + (alpha * i) / segs;
        arcPts2.push(new THREE.Vector3(Math.cos(a) * rad, Y_PIVOT + Math.sin(a) * rad, 0.43));
      }
      tiltArcLine.geometry.setFromPoints(alpha >= 0 ? arcPts : arcPts2);
      tiltArcLine.visible = true;
    } else {
      tiltArcLine.visible = false;
    }
  }

  // Weights, Force Vectors & Moment Arms
  const fScale = 0.0092; // meters per Newton (capped cleanly)
  for (const w of weights.value) {
    const rec = weightMeshMap.get(w.id);
    if (!rec) continue;
    rec.group.position.set(w.x, BEAM_HALF_H, 0);
    rec.selectRing.visible = w.id === selectedWeightId.value;

    const s = w.x - xp;
    const anchorX = xp + s * ca;
    const anchorY = Y_PIVOT + s * sa;
    const f = w.mass * g;
    const arrowLen = Math.min(1.55, Math.max(0.3, Math.sqrt(f) * 0.115 + f * fScale * 0.25));

    rec.forceGroup.visible = showForceVectors.value;
    if (showForceVectors.value) {
      setArrowVector(
        rec.forceArrow,
        new THREE.Vector3(anchorX, anchorY - BEAM_HALF_H, 0.36),
        new THREE.Vector3(0, -1, 0),
        arrowLen,
      );
    }

    rec.armGroup.visible = showMomentArms.value && Math.abs(s) > 0.04;
    if (rec.armGroup.visible) {
      const armZ = 0.46;
      const armY = Y_PIVOT;
      setLineSegment(
        rec.armLine,
        new THREE.Vector3(xp, armY, armZ),
        new THREE.Vector3(anchorX, armY, armZ),
      );
      setLineSegment(
        rec.armDropLine,
        new THREE.Vector3(anchorX, armY, armZ),
        new THREE.Vector3(anchorX, anchorY, armZ),
      );
      setLineSegment(
        rec.armTick,
        new THREE.Vector3(anchorX, armY - 0.07, armZ),
        new THREE.Vector3(anchorX, armY + 0.07, armZ),
      );
    }
  }

  // Beam self-weight vector
  const mBeam = getEffectiveBeamMass();
  beamWeightArrowGroup.visible = showForceVectors.value && mBeam > 0;
  beamWeightArmGroup.visible =
    showMomentArms.value && mBeam > 0 && Math.abs(xp) > 0.05;
  if (mBeam > 0) {
    const bx = xp + -xp * ca;
    const by = Y_PIVOT + -xp * sa;
    const fb = mBeam * g;
    const bLen = Math.min(1.35, Math.max(0.35, Math.sqrt(fb) * 0.105));
    setArrowVector(
      beamWeightArrowGroup,
      new THREE.Vector3(bx, by - BEAM_HALF_H, -0.34),
      new THREE.Vector3(0, -1, 0),
      bLen,
    );
    if (beamWeightArmGroup.visible) {
      setLineSegment(
        beamWeightArmLine,
        new THREE.Vector3(xp, Y_PIVOT, -0.46),
        new THREE.Vector3(bx, Y_PIVOT, -0.46),
      );
    }
  }

  // Center of Mass Marker
  const hasMass = mBeam > 0 || weights.value.length > 0;
  comGroup.visible = showCoM.value && hasMass;
  if (comGroup.visible) {
    const sCom = centerOfMassX.value - xp;
    const cx = xp + sCom * ca;
    const cy = Y_PIVOT + sCom * sa;
    const badgeY = cy + 0.92;
    comBadge.position.set(cx, badgeY, 0.38);
    setLineSegment(
      comLine,
      new THREE.Vector3(cx, cy, 0.38),
      new THREE.Vector3(cx, badgeY - 0.16, 0.38),
    );
  }

  // External Applied Angled Force Visuals
  extForceGroup.visible = enableAppliedForce.value && appliedForceN.value > 0;
  if (extForceGroup.visible) {
    const s = appliedForceStats.value;
    const ax = xp + s.s * ca;
    const ay = Y_PIVOT + s.s * sa;
    const fDir = new THREE.Vector3(s.fxWorld, s.fyWorld, 0).normalize();
    const fLen = Math.min(1.9, Math.max(0.45, appliedForceN.value * 0.011 + 0.25));
    const appOrigin = new THREE.Vector3(ax, ay + (appliedForceDir.value === "push" ? 0 : 0), 0.38);

    // Draw arrow so push presses onto the beam top and pull pulls from beam top
    const arrowBase =
      appliedForceDir.value === "push"
        ? appOrigin.clone().addScaledVector(fDir, -fLen)
        : appOrigin.clone();
    setArrowVector(extForceArrow, arrowBase, fDir, fLen);

    // Interactive drag handle at application point
    extHandleMesh.position.copy(appOrigin);

    // Perpendicular component arrow (emerald)
    const perpLocal = new THREE.Vector3(
      0,
      appliedForceDir.value === "push" ? -1 : 1,
      0,
    );
    const perpWorld = perpLocal.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), alpha);
    const fPerpLen = fLen * Math.sin((appliedForceAngleDeg.value * Math.PI) / 180);
    setArrowVector(
      extPerpArrow,
      appliedForceDir.value === "push"
        ? appOrigin.clone().addScaledVector(perpWorld, -fPerpLen)
        : appOrigin.clone(),
      perpWorld,
      fPerpLen,
    );

    // Parallel component dashed line
    const parLen =
      fLen * Math.cos((appliedForceAngleDeg.value * Math.PI) / 180) * (s.s >= 0 ? 1 : -1);
    const beamDir = new THREE.Vector3(ca, sa, 0);
    const tipPos =
      appliedForceDir.value === "push"
        ? arrowBase
        : appOrigin.clone().addScaledVector(fDir, fLen);
    const perpTipPos =
      appliedForceDir.value === "push"
        ? appOrigin.clone().addScaledVector(perpWorld, -fPerpLen)
        : appOrigin.clone().addScaledVector(perpWorld, fPerpLen);
    setLineSegment(extParLine, tipPos, perpTipPos);
    extParLine.visible = Math.abs(parLen) > 0.04;

    // Extended Line of Action & Perpendicular Moment Arm d_⊥ from pivot!
    extActionLine.visible = showMomentArms.value;
    extArmLine.visible = showMomentArms.value && Math.abs(s.s) > 0.05;
    extRightAngleLine.visible = showMomentArms.value && s.dPerp > 0.12;
    if (showMomentArms.value) {
      const pStart = appOrigin.clone().addScaledVector(fDir, -3.5);
      const pEnd = appOrigin.clone().addScaledVector(fDir, 3.5);
      pStart.z = 0.36;
      pEnd.z = 0.36;
      setLineSegment(extActionLine, pStart, pEnd);

      const pivotPos = new THREE.Vector3(xp, Y_PIVOT, 0.36);
      const toApp = new THREE.Vector3(ax - xp, ay - Y_PIVOT, 0);
      const proj = toApp.dot(fDir);
      const foot = new THREE.Vector3(
        ax - fDir.x * proj,
        ay - fDir.y * proj,
        0.36,
      );
      setLineSegment(extArmLine, pivotPos, foot);

      // Right-angle square marker at foot facing application point
      if (extRightAngleLine.visible) {
        const uArm = pivotPos.clone().sub(foot).normalize();
        const uLine = proj >= 0 ? fDir : fDir.clone().negate();
        const sz = 0.14;
        const sqA = foot.clone().addScaledVector(uArm, sz);
        const sqB = sqA.clone().addScaledVector(uLine, sz);
        const sqC = foot.clone().addScaledVector(uLine, sz);
        extRightAngleLine.geometry.setFromPoints([sqA, sqB, sqC]);
      }
    }

    // Angle θ arc matching slider value between beam axis and force vector
    const thetaRad = (appliedForceAngleDeg.value * Math.PI) / 180;
    const arcPts: THREE.Vector3[] = [];
    const rArc = 0.56;
    const outwardAngle = Math.atan2(beamDir.y, beamDir.x) + (s.s >= 0 ? 0 : Math.PI);
    const refAngle =
      appliedForceDir.value === "push" ? outwardAngle + Math.PI : outwardAngle;
    const fStartAngle = Math.atan2(
      appliedForceDir.value === "push" ? -fDir.y : fDir.y,
      appliedForceDir.value === "push" ? -fDir.x : fDir.x,
    );
    let delta = fStartAngle - refAngle;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    const nSeg = 18;
    for (let i = 0; i <= nSeg; i++) {
      const ang = refAngle + (delta * i) / nSeg;
      arcPts.push(
        new THREE.Vector3(
          ax + Math.cos(ang) * rArc,
          ay + Math.sin(ang) * rArc,
          0.4,
        ),
      );
    }
    extAngleArcLine.geometry.setFromPoints(arcPts);
    extAngleArcLine.visible = thetaRad > 0.05 && Math.abs(s.s) > 0.05;
  }
}

let lastChartSyncMs = 0;
function animate() {
  animFrameId = requestAnimationFrame(animate);
  const now = performance.now();
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  stepPhysics(dt);
  updateSceneVisuals();
  controls?.update();
  renderer?.render(scene, camera);

  // Periodically refresh live torque chart while beam tilts or dragging
  if (now - lastChartSyncMs > 120 && (Math.abs(angularVel.value) > 0.01 || isDraggingItem.value)) {
    updateChart();
    lastChartSyncMs = now;
  }
}

// =========================================================================
// Chart.js (CCW vs CW vs Net OR Per-Item Breakdown)
// =========================================================================
let chartInstance: Chart | null = null;
let chartInstanceMode: ChartMode | null = null;

function buildChartConfig(mode: ChartMode): ChartConfiguration {
  const isDark =
    typeof document !== "undefined" &&
    (document.documentElement.getAttribute("data-theme") === "dark" ||
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  const tickColor = isDark ? "#cbd5e1" : "#334155";
  const gridColor = isDark ? "rgba(148,163,184,0.16)" : "rgba(100,116,139,0.2)";

  if (mode === "summary") {
    return {
      type: "bar",
      data: {
        labels: [ui.value.chartLabelCcw, ui.value.chartLabelCw, ui.value.chartLabelNet],
        datasets: [
          {
            label: ui.value.chartAxisTorque,
            data: [
              Number(ccwTorqueMag.value.toFixed(2)),
              Number(cwTorqueMag.value.toFixed(2)),
              Number(netTorque.value.toFixed(2)),
            ],
            backgroundColor: [
              "rgba(16, 185, 129, 0.78)",
              "rgba(244, 63, 94, 0.78)",
              Math.abs(netTorque.value) <= EQUILIBRIUM_EPS
                ? "rgba(56, 189, 248, 0.8)"
                : "rgba(245, 158, 11, 0.85)",
            ],
            borderColor: ["#10b981", "#f43f5e", "#f59e0b"],
            borderWidth: 1.5,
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
              label: (ctx) => `${Number(ctx.parsed.y).toFixed(2)} N·m`,
            },
          },
        },
        scales: {
          x: {
            ticks: { color: tickColor, font: { size: 11, weight: "bold" } },
            grid: { display: false },
          },
          y: {
            title: {
              display: true,
              text: ui.value.chartAxisTorqueMag,
              color: tickColor,
              font: { size: 11 },
            },
            ticks: { color: tickColor, font: { size: 10 } },
            grid: { color: gridColor },
          },
        },
      },
    };
  }

  // Breakdown mode
  const rows = torqueBreakdownRows.value;
  return {
    type: "bar",
    data: {
      labels: rows.map((r) => r.name),
      datasets: [
        {
          label: ui.value.chartAxisTorque,
          data: rows.map((r) => Number(r.torque.toFixed(2))),
          backgroundColor: rows.map((r) =>
            r.torque >= 0 ? "rgba(16, 185, 129, 0.78)" : "rgba(244, 63, 94, 0.78)",
          ),
          borderColor: rows.map((r) => (r.torque >= 0 ? "#10b981" : "#f43f5e")),
          borderWidth: 1.5,
          borderRadius: 5,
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
            label: (ctx) => `${formatSigned(Number(ctx.parsed.y), 2)} N·m`,
          },
        },
      },
      scales: {
        x: {
          ticks: { color: tickColor, font: { size: 10 } },
          grid: { display: false },
        },
        y: {
          title: {
            display: true,
            text: ui.value.chartAxisTorque,
            color: tickColor,
            font: { size: 11 },
          },
          ticks: { color: tickColor, font: { size: 10 } },
          grid: { color: gridColor },
        },
      },
    },
  };
}

function updateChart() {
  if (!chartCanvasRef.value || !import.meta.client) return;
  const mode = chartMode.value;

  if (chartInstance && chartInstanceMode !== mode) {
    chartInstance.destroy();
    chartInstance = null;
  }

  const config = buildChartConfig(mode);
  if (chartInstance) {
    chartInstance.data = config.data;
    if (config.options?.scales) {
      chartInstance.options.scales = config.options.scales;
    }
    chartInstance.update();
  } else {
    chartInstance = new Chart(chartCanvasRef.value, config);
    chartInstanceMode = mode;
  }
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

// Reactive Watchers
watch(locale, () => {
  updateRulerTextures();
  updateChart();
});

watch(
  [
    chartMode,
    fulcrumX,
    useBeamMass,
    beamMass,
    gravity,
    enableAppliedForce,
    appliedForceN,
    appliedForceX,
    appliedForceAngleDeg,
    appliedForceDir,
  ],
  () => {
    updateChart();
  },
);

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
    updateChart();
    window.addEventListener("resize", handleWindowResize);
  });
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", handleWindowResize);
  stopResize();
  if (animFrameId !== null) cancelAnimationFrame(animFrameId);
  for (const t of disposableTextures) t.dispose();
  for (const g of disposableGeos) g.dispose();
  for (const m of disposableMats) m.dispose();
  rulerTopMat?.map?.dispose();
  rulerFrontMat?.map?.dispose();
  chartInstance?.destroy();
  controls?.dispose();
  renderer?.dispose();
});
</script>
