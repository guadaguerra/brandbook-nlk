# Phase 6: UI Primitives & Toast - Research

**Researched:** 2026-06-03
**Domain:** Headless UI primitives (Base UI) + CVA variant system + Tailwind 4 design tokens + custom toast module on Next 16 / React 19 / Tailwind 4 / Bun
**Confidence:** HIGH (all deps version-verified against npm registry; Next 16 behavior verified against `node_modules/next/dist/docs/`; Base UI API verified against official docs)

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** Overlays + behavior-complex primitives (Modal/Dialog/Sheet/Popover/Tooltip/Menu/Dropdown/Tabs) built on **Base UI** as headless engine, **ALWAYS wrapped behind `@/components/*`**. Consumer NEVER imports Base UI directly (lock-in contained behind adapter — same principle as email/upload).
- **D-02:** Base UI chosen over Radix / react-aria / Ark (Radix + MUI teams, React 19 first-class, active 2025-2026).
- **D-03:** Researcher MUST verify Base UI compat with React 19.2.4 + Next 16.2.6 (App Router, React Compiler) before planning. **→ RESOLVED below, no hard incompatibility, no escalation needed.**
- **D-04:** Motion strategy = **CSS-first**: keyframes/transitions driven by Base UI `data-*` state attributes. Base UI handles mount/unmount to animate exit. Zero deps for baseline.
- **D-05:** Durations/easings live as **motion tokens** in `globals.scss` `@theme inline`. Respect `prefers-reduced-motion` (degrade to no animation).
- **D-06:** `motion` (framer-motion successor) **sanctioned as available dependency** for rich interactions, always wrapped behind components. Overlay/toast baseline does NOT depend on `motion`.
- **D-07:** Variants with **CVA** + helper **`cn`** (`clsx` + `tailwind-merge`). Each primitive defines `xxxVariants = cva(...)`.
- **D-08:** **`cn` does not exist yet** — create it. Location is planner's discretion (`src/components/_lib/cn.ts` or `src/services/`). Single shared helper.
- **D-09:** **variant × color resolved via CSS vars, NOT `compoundVariants`.** `color` prop maps to small set of semantic CSS custom props (`--ui-bg`, `--ui-fg`, `--ui-border`, `--ui-ring`) pointing at the oklch token; `variant` consumes them. ~4 variants + ~5 colors defined linearly instead of 20 combos.
- **D-10:** `variant` and `color` are **separate props**, never fused (UI-01 requires both axes).
- **D-11:** Module `src/modules/toast/` (5th infra module; add to `infra` list in `eslint.config.mjs` BEFORE the catch-all domain). Mirror `theme`/`session`/`intl`: `components/`, `hooks/`, `constants/`, `types/`, barrel `index.ts`.
- **D-12:** **Context + Provider** (NOT singleton vanilla-store). `<ToastProvider>` in root layout renders `<Toaster/>`; `useToast()` consumes via Context, throws if null. Consistency-with-convention wins over idiomatic imperative toast.
- **D-13:** `useToast()` API: `toast.success/error/warning/info(msg)`, base `toast({ type, title, description, action, duration })`, `toast.dismiss(id)`, **`toast.promise(p, { loading, success, error })`**.
- **D-14:** Internally toast uses **Zustand** (`createStore` + Context — template pattern). State holds the toast queue.
- **D-15:** Toast UX defaults (planner's discretion, all overridable): bottom-right desktop / top full-width mobile; max 3 visible + stacking; auto-dismiss ~4s; `error` sticky; action button + close (X); pause-on-hover; swipe deferred. Sonner-style modern.
- **D-16:** **Folder-per-primitive**: `src/components/button/` with `button.tsx` + `button.variants.ts` (CVA) + sub-parts + `index.ts`.
- **D-17:** **Import by sub-path** (`@/components/button`), NO monolithic `@/components` barrel.
- **D-18:** **Compound components = flat named exports** (`CardHeader`, NOT `<Card.Header>`). Applies to Card, Table, Menu, Tabs, Breadcrumb.
- **D-19:** **Polymorphism via Base UI `render`-prop** where applicable. `Button` and `Link` are SEPARATE components (UI-02).
- **D-20:** **Common prop contract** (every primitive): props extend native element (`ComponentProps<"button"> & { variant, size, color }`); **`ref` as prop** (React 19, no `forwardRef`); `...props` spread on root; `className` merged via `cn(variants(...), className)`; focus-visible ring via `--color-ring`.
- **D-21:** **Only interactive primitives get `"use client"`**: Button, Modal/Dialog/Sheet/Popover, Tooltip, Menu/Dropdown, Tabs, Pagination, Toast. **Presentational stay Server Components**: Card, Badge, Skeleton, Spinner, Alert, EmptyState, Kbd, Avatar, Breadcrumb.
- **D-22:** Loading button: **Spinner leading beside label** (does not replace), `aria-busy=true`, real `disabled`, **width preserved (no layout shift)**. Disabled: native `disabled` + opaque, not focusable. Optional leading/trailing icons.
- **D-23:** Define **4 token families** in `globals.scss` `@theme inline`, placeholder-style: **radii, spacing, typography, motion**. One-line comments per section. Rationale goes to AGENTS.md.
- **D-24:** **`lucide-react`** with **direct named imports**. A dynamic `name→component` registry is **forbidden**. An optional `<Icon/>` wrapper RECEIVES the icon component, never a string lookup.

### Claude's Discretion

- Toast UX concrete defaults (position, duration, stack, swipe) — D-15.
- Exact location of `cn` helper — D-08.
- Exact naming of per-variant color CSS vars (`--ui-bg` etc.) — D-09 fixes the approach, not the names.
- Concrete placeholder values for radii/spacing/typography/motion — D-23 fixes structure; planner picks sensible modern stubs.
- Internal structure of the showcase (routes, grouping, theme toggle) — must render variant×state in light/dark.
- Shadow/elevation tokens — planner MAY add to D-23 families if presentational primitives need them.
- Typography weight decision (UI-SPEC Dimension 4 FLAG): collapse Label/Badge/Kbd to 400 (strict 2-weight 400/600) OR sanction 500 as a third weight for dense control labels with documented rationale.

### Deferred Ideas (OUT OF SCOPE)

- Form fields (`Input`/`Textarea`/`Select`/`Checkbox`/`Radio`) + composition (`FormField`/...) — **UI-03/UI-04, Phase 7**.
- Swipe-to-dismiss toast/sheet via gestures — deferred (or via `motion` later).
- Owner's drag-and-drop gallery (uses `motion`) — out of scope.
- Real mounting of primitives in topbar/dashboard/`/settings` — **Phase 9**.
- Testing of primitives — **Phase 10**.
- Concrete oklch palette — stays placeholder.
- `<ThemeToggle>` styled variants — deferred (may be Phase 6 if trivial once Button/Menu exist, else Phase 9).
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| **UI-01** | `Button`: variant solid/outline/soft/text × color primary/secondary/success/warning/danger × size sm/md/lg; disabled + loading | §Standard Stack (CVA + cn), §Pattern 1 (CVA + CSS-var color axis), §Pattern 5 (loading button no-layout-shift), §Architecture (Button is `"use client"` for events but no Base UI needed — uses `render` prop only for polymorphism) |
| **UI-02** | `Link`: same variants as Button, integrated with `next/link`, preserves typed-routes | §Pattern 4 (`ComponentProps<typeof Link>` preserves href typing; typedRoutes NOT currently enabled — see Open Question 1); shared variant layer via `cn`+CVA |
| **UI-05** | Overlays Modal/Dialog/Sheet/Popover: focus-trap, ESC, click-outside, focus restore, animations | §Standard Stack (Base UI Dialog/Popover), §Pattern 2 (overlay wrapper + CSS animation via `data-*`), §Architecture map; Base UI provides focus mgmt natively |
| **UI-06** | `Toast` module `src/modules/toast/` with `useToast()` + `<Toaster/>` in root layout; success/error/warning/info | §Toast Module Architecture, §Pattern 6; **CRITICAL: Base UI v1.5 ships a Toast primitive — D-12/D-14 mandate a custom Zustand build instead. See Assumptions/Open Question 2** |
| **UI-07** | `Card` (header/content/footer) + `Table` (head/body/row/cell + paginable) | §Pattern 3 (flat compound exports), §Architecture (Card = Server, Table mixed) |
| **UI-08** | Visual feedback: `Spinner`, `Skeleton`, `Alert`, `Badge`, `EmptyState`, `Kbd` | §Architecture (all Server Components), §Pattern 1 (color axis for Alert/Badge), motion tokens for Skeleton shimmer/Spinner |
| **UI-09** | Navigation: `Tabs`, `Breadcrumb`, `Pagination`, `Avatar`, `Tooltip`, `Menu`/`Dropdown` | §Standard Stack (Base UI Tabs/Tooltip/Menu/Avatar), §Architecture map; Breadcrumb/Avatar = Server, Tabs/Tooltip/Menu/Pagination = Client |
</phase_requirements>

---

## Summary

Phase 6 is **fully unblocked**. The D-03 blocking question is resolved with HIGH confidence: Base UI shipped **v1.0.0 stable (2025-12-11)** under the package name **`@base-ui/react`** (current latest **v1.5.0**, 2026-05-19). Its peer deps are `react: "^17 || ^18 || ^19"` / `react-dom: "^17 || ^18 || ^19"`, which cover React 19.2.4 exactly. The `date-fns` / `@date-fns/tz` peers are **optional** (`peerDependenciesMeta.optional = true`) and only needed by date/calendar components that are out of scope. Next 16's React Compiler (`reactCompiler: true`) memoizes Base UI components with no manual work. **No hard incompatibility found — no escalation.**

**Important naming trap (verified against npm):** the RC-era package `@base-ui-components/react` is **frozen at `1.0.0-rc.0`** and must NOT be used. The CONTEXT/UI-SPEC already caught this; this research re-confirms it from the live registry. **Pin `@base-ui/react`, not `@base-ui-components/react`.**

The styling layer is standard and verified: **CVA 0.7.1 + clsx 2.1.1 + tailwind-merge 3.6.0**. tailwind-merge **v3** is the required major for Tailwind v4 (the installed Tailwind is **4.2.4**, within v3's supported 4.0–4.3 range). Tailwind 4's `@theme inline` generates real utilities from custom token namespaces (`--radius-*`, `--spacing-*`, `--text-*`, `--font-weight-*`, `--shadow-*`, `--ease-*`, `--animate-*`), so the four D-23 families surface as usable utilities AND as `var(--token)` CSS vars — exactly what D-09's per-variant `--ui-*` mapping and D-05's CSS-keyframe motion need. The `.scss` Sass pipeline passes Tailwind at-rules through opaquely (already proven in the current `globals.scss`).

**One material finding the planner must weigh:** Base UI v1.5 **does ship a full `Toast` primitive** (`createToastManager`, `useToastManager`, `toastManager.promise()`, swipe, stacking, pause-on-hover, `data-*` animation attrs). This **contradicts the UI-SPEC's stated assumption** that "Base UI has no toast primitive." D-12 + D-14 nonetheless lock a **custom Context+Zustand toast** for convention-consistency. Research recommends honoring D-12/D-14 (the owner explicitly chose convention over idiom) but flags the option loudly so discuss-phase/planner can confirm. See Assumptions Log A1 and Open Question 2.

**Primary recommendation:** Pin `@base-ui/react@1.5.0`, `class-variance-authority@0.7.1`, `clsx@2.1.1`, `tailwind-merge@3.6.0`, `lucide-react@1.17.0`, `motion@12.40.0`. Build the variant system as CVA(`variant`+`size`) + a CSS-var color layer (D-09); build the toast as a custom Zustand+Context module mirroring `session/` (D-12/D-14); animate everything CSS-first off Base UI `data-*` attributes with `@theme inline` motion tokens, gated by `prefers-reduced-motion` (which Base UI does NOT handle automatically — the template must).

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Button rendering + click/loading | Frontend / Client component | — | Needs events + `aria-busy` toggling; `"use client"` (D-21) |
| Link navigation | Frontend / Client component | Next router (prefetch) | Wraps `next/link`; client per D-21 |
| Overlay behavior (focus-trap, ESC, click-outside, focus-restore) | Frontend / Client (Base UI) | — | Base UI owns the interaction state machine |
| Overlay animation | CSS (browser) | Frontend | CSS-first off `data-*` (D-04); zero JS baseline |
| Toast queue + lifecycle | Frontend / Client (Zustand store) | — | Custom store in `src/modules/toast/` (D-14) |
| Toast rendering / portal / aria-live | Frontend / Client (`<Toaster/>`) | — | Portaled region, `aria-live` |
| Presentational primitives (Card/Badge/Skeleton/Spinner/Alert/EmptyState/Kbd/Avatar/Breadcrumb) | Frontend / Server component | CSS | Static markup + CVA classes; no client JS (D-21) |
| Design tokens (radii/spacing/type/motion + `--ui-*`) | CSS / Static (`globals.scss`) | — | `@theme inline`; compiled at build |
| Variant→class resolution | Build (CVA, pure fn) + CSS | — | CVA is a pure string builder; runs in both Server + Client |
| Icon rendering | Frontend (Server or Client) | — | `lucide-react` SVG components; tree-shaken named imports (D-24) |
| Showcase route | Frontend / Server (composes client islands) | — | Dev-only route group |

---

## Standard Stack

### Core
| Library | Version (pin) | Purpose | Why Standard |
|---------|---------------|---------|--------------|
| `@base-ui/react` | **1.5.0** | Headless behavior engine for Dialog/Popover/Menu/Tooltip/Tabs/Avatar | `[VERIFIED: npm view @base-ui/react]` v1.0 stable 2025-12-11, latest 1.5.0 2026-05-19. Radix+MUI teams; React 19 peer support; subpath exports per component (tree-shaking). |
| `class-variance-authority` | **0.7.1** | Type-safe variant→className builder (`cva()`) per primitive | `[VERIFIED: npm view]` latest 0.7.1 (2024-11-26, stable/mature). De-facto standard; tiny; auditable (D-07). |
| `clsx` | **2.1.1** | Conditional className concatenation | `[VERIFIED: npm view]` 2.1.1. Half of the `cn` helper (D-08). |
| `tailwind-merge` | **3.6.0** | Resolve conflicting Tailwind classes so consumer `className` wins | `[VERIFIED: npm view]` 3.6.0. **v3 is required for Tailwind v4** (supports 4.0–4.3; installed Tailwind is 4.2.4). `[VERIFIED: github.com/dcastil/tailwind-merge discussion #468]` |
| `lucide-react` | **1.17.0** | Icon set, direct named imports (tree-shaken) | `[VERIFIED: npm view]` 1.17.0, react peer `^16.5.1 || ^17 || ^18 || ^19`. No dynamic registry (D-24). |

### Supporting
| Library | Version (pin) | Purpose | When to Use |
|---------|---------------|---------|-------------|
| `motion` | **12.40.0** | framer-motion successor; rich gestures (drag/swipe) | `[VERIFIED: npm view motion]` 12.40.0, react peer `^18 || ^19`. **Sanctioned but NOT baseline** (D-06). Install so it is available; overlay/toast animate with CSS. Do not import it in baseline overlay/toast code. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `@base-ui/react` | Radix UI | Decelerating pace + React 19 friction (D-02 — rejected). |
| `@base-ui/react` | react-aria-components | Heavier/more opinionated (D-02 — rejected). |
| Custom Zustand toast | **Base UI built-in Toast** (`@base-ui/react/toast`) | Base UI v1.5 ships a complete toast (manager + promise + swipe + stacking). D-12/D-14 reject it for convention-consistency with the per-module Zustand pattern. **See Assumptions A1.** |
| CVA | tailwind-variants | tv3 also works on Tailwind 4 + tailwind-merge v3, but CVA is the locked choice (D-07) and lighter for the CSS-var color approach (D-09). |

**Installation (Bun):**
```bash
bun add @base-ui/react@1.5.0 class-variance-authority@0.7.1 clsx@2.1.1 tailwind-merge@3.6.0 lucide-react@1.17.0 motion@12.40.0
```
> Do NOT install `date-fns` / `@date-fns/tz` — Base UI lists them as **optional** peers used only by date/calendar components (out of scope). `[VERIFIED: npm view @base-ui/react peerDependenciesMeta]`

**Version verification (run at plan time to confirm no drift since 2026-06-03):**
```bash
npm view @base-ui/react version
npm view class-variance-authority version
npm view tailwind-merge version
npm view lucide-react version
npm view motion version
```

---

## Architecture Patterns

### System Architecture Diagram

```text
                         ┌─────────────────────────────────────────────┐
                         │  globals.scss  @theme inline (build-time)     │
                         │  color tokens (Phase 4) + NEW radii/spacing/  │
                         │  typography/motion + --ui-* per-variant vars  │
                         └───────────────┬─────────────────────────────┘
                                         │ var(--token) + generated utilities
                                         ▼
   consumer page/component ──imports──> @/components/<name>  (D-17 sub-path, no global barrel)
                                         │
            ┌────────────────────────────┼────────────────────────────────┐
            ▼                            ▼                                  ▼
   PRESENTATIONAL (Server)      INTERACTIVE (Client, "use client")   TOAST MODULE (infra)
   Card/Badge/Skeleton/         Button/Link/Tabs/Pagination          src/modules/toast/
   Spinner/Alert/EmptyState/    + overlays wrapping Base UI:         ┌──────────────────────┐
   Kbd/Avatar/Breadcrumb        Dialog/Popover/Menu/Tooltip          │ <ToastProvider>      │
            │                            │                            │  useState(()=>create │
            │ cn(variants(),className)   │ render-prop polymorphism   │   ToastStore())      │  (D-14 Zustand)
            ▼                            ▼ (D-19)                     │  renders <Toaster/>  │
   class strings only            Base UI data-* state attrs ──┐      └─────────┬────────────┘
   (no client JS)                       │                     │                │ use(Context)
                                        ▼                     ▼                ▼
                                  CSS transitions/@keyframes  focus-trap/   useToast() →
                                  off [data-open]/[data-closed] ESC/restore  toast.success/error/
                                  gated by prefers-reduced-motion (Base UI)  warning/info/promise

   ROOT LAYOUT (src/app/layout.tsx) provider chain:
   NextIntlClientProvider > ThemeProvider > Session > ToastProvider(+Toaster) > children
   (ToastProvider innermost OR just inside Session; intl stays outermost so toast strings translate)
```

### Recommended Project Structure
```
src/
├── components/
│   ├── _lib/
│   │   └── cn.ts                  # clsx + tailwind-merge (D-08; or src/services/cn.ts)
│   ├── button/
│   │   ├── button.tsx            # "use client"; ref-as-prop; render-prop polymorphism
│   │   ├── button.variants.ts    # cva(variant, size) — color via --ui-* layer
│   │   └── index.ts              # re-export Button (+ ButtonProps type)
│   ├── link/                     # wraps next/link; shares variant layer
│   ├── card/                     # flat: Card, CardHeader, CardContent, CardFooter (Server)
│   ├── table/                    # flat head/body/row/cell; composes Pagination
│   ├── modal/ dialog/ sheet/ popover/   # "use client"; wrap Base UI Dialog/Popover
│   ├── tooltip/ menu/ tabs/ pagination/ # "use client"
│   ├── spinner/ skeleton/ alert/ badge/ empty-state/ kbd/ avatar/ breadcrumb/  # Server
│   └── icon/                     # OPTIONAL thin wrapper that RECEIVES an icon component (D-24)
├── modules/
│   └── toast/                    # 5th infra module (already in eslint infra list)
│       ├── store/toast.ts        # createToastStore + ToastStoreContext (Zustand, D-14)
│       ├── components/
│       │   ├── toast-provider.tsx   # useState(()=>createToastStore()); renders <Toaster/>
│       │   └── toaster.tsx          # portaled aria-live region; renders queued toasts
│       ├── hooks/use-toast.ts    # use(Context) + throw if null; returns toast.* API (D-13)
│       ├── constants/toast.ts    # defaults: position, max visible, durations (D-15)
│       ├── types/toast.ts        # Toast, ToastType, ToastOptions
│       └── index.ts              # barrel: ToastProvider, useToast, types
└── app/
    ├── globals.scss              # EXTEND @theme inline (D-23)
    ├── layout.tsx                # mount ToastProvider in provider chain
    └── (dev)/showcase/page.tsx   # dev-only matrix route (route group)
```

### Pattern 1: CVA + CSS-var color axis (D-07, D-09, D-10) — THE audit-critical mold

**What:** Each primitive's `cva()` defines only `variant` + `size` (+ base). The `color` prop is NOT a cva variant — it sets a small set of per-instance CSS custom props that every `variant` consumes. This is what keeps ~4 variants × ~5 colors LINEAR (9 definitions) instead of 20 `compoundVariants`.

**When to use:** Every primitive that has the `color` axis (Button, Link, Alert, Badge, and toast types).

```css
/* Source: globals.scss @theme inline — add per-variant semantic vars (D-09).
   Names are planner's discretion; --ui-* shown per UI-SPEC. */
@theme inline {
  /* per-variant color slots — default to primary; color prop overrides via utility/style */
  --ui-bg: var(--color-primary);
  --ui-fg: var(--color-primary-foreground);
  --ui-border: var(--color-primary);
  --ui-ring: var(--color-ring);
}
```

```ts
// Source: button.variants.ts — CVA defines variant + size ONLY (D-09).
// color flows through --ui-* set by a data-attr / inline style on the root.
import { cva, type VariantProps } from "class-variance-authority";

export const buttonVariants = cva(
  // base: focus-visible ring via --color-ring (D-20), touch target, motion transition
  "inline-flex items-center justify-center gap-[--spacing-xs] rounded-[--radius-md] " +
    "font-[--font-weight-medium] transition-colors duration-[--duration-fast] ease-[--ease-standard] " +
    "outline-none focus-visible:ring-2 focus-visible:ring-[--color-ring] " +
    "disabled:opacity-50 disabled:pointer-events-none motion-reduce:transition-none",
  {
    variants: {
      variant: {
        solid: "bg-[--ui-bg] text-[--ui-fg]",
        outline: "border border-[--ui-border] text-[--ui-bg] bg-transparent",
        soft: "bg-[--ui-bg]/15 text-[--ui-bg]",
        text: "text-[--ui-bg] bg-transparent",
      },
      size: {
        sm: "min-h-[44px] px-[--spacing-sm] text-[--text-label]",   // 44px hit area (WCAG 2.5.8)
        md: "min-h-[44px] px-[--spacing-md] text-[--text-label]",
        lg: "min-h-[48px] px-[--spacing-lg] text-[--text-body]",
      },
    },
    defaultVariants: { variant: "solid", size: "md" },
  },
);

export type ButtonVariants = VariantProps<typeof buttonVariants>;
```

> The `color` prop is applied by mapping it to a class that re-points `--ui-*` (e.g. a `color-danger` class block in globals.scss that sets `--ui-bg: var(--color-danger); --ui-fg: var(--color-danger-foreground); …`). This keeps cva tiny and the cross linear. The exact mechanism (utility class vs `style` object vs `data-color` attribute selector) is planner's discretion under D-09. `[CITED: tailwindcss.com/docs/theme — @theme inline resolves to the referenced value, so utilities like bg-[--ui-bg] read the live var]`

### Pattern 2: Overlay wrapper + CSS animation off Base UI `data-*` (D-01, D-04, D-05)

**What:** Wrap Base UI parts behind `@/components/modal` (etc.). Base UI owns focus-trap/ESC/click-outside/focus-restore and keeps the element mounted until exit animation finishes. The template supplies CSS only.

**When to use:** Modal, Dialog, Sheet (Dialog with side variant), Popover. Tooltip/Menu/Tabs follow the same wrapping principle.

```tsx
// Source: base-ui.com/react/components/dialog + /handbook/animation (verified 2026-06-03)
"use client";
import { Dialog } from "@base-ui/react/dialog";
import { cn } from "@/components/_lib/cn";

export function Modal({ children, ...props }: React.ComponentProps<typeof Dialog.Root>) {
  return <Dialog.Root {...props}>{children}</Dialog.Root>;
}

export function ModalContent({ className, children, ...props }: React.ComponentProps<typeof Dialog.Popup>) {
  return (
    <Dialog.Portal>
      {/* Backdrop + Popup expose data-open / data-closed + data-starting-style / data-ending-style */}
      <Dialog.Backdrop className="fixed inset-0 bg-black/40 transition-opacity duration-[--duration-base] ease-[--ease-standard] data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
      <Dialog.Popup
        className={cn(
          "fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[--radius-lg] bg-[--color-popover] p-[--spacing-lg] shadow-[--shadow-lg]",
          "transition-[transform,opacity] duration-[--duration-base] ease-[--ease-emphasized]",
          "data-[starting-style]:opacity-0 data-[starting-style]:scale-95 data-[ending-style]:opacity-0 data-[ending-style]:scale-95",
          "motion-reduce:transition-none motion-reduce:data-[starting-style]:scale-100",
          className,
        )}
        {...props}
      >
        {children}
      </Dialog.Popup>
    </Dialog.Portal>
  );
}
```

Verified Base UI animation contract `[CITED: base-ui.com/react/handbook/animation]`:
- Components expose `[data-open]` / `[data-closed]` (for `@keyframes`) and `[data-starting-style]` / `[data-ending-style]` (for CSS `transition`, smoothly cancellable mid-flight).
- Base UI **automatically waits for the animation to finish before unmounting** (uses `element.getAnimations()`), so exit animations work with pure CSS — no `motion` needed.
- **`prefers-reduced-motion` is NOT handled automatically** — the template MUST add `motion-reduce:*` variants / `@media (prefers-reduced-motion: reduce)` blocks (D-05). This is the single most-missed gotcha; see Pitfall 3.

### Pattern 3: Flat compound exports (D-18)

```tsx
// Source: card/card.tsx — flat named exports (NO dot-notation), Server Component
import { cn } from "@/components/_lib/cn";

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("rounded-[--radius-lg] border border-[--color-border] bg-[--color-card] text-[--color-card-foreground]", className)} {...props} />;
}
export function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("p-[--spacing-lg]", className)} {...props} />;
}
export function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("px-[--spacing-lg] pb-[--spacing-lg]", className)} {...props} />;
}
export function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex items-center p-[--spacing-lg] pt-0", className)} {...props} />;
}
```
> Flat exports play with tree-shaking, the named-exports-only convention, and RSC (no shared object crossing the server/client boundary). `[CITED: D-18; verified against AGENTS.md named-exports-only]`

### Pattern 4: Link wrapper that preserves typed-routes (UI-02, D-19)

```tsx
// Source: node_modules/next/dist/client/app-dir/link.d.ts (verified 2026-06-03)
"use client";
import NextLink from "next/link";
import { cn } from "@/components/_lib/cn";
import { buttonVariants, type ButtonVariants } from "@/components/button/button.variants";

// ComponentProps<typeof NextLink> carries the SAME href typing Next applies (incl. typed
// routes when typedRoutes is enabled). Do NOT redeclare href as string — that drops typing.
type LinkProps = React.ComponentProps<typeof NextLink> & ButtonVariants & { color?: UiColor };

export function Link({ className, variant, size, color, ...props }: LinkProps) {
  return <NextLink className={cn(buttonVariants({ variant, size }), colorClass(color), className)} {...props} />;
}
```
> **typedRoutes status (verified):** `LayoutProps<"/">`/`PageProps` already work because Next 16 auto-generates `.next/types/routes.d.ts` route types unconditionally. BUT **`typedRoutes: true` is NOT set in `next.config.ts`**, so `next/link`'s `href` is currently typed loosely as `string | UrlObject` (`Url` in link.d.ts), not validated against the `Route` literal union. `ComponentProps<typeof NextLink>` is still the correct way to inherit whatever typing Next applies — it future-proofs the wrapper if the owner enables `typedRoutes`. See Open Question 1. `[VERIFIED: next.config.ts has no typedRoutes; .next/types/routes.d.ts exists]`

### Pattern 5: Loading button without layout shift (D-22)

```tsx
// width preserved: keep label in flow, swap leading icon for spinner, keep dimensions
<button aria-busy={loading} disabled={disabled || loading} className={cn(buttonVariants({ variant, size }), colorClass(color), className)} {...props}>
  {loading ? <Spinner className="size-[1em]" aria-hidden /> : leadingIcon}
  <span>{children}</span>
  {!loading && trailingIcon}
</button>
```
> Spinner is **leading beside** the label (does not replace it), `aria-busy=true`, real `disabled`. Because the label stays rendered and only the leading slot swaps icon↔spinner (same box), width is preserved. `[CITED: D-22]`

### Pattern 6: Custom toast — mirror `session/` Zustand+Context (D-12, D-14)

```ts
// Source: mirror of src/modules/session/store/session.ts (verified pattern)
"use client";
import { createContext } from "react";
import { createStore } from "zustand";
import { nanoid } from "nanoid";  // already a dependency

export type ToastType = "success" | "error" | "warning" | "info";
export type Toast = { id: string; type: ToastType; title?: string; description?: string; duration: number; action?: { label: string; onClick: () => void } };

type ToastState = { toasts: Toast[] };
type ToastActions = {
  add: (t: Omit<Toast, "id">) => string;
  dismiss: (id: string) => void;
};

export const createToastStore = () =>
  createStore<ToastState & ToastActions>()((set, get) => ({
    toasts: [],
    add: (t) => {
      const id = nanoid();
      set({ toasts: [...get().toasts, { ...t, id }] });
      return id;
    },
    dismiss: (id) => set({ toasts: get().toasts.filter((x) => x.id !== id) }),
  }));

export type ToastStore = ReturnType<typeof createToastStore>;
export const ToastStoreContext = createContext<ToastStore | null>(null);
```
```ts
// Source: hooks/use-toast.ts — mirror of use-auth/use-theme; returns the toast.* API (D-13)
"use client";
import { use } from "react";
import { useStore } from "zustand";
import { ToastStoreContext } from "../store/toast";

export function useToast() {
  const store = use(ToastStoreContext);
  if (!store) throw new Error("useToast must be used within a ToastProvider");
  const add = useStore(store, (s) => s.add);
  const dismiss = useStore(store, (s) => s.dismiss);

  const base = (opts) => add({ duration: opts.duration ?? 4000, ...opts });
  return Object.assign(base, {
    success: (msg: string, o = {}) => add({ type: "success", title: msg, duration: 4000, ...o }),
    error: (msg: string, o = {}) => add({ type: "error", title: msg, duration: Infinity, ...o }), // sticky (D-15)
    warning: (msg: string, o = {}) => add({ type: "warning", title: msg, duration: 4000, ...o }),
    info: (msg: string, o = {}) => add({ type: "info", title: msg, duration: 4000, ...o }),
    dismiss,
    promise: async <T,>(p: Promise<T>, m: { loading: string; success: string; error: string }) => {
      const id = add({ type: "info", title: m.loading, duration: Infinity });
      try { const r = await p; dismiss(id); add({ type: "success", title: m.success, duration: 4000 }); return r; }
      catch (e) { dismiss(id); add({ type: "error", title: m.error, duration: Infinity }); throw e; }
    },
  });
}
```
> `<Toaster/>` (in `toaster.tsx`) reads the store via the same Context, renders an `aria-live` region (polite for success/info, assertive for error), portals to `document.body`, applies CSS slide+fade off a `data-state` attr you set, caps visible to 3 (D-15), and runs the auto-dismiss timer with pause-on-hover. `<ToastProvider>` uses `useState(() => createToastStore())` (NOT `useRef` — React 19 / React Compiler `react-hooks/refs` rule; verified in modules/AGENTS.md line 183).

### Pattern 7: `cn` helper (D-08)

```ts
// Source: standard clsx + tailwind-merge composition
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```
> If any custom utility names from `@theme inline` (e.g. `rounded-[--radius-md]` arbitrary values) ever conflict-merge incorrectly, extend with `extendTailwindMerge`. Arbitrary-value utilities (`bg-[--ui-bg]`) are recognized by tailwind-merge v3 out of the box; named theme utilities (`rounded-md`) are too. Only NON-standard custom utility *prefixes* would need `extendTailwindMerge`. `[CITED: github.com/dcastil/tailwind-merge]`

### Anti-Patterns to Avoid
- **Importing Base UI directly from a consumer/page** — always behind `@/components/*` (D-01). The only place `@base-ui/react/*` is imported is inside a `src/components/<name>/` file.
- **`compoundVariants` for variant×color** — explicitly rejected (D-09). Use the `--ui-*` CSS-var layer.
- **`<Card.Header>` dot-notation** — use flat `CardHeader` (D-18).
- **A monolithic `@/components/index.ts` barrel** — breaks tree-shaking; import by sub-path (D-17).
- **Dynamic `iconMap[name]` lookup** — pulls all ~1500 lucide icons into the bundle (D-24).
- **`useRef` to lazily create the Zustand store** — violates `react-hooks/refs` under React 19/React Compiler; use `useState(() => createStore())` (modules/AGENTS.md).
- **`"use client"` on presentational primitives** — Card/Badge/etc. stay Server Components (D-21).
- **`suppressHydrationWarning` on `<html>`/`<body>`** to silence overlay/portal mismatches — forbidden by project memory; find the structural fix.
- **Forgetting `prefers-reduced-motion`** — Base UI does NOT degrade motion automatically (D-05; Pitfall 3).

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Focus-trap, ESC, click-outside, focus-restore, ARIA wiring for overlays | Custom dialog/popover behavior | Base UI `Dialog` / `Popover` | Dozens of edge cases (scroll lock, nested overlays, focus sentinels, inert background). Base UI owns it (D-01). |
| Menu keyboard nav (arrow keys, typeahead, roving tabindex) | Custom dropdown | Base UI `Menu` | WAI-ARIA menu pattern is notoriously fiddly. |
| Tooltip hover/focus delay + collision | Custom tooltip | Base UI `Tooltip` | Positioning + delay groups + a11y. |
| Tabs roving focus + panel association | Custom tabs | Base UI `Tabs` | ARIA tablist correctness. |
| Class conflict resolution | String concatenation | `tailwind-merge` (via `cn`) | Consumer `className` override must win deterministically (D-20). |
| Variant→class mapping | `if/else` class strings | `cva()` | Type-safe, auditable, the locked standard (D-07). |
| Exit animations (mount until anim done) | `setTimeout` unmount hacks | Base UI's built-in `getAnimations()` wait | Base UI keeps the node mounted until CSS animation finishes (D-04). |
| Unique toast IDs | `Date.now()` / counters | `nanoid()` (already a dep) | Collision-safe; already in the stack. |

**Key insight:** The behavior-complex primitives are exactly where hand-rolling produces subtle a11y/focus bugs that fail "looks like the owner wrote it." Base UI behind a thin wrapper is the audit-safe choice. The only thing the template hand-builds is the **toast** — and that is a deliberate, owner-locked choice (D-12/D-14), not an oversight (despite Base UI offering one).

---

## Common Pitfalls

### Pitfall 1: Using the wrong Base UI package name
**What goes wrong:** Installing `@base-ui-components/react` (the RC package) gets you `1.0.0-rc.0`, frozen since 2025-12-11 — stale, pre-stable.
**Why it happens:** Training data and old tutorials reference the RC package name.
**How to avoid:** Install **`@base-ui/react`** (the v1 stable package). `[VERIFIED: npm view both packages 2026-06-03]`
**Warning signs:** Version resolves to `1.0.0-rc.0`; imports from `@base-ui-components/react`.

### Pitfall 2: Wrong tailwind-merge major for Tailwind 4
**What goes wrong:** tailwind-merge v2.x targets Tailwind v3 class syntax; pairing it with Tailwind 4 mis-merges classes silently.
**Why it happens:** v2 is still widely installed in older projects.
**How to avoid:** Pin **tailwind-merge ≥3** (3.6.0). Installed Tailwind is 4.2.4 → within v3's 4.0–4.3 support window. `[VERIFIED: github.com/dcastil/tailwind-merge discussion #468]`
**Warning signs:** Conflicting Tailwind 4 utilities both surviving a `cn()` merge.

### Pitfall 3: Assuming Base UI handles `prefers-reduced-motion`
**What goes wrong:** Animations play full-strength for users who requested reduced motion → fails D-05 and WCAG.
**Why it happens:** Base UI's animation docs cover `data-*` attrs but say nothing about reduced motion — because it does NOT handle it.
**How to avoid:** Add `motion-reduce:*` Tailwind variants (or a global `@media (prefers-color-scheme: reduce)` block in `globals.scss`) that zero out transitions/animations. Define motion tokens such that reduced-motion collapses durations to `0ms`.
**Warning signs:** Overlays still slide/scale under OS "reduce motion." `[CITED: base-ui.com/react/handbook/animation — no reduced-motion mention]`

### Pitfall 4: `@theme` vs `@theme inline` for derived tokens
**What goes wrong:** Using bare `@theme` for tokens that reference other vars (`--ui-bg: var(--color-primary)`) makes the utility emit `var(--ui-bg)` and resolve in the WRONG scope when the var is re-pointed on a child — fallback values trigger instead of the intended color.
**Why it happens:** The two directives differ subtly.
**How to avoid:** Keep using **`@theme inline`** (the current `globals.scss` already does). `inline` makes utilities emit the resolved value, so re-pointing `--ui-*` on a `color-danger` element works. `[CITED: tailwindcss.com/docs/theme]`
**Warning signs:** `color="danger"` button still renders primary colors.

### Pitfall 5: Dragging client-only imports into Server Components
**What goes wrong:** A presentational primitive (Card) imports something from a `"use client"` module (or Base UI) and silently forces a client boundary, bloating the bundle (violates D-21 + "always lightweight").
**Why it happens:** Shared variant files or icon wrappers accidentally pull client code.
**How to avoid:** Keep `button.variants.ts` (pure CVA, no `"use client"`) importable by Server Components. CVA + `cn` are pure functions and safe in Server Components — verified: a Server Component importing CVA/cn does NOT become a client component. `[CITED: node_modules/.../use-client.md — "use client" is the boundary; pure imports don't cross it]`
**Warning signs:** `Card` appears in the client bundle; `lucide-react` icon import forces client.

### Pitfall 6: Redeclaring `Link` `href` as `string`
**What goes wrong:** Typed-route safety is lost; consumers can pass invalid routes.
**How to avoid:** Use `React.ComponentProps<typeof NextLink>` and never redeclare `href`. `[VERIFIED: link.d.ts]`

---

## Code Examples

(See Architecture Patterns 1–7 above — all examples are sourced from verified docs/codebase patterns.)

### Base UI component → primitive mapping (verified subpath exports)
`[VERIFIED: npm view @base-ui/react@1.5.0 exports]`
| Our primitive | Base UI subpath | Notes |
|---------------|-----------------|-------|
| Modal / Dialog | `@base-ui/react/dialog` | confirm/cancel layout = two `Dialog.Close`/action buttons |
| Sheet | `@base-ui/react/dialog` (side-anchored) OR `@base-ui/react/drawer` | **Base UI v1.5 has a dedicated `./drawer`** — planner picks Dialog+side-CSS vs Drawer |
| Popover | `@base-ui/react/popover` | |
| Tooltip | `@base-ui/react/tooltip` | hover/focus, ESC |
| Menu / Dropdown | `@base-ui/react/menu` | arrow-key nav, focus-trap |
| Tabs | `@base-ui/react/tabs` | active underline = accent |
| Avatar | `@base-ui/react/avatar` | optional — image + fallback initials (D-21 lists Avatar as Server; Base UI Avatar is client. **Decide: use Base UI Avatar (client) or hand-roll img+fallback (server)**. Recommend hand-roll img+initials to keep it a Server Component per D-21.) |
| Toast | `@base-ui/react/toast` (**EXISTS — NOT used per D-12/D-14**) | custom Zustand build instead |

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `@base-ui-components/react` (RC) | `@base-ui/react` (stable v1) | v1.0.0, 2025-12-11 | Use the new package name; RC is frozen. |
| `forwardRef` for ref forwarding | `ref` as a normal prop | React 19 | All primitives take `ref` directly (D-20); no `forwardRef`. |
| Manual `useMemo`/`useCallback` | React Compiler auto-memoization | Next 16 `reactCompiler: true` | Don't hand-wire memoization; it's automatic and works with Base UI. |
| `useRef`-lazy store init | `useState(() => createStore())` | React 19 / React Compiler | `react-hooks/refs` flags ref reads in render (modules/AGENTS.md). |
| tailwind-merge v2 (TW3) | tailwind-merge v3 (TW4) | tailwind-merge v3.0 | Required for Tailwind 4 class recognition. |
| `tailwind.config.js` theme | `@theme inline` in CSS | Tailwind 4 | Tokens live in `globals.scss`; NO config file (AGENTS.md). |
| Imperative toast singleton (sonner style) | Context+Provider+Zustand | D-12/D-14 (owner choice) | Convention-consistent with session/theme modules. |

**Deprecated/outdated:**
- `@base-ui-components/react` package name (use `@base-ui/react`).
- `forwardRef` (React 19 — `ref` is a prop).
- `tailwind.config.{js,ts}` (Tailwind 4 is CSS-first).

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Honoring D-12/D-14 (custom Zustand toast) is the right call **even though Base UI v1.5 ships a complete Toast primitive** (`createToastManager`/`useToastManager`/`promise()`/swipe/stacking). The owner explicitly chose convention over idiom (D-12), so a custom build is correct — but the planner/discuss-phase should confirm now that a maintained, swipe-capable Base UI toast exists. | Summary, Standard Stack, Pattern 6, Open Q2 | If the owner would have preferred the built-in toast (less code, swipe for free, maintained), the custom build is wasted effort and a maintenance liability. Low likelihood (D-12 is explicit) but high-value to confirm. |
| A2 | Placeholder token values in Pattern 1/2 (`--radius-md` 8px, `--duration-base` 200ms, etc.) match the UI-SPEC's suggested values. Actual values are planner's discretion (D-23). | Patterns, Token Families | None structural — values are swappable by design. |
| A3 | `extendTailwindMerge` is NOT needed because all custom styling uses arbitrary-value utilities (`bg-[--ui-bg]`, `rounded-[--radius-md]`) which tailwind-merge v3 recognizes natively. Only NEW custom utility *prefixes* would require it. | Pattern 7 | If the planner introduces non-arbitrary custom utility prefixes, conflict-merging could misbehave; mitigated by preferring arbitrary-value syntax. |

---

## Open Questions

1. **Enable `typedRoutes: true`?**
   - What we know: `next.config.ts` does NOT set `typedRoutes`. Route-component prop types (`LayoutProps`/`PageProps`) are auto-generated regardless, but `next/link` `href` is currently typed loosely (`string | UrlObject`), NOT validated against the `Route` literal union.
   - What's unclear: UI-02 says "preserves typed-routes" — but typed routes for `href` are not actually on today.
   - Recommendation: Build `Link` with `ComponentProps<typeof NextLink>` (correct either way). Flag to the owner that turning ON `typedRoutes: true` would make UI-02's "typed-routes" literally true. Cheap to enable; planner should propose it (small config change + ensure `.next/types` in tsconfig `include`, which it already is).

2. **Custom toast vs Base UI Toast (ties to A1).**
   - What we know: D-12/D-14 lock a custom Zustand+Context toast; Base UI v1.5 ships a full toast primitive.
   - What's unclear: whether the owner knew Base UI now has a toast when locking D-12 (the UI-SPEC asserted Base UI has none).
   - Recommendation: Proceed with the custom build per locked decisions, but surface the new fact to discuss-phase for an explicit confirm. The custom build is straightforward (Pattern 6) and convention-consistent — honoring the lock is the safe default.

3. **Sheet: Base UI `Dialog` (side variant) vs new `Drawer` primitive.**
   - What we know: Base UI v1.5 has both `./dialog` and a dedicated `./drawer`.
   - Recommendation: Planner decides. `Drawer` may give swipe/edge behavior for free; `Dialog`+side-CSS keeps fewer concepts. Either is fine — wrap behind `@/components/sheet`.

4. **Avatar: Base UI Avatar (client) vs hand-rolled img+initials (server).**
   - D-21 lists Avatar as a Server Component, but Base UI Avatar is a client component.
   - Recommendation: Hand-roll `Avatar` as `<img>` + fallback initials to keep it a Server Component (D-21, "always lightweight"). Base UI Avatar only adds value for load-state orchestration, which is optional here.

5. **Typography weight cap (UI-SPEC Dimension 4 FLAG).**
   - Recommendation: Sanction 500 as a documented third weight for dense control labels (Button/Label/Badge/Kbd), OR collapse to strict 400/600. Lean toward 400/500/600 (modern control UIs need the mid weight); document rationale in AGENTS.md Theming.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Bun | install + dev | ✓ | (bun.lock present) | — |
| Next.js | framework | ✓ | 16.2.6 | — |
| React / React DOM | runtime | ✓ | 19.2.4 | — |
| Tailwind CSS | styling | ✓ | 4.2.4 (installed) | — |
| Sass | `.scss` pipeline | ✓ | ^1.100.0 (devDep) | — |
| `nanoid` | toast IDs | ✓ | ^5 (existing dep) | crypto.randomUUID |
| `@base-ui/react` | overlays/nav | ✗ (to install) | 1.5.0 | none — D-01 mandates it |
| `class-variance-authority` | variants | ✗ (to install) | 0.7.1 | none — D-07 |
| `clsx` + `tailwind-merge` | `cn` | ✗ (to install) | 2.1.1 / 3.6.0 | none — D-08 |
| `lucide-react` | icons | ✗ (to install) | 1.17.0 | none — D-24 |
| `motion` | rich gestures (optional) | ✗ (to install) | 12.40.0 | CSS-only baseline already covers overlay/toast |

**Missing dependencies with no fallback:** the 5 core libs above are first-time installs but are the locked stack — `bun add` resolves them (Internet-available registry verified 2026-06-03).
**Missing dependencies with fallback:** `motion` is install-now-but-not-baseline; the overlay/toast baseline works with zero extra deps via CSS.

---

## Validation Architecture

> nyquist_validation = true in `.planning/config.json`. Section required.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | **None installed** — no jest/vitest/@testing-library/playwright in package.json. Per AGENTS.md, test tooling is intentionally out of scope; **automated primitive testing is Phase 10**. |
| Config file | none — see Wave 0 |
| Quick run command | `bun lint` (ESLint, incl. eslint-plugin-boundaries) + `bunx tsc --noEmit` (type check) |
| Full suite command | `bun lint && bunx tsc --noEmit && bun run build` |

> Because Phase 10 owns testing and no runner exists, Phase 6 validation is **build/type/lint + manual showcase verification**, not unit tests. The Nyquist contracts below are verifiable via TypeScript types, lint boundaries, build success, and the dev showcase (variant×color×size×state in light+dark). Do NOT install a test runner this phase (it would contradict the deferred-to-Phase-10 decision) unless the planner explicitly escalates.

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| UI-01 | Button renders all variant×color×size×state combos legibly | manual (showcase) + visual | render `(dev)/showcase` in light+dark | ❌ Wave 0 (showcase route) |
| UI-01 | `buttonVariants` is type-safe (variant/size/color props) | type | `bunx tsc --noEmit` | ✅ (tsc configured) |
| UI-02 | `Link` href stays typed via `ComponentProps<typeof NextLink>` | type | `bunx tsc --noEmit` | ✅ |
| UI-05 | Overlay focus-trap / ESC / click-outside / focus-restore | manual | open/close in showcase, keyboard-only | ❌ Wave 0 (showcase) |
| UI-05 | Overlay exit animation + reduced-motion degrade | manual | toggle OS reduce-motion; observe showcase | ❌ Wave 0 |
| UI-06 | `useToast()` throws when used outside `<ToastProvider>` | manual/type | render a component without provider | ❌ Wave 0 |
| UI-06 | toast.success/error/warning/info/promise/dismiss enqueue correctly | manual (showcase) | fire each in showcase | ❌ Wave 0 |
| UI-07/08/09 | Compound flat exports + color axis render | manual (showcase) + type | showcase + `tsc` | ❌ Wave 0 |
| D-17/D-21 | No global barrel; presentational stay Server (no client import leak) | lint/build | `bun lint` (boundaries) + `bun run build` (check client bundle) | ✅ |
| D-11 | toast module respects infra boundaries | lint | `bun lint` (eslint-plugin-boundaries) | ✅ (toast already in infra list) |

### Sampling Rate
- **Per task commit:** `bun lint && bunx tsc --noEmit`
- **Per wave merge:** `bun run build` (catches RSC/client boundary leaks + Tailwind utility-generation failures)
- **Phase gate:** Full build green + manual showcase walkthrough (all primitives, both themes, reduced-motion) before `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] `src/app/(dev)/showcase/page.tsx` — the verification surface for UI-01/05/06/07/08/09 (variant×color×size×state in light+dark). This IS the primary manual-validation artifact; build it early.
- [ ] No test runner install (intentional — Phase 10). If the planner wants any automated assertion this phase, the lightest path is `bunx tsc --noEmit` type-level contracts (already available) — no new dep.

---

## Security Domain

> security_enforcement = true, ASVS level 1, block_on = high.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | Phase 6 is presentational UI; no auth. |
| V3 Session Management | no | No sessions touched. |
| V4 Access Control | no | No server access control in primitives. |
| V5 Input Validation / Output Encoding | **yes (low)** | Toast/EmptyState/Alert render text. React escapes by default — NEVER use `dangerouslySetInnerHTML` for toast/alert/tooltip content. i18n keys resolve to plain strings via `useTranslations()`. |
| V6 Cryptography | no | None. |
| V7 Error Handling | yes (indirect) | `toast.promise` error branch must show an i18n generic message (`ui.error.generic`), never leak raw `Exception` internals/codes to the user (consistent with masking discipline in AGENTS.md Observability). |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| XSS via injected toast/alert/tooltip content | Tampering / Info disclosure | Render as React children (auto-escaped); forbid `dangerouslySetInnerHTML` in primitives. Action labels are i18n keys, not raw HTML. |
| Leaking server error internals through `toast.error` / Alert | Info disclosure | Show i18n generic copy; the real code goes to `Logger.onLog`/`Exception.onReport`, not the toast (AGENTS.md). |
| Clickjacking via custom overlays | Tampering | Base UI Dialog uses backdrop + inert background + focus-trap; do not disable the backdrop/portal. |
| Icon-only controls without label | (a11y, not security) | Require `aria-label` (i18n key) on icon-only buttons/close — already in the a11y contract. |

> Phase 6 is low security surface (no data flow, no auth, client-side presentational). The only real controls are output-encoding hygiene (no raw HTML in primitives) and not leaking error internals through user-visible feedback.

---

## Sources

### Primary (HIGH confidence)
- `npm view @base-ui/react version dist-tags peerDependencies peerDependenciesMeta exports` — v1.5.0 stable, react ^17||^18||^19, date-fns optional, per-component subpath exports incl. `./toast`, `./drawer`, `./avatar`.
- `npm view @base-ui-components/react version` — frozen `1.0.0-rc.0` (do not use).
- `npm view class-variance-authority|clsx|tailwind-merge|lucide-react|motion version peerDependencies` — 0.7.1 / 2.1.1 / 3.6.0 / 1.17.0 / 12.40.0.
- `node_modules/next/dist/client/app-dir/link.d.ts` — `LinkProps` / `Url` typing; `ref` as prop.
- `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/typedRoutes.md` + `.../05-typescript.md` — typed routes are opt-in via `typedRoutes: true` (not enabled here).
- `node_modules/next/dist/docs/01-app/03-api-reference/01-directives/use-client.md` — `"use client"` boundary semantics (pure imports don't cross).
- `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route-groups.md` — `(dev)` route group for showcase.
- `node_modules/tailwindcss/package.json` — installed Tailwind 4.2.4.
- Codebase: `src/modules/theme/*`, `src/modules/session/components/session-provider.tsx` + `store/session.ts`, `src/modules/AGENTS.md` (useState-not-useRef), `eslint.config.mjs` (toast already in infra list), `src/app/globals.scss`, `src/app/layout.tsx`.

### Secondary (MEDIUM confidence — official docs via WebFetch/WebSearch)
- base-ui.com/react/components/toast — confirms Base UI ships a full Toast (manager/promise/swipe/stacking/data-attrs).
- base-ui.com/react/handbook/animation — `data-open`/`data-closed`/`data-starting-style`/`data-ending-style`; auto-wait-before-unmount; **no automatic reduced-motion**.
- base-ui.com/react/handbook/styling — className/data-attr/CSS-var/style styling; render-prop polymorphism.
- tailwindcss.com/docs/theme — `@theme` namespaces generate utilities; `@theme inline` resolves to value; motion tokens via `--ease-*`/`--animate-*`.
- github.com/dcastil/tailwind-merge (discussion #468) — tailwind-merge v3 ↔ Tailwind v4 (4.0–4.3).

### Tertiary (LOW confidence — to re-verify at plan time)
- Exact Base UI per-component prop surfaces (Dialog/Popover/Menu/Tooltip/Tabs sub-component names) — confirm against base-ui.com per primitive during planning (subpath exports verified; full API per component not exhaustively read).

---

## Metadata

**Confidence breakdown:**
- Standard stack (versions/peers): **HIGH** — all version-verified against the live npm registry 2026-06-03; D-03 blocking question fully resolved.
- Architecture (patterns/boundaries): **HIGH** — mirrors verified existing modules; Next 16 boundary/typed-route behavior read from installed docs.
- Base UI per-component API detail: **MEDIUM** — subpath exports + animation/styling contract verified; individual component prop tables to confirm at plan time.
- Toast decision (custom vs built-in): **HIGH on the fact** (Base UI has a toast), **MEDIUM on the judgment** (honoring D-12/D-14) — flagged as A1/Open Q2 for explicit confirm.
- Pitfalls: **HIGH** — each tied to a verified source.

**Research date:** 2026-06-03
**Valid until:** ~2026-07-03 (30 days; Base UI is active — re-check `@base-ui/react` version at plan time. Frozen app stack reduces churn risk.)
