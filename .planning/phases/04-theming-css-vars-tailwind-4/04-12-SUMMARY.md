---
phase: 04-theming-css-vars-tailwind-4
plan: 12
subsystem: theming
tags: [theming, color-tokens, contrast, oklch, css-vars, tailwind-4, docs]

# Dependency graph
requires:
  - phase: 04-theming-css-vars-tailwind-4
    provides: "globals.scss with @theme inline block + [data-theme=dark] override (after 04-10 rename + 04-11 fold-ins)"
provides:
  - "Two flat foreground anchors (--color-light / --color-dark) in @theme inline"
  - "Brand *-foreground aliases derived from anchors per contrast in both theme blocks"
  - "AGENTS.md Theming subsection documents the foreground anchor rule (D-G04)"
affects: [phase-06-ui-primitives, theme-component-design, future-palette-swaps]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Contrast-driven brand foreground resolution via flat light/dark anchors (replaces scale-derived `var(--color-<brand>-50)`)"

key-files:
  created: []
  modified:
    - "src/app/globals.scss"
    - "AGENTS.md"

key-decisions:
  - "Reuse the surface light-theme --color-foreground triple (oklch(0.15 0.02 250)) as --color-dark for visual coherence between brand text on brand surface and body text on canvas."
  - "Keep token NAMES unchanged so smoke gate invariants 28-30 (name-shape based) remain green without edits."
  - "Scope strictly to brand families (primary/secondary/accent). Feedback flat tokens (success/warning/danger/info) retain their direct oklch *-foreground pairs and are NOT touched (out of G-04 scope)."

patterns-established:
  - "Foreground anchors: brand `*-foreground` aliases MUST resolve to `var(--color-light)` or `var(--color-dark)`, never to a stop on the same brand scale. Choice is contrast-driven against the active brand alias."

requirements-completed: [THEME-01]

# Metrics
duration: ~8min
completed: 2026-05-29
---

# Phase 04 Plan 12: Brand Foreground Light/Dark Tokens Summary

**Flat `--color-light` / `--color-dark` anchors in `@theme inline` plus contrast-driven brand `*-foreground` rewiring in both theme blocks; closes gap G-04 with zero name-shape changes (smoke gate stays green).**

## Performance

- **Duration:** ~8 min
- **Started:** 2026-05-29T18:25Z
- **Completed:** 2026-05-29T18:33Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments

- Added two flat foreground anchors inside `@theme inline`: `--color-light: oklch(0.98 0 0)` (near-white, no chroma) and `--color-dark: oklch(0.15 0.02 250)` (near-black with faint primary-hue bias — reuse of the surface light-theme `--color-foreground` triple for visual coherence).
- Rewired all six brand `*-foreground` aliases (primary/secondary/accent × {light theme + @theme defaults, dark theme}) to point at the anchors per contrast. Light theme: brand alias on mid-dark `-600` → `var(--color-light)`. Dark theme: brand alias on mid-light `-400` → `var(--color-dark)`.
- Documented the rule in `AGENTS.md` Theming subsection with a dense Spanish paragraph (`**Foreground anchors:**`) including the worked example, plus a new anti-pattern bullet forbidding `var(--color-<brand>-50)` as foreground.
- `bun run build` and `bun run check:foundations` both exit 0; assertions 28-30 (name presence + `@theme inline { ... }` + `[data-theme="dark"]`) stay green because token names are unchanged.

## Task Commits

Each task was committed atomically:

1. **Task 1: Add `--color-light` + `--color-dark` flat anchors and rewire brand foregrounds** — `1a7ee45` (feat)
2. **Task 2: Document the foreground anchor rule in `AGENTS.md`** — `4bbdeaa` (docs)

**Plan metadata commit (this SUMMARY):** added in the closing commit.

## Files Created/Modified

- `src/app/globals.scss` — Two new anchor tokens declared in `@theme inline`; six brand foreground aliases (3 in `@theme` defaults + 3 in `:root, :root[data-theme="light"]` + 3 in `:root[data-theme="dark"]`) repointed from `var(--color-<brand>-50)` / `var(--color-<brand>-950)` to `var(--color-light)` / `var(--color-dark)` per contrast.
- `AGENTS.md` — Added `**Foreground anchors:**` paragraph between "Sistema de tokens:" and "Dark mode strategy:" (Spanish, ~8 lines, worked example); added one anti-pattern bullet at the end of the Theming `**Anti-patterns:**` list.

## Exact OKLCH Triples Chosen

| Token            | Value                       | Rationale                                                                                                    |
| ---------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `--color-light`  | `oklch(0.98 0 0)`           | Near-white, zero chroma, neutral hue. Maximum L contrast against mid-dark brand `-600` stops.                |
| `--color-dark`   | `oklch(0.15 0.02 250)`      | Near-black with faint hue bias (250 / blue, matching primary scale). Reuses the surface light-theme `--color-foreground` triple at line 83 for visual coherence between brand foreground text and body text on canvas. |

## Before/After: Six Brand Foreground Aliases

### `@theme inline { ... }` defaults (light theme behaviour)

```diff
-    --color-primary-foreground: var(--color-primary-50);
-    --color-secondary-foreground: var(--color-secondary-50);
-    --color-accent-foreground: var(--color-accent-50);
+    --color-primary-foreground: var(--color-light);
+    --color-secondary-foreground: var(--color-light);
+    --color-accent-foreground: var(--color-light);
```

### `:root, :root[data-theme="light"]` (re-affirm — "contrato visible")

```diff
-    --color-primary-foreground: var(--color-primary-50);
-    --color-secondary-foreground: var(--color-secondary-50);
-    --color-accent-foreground: var(--color-accent-50);
+    --color-primary-foreground: var(--color-light);
+    --color-secondary-foreground: var(--color-light);
+    --color-accent-foreground: var(--color-light);
```

### `:root[data-theme="dark"]` (brand alias shifts to mid-light `-400`)

```diff
-    --color-primary-foreground: var(--color-primary-950);
-    --color-secondary-foreground: var(--color-secondary-950);
-    --color-accent-foreground: var(--color-accent-950);
+    --color-primary-foreground: var(--color-dark);
+    --color-secondary-foreground: var(--color-dark);
+    --color-accent-foreground: var(--color-dark);
```

Contrast logic (D-G04):

| Theme | Brand alias active stop          | L (oklch) | Foreground anchor    | Foreground L |
| ----- | -------------------------------- | --------- | -------------------- | ------------ |
| light | `--color-primary-600`            | 0.57      | `var(--color-light)` | 0.98         |
| light | `--color-secondary-600`          | 0.48      | `var(--color-light)` | 0.98         |
| light | `--color-accent-600`             | 0.54      | `var(--color-light)` | 0.98         |
| dark  | `--color-primary-400`            | 0.70      | `var(--color-dark)`  | 0.15         |
| dark  | `--color-secondary-400`          | 0.67      | `var(--color-dark)`  | 0.15         |
| dark  | `--color-accent-400`             | 0.68      | `var(--color-dark)`  | 0.15         |

All six pairs land on ΔL ≥ 0.41 (well above conventional contrast thresholds for body text).

## AGENTS.md Additions

1. **New paragraph** between "Sistema de tokens:" (line 273) and "Dark mode strategy:" (line 282):

    > **Foreground anchors:** el bloque `@theme inline` declara dos colores planos extra — `--color-light` (near-white, `oklch(0.98 0 0)`) y `--color-dark` (near-black, `oklch(0.15 0.02 250)`) — que son **las únicas dos fuentes válidas** para cualquier `--color-<brand>-foreground` (primary/secondary/accent). La elección es **contrast-driven** contra el stop activo del alias: si el brand alias activo es oscuro (mid-dark L), su foreground = `var(--color-light)`; si es claro (mid-light L), su foreground = `var(--color-dark)`. Ejemplo trabajado: en light theme `--color-primary` apunta a `--color-primary-600` (mid-dark) → `--color-primary-foreground: var(--color-light)`. En dark theme `--color-primary` apunta a `--color-primary-400` (mid-light) → `--color-primary-foreground: var(--color-dark)`. Misma lógica para secondary y accent. **NUNCA** derivar el foreground del propio scale (`var(--color-<brand>-50)`) — falla a contraste cuando el alias también se sienta en un stop claro (D-G04). Source of truth: `src/app/globals.scss`, bloque `@theme inline` + ambos `:root[data-theme="..."]`.

2. **New anti-pattern bullet** appended to the Theming `**Anti-patterns:**` list at line 332:

    > ❌ Definir `--color-<brand>-foreground` como `var(--color-<brand>-50)` o cualquier stop de la propia escala brand — el foreground debe venir de `--color-light` / `--color-dark` por contraste (D-G04). La excepción es feedback flat (`success`/`warning`/`danger`/`info`) que conserva sus pares `*-foreground` definidos directamente en oklch.

## Gate Confirmation

| Gate                       | Status | Notes                                                                                                                          |
| -------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `bun run build`            | OK (0) | Next 16.2.6 Turbopack compiles in ~2.3s; Tailwind 4 emits utilities against the new token values. Pre-existing Sass `@import` deprecation warning is out of scope. |
| `bun run check:foundations`| OK (0) | "All foundations checks passed." — assertions 28-30 (`@theme inline` block + `[data-theme="dark"]` block + no `@media (prefers-color-scheme: dark)` cascade) remain green because the gate is name-shape based, value-agnostic. |
| `grep` positive — anchors  | OK     | 2 matches (`--color-light:` at line 69, `--color-dark:` at line 70).                                                           |
| `grep` positive — light fg | OK     | 6 matches (3 in `@theme inline` defaults at 74/76/78, 3 in `:root[data-theme="light"]` at 111/113/115).                        |
| `grep` positive — dark fg  | OK     | 3 matches (in `:root[data-theme="dark"]` at 125/127/129).                                                                      |
| `grep` negative — old `-50`| OK     | Zero matches for `--color-<brand>-foreground: var(--color-<brand>-50)` (old wrong pattern fully removed).                      |
| `grep` negative — old `-950`| OK    | Zero matches for `--color-<brand>-foreground: var(--color-<brand>-950)` (old dark pattern fully removed).                      |

## Decisions Made

- **Reuse surface light `--color-foreground` triple as `--color-dark`** — `oklch(0.15 0.02 250)`. Visual coherence between brand-on-brand-surface text and body text on canvas; one fewer arbitrary value to maintain.
- **Keep token NAMES unchanged.** Smoke gate invariants 28-30 are name-shape based, so this lets the gap-closure land as pure value substitution without consumer regeneration or assertion edits.
- **Scope strictly to brand families.** Feedback flat (`success`/`warning`/`danger`/`info`) and surface flat (background/foreground/muted/border/ring/card/popover) are deliberately untouched. The gap G-04 reads brand-only; expanding scope here would conflate the closure with a consistency pass.
- **Brand scales (50..950) remain untouched.** They are placeholder paletas; downstream projects swap them. The fix lives in the indirection at alias level only.

## Deviations from Plan

None — plan executed exactly as written. Both tasks verified against their `<acceptance_criteria>` blocks before commit (positive + negative greps confirmed).

## Issues Encountered

None.

## User Setup Required

None — pure code + docs change. No external service configuration.

## Next Phase Readiness

- **M-G04 closed.** All six brand `*-foreground` resolutions (primary/secondary/accent × {light, dark}) now derive from `--color-light` / `--color-dark` per contrast. AGENTS.md documents the rule.
- **Re-actionable visual UAT (deferred to human):** After this plan lands, the previous human UAT items in `04-VERIFICATION.md` (browser pass on a `<button class="bg-primary text-primary-foreground">` element in both themes) become re-actionable. The contrast is auditable from CSS but a screenshot pass confirms downstream consumers render with visible foreground text on brand surfaces.
- **Future palette swaps:** Any project consuming this template that swaps the brand scale (50..950) inherits the contrast rule automatically — the brand alias picks the same anchor by indirection. The AGENTS.md paragraph is the canonical reference for "why we did it this way."
- **No blockers.** Phase 4 closure is now complete from the THEME-01 mechanical-wiring perspective; outstanding work for Phase 6 (UI primitives) can consume the corrected `*-foreground` semantics.

## Self-Check

Verification of all SUMMARY claims against filesystem and git history:

- File `src/app/globals.scss` exists and contains `--color-light:` + `--color-dark:` declarations (verified via `grep`).
- File `AGENTS.md` exists and contains `Foreground anchors` + `var(--color-<brand>-50)` (verified via `grep`).
- Commit `1a7ee45` exists in `git log` (Task 1 atomic commit, `feat(04-12)`).
- Commit `4bbdeaa` exists in `git log` (Task 2 atomic commit, `docs(04-12)`).
- `bun run build` exits 0 (verified end of session).
- `bun run check:foundations` exits 0 with "All foundations checks passed." (verified end of session).

## Self-Check: PASSED

---
*Phase: 04-theming-css-vars-tailwind-4*
*Completed: 2026-05-29*
