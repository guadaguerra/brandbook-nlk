# Pitfalls Research

**Domain:** Multi-brand brandbook / brand asset management (DAM) portal — public read + admin write, Next.js 16 on serverless (Vercel), MongoDB + binary storage adapter
**Researched:** 2026-07-21
**Confidence:** HIGH (template-specific findings verified against actual source in this repo) / MEDIUM (Next.js 16 + Vercel platform limits, verified via official docs and community sources)

## Critical Pitfalls

### Pitfall 1: Mock upload adapter ships to production, uploads silently fail on Vercel

**What goes wrong:**
The template's default `UploadService` (`src/modules/upload/server/adapters/mock.ts`) writes to `.dev/uploads/<key>` on local disk via `node:fs/promises`. Vercel's serverless filesystem is **read-only** except `/tmp` (which is ephemeral and wiped between invocations, and not shared across instances). The first admin who uploads a logo in production gets a 424 `UPLOAD_FAILED` — or worse, `writeFile` silently succeeds against a `/tmp`-relative path that vanishes on the next cold start, so the DB record for the asset exists but the file is gone.

**Why it happens:**
The template deliberately ships a filesystem mock with **zero fail-loud guard** (documented owner decision in `AGENTS.md` § Adapters) and **no `instrumentation.ts` file exists in the repo** — there is no starting point to copy from. It "just works" in `bun dev`, so nothing in local testing reveals the problem. The dev-only serving route (`src/app/api/dev/uploads/[...key]/route.ts`) already 404s in production, masking the deeper issue (the mock adapter itself, not just the serving route) unless someone actually tries an admin upload against a deployed environment.

**How to avoid:**
- Pick the real storage provider (Vercel Blob / S3 / R2) in its own phase, BEFORE any admin-upload UI work is considered "done."
- Write `instrumentation.ts` at repo root registering the real driver via `registerUploadDriver`, gated by `UPLOAD_DRIVER` env var (already read in `src/constants/environments.ts` pattern).
- Add a boot-time or first-request check: if `NODE_ENV === "production"` and no real driver is registered, throw loudly (`UPLOAD_DRIVER_NOT_REGISTERED`, already an `ExceptionCode`) rather than degrading silently — this is optional in the template but should be mandatory for this project since asset upload is core value.
- Never treat "works in `bun dev`" as evidence the upload pipeline is production-ready.

**Warning signs:**
- No `instrumentation.ts` in the repo when the admin CRUD phase starts.
- `UPLOAD_DRIVER` unset in `.env.example` / Vercel project env vars.
- Preview deploys on Vercel never actually exercise an admin upload end-to-end.

**Phase to address:** Storage/adapter wiring phase (must land before or alongside the first admin content-upload phase; do not let asset CRUD phases ship against the mock).

---

### Pitfall 2: No admin role concept exists yet — "admin-only write" is unenforceable today

**What goes wrong:**
`DBUser` (`src/modules/database/users/types.ts`) has no `role` field. `authorization()` (`src/modules/session/server/queries.ts`) is a stub that reads the session cookie but always returns `null` — there is no session verification logic implemented at all yet. If the brandbook's domain mutations (create/update/delete brand, logo, color, asset) are built naively calling today's `authorization()`, the auth gate will be a no-op that always rejects (safe, but non-functional) OR — the real risk — a developer "fixes" it by short-circuiting the check to unblock development and forgets to restore it, shipping open-write mutations to production.

**Why it happens:**
`authorization()` returning `AuthPayload | null` with no role info is a stub inherited from the template's own deferred-to-"Phase 8" auth work. This project's requirements (seeded admins, admin-gated CRUD) require: (1) a real session (hashed password + verified/signed cookie), and (2) an actual `role: "admin"` (or boolean `isAdmin`) field read from that session — neither exists in the template today.

**How to avoid:**
- Design the `role` field on `DBUser` (or a dedicated `admin` boolean/enum) explicitly as part of the auth-hardening phase, alongside password hashing and real session verification — do NOT treat "wire up admin CRUD" and "implement real auth" as separable phases; the latter blocks the former.
- `authorization()` must return the resolved role/permission alongside the user payload so every mutation can do `if (!auth || auth.role !== "admin") throw new Exception("FORBIDDEN", 403, ...)` BEFORE `validate()` — matching the template's mandatory ordering (auth gate before validation).
- Since this project has NO public registration (seeded admins only), there is effectively one role tier — resist the temptation to over-build a permissions system; a single `role: "admin"` enum value (or just "every seeded user is an admin") is sufficient for v1 per PROJECT.md scope.

**Warning signs:**
- Any domain server action for brands/logos/colors/assets that compiles without importing `authorization` from `@/modules/session/server/queries`.
- `authorization()` still returning bare `null`/stub logic when domain CRUD phases start.
- A "temporarily bypass auth for testing" comment left in a mutation.

**Phase to address:** Must be resolved in (or immediately before) the phase that introduces the first admin mutation. Treat "real session + role gate" as a hard dependency/blocker for all CRUD phases, not a parallel nice-to-have.

---

### Pitfall 3: Trusting a client-supplied upload `key` — path traversal / overwrite

**What goes wrong:**
`PutInput.key` is documented as server-trusted (`src/modules/upload/types/service.ts`, `AGENTS.md` § Adapters: "Cuando viene de input de usuario, el server action DEBE omitirlo"). If an admin-upload server action naively forwards a client-provided filename or slug as `key` (e.g., to let admins control the asset's URL path), an attacker (or a buggy admin UI) can pass `../../other-brand/logo.svg` or similar and overwrite/leak files across brands, or clash keys between two different brands' assets.

**Why it happens:**
It is tempting to let the admin type a "nice" filename to control the download URL slug ("logo-horizontal-positivo.svg" instead of a random ID), and threading the client-provided name straight through as `key` looks harmless — until it isn't sanitized.

**How to avoid:**
- Domain server actions for asset upload MUST call `generateUploadKey(name)` (or an equivalent brand/section-namespaced generator) server-side and never accept a caller-supplied `key`.
- If a human-readable slug is wanted for SEO/download filenames, keep it as a display-only field on the asset document (e.g., a `displayName` used only for the download's `Content-Disposition` filename) — never pass it through as the storage `key`.
- Namespace keys by brand/section (e.g., `brands/<brandId>/logos/<uuid>.svg`) generated entirely server-side, so cross-brand collisions are structurally impossible.

**Warning signs:**
- Any `input.key` passed to `getUploadService().put(...)` that traces back to a form field the admin edited directly (not server-generated).
- Asset URLs in the DB that look like human-typed strings rather than generated IDs.

**Phase to address:** Asset upload / admin CRUD phase (server action design review). Verify with a specific test: attempt to upload with a crafted `key` containing `../` and confirm it's ignored.

---

### Pitfall 4: Rendering or serving admin-uploaded SVG logos unsanitized — stored XSS

**What goes wrong:**
SVG is one of the mandatory logo formats (per PROJECT.md: "descarga por variante en PNG/JPG/SVG/PDF"). SVG is XML and can carry `<script>`, `onload=`/`onerror=` handlers, `<foreignObject>` with embedded HTML, or `xlink:href="javascript:..."`. If the portal ever renders an admin-uploaded SVG **inline** (`<svg>...</svg>` in the DOM, or `dangerouslySetInnerHTML`, or an `<object>`/`<embed>` tag) rather than as an opaque `<img src>`/download link, a malicious or compromised admin account (or a supply-chain-compromised brand-asset file from an agency) can execute arbitrary JS in the context of the portal — a public-facing site with no login wall for readers, so this is a mass XSS vector against every visitor.

**Why it happens:**
SVG "looks like an image" to most developers, and inlining SVG is a common React pattern for crisp, stylable icons — it's easy to reach for the same pattern for brand-supplied logo SVGs without realizing the trust boundary is different (these come from admin uploads, not from the codebase).

**How to avoid:**
- Never render admin-uploaded SVG inline in the DOM. Always use `<img src={svgUrl}>` for on-page display (browsers disable script execution for SVGs loaded via `<img>`) or serve as a plain download link.
- When serving the raw SVG file (for the "download SVG" action or inside a ZIP), set `Content-Disposition: attachment` and a strict `Content-Type: image/svg+xml` — do not let the browser render it inline in a new tab from a direct link.
- If a live "preview" of the SVG is needed in the admin panel, still render via `<img>`, not `<div dangerouslySetInnerHTML>`.
- Consider running a sanitizer (server-side, at upload time, e.g., stripping `<script>`, `on*` attributes, `foreignObject`, `javascript:` URIs) as defense-in-depth even though `<img>` rendering alone blocks execution — a future feature (inline color-swapped SVG rendering, if ever added) would otherwise reintroduce the risk silently.
- Set a Content-Security-Policy on asset-serving responses (`script-src 'none'`) as a second layer.

**Warning signs:**
- Any `dangerouslySetInnerHTML` touching data that originated from an uploaded file.
- A logo "preview" component that fetches SVG text and injects it into JSX instead of using `<img>`.
- The asset-serving route/handler omitting `Content-Type`/`Content-Disposition` entirely (the current dev route in this template does exactly that — see `src/app/api/dev/uploads/[...key]/route.ts`, which returns bytes with only `Cache-Control` set; this must NOT be the pattern the real serving path copies).

**Phase to address:** Logos section + download/serving phase. Add an explicit acceptance check: "SVG assets render via `<img>` everywhere, never inline."

---

### Pitfall 5: Server-action 1MB body limit blocks real-world logo/PDF uploads

**What goes wrong:**
Next.js Server Actions default to a **1MB request body limit** (`experimental.serverActions.bodySizeLimit`, still gating actions in Next 16). Brand PDF kits, high-res backgrounds, and multi-format logo ZIPs routinely exceed 1MB. If the admin upload form is wired as a plain Server Action passing a `File`/base64 payload directly, uploads above ~1MB throw a body-exceeded error with a confusing message, and admins will report "upload silently fails" for anything but tiny PNGs.

**Why it happens:**
The template's form engine (`@/modules/forms`) supports a `formData` flag on `<Form>` for multipart submission, and server actions are the path of least resistance for "just call a function" — but nobody increases `bodySizeLimit` by default, and the default is well below realistic brand-asset sizes (a 300 DPI print-ready PDF logo kit can be 5–20MB+).

**How to avoid:**
- Explicitly raise `experimental.serverActions.bodySizeLimit` in `next.config.ts` to a size that covers expected asset sizes (e.g., `'25mb'`) — but remember Vercel's own request body ceiling (see Pitfall 6) is a harder limit than anything Next.js config can override.
- For larger files (background images, PDF kits, ZIP source material), prefer a dedicated Route Handler (`src/app/api/.../route.ts`) with streaming/chunked reads instead of a Server Action, or — better for serverless — direct-to-storage upload via a signed URL from the storage adapter (S3 presigned PUT / Vercel Blob client upload), so the Next.js function never buffers the whole file.
- Document the real max asset size expected (ask: what's the largest PDF kit or background image NLK will actually upload?) and size the pipeline to that, not to "whatever's convenient."

**Warning signs:**
- Admin upload works for a 200KB test PNG in dev but the roadmap never specifies a max file size.
- `bodySizeLimit` never touched in `next.config.ts`.
- Upload UI has no client-side pre-check/feedback for oversized files (should fail fast with a clear i18n-keyed message before hitting the server).

**Phase to address:** Admin upload / asset-CRUD phase — decide the upload transport (server action vs. route handler vs. signed direct-to-storage) explicitly as a design decision, not a default.

---

### Pitfall 6: ZIP kit generation exceeds Vercel function response/duration/memory limits

**What goes wrong:**
"Descarga en kit ZIP (por marca y por sección)" implies server-side aggregation of multiple binary assets into a single ZIP stream. Vercel Functions cap **request/response body at 4.5MB** for buffered (non-streaming) responses, and even streaming responses are bound by function duration (`maxDuration`, default short unless configured) and the function's memory allocation. A brand's full asset kit (all logo variants × formats + backgrounds + social pieces) can easily exceed 4.5MB. Building the ZIP by loading every asset Buffer into memory in one server action or route handler will either truncate the response, blow the memory limit, or hit the invocation timeout on a slow cold start.

**Why it happens:**
"Just zip the files and return them" is the natural first implementation, and it works fine locally with small test fixtures — the problem only appears with realistic full-brand asset volumes in production, which is exactly the scenario `check` scripts and manual dev testing tend to skip.

**How to avoid:**
- Use a true streaming ZIP approach: stream each asset from storage directly into the ZIP writer and stream the ZIP writer's output directly to the HTTP response (Route Handler with a `ReadableStream`, not a Server Action returning a Buffer) — never materialize the whole ZIP in memory as a single Buffer, and never return a large binary through a `safe()`-wrapped server action (which is designed for JSON-tuple results, not binary streaming).
- Fetch source assets from the storage adapter's URLs (not local disk) inside the ZIP stream — this also decouples ZIP generation from wherever the binary actually lives (S3/Blob/R2).
- Set `maxDuration` explicitly on the ZIP route handler if kits are large, and budget for it — or, if kits can be genuinely large, consider generating the ZIP into storage asynchronously and handing back a short-lived download URL instead of streaming synchronously per-request (defer this complexity unless real kit sizes demand it).
- Test with the actual worst-case brand (most variants × formats, largest PDFs) before considering "ZIP download" done — not with 2 small test files.

**Warning signs:**
- ZIP download implemented as a Server Action (`safe(async () => { ...build zip buffer...; return zipBuffer })`) rather than a Route Handler.
- No `maxDuration` consideration in the route/action that assembles the ZIP.
- Manual testing only exercises a single-logo "section" ZIP, never a full-brand kit with PDFs.

**Phase to address:** Download/ZIP-kit phase — explicitly design as a Route Handler with streaming, sized against the real largest expected kit (all NLK Capital assets is a good worst-case fixture).

---

### Pitfall 7: Missing asset formats per variant produce silently broken downloads

**What goes wrong:**
The logo matrix (orientation × treatment × isotipo, in PNG/JPG/SVG/PDF) and the RRSS pieces (specific pixel dimensions) create a combinatorial content model. If the data model treats "formats available for this variant" as an unstructured/optional list rather than something the admin UI actively surfaces gaps for, it's easy to end up with a logo variant that has only 2 of 4 expected formats, and the public download UI either shows a dead/404 download button or (worse) silently omits the missing format with no visual indication anything is missing — undermining the core value ("encuentre y descargue el asset ... en el formato correcto").

**Why it happens:**
Content modeling for "one asset, many format variants" is naturally represented as a loose array of `{format, url}` — nothing forces completeness, and nobody notices until a real user hits a 404 or a blank spot in production, by which time it looks like a portal bug rather than a content gap.

**How to avoid:**
- Model each asset variant with an explicit, finite set of expected formats (derived from PROJECT.md: PNG/JPG/SVG/PDF for logos) and let the admin UI render the full grid with a distinct "not uploaded yet" state per missing format — never just omit the cell.
- Public-facing download buttons should be conditionally rendered/disabled based on actual presence, never assume all four formats exist.
- Add a lightweight admin-side "completeness" indicator per brand/section (e.g., "3/4 logo formats uploaded") so gaps are visible to admins, not just to end users hitting dead links.

**Warning signs:**
- Public logo grid renders a broken image icon or a 404 download link for any format.
- Admin upload form doesn't clearly show which formats are still missing for a given variant.

**Phase to address:** Logos/content-model phase (data model design) + public Logos section UI phase.

---

### Pitfall 8: Client-side MIME/extension checks treated as security instead of UX

**What goes wrong:**
Zod file-schema helpers (`fileSchema({ maxSize, types, extensions })` in the template's forms module) validate client-side for immediate UX feedback, but a client can trivially spoof a `.png` extension or a `Content-Type` header on the upload request. If the server-side upload path only trusts the client-declared `mime`/extension (as passed into `PutInput.mime`) without inspecting actual file bytes, an attacker can upload an HTML file with a `.svg`/`.png` extension and a spoofed MIME, which — depending on how it's later served — could be interpreted by a browser via content-sniffing as HTML/script rather than an image, reopening an XSS vector even after "fixing" Pitfall 4.

**Why it happens:**
The Zod `fileSchema` client check feels like validation is "done" — the AGENTS.md docs are explicit that client-side file checks are UX only ("Tamaño/mime/extensión client-side es UX ... NO seguridad — el contenido real (magic bytes) se valida server-side en el adapter"), but it's easy to skip the server-side magic-byte check because the client already "validates."

**How to avoid:**
- In the domain server action (not the adapter, since the mock/real adapters shouldn't need business-policy knowledge per the template's design), verify the actual file signature (magic bytes) matches the claimed type for the small allowlist this project needs (PNG, JPEG, SVG/XML, PDF, ZIP) before calling `getUploadService().put(...)`.
- Always set an explicit `Content-Type` (derived from the verified/allowed type, not the client-supplied one) and, for any downloadable asset, `X-Content-Type-Options: nosniff` on the serving response to prevent browser MIME-sniffing regardless.
- Reject (don't silently coerce) files that fail the magic-byte check, with an `INVALID_MIME_TYPE` (415) — the `ExceptionCode` already exists in the template.

**Warning signs:**
- Upload server action passes `input.mime` straight from `request`/form data without any byte-level check.
- No `nosniff` header on the asset-serving path.

**Phase to address:** Asset upload phase (server-side validation layer, distinct from the client Zod schema).

---

### Pitfall 9: Skipping `serialize()` / raw Mongoose docs leak `_id`, `__v`, internal fields to public reads

**What goes wrong:**
This project's public read paths (brand list, colors, logos, etc.) return domain data with zero auth gate — anyone can call them. If a domain query returns a raw Mongoose document (or `.toObject()`'d doc) instead of going through the template's `safe()`/`serialize()` pipeline, Mongo internals (`_id` as ObjectId, `__v`, soft-delete markers, or unrelated internal fields) leak to the public JSON response. Combined with public read access (no auth to hide behind), any accidental raw-document return is immediately visible to any visitor via devtools.

**Why it happens:**
`safe()` auto-serializes when actions/queries are properly wrapped — but it's easy, especially for read-heavy list/detail queries, to reach for a "quick" raw Mongoose `.find().lean()` return inside a function that isn't `safe()`-wrapped (e.g., an ad hoc helper called directly from a Server Component instead of through the module's `server/queries.ts` convention), bypassing serialization entirely.

**How to avoid:**
- Every public read for brands/sections/assets goes through `server/queries.ts` functions wrapped in `safe()`, per the mandatory pattern — no exceptions for "it's just a read."
- Never return `.lean()`/raw Mongoose documents directly from a Server Component data-fetch path; always go through the safe/serialize boundary even for public data, since serialize also strips `password` (irrelevant here) and normalizes `Date`/ObjectId consistently.

**Warning signs:**
- Any `db.Brands.find(...)` call whose result isn't wrapped by `safe(...)`.
- Raw `_id`/`__v` fields visible in a Network tab response for a public page.

**Phase to address:** Data-access/domain-module phase (brands/content module scaffolding) — enforce via the same review discipline as the rest of the template (pre-commit checklist already requires this).

---

### Pitfall 10: Hardcoding the 8 brands instead of building brands as admin-managed content

**What goes wrong:**
PROJECT.md explicitly states brands must be "100% gestionables por admin" (to onboard new holding companies without touching code), but the fastest path to a working demo is to hardcode the navbar list of 7 companies + NLK Capital as a static array/enum, with each brand's route/section hardcoded. This ships something that looks done, but silently violates a Key Decision and means "add brand #9" requires a code change and redeploy instead of an admin action — directly undermining the stated Core Value.

**Why it happens:**
With only 8 known brands at launch, a static list is genuinely faster to build and looks identical in a demo to a fully dynamic admin-managed model. The divergence only shows up when someone tries to add a 9th brand via the admin panel and discovers there's no UI for it.

**How to avoid:**
- Brands must be a first-class Mongo collection (`db.Brands` or similar) with full CRUD from day one of the admin panel — not seeded-then-hardcoded.
- The public navbar/brand-switcher must read from the same collection (`getBrands()` query), never a static array duplicating what's in Mongo.
- Seed the initial 8 brands via a seed script (consistent with the template's existing `scripts/seed.ts` pattern for users) rather than hardcoding them as UI constants.

**Warning signs:**
- A `BRANDS` constant/enum living in `src/constants/` or a domain module's `constants/` folder that duplicates brand names/slugs.
- Admin panel has CRUD for logos/colors but no "create brand" flow.

**Phase to address:** Brand data-model phase (should be one of the earliest domain phases, since every other section — logos, colors, typography, backgrounds, RRSS — hangs off `brandId`).

---

### Pitfall 11: ZIP/asset filenames break for non-ASCII names ("Piezas RRSS", "Neuquén")

**What goes wrong:**
Section/brand names in this project include accented Spanish characters (Neuquén) and multi-word Spanish labels used as suggested download filenames (e.g., a ZIP named "Piezas RRSS - NLK Capital.zip"). A naive `Content-Disposition: attachment; filename="Piezas RRSS.zip"` header is technically invalid for non-ASCII characters per RFC 2183/6266 and renders inconsistently across browsers (some browsers mangle accented characters, older ones truncate at the first non-ASCII byte).

**Why it happens:**
`Content-Disposition` with a plain `filename=` parameter is what most examples/tutorials show, and it "looks fine" in Chrome during dev testing (Chrome is lenient), masking the standards violation until a different browser or a downstream tool (curl, wget, an internal script downloading in bulk) chokes on it.

**How to avoid:**
- Always emit both parameters per RFC 6266: an ASCII-safe fallback plus the UTF-8 percent-encoded version — e.g. `Content-Disposition: attachment; filename="Piezas-RRSS.zip"; filename*=UTF-8''Piezas%20RRSS.zip`.
- Slugify brand/section names for the ASCII fallback (`Neuquen` without the accent) while preserving the accented display name only in the `filename*` UTF-8 form.
- Test downloads specifically for brands with non-ASCII names (Neuquén) and multi-word section names, not just NLK Capital (ASCII-only).

**Warning signs:**
- Downloaded ZIP files show as `download.zip`, `Piezas_RRSS_.zip` with mangled characters, or get truncated at the first accented character in some browser.

**Phase to address:** Download/ZIP-kit phase.

---

### Pitfall 12: Mixing brand content translation with UI chrome translation (i18n scope confusion)

**What goes wrong:**
The template's `intl` module (`es`/`en`, next-intl catalogs in `src/modules/intl/locales/*.json`) is designed for **UI chrome** (button labels, nav, form errors) — not domain content. Brand content (color names like "Azul Capital", section labels, asset descriptions) is authored in Spanish and lives in Mongo, not in the i18n JSON catalogs. If a developer, trying to make the UI "properly i18n," pushes brand content strings into `locales/en.json`/`es.json` (or worse, wires `useTranslations()` around dynamic brand-content strings expecting a matching key to exist), the app breaks for any brand data that doesn't have a literal i18n key, and the UI-chrome catalogs balloon with per-brand content that has nothing to do with UI translation and will bundle to the client unnecessarily (next-intl ships the active locale's catalog to the client).

**Why it happens:**
Once `es`/`en` toggling exists for the UI, it's a natural (but wrong) instinct to route ALL user-facing text — including dynamic brand content — through the same `t()` mechanism, since "translation" sounds like one concern.

**How to avoid:**
- Keep two clearly separate concerns: (1) UI chrome strings → `useTranslations()`/i18n JSON catalogs, unchanged from the template's existing pattern; (2) brand/domain content (color names, descriptions, section labels typed by the admin) → plain Mongo string fields rendered as-is, never routed through `t()`.
- If brand content itself ever needs to be bilingual (not currently in scope per PROJECT.md, which doesn't mention translating brand content), that would be a **separate** per-field content-locale design (e.g., `{ es: "...", en: "..." }` sub-documents) — explicitly distinct from the UI-chrome i18n system, not an extension of it.
- Never let admin-authored strings leak into `locales/*.json` — those files are for the codebase's fixed UI vocabulary only.

**Warning signs:**
- A brand/color/asset name appearing as a key lookup (`t(color.name)`) instead of being rendered directly.
- `locales/en.json`/`es.json` growing brand-specific keys ("nlk_capital_azul_capital_description").

**Phase to address:** Content-model + UI phase for each section (Colors/Logos/etc.) — call this out explicitly in phase acceptance criteria so it isn't "discovered" mid-build.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|-----------------|------------------|
| Keep using mock upload adapter into a staging/preview deploy | Faster iteration, no storage account setup | Uploads silently fail or vanish on Vercel; false confidence from "it works" locally | Only for local dev and CI; never for any deployed preview an admin actually uses |
| Single `role: "admin"` flag instead of a permissions system | Matches actual v1 scope (seeded admins only) | None if scope stays "no public registration" — revisit only if a second role tier (editor/viewer) is ever requested | Acceptable for entire v1 per PROJECT.md (no CRM/roles requirement) |
| Storing all logo format variants as a loose array instead of a validated fixed-shape struct | Faster initial schema | Silent gaps (Pitfall 7), harder admin completeness UI | Never for the logo matrix specifically; acceptable for genuinely open-ended lists (e.g., background images where "how many" is unbounded) |
| Returning ZIP as a buffered Server Action response for small section-level kits | Simpler code path, reuses `safe()` | Breaks the moment a brand's largest kit crosses ~4MB | Only acceptable if you've measured actual max kit size stays comfortably under Vercel's 4.5MB buffered limit — verify per-brand, not just for NLK Capital |
| Skipping server-side magic-byte validation for v1 | Faster to ship uploads | Reopens spoofed-MIME/XSS surface even after other SVG mitigations | Never — this is cheap to add (a handful of magic-byte checks for PNG/JPEG/SVG/PDF/ZIP) and directly closes a real vector |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|-----------------|-------------------|
| Vercel Blob / S3 / R2 (storage adapter, provider TBD) | Wiring the adapter but forgetting `next.config.ts` `images.remotePatterns`, so `next/image` throws for the storage domain | Add the storage provider's hostname to `remotePatterns` as part of the same phase that wires the adapter |
| Storage adapter CORS (cross-origin blob URLs) | Assets served from a different origin (S3/Blob domain) trigger CORS errors when JS tries to `fetch()` them (e.g., to build a ZIP client-side, or to trigger a programmatic download via a blob URL) | Build ZIPs server-side (server fetches assets, not the browser) to sidestep browser CORS entirely; if any client-side fetch of asset bytes is ever needed, configure CORS on the storage bucket for the portal's origin explicitly |
| MongoDB (`@/modules/database`, already real Mongoose) | Assuming — per stale `AGENTS.md`/`CLAUDE.md` wording — that `db` is an in-memory mock with no real persistence guarantees | Verify current reality directly in `src/modules/database/index.ts`/`connect.ts` before designing around outdated doc wording; it is a real Mongoose connection with connection caching already |
| next-intl content catalogs | Treating brand content as translatable UI strings (see Pitfall 12) | Keep brand content in Mongo string fields, UI chrome in `locales/*.json` only |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|-----------------|
| Building ZIP kits in-memory (buffer everything, then respond) | Works fine with 2–3 test assets; times out or truncates with a real full-brand kit | Stream ZIP generation + response (Route Handler, `ReadableStream`) | First full-brand kit request with all logo variants + PDFs (well within v1 launch traffic, not a "future scale" concern) |
| Unoptimized large background/RRSS images served directly | Slow page loads on the Backgrounds/RRSS sections, large egress | Use `next/image` with the storage domain in `remotePatterns` for on-page previews; serve the original file only on explicit "download" action | Immediately at launch if source images are print-resolution (common for brand assets) |
| Cold-start Mongoose reconnect on every serverless invocation misconfigured | Slow first request per instance, connection storms under burst traffic | Rely on the template's existing global connection cache (`connect.ts`) — verify it isn't accidentally bypassed by a new domain module instantiating its own client | Under concurrent admin bulk-upload sessions or a traffic spike (e.g., a press mention driving simultaneous downloads) |

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Admin-only mutation missing `authorization()` + role check before `validate()` | Any visitor can create/edit/delete brand content (public write) | Every domain mutation in `server/actions.ts` starts with auth gate + role check, per template's mandatory skeleton — add a lint/review checklist item specific to this project: "does this action check `role === admin`?" |
| Rendering admin-uploaded SVG inline / via `dangerouslySetInnerHTML` | Stored XSS against every public visitor (no login wall on read) | Always `<img src>` for on-page SVG, `Content-Disposition: attachment` for downloads, `nosniff` header |
| Trusting client-supplied upload `key`/filename for storage path | Path traversal, cross-brand file overwrite/collision | Always server-generate the storage key; client-provided names are display-only |
| Password hashing logic placed in `src/proxy.ts` | `proxy.ts` runs on every request in a lightweight runtime (per `AGENTS.md`: never import heavy natives like argon2/bcrypt there) — doing so adds latency to every single request, including anonymous public reads | Password hashing/verification lives only in `server/actions.ts` (Node runtime, invoked only on login/signup), never in the proxy |
| Client-side Zod file checks treated as the only validation | Spoofed MIME/extension bypasses "validation," reaches storage as mislabeled content | Server-side magic-byte check + explicit `Content-Type`/`nosniff` on serving, independent of the client schema |
| No boot-time check that a real upload/email driver is registered in production | Silent, hard-to-diagnose 424s in production the first time an admin uploads | Add an explicit production guard (fail loud) specific to this project, even though the template itself doesn't ship one by default |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-------------------|
| Download button present for a format that was never uploaded | Dead link / 404 for press or agency trying to get the exact asset they need — directly breaks Core Value | Conditionally render/disable per-format download buttons based on actual DB presence, with a clear empty state |
| ZIP kit silently missing files that failed to fetch from storage mid-stream | User gets a truncated/corrupt ZIP with no indication why | Fail the whole ZIP request loudly (with a clear error) rather than silently omitting a broken asset; log which asset failed |
| Color section only shows HEX, forcing print-shop users to hunt for CMYK/Pantone elsewhere | Frustrates the exact "agency/press" persona this portal targets | Show all four formats (HEX/RGB/CMYK/Pantone) per color per PROJECT.md's stated requirement — don't cut corners to "just HEX" for v1 speed |
| Generic ZIP filenames like `download.zip` for kit downloads | Confusing once a user has downloaded multiple brands' kits | Meaningful, properly-encoded filenames per brand/section (see Pitfall 11) |

## "Looks Done But Isn't" Checklist

- [ ] **Admin upload flow:** Often missing a real storage driver — verify `instrumentation.ts` exists and registers a non-mock adapter, and that a preview deploy (not just `bun dev`) was actually used to upload a real file.
- [ ] **Admin-only mutations:** Often missing the role check even when `authorization()` is called — verify every mutation actually checks `role === "admin"`, not just "is logged in."
- [ ] **Logo download matrix:** Often missing 1–2 formats per variant — verify against the full PNG/JPG/SVG/PDF × orientation × treatment matrix for at least one real brand, not just the happy-path variant.
- [ ] **ZIP kit download:** Often works for a small test brand but was never tried against the largest real brand's full asset set — verify against NLK Capital's actual manual-derived content (the richest known dataset).
- [ ] **SVG handling:** Often "works" in dev because test SVGs are clean — verify with an SVG containing a benign inline `<script>console.log(1)</script>` that it does NOT execute when displayed on the public site.
- [ ] **Brand management:** Often hardcodes the 8 known brands somewhere (nav, constants) instead of being fully data-driven — verify a 9th brand can be added purely through the admin panel with zero code changes.
- [ ] **i18n boundaries:** Often mixes brand content into `locales/*.json` — verify no brand/color/asset name exists as an i18n key.
- [ ] **Public read serialization:** Often bypasses `serialize()` for "just a read" query — verify no raw Mongo `_id`/`__v` appears in any public JSON response.

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|----------------|-----------------|
| Mock upload adapter shipped to prod, assets lost | MEDIUM | Re-upload affected assets after registering the real driver; audit DB for asset records whose URLs 404 and either re-request from admin or purge orphaned records |
| Hardcoded brands list discovered post-launch | MEDIUM | Migrate the hardcoded list into a `Brands` collection via a one-off seed script using the existing constants as seed data; update nav/section components to read from the query instead of the constant; delete the constant |
| SVG XSS vector found in production (inline rendering) | HIGH | Immediately switch all SVG rendering to `<img src>`, audit uploaded SVGs for injected scripts, rotate any admin session tokens if compromise is suspected, add CSP as a stopgap while sanitization ships |
| ZIP downloads failing/truncating for large brands | LOW–MEDIUM | Move ZIP generation from Server Action to a streaming Route Handler; no data migration needed, purely a code-path fix |
| Public read leaking `_id`/`__v` | LOW | Wrap the offending query in `safe()`/route it through `server/queries.ts` properly; no data corruption, just an information-disclosure fix |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|-------------------|----------------|
| Mock upload adapter in production | Storage/adapter wiring phase | Deploy to a preview environment and perform a real admin upload before marking the phase done |
| Missing admin role concept | Auth-hardening phase (must precede/accompany first admin mutation phase) | Attempt a mutation as a non-admin seeded user (if any) or with a tampered/no session; confirm 403 |
| Trusted client upload `key` | Admin CRUD / asset upload phase | Attempt upload with a crafted `key` containing `../`; confirm server ignores it and generates its own |
| SVG stored XSS | Logos section + download/serving phase | Upload a test SVG with a benign inline script; confirm it never executes on any public or admin page |
| Server action 1MB body limit | Admin upload / asset-CRUD phase | Upload a realistic max-size PDF/PNG in a preview deploy, not just a tiny fixture |
| ZIP kit exceeding Vercel limits | Download/ZIP-kit phase | Generate the ZIP for NLK Capital's full real asset set (richest known dataset) end-to-end in a deployed preview |
| Missing formats per variant | Logo content-model + Logos UI phase | Render the full format matrix for one real brand and confirm every expected cell has an explicit present/missing state |
| Client-only MIME validation | Asset upload phase | Attempt an upload with a mismatched extension/MIME (e.g., HTML renamed to `.png`); confirm server-side rejection |
| Raw Mongo docs leaking to public reads | Domain/data-access module scaffolding phase | Inspect Network tab responses for any public read; confirm no `_id`/`__v` |
| Hardcoded brands | Brand data-model phase (earliest domain phase) | Add a 9th test brand purely via the admin panel; confirm it appears in the public nav with zero code changes |
| ZIP filename encoding for non-ASCII names | Download/ZIP-kit phase | Download a kit for a non-ASCII brand (e.g., Neuquén) and a multi-word section name; confirm correct filename across at least two browsers |
| Brand content vs UI i18n mixing | Content-model + UI phase per section | Grep `locales/*.json` for any brand/color/asset-specific string; should find none |

## Sources

- Repository ground truth: `src/modules/upload/server/adapters/mock.ts`, `src/modules/upload/types/service.ts`, `src/app/api/dev/uploads/[...key]/route.ts`, `src/modules/session/server/queries.ts`, `src/modules/session/database/users/types.ts`, `src/services/exception.ts`, `AGENTS.md`, `.planning/PROJECT.md`, `.planning/codebase/CONCERNS.md`, `.planning/codebase/CONVENTIONS.md` (all read directly, 2026-07-21).
- [next.config.js: serverActions | Next.js](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverActions) — default 1MB `bodySizeLimit` for Server Actions.
- [Vercel Functions Limits](https://vercel.com/docs/functions/limitations) — 4.5MB request/response body limit, duration/streaming limits.
- [How do I bypass the 4.5MB body size limit of Vercel Serverless Functions?](https://vercel.com/kb/guide/how-to-bypass-vercel-body-size-limit-serverless-functions) — recommended workaround pattern (treat functions as thin API layer, use dedicated storage + presigned URLs for large payloads).
- [Exploiting SVG Upload Vulnerabilities: A Deep Dive into Stored XSS](https://medium.com/@xgckym/exploiting-svg-upload-vulnerabilities-a-deep-dive-into-stored-xss-430e9bb1cee1) — attack vectors beyond `<script>` stripping (`foreignObject`, `xlink:href`, namespaced handlers).
- [sanitize-svg (GitHub)](https://github.com/mattkrick/sanitize-svg) — reference for SVG sanitization scope/limitations.
- General knowledge (MEDIUM confidence, not independently re-verified this session): RFC 6266 `Content-Disposition` `filename*` UTF-8 encoding convention for non-ASCII download filenames; MIME-sniffing mitigation via `X-Content-Type-Options: nosniff`.

---
*Pitfalls research for: multi-brand brandbook / DAM portal on Next.js 16 + Vercel + template-next-wolfden*
*Researched: 2026-07-21*
