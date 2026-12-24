<template>
  <div
    class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-100 text-base-content select-none"
    :class="{ 'cursor-col-resize': isDragging }"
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

      <!-- Asset Loading Overlay -->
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

      <!-- Unified Top Overlay Bar: HUD + Quick View & Utility Controls -->
      <div
        class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
      >
        <!-- Compact Live HUD -->
        <div
          class="rounded-xl bg-slate-900/75 text-white backdrop-blur-sm px-2.5 py-2 sm:px-4 sm:py-3 font-mono text-[10px] sm:text-xs shadow-lg border border-white/10 space-y-0.5 max-w-[60%] sm:max-w-none sm:min-w-[215px]"
        >
          <div class="flex items-center justify-between gap-2 sm:gap-3 mb-0.5 sm:mb-1">
            <span class="font-bold text-sky-300 tracking-wide truncate font-sans text-xs sm:text-sm">{{ ui.hudTitle }}</span>
            <span
              class="badge badge-xs border-0 font-sans font-semibold shrink-0 hidden sm:inline-flex"
              :class="regimeBadgeClass"
            >
              {{ regimeLabel }}
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudTime }}</span>
            <span>{{ simulationTime.toFixed(2) }} s</span>
          </div>
          <div class="hidden sm:flex justify-between gap-4">
            <span class="text-slate-300">{{ ui.hudSourceX }}</span>
            <span>{{ sourcePos.x.toFixed(1) }} m</span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4">
            <span class="text-slate-300">{{ ui.hudMach }}</span>
            <span :class="machNumber >= 1 ? 'text-rose-300 font-bold' : ''">
              {{ machNumber.toFixed(2) }}
            </span>
          </div>
          <div class="flex justify-between gap-2 sm:gap-4 pt-0.5 border-t border-white/10">
            <span class="text-slate-300">{{ ui.hudObsFreq }}</span>
            <span class="text-amber-300 font-bold">
              {{
                isShockAtObserver
                  ? ui.shockBadge
                  : observedFreq !== null
                    ? observedFreq.toFixed(2) + " Hz"
                    : "---"
              }}
            </span>
          </div>
        </div>

        <!-- View & Utility Controls -->
        <div
          class="pointer-events-auto flex items-center gap-1 sm:gap-1.5 flex-wrap justify-end"
        >
          <button
            @click="setCameraView('perspective')"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur border"
            :class="
              cameraMode === 'perspective'
                ? 'btn-primary border-primary'
                : 'bg-base-100/80 border-base-300 hover:bg-base-200'
            "
            :title="ui.view3dTitle"
          >
            <Icon name="lucide:box" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.view3d }}</span>
          </button>
          <button
            @click="setCameraView('top')"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur border"
            :class="
              cameraMode === 'top'
                ? 'btn-primary border-primary'
                : 'bg-base-100/80 border-base-300 hover:bg-base-200'
            "
            :title="ui.viewTopTitle"
          >
            <Icon name="lucide:scan" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.viewTop }}</span>
          </button>
          <button
            @click="setCameraView('follow')"
            class="btn btn-xs sm:btn-sm rounded-full shadow backdrop-blur border"
            :class="
              cameraMode === 'follow'
                ? 'btn-primary border-primary'
                : 'bg-base-100/80 border-base-300 hover:bg-base-200'
            "
            :title="ui.viewFollowTitle"
          >
            <Icon name="lucide:video" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span class="hidden sm:inline">{{ ui.viewFollow }}</span>
          </button>
          <button
            @click="toggleAudio"
            class="btn btn-circle btn-xs sm:btn-sm shadow backdrop-blur border"
            :class="
              audioEnabled
                ? 'btn-accent border-accent'
                : 'bg-base-100/80 border-base-300 hover:bg-base-200'
            "
            :title="audioEnabled ? ui.muteSiren : ui.enableSiren"
          >
            <Icon
              :name="audioEnabled ? 'lucide:volume-2' : 'lucide:volume-x'"
              class="h-3.5 w-3.5 sm:h-4 sm:w-4"
            />
          </button>
          <button
            @click="showHelpModal = true"
            class="btn btn-circle btn-xs sm:btn-sm shadow backdrop-blur bg-base-100/80 border border-base-300 hover:bg-base-200 text-primary"
            :title="ui.physicsExplanation"
          >
            <Icon name="lucide:help-circle" class="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
        </div>
      </div>

      <!-- Unified Bottom Overlay Bar: Fallback Notice + Legend Pill -->
      <div
        class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
      >
        <!-- Asset Fallback Notice -->
        <div
          v-if="assetLoadError"
          class="pointer-events-auto alert alert-warning py-1.5 px-2.5 sm:py-2 sm:px-3 text-[11px] sm:text-xs max-w-sm shadow"
        >
          <Icon name="lucide:alert-triangle" class="h-4 w-4 shrink-0" />
          <span>{{ ui.assetFallback }}</span>
        </div>

        <!-- Legend Pill -->
        <div
          class="hidden md:flex items-center gap-3 sm:mx-auto rounded-full bg-slate-900/65 text-white/90 backdrop-blur-sm px-4 py-1.5 text-[11px] border border-white/10 shadow"
        >
          <span class="flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block"></span>
            {{ ui.legendWavefronts }}
          </span>
          <span class="flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block"></span>
            {{ ui.legendReceiverHit }}
          </span>
          <span class="flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 rounded-full bg-sky-400 inline-block"></span>
            {{ ui.legendVelocity }}
          </span>
          <span v-if="machNumber >= 1" class="flex items-center gap-1.5 text-rose-300 font-semibold">
            <span class="w-2.5 h-2.5 rounded-full bg-rose-400 inline-block"></span>
            {{ ui.legendMachCone }}
          </span>
        </div>
      </div>

      <!-- Physics Help Modal -->
      <dialog class="modal" :class="{ 'modal-open': showHelpModal }">
        <div
          class="modal-box w-[94vw] max-w-2xl p-4 sm:p-6 bg-base-100 border border-base-300 text-base-content select-text"
        >
          <h3 class="font-bold text-2xl mb-4 flex items-center gap-2">
            <Icon name="lucide:graduation-cap" class="text-primary h-7 w-7" />
            {{ ui.modalTitle }}
          </h3>

          <div
            class="space-y-4 text-sm leading-relaxed overflow-y-auto max-h-[68dvh] pr-2"
          >
            <template v-if="isZh">
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. 波前壓縮與拉伸
                </h4>
                <p>
                  沿筆直公路行駛的救護車以波源頻率
                  <MathLatex formula="f_s" /> 週期性地發出聲波波前。每個圓形波前都從發射位置以聲速
                  <MathLatex formula="c" /> 向外擴散：
                </p>
                <ul class="list-disc ml-6 mt-2 space-y-1">
                  <li>
                    <strong>波源前方：</strong> 波前彼此擠密
                    （<MathLatex formula="\lambda_- = \frac{c - v_s}{f_s}" />），
                    使偵測到的音調變高。
                  </li>
                  <li>
                    <strong>波源後方：</strong> 波前彼此拉開
                    （<MathLatex formula="\lambda_+ = \frac{c + v_s}{f_s}" />），
                    使偵測到的音調變低。
                  </li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. 偏軸（二維路邊）都卜勒公式
                </h4>
                <p>
                  由於觀察者與麥克風位在距離公路垂直距離
                  <MathLatex formula="d_\perp" /> 處，只有朝向接收器的
                  <strong>徑向速度分量</strong>
                  <MathLatex formula="v_r = \vec{v}_s \cdot \hat{u}_{s \to o}" />
                  會決定頻率偏移：
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="f_o = f_s \left( \frac{c}{c - v_r} \right), \quad v_r = v_s \cos\theta = \frac{v_s (x_o - x_s)}{\sqrt{(x_o - x_s)^2 + d_\perp^2}}"
                    :inline="false"
                  />
                </div>
                <p>
                  當波源正對觀察者經過時（<MathLatex formula="x_s = x_o" />），
                  <MathLatex formula="f_o" /> 會平滑地通過 <MathLatex formula="f_s" />，
                  並帶有聲波傳播延遲
                  <MathLatex formula="\Delta t = d / c" />。
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. 馬赫數與音爆
                </h4>
                <p>
                  馬赫數為波源速率與聲速的比值，
                  <MathLatex formula="M = |v_s| / c" />。當
                  <MathLatex formula="M \ge 1" /> 時，車輛超越自身發出的波前，
                  波前疊加形成圓錐形震波，其半頂角滿足：
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="\sin\alpha = \frac{c}{|v_s|} = \frac{1}{M}"
                    :inline="false"
                  />
                </div>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">4. 控制說明</h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>波源速度 (v<sub>s</sub>)：</strong> 正值由左向右 (+X) 移動，負值由右向左 (-X) 移動。超過
                    <MathLatex formula="\pm c" /> 時將即時顯示馬赫錐。
                  </li>
                  <li>
                    <strong>波源頻率 (f<sub>s</sub>)：</strong> 控制新波前圓環的發射頻率。
                  </li>
                  <li>
                    <strong>聲速 (c)：</strong> 調整介質中的聲波傳播速率（預設為 20 °C 乾燥空氣 343 m/s）。
                  </li>
                  <li>
                    <strong>觀察者偏移距離 (d<sub>⊥</sub>)：</strong> 沿垂直於公路方向移動候車亭、觀察者與麥克風。
                  </li>
                  <li>
                    <strong>俯視圖與音效：</strong> 切換至俯視視角可清晰觀察波前間距，或開啟音效切換以聆聽音調變化的警笛聲。
                  </li>
                </ul>
              </section>
            </template>
            <template v-else>
              <section>
                <h4 class="font-bold text-lg text-secondary">
                  1. Wavefront Compression &amp; Stretching
                </h4>
                <p>
                  An ambulance moving along a straight highway emits acoustic
                  wavefronts periodically at source frequency
                  <MathLatex formula="f_s" />. Each circular wavefront expands
                  outward at the speed of sound <MathLatex formula="c" /> from the
                  point where it was emitted:
                </p>
                <ul class="list-disc ml-6 mt-2 space-y-1">
                  <li>
                    <strong>Ahead of the source:</strong> Wavefronts crowd together
                    (<MathLatex formula="\lambda_- = \frac{c - v_s}{f_s}" />),
                    raising the detected pitch.
                  </li>
                  <li>
                    <strong>Behind the source:</strong> Wavefronts spread apart
                    (<MathLatex formula="\lambda_+ = \frac{c + v_s}{f_s}" />),
                    lowering the detected pitch.
                  </li>
                </ul>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  2. Off-Axis (2D Roadside) Doppler Formula
                </h4>
                <p>
                  Because the listener and microphone stand at a perpendicular
                  distance <MathLatex formula="d_\perp" /> beside the road, only
                  the <strong>radial velocity component</strong>
                  <MathLatex formula="v_r = \vec{v}_s \cdot \hat{u}_{s \to o}" />
                  toward the receiver determines the frequency shift:
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="f_o = f_s \left( \frac{c}{c - v_r} \right), \quad v_r = v_s \cos\theta = \frac{v_s (x_o - x_s)}{\sqrt{(x_o - x_s)^2 + d_\perp^2}}"
                    :inline="false"
                  />
                </div>
                <p>
                  Notice how <MathLatex formula="f_o" /> transitions smoothly
                  through <MathLatex formula="f_s" /> when the source passes
                  directly opposite the observer (<MathLatex formula="x_s = x_o" />),
                  delayed by the sound travel time
                  <MathLatex formula="\Delta t = d / c" />.
                </p>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">
                  3. Mach Number &amp; Sonic Boom
                </h4>
                <p>
                  The Mach number is the ratio of source speed to the speed of
                  sound, <MathLatex formula="M = |v_s| / c" />. When
                  <MathLatex formula="M \ge 1" />, the vehicle outruns its own
                  wavefronts, piling them into a conical shock wave whose half-angle
                  satisfies:
                </p>
                <div
                  class="bg-base-200 p-3 rounded-lg font-mono text-center my-2 overflow-x-auto"
                >
                  <MathLatex
                    formula="\sin\alpha = \frac{c}{|v_s|} = \frac{1}{M}"
                    :inline="false"
                  />
                </div>
              </section>

              <section>
                <h4 class="font-bold text-lg text-secondary">4. Controls Guide</h4>
                <ul class="list-disc ml-6 space-y-1.5">
                  <li>
                    <strong>Source Velocity (v<sub>s</sub>):</strong> Positive
                    moves left-to-right (+X); negative moves right-to-left (-X).
                    Values beyond <MathLatex formula="\pm c" /> trigger a live
                    Mach cone.
                  </li>
                  <li>
                    <strong>Source Frequency (f<sub>s</sub>):</strong> Controls
                    the emission rate of new wavefront rings.
                  </li>
                  <li>
                    <strong>Speed of Sound (c):</strong> Adjust the propagation
                    speed in the medium (default 343 m/s for dry air at 20 °C).
                  </li>
                  <li>
                    <strong>Observer Offset (d<sub>⊥</sub>):</strong> Moves the
                    bus shelter, listener, and microphone perpendicular to the
                    highway.
                  </li>
                  <li>
                    <strong>Top View &amp; Audio:</strong> Switch to Top view to
                    inspect wavefront spacing cleanly, or unmute the audio toggle
                    to hear a pitch-mapped siren.
                  </li>
                </ul>
              </section>
            </template>

            <section class="pt-3 border-t border-base-300">
              <h4
                class="font-bold text-sm text-base-content/80 mb-1 flex items-center gap-1.5"
              >
                <Icon name="lucide:box" class="h-4 w-4 text-primary" />
                {{ ui.creditsTitle }}
              </h4>
              <p class="text-xs opacity-75">
                {{ ui.creditsPrefix }}
                <a
                  href="https://polyfork.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link link-primary"
                  >Polyfork</a
                >
                under CC BY 4.0:
                <a
                  href="https://polyfork.dev/asset/ambulance-van-29919a"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link"
                  >Ambulance Van</a
                >,
                <a
                  href="https://polyfork.dev/asset/bus-shelter-f786b4"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link"
                  >Bus Shelter</a
                >,
                <a
                  href="https://polyfork.dev/asset/vintage-microphone-stand-c5ba82"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link"
                  >Vintage Microphone Stand</a
                >,
                <a
                  href="https://polyfork.dev/asset/traveller-92f20c"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link"
                  >Traveller</a
                >,
                <a
                  href="https://polyfork.dev/asset/granite-plaza-bench-bd4b97"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link"
                  >Granite Plaza Bench</a
                >,
                <a
                  href="https://polyfork.dev/asset/traffic-cone-33e81e"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link"
                  >Traffic Cone</a
                >,
                <a
                  href="https://polyfork.dev/asset/guardrail-d3bd42"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link"
                  >Guardrail</a
                >,
                <a
                  href="https://polyfork.dev/asset/street-lamp-136745"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link"
                  >Street Lamp</a
                >,
                <a
                  href="https://polyfork.dev/asset/pine-tree-3ea075"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="link"
                  >Pine Tree</a
                >.
              </p>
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

    <!-- Resizer Handle (Desktop only) -->
    <div
      class="hidden lg:flex w-2 h-full cursor-col-resize bg-base-300 hover:bg-primary transition-colors z-10 items-center justify-center shrink-0"
      @mousedown="startResize"
    >
      <div class="h-8 w-1 bg-base-content/20 rounded-full"></div>
    </div>

    <!-- Right (Desktop) / Bottom (Mobile): Sidebar / Tabbed Controls -->
    <div
      class="flex flex-col w-full lg:h-full lg:w-[var(--sidebar-w)] lg:min-w-[260px] bg-base-200 lg:border-l border-t lg:border-t-0 border-base-300 shadow-xl z-20 shrink-0"
      :style="{ '--sidebar-w': sidebarWidth + 'px' }"
    >
      <div
        class="p-3 sm:p-4 border-b border-base-300 font-bold text-base sm:text-lg bg-base-100 flex justify-between items-center"
      >
        <div class="flex items-center gap-2">
          <Icon name="lucide:waves" class="h-5 w-5 text-primary" />
          <span>{{ ui.sidebarTitle }}</span>
        </div>
        <button
          class="btn btn-ghost btn-sm lg:btn-xs btn-circle"
          :title="ui.physicsExplanation"
          @click.stop="showHelpModal = true"
        >
          <Icon name="lucide:book-open" class="h-4 w-4" />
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

      <div class="flex-grow lg:overflow-y-auto p-2 sm:p-3 lg:p-2 space-y-2 select-text">
        <!-- Panel 1: Control Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 border border-base-300 rounded-box"
          :class="activeMobileTab === 'control' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-md font-medium items-center gap-2">
            <Icon name="lucide:sliders-horizontal" class="h-4 w-4 text-primary" />
            {{ ui.controlPanel }}
          </div>
          <div class="collapse-content space-y-3 pt-3 lg:pt-1">
            <!-- Quick Scenario Presets -->
            <div class="grid grid-cols-3 gap-1.5">
              <button
                class="btn btn-xs h-7 lg:h-6 min-h-0 btn-outline"
                @click="applyPreset('subsonic')"
              >
                {{ ui.presetSubsonic }}
              </button>
              <button
                class="btn btn-xs h-7 lg:h-6 min-h-0 btn-outline btn-warning"
                @click="applyPreset('mach1')"
              >
                {{ ui.presetMach1 }}
              </button>
              <button
                class="btn btn-xs h-7 lg:h-6 min-h-0 btn-outline btn-error"
                @click="applyPreset('supersonic')"
              >
                {{ ui.presetSupersonic }}
              </button>
            </div>

            <!-- Source Velocity -->
            <div class="form-control w-full">
              <label class="label py-1">
                <span class="label-text text-xs">{{ ui.sourceVelocity }} (v<sub>s</sub>)</span>
                <span class="label-text-alt font-mono text-xs">
                  {{ params.velocity }} m/s
                </span>
              </label>
              <input
                type="range"
                min="-450"
                max="450"
                step="5"
                v-model.number="params.velocity"
                class="range range-sm lg:range-xs range-primary"
                @change="onDirectionParamChange"
              />
              <div class="flex justify-between text-[10px] opacity-50 px-0.5 mt-0.5 font-mono">
                <span>-450</span>
                <span>0</span>
                <span>+450</span>
              </div>
            </div>

            <!-- Source Frequency -->
            <div class="form-control w-full">
              <label class="label py-1">
                <span class="label-text text-xs">{{ ui.sourceFrequency }} (f<sub>s</sub>)</span>
                <span class="label-text-alt font-mono text-xs">
                  {{ params.frequency }} Hz
                </span>
              </label>
              <input
                type="range"
                min="4"
                max="40"
                step="1"
                v-model.number="params.frequency"
                class="range range-sm lg:range-xs range-secondary"
              />
            </div>

            <!-- Speed of Sound -->
            <div class="form-control w-full">
              <label class="label py-1">
                <span class="label-text text-xs">{{ ui.speedOfSound }} (c)</span>
                <span class="label-text-alt font-mono text-xs">
                  {{ params.speedOfSound }} m/s
                </span>
              </label>
              <input
                type="range"
                min="120"
                max="500"
                step="1"
                v-model.number="params.speedOfSound"
                class="range range-sm lg:range-xs range-accent"
              />
            </div>

            <!-- Observer Perpendicular Offset -->
            <div class="form-control w-full">
              <label class="label py-1">
                <span class="label-text text-xs">{{ ui.observerOffset }} (d<sub>⊥</sub>)</span>
                <span class="label-text-alt font-mono text-xs">
                  {{ params.observerOffset }} m
                </span>
              </label>
              <input
                type="range"
                min="6"
                max="40"
                step="1"
                v-model.number="params.observerOffset"
                class="range range-sm lg:range-xs"
                @input="updateObserverPosition"
              />
            </div>

            <!-- Playback Time Scale -->
            <div class="form-control w-full">
              <label class="label py-1">
                <span class="label-text text-xs">{{ ui.playbackSpeed }}</span>
                <span class="label-text-alt font-mono text-xs">
                  {{ params.timeScale }}×
                </span>
              </label>
              <select
                v-model.number="params.timeScale"
                class="select select-bordered select-sm lg:select-xs w-full"
              >
                <option :value="0.1">{{ ui.speedUltraSlow }}</option>
                <option :value="0.25">{{ ui.speedRecommended }}</option>
                <option :value="0.5">{{ ui.speedSlow }}</option>
                <option :value="1">{{ ui.speedRealTime }}</option>
              </select>
            </div>

            <!-- Visual Cue Toggles -->
            <div class="flex items-center justify-between gap-2 pt-1 text-xs">
              <label class="label cursor-pointer gap-1.5 py-0">
                <input
                  type="checkbox"
                  v-model="showVectors"
                  class="checkbox checkbox-xs checkbox-primary"
                />
                <span>{{ ui.toggleVectors }}</span>
              </label>
              <label class="label cursor-pointer gap-1.5 py-0">
                <input
                  type="checkbox"
                  v-model="showMachCone"
                  class="checkbox checkbox-xs checkbox-error"
                />
                <span>{{ ui.toggleMachCone }}</span>
              </label>
              <label class="label cursor-pointer gap-1.5 py-0">
                <input
                  type="checkbox"
                  v-model="autoLoop"
                  class="checkbox checkbox-xs checkbox-accent"
                />
                <span>{{ ui.toggleLoop }}</span>
              </label>
            </div>

            <!-- Theoretical Extremes Preview -->
            <div
              class="rounded-lg bg-base-200 p-2.5 text-[11px] space-y-1 font-mono"
            >
              <div class="flex justify-between">
                <span class="opacity-70 font-sans">{{ ui.maxApproach }}</span>
                <span class="text-success font-bold">
                  {{
                    Math.abs(params.velocity) >= params.speedOfSound
                      ? ui.shockInfinity
                      : theoreticalMaxFreq.toFixed(1) + " Hz"
                  }}
                </span>
              </div>
              <div class="flex justify-between">
                <span class="opacity-70 font-sans">{{ ui.minRecede }}</span>
                <span class="text-info font-bold">
                  {{ theoreticalMinFreq.toFixed(1) }} Hz
                </span>
              </div>
              <div v-if="machNumber >= 1" class="flex justify-between">
                <span class="opacity-70 font-sans">{{ ui.machAngle }}</span>
                <span class="text-error font-bold">
                  {{ machAngleDeg.toFixed(1) }}°
                </span>
              </div>
            </div>

            <!-- Action Buttons -->
            <div class="flex gap-2 pt-1">
              <button class="btn btn-primary btn-sm flex-1" @click="toggleSimulation">
                <Icon
                  :name="
                    isPlaying
                      ? 'lucide:pause'
                      : isFinished
                        ? 'lucide:rotate-ccw'
                        : 'lucide:play'
                  "
                  class="h-4 w-4"
                />
                {{ isPlaying ? ui.pause : isFinished ? ui.restart : ui.start }}
              </button>
              <button
                class="btn btn-outline btn-error btn-sm"
                @click="resetSimulation"
              >
                <Icon name="lucide:rotate-ccw" class="h-4 w-4" />
                {{ ui.restart }}
              </button>
            </div>
          </div>
        </div>

        <!-- Panel 2: Chart Panel (Analysis Charts — Live Real-Time) -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 border border-base-300 rounded-box"
          :class="activeMobileTab === 'chart' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-md font-medium items-center gap-2">
            <Icon name="lucide:line-chart" class="h-4 w-4 text-secondary" />
            {{ ui.analysisCharts }}
          </div>
          <div class="collapse-content space-y-2 pt-3 lg:pt-1">
            <div class="form-control w-full">
              <label class="label py-0.5">
                <span class="label-text text-xs opacity-75">{{ ui.plotVariable }}</span>
              </label>
              <select
                v-model="selectedChart"
                class="select select-bordered select-sm lg:select-xs w-full"
              >
                <option value="freq_time">{{ ui.chartOptFreqTime }}</option>
                <option value="radial_vel">{{ ui.chartOptRadialVel }}</option>
                <option value="wavelength">{{ ui.chartOptWavelength }}</option>
                <option value="freq_pos">{{ ui.chartOptFreqPos }}</option>
              </select>
            </div>

            <div
              class="h-60 sm:h-64 lg:h-52 w-full bg-base-100 rounded border border-base-200 p-1 relative"
            >
              <canvas ref="chartCanvasRef"></canvas>
            </div>

            <div class="flex items-center justify-between gap-2 text-[10px] opacity-65">
              <span>{{ ui.liveUpdate }} ({{ chartPointCount }} {{ ui.pts }})</span>
              <span v-if="isPlaying" class="text-success font-medium">● {{ ui.streaming }}</span>
            </div>

            <button
              class="btn btn-sm lg:btn-xs btn-outline w-full"
              :disabled="chartPointCount === 0"
              @click="exportChartCSV"
            >
              <Icon name="lucide:download" class="h-3.5 w-3.5" />
              {{ ui.exportChartCsv }}
            </button>
          </div>
        </div>

        <!-- Panel 3: Live Data Panel -->
        <div
          class="collapse collapse-open lg:collapse-arrow bg-base-100 border border-base-300 rounded-box"
          :class="activeMobileTab === 'data' ? 'block' : 'hidden lg:block'"
        >
          <input type="checkbox" checked class="hidden lg:block" />
          <div class="collapse-title hidden lg:flex text-md font-medium items-center gap-2">
            <Icon name="lucide:activity" class="h-4 w-4 text-accent" />
            {{ ui.liveData }}
          </div>
          <div class="collapse-content space-y-2 pt-3 lg:pt-1">
            <div class="overflow-x-auto">
              <table class="table table-xs w-full">
                <tbody>
                  <tr>
                    <th class="font-medium opacity-75">{{ ui.tableTime }}</th>
                    <td class="font-mono text-right">
                      {{ simulationTime.toFixed(3) }} s
                    </td>
                  </tr>
                  <tr>
                    <th class="font-medium opacity-75">{{ ui.tableSourcePos }} (x<sub>s</sub>)</th>
                    <td class="font-mono text-right">
                      {{ sourcePos.x.toFixed(2) }} m
                    </td>
                  </tr>
                  <tr>
                    <th class="font-medium opacity-75">{{ ui.tableDistance }}</th>
                    <td class="font-mono text-right">
                      {{ currentDistance.toFixed(2) }} m
                    </td>
                  </tr>
                  <tr>
                    <th class="font-medium opacity-75">{{ ui.tableRadialVel }} (v<sub>r</sub>)</th>
                    <td class="font-mono text-right">
                      {{ radialVelocity.toFixed(2) }} m/s
                    </td>
                  </tr>
                  <tr>
                    <th class="font-medium opacity-75">{{ ui.tableMach }}</th>
                    <td
                      class="font-mono text-right"
                      :class="machNumber >= 1 ? 'text-error font-bold' : ''"
                    >
                      {{ machNumber.toFixed(3) }}
                    </td>
                  </tr>
                  <tr>
                    <th class="font-medium opacity-75">{{ ui.tableObsFreq }} (f<sub>o</sub>)</th>
                    <td class="font-mono text-right text-primary font-bold">
                      {{
                        isShockAtObserver
                          ? ui.shockBadge
                          : observedFreq !== null
                            ? observedFreq.toFixed(2) + " Hz"
                            : "---"
                      }}
                    </td>
                  </tr>
                  <tr>
                    <th class="font-medium opacity-75">{{ ui.tableFreqShift }}</th>
                    <td
                      class="font-mono text-right font-semibold"
                      :class="
                        observedFreq === null
                          ? ''
                          : observedFreq >= params.frequency
                            ? 'text-success'
                            : 'text-info'
                      "
                    >
                      {{
                        observedFreq !== null && !isShockAtObserver
                          ? (observedFreq - params.frequency >= 0 ? "+" : "") +
                            (observedFreq - params.frequency).toFixed(2) +
                            " Hz"
                          : "---"
                      }}
                    </td>
                  </tr>
                  <tr>
                    <th class="font-medium opacity-75">{{ ui.tableApparentLambda }} (c/f<sub>o</sub>)</th>
                    <td class="font-mono text-right">
                      {{
                        observedWavelength !== null
                          ? observedWavelength.toFixed(2) + " m"
                          : "---"
                      }}
                    </td>
                  </tr>
                  <tr>
                    <th class="font-medium opacity-75">{{ ui.tableActiveWaves }}</th>
                    <td class="font-mono text-right">{{ activeWaveCount }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <button
              class="btn btn-sm btn-block btn-ghost border border-base-300 mt-2"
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
  nextTick,
  onMounted,
  onBeforeUnmount,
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
        loadingAssets: "正在載入低多邊形 3D 資產...",
        assetFallback: "部分 3D 模型載入失敗，已使用備用幾何體。",
        hudTitle: "都卜勒效應",
        hudTime: "時間：",
        hudSourceX: "波源位置 x：",
        hudMach: "馬赫數 M：",
        hudObsFreq: "f₀（觀察）：",
        shockBadge: "震波",
        legendWavefronts: "波前",
        legendReceiverHit: "到達接收器",
        legendVelocity: "速度向量",
        legendMachCone: "馬赫錐",
        view3d: "3D",
        view3dTitle: "3D 透視視角",
        viewTop: "俯視",
        viewTopTitle: "俯視波前視角",
        viewFollow: "跟隨",
        viewFollowTitle: "跟隨移動波源",
        muteSiren: "靜音合成警笛",
        enableSiren: "開啟合成警笛",
        physicsExplanation: "物理概念說明",
        modalTitle: "物理概念：都卜勒效應",
        creditsTitle: "3D 資產致謝 (CC BY 4.0)",
        creditsPrefix: "低多邊形模型由",
        gotIt: "了解！",
        close: "關閉",
        sidebarTitle: "都卜勒實驗室",
        tabControl: "控制",
        tabChart: "圖表",
        tabData: "數據",
        controlPanel: "控制面板",
        presetSubsonic: "次音速",
        presetMach1: "馬赫 1.0",
        presetSupersonic: "馬赫 1.25",
        sourceVelocity: "波源速度",
        sourceFrequency: "波源頻率",
        speedOfSound: "聲速",
        observerOffset: "觀察者偏移距離",
        playbackSpeed: "播放速度",
        speedUltraSlow: "0.1×（極慢）",
        speedRecommended: "0.25×（建議）",
        speedSlow: "0.5×（慢速）",
        speedRealTime: "1.0×（即時）",
        toggleVectors: "向量",
        toggleMachCone: "馬赫錐",
        toggleLoop: "循環",
        maxApproach: "最大接近 f₀",
        minRecede: "最小遠離 f₀",
        machAngle: "馬赫角 α",
        shockInfinity: "震波 (∞)",
        start: "開始",
        pause: "暫停",
        restart: "重新開始",
        analysisCharts: "分析圖表",
        plotVariable: "繪圖變數",
        chartOptFreqTime: "觀察頻率 f₀ 對 時間 t",
        chartOptRadialVel: "徑向速度 vᵣ 對 時間 t",
        chartOptWavelength: "視波長 λ 對 時間 t",
        chartOptFreqPos: "頻率比 f₀/fₛ 對 波源位置 xₛ",
        liveUpdate: "即時更新",
        pts: "點",
        streaming: "即時串流中",
        exportChartCsv: "匯出圖表資料 (CSV)",
        liveData: "即時數據",
        tableTime: "時間 (t)",
        tableSourcePos: "波源位置",
        tableDistance: "距麥克風距離 (d)",
        tableRadialVel: "徑向速度",
        tableMach: "馬赫數 (M)",
        tableObsFreq: "觀察頻率",
        tableFreqShift: "頻率偏移 (Δf)",
        tableApparentLambda: "視波長 λ",
        tableActiveWaves: "活躍波前數",
        exportSimCsv: "匯出模擬資料 (CSV)",
        regimeSupersonic: "超音速",
        regimeSonic: "音速 (M≈1)",
        regimePassing: "通過中",
        regimeApproaching: "接近中",
        regimeReceding: "遠離中",
        chartTimeX: "時間 t (s)",
        chartFreqY: "頻率 (Hz)",
        chartObsFreqFull: "觀察頻率 f₀ (Hz)",
        chartSrcFreqFull: "波源頻率 fₛ (Hz)",
        chartRadialVelY: "徑向速度 vᵣ (m/s)",
        chartRadialVelRef: "vᵣ = 0（最近點）",
        chartWavelengthY: "波長 λ (m)",
        chartApparentWavelength: "視波長 λ (m)",
        chartSourceWavelength: "波源波長 λ₀ = c/fₛ (m)",
        chartSourcePosX: "波源位置 xₛ (m)",
        chartFreqRatioY: "頻率比 f₀ / fₛ",
        chartFreqRatioLabel: "頻率比 f₀ / fₛ",
        chartUnshifted: "無偏移 (1.0)",
      }
    : {
        loadingAssets: "Loading low-poly 3D assets...",
        assetFallback: "Some 3D models failed to load; using fallback geometry.",
        hudTitle: "Doppler Effect",
        hudTime: "Time:",
        hudSourceX: "Source x:",
        hudMach: "Mach M:",
        hudObsFreq: "f₀ (obs):",
        shockBadge: "SHOCK",
        legendWavefronts: "Wavefronts",
        legendReceiverHit: "Receiver Hit",
        legendVelocity: "Velocity Vector",
        legendMachCone: "Mach Cone",
        view3d: "3D",
        view3dTitle: "3D Perspective View",
        viewTop: "Top",
        viewTopTitle: "Top-Down Wavefront View",
        viewFollow: "Follow",
        viewFollowTitle: "Follow Moving Source",
        muteSiren: "Mute Synthesized Siren",
        enableSiren: "Enable Synthesized Siren",
        physicsExplanation: "Physics Explanation",
        modalTitle: "Physics Concepts: Doppler Effect",
        creditsTitle: "3D Asset Credits (CC BY 4.0)",
        creditsPrefix: "Low-poly models provided by",
        gotIt: "Got it!",
        close: "close",
        sidebarTitle: "Doppler Lab",
        tabControl: "Controls",
        tabChart: "Charts",
        tabData: "Data",
        controlPanel: "Control Panel",
        presetSubsonic: "Subsonic",
        presetMach1: "Mach 1.0",
        presetSupersonic: "Mach 1.25",
        sourceVelocity: "Source Velocity",
        sourceFrequency: "Source Frequency",
        speedOfSound: "Speed of Sound",
        observerOffset: "Observer Offset",
        playbackSpeed: "Playback Speed",
        speedUltraSlow: "0.1× (Ultra Slow)",
        speedRecommended: "0.25× (Recommended)",
        speedSlow: "0.5× (Slow)",
        speedRealTime: "1.0× (Real Time)",
        toggleVectors: "Vectors",
        toggleMachCone: "Mach Cone",
        toggleLoop: "Loop",
        maxApproach: "Max approach f₀",
        minRecede: "Min recede f₀",
        machAngle: "Mach angle α",
        shockInfinity: "Shock (∞)",
        start: "Start",
        pause: "Pause",
        restart: "Restart",
        analysisCharts: "Analysis Charts",
        plotVariable: "Plot Variable",
        chartOptFreqTime: "Observed Frequency f₀ vs Time t",
        chartOptRadialVel: "Radial Velocity vᵣ vs Time t",
        chartOptWavelength: "Apparent Wavelength λ vs Time t",
        chartOptFreqPos: "Freq Ratio f₀/fₛ vs Source xₛ",
        liveUpdate: "Live update",
        pts: "pts",
        streaming: "Streaming",
        exportChartCsv: "Export Chart Data (CSV)",
        liveData: "Live Data",
        tableTime: "Time (t)",
        tableSourcePos: "Source Position",
        tableDistance: "Distance to Mic (d)",
        tableRadialVel: "Radial Velocity",
        tableMach: "Mach Number (M)",
        tableObsFreq: "Observed Freq",
        tableFreqShift: "Frequency Shift (Δf)",
        tableApparentLambda: "Apparent λ",
        tableActiveWaves: "Active Wavefronts",
        exportSimCsv: "Export Simulation Data (CSV)",
        regimeSupersonic: "Supersonic",
        regimeSonic: "Sonic (M≈1)",
        regimePassing: "Passing",
        regimeApproaching: "Approaching",
        regimeReceding: "Receding",
        chartTimeX: "Time t (s)",
        chartFreqY: "Frequency (Hz)",
        chartObsFreqFull: "Observed f₀ (Hz)",
        chartSrcFreqFull: "Source fₛ (Hz)",
        chartRadialVelY: "Radial Velocity vᵣ (m/s)",
        chartRadialVelRef: "vᵣ = 0 (Closest Approach)",
        chartWavelengthY: "Wavelength λ (m)",
        chartApparentWavelength: "Apparent λ (m)",
        chartSourceWavelength: "Source λ₀ = c/fₛ (m)",
        chartSourcePosX: "Source Position xₛ (m)",
        chartFreqRatioY: "Ratio f₀ / fₛ",
        chartFreqRatioLabel: "Frequency Ratio f₀ / fₛ",
        chartUnshifted: "Unshifted (1.0)",
      }
);

// --- Constants ---
const ROAD_LENGTH = 360;
const ROAD_WIDTH = 10;
const START_DISTANCE = 125;
const END_DISTANCE = 145;
const VEHICLE_LENGTH = 6.2;
const FIXED_DT = 1 / 60;
const MAX_WAVE_RADIUS = 220;
const MAX_WAVES = 160;
const CHART_THROTTLE_FRAMES = 4;
const DESKTOP_BREAKPOINT = 1024;
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;
const WAVE_Y = 0.22;

type MobilePanelTab = "control" | "chart" | "data";
type CameraMode = "perspective" | "top" | "follow";
type ChartMode = "freq_time" | "radial_vel" | "wavelength" | "freq_pos";

interface WaveRecord {
  id: number;
  emitTime: number;
  emitX: number;
  emitZ: number;
  emitVelX: number;
  emitFreq: number;
  emitSoundSpeed: number;
  hitReceiver: boolean;
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
}

interface SimStateSnapshot {
  t: number;
  sourceX: number;
  velocityX: number;
  distance: number;
  radialVel: number;
  mach: number;
  sourceFreq: number;
  observedFreq: number | null;
  freqRatio: number | null;
  observedWavelength: number | null;
  soundSpeed: number;
  observerOffset: number;
  shockFlag: boolean;
  waveCount: number;
}

// --- Reactive UI State ---
const canvasContainer = ref<HTMLElement | null>(null);
const canvasRef = ref<HTMLCanvasElement | null>(null);
const chartCanvasRef = ref<HTMLCanvasElement | null>(null);

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
const isDragging = ref(false);
const showHelpModal = ref(false);
const isLoadingAssets = ref(true);
const assetLoadError = ref(false);

const isPlaying = ref(false);
const isFinished = ref(false);
const cameraMode = ref<CameraMode>("perspective");
const selectedChart = ref<ChartMode>("freq_time");
const showVectors = ref(true);
const showMachCone = ref(true);
const autoLoop = ref(false);
const audioEnabled = ref(false);

// Physics Parameters
const params = reactive({
  velocity: 140, // m/s (+X right, -X left)
  frequency: 18, // Hz
  speedOfSound: 343, // m/s (air at 20 °C)
  observerOffset: 10, // m perpendicular to road centerline (-Z side)
  timeScale: 0.25, // Slow-motion factor for visual clarity
});

// Live Telemetry
const simulationTime = ref(0);
const sourcePos = reactive({ x: -START_DISTANCE, y: 0, z: 0 });
const currentDistance = ref(Math.hypot(START_DISTANCE, params.observerOffset));
const radialVelocity = ref(0);
const observedFreq = ref<number | null>(null);
const observedWavelength = ref<number | null>(null);
const isShockAtObserver = ref(false);
const activeWaveCount = ref(0);
const chartPointCount = ref(0);

// Data Log
const logs = ref<SimStateSnapshot[]>([]);

// --- Computed Physics Values ---
const machNumber = computed(
  () => Math.abs(params.velocity) / Math.max(1, params.speedOfSound)
);

const machAngleDeg = computed(() => {
  if (machNumber.value < 1) return 90;
  return (Math.asin(1 / machNumber.value) * 180) / Math.PI;
});

const theoreticalMaxFreq = computed(() => {
  const v = Math.abs(params.velocity);
  const c = params.speedOfSound;
  if (v >= c) return Number.POSITIVE_INFINITY;
  return params.frequency * (c / (c - v));
});

const theoreticalMinFreq = computed(() => {
  const v = Math.abs(params.velocity);
  const c = params.speedOfSound;
  return params.frequency * (c / (c + v));
});

const regimeLabel = computed(() => {
  if (machNumber.value >= 1.02) return ui.value.regimeSupersonic;
  if (machNumber.value >= 0.98) return ui.value.regimeSonic;
  if (Math.abs(radialVelocity.value) < 6) return ui.value.regimePassing;
  return radialVelocity.value > 0
    ? ui.value.regimeApproaching
    : ui.value.regimeReceding;
});

const regimeBadgeClass = computed(() => {
  if (machNumber.value >= 0.98) return "bg-rose-500 text-white";
  if (Math.abs(radialVelocity.value) < 6) return "bg-amber-400 text-slate-900";
  return radialVelocity.value > 0
    ? "bg-emerald-500 text-white"
    : "bg-sky-500 text-white";
});

// --- Three.js / Cannon.js / Chart.js Handles ---
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: THREE.WebGLRenderer;
let controls: OrbitControls;

let world: CANNON.World;
let sourceBody: CANNON.Body;
let vehicleHalfHeight = 1.1;

let sourceGroup: THREE.Group;
let sirenRedLight: THREE.Mesh | null = null;
let sirenBlueLight: THREE.Mesh | null = null;
let observerStationGroup: THREE.Group;
let micPulseRing: THREE.Mesh | null = null;
let micPulseMaterial: THREE.MeshBasicMaterial | null = null;
let micPulseIntensity = 0;

let velocityArrow: THREE.ArrowHelper | null = null;
let radialArrow: THREE.ArrowHelper | null = null;
let lineOfSight: THREE.Line | null = null;
let machConeMesh: THREE.Mesh | null = null;

// Shared wavefront ring geometry (disposed on unmount)
let sharedRingGeo: THREE.RingGeometry | null = null;
const activeWaves: WaveRecord[] = [];
let nextWaveId = 1;
let lastEmitTime = -Infinity;

const loadedModels: NormalizedPolyforkModel[] = [];
let chartInstance: Chart | null = null;
let animationId: number | null = null;
let frameCounter = 0;
let lastFrameWallTime = 0;
let physAccumulator = 0;
let lastSirenPhase = 0;
let cameraLerpActive = false;
const targetCamPos = new THREE.Vector3();
const targetLookAt = new THREE.Vector3();

// Optional Web Audio Synthesizer
let audioCtx: AudioContext | null = null;
let audioOsc: OscillatorNode | null = null;
let audioGain: GainNode | null = null;

// --- Lifecycle ---
onMounted(async () => {
  if (!import.meta.client) return;
  initThree();
  initOrbitControls();
  initPhysics();
  initChart();
  await loadPolyforkAssets();
  resetSimulation();
  window.addEventListener("resize", handleResize);
  window.addEventListener("mousemove", handleMouseMove);
  window.addEventListener("mouseup", handleMouseUp);
  lastFrameWallTime = performance.now();
  startRenderLoop();
});

onBeforeUnmount(() => {
  if (!import.meta.client) return;
  window.removeEventListener("resize", handleResize);
  window.removeEventListener("mousemove", handleMouseMove);
  window.removeEventListener("mouseup", handleMouseUp);

  if (animationId !== null) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }

  stopAudioContext();

  // Clear wave meshes and shared geometry
  clearWaveMeshes();
  if (sharedRingGeo) {
    sharedRingGeo.dispose();
    sharedRingGeo = null;
  }

  // Dispose Polyfork models
  for (const model of loadedModels) {
    model.dispose();
  }
  loadedModels.length = 0;

  // Dispose remaining procedural geometries/materials in scene
  if (scene) {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          m?.dispose();
        }
      }
    });
  }

  if (controls) controls.dispose();
  if (renderer) renderer.dispose();
  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }
});

// Watchers
watch(locale, () => {
  updateChartData(true);
});

watch(selectedChart, () => {
  updateChartData(true);
});

watch(showVectors, () => {
  updatePhysicsCues();
});

watch(showMachCone, () => {
  updatePhysicsCues();
});

watch(
  () => params.observerOffset,
  () => {
    updateObserverPosition();
    updatePhysicsCues();
  }
);

// --- Sidebar Resizing ---
function clampSidebarWidth(desired: number): number {
  const maxAllowed = Math.min(
    MAX_SIDEBAR_WIDTH,
    Math.max(MIN_SIDEBAR_WIDTH, window.innerWidth - MIN_CANVAS_WIDTH - 8)
  );
  return Math.max(MIN_SIDEBAR_WIDTH, Math.min(maxAllowed, desired));
}

function startResize() {
  if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
  isDragging.value = true;
}

function handleMouseMove(e: MouseEvent) {
  if (!isDragging.value) return;
  if (window.innerWidth < DESKTOP_BREAKPOINT) {
    handleMouseUp();
    return;
  }
  const desired = window.innerWidth - e.clientX;
  sidebarWidth.value = clampSidebarWidth(desired);
  handleResize();
}

function handleMouseUp() {
  if (isDragging.value) {
    isDragging.value = false;
  }
}

// --- Three.js Setup ---
function initThree() {
  if (!canvasContainer.value || !canvasRef.value) return;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcde4f7);
  scene.fog = new THREE.Fog(0xcde4f7, 175, 430);

  const width = canvasContainer.value.clientWidth || 800;
  const height = canvasContainer.value.clientHeight || 600;

  camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 900);
  camera.position.set(-22, 46, 88);

  renderer = new THREE.WebGLRenderer({
    canvas: canvasRef.value,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  // Lighting
  const hemiLight = new THREE.HemisphereLight(0xf0f7ff, 0x5c7c4f, 0.95);
  hemiLight.position.set(0, 120, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff4e0, 1.55);
  sunLight.position.set(60, 95, 70);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 300;
  const d = 140;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d * 0.65;
  sunLight.shadow.camera.bottom = -d * 0.65;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  buildEnvironment();

  // Shared ring geometry for expanding wavefronts (unit outer radius = 1)
  sharedRingGeo = new THREE.RingGeometry(0.985, 1.0, 96);
  sharedRingGeo.rotateX(-Math.PI / 2);

  // Moving sound source group
  sourceGroup = new THREE.Group();
  scene.add(sourceGroup);

  // Rooftop siren glow indicators attached after vehicle model loads
  const sirenGeo = new THREE.SphereGeometry(0.32, 12, 12);
  sirenRedLight = new THREE.Mesh(
    sirenGeo,
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  sirenBlueLight = new THREE.Mesh(
    sirenGeo,
    new THREE.MeshBasicMaterial({ color: 0x3b82f6 })
  );
  sirenRedLight.position.set(0.9, 3.1, -0.45);
  sirenBlueLight.position.set(0.9, 3.1, 0.45);
  sourceGroup.add(sirenRedLight, sirenBlueLight);

  // Observer station group (moves perpendicular along -Z when d_perp changes)
  observerStationGroup = new THREE.Group();
  scene.add(observerStationGroup);

  // Glowing pulse ring at microphone location showing wave arrivals
  const pulseGeo = new THREE.RingGeometry(0.55, 1.35, 36);
  pulseGeo.rotateX(-Math.PI / 2);
  micPulseMaterial = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  micPulseRing = new THREE.Mesh(pulseGeo, micPulseMaterial);
  micPulseRing.position.set(0, 0.25, 0);
  observerStationGroup.add(micPulseRing);

  // Velocity vector & radial component arrows
  velocityArrow = new THREE.ArrowHelper(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(0, 2.2, 0),
    12,
    0x0284c7,
    2.4,
    1.5
  );
  scene.add(velocityArrow);

  radialArrow = new THREE.ArrowHelper(
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(0, 2.2, 0),
    8,
    0x10b981,
    2.0,
    1.3
  );
  scene.add(radialArrow);

  // Line of sight from source to microphone
  const losGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 1.6, 0),
    new THREE.Vector3(0, 1.6, -params.observerOffset),
  ]);
  const losMat = new THREE.LineDashedMaterial({
    color: 0x334155,
    dashSize: 1.5,
    gapSize: 1.2,
    transparent: true,
    opacity: 0.55,
  });
  lineOfSight = new THREE.Line(losGeo, losMat);
  scene.add(lineOfSight);

  // Supersonic Mach cone (open-ended translucent cone trailing behind vehicle)
  const coneGeo = new THREE.ConeGeometry(1, 1, 48, 1, true);
  // Tip at origin (0,0,0), base at (0,-1,0) -> rotate -90 deg around Z so base trails toward -X
  coneGeo.translate(0, -0.5, 0);
  coneGeo.rotateZ(-Math.PI / 2);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xf43f5e,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  machConeMesh = new THREE.Mesh(coneGeo, coneMat);
  machConeMesh.visible = false;
  scene.add(machConeMesh);

  updateObserverPosition();
}

function buildEnvironment() {
  // Ground meadow
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 700),
    new THREE.MeshStandardMaterial({
      color: 0x7cb068,
      roughness: 0.95,
      metalness: 0.0,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Subtle concentric ground distance grid around observer origin
  const ringRadii = [20, 40, 60, 80, 100, 120];
  for (const r of ringRadii) {
    const geo = new THREE.RingGeometry(r - 0.12, r + 0.12, 96);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x4b6e3f,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(geo, mat);
    ring.position.y = 0.015;
    scene.add(ring);
  }

  // Asphalt Highway
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(ROAD_LENGTH, ROAD_WIDTH),
    new THREE.MeshStandardMaterial({
      color: 0x3b424d,
      roughness: 0.88,
      metalness: 0.05,
    })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.02;
  road.receiveShadow = true;
  scene.add(road);

  // Shoulder gravel strips
  const shoulderGeo = new THREE.PlaneGeometry(ROAD_LENGTH, 1.8);
  const shoulderMat = new THREE.MeshStandardMaterial({
    color: 0x9ca3af,
    roughness: 0.95,
  });
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Mesh(shoulderGeo, shoulderMat);
    shoulder.rotation.x = -Math.PI / 2;
    shoulder.position.set(0, 0.018, side * (ROAD_WIDTH / 2 + 0.9));
    shoulder.receiveShadow = true;
    scene.add(shoulder);
  }

  // White edge lines
  const edgeGeo = new THREE.PlaneGeometry(ROAD_LENGTH, 0.22);
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (const side of [-1, 1]) {
    const edge = new THREE.Mesh(edgeGeo, edgeMat);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(0, 0.032, side * (ROAD_WIDTH / 2 - 0.45));
    scene.add(edge);
  }

  // Dashed yellow centerline
  const dashGeo = new THREE.PlaneGeometry(4.0, 0.22);
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (let x = -ROAD_LENGTH / 2 + 6; x <= ROAD_LENGTH / 2 - 6; x += 10) {
    const dash = new THREE.Mesh(dashGeo, dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(x, 0.032, 0);
    scene.add(dash);
  }

  // Closest-approach line at x = 0
  const zeroLine = new THREE.Mesh(
    new THREE.PlaneGeometry(0.45, ROAD_WIDTH),
    new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.85,
    })
  );
  zeroLine.rotation.x = -Math.PI / 2;
  zeroLine.position.set(0, 0.036, 0);
  scene.add(zeroLine);

  // Distance tick markers every 20m along highway
  const tickGeo = new THREE.PlaneGeometry(0.35, 1.3);
  const tickMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (let x = -120; x <= 120; x += 20) {
    if (x === 0) continue;
    const tick = new THREE.Mesh(tickGeo, tickMat);
    tick.rotation.x = -Math.PI / 2;
    tick.position.set(x, 0.034, ROAD_WIDTH / 2 - 1.1);
    scene.add(tick);
  }
}

function initOrbitControls() {
  if (!camera || !renderer) return;
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.minDistance = 14;
  controls.maxDistance = 300;
  controls.target.set(0, 2, -3);
  controls.update();
  // Cancel smooth transition when user manually drags/zooms
  controls.addEventListener("start", () => {
    cameraLerpActive = false;
  });
}

// --- Polyfork Asset Loading ---
async function loadPolyforkAssets() {
  const { loadPolyforkModel, createFallbackModel } = usePolyforkModel();
  isLoadingAssets.value = true;
  assetLoadError.value = false;

  try {
    const [
      ambulanceRes,
      shelterRes,
      micRes,
      travellerRes,
      benchRes,
      coneRes,
      guardrailRes,
      lampRes,
      pineRes,
    ] = await Promise.allSettled([
      loadPolyforkModel("/models/polyfork/ambulance-van.glb", {
        targetLength: VEHICLE_LENGTH,
        rotationY: Math.PI / 2, // Ambulance faces +Z in glTF; rotate to +X
        alignBottomToZero: true,
      }),
      loadPolyforkModel("/models/polyfork/bus-shelter.glb", {
        targetLength: 5.2,
        rotationY: 0, // Back wall is at -Z; open front faces +Z toward road
        alignBottomToZero: true,
      }),
      loadPolyforkModel("/models/polyfork/vintage-microphone-stand.glb", {
        targetHeight: 1.9,
        alignBottomToZero: true,
      }),
      loadPolyforkModel("/models/polyfork/traveller.glb", {
        targetHeight: 1.85,
        rotationY: 0, // Face features point toward +Z (toward road)
        alignBottomToZero: true,
      }),
      loadPolyforkModel("/models/polyfork/granite-plaza-bench.glb", {
        targetLength: 2.3,
        alignBottomToZero: true,
      }),
      loadPolyforkModel("/models/polyfork/traffic-cone.glb", {
        targetHeight: 0.9,
        alignBottomToZero: true,
      }),
      loadPolyforkModel("/models/polyfork/guardrail.glb", {
        targetLength: 6.0,
        alignBottomToZero: true,
      }),
      loadPolyforkModel("/models/polyfork/street-lamp.glb", {
        targetHeight: 7.5,
        alignBottomToZero: true,
      }),
      loadPolyforkModel("/models/polyfork/pine-tree.glb", {
        targetHeight: 8.5,
        alignBottomToZero: true,
      }),
    ]);

    // 1. Hero Ambulance Van (moving sound source)
    const ambulance =
      ambulanceRes.status === "fulfilled"
        ? ambulanceRes.value
        : createFallbackModel(VEHICLE_LENGTH, 2.6, 2.2, 0xef4444, true);
    if (ambulanceRes.status === "rejected") assetLoadError.value = true;
    loadedModels.push(ambulance);
    sourceGroup.add(ambulance.object);

    // Align cannon-es collision box to actual normalized bounding box
    vehicleHalfHeight = ambulance.halfExtents.y;
    if (sourceBody) {
      sourceBody.shapes = [];
      sourceBody.addShape(
        new CANNON.Box(
          new CANNON.Vec3(
            ambulance.halfExtents.x,
            ambulance.halfExtents.y,
            ambulance.halfExtents.z
          )
        )
      );
      sourceBody.position.y = vehicleHalfHeight;
      sourceBody.updateMassProperties();
    }

    // Place siren glow spheres right on top of ambulance roof cab
    const sirenY = ambulance.size.y + 0.08;
    const sirenX = ambulance.size.x * 0.16;
    if (sirenRedLight && sirenBlueLight) {
      sirenRedLight.position.set(sirenX, sirenY, -0.45);
      sirenBlueLight.position.set(sirenX, sirenY, 0.45);
    }

    // 2. Observer Station: Microphone Stand (at exact receiver origin x=0, z=0 inside group)
    const micModel =
      micRes.status === "fulfilled"
        ? micRes.value
        : createFallbackModel(0.4, 1.8, 0.4, 0x0ea5e9, true);
    if (micRes.status === "rejected") assetLoadError.value = true;
    loadedModels.push(micModel);
    observerStationGroup.add(micModel.object);

    // 3. Bus Shelter behind the observer
    if (shelterRes.status === "fulfilled") {
      loadedModels.push(shelterRes.value);
      const shelter = shelterRes.value.object;
      shelter.position.set(0, 0, -3.1);
      observerStationGroup.add(shelter);
    } else {
      assetLoadError.value = true;
    }

    // 4. Human Listener (Traveller) standing right beside the microphone
    if (travellerRes.status === "fulfilled") {
      loadedModels.push(travellerRes.value);
      const traveller = travellerRes.value.object;
      traveller.position.set(-1.6, 0, -1.0);
      observerStationGroup.add(traveller);
    } else {
      assetLoadError.value = true;
    }

    // 5. Bench under the shelter
    if (benchRes.status === "fulfilled") {
      loadedModels.push(benchRes.value);
      const bench = benchRes.value.object;
      bench.position.set(0.5, 0, -2.9);
      observerStationGroup.add(bench);
    } else {
      assetLoadError.value = true;
    }

    // 6. Traffic Cones marking the closest-approach measurement gate
    if (coneRes.status === "fulfilled") {
      loadedModels.push(coneRes.value);
      const coneCoords: Array<[number, number]> = [
        [-20, ROAD_WIDTH / 2 + 0.65],
        [-20, -ROAD_WIDTH / 2 - 0.65],
        [0, ROAD_WIDTH / 2 + 0.65],
        [20, ROAD_WIDTH / 2 + 0.65],
        [20, -ROAD_WIDTH / 2 - 0.65],
        [-100, -ROAD_WIDTH / 2 - 0.65],
        [100, -ROAD_WIDTH / 2 - 0.65],
      ];
      for (const [cx, cz] of coneCoords) {
        const cone = coneRes.value.object.clone();
        cone.position.set(cx, 0, cz);
        scene.add(cone);
      }
    } else {
      assetLoadError.value = true;
    }

    // 7. Guardrails lining both sides (leave a gap around the observer station)
    if (guardrailRes.status === "fulfilled") {
      loadedModels.push(guardrailRes.value);
      const step = Math.max(4.5, guardrailRes.value.size.x - 0.15);
      for (let x = -150; x <= 150; x += step) {
        // Near (+Z) side continuous
        const railPos = guardrailRes.value.object.clone();
        railPos.position.set(x, 0, ROAD_WIDTH / 2 + 1.85);
        railPos.rotation.y = Math.PI;
        scene.add(railPos);

        // Far (-Z) side gap around x = 0 for bus shelter visibility
        if (Math.abs(x) > 8) {
          const railNeg = guardrailRes.value.object.clone();
          railNeg.position.set(x, 0, -ROAD_WIDTH / 2 - 1.85);
          scene.add(railNeg);
        }
      }
    } else {
      assetLoadError.value = true;
    }

    // 8. Street Lamps along highway shoulders
    if (lampRes.status === "fulfilled") {
      loadedModels.push(lampRes.value);
      for (let x = -120; x <= 120; x += 30) {
        if (Math.abs(x) < 10) continue;
        const lamp = lampRes.value.object.clone();
        lamp.position.set(x, 0, -ROAD_WIDTH / 2 - 3.0);
        scene.add(lamp);
      }
    } else {
      assetLoadError.value = true;
    }

    // 9. Low-poly Pine Trees framing the countryside backdrop
    if (pineRes.status === "fulfilled") {
      loadedModels.push(pineRes.value);
      for (let i = 0; i < 48; i++) {
        const seed = Math.sin(i * 19.317 + 1.7) * 43758.5453;
        const rand = seed - Math.floor(seed);
        const side = i % 3 === 0 ? 1 : -1;
        const x = -165 + (i * 330) / 48 + (rand - 0.5) * 6;
        const z = side * (22 + rand * 48);
        // Keep clear corridor around observer station when offset is large
        if (side === -1 && Math.abs(x) < 16 && Math.abs(z) < 46) continue;
        const tree = pineRes.value.object.clone();
        tree.position.set(x, 0, z);
        tree.rotation.y = rand * Math.PI * 2;
        tree.scale.setScalar(0.75 + rand * 0.7);
        scene.add(tree);
      }
    } else {
      assetLoadError.value = true;
    }

    syncSourceVisuals();
  } catch {
    assetLoadError.value = true;
  } finally {
    isLoadingAssets.value = false;
  }
}

// --- Cannon-es Physics Setup ---
function initPhysics() {
  world = new CANNON.World();
  world.gravity.set(0, -9.81, 0);

  const groundBody = new CANNON.Body({
    mass: 0,
    shape: new CANNON.Plane(),
  });
  groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(groundBody);

  sourceBody = new CANNON.Body({
    mass: 0,
    type: CANNON.Body.KINEMATIC,
    position: new CANNON.Vec3(-START_DISTANCE, vehicleHalfHeight, 0),
    shape: new CANNON.Box(new CANNON.Vec3(VEHICLE_LENGTH / 2, 1.3, 1.1)),
  });
  sourceBody.velocity.set(params.velocity, 0, 0);
  world.addBody(sourceBody);
}

// --- Helpers for Positions & Direction ---
function getStartX(): number {
  return params.velocity >= 0 ? -START_DISTANCE : START_DISTANCE;
}

function updateObserverPosition() {
  if (!observerStationGroup) return;
  observerStationGroup.position.set(0, 0, -params.observerOffset);
  updateKinematicsReadout();
}

function onDirectionParamChange() {
  if (!isPlaying.value && simulationTime.value === 0) {
    resetSimulation();
  } else {
    syncSourceVisuals();
    updatePhysicsCues();
  }
}

function applyPreset(preset: "subsonic" | "mach1" | "supersonic") {
  if (preset === "subsonic") {
    params.velocity = 140;
    params.speedOfSound = 343;
    params.frequency = 18;
    params.observerOffset = 10;
    params.timeScale = 0.25;
  } else if (preset === "mach1") {
    params.velocity = 343;
    params.speedOfSound = 343;
    params.frequency = 20;
    params.observerOffset = 12;
    params.timeScale = 0.1;
  } else {
    params.velocity = 430;
    params.speedOfSound = 343;
    params.frequency = 20;
    params.observerOffset = 14;
    params.timeScale = 0.1;
  }
  resetSimulation();
  isPlaying.value = true;
}

// --- Wave & Simulation Logic ---
function clearWaveMeshes() {
  for (const w of activeWaves) {
    scene?.remove(w.mesh);
    w.material.dispose();
  }
  activeWaves.length = 0;
  activeWaveCount.value = 0;
}

function resetSimulation() {
  isPlaying.value = false;
  isFinished.value = false;
  simulationTime.value = 0;
  physAccumulator = 0;
  frameCounter = 0;
  lastEmitTime = -Infinity;
  observedFreq.value = null;
  observedWavelength.value = null;
  isShockAtObserver.value = false;
  micPulseIntensity = 0;

  clearWaveMeshes();
  clearLogs();

  const startX = getStartX();
  if (sourceBody) {
    sourceBody.position.set(startX, vehicleHalfHeight, 0);
    sourceBody.velocity.set(params.velocity, 0, 0);
  }
  sourcePos.x = startX;
  sourcePos.y = vehicleHalfHeight;
  sourcePos.z = 0;

  updateKinematicsReadout();
  syncSourceVisuals();
  updatePhysicsCues();
  updateChartData(true);
}

function toggleSimulation() {
  if (isFinished.value) {
    resetSimulation();
    isPlaying.value = true;
    return;
  }
  isPlaying.value = !isPlaying.value;
  if (!isPlaying.value) {
    updateChartData(true);
  }
}

function updateKinematicsReadout() {
  const dx = 0 - sourcePos.x;
  const dz = -params.observerOffset - sourcePos.z;
  const dist = Math.hypot(dx, dz);
  currentDistance.value = dist;
  radialVelocity.value = dist > 1e-4 ? (params.velocity * dx) / dist : 0;
}

function syncSourceVisuals() {
  if (!sourceGroup) return;
  // Keep bottom of vehicle aligned with road (y = 0)
  sourceGroup.position.set(sourcePos.x, 0, sourcePos.z);
  // Flip vehicle yaw smoothly so it always drives forward
  sourceGroup.rotation.y = params.velocity >= 0 ? 0 : Math.PI;
}

function emitWave(emitTime: number, emitX: number) {
  if (!sharedRingGeo || !scene) return;
  if (activeWaves.length >= MAX_WAVES) {
    const oldest = activeWaves.shift();
    if (oldest) {
      scene.remove(oldest.mesh);
      oldest.material.dispose();
    }
  }

  const mat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(sharedRingGeo, mat);
  mesh.position.set(emitX, WAVE_Y, 0);
  mesh.scale.set(0.5, 1, 0.5);
  scene.add(mesh);

  activeWaves.push({
    id: nextWaveId++,
    emitTime,
    emitX,
    emitZ: 0,
    emitVelX: params.velocity,
    emitFreq: params.frequency,
    emitSoundSpeed: params.speedOfSound,
    hitReceiver: false,
    mesh,
    material: mat,
  });
  activeWaveCount.value = activeWaves.length;
}

function updateWaves(dt: number) {
  const obsX = 0;
  const obsZ = -params.observerOffset;

  for (let i = activeWaves.length - 1; i >= 0; i--) {
    const w = activeWaves[i]!;
    const age = simulationTime.value - w.emitTime;
    const radius = w.emitSoundSpeed * age;
    const prevRadius = w.emitSoundSpeed * Math.max(0, age - dt);

    w.mesh.scale.set(Math.max(0.25, radius), 1, Math.max(0.25, radius));

    // Smooth color & opacity transition from amber (fresh) to sky-blue (distant)
    const norm = Math.min(1, radius / MAX_WAVE_RADIUS);
    w.material.opacity = w.hitReceiver
      ? Math.max(0, 0.72 * (1 - norm))
      : Math.max(0, 0.92 * (1 - norm));

    if (!w.hitReceiver) {
      const distToObs = Math.hypot(obsX - w.emitX, obsZ - w.emitZ);
      if (distToObs >= prevRadius && distToObs <= radius) {
        w.hitReceiver = true;
        w.material.color.setHex(0x10b981);
        onWaveHitReceiver(w, distToObs);
      } else {
        // Blend amber -> cyan as wavefront expands
        w.material.color.setRGB(
          0.96 - 0.72 * norm,
          0.62 + 0.12 * norm,
          0.04 + 0.88 * norm
        );
      }
    }

    if (radius > MAX_WAVE_RADIUS) {
      scene.remove(w.mesh);
      w.material.dispose();
      activeWaves.splice(i, 1);
    }
  }
  activeWaveCount.value = activeWaves.length;
}

function onWaveHitReceiver(w: WaveRecord, distToObs: number) {
  const ux = (0 - w.emitX) / Math.max(1e-4, distToObs);
  const vr = w.emitVelX * ux;
  const denom = w.emitSoundSpeed - vr;

  micPulseIntensity = 1.0;

  if (denom <= 0.5) {
    isShockAtObserver.value = true;
    observedFreq.value = null;
    observedWavelength.value = null;
  } else {
    isShockAtObserver.value = false;
    const fo = w.emitFreq * (w.emitSoundSpeed / denom);
    observedFreq.value = fo;
    observedWavelength.value = w.emitSoundSpeed / fo;
  }
}

function updatePhysicsCues() {
  if (!velocityArrow || !radialArrow || !lineOfSight || !machConeMesh) return;

  const origin = new THREE.Vector3(sourcePos.x, 2.2, 0);
  const obsPos = new THREE.Vector3(0, 1.5, -params.observerOffset);

  // Line of sight from source to microphone
  const positions = lineOfSight.geometry.attributes
    .position as THREE.BufferAttribute;
  positions.setXYZ(0, sourcePos.x, 1.5, 0);
  positions.setXYZ(1, obsPos.x, obsPos.y, obsPos.z);
  positions.needsUpdate = true;
  lineOfSight.computeLineDistances();
  lineOfSight.visible = showVectors.value;

  // Source velocity vector arrow
  const speed = Math.abs(params.velocity);
  if (showVectors.value && speed > 1) {
    velocityArrow.visible = true;
    velocityArrow.position.copy(origin);
    velocityArrow.setDirection(
      new THREE.Vector3(params.velocity >= 0 ? 1 : -1, 0, 0)
    );
    const len = 4 + (speed / 450) * 18;
    velocityArrow.setLength(len, Math.min(2.6, len * 0.25), 1.4);
  } else {
    velocityArrow.visible = false;
  }

  // Radial velocity component arrow (pointing toward or away from microphone)
  const vr = radialVelocity.value;
  if (showVectors.value && Math.abs(vr) > 2) {
    const dir = new THREE.Vector3().subVectors(obsPos, origin).normalize();
    if (vr < 0) dir.negate();
    radialArrow.visible = true;
    radialArrow.position.copy(origin);
    radialArrow.setDirection(dir);
    const rLen = 2.5 + (Math.abs(vr) / 450) * 14;
    radialArrow.setLength(rLen, Math.min(2.2, rLen * 0.3), 1.2);
    radialArrow.setColor(vr >= 0 ? 0x10b981 : 0x0ea5e9);
  } else {
    radialArrow.visible = false;
  }

  // Analytical Supersonic Mach cone (exact half-angle sin(alpha) = 1 / M)
  const mach = machNumber.value;
  if (showMachCone.value && mach >= 1.0) {
    const sinAlpha = Math.min(1, 1 / mach);
    const cosAlpha = Math.sqrt(Math.max(0, 1 - sinAlpha * sinAlpha));
    const tanAlpha = sinAlpha / Math.max(0.02, cosAlpha);
    // Keep cone radius bounded while preserving exact visual Mach angle
    const coneLen = Math.min(95, 110 / tanAlpha);
    const baseRadius = coneLen * tanAlpha;

    machConeMesh.visible = true;
    machConeMesh.position.set(sourcePos.x, 1.4, 0);
    machConeMesh.scale.set(coneLen, baseRadius, baseRadius);
    machConeMesh.rotation.y = params.velocity >= 0 ? 0 : Math.PI;
  } else {
    machConeMesh.visible = false;
  }
}

function stepSimulation(dt: number) {
  simulationTime.value += dt;

  // Step cannon-es kinematic body
  sourceBody.velocity.set(params.velocity, 0, 0);
  world.step(FIXED_DT, dt, 3);

  sourcePos.x = sourceBody.position.x;
  sourcePos.y = sourceBody.position.y;
  sourcePos.z = sourceBody.position.z;

  syncSourceVisuals();
  updateKinematicsReadout();

  // Emit periodic wavefronts
  const period = 1 / Math.max(1, params.frequency);
  if (simulationTime.value - lastEmitTime >= period) {
    emitWave(simulationTime.value, sourcePos.x);
    lastEmitTime = simulationTime.value;
  }

  updateWaves(dt);
  updatePhysicsCues();

  // Log physics frame
  logFrame({
    t: simulationTime.value,
    sourceX: sourcePos.x,
    velocityX: params.velocity,
    distance: currentDistance.value,
    radialVel: radialVelocity.value,
    mach: machNumber.value,
    sourceFreq: params.frequency,
    observedFreq: observedFreq.value,
    freqRatio:
      observedFreq.value !== null ? observedFreq.value / params.frequency : null,
    observedWavelength: observedWavelength.value,
    soundSpeed: params.speedOfSound,
    observerOffset: params.observerOffset,
    shockFlag: isShockAtObserver.value,
    waveCount: activeWaveCount.value,
  });

  // Throttle chart updates (~15 Hz) while keeping 3D rendering at 60 FPS
  frameCounter++;
  if (frameCounter % CHART_THROTTLE_FRAMES === 0) {
    updateChartData(false);
  }

  // Stop condition when source leaves the highway corridor
  const outOfBounds =
    (params.velocity >= 0 && sourcePos.x >= END_DISTANCE) ||
    (params.velocity < 0 && sourcePos.x <= -END_DISTANCE);

  if (outOfBounds || (params.velocity === 0 && simulationTime.value >= 1.5)) {
    if (autoLoop.value && params.velocity !== 0) {
      resetSimulation();
      isPlaying.value = true;
    } else {
      isPlaying.value = false;
      isFinished.value = true;
      updateChartData(true);
    }
  }
}

// --- Render Loop ---
function startRenderLoop() {
  const animate = (now: number) => {
    animationId = requestAnimationFrame(animate);
    const wallDt = Math.min(0.05, Math.max(0, (now - lastFrameWallTime) / 1000));
    lastFrameWallTime = now;

    if (isPlaying.value) {
      physAccumulator += wallDt * params.timeScale;
      let steps = 0;
      while (physAccumulator >= FIXED_DT && steps < 6) {
        stepSimulation(FIXED_DT);
        physAccumulator -= FIXED_DT;
        steps++;
        if (!isPlaying.value) {
          physAccumulator = 0;
          break;
        }
      }
    }

    // Visual siren beacon flashing
    lastSirenPhase += wallDt * (isPlaying.value ? 10 : 3);
    if (sirenRedLight && sirenBlueLight) {
      const redOn = Math.sin(lastSirenPhase) >= 0;
      sirenRedLight.scale.setScalar(redOn ? 1.35 : 0.75);
      sirenBlueLight.scale.setScalar(redOn ? 0.75 : 1.35);
    }

    // Fade receiver arrival pulse ring
    if (micPulseMaterial && micPulseRing) {
      if (micPulseIntensity > 0.01) {
        micPulseIntensity = Math.max(0, micPulseIntensity - wallDt * 2.8);
        micPulseMaterial.opacity = micPulseIntensity * 0.85;
        const s = 1 + (1 - micPulseIntensity) * 2.6;
        micPulseRing.scale.set(s, 1, s);
      } else {
        micPulseMaterial.opacity = 0;
      }
    }

    // Update audio synthesizer pitch smoothly
    updateAudioPitch();

    // Camera modes
    if (cameraMode.value === "follow" && controls && camera) {
      const desiredTarget = new THREE.Vector3(sourcePos.x, 2, -params.observerOffset * 0.25);
      const desiredPos = new THREE.Vector3(
        sourcePos.x - (params.velocity >= 0 ? 22 : -22),
        22,
        42
      );
      controls.target.lerp(desiredTarget, 0.08);
      camera.position.lerp(desiredPos, 0.06);
    } else if (cameraLerpActive && controls && camera) {
      camera.position.lerp(targetCamPos, 0.1);
      controls.target.lerp(targetLookAt, 0.1);
      if (camera.position.distanceTo(targetCamPos) < 0.5) {
        cameraLerpActive = false;
      }
    }

    if (controls) controls.update();
    if (renderer && scene && camera) renderer.render(scene, camera);
  };
  animationId = requestAnimationFrame(animate);
}

function setCameraView(mode: CameraMode) {
  cameraMode.value = mode;
  const aspect = camera?.aspect || 1;
  const aspectScale =
    aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
  const maxDist = (controls?.maxDistance ?? 300) * 0.9;
  if (mode === "perspective") {
    targetLookAt.set(0, 2, -3);
    const offset = new THREE.Vector3(-22, 46, 88).sub(targetLookAt);
    offset.setLength(Math.min(maxDist, offset.length() * aspectScale));
    targetCamPos.copy(targetLookAt).add(offset);
    cameraLerpActive = true;
  } else if (mode === "top") {
    targetLookAt.set(0, 0, -4);
    const y = Math.min(maxDist, 170 * aspectScale);
    targetCamPos.set(0, y, 0.1);
    cameraLerpActive = true;
  } else {
    cameraLerpActive = false;
  }
}

function handleResize() {
  if (window.innerWidth >= DESKTOP_BREAKPOINT) {
    sidebarWidth.value = clampSidebarWidth(sidebarWidth.value);
  }
  if (!canvasContainer.value || !camera || !renderer) return;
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

watch(activeMobileTab, async (tab) => {
  if (tab === "chart") {
    await nextTick();
    if (chartInstance) chartInstance.resize();
    updateChartData(true);
  }
});

// --- Optional Web Audio Siren (Muted by Default) ---
function toggleAudio() {
  audioEnabled.value = !audioEnabled.value;
  if (audioEnabled.value) {
    try {
      if (!audioCtx) {
        audioCtx = new AudioContext();
        audioOsc = audioCtx.createOscillator();
        audioOsc.type = "triangle";
        audioGain = audioCtx.createGain();
        audioGain.gain.value = 0;
        audioOsc.connect(audioGain);
        audioGain.connect(audioCtx.destination);
        audioOsc.start();
      } else if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
    } catch {
      audioEnabled.value = false;
    }
  } else if (audioGain && audioCtx) {
    audioGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.04);
  }
}

function updateAudioPitch() {
  if (!audioCtx || !audioOsc || !audioGain) return;
  if (!audioEnabled.value || !isPlaying.value || isShockAtObserver.value) {
    audioGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.05);
    return;
  }
  const freqBase = observedFreq.value ?? params.frequency;
  // Scale low simulation wave frequency into audible range (20 Hz -> 520 Hz)
  const audibleHz = Math.max(120, Math.min(2200, freqBase * 26));
  const atten = Math.min(0.11, 2.2 / Math.max(12, currentDistance.value));
  audioOsc.frequency.setTargetAtTime(audibleHz, audioCtx.currentTime, 0.04);
  audioGain.gain.setTargetAtTime(atten, audioCtx.currentTime, 0.06);
}

function stopAudioContext() {
  try {
    if (audioOsc) {
      audioOsc.stop();
      audioOsc.disconnect();
      audioOsc = null;
    }
    if (audioGain) {
      audioGain.disconnect();
      audioGain = null;
    }
    if (audioCtx) {
      audioCtx.close();
      audioCtx = null;
    }
  } catch {
    // Ignore close errors during unmount
  }
}

// --- Data Logging ---
function logFrame(state: SimStateSnapshot) {
  logs.value.push(state);
}

function clearLogs() {
  logs.value = [];
  chartPointCount.value = 0;
}

function exportLogsToCSV() {
  if (logs.value.length === 0) return;
  const headers = [
    "Time (s)",
    "Source X (m)",
    "Source Velocity (m/s)",
    "Distance to Observer (m)",
    "Radial Velocity (m/s)",
    "Mach Number",
    "Source Freq fs (Hz)",
    "Observed Freq fo (Hz)",
    "Freq Ratio fo/fs",
    "Apparent Wavelength (m)",
    "Speed of Sound c (m/s)",
    "Observer Offset (m)",
    "Shock Wave",
    "Active Wavefronts",
  ];
  const rows = logs.value.map((l) => [
    l.t.toFixed(4),
    l.sourceX.toFixed(3),
    l.velocityX.toFixed(3),
    l.distance.toFixed(3),
    l.radialVel.toFixed(3),
    l.mach.toFixed(4),
    l.sourceFreq.toFixed(2),
    l.observedFreq !== null ? l.observedFreq.toFixed(3) : "",
    l.freqRatio !== null ? l.freqRatio.toFixed(4) : "",
    l.observedWavelength !== null ? l.observedWavelength.toFixed(3) : "",
    l.soundSpeed.toFixed(2),
    l.observerOffset.toFixed(2),
    l.shockFlag ? "1" : "0",
    l.waveCount,
  ]);
  downloadCSV("doppler_simulation_data.csv", headers, rows);
}

// --- Chart.js Setup & Real-Time Updates ---
function initChart() {
  if (!chartCanvasRef.value) return;
  chartInstance = new Chart(chartCanvasRef.value, {
    type: "line",
    data: {
      labels: [],
      datasets: [
        {
          label: ui.value.chartObsFreqFull,
          data: [],
          borderColor: "#0284c7",
          backgroundColor: "rgba(2, 132, 199, 0.12)",
          borderWidth: 2,
          pointRadius: 0,
          tension: 0.15,
          fill: true,
        },
        {
          label: ui.value.chartSrcFreqFull,
          data: [],
          borderColor: "#f59e0b",
          borderWidth: 1.5,
          borderDash: [5, 4],
          pointRadius: 0,
          fill: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          display: true,
          labels: { boxWidth: 12, font: { size: 10 } },
        },
      },
      scales: {
        x: {
          title: { display: true, text: ui.value.chartTimeX, font: { size: 10 } },
          ticks: { maxTicksLimit: 6, font: { size: 9 } },
        },
        y: {
          title: {
            display: true,
            text: ui.value.chartFreqY,
            font: { size: 10 },
          },
          ticks: { maxTicksLimit: 6, font: { size: 9 } },
        },
      },
    },
  });
}

function getPlottedSeries(): {
  xLabel: string;
  yLabel: string;
  labels: string[];
  primaryLabel: string;
  primaryColor: string;
  primaryData: Array<number | null>;
  refLabel?: string;
  refData?: Array<number | null>;
} {
  // Downsample gently so charts stay crisp for long runs
  const stride = Math.max(1, Math.floor(logs.value.length / 260));
  const sampled = logs.value.filter(
    (_, idx) => idx % stride === 0 || idx === logs.value.length - 1
  );

  if (selectedChart.value === "radial_vel") {
    return {
      xLabel: ui.value.chartTimeX,
      yLabel: ui.value.chartRadialVelY,
      labels: sampled.map((s) => s.t.toFixed(2)),
      primaryLabel: ui.value.chartRadialVelY,
      primaryColor: "#10b981",
      primaryData: sampled.map((s) => Number(s.radialVel.toFixed(2))),
      refLabel: ui.value.chartRadialVelRef,
      refData: sampled.map(() => 0),
    };
  }

  if (selectedChart.value === "wavelength") {
    return {
      xLabel: ui.value.chartTimeX,
      yLabel: ui.value.chartWavelengthY,
      labels: sampled.map((s) => s.t.toFixed(2)),
      primaryLabel: ui.value.chartApparentWavelength,
      primaryColor: "#8b5cf6",
      primaryData: sampled.map((s) =>
        s.observedWavelength !== null
          ? Number(s.observedWavelength.toFixed(2))
          : null
      ),
      refLabel: ui.value.chartSourceWavelength,
      refData: sampled.map((s) =>
        Number((s.soundSpeed / s.sourceFreq).toFixed(2))
      ),
    };
  }

  if (selectedChart.value === "freq_pos") {
    return {
      xLabel: ui.value.chartSourcePosX,
      yLabel: ui.value.chartFreqRatioY,
      labels: sampled.map((s) => s.sourceX.toFixed(1)),
      primaryLabel: ui.value.chartFreqRatioLabel,
      primaryColor: "#f97316",
      primaryData: sampled.map((s) =>
        s.freqRatio !== null ? Number(s.freqRatio.toFixed(3)) : null
      ),
      refLabel: ui.value.chartUnshifted,
      refData: sampled.map(() => 1.0),
    };
  }

  return {
    xLabel: ui.value.chartTimeX,
    yLabel: ui.value.chartFreqY,
    labels: sampled.map((s) => s.t.toFixed(2)),
    primaryLabel: ui.value.chartObsFreqFull,
    primaryColor: "#0284c7",
    primaryData: sampled.map((s) =>
      s.observedFreq !== null ? Number(s.observedFreq.toFixed(2)) : null
    ),
    refLabel: ui.value.chartSrcFreqFull,
    refData: sampled.map((s) => s.sourceFreq),
  };
}

function updateChartData(force: boolean) {
  if (!chartInstance) return;
  if (!force && logs.value.length === 0) return;

  const series = getPlottedSeries();
  chartInstance.data.labels = series.labels;

  const ds0 = chartInstance.data.datasets[0]!;
  ds0.label = series.primaryLabel;
  ds0.borderColor = series.primaryColor;
  ds0.backgroundColor = `${series.primaryColor}1F`;
  ds0.data = series.primaryData;

  const ds1 = chartInstance.data.datasets[1]!;
  ds1.label = series.refLabel ?? "";
  ds1.data = series.refData ?? [];

  const xScale = chartInstance.options.scales?.x as
    | { title?: { text?: string } }
    | undefined;
  const yScale = chartInstance.options.scales?.y as
    | { title?: { text?: string } }
    | undefined;
  if (xScale?.title) xScale.title.text = series.xLabel;
  if (yScale?.title) yScale.title.text = series.yLabel;

  chartPointCount.value = series.labels.length;
  chartInstance.update("none");
}

function exportChartCSV() {
  if (!chartInstance) return;
  const series = getPlottedSeries();
  if (series.labels.length === 0) return;

  const headers = [
    series.xLabel,
    series.primaryLabel,
    ...(series.refLabel ? [series.refLabel] : []),
  ];
  const rows = series.labels.map((label, i) => [
    label,
    series.primaryData[i] ?? "",
    ...(series.refData ? [series.refData[i] ?? ""] : []),
  ]);
  downloadCSV(`doppler_chart_${selectedChart.value}.csv`, headers, rows);
}

function downloadCSV(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>
) {
  const csvContent =
    headers.join(",") + "\n" + rows.map((row) => row.join(",")).join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
</script>

<style scoped>
::-webkit-scrollbar {
  width: 6px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: oklch(var(--bc) / 0.2);
  border-radius: 9999px;
}
::-webkit-scrollbar-thumb:hover {
  background: oklch(var(--bc) / 0.35);
}
</style>
