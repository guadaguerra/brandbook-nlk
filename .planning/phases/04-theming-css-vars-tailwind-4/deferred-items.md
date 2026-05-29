# Phase 04 — Deferred Items

Out-of-scope discoveries encountered during execution. Tracked here for follow-up plans.


## 04-02 — pre-existing lint error in src/types/intl.d.ts

- **Discovered during:** Plan 04-02 execution (running `bun lint` for plan verification).
- **Location:** `src/types/intl.d.ts:16:29`
- **Rule:** `boundaries/element-types` — "There is no rule allowing dependencies from elements of type \"types\" to elements of type \"infra\"".
- **Origin:** Pre-existing since commit `ea61222 refactor(03-postchange): consolidate intl module — request.ts + locales/ inside`. Confirmed via git stash baseline check before/after plan 04-02 changes.
- **Scope:** Out of scope for Plan 04-02 (we only touched `src/modules/theme/`).
- **Action:** Deferred. A future Phase 3 follow-up or a phase-wide eslint cleanup should address (either add a `types → infra` rule allowance in `eslint.config.mjs` or relocate the IntlMessages augmentation under the intl module).
