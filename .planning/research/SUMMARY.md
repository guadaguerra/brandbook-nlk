# Project Research Summary

**Project:** NLK Brandbook (multi-brand DAM portal on `template-next-wolfden`)
**Domain:** Public-read / admin-write brand asset management portal (interactive brandbook) — 8 brands × 5 fixed content sections
**Researched:** 2026-07-21
**Confidence:** HIGH

## Executive Summary

NLK Brandbook is a public-read, admin-write brand-asset-management portal built as a single domain module (`src/modules/brandbook/`) on top of the already-brownfield `template-next-wolfden` scaffold. Experts build this exact shape of product — 8 brands, 5 fixed content sections, no search/versioning/workflow — as one bounded-context domain module with five Mongoose collections (`Brands`, `Colors`, `Logos`, `Typographies`, `Assets`, all `brandId`-scoped), a hard `queries.ts` (public, no auth) vs. `actions.ts` (admin, `requireAdmin()` first) split, and asset delivery split between direct downloads (adapter `getUrl()` at read time) and a streaming Route Handler for ZIP kits — never a `safe()`-wrapped server action, which structurally cannot return a binary stream. All four research passes converge tightly and reinforce, rather than contradict, each other.

The single most important finding, surfaced independently by ARCHITECTURE.md and PITFALLS.md, is that **admin auth does not exist yet**: `DBUser` has no `role` field, `authorization()`/`getSession()` in `src/modules/session/server/queries.ts` are literal stubs (`return null`), and the current password check is a plaintext string comparison. This is not brandbook-specific tech debt — it is template-inherited infra that every single admin mutation in this project depends on. It must be closed as a **prerequisite phase** (real password hashing via `@node-rs/argon2`, signed session tokens via `jose`, `DBUser.role`, and a real `authorization()`/`getSession()` implementation) before any admin CRUD phase can be considered functional, let alone secure. A second correction to carry into planning: contrary to `PROJECT.md`'s "Validated" section, the database layer is **not** an in-memory mock — Mongoose 8.24 is already wired with a real, cached MongoDB connection; the brandbook only adds models following the existing `users/` precedent, it does not need to "upgrade" persistence.

The main risks are: (1) shipping admin-upload UI against the template's dev-only filesystem mock, which silently fails or loses files on Vercel's read-only FS (no `instrumentation.ts` exists yet to register a real driver); (2) building the "download kit ZIP" feature as a server action, which will break at page one because `safe()`'s JSON-tuple pipeline cannot stream binaries and Vercel enforces a 4.5MB buffered-response ceiling; (3) rendering admin-uploaded SVG logos inline (stored XSS against every public visitor, since there's no login wall on reads); and (4) hardcoding the 8 brands as a static list instead of a first-class, admin-CRUD-able Mongo collection, which quietly violates the product's core scaling decision. All four are addressed with concrete, low-cost mitigations below and should be explicit acceptance criteria in their respective phases, not discovered post-launch.

## Key Findings

### Recommended Stack

The frozen template stack (Next 16.2.6 / React 19.2.4 / Zustand / Zod 4 / Mongoose, already live and NOT a mock) is not up for re-decision. New additions are narrowly scoped to hardening the existing session module and building the ZIP/download surface:

**Core technologies:**
- `@node-rs/argon2` (`2.0.2`) — Node-runtime password hashing, replaces the current plaintext compare in `session/server/actions.ts`; OWASP-preferred, no `node-gyp` build step.
- `jose` (`6.2.3`) — Runtime-agnostic (Web Crypto) signed session tokens (`SignJWT`/`jwtVerify`), replaces the current bare `crypto.randomUUID()` token; safe to use in both Node server actions and, if ever needed, `src/proxy.ts` (unlike argon2, which must never be imported there).
- `archiver` (`8.0.0`, ESM-only; use `7.0.1` if CJS interop is needed) — streaming ZIP generation for kit downloads, piped through a Route Handler (`Readable.toWeb()` → `Response(stream, ...)`), never buffered in memory.
- `colord` (`2.9.3`, optional) — lightweight HEX/RGB display helper; CMYK/Pantone are stored manual data, not computed, so this is a nice-to-have, not load-bearing.
- Storage adapter driver (`@vercel/blob` or `@aws-sdk/client-s3` + presigner for S3/R2) — wired only inside the consumer's `src/modules/upload/server/adapters/<vendor>.ts` + `instrumentation.ts`, never in `modules/upload` core.

**Storage provider:** intentionally deferred per `PROJECT.md`, but STACK.md gives a prescriptive default of **Cloudflare R2** (zero egress cost, S3-compatible, low lock-in) for this read-heavy, public, unauthenticated-download product shape — Vercel Blob is the pragmatic fallback if the team wants zero-external-account simplicity at the cost of $0.05/GB egress. Either way, the adapter pattern means the decision is a new adapter file, not a rewrite — but it should be **committed early** (not left open through the whole build) so upload UI and the ZIP route handler build against a real driver rather than the filesystem mock, which fails on Vercel's read-only FS and has no `instrumentation.ts` starting point in the repo today.

### Expected Features

Scope is tightly locked by `PROJECT.md`: public read / admin write, 8 brands × 5 sections, no auto-format-conversion, no hosted fonts, no global search, no versioning/workflow, no public signup.

**Must have (table stakes):**
- Brand switcher (8 brands) + per-section nav (Logos/Colores/Tipografías/Fondos-Recursos/Piezas RRSS)
- Grouped color swatches, all 4 formats (HEX/RGB/CMYK/Pantone) individually copyable, gradient as a first-class multi-stop color, contrast-safe swatch labels
- Logo variant matrix (orientation × treatment + isotype) with per-format download (PNG/JPG/SVG/PDF)
- Typography family/role/weights/official-link + "no italic" note
- Fondos/Recursos + Piezas RRSS asset grids with dimension labels
- Individual per-format download AND kit ZIP download (per brand, per section)
- Zero-friction public read access; admin login + role gate on every mutation
- Admin CRUD for brands (extensible to a 9th) and every section's content, multi-format upload per asset, ordering, brand-level publish/unpublish
- Empty-state per brand/section ("Pendiente de cargar"); basic upload validation (type/size, client + server)

**Should have (differentiators):**
- Consistent, predictable file-naming convention across individual downloads and ZIP contents (decide once, early — retrofitting is expensive)
- "Copy all formats" one-tap block per color; social-piece dimension labels on cards
- Admin content-completeness indicator ("3/5 sections have content")
- Bulk multi-file upload for the two volume-heavy sections (Fondos/Recursos, Piezas RRSS)
- Live typography specimen — gated on an Adobe/Google CDN-embed license check for CoFo Sans VF; falls back cleanly to an admin-uploaded static specimen image with zero license risk if not cleared in time

**Defer (v2+):**
- Usage-guideline pages, per-asset (vs. brand-level) publish granularity, global cross-brand search, asset versioning/revision history, approval workflow, fine-grained permission matrix, auto-format conversion, usage analytics — all explicitly out of scope, several because a single flat `admin` role and no approval concept make them meaningless at v1 scale.

### Architecture Approach

One domain module, `src/modules/brandbook/`, covers all five entities (Brand, Color, Logo, Typography, Asset) as a single bounded context, with per-entity subfolders inside `server/`/`store/`/`types/` (mirroring the template's own `database/users/` per-entity-subfolder escape hatch) rather than five separate domain modules — splitting would 5x the `safe()`/`Logger`/`validate()` boilerplate for zero isolation benefit. `brandbook/` only ever imports infra (`session/`, `upload/`, `database/`), never another domain module, and no infra module imports back into it — this requires zero `eslint-plugin-boundaries` config changes (falls into the existing domain catch-all).

**Major components:**
1. `modules/database/{brands,colors,logos,typographies,assets}/` — five new Mongoose collections, each `brandId`-scoped, reusing the existing `autoIncrement`/`softDelete` plugins and `CommonID`/`CommonMetadata`/`CommonEnable` composition verbatim; `isEnabled` (already on `CommonEnable`) doubles as the brand-level publish/unpublish flag — no new field needed.
2. `modules/brandbook/server/shared/require-admin.ts` — the single security choke point, composing `getSession()` (infra) + a `role === "admin"` check, called first in every `actions.ts` file (never only at the `app/admin/layout.tsx` redirect level, which is UX-only, not a security boundary).
3. `modules/brandbook/server/*/queries.ts` (public, no auth, filters `isEnabled: true`) vs. `*/actions.ts` (admin, `requireAdmin()` first) — an explicit, asymmetric split, not a runtime flag.
4. `app/api/brandbook/kit/[brandSlug]/route.ts` — thin Route Handler composer; the actual ZIP-assembly logic lives in `brandbook/server/kit/build-kit-manifest.ts` as a pure function, keeping `app/`'s "no business logic" constraint intact even for route handlers.
5. Public asset delivery re-derives the URL from the stored `key` via `getUploadService().getUrl(key)` at read time rather than persisting a cached `url` — the dev mock's permanently-valid URLs mask this today, but a real private-bucket adapter with short-TTL signed URLs would silently 403 on stale cached URLs.

### Critical Pitfalls

1. **No admin role concept exists** — `DBUser` has no `role`, `authorization()`/`getSession()` are stubs returning `null`, password check is plaintext. Every brandbook mutation depends on this being real. Avoid by treating auth-hardening (hash, sign, `role` field, real `authorization()`) as a hard blocking prerequisite phase, never parallel/optional work.
2. **Mock upload adapter ships to production** — writes to local disk, which is read-only on Vercel except ephemeral `/tmp`; first production upload either 424s or silently loses the file. Avoid by committing the storage provider decision and writing `instrumentation.ts` before or alongside the first admin-upload phase; never treat "works in `bun dev`" as evidence of production readiness.
3. **Kit ZIP built as a `safe()` server action** — `safe()`'s JSON-tuple pipeline structurally cannot stream a binary; Vercel's 4.5MB buffered-response limit and default 1MB server-action body limit make this fail immediately on any real multi-format brand kit. Avoid via a streaming Route Handler that fetches each asset from storage and pipes through `archiver` into a `ReadableStream` response, never materializing the whole ZIP in memory.
4. **Rendering admin-uploaded SVG inline** (`dangerouslySetInnerHTML`, `<object>`/`<embed>`) — stored XSS against every public visitor, since reads have no auth gate at all. Avoid via `<img src>` only for display, `Content-Disposition: attachment` for downloads, server-side magic-byte validation independent of client Zod checks, and `X-Content-Type-Options: nosniff` on the serving response.
5. **Hardcoding the 8 brands** as a static list/enum instead of a first-class Mongo collection — the fastest path to a demo, but directly violates the stated "scale to new holding companies without touching code" decision. Avoid by making Brand CRUD one of the earliest domain phases and having the public nav read from the same collection, never a duplicated constant.

## Implications for Roadmap

Based on combined research (ARCHITECTURE.md's "Suggested Build Order" and PITFALLS.md's phase mapping agree almost exactly), suggested phase structure:

### Phase 1: Admin Auth Hardening (prerequisite, infra)
**Rationale:** Every other admin-facing phase is unfunctional or insecure without this; all three researchers (ARCHITECTURE, PITFALLS, STACK) independently flag it as a hard blocker, not parallelizable with brandbook domain work.
**Delivers:** Real `authorization()`/`getSession()` implementation, `DBUser.role` field, `@node-rs/argon2` password hashing (replacing the plaintext compare), `jose`-signed session tokens (replacing `crypto.randomUUID()`).
**Addresses:** "Admin login (email/password) gating all create/edit/delete" (table stakes, FEATURES.md).
**Avoids:** Pitfall 1 (no admin role concept) — the single highest-severity finding across all four docs.

### Phase 2: Brand & Content Data Model (domain, infra-parallel)
**Rationale:** Can proceed in parallel with Phase 1 — no dependency between them. Every other section (logos, colors, typography, backgrounds, RRSS) hangs off `brandId`, so Brand must be a real collection from day one, not a stub.
**Delivers:** Five new Mongoose collections (`Brands`, `Colors`, `Logos`, `Typographies`, `Assets`) under `src/modules/database/`, `DBCollection` enum extension, `brandId`+`order` compound indexes, `autoIncrement`/`softDelete` wiring, a seed script for the 8 brands + NLK Capital's known reference data.
**Addresses:** "Marcas y contenido 100% gestionables por admin" (Key Decision), the color/logo/typography/asset data shapes from FEATURES.md.
**Avoids:** Pitfall 5 (hardcoding brands) and embedding-everything-in-Brand (ARCHITECTURE.md Anti-Pattern 1).

### Phase 3: Public Read Path (domain)
**Rationale:** Has no auth dependency at all — can be built and demoed against seeded data before any admin UI exists, delivering visible product value early.
**Delivers:** `brandbook/server/*/queries.ts` (public, no `authorization()` call, `isEnabled: true` filter), `/[brand]/[section]` routing, `<BrandNav>` server component, per-format download buttons, contrast-safe color swatches, empty states.
**Uses:** Existing `serialize()`/`safe()` pipeline for every read (never a raw `.lean()` return).
**Implements:** The `queries.ts` half of the public-read/admin-write architecture split.
**Avoids:** Raw Mongo docs leaking `_id`/`__v` to public reads.

### Phase 4: Storage Provider Wiring (infra, can run in parallel with 1-3, must land before Phase 5 touches real files)
**Rationale:** Decoupled from domain logic by the adapter pattern, but must be committed to a real driver — not left on the mock — before admin uploads are considered done.
**Delivers:** `instrumentation.ts` registering the chosen driver (R2 recommended default, or Vercel Blob), storage hostname added to `next.config.ts` `images.remotePatterns`, a production boot-time guard against the mock adapter running live.
**Avoids:** Pitfall 2 (mock upload adapter silently failing/losing files on Vercel).

### Phase 5: Admin Write Path — CRUD + Multi-Format Upload (domain, depends on Phase 1, 2, and Phase 4 for real file persistence)
**Rationale:** The single largest chunk of admin surface area (five distinct content shapes); depends on both auth (Phase 1) and the data model (Phase 2) being real.
**Delivers:** `requireAdmin()`-gated `actions.ts` per entity, admin CRUD forms (`@/modules/forms`, `formData` flag), server-generated storage keys (never client-supplied), server-side magic-byte validation, brand-level publish/unpublish.
**Addresses:** "Panel admin: CRUD completo de marcas y de todo el contenido" (Active requirement).
**Avoids:** Trusting client-supplied upload keys, client-only MIME validation, server-action body-size limit surprises.

### Phase 6: Downloads & Kit ZIP (domain, last — depends on Phase 3 + 5 having real content)
**Rationale:** Explicitly the last, highest-complexity item per FEATURES.md's own dependency analysis — "you cannot build 'download all files' until individual asset records with format files exist." Requires real content in place to be worth building/testing.
**Delivers:** Streaming Route Handler (`app/api/brandbook/kit/[brandSlug]/route.ts`) built on `archiver`, RFC 6266-correct `Content-Disposition` (ASCII fallback + UTF-8 `filename*` for non-ASCII brand/section names like "Neuquén"), never-inline SVG serving with `nosniff`.
**Avoids:** Pitfall 3 (ZIP as server action / Vercel limits), Pitfall 4 (SVG stored XSS), non-ASCII filename mangling.

### Phase 7: Polish & Differentiators
**Rationale:** Genuine nice-to-haves that don't block core value delivery; typography specimen rendering carries a licensing dependency that should be resolved (or explicitly deferred to the static-image fallback) here, not earlier.
**Delivers:** File-naming convention audit across all download paths, "copy all formats" button, content-completeness admin indicator, bulk multi-file upload for volume-heavy sections, live typography specimen (only if Adobe/Google CDN-embed licensing is confirmed for CoFo Sans VF; otherwise ship the static admin-uploaded specimen image path, which has zero license risk).

### Phase Ordering Rationale

- Phases 1 and 2 are the only true blockers with zero flexibility — everything admin-side is unfunctional without Phase 1, and everything domain-side hangs off Phase 2's `brandId`.
- Phase 3 (public read) intentionally ships before the admin write path (Phase 5) because it has zero auth dependency and delivers visible value fastest — two independent tracks (public: 2→3, admin: 1→2→5) converge only at Phase 4 (storage) and Phase 6 (ZIP kits).
- Storage provider selection (Phase 4) is deliberately pulled forward rather than left open through the whole build, directly countering the researchers' shared warning that deferring it risks shipping the filesystem mock to production by accident.
- Kit ZIP (Phase 6) is ordered last across all three research docs independently — it's the only feature with a hard content-must-exist-first dependency plus the most Vercel-platform-specific pitfalls (streaming, body limits, filename encoding).

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 1 (Admin Auth Hardening):** Session token design (`jose` claims shape, cookie/JWT interplay with the existing `SESSION_STORAGE`/`SESSION_EXPIRES_IN` constants) touches security-sensitive code; verify against current Next 16 docs for any Edge/Node runtime nuances before finalizing.
- **Phase 4 (Storage Provider Wiring):** The R2-vs-Vercel-Blob cost figures are WebSearch-aggregated (MEDIUM confidence per STACK.md) — re-verify current pricing before committing spend, and confirm whether the final vendor returns public or signed URLs (changes whether `url` can ever be safely cached).
- **Phase 6 (Kit ZIP Route Handler):** Next 16's exact `ReadableStream`/`Response` streaming API shape should be verified against `node_modules/next/dist/docs/` before implementation — this is a documented project-wide constraint, and STACK.md/ARCHITECTURE.md both flag it as unverified-in-detail.
- **Phase 7 (Typography specimen):** CoFo Sans VF's Adobe license terms for CDN-preview embedding are unconfirmed — needs an explicit check before this differentiator is greenlit, not an assumption.

Phases with standard patterns (skip research-phase):
- **Phase 2 (Data Model):** Follows the existing `database/users/` precedent exactly (`defineModel<T>`, plugins, `Omit`-derived client types) — well-documented in this repo already.
- **Phase 3 (Public Read Path):** Standard `safe()`/`queries.ts`/Server Component pattern, no new architecture.
- **Phase 5 (Admin CRUD):** Standard `safe()`+`Exception`+`Logger`+`validate()` skeleton plus the existing `@/modules/forms` engine — well-established template convention.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH overall (MEDIUM on storage provider pick) | Core additions (`argon2`, `jose`, `archiver`) verified against live npm registry + official Next docs bundled in `node_modules`. Storage cost comparison is WebSearch-aggregated — qualitative ordering (R2 zero-egress) is well-corroborated, but exact $/GB figures need re-verification before budgeting. |
| Features | MEDIUM | Public brand-portal UX patterns (color copy, logo matrices, kit downloads) are well-established and cross-verified across multiple sources. Enterprise-DAM feature claims (Frontify/Bynder specifics used for anti-feature reasoning) are WebSearch-verified, directional not contractual. |
| Architecture | HIGH | Every recommendation is derived directly from `AGENTS.md`, `src/modules/AGENTS.md`, and the actual current implementation (`database/`, `session/`, `upload/`) — not generic DAM architecture. Confidence is explicitly lower only on the parts of the template that are themselves incomplete (`session/server/queries.ts` stub), which is exactly the gap called out as the critical prerequisite. |
| Pitfalls | HIGH (template-specific) / MEDIUM (Vercel platform limits) | Template-specific findings (mock upload, plaintext password, stub auth) verified against actual source in this repo. Next.js/Vercel platform limits (4.5MB body, 1MB server-action default) verified via official docs and community sources. |

**Overall confidence:** HIGH

### Gaps to Address

- **Storage provider final pick** — intentionally deferred per `PROJECT.md`; this research supplies a default recommendation (Cloudflare R2) to unblock roadmap phase design, but the owner must ratify (or override) it before Phase 4 executes. Handle during requirements/phase-1-of-brandbook planning, not left open indefinitely.
- **Typography specimen licensing (CoFo Sans VF, Adobe)** — unresolved whether CDN-preview embedding is permitted under the license. Handle by defaulting to the zero-risk static-specimen-image fallback until explicitly confirmed; do not block v1 launch on this.
- **One-module-vs-five-modules structural deviation** — ARCHITECTURE.md flags that putting five entities' CRUD into per-entity subfolders inside one `brandbook/` module is a defensible but non-literal extension of `src/modules/AGENTS.md`'s fixed-name convention (illustrated there with a single-entity module). This should be explicitly ratified in the first brandbook phase since every subsequent phase copies whatever pattern is set there — flag for roadmap/requirements sign-off, not silently assumed.
- **Publish/unpublish granularity** — brand-level (`isEnabled`) is recommended for v1; per-asset granularity is deferred. Revisit only if a concrete partial-brand-rollout need surfaces during content loading.
- **Max realistic asset/kit size** — not yet specified by the owner (largest expected PDF, full-brand ZIP size). Needed to correctly size `bodySizeLimit`, decide whether direct-to-storage signed uploads are necessary, and validate Vercel's 4.5MB/duration limits won't bite. Ask this explicitly during requirements definition.

## Sources

### Primary (HIGH confidence)
- `AGENTS.md` / `src/modules/AGENTS.md` (this repo) — mandatory server pattern, adapter pattern, module boundaries, env/data-access single-source rules.
- `src/modules/database/{index.ts,collection.ts,users/*,helpers/define-model.ts,plugins/*}`, `src/modules/session/server/*`, `src/modules/upload/*`, `src/services/exception.ts`, `scripts/seed.ts` (read directly) — confirmed real Mongoose connection (not a mock), stub `authorization()`/`getSession()`, plaintext password compare, existing adapter/plugin precedents.
- `node_modules/next/dist/docs/01-app/02-guides/streaming.md` and `forms.md` (bundled Next 16.2.6 docs) — Route Handler streaming API, native FormData handling.
- npm registry live queries — `archiver@8.0.0`, `jose@6.2.3`, `@node-rs/argon2@2.0.2`, `colord@2.9.3`, `@vercel/blob@2.6.1`, `@aws-sdk/client-s3@3.1091.0`.
- `.planning/PROJECT.md` — locked product scope and decisions this entire research is scoped against.

### Secondary (MEDIUM confidence)
- Vercel official docs: serverActions bodySizeLimit, Vercel Functions Limits, bypassing the 4.5MB body limit.
- WebSearch aggregation on R2/S3/Vercel Blob 2026 pricing (multiple independent sources) — qualitative ordering corroborated, exact figures need re-verification.
- WebSearch on Frontify/Bynder/Brandfolder enterprise DAM feature sets — used for anti-feature reasoning (auto-conversion, versioning, workflow, analytics all explicitly rejected for this project's scale).

### Tertiary (LOW confidence)
- SVG upload / stored-XSS attack-vector references — not project-specific verification.
- General knowledge on RFC 6266 `filename*` UTF-8 encoding and `X-Content-Type-Options: nosniff` — standard web-security practice, not independently re-verified this session.

---
*Research completed: 2026-07-21*
*Ready for roadmap: yes*
