<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Binary Stars Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#050816]"
    >
      <canvas
        ref="canvasRef"
        class="block h-full w-full outline-none touch-none"
      ></canvas>

      <!-- Loading Indicator -->
      <div
        v-if="!isClient || isLoadingAssets"
        class="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm"
      >
        <div
          class="flex items-center gap-3 rounded-xl bg-slate-900 px-5 py-3 text-slate-100 shadow-xl border border-slate-700"
        >
          <span class="loading loading-spinner loading-md text-amber-400"></span>
          <span class="text-xs sm:text-sm font-medium">{{ ui.loadingAssets }}</span>
        </div>
      </div>

      <!-- Top Overlay Bar -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact Simulation HUD -->
        <div
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs md:text-sm shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[248px]"
        >
          <div
            class="font-bold text-amber-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon name="lucide:sparkles" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudStatus }}</span>
            <span :class="statusColorClass" class="font-semibold">{{
              simulationStatus
            }}</span>
          </div>
          <div class="hidden sm:flex justify-between gap-4">
            <span class="text-slate-300">{{ ui.hudPreset }}</span>
            <span class="text-sky-200 font-sans font-medium text-xs">{{
              currentPresetLabel
            }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudRatio }}</span>
            <span class="text-amber-200 font-semibold">{{ liveData.massRatio }} : 1</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">m₁r₁ / m₂r₂</span>
            <span class="text-emerald-300 font-semibold">{{ liveData.momentBalance }}</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-sky-300">
              <span>{{ ui.hudVr1 }}</span>
              <span :class="dopplerColorClass">{{ liveData.vr1Signed }}</span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>{{ ui.hudPeriod }}</span>
              <span>{{ liveData.period }} s</span>
            </div>
          </div>
        </div>

        <!-- Top-Right Quick Actions -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[40%] sm:max-w-none"
        >
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showBarycenter
                ? 'btn-warning border-warning'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleBarycenterTitle"
            @click="toggleBarycenter"
          >
            <Icon name="lucide:crosshair" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.toggleBarycenter }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showConnectingLine
                ? 'btn-info border-info'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleLinkTitle"
            @click="toggleConnectingLine"
          >
            <Icon name="lucide:git-commit-horizontal" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.toggleLink }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showVectors
                ? 'btn-primary border-primary'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleVectorsTitle"
            @click="toggleVectors"
          >
            <Icon name="lucide:move-up-right" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.toggleVectors }}</span>
          </button>
          <button
            type="button"
            class="btn btn-xs sm:btn-sm bg-slate-900/78 text-sky-200 border border-white/15 rounded-full shadow backdrop-blur hover:bg-slate-800 transition-all"
            :title="ui.sideViewTitle"
            @click="setSideObserverView"
          >
            <Icon name="lucide:eye" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.sideView }}</span>
          </button>
          <button
            type="button"
            class="btn btn-circle btn-xs sm:btn-sm md:btn-md bg-slate-900/80 text-amber-300 border border-white/15 backdrop-blur hover:bg-slate-800 shadow transition-all"
            :title="ui.helpTitle"
            @click="showHelpModal = true"
          >
            <Icon name="lucide:help-circle" class="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
        </div>
      </div>

      <!-- Bottom Overlay Bar -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <!-- Asset Fallback Notice -->
        <div
          v-if="assetLoadError"
          class="pointer-events-auto badge badge-warning gap-1.5 py-2.5 px-3 shadow text-[10px] sm:text-xs"
        >
          <Icon name="lucide:alert-triangle" class="h-3.5 w-3.5 shrink-0" />
          <span>{{ ui.assetFallbackNotice }}</span>
        </div>

        <!-- Barycenter Location Insight Badge -->
        <div
          class="sm:mx-auto rounded-full bg-slate-900/82 backdrop-blur-sm px-3 py-1 text-[10px] sm:text-xs font-medium shadow-lg border flex items-center gap-1.5 max-w-full truncate"
          :class="
            barycenterInsidePrimary
              ? 'border-amber-400/50 text-amber-200'
              : 'border-emerald-400/40 text-emerald-200'
          "
        >
          <Icon name="lucide:crosshair" class="h-3.5 w-3.5 shrink-0" />
          <span class="truncate">
            {{
              barycenterInsidePrimary
                ? ui.barycenterInsideBadge
                : ui.barycenterOutsideBadge
            }}
          </span>
        </div>

        <!-- Legend -->
        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-slate-100 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-xs border border-white/10 shadow flex flex-wrap items-center gap-2.5 sm:gap-3"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-amber-400"></span>
            m₁
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-sky-400"></span>
            m₂
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-yellow-300"></span>
            {{ ui.legendCM }}
          </span>
          <span class="hidden sm:flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-emerald-400"></span>
            {{ ui.legendVel }}
          </span>
        </div>
      </div>

      <!-- Help & Physics Modal -->
      <dialog :class="['modal', { 'modal-open': showHelpModal }]">
        <div class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6">
          <div class="flex items-center justify-between border-b border-base-300 pb-3 mb-3">
            <h3 class="font-bold text-lg sm:text-xl flex items-center gap-2">
              <Icon name="lucide:orbit" class="h-5 w-5 text-primary" />
              <span>{{ ui.helpModalTitle }}</span>
            </h3>
            <button
              type="button"
              class="btn btn-sm btn-circle btn-ghost"
              @click="showHelpModal = false"
            >
              <Icon name="lucide:x" class="h-4 w-4" />
            </button>
          </div>

          <div class="space-y-4 text-sm overflow-y-auto max-h-[68dvh] pr-2">
            <template v-if="isZh">
              <section>
                <h4 class="font-bold text-base text-secondary mb-1">
                  1. 雙星系統與共同質心（Barycenter）
                </h4>
                <p>
                  宇宙中沒有「小星繞著完全不動的大星轉」——兩顆天體受相等且反向的萬有引力作用，會同時繞著系統的<strong>共同質心</strong>運行，且任一時刻質心到兩星的距離滿足槓桿平衡關係：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="m_1 r_1 = m_2 r_2, \qquad a_1 = \frac{m_2}{m_1 + m_2}d, \qquad a_2 = \frac{m_1}{m_1 + m_2}d"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  例如<strong>地月系統</strong>（<MathLatex formula="m_1:m_2 \approx 81.3:1" />）的共同質心位於地球內部約 0.73 倍地球半徑處；而<strong>冥王星–卡戎</strong>（<MathLatex formula="8.2:1" />）質量較接近，質心落在冥王星表面之外，呈現明顯的雙星互繞。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-base text-secondary mb-1">
                  2. 雙體克卜勒第三定律與角速度
                </h4>
                <p>
                  兩顆天體的軌道週期 <MathLatex formula="T" /> 相同，且同時位於質心的相對兩側，其角速度與總質量 <MathLatex formula="m_1 + m_2" /> 相關：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\omega = \sqrt{\frac{G(m_1 + m_2)}{d^3}}, \qquad T = 2\pi\sqrt{\frac{d^3}{G(m_1 + m_2)}}"
                    :inline="false"
                  />
                </div>
              </section>

              <section>
                <h4 class="font-bold text-base text-secondary mb-1">
                  3. 都卜勒徑向速度法（尋找系外行星）
                </h4>
                <p>
                  當側視雙星或恆星–行星系統（點擊右上角「側視觀測」）時，主星繞質心的小幅搖晃會使其相對於觀測望遠鏡產生週期性的接近（<strong>藍移</strong>，<MathLatex formula="v_r < 0" />）與遠離（<strong>紅移</strong>，<MathLatex formula="v_r > 0" />）：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="v_{r,i}(t) = \vec{v}_i(t)\cdot \hat{n}_{\text{obs}}, \qquad \frac{\Delta \lambda}{\lambda_0} \approx \frac{v_r}{c}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  天文學家便是透過光譜的徑向速度曲線推算看不見的伴星或系外行星之質量下限與軌道離心率。
                </p>
              </section>
            </template>

            <template v-else>
              <section>
                <h4 class="font-bold text-base text-secondary mb-1">
                  1. Binary Orbits &amp; Common Barycenter
                </h4>
                <p>
                  Two gravitationally bound bodies exert equal and opposite forces
                  on each other and both orbit their shared
                  <strong>barycenter</strong> (center of mass) with radii inversely
                  proportional to their masses:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="m_1 r_1 = m_2 r_2, \qquad a_1 = \frac{m_2}{m_1 + m_2}d, \qquad a_2 = \frac{m_1}{m_1 + m_2}d"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  In the <strong>Earth–Moon</strong> system (<MathLatex formula="81.3:1" />),
                  the barycenter lies inside Earth (~0.73 Earth radii), whereas in
                  <strong>Pluto–Charon</strong> (<MathLatex formula="8.2:1" />),
                  it lies outside Pluto's surface!
                </p>
              </section>

              <section>
                <h4 class="font-bold text-base text-secondary mb-1">
                  2. Generalized Kepler's Third Law
                </h4>
                <p>
                  Both stars always remain on opposite sides of the barycenter and
                  share the exact same orbital period <MathLatex formula="T" />:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\omega = \sqrt{\frac{G(m_1 + m_2)}{d^3}}, \qquad T = 2\pi\sqrt{\frac{d^3}{G(m_1 + m_2)}}"
                    :inline="false"
                  />
                </div>
              </section>

              <section>
                <h4 class="font-bold text-base text-secondary mb-1">
                  3. Radial Velocity &amp; Exoplanet Doppler Wobble
                </h4>
                <p>
                  Viewed edge-on toward the telescope probe (click <em>Edge View</em>),
                  each star periodically moves toward (<strong>blueshift</strong>,
                  <MathLatex formula="v_r < 0" />) and away from
                  (<strong>redshift</strong>, <MathLatex formula="v_r > 0" />)
                  the observer:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="v_{r,i}(t) = \vec{v}_i(t)\cdot \hat{n}_{\text{obs}}, \qquad \frac{\Delta \lambda}{\lambda_0} \approx \frac{v_r}{c}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  Measuring this stellar wobble in spectral lines is one of the
                  primary methods astronomers use to discover unseen exoplanets.
                </p>
              </section>
            </template>

            <section class="pt-2 border-t border-base-300">
              <h4 class="font-bold text-base text-secondary flex items-center gap-1.5 mb-1">
                <Icon name="lucide:box" class="h-4 w-4" />
                {{ ui.creditsTitle }}
              </h4>
              <p class="text-xs opacity-80 mb-2">
                {{ ui.creditsDesc }}
                <a
                  href="https://polyfork.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link link-primary"
                  >Polyfork</a
                >
                (CC BY 4.0):
              </p>
              <ul class="list-disc ml-5 text-xs space-y-0.5 opacity-80">
                <li>
                  <a
                    href="https://polyfork.dev/asset/celestial-beacon-1cea46"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Celestial Beacon</a
                  >
                  by Polyfork (782 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/comm-satellite-fdc2cd"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Comm Satellite</a
                  >
                  by Polyfork (702 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/nav-beacon-1211c9"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Nav Beacon</a
                  >
                  by Polyfork (556 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/medium-asteroid-ba674f"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Medium Asteroid</a
                  >
                  by Polyfork (536 tris)
                </li>
                <li>
                  <a
                    href="https://polyfork.dev/asset/small-asteroid-7fc86a"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Small Asteroid</a
                  >
                  by Polyfork (530 tris)
                </li>
              </ul>
            </section>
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
        <div class="modal-backdrop" @click="showHelpModal = false"></div>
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

      <!-- Panels Scroll Container -->
      <div class="flex-grow lg:overflow-y-auto p-2 sm:p-3 lg:p-2 space-y-2">
        <!-- PANEL 1: Control Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'control' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div
            class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2"
          >
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            <span>{{ ui.controlPanel }}</span>
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Binary System Presets -->
            <div>
              <div class="text-xs font-semibold opacity-75 mb-1.5">
                {{ ui.presetsLabel }}
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="preset in presetList"
                  :key="preset.key"
                  type="button"
                  class="btn btn-xs h-7 lg:h-6 min-h-0 px-1.5 text-[11px]"
                  :class="
                    selectedPreset === preset.key
                      ? 'btn-primary'
                      : 'btn-outline border-base-300'
                  "
                  @click="applyPreset(preset.key)"
                >
                  {{ preset.label }}
                </button>
              </div>
            </div>

            <!-- Mass m1 Slider -->
            <div class="form-control">
              <div class="flex justify-between text-xs mb-1">
                <span class="font-medium">{{ ui.mass1Label }}</span>
                <span class="font-mono font-bold text-amber-500">{{
                  mass1.toFixed(1)
                }}</span>
              </div>
              <input
                v-model.number="mass1"
                type="range"
                min="1"
                max="100"
                step="0.5"
                class="range range-warning range-sm lg:range-xs"
                @input="onParamChange"
              />
            </div>

            <!-- Mass m2 Slider -->
            <div class="form-control">
              <div class="flex justify-between text-xs mb-1">
                <span class="font-medium">{{ ui.mass2Label }}</span>
                <span class="font-mono font-bold text-sky-500">{{
                  mass2.toFixed(1)
                }}</span>
              </div>
              <input
                v-model.number="mass2"
                type="range"
                min="0.5"
                max="50"
                step="0.5"
                class="range range-info range-sm lg:range-xs"
                @input="onParamChange"
              />
              <div class="flex justify-between text-[10px] opacity-65 mt-0.5">
                <span>{{ ui.ratioHint }}</span>
                <span class="font-mono font-semibold">{{ liveData.massRatio }} : 1</span>
              </div>
            </div>

            <!-- Separation d Slider -->
            <div class="form-control">
              <div class="flex justify-between text-xs mb-1">
                <span class="font-medium">{{ ui.separationLabel }}</span>
                <span class="font-mono font-bold text-primary">{{
                  separationD.toFixed(1)
                }}</span>
              </div>
              <input
                v-model.number="separationD"
                type="range"
                min="5"
                max="22"
                step="0.5"
                class="range range-primary range-sm lg:range-xs"
                @input="onParamChange"
              />
            </div>

            <!-- Eccentricity e Slider -->
            <div class="form-control">
              <div class="flex justify-between text-xs mb-1">
                <span class="font-medium">{{ ui.eccentricityLabel }}</span>
                <span class="font-mono font-bold text-secondary">{{
                  eccentricity.toFixed(2)
                }}</span>
              </div>
              <input
                v-model.number="eccentricity"
                type="range"
                min="0"
                max="0.72"
                step="0.02"
                class="range range-secondary range-sm lg:range-xs"
                @input="onParamChange"
              />
            </div>

            <!-- Simulation Speed -->
            <div class="form-control">
              <div class="flex justify-between text-xs mb-1">
                <span class="font-medium">{{ ui.simSpeedLabel }}</span>
                <span class="font-mono font-bold">{{ simSpeed.toFixed(2) }}×</span>
              </div>
              <input
                v-model.number="simSpeed"
                type="range"
                min="0.2"
                max="3.0"
                step="0.1"
                class="range range-accent range-sm lg:range-xs"
              />
            </div>

            <!-- Visual Toggles -->
            <div class="grid grid-cols-2 gap-x-2 gap-y-1.5 pt-1 border-t border-base-300">
              <label class="label cursor-pointer justify-start gap-2 py-0.5">
                <input
                  v-model="showBarycenter"
                  type="checkbox"
                  class="checkbox checkbox-warning checkbox-xs"
                  @change="syncVisibility"
                />
                <span class="label-text text-xs">{{ ui.optBarycenter }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-0.5">
                <input
                  v-model="showConnectingLine"
                  type="checkbox"
                  class="checkbox checkbox-info checkbox-xs"
                  @change="syncVisibility"
                />
                <span class="label-text text-xs">{{ ui.optLink }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-0.5">
                <input
                  v-model="showOrbits"
                  type="checkbox"
                  class="checkbox checkbox-secondary checkbox-xs"
                  @change="syncVisibility"
                />
                <span class="label-text text-xs">{{ ui.optOrbits }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-0.5">
                <input
                  v-model="showVectors"
                  type="checkbox"
                  class="checkbox checkbox-primary checkbox-xs"
                  @change="syncVisibility"
                />
                <span class="label-text text-xs">{{ ui.optVectors }}</span>
              </label>
            </div>

            <!-- Action Buttons -->
            <div class="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                class="btn btn-primary btn-sm lg:btn-xs gap-1"
                @click="startOrRestart"
              >
                <Icon name="lucide:rotate-ccw" class="h-3.5 w-3.5" />
                <span>{{ ui.startRestart }}</span>
              </button>
              <button
                type="button"
                class="btn btn-sm lg:btn-xs gap-1"
                :class="isRunning ? 'btn-warning' : 'btn-success'"
                @click="togglePause"
              >
                <Icon
                  :name="isRunning ? 'lucide:pause' : 'lucide:play'"
                  class="h-3.5 w-3.5"
                />
                <span>{{ isRunning ? ui.pause : ui.resume }}</span>
              </button>
            </div>
            <button
              type="button"
              class="btn btn-ghost btn-sm lg:btn-xs w-full border border-base-300 gap-1"
              @click="resetCameraView"
            >
              <Icon name="lucide:camera" class="h-3.5 w-3.5" />
              <span>{{ ui.resetCamera }}</span>
            </button>
          </div>
        </div>

        <!-- PANEL 2: Analysis Charts -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'chart' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div
            class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2"
          >
            <Icon name="lucide:line-chart" class="h-4 w-4 text-secondary" />
            <span>{{ ui.chartPanel }}</span>
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <select
              v-model="selectedChartType"
              class="select select-bordered select-sm lg:select-xs w-full"
              @change="onChartTypeChange"
            >
              <option value="radial">{{ ui.chartOptRadial }}</option>
              <option value="radii">{{ ui.chartOptRadii }}</option>
              <option value="speed">{{ ui.chartOptSpeed }}</option>
            </select>

            <div class="relative h-60 sm:h-64 lg:h-52 w-full">
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-secondary btn-sm lg:btn-xs w-full gap-1.5"
              @click="exportChartCSV"
            >
              <Icon name="lucide:download" class="h-3.5 w-3.5" />
              <span>{{ ui.exportChartCSV }}</span>
            </button>
          </div>
        </div>

        <!-- PANEL 3: Live Data Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 shadow-sm rounded-box border border-base-300"
          :class="activeMobileTab === 'data' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div
            class="collapse-title hidden lg:flex text-sm font-bold items-center gap-2"
          >
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            <span>{{ ui.dataPanel }}</span>
          </div>
          <div class="collapse-content space-y-2.5 pt-3 lg:pt-1">
            <div class="grid grid-cols-2 gap-1.5 text-xs font-mono">
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] opacity-65 font-sans">{{ ui.dataTime }}</div>
                <div class="font-bold">{{ liveData.t }} s</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] opacity-65 font-sans">{{ ui.dataPeriod }}</div>
                <div class="font-bold">{{ liveData.period }} s</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] opacity-65 font-sans">{{ ui.dataR1 }}</div>
                <div class="font-bold text-amber-500">{{ liveData.r1 }}</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] opacity-65 font-sans">{{ ui.dataR2 }}</div>
                <div class="font-bold text-sky-500">{{ liveData.r2 }}</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] opacity-65 font-sans">{{ ui.dataV1 }}</div>
                <div class="font-bold">{{ liveData.v1 }}</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] opacity-65 font-sans">{{ ui.dataV2 }}</div>
                <div class="font-bold">{{ liveData.v2 }}</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] opacity-65 font-sans">{{ ui.dataVr1 }}</div>
                <div class="font-bold" :class="dopplerTextClass">{{ liveData.vr1Signed }}</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] opacity-65 font-sans">{{ ui.dataVr2 }}</div>
                <div class="font-bold">{{ liveData.vr2Signed }}</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2 col-span-2 flex justify-between items-center">
                <span class="text-[10px] opacity-65 font-sans">{{ ui.dataLever }}</span>
                <span class="font-bold text-emerald-500">{{ liveData.momentBalance }}</span>
              </div>
              <div class="bg-base-200 rounded-lg p-2 col-span-2 flex justify-between items-center">
                <span class="text-[10px] opacity-65 font-sans">{{ ui.dataOmega }}</span>
                <span class="font-bold text-secondary">{{ liveData.omegaMean }} rad/s</span>
              </div>
            </div>

            <button
              type="button"
              class="btn btn-outline btn-accent btn-sm lg:btn-xs w-full gap-1.5"
              @click="exportLogsToCSV"
            >
              <Icon name="lucide:file-spreadsheet" class="h-3.5 w-3.5" />
              <span>{{ ui.exportSimCSV }}</span>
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
  nextTick,
  onMounted,
  onBeforeUnmount,
} from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import * as CANNON from "cannon-es";
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  Title,
  Tooltip,
  Legend,
  Filler,
  type ChartConfiguration,
} from "chart.js";
import {
  usePolyforkModel,
  type NormalizedPolyforkModel,
} from "~/composables/usePolyforkModel";

Chart.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  Title,
  Tooltip,
  Legend,
  Filler
);

type MobilePanelTab = "control" | "chart" | "data";
type PresetKey = "equal" | "earthMoon" | "plutoCharon" | "exoplanet";
type ChartType = "radial" | "radii" | "speed";

interface BinaryLogEntry {
  t: number;
  r1: number;
  r2: number;
  sep: number;
  v1: number;
  v2: number;
  vr1: number;
  vr2: number;
  force: number;
  totalEnergy: number;
}

interface AmbientProp {
  object: THREE.Object3D;
  angle: number;
  radius: number;
  height: number;
  orbitSpeed: number;
  spinAxis: THREE.Vector3;
  spinSpeed: number;
}

// --- Constants ---
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const G_CONST = 6.0;
const FIXED_DT = 1 / 60;
const MAX_TRAIL_POINTS = 700;
const MAX_LOG_ENTRIES = 1000;
const CHART_REDRAW_INTERVAL = 4;

// --- i18n ---
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "雙星系統與共同質心軌道",
        loadingAssets: "正在載入 3D 雙星天文模型...",
        hudTitle: "雙星與共同質心實驗室",
        hudStatus: "狀態",
        hudPreset: "預設場景",
        hudRatio: "質量比 m₁ : m₂",
        hudVr1: "主星徑向速度 vᵣ₁",
        hudPeriod: "共轉週期 T",
        statusRunning: "運行中",
        statusPaused: "已暫停",
        statusReady: "準備就緒",
        toggleBarycenter: "共同質心",
        toggleBarycenterTitle: "切換 3D 共同質心十字標記",
        toggleLink: "雙星連線",
        toggleLinkTitle: "切換兩星通過質心的槓桿連線",
        toggleVectors: "速度與引力",
        toggleVectorsTitle: "切換速度與萬有引力向量箭頭",
        sideView: "側視觀測",
        sideViewTitle: "切換至望遠鏡側視角以觀察搖晃與都卜勒徑向速度",
        helpTitle: "物理原理與 3D 模型授權",
        helpModalTitle: "雙星系統、共同質心與都卜勒徑向速度",
        assetFallbackNotice: "部分 3D 模型載入失敗，已自動切換簡化幾何體",
        barycenterInsideBadge: "共同質心位於主星 m₁ 表面內部（如地月系統）",
        barycenterOutsideBadge: "共同質心位於兩星之間且在表面之外（雙星對繞）",
        legendCM: "共同質心",
        legendVel: "速度 v",
        creditsTitle: "3D 模型授權 (CC BY 4.0)",
        creditsDesc: "本模擬使用的低多邊形 .glb 資產來自",
        close: "關閉",
        dragResizeTitle: "拖曳調整側邊欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        presetsLabel: "經典雙體與天文預設",
        presetEqual: "等質量雙星 (1:1)",
        presetEarthMoon: "地月系統 (質心在內)",
        presetPlutoCharon: "冥王星–卡戎 (質心在外)",
        presetExoplanet: "系外行星搖晃",
        presetCustom: "自訂質量比",
        mass1Label: "天體 1 質量 m₁",
        mass2Label: "天體 2 質量 m₂",
        ratioHint: "當前質量比",
        separationLabel: "平均間距 d = a₁ + a₂",
        eccentricityLabel: "軌道離心率 e",
        simSpeedLabel: "模擬時間倍率",
        optBarycenter: "共同質心標記",
        optLink: "兩星連線",
        optOrbits: "獨立橢圓軌道",
        optVectors: "速度／引力向量",
        startRestart: "開始 / 重置",
        pause: "暫停",
        resume: "繼續",
        resetCamera: "重設俯視角",
        chartPanel: "分析圖表",
        chartOptRadial: "都卜勒徑向速度曲線 vᵣ(t)",
        chartOptRadii: "質心距離 r₁(t) 與 r₂(t)",
        chartOptSpeed: "軌道速率 v₁(t) 與 v₂(t)",
        exportChartCSV: "匯出圖表 CSV",
        dataPanel: "即時數據",
        dataTime: "模擬時間 t",
        dataPeriod: "週期 T",
        dataR1: "質心距 r₁",
        dataR2: "質心距 r₂",
        dataV1: "速率 v₁",
        dataV2: "速率 v₂",
        dataVr1: "視線徑向速度 vᵣ₁",
        dataVr2: "視線徑向速度 vᵣ₂",
        dataLever: "質心平衡 m₁r₁ / m₂r₂",
        dataOmega: "平均角速度 ω = √(G(m₁+m₂)/d³)",
        exportSimCSV: "匯出完整模擬數據 CSV",
        chartTimeAxis: "模擬時間 t (s)",
        chartVr1Dataset: "主星徑向速度 vᵣ₁ (+紅移 / -藍移)",
        chartVr2Dataset: "伴星徑向速度 vᵣ₂",
        chartVrAxis: "視線徑向速度 vᵣ",
        chartR1Dataset: "主星距離 r₁",
        chartR2Dataset: "伴星距離 r₂",
        chartRadiiAxis: "至共同質心距離 r",
        chartV1Dataset: "主星速率 v₁",
        chartV2Dataset: "伴星速率 v₂",
        chartSpeedAxis: "軌道速率 v",
      }
    : {
        pageTitle: "Binary Stars & Barycenter Orbits",
        loadingAssets: "Loading 3D binary star assets...",
        hudTitle: "Binary Stars & Barycenter Lab",
        hudStatus: "Status",
        hudPreset: "Preset",
        hudRatio: "Mass Ratio m₁ : m₂",
        hudVr1: "Primary Radial Vel vᵣ₁",
        hudPeriod: "Orbital Period T",
        statusRunning: "Running",
        statusPaused: "Paused",
        statusReady: "Ready",
        toggleBarycenter: "Barycenter",
        toggleBarycenterTitle: "Toggle 3D barycenter crosshair marker",
        toggleLink: "Link Line",
        toggleLinkTitle: "Toggle connecting line through barycenter",
        toggleVectors: "Vectors",
        toggleVectorsTitle: "Toggle velocity & gravitational force vectors",
        sideView: "Edge View",
        sideViewTitle: "Switch to edge-on telescope view to observe stellar wobble",
        helpTitle: "Physics Equations & 3D Credits",
        helpModalTitle: "Binary Stars, Barycenter & Doppler Radial Velocity",
        assetFallbackNotice: "Some 3D models failed to load; using fallback geometry",
        barycenterInsideBadge: "Barycenter lies INSIDE Primary m₁ (e.g. Earth–Moon)",
        barycenterOutsideBadge: "Barycenter lies OUTSIDE both surfaces (mutual orbit)",
        legendCM: "Barycenter",
        legendVel: "Velocity v",
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsDesc: "Low-poly .glb assets in this scene are sourced from",
        close: "Close",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        presetsLabel: "Astrophysical Presets",
        presetEqual: "Equal Binary (1:1)",
        presetEarthMoon: "Earth–Moon (Inside)",
        presetPlutoCharon: "Pluto–Charon (Outside)",
        presetExoplanet: "Exoplanet Wobble",
        presetCustom: "Custom Ratio",
        mass1Label: "Primary Mass m₁",
        mass2Label: "Secondary Mass m₂",
        ratioHint: "Mass Ratio",
        separationLabel: "Mean Separation d = a₁ + a₂",
        eccentricityLabel: "Eccentricity e",
        simSpeedLabel: "Simulation Speed",
        optBarycenter: "Barycenter Marker",
        optLink: "Connecting Line",
        optOrbits: "Separate Orbits",
        optVectors: "Velocity & Gravity",
        startRestart: "Start / Restart",
        pause: "Pause",
        resume: "Resume",
        resetCamera: "Reset Top View",
        chartPanel: "Analysis Charts",
        chartOptRadial: "Doppler Radial Velocity vᵣ(t)",
        chartOptRadii: "Barycenter Radii r₁(t) & r₂(t)",
        chartOptSpeed: "Orbital Speeds v₁(t) & v₂(t)",
        exportChartCSV: "Export Chart CSV",
        dataPanel: "Live Data",
        dataTime: "Time t",
        dataPeriod: "Period T",
        dataR1: "Radius r₁",
        dataR2: "Radius r₂",
        dataV1: "Speed v₁",
        dataV2: "Speed v₂",
        dataVr1: "Radial Vel vᵣ₁",
        dataVr2: "Radial Vel vᵣ₂",
        dataLever: "Lever Balance m₁r₁ / m₂r₂",
        dataOmega: "Mean ω = √(G(m₁+m₂)/d³)",
        exportSimCSV: "Export Simulation Data (CSV)",
        chartTimeAxis: "Time t (s)",
        chartVr1Dataset: "Primary vᵣ₁ (+Redshift / -Blueshift)",
        chartVr2Dataset: "Secondary vᵣ₂",
        chartVrAxis: "Line-of-Sight Radial Velocity vᵣ",
        chartR1Dataset: "Primary Radius r₁",
        chartR2Dataset: "Secondary Radius r₂",
        chartRadiiAxis: "Distance from Barycenter r",
        chartV1Dataset: "Primary Speed v₁",
        chartV2Dataset: "Secondary Speed v₂",
        chartSpeedAxis: "Orbital Speed v",
      }
);

useHead(() => ({
  title: `${ui.value.pageTitle} | PhySim`,
}));

// --- UI State ---
const isClient = ref(false);
const isLoadingAssets = ref(true);
const assetLoadError = ref(false);
const showHelpModal = ref(false);

const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

const sidebarWidth = ref(350);
const isResizing = ref(false);
const activeMobileTab = ref<MobilePanelTab>("control");

// --- Parameters ---
const selectedPreset = ref<PresetKey | "custom">("plutoCharon");
const mass1 = ref(20.0);
const mass2 = ref(2.5);
const separationD = ref(11.0);
const eccentricity = ref(0.15);
const simSpeed = ref(1.0);

const showBarycenter = ref(true);
const showConnectingLine = ref(true);
const showOrbits = ref(true);
const showVectors = ref(true);

const isRunning = ref(true);
const hasStarted = ref(true);
const selectedChartType = ref<ChartType>("radial");
const currentVr1Numeric = ref(0);

const presetList = computed(() => [
  { key: "equal" as PresetKey, label: ui.value.presetEqual },
  { key: "earthMoon" as PresetKey, label: ui.value.presetEarthMoon },
  { key: "plutoCharon" as PresetKey, label: ui.value.presetPlutoCharon },
  { key: "exoplanet" as PresetKey, label: ui.value.presetExoplanet },
]);

const currentPresetLabel = computed(() => {
  switch (selectedPreset.value) {
    case "equal":
      return ui.value.presetEqual;
    case "earthMoon":
      return ui.value.presetEarthMoon;
    case "plutoCharon":
      return ui.value.presetPlutoCharon;
    case "exoplanet":
      return ui.value.presetExoplanet;
    default:
      return ui.value.presetCustom;
  }
});

const simulationStatus = computed(() => {
  if (isRunning.value) return ui.value.statusRunning;
  if (hasStarted.value) return ui.value.statusPaused;
  return ui.value.statusReady;
});

const statusColorClass = computed(() => {
  if (isRunning.value) return "text-emerald-400";
  if (hasStarted.value) return "text-amber-300";
  return "text-sky-300";
});

const dopplerColorClass = computed(() => {
  if (currentVr1Numeric.value > 0.04) return "text-rose-400 font-bold";
  if (currentVr1Numeric.value < -0.04) return "text-cyan-300 font-bold";
  return "text-slate-200";
});

const dopplerTextClass = computed(() => {
  if (currentVr1Numeric.value > 0.04) return "text-rose-500";
  if (currentVr1Numeric.value < -0.04) return "text-sky-500";
  return "";
});

// Monotonic radius scaling so Earth-Moon puts barycenter inside R1 while Pluto-Charon puts it outside
function visualRadiusFromMass(m: number): number {
  return Math.min(1.85, Math.max(0.36, 0.36 + 0.31 * Math.cbrt(m)));
}

const barycenterInsidePrimary = computed(() => {
  const mTotal = mass1.value + mass2.value;
  const a1 = separationD.value * (mass2.value / mTotal);
  const r1Mean = a1;
  return r1Mean < visualRadiusFromMass(mass1.value);
});

const liveData = reactive({
  t: "0.00",
  period: "0.00",
  massRatio: "8.0",
  r1: "0.00",
  r2: "0.00",
  v1: "0.00",
  v2: "0.00",
  vr1Signed: "+0.00",
  vr2Signed: "-0.00",
  momentBalance: "0.0 / 0.0",
  omegaMean: "0.000",
});

// --- Polyfork & Resource Tracking ---
const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();
const loadedModels: NormalizedPolyforkModel[] = [];
const disposedGeometries: THREE.BufferGeometry[] = [];
const disposedMaterials: THREE.Material[] = [];

function trackGeo<T extends THREE.BufferGeometry>(g: T): T {
  disposedGeometries.push(g);
  return g;
}
function trackMat<T extends THREE.Material>(m: T): T {
  disposedMaterials.push(m);
  return m;
}

// --- Non-reactive Three.js Objects ---
let scene: THREE.Scene | null = null;
let camera: THREE.PerspectiveCamera | null = null;
let renderer: THREE.WebGLRenderer | null = null;
let controls: OrbitControls | null = null;
let resizeObserver: ResizeObserver | null = null;
let animationFrameId: number | null = null;

let star1Mesh: THREE.Mesh | null = null;
let star1Corona: THREE.Mesh | null = null;
let star1Light: THREE.PointLight | null = null;
let star2Mesh: THREE.Mesh | null = null;
let star2Corona: THREE.Mesh | null = null;
let star2Light: THREE.PointLight | null = null;

let vel1Arrow: THREE.ArrowHelper | null = null;
let vel2Arrow: THREE.ArrowHelper | null = null;
let force1Arrow: THREE.ArrowHelper | null = null;
let force2Arrow: THREE.ArrowHelper | null = null;

let trail1Line: THREE.Line | null = null;
let trail2Line: THREE.Line | null = null;
let trail1Pos: Float32Array | null = null;
let trail2Pos: Float32Array | null = null;
let trail1Len = 0;
let trail2Len = 0;

let orbit1Guide: THREE.Line | null = null;
let orbit2Guide: THREE.Line | null = null;
let connectingLine: THREE.Line | null = null;
let sightLine: THREE.Line | null = null;
let barycenterGroup: THREE.Group | null = null;
let telescopeGroup: THREE.Group | null = null;

let starField: THREE.Points | null = null;
let gridHelperRef: THREE.GridHelper | null = null;
const ambientProps: AmbientProp[] = [];

// --- Non-reactive Physics State ---
let world: CANNON.World | null = null;
let body1: CANNON.Body | null = null;
let body2: CANNON.Body | null = null;

let simTime = 0;
let lastForceMag = 0;
let frameCounter = 0;
let lastChartFrame = 0;

const tmpDiff = new CANNON.Vec3();
const tmpForce = new CANNON.Vec3();
const tmpDir = new THREE.Vector3();

const logs: BinaryLogEntry[] = [];
let chartInstance: Chart | null = null;

// --- Physics Helpers ---
function getTheoreticalOmega(): number {
  const mTotal = mass1.value + mass2.value;
  const d = separationD.value;
  return Math.sqrt((G_CONST * mTotal) / (d * d * d));
}

function getTheoreticalPeriod(): number {
  return (2 * Math.PI) / getTheoreticalOmega();
}

// --- Lifecycle ---
onMounted(async () => {
  if (!import.meta.client) return;
  isClient.value = true;

  initThree();
  initOrbitControls();
  initPhysics();
  initChart();
  handleWindowResize();

  if (canvasContainer.value) {
    resizeObserver = new ResizeObserver(() => handleWindowResize());
    resizeObserver.observe(canvasContainer.value);
  }
  window.addEventListener("resize", handleWindowResize);
  window.addEventListener("mouseup", stopResize);
  window.addEventListener("mousemove", onResize);

  await loadPolyforkAssets();

  rebuildOrbitGuides();
  syncBodyScalesAndAppearance();
  syncVisualsFromPhysics();
  captureAndLogState(true);
  updateChart();
  resetCameraView();

  animationFrameId = requestAnimationFrame(animate);
});

onBeforeUnmount(() => {
  if (!import.meta.client) return;

  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }

  resizeObserver?.disconnect();
  resizeObserver = null;

  window.removeEventListener("resize", handleWindowResize);
  window.removeEventListener("mouseup", stopResize);
  window.removeEventListener("mousemove", onResize);

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  for (const model of loadedModels) {
    model.dispose();
  }
  loadedModels.length = 0;

  for (const g of disposedGeometries) g.dispose();
  disposedGeometries.length = 0;
  for (const m of disposedMaterials) m.dispose();
  disposedMaterials.length = 0;

  for (const line of [trail1Line, trail2Line, orbit1Guide, orbit2Guide, connectingLine, sightLine]) {
    if (line) {
      line.geometry.dispose();
      (line.material as THREE.Material).dispose();
    }
  }

  if (starField) {
    starField.geometry.dispose();
    (starField.material as THREE.Material).dispose();
    starField = null;
  }

  vel1Arrow?.dispose();
  vel2Arrow?.dispose();
  force1Arrow?.dispose();
  force2Arrow?.dispose();

  if (gridHelperRef) {
    gridHelperRef.geometry.dispose();
    const gm = Array.isArray(gridHelperRef.material)
      ? gridHelperRef.material
      : [gridHelperRef.material];
    for (const m of gm) m.dispose();
    gridHelperRef = null;
  }

  controls?.dispose();
  controls = null;

  renderer?.dispose();
  renderer = null;
  scene = null;
  camera = null;
  world = null;
});

// --- Three.js Setup ---
function initThree() {
  if (!canvasRef.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050816);
  scene.fog = new THREE.FogExp2(0x050816, 0.004);

  camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 1000);
  camera.position.set(0, 22, 24);
  camera.lookAt(0, 0, 0);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Lighting
  const hemiLight = new THREE.HemisphereLight(0xa5c8ff, 0x161b2e, 0.95);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff1dc, 1.4);
  dirLight.position.set(24, 38, 22);
  dirLight.castShadow = true;
  scene.add(dirLight);

  // Starfield
  const starCount = 1400;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xbae6fd),
    new THREE.Color(0xfef08a),
    new THREE.Color(0xfecdd3),
  ];
  for (let i = 0; i < starCount; i++) {
    const r = 100 + Math.random() * 200;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const c = palette[i % palette.length]!;
    const b = 0.5 + Math.random() * 0.5;
    starCol[i * 3] = c.r * b;
    starCol[i * 3 + 1] = c.g * b;
    starCol[i * 3 + 2] = c.b * b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
  starField = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({
      size: 1.05,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true,
    })
  );
  scene.add(starField);

  // Orbital Reference Plane Grid
  gridHelperRef = new THREE.GridHelper(56, 28, 0x26395e, 0x111a30);
  gridHelperRef.position.y = -0.05;
  scene.add(gridHelperRef);

  // Body 1 (Primary Star / Planet)
  const sphereGeo = trackGeo(new THREE.SphereGeometry(1, 32, 24));
  const coronaGeo = trackGeo(new THREE.SphereGeometry(1.38, 24, 18));

  star1Mesh = new THREE.Mesh(
    sphereGeo,
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.15,
        roughness: 0.35,
        transparent: true,
        opacity: 1,
      })
    )
  );
  scene.add(star1Mesh);

  star1Corona = new THREE.Mesh(
    coronaGeo,
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    )
  );
  scene.add(star1Corona);

  star1Light = new THREE.PointLight(0xfbbf24, 2.2, 60, 1.3);
  scene.add(star1Light);

  // Body 2 (Secondary Star / Moon / Exoplanet)
  star2Mesh = new THREE.Mesh(
    sphereGeo,
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.95,
        roughness: 0.38,
      })
    )
  );
  scene.add(star2Mesh);

  star2Corona = new THREE.Mesh(
    coronaGeo,
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
      })
    )
  );
  scene.add(star2Corona);

  star2Light = new THREE.PointLight(0x38bdf8, 1.4, 40, 1.3);
  scene.add(star2Light);

  // Vector Arrows
  vel1Arrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(),
    2,
    0x34d399,
    0.5,
    0.28
  );
  vel2Arrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(),
    2,
    0x34d399,
    0.5,
    0.28
  );
  force1Arrow = new THREE.ArrowHelper(
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(),
    2,
    0xf97316,
    0.5,
    0.28
  );
  force2Arrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(),
    2,
    0xf97316,
    0.5,
    0.28
  );
  for (const a of [vel1Arrow, vel2Arrow, force1Arrow, force2Arrow]) {
    a.visible = showVectors.value;
    scene.add(a);
  }

  // Trails
  trail1Pos = new Float32Array(MAX_TRAIL_POINTS * 3);
  const t1Geo = new THREE.BufferGeometry();
  t1Geo.setAttribute("position", new THREE.BufferAttribute(trail1Pos, 3));
  t1Geo.setDrawRange(0, 0);
  trail1Line = new THREE.Line(
    t1Geo,
    new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.85 })
  );
  trail1Line.frustumCulled = false;
  scene.add(trail1Line);

  trail2Pos = new Float32Array(MAX_TRAIL_POINTS * 3);
  const t2Geo = new THREE.BufferGeometry();
  t2Geo.setAttribute("position", new THREE.BufferAttribute(trail2Pos, 3));
  t2Geo.setDrawRange(0, 0);
  trail2Line = new THREE.Line(
    t2Geo,
    new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
  );
  trail2Line.frustumCulled = false;
  scene.add(trail2Line);

  // Connecting Line between m1 and m2 through Barycenter
  const linkGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(1, 0, 0),
  ]);
  connectingLine = new THREE.Line(
    linkGeo,
    new THREE.LineBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.55 })
  );
  connectingLine.visible = showConnectingLine.value;
  scene.add(connectingLine);

  // Line-of-sight dashed guide toward Telescope along +Z
  const sightGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, 26),
  ]);
  sightLine = new THREE.Line(
    sightGeo,
    new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.35 })
  );
  scene.add(sightLine);

  // Barycenter Marker at (0, 0, 0)
  barycenterGroup = new THREE.Group();
  const cmRingGeo = trackGeo(new THREE.RingGeometry(0.32, 0.52, 32));
  cmRingGeo.rotateX(-Math.PI / 2);
  const cmRing = new THREE.Mesh(
    cmRingGeo,
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      })
    )
  );
  barycenterGroup.add(cmRing);

  const crossPts = [
    new THREE.Vector3(-0.8, 0, 0),
    new THREE.Vector3(0.8, 0, 0),
    new THREE.Vector3(0, 0, -0.8),
    new THREE.Vector3(0, 0, 0.8),
    new THREE.Vector3(0, -0.9, 0),
    new THREE.Vector3(0, 0.9, 0),
  ];
  const crossGeo = trackGeo(new THREE.BufferGeometry().setFromPoints(crossPts));
  const crossSegments = new THREE.LineSegments(
    crossGeo,
    trackMat(new THREE.LineBasicMaterial({ color: 0xfde047 }))
  );
  barycenterGroup.add(crossSegments);
  barycenterGroup.visible = showBarycenter.value;
  scene.add(barycenterGroup);

  // Observer Space Telescope container along +Z
  telescopeGroup = new THREE.Group();
  telescopeGroup.position.set(0, 0, 26);
  scene.add(telescopeGroup);
}

function initOrbitControls() {
  if (!camera || !renderer) return;
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 5;
  controls.maxDistance = 120;
}

// --- Load Local Polyfork Low-Poly 3D Assets ---
async function loadPolyforkAssets() {
  if (!scene) return;
  isLoadingAssets.value = true;
  assetLoadError.value = false;

  const assetSpecs = [
    {
      url: "/models/polyfork/celestial-beacon.glb",
      opts: { targetHeight: 1.4, alignBottomToZero: true },
      fallback: () => createFallbackModel(0.6, 1.2, 0.6, 0xfef08a, true),
    },
    {
      url: "/models/polyfork/comm-satellite.glb",
      opts: { targetLength: 2.8, alignBottomToZero: false },
      fallback: () => createFallbackModel(2.4, 1.2, 1.0, 0x94a3b8, false),
    },
    {
      url: "/models/polyfork/nav-beacon.glb",
      opts: { targetHeight: 3.2, alignBottomToZero: true },
      fallback: () => createFallbackModel(0.8, 3.0, 0.8, 0x475569, true),
    },
    {
      url: "/models/polyfork/medium-asteroid.glb",
      opts: { targetLength: 1.2, alignBottomToZero: false },
      fallback: () => createFallbackModel(1.1, 1.1, 1.1, 0x64748b, false),
    },
    {
      url: "/models/polyfork/small-asteroid.glb",
      opts: { targetLength: 0.9, alignBottomToZero: false },
      fallback: () => createFallbackModel(0.8, 0.8, 0.8, 0x64748b, false),
    },
  ] as const;

  const results = await Promise.allSettled(
    assetSpecs.map((spec) => loadPolyforkModel(spec.url, spec.opts))
  );

  if (!scene) {
    for (const r of results) {
      if (r.status === "fulfilled") r.value.dispose();
    }
    return;
  }

  const resolved = results.map((r, idx) => {
    if (r.status === "fulfilled") {
      loadedModels.push(r.value);
      return r.value;
    }
    assetLoadError.value = true;
    console.warn(`[BinaryStars] Failed to load ${assetSpecs[idx]!.url}:`, r.reason);
    const fb = assetSpecs[idx]!.fallback();
    loadedModels.push(fb);
    return fb;
  });

  const [celestialBeacon, commSat, navBeacon, medAst, smallAst] = resolved;

  if (barycenterGroup && celestialBeacon) {
    celestialBeacon.object.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        child.material.emissive.setHex(0xfacc15);
        child.material.emissiveIntensity = 0.45;
      }
    });
    barycenterGroup.add(celestialBeacon.object);
  }

  if (telescopeGroup && commSat) {
    commSat.object.rotation.y = Math.PI;
    telescopeGroup.add(commSat.object);
  }

  // Perimeter Nav Beacons
  ambientProps.length = 0;
  if (navBeacon) {
    const corners: [number, number][] = [
      [24, 24],
      [-24, 24],
      [-24, -24],
      [24, -24],
    ];
    corners.forEach(([x, z], idx) => {
      const b = navBeacon.object.clone();
      b.position.set(x, -0.05, z);
      scene?.add(b);
      ambientProps.push({
        object: b,
        angle: idx * (Math.PI / 2),
        radius: Math.hypot(x, z),
        height: -0.05,
        orbitSpeed: 0,
        spinAxis: new THREE.Vector3(0, 1, 0),
        spinSpeed: 0.25,
      });
    });
  }

  // Distant Circumbinary Debris Belt
  for (let i = 0; i < 14; i++) {
    const src = i % 2 === 0 ? medAst! : smallAst!;
    const clone = src.object.clone();
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        const m = trackMat(child.material.clone());
        m.color.multiplyScalar(0.72);
        child.material = m;
        child.castShadow = false;
        child.receiveShadow = false;
      }
    });
    const angle = (i / 14) * Math.PI * 2;
    const radius = 29 + (i % 4) * 3.5;
    const height = Math.sin(i * 2.1) * 2.5;
    clone.scale.setScalar(0.55 + (i % 3) * 0.15);
    clone.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
    scene.add(clone);
    ambientProps.push({
      object: clone,
      angle,
      radius,
      height,
      orbitSpeed: 0.015,
      spinAxis: new THREE.Vector3(Math.sin(i), 1, Math.cos(i)).normalize(),
      spinSpeed: 0.22,
    });
  }

  isLoadingAssets.value = false;
}

// --- Orbit Guides ---
function rebuildOrbitGuides() {
  if (!scene) return;
  for (const old of [orbit1Guide, orbit2Guide]) {
    if (old) {
      scene.remove(old);
      old.geometry.dispose();
      (old.material as THREE.Material).dispose();
    }
  }
  orbit1Guide = null;
  orbit2Guide = null;

  const mTotal = mass1.value + mass2.value;
  const a1 = separationD.value * (mass2.value / mTotal);
  const a2 = separationD.value * (mass1.value / mTotal);
  const e = eccentricity.value;

  const buildEllipse = (a: number, sign: 1 | -1, color: number) => {
    const b = a * Math.sqrt(Math.max(0.0001, 1 - e * e));
    const c = a * e;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 128; i++) {
      const E = (i / 128) * Math.PI * 2;
      const x = sign * (a * Math.cos(E) - c);
      const z = sign * (-b * Math.sin(E));
      pts.push(new THREE.Vector3(x, 0.01, z));
    }
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.36 })
    );
    line.visible = showOrbits.value;
    scene!.add(line);
    return line;
  };

  orbit1Guide = buildEllipse(a1, 1, 0xfbbf24);
  orbit2Guide = buildEllipse(a2, -1, 0x38bdf8);
}

function syncBodyScalesAndAppearance() {
  const r1 = visualRadiusFromMass(mass1.value);
  const r2 = visualRadiusFromMass(mass2.value);

  if (star1Mesh && star1Corona) {
    star1Mesh.scale.setScalar(r1);
    star1Corona.scale.setScalar(r1);
    const mat1 = star1Mesh.material as THREE.MeshStandardMaterial;

    if (selectedPreset.value === "earthMoon") {
      mat1.color.setHex(0x3b82f6);
      mat1.emissive.setHex(0x1d4ed8);
      mat1.emissiveIntensity = 0.45;
      (star1Corona.material as THREE.MeshBasicMaterial).color.setHex(0x60a5fa);
    } else if (selectedPreset.value === "plutoCharon") {
      mat1.color.setHex(0xd6b588);
      mat1.emissive.setHex(0x785937);
      mat1.emissiveIntensity = 0.25;
      (star1Corona.material as THREE.MeshBasicMaterial).color.setHex(0xfde68a);
    } else {
      mat1.color.setHex(0xfbbf24);
      mat1.emissive.setHex(0xf59e0b);
      mat1.emissiveIntensity = 1.15;
      (star1Corona.material as THREE.MeshBasicMaterial).color.setHex(0xfde047);
    }

    // Make primary semi-transparent when barycenter sits inside so beacon remains visible
    mat1.opacity = barycenterInsidePrimary.value ? 0.56 : 1.0;
  }

  if (star2Mesh && star2Corona) {
    star2Mesh.scale.setScalar(r2);
    star2Corona.scale.setScalar(r2);
    const mat2 = star2Mesh.material as THREE.MeshStandardMaterial;
    if (selectedPreset.value === "earthMoon" || selectedPreset.value === "plutoCharon") {
      mat2.color.setHex(0xcbd5e1);
      mat2.emissive.setHex(0x475569);
      mat2.emissiveIntensity = 0.2;
    } else if (selectedPreset.value === "exoplanet") {
      mat2.color.setHex(0x38bdf8);
      mat2.emissive.setHex(0x0369a1);
      mat2.emissiveIntensity = 0.35;
    } else {
      mat2.color.setHex(0x38bdf8);
      mat2.emissive.setHex(0x0284c7);
      mat2.emissiveIntensity = 0.95;
    }
  }
}

// --- Cannon-es Physics ---
function initPhysics() {
  if (!world) {
    world = new CANNON.World();
    world.gravity.set(0, 0, 0);
    world.allowSleep = false;
    world.broadphase = new CANNON.NaiveBroadphase();
  } else {
    if (body1) world.removeBody(body1);
    if (body2) world.removeBody(body2);
  }

  const m1 = mass1.value;
  const m2 = mass2.value;
  const mTotal = m1 + m2;
  const d = separationD.value;
  const e = eccentricity.value;

  const a1 = d * (m2 / mTotal);
  const a2 = d * (m1 / mTotal);
  const r1p = a1 * (1 - e);
  const r2p = a2 * (1 - e);

  // Relative periapsis speed from vis-viva: v_rel = sqrt(G*(m1+m2)/d * (1+e)/(1-e))
  const vRelP = Math.sqrt(((G_CONST * mTotal) / d) * ((1 + e) / Math.max(0.05, 1 - e)));
  const v1p = vRelP * (m2 / mTotal);
  const v2p = vRelP * (m1 / mTotal);

  body1 = new CANNON.Body({
    mass: m1,
    position: new CANNON.Vec3(r1p, 0, 0),
    velocity: new CANNON.Vec3(0, 0, -v1p),
    shape: new CANNON.Sphere(visualRadiusFromMass(m1)),
    linearDamping: 0,
    angularDamping: 0,
    collisionResponse: false,
  });

  body2 = new CANNON.Body({
    mass: m2,
    position: new CANNON.Vec3(-r2p, 0, 0),
    velocity: new CANNON.Vec3(0, 0, v2p),
    shape: new CANNON.Sphere(visualRadiusFromMass(m2)),
    linearDamping: 0,
    angularDamping: 0,
    collisionResponse: false,
  });

  world.addBody(body1);
  world.addBody(body2);

  simTime = 0;
  frameCounter = 0;
  lastChartFrame = 0;
  trail1Len = 0;
  trail2Len = 0;
  if (trail1Line) trail1Line.geometry.setDrawRange(0, 0);
  if (trail2Line) trail2Line.geometry.setDrawRange(0, 0);

  applyMutualGravity(true);
}

function applyMutualGravity(recordForce: boolean) {
  if (!body1 || !body2) return;
  body2.position.vsub(body1.position, tmpDiff);
  const r2 = Math.max(0.04, tmpDiff.lengthSquared());
  const r = Math.sqrt(r2);
  const fCoeff = (G_CONST * body1.mass * body2.mass) / (r2 * r);

  tmpForce.set(tmpDiff.x * fCoeff, tmpDiff.y * fCoeff, tmpDiff.z * fCoeff);
  body1.force.copy(tmpForce);
  body2.force.set(-tmpForce.x, -tmpForce.y, -tmpForce.z);

  if (recordForce) {
    lastForceMag = (G_CONST * body1.mass * body2.mass) / r2;
  }
}

function stepSimulation() {
  if (!world || !body1 || !body2) return;

  const dt = FIXED_DT * simSpeed.value;
  const sep = Math.max(0.5, body1.position.distanceTo(body2.position));
  const vRel = Math.hypot(
    body1.velocity.x - body2.velocity.x,
    body1.velocity.z - body2.velocity.z
  );
  const substeps = Math.min(
    180,
    Math.max(40, Math.ceil(((vRel * dt) / sep) / 0.003))
  );
  const subDt = dt / substeps;

  for (let s = 0; s < substeps; s++) {
    applyMutualGravity(s === substeps - 1);
    world.step(subDt);
  }

  simTime += dt;
  frameCounter++;

  syncVisualsFromPhysics();
  appendTrails();
  captureAndLogState(frameCounter % 3 === 0);

  if (frameCounter - lastChartFrame >= CHART_REDRAW_INTERVAL) {
    updateChart();
    lastChartFrame = frameCounter;
  }
}

function syncVisualsFromPhysics() {
  if (!body1 || !body2) return;
  const r1Vis = visualRadiusFromMass(body1.mass);
  const r2Vis = visualRadiusFromMass(body2.mass);

  const p1 = body1.position;
  const p2 = body2.position;

  if (star1Mesh && star1Corona && star1Light) {
    star1Mesh.position.set(p1.x, p1.y, p1.z);
    star1Corona.position.set(p1.x, p1.y, p1.z);
    star1Light.position.set(p1.x, p1.y, p1.z);
  }
  if (star2Mesh && star2Corona && star2Light) {
    star2Mesh.position.set(p2.x, p2.y, p2.z);
    star2Corona.position.set(p2.x, p2.y, p2.z);
    star2Light.position.set(p2.x, p2.y, p2.z);
  }

  if (connectingLine) {
    const attr = connectingLine.geometry.getAttribute("position") as THREE.BufferAttribute;
    attr.setXYZ(0, p1.x, 0.02, p1.z);
    attr.setXYZ(1, p2.x, 0.02, p2.z);
    attr.needsUpdate = true;
  }

  // Velocity arrows
  if (vel1Arrow) {
    tmpDir.set(body1.velocity.x, body1.velocity.y, body1.velocity.z);
    const v1 = tmpDir.length();
    vel1Arrow.position.set(p1.x, p1.y, p1.z);
    vel1Arrow.visible = showVectors.value && v1 > 0.04;
    if (vel1Arrow.visible) {
      vel1Arrow.setDirection(tmpDir.normalize());
      vel1Arrow.setLength(Math.min(6.5, r1Vis + 0.6 + v1 * 0.55), 0.45, 0.25);
    }
  }
  if (vel2Arrow) {
    tmpDir.set(body2.velocity.x, body2.velocity.y, body2.velocity.z);
    const v2 = tmpDir.length();
    vel2Arrow.position.set(p2.x, p2.y, p2.z);
    vel2Arrow.visible = showVectors.value && v2 > 0.04;
    if (vel2Arrow.visible) {
      vel2Arrow.setDirection(tmpDir.normalize());
      vel2Arrow.setLength(Math.min(6.5, r2Vis + 0.6 + v2 * 0.55), 0.45, 0.25);
    }
  }

  // Mutual gravitational attraction arrows (equal length to emphasize Newton's 3rd Law!)
  const fArrowLen = Math.min(5.5, 1.1 + Math.sqrt(lastForceMag) * 0.35);
  if (force1Arrow) {
    tmpDir.set(p2.x - p1.x, p2.y - p1.y, p2.z - p1.z);
    force1Arrow.position.set(p1.x, p1.y, p1.z);
    force1Arrow.visible = showVectors.value && tmpDir.lengthSq() > 1e-4;
    if (force1Arrow.visible) {
      force1Arrow.setDirection(tmpDir.normalize());
      force1Arrow.setLength(Math.max(r1Vis + 0.5, fArrowLen), 0.45, 0.25);
    }
  }
  if (force2Arrow) {
    tmpDir.set(p1.x - p2.x, p1.y - p2.y, p1.z - p2.z);
    force2Arrow.position.set(p2.x, p2.y, p2.z);
    force2Arrow.visible = showVectors.value && tmpDir.lengthSq() > 1e-4;
    if (force2Arrow.visible) {
      force2Arrow.setDirection(tmpDir.normalize());
      force2Arrow.setLength(Math.max(r2Vis + 0.5, fArrowLen), 0.45, 0.25);
    }
  }
}

function appendTrails() {
  if (!body1 || !body2 || !trail1Line || !trail2Line || !trail1Pos || !trail2Pos) return;

  const pushPt = (
    pos: CANNON.Vec3,
    arr: Float32Array,
    len: number,
    line: THREE.Line
  ): number => {
    let nextLen = len;
    if (nextLen < MAX_TRAIL_POINTS) {
      const idx = nextLen * 3;
      arr[idx] = pos.x;
      arr[idx + 1] = pos.y;
      arr[idx + 2] = pos.z;
      nextLen++;
    } else {
      arr.copyWithin(0, 3);
      const last = (MAX_TRAIL_POINTS - 1) * 3;
      arr[last] = pos.x;
      arr[last + 1] = pos.y;
      arr[last + 2] = pos.z;
    }
    line.geometry.setDrawRange(0, nextLen);
    line.geometry.attributes.position!.needsUpdate = true;
    return nextLen;
  };

  trail1Len = pushPt(body1.position, trail1Pos, trail1Len, trail1Line);
  trail2Len = pushPt(body2.position, trail2Pos, trail2Len, trail2Line);
}

// --- Data Logging ---
function captureAndLogState(pushLog: boolean) {
  if (!body1 || !body2) return;

  const r1 = body1.position.length();
  const r2 = body2.position.length();
  const sep = body1.position.distanceTo(body2.position);
  const v1 = body1.velocity.length();
  const v2 = body2.velocity.length();

  // Telescope sits at +Z; receding (-Z velocity) = positive radial velocity (Redshift)
  const vr1 = -body1.velocity.z;
  const vr2 = -body2.velocity.z;
  currentVr1Numeric.value = vr1;

  const ke = 0.5 * body1.mass * v1 * v1 + 0.5 * body2.mass * v2 * v2;
  const pe = -(G_CONST * body1.mass * body2.mass) / Math.max(0.1, sep);
  const totalEnergy = ke + pe;

  const fmtSigned = (val: number) => (val >= 0 ? `+${val.toFixed(2)}` : val.toFixed(2));

  liveData.t = simTime.toFixed(2);
  liveData.period = getTheoreticalPeriod().toFixed(2);
  liveData.massRatio = (mass1.value / mass2.value).toFixed(1);
  liveData.r1 = r1.toFixed(2);
  liveData.r2 = r2.toFixed(2);
  liveData.v1 = v1.toFixed(2);
  liveData.v2 = v2.toFixed(2);
  liveData.vr1Signed = fmtSigned(vr1);
  liveData.vr2Signed = fmtSigned(vr2);
  liveData.momentBalance = `${(mass1.value * r1).toFixed(1)} / ${(mass2.value * r2).toFixed(1)}`;
  liveData.omegaMean = getTheoreticalOmega().toFixed(3);

  if (pushLog) {
    logs.push({
      t: simTime,
      r1,
      r2,
      sep,
      v1,
      v2,
      vr1,
      vr2,
      force: lastForceMag,
      totalEnergy,
    });
    if (logs.length > MAX_LOG_ENTRIES) {
      logs.shift();
    }
  }
}

function clearLogs() {
  logs.length = 0;
}

function downloadCSV(filename: string, rows: string[][]) {
  const csv = rows
    .map((r) =>
      r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
    )
    .join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function exportLogsToCSV() {
  const header = [
    "t_s",
    "r1",
    "r2",
    "separation_d",
    "v1",
    "v2",
    "vr1_radial",
    "vr2_radial",
    "gravity_force",
    "total_energy",
    "m1",
    "m2",
    "eccentricity",
  ];
  const rows = [
    header,
    ...logs.map((l) => [
      l.t.toFixed(4),
      l.r1.toFixed(4),
      l.r2.toFixed(4),
      l.sep.toFixed(4),
      l.v1.toFixed(4),
      l.v2.toFixed(4),
      l.vr1.toFixed(4),
      l.vr2.toFixed(4),
      l.force.toFixed(4),
      l.totalEnergy.toFixed(4),
      mass1.value.toFixed(1),
      mass2.value.toFixed(1),
      eccentricity.value.toFixed(2),
    ]),
  ];
  downloadCSV("binary-stars-barycenter-data.csv", rows);
}

function exportChartCSV() {
  if (selectedChartType.value === "radial") {
    downloadCSV("binary-stars-radial-velocity.csv", [
      ["t_s", "vr1_primary", "vr2_secondary"],
      ...logs.map((l) => [l.t.toFixed(4), l.vr1.toFixed(4), l.vr2.toFixed(4)]),
    ]);
  } else if (selectedChartType.value === "radii") {
    downloadCSV("binary-stars-barycenter-radii.csv", [
      ["t_s", "r1", "r2"],
      ...logs.map((l) => [l.t.toFixed(4), l.r1.toFixed(4), l.r2.toFixed(4)]),
    ]);
  } else {
    downloadCSV("binary-stars-orbital-speeds.csv", [
      ["t_s", "v1", "v2"],
      ...logs.map((l) => [l.t.toFixed(4), l.v1.toFixed(4), l.v2.toFixed(4)]),
    ]);
  }
}

// --- Chart.js Setup ---
function buildChartConfig(): ChartConfiguration {
  const t = ui.value;
  let yTitle = t.chartVrAxis;
  let ds1Label = t.chartVr1Dataset;
  let ds2Label = t.chartVr2Dataset;
  if (selectedChartType.value === "radii") {
    yTitle = t.chartRadiiAxis;
    ds1Label = t.chartR1Dataset;
    ds2Label = t.chartR2Dataset;
  } else if (selectedChartType.value === "speed") {
    yTitle = t.chartSpeedAxis;
    ds1Label = t.chartV1Dataset;
    ds2Label = t.chartV2Dataset;
  }

  return {
    type: "line",
    data: {
      datasets: [
        {
          label: ds1Label,
          data: [],
          borderColor: "#f59e0b",
          backgroundColor: "rgba(245, 158, 11, 0.14)",
          borderWidth: 2,
          pointRadius: 0,
          fill: false,
        },
        {
          label: ds2Label,
          data: [],
          borderColor: "#38bdf8",
          backgroundColor: "rgba(56, 189, 248, 0.12)",
          borderWidth: 1.8,
          pointRadius: 0,
          fill: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: { labels: { boxWidth: 12, font: { size: 10 } } },
      },
      scales: {
        x: {
          type: "linear",
          title: { display: true, text: t.chartTimeAxis, font: { size: 11 } },
        },
        y: {
          type: "linear",
          title: { display: true, text: yTitle, font: { size: 11 } },
        },
      },
    },
  };
}

function initChart() {
  if (!chartCanvasRef.value) return;
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
  chartInstance = new Chart(chartCanvasRef.value, buildChartConfig());
}

function updateChart() {
  if (!chartInstance) return;
  const maxPts = 220;
  const stride = Math.max(1, Math.floor(logs.length / maxPts));
  const d1: { x: number; y: number }[] = [];
  const d2: { x: number; y: number }[] = [];

  for (let i = 0; i < logs.length; i += stride) {
    const l = logs[i]!;
    if (selectedChartType.value === "radial") {
      d1.push({ x: l.t, y: l.vr1 });
      d2.push({ x: l.t, y: l.vr2 });
    } else if (selectedChartType.value === "radii") {
      d1.push({ x: l.t, y: l.r1 });
      d2.push({ x: l.t, y: l.r2 });
    } else {
      d1.push({ x: l.t, y: l.v1 });
      d2.push({ x: l.t, y: l.v2 });
    }
  }

  chartInstance.data.datasets[0]!.data = d1;
  chartInstance.data.datasets[1]!.data = d2;
  chartInstance.update("none");
}

function onChartTypeChange() {
  initChart();
  updateChart();
}

// --- Controls & Actions ---
function applyPreset(preset: PresetKey) {
  selectedPreset.value = preset;
  if (preset === "equal") {
    mass1.value = 12.0;
    mass2.value = 12.0;
    separationD.value = 12.0;
    eccentricity.value = 0.24;
  } else if (preset === "earthMoon") {
    mass1.value = 81.5;
    mass2.value = 1.0;
    separationD.value = 11.0;
    eccentricity.value = 0.06;
  } else if (preset === "plutoCharon") {
    mass1.value = 20.5;
    mass2.value = 2.5;
    separationD.value = 11.0;
    eccentricity.value = 0.0;
  } else if (preset === "exoplanet") {
    mass1.value = 40.0;
    mass2.value = 1.0;
    separationD.value = 12.0;
    eccentricity.value = 0.2;
  }
  resetSimulation(true);
  resetCameraView();
}

function onParamChange() {
  selectedPreset.value = "custom";
  resetSimulation(false);
}

function resetSimulation(keepRunning = true) {
  clearLogs();
  initPhysics();
  rebuildOrbitGuides();
  syncBodyScalesAndAppearance();
  syncVisualsFromPhysics();
  captureAndLogState(true);
  updateChart();
  isRunning.value = keepRunning;
  hasStarted.value = true;
}

function startOrRestart() {
  resetSimulation(true);
}

function togglePause() {
  isRunning.value = !isRunning.value;
  hasStarted.value = true;
  if (!isRunning.value) {
    updateChart();
  }
}

function toggleBarycenter() {
  showBarycenter.value = !showBarycenter.value;
  syncVisibility();
}

function toggleConnectingLine() {
  showConnectingLine.value = !showConnectingLine.value;
  syncVisibility();
}

function toggleVectors() {
  showVectors.value = !showVectors.value;
  syncVisibility();
}

function syncVisibility() {
  if (barycenterGroup) barycenterGroup.visible = showBarycenter.value;
  if (connectingLine) connectingLine.visible = showConnectingLine.value;
  if (orbit1Guide) orbit1Guide.visible = showOrbits.value;
  if (orbit2Guide) orbit2Guide.visible = showOrbits.value;
  for (const a of [vel1Arrow, vel2Arrow, force1Arrow, force2Arrow]) {
    if (a) a.visible = showVectors.value;
  }
}

function resetCameraView() {
  if (!camera || !controls) return;
  const span = Math.max(12, separationD.value * 1.9);
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const dist = Math.min(controls.maxDistance * 0.9, span * aspectScale);
  controls.target.set(0, 0, 0);
  camera.position.set(0, dist * 0.85, dist * 0.88);
  controls.update();
}

function setSideObserverView() {
  if (!camera || !controls) return;
  const span = Math.max(14, separationD.value * 2.0);
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.0, 1.2 / Math.max(0.45, aspect)) : 1;
  const dist = Math.min(controls.maxDistance * 0.9, span * aspectScale);
  controls.target.set(0, 0, 0);
  camera.position.set(0, dist * 0.14, dist * 1.05);
  controls.update();
}

// --- Sidebar Resize & Responsive Handlers ---
function clampSidebarWidth(w: number): number {
  const maxW = Math.min(
    MAX_SIDEBAR_WIDTH,
    window.innerWidth - MIN_CANVAS_WIDTH
  );
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(maxW, w));
}

function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isResizing.value = true;
}

function stopResize() {
  isResizing.value = false;
}

function onResize(e: MouseEvent) {
  if (!isResizing.value) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    stopResize();
    return;
  }
  sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
  handleWindowResize();
}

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
  if (chartInstance && activeMobileTab.value === "chart") {
    chartInstance.resize();
  }
}

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChart();
  }
});

watch(locale, () => {
  if (!chartInstance) return;
  const t = ui.value;
  const scales = chartInstance.options.scales;
  if (scales?.x && "title" in scales.x && scales.x.title) {
    scales.x.title.text = t.chartTimeAxis;
  }
  if (selectedChartType.value === "radial") {
    chartInstance.data.datasets[0]!.label = t.chartVr1Dataset;
    chartInstance.data.datasets[1]!.label = t.chartVr2Dataset;
    if (scales?.y && "title" in scales.y && scales.y.title) {
      scales.y.title.text = t.chartVrAxis;
    }
  } else if (selectedChartType.value === "radii") {
    chartInstance.data.datasets[0]!.label = t.chartR1Dataset;
    chartInstance.data.datasets[1]!.label = t.chartR2Dataset;
    if (scales?.y && "title" in scales.y && scales.y.title) {
      scales.y.title.text = t.chartRadiiAxis;
    }
  } else {
    chartInstance.data.datasets[0]!.label = t.chartV1Dataset;
    chartInstance.data.datasets[1]!.label = t.chartV2Dataset;
    if (scales?.y && "title" in scales.y && scales.y.title) {
      scales.y.title.text = t.chartSpeedAxis;
    }
  }
  chartInstance.update("none");
});

// --- Main Loop ---
function animate() {
  animationFrameId = requestAnimationFrame(animate);

  if (isRunning.value) {
    stepSimulation();
  }

  for (const prop of ambientProps) {
    if (prop.orbitSpeed > 0) {
      prop.angle += prop.orbitSpeed * FIXED_DT;
      prop.object.position.set(
        Math.cos(prop.angle) * prop.radius,
        prop.height,
        Math.sin(prop.angle) * prop.radius
      );
    }
    if (prop.spinSpeed > 0) {
      prop.object.rotateOnAxis(prop.spinAxis, prop.spinSpeed * FIXED_DT);
    }
  }

  controls?.update();
  if (renderer && scene && camera) {
    renderer.render(scene, camera);
  }
}
</script>

<style scoped>
.collapse-title {
  min-height: 2.5rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
}
</style>
