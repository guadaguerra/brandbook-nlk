---
phase: 6
slug: ui-primitives-toast
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-06-03
---

# Phase 6 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> NOTE: Automated *testing* of primitives (visual/a11y/interaction) is explicitly **deferred to Phase 10** (06-CONTEXT.md § out of scope). Phase 6 validation therefore leans on the static gates available today — `tsc` typecheck, `next build`, `bun lint` (boundaries + core-web-vitals), and a dev-only **showcase route** that renders every variant×size×state in light+dark for manual visual confirmation. See 06-RESEARCH.md § "Validation Architecture" for the sampling rationale.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | None — no test runner in this template (testing deferred to Phase 10). Validation = typecheck + build + lint + showcase render. |
| **Config file** | `tsconfig.json` (strict), `eslint.config.mjs` (boundaries), `next.config.ts` |
| **Quick run command** | `bun lint && bunx tsc --noEmit` |
| **Full suite command** | `bun run build` (Next 16 prod build — fails on type errors, bad RSC/client boundaries, broken imports) |
| **Estimated runtime** | ~30–90 seconds (build) |

---

## Sampling Rate

- **After every task commit:** Run `bunx tsc --noEmit` (fast type gate)
- **After every plan wave:** Run `bun lint && bun run build` (boundaries + full build)
- **Before `/gsd-verify-work`:** `bun run build` green AND showcase route renders all primitives in light+dark
- **Max feedback latency:** ~90 seconds

---

## Per-Task Verification Map

> Populated by the planner per task. Each interactive-behavior criterion (focus-trap, ESC, click-outside, focus restore, useToast-without-provider) is **manual** until Phase 10; static contracts (variant×size×state render, RSC boundary, typed `href`, named exports, tree-shaking import path) are covered by typecheck + build + lint + showcase.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| TBD | — | — | UI-01..09 | — | N/A | build + showcase | `bun run build` | ✅ | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] No test framework installed (deferred to Phase 10) — Wave 0 installs runtime deps only (`@base-ui/react`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`, `motion`) and adds the `cn` helper + token families that all later primitives depend on.

*Existing static infrastructure (tsc/eslint/next build) covers all phase requirements at the contract level; behavioral a11y testing is Phase 10.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Overlay focus-trap → first interactive element | UI-05 | No a11y test runner until Phase 10 | Open Modal/Dialog/Sheet/Popover in showcase → Tab cycles inside; focus lands on first interactive element |
| ESC closes overlay | UI-05 | Manual until Phase 10 | Open overlay → press ESC → overlay closes |
| Click-outside closes overlay | UI-05 | Manual until Phase 10 | Open overlay → click backdrop → closes |
| Focus restored to trigger on close | UI-05 | Manual until Phase 10 | Open then close overlay → focus returns to trigger button |
| `useToast()` works with no consumer-mounted provider | UI-06 | Manual until Phase 10 | In showcase client component call `toast.success(...)` → styled toast appears (Toaster already in root layout) |
| Light/dark coherence across all variants | UI-01,07,08,09 | Visual | Toggle theme in showcase → every primitive recolors via tokens, no hardcoded colors |
| `prefers-reduced-motion` degrades animation | UI-05 | Visual/OS-level | Enable reduce-motion in OS → overlays/toasts appear without transitions |

*Behavioral verifications above are confirmed via the dev showcase route; automated coverage lands in Phase 10.*

---

## Validation Sign-Off

- [ ] All tasks have a static gate (`tsc`/`build`/`lint`) or a documented manual showcase verification
- [ ] Sampling continuity: build runs after every wave
- [ ] Wave 0 installs all runtime deps + `cn` + token families before any primitive task
- [ ] No watch-mode flags
- [ ] Feedback latency < 90s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
