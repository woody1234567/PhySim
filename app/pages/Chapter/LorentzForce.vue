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
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[230px]"
        >
          <div
            class="font-bold text-sky-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon name="lucide:magnet" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.statusLabel }}</span>
            <span :class="statusColorClass" class="font-semibold">{{
              statusText
            }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudTime }}</span>
            <span>{{ liveData.t }} s</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-emerald-300">
            <span>|v|</span>
            <span>{{ liveData.speed }} m/s</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-rose-300">
            <span>|F<sub>net</sub>|</span>
            <span>{{ liveData.fNet }} N</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-sky-300">
              <span>r<sub>L</sub></span>
              <span>{{ formattedLarmor }}</span>
            </div>
            <div class="flex justify-between gap-4 text-amber-300">
              <span>|v<sub>d</sub>|</span>
              <span>{{ theoretical.driftSpeed.toFixed(2) }} m/s</span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>{{ ui.hudKe }}</span>
              <span>{{ liveData.ke }} J</span>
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
              showVectors
                ? 'btn-primary border-primary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleVectorsTitle"
            @click="showVectors = !showVectors"
          >
            <Icon name="lucide:move-up-right" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.vectors }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showFieldLines
                ? 'btn-info border-info'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleFieldsTitle"
            @click="showFieldLines = !showFieldLines"
          >
            <Icon name="lucide:grid-3x3" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.fields }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showPreview
                ? 'btn-secondary border-secondary'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.togglePreviewTitle"
            @click="showPreview = !showPreview"
          >
            <Icon name="lucide:spline" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.preview }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              followCamera
                ? 'btn-accent border-accent'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleFollowTitle"
            @click="followCamera = !followCamera"
          >
            <Icon name="lucide:video" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.follow }}</span>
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

      <!-- Bottom Overlay Bar (Status Badge + Legend) -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <!-- Regime / Velocity Selector / Out-of-bounds Badge -->
        <div
          v-if="statusNotice"
          class="rounded-xl backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2 font-mono text-[10px] sm:text-xs shadow-lg border flex items-center gap-1.5 max-w-full"
          :class="statusNotice.classes"
        >
          <Icon :name="statusNotice.icon" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
          <span class="leading-snug">{{ statusNotice.text }}</span>
        </div>

        <!-- Vector & Field Legend -->
        <div
          v-if="showVectors || showFieldLines"
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-white backdrop-blur-sm px-2.5 py-1 sm:px-3 sm:py-1.5 text-[10px] sm:text-[11px] font-mono shadow border border-white/10 flex flex-wrap gap-x-2.5 sm:gap-x-3 gap-y-0.5 sm:gap-y-1"
        >
          <span v-if="showVectors" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
            v
          </span>
          <span v-if="showVectors" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-sky-400"></span>
            F<sub>B</sub>
          </span>
          <span v-if="showVectors" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-amber-400"></span>
            F<sub>E</sub>
          </span>
          <span v-if="showVectors" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-rose-400"></span>
            F<sub>net</sub>
          </span>
          <span v-if="showFieldLines" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-sm bg-cyan-400/80"></span>
            B
          </span>
          <span
            v-if="showFieldLines && hasElectricField"
            class="flex items-center gap-1"
          >
            <span class="inline-block w-2 h-2 rounded-sm bg-yellow-400/80"></span>
            E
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
                  1. 羅侖茲力方程式
                </h4>
                <p>
                  帶電量為 <MathLatex formula="q" />、質量為
                  <MathLatex formula="m" /> 的粒子，在均勻電場
                  <MathLatex formula="\vec{E}" /> 與磁場
                  <MathLatex formula="\vec{B}" /> 中以速度
                  <MathLatex formula="\vec{v}" /> 運動時，所受的總電磁力為：
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="\vec{F} = \vec{F}_E + \vec{F}_B = q\left(\vec{E} + \vec{v} \times \vec{B}\right)"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  磁力 <MathLatex formula="\vec{F}_B = q(\vec{v} \times \vec{B})" />
                  永遠垂直於速度 <MathLatex formula="\vec{v}" />，因此
                  <strong>磁力對帶電粒子不作功</strong>
                  （<MathLatex formula="W_B = 0" />）。當
                  <MathLatex formula="\vec{E} = 0" /> 時，粒子速率與動能維持恆定。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. 迴旋半徑、週期與螺旋線
                </h4>
                <p>
                  在純均勻磁場 <MathLatex formula="\vec{B} = (0, B_y, 0)" />
                  下，可將初速度拆解為垂直磁場分量
                  <MathLatex formula="v_\perp" /> 與平行磁場分量
                  <MathLatex formula="v_\parallel" />：
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg text-center my-2 space-y-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="r_L = \frac{m v_\perp}{|q|\,|B|}, \quad \omega_c = \frac{|q|\,|B|}{m}, \quad T_c = \frac{2\pi m}{|q|\,|B|}"
                    :inline="false"
                  />
                  <MathLatex
                    formula="p = v_\parallel T_c = \frac{2\pi m v_\parallel}{|q|\,|B|}"
                    :inline="false"
                  />
                </div>
                <ul class="list-disc ml-6 space-y-1 text-xs">
                  <li>
                    <strong>仰角 α = 0°：</strong>粒子在水平面進行等速率圓周運動。
                  </li>
                  <li>
                    <strong>仰角 α ≠ 0°：</strong>粒子沿著磁場方向等速前進並同時迴旋，形成 3D 螺旋線。
                  </li>
                  <li>
                    <strong>正負電荷反向：</strong>將 <MathLatex formula="q" />
                    變號會使旋轉手性反轉（右手定則）。
                  </li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. 正交電磁場：漂移運動與速度選擇器
                </h4>
                <p>
                  當電場 <MathLatex formula="\vec{E}" /> 與磁場
                  <MathLatex formula="\vec{B}" /> 相互垂直時，粒子會產生與電荷正負無關的
                  <MathLatex formula="\vec{E} \times \vec{B}" /> 漂移速度：
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="\vec{v}_d = \frac{\vec{E} \times \vec{B}}{B^2}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  若粒子的初速度恰好滿足
                  <MathLatex formula="\vec{v}_0 = \vec{v}_d" />（例如
                  <MathLatex formula="v_z = E_x / B_y" />），則電力與磁力大小相等、方向相反，合力為零，粒子會維持直線運動——這正是質譜儀中<strong>速度選擇器</strong>的原理。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  4. 數值積分方法（Boris Pusher）
                </h4>
                <p class="text-xs opacity-85">
                  本模擬採用電漿物理標準的 <strong>Boris 積分器</strong>：將電場半步加速與磁場純旋轉分離，在
                  <MathLatex formula="\vec{E} = 0" />
                  時能保持時間可逆與極佳的動能守恆精度，避免一般歐拉法造成的軌跡發散。
                </p>
              </section>
            </template>

            <template v-else>
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. The Lorentz Force Law
                </h4>
                <p>
                  A particle with charge <MathLatex formula="q" /> and mass
                  <MathLatex formula="m" /> moving at velocity
                  <MathLatex formula="\vec{v}" /> through uniform electric field
                  <MathLatex formula="\vec{E}" /> and magnetic field
                  <MathLatex formula="\vec{B}" /> experiences:
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="\vec{F} = \vec{F}_E + \vec{F}_B = q\left(\vec{E} + \vec{v} \times \vec{B}\right)"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  Because
                  <MathLatex formula="\vec{F}_B = q(\vec{v} \times \vec{B})" />
                  is always perpendicular to <MathLatex formula="\vec{v}" />, the
                  <strong>magnetic force does zero work</strong>
                  (<MathLatex formula="W_B = 0" />). When
                  <MathLatex formula="\vec{E} = 0" />, speed and kinetic energy
                  are strictly conserved.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. Cyclotron Radius, Period &amp; Helices
                </h4>
                <p>
                  In a uniform vertical field
                  <MathLatex formula="\vec{B} = (0, B_y, 0)" />, decompose
                  velocity into perpendicular
                  (<MathLatex formula="v_\perp" />) and parallel
                  (<MathLatex formula="v_\parallel" />) components:
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg text-center my-2 space-y-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="r_L = \frac{m v_\perp}{|q|\,|B|}, \quad \omega_c = \frac{|q|\,|B|}{m}, \quad T_c = \frac{2\pi m}{|q|\,|B|}"
                    :inline="false"
                  />
                  <MathLatex
                    formula="p = v_\parallel T_c = \frac{2\pi m v_\parallel}{|q|\,|B|}"
                    :inline="false"
                  />
                </div>
                <ul class="list-disc ml-6 space-y-1 text-xs">
                  <li>
                    <strong>Pitch α = 0°:</strong> Uniform circular motion in the horizontal plane.
                  </li>
                  <li>
                    <strong>Pitch α ≠ 0°:</strong> 3D helical trajectory spiraling along the field lines.
                  </li>
                  <li>
                    <strong>Sign of q:</strong> Reversing the charge flips the handedness of rotation (right-hand rule).
                  </li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. Crossed Fields: E × B Drift &amp; Velocity Selector
                </h4>
                <p>
                  With perpendicular <MathLatex formula="\vec{E}" /> and
                  <MathLatex formula="\vec{B}" />, the guiding center drifts
                  independently of charge sign and mass:
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="\vec{v}_d = \frac{\vec{E} \times \vec{B}}{B^2}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  When <MathLatex formula="\vec{v}_0 = \vec{v}_d" /> (for
                  example <MathLatex formula="v_z = E_x / B_y" />), the electric
                  and magnetic forces cancel completely and the particle travels
                  in a straight line — the principle of a
                  <strong>velocity selector</strong>.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  4. Numerical Method (Boris Pusher)
                </h4>
                <p class="text-xs opacity-85">
                  This simulation uses the standard plasma-physics
                  <strong>Boris integrator</strong>, splitting electric kicks and
                  exact magnetic rotation. It is time-reversible and preserves
                  kinetic energy cleanly when <MathLatex formula="\vec{E} = 0" />.
                </p>
              </section>
            </template>
          </div>

          <div class="modal-action mt-6">
            <button type="button" class="btn btn-primary" @click="showHelpModal = false">
              {{ ui.gotIt }}
            </button>
          </div>
        </div>
        <form method="dialog" class="modal-backdrop">
          <button type="button" @click="showHelpModal = false">
            {{ ui.close }}
          </button>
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
        class="px-3 py-2.5 lg:px-4 lg:py-3 bg-base-100 border-b border-base-300 flex items-center justify-between gap-2"
      >
        <div class="min-w-0">
          <h1 class="text-sm lg:text-base font-bold leading-tight truncate flex items-center gap-1.5">
            <Icon name="lucide:magnet" class="h-4 w-4 text-primary shrink-0" />
            <span>{{ ui.title }}</span>
          </h1>
          <p class="text-[11px] text-base-content/65 truncate mt-0.5">
            F = q(E + v × B)
          </p>
        </div>
        <span class="badge badge-primary badge-soft badge-sm shrink-0">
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
        <!-- 1. Control Panel -->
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
            <!-- Primary Actions -->
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                class="btn btn-primary btn-sm lg:btn-xs gap-1.5"
                @click="restartSimulation"
              >
                <Icon name="lucide:play" class="h-3.5 w-3.5" />
                {{ ui.startReset }}
              </button>
              <button
                type="button"
                class="btn btn-outline btn-sm lg:btn-xs gap-1.5"
                :disabled="!hasStarted"
                @click="togglePause"
              >
                <Icon
                  :name="isRunning ? 'lucide:pause' : 'lucide:play'"
                  class="h-3.5 w-3.5"
                />
                {{ isRunning ? ui.pause : ui.resume }}
              </button>
            </div>

            <!-- Presets -->
            <div class="space-y-1.5">
              <label class="text-xs font-semibold text-base-content/75 block">
                {{ ui.presetsLabel }}
              </label>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="preset in presetList"
                  :key="preset.id"
                  type="button"
                  class="btn h-7 lg:h-6 min-h-0 px-2 text-[11px] font-medium truncate"
                  :class="
                    activePreset === preset.id
                      ? 'btn-primary'
                      : 'btn-soft btn-neutral'
                  "
                  @click="applyPreset(preset.id)"
                >
                  {{ preset.label }}
                </button>
              </div>
            </div>

            <div class="divider my-1 text-[10px] uppercase tracking-wider opacity-60">
              {{ ui.particleSection }}
            </div>

            <!-- Charge q -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.chargeLabel }} (q)</span>
                <span
                  class="font-mono font-semibold"
                  :class="
                    params.q > 0
                      ? 'text-error'
                      : params.q < 0
                        ? 'text-info'
                        : 'text-base-content/60'
                  "
                >
                  {{ params.q > 0 ? `+${params.q.toFixed(1)}` : params.q.toFixed(1) }} C
                </span>
              </div>
              <input
                v-model.number="params.q"
                type="range"
                min="-3"
                max="3"
                step="0.1"
                class="range range-sm lg:range-xs range-primary w-full"
                @input="onParamInput"
              />
            </div>

            <!-- Mass m -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.massLabel }} (m)</span>
                <span class="font-mono font-semibold">{{ params.m.toFixed(1) }} kg</span>
              </div>
              <input
                v-model.number="params.m"
                type="range"
                min="0.5"
                max="5"
                step="0.1"
                class="range range-sm lg:range-xs w-full"
                @input="onParamInput"
              />
            </div>

            <!-- Initial Speed v0 -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.speedLabel }} (v<sub>0</sub>)</span>
                <span class="font-mono font-semibold text-success">
                  {{ params.v0.toFixed(1) }} m/s
                </span>
              </div>
              <input
                v-model.number="params.v0"
                type="range"
                min="0"
                max="12"
                step="0.1"
                class="range range-sm lg:range-xs range-success w-full"
                @input="onParamInput"
              />
            </div>

            <!-- Pitch Angle alpha -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.pitchLabel }} (α)</span>
                <span class="font-mono font-semibold">{{ params.pitchDeg }}°</span>
              </div>
              <input
                v-model.number="params.pitchDeg"
                type="range"
                min="-75"
                max="75"
                step="1"
                class="range range-sm lg:range-xs w-full"
                @input="onParamInput"
              />
            </div>

            <div class="divider my-1 text-[10px] uppercase tracking-wider opacity-60">
              {{ ui.fieldsSection }}
            </div>

            <!-- Magnetic Field By -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.bFieldLabel }} (B<sub>y</sub>)</span>
                <span class="font-mono font-semibold text-info">
                  {{ params.By > 0 ? `+${params.By.toFixed(1)}` : params.By.toFixed(1) }} T
                </span>
              </div>
              <input
                v-model.number="params.By"
                type="range"
                min="-3"
                max="3"
                step="0.1"
                class="range range-sm lg:range-xs range-info w-full"
                @input="onParamInput"
              />
            </div>

            <!-- Electric Field Ex -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.eFieldXLabel }} (E<sub>x</sub>)</span>
                <span class="font-mono font-semibold text-warning">
                  {{ params.Ex > 0 ? `+${params.Ex.toFixed(1)}` : params.Ex.toFixed(1) }} V/m
                </span>
              </div>
              <input
                v-model.number="params.Ex"
                type="range"
                min="-6"
                max="6"
                step="0.2"
                class="range range-sm lg:range-xs range-warning w-full"
                @input="onParamInput"
              />
            </div>

            <!-- Electric Field Ey -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.eFieldYLabel }} (E<sub>y</sub>)</span>
                <span class="font-mono font-semibold text-warning">
                  {{ params.Ey > 0 ? `+${params.Ey.toFixed(1)}` : params.Ey.toFixed(1) }} V/m
                </span>
              </div>
              <input
                v-model.number="params.Ey"
                type="range"
                min="-4"
                max="4"
                step="0.2"
                class="range range-sm lg:range-xs range-warning w-full"
                @input="onParamInput"
              />
            </div>

            <!-- Electric Field Ez -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.eFieldZLabel }} (E<sub>z</sub>)</span>
                <span class="font-mono font-semibold text-warning">
                  {{ params.Ez > 0 ? `+${params.Ez.toFixed(1)}` : params.Ez.toFixed(1) }} V/m
                </span>
              </div>
              <input
                v-model.number="params.Ez"
                type="range"
                min="-6"
                max="6"
                step="0.2"
                class="range range-sm lg:range-xs range-warning w-full"
                @input="onParamInput"
              />
            </div>

            <!-- Time Scale -->
            <div class="space-y-1 pt-1 border-t border-base-200">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.timeScaleLabel }}</span>
                <span class="font-mono font-semibold">
                  {{ params.timeScale.toFixed(2) }}×
                </span>
              </div>
              <input
                v-model.number="params.timeScale"
                type="range"
                min="0.25"
                max="2.5"
                step="0.05"
                class="range range-sm lg:range-xs range-secondary w-full"
              />
            </div>

            <!-- Ghost Trail Utility -->
            <button
              type="button"
              class="btn btn-ghost btn-sm lg:btn-xs w-full gap-1.5 border border-base-300"
              :disabled="ghostCount === 0"
              @click="clearGhostTrails"
            >
              <Icon name="lucide:trash-2" class="h-3.5 w-3.5" />
              {{ ui.clearGhosts }} ({{ ghostCount }})
            </button>
          </div>
        </div>

        <!-- 2. Analysis Charts Panel -->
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
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <select
              v-model="selectedChart"
              class="select select-bordered select-sm lg:select-xs w-full"
              @change="rebuildChart"
            >
              <option value="forces">{{ ui.chartForces }}</option>
              <option value="energy">{{ ui.chartEnergy }}</option>
              <option value="orbit">{{ ui.chartOrbit }}</option>
            </select>
            <div class="h-60 sm:h-64 lg:h-52 w-full relative">
              <canvas ref="chartCanvasRef"></canvas>
            </div>
            <p class="text-[11px] text-base-content/65 leading-snug">
              {{ chartHint }}
            </p>
          </div>
        </div>

        <!-- 3. Live Data Panel -->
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
            <div class="grid grid-cols-2 gap-1.5 text-[11px] font-mono">
              <div class="bg-base-200/70 rounded-lg p-2">
                <div class="text-base-content/60 font-sans text-[10px]">
                  {{ ui.dataPos }} (m)
                </div>
                <div class="font-semibold mt-0.5">
                  ({{ liveData.x }}, {{ liveData.y }}, {{ liveData.z }})
                </div>
              </div>
              <div class="bg-base-200/70 rounded-lg p-2">
                <div class="text-base-content/60 font-sans text-[10px]">
                  {{ ui.dataVel }} (m/s)
                </div>
                <div class="font-semibold mt-0.5 text-success">
                  ({{ liveData.vx }}, {{ liveData.vy }}, {{ liveData.vz }})
                </div>
              </div>
              <div class="bg-base-200/70 rounded-lg p-2">
                <div class="text-base-content/60 font-sans text-[10px]">
                  |F<sub>B</sub>| ({{ ui.dataMagForce }})
                </div>
                <div class="font-semibold mt-0.5 text-info">
                  {{ liveData.fB }} N
                </div>
              </div>
              <div class="bg-base-200/70 rounded-lg p-2">
                <div class="text-base-content/60 font-sans text-[10px]">
                  |F<sub>E</sub>| ({{ ui.dataElecForce }})
                </div>
                <div class="font-semibold mt-0.5 text-warning">
                  {{ liveData.fE }} N
                </div>
              </div>
              <div class="bg-base-200/70 rounded-lg p-2">
                <div class="text-base-content/60 font-sans text-[10px]">
                  |F<sub>net</sub>| ({{ ui.dataNetForce }})
                </div>
                <div class="font-semibold mt-0.5 text-error">
                  {{ liveData.fNet }} N
                </div>
              </div>
              <div class="bg-base-200/70 rounded-lg p-2">
                <div class="text-base-content/60 font-sans text-[10px]">
                  {{ ui.dataKe }} (K)
                </div>
                <div class="font-semibold mt-0.5">{{ liveData.ke }} J</div>
              </div>
            </div>

            <!-- Work & Conservation Verification -->
            <div
              class="rounded-lg border border-base-300 p-2 text-[11px] font-mono space-y-1"
            >
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.dataWorkB }}</span>
                <span class="text-info font-semibold">0.000 J</span>
              </div>
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.dataWorkE }}</span>
                <span class="text-warning font-semibold">{{ liveData.workE }} J</span>
              </div>
              <div class="flex justify-between">
                <span class="font-sans text-base-content/70">{{ ui.dataDrift }}</span>
                <span class="font-semibold">{{ liveData.driftPct }} %</span>
              </div>
            </div>

            <!-- Theoretical Quantities -->
            <div class="space-y-1 text-[11px] border-t border-base-200 pt-2">
              <div class="font-bold text-xs text-base-content/80">
                {{ ui.theoryHeader }}
              </div>
              <div class="flex justify-between font-mono">
                <span class="font-sans text-base-content/70">{{ ui.larmorLabel }}</span>
                <span>{{ formattedLarmor }}</span>
              </div>
              <div class="flex justify-between font-mono">
                <span class="font-sans text-base-content/70">{{ ui.omegaLabel }}</span>
                <span>{{ theoretical.omegaC.toFixed(2) }} rad/s</span>
              </div>
              <div class="flex justify-between font-mono">
                <span class="font-sans text-base-content/70">{{ ui.periodLabel }}</span>
                <span>{{ formattedPeriod }}</span>
              </div>
              <div class="flex justify-between font-mono">
                <span class="font-sans text-base-content/70">{{ ui.pitchTheoryLabel }}</span>
                <span>{{ formattedPitch }}</span>
              </div>
              <div class="flex justify-between font-mono">
                <span class="font-sans text-base-content/70">{{ ui.driftTheoryLabel }}</span>
                <span>{{ theoretical.driftSpeed.toFixed(2) }} m/s</span>
              </div>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full gap-1.5"
              :disabled="historyLength === 0"
              @click="exportCsv"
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
type ChartMode = "forces" | "energy" | "orbit";
type PresetId =
  | "circular"
  | "helix"
  | "drift"
  | "selector"
  | "spiral"
  | "negative";
type SimState = "ready" | "running" | "paused" | "exited";

interface TelemetrySample {
  t: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  fB: number;
  fE: number;
  fNet: number;
  ke: number;
}

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const CHAMBER_RADIUS = 16;
const CHAMBER_Y_LIMIT = 11.5;
const COIL_Y = 9.5;
const COIL_RADIUS = 13;
const FIXED_DT = 1 / 120;
const BORIS_SUBSTEPS = 8;
const MAX_TRAIL_POINTS = 1800;
const MAX_GHOSTS = 3;
const MAX_CHART_POINTS = 260;

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        metaTitle: "羅侖茲力實驗室 - PhySim",
        metaDesc:
          "互動式 3D 電磁學模擬：探索帶電粒子在均勻電場與磁場中的羅侖茲力、迴旋圓周、螺旋線、E × B 漂移與速度選擇器。",
        title: "羅侖茲力實驗室",
        domainBadge: "電磁學",
        loadingEnv: "正在初始化 3D 電磁場環境...",
        hudTitle: "羅侖茲力監控",
        statusLabel: "狀態",
        statusReady: "就緒",
        statusRunning: "模擬中",
        statusPaused: "已暫停",
        statusExited: "已離開腔體",
        hudTime: "時間",
        hudKe: "動能 K",
        vectors: "向量",
        fields: "場線",
        preview: "預測",
        follow: "跟隨",
        toggleVectorsTitle: "顯示 / 隱藏速度與受力向量",
        toggleFieldsTitle: "顯示 / 隱藏電場與磁場箭頭",
        togglePreviewTitle: "顯示 / 隱藏理論預測軌跡",
        toggleFollowTitle: "鏡頭跟隨帶電粒子",
        resetCameraTitle: "重設視角",
        helpTitle: "物理原理與說明",
        dragResizeTitle: "拖曳調整側邊欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        startReset: "開始 / 重置",
        pause: "暫停",
        resume: "繼續",
        presetsLabel: "經典情境預設",
        presetCircular: "迴旋圓周",
        presetHelix: "3D 螺旋線",
        presetDrift: "E×B 漂移",
        presetSelector: "速度選擇器",
        presetSpiral: "電場加速螺旋",
        presetNegative: "負電荷反向",
        particleSection: "帶電粒子參數",
        fieldsSection: "電磁場參數",
        chargeLabel: "電荷量",
        massLabel: "質量",
        speedLabel: "初速率",
        pitchLabel: "仰角（與水平面）",
        bFieldLabel: "磁場",
        eFieldXLabel: "電場 X 分量",
        eFieldYLabel: "電場 Y 分量",
        eFieldZLabel: "電場 Z 分量",
        timeScaleLabel: "時間倍率",
        clearGhosts: "清除殘影軌跡",
        chartForces: "受力大小隨時間變化 (|FB|, |FE|, |Fnet|)",
        chartEnergy: "動能 K 與速率 |v| 隨時間變化",
        chartOrbit: "俯視軌道投影 (x – z 平面)",
        chartHintForces:
          "在均勻純磁場中 |FB| 保持定值；於速度選擇器條件下 |FE| 與 |FB| 大小相等使淨力歸零。",
        chartHintEnergy:
          "磁力恆垂直於速度而不作功，因此 E = 0 時動能 K 與速率完全守恆。",
        chartHintOrbit:
          "顯示粒子在水平面 (x – z) 的投影路徑，可直接觀察迴旋半徑 rL 或擺線漂移。",
        dataPos: "位置",
        dataVel: "速度",
        dataMagForce: "磁力",
        dataElecForce: "電力",
        dataNetForce: "合力",
        dataKe: "動能",
        dataWorkB: "磁力作功 WB",
        dataWorkE: "電力作功 WE",
        dataDrift: "能量誤差",
        theoryHeader: "理論特徵量",
        larmorLabel: "迴旋半徑 rL",
        omegaLabel: "迴旋角頻率 ωc",
        periodLabel: "迴旋週期 Tc",
        pitchTheoryLabel: "螺距 p",
        driftTheoryLabel: "漂移速率 |vd|",
        exportCsv: "匯出 CSV 數據",
        modalTitle: "羅侖茲力物理原理",
        gotIt: "了解",
        close: "關閉",
        selectorBadge: "速度選擇器平衡：F_E + F_B ≈ 0（直線通過）",
        neutralBadge: "中性粒子 (q = 0)：不受電磁力作用，等速直線前進",
        exitedBadge: "粒子已離開實驗腔體，請按「開始 / 重置」重新發射",
        axisTime: "時間 t (s)",
        axisForce: "受力大小 (N)",
        axisEnergy: "動能 K (J)",
        axisSpeed: "速率 |v| (m/s)",
        axisX: "位置 x (m)",
        axisZ: "位置 z (m)",
        dsOrbit: "軌道 (x, z)",
      }
    : {
        metaTitle: "Lorentz Force Lab - PhySim",
        metaDesc:
          "Interactive 3D electromagnetism simulation: explore Lorentz force, cyclotron orbits, helices, E × B drift, and velocity selectors.",
        title: "Lorentz Force Lab",
        domainBadge: "EM",
        loadingEnv: "Initializing 3D electromagnetic chamber...",
        hudTitle: "Lorentz Monitor",
        statusLabel: "Status",
        statusReady: "Ready",
        statusRunning: "Running",
        statusPaused: "Paused",
        statusExited: "Exited",
        hudTime: "Time",
        hudKe: "KE",
        vectors: "Vectors",
        fields: "Fields",
        preview: "Preview",
        follow: "Follow",
        toggleVectorsTitle: "Toggle velocity and force vectors",
        toggleFieldsTitle: "Toggle electric and magnetic field arrows",
        togglePreviewTitle: "Toggle predicted trajectory curve",
        toggleFollowTitle: "Follow the charged particle",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Physics guide & equations",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        startReset: "Start / Reset",
        pause: "Pause",
        resume: "Resume",
        presetsLabel: "Classic Presets",
        presetCircular: "Cyclotron",
        presetHelix: "3D Helix",
        presetDrift: "E×B Drift",
        presetSelector: "Vel. Selector",
        presetSpiral: "E-Accel Spiral",
        presetNegative: "Negative -q",
        particleSection: "Particle Properties",
        fieldsSection: "Electric & Magnetic Fields",
        chargeLabel: "Charge",
        massLabel: "Mass",
        speedLabel: "Initial Speed",
        pitchLabel: "Pitch Angle",
        bFieldLabel: "Magnetic Field",
        eFieldXLabel: "Electric Field X",
        eFieldYLabel: "Electric Field Y",
        eFieldZLabel: "Electric Field Z",
        timeScaleLabel: "Time Scale",
        clearGhosts: "Clear Ghost Trails",
        chartForces: "Force Magnitudes vs Time (|FB|, |FE|, |Fnet|)",
        chartEnergy: "Kinetic Energy K & Speed |v| vs Time",
        chartOrbit: "Top-Down Orbit Projection (x – z)",
        chartHintForces:
          "In a uniform pure B-field |FB| stays constant; in the velocity selector |FE| cancels |FB| so Fnet = 0.",
        chartHintEnergy:
          "Because magnetic force is perpendicular to velocity, it does zero work: K stays constant when E = 0.",
        chartHintOrbit:
          "Horizontal (x – z) projection showing the cyclotron Larmor radius rL or cycloidal E × B drift.",
        dataPos: "Position",
        dataVel: "Velocity",
        dataMagForce: "Magnetic",
        dataElecForce: "Electric",
        dataNetForce: "Net Force",
        dataKe: "Kinetic E",
        dataWorkB: "Magnetic Work WB",
        dataWorkE: "Electric Work WE",
        dataDrift: "Energy Error",
        theoryHeader: "Theoretical Quantities",
        larmorLabel: "Larmor Radius rL",
        omegaLabel: "Cyclotron ωc",
        periodLabel: "Period Tc",
        pitchTheoryLabel: "Helical Pitch p",
        driftTheoryLabel: "Drift Speed |vd|",
        exportCsv: "Export CSV Data",
        modalTitle: "Lorentz Force Physics Guide",
        gotIt: "Got it",
        close: "Close",
        selectorBadge: "Velocity selector balance: F_E + F_B ≈ 0 (straight path)",
        neutralBadge: "Neutral particle (q = 0): no EM force, uniform motion",
        exitedBadge: "Particle exited the chamber — press Start / Reset to relaunch",
        axisTime: "Time t (s)",
        axisForce: "Force Magnitude (N)",
        axisEnergy: "Kinetic Energy K (J)",
        axisSpeed: "Speed |v| (m/s)",
        axisX: "Position x (m)",
        axisZ: "Position z (m)",
        dsOrbit: "Orbit (x, z)",
      },
);

useHead(() => ({
  title: ui.value.metaTitle,
  meta: [{ name: "description", content: ui.value.metaDesc }],
}));

// Responsive & UI state
const isClient = ref(false);
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const showHelpModal = ref(false);
const showVectors = ref(true);
const showFieldLines = ref(true);
const showPreview = ref(true);
const followCamera = ref(false);
const selectedChart = ref<ChartMode>("forces");
const activePreset = ref<PresetId>("circular");
const simState = ref<SimState>("ready");
const ghostCount = ref(0);
const historyLength = ref(0);

// Simulation parameters
const params = reactive({
  q: 1.0,
  m: 1.0,
  By: 1.2,
  Ex: 0.0,
  Ey: 0.0,
  Ez: 0.0,
  v0: 6.0,
  pitchDeg: 0,
  timeScale: 1.0,
});

// Live data display
const liveData = reactive({
  t: "0.00",
  x: "0.00",
  y: "0.00",
  z: "0.00",
  vx: "0.00",
  vy: "0.00",
  vz: "0.00",
  speed: "0.00",
  fB: "0.00",
  fE: "0.00",
  fNet: "0.00",
  ke: "0.00",
  workE: "0.000",
  driftPct: "0.000",
});

const presetList = computed(() => [
  { id: "circular" as PresetId, label: ui.value.presetCircular },
  { id: "helix" as PresetId, label: ui.value.presetHelix },
  { id: "drift" as PresetId, label: ui.value.presetDrift },
  { id: "selector" as PresetId, label: ui.value.presetSelector },
  { id: "spiral" as PresetId, label: ui.value.presetSpiral },
  { id: "negative" as PresetId, label: ui.value.presetNegative },
]);

const hasStarted = computed(() => simState.value !== "ready");
const isRunning = computed(() => simState.value === "running");
const hasElectricField = computed(
  () => Math.hypot(params.Ex, params.Ey, params.Ez) > 0.05,
);

const statusText = computed(() => {
  switch (simState.value) {
    case "running":
      return ui.value.statusRunning;
    case "paused":
      return ui.value.statusPaused;
    case "exited":
      return ui.value.statusExited;
    default:
      return ui.value.statusReady;
  }
});

const statusColorClass = computed(() => {
  switch (simState.value) {
    case "running":
      return "text-emerald-400";
    case "paused":
      return "text-amber-300";
    case "exited":
      return "text-rose-400";
    default:
      return "text-sky-300";
  }
});

const chartHint = computed(() => {
  if (selectedChart.value === "forces") return ui.value.chartHintForces;
  if (selectedChart.value === "energy") return ui.value.chartHintEnergy;
  return ui.value.chartHintOrbit;
});

// Initial kinematics helper
function getInitialState() {
  const pitchRad = THREE.MathUtils.degToRad(params.pitchDeg);
  const vPerp = params.v0 * Math.cos(pitchRad);
  const vPar = params.v0 * Math.sin(pitchRad);

  // Launch velocity along +Z (horizontal) + +Y (parallel to B)
  const v0 = new THREE.Vector3(0, vPar, vPerp);
  const qB = Math.abs(params.q * params.By);
  const rL = qB > 1e-4 ? (params.m * vPerp) / qB : Infinity;

  // Frame pure/helical motion centered near origin; start near back edge for selector/drift
  let startPos = new THREE.Vector3(0, 0, 0);
  const eMag = Math.hypot(params.Ex, params.Ey, params.Ez);

  if (eMag < 0.05 && Number.isFinite(rL) && rL > 0.05 && rL <= 9.5) {
    // q > 0 & By > 0 moving +Z feels force toward -X, so starting at (+rL, y0, 0) orbits origin!
    const sign = Math.sign(params.q * params.By);
    startPos.set(sign * rL, vPar > 0.1 ? -5.5 : vPar < -0.1 ? 5.5 : 0, 0);
  } else if (Math.abs(params.Ey) > 0.05 && Number.isFinite(rL) && rL <= 8.5) {
    const sign = Math.sign(params.q * params.By || 1);
    const y0 = params.q * params.Ey > 0 ? -6.0 : params.q * params.Ey < 0 ? 6.0 : 0;
    startPos.set(sign * rL, y0, 0);
  } else if (Math.abs(params.Ex) > 0.05 && Math.abs(params.By) > 0.05) {
    // Start at -Z so E x B drift (+Z for Ex*By > 0) travels visibly across the chamber
    const driftZSign = Math.sign(params.Ex * params.By) || 1;
    startPos.set(0, 0, -8.5 * driftZSign);
  } else if (Math.abs(params.Ez) > 0.05 && Math.abs(params.By) > 0.05) {
    const driftXSign = -Math.sign(params.Ez * params.By) || 1;
    startPos.set(-8.5 * driftXSign, 0, 0);
  } else {
    startPos.set(0, 0, -6);
  }

  return { pos: startPos, vel: v0 };
}

const theoretical = computed(() => {
  const pitchRad = THREE.MathUtils.degToRad(params.pitchDeg);
  const vPerp = params.v0 * Math.cos(pitchRad);
  const vPar = params.v0 * Math.sin(pitchRad);
  const absQ = Math.abs(params.q);
  const absB = Math.abs(params.By);
  const qB = absQ * absB;

  const larmorRadius = qB > 1e-4 ? (params.m * vPerp) / qB : null;
  const omegaC = qB > 1e-4 ? qB / params.m : 0;
  const periodC = omegaC > 1e-4 ? (2 * Math.PI) / omegaC : null;
  const pitch = periodC !== null ? vPar * periodC : null;

  const E = new THREE.Vector3(params.Ex, params.Ey, params.Ez);
  const B = new THREE.Vector3(0, params.By, 0);
  const driftVec =
    absB > 1e-4
      ? new THREE.Vector3().crossVectors(E, B).divideScalar(absB * absB)
      : new THREE.Vector3();

  // Check velocity selector balance: |q| > 0, |E| > 0, |B| > 0, |E + v0 x B| ≈ 0
  const { vel } = getInitialState();
  const netRatio =
    absQ > 0.01 && E.length() > 0.1 && absB > 0.1
      ? new THREE.Vector3()
          .copy(E)
          .add(new THREE.Vector3().crossVectors(vel, B))
          .length() / E.length()
      : Infinity;
  const isVelocitySelector = netRatio < 0.03;

  return {
    larmorRadius,
    omegaC,
    periodC,
    pitch,
    driftSpeed: driftVec.length(),
    isVelocitySelector,
  };
});

const formattedLarmor = computed(() =>
  theoretical.value.larmorRadius !== null
    ? `${theoretical.value.larmorRadius.toFixed(2)} m`
    : "∞",
);
const formattedPeriod = computed(() =>
  theoretical.value.periodC !== null
    ? `${theoretical.value.periodC.toFixed(2)} s`
    : "∞",
);
const formattedPitch = computed(() =>
  theoretical.value.pitch !== null
    ? `${theoretical.value.pitch.toFixed(2)} m`
    : "—",
);

const statusNotice = computed(() => {
  if (simState.value === "exited") {
    return {
      icon: "lucide:alert-circle",
      text: ui.value.exitedBadge,
      classes: "bg-rose-950/85 text-rose-100 border-rose-400/40",
    };
  }
  if (Math.abs(params.q) < 0.01) {
    return {
      icon: "lucide:minus-circle",
      text: ui.value.neutralBadge,
      classes: "bg-slate-900/85 text-slate-200 border-slate-400/35",
    };
  }
  if (theoretical.value.isVelocitySelector) {
    return {
      icon: "lucide:scale",
      text: ui.value.selectorBadge,
      classes: "bg-emerald-950/85 text-emerald-100 border-emerald-400/40",
    };
  }
  return null;
});

// Imperative physics state (non-reactive for 60fps performance)
let simTime = 0;
let workElectric = 0;
let initialKE = 0;
const pos = new THREE.Vector3();
const vel = new THREE.Vector3();
const prevPos = new THREE.Vector3();
const forceB = new THREE.Vector3();
const forceE = new THREE.Vector3();
const forceNet = new THREE.Vector3();
const trailPoints: THREE.Vector3[] = [];
const telemetry: TelemetrySample[] = [];
let lastSampleTime = -1;
let lastChartUpdateMs = 0;

// Reusable scratch vectors for Boris integrator
const _eVec = new THREE.Vector3();
const _bVec = new THREE.Vector3();
const _vMinus = new THREE.Vector3();
const _tVec = new THREE.Vector3();
const _sVec = new THREE.Vector3();
const _vPrime = new THREE.Vector3();
const _vPlus = new THREE.Vector3();
const _cross1 = new THREE.Vector3();
const _cross2 = new THREE.Vector3();
const _dr = new THREE.Vector3();

function borisStep(
  p: THREE.Vector3,
  v: THREE.Vector3,
  dt: number,
  q: number,
  m: number,
  Ex: number,
  Ey: number,
  Ez: number,
  By: number,
) {
  const qmHalf = (q / m) * (dt * 0.5);
  _eVec.set(Ex, Ey, Ez);
  _bVec.set(0, By, 0);

  // 1. Half electric acceleration
  _vMinus.copy(v).addScaledVector(_eVec, qmHalf);

  // 2. Magnetic rotation
  _tVec.copy(_bVec).multiplyScalar(qmHalf);
  const tMagSq = _tVec.lengthSq();
  _sVec.copy(_tVec).multiplyScalar(2 / (1 + tMagSq));

  _cross1.crossVectors(_vMinus, _tVec);
  _vPrime.copy(_vMinus).add(_cross1);

  _cross2.crossVectors(_vPrime, _sVec);
  _vPlus.copy(_vMinus).add(_cross2);

  // 3. Second half electric acceleration
  v.copy(_vPlus).addScaledVector(_eVec, qmHalf);

  // 4. Position advance
  p.addScaledVector(v, dt);
}

function computeForces() {
  _eVec.set(params.Ex, params.Ey, params.Ez);
  _bVec.set(0, params.By, 0);
  forceE.copy(_eVec).multiplyScalar(params.q);
  forceB.crossVectors(vel, _bVec).multiplyScalar(params.q);
  forceNet.copy(forceE).add(forceB);
}

// Three.js objects (never wrapped in Vue reactivity)
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let animFrameId: number | null = null;
let lastFrameTime = 0;

let particleGroup: THREE.Group | null = null;
let particleCoreMesh: THREE.Mesh | null = null;
let particleHaloMesh: THREE.Mesh | null = null;
let chargeSprite: THREE.Sprite | null = null;

let bFieldGroup: THREE.Group | null = null;
let eFieldGroup: THREE.Group | null = null;
let capacitorGroup: THREE.Group | null = null;
let capPosPlate: THREE.Mesh | null = null;
let capNegPlate: THREE.Mesh | null = null;
let coilGlowTopMat: THREE.MeshStandardMaterial | null = null;
let coilGlowBottomMat: THREE.MeshStandardMaterial | null = null;

let trailLine: THREE.Line | null = null;
let previewLine: THREE.Line | null = null;
let larmorRing: THREE.LineLoop | null = null;
let ghostLines: THREE.Line[] = [];

interface ThickArrow {
  group: THREE.Group;
  shaft: THREE.Mesh;
  head: THREE.Mesh;
}
let arrowV: ThickArrow | null = null;
let arrowFb: ThickArrow | null = null;
let arrowFe: ThickArrow | null = null;
let arrowFnet: ThickArrow | null = null;

let chartInstance: Chart | null = null;

// Helper to create crisp chunky 3D vector arrows
function createThickArrow(color: number, radius = 0.08): ThickArrow {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.1,
  });

  const shaftGeo = new THREE.CylinderGeometry(radius, radius, 1, 10);
  shaftGeo.translate(0, 0.5, 0);
  const shaft = new THREE.Mesh(shaftGeo, mat);

  const headGeo = new THREE.ConeGeometry(radius * 2.5, 0.55, 14);
  headGeo.translate(0, 0.275, 0);
  const head = new THREE.Mesh(headGeo, mat);

  group.add(shaft, head);
  group.visible = false;
  return { group, shaft, head };
}

const _upAxis = new THREE.Vector3(0, 1, 0);
const _tmpDir = new THREE.Vector3();

function updateThickArrow(
  arrow: ThickArrow | null,
  origin: THREE.Vector3,
  vec: THREE.Vector3,
  scaleFactor: number,
  maxLen: number,
  visible: boolean,
) {
  if (!arrow) return;
  const mag = vec.length();
  if (!visible || mag < 0.04) {
    arrow.group.visible = false;
    return;
  }
  const len = THREE.MathUtils.clamp(mag * scaleFactor, 0.7, maxLen);
  const headLen = Math.min(0.55, len * 0.42);
  const shaftLen = Math.max(0.15, len - headLen);

  arrow.group.visible = true;
  arrow.group.position.copy(origin);
  _tmpDir.copy(vec).divideScalar(mag);
  arrow.group.quaternion.setFromUnitVectors(_upAxis, _tmpDir);

  arrow.shaft.scale.set(1, shaftLen, 1);
  arrow.head.position.set(0, shaftLen, 0);
  arrow.head.scale.set(1, headLen / 0.55, 1);
}

function makeTextSprite(
  text: string,
  color = "#e2e8f0",
  bg = "rgba(15, 23, 42, 0.72)",
  size = 1.15,
): THREE.Sprite {
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 96;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, c.width, c.height);

  if (bg !== "transparent") {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(16, 16, 128, 64, 18);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  ctx.fillStyle = color;
  ctx.font = "bold 42px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, c.width / 2, c.height / 2 + 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(size * 1.4, size * 0.85, 1);
  return sprite;
}

function refreshChargeAppearance() {
  if (!particleCoreMesh || !particleHaloMesh || !particleGroup) return;
  const isPos = params.q > 0.01;
  const isNeg = params.q < -0.01;
  const hex = isPos ? 0xef4444 : isNeg ? 0x3b82f6 : 0x94a3b8;
  const haloHex = isPos ? 0xfb7185 : isNeg ? 0x60a5fa : 0xcbd5e1;

  (particleCoreMesh.material as THREE.MeshStandardMaterial).color.setHex(hex);
  (particleCoreMesh.material as THREE.MeshStandardMaterial).emissive.setHex(hex);
  (particleHaloMesh.material as THREE.MeshBasicMaterial).color.setHex(haloHex);

  // Replace sprite label
  if (chargeSprite) {
    chargeSprite.material.map?.dispose();
    chargeSprite.material.dispose();
    particleGroup.remove(chargeSprite);
  }
  const label = isPos ? "+q" : isNeg ? "−q" : "0";
  const color = isPos ? "#fca5a5" : isNeg ? "#93c5fd" : "#e2e8f0";
  chargeSprite = makeTextSprite(label, color, "rgba(15, 23, 42, 0.78)", 1.0);
  chargeSprite.position.set(0, 0.95, 0);
  particleGroup.add(chargeSprite);
}

function buildFieldArrows() {
  if (!scene) return;

  // Magnetic field arrows (vertical grid inside chamber)
  bFieldGroup = new THREE.Group();
  const bMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.34,
  });
  const shaftGeo = new THREE.CylinderGeometry(0.032, 0.032, 13.5, 6);
  const coneGeo = new THREE.ConeGeometry(0.16, 0.65, 8);
  const rings = [0, 5.2, 9.6];
  rings.forEach((r) => {
    const count = r === 0 ? 1 : r < 7 ? 6 : 10;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const g = new THREE.Group();
      const shaft = new THREE.Mesh(shaftGeo, bMat);
      const cone = new THREE.Mesh(coneGeo, bMat);
      cone.position.y = 6.95;
      g.add(shaft, cone);
      g.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
      bFieldGroup!.add(g);
    }
  });
  scene.add(bFieldGroup);

  // Electric field arrows (3D lattice)
  eFieldGroup = new THREE.Group();
  const eMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.58,
  });
  const eShaftGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6);
  const eConeGeo = new THREE.ConeGeometry(0.16, 0.55, 8);
  for (const x of [-6, 0, 6]) {
    for (const y of [-4, 0, 4]) {
      for (const z of [-6, 0, 6]) {
        const g = new THREE.Group();
        const shaft = new THREE.Mesh(eShaftGeo, eMat);
        const cone = new THREE.Mesh(eConeGeo, eMat);
        cone.position.y = 1.35;
        g.add(shaft, cone);
        g.position.set(x, y, z);
        eFieldGroup.add(g);
      }
    }
  }
  scene.add(eFieldGroup);

  // Semi-transparent capacitor plates for horizontal E-field visualization
  capacitorGroup = new THREE.Group();
  const plateGeo = new THREE.BoxGeometry(0.28, 12.5, 16);
  const posPlateMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xf43f5e,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
  });
  const negPlateMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    emissive: 0x3b82f6,
    emissiveIntensity: 0.25,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
  });
  capPosPlate = new THREE.Mesh(plateGeo, posPlateMat);
  capNegPlate = new THREE.Mesh(plateGeo, negPlateMat);
  capPosPlate.position.set(-12.2, 0, 0);
  capNegPlate.position.set(12.2, 0, 0);

  // Add subtle wireframe borders so plates read cleanly
  const edgeGeo = new THREE.EdgesGeometry(plateGeo);
  const posEdge = new THREE.LineSegments(
    edgeGeo,
    new THREE.LineBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.55 }),
  );
  const negEdge = new THREE.LineSegments(
    edgeGeo,
    new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.55 }),
  );
  capPosPlate.add(posEdge);
  capNegPlate.add(negEdge);

  capacitorGroup.add(capPosPlate, capNegPlate);
  capacitorGroup.visible = false;
  scene.add(capacitorGroup);
}

function updateFieldVisuals() {
  const absB = Math.abs(params.By);
  if (bFieldGroup) {
    bFieldGroup.visible = showFieldLines.value && absB > 0.05;
    const scaleY = THREE.MathUtils.clamp(absB / 1.5, 0.55, 1.15);
    bFieldGroup.children.forEach((child) => {
      child.rotation.x = params.By >= 0 ? 0 : Math.PI;
      child.scale.set(1, scaleY, 1);
    });
    const firstChild = bFieldGroup.children[0] as THREE.Group | undefined;
    const mesh = firstChild?.children[0] as THREE.Mesh | undefined;
    if (mesh) {
      (mesh.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.clamp(
        0.14 + absB * 0.14,
        0.14,
        0.5,
      );
    }
  }

  // Coil glow reflects |By|
  const coilEmissive = absB > 0.05 ? 0.25 + Math.min(0.85, absB * 0.28) : 0.02;
  const coilColor = params.By >= 0 ? 0x38bdf8 : 0x818cf8;
  if (coilGlowTopMat) {
    coilGlowTopMat.emissiveIntensity = coilEmissive;
    coilGlowTopMat.emissive.setHex(coilColor);
  }
  if (coilGlowBottomMat) {
    coilGlowBottomMat.emissiveIntensity = coilEmissive;
    coilGlowBottomMat.emissive.setHex(coilColor);
  }

  // E-field arrows
  const eVec = new THREE.Vector3(params.Ex, params.Ey, params.Ez);
  const eMag = eVec.length();
  if (eFieldGroup) {
    eFieldGroup.visible = showFieldLines.value && eMag > 0.05;
    if (eMag > 0.05) {
      const q = new THREE.Quaternion().setFromUnitVectors(
        _upAxis,
        eVec.clone().normalize(),
      );
      const lenScale = THREE.MathUtils.clamp(eMag / 3.0, 0.55, 1.4);
      eFieldGroup.children.forEach((child) => {
        child.quaternion.copy(q);
        child.scale.set(1, lenScale, 1);
      });
    }
  }

  // Capacitor plates oriented perpendicular to horizontal E-field (Ex, Ez)
  if (capacitorGroup) {
    const eHorizMag = Math.hypot(params.Ex, params.Ez);
    capacitorGroup.visible = showFieldLines.value && eHorizMag > 0.1;
    if (capacitorGroup.visible) {
      // Plate normal (+X) should point along (Ex, 0, Ez) so E points from + plate (-X) to - plate (+X)
      const angleY = Math.atan2(-params.Ez, params.Ex);
      capacitorGroup.rotation.y = angleY;
    }
  }
}

function updatePreviewTrajectory() {
  if (!scene || !previewLine || !larmorRing) return;
  const { pos: p0, vel: v0 } = getInitialState();

  const p = p0.clone();
  const v = v0.clone();
  const pts: number[] = [p.x, p.y, p.z];

  // Predict up to ~8s or 2 cyclotron periods, whichever keeps the preview crisp
  const period = theoretical.value.periodC;
  const totalT = period !== null ? Math.min(10, Math.max(4, period * 1.8)) : 6;
  const dt = 0.02;
  const steps = Math.min(450, Math.floor(totalT / dt));

  for (let i = 0; i < steps; i++) {
    borisStep(
      p,
      v,
      dt,
      params.q,
      params.m,
      params.Ex,
      params.Ey,
      params.Ez,
      params.By,
    );
    pts.push(p.x, p.y, p.z);
    if (Math.hypot(p.x, p.z) > CHAMBER_RADIUS + 1.5 || Math.abs(p.y) > CHAMBER_Y_LIMIT + 1.5) {
      break;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  previewLine.geometry.dispose();
  previewLine.geometry = geo;
  previewLine.computeLineDistances();
  previewLine.visible = showPreview.value;

  // Show dashed Larmor circle on y=0 plane when in pure B-field with finite radius
  const rL = theoretical.value.larmorRadius;
  const eMag = Math.hypot(params.Ex, params.Ey, params.Ez);
  if (
    showPreview.value &&
    eMag < 0.05 &&
    rL !== null &&
    rL > 0.25 &&
    rL <= 11
  ) {
    const segs = 96;
    const ringPts: number[] = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      ringPts.push(Math.cos(a) * rL, 0, Math.sin(a) * rL);
    }
    const ringGeo = new THREE.BufferGeometry();
    ringGeo.setAttribute("position", new THREE.Float32BufferAttribute(ringPts, 3));
    larmorRing.geometry.dispose();
    larmorRing.geometry = ringGeo;
    larmorRing.computeLineDistances();
    larmorRing.visible = true;
  } else {
    larmorRing.visible = false;
  }
}

function updateTrailGeometry() {
  if (!trailLine) return;
  const count = trailPoints.length;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  const headColor =
    params.q > 0.01
      ? new THREE.Color(0xfb7185)
      : params.q < -0.01
        ? new THREE.Color(0x38bdf8)
        : new THREE.Color(0xe2e8f0);
  const tailColor = new THREE.Color(0x1e293b);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const pt = trailPoints[i]!;
    positions[i * 3] = pt.x;
    positions[i * 3 + 1] = pt.y;
    positions[i * 3 + 2] = pt.z;

    const frac = count > 1 ? i / (count - 1) : 1;
    tmpColor.copy(tailColor).lerp(headColor, Math.pow(frac, 0.7));
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  trailLine.geometry.dispose();
  trailLine.geometry = geo;
}

function archiveCurrentTrailAsGhost() {
  if (!scene || trailPoints.length < 15) return;
  const positions = new Float32Array(trailPoints.length * 3);
  for (let i = 0; i < trailPoints.length; i++) {
    const p = trailPoints[i]!;
    positions[i * 3] = p.x;
    positions[i * 3 + 1] = p.y;
    positions[i * 3 + 2] = p.z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const color =
    params.q > 0.01 ? 0xfb7185 : params.q < -0.01 ? 0x60a5fa : 0x94a3b8;
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.28,
  });
  const line = new THREE.Line(geo, mat);
  scene.add(line);
  ghostLines.push(line);

  while (ghostLines.length > MAX_GHOSTS) {
    const oldest = ghostLines.shift()!;
    oldest.geometry.dispose();
    (oldest.material as THREE.Material).dispose();
    scene.remove(oldest);
  }
  ghostCount.value = ghostLines.length;
}

function clearGhostTrails() {
  if (!scene) return;
  for (const line of ghostLines) {
    line.geometry.dispose();
    (line.material as THREE.Material).dispose();
    scene.remove(line);
  }
  ghostLines = [];
  ghostCount.value = 0;
}

function syncVisualsAndReadouts() {
  if (particleGroup) {
    particleGroup.position.copy(pos);
  }

  updateThickArrow(arrowV, pos, vel, 0.55, 5.2, showVectors.value);
  updateThickArrow(arrowFb, pos, forceB, 0.48, 5.2, showVectors.value);
  updateThickArrow(arrowFe, pos, forceE, 0.48, 5.2, showVectors.value);
  updateThickArrow(arrowFnet, pos, forceNet, 0.48, 5.6, showVectors.value);

  const speed = vel.length();
  const ke = 0.5 * params.m * speed * speed;
  const driftPct =
    !hasElectricField.value && initialKE > 1e-6
      ? Math.abs(((ke - initialKE) / initialKE) * 100)
      : initialKE > 1e-6
        ? Math.abs(((ke - (initialKE + workElectric)) / Math.max(initialKE, ke, 1)) * 100)
        : 0;

  liveData.t = simTime.toFixed(2);
  liveData.x = pos.x.toFixed(2);
  liveData.y = pos.y.toFixed(2);
  liveData.z = pos.z.toFixed(2);
  liveData.vx = vel.x.toFixed(2);
  liveData.vy = vel.y.toFixed(2);
  liveData.vz = vel.z.toFixed(2);
  liveData.speed = speed.toFixed(2);
  liveData.fB = forceB.length().toFixed(2);
  liveData.fE = forceE.length().toFixed(2);
  liveData.fNet = forceNet.length().toFixed(2);
  liveData.ke = ke.toFixed(2);
  liveData.workE = workElectric.toFixed(3);
  liveData.driftPct = driftPct.toFixed(3);
}

function resetParticleState(archive = false) {
  if (archive) archiveCurrentTrailAsGhost();

  const init = getInitialState();
  pos.copy(init.pos);
  prevPos.copy(init.pos);
  vel.copy(init.vel);
  simTime = 0;
  workElectric = 0;
  initialKE = 0.5 * params.m * vel.lengthSq();
  lastSampleTime = -1;
  telemetry.length = 0;
  trailPoints.length = 0;
  trailPoints.push(pos.clone());

  computeForces();
  recordTelemetrySample();
  refreshChargeAppearance();
  updateFieldVisuals();
  updatePreviewTrajectory();
  updateTrailGeometry();
  syncVisualsAndReadouts();
  updateChart();
}

function recordTelemetrySample() {
  const speed = vel.length();
  const sample: TelemetrySample = {
    t: simTime,
    x: pos.x,
    y: pos.y,
    z: pos.z,
    vx: vel.x,
    vy: vel.y,
    vz: vel.z,
    speed,
    fB: forceB.length(),
    fE: forceE.length(),
    fNet: forceNet.length(),
    ke: 0.5 * params.m * speed * speed,
  };
  telemetry.push(sample);
  historyLength.value = telemetry.length;
  lastSampleTime = simTime;
}

function restartSimulation() {
  resetParticleState(simState.value !== "ready");
  simState.value = "running";
  lastFrameTime = performance.now();
}

function togglePause() {
  if (simState.value === "running") {
    simState.value = "paused";
  } else if (simState.value === "paused" || simState.value === "exited") {
    if (simState.value === "exited") {
      resetParticleState(true);
    }
    simState.value = "running";
    lastFrameTime = performance.now();
  }
}

function applyPreset(id: PresetId) {
  activePreset.value = id;
  switch (id) {
    case "circular":
      Object.assign(params, {
        q: 1.0,
        m: 1.0,
        By: 1.2,
        Ex: 0,
        Ey: 0,
        Ez: 0,
        v0: 6.0,
        pitchDeg: 0,
      });
      break;
    case "helix":
      Object.assign(params, {
        q: 1.0,
        m: 1.0,
        By: 1.5,
        Ex: 0,
        Ey: 0,
        Ez: 0,
        v0: 7.0,
        pitchDeg: 26,
      });
      break;
    case "drift":
      Object.assign(params, {
        q: 1.0,
        m: 1.0,
        By: 1.5,
        Ex: 3.0,
        Ey: 0,
        Ez: 0,
        v0: 0.0,
        pitchDeg: 0,
      });
      break;
    case "selector":
      Object.assign(params, {
        q: 1.0,
        m: 1.0,
        By: 1.5,
        Ex: 6.0,
        Ey: 0,
        Ez: 0,
        v0: 4.0,
        pitchDeg: 0,
      });
      break;
    case "spiral":
      Object.assign(params, {
        q: 1.0,
        m: 1.0,
        By: 1.5,
        Ex: 0,
        Ey: 1.2,
        Ez: 0,
        v0: 5.5,
        pitchDeg: 0,
      });
      break;
    case "negative":
      Object.assign(params, {
        q: -1.0,
        m: 1.0,
        By: 1.2,
        Ex: 0,
        Ey: 0,
        Ez: 0,
        v0: 6.5,
        pitchDeg: 20,
      });
      break;
  }
  resetParticleState(false);
  simState.value = "running";
  lastFrameTime = performance.now();
}

function onParamInput() {
  refreshChargeAppearance();
  updateFieldVisuals();
  updatePreviewTrajectory();
  if (simState.value === "ready") {
    resetParticleState(false);
  }
}

// Camera reset with aspect-ratio pull-back for portrait/mobile canvases
function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const basePos = new THREE.Vector3(19, 14.5, 22);
  const dist = Math.min(controls.maxDistance * 0.9, basePos.length() * aspectScale);
  basePos.setLength(dist);
  camera.position.copy(basePos);
  controls.target.set(0, 0, 0);
  controls.update();
}

// Chart.js setup & reactive bilingual labels
function buildChartConfig() {
  const mode = selectedChart.value;
  if (mode === "orbit") {
    return {
      type: "scatter" as const,
      data: {
        datasets: [
          {
            label: ui.value.dsOrbit,
            data: [] as { x: number; y: number }[],
            borderColor: "#38bdf8",
            backgroundColor: "rgba(56, 189, 248, 0.35)",
            showLine: true,
            pointRadius: 0,
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        scales: {
          x: {
            title: { display: true, text: ui.value.axisX },
            suggestedMin: -10,
            suggestedMax: 10,
          },
          y: {
            title: { display: true, text: ui.value.axisZ },
            suggestedMin: -10,
            suggestedMax: 10,
          },
        },
        plugins: {
          legend: { display: true, labels: { boxWidth: 10, font: { size: 11 } } },
        },
      },
    };
  }

  if (mode === "energy") {
    return {
      type: "line" as const,
      data: {
        labels: [] as string[],
        datasets: [
          {
            label: `${ui.value.dataKe} K (J)`,
            data: [] as number[],
            borderColor: "#fbbf24",
            backgroundColor: "rgba(251, 191, 36, 0.12)",
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.2,
            yAxisID: "y",
          },
          {
            label: "|v| (m/s)",
            data: [] as number[],
            borderColor: "#34d399",
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.2,
            yAxisID: "y1",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        scales: {
          x: {
            title: { display: true, text: ui.value.axisTime },
            ticks: { maxTicksLimit: 6, font: { size: 10 } },
          },
          y: {
            type: "linear" as const,
            position: "left" as const,
            title: { display: true, text: ui.value.axisEnergy },
            beginAtZero: true,
          },
          y1: {
            type: "linear" as const,
            position: "right" as const,
            title: { display: true, text: ui.value.axisSpeed },
            beginAtZero: true,
            grid: { drawOnChartArea: false },
          },
        },
        plugins: {
          legend: { display: true, labels: { boxWidth: 10, font: { size: 11 } } },
        },
      },
    };
  }

  return {
    type: "line" as const,
    data: {
      labels: [] as string[],
      datasets: [
        {
          label: "|FB| (N)",
          data: [] as number[],
          borderColor: "#38bdf8",
          borderWidth: 2,
          pointRadius: 0,
        },
        {
          label: "|FE| (N)",
          data: [] as number[],
          borderColor: "#fbbf24",
          borderWidth: 2,
          pointRadius: 0,
        },
        {
          label: "|Fnet| (N)",
          data: [] as number[],
          borderColor: "#fb7185",
          borderWidth: 2,
          borderDash: [4, 3],
          pointRadius: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      scales: {
        x: {
          title: { display: true, text: ui.value.axisTime },
          ticks: { maxTicksLimit: 6, font: { size: 10 } },
        },
        y: {
          title: { display: true, text: ui.value.axisForce },
          beginAtZero: true,
        },
      },
      plugins: {
        legend: { display: true, labels: { boxWidth: 10, font: { size: 11 } } },
      },
    },
  };
}

function rebuildChart() {
  if (!chartCanvasRef.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  const config = buildChartConfig();
  chartInstance = new Chart(chartCanvasRef.value, config as any);
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;
  const stride = Math.max(1, Math.ceil(telemetry.length / MAX_CHART_POINTS));
  const sampled = telemetry.filter((_, idx) => idx % stride === 0);

  if (selectedChart.value === "orbit") {
    chartInstance.data.datasets[0]!.data = sampled.map((d) => ({
      x: Number(d.x.toFixed(2)),
      y: Number(d.z.toFixed(2)),
    })) as any;
  } else if (selectedChart.value === "energy") {
    chartInstance.data.labels = sampled.map((d) => d.t.toFixed(1));
    chartInstance.data.datasets[0]!.data = sampled.map((d) =>
      Number(d.ke.toFixed(3)),
    );
    chartInstance.data.datasets[1]!.data = sampled.map((d) =>
      Number(d.speed.toFixed(3)),
    );
  } else {
    chartInstance.data.labels = sampled.map((d) => d.t.toFixed(1));
    chartInstance.data.datasets[0]!.data = sampled.map((d) =>
      Number(d.fB.toFixed(3)),
    );
    chartInstance.data.datasets[1]!.data = sampled.map((d) =>
      Number(d.fE.toFixed(3)),
    );
    chartInstance.data.datasets[2]!.data = sampled.map((d) =>
      Number(d.fNet.toFixed(3)),
    );
  }
  chartInstance.update("none");
}

function exportCsv() {
  if (telemetry.length === 0) return;
  const header =
    "t(s),x(m),y(m),z(m),vx(m/s),vy(m/s),vz(m/s),speed(m/s),FB(N),FE(N),Fnet(N),KE(J)";
  const rows = telemetry.map((d) =>
    [
      d.t.toFixed(4),
      d.x.toFixed(4),
      d.y.toFixed(4),
      d.z.toFixed(4),
      d.vx.toFixed(4),
      d.vy.toFixed(4),
      d.vz.toFixed(4),
      d.speed.toFixed(4),
      d.fB.toFixed(4),
      d.fE.toFixed(4),
      d.fNet.toFixed(4),
      d.ke.toFixed(4),
    ].join(","),
  );
  const blob = new Blob([[header, ...rows].join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `lorentz-force-${activePreset.value}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// Sidebar Resizer (Desktop only)
let isResizing = false;
function clampSidebarWidth(w: number): number {
  const maxAllowed = Math.min(
    MAX_SIDEBAR_WIDTH,
    Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH - 8),
  );
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(maxAllowed, w));
}

const startResize = () => {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing = true;
  window.addEventListener("mousemove", onResize);
  window.addEventListener("mouseup", stopResize);
  document.body.style.cursor = "col-resize";
  document.body.style.userSelect = "none";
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
  document.body.style.cursor = "";
  document.body.style.userSelect = "";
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
  if (chartInstance && (activeMobileTab.value === "chart" || window.innerWidth >= DESKTOP_BREAKPOINT)) {
    chartInstance.resize();
  }
};

// Scene initialization
function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07101f);
  scene.fog = new THREE.FogExp2(0x07101f, 0.012);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 220);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minDistance = 8;
  controls.maxDistance = 68;
  resetCameraView();

  // Lighting
  scene.add(new THREE.AmbientLight(0xcbd5e1, 0.65));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
  keyLight.position.set(18, 28, 20);
  scene.add(keyLight);
  const fillLight = new THREE.DirectionalLight(0x38bdf8, 0.45);
  fillLight.position.set(-18, -8, -14);
  scene.add(fillLight);

  // Subtle floor disc & grid at y = -COIL_Y
  const floorGeo = new THREE.CircleGeometry(COIL_RADIUS + 2.5, 64);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0b1629,
    roughness: 0.78,
    metalness: 0.25,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = -COIL_Y;
  scene.add(floorMesh);

  const gridHelper = new THREE.GridHelper(28, 14, 0x334155, 0x1e293b);
  gridHelper.position.y = -COIL_Y + 0.02;
  scene.add(gridHelper);

  // Center XZ horizontal reference plane ring (y = 0)
  const midRingMat = new THREE.LineBasicMaterial({
    color: 0x334155,
    transparent: true,
    opacity: 0.35,
  });
  const eqPts: number[] = [];
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    eqPts.push(Math.cos(a) * COIL_RADIUS, 0, Math.sin(a) * COIL_RADIUS);
  }
  const eqLine = new THREE.Line(
    new THREE.BufferGeometry().setAttribute(
      "position",
      new THREE.Float32BufferAttribute(eqPts, 3),
    ),
    midRingMat,
  );
  scene.add(eqLine);

  // Helmholtz-style magnetic coils (top & bottom)
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    metalness: 0.72,
    roughness: 0.32,
  });
  coilGlowTopMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.5,
    roughness: 0.25,
  });
  coilGlowBottomMat = coilGlowTopMat.clone();

  const coilGeo = new THREE.TorusGeometry(COIL_RADIUS, 0.38, 16, 72);
  coilGeo.rotateX(Math.PI / 2);
  const innerGlowGeo = new THREE.TorusGeometry(COIL_RADIUS - 0.52, 0.09, 10, 72);
  innerGlowGeo.rotateX(Math.PI / 2);

  const topCoil = new THREE.Mesh(coilGeo, copperMat);
  topCoil.position.y = COIL_Y;
  const botCoil = new THREE.Mesh(coilGeo, copperMat);
  botCoil.position.y = -COIL_Y;

  const topGlow = new THREE.Mesh(innerGlowGeo, coilGlowTopMat);
  topGlow.position.y = COIL_Y - 0.12;
  const botGlow = new THREE.Mesh(innerGlowGeo, coilGlowBottomMat);
  botGlow.position.y = -COIL_Y + 0.12;

  scene.add(topCoil, botCoil, topGlow, botGlow);

  // Axis lines + clean labels (+X, +Y, +Z)
  const axisGroup = new THREE.Group();
  axisGroup.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-12, 0, 0),
        new THREE.Vector3(12, 0, 0),
      ]),
      new THREE.LineBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.35 }),
    ),
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -COIL_Y, 0),
        new THREE.Vector3(0, COIL_Y, 0),
      ]),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 }),
    ),
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, -12),
        new THREE.Vector3(0, 0, 12),
      ]),
      new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.35 }),
    ),
  );
  const labelX = makeTextSprite("+X", "#fca5a5", "transparent", 0.9);
  labelX.position.set(12.8, 0, 0);
  const labelY = makeTextSprite("+Y (B)", "#7dd3fc", "transparent", 1.0);
  labelY.position.set(0, COIL_Y + 1.0, 0);
  const labelZ = makeTextSprite("+Z", "#6ee7b7", "transparent", 0.9);
  labelZ.position.set(0, 0, 12.8);
  axisGroup.add(labelX, labelY, labelZ);
  scene.add(axisGroup);

  // Build B-field, E-field & capacitor plates
  buildFieldArrows();

  // Trail line (vertex colored)
  trailLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95 }),
  );
  scene.add(trailLine);

  // Predicted preview dashed curve
  previewLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineDashedMaterial({
      color: 0x7dd3fc,
      dashSize: 0.45,
      gapSize: 0.35,
      transparent: true,
      opacity: 0.52,
    }),
  );
  scene.add(previewLine);

  // Theoretical Larmor orbit ring
  larmorRing = new THREE.LineLoop(
    new THREE.BufferGeometry(),
    new THREE.LineDashedMaterial({
      color: 0x34d399,
      dashSize: 0.35,
      gapSize: 0.25,
      transparent: true,
      opacity: 0.35,
    }),
  );
  scene.add(larmorRing);

  // Charged particle mesh + halo
  particleGroup = new THREE.Group();
  particleCoreMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 28, 28),
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.65,
      roughness: 0.25,
      metalness: 0.15,
    }),
  );
  particleHaloMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 20, 20),
    new THREE.MeshBasicMaterial({
      color: 0xfb7185,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );
  particleGroup.add(particleCoreMesh, particleHaloMesh);
  scene.add(particleGroup);

  // Dynamic 3D vectors
  arrowV = createThickArrow(0x34d399, 0.085); // Velocity (emerald)
  arrowFb = createThickArrow(0x38bdf8, 0.075); // Magnetic force (sky)
  arrowFe = createThickArrow(0xfbbf24, 0.075); // Electric force (amber)
  arrowFnet = createThickArrow(0xfb7185, 0.09); // Net force (rose)
  scene.add(arrowV.group, arrowFb.group, arrowFe.group, arrowFnet.group);
}

function animate(now: number) {
  animFrameId = requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, Math.max(0, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  if (simState.value === "running") {
    const simDt = rawDt * params.timeScale;
    if (simDt > 0) {
      const totalSubSteps = Math.max(
        BORIS_SUBSTEPS,
        Math.ceil(simDt / (FIXED_DT / BORIS_SUBSTEPS)),
      );
      const actualSubDt = simDt / totalSubSteps;

      for (let i = 0; i < totalSubSteps; i++) {
        prevPos.copy(pos);
        borisStep(
          pos,
          vel,
          actualSubDt,
          params.q,
          params.m,
          params.Ex,
          params.Ey,
          params.Ez,
          params.By,
        );
        _dr.copy(pos).sub(prevPos);
        _eVec.set(params.Ex, params.Ey, params.Ez);
        workElectric += params.q * _eVec.dot(_dr);
        simTime += actualSubDt;

        // Stop if particle escapes the chamber
        if (
          Math.hypot(pos.x, pos.z) > CHAMBER_RADIUS ||
          Math.abs(pos.y) > CHAMBER_Y_LIMIT
        ) {
          simState.value = "exited";
          break;
        }
      }
    }

    computeForces();

    const lastPt = trailPoints[trailPoints.length - 1];
    if (!lastPt || lastPt.distanceToSquared(pos) > 0.015) {
      trailPoints.push(pos.clone());
      if (trailPoints.length > MAX_TRAIL_POINTS) {
        trailPoints.shift();
      }
      updateTrailGeometry();
    }

    if (simTime - lastSampleTime >= 0.04) {
      recordTelemetrySample();
    }

    syncVisualsAndReadouts();

    if (now - lastChartUpdateMs >= 80) {
      updateChart();
      lastChartUpdateMs = now;
    }
  } else {
    syncVisualsAndReadouts();
  }

  // Smooth follow camera
  if (followCamera.value && controls && camera) {
    const delta = pos.clone().sub(controls.target);
    controls.target.lerp(pos, 0.08);
    camera.position.addScaledVector(delta, 0.08);
  }

  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}

// Watchers
watch([showFieldLines], () => {
  updateFieldVisuals();
});

watch([showPreview], () => {
  updatePreviewTrajectory();
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

watch(locale, () => {
  rebuildChart();
});

onMounted(async () => {
  isClient.value = true;
  await nextTick();

  initThree();
  rebuildChart();
  resetParticleState(false);

  window.addEventListener("resize", handleWindowResize);
  lastFrameTime = performance.now();
  // Auto-start with the classic circular cyclotron orbit for instant delight
  simState.value = "running";
  animate(lastFrameTime);
});

onBeforeUnmount(() => {
  if (animFrameId !== null) {
    cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }
  stopResize();
  window.removeEventListener("resize", handleWindowResize);

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  controls?.dispose();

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
  renderer?.dispose();
});
</script>
