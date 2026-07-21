# Technology Stack

**Analysis Date:** 2026-07-21

> Versions below reflect the **resolved** versions in `bun.lock`, not just the semver ranges in `package.json`. Where they differ, both are shown.

## Languages

**Primary:**
- TypeScript `5.9.3` (declared `^5`) - All application code under `src/` (`.ts`, `.tsx`). `strict: true` enforced via `tsconfig.json`.
- TSX (React 19) - UI components, providers, primitives (e.g. `src/app/layout.tsx`, `src/modules/session/components/session-provider.tsx`, `src/components/**`).

**Secondary:**
- SCSS/Sass `1.100.0` - Global stylesheet `src/app/globals.scss` (Tailwind 4 `@theme` tokens preprocessed through the Sass loader Next detects automatically).
- JavaScript (ESM `.mjs`) - Tooling configs only: `eslint.config.mjs`, `postcss.config.mjs`.
- JSON - i18n catalogs `src/modules/intl/locales/en.json`, `src/modules/intl/locales/es.json`.

## Runtime

**Environment:**
- Node.js - Runtime for Next.js 16 server (App Router server components, server actions, route handlers, `src/proxy.ts`). Typed dev target is `@types/node` `20.19.40` (declared `^20`). No `.nvmrc` or `engines` field is declared.
- Next.js Server (App Router) - Executes server actions/queries and RSC. Configured in `next.config.ts`.

**Package Manager:**
- Bun - Lockfile `bun.lock` (~133 KB) is committed. `package.json` scripts `check:foundations` and `seed` invoke `bun run scripts/*.ts` directly.
- Lockfile: present (`bun.lock`). No `package-lock.json`, `yarn.lock`, or `pnpm-lock.yaml`.
- AGENTS.md prescribes `bun dev`, `bun build`, `bun start`, `bun lint`.

## Frameworks

**Core:**
- Next.js `16.2.6` - App Router web framework. `reactCompiler: true` and `typedRoutes: true` set in `next.config.ts`. Wrapped by the next-intl plugin (`withNextIntl`).
- React `19.2.4` / React DOM `19.2.4` - Concurrent React with the `use(Context)` hook pattern (`src/modules/session/hooks/use-auth.ts`). `ref` is a plain prop (no `forwardRef`).
- React Compiler - Activated via `babel-plugin-react-compiler` `1.0.0` (devDependency) + `reactCompiler: true`. No manual `useMemo`/`useCallback` wiring expected.

**Testing:**
- Not detected. No `jest`, `vitest`, `@testing-library/*`, `playwright`, or `cypress` dependencies. No `*.test.*` / `*.spec.*` files exist under `src/`. The only verification harness is `scripts/check-foundations.ts` (a hand-rolled smoke check run via `bun run check:foundations`).

**Build/Dev:**
- Next.js CLI - `next dev`, `next build`, `next start` (`package.json` scripts).
- ESLint `9.39.4` (declared `^9`) - Flat config `eslint.config.mjs` composing `eslint-config-next/core-web-vitals` + `eslint-config-next/typescript` + `eslint-plugin-boundaries`.
- PostCSS - `postcss.config.mjs`, single plugin `@tailwindcss/postcss`.
- Prettier - Config `.prettierrc` (no dependency pinned; supplied by editor). Tabs width 4, `printWidth: 180`, semicolons, double JSX quotes.

## Key Dependencies

**Critical:**
- `next` `16.2.6` - Framework, App Router, server actions, RSC, route handlers, `proxy.ts`.
- `react` `19.2.4` / `react-dom` `19.2.4` - UI runtime; required peer for Next 16.
- `mongoose` `8.24.0` (declared `^8.23.1`) - MongoDB ODM. Real data layer (NOT a mock). Connection cached on `globalThis` in `src/modules/database/connect.ts`; model registry exported as `db` from `src/modules/database/index.ts`.
- `zod` `4.4.3` (declared `^4.4.3`) - Input validation in `server/validator.ts` files. Error messages are i18n keys; consumed by `validate()` (`src/services/validate.ts`) and by the reactive forms engine (`src/modules/forms/`).
- `zustand` `5.0.13` (declared `^5.0.13`) - Client state via `createStore` + Context (no global store). Also the reactive-forms state machine (`src/modules/forms/`).
- `next-intl` `4.12.0` (declared `^4.11.1`) - i18n. Plugin entry point at `src/modules/intl/request.ts` (custom path, NOT the default `src/i18n/`). Cookie-based locale resolution.

**UI / Styling:**
- `tailwindcss` `4.2.4` (declared `^4`) - CSS-first utility engine. Tokens live in `@theme` inside `src/app/globals.scss`. **No `tailwind.config.*` file** (Tailwind 4 idiom).
- `@tailwindcss/postcss` `4.2.4` - Tailwind v4 PostCSS plugin (only plugin in `postcss.config.mjs`).
- `@base-ui/react` `1.5.0` - Headless UI primitives (Base UI). Backs interactive components in `src/components/**` (tabs, dialog, popover, etc.) and the toast module (`@base-ui/react/toast`). Wrapped behind `@/components/*` and `@/modules/toast/` (adapter/lock-in isolation).
- `lucide-react` `1.17.0` - Icon set. Named imports only (no dynamic registry — bundle-size rule D-24).
- `motion` `12.40.0` - Animation library (Framer Motion successor). Present as a dependency; no direct `from "motion"` imports found yet in `src/` (reserved for primitive animation).
- `class-variance-authority` `0.7.1` - CVA variant definitions in each `variants.ts`.
- `clsx` `2.1.1` + `tailwind-merge` `3.6.0` - Composed as the `cn()` class merger.
- `imask` `7.6.1` - Live input masking inside `NativeInput` (`src/modules/forms/`).

**Infrastructure:**
- `nanoid` `5.1.11` (declared `^5`) - Correlation-id generation in `src/proxy.ts`; DB id helpers (`src/modules/database/constants/nanoid.ts`). (`nanoid@3.3.12` is present transitively.)

**Dev tooling:**
- `eslint-plugin-boundaries` `6.0.2` - Enforces module boundary rules (domain/infra/services layering) machine-side. See `eslint.config.mjs`.
- `eslint-config-next` `16.2.6` - `core-web-vitals` + `typescript` flat configs.
- `babel-plugin-react-compiler` `1.0.0` - Compile-time memoization for React 19.
- `sass` `1.100.0` - SCSS compilation for `globals.scss`.
- `@types/node` `20.19.40`, `@types/react` `^19`, `@types/react-dom` `^19` - Type definitions.

**Optional peer:**
- `sharp` `0.34.5` - Image optimization. Listed in `package.json` `ignoreScripts` + `trustedDependencies`; used by Next when installed in production. Forbidden from `src/proxy.ts` (heavy native binary on the hot request path).

## Configuration

**Environment:**
- All `process.env` access is centralized in `src/constants/environments.ts` (note the file is spelled `environments.ts`; the older AGENTS.md prose references `enviroments.ts`). Any `process.env.X` elsewhere is a lint/convention violation.
- Variables read: `NODE_ENV`, `NEXT_PUBLIC_APP_NAME` (falls back to `"_template"`), `MONGODB_URI`, `SESSION_SECRET` (stub, Phase 8), `EMAIL_DRIVER` (stub), `UPLOAD_DRIVER` (stub).
- Derived constants live in `src/constants/index.ts` (`SESSION_STORAGE`, `SESSION_EXPIRES_IN`, `LOCALE_COOKIE`, `THEME_STORAGE`, `CORRELATION_HEADER`, etc.).
- `.env.example` declares `NEXT_PUBLIC_APP_NAME` and `MONGODB_URI`. All `.env*` files are git-ignored (`.gitignore`), `.env.example` excepted.

**Build:**
- `next.config.ts` - `reactCompiler: true`, `typedRoutes: true`; wrapped by `createNextIntlPlugin("./src/modules/intl/request.ts")`. No custom webpack/redirects/rewrites/image domains.
- `tsconfig.json` - `strict: true`, `target: ES2017`, `module: esnext`, `moduleResolution: bundler`, `jsx: react-jsx`, sole path alias `@/* → ./src/*`. Includes `.next/types/**/*.ts`, `.next/dev/types/**/*.ts`, and `**/*.mts` for typed routes.
- `eslint.config.mjs` - Flat config; module-boundary `boundaries/elements` registry; `no-unused-vars` honors `^_` prefix; global-ignores `.next/**`, `out/**`, `build/**`, `next-env.d.ts`, `scripts/**`.
- `.prettierrc` - `useTabs: true`, `tabWidth: 4`, `printWidth: 180`, `semi: true`, `bracketSpacing: true`, `jsxSingleQuote: false`.
- `.vscode/settings.json` - Format-on-save (Prettier), ESLint + organize-imports + `source.fixAll` on save, `*.css` associated with Tailwind.

## Platform Requirements

**Development:**
- Bun installed (project lockfile is `bun.lock`).
- Node.js 20+ recommended (`@types/node: ^20`; React 19 + Next 16 need modern Node).
- MongoDB with a replica set. `docker-compose.yml` provisions `mongo:7` with `--replSet rs0` on port 27017, auto-initiating `rs0` via a healthcheck. Local URI in `.env.example`: `mongodb://localhost:27017/template-next-wolfden?replicaSet=rs0`. Replica set is required (Mongoose transactions / change-stream capable topology).
- VSCode + Prettier + ESLint + Tailwind extensions assumed by `.vscode/settings.json`.
- Turbopack HMR caveat (D-51): first edit to `locales/*.json` only triggers HMR; workaround `bun dev --turbo=false` for full catalog hot-reload.

**Production:**
- Vercel is the implicit deployment target (`.gitignore` ignores `.vercel`; README retains the default deploy hint). No `Dockerfile`, `vercel.json`, or CI workflow is committed.
- `sharp` `0.34.5` used for image optimization when installed.
- Serverless caveat: the mock upload adapter writes to the local filesystem (`.dev/uploads/`) and the dev route handler serves them — both fail on read-only serverless FS. A real `UPLOAD_DRIVER` (and `EMAIL_DRIVER`) must be registered via the consumer's `instrumentation.ts` before deploy.

---

*Stack analysis: 2026-07-21*
