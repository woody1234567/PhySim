<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
  >
    <!-- LEFT (Desktop) / TOP (Mobile): 3D Orbital Canvas -->
    <div
      ref="canvasContainer"
      class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink bg-[#050814]"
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

      <!-- Top Overlay Bar (Anti-Overlap Flex Container) -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact Simulation HUD -->
        <div
          class="rounded-xl bg-slate-900/80 text-slate-100 backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs md:text-sm shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[244px]"
        >
          <div
            class="font-bold text-amber-300 tracking-wide mb-0.5 sm:mb-1 flex items-center gap-1.5 font-sans text-xs sm:text-sm"
          >
            <Icon name="lucide:orbit" class="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
            <span class="truncate">{{ ui.hudTitle }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudStatus }}</span>
            <span :class="statusColorClass" class="font-semibold">{{
              simulationStatus
            }}</span>
          </div>
          <div class="hidden sm:flex justify-between gap-4">
            <span class="text-slate-300">{{ ui.hudBody }}</span>
            <span class="text-sky-200 font-sans font-medium text-xs">{{
              currentPresetLabel
            }}</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudRadius }}</span>
            <span class="text-cyan-300 font-semibold">{{ liveData.rAU }} AU</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudSpeed }}</span>
            <span class="text-emerald-300 font-semibold">{{ liveData.vKms }} km/s</span>
          </div>
          <div
            class="hidden sm:block pt-1 mt-1 border-t border-white/15 text-[11px] space-y-0.5"
          >
            <div class="flex justify-between gap-4 text-amber-200">
              <span>dA / dt</span>
              <span>{{ liveData.arealVel }} AU²/yr</span>
            </div>
            <div class="flex justify-between gap-4 text-violet-300">
              <span>T² / a³</span>
              <span>{{ liveData.keplerRatio }} yr²/AU³</span>
            </div>
            <div class="flex justify-between gap-4 text-slate-300">
              <span>{{ ui.hudTime }}</span>
              <span>{{ liveData.tYr }} yr</span>
            </div>
          </div>
        </div>

        <!-- Top-Right Quick Action Pills -->
        <div
          class="pointer-events-auto flex flex-wrap justify-end items-center gap-1 sm:gap-2 max-w-[40%] sm:max-w-none"
        >
          <button
            type="button"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showSectors
                ? 'btn-info border-info'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleSectorsTitle"
            @click="toggleSectors"
          >
            <Icon name="lucide:pie-chart" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.toggleSectors }}</span>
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
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur transition-all border"
            :class="
              showGuides
                ? 'btn-accent border-accent'
                : 'bg-slate-900/78 text-slate-100 border-white/15 hover:bg-slate-800'
            "
            :title="ui.toggleGuidesTitle"
            @click="toggleGuides"
          >
            <Icon name="lucide:crosshair" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.toggleGuides }}</span>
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

        <!-- Equal-Area Sector Comparison Pill -->
        <div
          v-if="showSectors && sectorStats.count > 0"
          class="sm:mx-auto rounded-full bg-slate-900/80 text-slate-100 border border-cyan-400/30 backdrop-blur-sm px-3 py-1 text-[10px] sm:text-xs font-mono shadow-lg flex items-center gap-2 max-w-full truncate"
        >
          <Icon name="lucide:sparkles" class="h-3.5 w-3.5 text-cyan-300 shrink-0" />
          <span>
            {{ ui.sectorPillLabel }}: {{ sectorStats.lastArea.toFixed(4) }} AU²
            <span class="hidden sm:inline text-slate-300">
              ({{ ui.sectorAvg }} {{ sectorStats.avgArea.toFixed(4) }} ·
              {{ ui.sectorTheory }} {{ sectorStats.theoryArea.toFixed(4) }} AU²)
            </span>
          </span>
        </div>

        <!-- Vector & Marker Legend -->
        <div
          class="self-start sm:self-end sm:ml-auto rounded-xl bg-slate-900/75 text-slate-100 backdrop-blur-sm px-2.5 py-1.5 sm:px-3 sm:py-2 text-[10px] sm:text-xs border border-white/10 shadow flex flex-wrap items-center gap-2.5 sm:gap-3"
        >
          <span class="flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-amber-400"></span>
            {{ ui.legendSun }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-emerald-400"></span>
            {{ ui.legendVel }}
          </span>
          <span class="flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-orange-400"></span>
            {{ ui.legendForce }}
          </span>
          <span class="hidden sm:flex items-center gap-1">
            <span class="inline-block h-2 w-2 rounded-full bg-cyan-400"></span>
            {{ ui.legendSector }}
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
                  1. 克卜勒第一定律（橢圓軌道定律）
                </h4>
                <p>
                  行星繞恆星運行的軌道為橢圓，恆星位於橢圓的其中一個焦點
                  <MathLatex formula="F_1" /> 上。半長軸為
                  <MathLatex formula="a" />、離心率為
                  <MathLatex formula="e = c / a" /> 時，半短軸為
                  <MathLatex formula="b = a\sqrt{1-e^2}" />：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="r(\theta) = \frac{a(1 - e^2)}{1 + e\cos\theta}, \qquad r_p = a(1 - e), \qquad r_a = a(1 + e)"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  當 <MathLatex formula="e = 0" /> 時退化為正圓；地球為
                  <MathLatex formula="e \approx 0.017" />；水星為
                  <MathLatex formula="e \approx 0.206" />；彗星則可達
                  <MathLatex formula="e \ge 0.7" />。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-base text-secondary mb-1">
                  2. 克卜勒第二定律（等面積速率定律）
                </h4>
                <p>
                  萬有引力永遠指向焦點 <MathLatex formula="F_1" />（有心力），對恆星產生的力矩為零，因此角動量
                  <MathLatex formula="L = m |\vec{r} \times \vec{v}|" /> 守恆，行星與恆星連線在相等時間
                  <MathLatex formula="\Delta t" /> 內掃過的面積完全相等：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\frac{dA}{dt} = \frac{L}{2m} = \frac{1}{2}\sqrt{G M_\star a (1 - e^2)} = \text{const}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  因此在近日點 <MathLatex formula="r_p" /> 速率最快（掃出「短胖」扇形），在遠日點
                  <MathLatex formula="r_a" /> 速率最慢（掃出「長瘦」扇形），兩者面積嚴格相等，滿足
                  <MathLatex formula="r_p v_p = r_a v_a" />。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-base text-secondary mb-1">
                  3. 克卜勒第三定律（週期定律）與活力公式
                </h4>
                <p>
                  軌道週期 <MathLatex formula="T" /> 的平方與半長軸
                  <MathLatex formula="a" /> 的立方成正比，比例常數僅取決於中心恆星質量
                  <MathLatex formula="M_\star" />：
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\frac{T^2}{a^3} = \frac{4\pi^2}{G M_\star}, \qquad v(r) = \sqrt{G M_\star \left(\frac{2}{r} - \frac{1}{a}\right)}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  取天文單位（AU）、年（yr）與太陽質量（<MathLatex formula="M_\odot" />）時，有
                  <MathLatex formula="G M_\odot = 4\pi^2\,\text{AU}^3/\text{yr}^2" />，故太陽系所有行星皆滿足
                  <MathLatex formula="T^2 / a^3 = 1\,\text{yr}^2/\text{AU}^3" />，在雙對數圖
                  <MathLatex formula="\log T\text{–}\log a" /> 上精準落於斜率為
                  <MathLatex formula="3/2" /> 的同一直線。
                </p>
              </section>
            </template>

            <template v-else>
              <section>
                <h4 class="font-bold text-base text-secondary mb-1">
                  1. Kepler's First Law (Law of Ellipses)
                </h4>
                <p>
                  Each planet moves in an elliptical orbit with the star located at
                  one focus <MathLatex formula="F_1" />. Given semi-major axis
                  <MathLatex formula="a" /> and eccentricity
                  <MathLatex formula="e = c / a" />, the semi-minor axis is
                  <MathLatex formula="b = a\sqrt{1-e^2}" />:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="r(\theta) = \frac{a(1 - e^2)}{1 + e\cos\theta}, \qquad r_p = a(1 - e), \qquad r_a = a(1 + e)"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  <MathLatex formula="e = 0" /> gives a circle; Earth has
                  <MathLatex formula="e \approx 0.017" />, Mercury
                  <MathLatex formula="e \approx 0.206" />, and comets often reach
                  <MathLatex formula="e \ge 0.7" />.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-base text-secondary mb-1">
                  2. Kepler's Second Law (Equal Areas in Equal Times)
                </h4>
                <p>
                  Because gravity is a central force pointing toward
                  <MathLatex formula="F_1" />, torque is zero and angular momentum
                  <MathLatex formula="L = m |\vec{r} \times \vec{v}|" /> is conserved.
                  The radius vector sweeps out equal areas in equal intervals
                  <MathLatex formula="\Delta t" />:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\frac{dA}{dt} = \frac{L}{2m} = \frac{1}{2}\sqrt{G M_\star a (1 - e^2)} = \text{const}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  At perihelion <MathLatex formula="r_p" /> the body moves fastest
                  (sweeping a short, wide wedge); at aphelion
                  <MathLatex formula="r_a" /> it moves slowest (sweeping a long,
                  narrow wedge) with the exact same area (<MathLatex formula="r_p v_p = r_a v_a" />).
                </p>
              </section>

              <section>
                <h4 class="font-bold text-base text-secondary mb-1">
                  3. Kepler's Third Law &amp; Vis-Viva Equation
                </h4>
                <p>
                  The square of the orbital period <MathLatex formula="T" /> is
                  proportional to the cube of the semi-major axis
                  <MathLatex formula="a" />, depending only on the central mass
                  <MathLatex formula="M_\star" />:
                </p>
                <div class="bg-base-200 p-3 rounded-lg text-center my-2 overflow-x-auto">
                  <MathLatex
                    formula="\frac{T^2}{a^3} = \frac{4\pi^2}{G M_\star}, \qquad v(r) = \sqrt{G M_\star \left(\frac{2}{r} - \frac{1}{a}\right)}"
                    :inline="false"
                  />
                </div>
                <p class="text-xs opacity-80">
                  In astronomical units (AU, yr, <MathLatex formula="M_\odot" />),
                  <MathLatex formula="G M_\odot = 4\pi^2\,\text{AU}^3/\text{yr}^2" />,
                  so every solar-system body satisfies
                  <MathLatex formula="T^2 / a^3 = 1" /> and lies along a line of
                  slope <MathLatex formula="3/2" /> on a
                  <MathLatex formula="\log T\text{ vs }\log a" /> plot.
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
                    href="https://polyfork.dev/asset/large-asteroid-391721"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="link"
                    >Large Asteroid</a
                  >
                  by Polyfork (754 tris)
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

    <!-- RIGHT (Desktop) / BOTTOM (Mobile): Sidebar / Tabbed Panels -->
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
            <!-- Solar System & Comet Presets -->
            <div>
              <div class="text-xs font-semibold opacity-75 mb-1.5">
                {{ ui.presetsLabel }}
              </div>
              <div class="grid grid-cols-3 gap-1.5">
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

            <!-- Eccentricity Slider -->
            <div class="form-control">
              <div class="flex justify-between text-xs mb-1">
                <span class="font-medium">{{ ui.eccentricityLabel }}</span>
                <span class="font-mono font-bold text-primary">{{
                  eccentricity.toFixed(3)
                }}</span>
              </div>
              <input
                v-model.number="eccentricity"
                type="range"
                min="0"
                max="0.97"
                step="0.005"
                class="range range-primary range-sm lg:range-xs"
                @input="onOrbitParamInput"
              />
              <div class="flex justify-between text-[10px] opacity-60 mt-0.5">
                <span>0.00 ({{ ui.circleTag }})</span>
                <span>0.50</span>
                <span>0.97 ({{ ui.cometTag }})</span>
              </div>
            </div>

            <!-- Semi-major Axis Slider -->
            <div class="form-control">
              <div class="flex justify-between text-xs mb-1">
                <span class="font-medium">{{ ui.semiMajorLabel }}</span>
                <span class="font-mono font-bold text-secondary">{{
                  semiMajorAxis.toFixed(2)
                }} AU</span>
              </div>
              <input
                v-model.number="semiMajorAxis"
                type="range"
                min="0.35"
                max="18.5"
                step="0.01"
                class="range range-secondary range-sm lg:range-xs"
                @input="onOrbitParamInput"
              />
            </div>

            <!-- Central Star Mass Slider -->
            <div class="form-control">
              <div class="flex justify-between text-xs mb-1">
                <span class="font-medium">{{ ui.starMassLabel }}</span>
                <span class="font-mono font-bold text-amber-500">{{
                  starMass.toFixed(2)
                }} M☉</span>
              </div>
              <input
                v-model.number="starMass"
                type="range"
                min="0.4"
                max="3.0"
                step="0.05"
                class="range range-warning range-sm lg:range-xs"
                @input="onOrbitParamInput"
              />
            </div>

            <!-- Simulation Speed (yr / s) -->
            <div class="form-control">
              <div class="flex justify-between text-xs mb-1">
                <span class="font-medium">{{ ui.timeScaleLabel }}</span>
                <span class="font-mono font-bold">{{ simRateYrPerSec.toFixed(2) }} yr/s</span>
              </div>
              <input
                v-model.number="simRateYrPerSec"
                type="range"
                min="0.05"
                max="15.0"
                step="0.05"
                class="range range-accent range-sm lg:range-xs"
              />
            </div>

            <!-- Display Toggles -->
            <div class="grid grid-cols-2 gap-x-2 gap-y-1.5 pt-1 border-t border-base-300">
              <label class="label cursor-pointer justify-start gap-2 py-0.5">
                <input
                  v-model="showSectors"
                  type="checkbox"
                  class="checkbox checkbox-info checkbox-xs"
                  @change="syncSectorVisibility"
                />
                <span class="label-text text-xs">{{ ui.optSectors }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-0.5">
                <input
                  v-model="showGuides"
                  type="checkbox"
                  class="checkbox checkbox-accent checkbox-xs"
                  @change="syncGuideVisibility"
                />
                <span class="label-text text-xs">{{ ui.optGuides }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-0.5">
                <input
                  v-model="showVectors"
                  type="checkbox"
                  class="checkbox checkbox-primary checkbox-xs"
                  @change="syncVectorVisibility"
                />
                <span class="label-text text-xs">{{ ui.optVectors }}</span>
              </label>
              <label class="label cursor-pointer justify-start gap-2 py-0.5">
                <input
                  v-model="showRefOrbits"
                  type="checkbox"
                  class="checkbox checkbox-secondary checkbox-xs"
                  @change="syncRefOrbitVisibility"
                />
                <span class="label-text text-xs">{{ ui.optRefOrbits }}</span>
              </label>
            </div>

            <!-- Main Simulation Buttons -->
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
              <option value="speed">{{ ui.chartOptSpeed }}</option>
              <option value="area">{{ ui.chartOptArea }}</option>
              <option value="kepler3">{{ ui.chartOptKepler3 }}</option>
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
                <div class="font-bold">{{ liveData.tYr }} yr</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] opacity-65 font-sans">{{ ui.dataOrbits }}</div>
                <div class="font-bold">{{ liveData.orbits }}</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] opacity-65 font-sans">{{ ui.dataRadius }}</div>
                <div class="font-bold text-info">{{ liveData.rAU }} AU</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] opacity-65 font-sans">{{ ui.dataSpeed }}</div>
                <div class="font-bold text-success">{{ liveData.vKms }} km/s</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] opacity-65 font-sans">{{ ui.dataArealVel }}</div>
                <div class="font-bold text-warning">{{ liveData.arealVel }} AU²/yr</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] opacity-65 font-sans">{{ ui.dataPeriod }}</div>
                <div class="font-bold">{{ liveData.periodYr }} yr</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] opacity-65 font-sans">{{ ui.dataPerihelion }}</div>
                <div class="font-bold">{{ liveData.rpAU }} AU / {{ liveData.vpKms }} km/s</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2">
                <div class="text-[10px] opacity-65 font-sans">{{ ui.dataAphelion }}</div>
                <div class="font-bold">{{ liveData.raAU }} AU / {{ liveData.vaKms }} km/s</div>
              </div>
              <div class="bg-base-200 rounded-lg p-2 col-span-2 flex justify-between items-center">
                <span class="text-[10px] opacity-65 font-sans">{{ ui.dataKeplerRatio }}</span>
                <span class="font-bold text-secondary">{{ liveData.keplerRatio }} yr²/AU³</span>
              </div>
              <div class="bg-base-200 rounded-lg p-2 col-span-2 flex justify-between items-center">
                <span class="text-[10px] opacity-65 font-sans">{{ ui.dataAngMom }}</span>
                <span class="font-bold">{{ liveData.specAngMom }} AU²/yr</span>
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
  ScatterController,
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
  ScatterController,
  LinearScale,
  Title,
  Tooltip,
  Legend,
  Filler
);

type MobilePanelTab = "control" | "chart" | "data";
type PresetKey = "mercury" | "venus" | "earth" | "mars" | "comet" | "halley";
type ChartType = "speed" | "area" | "kepler3";

interface OrbitLogEntry {
  tYr: number;
  rAU: number;
  thetaDeg: number;
  vAUYr: number;
  vKms: number;
  arealVel: number;
  accelAUYr2: number;
  specEnergy: number;
  specAngMom: number;
}

interface SweptSector {
  mesh: THREE.Mesh;
  borderLine: THREE.Line;
  points: THREE.Vector3[];
  areaAU2: number;
  colorIndex: number;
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

const G_SOLAR = 4 * Math.PI * Math.PI; // AU^3 / (yr^2 * M_sun)
const AU_YR_TO_KMS = 4.74047; // 1 AU/yr in km/s
const SCENE_UNITS_PER_AU = 9.0;
const FIXED_FRAME_DT = 1 / 60;
const MAX_TRAIL_POINTS = 900;
const MAX_LOG_ENTRIES = 1200;
const MAX_ACTIVE_SECTORS = 12;
const SECTORS_PER_ORBIT = 12;
const CHART_REDRAW_INTERVAL = 4;

const SOLAR_REFERENCE_BODIES = [
  { key: "mercury", a: 0.387, e: 0.2056, T: 0.2408, color: 0x94a3b8, radius: 0.34 },
  { key: "venus", a: 0.723, e: 0.0068, T: 0.6152, color: 0xfde047, radius: 0.48 },
  { key: "earth", a: 1.0, e: 0.0167, T: 1.0, color: 0x38bdf8, radius: 0.52 },
  { key: "mars", a: 1.524, e: 0.0934, T: 1.8808, color: 0xf87171, radius: 0.42 },
  { key: "jupiter", a: 5.203, e: 0.0489, T: 11.862, color: 0xfdba74, radius: 0.85 },
  { key: "halley", a: 17.834, e: 0.9671, T: 75.32, color: 0xa78bfa, radius: 0.45 },
] as const;

// --- i18n ---
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        pageTitle: "克卜勒三大定律（橢圓軌道與等面積速率）",
        loadingAssets: "正在載入 3D 天文模型...",
        hudTitle: "克卜勒軌道實驗室",
        hudStatus: "狀態",
        hudBody: "預設天體",
        hudRadius: "日心距離 r",
        hudSpeed: "軌道速率 v",
        hudTime: "模擬時間",
        statusRunning: "運行中",
        statusPaused: "已暫停",
        statusReady: "準備就緒",
        toggleSectors: "等面積扇形",
        toggleSectorsTitle: "切換等時間間隔掃掠扇形顯示",
        toggleVectors: "速度與引力",
        toggleVectorsTitle: "切換速度與萬有引力向量箭頭",
        toggleGuides: "焦點與軸線",
        toggleGuidesTitle: "切換焦點、長短軸與近日/遠日點標記",
        helpTitle: "物理原理與 3D 模型授權",
        helpModalTitle: "克卜勒行星運動三大定律",
        assetFallbackNotice: "部分 3D 模型載入失敗，已自動切換簡化幾何體",
        sectorPillLabel: "最新掃掠面積",
        sectorAvg: "平均",
        sectorTheory: "理論值",
        legendSun: "恆星 (焦點 F₁)",
        legendVel: "速度 v",
        legendForce: "萬有引力 Fg",
        legendSector: "等時扇形 ΔA",
        creditsTitle: "3D 模型授權 (CC BY 4.0)",
        creditsDesc: "本模擬使用的低多邊形 .glb 資產來自",
        close: "關閉",
        dragResizeTitle: "拖曳調整側邊欄寬度",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        presetsLabel: "天體與彗星預設",
        presetMercury: "水星",
        presetVenus: "金星",
        presetEarth: "地球",
        presetMars: "火星",
        presetComet: "彗星 e=0.7",
        presetHalley: "哈雷彗星",
        presetCustom: "自訂軌道",
        eccentricityLabel: "離心率 e",
        circleTag: "正圓",
        cometTag: "高離心",
        semiMajorLabel: "半長軸 a",
        starMassLabel: "中心恆星質量 M★",
        timeScaleLabel: "時間倍率",
        optSectors: "等時掃掠扇形",
        optGuides: "焦點／長短軸",
        optVectors: "速度／引力向量",
        optRefOrbits: "太陽系參考軌道",
        startRestart: "開始 / 重置",
        pause: "暫停",
        resume: "繼續",
        resetCamera: "重設視角",
        chartPanel: "分析圖表",
        chartOptSpeed: "軌道速率 v(t) 與距離 r(t)",
        chartOptArea: "等面積速率 dA/dt 與距離 r(t)",
        chartOptKepler3: "第三定律驗證：log₁₀ T vs log₁₀ a",
        exportChartCSV: "匯出圖表 CSV",
        dataPanel: "即時數據",
        dataTime: "時間 t",
        dataOrbits: "公轉圈數",
        dataRadius: "距離 r",
        dataSpeed: "瞬時速率 v",
        dataArealVel: "面積速率 dA/dt",
        dataPeriod: "軌道週期 T",
        dataPerihelion: "近日點 (rₚ / vₚ)",
        dataAphelion: "遠日點 (rₐ / vₐ)",
        dataKeplerRatio: "T² / a³ 比值",
        dataAngMom: "比角動量 h = r×v",
        exportSimCSV: "匯出完整模擬數據 CSV",
        chartTimeAxis: "模擬時間 t (yr)",
        chartSpeedDataset: "軌道速率 v (km/s)",
        chartDistDataset: "日心距離 r (AU)",
        chartArealDataset: "面積速率 dA/dt (AU²/yr)",
        chartLogAAxis: "log₁₀(a / AU)",
        chartLogTAxis: "log₁₀(T / yr)",
        chartTheoryLine: "理論直線（斜率 3/2）",
        chartSolarPlanets: "太陽系天體",
        chartCurrentOrbit: "目前軌道",
        refJupiter: "木星",
      }
    : {
        pageTitle: "Kepler's Laws (Elliptical Orbits & Equal Areas)",
        loadingAssets: "Loading 3D astronomy assets...",
        hudTitle: "Kepler's Laws Lab",
        hudStatus: "Status",
        hudBody: "Preset",
        hudRadius: "Radius r",
        hudSpeed: "Speed v",
        hudTime: "Time",
        statusRunning: "Running",
        statusPaused: "Paused",
        statusReady: "Ready",
        toggleSectors: "Swept Sectors",
        toggleSectorsTitle: "Toggle equal-time swept area sectors",
        toggleVectors: "Vectors",
        toggleVectorsTitle: "Toggle velocity & gravitational force vectors",
        toggleGuides: "Foci & Axes",
        toggleGuidesTitle: "Toggle foci, major/minor axes, and apsides",
        helpTitle: "Physics Equations & 3D Credits",
        helpModalTitle: "Kepler's Three Laws of Planetary Motion",
        assetFallbackNotice: "Some 3D models failed to load; using fallback geometry",
        sectorPillLabel: "Latest Sector",
        sectorAvg: "Avg",
        sectorTheory: "Theory",
        legendSun: "Star (Focus F₁)",
        legendVel: "Velocity v",
        legendForce: "Gravity Fg",
        legendSector: "Equal-Time Sector ΔA",
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsDesc: "Low-poly .glb assets in this scene are sourced from",
        close: "Close",
        dragResizeTitle: "Drag to resize sidebar",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        presetsLabel: "Planet & Comet Presets",
        presetMercury: "Mercury",
        presetVenus: "Venus",
        presetEarth: "Earth",
        presetMars: "Mars",
        presetComet: "Comet e=0.7",
        presetHalley: "Halley",
        presetCustom: "Custom Orbit",
        eccentricityLabel: "Eccentricity e",
        circleTag: "Circle",
        cometTag: "Comet",
        semiMajorLabel: "Semi-Major Axis a",
        starMassLabel: "Central Star Mass M★",
        timeScaleLabel: "Time Scale",
        optSectors: "Equal-Time Sectors",
        optGuides: "Foci & Axes",
        optVectors: "Velocity & Gravity",
        optRefOrbits: "Solar System Refs",
        startRestart: "Start / Restart",
        pause: "Pause",
        resume: "Resume",
        resetCamera: "Reset Camera",
        chartPanel: "Analysis Charts",
        chartOptSpeed: "Orbital Speed v(t) & Radius r(t)",
        chartOptArea: "Areal Velocity dA/dt & Radius r(t)",
        chartOptKepler3: "3rd Law: log₁₀ T vs log₁₀ a (slope 3/2)",
        exportChartCSV: "Export Chart CSV",
        dataPanel: "Live Data",
        dataTime: "Time t",
        dataOrbits: "Orbits",
        dataRadius: "Radius r",
        dataSpeed: "Speed v",
        dataArealVel: "Areal Rate dA/dt",
        dataPeriod: "Period T",
        dataPerihelion: "Perihelion (rₚ / vₚ)",
        dataAphelion: "Aphelion (rₐ / vₐ)",
        dataKeplerRatio: "T² / a³ Ratio",
        dataAngMom: "Specific Ang. Mom. h",
        exportSimCSV: "Export Simulation Data (CSV)",
        chartTimeAxis: "Time t (yr)",
        chartSpeedDataset: "Orbital Speed v (km/s)",
        chartDistDataset: "Radius r (AU)",
        chartArealDataset: "Areal Velocity dA/dt (AU²/yr)",
        chartLogAAxis: "log₁₀(a / AU)",
        chartLogTAxis: "log₁₀(T / yr)",
        chartTheoryLine: "Theoretical Line (Slope 3/2)",
        chartSolarPlanets: "Solar System Bodies",
        chartCurrentOrbit: "Current Orbit",
        refJupiter: "Jupiter",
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

// --- Simulation Parameters ---
const selectedPreset = ref<PresetKey | "custom">("comet");
const eccentricity = ref(0.7);
const semiMajorAxis = ref(2.4);
const starMass = ref(1.0);
const simRateYrPerSec = ref(0.9);

const showSectors = ref(true);
const showGuides = ref(true);
const showVectors = ref(true);
const showRefOrbits = ref(true);

const isRunning = ref(true);
const hasStarted = ref(true);
const selectedChartType = ref<ChartType>("speed");

const presetList = computed(() => [
  { key: "mercury" as PresetKey, label: ui.value.presetMercury },
  { key: "venus" as PresetKey, label: ui.value.presetVenus },
  { key: "earth" as PresetKey, label: ui.value.presetEarth },
  { key: "mars" as PresetKey, label: ui.value.presetMars },
  { key: "comet" as PresetKey, label: ui.value.presetComet },
  { key: "halley" as PresetKey, label: ui.value.presetHalley },
]);

const currentPresetLabel = computed(() => {
  switch (selectedPreset.value) {
    case "mercury":
      return ui.value.presetMercury;
    case "venus":
      return ui.value.presetVenus;
    case "earth":
      return ui.value.presetEarth;
    case "mars":
      return ui.value.presetMars;
    case "comet":
      return ui.value.presetComet;
    case "halley":
      return ui.value.presetHalley;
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

const liveData = reactive({
  tYr: "0.000",
  orbits: "0.00",
  rAU: "0.720",
  vKms: "42.50",
  arealVel: "0.0000",
  periodYr: "3.72",
  rpAU: "0.720",
  vpKms: "42.50",
  raAU: "4.080",
  vaKms: "7.50",
  keplerRatio: "1.000",
  specAngMom: "0.000",
});

const sectorStats = reactive({
  count: 0,
  lastArea: 0,
  avgArea: 0,
  theoryArea: 0,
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

let sunGroup: THREE.Group | null = null;
let sunMesh: THREE.Mesh | null = null;
let sunCorona: THREE.Mesh | null = null;
let sunLight: THREE.PointLight | null = null;

let planetRoot: THREE.Group | null = null;
let planetSphereMesh: THREE.Mesh | null = null;
let cometNucleusHolder: THREE.Group | null = null;
let cometTailMesh: THREE.Mesh | null = null;
let velArrow: THREE.ArrowHelper | null = null;
let forceArrow: THREE.ArrowHelper | null = null;

let trailLine: THREE.Line | null = null;
let trailPositions: Float32Array | null = null;
let trailLength = 0;

let guideGroup: THREE.Group | null = null;
let ellipseGuideLine: THREE.Line | null = null;
let majorAxisLine: THREE.Line | null = null;
let minorAxisLine: THREE.Line | null = null;
let radiusLine: THREE.Line | null = null;
let focusF2Group: THREE.Group | null = null;
let perihelionMarker: THREE.Mesh | null = null;
let aphelionMarker: THREE.Mesh | null = null;

let refOrbitsGroup: THREE.Group | null = null;
let starField: THREE.Points | null = null;
let gridHelperRef: THREE.GridHelper | null = null;

const ambientProps: AmbientProp[] = [];
const sweptSectors: SweptSector[] = [];

// --- Non-reactive Physics State ---
let world: CANNON.World | null = null;
let sunBody: CANNON.Body | null = null;
let planetBody: CANNON.Body | null = null;

let simTimeYr = 0;
let sectorElapsedYr = 0;
let sectorStepIdx = 0;
let prevPosAU = new THREE.Vector3();
let currentSectorAreaAU2 = 0;
let lastInstantArealVel = 0;
let lastAccelAUYr2 = 0;
let frameCounter = 0;
let lastChartFrame = 0;

const tmpForce = new CANNON.Vec3();
const tmpDir = new THREE.Vector3();

const logs: OrbitLogEntry[] = [];
let chartInstance: Chart | null = null;

// --- Physics Helpers ---
function getMu(): number {
  return G_SOLAR * starMass.value;
}

function getTheoreticalPeriod(): number {
  const a = semiMajorAxis.value;
  return Math.sqrt((a * a * a) / starMass.value);
}

function getVisualScale(): number {
  // Keep inner solar system intuitive (1 AU = 9 units); compress gently for very distant Halley orbit
  return semiMajorAxis.value > 5.0
    ? (SCENE_UNITS_PER_AU * 5.0) / Math.pow(semiMajorAxis.value / 5.0, 0.42)
    : SCENE_UNITS_PER_AU;
}

function getBodyVisualRadius(): number {
  const base = semiMajorAxis.value > 5.0 ? 0.85 : 0.65;
  if (selectedPreset.value === "mercury") return 0.42;
  if (selectedPreset.value === "venus") return 0.58;
  if (selectedPreset.value === "earth") return 0.62;
  if (selectedPreset.value === "mars") return 0.48;
  return base;
}

function getPlanetColorHex(): number {
  switch (selectedPreset.value) {
    case "mercury":
      return 0x94a3b8;
    case "venus":
      return 0xfacc15;
    case "earth":
      return 0x38bdf8;
    case "mars":
      return 0xf87171;
    case "comet":
    case "halley":
      return 0x67e8f9;
    default:
      return 0x60a5fa;
  }
}

function isCometVisual(): boolean {
  return (
    selectedPreset.value === "comet" ||
    selectedPreset.value === "halley" ||
    eccentricity.value >= 0.5
  );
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
  rebuildReferenceOrbits();
  syncBodyAppearance();
  syncVisualsFromPhysics(0);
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

  clearSectors();

  for (const model of loadedModels) {
    model.dispose();
  }
  loadedModels.length = 0;

  for (const geo of disposedGeometries) geo.dispose();
  disposedGeometries.length = 0;
  for (const mat of disposedMaterials) mat.dispose();
  disposedMaterials.length = 0;

  if (trailLine) {
    trailLine.geometry.dispose();
    (trailLine.material as THREE.Material).dispose();
    trailLine = null;
  }

  if (starField) {
    starField.geometry.dispose();
    (starField.material as THREE.Material).dispose();
    starField = null;
  }

  velArrow?.dispose();
  forceArrow?.dispose();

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
  scene.background = new THREE.Color(0x050814);
  scene.fog = new THREE.FogExp2(0x050814, 0.0024);

  camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 2200);
  camera.position.set(0, 34, 42);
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
  const hemiLight = new THREE.HemisphereLight(0x9ec5ff, 0x171b2e, 0.85);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff4e0, 1.3);
  dirLight.position.set(28, 46, 26);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.set(1024, 1024);
  scene.add(dirLight);

  sunLight = new THREE.PointLight(0xffcf70, 2.8, 220, 1.1);
  sunLight.position.set(0, 0, 0);
  scene.add(sunLight);

  // Starfield
  const starCount = 1500;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const starPalette = [
    new THREE.Color(0xffffff),
    new THREE.Color(0xbae6fd),
    new THREE.Color(0xfef08a),
    new THREE.Color(0xddd6fe),
  ];
  for (let i = 0; i < starCount; i++) {
    const r = 180 + Math.random() * 480;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const c = starPalette[i % starPalette.length]!;
    const b = 0.5 + Math.random() * 0.5;
    starCol[i * 3] = c.r * b;
    starCol[i * 3 + 1] = c.g * b;
    starCol[i * 3 + 2] = c.b * b;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
  const starMat = new THREE.PointsMaterial({
    size: 1.25,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    sizeAttenuation: true,
  });
  starField = new THREE.Points(starGeo, starMat);
  scene.add(starField);

  // Ecliptic Grid
  gridHelperRef = new THREE.GridHelper(90, 36, 0x283a5e, 0x121c33);
  gridHelperRef.position.y = -0.06;
  scene.add(gridHelperRef);

  // Sun at Focus F1 (0, 0, 0)
  sunGroup = new THREE.Group();
  const sunGeo = trackGeo(new THREE.SphereGeometry(1.45, 32, 24));
  const sunMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.65,
      roughness: 0.25,
    })
  );
  sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunGroup.add(sunMesh);

  const coronaGeo = trackGeo(new THREE.SphereGeometry(2.15, 24, 18));
  const coronaMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    })
  );
  sunCorona = new THREE.Mesh(coronaGeo, coronaMat);
  sunGroup.add(sunCorona);
  scene.add(sunGroup);

  // Orbiting Planet / Comet Group
  planetRoot = new THREE.Group();
  const planetGeo = trackGeo(new THREE.SphereGeometry(1, 28, 20));
  const planetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
      roughness: 0.5,
      metalness: 0.15,
    })
  );
  planetSphereMesh = new THREE.Mesh(planetGeo, planetMat);
  planetSphereMesh.castShadow = true;
  planetSphereMesh.receiveShadow = true;
  planetRoot.add(planetSphereMesh);

  cometNucleusHolder = new THREE.Group();
  cometNucleusHolder.visible = false;
  planetRoot.add(cometNucleusHolder);

  // Comet Tail cone pointing away from Sun (local +Z oriented dynamically)
  const tailGeo = trackGeo(new THREE.ConeGeometry(0.65, 5.0, 20, 1, true));
  tailGeo.translate(0, 2.5, 0);
  tailGeo.rotateX(Math.PI / 2);
  const tailMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  cometTailMesh = new THREE.Mesh(tailGeo, tailMat);
  cometTailMesh.visible = false;
  planetRoot.add(cometTailMesh);

  velArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(0, 0, 0),
    3,
    0x34d399,
    0.6,
    0.34
  );
  velArrow.visible = showVectors.value;
  planetRoot.add(velArrow);

  forceArrow = new THREE.ArrowHelper(
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(0, 0, 0),
    3,
    0xf97316,
    0.6,
    0.34
  );
  forceArrow.visible = showVectors.value;
  planetRoot.add(forceArrow);

  scene.add(planetRoot);

  // Orbital Trail
  trailPositions = new Float32Array(MAX_TRAIL_POINTS * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(trailPositions, 3)
  );
  trailGeo.setDrawRange(0, 0);
  const trailMat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
  });
  trailLine = new THREE.Line(trailGeo, trailMat);
  trailLine.frustumCulled = false;
  scene.add(trailLine);

  // Geometry Guides (Ellipse, F2, Major/Minor Axes, Perihelion/Aphelion, Radius Vector)
  guideGroup = new THREE.Group();
  guideGroup.visible = showGuides.value;
  scene.add(guideGroup);

  focusF2Group = new THREE.Group();
  const f2RingGeo = trackGeo(new THREE.RingGeometry(0.45, 0.65, 32));
  f2RingGeo.rotateX(-Math.PI / 2);
  const f2RingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    })
  );
  focusF2Group.add(new THREE.Mesh(f2RingGeo, f2RingMat));
  guideGroup.add(focusF2Group);

  const markerGeo = trackGeo(new THREE.SphereGeometry(0.26, 16, 12));
  perihelionMarker = new THREE.Mesh(
    markerGeo,
    trackMat(new THREE.MeshBasicMaterial({ color: 0x34d399 }))
  );
  aphelionMarker = new THREE.Mesh(
    markerGeo,
    trackMat(new THREE.MeshBasicMaterial({ color: 0xf43f5e }))
  );
  guideGroup.add(perihelionMarker);
  guideGroup.add(aphelionMarker);

  // Reference Solar System Orbits Group
  refOrbitsGroup = new THREE.Group();
  refOrbitsGroup.visible = showRefOrbits.value;
  scene.add(refOrbitsGroup);
}

function initOrbitControls() {
  if (!camera || !renderer) return;
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 4;
  controls.maxDistance = 650;
}

// --- Load Local Polyfork Low-Poly 3D Assets ---
async function loadPolyforkAssets() {
  if (!scene) return;
  isLoadingAssets.value = true;
  assetLoadError.value = false;

  const assetSpecs = [
    {
      url: "/models/polyfork/celestial-beacon.glb",
      opts: { targetHeight: 1.5, alignBottomToZero: true },
      fallback: () => createFallbackModel(0.7, 1.4, 0.7, 0xc084fc, true),
    },
    {
      url: "/models/polyfork/large-asteroid.glb",
      opts: { targetLength: 1.5, alignBottomToZero: false },
      fallback: () => createFallbackModel(1.4, 1.4, 1.4, 0x67e8f9, false),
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
    {
      url: "/models/polyfork/comm-satellite.glb",
      opts: { targetLength: 2.6, alignBottomToZero: false },
      fallback: () => createFallbackModel(2.2, 1.2, 1.0, 0x94a3b8, false),
    },
    {
      url: "/models/polyfork/nav-beacon.glb",
      opts: { targetHeight: 3.4, alignBottomToZero: true },
      fallback: () => createFallbackModel(0.8, 3.0, 0.8, 0x475569, true),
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
    console.warn(`[KeplersLaws] Failed to load ${assetSpecs[idx]!.url}:`, r.reason);
    const fb = assetSpecs[idx]!.fallback();
    loadedModels.push(fb);
    return fb;
  });

  const [celestialBeacon, largeAst, medAst, smallAst, commSat, navBeacon] =
    resolved;

  // Mount Celestial Beacon at Empty Focus F2
  if (focusF2Group && celestialBeacon) {
    celestialBeacon.object.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        child.material.emissive.setHex(0xa855f7);
        child.material.emissiveIntensity = 0.35;
      }
    });
    focusF2Group.add(celestialBeacon.object);
  }

  // Mount Large Asteroid as Comet Nucleus
  if (cometNucleusHolder && largeAst) {
    largeAst.object.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        child.material.emissive.setHex(0x22d3ee);
        child.material.emissiveIntensity = 0.28;
      }
    });
    cometNucleusHolder.add(largeAst.object);
  }

  // Distant Asteroid Belt (reusing Medium & Small Asteroids)
  ambientProps.length = 0;
  for (let i = 0; i < 18; i++) {
    const src = i % 3 === 0 ? medAst! : smallAst!;
    const clone = src.object.clone();
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        const m = trackMat(child.material.clone());
        m.color.multiplyScalar(0.75);
        child.material = m;
        child.castShadow = false;
        child.receiveShadow = false;
      }
    });
    const angle = (i / 18) * Math.PI * 2 + Math.sin(i * 4.1) * 0.14;
    const radius = 38 + (i % 5) * 4.5;
    const height = Math.sin(i * 2.3) * 3.2;
    const s = 0.55 + (i % 4) * 0.15;
    clone.scale.setScalar(s);
    clone.position.set(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
    scene.add(clone);
    ambientProps.push({
      object: clone,
      angle,
      radius,
      height,
      orbitSpeed: 0.014 + (i % 3) * 0.004,
      spinAxis: new THREE.Vector3(Math.sin(i), 1, Math.cos(i)).normalize(),
      spinSpeed: 0.2 + (i % 4) * 0.07,
    });
  }

  // Deep-space Telemetry Probe
  if (commSat) {
    const probe = commSat.object.clone();
    const angle = 0.7;
    const radius = 34;
    probe.position.set(Math.cos(angle) * radius, 4.5, Math.sin(angle) * radius);
    scene.add(probe);
    ambientProps.push({
      object: probe,
      angle,
      radius,
      height: 4.5,
      orbitSpeed: 0.04,
      spinAxis: new THREE.Vector3(0, 1, 0),
      spinSpeed: 0.05,
    });
  }

  // 4 Perimeter Nav Beacons
  if (navBeacon) {
    const corners: [number, number][] = [
      [34, 34],
      [-34, 34],
      [-34, -34],
      [34, -34],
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
        spinSpeed: 0.22,
      });
    });
  }

  isLoadingAssets.value = false;
}

// --- Rebuild Guides & Reference Orbits ---
function disposeGuideLines() {
  if (!guideGroup) return;
  for (const line of [ellipseGuideLine, majorAxisLine, minorAxisLine, radiusLine]) {
    if (line) {
      guideGroup.remove(line);
      line.geometry.dispose();
      (line.material as THREE.Material).dispose();
    }
  }
  ellipseGuideLine = null;
  majorAxisLine = null;
  minorAxisLine = null;
  radiusLine = null;
}

function rebuildOrbitGuides() {
  if (!guideGroup) return;
  disposeGuideLines();

  const a = semiMajorAxis.value;
  const e = eccentricity.value;
  const b = a * Math.sqrt(Math.max(0.0001, 1 - e * e));
  const c = a * e;
  const scale = getVisualScale();

  // Exact ellipse ring (focus F1 at origin, center at (-c, 0, 0))
  const segs = 180;
  const ellipsePts: THREE.Vector3[] = [];
  for (let i = 0; i <= segs; i++) {
    const E = (i / segs) * Math.PI * 2;
    const xAU = a * Math.cos(E) - c;
    const zAU = -b * Math.sin(E);
    ellipsePts.push(new THREE.Vector3(xAU * scale, 0.01, zAU * scale));
  }
  ellipseGuideLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(ellipsePts),
    new THREE.LineBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.45,
    })
  );
  guideGroup.add(ellipseGuideLine);

  // Major axis: from aphelion (-a - c) to perihelion (a - c)
  const rpAU = a * (1 - e);
  const raAU = a * (1 + e);
  majorAxisLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-raAU * scale, 0.02, 0),
      new THREE.Vector3(rpAU * scale, 0.02, 0),
    ]),
    new THREE.LineBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.35,
    })
  );
  guideGroup.add(majorAxisLine);

  // Minor axis through center (-c, 0, 0)
  minorAxisLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-c * scale, 0.02, -b * scale),
      new THREE.Vector3(-c * scale, 0.02, b * scale),
    ]),
    new THREE.LineBasicMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.28,
    })
  );
  guideGroup.add(minorAxisLine);

  // Instantaneous radius vector from F1 (0, 0, 0) to planet
  radiusLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.03, 0),
      new THREE.Vector3(rpAU * scale, 0.03, 0),
    ]),
    new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.7,
    })
  );
  guideGroup.add(radiusLine);

  if (focusF2Group) {
    focusF2Group.position.set(-2 * c * scale, 0, 0);
    focusF2Group.visible = e > 0.01;
  }
  if (perihelionMarker) {
    perihelionMarker.position.set(rpAU * scale, 0.05, 0);
  }
  if (aphelionMarker) {
    aphelionMarker.position.set(-raAU * scale, 0.05, 0);
  }
}

function rebuildReferenceOrbits() {
  if (!refOrbitsGroup) return;
  while (refOrbitsGroup.children.length > 0) {
    const child = refOrbitsGroup.children[0] as THREE.Line;
    refOrbitsGroup.remove(child);
    child.geometry.dispose();
    (child.material as THREE.Material).dispose();
  }

  const scale = getVisualScale();
  for (const refBody of SOLAR_REFERENCE_BODIES) {
    if (refBody.key === "halley" || refBody.key === "jupiter") continue;
    const b = refBody.a * Math.sqrt(1 - refBody.e * refBody.e);
    const c = refBody.a * refBody.e;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 96; i++) {
      const E = (i / 96) * Math.PI * 2;
      pts.push(
        new THREE.Vector3(
          (refBody.a * Math.cos(E) - c) * scale,
          -0.02,
          -b * Math.sin(E) * scale
        )
      );
    }
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({
        color: refBody.color,
        transparent: true,
        opacity: 0.2,
      })
    );
    refOrbitsGroup.add(line);
  }
}

function syncBodyAppearance() {
  const colorHex = getPlanetColorHex();
  const r = getBodyVisualRadius();
  const comet = isCometVisual();

  if (planetSphereMesh) {
    planetSphereMesh.visible = !comet;
    planetSphereMesh.scale.setScalar(r);
    const mat = planetSphereMesh.material as THREE.MeshStandardMaterial;
    mat.color.setHex(colorHex);
    mat.emissive.setHex(colorHex);
    mat.emissiveIntensity = 0.28;
  }
  if (cometNucleusHolder) {
    cometNucleusHolder.visible = comet;
    cometNucleusHolder.scale.setScalar(r * 1.1);
  }
  if (cometTailMesh) {
    cometTailMesh.visible = comet;
  }
  if (trailLine) {
    (trailLine.material as THREE.LineBasicMaterial).color.setHex(colorHex);
  }
  if (sunMesh && sunCorona) {
    const starScale = Math.cbrt(starMass.value);
    sunMesh.scale.setScalar(starScale);
    sunCorona.scale.setScalar(starScale);
  }
}

// --- Equal-Area Swept Sectors (Kepler's 2nd Law) ---
function clearSectors() {
  for (const s of sweptSectors) {
    scene?.remove(s.mesh);
    scene?.remove(s.borderLine);
    s.mesh.geometry.dispose();
    (s.mesh.material as THREE.Material).dispose();
    s.borderLine.geometry.dispose();
    (s.borderLine.material as THREE.Material).dispose();
  }
  sweptSectors.length = 0;
  sectorStats.count = 0;
  sectorStats.lastArea = 0;
  sectorStats.avgArea = 0;
}

function startNewSector(startPosAU: THREE.Vector3, colorIndex: number) {
  if (!scene) return;

  // Cap active sectors to one full orbit so colors cycle cleanly
  while (sweptSectors.length >= MAX_ACTIVE_SECTORS) {
    const oldest = sweptSectors.shift()!;
    scene.remove(oldest.mesh);
    scene.remove(oldest.borderLine);
    oldest.mesh.geometry.dispose();
    (oldest.mesh.material as THREE.Material).dispose();
    oldest.borderLine.geometry.dispose();
    (oldest.borderLine.material as THREE.Material).dispose();
  }

  const sectorColors = [0x38bdf8, 0xfbbf24, 0xa78bfa];
  const hex = sectorColors[colorIndex % sectorColors.length]!;

  const meshGeo = new THREE.BufferGeometry();
  const meshMat = new THREE.MeshBasicMaterial({
    color: hex,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(meshGeo, meshMat);
  mesh.visible = showSectors.value;
  scene.add(mesh);

  const borderGeo = new THREE.BufferGeometry();
  const borderMat = new THREE.LineBasicMaterial({
    color: hex,
    transparent: true,
    opacity: 0.78,
  });
  const borderLine = new THREE.Line(borderGeo, borderMat);
  borderLine.visible = showSectors.value;
  scene.add(borderLine);

  const sector: SweptSector = {
    mesh,
    borderLine,
    points: [startPosAU.clone()],
    areaAU2: 0,
    colorIndex,
  };
  sweptSectors.push(sector);
}

function appendToActiveSector(posAU: THREE.Vector3, deltaAreaAU2: number) {
  if (sweptSectors.length === 0) return;
  const active = sweptSectors[sweptSectors.length - 1]!;
  active.areaAU2 += deltaAreaAU2;

  const lastPt = active.points[active.points.length - 1]!;
  const scale = getVisualScale();
  if (lastPt.distanceTo(posAU) * scale > 0.14 || active.points.length < 2) {
    active.points.push(posAU.clone());
    rebuildSectorGeometry(active);
  }
}

function rebuildSectorGeometry(sector: SweptSector) {
  if (sector.points.length < 2) return;
  const scale = getVisualScale();
  const triCount = sector.points.length - 1;
  const verts = new Float32Array(triCount * 9);

  for (let i = 0; i < triCount; i++) {
    const p1 = sector.points[i]!;
    const p2 = sector.points[i + 1]!;
    const base = i * 9;
    // Triangle fan from Focus F1 (0, 0.025, 0)
    verts[base] = 0;
    verts[base + 1] = 0.025;
    verts[base + 2] = 0;

    verts[base + 3] = p1.x * scale;
    verts[base + 4] = 0.025;
    verts[base + 5] = p1.z * scale;

    verts[base + 6] = p2.x * scale;
    verts[base + 7] = 0.025;
    verts[base + 8] = p2.z * scale;
  }

  sector.mesh.geometry.dispose();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(verts, 3));
  sector.mesh.geometry = geo;

  const first = sector.points[0]!;
  const last = sector.points[sector.points.length - 1]!;
  const borderPts: THREE.Vector3[] = [
    new THREE.Vector3(0, 0.04, 0),
    new THREE.Vector3(first.x * scale, 0.04, first.z * scale),
    ...sector.points.map((p) => new THREE.Vector3(p.x * scale, 0.04, p.z * scale)),
    new THREE.Vector3(last.x * scale, 0.04, last.z * scale),
    new THREE.Vector3(0, 0.04, 0),
  ];
  sector.borderLine.geometry.dispose();
  sector.borderLine.geometry = new THREE.BufferGeometry().setFromPoints(borderPts);
}

function updateSectorStatsDisplay() {
  const completed =
    sweptSectors.length > 1 ? sweptSectors.slice(0, -1) : sweptSectors;
  if (completed.length === 0) return;

  let sum = 0;
  for (const s of completed) sum += s.areaAU2;
  const latest = completed[completed.length - 1]!;
  const T = getTheoreticalPeriod();
  const a = semiMajorAxis.value;
  const e = eccentricity.value;
  const totalEllipseArea = Math.PI * a * a * Math.sqrt(Math.max(0.0001, 1 - e * e));

  sectorStats.count = completed.length;
  sectorStats.lastArea = latest.areaAU2;
  sectorStats.avgArea = sum / completed.length;
  sectorStats.theoryArea = totalEllipseArea / SECTORS_PER_ORBIT;
  void T;
}

// --- Cannon-es Physics Setup & Step ---
function initPhysics() {
  if (!world) {
    world = new CANNON.World();
    world.gravity.set(0, 0, 0);
    world.allowSleep = false;
    world.broadphase = new CANNON.NaiveBroadphase();
  } else {
    if (sunBody) world.removeBody(sunBody);
    if (planetBody) world.removeBody(planetBody);
  }

  const a = semiMajorAxis.value;
  const e = eccentricity.value;
  const mu = getMu();

  const rp = a * (1 - e);
  const vp = Math.sqrt(mu * (2 / rp - 1 / a)); // Vis-viva at perihelion

  sunBody = new CANNON.Body({
    mass: 0, // Fixed at primary focus F1 (0, 0, 0)
    position: new CANNON.Vec3(0, 0, 0),
    shape: new CANNON.Sphere(0.1),
  });
  world.addBody(sunBody);

  planetBody = new CANNON.Body({
    mass: 1,
    position: new CANNON.Vec3(rp, 0, 0),
    velocity: new CANNON.Vec3(0, 0, -vp),
    shape: new CANNON.Sphere(0.05),
    linearDamping: 0,
    angularDamping: 0,
    collisionResponse: false,
  });
  world.addBody(planetBody);

  simTimeYr = 0;
  sectorElapsedYr = 0;
  sectorStepIdx = 0;
  currentSectorAreaAU2 = 0;
  frameCounter = 0;
  lastChartFrame = 0;
  prevPosAU.set(rp, 0, 0);
  trailLength = 0;
  if (trailLine) trailLine.geometry.setDrawRange(0, 0);

  clearSectors();
  startNewSector(prevPosAU, 0);
  applyCentralGravity(true);
}

function applyCentralGravity(recordAccel: boolean) {
  if (!planetBody) return;
  const pos = planetBody.position;
  const r2 = pos.lengthSquared();
  const r = Math.sqrt(Math.max(1e-8, r2));
  const mu = getMu();
  const fMag = (mu * planetBody.mass) / (r2 * r);

  tmpForce.set(-pos.x * fMag, -pos.y * fMag, -pos.z * fMag);
  planetBody.force.copy(tmpForce);

  if (recordAccel) {
    lastAccelAUYr2 = (mu / r2);
  }
}

function stepSimulation() {
  if (!world || !planetBody) return;

  const dtYr = FIXED_FRAME_DT * simRateYrPerSec.value;
  const T = getTheoreticalPeriod();
  const sectorDurationYr = T / SECTORS_PER_ORBIT;

  // Adaptive substepping keeps angular momentum and perihelion speed exact even at e = 0.967
  const rCur = Math.max(0.05, planetBody.position.length());
  const vCur = planetBody.velocity.length();
  const angularAdvance = (vCur * dtYr) / rCur;
  const substeps = Math.min(240, Math.max(48, Math.ceil(angularAdvance / 0.0025)));
  const subDt = dtYr / substeps;

  let frameSweptArea = 0;
  const stepStartPos = prevPosAU.clone();

  for (let s = 0; s < substeps; s++) {
    applyCentralGravity(s === substeps - 1);
    world.step(subDt);

    const nx = planetBody.position.x;
    const ny = planetBody.position.y;
    const nz = planetBody.position.z;

    // Cross product 0.5 * |r_prev x r_new| = exact swept triangle area in AU^2
    const cx = prevPosAU.y * nz - prevPosAU.z * ny;
    const cy = prevPosAU.z * nx - prevPosAU.x * nz;
    const cz = prevPosAU.x * ny - prevPosAU.y * nx;
    const dA = 0.5 * Math.hypot(cx, cy, cz);
    frameSweptArea += dA;
    prevPosAU.set(nx, ny, nz);
  }

  void stepStartPos;
  simTimeYr += dtYr;
  sectorElapsedYr += dtYr;
  lastInstantArealVel = dtYr > 0 ? frameSweptArea / dtYr : 0;
  frameCounter++;

  currentSectorAreaAU2 += frameSweptArea;
  appendToActiveSector(prevPosAU, frameSweptArea);

  if (sectorElapsedYr >= sectorDurationYr) {
    sectorElapsedYr -= sectorDurationYr;
    sectorStepIdx++;
    updateSectorStatsDisplay();
    currentSectorAreaAU2 = 0;
    startNewSector(prevPosAU, sectorStepIdx);
  } else if (sweptSectors.length === 1) {
    sectorStats.count = 1;
    sectorStats.lastArea = currentSectorAreaAU2;
    const a = semiMajorAxis.value;
    const e = eccentricity.value;
    const totalArea = Math.PI * a * a * Math.sqrt(Math.max(0.0001, 1 - e * e));
    sectorStats.avgArea = currentSectorAreaAU2;
    sectorStats.theoryArea = totalArea / SECTORS_PER_ORBIT;
  }

  syncVisualsFromPhysics(dtYr);
  appendTrailPoint();
  captureAndLogState(frameCounter % 3 === 0);

  if (frameCounter - lastChartFrame >= CHART_REDRAW_INTERVAL) {
    updateChart();
    lastChartFrame = frameCounter;
  }
}

function syncVisualsFromPhysics(dtYr: number) {
  if (!planetBody || !planetRoot) return;
  const scale = getVisualScale();
  const rVis = getBodyVisualRadius();

  const sx = planetBody.position.x * scale;
  const sy = planetBody.position.y * scale;
  const sz = planetBody.position.z * scale;
  planetRoot.position.set(sx, sy, sz);

  if (dtYr > 0 && planetSphereMesh && cometNucleusHolder) {
    planetSphereMesh.rotation.y += dtYr * 3.5;
    cometNucleusHolder.rotation.y += dtYr * 2.2;
    cometNucleusHolder.rotation.x += dtYr * 1.1;
  }

  // Orient comet tail away from Sun
  if (cometTailMesh && cometTailMesh.visible) {
    tmpDir.set(sx, sy, sz);
    if (tmpDir.lengthSq() > 1e-6) {
      tmpDir.normalize();
      const targetPos = new THREE.Vector3(sx + tmpDir.x, sy + tmpDir.y, sz + tmpDir.z);
      cometTailMesh.lookAt(targetPos);
      const rAU = Math.max(0.25, planetBody.position.length());
      const tailLen = Math.min(2.4, Math.max(0.6, 1.3 / Math.sqrt(rAU)));
      cometTailMesh.scale.set(1, 1, tailLen);
    }
  }

  // Radius guide line from F1 to planet
  if (radiusLine) {
    const posAttr = radiusLine.geometry.getAttribute("position") as THREE.BufferAttribute;
    posAttr.setXYZ(0, 0, 0.03, 0);
    posAttr.setXYZ(1, sx, 0.03, sz);
    posAttr.needsUpdate = true;
  }

  // Velocity arrow
  if (velArrow) {
    tmpDir.set(planetBody.velocity.x, planetBody.velocity.y, planetBody.velocity.z);
    const vAUYr = tmpDir.length();
    velArrow.visible = showVectors.value && vAUYr > 0.01;
    if (velArrow.visible) {
      velArrow.setDirection(tmpDir.normalize());
      const len = Math.min(8.5, Math.max(rVis + 0.9, vAUYr * 0.45));
      velArrow.setLength(len, 0.55, 0.32);
    }
  }

  // Gravitational force arrow pointing toward F1 (0, 0, 0)
  if (forceArrow) {
    tmpDir.set(-planetBody.position.x, -planetBody.position.y, -planetBody.position.z);
    const rAU = tmpDir.length();
    forceArrow.visible = showVectors.value && rAU > 0.01;
    if (forceArrow.visible) {
      forceArrow.setDirection(tmpDir.normalize());
      const mu = getMu();
      const aMag = mu / (rAU * rAU);
      const len = Math.min(8.5, Math.max(rVis + 0.8, Math.sqrt(aMag) * 0.6));
      forceArrow.setLength(len, 0.55, 0.32);
    }
  }
}

function appendTrailPoint() {
  if (!planetBody || !trailLine || !trailPositions) return;
  const scale = getVisualScale();
  const x = planetBody.position.x * scale;
  const y = planetBody.position.y * scale;
  const z = planetBody.position.z * scale;

  if (trailLength < MAX_TRAIL_POINTS) {
    const idx = trailLength * 3;
    trailPositions[idx] = x;
    trailPositions[idx + 1] = y;
    trailPositions[idx + 2] = z;
    trailLength++;
  } else {
    trailPositions.copyWithin(0, 3);
    const last = (MAX_TRAIL_POINTS - 1) * 3;
    trailPositions[last] = x;
    trailPositions[last + 1] = y;
    trailPositions[last + 2] = z;
  }
  trailLine.geometry.setDrawRange(0, trailLength);
  trailLine.geometry.attributes.position!.needsUpdate = true;
}

// --- Data Logging ---
function captureAndLogState(pushLog: boolean) {
  if (!planetBody) return;

  const p = planetBody.position;
  const v = planetBody.velocity;
  const rAU = p.length();
  const vAUYr = v.length();
  const vKms = vAUYr * AU_YR_TO_KMS;
  const mu = getMu();

  const hx = p.y * v.z - p.z * v.y;
  const hy = p.z * v.x - p.x * v.z;
  const hz = p.x * v.y - p.y * v.x;
  const h = Math.hypot(hx, hy, hz);
  const specEnergy = 0.5 * vAUYr * vAUYr - mu / Math.max(1e-6, rAU);

  const a = semiMajorAxis.value;
  const e = eccentricity.value;
  const T = getTheoreticalPeriod();
  const rp = a * (1 - e);
  const ra = a * (1 + e);
  const vpKms = Math.sqrt(mu * (2 / rp - 1 / a)) * AU_YR_TO_KMS;
  const vaKms = Math.sqrt(mu * (2 / ra - 1 / a)) * AU_YR_TO_KMS;
  const theoryAreal = 0.5 * Math.sqrt(mu * a * Math.max(0.0001, 1 - e * e));
  const arealShown =
    lastInstantArealVel > 0 ? lastInstantArealVel : theoryAreal;

  liveData.tYr = simTimeYr.toFixed(3);
  liveData.orbits = (simTimeYr / T).toFixed(2);
  liveData.rAU = rAU.toFixed(3);
  liveData.vKms = vKms.toFixed(2);
  liveData.arealVel = arealShown.toFixed(4);
  liveData.periodYr = T.toFixed(3);
  liveData.rpAU = rp.toFixed(3);
  liveData.vpKms = vpKms.toFixed(2);
  liveData.raAU = ra.toFixed(3);
  liveData.vaKms = vaKms.toFixed(2);
  liveData.keplerRatio = ((T * T) / (a * a * a)).toFixed(4);
  liveData.specAngMom = h.toFixed(4);

  if (pushLog) {
    let thetaDeg = (Math.atan2(-p.z, p.x) * 180) / Math.PI;
    if (thetaDeg < 0) thetaDeg += 360;

    logs.push({
      tYr: simTimeYr,
      rAU,
      thetaDeg,
      vAUYr,
      vKms,
      arealVel: arealShown,
      accelAUYr2: lastAccelAUYr2,
      specEnergy,
      specAngMom: h,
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
    "t_yr",
    "r_AU",
    "theta_deg",
    "v_AU_per_yr",
    "v_km_per_s",
    "dA_dt_AU2_per_yr",
    "accel_AU_per_yr2",
    "specific_energy_AU2_per_yr2",
    "specific_ang_mom_AU2_per_yr",
    "semi_major_a_AU",
    "eccentricity_e",
    "star_mass_Msun",
  ];
  const rows = [
    header,
    ...logs.map((l) => [
      l.tYr.toFixed(5),
      l.rAU.toFixed(5),
      l.thetaDeg.toFixed(2),
      l.vAUYr.toFixed(5),
      l.vKms.toFixed(4),
      l.arealVel.toFixed(6),
      l.accelAUYr2.toFixed(5),
      l.specEnergy.toFixed(5),
      l.specAngMom.toFixed(6),
      semiMajorAxis.value.toFixed(3),
      eccentricity.value.toFixed(3),
      starMass.value.toFixed(2),
    ]),
  ];
  downloadCSV("keplers-laws-simulation-data.csv", rows);
}

function exportChartCSV() {
  if (selectedChartType.value === "kepler3") {
    const T = getTheoreticalPeriod();
    const rows: string[][] = [
      ["body", "a_AU", "T_yr", "log10_a", "log10_T", "T2_over_a3"],
      ...SOLAR_REFERENCE_BODIES.map((b) => [
        b.key,
        b.a.toFixed(4),
        b.T.toFixed(4),
        Math.log10(b.a).toFixed(5),
        Math.log10(b.T).toFixed(5),
        ((b.T * b.T) / (b.a * b.a * b.a)).toFixed(5),
      ]),
      [
        "current_orbit",
        semiMajorAxis.value.toFixed(4),
        T.toFixed(4),
        Math.log10(semiMajorAxis.value).toFixed(5),
        Math.log10(T).toFixed(5),
        ((T * T) / Math.pow(semiMajorAxis.value, 3)).toFixed(5),
      ],
    ];
    downloadCSV("kepler-third-law-logT-loga.csv", rows);
    return;
  }

  if (selectedChartType.value === "area") {
    const rows: string[][] = [
      ["t_yr", "dA_dt_AU2_per_yr", "r_AU"],
      ...logs.map((l) => [
        l.tYr.toFixed(5),
        l.arealVel.toFixed(6),
        l.rAU.toFixed(5),
      ]),
    ];
    downloadCSV("kepler-areal-velocity-chart.csv", rows);
    return;
  }

  const rows: string[][] = [
    ["t_yr", "v_km_per_s", "r_AU"],
    ...logs.map((l) => [
      l.tYr.toFixed(5),
      l.vKms.toFixed(4),
      l.rAU.toFixed(5),
    ]),
  ];
  downloadCSV("kepler-orbital-speed-chart.csv", rows);
}

// --- Chart.js Setup ---
function buildChartConfig(): ChartConfiguration {
  const t = ui.value;
  if (selectedChartType.value === "kepler3") {
    return {
      type: "scatter",
      data: {
        datasets: [
          {
            type: "line",
            label: t.chartTheoryLine,
            data: [],
            borderColor: "#94a3b8",
            borderDash: [6, 4],
            borderWidth: 2,
            pointRadius: 0,
          },
          {
            type: "scatter",
            label: t.chartSolarPlanets,
            data: [],
            backgroundColor: "#38bdf8",
            borderColor: "#bae6fd",
            pointRadius: 5,
          },
          {
            type: "scatter",
            label: t.chartCurrentOrbit,
            data: [],
            backgroundColor: "#fbbf24",
            borderColor: "#fef08a",
            pointRadius: 8,
            pointStyle: "star",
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
            title: { display: true, text: t.chartLogAAxis, font: { size: 11 } },
            min: -0.6,
            max: 1.4,
          },
          y: {
            type: "linear",
            title: { display: true, text: t.chartLogTAxis, font: { size: 11 } },
            min: -0.9,
            max: 2.1,
          },
        },
      },
    };
  }

  return {
    type: "line",
    data: {
      datasets: [
        {
          label:
            selectedChartType.value === "speed"
              ? t.chartSpeedDataset
              : t.chartArealDataset,
          data: [],
          borderColor:
            selectedChartType.value === "speed" ? "#10b981" : "#f59e0b",
          backgroundColor:
            selectedChartType.value === "speed"
              ? "rgba(16, 185, 129, 0.14)"
              : "rgba(245, 158, 11, 0.14)",
          borderWidth: 2,
          pointRadius: 0,
          fill: true,
          yAxisID: "y",
        },
        {
          label: t.chartDistDataset,
          data: [],
          borderColor: "#38bdf8",
          borderWidth: 1.6,
          borderDash: [4, 3],
          pointRadius: 0,
          fill: false,
          yAxisID: "y1",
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
          position: "left",
          title: {
            display: true,
            text:
              selectedChartType.value === "speed"
                ? t.chartSpeedDataset
                : t.chartArealDataset,
            font: { size: 10 },
          },
          min: 0,
        },
        y1: {
          type: "linear",
          position: "right",
          grid: { drawOnChartArea: false },
          title: {
            display: true,
            text: t.chartDistDataset,
            font: { size: 10 },
          },
          min: 0,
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
  const t = ui.value;

  if (selectedChartType.value === "kepler3") {
    const logOffset = -0.5 * Math.log10(starMass.value);
    const linePts = [
      { x: -0.55, y: 1.5 * -0.55 + logOffset },
      { x: 1.35, y: 1.5 * 1.35 + logOffset },
    ];
    const solarPts = SOLAR_REFERENCE_BODIES.map((b) => ({
      x: Math.log10(b.a),
      y: Math.log10(b.T),
    }));
    const T = getTheoreticalPeriod();
    const curPt = [
      {
        x: Math.log10(semiMajorAxis.value),
        y: Math.log10(T),
      },
    ];

    chartInstance.data.datasets[0]!.label = t.chartTheoryLine;
    chartInstance.data.datasets[0]!.data = linePts;
    chartInstance.data.datasets[1]!.label = t.chartSolarPlanets;
    chartInstance.data.datasets[1]!.data = solarPts;
    chartInstance.data.datasets[2]!.label = t.chartCurrentOrbit;
    chartInstance.data.datasets[2]!.data = curPt;
    chartInstance.update("none");
    return;
  }

  const maxPts = 220;
  const stride = Math.max(1, Math.floor(logs.length / maxPts));
  const primaryData: { x: number; y: number }[] = [];
  const radiusData: { x: number; y: number }[] = [];

  for (let i = 0; i < logs.length; i += stride) {
    const entry = logs[i]!;
    primaryData.push({
      x: entry.tYr,
      y:
        selectedChartType.value === "speed"
          ? entry.vKms
          : entry.arealVel,
    });
    radiusData.push({
      x: entry.tYr,
      y: entry.rAU,
    });
  }

  chartInstance.data.datasets[0]!.label =
    selectedChartType.value === "speed"
      ? t.chartSpeedDataset
      : t.chartArealDataset;
  chartInstance.data.datasets[0]!.data = primaryData;
  chartInstance.data.datasets[1]!.label = t.chartDistDataset;
  chartInstance.data.datasets[1]!.data = radiusData;

  if (selectedChartType.value === "area") {
    const maxY = Math.max(
      1,
      ...primaryData.map((p) => p.y * 1.45)
    );
    if (chartInstance.options.scales?.y) {
      chartInstance.options.scales.y.suggestedMax = maxY;
    }
  }

  chartInstance.update("none");
}

function onChartTypeChange() {
  initChart();
  updateChart();
}

// --- Controls & Actions ---
function applyPreset(preset: PresetKey) {
  selectedPreset.value = preset;
  const refBody = SOLAR_REFERENCE_BODIES.find((b) => b.key === preset);
  if (preset === "comet") {
    semiMajorAxis.value = 2.4;
    eccentricity.value = 0.7;
    starMass.value = 1.0;
    simRateYrPerSec.value = 0.9;
  } else if (refBody) {
    semiMajorAxis.value = refBody.a;
    eccentricity.value = refBody.e;
    starMass.value = 1.0;
    if (preset === "halley") {
      simRateYrPerSec.value = 12.0;
    } else if (preset === "mercury") {
      simRateYrPerSec.value = 0.25;
    } else if (preset === "venus") {
      simRateYrPerSec.value = 0.35;
    } else if (preset === "earth") {
      simRateYrPerSec.value = 0.45;
    } else {
      simRateYrPerSec.value = 0.75;
    }
  }
  resetSimulation(true);
  resetCameraView();
}

function onOrbitParamInput() {
  selectedPreset.value = "custom";
  resetSimulation(false);
}

function resetSimulation(keepRunning = true) {
  clearLogs();
  initPhysics();
  rebuildOrbitGuides();
  rebuildReferenceOrbits();
  syncBodyAppearance();
  syncVisualsFromPhysics(0);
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

function toggleSectors() {
  showSectors.value = !showSectors.value;
  syncSectorVisibility();
}
function syncSectorVisibility() {
  for (const s of sweptSectors) {
    s.mesh.visible = showSectors.value;
    s.borderLine.visible = showSectors.value;
  }
}

function toggleVectors() {
  showVectors.value = !showVectors.value;
  syncVectorVisibility();
}
function syncVectorVisibility() {
  if (velArrow) velArrow.visible = showVectors.value;
  if (forceArrow) forceArrow.visible = showVectors.value;
}

function toggleGuides() {
  showGuides.value = !showGuides.value;
  syncGuideVisibility();
}
function syncGuideVisibility() {
  if (guideGroup) guideGroup.visible = showGuides.value;
}

function syncRefOrbitVisibility() {
  if (refOrbitsGroup) refOrbitsGroup.visible = showRefOrbits.value;
}

function resetCameraView() {
  if (!camera || !controls) return;
  const a = semiMajorAxis.value;
  const e = eccentricity.value;
  const c = a * e;
  const scale = getVisualScale();

  const targetX = -c * scale * 0.55;
  const orbitSpan = Math.max(12, a * scale * 2.15);
  const aspect = camera.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;

  const baseDist = orbitSpan * 0.95;
  const finalDist = Math.min(controls.maxDistance * 0.9, baseDist * aspectScale);

  controls.target.set(targetX, 0, 0);
  camera.position.set(targetX, finalDist * 0.78, finalDist * 0.88);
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
  if (selectedChartType.value === "kepler3") {
    if (scales?.x && "title" in scales.x && scales.x.title) {
      scales.x.title.text = t.chartLogAAxis;
    }
    if (scales?.y && "title" in scales.y && scales.y.title) {
      scales.y.title.text = t.chartLogTAxis;
    }
  } else {
    if (scales?.x && "title" in scales.x && scales.x.title) {
      scales.x.title.text = t.chartTimeAxis;
    }
    if (scales?.y && "title" in scales.y && scales.y.title) {
      scales.y.title.text =
        selectedChartType.value === "speed"
          ? t.chartSpeedDataset
          : t.chartArealDataset;
    }
    if (scales?.y1 && "title" in scales.y1 && scales.y1.title) {
      scales.y1.title.text = t.chartDistDataset;
    }
  }
  updateChart();
});

// --- Main Render Loop ---
function animate() {
  animationFrameId = requestAnimationFrame(animate);

  if (isRunning.value) {
    stepSimulation();
  }

  for (const prop of ambientProps) {
    if (prop.orbitSpeed > 0) {
      prop.angle += prop.orbitSpeed * FIXED_FRAME_DT;
      prop.object.position.set(
        Math.cos(prop.angle) * prop.radius,
        prop.height,
        Math.sin(prop.angle) * prop.radius
      );
    }
    if (prop.spinSpeed > 0) {
      prop.object.rotateOnAxis(prop.spinAxis, prop.spinSpeed * FIXED_FRAME_DT);
    }
  }

  if (sunCorona) {
    const pulse = 1 + 0.04 * Math.sin(performance.now() * 0.003);
    const starScale = Math.cbrt(starMass.value);
    sunCorona.scale.setScalar(starScale * pulse);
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
