# Stack Research

**Domain:** Multi-brand brandbook / brand-asset-management portal (DAM) — product-specific additions on top of `template-next-wolfden` (Next.js 16.2.6 / React 19.2.4 / Bun / Zustand 5 / Zod 4 / Mongoose 8)
**Researched:** 2026-07-21
**Confidence:** HIGH overall (MEDIUM on the storage provider pick — intentionally deferred per PROJECT.md)

> Scope note: this file does NOT re-decide the frozen template stack (Next/React/Tailwind/Bun/Zustand/Zod/Mongoose-as-ODM). It covers only the *new* libraries the brandbook needs, and how they slot into the existing `safe()` / `Exception` / adapter conventions.

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Mongoose | `^8.23.1` (already in `bun.lock` as `8.24.0`) | ODM behind `@/modules/database` | **Already decided by the template — not a new choice.** `src/modules/database/connect.ts` + `db.Users` registry is live (real MongoDB, not a mock, despite what `PROJECT.md` "Validated" section implies — codebase research confirms `mongoose 8.24.0` is wired with a cached `globalThis` connection and a replica-set-required local Docker Compose). The brandbook only needs to **add models** (`Brand`, `ColorGroup`/`Color`, `Logo`, `Typography`, `Resource`, `SocialAsset`) under `src/modules/database/<entity>/model.ts` following the existing `users/model.ts` + `define-model.ts` + `plugins/` (auto-increment, soft-delete) pattern. No new driver decision needed. |
| `@node-rs/argon2` | `2.0.2` | Password hashing for admin accounts | Native Rust binding (napi-rs), no `node-gyp`/postinstall step, ~476KB install vs `node-argon2`'s ~3.7MB. Argon2id is the OWASP-recommended password hash (winner of the Password Hashing Competition). Replaces the current plaintext `user.password !== password` comparison in `src/modules/session/server/actions.ts:25` — this is the concrete hardening gap. Node-runtime only (never import in `src/proxy.ts` — AGENTS.md already forbids native binaries there). |
| `jose` | `6.2.3` | Sign/verify the admin session token | Runtime-agnostic (Web Crypto API), works identically in Node **and** Edge — the template's `SESSION_SECRET` env var is already stubbed in `src/constants/environments.ts` with a `// Phase 8 (AUTH-10)` comment, confirming this exact library/pattern was anticipated. Replaces today's bare `crypto.randomUUID()` token (`session/server/actions.ts:27`) with a signed, tamper-evident, self-expiring JWT (`SignJWT`/`jwtVerify`, `HS256` using `SESSION_SECRET`). Verification is cheap enough to be safe in `src/proxy.ts` if a fast-path auth check is ever needed there (AGENTS.md explicitly allows `jose` in proxy — only heavy natives like argon2/bcrypt/sharp are banned). |
| `archiver` | `8.0.0` (ESM-only; use `7.0.1` if the project needs to stay dual CJS/ESM) | Streaming ZIP generation for "download kit" bundles | Streams via Node streams — never buffers the whole ZIP in memory, which matters for multi-format brand kits (SVG+PNG+JPG+PDF × logo variants can be tens of MB per brand/section). `archiver@8` requires Node ≥18 (satisfied) and is ESM-only; `bun` and Next 16's Node runtime handle this fine. Kit downloads MUST be built as a **Route Handler** (`src/app/api/brands/[slug]/kit/route.ts`), not a server action — `safe()` serializes actions to a JSON `[error, data]` tuple and cannot return a binary stream. Pipe `archiver`'s Node `Readable` output through `Readable.toWeb()` into a `Response(stream, { headers: { "Content-Type": "application/zip", "Content-Disposition": ... } })`, exactly the pattern already used for streaming in `node_modules/next/dist/docs/01-app/02-guides/streaming.md` ("Streaming in Route Handlers"). This mirrors the existing dev route handler at `src/app/api/dev/uploads/[...key]/route.ts`. |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Native Clipboard API (`navigator.clipboard.writeText`) | n/a (browser built-in) | Copy HEX/RGB/CMYK/Pantone codes on tap | No library needed. `navigator.clipboard.writeText(value)` is supported in all evergreen browsers (Chrome/Edge/Firefox/Safari) since 2020+ and requires a secure context (HTTPS or localhost) — Vercel deploys are always HTTPS. Wrap it in a small local hook (`useCopyToClipboard` inside the brands/domain module's `hooks/`) that: (1) calls the API, (2) falls back to the deprecated `document.execCommand("copy")` only if `navigator.clipboard` is undefined (very old browsers / non-secure `http://` dev tunnels), (3) fires the existing `useToast()` (`src/modules/toast/`) on success/failure. Do NOT add `copy-to-clipboard` or `react-copy-to-clipboard` npm packages — they wrap the exact same API with no meaningful value-add for a modern-browser-only 2026 target, and the template's "minimize dependencies" ethos (`AGENTS.md` adapter/lock-in philosophy) favors a 15-line hook over a dependency. |
| `colord` | `2.9.3` | HEX↔RGB parsing/formatting helpers for the Colores section UI | CMYK and Pantone values are **stored data** from the brand manual (not computed — confirmed in PROJECT.md: "el manual los trae"), so no conversion library is needed for those. `colord` is only useful for: (a) parsing/validating the HEX a color-picker field accepts in the admin CRUD (`z.string().regex(...)` in the Zod validator can do this alone, so `colord` is optional), (b) deriving `rgb()` display strings from a stored HEX at render time instead of hand-rolling the hex→rgb math, and (c) future contrast/luminance checks if the admin UI ever needs "is this text readable on this background" validation. It's the lighter, more widely adopted choice (1.9MB→~1.7KB min+gzip, 17M weekly downloads) vs `culori` (which targets CSS Color Level 4 / OKLCH color-science work the brandbook doesn't need — the template's own `oklch()` theme tokens are hand-authored in `globals.scss`, not runtime-computed). **Treat as optional-nice-to-have, not load-bearing** — a 10-line `hexToRgb()` helper in `src/modules/brands/helpers/` is a legitimate zero-dependency alternative if the owner prefers to avoid one more package for a trivial conversion. |
| `@vercel/blob` | `2.6.1` | Upload adapter driver (if Vercel Blob is chosen — see Storage Provider Decision below) | Only ever imported inside the **consumer's** `src/modules/upload/server/adapters/vercel-blob.ts` (per AGENTS.md adapter pattern) and wired in `instrumentation.ts` — never inside `modules/upload` core. |
| `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner` | `3.1091.0` (both) | Upload adapter driver (if S3 **or** R2 is chosen — R2 is S3-API-compatible) | Same adapter-file isolation rule as above. One driver file covers both S3 and R2 since R2 speaks the S3 API — only the `endpoint`/credentials differ. |

### Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| MongoDB replica set (Docker Compose, already in repo) | Local dev DB | Already provisioned (`mongo:7`, `--replSet rs0`). Brandbook models add to this same instance/DB — no new infra needed for dev. |
| `scripts/seed.ts` (existing pattern) | Seed NLK Capital + admin account data | Extend the existing seed script convention to seed the 8 brands + NLK's known color/typography/logo data from PROJECT.md as fixtures, and the seeded admin account(s) (hashed with `@node-rs/argon2`, never plaintext). |

## Installation

```bash
# Core additions (auth hardening)
bun add @node-rs/argon2 jose

# ZIP kit generation
bun add archiver
bun add -D @types/archiver

# Color helper (optional — see Supporting Libraries note)
bun add colord

# Storage adapter — pick ONE set once the provider decision is made (see below)
bun add @vercel/blob
# — or —
bun add @aws-sdk/client-s3 @aws-sdk/s3-request-presigner
```

No new dependency is needed for: MongoDB/Mongoose (already installed), clipboard (native API), CMYK/Pantone display (stored data), or FormData→Buffer file upload handling (native Web APIs, see Architecture note below).

## Storage Provider Decision (INTENTIONALLY DEFERRED — recommended default: Cloudflare R2)

PROJECT.md explicitly defers this ("Storage: proveedor de binarios sin definir aún"). This research gives a prescriptive **default recommendation** to unblock the roadmap, not a final lock-in — the adapter pattern (`@/modules/upload`) means switching later is a new adapter file, not a rewrite.

| Criterion | Vercel Blob | AWS S3 | Cloudflare R2 |
|---|---|---|---|
| Storage cost | $0.023/GB-mo | $0.023/GB-mo | **$0.015/GB-mo** |
| Egress (download) cost | $0.05/GB | $0.09/GB (first 10TB) | **$0.00/GB** |
| Server-upload size limit (Vercel Functions) | 4.5MB (body limit); needs client-direct-upload flow for larger files | No platform-imposed limit (S3 handles multi-GB) | No platform-imposed limit (S3-compatible API) |
| Signed/presigned URLs | Built-in signed URL support | `@aws-sdk/s3-request-presigner` (mature, standard) | Same S3 presigner (R2 is S3-API-compatible) |
| CDN in front of files | Yes, built-in | No (needs CloudFront) | Yes, via custom domain (free) |
| DX on Vercel | Best (zero external account, same dashboard) | Requires separate AWS account/IAM setup | Requires separate Cloudflare account/API token setup |
| Vendor lock-in risk | Highest — Vercel-proprietary API (`put`/`del`/`list`), and "Vercel Blob is R2 under the hood, with a markup" | Low — industry-standard S3 API, portable to any S3-compatible provider | Low — S3-compatible API, same SDK as S3 |

**Recommendation: Cloudflare R2 as the default**, for this specific product shape:

- The brandbook is a **read-heavy, public, unauthenticated download** product ("que cualquiera... descargue el asset... en segundos" — PROJECT.md Core Value). Every color-format download, every logo variant, every ZIP kit is an egress event with **zero access control** needed on the read path. R2's $0.00/GB egress vs Vercel Blob's $0.05/GB or S3's $0.09/GB is the single biggest lever here — at real press/agency usage volumes (repeated re-downloads of the same brand kit across 8 companies), egress is the dominant cost line, not storage.
- A public bucket + free custom-domain CDN (`assets.nlk.capital` or similar) means **no signed URLs are needed at all for reads** — logos/colors/backgrounds/social pieces are public by design (PROJECT.md: "Acceso público en modo lectura sin login"). Only admin **uploads** (writes) need auth, and those already go through `authorization()` + admin-role gate in the server action before calling `getUploadService().put()`.
- The adapter already types `PutInput.file` as `Buffer` and documents that "los adapters reales (S3 SDK, Vercel Blob, UploadThing) aceptan Buffer directamente" (AGENTS.md) — R2 fits that contract with zero friction via `@aws-sdk/client-s3`.
- Because deploy is Vercel (inherited, PROJECT.md Context), the 4.5MB server-upload body limit applies to admin uploads through server actions regardless of the storage backend chosen. Since assets here (individual logo files, background images, social-piece images) are realistically well under a few MB each, a direct server-action upload (FormData → Buffer → adapter `.put()`) is fine; no client-direct-upload flow is needed at v1 scale (confirmed: no video/huge-file requirement in PROJECT.md scope).

**Confidence: MEDIUM** — cost figures come from WebSearch-aggregated 2026 pricing pages (not a Context7/official-docs primary source per line item), but the qualitative ordering (R2 zero-egress < S3/Blob egress) is corroborated across multiple independent sources and matches Cloudflare's own public pricing page. Validate exact current numbers against `https://developers.cloudflare.com/r2/pricing/` and `https://vercel.com/docs/vercel-blob/usage-and-pricing` before committing spend.

**If the owner prefers zero-external-account simplicity over egress cost** (e.g., traffic stays low, or NLK wants everything inside the Vercel dashboard): **Vercel Blob** is the pragmatic second choice — same adapter isolation, fastest DX, acceptable at low-to-moderate download volume.

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Mongoose (already decided) | Native MongoDB driver (`mongodb` npm package) | Never for this project — the template already committed to Mongoose with a working connection/model registry; switching drivers mid-project would be pure churn with no product benefit. Native driver only makes sense for extreme perf-critical read paths, not relevant here. |
| Cloudflare R2 (default recommendation) | Vercel Blob | If the team wants everything under one Vercel account/bill and download volume stays modest — DX beats cost at small scale. |
| Cloudflare R2 / Vercel Blob | AWS S3 direct | If the org already has AWS infra/IAM conventions elsewhere (not the case here — deploy is Vercel-native) or needs S3-specific features (Glacier tiers, Object Lock for compliance) that a brand-asset DAM doesn't need. |
| `archiver` (streaming) | `jszip` | Only for **client-side** ZIP generation (browser) — not applicable here since kits are built server-side from files already in object storage. `jszip` buffers the whole archive in memory (both build and output), which is wrong for server-side multi-file, multi-format kit bundles. |
| `archiver` (streaming) | `yazl` | `yazl` is a lower-level streaming ZIP writer (used internally by some tools) — viable but more manual (you drive entry-by-entry writes yourself); `archiver` gives the same streaming guarantees with a friendlier high-level API (`.directory()`, `.file()`, `.append()`) and built-in support for fetching entries from remote URLs/streams, which matters here since kit files live in object storage, not local disk. |
| `archiver` (streaming) | `fflate` | `fflate` is excellent for **in-memory** or WASM-accelerated compression (very fast, isomorphic browser+Node) but its Node streaming ZIP API is less battle-tested for the "fetch N remote files → zip → stream response" server pattern than `archiver`, which is the de facto standard for exactly this Node use case. |
| `colord` (optional) | `culori` | If the theme/UI system ever needs real color-science operations (interpolation, delta-E contrast, OKLCH manipulation) beyond simple hex/rgb display — not needed for the brandbook's Colores section, which displays manual-sourced values verbatim. |
| Native Clipboard API | `copy-to-clipboard` / `react-copy-to-clipboard` (npm) | Only if the project needs to support very old browsers or non-secure-context environments where `navigator.clipboard` is unavailable and a `document.execCommand` fallback chain is worth packaging — a 2026 Vercel-hosted, HTTPS-only admin/public portal doesn't need this. |
| `jose` (JWT) | `jsonwebtoken` | Never here — `jsonwebtoken` depends on Node's internal C++ crypto bindings and does NOT run on Edge/Web Crypto, breaking the template's stated ability to verify tokens in `src/proxy.ts` if ever needed. `jose` is already the de facto Next.js standard for exactly this reason. |
| `@node-rs/argon2` | `bcrypt` / `bcryptjs` | Only if institutional policy mandates bcrypt specifically — Argon2id is the more modern OWASP-preferred KDF and `@node-rs/argon2` has no native-build headaches (`node-gyp`) unlike classic `bcrypt`. `bcryptjs` (pure JS) avoids native bindings but is significantly slower and provides no security benefit over `@node-rs/argon2`. |
| `@node-rs/argon2` | `node-argon2` (`argon2` on npm) | Functionally equivalent Argon2id binding, but `@node-rs/argon2` (napi-rs) has a smaller install footprint (476KB vs 3.7MB) and no `node-gyp`/postinstall step — better fit for the template's "keep things light" ethos and for Vercel's serverless build environment. |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| `adm-zip` for kit ZIP generation | Loads the entire archive into memory (both reading input files and building the output ZIP) — fine for small demo files, risky for multi-format brand kits (SVG+PNG+JPG+PDF across many logo variants, potentially tens of MB) on a serverless function with memory limits. | `archiver` (streaming) |
| Plaintext password comparison (current state: `user.password !== password` in `session/server/actions.ts`) | Zero protection if the MongoDB data is ever exfiltrated or the seed script leaks. This is the concrete gap the admin-hardening phase must close. | `@node-rs/argon2` `hash()`/`verify()` |
| `crypto.randomUUID()` as the session token (current state) | Not tamper-evident, not self-expiring, not verifiable without a DB round-trip on every request; can't carry claims (role, admin flag) for a fast proxy-level check. | `jose` `SignJWT`/`jwtVerify` with `HS256` + `SESSION_SECRET` |
| `next-themes`, `Redux`, `Jotai`, any global state lib | Explicitly forbidden by the frozen template (AGENTS.md) — not relevant to the brandbook's *new* stack, but worth restating since a brandbook's "brand switcher" (navbar) might tempt someone to reach for a routing/global-state library. The active brand is just a URL param (`/brands/[slug]`) + the existing per-module Zustand pattern for any client-side UI state (e.g. "which color group tab is open") — no new state library needed. | URL-driven routing (`[slug]` dynamic segment) + existing Zustand-per-module pattern |
| Native `<a download>` for individual asset downloads | Works for same-origin/simple cases but gives no control over `Content-Disposition` filename normalization, MIME override, or auth-gated variants. | A thin Route Handler (or the storage provider's signed/direct URL with explicit `Content-Disposition` set at upload time) — consistent with the ZIP kit Route Handler pattern. |
| Client-side format conversion (SVG→PNG, PNG→PDF, etc.) via a JS lib (`sharp` in browser, `canvas`, etc.) | Explicitly out of scope per PROJECT.md ("Auto-conversión de formatos... evita pipeline de conversión server-side"). Admin uploads each format separately. | Nothing — do not build this; flag if a future phase proposes it. |

## Stack Patterns by Variant

**If the admin panel needs a "preview before publish" workflow for uploaded assets (not in v1 scope, but a likely v2 ask):**
- Keep it out for v1 — PROJECT.md explicitly scopes out "Versionado/historial de assets, aprobaciones/workflow editorial."
- If it lands later, it's a `status` field on the asset document + a filtered query, not a new library.

**If NLK later wants auto-generated format conversions (SVG→PNG/PDF) — explicitly deferred, not v1:**
- Would introduce `sharp` (already an optional peer dep for Next's image optimization, so zero net-new install) for raster conversions, and a headless-browser or `resvg`/`svg2pdf`-family lib for SVG→PDF. Flag this as a phase needing its own research pass if it's ever pulled into scope — it's explicitly out of scope today.

**If download volume is low/uncertain at launch and the owner wants to defer the R2-vs-Blob decision even further:**
- Ship the `upload` adapter's **mock filesystem driver as-is for staging/demo**, and make the real driver registration in `instrumentation.ts` the very last gate before production deploy — the template already documents this exact pattern ("Mock filesystem writes son dev-only... El consumer DEBE registrar driver real en `instrumentation.ts` antes de deployar").

## Architecture Notes (how these slot into the existing conventions)

- **ZIP kit generation is a Route Handler, not a server action.** `safe()` returns `[ExceptionPrimitive | null, Serialized<T>]` — a JSON tuple — so it structurally cannot stream a `.zip` binary. Build `src/app/api/brands/[slug]/kit/route.ts` (or per-section: `.../kit/[section]/route.ts`) that: (1) calls `authorization()`-free (public download, per PROJECT.md), (2) resolves the brand/section's asset keys via `db`, (3) fetches each asset's bytes via `getUploadService().getUrl(key)` → `fetch()`, (4) pipes them into `archiver('zip')`, (5) converts the Node `Readable` to a Web `ReadableStream` (`Readable.toWeb()`), (6) returns `new Response(stream, { headers: { "Content-Type": "application/zip", "Content-Disposition": 'attachment; filename="..."' } })`. This exactly mirrors the streaming pattern documented in Next's own docs (`node_modules/next/dist/docs/01-app/02-guides/streaming.md`, "Streaming in Route Handlers" section) and the existing dev route handler at `src/app/api/dev/uploads/[...key]/route.ts`.
- **Admin asset upload is a server action with `formData` flag.** The forms engine (`src/modules/forms/`) already supports this: `<Form store={form.store} action={createAsset} formData>` serializes to `FormData` instead of a plain object (`toFormData` helper, D-22). Inside the action: `const file = formData.get("file") as File; const buffer = Buffer.from(await file.arrayBuffer());` then `getUploadService().put({ file: buffer, mime: file.type, name: file.name })` — this exact `Buffer.from(await formFile.arrayBuffer())` helper is already anticipated in AGENTS.md's Upload types section ("vive en Phase 7/9"). Client-side `fileSchema({ maxSize, types, extensions })` (already in `@/modules/forms`) gives immediate UX feedback; the adapter still validates size/mime server-side as the source of truth.
- **New Mongoose models follow the existing `users/` shape exactly:** `src/modules/database/brands/model.ts` (+ `types.ts`, `populates/` if needed), registered in `src/modules/database/index.ts`'s `db` object (`db.Brands`, `db.Colors`, etc.), reusing `plugins/auto-increment.ts` and `plugins/soft-delete.ts` where they fit (e.g., soft-delete for brand assets so admin deletes are recoverable, matching the "sin versionado" scope by keeping it simple — soft-delete is a safety net, not a version history feature).
- **Admin auth hardening is additive to `session/`, not a new module.** `@node-rs/argon2` and `jose` slot into `src/modules/session/server/actions.ts` (`signIn`/`signUp`: hash on write, verify on read) and a new `src/modules/session/server/token.ts`-style helper (sign/verify JWT) — `session/` is already infra, already imported everywhere `authorization()` is needed, so the brandbook's admin-only mutations just call the existing `authorization()` + check a `role: "admin"` field on the returned user (add `role` to `DBUser`/`User` types).

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| `archiver@8.0.0` | Node ≥18, Bun (current) | ESM-only from v8; if any tooling in the repo still requires CJS interop, pin `archiver@7.0.1` (dual ESM/CJS) instead — verify with `bun run check:foundations` after install. |
| `jose@6.2.3` | Next.js 16 Node runtime AND Edge runtime, `src/proxy.ts` | Confirmed runtime-agnostic (Web Crypto API) — safe to use in both `session/server/*` (Node) and, if ever needed, a fast-path check in `proxy.ts` (Edge) per AGENTS.md's explicit allowance ("Cookie/JWT signature verification (jose) sí está OK"). |
| `@node-rs/argon2@2.0.2` | Node runtime ONLY | Native binary — must never be imported from `src/proxy.ts` (AGENTS.md explicitly bans native binaries there) or from any file that could be bundled for Edge/client. Lives only in `session/server/actions.ts`. |
| `@aws-sdk/client-s3@3.1091.0` + `@aws-sdk/s3-request-presigner@3.1091.0` | Both AWS S3 and Cloudflare R2 (S3-compatible API) | Keep both packages at the exact same major/minor to avoid presigner/client signature-version drift. |
| `colord@2.9.3` | Any React 19 client or server component | Pure JS, no peer deps, tree-shakeable — safe in both the Server Component (Colores section display) and any future Client Component (admin color-picker) contexts. |

## Sources

- `node_modules/next/dist/docs/01-app/02-guides/streaming.md` (bundled Next 16.2.6 docs) — verified Route Handler streaming API (`ReadableStream`, `Response(stream, ...)`, `Readable.toWeb()` pattern) and platform support (Vercel: native streaming support). HIGH confidence, official/bundled source.
- `node_modules/next/dist/docs/01-app/02-guides/forms.md` (bundled Next 16.2.6 docs) — confirmed native `FormData` handling in Server Functions is unchanged/standard. HIGH confidence.
- `AGENTS.md` / `src/modules/AGENTS.md` (this repo) — confirmed adapter pattern for `email`/`upload`, `PutInput.file: Buffer` contract, proxy.ts native-binary ban, `SESSION_SECRET` stub already anticipating a JWT phase. HIGH confidence (primary source, this codebase).
- `.planning/codebase/STACK.md`, `.planning/codebase/ARCHITECTURE.md` (this repo, dated 2026-07-21) — confirmed Mongoose 8.24.0 is already the real (non-mock) data layer, contradicting the "mock in-memory" note in `PROJECT.md`'s Validated section; confirmed no `argon2`/`jose`/`archiver`/color-lib packages exist yet in `package.json`. HIGH confidence (primary source, this codebase, cross-checked against `package.json` directly).
- `src/modules/session/server/actions.ts` (read directly) — confirmed current plaintext password comparison and `crypto.randomUUID()` token, the concrete gaps this research addresses. HIGH confidence.
- npm registry (`npm view <pkg> version`, checked live) — confirmed current published versions: `archiver@8.0.0`, `jose@6.2.3`, `@node-rs/argon2@2.0.2`, `colord@2.9.3`, `culori@4.0.2`, `@vercel/blob@2.6.1`, `@aws-sdk/client-s3@3.1091.0`, `@aws-sdk/s3-request-presigner@3.1091.0`. HIGH confidence (live registry query).
- WebSearch aggregation on archiver vs adm-zip/jszip streaming behavior for Node large-file handling (multiple 2026-dated sources, e.g. pkgpulse.com, mangohost.net) — MEDIUM confidence (WebSearch-only, cross-checked against archiver's own npm description of stream-based operation).
- WebSearch aggregation on Vercel Blob / AWS S3 / Cloudflare R2 2026 pricing (digitalapplied.com, budgetforge.dev, kunalganglani.com, edge-cases.com, blobstreaming.org) — MEDIUM confidence; qualitative ordering (R2 zero-egress) corroborated across independent sources, but exact $/GB figures should be re-verified against `https://developers.cloudflare.com/r2/pricing/` and `https://vercel.com/docs/vercel-blob/usage-and-pricing` before budgeting.
- WebSearch on `@node-rs/argon2` (shattered.io, npmx.dev, GitHub napi-rs/node-rs README) — MEDIUM-HIGH confidence; version and install-size claims cross-checked against live `npm view`.
- WebSearch on `jose` + Next.js Edge Runtime compatibility (authgear.com, devradar.dev, nextjs.org official auth guide) — MEDIUM-HIGH confidence; Web Crypto API runtime-agnosticism is a well-established, stable fact about the library, low risk of being stale.
- WebSearch on `colord` vs `culori` adoption/scope (npmtrends.com, culorijs.org, npmjs.com) — MEDIUM confidence, download-count comparison is WebSearch-only but directionally reliable.
- WebSearch on Cloudflare R2 public-bucket + presigned-URL patterns for Next.js (sarmalinux.com, buildwithmatija.com, dev.to) — MEDIUM confidence; used to confirm the "public bucket + custom domain, no presigning needed for public reads" architecture fits a DAM's read pattern.

---
*Stack research for: Multi-brand brandbook / DAM (product-specific additions)*
*Researched: 2026-07-21*
