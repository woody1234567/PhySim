---
name: physim-i18n
description: >-
  Add English (en) and Traditional Chinese (zh-TW) bilingual i18n support to
  PhySim pages, simulation chapters, charts, and metadata using the project's
  useI18n() composable. Use whenever creating or updating any page under
  app/pages/, simulation chapter under app/pages/Chapter/, or registration entry
  in app/data/simulations.ts.
---

# PhySim Bilingual i18n (`en` / `zh-TW`)

All newly generated pages and simulation chapters in PhySim **must** support both
**English (`en`)** and **Traditional Chinese (`zh-TW`)** using the built-in
[`useI18n()`](../../../app/composables/useI18n.ts) composable. Do **not** install
`@nuxtjs/i18n` or create separate locale-prefixed routes.

## Core API (`app/composables/useI18n.ts`)

`useI18n()` is auto-imported by Nuxt and exposes:

- `locale`: reactive `Ref<"en" | "zh-TW">` (default `"en"`, persisted to `localStorage` under `"physim-locale"`, automatically syncs `<html lang>` between `en` and `zh-Hant`).
- `setLocale(next)` / `toggleLocale()`: switch active language.
- `t`: computed shared dictionary (`nav`, `hero`, `home`, `search`, `about`, `footer`).
- `l(text)`: helper returning `text[locale.value]` for `{ en: string; "zh-TW": string }` objects (`LocalizedText`).
- `formatCount(count, singular, plural)`: replaces `{count}` in count templates.

## Conventions for New Pages

### 1. Shared / static pages (`app/pages/*.vue`)

- Add shared UI strings under both `messages.en` and `messages["zh-TW"]` in
  `app/composables/useI18n.ts`, then bind via `t.<section>.*`.
- Localize page metadata (`useHead` / `useSeoMeta`) reactively with `computed()`
  so titles and descriptions update when switching languages.
- Keep all icons using Nuxt Icon (`<Icon name="lucide:..." />`).

### 2. Simulation chapter pages (`app/pages/Chapter/<Name>.vue`)

Keep page-specific translations self-contained inside `<script setup lang="ts">`
so each simulation stays modular and easy to maintain:

```ts
const { locale } = useI18n();
const isZh = computed(() => locale.value === "zh-TW");

const ui = computed(() =>
  isZh.value
    ? {
        title: "斜面運動模擬",
        start: "開始 / 重置",
        pause: "暫停",
        resume: "繼續",
        // ... all visible labels, buttons, tooltips, help modal text
      }
    : {
        title: "Incline Motion Simulation",
        start: "Start / Reset",
        pause: "Pause",
        resume: "Resume",
        // ...
      },
);
```

### 3. What must be localized

Ensure **no** user-facing strings remain hardcoded in a single language:

- Page titles, overlays, status badges, and loading / fallback notices
- Sidebar panel headers (`Control Panel`, `Analysis Charts`, `Live Data`)
- Parameter labels, units descriptions, dropdown `<option>` text, and action buttons (`Start / Restart`, `Pause / Resume`, `Export CSV`, `Help`)
- Live Data readout labels and units explanations
- **Help Modal**: title, concept overview, equation explanations (keep `<MathLatex>` formulas in standard math notation), control instructions, and CC BY 4.0 3D asset credits heading/labels
- **Chart.js / Canvas text**: chart titles, dataset labels, axis labels (`x` / `y`), tooltips, and any custom `<canvas>` labels
- **CSV export**: keep physical numeric values clean; localize headers or keep standard SI header units consistently

### 4. Reactive updates for Chart.js & imperative canvases

Imperative libraries (Chart.js, custom 2D `<canvas>` gauges/overlays) do **not**
update automatically when `locale` changes. Always add a watcher:

```ts
watch(locale, () => {
  updateChartLabels(); // rebuild dataset labels, axis titles, and call chart.update()
});
```

### 5. Registering in `app/data/simulations.ts`

When adding a new simulation chapter, register it in
[`app/data/simulations.ts`](../../../app/data/simulations.ts) under the
matching `category` with **both** languages and bilingual search keywords:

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

This automatically populates the homepage domain section and the Navbar
`SimSearchModal` (`Ctrl+K` / `Cmd+K`).

## Verification Checklist

- Switch between `EN` and `中文` in the navbar and verify **every** visible label, button, modal section, and dropdown updates immediately.
- Verify Chart.js dataset labels and axis titles refresh without restarting the simulation.
- Check Traditional Chinese phrasing is natural physics terminology (e.g., 簡諧運動, 萬有引力, 動量守恆, 阻尼係數, 靜摩擦係數).
- Run `./node_modules/.bin/nuxt build` (or `pnpm build`) to confirm no TypeScript or Vue template errors.
