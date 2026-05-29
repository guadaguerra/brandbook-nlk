---
phase: 04-theming-css-vars-tailwind-4
plan: 03
type: execute
wave: 1
depends_on: []
files_modified:
  - src/app/globals.css
autonomous: true
requirements: [THEME-01]
tags: [theming, tailwind, css, oklch]

must_haves:
  truths:
    - "`src/app/globals.css` contains an `@theme inline { ... }` block (Tailwind 4 idiomatic) with brand scale (50..950) for primary, secondary, accent + flat feedback (success, warning, danger, info) + flat surface (background, foreground, muted, border, ring, card, popover) and their `*-foreground` pairs"
    - "`src/app/globals.css` contains a `:root, :root[data-theme=\"light\"]` block defining light theme aliases (e.g. `--color-primary: var(--color-primary-600)`)"
    - "`src/app/globals.css` contains a `:root[data-theme=\"dark\"]` block defining dark theme alias overrides (e.g. `--color-primary: var(--color-primary-400)`)"
    - "Naming `danger` (not `destructive`) is the source of truth per D-08; no `--color-destructive*` token appears"
    - "All color values use `oklch(L C H)` format (Tailwind 4 idiomatic); no hex, no rgb, no hsl"
    - "No `@media (prefers-color-scheme: dark)` cascade exists in the file (system resolution is the inline script's responsibility per D-17)"
    - "Visual transition between light and dark themes is observably different (placeholder palettes ship with distinguishable values per D-05 Discretion)"
    - "Covers CONTEXT decisions D-01 (brand 50..950 scale per primary/secondary/accent), D-02 (feedback flat with `danger` not `destructive`), D-03 (surface flat tokens including muted/border/ring/card/popover with foreground pairs), D-04 (oklch(L C H) format), D-06 (dark transform — same scale, different alias targets), D-07 (scope of `*-foreground` pairs per brand/feedback/surface), D-09 (@theme inline block exact structure)"
  artifacts:
    - path: "src/app/globals.css"
      provides: "Tailwind 4 @theme inline tokens with light/dark per-attribute selectors"
      contains: "@theme inline"
      contains_also: '[data-theme="dark"]'
      contains_also_2: "oklch("
  key_links:
    - from: "src/app/globals.css"
      to: "Tailwind 4 utility class generation"
      via: "@theme inline block compiled by @tailwindcss/postcss"
      pattern: "@theme inline"
    - from: "src/app/globals.css"
      to: "src/app/layout.tsx (Plan 07) sets data-theme on <html>"
      via: "CSS attribute selector cascade"
      pattern: '\[data-theme="dark"\]'
---

<objective>
Rewrite `src/app/globals.css` completely, replacing the legacy `:root` + `@media (prefers-color-scheme: dark)` pattern (anti-target per D-17) with a Tailwind 4 `@theme inline` block that defines: (a) brand scale `50..950` for `primary`, `secondary`, `accent` (33 vars total — 11 stops × 3 brand families); (b) flat feedback tokens for `success`, `warning`, `danger` (NOT `destructive` per D-08), `info` + their `*-foreground` pairs; (c) flat surface tokens for `background`, `foreground`, `muted`, `border`, `ring`, `card`, `popover` + their `*-foreground` pairs; and per-theme alias overrides in `:root[data-theme="light"]` and `:root[data-theme="dark"]`. All values use `oklch(L C H)` (Tailwind 4 idiomatic). System resolution is the inline `<ThemeScript />` job in Plan 05 + 07 — no `@media (prefers-color-scheme: dark)` rule remains. Satisfies THEME-01.

Purpose: This file is the source-of-truth token block consumed by every Tailwind utility (`bg-primary`, `text-muted-foreground`, etc.) and observed by the data-theme attribute cascade. Token swap propagation to all surfaces (SC #4) hinges on this file alone. Placeholder oklch values (D-05) ship as visually-distinguishable stubs so each consumer project replaces them with its real palette.

Output:
- `src/app/globals.css` rewritten end-to-end. Old `--background`/`--foreground` simple vars deleted (verified zero non-CSS references via Plan 07 layout audit).
- File structure: `@import "tailwindcss";` → `@theme inline { ... }` (brand scale + flat feedback + flat surface) → `:root, :root[data-theme="light"] { ... }` (light aliases) → `:root[data-theme="dark"] { ... }` (dark overrides) → optional `body { background: var(--color-background); color: var(--color-foreground); }` style for default surface paint.
- Light theme and dark theme placeholders visually distinguishable when toggling `data-theme` attribute in DevTools.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/STATE.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-RESEARCH.md
@AGENTS.md

<interfaces>
<!-- The current globals.css is the anti-target. Reproduced for executor to delete entirely. -->

Current src/app/globals.css (TO BE REPLACED):
```css
@import "tailwindcss";

:root {
  --background: #ffffff;
  --foreground: #171717;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: #0a0a0a;
    --foreground: #ededed;
  }
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: Arial, Helvetica, sans-serif;
}
```

Why every piece must go:
- `--background`/`--foreground` simple vars are unused outside this file (per CONTEXT integration-points audit; grep `var\(--background\)` in `src/` returns matches only inside this file).
- `@media (prefers-color-scheme: dark)` cascade defeats user override → forbidden by D-17.
- `--font-geist-sans`/`--font-geist-mono` references are dead (no Geist font provider mounted in layout.tsx); drop them.
- `font-family: Arial, Helvetica, sans-serif` is a leftover from create-next-app default; drop (no font system in Phase 4 scope).
</interfaces>
</context>

<tasks>

<task type="auto" tdd="false">
  <name>Task 1: Rewrite globals.css with @theme inline token block + light/dark per-attribute selectors</name>
  <files>src/app/globals.css</files>
  <read_first>
    - src/app/globals.css (current anti-target — confirm structure before deletion)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-RESEARCH.md § "Pattern 1: Tailwind 4 `@theme inline` token block" lines 162-229 (full structure with oklch placeholder values — copy this as the skeleton)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md § "src/app/globals.css (REWRITE)" lines 861-908 (invariants list + replacement structure)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md § D-01..D-09 (token taxonomy: brand scale, feedback flat, surface flat, naming `danger`, oklch format, placeholder OK)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md § D-17 (no `.dark` class; no `@media (prefers-color-scheme: dark)`)
    - node_modules/tailwindcss/theme.css (reference for Tailwind 4 default palette using `oklch()` exclusively — for syntax sanity-check only, do NOT copy values)
  </read_first>
  <action>
    Replace the entire contents of `src/app/globals.css` with a single new file structured exactly as follows (per D-09 + RESEARCH Pattern 1):

    Line 1: `@import "tailwindcss";` (preserved — must be the first line).

    Block 1 — `@theme inline { ... }`:
      - Brand scale (33 vars): `--color-primary-50` through `--color-primary-950`, `--color-secondary-50..950`, `--color-accent-50..950`. Use 11 stops each: `50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950`. Each value is an `oklch(L C H)` triple — pick visually-distinguishable placeholders (RESEARCH lines 178-186 has a primary blue scale; secondary can use a slate hue (~250); accent can use a violet hue (~290) — purely placeholder per D-05). Same values in both light and dark themes (per D-06: brand scale is identical; only the alias indirection differs).
      - Semantic brand aliases: `--color-primary` + `--color-primary-foreground`; same pattern for `secondary` and `accent`. These reference brand scale stops via `var(--color-primary-600)` etc.
      - Feedback flat (8 vars): `--color-success`, `--color-success-foreground`, `--color-warning`, `--color-warning-foreground`, `--color-danger`, `--color-danger-foreground`, `--color-info`, `--color-info-foreground`. Direct `oklch()` values; flat per D-02. Use `danger` NOT `destructive` (D-08).
      - Surface flat (~10 vars): `--color-background`, `--color-foreground`, `--color-muted`, `--color-muted-foreground`, `--color-border`, `--color-ring`, `--color-card`, `--color-card-foreground`, `--color-popover`, `--color-popover-foreground`. Direct `oklch()` values for the LIGHT defaults.

    Block 2 — `:root, :root[data-theme="light"] { ... }`:
      - Re-affirm light aliases: `--color-primary: var(--color-primary-600);` `--color-primary-foreground: var(--color-primary-50);` Same for `secondary` and `accent` (use the same stop pair — `600` body, `50` foreground).
      - Note: surface flat values already exist in `@theme inline` block as light defaults — no need to repeat them here unless you want to be explicit. Reference D-09 — the pattern keeps them in `@theme inline` so light is "default".

    Block 3 — `:root[data-theme="dark"] { ... }`:
      - Override brand aliases: `--color-primary: var(--color-primary-400);` `--color-primary-foreground: var(--color-primary-950);` Same for `secondary` and `accent`. Per D-06: alias indirection differs per theme; brand scale itself stays identical.
      - Override surface vars: `--color-background`, `--color-foreground`, `--color-muted`, `--color-muted-foreground`, `--color-border`, `--color-ring`, `--color-card`, `--color-card-foreground`, `--color-popover`, `--color-popover-foreground` all get new `oklch()` values appropriate for dark mode (RESEARCH lines 213-228 has the full set as a skeleton). Surface values MUST be VISUALLY DIFFERENT from light values so DevTools attribute toggle is observable (D-05 Discretion — "stubs deben ser visualmente diferentes entre light/dark para validar el flow"). Example: light `--color-background: oklch(1 0 0)` (white); dark `--color-background: oklch(0.13 0.02 250)` (near-black with slight blue tint). Light `--color-foreground: oklch(0.15 0.02 250)`; dark `--color-foreground: oklch(0.96 0.005 250)`.

    Block 4 (optional but recommended) — `body { ... }`:
      - Set `background: var(--color-background); color: var(--color-foreground);` so the default paint follows the active theme. DROP the `font-family: Arial, Helvetica, sans-serif` (font system is out of Phase 4 scope).

    Hard rules:
      - **NO `@media (prefers-color-scheme: dark)` rule anywhere** (D-17). The inline script handles system resolution.
      - **NO `.dark` class selector** anywhere (D-17, THEME-01). Single source of truth = `data-theme` attribute.
      - **NO `--color-destructive*` token** (D-08). Naming is `danger`.
      - **NO `--font-geist-*` references** (carried over from create-next-app; the layout never wires a Geist font provider).
      - **All colors `oklch(L C H)`** (D-04, RESEARCH Pattern 1). No hex, no rgb, no hsl.
      - Comments OK in Spanish per AGENTS.md — explain intent of each block (`/* Brand scale: misma en ambos themes; aliases cambian */`, `/* Light defaults (también el fallback :root sin attr) */`, `/* Dark overrides */`).
      - Placeholder values are acceptable (D-05) — consumer projects swap the oklch triples for their real palette.

    Treat RESEARCH lines 170-229 as the literal copy skeleton; the executor SHOULD keep that exact structure with the placeholder oklch values it provides (they are research-vetted for "visually distinguishable" between light and dark).
  </action>
  <verify>
    <automated>grep -q '^@import "tailwindcss";' src/app/globals.css &amp;&amp; grep -qE '@theme inline\s*\{' src/app/globals.css &amp;&amp; grep -qE ':root\[data-theme="dark"\]' src/app/globals.css &amp;&amp; grep -qE ':root\[data-theme="light"\]' src/app/globals.css &amp;&amp; grep -c 'oklch(' src/app/globals.css | awk '{ if ($1 &lt; 30) exit 1 }' &amp;&amp; ! grep -E '@media \(prefers-color-scheme' src/app/globals.css &amp;&amp; ! grep -E '\.dark\s*\{' src/app/globals.css &amp;&amp; ! grep -E 'destructive' src/app/globals.css &amp;&amp; ! grep -E 'font-geist' src/app/globals.css &amp;&amp; ! grep -E '#[0-9a-fA-F]{3,6}\b' src/app/globals.css &amp;&amp; ! grep -E '\brgb\s*\(|\bhsl\s*\(' src/app/globals.css &amp;&amp; grep -qE '--color-primary-(50|100|200|300|400|500|600|700|800|900|950):' src/app/globals.css &amp;&amp; grep -qE '--color-secondary-(50|100|200|300|400|500|600|700|800|900|950):' src/app/globals.css &amp;&amp; grep -qE '--color-accent-(50|100|200|300|400|500|600|700|800|900|950):' src/app/globals.css &amp;&amp; grep -qE '--color-success:' src/app/globals.css &amp;&amp; grep -qE '--color-warning:' src/app/globals.css &amp;&amp; grep -qE '--color-danger:' src/app/globals.css &amp;&amp; grep -qE '--color-info:' src/app/globals.css &amp;&amp; grep -qE '--color-background:' src/app/globals.css &amp;&amp; grep -qE '--color-foreground:' src/app/globals.css &amp;&amp; grep -qE '--color-muted:' src/app/globals.css &amp;&amp; grep -qE '--color-border:' src/app/globals.css &amp;&amp; grep -qE '--color-ring:' src/app/globals.css &amp;&amp; grep -qE '--color-card:' src/app/globals.css &amp;&amp; grep -qE '--color-popover:' src/app/globals.css &amp;&amp; bun build</automated>
  </verify>
  <acceptance_criteria>
    - Source assertion: first line is exactly `@import "tailwindcss";`
    - Source assertion: file contains an `@theme inline {` block opener (whitespace flexible)
    - Source assertion: file contains both `:root[data-theme="dark"]` and `:root[data-theme="light"]` selector blocks
    - Source assertion: file contains at least 30 occurrences of `oklch(` (brand scale 33 + feedback 8 + surface ~10 = ~50+; ≥30 is safe lower bound)
    - Source removal: file does NOT contain `@media (prefers-color-scheme:` (D-17)
    - Source removal: file does NOT contain a `.dark {` selector
    - Source removal: file does NOT contain the substring `destructive` (D-08)
    - Source removal: file does NOT contain `font-geist` (drop legacy create-next-app refs)
    - Source removal: file contains zero hex color literals (no `#` followed by 3-6 hex chars)
    - Source removal: file contains zero `rgb(` or `hsl(` function calls
    - Source presence: brand scale vars exist for all three families (`--color-primary-50..950`, `--color-secondary-50..950`, `--color-accent-50..950`)
    - Source presence: flat feedback tokens exist (`--color-success`, `--color-warning`, `--color-danger`, `--color-info`)
    - Source presence: flat surface tokens exist (`--color-background`, `--color-foreground`, `--color-muted`, `--color-border`, `--color-ring`, `--color-card`, `--color-popover`)
    - Behavior: `bun build` completes successfully (Tailwind 4 PostCSS plugin compiles `@theme inline` without throwing)
    - Behavior: A utility class like `bg-primary` produces a `background-color: oklch(...)` computed style in DevTools (manual UAT; covered by Plan 07's integration verification — listed here for reference)
  </acceptance_criteria>
  <done>
    `src/app/globals.css` rewritten per D-01..D-09; brand scale + flat feedback + flat surface defined in `@theme inline`; light vs dark observable when toggling `data-theme` attribute; build passes; no anti-pattern tokens (destructive, .dark, @media prefers-color-scheme, hex, rgb, hsl) remain.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| build → browser | CSS file is bundled and served to the client as static styles. No dynamic insertion path. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-04-04 | Tampering (`<html>` attribute via cookie) | `[data-theme="dark"]` selector | mitigate | The selector is an attribute-value match against an enumerated string. The cookie value path is enforced upstream by Plan 04's `getRequestTheme` (whitelist via THEME_MODES) and Plan 05's inline script (`if (p === "light" || p === "dark")` strict check). The CSS file itself only defines style rules — it has no injection surface. |

The remaining STRIDE entries (T-04-01 cookie tampering, T-04-02 XSS, T-04-03 CSRF, T-04-05 DoS) are not relevant to a static CSS file. They are mitigated by other plans (Plan 02 validator, Plan 04 actions, Plan 05 inline script).
</threat_model>

<verification>
- `bun build` succeeds (Tailwind 4 compiles `@theme inline` without parser errors).
- `bun dev` starts and the page renders (visual sanity check, not enforced by smoke).
- `grep -c 'oklch('` in `src/app/globals.css` returns ≥ 30 (brand scale + feedback + surface = ~51 placeholders).
- Manual UAT (deferred to Plan 07's layout integration): open DevTools, toggle `data-theme="dark"` on `<html>`, observe `var(--color-background)` value change in computed styles of `body`.
</verification>

<success_criteria>
- THEME-01 satisfied: `src/app/globals.css` declares semantic tokens in `@theme inline` + `[data-theme="dark"]` overrides; no `tailwind.config.js`, no `next-themes`, no `.dark` class, no `@media (prefers-color-scheme: dark)` cascade.
- Brand scale `50..950` for `primary`/`secondary`/`accent` exists per D-01.
- Feedback flat tokens for `success`/`warning`/`danger`/`info` with `*-foreground` pairs exist per D-02 (naming `danger` NOT `destructive` per D-08).
- Surface flat tokens for `background`/`foreground`/`muted`/`border`/`ring`/`card`/`popover` with `*-foreground` pairs exist per D-03.
- All color values use `oklch(L C H)` format per D-04.
- Visual difference between light and dark themes is observable for the placeholder palette per D-05 Discretion.
</success_criteria>

<output>
After completion, create `.planning/phases/04-theming-css-vars-tailwind-4/04-03-SUMMARY.md`
</output>
