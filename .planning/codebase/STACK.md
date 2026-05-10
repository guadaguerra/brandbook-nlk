# Technology Stack

**Analysis Date:** 2026-05-10

## Languages

**Primary:**
- TypeScript `^5` — All application code under `src/` (`.ts`, `.tsx`). `strict: true` enforced via `tsconfig.json`.
- TSX (React 19) — UI components and providers (e.g. `src/app/layout.tsx`, `src/modules/session/components/session-provider.tsx`).

**Secondary:**
- CSS — Tailwind v4 entrypoint `src/app/globals.css` (uses `@import "tailwindcss"` and `@theme inline`).
- JavaScript (ESM `.mjs`) — Tooling configs only: `eslint.config.mjs`, `postcss.config.mjs`.

## Runtime

**Environment:**
- Node.js — Implicit runtime for Next.js 16 (`@types/node` `^20` is the typed dev target). No `.nvmrc` or `engines` field is declared in `package.json`.
- Next.js Server (App Router) — Server actions and server components run in the Next.js runtime defined by `next.config.ts`.

**Package Manager:**
- Bun — Lockfile `bun.lock` (108 KB) is committed. There is no `package-lock.json` or `yarn.lock`.
- Scripts in `package.json` are framework-agnostic but the AGENTS.md prescribes `bun dev`, `bun build`, `bun start`, `bun lint`.

## Frameworks

**Core:**
- Next.js `16.2.6` — App Router with React Compiler enabled (`reactCompiler: true` in `next.config.ts`). Routing lives under `src/app/` (`layout.tsx`, `page.tsx`).
  - The codebase uses Next.js 16 typed primitives such as `LayoutProps<"/">` (see `src/app/layout.tsx`). This is incompatible with pre-16 patterns.
- React `19.2.4` — Concurrent React with the `use(Context)` hook pattern (see `src/modules/session/hooks/use-auth.ts`, `src/modules/session/hooks/use-user.ts`).
- React DOM `19.2.4` — Renderer for React 19.
- React Compiler — Activated via `babel-plugin-react-compiler` `1.0.0` (devDependency) and `reactCompiler: true` in `next.config.ts`. No manual `useMemo`/`useCallback` wiring is expected.

**Testing:**
- Not detected. No `jest`, `vitest`, `@testing-library/*`, `playwright`, or `cypress` dependencies are declared. No `*.test.*` / `*.spec.*` files exist under `src/`. Test tooling is intentionally out of scope for this template.

**Build/Dev:**
- Next.js CLI — `next dev`, `next build`, `next start` (declared in `package.json` scripts).
- ESLint `^9` — `lint` script invokes `eslint` directly using `eslint.config.mjs` (flat config).
- PostCSS — Driven by `postcss.config.mjs`, single plugin `@tailwindcss/postcss`.

## Key Dependencies

**Critical:**
- `next` `16.2.6` — Web framework, App Router, server actions, server components.
- `react` `19.2.4` / `react-dom` `19.2.4` — UI runtime; required peer for Next 16.
- `zustand` `^5.0.13` (resolved `5.0.13`) — Client state. Used through the `createStore` + Context pattern (no global store). Examples: `src/modules/session/store/session.ts`, hooks at `src/modules/session/hooks/use-auth.ts` and `src/modules/session/hooks/use-user.ts`.
- `zod` `^4.4.3` (resolved `4.4.3`) — Input validation in `server/validator.ts` files (e.g. `src/modules/session/server/validator.ts`). Error messages are i18n keys (e.g. `"auth.email.required"`) consumed by `validate()` in `src/services/validate.ts`.

**Infrastructure:**
- `@tailwindcss/postcss` `^4` (resolved `4.2.4`) — Tailwind v4 PostCSS plugin (no `tailwind.config.js` needed; theme lives inline in `src/app/globals.css`).
- `tailwindcss` `^4` (resolved `4.2.4`) — Utility-first CSS engine.
- `babel-plugin-react-compiler` `1.0.0` — Compile-time memoization for React 19, paired with `reactCompiler: true`.
- `eslint-config-next` `16.2.6` — Provides `core-web-vitals` and `typescript` configs consumed by `eslint.config.mjs`.

## Configuration

**Environment:**
- All environment access is centralized in `src/constants/enviroments.ts`. Only two variables are read:
  - `NODE_ENV` — used by `src/services/validate.ts` to gate dev-only logging.
  - `NEXT_PUBLIC_APP_NAME` — exposed as `APP_NAME` (default `"_template"`); used in `src/constants/index.ts` to build `SESSION_STORAGE = "${APP_NAME}:auth:token"`.
- `.env.example` at repo root declares `NEXT_PUBLIC_APP_NAME="wolfden"` as the only example variable.
- `.env*` files are git-ignored (`.gitignore` line `.env*`). New env vars MUST be added as exported constants in `src/constants/enviroments.ts`; direct `process.env.*` access elsewhere is forbidden by AGENTS.md.

**Build:**
- `next.config.ts` — Single option set: `reactCompiler: true`. No custom webpack, redirects, rewrites, or image domains.
- `tsconfig.json` — Strict TypeScript, `target: "ES2017"`, `module: "esnext"`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`, path alias `"@/*": ["./src/*"]`, includes `.next/types/**/*.ts` and `.next/dev/types/**/*.ts` for typed routes.
- `postcss.config.mjs` — Single plugin `@tailwindcss/postcss`.
- `eslint.config.mjs` — Flat config composing `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`; explicit `globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"])`.
- `.prettierrc` — `printWidth: 180`, `tabWidth: 4`, `useTabs: true`, `semi: true`, `bracketSpacing: true`, `jsxSingleQuote: false`.
- `.vscode/settings.json` — Format on save with Prettier; ESLint, organize-imports, and `source.fixAll` run on save; `*.css` files associated with `tailwindcss`.

## Platform Requirements

**Development:**
- Bun installed (project lockfile is `bun.lock`).
- Node.js 20+ recommended (`@types/node: "^20"`); React 19 + Next 16 require modern Node.
- VSCode + Prettier + ESLint extensions assumed by `.vscode/settings.json` (`esbenp.prettier-vscode`, `dbaeumer.vscode-eslint`, `bradlc.vscode-tailwindcss` implied by file association).

**Production:**
- No deployment configuration committed (no `Dockerfile`, no `vercel.json`, no CI workflows). The `.gitignore` references `.vercel`, indicating Vercel is the implicit deployment target inherited from `create-next-app`. README.md still contains the default Vercel deploy hint.
- Optional Next.js peer `sharp` (`^0.34.5`) is listed in `package.json` `ignoreScripts` and `trustedDependencies`, signalling image optimization will use `sharp` when installed in production.

---

*Stack analysis: 2026-05-10*
