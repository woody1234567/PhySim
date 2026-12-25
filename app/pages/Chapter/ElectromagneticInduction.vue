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
          isDraggingMagnet
            ? 'cursor-grabbing'
            : isHoveringMagnet
              ? 'cursor-grab'
              : 'cursor-default'
        "
      ></canvas>

      <!-- SSR Placeholder -->
      <div
        v-if="!isClient"
        class="absolute inset-0 z-30 flex items-center justify-center bg-[#07101f] text-slate-200"
      >
        <span class="loading loading-spinner loading-md text-amber-400 mr-2"></span>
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
            class="font-bold text-amber-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1 sm:gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon name="lucide:zap" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-sky-300">
            <span>Φ<sub>B</sub></span>
            <span>{{ liveData.fluxMwb }} mWb</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-amber-300">
            <span>ε = -N dΦ/dt</span>
            <span>{{ liveData.emfV }} V</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 text-yellow-200">
            <span>I = ε / R</span>
            <span>{{ liveData.currentA }} A</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-rose-300">
              <span>F<sub>Lenz</sub></span>
              <span>{{ liveData.lenzForceN }} N</span>
            </div>
            <div class="flex justify-between gap-4 text-emerald-300">
              <span>P<sub>bulb</sub></span>
              <span>{{ liveData.powerW }} W</span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>x / v</span>
              <span>{{ liveData.posX }} m / {{ liveData.velX }} m/s</span>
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
            :title="ui.toggleFieldsTitle"
            @click="showFieldLines = !showFieldLines"
          >
            <Icon name="lucide:magnet" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.fields }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showVectors
                ? 'btn-error border-error'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleVectorsTitle"
            @click="showVectors = !showVectors"
          >
            <Icon name="lucide:move-right" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.vectors }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showCurrentDots
                ? 'btn-warning border-warning'
                : 'bg-slate-900/75 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleCurrentTitle"
            @click="showCurrentDots = !showCurrentDots"
          >
            <Icon name="lucide:sparkles" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.currentDots }}</span>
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

      <!-- Bottom Overlay Bar (Lenz Status Badge + Vector Legend) -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <div
          class="rounded-xl backdrop-blur-sm px-2.5 py-1.5 sm:px-3.5 sm:py-2 font-sans text-[10px] sm:text-xs shadow-lg border flex items-center gap-1.5 max-w-full"
          :class="lenzBanner.classes"
        >
          <Icon :name="lenzBanner.icon" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
          <span class="leading-snug">{{ lenzBanner.text }}</span>
        </div>

        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-white backdrop-blur-sm px-2.5 py-1 sm:px-3 sm:py-1.5 text-[10px] sm:text-[11px] font-mono shadow border border-white/10 flex flex-wrap gap-x-2.5 sm:gap-x-3 gap-y-0.5 sm:gap-y-1"
        >
          <span v-if="showFieldLines" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-sky-400"></span>
            B
          </span>
          <span v-if="showVectors" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
            B<sub>ind</sub>
          </span>
          <span v-if="showVectors" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-rose-400"></span>
            F<sub>Lenz</sub>
          </span>
          <span v-if="showVectors" class="flex items-center gap-1">
            <span class="inline-block w-2 h-2 rounded-full bg-slate-200"></span>
            v
          </span>
          <span v-if="showCurrentDots" class="flex items-center gap-1">
            <span
              class="inline-block w-2 h-2 rounded-full"
              :class="
                currentMode === 'conventional' ? 'bg-yellow-300' : 'bg-cyan-300'
              "
            ></span>
            {{ currentMode === "conventional" ? "I (+)" : "e⁻" }}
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
                  1. 法拉第電磁感應定律
                </h4>
                <p>
                  當穿過閉合線圈截面積的磁通量
                  <MathLatex formula="\Phi_B" /> 隨時間變化時，線圈兩端會產生感應電動勢
                  <MathLatex formula="\varepsilon" />：
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="\varepsilon = -N \frac{d\Phi_B}{dt}, \qquad I = \frac{\varepsilon}{R}, \qquad P = I^2 R"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  其中 <MathLatex formula="N" /> 為線圈匝數、
                  <MathLatex formula="R" /> 為迴路總電阻。磁鐵移動越快、磁鐵強度越強或匝數越多，感應電動勢越大；當磁鐵靜止在線圈內時，雖然磁通量很大，但
                  <MathLatex formula="d\Phi_B/dt = 0" />，故沒有感應電流。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. 冷次定律與能量守恆
                </h4>
                <p>
                  公式中的負號代表<strong>冷次定律</strong>：感應電流所產生的磁場
                  <MathLatex formula="\vec{B}_{\text{ind}}" />
                  永遠<strong>反抗原磁通量的變化</strong>。
                </p>
                <ul class="list-disc ml-6 space-y-1 text-xs mt-2">
                  <li>
                    <strong>N 極推進線圈：</strong>磁通量變化使線圈右側形成感應
                    <strong>N 極</strong>，產生向外推斥的阻力
                    <MathLatex formula="\vec{F}_{\text{Lenz}}" />。
                  </li>
                  <li>
                    <strong>N 極拉出線圈：</strong>磁通量減弱使線圈右側形成感應
                    <strong>S 極</strong>，產生向內吸引的阻力拉住磁鐵。
                  </li>
                  <li>
                    <strong>機械能轉電能：</strong>外力克服阻力作功的功率恰好等於燈泡消耗的電功率
                    <MathLatex formula="-F_{\text{Lenz}}\,v = I^2 R" />。
                  </li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. 兩極磁通量模型
                </h4>
                <p class="text-xs opacity-85">
                  本模擬以條形磁鐵的 N、S 兩極對半徑為
                  <MathLatex formula="a" /> 的圓形線圈所張立體角計算單匝磁通量：
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="\Phi_1(x_m) = \frac{\Phi_0}{2}\left[\frac{x_N}{\sqrt{x_N^2 + a^2}} - \frac{x_S}{\sqrt{x_S^2 + a^2}}\right]"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  對線圈軸向 <MathLatex formula="N" /> 圈平均後，利用解析導數
                  <MathLatex formula="d\Phi_B/dt = (d\Phi_B/dx_m)\,v_x" />
                  即時求解電動勢、感應電流與阻力。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  4. 互動操作說明
                </h4>
                <ul class="list-disc ml-6 space-y-1 text-xs">
                  <li>
                    <strong>直接拖曳：</strong>在 3D 畫面中用滑鼠或手指按住條形磁鐵，沿軸線左右推進、穿透或拉出線圈。
                  </li>
                  <li>
                    <strong>視角控制：</strong>在背景空白處拖曳旋轉鏡頭、滾輪／雙指縮放。
                  </li>
                  <li>
                    <strong>電流方向切換：</strong>可隨時在「傳統電流 (+)」與「電子流 (e⁻)」間切換，觀察線圈與導線上的流動方向。
                  </li>
                </ul>
              </section>
            </template>

            <template v-else>
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. Faraday's Law of Electromagnetic Induction
                </h4>
                <p>
                  Whenever the magnetic flux <MathLatex formula="\Phi_B" />
                  passing through a coil changes with time, an electromotive force
                  (EMF) <MathLatex formula="\varepsilon" /> is induced:
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="\varepsilon = -N \frac{d\Phi_B}{dt}, \qquad I = \frac{\varepsilon}{R}, \qquad P = I^2 R"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  Here <MathLatex formula="N" /> is the number of coil turns and
                  <MathLatex formula="R" /> is the total circuit resistance. A
                  stronger magnet, more turns, or faster motion increases
                  <MathLatex formula="|\varepsilon|" />. When the magnet rests
                  motionless inside the coil, flux is large yet
                  <MathLatex formula="d\Phi_B/dt = 0" />, so no current flows.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. Lenz's Law &amp; Conservation of Energy
                </h4>
                <p>
                  The minus sign expresses <strong>Lenz's law</strong>: the
                  induced current creates a magnetic field
                  <MathLatex formula="\vec{B}_{\text{ind}}" /> that
                  <strong>opposes the change in magnetic flux</strong>.
                </p>
                <ul class="list-disc ml-6 space-y-1 text-xs mt-2">
                  <li>
                    <strong>Pushing N-pole in:</strong> The near face of the coil
                    becomes an induced <strong>N pole</strong>, repelling the
                    approaching magnet with force
                    <MathLatex formula="\vec{F}_{\text{Lenz}}" />.
                  </li>
                  <li>
                    <strong>Pulling N-pole out:</strong> The near face becomes an
                    induced <strong>S pole</strong>, attracting the retreating
                    magnet back.
                  </li>
                  <li>
                    <strong>Energy balance:</strong> Mechanical work done against
                    the opposing force powers the bulb:
                    <MathLatex formula="-F_{\text{Lenz}}\,v = I^2 R" />.
                  </li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. Two-Pole Dipole Flux Model
                </h4>
                <p class="text-xs opacity-85">
                  Flux through a single coil loop of radius
                  <MathLatex formula="a" /> is computed from the exact solid
                  angles subtended by the magnet's N and S poles:
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="\Phi_1(x_m) = \frac{\Phi_0}{2}\left[\frac{x_N}{\sqrt{x_N^2 + a^2}} - \frac{x_S}{\sqrt{x_S^2 + a^2}}\right]"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  Averaged across the solenoid length and differentiated
                  analytically via
                  <MathLatex formula="d\Phi_B/dt = (d\Phi_B/dx_m)\,v_x" />.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  4. Interactive Controls
                </h4>
                <ul class="list-disc ml-6 space-y-1 text-xs">
                  <li>
                    <strong>Direct drag:</strong> Grab the bar magnet in the 3D
                    view and slide it into, through, or out of the coil.
                  </li>
                  <li>
                    <strong>Camera orbit:</strong> Drag the empty background to
                    orbit and scroll/pinch to zoom.
                  </li>
                  <li>
                    <strong>Current convention:</strong> Switch between
                    Conventional Current (+) and Electron Flow (e⁻) along the
                    coils and leads.
                  </li>
                </ul>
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
          <h1
            class="text-sm lg:text-base font-bold leading-tight truncate flex items-center gap-1.5"
          >
            <Icon name="lucide:zap" class="h-4 w-4 text-primary shrink-0" />
            <span>{{ ui.title }}</span>
          </h1>
          <p class="text-[11px] text-base-content/65 truncate mt-0.5">
            ε = −N dΦ<sub>B</sub> / dt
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
            <!-- Motion Mode & Primary Action -->
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                class="btn btn-sm lg:btn-xs gap-1.5"
                :class="autoOscillate ? 'btn-primary' : 'btn-outline btn-primary'"
                @click="toggleAutoOscillate"
              >
                <Icon
                  :name="autoOscillate ? 'lucide:pause' : 'lucide:play'"
                  class="h-3.5 w-3.5"
                />
                {{ autoOscillate ? ui.pauseAuto : ui.startAuto }}
              </button>
              <button
                type="button"
                class="btn btn-outline btn-sm lg:btn-xs gap-1.5"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                {{ ui.resetBtn }}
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
              {{ ui.magnetSection }}
            </div>

            <!-- Magnet Position Slider -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.magnetPosLabel }} (x)</span>
                <span class="font-mono font-semibold text-primary">
                  {{ magnetX >= 0 ? `+${magnetX.toFixed(2)}` : magnetX.toFixed(2) }} m
                </span>
              </div>
              <input
                :value="magnetX"
                type="range"
                min="-6.5"
                max="6.5"
                step="0.02"
                class="range range-sm lg:range-xs range-primary w-full"
                @input="onMagnetSliderInput"
              />
              <div class="flex justify-between text-[10px] text-base-content/50 font-mono">
                <span>{{ ui.posLeft }}</span>
                <span>{{ ui.posCenter }}</span>
                <span>{{ ui.posRight }}</span>
              </div>
            </div>

            <!-- Polarity Flip Toggle -->
            <div class="space-y-1.5">
              <label class="text-xs font-medium block">{{ ui.polarityLabel }}</label>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs gap-1.5"
                  :class="
                    facingPole === 'N' ? 'btn-error text-white' : 'btn-outline'
                  "
                  @click="setFacingPole('N')"
                >
                  <Icon name="lucide:flip-horizontal" class="h-3.5 w-3.5" />
                  {{ ui.nFacing }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs gap-1.5"
                  :class="
                    facingPole === 'S' ? 'btn-info text-white' : 'btn-outline'
                  "
                  @click="setFacingPole('S')"
                >
                  <Icon name="lucide:flip-horizontal" class="h-3.5 w-3.5" />
                  {{ ui.sFacing }}
                </button>
              </div>
            </div>

            <!-- Auto Oscillation Speed -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.oscFreqLabel }} (f)</span>
                <span class="font-mono font-semibold">
                  {{ oscFreq.toFixed(2) }} Hz
                </span>
              </div>
              <input
                v-model.number="oscFreq"
                type="range"
                min="0.15"
                max="1.2"
                step="0.05"
                class="range range-sm lg:range-xs range-secondary w-full"
              />
            </div>

            <!-- Magnet Strength -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.strengthLabel }} (B<sub>0</sub>)</span>
                <span class="font-mono font-semibold text-info">
                  {{ magnetStrength.toFixed(2) }}×
                </span>
              </div>
              <input
                v-model.number="magnetStrength"
                type="range"
                min="0.5"
                max="3.0"
                step="0.1"
                class="range range-sm lg:range-xs range-info w-full"
              />
            </div>

            <div class="divider my-1 text-[10px] uppercase tracking-wider opacity-60">
              {{ ui.coilSection }}
            </div>

            <!-- Coil Turns N -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.turnsLabel }} (N)</span>
                <span class="font-mono font-semibold text-warning">
                  {{ coilTurns }}
                </span>
              </div>
              <input
                v-model.number="coilTurns"
                type="range"
                min="5"
                max="60"
                step="1"
                class="range range-sm lg:range-xs range-warning w-full"
                @input="onCoilTurnsChange"
              />
            </div>

            <!-- Circuit Resistance R -->
            <div class="space-y-1">
              <div class="flex justify-between items-center text-xs">
                <span class="font-medium">{{ ui.resistanceLabel }} (R)</span>
                <span class="font-mono font-semibold">
                  {{ resistance.toFixed(1) }} Ω
                </span>
              </div>
              <input
                v-model.number="resistance"
                type="range"
                min="0.5"
                max="10"
                step="0.1"
                class="range range-sm lg:range-xs w-full"
              />
            </div>

            <!-- Current Direction Display Mode -->
            <div class="space-y-1.5">
              <label class="text-xs font-medium block">{{ ui.currentModeLabel }}</label>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs gap-1"
                  :class="
                    currentMode === 'conventional'
                      ? 'btn-warning'
                      : 'btn-outline'
                  "
                  @click="currentMode = 'conventional'"
                >
                  <Icon name="lucide:arrow-right-circle" class="h-3.5 w-3.5" />
                  {{ ui.conventionalLabel }}
                </button>
                <button
                  type="button"
                  class="btn btn-sm lg:btn-xs gap-1"
                  :class="
                    currentMode === 'electron'
                      ? 'btn-info'
                      : 'btn-outline'
                  "
                  @click="currentMode = 'electron'"
                >
                  <Icon name="lucide:arrow-left-circle" class="h-3.5 w-3.5" />
                  {{ ui.electronLabel }}
                </button>
              </div>
            </div>

            <!-- Quick Plunge Action Buttons -->
            <div class="grid grid-cols-2 gap-1.5 pt-1 border-t border-base-200">
              <button
                type="button"
                class="btn btn-soft btn-secondary btn-sm lg:btn-xs gap-1"
                @click="triggerSinglePlunge('in')"
              >
                <Icon name="lucide:arrow-left" class="h-3.5 w-3.5" />
                {{ ui.plungeIn }}
              </button>
              <button
                type="button"
                class="btn btn-soft btn-secondary btn-sm lg:btn-xs gap-1"
                @click="triggerSinglePlunge('out')"
              >
                <Icon name="lucide:arrow-right" class="h-3.5 w-3.5" />
                {{ ui.pullOut }}
              </button>
            </div>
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
              <option value="emfFlux">{{ ui.chartEmfFlux }}</option>
              <option value="currentPower">{{ ui.chartCurrentPower }}</option>
              <option value="emfPos">{{ ui.chartEmfPos }}</option>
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
                  {{ ui.dataFlux }} (Φ<sub>B</sub>)
                </div>
                <div class="font-semibold mt-0.5 text-info">
                  {{ liveData.fluxMwb }} mWb
                </div>
              </div>
              <div class="bg-base-200/70 rounded-lg p-2">
                <div class="text-base-content/60 font-sans text-[10px]">
                  {{ ui.dataFluxRate }} (dΦ<sub>B</sub>/dt)
                </div>
                <div class="font-semibold mt-0.5">
                  {{ liveData.dFluxMwbS }} mWb/s
                </div>
              </div>
              <div class="bg-base-200/70 rounded-lg p-2">
                <div class="text-base-content/60 font-sans text-[10px]">
                  {{ ui.dataEmf }} (ε)
                </div>
                <div class="font-semibold mt-0.5 text-warning">
                  {{ liveData.emfV }} V
                </div>
              </div>
              <div class="bg-base-200/70 rounded-lg p-2">
                <div class="text-base-content/60 font-sans text-[10px]">
                  {{ ui.dataCurrent }} (I)
                </div>
                <div class="font-semibold mt-0.5 text-amber-500">
                  {{ liveData.currentA }} A
                </div>
              </div>
              <div class="bg-base-200/70 rounded-lg p-2">
                <div class="text-base-content/60 font-sans text-[10px]">
                  {{ ui.dataLenzForce }} (F<sub>Lenz</sub>)
                </div>
                <div class="font-semibold mt-0.5 text-error">
                  {{ liveData.lenzForceN }} N
                </div>
              </div>
              <div class="bg-base-200/70 rounded-lg p-2">
                <div class="text-base-content/60 font-sans text-[10px]">
                  {{ ui.dataPower }} (P = I²R)
                </div>
                <div class="font-semibold mt-0.5 text-success">
                  {{ liveData.powerW }} W
                </div>
              </div>
            </div>

            <!-- Lenz's Law Summary Card -->
            <div
              class="rounded-lg border border-base-300 p-2 text-[11px] space-y-1 bg-base-200/40"
            >
              <div class="font-bold text-xs flex items-center gap-1.5">
                <Icon name="lucide:compass" class="h-3.5 w-3.5 text-primary" />
                {{ ui.lenzSummaryHeader }}
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/70">{{ ui.coilRightPoleLabel }}</span>
                <span class="font-mono font-bold" :class="coilRightPoleClass">
                  {{ coilRightPoleText }}
                </span>
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/70">{{ ui.coilLeftPoleLabel }}</span>
                <span class="font-mono font-bold" :class="coilLeftPoleClass">
                  {{ coilLeftPoleText }}
                </span>
              </div>
              <div class="flex justify-between">
                <span class="text-base-content/70">{{ ui.forceDirLabel }}</span>
                <span class="font-mono font-semibold">{{ forceDirText }}</span>
              </div>
            </div>

            <!-- Peak & Cumulative Totals -->
            <div class="space-y-1 text-[11px] border-t border-base-200 pt-2">
              <div class="flex justify-between font-mono">
                <span class="font-sans text-base-content/70">{{ ui.peakEmfLabel }}</span>
                <span>{{ peakEmf.toFixed(3) }} V</span>
              </div>
              <div class="flex justify-between font-mono">
                <span class="font-sans text-base-content/70">{{ ui.peakCurrLabel }}</span>
                <span>{{ peakCurrent.toFixed(3) }} A</span>
              </div>
              <div class="flex justify-between font-mono">
                <span class="font-sans text-base-content/70">{{ ui.energyTotalLabel }}</span>
                <span>{{ totalEnergyJ.toFixed(3) }} J</span>
              </div>
              <div class="flex justify-between font-mono">
                <span class="font-sans text-base-content/70">{{ ui.samplesLabel }}</span>
                <span>{{ historyLength }}</span>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                class="btn btn-outline btn-sm lg:btn-xs gap-1"
                :disabled="historyLength === 0"
                @click="clearHistory"
              >
                <Icon name="lucide:trash-2" class="h-3.5 w-3.5" />
                {{ ui.clearData }}
              </button>
              <button
                type="button"
                class="btn btn-outline btn-accent btn-sm lg:btn-xs gap-1"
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
type ChartMode = "emfFlux" | "currentPower" | "emfPos";
type FacingPole = "N" | "S";
type CurrentMode = "conventional" | "electron";
type PresetId =
  | "slowPlunge"
  | "fastPlunge"
  | "reversePolarity"
  | "oscillate"
  | "highTurns"
  | "manual";

interface TelemetrySample {
  t: number;
  x: number;
  v: number;
  fluxMwb: number;
  dFluxMwbS: number;
  emf: number;
  current: number;
  lenzForce: number;
  power: number;
}

const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

// Physics & scene geometry constants (world X is coil/magnet axis)
const COIL_Y = 1.15;
const COIL_RADIUS = 1.48;
const COIL_LENGTH = 2.8;
const COIL_HALF_LEN = COIL_LENGTH / 2;
const COIL_SAMPLES = 9; // integrate flux across solenoid length

const MAG_LENGTH = 2.7;
const MAG_HALF_LEN = MAG_LENGTH / 2;
const MAG_HEIGHT = 0.78;
const MAG_DEPTH = 0.78;
const MAG_MIN_X = -6.5;
const MAG_MAX_X = 6.5;
const BENCH_Y = -2.0;

// Calibrated flux constant (Wb per unit magnetStrength for a single monopole pair)
const FLUX_SCALE_WB = 0.032;
const GALVO_FULL_SCALE_A = 3.0;
const MAX_CHART_POINTS = 260;
const MAX_HISTORY_POINTS = 1500;

const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        metaTitle: "電磁感應（法拉第定律／冷次定律）- PhySim",
        metaDesc:
          "互動式 3D 電磁感應模擬：親手拖曳條形磁鐵進出線圈，即時觀察磁通量變化、感應電動勢、冷次定律阻力與檢流計指針偏轉。",
        title: "電磁感應實驗室",
        domainBadge: "電磁學",
        loadingEnv: "正在初始化 3D 電磁感應實驗台...",
        hudTitle: "法拉第感應監控",
        fields: "磁場線",
        vectors: "向量",
        currentDots: "電流",
        toggleFieldsTitle: "顯示 / 隱藏磁鐵磁場線",
        toggleVectorsTitle: "顯示 / 隱藏 B_ind、F_Lenz 與速度向量",
        toggleCurrentTitle: "顯示 / 隱藏線圈感應電流動畫",
        resetCameraTitle: "重設視角",
        helpTitle: "物理原理與說明",
        dragResizeTitle: "拖曳調整側邊欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        chartPanel: "分析圖表",
        dataPanel: "即時數據",
        pauseAuto: "暫停往復",
        startAuto: "自動往復",
        resetBtn: "重置",
        presetsLabel: "經典情境預設",
        presetSlow: "慢速推入",
        presetFast: "快速穿過",
        presetReverse: "S 極朝向",
        presetOscillate: "簡諧交流電",
        presetHighTurns: "高匝數亮燈",
        presetManual: "手動拖曳",
        magnetSection: "條形磁鐵參數",
        magnetPosLabel: "磁鐵位置",
        posLeft: "-6.5 (左)",
        posCenter: "線圈中心",
        posRight: "+6.5 (右)",
        polarityLabel: "磁極方向（右側朝向線圈）",
        nFacing: "N 極朝向線圈",
        sFacing: "S 極朝向線圈",
        oscFreqLabel: "往復頻率",
        strengthLabel: "磁鐵強度",
        coilSection: "線圈與迴路參數",
        turnsLabel: "線圈匝數",
        resistanceLabel: "迴路電阻",
        currentModeLabel: "電流動畫方向",
        conventionalLabel: "傳統電流 (+)",
        electronLabel: "電子流 (e⁻)",
        plungeIn: "單次推入",
        pullOut: "單次拉出",
        chartEmfFlux: "磁通量 ΦB(t) 與感應電動勢 ε(t)",
        chartCurrentPower: "感應電流 I(t) 與燈泡功率 P(t)",
        chartEmfPos: "感應電動勢 ε 與磁鐵位置 x",
        chartHintEmfFlux:
          "注意 ε 的峰值出現在 ΦB 變化率最陡峭（磁極穿過線圈端面）時，而當磁鐵正中央經過線圈中心時 dΦB/dt = 0、ε = 0。",
        chartHintCurrentPower:
          "燈泡亮度隨電功率 P = I²R 變化；無論電流為正或負，P 永遠大於等於零。",
        chartHintEmfPos:
          "展示進出線圈時的對稱雙峰特性：前進與後退的感應電動勢正負號相反。",
        dataFlux: "單匝磁通量",
        dataFluxRate: "磁通變化率",
        dataEmf: "感應電動勢",
        dataCurrent: "感應電流",
        dataLenzForce: "冷次阻力",
        dataPower: "燈泡電功率",
        lenzSummaryHeader: "冷次定律即時判定",
        coilRightPoleLabel: "線圈右端感應磁極",
        coilLeftPoleLabel: "線圈左端感應磁極",
        forceDirLabel: "磁鐵所受阻力方向",
        poleNone: "無感應 (I ≈ 0)",
        poleN: "N 極（紅）",
        poleS: "S 極（藍）",
        dirNone: "0 (無阻力)",
        dirRight: "→ 向右 (+x)",
        dirLeft: "← 向左 (-x)",
        peakEmfLabel: "峰值 |ε|max",
        peakCurrLabel: "峰值 |I|max",
        energyTotalLabel: "累積耗散電能",
        samplesLabel: "紀錄筆數",
        clearData: "清除",
        exportCsv: "匯出 CSV",
        modalTitle: "電磁感應物理原理",
        gotIt: "了解",
        close: "關閉",
        badgeIdle: "靜止中：dΦB/dt = 0，無感應電流（請拖曳磁鐵或啟動自動往復）",
        badgeRepel: "冷次定律：磁鐵接近線圈 → 感應磁場反抗增加（產生推斥阻力）",
        badgeAttract: "冷次定律：磁鐵離開線圈 → 感應磁場反抗減弱（產生吸引阻力）",
        badgeCenter: "磁鐵位於對稱中心：磁通量最大但 dΦB/dt ≈ 0，感應電流瞬間為零",
        axisTime: "時間 t (s)",
        axisFlux: "磁通量 ΦB (mWb)",
        axisEmf: "感應電動勢 ε (V)",
        axisCurrent: "感應電流 I (A)",
        axisPower: "電功率 P (W)",
        axisPos: "磁鐵位置 x (m)",
        dsFlux: "磁通量 ΦB (mWb)",
        dsEmf: "感應電動勢 ε (V)",
        dsCurrent: "感應電流 I (A)",
        dsPower: "功率 P (W)",
        dsEmfPos: "ε(x)",
      }
    : {
        metaTitle: "Electromagnetic Induction (Faraday & Lenz) - PhySim",
        metaDesc:
          "Interactive 3D electromagnetic induction lab: drag a bar magnet through a solenoid and observe magnetic flux, induced EMF, Lenz's law force, and galvanometer deflection.",
        title: "Electromagnetic Induction",
        domainBadge: "EM",
        loadingEnv: "Initializing 3D induction bench...",
        hudTitle: "Faraday Monitor",
        fields: "B-Field",
        vectors: "Vectors",
        currentDots: "Current",
        toggleFieldsTitle: "Toggle bar magnet field lines",
        toggleVectorsTitle: "Toggle B_ind, F_Lenz, and velocity vectors",
        toggleCurrentTitle: "Toggle induced current animation along coil",
        resetCameraTitle: "Reset camera view",
        helpTitle: "Physics guide & equations",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        chartPanel: "Analysis Charts",
        dataPanel: "Live Data",
        pauseAuto: "Pause Auto",
        startAuto: "Auto Oscillate",
        resetBtn: "Reset",
        presetsLabel: "Classic Presets",
        presetSlow: "Slow Plunge",
        presetFast: "Fast Pass",
        presetReverse: "S-Pole Facing",
        presetOscillate: "AC Oscillator",
        presetHighTurns: "High Turns",
        presetManual: "Manual Drag",
        magnetSection: "Bar Magnet",
        magnetPosLabel: "Magnet Position",
        posLeft: "-6.5 (L)",
        posCenter: "Coil Center",
        posRight: "+6.5 (R)",
        polarityLabel: "Polarity (Right Side Facing Coil)",
        nFacing: "N Facing Coil",
        sFacing: "S Facing Coil",
        oscFreqLabel: "Oscillation Freq.",
        strengthLabel: "Magnet Strength",
        coilSection: "Coil & Circuit",
        turnsLabel: "Coil Turns",
        resistanceLabel: "Resistance",
        currentModeLabel: "Flow Animation",
        conventionalLabel: "Conventional (+)",
        electronLabel: "Electron (e⁻)",
        plungeIn: "Plunge In",
        pullOut: "Pull Out",
        chartEmfFlux: "Magnetic Flux ΦB(t) & EMF ε(t)",
        chartCurrentPower: "Induced Current I(t) & Power P(t)",
        chartEmfPos: "Induced EMF ε vs Magnet Position x",
        chartHintEmfFlux:
          "Notice EMF peaks when the slope dΦB/dt is steepest (poles crossing coil faces), and vanishes at the symmetric center where dΦB/dt = 0.",
        chartHintCurrentPower:
          "Bulb brightness tracks electrical power P = I²R ≥ 0 regardless of current polarity.",
        chartHintEmfPos:
          "Symmetric double-peak profile: plunging in and pulling out induce opposite EMF polarities.",
        dataFlux: "Single-Turn Flux",
        dataFluxRate: "Flux Rate",
        dataEmf: "Induced EMF",
        dataCurrent: "Induced Current",
        dataLenzForce: "Lenz Force",
        dataPower: "Bulb Power",
        lenzSummaryHeader: "Lenz's Law Status",
        coilRightPoleLabel: "Coil Right Face",
        coilLeftPoleLabel: "Coil Left Face",
        forceDirLabel: "Opposing Force",
        poleNone: "Neutral (I ≈ 0)",
        poleN: "N Pole (Red)",
        poleS: "S Pole (Blue)",
        dirNone: "0 (No force)",
        dirRight: "→ Right (+x)",
        dirLeft: "← Left (-x)",
        peakEmfLabel: "Peak |ε|max",
        peakCurrLabel: "Peak |I|max",
        energyTotalLabel: "Dissipated Energy",
        samplesLabel: "Samples",
        clearData: "Clear",
        exportCsv: "Export CSV",
        modalTitle: "Electromagnetic Induction Guide",
        gotIt: "Got it",
        close: "Close",
        badgeIdle: "Stationary: dΦB/dt = 0, no induced current (drag magnet or start Auto)",
        badgeRepel: "Lenz's Law: magnet approaching → coil opposes flux increase (repelling)",
        badgeAttract: "Lenz's Law: magnet receding → coil opposes flux decrease (attracting)",
        badgeCenter: "Symmetric center: peak flux magnitude, yet dΦB/dt ≈ 0 so ε ≈ 0",
        axisTime: "Time t (s)",
        axisFlux: "Magnetic Flux ΦB (mWb)",
        axisEmf: "Induced EMF ε (V)",
        axisCurrent: "Induced Current I (A)",
        axisPower: "Power P (W)",
        axisPos: "Magnet Position x (m)",
        dsFlux: "Flux ΦB (mWb)",
        dsEmf: "EMF ε (V)",
        dsCurrent: "Current I (A)",
        dsPower: "Power P (W)",
        dsEmfPos: "ε(x)",
      },
);

useHead(() => ({
  title: ui.value.metaTitle,
  meta: [{ name: "description", content: ui.value.metaDesc }],
}));

// --- Reactive UI & Simulation Parameters ---
const isClient = ref(false);
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const showHelpModal = ref(false);
const showFieldLines = ref(true);
const showVectors = ref(true);
const showCurrentDots = ref(true);

const activePreset = ref<PresetId>("oscillate");
const autoOscillate = ref(true);
const oscFreq = ref(0.45);
const oscAmp = ref(4.8);
const magnetX = ref(4.2);
const facingPole = ref<FacingPole>("N");
const magnetStrength = ref(1.5);
const coilTurns = ref(24);
const resistance = ref(2.0);
const currentMode = ref<CurrentMode>("conventional");
const selectedChart = ref<ChartMode>("emfFlux");

const isDraggingMagnet = ref(false);
const isHoveringMagnet = ref(false);

const peakEmf = ref(0);
const peakCurrent = ref(0);
const totalEnergyJ = ref(0);
const historyLength = ref(0);

const liveData = reactive({
  fluxMwb: "0.00",
  dFluxMwbS: "0.00",
  emfV: "0.00",
  currentA: "0.00",
  lenzForceN: "0.00",
  powerW: "0.00",
  posX: "4.20",
  velX: "0.00",
  inducedRightPole: 0, // +1 = N on right, -1 = S on right, 0 = neutral
  lenzForceRaw: 0,
  velRaw: 0,
});

const presetList = computed<{ id: PresetId; label: string }[]>(() => [
  { id: "slowPlunge", label: ui.value.presetSlow },
  { id: "fastPlunge", label: ui.value.presetFast },
  { id: "reversePolarity", label: ui.value.presetReverse },
  { id: "oscillate", label: ui.value.presetOscillate },
  { id: "highTurns", label: ui.value.presetHighTurns },
  { id: "manual", label: ui.value.presetManual },
]);

const chartHint = computed(() => {
  if (selectedChart.value === "emfFlux") return ui.value.chartHintEmfFlux;
  if (selectedChart.value === "currentPower") return ui.value.chartHintCurrentPower;
  return ui.value.chartHintEmfPos;
});

const coilRightPoleText = computed(() => {
  if (liveData.inducedRightPole > 0) return ui.value.poleN;
  if (liveData.inducedRightPole < 0) return ui.value.poleS;
  return ui.value.poleNone;
});

const coilLeftPoleText = computed(() => {
  if (liveData.inducedRightPole > 0) return ui.value.poleS;
  if (liveData.inducedRightPole < 0) return ui.value.poleN;
  return ui.value.poleNone;
});

const coilRightPoleClass = computed(() =>
  liveData.inducedRightPole > 0
    ? "text-error"
    : liveData.inducedRightPole < 0
      ? "text-info"
      : "text-base-content/50",
);

const coilLeftPoleClass = computed(() =>
  liveData.inducedRightPole > 0
    ? "text-info"
    : liveData.inducedRightPole < 0
      ? "text-error"
      : "text-base-content/50",
);

const forceDirText = computed(() => {
  if (Math.abs(liveData.lenzForceRaw) < 0.005) return ui.value.dirNone;
  return liveData.lenzForceRaw > 0 ? ui.value.dirRight : ui.value.dirLeft;
});

const lenzBanner = computed(() => {
  const v = liveData.velRaw;
  const x = magnetX.value;
  const f = liveData.lenzForceRaw;
  if (Math.abs(v) < 0.08 && Math.abs(f) < 0.01) {
    return {
      text: ui.value.badgeIdle,
      icon: "lucide:hand",
      classes: "bg-slate-900/75 text-slate-200 border-white/15",
    };
  }
  if (Math.abs(x) < 0.35 && Math.abs(v) >= 0.08) {
    return {
      text: ui.value.badgeCenter,
      icon: "lucide:minus-circle",
      classes: "bg-amber-950/80 text-amber-200 border-amber-400/40",
    };
  }
  const approaching = x * v < 0;
  if (approaching) {
    return {
      text: ui.value.badgeRepel,
      icon: "lucide:shield-alert",
      classes: "bg-rose-950/80 text-rose-200 border-rose-400/45",
    };
  }
  return {
    text: ui.value.badgeAttract,
    icon: "lucide:magnet",
    classes: "bg-sky-950/80 text-sky-200 border-sky-400/45",
  };
});

// --- Non-reactive simulation state ---
let simTime = 0;
let oscPhase = 0.5;
let currentMagnetX = 4.2;
let currentMagnetVel = 0;
let targetMagnetX: number | null = null;
let targetFlipAngle = 0; // 0 = N faces left (-x), PI = S faces left (-x)
let currentFlipAngle = 0;

let currentGalvoAngle = 0;
let currentDotOffset = 0;
let smoothedEmf = 0;

// Single-shot plunge state
let plungeActive = false;
let plungeStartX = 0;
let plungeEndX = 0;
let plungeElapsed = 0;
let plungeDuration = 1.0;

// Telemetry history
const history: TelemetrySample[] = [];
let lastSampleTime = -1;
let lastHudUpdate = 0;

// --- Physics Model ---
function computeFluxAndSlope(xm: number, strength: number, pole: FacingPole) {
  const s = pole === "N" ? 1 : -1; // s=+1: N at xm - L, S at xm + L
  const xN = xm - s * MAG_HALF_LEN;
  const xS = xm + s * MAG_HALF_LEN;
  const a2 = COIL_RADIUS * COIL_RADIUS;
  const prefactor = (FLUX_SCALE_WB * strength) / (2 * COIL_SAMPLES);

  let flux = 0;
  let dFluxDx = 0;

  for (let i = 0; i < COIL_SAMPLES; i++) {
    const frac = i / (COIL_SAMPLES - 1) - 0.5;
    const xc = frac * COIL_LENGTH * 0.92;
    const uN = xN - xc;
    const uS = xS - xc;
    const rN2 = uN * uN + a2;
    const rS2 = uS * uS + a2;
    const rN = Math.sqrt(rN2);
    const rS = Math.sqrt(rS2);

    // Positive normal points along +x
    flux += uN / rN - uS / rS;
    dFluxDx += a2 / (rN2 * rN) - a2 / (rS2 * rS);
  }

  return {
    flux: prefactor * flux, // Wb (single-turn average)
    dFluxDx: prefactor * dFluxDx, // Wb / m
  };
}

// --- Three.js Objects ---
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let rafId: number | null = null;
let lastFrameTime = 0;

let magnetGroup: THREE.Group | null = null;
let magnetHitBox: THREE.Mesh | null = null;
let magnetHighlightMat: THREE.MeshStandardMaterial | null = null;
let fieldLinesGroup: THREE.Group | null = null;

let coilWireMesh: THREE.Mesh | null = null;
let coilWireCurve: THREE.Curve<THREE.Vector3> | null = null;
let currentDotsMesh: THREE.InstancedMesh | null = null;
const DOT_COUNT = 54;
let leftLeadCurve: THREE.CatmullRomCurve3 | null = null;
let rightLeadCurve: THREE.CatmullRomCurve3 | null = null;

let leftPoleRingMat: THREE.MeshBasicMaterial | null = null;
let rightPoleRingMat: THREE.MeshBasicMaterial | null = null;

let galvoNeedlePivot: THREE.Group | null = null;
let bulbFilamentMat: THREE.MeshStandardMaterial | null = null;
let bulbGlassMat: THREE.MeshPhysicalMaterial | null = null;
let bulbLight: THREE.PointLight | null = null;

let bIndArrow: THREE.ArrowHelper | null = null;
let lenzArrow: THREE.ArrowHelper | null = null;
let velArrow: THREE.ArrowHelper | null = null;

// Raycasting
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const dragIntersect = new THREE.Vector3();
let dragOffsetX = 0;

// Shared disposable textures / materials
const disposableTextures: THREE.Texture[] = [];
const dummyMatrix = new THREE.Object3D();

// --- Chart.js ---
let chartInstance: Chart | null = null;

function buildMagnetLabelTexture(
  letter: string,
  bgColor: string,
  borderColor: string,
): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle brushed gradient
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, "rgba(255,255,255,0.16)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.0)");
  grad.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);

  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 138px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(letter, 128, 134);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  disposableTextures.push(tex);
  return tex;
}

function buildGalvanometerDialTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 360;
  const ctx = c.getContext("2d")!;

  // Cream-ivory analog face
  const bg = ctx.createLinearGradient(0, 0, 0, 360);
  bg.addColorStop(0, "#f8fafc");
  bg.addColorStop(1, "#e2e8f0");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 360);

  // Frame border
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 340);

  const cx = 256;
  const cy = 290;
  const r = 195;

  // Colored arcs (- left blue, + right red)
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.strokeStyle = "#38bdf8";
  ctx.arc(cx, cy, r - 12, Math.PI * 1.17, Math.PI * 1.5);
  ctx.stroke();

  ctx.beginPath();
  ctx.strokeStyle = "#f43f5e";
  ctx.arc(cx, cy, r - 12, Math.PI * 1.5, Math.PI * 1.83);
  ctx.stroke();

  // Ticks from -3 to +3 A
  const maxAngleRad = Math.PI * 0.33;
  for (let i = -30; i <= 30; i++) {
    const val = i / 10;
    const isMajor = i % 10 === 0;
    const isMid = i % 5 === 0 && !isMajor;
    const a = -Math.PI / 2 + (val / GALVO_FULL_SCALE_A) * maxAngleRad;
    const rOuter = r;
    const rInner = isMajor ? r - 30 : isMid ? r - 22 : r - 14;

    ctx.strokeStyle = val === 0 ? "#0f172a" : val < 0 ? "#0369a1" : "#be123c";
    ctx.lineWidth = isMajor ? 5 : isMid ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * rInner, cy + Math.sin(a) * rInner);
    ctx.lineTo(cx + Math.cos(a) * rOuter, cy + Math.sin(a) * rOuter);
    ctx.stroke();

    if (isMajor) {
      const rTxt = r - 54;
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 28px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const label = val > 0 ? `+${val}` : `${val}`;
      ctx.fillText(label, cx + Math.cos(a) * rTxt, cy + Math.sin(a) * rTxt);
    }
  }

  // Center labels
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 46px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("G", cx, 190);
  ctx.fillStyle = "#475569";
  ctx.font = "bold 22px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText("AMMETER (A)", cx, 232);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  disposableTextures.push(tex);
  return tex;
}

function buildCoilHelixCurve(turns: number): THREE.Curve<THREE.Vector3> {
  // Visual turns mapped nicely between 6 and 26 so gaps let the magnet show through
  const visualTurns = Math.round(6 + ((turns - 5) / 55) * 18);
  const pts: THREE.Vector3[] = [];
  const totalSegs = visualTurns * 20;

  for (let i = 0; i <= totalSegs; i++) {
    const t = i / totalSegs;
    const x = -COIL_HALF_LEN + t * COIL_LENGTH;
    const theta = t * visualTurns * Math.PI * 2;
    const y = COIL_Y + COIL_RADIUS * Math.cos(theta);
    const z = COIL_RADIUS * Math.sin(theta);
    pts.push(new THREE.Vector3(x, y, z));
  }
  return new THREE.CatmullRomCurve3(pts);
}

function rebuildCoilMesh() {
  if (!scene) return;
  if (coilWireMesh) {
    scene.remove(coilWireMesh);
    coilWireMesh.geometry.dispose();
  }
  coilWireCurve = buildCoilHelixCurve(coilTurns.value);
  const tubularSegments = Math.min(720, Math.round(coilTurns.value * 14 + 180));
  const geo = new THREE.TubeGeometry(
    coilWireCurve,
    tubularSegments,
    0.055,
    10,
    false,
  );
  const mat = new THREE.MeshStandardMaterial({
    color: "#d97706",
    metalness: 0.88,
    roughness: 0.24,
    emissive: "#78350f",
    emissiveIntensity: 0.15,
  });
  if (coilWireMesh?.material instanceof THREE.Material) {
    coilWireMesh.material.dispose();
  }
  coilWireMesh = new THREE.Mesh(geo, mat);
  coilWireMesh.castShadow = true;
  coilWireMesh.receiveShadow = true;
  scene.add(coilWireMesh);
}

function createDipoleFieldLines(): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: "#38bdf8",
    transparent: true,
    opacity: 0.58,
  });
  const coneMat = new THREE.MeshBasicMaterial({
    color: "#7dd3fc",
    transparent: true,
    opacity: 0.88,
  });

  // Radial shells around the magnet X-axis (in local magnet frame, N is at -MAG_HALF_LEN, S at +MAG_HALF_LEN)
  const azimuthalAngles = [0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, (4 * Math.PI) / 3, (5 * Math.PI) / 3];
  const shellConfigs = [
    { reach: 2.35, midRadius: 1.55, tube: 0.022 },
    { reach: 3.15, midRadius: 2.55, tube: 0.017 },
  ];

  for (const shell of shellConfigs) {
    for (const phi of azimuthalAngles) {
      // Skip denser back shells slightly to keep scene crisp
      if (shell.midRadius > 2 && Math.abs(Math.sin(phi)) > 0.2 && Math.cos(phi) < -0.2) {
        continue;
      }
      const cy = Math.sin(phi);
      const cz = Math.cos(phi);
      const pts: THREE.Vector3[] = [];
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps; // 0 = N (-x), 1 = S (+x)
        const angle = u * Math.PI;
        // Create bowed dipole loop extending past both ends
        const arcX = (u - 0.5) * 2; // -1 to +1
        const bow = Math.sin(angle);
        const px =
          arcX * (MAG_HALF_LEN + 0.08 + (shell.reach - MAG_HALF_LEN) * (1 - bow * 0.65));
        const r = 0.22 + (shell.midRadius - 0.22) * Math.pow(bow, 0.85);
        pts.push(new THREE.Vector3(px, cy * r, cz * r));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 36, shell.tube, 6, false);
      const line = new THREE.Mesh(geo, mat);
      group.add(line);

      // Directional arrow cone pointing N -> S (along curve tangent at u = 0.5)
      const midPt = curve.getPointAt(0.5);
      const tangent = curve.getTangentAt(0.5).normalize();
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(shell.tube * 3.4, shell.tube * 11, 8),
        coneMat,
      );
      cone.position.copy(midPt);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
      group.add(cone);
    }
  }

  // Straight axial lines emerging from both pole faces
  const axisOffsets: [number, number][] = [[0, 0]];
  for (const [oy, oz] of axisOffsets) {
    const lineN = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 1.35, 8),
      mat,
    );
    lineN.rotation.z = Math.PI / 2;
    lineN.position.set(-MAG_HALF_LEN - 0.68, oy, oz);
    group.add(lineN);

    const arrowN = new THREE.Mesh(
      new THREE.ConeGeometry(0.085, 0.26, 8),
      coneMat,
    );
    arrowN.rotation.z = Math.PI / 2;
    arrowN.position.set(-MAG_HALF_LEN - 1.35, oy, oz);
    group.add(arrowN);

    const lineS = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 1.35, 8),
      mat,
    );
    lineS.rotation.z = Math.PI / 2;
    lineS.position.set(MAG_HALF_LEN + 0.68, oy, oz);
    group.add(lineS);

    const arrowS = new THREE.Mesh(
      new THREE.ConeGeometry(0.085, 0.26, 8),
      coneMat,
    );
    arrowS.rotation.z = Math.PI / 2;
    arrowS.position.set(MAG_HALF_LEN + 0.55, oy, oz);
    group.add(arrowS);
  }

  return group;
}

function buildBarMagnet(): THREE.Group {
  const group = new THREE.Group();
  const halfLen = MAG_HALF_LEN;

  const nTex = buildMagnetLabelTexture("N", "#dc2626", "#fca5a5");
  const sTex = buildMagnetLabelTexture("S", "#2563eb", "#93c5fd");

  const nMat = new THREE.MeshStandardMaterial({
    map: nTex,
    roughness: 0.35,
    metalness: 0.22,
  });
  const sMat = new THREE.MeshStandardMaterial({
    map: sTex,
    roughness: 0.35,
    metalness: 0.22,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: "#cbd5e1",
    metalness: 0.9,
    roughness: 0.22,
  });
  magnetHighlightMat = new THREE.MeshStandardMaterial({
    color: "#fde047",
    emissive: "#fde047",
    emissiveIntensity: 0.7,
    transparent: true,
    opacity: 0.0,
    wireframe: false,
    depthWrite: false,
  });

  // Left half = N pole (-x), Right half = S pole (+x) in default orientation (facingPole === 'N')
  const nBox = new THREE.Mesh(
    new THREE.BoxGeometry(halfLen - 0.04, MAG_HEIGHT, MAG_DEPTH),
    nMat,
  );
  nBox.position.x = -halfLen / 2 - 0.02;
  nBox.castShadow = true;
  nBox.receiveShadow = true;
  group.add(nBox);

  const sBox = new THREE.Mesh(
    new THREE.BoxGeometry(halfLen - 0.04, MAG_HEIGHT, MAG_DEPTH),
    sMat,
  );
  sBox.position.x = halfLen / 2 + 0.02;
  sBox.castShadow = true;
  sBox.receiveShadow = true;
  group.add(sBox);

  // Metallic center band
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, MAG_HEIGHT + 0.03, MAG_DEPTH + 0.03),
    trimMat,
  );
  group.add(band);

  // Hover/drag glow shell
  const shell = new THREE.Mesh(
    new THREE.BoxGeometry(MAG_LENGTH + 0.12, MAG_HEIGHT + 0.12, MAG_DEPTH + 0.12),
    magnetHighlightMat,
  );
  group.add(shell);

  // Slightly larger invisible hitbox for easy touch/mouse grabbing
  magnetHitBox = new THREE.Mesh(
    new THREE.BoxGeometry(MAG_LENGTH + 0.55, MAG_HEIGHT + 0.9, MAG_DEPTH + 0.9),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  group.add(magnetHitBox);

  // Attached magnetic field lines
  fieldLinesGroup = createDipoleFieldLines();
  group.add(fieldLinesGroup);

  return group;
}

function buildBenchAndCircuit() {
  if (!scene) return;

  // Optical bench tabletop
  const benchGeo = new THREE.BoxGeometry(18, 0.35, 8.6);
  const benchMat = new THREE.MeshStandardMaterial({
    color: "#0f172a",
    roughness: 0.72,
    metalness: 0.35,
  });
  const bench = new THREE.Mesh(benchGeo, benchMat);
  bench.position.set(0, BENCH_Y - 0.175, 0.55);
  bench.receiveShadow = true;
  scene.add(bench);

  // Subtle grid on bench surface
  const grid = new THREE.GridHelper(17.5, 18, "#1e3a5f", "#17253d");
  grid.position.set(0, BENCH_Y + 0.008, 0.55);
  scene.add(grid);

  // Translucent axis guide rail line for bar magnet
  const railGeo = new THREE.CylinderGeometry(0.025, 0.025, 14.5, 12);
  railGeo.rotateZ(Math.PI / 2);
  const railMat = new THREE.MeshBasicMaterial({
    color: "#38bdf8",
    transparent: true,
    opacity: 0.25,
  });
  const rail = new THREE.Mesh(railGeo, railMat);
  rail.position.set(0, COIL_Y, 0);
  scene.add(rail);

  // End-stop ticks on bench
  const tickMat = new THREE.MeshBasicMaterial({
    color: "#475569",
    transparent: true,
    opacity: 0.55,
  });
  for (let x = -6; x <= 6; x += 2) {
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.65), tickMat);
    tick.position.set(x, BENCH_Y + 0.015, 0);
    scene.add(tick);
  }

  // Solenoid pedestal support & acrylic end collars
  const pedMat = new THREE.MeshStandardMaterial({
    color: "#334155",
    metalness: 0.65,
    roughness: 0.4,
  });
  const basePlate = new THREE.Mesh(
    new THREE.BoxGeometry(COIL_LENGTH + 0.7, 0.22, 2.5),
    pedMat,
  );
  basePlate.position.set(0, BENCH_Y + 0.11, 0);
  basePlate.castShadow = true;
  basePlate.receiveShadow = true;
  scene.add(basePlate);

  const collarGeo = new THREE.TorusGeometry(COIL_RADIUS + 0.08, 0.09, 14, 48);
  const collarMat = new THREE.MeshPhysicalMaterial({
    color: "#94a3b8",
    roughness: 0.15,
    metalness: 0.1,
    transmission: 0.45,
    transparent: true,
    opacity: 0.72,
  });
  for (const side of [-1, 1]) {
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.rotation.y = Math.PI / 2;
    collar.position.set(side * (COIL_HALF_LEN + 0.06), COIL_Y, 0);
    scene.add(collar);

    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, COIL_Y - COIL_RADIUS - BENCH_Y + 0.12, 16),
      pedMat,
    );
    post.position.set(
      side * (COIL_HALF_LEN + 0.06),
      (BENCH_Y + (COIL_Y - COIL_RADIUS)) / 2,
      0,
    );
    scene.add(post);
  }

  // Induced pole glow rings at left & right faces of solenoid
  leftPoleRingMat = new THREE.MeshBasicMaterial({
    color: "#38bdf8",
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  rightPoleRingMat = new THREE.MeshBasicMaterial({
    color: "#f43f5e",
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const ringGeo = new THREE.RingGeometry(COIL_RADIUS - 0.14, COIL_RADIUS + 0.24, 48);
  const leftRing = new THREE.Mesh(ringGeo, leftPoleRingMat);
  leftRing.rotation.y = Math.PI / 2;
  leftRing.position.set(-COIL_HALF_LEN - 0.19, COIL_Y, 0);
  scene.add(leftRing);

  const rightRing = new THREE.Mesh(ringGeo, rightPoleRingMat);
  rightRing.rotation.y = Math.PI / 2;
  rightRing.position.set(COIL_HALF_LEN + 0.19, COIL_Y, 0);
  scene.add(rightRing);

  // Build copper windings
  rebuildCoilMesh();

  // --- Analog Galvanometer (front-left on bench) ---
  const galvoGroup = new THREE.Group();
  galvoGroup.position.set(-1.95, BENCH_Y, 2.75);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: "#1e293b",
    roughness: 0.45,
    metalness: 0.4,
  });
  const housing = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.55, 1.05), bodyMat);
  housing.position.set(0, 0.775, 0);
  housing.castShadow = true;
  housing.receiveShadow = true;
  galvoGroup.add(housing);

  // Slightly tilted front face panel
  const dialTex = buildGalvanometerDialTexture();
  const faceMat = new THREE.MeshStandardMaterial({
    map: dialTex,
    roughness: 0.4,
    metalness: 0.05,
  });
  const dialFace = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 1.28), faceMat);
  dialFace.position.set(0, 0.82, 0.53);
  galvoGroup.add(dialFace);

  // Needle pivot anchored at bottom center of dial
  galvoNeedlePivot = new THREE.Group();
  galvoNeedlePivot.position.set(0, 0.34, 0.555);
  const needleGeo = new THREE.BoxGeometry(0.032, 0.86, 0.012);
  needleGeo.translate(0, 0.43, 0);
  const needle = new THREE.Mesh(
    needleGeo,
    new THREE.MeshBasicMaterial({ color: "#dc2626" }),
  );
  galvoNeedlePivot.add(needle);
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.03, 16),
    new THREE.MeshStandardMaterial({ color: "#0f172a", metalness: 0.8, roughness: 0.25 }),
  );
  hub.rotation.x = Math.PI / 2;
  galvoNeedlePivot.add(hub);
  galvoGroup.add(galvoNeedlePivot);

  // Brass binding posts on galvanometer top
  const brassMat = new THREE.MeshStandardMaterial({
    color: "#f59e0b",
    metalness: 0.88,
    roughness: 0.25,
  });
  for (const px of [-0.65, 0.65]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 16), brassMat);
    post.position.set(px, 1.62, -0.2);
    galvoGroup.add(post);
  }
  scene.add(galvoGroup);

  // --- Incandescent Bulb Load (front-right on bench) ---
  const bulbGroup = new THREE.Group();
  bulbGroup.position.set(2.05, BENCH_Y, 2.75);

  const socketBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.72, 0.32, 24),
    bodyMat,
  );
  socketBase.position.y = 0.16;
  socketBase.castShadow = true;
  bulbGroup.add(socketBase);

  const screwCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.35, 0.42, 20),
    brassMat,
  );
  screwCap.position.y = 0.5;
  bulbGroup.add(screwCap);

  // Glowing tungsten filament
  bulbFilamentMat = new THREE.MeshStandardMaterial({
    color: "#78716c",
    emissive: "#fbbf24",
    emissiveIntensity: 0.0,
    roughness: 0.3,
  });
  const filCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.12, 0.72, 0),
    new THREE.Vector3(-0.14, 1.12, 0),
    new THREE.Vector3(-0.06, 1.24, 0),
    new THREE.Vector3(0.0, 1.12, 0),
    new THREE.Vector3(0.06, 1.24, 0),
    new THREE.Vector3(0.14, 1.12, 0),
    new THREE.Vector3(0.12, 0.72, 0),
  ]);
  const filament = new THREE.Mesh(
    new THREE.TubeGeometry(filCurve, 28, 0.025, 8, false),
    bulbFilamentMat,
  );
  bulbGroup.add(filament);

  // Glass globe
  bulbGlassMat = new THREE.MeshPhysicalMaterial({
    color: "#f8fafc",
    emissive: "#f59e0b",
    emissiveIntensity: 0.0,
    transparent: true,
    opacity: 0.38,
    roughness: 0.1,
    metalness: 0.0,
  });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.56, 28, 20), bulbGlassMat);
  globe.position.y = 1.18;
  bulbGroup.add(globe);

  // Point light emitting warm glow proportional to bulb power
  bulbLight = new THREE.PointLight("#fbbf24", 0, 11, 1.6);
  bulbLight.position.set(0, 1.25, 0);
  bulbGroup.add(bulbLight);

  // Binding posts on bulb socket
  for (const px of [-0.48, 0.48]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 12), brassMat);
    post.position.set(px, 0.35, -0.35);
    bulbGroup.add(post);
  }
  scene.add(bulbGroup);

  // --- Copper Lead Wires connecting Coil <-> Galvanometer <-> Bulb ---
  const leadMat = new THREE.MeshStandardMaterial({
    color: "#b45309",
    metalness: 0.75,
    roughness: 0.32,
  });

  leftLeadCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-COIL_HALF_LEN, COIL_Y, COIL_RADIUS),
    new THREE.Vector3(-COIL_HALF_LEN - 0.55, BENCH_Y + 0.55, 1.55),
    new THREE.Vector3(-2.6, BENCH_Y + 1.15, 2.15),
    new THREE.Vector3(-2.6, BENCH_Y + 1.62, 2.55),
  ]);
  const midLeadCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.3, BENCH_Y + 1.62, 2.55),
    new THREE.Vector3(-0.35, BENCH_Y + 0.32, 2.35),
    new THREE.Vector3(0.8, BENCH_Y + 0.25, 2.35),
    new THREE.Vector3(1.57, BENCH_Y + 0.35, 2.4),
  ]);
  rightLeadCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(2.53, BENCH_Y + 0.35, 2.4),
    new THREE.Vector3(2.8, BENCH_Y + 0.35, 1.55),
    new THREE.Vector3(COIL_HALF_LEN + 0.55, BENCH_Y + 0.55, 1.3),
    new THREE.Vector3(COIL_HALF_LEN, COIL_Y, COIL_RADIUS),
  ]);

  for (const curve of [leftLeadCurve, midLeadCurve, rightLeadCurve]) {
    const wire = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 32, 0.04, 8, false),
      leadMat,
    );
    wire.castShadow = true;
    scene.add(wire);
  }

  // --- Instanced Induced Current Flow Dots along coil ---
  const dotGeo = new THREE.SphereGeometry(0.095, 10, 10);
  const dotMat = new THREE.MeshBasicMaterial({
    color: "#fde047",
    transparent: true,
    opacity: 0.92,
  });
  currentDotsMesh = new THREE.InstancedMesh(dotGeo, dotMat, DOT_COUNT);
  currentDotsMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(currentDotsMesh);

  // --- Physics Vector Arrows ---
  bIndArrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(0, COIL_Y + COIL_RADIUS + 0.55, 0),
    1.5,
    0x34d399,
    0.4,
    0.26,
  );
  scene.add(bIndArrow);

  lenzArrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(0, COIL_Y + 0.85, 0),
    1.5,
    0xfb7185,
    0.42,
    0.28,
  );
  scene.add(lenzArrow);

  velArrow = new THREE.ArrowHelper(
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(0, COIL_Y - 0.85, 0),
    1.2,
    0xe2e8f0,
    0.32,
    0.2,
  );
  scene.add(velArrow);
}

// --- Raycasting for Draggable Bar Magnet ---
function updatePointerNDC(e: PointerEvent) {
  if (!canvasRef.value) return;
  const rect = canvasRef.value.getBoundingClientRect();
  pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function hitTestMagnet(e: PointerEvent): THREE.Intersection | null {
  if (!camera || !magnetHitBox) return null;
  updatePointerNDC(e);
  raycaster.setFromCamera(pointerNDC, camera);
  const hits = raycaster.intersectObject(magnetHitBox, false);
  return hits.length > 0 ? hits[0]! : null;
}

function onPointerDown(e: PointerEvent) {
  if (e.button !== 0 || !controls || !camera) return;
  const hit = hitTestMagnet(e);
  if (hit) {
    isDraggingMagnet.value = true;
    autoOscillate.value = false;
    plungeActive = false;
    controls.enabled = false;

    dragPlane.set(new THREE.Vector3(0, 0, 1), 0);
    if (raycaster.ray.intersectPlane(dragPlane, dragIntersect)) {
      dragOffsetX = currentMagnetX - dragIntersect.x;
    } else {
      dragOffsetX = 0;
    }
    targetMagnetX = currentMagnetX;
    e.stopPropagation();
  }
}

function onPointerMove(e: PointerEvent) {
  if (!camera) return;
  if (isDraggingMagnet.value) {
    updatePointerNDC(e);
    raycaster.setFromCamera(pointerNDC, camera);
    if (raycaster.ray.intersectPlane(dragPlane, dragIntersect)) {
      targetMagnetX = THREE.MathUtils.clamp(
        dragIntersect.x + dragOffsetX,
        MAG_MIN_X,
        MAG_MAX_X,
      );
    }
    return;
  }
  isHoveringMagnet.value = hitTestMagnet(e) !== null;
}

function onPointerUp() {
  if (isDraggingMagnet.value) {
    isDraggingMagnet.value = false;
    targetMagnetX = null;
    if (controls) controls.enabled = true;
  }
}

// --- Control Actions ---
function onCoilTurnsChange() {
  rebuildCoilMesh();
}

function onMagnetSliderInput(e: Event) {
  const val = Number((e.target as HTMLInputElement).value);
  autoOscillate.value = false;
  plungeActive = false;
  const clamped = THREE.MathUtils.clamp(val, MAG_MIN_X, MAG_MAX_X);
  magnetX.value = clamped;
  targetMagnetX = clamped;
}

function setFacingPole(pole: FacingPole) {
  facingPole.value = pole;
  targetFlipAngle = pole === "N" ? 0 : Math.PI;
}

function toggleAutoOscillate() {
  plungeActive = false;
  targetMagnetX = null;
  if (!autoOscillate.value) {
    // Resume phase seamlessly from current position
    const ratio = THREE.MathUtils.clamp(currentMagnetX / oscAmp.value, -1, 1);
    oscPhase = Math.asin(ratio);
  }
  autoOscillate.value = !autoOscillate.value;
}

function triggerSinglePlunge(dir: "in" | "out") {
  autoOscillate.value = false;
  targetMagnetX = null;
  plungeActive = true;
  plungeElapsed = 0;
  plungeDuration = 0.85;
  plungeStartX = currentMagnetX;
  if (dir === "in") {
    plungeEndX = currentMagnetX >= 0 ? -0.05 : 0.05;
    if (Math.abs(currentMagnetX) < 1.2) {
      plungeStartX = 4.6;
      currentMagnetX = 4.6;
      plungeEndX = -4.6;
      plungeDuration = 1.35;
    }
  } else {
    plungeEndX = currentMagnetX >= 0 ? 5.2 : -5.2;
  }
}

function applyPreset(id: PresetId) {
  activePreset.value = id;
  plungeActive = false;
  targetMagnetX = null;
  clearHistory();

  if (id === "slowPlunge") {
    setFacingPole("N");
    magnetStrength.value = 1.4;
    coilTurns.value = 24;
    resistance.value = 2.0;
    oscFreq.value = 0.25;
    oscAmp.value = 4.6;
    autoOscillate.value = true;
    oscPhase = Math.PI / 2;
    currentMagnetX = 4.6;
  } else if (id === "fastPlunge") {
    setFacingPole("N");
    magnetStrength.value = 1.8;
    coilTurns.value = 30;
    resistance.value = 1.8;
    oscFreq.value = 0.85;
    oscAmp.value = 5.2;
    autoOscillate.value = true;
    oscPhase = Math.PI / 2;
    currentMagnetX = 5.2;
  } else if (id === "reversePolarity") {
    setFacingPole("S");
    magnetStrength.value = 1.6;
    coilTurns.value = 24;
    resistance.value = 2.0;
    oscFreq.value = 0.45;
    oscAmp.value = 4.8;
    autoOscillate.value = true;
    oscPhase = Math.PI / 2;
    currentMagnetX = 4.8;
  } else if (id === "oscillate") {
    setFacingPole("N");
    magnetStrength.value = 1.5;
    coilTurns.value = 24;
    resistance.value = 2.0;
    oscFreq.value = 0.45;
    oscAmp.value = 4.8;
    autoOscillate.value = true;
    oscPhase = 0.5;
    currentMagnetX = oscAmp.value * Math.sin(oscPhase);
  } else if (id === "highTurns") {
    setFacingPole("N");
    magnetStrength.value = 2.2;
    coilTurns.value = 56;
    resistance.value = 1.0;
    oscFreq.value = 0.55;
    oscAmp.value = 4.9;
    autoOscillate.value = true;
    oscPhase = Math.PI / 2;
    currentMagnetX = 4.9;
  } else if (id === "manual") {
    setFacingPole("N");
    magnetStrength.value = 1.5;
    coilTurns.value = 24;
    resistance.value = 2.0;
    autoOscillate.value = false;
    currentMagnetX = 4.2;
    currentMagnetVel = 0;
  }

  magnetX.value = currentMagnetX;
  rebuildCoilMesh();
  updateChart();
}

function resetSimulation() {
  applyPreset(activePreset.value);
}

function clearHistory() {
  history.length = 0;
  historyLength.value = 0;
  peakEmf.value = 0;
  peakCurrent.value = 0;
  totalEnergyJ.value = 0;
  simTime = 0;
  lastSampleTime = -1;
  updateChart();
}

function exportCsv() {
  if (history.length === 0) return;
  const header =
    "time_s,magnet_x_m,velocity_m_s,flux_mWb,dflux_dt_mWb_s,emf_V,current_A,lenz_force_N,power_W\n";
  const rows = history
    .map(
      (s) =>
        `${s.t.toFixed(3)},${s.x.toFixed(4)},${s.v.toFixed(4)},${s.fluxMwb.toFixed(4)},${s.dFluxMwbS.toFixed(4)},${s.emf.toFixed(4)},${s.current.toFixed(4)},${s.lenzForce.toFixed(4)},${s.power.toFixed(4)}`,
    )
    .join("\n");
  const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "electromagnetic-induction-data.csv";
  a.click();
  URL.revokeObjectURL(url);
}

// --- Chart.js Setup ---
function buildChartConfig() {
  const tickColor = "#64748b";
  const gridColor = "rgba(148, 163, 184, 0.22)";

  if (selectedChart.value === "emfFlux") {
    return {
      type: "line" as const,
      data: {
        datasets: [
          {
            label: ui.value.dsFlux,
            data: [] as { x: number; y: number }[],
            borderColor: "#0ea5e9",
            backgroundColor: "rgba(14, 165, 233, 0.12)",
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.2,
            yAxisID: "y",
          },
          {
            label: ui.value.dsEmf,
            data: [] as { x: number; y: number }[],
            borderColor: "#f59e0b",
            backgroundColor: "rgba(245, 158, 11, 0.12)",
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
        animation: false as const,
        parsing: false as const,
        interaction: { mode: "nearest" as const, intersect: false },
        plugins: {
          legend: {
            display: true,
            labels: { boxWidth: 10, font: { size: 10 } },
          },
        },
        scales: {
          x: {
            type: "linear" as const,
            title: { display: true, text: ui.value.axisTime, font: { size: 10 } },
            ticks: { maxTicksLimit: 5, font: { size: 9 }, color: tickColor },
            grid: { color: gridColor },
          },
          y: {
            type: "linear" as const,
            position: "left" as const,
            title: { display: true, text: ui.value.axisFlux, font: { size: 10 }, color: "#0284c7" },
            ticks: { maxTicksLimit: 5, font: { size: 9 }, color: "#0284c7" },
            grid: { color: gridColor },
          },
          y1: {
            type: "linear" as const,
            position: "right" as const,
            title: { display: true, text: ui.value.axisEmf, font: { size: 10 }, color: "#d97706" },
            ticks: { maxTicksLimit: 5, font: { size: 9 }, color: "#d97706" },
            grid: { drawOnChartArea: false },
          },
        },
      },
    };
  }

  if (selectedChart.value === "currentPower") {
    return {
      type: "line" as const,
      data: {
        datasets: [
          {
            label: ui.value.dsCurrent,
            data: [] as { x: number; y: number }[],
            borderColor: "#eab308",
            borderWidth: 2,
            pointRadius: 0,
            tension: 0.2,
            yAxisID: "y",
          },
          {
            label: ui.value.dsPower,
            data: [] as { x: number; y: number }[],
            borderColor: "#10b981",
            backgroundColor: "rgba(16, 185, 129, 0.14)",
            fill: true,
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
        animation: false as const,
        parsing: false as const,
        plugins: {
          legend: {
            display: true,
            labels: { boxWidth: 10, font: { size: 10 } },
          },
        },
        scales: {
          x: {
            type: "linear" as const,
            title: { display: true, text: ui.value.axisTime, font: { size: 10 } },
            ticks: { maxTicksLimit: 5, font: { size: 9 }, color: tickColor },
            grid: { color: gridColor },
          },
          y: {
            type: "linear" as const,
            position: "left" as const,
            title: { display: true, text: ui.value.axisCurrent, font: { size: 10 }, color: "#ca8a04" },
            ticks: { maxTicksLimit: 5, font: { size: 9 }, color: "#ca8a04" },
            grid: { color: gridColor },
          },
          y1: {
            type: "linear" as const,
            position: "right" as const,
            min: 0,
            title: { display: true, text: ui.value.axisPower, font: { size: 10 }, color: "#059669" },
            ticks: { maxTicksLimit: 5, font: { size: 9 }, color: "#059669" },
            grid: { drawOnChartArea: false },
          },
        },
      },
    };
  }

  return {
    type: "scatter" as const,
    data: {
      datasets: [
        {
          label: ui.value.dsEmfPos,
          data: [] as { x: number; y: number }[],
          borderColor: "#f43f5e",
          backgroundColor: "rgba(244, 63, 94, 0.45)",
          showLine: true,
          borderWidth: 1.5,
          pointRadius: 1.5,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false as const,
      parsing: false as const,
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 10, font: { size: 10 } },
        },
      },
      scales: {
        x: {
          type: "linear" as const,
          min: -6.5,
          max: 6.5,
          title: { display: true, text: ui.value.axisPos, font: { size: 10 } },
          ticks: { maxTicksLimit: 6, font: { size: 9 }, color: tickColor },
          grid: { color: gridColor },
        },
        y: {
          type: "linear" as const,
          title: { display: true, text: ui.value.axisEmf, font: { size: 10 } },
          ticks: { maxTicksLimit: 5, font: { size: 9 }, color: tickColor },
          grid: { color: gridColor },
        },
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
  const ctx = chartCanvasRef.value.getContext("2d");
  if (!ctx) return;
  chartInstance = new Chart(ctx, buildChartConfig());
  updateChart();
}

function updateChart() {
  if (!chartInstance) return;
  const slice = history.slice(-MAX_CHART_POINTS);

  if (selectedChart.value === "emfFlux") {
    chartInstance.data.datasets[0]!.data = slice.map((s) => ({ x: s.t, y: s.fluxMwb }));
    chartInstance.data.datasets[1]!.data = slice.map((s) => ({ x: s.t, y: s.emf }));
  } else if (selectedChart.value === "currentPower") {
    chartInstance.data.datasets[0]!.data = slice.map((s) => ({ x: s.t, y: s.current }));
    chartInstance.data.datasets[1]!.data = slice.map((s) => ({ x: s.t, y: s.power }));
  } else {
    chartInstance.data.datasets[0]!.data = slice.map((s) => ({ x: s.x, y: s.emf }));
  }
  chartInstance.update("none");
}

function updateChartLabels() {
  if (!chartInstance) return;
  const scales = chartInstance.options.scales;
  if (selectedChart.value === "emfFlux") {
    chartInstance.data.datasets[0]!.label = ui.value.dsFlux;
    chartInstance.data.datasets[1]!.label = ui.value.dsEmf;
    if (scales?.x && "title" in scales.x && scales.x.title) scales.x.title.text = ui.value.axisTime;
    if (scales?.y && "title" in scales.y && scales.y.title) scales.y.title.text = ui.value.axisFlux;
    if (scales?.y1 && "title" in scales.y1 && scales.y1.title) scales.y1.title.text = ui.value.axisEmf;
  } else if (selectedChart.value === "currentPower") {
    chartInstance.data.datasets[0]!.label = ui.value.dsCurrent;
    chartInstance.data.datasets[1]!.label = ui.value.dsPower;
    if (scales?.x && "title" in scales.x && scales.x.title) scales.x.title.text = ui.value.axisTime;
    if (scales?.y && "title" in scales.y && scales.y.title) scales.y.title.text = ui.value.axisCurrent;
    if (scales?.y1 && "title" in scales.y1 && scales.y1.title) scales.y1.title.text = ui.value.axisPower;
  } else {
    chartInstance.data.datasets[0]!.label = ui.value.dsEmfPos;
    if (scales?.x && "title" in scales.x && scales.x.title) scales.x.title.text = ui.value.axisPos;
    if (scales?.y && "title" in scales.y && scales.y.title) scales.y.title.text = ui.value.axisEmf;
  }
  chartInstance.update();
}

watch(locale, () => {
  updateChartLabels();
});

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

// --- Responsive Sidebar Resize ---
function clampSidebarWidth(w: number) {
  const maxAllowed = Math.min(
    MAX_SIDEBAR_WIDTH,
    window.innerWidth - MIN_CANVAS_WIDTH,
  );
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(maxAllowed, w));
}

function onResize(e: MouseEvent) {
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleWindowResize();
}

function stopResize() {
  window.removeEventListener("mousemove", onResize);
  window.removeEventListener("mouseup", stopResize);
  document.body.style.cursor = "";
}

function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  document.body.style.cursor = "col-resize";
  window.addEventListener("mousemove", onResize);
  window.addEventListener("mouseup", stopResize);
}

function resetCameraView() {
  if (!camera || !controls) return;
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.25 ? Math.min(2.15, 1.25 / Math.max(0.45, aspect)) : 1;
  const baseZ = 13.8;
  camera.position.set(0.4, 3.6, baseZ * aspectScale);
  controls.target.set(0, 0.25, 0.5);
  controls.update();
}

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
  if (chartInstance && activeMobileTab.value === "chart") {
    chartInstance.resize();
  }
}

// --- Three.js Init & Render Loop ---
function initThree() {
  if (!canvasRef.value || !canvasContainer.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color("#07101f");
  scene.fog = new THREE.Fog("#07101f", 26, 56);

  const w = Math.max(1, canvasContainer.value.clientWidth);
  const h = Math.max(1, canvasContainer.value.clientHeight);
  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);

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
  renderer.toneMappingExposure = 1.15;

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 6;
  controls.maxDistance = 32;
  controls.maxPolarAngle = Math.PI * 0.49;
  resetCameraView();

  // Lighting
  const hemi = new THREE.HemisphereLight("#dbeafe", "#0f172a", 0.95);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight("#f8fafc", 1.85);
  keyLight.position.set(6, 12, 9);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 36;
  keyLight.shadow.camera.left = -10;
  keyLight.shadow.camera.right = 10;
  keyLight.shadow.camera.top = 8;
  keyLight.shadow.camera.bottom = -6;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight("#38bdf8", 0.85);
  rimLight.position.set(-8, 6, -7);
  scene.add(rimLight);

  buildBenchAndCircuit();

  magnetGroup = buildBarMagnet();
  magnetGroup.position.set(currentMagnetX, COIL_Y, 0);
  scene.add(magnetGroup);

  const dom = renderer.domElement;
  dom.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);

  lastFrameTime = performance.now();
  animate(lastFrameTime);
}

function animate(now: number) {
  rafId = requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  simTime += dt;

  // 1. Update magnet motion
  const prevX = currentMagnetX;
  if (autoOscillate.value) {
    oscPhase += 2 * Math.PI * oscFreq.value * dt;
    currentMagnetX = oscAmp.value * Math.sin(oscPhase);
    currentMagnetVel =
      oscAmp.value * 2 * Math.PI * oscFreq.value * Math.cos(oscPhase);
    magnetX.value = currentMagnetX;
  } else if (plungeActive) {
    plungeElapsed += dt;
    const u = Math.min(1, plungeElapsed / plungeDuration);
    // Smooth cosine easing
    const eased = 0.5 - 0.5 * Math.cos(Math.PI * u);
    currentMagnetX = plungeStartX + (plungeEndX - plungeStartX) * eased;
    currentMagnetVel = (currentMagnetX - prevX) / dt;
    magnetX.value = currentMagnetX;
    if (u >= 1) {
      plungeActive = false;
      currentMagnetVel = 0;
    }
  } else if (targetMagnetX !== null) {
    // Smoothly follow pointer drag or slider without crazy spikes
    const alpha = Math.min(1, dt * 18);
    currentMagnetX += (targetMagnetX - currentMagnetX) * alpha;
    currentMagnetVel = (currentMagnetX - prevX) / dt;
    magnetX.value = currentMagnetX;
    if (!isDraggingMagnet.value && Math.abs(targetMagnetX - currentMagnetX) < 0.002) {
      targetMagnetX = null;
      currentMagnetVel = 0;
    }
  } else {
    currentMagnetVel *= 0.6;
    if (Math.abs(currentMagnetVel) < 0.001) currentMagnetVel = 0;
  }

  // Smooth magnet polarity flip animation
  currentFlipAngle += (targetFlipAngle - currentFlipAngle) * Math.min(1, dt * 10);

  // 2. Compute Faraday's & Lenz's Law physics
  const { flux, dFluxDx } = computeFluxAndSlope(
    currentMagnetX,
    magnetStrength.value,
    facingPole.value,
  );
  const dFluxDt = dFluxDx * currentMagnetVel;
  const emf = -coilTurns.value * dFluxDt;
  // Light smoothing only for visual stability during fast manual pointer jitter
  smoothedEmf += (emf - smoothedEmf) * Math.min(1, dt * 20);
  const current = emf / Math.max(0.1, resistance.value);
  const power = current * current * resistance.value;
  // Exact opposing Lenz force: F_Lenz = - (N dΦ/dx)^2 / R * v
  const lenzForce =
    -((coilTurns.value * dFluxDx) ** 2 / Math.max(0.1, resistance.value)) *
    currentMagnetVel;

  totalEnergyJ.value += power * dt;
  if (Math.abs(emf) > peakEmf.value) peakEmf.value = Math.abs(emf);
  if (Math.abs(current) > peakCurrent.value) peakCurrent.value = Math.abs(current);

  // 3. Update 3D Magnet & Field Lines
  if (magnetGroup) {
    magnetGroup.position.set(currentMagnetX, COIL_Y, 0);
    magnetGroup.rotation.y = currentFlipAngle;
  }
  if (fieldLinesGroup) {
    fieldLinesGroup.visible = showFieldLines.value;
  }
  if (magnetHighlightMat) {
    const targetOp = isDraggingMagnet.value
      ? 0.28
      : isHoveringMagnet.value
        ? 0.14
        : 0;
    magnetHighlightMat.opacity += (targetOp - magnetHighlightMat.opacity) * 0.2;
  }

  // 4. Update Induced Pole Glow Rings on Solenoid
  const iNorm = Math.min(1, Math.abs(current) / 1.8);
  if (rightPoleRingMat && leftPoleRingMat) {
    if (iNorm > 0.03) {
      // Positive current (right-hand rule thumb along +x) => Right face is N (red), Left face is S (blue)
      rightPoleRingMat.color.set(current > 0 ? "#f43f5e" : "#38bdf8");
      leftPoleRingMat.color.set(current > 0 ? "#38bdf8" : "#f43f5e");
      rightPoleRingMat.opacity = iNorm * 0.72;
      leftPoleRingMat.opacity = iNorm * 0.72;
    } else {
      rightPoleRingMat.opacity = 0;
      leftPoleRingMat.opacity = 0;
    }
  }

  // 5. Update Current Dots Animation along Helix
  if (currentDotsMesh && coilWireCurve) {
    currentDotsMesh.visible = showCurrentDots.value;
    const mat = currentDotsMesh.material as THREE.MeshBasicMaterial;
    const isConventional = currentMode.value === "conventional";
    mat.color.set(isConventional ? "#fde047" : "#22d3ee");

    // Direction flips between conventional (+) and electron flow (e-)
    const flowSign = isConventional ? 1 : -1;
    currentDotOffset = (currentDotOffset + current * flowSign * dt * 0.16) % 1;
    if (currentDotOffset < 0) currentDotOffset += 1;

    const dotScale = 0.55 + iNorm * 0.75;
    mat.opacity = 0.22 + iNorm * 0.76;

    for (let i = 0; i < DOT_COUNT; i++) {
      const u = (i / DOT_COUNT + currentDotOffset) % 1;
      const pt = coilWireCurve.getPointAt(u);
      dummyMatrix.position.copy(pt);
      dummyMatrix.scale.setScalar(dotScale);
      dummyMatrix.updateMatrix();
      currentDotsMesh.setMatrixAt(i, dummyMatrix.matrix);
    }
    currentDotsMesh.instanceMatrix.needsUpdate = true;
  }

  // 6. Update Analog Galvanometer Needle
  if (galvoNeedlePivot) {
    const maxAngle = Math.PI * 0.33;
    const targetAngle =
      -THREE.MathUtils.clamp(current / GALVO_FULL_SCALE_A, -1.04, 1.04) *
      maxAngle;
    currentGalvoAngle += (targetAngle - currentGalvoAngle) * Math.min(1, dt * 16);
    galvoNeedlePivot.rotation.z = currentGalvoAngle;
  }

  // 7. Update Bulb Glow from Electrical Power
  const glow = Math.min(1, Math.pow(power / 3.5, 0.75));
  if (bulbFilamentMat) {
    bulbFilamentMat.emissiveIntensity = glow * 4.5;
  }
  if (bulbGlassMat) {
    bulbGlassMat.emissiveIntensity = glow * 1.4;
    bulbGlassMat.opacity = 0.35 + glow * 0.32;
  }
  if (bulbLight) {
    bulbLight.intensity = glow * 14;
  }

  // 8. Update Physics Vector Arrows
  if (bIndArrow) {
    const bVisible = showVectors.value && Math.abs(current) > 0.04;
    bIndArrow.visible = bVisible;
    if (bVisible) {
      const dir = current > 0 ? 1 : -1;
      const len = THREE.MathUtils.clamp(Math.abs(current) * 1.35, 0.55, 3.2);
      bIndArrow.position.set(0, COIL_Y + COIL_RADIUS + 0.52, 0);
      bIndArrow.setDirection(new THREE.Vector3(dir, 0, 0));
      bIndArrow.setLength(len, 0.42, 0.25);
    }
  }

  if (lenzArrow) {
    const fVisible = showVectors.value && Math.abs(lenzForce) > 0.01;
    lenzArrow.visible = fVisible;
    if (fVisible) {
      const dir = lenzForce > 0 ? 1 : -1;
      const len = THREE.MathUtils.clamp(Math.abs(lenzForce) * 2.2, 0.65, 3.0);
      lenzArrow.position.set(currentMagnetX, COIL_Y + 0.92, 0);
      lenzArrow.setDirection(new THREE.Vector3(dir, 0, 0));
      lenzArrow.setLength(len, 0.42, 0.27);
    }
  }

  if (velArrow) {
    const vVisible = showVectors.value && Math.abs(currentMagnetVel) > 0.2;
    velArrow.visible = vVisible;
    if (vVisible) {
      const dir = currentMagnetVel > 0 ? 1 : -1;
      const len = THREE.MathUtils.clamp(Math.abs(currentMagnetVel) * 0.22, 0.55, 2.6);
      velArrow.position.set(currentMagnetX, COIL_Y - 0.85, 0);
      velArrow.setDirection(new THREE.Vector3(dir, 0, 0));
      velArrow.setLength(len, 0.34, 0.2);
    }
  }

  // 9. Sample telemetry & throttle HUD updates
  const shouldSample =
    simTime - lastSampleTime >= 0.04 &&
    (autoOscillate.value || plungeActive || Math.abs(currentMagnetVel) > 0.02);
  if (shouldSample) {
    lastSampleTime = simTime;
    history.push({
      t: simTime,
      x: currentMagnetX,
      v: currentMagnetVel,
      fluxMwb: flux * 1000,
      dFluxMwbS: dFluxDt * 1000,
      emf,
      current,
      lenzForce,
      power,
    });
    if (history.length > MAX_HISTORY_POINTS) history.shift();
    historyLength.value = history.length;
    if (activeMobileTab.value === "chart" || window.innerWidth >= DESKTOP_BREAKPOINT) {
      updateChart();
    }
  }

  if (now - lastHudUpdate >= 50) {
    lastHudUpdate = now;
    liveData.fluxMwb = (flux * 1000).toFixed(2);
    liveData.dFluxMwbS = (dFluxDt * 1000).toFixed(1);
    liveData.emfV = smoothedEmf.toFixed(2);
    liveData.currentA = current.toFixed(2);
    liveData.lenzForceN = lenzForce.toFixed(2);
    liveData.powerW = power.toFixed(2);
    liveData.posX = currentMagnetX.toFixed(2);
    liveData.velX = currentMagnetVel.toFixed(2);
    liveData.lenzForceRaw = lenzForce;
    liveData.velRaw = currentMagnetVel;
    liveData.inducedRightPole =
      Math.abs(current) < 0.04 ? 0 : current > 0 ? 1 : -1;
  }

  controls?.update();
  renderer?.render(scene!, camera!);
}

// --- Lifecycle ---
onMounted(async () => {
  isClient.value = true;
  await nextTick();
  if (window.innerWidth >= DESKTOP_BREAKPOINT) {
    sidebarWidth.value = clampSidebarWidth(sidebarWidth.value);
  }
  initThree();
  rebuildChart();
  window.addEventListener("resize", handleWindowResize);
});

onBeforeUnmount(() => {
  if (rafId !== null) cancelAnimationFrame(rafId);
  window.removeEventListener("resize", handleWindowResize);
  window.removeEventListener("pointermove", onPointerMove);
  window.removeEventListener("pointerup", onPointerUp);
  stopResize();

  if (renderer?.domElement) {
    renderer.domElement.removeEventListener("pointerdown", onPointerDown);
  }

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  controls?.dispose();

  if (scene) {
    scene.traverse((obj) => {
      if (
        obj instanceof THREE.Mesh ||
        obj instanceof THREE.InstancedMesh ||
        obj instanceof THREE.Line
      ) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });
  }

  for (const tex of disposableTextures) {
    tex.dispose();
  }
  disposableTextures.length = 0;

  renderer?.dispose();
  renderer = null;
  scene = null;
  camera = null;
  controls = null;
});
</script>
