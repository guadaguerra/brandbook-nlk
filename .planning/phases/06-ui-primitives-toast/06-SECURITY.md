---
phase: 6
slug: ui-primitives-toast
status: verified
threats_open: 0
asvs_level: 1
created: 2026-07-09
---

# Phase 6 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.
> Register authored at plan time (all 8 PLAN.md files carried a `<threat_model>` block). Verified against implementation.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| npm registry → local lockfile | Third-party packages enter the build (`@base-ui/react`, tailwind-merge, lucide) | Package name/version |
| consumer JSX → primitive props | children/className/aria flow into primitives, rendered as React children (auto-escaped) | UI content, attributes |
| caller string → rendered toast | toast title/description/action label render as text | UI copy, possibly error messages |
| server error → toast.error / toast.promise | error messages may carry internals if caller passes raw exception data | Error text |
| overlay backdrop/portal | inert background + focus-trap is a clickjacking/focus-integrity control | Focus/interaction |
| dev showcase route → production | the `(dev)/showcase` route ships in the build but is not linked in prod nav | Static demo data only |

---

## Threat Register

| Threat ID | Category | Component | Disposition | Mitigation | Status |
|-----------|----------|-----------|-------------|------------|--------|
| T-06-01 | Tampering | dependency install | mitigate | Exact-pinned versions; `@base-ui/react` (not frozen RC); tailwind-merge v3; bun.lock committed | closed |
| T-06-02 | Spoofing | package name confusion | mitigate | Installed `@base-ui/react` (NOT `@base-ui-components/react`); resolved name asserted in 06-01 SUMMARY | closed |
| T-06-03 | Information disclosure | i18n catalogs | mitigate | Only generic UI copy added to en/es catalogs; no secrets/PII/internal codes | closed |
| T-06-04 | Tampering / Info disclosure | Button/Link children | mitigate | Rendered as React children (auto-escaped); no `dangerouslySetInnerHTML` (grep-verified) | closed |
| T-06-05 | Tampering | Link `target="_blank"` | mitigate | `link.tsx` now applies default `rel="noopener noreferrer"` when `target="_blank"`; consumer `rel` still wins | closed |
| T-06-06 | a11y | icon-only Button | accept-with-control | Icon-only controls require `aria-label` (i18n key); surfaced in showcase, enforced by a11y contract | closed |
| T-06-07 | Tampering / Info disclosure | toast content | mitigate | Toast title/description as Base UI Title/Description (auto-escaped); no `dangerouslySetInnerHTML` in toaster.tsx | closed |
| T-06-08 | Information disclosure | toast.error / toast.promise error branch | mitigate | JSDoc documents callers must pass i18n generic copy, never raw Exception internals; real codes go to Logger.onLog/Exception.onReport | closed |
| T-06-09 | Spoofing | Base UI lock-in leak (toast) | mitigate | Base UI imported only inside `src/modules/toast/*`; barrel exposes only ToastProvider/useToast (grep-verified) | closed |
| T-06-10 | Tampering / Info disclosure | presentational children | mitigate | Rendered as React children (auto-escaped); no `dangerouslySetInnerHTML` | closed |
| T-06-11 | Information disclosure | Alert color=danger default | mitigate | Default body = generic i18n copy, never raw error internals | closed |
| T-06-12 | a11y | Avatar img | accept-with-control | Requires alt text; Breadcrumb current page uses aria-current; surfaced in showcase | closed |
| T-06-13 | Tampering | overlay clickjacking / focus escape | mitigate | Base UI Dialog.Backdrop + `modal=true` provides inert background + focus-trap; backdrop always rendered | closed |
| T-06-14 | Tampering / Info disclosure | overlay/tooltip/menu content | mitigate | Rendered as React children (auto-escaped); no `dangerouslySetInnerHTML` in any wrapper | closed |
| T-06-15 | Spoofing | Base UI lock-in leak (overlays) | mitigate | Base UI imported only inside `src/components/<name>/*`; dev showcase leak in dropdown-section.tsx removed (now derives types from `typeof DropdownContent`) (grep-verified) | closed |
| T-06-16 | a11y | icon-only triggers / close | accept-with-control | `aria-label` (i18n key) on icon-only controls (ui.close, ui.pagination.*); surfaced in showcase + grep gates | closed |
| T-06-17 | Tampering / Info disclosure | table cell content | mitigate | Cell children rendered as React nodes (auto-escaped); no `dangerouslySetInnerHTML` | closed |
| T-06-18 | Information disclosure | dev showcase route | accept | Ships in build, not linked in prod nav, static demo data only (no secrets/PII). See Accepted Risks. | closed |
| T-06-19 | Tampering / Info disclosure | showcase demo content | mitigate | All demo content is React children (auto-escaped); no `dangerouslySetInnerHTML`; toast.error demo uses generic i18n copy | closed |
| T-06-20 | Spoofing | provider chain order | mitigate | intl outermost so toast strings translate; toast inside Session; chain order asserted in acceptance criteria | closed |

*Status: open · closed*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-06-01 | T-06-18 | The `src/app/(dev)/showcase` route ships in the production build but is not linked in production navigation and contains only static demo data (no secrets/PII). A `NODE_ENV` guard is optional per VALIDATION.md (dev-only by convention). | owner | 2026-07-09 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-07-09 | 20 | 20 | 0 | gsd-secure-phase (Claude) |

**Audit notes (2026-07-09):**
- Register authored at plan time (8/8 PLANs had `<threat_model>`), so verification mode (not retroactive-STRIDE).
- Grep-verified: no real `dangerouslySetInnerHTML` usage anywhere in `src/components` or `src/modules/toast` (only a security note comment in toaster.tsx).
- Grep-verified: no `@base-ui` import outside `src/components/*/` or `src/modules/toast/*`.
- Two plan-time mitigations were found unimplemented during audit and fixed in-band:
  - **T-06-05** — `link.tsx` did not apply a default `rel` on `target="_blank"`. Fixed: default `rel="noopener noreferrer"` added (consumer `rel` still wins).
  - **T-06-09/T-06-15** — `src/app/(dev)/showcase/components/dropdown-section.tsx` imported `@base-ui/react/menu` directly (dev-only leak, violates AGENTS anti-pattern). Fixed: types now derived from `typeof DropdownContent`; Base UI import removed.

**Out-of-scope note (not a security threat):** `src/components/link/index.ts:5` re-exports a non-existent `LinkVariants` type from `./variants` (pre-existing, introduced in commit `ecd4596`). This is a build/type error, not a threat — flagged for code review / a quick fix.

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-07-09
