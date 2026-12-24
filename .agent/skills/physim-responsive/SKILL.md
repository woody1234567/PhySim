---
name: physim-responsive
description: >-
  Apply PhySim's responsive stacked layout with mobile Tab switching to physics
  simulation chapter pages (Three.js + Cannon-es + Chart.js + DaisyUI). Use
  whenever creating a new simulation under app/pages/Chapter/ or refactoring an
  existing simulation page to support mobile and tablet viewports.
---

# PhySim Responsive Simulation Layout

Standard responsive layout for PhySim simulation chapters, modeled on
[`app/pages/Chapter/Projectile.vue`](../../../app/pages/Chapter/Projectile.vue).

- **Desktop (`lg` / `≥ 1024px`)**: Side-by-side split view with a resizable right sidebar and all 3 DaisyUI collapsible panels visible (`Control` → `Chart` → `Live Data`).
- **Mobile & Tablet (`< lg` / `< 1024px`)**: Vertical stacked layout (3D canvas on top, tabbed controls below) with a 3-tab bar switching between `Controls`, `Charts`, and `Data`.

## 1. Breakpoint & Sizing Constants

```ts
type MobilePanelTab = "control" | "chart" | "data";

const DESKTOP_BREAKPOINT = 1024; // Tailwind `lg`
const MIN_SIDEBAR_WIDTH = 260;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_CANVAS_WIDTH = 320;

const sidebarWidth = ref(340);
const activeMobileTab = ref<MobilePanelTab>("control");
```

Use `calc(100dvh - 4rem)` instead of `h-screen` so the simulation fits cleanly
below the sticky `Navbar` (4rem) without vertical overflow on desktop or mobile
dynamic address bars.

## 2. Outer Layout Shell & Canvas Container

```html
<div
  class="flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] lg:h-[calc(100dvh-4rem)] w-full lg:overflow-hidden bg-base-200 font-sans text-base-content"
>
  <!-- LEFT (Desktop) / TOP (Mobile): 3D Simulation Canvas -->
  <div
    ref="canvasContainer"
    class="relative w-full h-[46dvh] min-h-[280px] max-h-[440px] lg:h-full lg:max-h-none lg:flex-1 lg:min-w-[320px] overflow-hidden shrink-0 lg:shrink"
  >
    <canvas
      ref="canvasRef"
      class="block h-full w-full outline-none touch-none"
    ></canvas>
    <!-- overlays & help modal -->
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
    <!-- header, mobile tab bar, 3 panels -->
  </div>
</div>
```

Key rules:
- Always put `touch-none` on the WebGL `<canvas>` so OrbitControls touch drag/pinch works without scrolling the page.
- Pass `sidebarWidth` via a CSS variable (`--sidebar-w`) consumed only by `lg:w-[var(--sidebar-w)]`. **Never** bind inline `style="{ width: sidebarWidth + 'px' }"` or it will break mobile full-width layout.
- Hide the mouse resizer divider below `lg` (`hidden lg:flex`).

## 3. Canvas Overlays (Anti-Overlap Layout)

Group corner overlays in unified flex containers instead of separate absolute
positioned boxes that collide on narrow screens:

- **Top Overlay Bar**:
  ```html
  <div
    class="absolute inset-x-2.5 top-2.5 sm:inset-x-4 sm:top-4 z-10 pointer-events-none flex items-start justify-between gap-2"
  >
    <!-- Compact HUD: text-[10px] sm:text-xs md:text-sm, max-w-[60%] sm:max-w-none -->
    <!-- Hide secondary prediction rows below sm: with `hidden sm:block` -->
    <!-- Quick actions: pointer-events-auto flex flex-wrap justify-end gap-1 sm:gap-2 -->
    <!-- Use icon-only buttons on mobile (`<span class="hidden sm:inline">`) with `btn-xs sm:btn-sm` -->
  </div>
  ```
- **Bottom Overlay Bar**:
  ```html
  <div
    class="absolute inset-x-2.5 bottom-2.5 sm:inset-x-4 sm:bottom-4 z-10 pointer-events-none flex flex-col sm:flex-row sm:items-end sm:justify-between gap-1.5 sm:gap-2"
  >
    <!-- Asset fallback notice (pointer-events-auto) -->
    <!-- Status / impact summary badge (sm:mx-auto max-w-full) -->
    <!-- Legend (self-start sm:self-end sm:ml-auto) -->
  </div>
  ```
- **Help Modal**:
  - `modal-box w-[94vw] max-w-2xl p-4 sm:p-6`
  - Scroll body: `overflow-y-auto max-h-[68dvh] pr-2`
  - Formula blocks (`<MathLatex />`): add `overflow-x-auto` so long equations scroll horizontally instead of widening the modal.

## 4. Mobile Tab Bar & Collapsible Panels

All icons **must** use Nuxt Icon (`<Icon name="lucide:..." />`), and tab labels
**must** be bilingual (`en` / `zh-TW`) via `ui` (see `.agent/skills/physim-i18n/SKILL.md`).

```html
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
  <!-- repeat for 'chart' (text-secondary, lucide:line-chart) and 'data' (text-accent, lucide:activity) -->
</div>

<!-- Panels wrapper -->
<div class="flex-grow lg:overflow-y-auto p-2 sm:p-3 lg:p-2 space-y-2">
  <!-- For each panel ('control', 'chart', 'data'): -->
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
      <!-- panel content -->
    </div>
  </div>
</div>
```

Note on hiding duplicate titles: on `< lg`, the active tab already identifies
the panel, so hide `collapse-title` and its checkbox below `lg` (`hidden lg:flex`
/ `hidden lg:block`) and keep `collapse-open lg:collapse-arrow`.

## 5. Mobile Touch Targets & Chart Sizing

- Range sliders: `range-sm lg:range-xs`
- Selects: `select-sm lg:select-xs`
- Full-width action / export buttons: `btn-sm lg:btn-xs`
- Small preset buttons: `h-7 lg:h-6 min-h-0`
- Chart wrapper: `h-60 sm:h-64 lg:h-52 w-full`

## 6. Required Script Guards & Reactive Sizing

1. **Guard desktop-only resize handlers**:
   ```ts
   const startResize = () => {
     if (!import.meta.client || window.innerWidth < DESKTOP_BREAKPOINT) return;
     // ...
   };

   const onResize = (e: MouseEvent) => {
     if (window.innerWidth < DESKTOP_BREAKPOINT) {
       stopResize();
       return;
     }
     sidebarWidth.value = clampSidebarWidth(window.innerWidth - e.clientX);
     handleWindowResize();
   };
   ```

2. **Resize Chart.js when visible and when switching to the `chart` tab** (because hidden containers report `0×0` dimensions):
   ```ts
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
     if (chartInstance && activeMobileTab.value === "chart") {
       chartInstance.resize();
     }
   };

   watch(activeMobileTab, async (tab) => {
     if (tab === "chart") {
       await nextTick();
       if (chartInstance) chartInstance.resize();
       updateChart();
     }
   });
   ```

3. **Aspect-ratio camera pull-back in `resetCameraView()`** so wide trajectories/scenes fit horizontally on portrait/narrow canvases:
   ```ts
   const aspect = camera.aspect || 1;
   const aspectScale =
     aspect < 1.2 ? Math.min(2.2, 1.2 / Math.max(0.45, aspect)) : 1;
   const finalZ = Math.min(controls.maxDistance * 0.9, baseZ * aspectScale);
   ```

## Verification Checklist

- **390×844 (mobile)**: stacked layout, no horizontal scroll, HUD and buttons never overlap, `<canvas>` drag orbits without scrolling the page, all 3 tabs switch cleanly, Chart.js renders at full size after switching to `Charts`, Help modal scrolls smoothly with formulas contained.
- **768×1024 (tablet)**: stacked layout, comfortable touch targets, aspect-aware camera framing.
- **1280×800 (desktop)**: side-by-side split, resizer bar works smoothly and clamps bounds, all 3 collapsible panels visible, no mobile tab bar shown.
- Switch `EN` / `中文` and verify tab labels, overlays, and Chart.js labels update immediately.
- Run `npm run build` (or `pnpm build`) to verify zero template/TS errors.
