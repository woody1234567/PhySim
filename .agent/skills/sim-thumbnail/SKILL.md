---
name: sim-thumbnail
description: >-
  Generate cohesive SVG schematic thumbnails for PhySim simulation chapter pages
  and wire them into app/pages/index.vue. Use when adding a new simulation page,
  replacing placeholder card images, or updating an existing simulation
  thumbnail under public/images/sims/.
---

# Simulation Page Thumbnail (`sim-thumbnail`)

Generate a clean, physically accurate `800×500` (16:10) vector schematic SVG for
a PhySim simulation chapter and wire it into `app/pages/index.vue`.

## Project Conventions

- **Card geometry** ([SimCard.vue](../../../app/components/SimCard.vue)):
  `w-96` card with `px-10` padding and `h-48 w-full object-cover` renders the
  image at ~`304×192px` (`1.583` ratio). Use `viewBox="0 0 800 500"` (`1.60`
  ratio) so nothing crops unexpectedly.
- **Asset location**: `public/images/sims/<slug>.svg` (lowercase kebab-case).
- **Registration**: Add or update `image: "/images/sims/<slug>.svg"` in the
  `simulations` array of [index.vue](../../../app/pages/index.vue).
- **Existing examples**: See `public/images/sims/` (`pendulum.svg`,
  `projectile.svg`, `incline.svg`, `three-body.svg`, `doppler.svg`,
  `stopping-distance.svg`, `rutherford.svg`) to match the house visual style.

## Workflow

### 1. Inspect the simulation source first

Read the target chapter page (typically `app/pages/Chapter/<Name>.vue`) and any
component it wraps under `app/components/` to capture:

- Actual background color (dark slate/space vs. light indigo).
- Exact geometry of bodies/objects (e.g., sphere vs. block, ramp direction).
- Primary object, vector, and trail colors used in the live simulation.
- Key physical parameters, equations, and quantities worth illustrating.

### 2. Design the schematic for card scale

Because the `800×500` canvas is displayed at ~`0.38×` scale inside `SimCard`:

- **Font sizes**: Use `20–30px` (semi-bold/bold) for labels and formulas so
  they remain legible at thumbnail size. Use system sans-serif stack:
  `font-family="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"`.
- **Safe margins**: Keep labels, arrows, and focal objects comfortably inside
  `x ∈ [32, 768]`, `y ∈ [32, 468]` to avoid edge clipping.
- **Visual polish**:
  - Layered `<linearGradient>` background + subtle low-opacity `<pattern>` grid
    (or starfield for space scenes).
  - Soft `<feGaussianBlur>` glow filters for focal particles/trails and
    `<radialGradient>` shading for 3D-like spheres.
  - High-contrast formula pill in a quiet corner (optional, e.g. top-left).
  - Keep `<text>` concise—symbols, short labels, and key equations only.
- **ID namespacing**: Prefix every `<defs>` ID (`linearGradient`,
  `radialGradient`, `pattern`, `filter`, `marker`) with `<slug>-` to avoid
  collisions.
- **XML safety**: Never place bare `&` in text or XML comments (use `&amp;` or
  `and`).

### 3. Compute exact physics geometry (when applicable)

For curved trajectories, wave interference, force decomposition, or multi-step
motion, write a small temporary `.mjs` generator script (using `node`, no extra
packages needed) rather than hand-estimating path points. Verify that:

- Angles, vectors, and decomposed components (e.g., `mg`, `mg sinθ`, `mg cosθ`)
  align mathematically.
- Curves and endpoints stay cleanly framed inside `800×500` with balanced
  whitespace.

Save the final output directly to `public/images/sims/<slug>.svg`.

### 4. Validate the SVG

Run the bundled validator script:

```powershell
node .agent/skills/sim-thumbnail/scripts/validate-svg.mjs public/images/sims/<slug>.svg
```

(Pass `public/images/sims` to validate all thumbnails at once.)

Confirm:
- `viewBox="0 0 800 500"` check passes.
- `balanced=true`, `badAmp=false`, `badVal=false` (no `NaN`, `undefined`, or
  `null` in generated coordinates).
- No `<text>` coordinate warnings (labels too close to edges).

Fix any reported issues and re-run until the command exits with code `0`.

### 5. Wire into `app/data/simulations.ts`

Update (or add) the entry in `SIMULATIONS` inside
[`app/data/simulations.ts`](../../../app/data/simulations.ts) with bilingual
`en` / `zh-TW` fields (following `.agent/skills/physim-i18n/SKILL.md`):

```ts
{
  id: "<slug>",
  title: {
    en: "<English Title>",
    "zh-TW": "<繁體中文標題>",
  },
  description: {
    en: "<Short English description>",
    "zh-TW": "<簡短繁體中文說明>",
  },
  image: "/images/sims/<slug>.svg",
  to: "/Chapter/<PageName>",
  icon: "lucide:<icon-name>",
  category: "<category-id>",
  keywords: ["<english terms>", "<中文關鍵字>"],
}
```

### 6. Report clearly

Summarize the created SVG path, the palette/physics elements matched from the
chapter source, and the validator result. If the workspace lacks `node_modules`
or visual screenshot rendering cannot run in the environment, state that
explicitly rather than claiming a build or screenshot check passed.
