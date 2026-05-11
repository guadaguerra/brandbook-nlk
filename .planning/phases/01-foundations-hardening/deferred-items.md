# Deferred items — Phase 01 Foundations & Hardening

Issues found out-of-scope during plan execution. Each entry names the plan that should resolve it.

## From Plan 01-05 (create-proxy-placeholder)

- **Lint warning `_request is defined but never used` in `src/proxy.ts:20`** — `eslint-config-next/typescript` configures `@typescript-eslint/no-unused-vars: 'warn'` without `argsIgnorePattern: "^_"`. Underscore-prefix convention for "intentionally unused" args is therefore not honored. **Resolution:** plan **01-07-eslint-boundaries** (already in scope for ESLint config changes) should add `argsIgnorePattern: "^_"` (and matching `varsIgnorePattern`) to the `@typescript-eslint/no-unused-vars` rule. Once that lands, this warning disappears without touching `src/proxy.ts`. ✅ **Resolved by Plan 01-07** (commit `9811cb7`).
- **Pre-existing lint errors (4) in `src/modules/session/components/session-provider.tsx`, `src/services/serialize.ts`, `src/services/validate.ts`** — confirmed pre-existing (lint failed identically with `src/proxy.ts` removed from the tree). Out of scope here; **plan 01-08-foundations-smoke-check** should either fix them or document them as the baseline before the smoke check passes. ✅ **Resolved by Plan 01-08** (commit `68b58bb`, with provider pattern follow-up doc in `3c35237`). `useRef` → `useState` migration documented in `src/modules/AGENTS.md`.

## Outstanding (deferred to v2)

- **`eslint-plugin-boundaries` v5→v6 migration warnings** — `boundaries/element-types` was renamed to `boundaries/dependencies` and legacy selector syntax is deprecated. Functionality intact today. Track for a future plan that touches `eslint.config.mjs`.
