# Feature Landscape

**Domain:** Opinionated Next.js 16 starter scaffold (template base for future projects)
**Researched:** 2026-05-10
**Overall confidence:** HIGH for ecosystem norms (cross-referenced shadcn/ui, create-t3-app, ixartz Boilerplate, Next.js docs, Cal.com, Dub.co); MEDIUM for fitness against this template's "audit-by-inspection" principle (judged against `AGENTS.md` invariants).

---

## How to read this document

This template is **NOT a SaaS product** — it is a **scaffold** that future projects extend. The core promise is **auditability by inspection**: any code (human or AI) must look identical to what the owner would write. That filter governs every classification:

- **Table stakes** = if missing, the template feels incomplete on day one of a new project.
- **Differentiators** = useful, but a project can ship v1 without them.
- **Anti-features** = things popular starters do that **break** the audit-by-inspection promise (vendor lock-in, foreign idioms, hidden magic) and are therefore explicitly excluded.

Complexity legend: **S** ≈ ≤ half a day, **M** ≈ 1–3 days, **L** ≈ ≥ 1 week of focused work.
Dependencies use feature names from this file.

---

## Table Stakes

Features users (= developers consuming this template) expect on day one. Missing = template feels incomplete or forces a downstream rewrite.

### Infrastructure & data

| Feature | Why expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Real DB module replacing the in-memory mock (MongoDB + Mongoose) | The current `db` is a mock; every new project would have to write the same adapter. Already validated in `PROJECT.md`. | M | Must preserve `DBCollection` enum and the existing serializer contract (omit `_id`/`__v`/`password`). Singleton connection cached across hot-reloads. |
| Centralised env-var module honouring `src/constants/enviroments.ts` | Inviolable rule in `AGENTS.md`. New env vars must land as exported constants, not `process.env.X` reads. | S | Add `MONGODB_URI`, `MONGODB_DB`, `SESSION_SECRET`, `EMAIL_FROM`, `APP_URL`, `NODE_ENV` (already present), `APP_NAME` (already present). |
| Migration / index bootstrapping hook for Mongoose models | Indexes silently drift in dev. Starter must declare them next to schemas. | S | Add an `ensureIndexes()` step called once on cold start; document in `database/AGENTS.md`. Depends on: MongoDB module. |
| Fix `Exception.from` / `Exception.isException` runtime bug (declare-enum issue from `CONCERNS.md`) | Already noted as a real bug. Anything that throws `Exception` today is fragile. | S | Replace `declare enum` with a real enum or const map; verified the helpers run in compiled output. |

### Authentication & sessions

| Feature | Why expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Custom cookie-session auth (sign-in, sign-up, sign-out) | Confirmed in v1. Replaces the mock `authorization()` that returns `null`. | L | HttpOnly + Secure + SameSite=Lax cookie carrying an opaque session id; session record persisted in DB with `userId`, `expiresAt`, `userAgent`, `ip`. Argon2id hashing per OWASP 2025 (memory 19 MiB, iterations 2, parallelism 1). Depends on: DB module. |
| Forgot-password + reset-password flow | Standard expectation for any auth starter (see ixartz Boilerplate, supastarter, T3+Auth.js). | M | Token table with single-use, short-TTL tokens (e.g. 30 min). Rate-limit by email + IP. Depends on: EmailService adapter. |
| Verify-email flow on sign-up | Without it, accounts created from sign-up are unusable for "verified email" features. Non-negotiable for any prod app. | M | Same token mechanism as reset-password; gate sensitive actions behind a `verified` claim on the session. |
| `authorization()` server query — already exists as the contract | Already in `src/modules/session/server/queries`. Must keep returning `[error, auth \| null]` so every server action's auth gate continues to work unmodified. | S | Wire it to the real session table; preserve tuple shape. |
| Auth gate component for layouts (already prescribed by the modules AGENTS) | Dashboard layout needs an SSR guard that redirects unauthenticated users. | S | Lives in `src/modules/session/components/`, not in `src/app/`. |
| Session storage constants (`SESSION_STORAGE`, `SESSION_EXPIRES_IN`) | Already present in `src/constants/index.ts`. Keep both, but document the expected unit (seconds vs ms) explicitly. | S | Audit value semantics; expose `SESSION_REFRESH_THRESHOLD` if sliding sessions are added. |

### Validation, errors, logging (carry the existing pattern forward)

| Feature | Why expected | Complexity | Notes |
|---------|--------------|------------|-------|
| `Exception` codes extended for new domains (auth, email, validation) | `ExceptionCode` is the single source of truth; new flows can't compile without it. | S | Add `EMAIL_NOT_VERIFIED`, `INVALID_CREDENTIALS`, `TOKEN_EXPIRED`, `TOKEN_INVALID`, `RATE_LIMITED`, `EMAIL_TAKEN`, etc., to `src/types/global.d.ts`. |
| Logger transport hook (pluggable error tracker) | Confirmed in v1. Keeps the template free of Sentry/Axiom SDKs. | S | `Logger` accepts a `transport` setter at boot; default is console. Same pattern for `Exception` so error-tracker adapters can subscribe to thrown exceptions without coupling. |
| `validate()` already returns `[Exception \| null, data]` | Already implemented. Keep using it everywhere; no change needed beyond doc reminders. | — | Just ensure new server actions follow the pattern. |

### i18n (next-intl)

| Feature | Why expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Locale routing (`/[locale]/...`) with `[locale]` segment in App Router | Standard next-intl App Router pattern; resolves the Zod-keys-as-i18n-keys convention. | M | At least `en` + `es` shipped as references. |
| Server + client message resolution (`getTranslations`, `useTranslations`) | Required so Zod error keys can be resolved both in server actions' responses and in client-rendered forms. | S | Library-provided; just wire it. |
| Locale switcher UI component | Without it, the i18n setup feels theoretical. Every dashboard starter ships one. | S | Lives in `src/components/` (it's a primitive, not domain). Reads locales from a typed constant array. |
| Locale auto-detection from `Accept-Language` with manual override cookie | Expected behaviour. next-intl middleware handles this. | S | Middleware lives in `src/middleware.ts`; document that this is the **only** middleware allowed by default. |
| Message catalogues shape (`messages/en.json`, etc.) with typed keys | Without typing, missing keys silently fail in prod. | S | Generate or hand-maintain `Messages` declaration to keep `useTranslations` typed. |
| Number / date / plural / list formatting via `Intl.*` exposed through next-intl helpers | The library wraps `Intl.PluralRules`, `Intl.DateTimeFormat`, etc. — using them keeps templates from rolling their own. | S | Document the helpers in the modules AGENTS; ban hand-rolled date formatting. |

### UI primitives (`src/components/`)

Confirmed in v1 by `PROJECT.md`: Button, Link, Input, Textarea, Select, Checkbox, Radio, Modal, Dialog, Sheet, Popover, Toast, Card, Table. The list below adds the components every comparable starter ships and that the planned pages will need.

| Feature | Why expected | Complexity | Notes |
|---------|--------------|------------|-------|
| `Spinner` / `Loader` | Needed by every async button, form, and loading state. Recently added to shadcn/ui (Oct 2025) for the same reason. | S | Variants `sm`/`md`/`lg`, semantic colour. |
| `Skeleton` | Standard placeholder while server data resolves. Used by `loading.tsx`. | S | Pure CSS animation; no JS. |
| `Avatar` | Required by dashboard layout (current user chip) and settings page. | S | Image + initials fallback + status dot. |
| `Badge` / `Tag` | Used for status pills (verified, role, locale, etc.). Universal in starters. | S | Variants follow the same semantic palette as `Button`. |
| `Tooltip` | Expected next to icon-only buttons; required for a11y. | S | Headless behaviour written by hand; uses `Popover` infrastructure. |
| `Menu` / `Dropdown` | Required by the dashboard topbar (account menu, locale switcher). | S | Sits on top of `Popover`; keyboard navigation mandatory. |
| `Tabs` | Settings page uses them; almost every dashboard has at least one. | S | Headless, ARIA-compliant (`role="tablist"`). |
| `Breadcrumb` | Standard in dashboards; trivial component, expected. | S | Pure markup; data-driven from a small array. |
| `Pagination` | The reference `Table` requires it; otherwise the CRUD example is misleading. | S | Page-number + prev/next; URL-state friendly. |
| `Alert` / `Banner` | For inline status messages (info, success, warning, error). Distinct from `Toast` (which is transient). | S | Same semantic palette. |
| `EmptyState` | Recently added to shadcn/ui; every CRUD page needs one when the list is empty. | S | Slot-based (icon, title, description, action). |
| `Kbd` | Visual key indicator; small but ubiquitous in dashboards. | S | Pure styling. |
| `Form` primitives bound to the Zustand+Zod form system | Confirmed in v1. Includes `FormField`, `FormLabel`, `FormError`, `FormHint`, `FormDescription`. | M | Each field component pulls error state from the store, resolves the i18n key, applies `aria-invalid`. Depends on: form system. |

### Forms (Zustand + Zod, custom)

| Feature | Why expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Per-module form store factory (`createFormStore`) | Coherent with `createStore + Context` rule. No global store. | M | Holds `values`, `errors`, `touched`, `pending`, `submitCount`. Setters typed by the Zod schema. |
| Field-level validation states (`idle`, `dirty`, `touched`, `invalid`, `submitting`) | Without these, error display is binary and looks unfinished. | S | Derived selectors so components subscribe only to what they need (Zustand's `useStore(store, selector)` pattern). |
| Error display = i18n key resolution | Zod messages are already keys (`"auth.email.required"`). `FormError` resolves them via `useTranslations`. | S | Single source: never `String(error)` directly. |
| Server-action submit integration with `useActionState` | React 19 / Next 16 idiom. The `safe()` tuple maps cleanly to `[error, data]` that the form store consumes. | M | The form's `submit()` runs the action, awaits the tuple, sets per-field errors when the `Exception` has `details.fields`, sets a form-level error otherwise. |
| Submit pending state (`isPending`) exposed to the UI | `Button` reads it to show `Spinner` and disable itself. Without it forms feel half-baked. | S | Comes from the store; `useFormStatus` is React-native but the custom store gives finer control. |
| Async validation hook (e.g. "email already taken" while typing) | Standard expectation; otherwise sign-up forms reveal collisions only after submit. | M | Debounced field-level async validator that calls a server action behind the scenes. Optional per field. |
| `useOptimistic` integration for list mutations | React 19 native; settings CRUD is a natural showcase. | S | Document the pattern, not a hard dependency for the form store. |

### Theming

| Feature | Why expected | Complexity | Notes |
|---------|--------------|------------|-------|
| CSS variables consumed by Tailwind 4 `@theme inline` | Already the strategy in `src/app/globals.css`. Just expand the token set. | S | Two palettes: brand (`--color-primary-*`) and neutral (`--color-gray-*`); semantic intent layer (`--color-bg`, `--color-fg`, `--color-success`, etc.). |
| Dark mode via `prefers-color-scheme` + manual `.dark` override | Confirmed in v1. Without it, the template feels stuck in 2018. | S | `data-theme` on `<html>`, persisted in a cookie (so SSR renders the right theme). |
| `ThemeProvider` mounted in root layout | Reads the cookie, mounts the right `data-theme`, exposes a `useTheme()` hook for the toggle. | S | Cookie name follows `${APP_NAME}:theme`. |

### Reference pages & layouts (`src/app/`)

| Feature | Why expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Public layout (landing) with header + footer | Every starter ships one; sets the example for navigation composition. | S | Imports `Session` provider; the auth state determines the header CTA (`Sign in` vs `Open dashboard`). |
| Authenticated layout (dashboard) with sidebar + topbar + auth gate | Confirmed in v1. The auth gate is the canonical example for the rest of the codebase. | M | Server-side gate (redirect on missing session); client-side gate only as a fallback. |
| Auth pages: `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password`, `/verify-email` | Confirmed in v1. End-to-end demo of `safe()` + `validate()` + form system + i18n + toast. | M | Each page composes the form module's `<SignInForm />` etc., never inlines validation. |
| `error.tsx`, `loading.tsx`, `not-found.tsx` templates per layout | Confirmed in v1. Without them the template doesn't show how to handle errors. | S | Both layouts ship their own copies; document the difference between layout-level and route-level. |
| `/settings` (profile + change password + locale) as the CRUD reference | Confirmed in v1. One of the highest-leverage features: shows the full pattern. | M | Three sub-tabs; each is a separate form module; the locale switch persists in the cookie used by next-intl. |

### Adapters (no vendor lock-in)

| Feature | Why expected | Complexity | Notes |
|---------|--------------|------------|-------|
| `EmailService` adapter interface + dev mock | Confirmed in v1. The mock logs to console (uses the existing `Logger`); the interface is what every project implements. | S | Methods: `sendVerification`, `sendPasswordReset`, plus a generic `send({ to, subject, template, data })`. |
| `UploadService` adapter interface + dev mock | Confirmed in v1. Mock returns a local URL. | S | Methods: `upload(file): Promise<{ url, key }>`, `delete(key)`. |
| Error-tracker hook into `Logger` and `Exception` | Confirmed in v1. The hook is **not** a Sentry SDK; it is a typed callback the consumer registers at boot. | S | `Logger.setTransport({ error, warn })`; `Exception` emits a `captured` event the transport can subscribe to. |

### Testing

| Feature | Why expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Vitest config with example tests on `safe()`, `validate()`, a validator and a server action | Confirmed in v1. Without examples, future projects copy stale patterns. | M | One test per primitive in `src/services/`; one test per module in `src/modules/` showing both success and `Exception` paths. |
| Playwright config + sign-in E2E test | Confirmed in v1. Smallest meaningful E2E that exercises the full stack. | M | Single browser, reuses dev DB; documents the global setup pattern. |
| `test-utils` for mounting components with the right providers (Session, i18n, Theme) | Without it, every component test re-implements the provider stack. | S | Lives in `src/test/`; not a module. |

### DevX

| Feature | Why expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Husky + lint-staged pre-commit hook | Confirmed in v1. Runs `eslint --fix` + `prettier --write` on staged files. | S | Single `.husky/pre-commit` script; lint-staged config in `package.json`. |
| commitlint + conventional commits | Confirmed in v1. Enforces the commit-style invariant. | S | `commit-msg` Husky hook; conventional-commits config; `feat/fix/chore/docs/refactor/test/perf/style`. |
| `.vscode/settings.json` + `extensions.json` | Confirmed in v1. Already partially present (`.vscode/settings.json` exists per `STACK.md`). | S | Format on save, ESLint fix on save, Tailwind extension hint. |
| `.env.example` covering every required env var | Without it, devs can't boot. | S | Update as new vars are introduced; CI step (future) should diff `.env.example` against `enviroments.ts`. |
| `bun` scripts: `dev`, `build`, `start`, `lint`, `test`, `test:e2e`, `format` | Most are present; the test ones land with the testing setup. | S | Stay framework-agnostic (no `next` in the test scripts). |

### SEO & metadata (Next 16 native)

| Feature | Why expected | Complexity | Notes |
|---------|--------------|------------|-------|
| `metadata` + `generateMetadata` patterns demonstrated in layouts and one dynamic page | Pure Next.js; no library required. Shipping it sets the example. | S | Root layout sets `metadataBase`, `title.template`, default OG. |
| `app/sitemap.ts` and `app/robots.ts` | File-conventions in Next 16; trivial to add and expected by every audit. | S | Sitemap iterates a `routes()` array (static for v1; document how to add dynamic entries). |
| `app/opengraph-image.tsx` using `ImageResponse` (next/og) | Generated at build time; sets the visual default and demonstrates the API. | S | One generic OG image for the landing page. |
| Canonical URL strategy | Trivial via `metadata.alternates.canonical`; expected for SEO-correct apps. | S | Document the pattern in the layouts. |

### Accessibility baseline

| Feature | Why expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Focus-visible styles, semantic HTML, ARIA on interactive primitives | Without it, every consuming app re-discovers the same a11y bugs. | S | Each UI primitive ships ARIA out of the box (`Modal` traps focus, `Tabs` uses `role="tablist"`, etc.). |
| Skip-to-content link in the public + dashboard layouts | Cheap, recognized as the "starter cares about a11y" signal. | S | Hidden until focused. |
| `eslint-plugin-jsx-a11y` (already in `eslint-config-next`) | Already on; just make sure no rules are disabled. | S | Document the deliberate set of allowed disables. |
| Reduced-motion respect in animations | Tailwind 4 + CSS; one line per animation. | S | Standard `@media (prefers-reduced-motion: reduce)` overrides. |

---

## Differentiators

Present in some serious starters but not all. Worth including if cost is low and they reinforce the audit-by-inspection promise. **None of these are mandatory for v1**, but the ones marked "recommended for v1" punch above their weight.

| Feature | Value proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Request-correlation ID middleware** (recommended for v1) | One ID per request, threaded into the `Logger` so every log line in a request shares it. Cuts debugging time from hours to minutes in any non-trivial deployment. | S | Generated in `src/middleware.ts` (or added if next-intl owns the middleware) via `crypto.randomUUID()`, written to `x-request-id` header, attached to a per-request `AsyncLocalStorage` so `Logger` can read it without prop-drilling. Depends on: Logger. |
| **Structured log format (JSON in prod, pretty in dev)** (recommended for v1) | The `Logger` already exists; emitting JSON in prod makes the template observability-ready without committing to a vendor. | S | One branch in `Logger` keyed on `NODE_ENV`. |
| **Rate-limiting primitive** (recommended for v1) | Auth flows (`/sign-in`, `/forgot-password`, `/reset-password`) are useless without it. Token-bucket implemented in-memory by default; same adapter shape as Email/Upload so projects swap to Upstash/Redis later. | S | `RateLimitService` adapter, mock in-memory; consumed by the relevant server actions. |
| **CSRF protection on server actions** | Server actions are already protected against cross-origin POSTs by Next 16's same-origin check, but documenting and reinforcing this (origin allow-list, double-submit cookie option) avoids surprises. | S | Documentation + a small helper in `services/`; verify against Next 16 docs. |
| **Security headers config** (recommended for v1) | Strict CSP, `Strict-Transport-Security`, `Referrer-Policy`, `Permissions-Policy`. Every audit asks for them. | S | Static `headers()` in `next.config.ts`; document how to relax CSP per route. |
| **Cookie-consent primitive (no vendor)** | GDPR-conscious starter without coupling to OneTrust/CookieYes. A tiny banner + a `useConsent()` hook is enough to demonstrate the pattern. | S | Stores consent in a same-site cookie; categories: `necessary`, `analytics`, `marketing`. Downstream code reads consent before instantiating trackers. |
| **Theme toggle component** (recommended for v1) | Pairs with the theming infrastructure; without it, dark-mode existence is invisible. | S | Three-state toggle: `system` / `light` / `dark`. |
| **Toast queue + i18n integration** (recommended for v1) | Already in v1 scope. Worth highlighting that toasts should accept either a literal i18n key or a resolved string — never `Error.message` directly. | S | Documented contract. |
| **Bundle analyzer wired behind `ANALYZE=true`** | Cheap, expected by performance-conscious teams. | S | Add `@next/bundle-analyzer`, conditional in `next.config.ts`. |
| **`next/font` example with one self-hosted font** | Without an example, projects re-introduce Google Fonts via `<link>` and lose CLS/Privacy. | S | One geometric sans (e.g. Inter or Geist), `display: swap`, subset to latin + the chosen locales. |
| **`optimizePackageImports` for heavy icon/UI libs** | Two lines in `next.config.ts`; recommended in Next 16 production checklist. | S | Add common candidates the moment they appear (e.g. `lucide-react` if adopted). |
| **JSON-LD helper in `services/`** | One small `jsonLd(obj)` helper avoids hand-rolled `<script type="application/ld+json">` everywhere. | S | Pure function returning a `<Script>` element. |
| **Command palette (cmd+k)** | Differentiating in dashboards; popular in Cal.com, dub.co, Linear. **Optional**: only worth it if shipped with a real command registry. | M | If included, write it from scratch (no `cmdk`/`kbar`) to honour the no-foreign-idiom rule. Otherwise defer. |
| **Keyboard-shortcut primitive (`useShortcut`)** | Pairs with command palette but also stands alone for power-user features in the dashboard. | S | One small hook that registers a key combo, respects `input`/`textarea` focus. |
| **Feature-flag stub** | Adapter shape (`FeatureFlagService.isEnabled(key, ctx): Promise<boolean>`) with an env-driven mock. Lets downstream projects bolt on PostHog/Statsig without restructuring. | S | Same adapter pattern as Email/Upload. |
| **Analytics scaffolding stub** | Adapter (`AnalyticsService.track(event, props)`) gated by consent. Mock logs in dev. | S | Avoids the classic "we hard-coded Google Analytics" rewrite. |
| **Healthcheck / readiness route** (`/api/health`) | Operations expectation for any container-deployed app. | S | Route handler returns `{ status, version, uptime }`. |
| **Webhook receiver primitive** | Server action `safe()` wrapper variant that does signature verification before validation. Useful demo even if no concrete provider is wired. | M | Generic HMAC-SHA256 verifier; project plugs in the secret. |
| **CRUD reference module beyond settings** (e.g. `tasks` or `notes`) | The `AGENTS.md` references a hypothetical `tasks/actions.ts`. Materialising it as a tiny optional module gives a second worked example. | M | Useful but redundant if `/settings` already covers the full pattern. Defer unless capacity allows. |
| **Storybook (or equivalent) for primitives** | ixartz Boilerplate ships Storybook; helps audit UI primitives in isolation. **Tradeoff**: adds dependencies and config noise. | M | Optional. The Vitest browser-mode is a lighter alternative if visual testing matters. |
| **Pre-push hook running `tsc --noEmit` + tests** | Complements pre-commit; catches type errors before CI. | S | Fast enough on Bun; document the time budget. |
| **PR template + CODEOWNERS** | Cheap social signal of a serious template. | S | Optional. |

---

## Anti-Features

Features popular starters do that this template **deliberately excludes** because they break the audit-by-inspection promise or violate the constraints in `AGENTS.md` / `PROJECT.md`.

| Anti-feature | Why avoid | What to do instead |
|--------------|-----------|--------------------|
| **shadcn/ui (or any external component library)** | Foreign naming, CVA patterns, file structure that doesn't match our kebab-case + module conventions. Code copy-pasted from shadcn looks visibly different from owner-written code — exactly the inspection failure mode. Already declared out of scope in `PROJECT.md`. | Hand-write primitives in `src/components/` following the same patterns as the rest of the codebase. Use shadcn's source for *inspiration* on accessibility logic only. |
| **Radix UI as a hard dependency** | Imports its own component naming (`Root`, `Trigger`, `Content`, `Portal`) and ARIA approach. Adopting it would force every overlay to read like a Radix codebase, not a wolfden one. | Implement headless behaviours directly (focus trap, portal, `aria-*`) inside our own primitives. Borrow ideas, not packages. |
| **NextAuth / Auth.js / Better-Auth / Lucia / Clerk** | All hide the session shape and the auth gate behind their own abstractions, so `authorization()` would become a thin proxy at best and disappear at worst. Plus vendor lock-in. Already excluded in `PROJECT.md`. | Custom cookie session with argon2id and a `sessions` collection in MongoDB. Keep `authorization()` as the single public contract. |
| **react-hook-form** | Imposes refs/controllers and a state model orthogonal to our Zustand-per-module rule. Would create two coexisting form idioms (RHF in `auth`, custom in everything else). Already excluded in `PROJECT.md`. | Custom Zustand+Zod form system. See Table Stakes → Forms. |
| **tRPC / GraphQL** | Server actions wrapped in `safe()` already solve type-safe RPC; adding tRPC means two ways to call the server and a second mental model to audit. Already excluded in `PROJECT.md`. | Use `safe()` server actions and document the convention. |
| **Prisma / Drizzle** | We picked MongoDB+Mongoose. Adding a second ORM (or replacing Mongoose) doubles the data-access surface. | Keep Mongoose as the only DB layer. If a project needs SQL, it forks the template; the convention is mongo-shaped. |
| **Drag-and-drop UI library (dnd-kit, react-dnd) in the base** | Heavy, opinionated, and not used by 90 % of consuming projects. Including it bloats the bundle and seeds projects with the wrong default. | Leave to consuming projects; document the recommended addition path. |
| **Global state library (Redux/Jotai/Recoil) or a "global Zustand store"** | Violates the inviolable "no global store, one store per module" rule from `AGENTS.md`. | Always `createStore + Context` inside the owning module. |
| **Tanstack Query / SWR** | The `safe()` tuple + server actions + React 19 `use()` already cover fetching, optimistic updates (`useOptimistic`), and revalidation (`revalidatePath`). A second data-fetching paradigm doubles the audit surface. | Stick to server actions + `revalidatePath/Tag`. Add a fetcher only if a project's needs prove it. |
| **GitHub Actions / CI workflows pre-baked** | The template doesn't impose a pipeline (Out of Scope in `PROJECT.md`). Pre-baking one would seed a default that doesn't fit half the consuming projects. | Leave to the consuming project. |
| **Stripe / Lemon Squeezy / payments scaffolding** | Vendor lock-in and not a template concern; turns the scaffold into a SaaS starter. | Adapter pattern only **if** payments ever land in v2. Default v1 has none. |
| **Multi-tenant / RBAC out of the box** | Heavy architectural commitment that biases every downstream decision (tables, sessions, queries). Most consuming projects won't need it; those that do will design it specifically. | Ship single-tenant; document the `userId` field on every record as the natural extension point. |
| **Email-as-magic-link as the primary auth path** | Magic-link UX requires Email-service-from-day-one (which we deliberately stub) and removes the password-hashing demo, which is the whole point of the auth module. | Default to email + password (with argon2id). Magic-link is welcome as a **secondary** future flow but not the primary one in v1. |
| **OAuth providers (Google/GitHub) pre-wired** | Each provider adds its own SDK or HTTP dance, plus a UI variant per button. Pre-wiring picks favourites and adds bloat. | Document the integration path (a `providers/` sub-folder shape inside the session module) but ship none in v1. |
| **Email service hard-coded (Resend/Nodemailer/Mailgun/SES)** | Already excluded in `PROJECT.md`. The whole point of the EmailService adapter is to keep the choice out of the template. | Mock that logs to console in dev; consuming projects implement the interface. |
| **Upload service hard-coded (UploadThing/S3/Vercel Blob)** | Same reason. Out of scope by decision. | Adapter pattern; mock returns a local URL. |
| **Error-tracker hard-coded (Sentry/Axiom/Highlight)** | Same reason. Out of scope by decision. | `Logger.setTransport()` hook; mock = console. |
| **Sentry's `@sentry/nextjs` instrumentation file** | Couples the build to Sentry's source-map upload and tracing wrapper. | Provide a `src/instrumentation.ts` example that uses OpenTelemetry's standard `register()` and routes to whatever transport the consumer wires. |
| **Background-jobs library (Inngest, Trigger.dev, QStash) in the base** | Out of scope per `PROJECT.md`. Adding it pre-commits every project to that runtime. | Defer to v2 or first concrete need. |
| **Internationalised content stored as inline `t("...")` everywhere with literal English fallback** | Tempting shortcut, but Zod keys are already namespaced; mixing literal English creates a parallel translation system. | Every user-visible string lives in `messages/<locale>.json` keyed by the same convention as Zod messages. |
| **`process.env.X` access anywhere outside `src/constants/enviroments.ts`** | Hard rule. Even one violation invalidates the audit promise. | All env vars are exported constants. Lint rule (eslint custom rule or `no-process-env`) recommended. |
| **Path-based imports (`../../`) instead of `@/...`** | Already a hard rule; aliasing is non-negotiable. | Always use `@/...`. ESLint rule (`no-restricted-imports`) can enforce. |
| **PascalCase or snake_case file names** | Kebab-case is mandatory per `PROJECT.md`. | All files/folders kebab-case. Single-word files (`actions.ts`, `validator.ts`) keep their canonical name. |
| **`.env.local` checked in with example secrets** | `.env*` is gitignored; only `.env.example` is committed. | Maintain `.env.example` with safe placeholders. |
| **Auto-generated CHANGELOG or release-please / changesets** | Adds tooling and noise without a published-package use case (this is a project scaffold, not a library). | Defer until / unless the template is published as a package. |
| **README that lists 20 features and reads like a marketing page** | The README is for humans who just cloned the template. It should be terse and link to `AGENTS.md`. | Keep `README.md` minimal; canonical docs live in `AGENTS.md` and `src/modules/AGENTS.md`. |

---

## Feature dependencies

```
DB module (Mongoose)
  ├── Sessions table / collection
  │     └── Custom cookie auth (sign-in/up/out)
  │           ├── Forgot-password flow
  │           ├── Reset-password flow
  │           └── Verify-email flow      ─── depends on EmailService adapter
  │
  └── Users collection
        └── /settings reference CRUD
              └── Form system (Zustand + Zod)
                    └── Form UI primitives (FormField, FormError, ...)
                          └── Field components (Input, Select, Checkbox, Radio, Textarea)
                                └── Theme (CSS vars + Tailwind 4 + dark mode)

next-intl middleware
  └── Locale routing
        ├── Auth pages
        ├── Landing layout
        └── Dashboard layout (which also depends on the auth gate)

Logger transport hook
  └── Error-tracker adapter (no SDK shipped)
        └── Request-correlation ID middleware (differentiator) ─── feeds Logger

Rate-limiting primitive (differentiator)
  └── Auth flows (sign-in, forgot-password, reset-password, verify-email)

UI primitive Popover
  ├── Menu / Dropdown
  ├── Tooltip
  └── Locale switcher

Pagination + EmptyState
  └── Table (CRUD reference)
```

---

## MVP recommendation (ordering for v1)

The roadmap should ideally sequence phases so each lands a vertically-sliced, demonstrable capability. Suggested grouping (deferred to roadmap, but research supports this order):

1. **Fix `Exception` runtime bug + extend `ExceptionCode`** — unblocks everything that throws. (S)
2. **Real DB module** — unblocks auth, settings, every server action. (M)
3. **Theming + minimal UI primitives** (`Button`, `Link`, `Input`, `Textarea`, `Spinner`, `Alert`, `Card`, `Form` primitives, `Toast`) — unblocks every page. (M)
4. **Form system (Zustand + Zod)** — unblocks every interactive page. (M)
5. **next-intl integration** — unblocks all user-visible strings. (M)
6. **Custom auth module** (cookie session, argon2id, sign-in/up/out, forgot/reset/verify-email) + EmailService adapter mock — unblocks every protected route. (L)
7. **Reference pages** (landing layout, dashboard layout with auth gate, auth pages, error/loading/not-found, `/settings`) — first end-to-end demo of the template. (M)
8. **UI primitive expansion** (`Modal`, `Dialog`, `Sheet`, `Popover`, `Menu`, `Tooltip`, `Tabs`, `Breadcrumb`, `Pagination`, `Badge`, `Avatar`, `Skeleton`, `EmptyState`, `Kbd`, `Table`) — closes the visual gaps as soon as auth + theming exist. (M)
9. **Adapters** (`UploadService`, error-tracker transport, rate-limiter, feature-flag, analytics) — make the template adapter-ready without shipping vendors. (M)
10. **Observability differentiators** (request-correlation ID middleware, structured logs, healthcheck route, security headers, bundle analyzer, `next/font` example). (S–M)
11. **SEO & accessibility polish** (sitemap, robots, OG image, JSON-LD helper, skip-link, reduced-motion). (S)
12. **Testing setup** (Vitest + Playwright with the example tests). (M)
13. **DevX** (Husky, lint-staged, commitlint, `.vscode/`). (S)

Defer to v2 unless a project demands them: command palette + shortcut primitive, webhook receiver, additional CRUD module beyond `/settings`, Storybook, payments, RBAC, background jobs, OAuth providers, magic-link as primary auth.

---

## Sources

- [create-next-app default features (Next.js 16 docs)](https://nextjs.org/docs/app/api-reference/cli/create-next-app)
- [Next.js App Router metadata + OG images](https://nextjs.org/docs/app/getting-started/metadata-and-og-images)
- [Next.js generateMetadata reference](https://nextjs.org/docs/app/api-reference/functions/generate-metadata)
- [Next.js robots.txt file convention](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/robots)
- [Next.js Forms guide (useActionState, useFormStatus, useOptimistic)](https://nextjs.org/docs/app/guides/forms)
- [Next.js Authentication guide](https://nextjs.org/docs/app/guides/authentication)
- [Next.js Production Checklist](https://nextjs.org/docs/app/guides/production-checklist)
- [Next.js Package Bundling guide (optimizePackageImports, @next/bundle-analyzer)](https://nextjs.org/docs/app/guides/package-bundling)
- [next-intl official docs](https://next-intl.dev/)
- [next-intl translations (plurals, ICU, lists)](https://next-intl.dev/docs/usage/translations)
- [next-intl request configuration (locale detection)](https://next-intl.dev/docs/usage/configuration)
- [create-t3-app introduction](https://create.t3.gg/en/introduction)
- [T3 Stack 2026 review](https://starterpick.com/blog/t3-stack-2026)
- [ixartz Next-js-Boilerplate (Next.js 16 + Tailwind 4)](https://github.com/ixartz/Next-js-Boilerplate)
- [supastarter SaaS boilerplate](https://supastarter.dev/)
- [Vercel Next.js Boilerplate template](https://vercel.com/templates/next.js/nextjs-boilerplate)
- [shadcn/ui components catalogue](https://ui.shadcn.com/docs/components)
- [shadcn/ui October 2025 changelog (Spinner, Kbd, ButtonGroup, InputGroup, Field, Item, Empty)](https://ui.shadcn.com/docs/changelog/2025-10-new-components)
- [Cal.com large-scale Next.js migration context](https://codemod.com/blog/cal-next-migration)
- [Refine.dev development overview](https://refine.dev/docs/guides-concepts/development/)
- [Password Hashing Guide 2025 (Argon2id OWASP params)](https://guptadeepak.com/the-complete-guide-to-password-hashing-argon2-vs-bcrypt-vs-scrypt-vs-pbkdf2-2026/)
- [PostHog Next.js integration (analytics + feature flags adapter shape)](https://posthog.com/docs/libraries/next-js)
- [PostHog with Flags SDK + Next.js template](https://vercel.com/templates/next.js/posthog-with-flags-sdk-and-next-js)
- [Structured Logging in Next.js with OpenTelemetry (correlation IDs)](https://signoz.io/blog/opentelemetry-nextjs-logging/)
- [Sentry — Logging in Next.js (structured logs)](https://blog.sentry.io/logging-in-next-js-is-hard-but-it-doesnt-have-to-be/)
- [X-Correlation-ID in Next.js (vercel/next.js discussion)](https://github.com/vercel/next.js/discussions/60555)
- [Vercel KB — PostHog feature flags + analytics in Next.js](https://vercel.com/kb/guide/posthog-nextjs-vercel-feature-flags-analytics)
- [Cookie Consent for Next.js (GDPR overview)](https://termly.io/resources/articles/cookie-consent-for-next-js/)
- [Building a GDPR Cookie Banner in Next.js 15](https://medium.com/front-end-weekly/how-to-build-a-gdpr-cookie-banner-in-next-js-15-ga4-consent-mode-cloudfront-geo-detection-aae0961e89c5)
- [Magic link authentication in Next.js (Scalekit)](https://www.scalekit.com/blog/passwordless-authentication-next-js)
- [Auth.js Email provider (magic-link reference)](https://next-auth.js.org/providers/email)
- [Reducing Next.js Bundle Size with the Bundle Analyzer](http://www.catchmetrics.io/blog/reducing-nextjs-bundle-size-with-nextjs-bundle-analyzer)
- [Next.js Performance Playbook 2025](https://medium.com/@buildweb.it/next-js-performance-optimization-a-2025-playbook-27db2772c1a7)
- [10 Best Next.js Starter Kits for SaaS in 2026 (vendor-lock-in critique)](https://dev.to/luciench/the-10-best-nextjs-starter-kits-for-saas-in-2026-p7d)
- [Next.js Vendor Lock-In analysis](https://medium.com/@ss-tech/the-next-js-vendor-lock-in-architecture-a0035e66dc18)
