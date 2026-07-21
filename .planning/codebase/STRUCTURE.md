# Codebase Structure

**Analysis Date:** 2026-07-21

## Directory Layout

```
template-wolfden/
├── src/
│   ├── app/                  # Next.js App Router: routing + composition (mounts providers)
│   │   ├── layout.tsx        # Root layout — provider chain (intl→theme→session→toast)
│   │   ├── page.tsx          # Landing page
│   │   ├── globals.scss      # Tailwind 4 entry + @theme tokens (Sass-preprocessed)
│   │   ├── (dev)/showcase/   # Dev-only route group: UI + form primitive showcases
│   │   └── api/dev/uploads/[...key]/route.ts  # Dev upload-serving route handler
│   ├── components/           # UI primitives (folder-per-primitive, CVA variants)
│   │   ├── button/ card/ dialog/ dropdown/ ...   # interactive + presentational
│   │   └── forms/            # styled field wrappers (Input, Select, Checkbox, calendar, ...)
│   ├── modules/              # Feature islands (all currently infra) — see modules/AGENTS.md
│   │   ├── database/         # infra: Mongoose models + connect() + db registry
│   │   ├── session/          # infra: auth gate, session hydration, auth UI
│   │   ├── intl/             # infra: locale resolution + translations + formatters
│   │   ├── theme/            # infra: light/dark/system resolution + persistence
│   │   ├── toast/            # infra: toast provider + useToast (Base UI)
│   │   ├── email/            # infra adapter: typed EmailService + mock
│   │   ├── upload/           # infra adapter: typed UploadService + mock
│   │   └── forms/            # infra: reactive-forms engine + native field primitives
│   ├── services/             # Transversal primitives (safe, exception, logger, ...)
│   ├── constants/            # Sole process.env reader + derived constants
│   ├── helpers/              # Pure framework-agnostic helpers (cn, omit)
│   ├── types/                # Ambient .d.ts (global, intl augmentation, ui unions)
│   └── proxy.ts              # Next 16 proxy (replaces middleware.ts): x-request-id
├── scripts/                  # bun scripts: check-foundations.ts, seed.ts (lint-ignored)
├── public/                   # Static assets
├── next.config.ts            # reactCompiler + typedRoutes + next-intl plugin
├── eslint.config.mjs         # Flat config + eslint-plugin-boundaries module rules
├── tsconfig.json             # strict; @/* → ./src/*
├── .prettierrc               # tabs(4), printWidth 180, semicolons, double JSX quotes
├── docker-compose.yml        # Local infra (MongoDB)
└── bun.lock                  # Bun lockfile (package manager)
```

## Directory Purposes

**`src/app/`:**
- Purpose: Routing, layouts, pages, route handlers; the ONLY place that mounts module providers.
- Contains: `layout.tsx`, `page.tsx`, `globals.scss`, `(dev)/` route group, `api/` route handlers.
- Key files: `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.scss`.

**`src/components/`:**
- Purpose: Reusable UI primitives, one folder per primitive.
- Contains: `{name}.tsx`, `variants.ts` (CVA), `types.ts` (axis aliases), `index.ts` (barrel), optional `store.ts`/`helpers.ts`.
- Key files: `src/components/button/button.tsx`, `src/components/forms/index.ts`, `src/components/table/store.ts`.

**`src/modules/`:**
- Purpose: Self-contained feature islands (see `src/modules/AGENTS.md`). All 8 current modules are infrastructure.
- Contains per module: `server/`, `store/`, `components/`, `hooks/`, `types/` (+ leaf `constants/`, `locales/`, `helpers/`, `functions/`, `contexts/`).
- Key files: `src/modules/database/index.ts`, `src/modules/session/server/actions.ts`, `src/modules/forms/index.ts`.

**`src/services/`:**
- Purpose: Server-side transversal primitives (not modules).
- Contains: `safe.ts`, `exception.ts`, `logger.ts`, `validate.ts`, `serialize.ts`, `correlation.ts`.

**`src/constants/`:**
- Purpose: Sole `process.env` gateway + derived constants.
- Key files: `src/constants/environments.ts` (env), `src/constants/index.ts` (derived).

**`src/helpers/`:**
- Purpose: Pure, framework-agnostic helpers shared repo-wide.
- Key files: `src/helpers/cn.ts` (tailwind-merge wrapper), `src/helpers/omit.ts`.

**`src/types/`:**
- Purpose: Ambient declarations + module augmentation.
- Key files: `src/types/global.d.ts` (placeholder), `src/types/intl.d.ts` (IntlMessages), `src/types/ui.d.ts` (UI axis unions).

## Key File Locations

**Entry Points:**
- `src/app/layout.tsx`: Root layout + provider chain.
- `src/proxy.ts`: Per-request correlation-id proxy.
- `src/app/api/dev/uploads/[...key]/route.ts`: Dev route handler.
- (No `instrumentation.ts` in the template — consumer adds it to wire real adapters/observability.)

**Configuration:**
- `next.config.ts`: `reactCompiler`, `typedRoutes`, next-intl plugin (`./src/modules/intl/request.ts`).
- `tsconfig.json`: strict, `@/*` → `./src/*`, `ES2017`/`esnext`/`bundler`.
- `eslint.config.mjs`: flat config + `boundaries/elements` module classification.
- `postcss.config.mjs`: `@tailwindcss/postcss` only.
- `.prettierrc`: tabs width 4, printWidth 180, semicolons.
- `docker-compose.yml`: local MongoDB.

**Core Logic:**
- `src/services/safe.ts`: server boundary wrapper.
- `src/services/exception.ts`: `Exception` + `ExceptionCode` enum.
- `src/modules/database/index.ts` + `connect.ts`: data gateway.
- `src/modules/session/server/`: auth gate + auth actions.

**Testing:**
- No test framework configured. `scripts/check-foundations.ts` is a smoke check run via `bun run check:foundations`.

## Naming Conventions

**Files:**
- kebab-case for source files: `use-auth.ts`, `session-provider.tsx`, `all-tasks.ts`.
- lowercase single-word service primitives: `safe.ts`, `exception.ts`, `validate.ts`.
- Fixed per-module names: `server/actions.ts`, `server/queries.ts`, `server/validator.ts`, `store/<entity>.ts`.
- Hooks: `use-*.ts`; providers: `*-provider.tsx` (exception: `theme/components/provider.tsx`).
- UI primitive folders: `{name}/{name}.tsx` + `variants.ts` (never `{name}.variants.ts`) + `types.ts` + `index.ts`.

**Directories:**
- kebab-case, singular or plural per domain: `session`, `database`, `date-range-picker`.
- Allowed module subfolders only: `server/`, `store/`, `components/`, `hooks/`, `types/` (+ infra leaf `constants/`, `locales/`, `helpers/`, `functions/`, `contexts/`). `client/` and `interfaces/` are forbidden.

**Identifiers:**
- camelCase functions/hooks (`signIn`, `useAuth`); PascalCase types/classes (`Exception`, `User`); SCREAMING_SNAKE_CASE module constants (`SESSION_STORAGE`).
- Validator schema and inferred type share the same name; type uses `z.input`.

## Where to Add New Code

**New Domain Feature (e.g. tasks):**
- Primary code: `src/modules/tasks/` with `server/` + `store/` + `components/` + `hooks/` + `types/`.
- Server fns: `src/modules/tasks/server/actions.ts` + `queries.ts` (each `safe()`-wrapped).
- Validators: `src/modules/tasks/server/validator.ts` (zod, i18n-key messages).
- Client types: `src/modules/tasks/types/task.ts` derived from `@/modules/database/types` via `Omit`/`Pick`.
- Must NOT import other domain modules; wire into UI from `src/app/` only.

**New Infra Module (e.g. notifications):**
- Implementation: `src/modules/notifications/` (mirror `theme/`/`toast/` structure).
- Register in `eslint.config.mjs` `boundaries/elements` as `infra` BEFORE the domain catch-all.

**New UI Primitive:**
- Implementation: `src/components/<name>/` with `{name}.tsx`, `variants.ts`, `types.ts`, `index.ts`.
- Styled form field: `src/components/forms/<name>/`.
- Consume Base UI / lucide only through the primitive, never directly in pages/modules.

**New Database Model:**
- Model: `src/modules/database/<entity>/model.ts`; types in `src/modules/database/<entity>/types.ts`.
- Register in `db` in `src/modules/database/index.ts`; add collection to `src/modules/database/collection.ts`.

**New Env Var:**
- Add exported constant in `src/constants/environments.ts`; derived values in `src/constants/index.ts`.

**New Error Code:**
- Add to `ExceptionCode` enum in `src/services/exception.ts` before use.

**Shared Pure Helper:**
- `src/helpers/` (framework-agnostic) or the module's own `helpers/`/`functions/` if module-scoped.

## Special Directories

**`src/app/(dev)/`:**
- Purpose: Dev-only showcase routes (route group, not a URL segment) for UI and form primitives.
- Generated: No. Committed: Yes.

**`scripts/`:**
- Purpose: Bun scripts (`check-foundations.ts` smoke check, `seed.ts`). Ignored by ESLint boundaries.
- Generated: No. Committed: Yes.

**`src/modules/*/locales/`:**
- Purpose: i18n catalogs (`en.json`, `es.json`) — public, no secrets/PII.
- Generated: No. Committed: Yes.

**`.next/`, `node_modules/`:**
- Generated build/deps. Committed: No.

---

*Structure analysis: 2026-07-21*
