# Phase 04 — Deferred Items

Issues discovered during execution that are **out of scope** for the current plan and have NOT been fixed. Each item lists the plan(s) that surfaced it, where it lives, and why it was deferred.

---

## LINT-01: Pre-existing boundaries violation in `src/types/intl.d.ts`

- **Surfaced during:** Plan 04-01 (Task 2 `bun lint`) and re-confirmed during Plan 04-02 verification.
- **File / line:** `src/types/intl.d.ts:16:29`.
- **Rule:** `boundaries/element-types` — "There is no rule allowing dependencies from elements of type \"types\" to elements of type \"infra\"".
- **Cause:** `src/types/intl.d.ts` imports from `src/modules/intl/` (infra) to augment `IntlMessages`. Pre-existing since commits `2c7ced2` / `ea61222` (Phase 3-10 and post-change refactor).
- **Confirmed pre-existing:** `git stash && bun lint` reproduces the same error with Plan 04-01/04-02 changes removed.
- **Why deferred:** Pre-existing — unrelated to Plan 04-01/04-02 scope. Per executor SCOPE BOUNDARY rule, do not fix issues not caused by current task changes.
- **Suggested owner:** Phase 04 verifier or a dedicated cleanup plan that updates `eslint.config.mjs` `boundaries` rules to allow `types → infra` for the intl augmentation, or migrates `IntlMessages` augmentation out of `src/types/` into the intl module itself.
