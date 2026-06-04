# Phase 6: UI Primitives & Toast - Pattern Map

**Mapped:** 2026-06-03
**Files analyzed:** ~45 new files + 4 modified
**Analogs found:** 9 strong analogs covering all file roles

> **Read me first (planner):** This phase is GREENFIELD for `src/components/` (empty today) and adds the 5th infra module `src/modules/toast/`. There is NO existing component analog inside `src/components/`. The closest structural conventions come from `src/modules/*/components/` and `src/modules/*/index.ts`. The toast module is an EXACT mirror of `src/modules/theme/` (provider + hook + constants + types + barrel) and `src/modules/session/store/` (Zustand `createStore` + Context). Most "no analog" entries are pure-CVA/Tailwind primitives whose mold is defined by RESEARCH §Pattern 1–7, not by existing code.

---

## File Classification

### Toast module (`src/modules/toast/`) — mirror `theme`/`session`

| New File | Role | Data Flow | Closest Analog | Match Quality |
|----------|------|-----------|----------------|---------------|
| `src/modules/toast/store/toast.ts` | store (Zustand+Context) | event-driven (queue) | `src/modules/session/store/session.ts` | exact |
| `src/modules/toast/components/toast-provider.tsx` | module provider | event-driven | `src/modules/session/components/session-provider.tsx` | exact |
| `src/modules/toast/components/toaster.tsx` | provider (portal/render) | event-driven | `src/modules/theme/components/provider.tsx` (effects/CSS) + `locale-switcher.tsx` (client list render) | role-match |
| `src/modules/toast/hooks/use-toast.ts` | hook | request-response | `src/modules/session/hooks/use-auth.ts` + `src/modules/theme/hooks/use-theme.ts` | exact |
| `src/modules/toast/constants/toast.ts` | config | — | `src/modules/theme/constants/themes.ts` | exact |
| `src/modules/toast/types/toast.ts` | types | — | `src/modules/theme/types/theme.ts` | exact |
| `src/modules/toast/index.ts` | barrel | — | `src/modules/theme/index.ts` | exact |

### Components (`src/components/`) — greenfield, no in-repo analog

| New File (representative) | Role | Data Flow | Closest Analog | Match Quality |
|---------------------------|------|-----------|----------------|---------------|
| `src/components/_lib/cn.ts` | utility | transform | none (new) — RESEARCH §Pattern 7 | no-analog |
| `src/components/button/button.tsx` | primitive (client) | request-response | `locale-switcher.tsx` (client + `aria-label` + spread) | partial (structural only) |
| `src/components/button/button.variants.ts` | variants (CVA, pure) | transform | none — RESEARCH §Pattern 1 | no-analog |
| `src/components/button/index.ts` | barrel (per-folder) | — | `src/modules/theme/index.ts` (named re-export discipline) | role-match |
| `src/components/link/link.tsx` | primitive (client) | request-response | RESEARCH §Pattern 4 (`ComponentProps<typeof NextLink>`) | no-analog |
| `src/components/card/card.tsx` | primitive (server, flat compound) | — | RESEARCH §Pattern 3 | no-analog |
| `src/components/modal/modal.tsx` (+ dialog/sheet/popover) | overlay (client, Base UI) | event-driven | RESEARCH §Pattern 2 | no-analog |
| `src/components/tooltip|menu|tabs/*` | overlay/nav (client, Base UI) | event-driven | RESEARCH §Pattern 2 | no-analog |
| `src/components/spinner|skeleton|alert|badge|empty-state|kbd|avatar|breadcrumb/*` | presentational (server) | — | RESEARCH §Pattern 3 | no-analog |
| `src/components/pagination/pagination.tsx` | nav (client) | event-driven | RESEARCH §Pattern 1/3 | no-analog |
| `src/components/icon/icon.tsx` (optional) | utility wrapper | — | none — D-24 (receives component) | no-analog |

### Modified files

| Modified File | Role | What Changes | Analog / Reference |
|---------------|------|--------------|--------------------|
| `src/app/globals.scss` | token stylesheet | EXTEND `@theme inline` with radii/spacing/typography/motion (+ optional shadow) + per-variant `--ui-*` vars; add `motion-reduce` strategy | existing `@theme inline` block (lines 7-80) is the analog — extend, do not rewrite |
| `src/app/layout.tsx` | composition (root) | mount `<ToastProvider>` in the provider chain | current chain lines 35-44 |
| `next.config.ts` | config | add `typedRoutes: true` (D-26) | current config lines 6-8 |
| `src/modules/intl/locales/{en,es}.json` | i18n catalog | add `ui.*` keys (close/dismiss/loading/empty/error/toast.*/pagination/breadcrumb) | existing `ui` namespace in en.json lines 42-46 |
| `eslint.config.mjs` | config | **ALREADY DONE** — toast in infra list (line 23). No change needed; CONFIRM only. | lines 19-27 |
| `src/types/intl.d.ts` | types | NO manual edit — augments from en.json automatically | lines 16-23 |

---

## Pattern Assignments

### `src/modules/toast/store/toast.ts` (store, Zustand+Context)

**Analog:** `src/modules/session/store/session.ts` (exact)

**Replicate this exact shape** (lines 1-54):
```typescript
"use client";
import { createContext } from "react";
import { createStore } from "zustand";

export type SessionState = { user: User | null; token: string | null };
export type SessionActions = { signIn: (body) => Promise<void>; /* ... */ };

export const createSessionStore = ({ user, token }: SessionState) => {
	return createStore<SessionState & SessionActions>()((set, get) => ({
		user, token,
		signIn: async (body) => { /* ... */ set({ ... }); },
	}));
};

export type SessionStore = ReturnType<typeof createSessionStore>;
export const SessionStoreContext = createContext<SessionStore | null>(null);
```

**What to replicate:**
- `"use client"` at top.
- `createStore<State & Actions>()((set, get) => ({...}))` factory named `createToastStore`.
- Separate `ToastState` / `ToastActions` types intersected in the generic.
- `export type ToastStore = ReturnType<typeof createToastStore>`.
- `export const ToastStoreContext = createContext<ToastStore | null>(null)` — `| null` is mandatory (the hook checks it).

**What to change:**
- State = `{ toasts: Toast[] }`; actions = `add(t) => id`, `dismiss(id)`, optional `update(id, patch)` for `toast.promise`.
- Use `nanoid()` for ids (already a dep — see RESEARCH §Don't Hand-Roll). Import `import { nanoid } from "nanoid"`.
- Per D-25 override: if the planner adopts Base UI's Toast manager instead of Zustand, this file becomes a thin Context wrapper around `createToastManager()` — but it MUST still expose a `Context<… | null>` so `use-toast.ts` keeps the same null-check contract as `use-auth`/`use-theme`.

---

### `src/modules/toast/components/toast-provider.tsx` (module provider)

**Analog:** `src/modules/session/components/session-provider.tsx` (exact)

**Replicate this exact shape** (lines 1-20):
```typescript
"use client";
import { useState } from "react";
import { createSessionStore, SessionStoreContext } from "../store/session";

export const SessionProvider = ({ user, token, children }: SessionProviderProps) => {
	// Lazy init con `useState`: el store se crea UNA sola vez por provider, sin
	// leer `.current` durante render (regla `react-hooks/refs`).
	const [session] = useState(() => createSessionStore({ user, token }));
	return <SessionStoreContext.Provider value={session}>{children}</SessionStoreContext.Provider>;
};
```

**What to replicate (CRITICAL):**
- **`const [store] = useState(() => createToastStore())`** — NOT `useRef`. React 19 / React Compiler `react-hooks/refs` rule (modules/AGENTS.md; RESEARCH Anti-Patterns + State of the Art). This is the single most-likely audit miss.
- `"use client"`, named export, `<Context.Provider value={store}>{children}</...>`.

**What to change:**
- `<ToastProvider>` ALSO renders `<Toaster/>` inside the provider so the portal lives under the same Context (D-12 / UI-SPEC Toast Contract): `return (<ToastStoreContext.Provider value={store}><Toaster />{children}</ToastStoreContext.Provider>)`. Decide child order with the portal — `<Toaster/>` portals to `document.body` regardless.
- No `user`/`token` props; provider takes only `children` (+ optional `<Toaster/>` config props per D-15).

---

### `src/modules/toast/components/toaster.tsx` (portal render region)

**Analog:** `src/modules/theme/components/provider.tsx` (effects + `useState` + CSS-driven) for the effect/lifecycle shape; `src/modules/intl/components/locale-switcher.tsx` for the client list-render + `aria-label` shape.

**From `provider.tsx`** — reduced-motion-aware effect lifecycle pattern (lines 51-67): `useEffect` with cleanup, mount-time subscription, no ref reads in render. Apply the same discipline to the auto-dismiss timer + pause-on-hover.

**What to replicate:**
- `"use client"`; reads store via `use(ToastStoreContext)` (same null-check as the hook).
- `aria-label` strings via `useTranslations("ui")` (locale-switcher uses a literal `aria-label="Language"` — UPGRADE to i18n key here per UI-SPEC Copywriting Contract; do NOT copy the hardcoded string).

**What to change (no in-repo analog — UI-SPEC + RESEARCH §Pattern 6):**
- Portal to `document.body`; `aria-live` region (polite for success/info, assertive for error).
- Cap visible to 3, auto-dismiss ~4s, `error` sticky, pause-on-hover, CSS slide+fade off a `data-state` attr you set, all gated by `prefers-reduced-motion` (`motion-reduce:*`).

---

### `src/modules/toast/hooks/use-toast.ts` (hook)

**Analog:** `src/modules/session/hooks/use-auth.ts` + `src/modules/theme/hooks/use-theme.ts` (exact — same null-check idiom)

**Replicate the null-check verbatim** (`use-theme.ts` lines 1-11, `use-auth.ts` lines 6-9):
```typescript
"use client";
import { use } from "react";
import { useStore } from "zustand";
import { SessionStoreContext } from "../store/session";

export const useAuth = () => {
	const session = use(SessionStoreContext);
	if (!session) throw new Error("useAuth must be used within a SessionProvider");
	const signIn = useStore(session, (state) => state.signIn);
	return { isAuth, signIn, /* ... */ };
};
```

**What to replicate (CRITICAL):**
- `use(ToastStoreContext)` (React 19 `use`, not `useContext`).
- `if (!store) throw new Error("useToast must be used within a ToastProvider")` — exact message format `<useX> must be used within a <ProviderName>` (architectural constraint in AGENTS.md).
- `useStore(store, selector)` to pull individual slices.

**What to change:**
- Return the `toast.*` API object (D-13): `Object.assign(base, { success, error, warning, info, dismiss, promise })`. See RESEARCH §Pattern 6 for the full `toast.promise` implementation (`add(loading)` → await → `dismiss` + `add(success|error)`).
- `error` default duration = `Infinity` (sticky, D-15); success/warning/info = 4000ms.

---

### `src/modules/toast/constants/toast.ts` (config)

**Analog:** `src/modules/theme/constants/themes.ts` (exact)

**Replicate** (lines 8-18): `as const` tuple for closed sets + a `DEFAULT_*` export with JSDoc in Spanish:
```typescript
export const THEME_MODES = ["light", "dark", "system"] as const;
export type ThemeMode = (typeof THEME_MODES)[number];
export const DEFAULT_THEME: ThemeMode = "system";
```

**What to change:**
- `TOAST_TYPES = ["success", "error", "warning", "info"] as const` → derive `ToastType`.
- `DEFAULT_TOAST_DURATION = 4000`, `MAX_VISIBLE_TOASTS = 3`, `TOAST_POSITION` default — all overridable (D-15). JSDoc in Spanish, one concept each.

---

### `src/modules/toast/types/toast.ts` (types)

**Analog:** `src/modules/theme/types/theme.ts` (exact)

`theme.ts` is a one-line re-export of the constant-derived type (`export type { ThemeMode } from "../constants/themes";`). Replicate: derive `ToastType` from the constant tuple; define `Toast` (`{ id; type; title?; description?; duration; action? }`) and `ToastOptions` here. PascalCase types, named exports only.

---

### `src/modules/toast/index.ts` (barrel)

**Analog:** `src/modules/theme/index.ts` (exact)

**Replicate the public-surface discipline** (lines 8-15):
```typescript
export { THEME_MODES, DEFAULT_THEME } from "./constants/themes";
export type { ThemeMode } from "./constants/themes";
export { ThemeProvider } from "./components/provider";
export { useTheme } from "./hooks/use-theme";
```

**What to export:** `ToastProvider`, `useToast`, `TOAST_TYPES`, `type Toast`, `type ToastType`, `type ToastOptions`. Do NOT export the store internals (`createToastStore`, `ToastStoreContext`) — mirror how `theme` keeps `ThemeContext` internal. Lead with a short Spanish comment block like theme's barrel.

---

### `src/components/button/button.tsx` (primitive, client)

**Analog:** no in-repo component analog. Closest structural reference: `src/modules/intl/components/locale-switcher.tsx` for `"use client"` + spread + `aria-label`. Mold is RESEARCH §Pattern 1 + §Pattern 5.

**Common prop contract to apply EVERYWHERE (D-20 — audit mold, RESEARCH §Pattern 1):**
```typescript
"use client";
import { cn } from "@/components/_lib/cn";
import { buttonVariants, type ButtonVariants } from "./button.variants";

type ButtonProps = React.ComponentProps<"button"> & ButtonVariants & { color?: UiColor };

export function Button({ className, variant, size, color, ref, ...props }: ButtonProps) {
	return <button ref={ref} className={cn(buttonVariants({ variant, size }), colorClass(color), className)} {...props} />;
}
```
- Props extend native element (`ComponentProps<"button">`).
- **`ref` as a prop** (React 19 — NO `forwardRef`; see RESEARCH State of the Art).
- `...props` spread on root.
- `className` last in `cn(...)` so consumer override wins via tailwind-merge.
- focus-visible ring via `--color-ring` (lives in `button.variants.ts` base).

**Loading (D-22, RESEARCH §Pattern 5):** spinner leading beside label, `aria-busy`, real `disabled`, width preserved.

---

### `src/components/button/button.variants.ts` (variants, pure CVA)

**Analog:** none (new). Mold = RESEARCH §Pattern 1.

**Key constraints:**
- NO `"use client"` — pure function, must stay importable by Server Components (Pitfall 5).
- `cva()` defines `variant` + `size` ONLY. The `color` axis is the `--ui-*` CSS-var layer (D-09), NOT `compoundVariants`.
- Base consumes the NEW tokens this phase adds to `globals.scss`: `rounded-[--radius-md]`, `text-[--text-label]`, `duration-[--duration-fast]`, `ease-[--ease-standard]`, `focus-visible:ring-[--color-ring]`, `motion-reduce:transition-none`.
- Export `type ButtonVariants = VariantProps<typeof buttonVariants>` — `link.tsx` reuses it.

---

### `src/components/link/link.tsx` (primitive, client)

**Analog:** none. Mold = RESEARCH §Pattern 4.

- `type LinkProps = React.ComponentProps<typeof NextLink> & ButtonVariants & { color?: UiColor }` — NEVER redeclare `href` as `string` (Pitfall 6); this preserves typed-routes once `typedRoutes: true` is set (D-26).
- Reuse `buttonVariants` from `../button/button.variants` (shared variant layer; cross-folder import via `@/components/button/button.variants` per `@/*` alias rule).

---

### `src/components/card/card.tsx` (presentational, flat compound, server)

**Analog:** none. Mold = RESEARCH §Pattern 3.

- Flat named exports: `Card`, `CardHeader`, `CardContent`, `CardFooter` — NOT `<Card.Header>` (D-18).
- NO `"use client"` (server component, D-21). Each is `({ className, ...props }: React.ComponentProps<"div">) => <div className={cn(base, className)} {...props} />`.
- Same flat-compound rule for Table, Menu, Tabs, Breadcrumb.

---

### `src/components/modal/` + dialog/sheet/popover/tooltip/menu/tabs (overlays, client, Base UI)

**Analog:** none. Mold = RESEARCH §Pattern 2.

- `"use client"`; import Base UI ONLY here (`@base-ui/react/dialog` etc.) — never from a consumer/page (D-01).
- Wrap Base UI parts behind `@/components/<name>` thin wrappers.
- Animate CSS-first off `data-[open]`/`data-[closed]`/`data-[starting-style]`/`data-[ending-style]`; ADD `motion-reduce:*` (Base UI does NOT handle reduced-motion — Pitfall 3).
- Per RESEARCH: pin `@base-ui/react` (NOT `@base-ui-components/react`, which is frozen RC — Pitfall 1).

---

## Shared Patterns

### Per-module structure (toast)

**Source:** `src/modules/theme/` (full tree) + `src/modules/AGENTS.md`
**Apply to:** all `src/modules/toast/` files
- Allowed folders only: `server/`, `store/`, `components/`, `hooks/`, `types/`, `constants/` (modules/AGENTS.md line 58). Toast needs `store/`, `components/`, `hooks/`, `types/`, `constants/` — no `server/` (toast is client-only this phase).
- kebab-case files, camelCase identifiers, PascalCase types, named exports only.

### Zustand store creation (lazy init)

**Source:** `src/modules/session/components/session-provider.tsx:17`
**Apply to:** `toast-provider.tsx`
```typescript
const [store] = useState(() => createToastStore());  // NEVER useRef (react-hooks/refs)
```

### Context null-check hook

**Source:** `src/modules/theme/hooks/use-theme.ts:6-9`, `src/modules/session/hooks/use-auth.ts:7-8`
**Apply to:** `use-toast.ts`
```typescript
const store = use(ToastStoreContext);
if (!store) throw new Error("useToast must be used within a ToastProvider");
```

### `cn` className merge (consumer override wins)

**Source:** none yet — create at `src/components/_lib/cn.ts` (D-08). RESEARCH §Pattern 7.
**Apply to:** EVERY primitive's `className` prop
```typescript
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs: ClassValue[]) { return twMerge(clsx(inputs)); }
```
Pin `tailwind-merge@^3` (v3 required for Tailwind 4 — Pitfall 2).

### i18n keys for primitive text / aria-labels

**Source:** `src/modules/intl/locales/en.json` (existing `ui` namespace, lines 42-46) + `src/modules/intl/components/locale-switcher.tsx` (client `useTranslations` pattern — but note locale-switcher hardcodes `aria-label="Language"`; do NOT copy that, UPGRADE to a key).
**Apply to:** Toaster aria, EmptyState, Alert, overlay close buttons, Pagination, Breadcrumb, Button loading.
- Client: `import { useTranslations } from "next-intl"; const t = useTranslations("ui");`
- Add keys to BOTH `en.json` and `es.json` under `ui.*`: extend existing `ui.button.loading`; add `ui.close`, `ui.dismiss`, `ui.loading`, `ui.empty.title`, `ui.empty.body`, `ui.error.generic`, `ui.toast.{success,error,warning,info}`, `ui.pagination.{previous,next}`, `ui.breadcrumb.label` (UI-SPEC Copywriting Contract).
- `src/types/intl.d.ts` reflects them automatically (augments from en.json — lines 16-23). NO manual edit.

### Design token families (globals.scss)

**Source:** `src/app/globals.scss` `@theme inline` block (lines 7-80) + the two `:root[data-theme]` blocks (lines 82-142)
**Apply to:** the globals.scss modification
- EXTEND `@theme inline`, do NOT rewrite. Add radii/spacing/typography/motion (+ optional shadow) families and the per-variant `--ui-*` slots (D-09, D-23).
- `--color-ring` already exists (lines 75/115/137) — reuse for the focus ring, do not redefine.
- One-line comments per section (project SCSS convention; rationale → AGENTS.md). Keep using `@theme inline` not bare `@theme` (Pitfall 4 — `inline` resolves to value so re-pointed `--ui-*` works).
- For the `color` axis: add `color-<name>` class blocks (or `[data-color]` selectors) that re-point `--ui-bg`/`--ui-fg`/`--ui-border` to `--color-<name>` / `--color-<name>-foreground`.

---

## No Analog Found

These have no in-repo analog; the planner uses RESEARCH patterns (cited) instead. Listed because they are the bulk of the phase and the highest audit risk ("looks like the dueño wrote it").

| File(s) | Role | Reason | Use Instead |
|---------|------|--------|-------------|
| `src/components/_lib/cn.ts` | utility | first helper of its kind | RESEARCH §Pattern 7 |
| `**/*.variants.ts` (CVA) | variants | CVA not used anywhere yet | RESEARCH §Pattern 1 |
| `button.tsx`, `link.tsx` | client primitives | `src/components/` empty; no ref-as-prop component exists | RESEARCH §Pattern 1/4/5 + D-20 |
| `card/table/badge/alert/spinner/skeleton/empty-state/kbd/avatar/breadcrumb` | server presentational | no presentational primitive exists | RESEARCH §Pattern 3 |
| `modal/dialog/sheet/popover/tooltip/menu/tabs/pagination` | Base UI overlays/nav | Base UI not yet integrated | RESEARCH §Pattern 2 + per-component subpath table |
| `icon/icon.tsx` (optional) | icon wrapper | no icon usage yet | D-24 (receives component, no string lookup) |
| `src/app/(dev)/showcase/page.tsx` | showcase route | no route group exists beyond `/` | RESEARCH §Validation Wave 0 + route-groups doc |

---

## Metadata

**Analog search scope:** `src/modules/theme/`, `src/modules/session/`, `src/modules/intl/`, `src/components/` (empty), `src/hooks/` (empty), `src/app/layout.tsx`, `src/app/globals.scss`, `eslint.config.mjs`, `next.config.ts`, `src/types/intl.d.ts`
**Files scanned:** ~20 read in full
**Pattern extraction date:** 2026-06-03

**Confirmations:**
- `eslint.config.mjs` line 23 ALREADY contains `{ type: "infra", pattern: "src/modules/toast/**" }` before the domain catch-all (line 27) — D-11 boundary requirement is satisfied; planner only confirms, no edit.
- `src/components/` and `src/hooks/` are confirmed empty (greenfield).
- `next.config.ts` does NOT set `typedRoutes` — D-26 requires adding `typedRoutes: true` (one line).
- en.json already has a `ui` namespace (`ui.button.loading`) — extend it, do not create a parallel one.
