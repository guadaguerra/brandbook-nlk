---
phase: 04-theming-css-vars-tailwind-4
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/constants/index.ts
  - src/constants/environments.ts
autonomous: true
requirements: [THEME-05]
tags: [theming, constants, tailwind, nextjs]

must_haves:
  truths:
    - "THEME_STORAGE constant equals `${APP_NAME}:theme` and is importable from `@/constants`"
    - "THEME_STORAGE_MAX_AGE constant equals `60 * 60 * 24 * 365` (1 year in seconds) and is importable from `@/constants`"
    - "The Phase 1 environment stub `THEME_STORAGE = process.env.THEME_STORAGE` (line 11 of environments.ts) is removed"
    - "No file outside `src/constants/environments.ts` reads `process.env.THEME_STORAGE` directly"
    - "Covers CONTEXT decisions D-10 (cookie name `${APP_NAME}:theme` + THEME_STORAGE_MAX_AGE 1y) and D-11 (cookie stores raw preference `light|dark|system`, no compound/resolved cookie)"
  artifacts:
    - path: "src/constants/index.ts"
      provides: "THEME_STORAGE + THEME_STORAGE_MAX_AGE derived from APP_NAME (mirror of LOCALE_COOKIE)"
      contains: "THEME_STORAGE = `${APP_NAME}:theme`"
    - path: "src/constants/environments.ts"
      provides: "env constants without unused THEME_STORAGE stub"
      contains: "no line `process.env.THEME_STORAGE`"
  key_links:
    - from: "src/constants/index.ts"
      to: "src/constants/environments.ts"
      via: "import { APP_NAME }"
      pattern: 'import \{ APP_NAME \} from "\./environments"'
---

<objective>
Replace the unused Phase 1 environment stub `THEME_STORAGE = process.env.THEME_STORAGE` (line 11 of `src/constants/environments.ts`) with two derived constants (`THEME_STORAGE` and `THEME_STORAGE_MAX_AGE`) in `src/constants/index.ts` that mirror the Phase 3 `LOCALE_COOKIE` / `LOCALE_COOKIE_MAX_AGE` precedent. Satisfies THEME-05 per D-10 and Research Open Question 4 (cleanest path: drop the stub, derive from `APP_NAME`).

Purpose: Establish the single source-of-truth cookie name and TTL before any consumer (`<ThemeScript />`, `setTheme` action, `getRequestTheme` query, `check-foundations.ts` invariants) references them. Maintains the convention that all `${APP_NAME}:*` cookies derive from `APP_NAME` and have no per-deployment env override.

Output:
- `src/constants/index.ts` gains `THEME_STORAGE` and `THEME_STORAGE_MAX_AGE` exports under the existing `LOCALE_COOKIE` block.
- `src/constants/environments.ts` loses the `THEME_STORAGE` env stub line.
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
@AGENTS.md

<interfaces>
<!-- Current state of src/constants/index.ts (verbatim) — the executor extends this file -->

From src/constants/index.ts:
```ts
import { APP_NAME } from "./environments";

export const SESSION_STORAGE = `${APP_NAME}:auth:token`;
export const SESSION_EXPIRES_IN = 1000 * 60 * 60 * 24 * 7; // 7 días en milisegundos

export const LOCALE_COOKIE = `${APP_NAME}:locale`;
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 año en segundos
```

From src/constants/environments.ts (line 11 is the target for removal):
```ts
export const THEME_STORAGE = process.env.THEME_STORAGE; // Phase 4 (THEME-05)
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add THEME_STORAGE and THEME_STORAGE_MAX_AGE derived constants</name>
  <files>src/constants/index.ts</files>
  <read_first>
    - src/constants/index.ts (current file — extend it, do not replace)
    - src/constants/environments.ts (confirm APP_NAME export still lives there)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md § "src/constants/index.ts (ADD THEME_STORAGE + THEME_STORAGE_MAX_AGE)" lines 538-566 (verbatim additions)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md § D-10 (cookie name format + TTL)
  </read_first>
  <action>
    Append exactly two named exports at the bottom of `src/constants/index.ts` (after the `LOCALE_COOKIE_MAX_AGE` line), mirroring the LOCALE_COOKIE block:
      - `export const THEME_STORAGE = \`${APP_NAME}:theme\`;` (template literal interpolation of APP_NAME, suffix is the literal string `:theme`)
      - `export const THEME_STORAGE_MAX_AGE = 60 * 60 * 24 * 365;` followed by inline comment `// 1 año en segundos` (mirror exact comment shape of `LOCALE_COOKIE_MAX_AGE` line 7).
    Per D-10. Do NOT change existing exports (`SESSION_STORAGE`, `SESSION_EXPIRES_IN`, `LOCALE_COOKIE`, `LOCALE_COOKIE_MAX_AGE`). Do NOT add a new import — `APP_NAME` is already imported at line 1. Preserve tabs(4) + printWidth 180 formatting per .prettierrc.
  </action>
  <verify>
    <automated>grep -E '^export const THEME_STORAGE = `\$\{APP_NAME\}:theme`;$' src/constants/index.ts &amp;&amp; grep -E '^export const THEME_STORAGE_MAX_AGE = 60 \* 60 \* 24 \* 365;' src/constants/index.ts &amp;&amp; bun -e 'import("./src/constants/index.ts").then(m => { if (m.THEME_STORAGE !== `${process.env.NEXT_PUBLIC_APP_NAME || "_template"}:theme`) process.exit(1); if (m.THEME_STORAGE_MAX_AGE !== 60*60*24*365) process.exit(1); console.log("OK"); })'</automated>
  </verify>
  <acceptance_criteria>
    - File presence: `src/constants/index.ts` contains a line matching `export const THEME_STORAGE = \`${APP_NAME}:theme\`;`
    - File presence: `src/constants/index.ts` contains a line matching `export const THEME_STORAGE_MAX_AGE = 60 * 60 * 24 * 365;`
    - Behavior: `import { THEME_STORAGE, THEME_STORAGE_MAX_AGE } from "@/constants"` resolves; `THEME_STORAGE` ends with `:theme`; `THEME_STORAGE_MAX_AGE === 31536000` (1 year in seconds)
    - Source retention: existing exports `SESSION_STORAGE`, `SESSION_EXPIRES_IN`, `LOCALE_COOKIE`, `LOCALE_COOKIE_MAX_AGE` remain in the file unchanged
    - Source retention: file still imports `APP_NAME` from `./environments` (single import line at top)
  </acceptance_criteria>
  <done>
    `src/constants/index.ts` exports `THEME_STORAGE` (template literal `${APP_NAME}:theme`) and `THEME_STORAGE_MAX_AGE` (= 31536000) immediately after `LOCALE_COOKIE_MAX_AGE`; all prior exports intact.
  </done>
</task>

<task type="auto">
  <name>Task 2: Remove unused THEME_STORAGE env stub from environments.ts</name>
  <files>src/constants/environments.ts</files>
  <read_first>
    - src/constants/environments.ts (current file — locate line 11)
    - .planning/phases/04-theming-css-vars-tailwind-4/04-PATTERNS.md § "src/constants/environments.ts (REMOVE line 11)" lines 570-580
    - .planning/phases/04-theming-css-vars-tailwind-4/04-RESEARCH.md § Open Question 4 (cleanest path: replace stub with derived constant)
    - .planning/phases/01-foundations-hardening/01-CONTEXT.md § D-14 (origin of the stub — confirms it was a stub for Phase 4 consumption, not a deployment override)
  </read_first>
  <action>
    Delete line 11 of `src/constants/environments.ts` entirely: `export const THEME_STORAGE = process.env.THEME_STORAGE; // Phase 4 (THEME-05)`. Per RESEARCH OQ4 + D-10, `THEME_STORAGE` is derived from `APP_NAME` in `src/constants/index.ts` (added in Task 1) — same convention as `LOCALE_COOKIE`, which has no env stub. Do NOT touch any other line (`NODE_ENV`, `APP_NAME`, `MONGODB_URI`, `SESSION_SECRET`, `EMAIL_DRIVER`, `UPLOAD_DRIVER` all remain). The other stubs stay because their phases (2, 8, 5) haven't yet migrated them — that is not Phase 4's scope.
  </action>
  <verify>
    <automated>! grep -E 'THEME_STORAGE' src/constants/environments.ts &amp;&amp; grep -c '^export const' src/constants/environments.ts | grep -q '^6$'</automated>
  </verify>
  <acceptance_criteria>
    - Source removal: `src/constants/environments.ts` does NOT contain the string `THEME_STORAGE` anywhere (grep returns no match)
    - Source removal: `src/constants/environments.ts` does NOT contain `process.env.THEME_STORAGE`
    - Source retention: `src/constants/environments.ts` still exports `NODE_ENV`, `APP_NAME`, `MONGODB_URI`, `SESSION_SECRET`, `EMAIL_DRIVER`, `UPLOAD_DRIVER` (6 named exports total)
    - Behavior: `bun -e 'import("./src/constants/environments.ts").then(m => { if ("THEME_STORAGE" in m) process.exit(1); console.log("OK"); })'` exits 0 with stdout containing "OK"
    - Behavior: `bun build` still completes (no consumer breaks because no file imports `THEME_STORAGE` from `@/constants/environments`)
  </acceptance_criteria>
  <done>
    Line 11 deleted; environments.ts has 6 named exports (`NODE_ENV`, `APP_NAME`, `MONGODB_URI`, `SESSION_SECRET`, `EMAIL_DRIVER`, `UPLOAD_DRIVER`); no reference to `THEME_STORAGE` remains.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| build → runtime constants | Constants module compiles `APP_NAME` (env-derived) into the literal `${APP_NAME}:theme` cookie name baked into client and server bundles. `APP_NAME` is template-controlled (developer config), not user input. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-04-02 | Injection (XSS via inline script value) | `THEME_STORAGE` literal used inside `<ThemeScript />` `dangerouslySetInnerHTML` (Plan 05) | mitigate | `THEME_STORAGE` derives from `APP_NAME` which is developer-controlled at build time, not from user input. No path exists for arbitrary code to enter the cookie name string from the client. |
</threat_model>

<verification>
- `bun lint` passes (no broken imports).
- `bun build` succeeds.
- `bun -e 'import("./src/constants/index.ts").then(m => console.log(m.THEME_STORAGE, m.THEME_STORAGE_MAX_AGE))'` prints `_template:theme 31536000` (or actual APP_NAME if set).
- Grep `THEME_STORAGE` in `src/constants/environments.ts` returns zero matches.
- Grep `THEME_STORAGE` in `src/constants/index.ts` returns exactly two matches (the two new export lines).
</verification>

<success_criteria>
- THEME-05 partially satisfied: `THEME_STORAGE` constant declared in `src/constants/index.ts` per D-10 and equals `${APP_NAME}:theme`.
- `THEME_STORAGE_MAX_AGE === 60 * 60 * 24 * 365` (1 year in seconds).
- No environment stub remains; `THEME_STORAGE` import path is `@/constants` (mirror of `LOCALE_COOKIE`).
</success_criteria>

<output>
After completion, create `.planning/phases/04-theming-css-vars-tailwind-4/04-01-SUMMARY.md`
</output>
