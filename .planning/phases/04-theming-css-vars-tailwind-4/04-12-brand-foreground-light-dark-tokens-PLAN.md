---
phase: 04-theming-css-vars-tailwind-4
plan: 12
type: execute
wave: 2
depends_on: [04-10]
files_modified:
  - src/app/globals.scss
  - AGENTS.md
autonomous: true
gap_closure: true
requirements: [THEME-01]
tags: [theming, color-tokens, contrast, oklch, docs]

must_haves:
  truths:
    - "`src/app/globals.scss` `@theme inline` block declares two flat foreground anchors: `--color-light` (near-white, e.g. `oklch(0.98 0 0)` or close) and `--color-dark` (near-black, e.g. `oklch(0.15 0.02 250)` or close — the existing surface-foreground value in light theme is a valid choice for `--color-dark`)."
    - "For each brand family (primary, secondary, accent), the `--color-<brand>-foreground` alias resolves to one of `--color-light` or `--color-dark` — NOT to `var(--color-<brand>-50)` or any other stop on the brand scale. The choice is contrast-driven against the *active* `--color-<brand>` value: if `--color-<brand>` (in the current theme block) is light (high L in oklch terms), `--color-<brand>-foreground` = `var(--color-dark)`; if it is dark, `--color-<brand>-foreground` = `var(--color-light)`."
    - "Both `:root[data-theme=\"light\"]` (or the `:root` default block) AND `:root[data-theme=\"dark\"]` honor the contrast rule. Concretely: in light theme `--color-primary` resolves to `--color-primary-600` (mid-dark) → foreground = `--color-light`. In dark theme `--color-primary` resolves to `--color-primary-400` (mid-light) → foreground = `--color-dark`. Same logic applied to secondary and accent."
    - "Token NAMES are unchanged (`--color-primary-foreground`, `--color-secondary-foreground`, `--color-accent-foreground` continue to exist). Only the VALUES change: from `var(--color-<brand>-50)` (and `--color-<brand>-950` in dark) to `var(--color-light)` / `var(--color-dark)` per contrast. Because names are unchanged, smoke gate invariants 28-30 stay green without edits."
    - "Optional but recommended: `--color-success-foreground`, `--color-warning-foreground`, `--color-danger-foreground`, `--color-info-foreground` are reviewed for the same pattern. If any feedback-flat value is already a near-white/near-black, the alias may be replaced with `var(--color-light)` / `var(--color-dark)`. NOT REQUIRED for closing G-04 — the gap is scoped to brand families — but executor may include this as a defensive consistency pass if the edit cost is trivial."
    - "`AGENTS.md` Theming subsection documents the new rule in a paragraph titled e.g. `**Foreground anchors:**` explaining: (a) flat `--color-light` / `--color-dark` exist as the only two valid sources of `*-foreground` for brand aliases; (b) the contrast logic; (c) why the lightest scale stop is NOT a valid foreground (poor contrast when the brand alias also sits on a light stop)."
    - "`bun run check:foundations` exits 0 — invariants 28-29 still pass because the regex assertions look for `@theme inline {` + `[data-theme=\"dark\"]` + absence of `@media (prefers-color-scheme: dark)`, none of which change."
    - "`bun run build` exits 0 — Tailwind 4 emits utilities for the updated token values; no name change → no consumer regeneration required."
  artifacts:
    - path: "src/app/globals.scss"
      provides: "Flat foreground anchors + brand foreground aliases derived from contrast, in both light and dark theme blocks"
      contains: "--color-light"
      contains_also: "--color-dark"
    - path: "AGENTS.md"
      provides: "Theming subsection paragraph documenting the light/dark foreground anchor rule"
      contains: "--color-light"
      contains_also: "Foreground anchors"
  key_links:
    - from: "src/app/globals.scss `@theme inline`"
      to: "Tailwind 4 utility generator"
      via: "Tailwind 4 reads --color-* tokens and emits bg-*/text-* utilities"
      pattern: "--color-light"
    - from: "src/app/globals.scss `:root[data-theme=\"light\"]` / `:root[data-theme=\"dark\"]`"
      to: "brand foreground aliases"
      via: "alias indirection chooses --color-light or --color-dark per contrast"
      pattern: "var\\(--color-(light|dark)\\)"
---

<objective>
Close gap G-04: rewrite the brand `*-foreground` token resolution so it derives from a flat `--color-light` / `--color-dark` pair chosen per contrast against the active brand stop, not from the lightest stop of the same brand scale. The current shape (`--color-primary-foreground: var(--color-primary-50)`) yields poor contrast when the brand alias also sits on a light stop — exactly the failure mode the owner flagged. Apply the contrast rule consistently in BOTH the light theme block (`:root, :root[data-theme="light"]`) AND the dark theme block (`:root[data-theme="dark"]`). Token names stay identical so the smoke gate invariants (which check name presence and structural shape, not values) remain green and no Tailwind utility consumer needs regeneration. Document the new rule in the root `AGENTS.md` Theming subsection so any future change to the brand scale uses the same contrast-driven foreground logic.

Purpose:
- Owner feedback (G-04): "Si nosotros definimos a `--color-primary-600` como el `--color-primary`, su color de foreground debe ser `--color-light` o `--color-dark` en función de si tiene un contraste visible." The flat-anchor model is the canonical Material 3 / shadcn-style "on-color" approach; the current scale-derived model is the easy-but-wrong shortcut.
- Smoke gate is robust to the change: the assertions test for `@theme inline { ... }` block + `[data-theme="dark"]` block + token NAMES, never specific VALUE patterns. The fix lands purely as value substitution + two new flat anchors.
- The `globals.scss` file is the single source of truth for tokens (per PROJECT.md + AGENTS.md theming subsection). Documenting the rule in AGENTS.md ensures future swaps of the brand palette stay correct.
- Depends on plan 04-10 having renamed `globals.css` → `globals.scss`; this plan operates on the renamed file.

Output:
- `src/app/globals.scss` — two new tokens (`--color-light`, `--color-dark`) declared inside `@theme inline`; the six brand `*-foreground` aliases (primary/secondary/accent × {light theme, dark theme}) point to one of those two anchors per contrast.
- `AGENTS.md` Theming subsection — paragraph documenting the rule with a worked example.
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
@.planning/phases/04-theming-css-vars-tailwind-4/04-RESEARCH.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-VERIFICATION.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-03-SUMMARY.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-10-SUMMARY.md
@./CLAUDE.md
@./AGENTS.md

# Files being mutated (after 04-10 lands)
@./src/app/globals.scss

<interfaces>
<!-- Existing token surface in @theme inline (as of plan 04-03 / before this plan):
     - Brand scales 50..950 for primary/secondary/accent (hue-fixed, L stepping)
     - Brand semantic aliases (light defaults): --color-primary = var(--color-primary-600), etc.
     - Brand foreground aliases (light defaults, WRONG per G-04):
         --color-primary-foreground: var(--color-primary-50);
         --color-secondary-foreground: var(--color-secondary-50);
         --color-accent-foreground: var(--color-accent-50);
     - Feedback flat (success/warning/danger/info + *-foreground)
     - Surface flat (background/foreground/muted/border/ring/card/popover + *-foreground)

     Dark theme block overrides (existing, WRONG per G-04):
       --color-primary: var(--color-primary-400);
       --color-primary-foreground: var(--color-primary-950);
       --color-secondary: var(--color-secondary-400);
       --color-secondary-foreground: var(--color-secondary-950);
       --color-accent: var(--color-accent-400);
       --color-accent-foreground: var(--color-accent-950);

     Required result:
       @theme inline {
         /* ... existing scales ... */
         --color-light: oklch(0.98 0 0);            /* near-white anchor */
         --color-dark: oklch(0.15 0.02 250);        /* near-black anchor (same as current --color-foreground light) */
         /* brand semantic aliases (light defaults) */
         --color-primary: var(--color-primary-600);
         --color-primary-foreground: var(--color-light);     /* mid-dark stop → light foreground */
         --color-secondary: var(--color-secondary-600);
         --color-secondary-foreground: var(--color-light);
         --color-accent: var(--color-accent-600);
         --color-accent-foreground: var(--color-light);
         /* ... rest unchanged ... */
       }
       :root, :root[data-theme="light"] {
         /* Re-affirm brand aliases (matches @theme defaults) */
         --color-primary: var(--color-primary-600);
         --color-primary-foreground: var(--color-light);
         /* ...secondary, accent... */
       }
       :root[data-theme="dark"] {
         /* Brand aliases now sit on lighter stops (400) → require dark foreground */
         --color-primary: var(--color-primary-400);
         --color-primary-foreground: var(--color-dark);
         --color-secondary: var(--color-secondary-400);
         --color-secondary-foreground: var(--color-dark);
         --color-accent: var(--color-accent-400);
         --color-accent-foreground: var(--color-dark);
         /* surface tokens unchanged */
       }
-->
</interfaces>
</context>

<tasks>

<task type="auto" tdd="false">
  <name>Task 1: Add `--color-light` + `--color-dark` flat anchors and rewire brand foregrounds to derive from them in both theme blocks</name>
  <files>src/app/globals.scss</files>
  <read_first>
    @./src/app/globals.scss (full file post-04-10 rename — same content as the previous globals.css)
  </read_first>
  <action>
    Step 1 — Add two new flat tokens inside the `@theme inline { ... }` block, near the top of the semantic-aliases section (after the brand scales but before the existing brand semantic aliases). Recommended values:
    - `--color-light: oklch(0.98 0 0);` — near-white, no chroma, neutral. Chosen for maximum contrast vs mid-dark brand stops.
    - `--color-dark: oklch(0.15 0.02 250);` — near-black with a faint hue bias matching the primary scale's hue (250 / blue). This value already exists in the file as `--color-foreground` in light theme (line 83) — reuse the same triple for visual coherence with the surface foreground.
    - Add a short Spanish comment above the pair explaining the rule: "Foreground anchors: dos colores planos (claro + oscuro) que se eligen como `*-foreground` de cualquier brand alias en función del contraste contra el stop activo. Sustituye el patrón anterior `var(--color-<brand>-50)` que rompía en stops de brillo similar."

    Step 2 — Inside the SAME `@theme inline` block, rewrite the three brand foreground aliases (currently `var(--color-primary-50)`, `var(--color-secondary-50)`, `var(--color-accent-50)`) to derive from the new anchors:
    - `--color-primary` defaults to `var(--color-primary-600)` (mid-dark) → `--color-primary-foreground: var(--color-light);`.
    - `--color-secondary` defaults to `var(--color-secondary-600)` (mid-dark) → `--color-secondary-foreground: var(--color-light);`.
    - `--color-accent` defaults to `var(--color-accent-600)` (mid-dark) → `--color-accent-foreground: var(--color-light);`.

    Step 3 — Inside the `:root, :root[data-theme="light"]` block (currently lines ~99-107 of the source), re-affirm the same three foreground aliases pointing at `var(--color-light)`. The values match the `@theme inline` defaults; the re-affirm follows the existing documentation convention (D-IN-03 / IN-03 flagged this as a possible duplication, but the project owner kept the re-affirm for "contrato visible" reasons — preserve the pattern here, just update the values).

    Step 4 — Inside the `:root[data-theme="dark"]` block (currently lines ~114-132), the brand aliases shift up the scale to lighter stops (`var(--color-primary-400)` etc., mid-light L ~0.7). The required foregrounds become `var(--color-dark)`:
    - `--color-primary-foreground: var(--color-dark);` (was `var(--color-primary-950)`).
    - `--color-secondary-foreground: var(--color-dark);` (was `var(--color-secondary-950)`).
    - `--color-accent-foreground: var(--color-dark);` (was `var(--color-accent-950)`).
    - Leave the surface tokens (`--color-background`, `--color-foreground`, `--color-muted`, `--color-border`, `--color-ring`, `--color-card`, `--color-popover` + their `-foreground`) exactly as they are — those are independent of the brand-foreground contrast rule.

    Step 5 — Do NOT change feedback-flat token NAMES or values in this task. The gap is scoped to brand families. (Optional consistency pass mentioned in must_haves is not required.)

    Step 6 — Confirm via grep that no `var(--color-<brand>-50)` or `var(--color-<brand>-950)` patterns remain as foreground values inside any of the three blocks. They MAY still appear elsewhere (e.g. if a future block uses 50 as a background — none today, but the negative grep is scoped to the foreground-alias lines).

    Note: the executor should NOT change the brand scale (50..950) values. Those are placeholder paletas; the gap is purely about the indirection from the alias level.
  </action>
  <acceptance_criteria>
    - `grep -c '\-\-color-light:' src/app/globals.scss` returns ≥ 1 (anchor declared).
    - `grep -c '\-\-color-dark:' src/app/globals.scss` returns ≥ 1 (anchor declared).
    - `grep -n '\-\-color-primary-foreground:.*var(\-\-color-light)' src/app/globals.scss` returns at least one match (light theme block + @theme inline default).
    - `grep -n '\-\-color-primary-foreground:.*var(\-\-color-dark)' src/app/globals.scss` returns at least one match (dark theme block).
    - `grep -n 'color-primary-foreground:.*var(--color-primary-50)' src/app/globals.scss` returns ZERO matches (old wrong pattern removed).
    - `grep -n 'color-primary-foreground:.*var(--color-primary-950)' src/app/globals.scss` returns ZERO matches (old dark pattern removed).
    - Same negative-grep checks for `-secondary-foreground` and `-accent-foreground`.
    - `bun run check:foundations` exits 0 (assertions 28-30 still pass; token names unchanged).
    - `bun run build` exits 0 (Tailwind 4 generates utilities against the new values).
  </acceptance_criteria>
  <verify>
    <automated>bun run check:foundations</automated>
  </verify>
  <done>Brand foreground aliases derive from `--color-light` / `--color-dark` per contrast in both theme blocks; smoke gate + build remain green; the gap-flagged failure mode (foreground = lightest stop of same scale) is gone.</done>
</task>

<task type="auto" tdd="false">
  <name>Task 2: Document the foreground anchor rule in `AGENTS.md` Theming subsection</name>
  <files>AGENTS.md</files>
  <read_first>
    @./AGENTS.md (Theming subsection — particularly the "Sistema de tokens:" paragraph and the "Anti-patterns" list at the end, ~lines 273-329 post 04-10)
  </read_first>
  <action>
    Add a new dense paragraph inside the Theming subsection of `AGENTS.md` titled `**Foreground anchors:**`. Place it right after the existing "Sistema de tokens:" enumeration (the bulleted list covering brand scale 50..950, flat feedback, flat surface, color format oklch) and before the "**Dark mode strategy:**" paragraph.

    Required content (Spanish, dense, ~6-8 lines):
    1. State that the template defines two flat foreground anchors in `@theme inline`: `--color-light` (near-white) and `--color-dark` (near-black).
    2. State the rule: every brand `*-foreground` alias (currently `--color-primary-foreground`, `--color-secondary-foreground`, `--color-accent-foreground`) MUST resolve to one of `--color-light` or `--color-dark`. NUNCA usar `var(--color-<brand>-50)` ni el stop más claro de la propia escala — fall a contraste en cuanto el alias activo se sienta también en un stop claro (D-G04).
    3. State the contrast logic: en light theme `--color-primary` apunta a `--color-primary-600` (medio-oscuro) → foreground = `var(--color-light)`. En dark theme `--color-primary` apunta a `--color-primary-400` (medio-claro) → foreground = `var(--color-dark)`. Misma lógica para secondary y accent.
    4. Reference the source file: `src/app/globals.scss`, bloque `@theme inline` + ambos `:root[data-theme="..."]`.

    Add a new bullet to the end of the "**Anti-patterns:**" list at the bottom of the subsection:
    - `❌ Definir `--color-<brand>-foreground` como `var(--color-<brand>-50)` o cualquier stop de la propia escala brand — el foreground debe venir de `--color-light` / `--color-dark` por contraste. La excepción es feedback flat (success/warning/danger/info) que conserva sus pares `*-foreground` definidos directamente en oklch.`

    Do NOT touch other AGENTS.md sections (i18n, services, error handling, etc.). The edit is scoped to the Theming subsection.
  </action>
  <acceptance_criteria>
    - `grep -n "Foreground anchors" AGENTS.md` returns one match inside the Theming subsection.
    - `grep -n "\-\-color-light" AGENTS.md` and `grep -n "\-\-color-dark" AGENTS.md` both return matches inside the Theming subsection.
    - `grep -n "contraste" AGENTS.md` returns at least one match in the Theming subsection (contrast logic stated).
    - `grep -n "var(--color-<brand>-50)" AGENTS.md` returns at least one match in the Anti-patterns list (the forbidden pattern is explicitly negated).
    - `bun run check:foundations` exits 0 (docs-only change).
  </acceptance_criteria>
  <verify>
    <automated>grep -q "Foreground anchors" AGENTS.md && grep -q "color-light" AGENTS.md && grep -q "color-dark" AGENTS.md</automated>
  </verify>
  <done>The rule that closes G-04 is documented in the canonical convention file; any future palette swap inherits the rule by reading the AGENTS.md Theming subsection.</done>
</task>

</tasks>

<verification>
After both tasks:
- `bun run build` exits 0 (Tailwind 4 emits updated bg-/text-utilities against the new token values).
- `bun run check:foundations` exits 0 (94 assertions; the assertions are name-shape based, value-agnostic).
- `git status` shows two modifications (`src/app/globals.scss`, `AGENTS.md`).
- `grep -rn "color-<brand>-foreground.*color-<brand>-50\|color-<brand>-foreground.*color-<brand>-950" src/` (literal — substituting primary/secondary/accent) returns zero matches.
</verification>

<success_criteria>
- M-G04 closed: `--color-light` + `--color-dark` declared in `@theme inline`; all six brand `*-foreground` resolutions (primary/secondary/accent × light/dark) point at the anchors per contrast; AGENTS.md documents the rule + adds the anti-pattern bullet.
- Inherited invariants from Phase 4 remain green.
- THEME-01 retains its mechanical wiring (the canonical `@theme inline` + `[data-theme="dark"]` shape) with semantically improved tokens.
</success_criteria>

<output>
After completion, create `.planning/phases/04-theming-css-vars-tailwind-4/04-12-SUMMARY.md` summarizing:
- The exact oklch triples chosen for `--color-light` and `--color-dark` (so they are auditable).
- Before/after diff snippets for each of the six brand foreground aliases.
- The AGENTS.md additions (new paragraph + anti-pattern bullet).
- Confirmation that smoke gate + build remain green.
- Note for visual UAT (deferred to human verification): after this plan lands, the previous human UAT items in 04-VERIFICATION.md become re-actionable — a follow-up browser pass should confirm brand surfaces (e.g. a `<button class="bg-primary text-primary-foreground">`) read with visible contrast in BOTH themes.
</output>