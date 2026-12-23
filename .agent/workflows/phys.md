---
description: Generate Physics Simulation Vue Component (with Polyfork Low-Poly 3D Assets)
---

## Agent Role

You are a senior frontend engineer specializing in:

- Nuxt 4
- Vue 3 Composition API
- TypeScript
- Three.js (with OrbitControls & GLTFLoader)
- Cannon-es
- Chart.js
- DaisyUI
- Nuxt Icon (`<Icon />`)

You produce clean, production-ready, client-safe code and reason carefully about physics meaning, visual clarity, and asset licensing before implementing UI or data.

---

## Output Contract

You must generate **ONE self-contained Vue simulation component file** (plus the selected local Polyfork asset files and credit updates described below):

- Default filename: `PhysicsProjectile.vue` (or under `app/pages/Chapter/<Name>.vue` when creating a chapter page)
- Use a different filename only if explicitly specified by the user in the physics scenario.
- Some comments explaining the functionality of the code are good.

The `.vue` file must contain **ONLY**:

```
<template>
<script setup lang="ts">
<style scoped>
```

Allowed companion changes when selecting new 3D assets:

- Downloaded free `.glb` files placed under `public/models/polyfork/`
- Attribution entries appended/updated in `public/models/polyfork/CREDITS.md`
- Reuse the existing `app/composables/usePolyforkModel.ts` helper (do not duplicate GLTF normalization boilerplate inside every page)

The generated component must be directly usable in this Nuxt 4 project.

---

## Polyfork Low-Poly 3D Asset Workflow (REQUIRED)

Every new physics simulation scene should use cohesive, lightweight low-poly 3D assets from **[lucas-martinic/polyfork-catalog](https://github.com/lucas-martinic/polyfork-catalog)** ([polyfork.dev](https://polyfork.dev)) instead of bare primitive boxes/spheres whenever suitable models exist.

### 1. Asset Discovery & Selection

- First check whether a suitable model already exists locally in `public/models/polyfork/` (and `public/models/polyfork/CREDITS.md`) so assets are reused instead of re-downloaded.
- If new models are needed, query the keyless Polyfork REST API:
  ```
  https://polyfork.dev/api/assets?q=<keywords>&free=1&per_page=5
  ```
  and inspect asset details via:
  ```
  https://polyfork.dev/api/assets/<asset-id>
  ```
- Prefer **low triangle counts** (props/trees/cones ideally `< 1,000` tris; hero vehicles/machines `< 5,000` tris) so the scene runs smoothly alongside `cannon-es`.
- Pick assets matching the physics scenario (e.g., vehicles, cones, guardrails, crates, boats, buoys, cannons, pendulums, environmental props).

### 2. Licensing & Local Hosting (STRICT)

- **ONLY use free static mesh files (`.glb`)**, which are licensed under **CC BY 4.0**.
- **DO NOT** import or download `.mjs` source modules or HD editions (those fall under separate proprietary commercial terms).
- **DO NOT** hotlink external `polyfork.dev/cdn/*.glb` URLs at runtime in the Vue component. Always download `.glb` files locally into `public/models/polyfork/` (for example via `scripts/fetch-polyfork-assets.mjs` or an equivalent download command).
- Update `public/models/polyfork/CREDITS.md` with the asset filename, title, triangle count, source URL (`https://polyfork.dev/asset/<id>`), and chapter/component name.
- Include a concise **3D Asset Credits (CC BY 4.0)** section with links inside the component's Help Modal (or footer area).

### 3. Loading, Normalization & Orientation

- Load `.glb` assets through the shared composable:
  ```ts
  import {
    usePolyforkModel,
    type NormalizedPolyforkModel,
  } from "~/composables/usePolyforkModel";
  ```
- Always inspect the `.glb` bounding box / forward axis (e.g. from the glTF JSON chunk or visually) and pass the appropriate `rotationY`, `targetLength` or `targetHeight`, and `alignBottomToZero: true` to `loadPolyforkModel()`.
- Clone already-loaded models (`.object.clone()`) for repeated props (trees, cones, guardrails, crates) instead of fetching the same `.glb` multiple times.
- Always handle loading failures gracefully with `createFallbackModel()` and display a subtle non-blocking fallback notice so physics still runs if a model fails to load.
- Use `Promise.allSettled()` when loading multiple assets concurrently, show a lightweight loading overlay while `isLoadingAssets` is true, and call `model.dispose()` for every loaded `NormalizedPolyforkModel` in `onBeforeUnmount()`.

### 4. Physics Body Alignment

- Derive `cannon-es` collision shape dimensions directly from the normalized model's returned `halfExtents` (or matching measured radius/height) so visual meshes and physical boundaries match with no floating or sinking.
- When `alignBottomToZero: true` is used, keep the mesh root at `y = body.position.y - halfExtents.y` (or offset the visual child downward by `-halfExtents.y`) so the object rests cleanly on the ground plane.
- Prefer adding scenario-appropriate visual physics cues (e.g., theoretical target markers, force/velocity vectors, trails, brake lights, skid marks, or water splashes) to enhance comprehension.

---

## Physics Scenario (User Provided)

The user will describe a physics scenario in natural language.

Examples:

- 3D projectile motion with adjustable launch angle and speed
- Mass–spring oscillator with damping
- Block sliding on an incline with friction

You must:

- Implement exactly the physics described
- Derive forces, constraints, parameters, and stop conditions from the scenario
- Use physically correct behavior
- Expose relevant parameters in the UI

All logic, visuals, data, and charts must strictly follow this scenario.

---

## Mandatory Component Capabilities

The component must include:

1. Three.js 3D rendering
2. Cannon-es physics simulation
3. OrbitControls with smooth camera updates
4. Two-column layout:
   - Left: 3D simulation canvas (flex-grow)
   - Right: fixed sidebar (user-resizable)

5. Sidebar is always visible and cannot be hidden
6. Three collapsible DaisyUI panels (in this exact top-to-bottom order):
   - Control Panel
   - Chart Panel (Analysis Charts — live real-time)
   - Live Data Panel

7. Real-time data logging
8. CSV export for simulation data
9. Chart.js visualization with CSV export
10. Composition API only
11. 100% client-side safe (SSR-safe)
12. Fully self-contained in one `.vue` file
13. Can be placed inside a `<slot />`
14. UI styled using DaisyUI
15. Icons rendered via Nuxt Icon (`<Icon />`) — never raw inline SVG icon paths or uninstalled UI library buttons
16. Help Modal with `<MathLatex />` physics explanation and CC BY 4.0 3D asset credits

---

## Layout and Sidebar Resizing Rules (STRICT)

- Sidebar width is controlled by a draggable vertical divider
- Cursor must be `col-resize`
- Minimum sidebar width: 260px
- Maximum sidebar width:
  - Static cap: 600px
  - Dynamic cap: `window.innerWidth - minimumCanvasWidth`

- Minimum canvas width: 300px

During resizing:

```
canvas width + sidebar width + resizer width ≤ window.innerWidth
```

If the user drags beyond allowed bounds:

- Clamp sidebar width automatically
- Canvas adjusts via flex-grow
- Layout must never overflow the viewport

---

## Panel 1 — Control Panel

Use DaisyUI inputs and controls.

Responsibilities:

- Expose adjustable parameters derived from the physics scenario
- Provide buttons:
  - Start / Restart Simulation
  - Pause / Resume Simulation

Behavior rules:

- Restart must reset:
  - Physics world
  - Simulation time
  - Logged data
  - Charts

- Pause must freeze physics stepping while allowing rendering

---

## Panel 2 — Chart Panel (Analysis Charts, Agent-Decided)

The Chart Panel must be placed **directly below the Control Panel** and designed by analyzing the physics, not by template.

You must:

1. Determine which variables best illustrate the system’s behavior
2. Choose appropriate plots based on physical meaning

Guidelines:

- Charts must make physical sense
- Prefer fewer, clearer plots
- Avoid meaningless or redundant graphs
- Axes must include:
  - Variable name
  - Physical meaning
  - Units when applicable

Possible chart types (scenario-dependent):

- Position vs time
- Velocity vs time
- Acceleration vs time
- Energy vs time
- Angle vs time
- Force vs time
- Phase-space plots when appropriate

Controls:

- Variable selector dropdown (if multiple plots are offered)
- Export Chart Data (CSV)

Charts must update **automatically in real time** as the simulation runs (do NOT require clicking a manual "Plot Chart" button):

- Throttle redraws gently (e.g., every 4 physics frames / ~15 Hz) so 3D rendering stays smooth at 60 FPS.
- Also force an immediate chart update when the user switches the plot variable, when the simulation pauses, and when the simulation finishes.
- Exported chart CSV must reflect exactly what is currently plotted.

---

## Panel 3 — Live Data Panel (Agent-Decided)

The Live Data Panel must be placed **at the bottom of the sidebar** and **designed by reasoning**, not by a fixed list.

You must:

1. Analyze the physics scenario
2. Identify physically meaningful, time-varying quantities
3. Decide which variables best help users understand the system in real time

Guidelines:

- Display a minimal but sufficient set of variables
- Prefer physically interpretable quantities over raw engine state
- Do not show redundant or irrelevant values
- Do not blindly display position or velocity components unless meaningful

Possible variables include (choose only what makes sense):

- Time
- Position, velocity, acceleration
- Forces
- Energy terms
- Angular quantities
- Constraint-related values
- Scenario-specific state variables

Labels must be clear and human-readable.

Include button:

- Export Simulation Data (CSV)

The CSV must include **all logged variables**, even if some are not currently displayed.

---

## Three.js Requirements

You must implement:

- Scene (with cohesive sky/background color and matching fog where appropriate)
- PerspectiveCamera
- WebGLRenderer (with `ACESFilmicToneMapping` and soft shadows when appropriate)
- OrbitControls (updated every frame, disposed on unmount)
- Appropriate lighting (e.g. `HemisphereLight` + shadow-casting `DirectionalLight`)
- Ground or environment built with reused/cloned Polyfork low-poly `.glb` assets where suitable
- Meshes that visually represent physics bodies (loaded via `usePolyforkModel()` with `createFallbackModel()` resilience)

Renderer and camera must respond to window resize events. All geometries, materials, loaded Polyfork models, controls, renderer, and Chart.js instances must be disposed in `onBeforeUnmount()`.

---

## Cannon-es Physics Requirements

You must implement:

- World with gravity derived from the scenario
- Required rigid bodies and constraints
- Fixed time step: 1 / 60
- Physics stepping on every animation frame
- A state abstraction suitable for logging
- Stop conditions if applicable

---

## Data Logging System

Maintain a reactive log array containing scenario-relevant variables.

Each entry must represent one simulation frame.

You must implement:

- `logFrame(state)`
- `clearLogs()`
- `exportLogsToCSV()`

---

## Chart.js System

- Use Chart.js line charts (`animation: false` for crisp real-time updates)
- Datasets and axes determined by scenario
- Charts update **automatically in real time** during simulation (throttled every few frames) and immediately when switching the selected variable, pausing, or finishing
- Support CSV export of plotted data

---

## Required Internal Functions

Inside `<script setup lang="ts">`, you must implement:

- `initThree()`
- `initPhysics()`
- `initOrbitControls()` (or initialize `OrbitControls` inside `initThree()`)
- `loadPolyforkAssets()` (loads & normalizes local `.glb` models with `usePolyforkModel()` and `Promise.allSettled()`, aligning `cannon-es` `halfExtents` and falling back gracefully via `createFallbackModel()`)
- `resetSimulation()`
- `stepSimulation()`
- Render loop
- Data logger
- Chart.js setup
- Window resize handler
- Draggable sidebar width logic
- Cleanup in `onBeforeUnmount()` (dispose loaded models, `controls`, `renderer`, `chartInstance`, cancel animation frame, remove event listeners)

All browser-only code must be wrapped in:

```
onMounted()
```

or guarded with:

```
if (import.meta.client)
```

---

## Optional Chapter Registration Checklist

When creating a **new chapter page** under `app/pages/Chapter/<Name>.vue` (not just a standalone component snippet):

- Generate a matching `800×500` SVG schematic under `public/images/sims/<slug>.svg` following `.agent/skills/sim-thumbnail/SKILL.md` and validate it with `node .agent/skills/sim-thumbnail/scripts/validate-svg.mjs`.
- Register the page in `app/pages/index.vue` (`simulations` array) and `app/components/Navbar.vue` (`chapters` array with a `lucide:*` icon).
- Run `pnpm build` to verify TypeScript, Vue SFC compilation, and Nitro bundling.
