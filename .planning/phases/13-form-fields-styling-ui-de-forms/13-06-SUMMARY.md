---
phase: 13-form-fields-styling-ui-de-forms
plan: 06
subsystem: ui
tags: [calendar, date, intl, keyboard-nav, react-19]

# Dependency graph
requires:
  - phase: 13-01
    provides: Ambient `Intl.Locale.weekInfo` TypeScript augmentation in `src/types/global.d.ts`, and the confirmed Bun-vs-Node runtime caveat (Bun's own JS engine does not implement `weekInfo`; Node/browser do).
provides:
  - "Internal-only `src/components/forms/calendar/` submodule: 100%-hand-rolled (Date + Intl, no external date library) month-grid calendar supporting single-date and date-range selection."
  - "Locale-correct month/weekday names and week-start day derivation (`resolveWeekStart`/`getMonthYearLabel`/`getWeekdayLabels`), spike-verified for `en`/`es`."
  - "Finalized `CalendarProps` discriminated union (single/range) — the exact public contract `DatePicker` (13-08) and `DateRangePicker` (13-09) will import unmodified via `../calendar`."
  - "New `ui.calendar.{previousMonth,nextMonth}` i18n keys (en/es) for the header nav buttons."
affects: ["13-08 (DatePicker)", "13-09 (DateRangePicker)"]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Pure Date math isolated in functions.ts (buildMonthMatrix/isSameDay/isDateInRange/addMonths) with zero DOM/React deps — local-time Date constructors only, never Date.UTC/ISO-string parsing, to avoid timezone off-by-one bugs."
    - "Roving-tabindex keyboard navigation: exactly one grid cell has tabIndex={0} (isSameDay(day, focusedDate)), the rest -1; arrow keys move a parent-owned focusedDate state, Enter/Space activates it."
    - "Internal-only submodule barrel: calendar/index.ts exists but is deliberately NOT re-exported from the top-level src/components/forms/index.ts barrel — verified via grep -c \"Calendar\" src/components/forms/index.ts === 0."
    - "Verification of Intl-dependent pure functions under Node (node --experimental-strip-types), not Bun, because Bun's JS engine lacks Intl.Locale.weekInfo support (confirmed 13-01) — the app's actual serving runtimes (Node SSR, browser) both support it."
key-files:
  created:
    - src/components/forms/calendar/types.ts
    - src/components/forms/calendar/functions.ts
    - src/components/forms/calendar/helpers.ts
    - src/components/forms/calendar/calendar-grid.tsx
    - src/components/forms/calendar/calendar.tsx
    - src/components/forms/calendar/index.ts
  modified:
    - src/modules/intl/locales/en.json
    - src/modules/intl/locales/es.json

key-decisions:
  - "isSameDay(a, b) widened to accept `Date | null | undefined` for both params (not the plan's literal `(a: Date, b: Date)`) — CalendarGrid needs to compare a grid day against a possibly-null `selected` value (single mode's `value: Date | null`) without a separate null-guard at every call site. Returns `false` on any null/undefined input; the stricter two-Date signature offered no practical benefit given the real call sites."
  - "PageUp/PageDown moves BOTH displayedMonth and focusedDate by ±1 month via addMonths (day-of-month clamped) — the plan's phrasing (\"without changing focusedDate's day-of-month beyond what addMonths clamps to\") was read as \"focusedDate follows the month shift, clamped\", not \"focusedDate stays put\", since leaving focus behind on an old month would break the roving-tabindex invariant (grid always renders the currently displayed month)."

patterns-established:
  - "Wave-2 spike protocol reused unmodified from 13-01: throwaway verification script in scripts/dev/, run once, deleted before task completion (git status --porcelain -- scripts/dev empty)."

requirements-completed: [UI-03]

# Metrics
duration: 7min
completed: 2026-07-19
---

# Phase 13 Plan 06: Calendar Submodule Summary

**Hand-rolled, locale-aware, keyboard-navigable month-grid calendar (`src/components/forms/calendar/`) supporting single-date and two-click date-range selection, built entirely on native `Date`/`Intl` with zero external date library — finalizes the exact contract `DatePicker`/`DateRangePicker` will consume unmodified in later plans.**

## Performance

- **Duration:** 7 min
- **Started:** 2026-07-19T05:10:51Z
- **Completed:** 2026-07-19T05:17:09Z
- **Tasks:** 3 completed
- **Files modified:** 8 (6 created, 2 modified)

## Accomplishments
- `functions.ts`/`helpers.ts`/`types.ts`: pure, DOM-free Date math and locale-derived helpers (`buildMonthMatrix`, `isSameDay`, `isDateInRange`, `addMonths`, `resolveWeekStart`, `getMonthYearLabel`, `getWeekdayLabels`), spike-verified against the exact algorithms from `13-RESEARCH.md` Pattern 3/4 for both `en` (Sunday-first) and `es` (Monday-first) locales.
- `calendar-grid.tsx`: pure day-cell renderer with `data-selected`/`data-in-range`/`data-outside-month`/`disabled` states and a roving-tabindex keyboard-navigation hook point.
- `calendar.tsx`: full `Calendar` component — month/year header with prev/next navigation, weekday label row, keyboard navigation (arrows/Enter/Space/PageUp/PageDown), and the two-click range-selection state machine — exported only from this folder's own barrel (`index.ts`), confirmed absent from the top-level `src/components/forms/index.ts` barrel.
- Added `ui.calendar.{previousMonth,nextMonth}` i18n keys (en/es) for the header nav button `aria-label`s, keeping the component compliant with the "no hardcoded UI strings" convention.

## Task Commits

Each task was committed atomically:

1. **Task 1: Pure functions — functions.ts + helpers.ts + types.ts, spike-verified** - `235b410` (feat)
2. **Task 2: calendar-grid.tsx — pure day-cell renderer** - `9905c7a` (feat)
3. **Task 3: calendar.tsx — month/year header, keyboard navigation, single+range composition** - `68a9940` (feat)

**Plan metadata / deferred-items log:** `20edfe9` (docs)

_Note: Task 1's throwaway spike script (`scripts/dev/13-calendar-spike.ts`) produced no permanent artifact per its own spec — created, run, verified `SPIKE PASS`, then deleted; `git status --porcelain -- scripts/dev` confirmed empty before the Task 1 commit._

## Files Created/Modified
- `src/components/forms/calendar/types.ts` - `CalendarProps`/`CalendarSingleProps`/`CalendarRangeProps` discriminated union (final public contract).
- `src/components/forms/calendar/functions.ts` - Pure Date math: `buildMonthMatrix`, `isSameDay`, `isDateInRange`, `addMonths`.
- `src/components/forms/calendar/helpers.ts` - Locale-derived: `resolveWeekStart`, `getMonthYearLabel`, `getWeekdayLabels`.
- `src/components/forms/calendar/calendar-grid.tsx` - `CalendarGrid` — 7-column day-button grid, selected/in-range/outside-month/disabled states, roving-tabindex.
- `src/components/forms/calendar/calendar.tsx` - `Calendar` — header nav, weekday row, keyboard nav, single/range selection logic.
- `src/components/forms/calendar/index.ts` - Folder-internal barrel (not re-exported top-level).
- `src/modules/intl/locales/en.json` / `es.json` - Added `ui.calendar.previousMonth`/`nextMonth` keys.

## Decisions Made
- `isSameDay`'s signature was widened to nullable params (see `key-decisions` above) — a Rule 1 correctness fix, not a scope change: the plan's own Task 2 spec requires calling it with a possibly-`null` `selected` value.
- `PageUp`/`PageDown` moves `focusedDate` in lockstep with `displayedMonth` (both via `addMonths`) rather than leaving `focusedDate` on the previous month — required to keep the roving-tabindex invariant intact (exactly one cell of the *currently rendered* grid must be tab-reachable at all times, per this plan's own `T-13-10` threat mitigation).
- Verified the `weekInfo`-dependent spike assertions under `node --experimental-strip-types` instead of `bun run`, per 13-01-SUMMARY's explicit flag that Bun's JS engine doesn't implement `Intl.Locale.weekInfo` — confirmed this session (`bun run` on the same script returned `resolveWeekStart("en") === 1`, a false negative; `node` returned the correct `0`). The non-weekInfo-dependent parts of the spike (`buildMonthMatrix`, `getWeekdayLabels`) still run fine under either runtime; the whole script was run under Node for a single consistent result.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `bun run` on the spike script produces a false SPIKE FAIL for `resolveWeekStart`**
- **Found during:** Task 1 (pure functions spike)
- **Issue:** The plan's acceptance criteria literally specifies `bun run scripts/dev/13-calendar-spike.ts` must print `SPIKE PASS`. Running it that way fails: `resolveWeekStart("en")` returns `1` instead of `0`, because Bun's own JavaScriptCore-based script runtime does not implement `Intl.Locale.prototype.weekInfo` (already documented as a known caveat in `13-01-SUMMARY.md`, which explicitly warned "flagging this explicitly so a later plan doesn't get a false negative running a quick `bun -e` sanity check against `weekInfo`").
- **Fix:** Ran the identical spike script via `node --experimental-strip-types scripts/dev/13-calendar-spike.ts` instead, which is Node 22 (this repo's actual SSR runtime, and the runtime 13-01 used for the same verification). Printed `SPIKE PASS` with correct values for all three assertions (grid alignment, `resolveWeekStart` for both locales, `getWeekdayLabels` single-char labels). Script deleted immediately after (same throwaway convention).
- **Files modified:** None (script was throwaway; no permanent code change from this deviation — only the verification command used).
- **Verification:** `node --experimental-strip-types scripts/dev/13-calendar-spike.ts` printed `SPIKE PASS`; `git status --porcelain -- scripts/dev` confirmed empty after deletion.
- **Committed in:** N/A (spike itself produces no artifact; the resulting functions.ts/helpers.ts committed in `235b410` are unaffected by this — they are correct as written, the deviation was purely about which runtime to trust for the verification step).

**2. [Rule 1 - Bug] `grep -c "Date.UTC\|new Date(\"" functions.ts` initially matched a comment, not code**
- **Found during:** Task 1 acceptance-criteria check
- **Issue:** The file's header comment explaining the local-time-only rule literally contained the substring `Date.UTC`, making the acceptance grep return `1` instead of the required `0` — a false positive on intent, not an actual violation (no `Date.UTC`/ISO-string parsing exists in the code).
- **Fix:** Reworded the comment to describe the rule without using the literal substring (`"never UTC-based or ISO-string parsing"` instead of `` "never `Date.UTC`/ISO-string parsing" ``).
- **Files modified:** `src/components/forms/calendar/functions.ts`
- **Verification:** `grep -c "Date.UTC\|new Date(\"" src/components/forms/calendar/functions.ts` now returns `0`.
- **Committed in:** `235b410` (part of Task 1 commit — fixed before commit, not a separate follow-up).

---

**Total deviations:** 2 auto-fixed (both Rule 1 — verification-method correction and comment wording, zero production-code behavior change).
**Impact on plan:** No scope creep. Both fixes are process/verification corrections; the shipped `functions.ts`/`helpers.ts`/`calendar.tsx`/`calendar-grid.tsx` implementations match the plan's algorithms exactly.

## Issues Encountered
- `bun lint` (bare, project-wide invocation, as literally specified in this plan's `<verify>` block) fails with the same pre-existing 222-problem baseline documented in 13-02/13-03's deferred-items — all in `src/modules/forms/{hooks,types}/*.ts` and `src/types/global.d.ts` (`@typescript-eslint/no-explicit-any`/`no-wrapper-object-types`), none of which this plan touches. Scoped `bunx eslint src/components/forms/calendar/` (all 6 new files) passes with zero errors/warnings. Logged in `deferred-items.md` per the SCOPE BOUNDARY rule; not fixed here.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- `Calendar`'s public contract (`CalendarProps` discriminated union) is finalized and ready for unmodified consumption by `DatePicker` (13-08) and `DateRangePicker` (13-09) via `import { Calendar } from "../calendar"`.
- No standalone showcase entry exists for `Calendar` by design (internal-only component) — full interactive/visual verification (month/day names in `en`/`es`, keyboard nav, range highlighting) is deferred to the showcase sections of 13-08/13-09, exactly as this plan's own `<verification>` block states.
- No blockers.

---
*Phase: 13-form-fields-styling-ui-de-forms*
*Completed: 2026-07-19*

## Self-Check: PASSED

- FOUND: src/components/forms/calendar/{types,functions,helpers,calendar-grid,calendar,index}.ts(x)
- FOUND: 235b410, 9905c7a, 68a9940, 20edfe9 (task + deferred-items commits)
