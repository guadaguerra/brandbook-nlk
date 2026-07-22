# Roadmap: NLK Brandbook

## Overview

NLK Brandbook is built as one domain module (`src/modules/brandbook/`) on top of the already-brownfield `template-next-wolfden` scaffold. The journey starts by closing the template's only real gap — admin auth is currently stubbed (no `role`, plaintext passwords, unsigned tokens) — in parallel with standing up the brand/content data model (five `brandId`-scoped Mongoose collections, brands as a real collection rather than a hardcoded list). With those two foundations in place, the public read path (`/[brand]/[section]`, all five sections, individual downloads) ships early since it has zero auth dependency and delivers visible value fastest. Storage is wired to a real provider before any upload is considered production-safe. The admin write path (full CRUD + multi-format upload across brands and all five sections) lands once auth, data model, and storage are real. Kit ZIP downloads — the most platform-sensitive, content-dependent feature — ship last via a streaming Route Handler. Polish and differentiators (completeness indicator, bulk upload, naming audit, licensed live specimen) close the milestone.

## Phases

**Phase Numbering:**

- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [ ] **Phase 1: Admin Auth Hardening** - Real `authorization()`/`getSession()`, `DBUser.role`, argon2 password hashing, jose-signed session tokens (implementation complete; human browser checkpoint pending)
- [ ] **Phase 2: Brand & Content Data Model** - Five brandId-scoped Mongoose collections (Brands, Colors, Logos, Typographies, Assets) + seed data
- [ ] **Phase 3: Public Read Path** - Multi-brand navigation and all five sections viewable/downloadable with zero login
- [ ] **Phase 4: Storage Provider Wiring** - Real storage driver behind the `upload` adapter, production guard against the mock
- [ ] **Phase 5: Admin Write Path** - Full CRUD + multi-format upload across brands and all five sections, gated by `requireAdmin()`
- [ ] **Phase 6: Downloads & Kit ZIP** - Streaming Route Handler for per-brand/per-section ZIP kit downloads
- [ ] **Phase 7: Polish & Differentiators** - Completeness indicator, bulk upload, naming audit, licensed live typography specimen

## Phase Details

### Phase 1: Admin Auth Hardening

**Goal**: Admins can securely log in and every admin mutation is gated behind a real, verifiable role check — closing the template's stubbed auth before any admin-facing work depends on it.
**Depends on**: Nothing (first phase; can run in parallel with Phase 2)
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, AUTH-06
**Success Criteria** (what must be TRUE):

  1. An admin logs in with email/password and the session persists across a browser refresh
  2. Passwords are stored hashed (argon2) — no plaintext password exists anywhere in the database
  3. Session tokens are signed (jose) and carry an expiration; a tampered or expired token is rejected
  4. A non-admin or unauthenticated request to any protected action receives 401/403 via a real `requireAdmin()`/`authorization()` gate (not a stub)
  5. Admin accounts exist only via seed/invite — there is no public sign-up route

**Plans**: 4 plans

Plans:
**Wave 1**

- [x] 01-01-PLAN.md — Crypto foundation (argon2 password + jose token helpers), fail-loud SESSION_SECRET, hashed seed, check-foundations asserts

**Wave 2** *(blocked on Wave 1 completion)*

- [x] 01-02-PLAN.md — Session module: real signIn/signOut/authorization/getSession, delete signUp, drop raw JWT from client state
- [x] 01-03-PLAN.md — Sliding-expiration session renewal in src/proxy.ts (jose only)

**Wave 3** *(blocked on Wave 2 completion)*

- [x] 01-04-PLAN.md — /login page + protected /admin placeholder + end-to-end browser verification (implementation complete; human browser checkpoint pending)

### Phase 2: Brand & Content Data Model

**Goal**: Brands and their five content sections exist as real, extensible MongoDB collections — never hardcoded — ready for both public reads and admin writes.
**Depends on**: Nothing (can run in parallel with Phase 1)
**Requirements**: BRAND-01, BRAND-05
**Success Criteria** (what must be TRUE):

  1. Brands live in a MongoDB collection, not a hardcoded list/enum — adding a 9th holding company requires zero code changes
  2. Each brand's data model supports all five sections (Logos, Colores, Tipografías, Fondos/Recursos, Piezas RRSS), each collection scoped by `brandId`
  3. A seed script populates the 8 known brands plus NLK Capital's known reference data (colors, logos, typography) for validation
  4. New collections reuse the existing `autoIncrement`/`softDelete` plugins and `CommonID`/`CommonMetadata`/`CommonEnable` composition, following the `database/users/` precedent exactly

**Plans**: TBD

Plans:

- [ ] 02-01: TBD

### Phase 3: Public Read Path

**Goal**: Anyone can browse any published brand's five sections, view fully-detailed content, copy color codes, and download individual assets — with zero login required.
**Depends on**: Phase 2
**Requirements**: BRAND-02, PUB-01, PUB-02, PUB-03, PUB-04, COLOR-01, COLOR-02, COLOR-03, COLOR-04, LOGO-01, LOGO-02, LOGO-03, TYPE-01, TYPE-02, TYPE-03, BG-01, RRSS-01, RRSS-02, DL-01
**Success Criteria** (what must be TRUE):

  1. Any visitor navigates brand → section without authenticating; NLK Capital appears as the default/primary brand with a navbar to switch among all published companies of the holding
  2. The `/[brand]/[section]` route shows only published (`isEnabled`) content, never leaks `_id`/`__v` in any response, and shows a "Pendiente de cargar" empty state when a section has no content yet
  3. The Colores section shows HEX/RGB/CMYK/Pantone grouped by corporate/secondary/neutral/gradient; tapping a swatch copies HEX with visible feedback, other formats are copyable via dedicated buttons, the gradient renders as a real multi-stop gradient, and swatch labels stay legible via contrast-aware logic
  4. Logos display as a variant matrix (orientation × treatment + isotype), each variant shows its available PNG/JPG/SVG/PDF downloads (missing formats indicated), and SVGs are always shown via `<img>`/served as attachment downloads — never rendered inline
  5. Tipografías, Fondos/Recursos, and Piezas RRSS sections each display their content correctly (role/weights/official link/specimen; resource grids with dimensions; avatars/pieces with measurements), and every asset offers a working individual per-format download

**Plans**: TBD

Plans:

- [ ] 03-01: TBD

### Phase 4: Storage Provider Wiring

**Goal**: Real binary storage is wired behind the `upload` adapter — the filesystem mock never reaches production, and medium-sized assets upload without hitting request-body limits.
**Depends on**: Nothing (can run in parallel with Phases 1-3; must complete before Phase 5 relies on real file persistence)
**Requirements**: STOR-01, STOR-04, STOR-05
**Success Criteria** (what must be TRUE):

  1. `instrumentation.ts` registers a real storage driver at boot, and a production guard prevents the mock adapter from silently running live
  2. A 10-50MB asset uploads successfully without exceeding server-action body limits, via direct-to-storage or presigned upload as the chosen provider requires
  3. Public download URLs are derived from the stored `key` at read time and never cached/persisted, so a rotated or expired signed URL never serves stale content

**Plans**: TBD

Plans:

- [ ] 04-01: TBD

### Phase 5: Admin Write Path — CRUD + Multi-Format Upload

**Goal**: An authenticated admin fully manages brands and all five sections' content — creating, editing, ordering, publishing, and uploading multi-format assets — with every mutation gated and validated.
**Depends on**: Phase 1, Phase 2, Phase 4
**Requirements**: BRAND-03, BRAND-04, COLOR-05, LOGO-04, TYPE-04, BG-02, RRSS-03, STOR-02, STOR-03, ADMIN-01, ADMIN-02
**Success Criteria** (what must be TRUE):

  1. An admin creates/edits/deletes/orders brands and toggles publish/unpublish; unpublished brands immediately disappear from the public site
  2. An admin creates/edits/deletes/orders colors, logo variants (with per-format upload), typography families, background resources, and RRSS pieces — every mutation calling `requireAdmin()` before validating input
  3. Uploaded files receive server-generated storage keys (client-supplied keys are never trusted) and pass server-side type/size/magic-byte validation in addition to client-side feedback
  4. The admin panel exists at protected routes, and its forms use `@/modules/forms` with Zod validation surfacing i18n-keyed error messages

**Plans**: TBD
**UI hint**: yes

Plans:

- [ ] 05-01: TBD

### Phase 6: Downloads & Kit ZIP

**Goal**: Anyone can download a full brand or section kit as a ZIP, generated efficiently and correctly named, without hitting Vercel platform limits.
**Depends on**: Phase 3, Phase 5
**Requirements**: DL-02, DL-03, DL-04
**Success Criteria** (what must be TRUE):

  1. A "download kit" action exists per brand and per section, producing a ZIP containing all of that scope's assets
  2. The ZIP is generated by a streaming Route Handler (never a `safe()` server action), piping content directly into the response without ever buffering the full archive in memory
  3. Brand/section names containing accents (e.g. "Neuquén") produce correctly encoded UTF-8 filenames per RFC 6266, with a working ASCII fallback

**Plans**: TBD

Plans:

- [ ] 06-01: TBD

### Phase 7: Polish & Differentiators

**Goal**: The admin experience gains quality-of-life polish, and any remaining licensing-gated feature is either resolved or safely deferred — without regressing core value delivery.
**Depends on**: Phase 5, Phase 3
**Requirements**: ADMIN-03
**Success Criteria** (what must be TRUE):

  1. An admin dashboard shows a content-completeness indicator per brand (e.g. "3/5 secciones con contenido")
  2. File naming stays consistent and predictable across individual downloads and ZIP kit contents (audited, no regressions)
  3. A "copy all formats" action exists for colors, and social pieces display their dimension labels on cards
  4. Bulk multi-file upload works for the two volume-heavy sections (Fondos/Recursos, Piezas RRSS)
  5. The typography specimen renders live only if Adobe/Google CDN-embed licensing is confirmed for CoFo Sans VF; otherwise it falls back cleanly to the static admin-uploaded specimen image with zero regression

**Plans**: TBD

Plans:

- [ ] 07-01: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6 → 7 (Phases 1, 2, and 4 have no cross-dependency and may be worked in any relative order before Phase 5)

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Admin Auth Hardening | 4/4 | In Progress (human checkpoint pending) | - |
| 2. Brand & Content Data Model | 0/TBD | Not started | - |
| 3. Public Read Path | 0/TBD | Not started | - |
| 4. Storage Provider Wiring | 0/TBD | Not started | - |
| 5. Admin Write Path | 0/TBD | Not started | - |
| 6. Downloads & Kit ZIP | 0/TBD | Not started | - |
| 7. Polish & Differentiators | 0/TBD | Not started | - |
