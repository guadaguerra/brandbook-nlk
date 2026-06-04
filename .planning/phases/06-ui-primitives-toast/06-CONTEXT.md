# Phase 6: UI Primitives & Toast - Context

**Gathered:** 2026-06-03
**Status:** Ready for planning

<domain>
## Phase Boundary

El template entrega los **building blocks de UI sin estado de form** (Button, Link, overlays, feedback, navigation) + un **sistema de toast** accionable desde cualquier client component, theme-aware en light/dark, con un look-and-feel **moderno y pulido** (no minimalista). Es greenfield: `src/components/` y `src/hooks/` están vacíos hoy.

**Cross-cutting (señal del dueño):** la apuesta es un diseño **moderno**, con motion y estados ricos — no un set "simple". A la vez, prioridad transversal: **desarrollo siempre liviano** (bundle/JS al mínimo necesario).

**In scope (UI-01, UI-02, UI-05, UI-06, UI-07, UI-08, UI-09):**
- `Button` (variant solid/outline/soft/text × color primary/secondary/success/warning/danger × size sm/md/lg, estados disabled+loading) — UI-01
- `Link` con las mismas variantes, integrado con `next/link` sin perder typed-routes — UI-02
- Overlays: `Modal`, `Dialog`, `Sheet`, `Popover` (focus-trap, ESC, click-outside, restauración de foco, animaciones) — UI-05
- `Toast`: módulo `src/modules/toast/` con `useToast()` + `<Toaster/>` montado en root layout; tipos success/error/warning/info — UI-06
- `Card` (header/content/footer) y `Table` (head/body/row/cell + paginable) — UI-07
- Visual-feedback: `Spinner`, `Skeleton`, `Alert`, `Badge`, `EmptyState`, `Kbd` — UI-08
- Navigation: `Tabs`, `Breadcrumb`, `Pagination`, `Avatar`, `Tooltip`, `Menu`/`Dropdown` — UI-09
- Nuevas familias de tokens en `globals.scss` `@theme inline`: radii + spacing + typography + motion (placeholder-style)
- Helper `cn` (clsx + tailwind-merge) — no existe aún
- Ruta **showcase dev-only** que renderiza todas las combinaciones variant×estado en light/dark

**Out of scope:**
- Form fields (`Input`/`Textarea`/`Select`/`Checkbox`/`Radio`) y composición (`FormField`/`FormLabel`/...) — UI-03/UI-04 son **Fase 7**
- Montaje real de primitives en flujos/páginas reales (topbar, /settings, dashboard) — **Fase 9**
- Galería con drag-and-drop / gestures avanzados del dueño (usa `motion`) — fuera de los primitives de esta fase
- Testing automatizado de los primitives — **Fase 10**
- Paleta oklch concreta — sigue placeholder (Fase 4); esta fase solo agrega las familias de tokens no-color

</domain>

<decisions>
## Implementation Decisions

### Fundación de comportamiento (overlays)

- **D-01:** Los overlays y primitives con comportamiento complejo (Modal/Dialog/Sheet/Popover/Tooltip/Menu/Dropdown/Tabs) se construyen sobre **Base UI** (`@base-ui-components/react`) como motor headless, **SIEMPRE envuelto detrás de nuestros componentes `@/components/*`**. El consumidor NUNCA importa Base UI directamente — mismo patrón de "lock-in contenido detrás de adapter" que el template ya usa para email/upload. El lock-in queda en un solo lugar reemplazable.
- **D-02:** Razón de Base UI sobre alternativas: equipos de Radix + MUI, sucesor moderno, soporte React 19 first-class, desarrollo activo 2025-2026, mejor apuesta de mantenimiento. Descartados: Radix (ritmo desacelerado + fricción React 19), react-aria (más pesada/opinada), Ark (menos adopción en Next puro).
- **D-03:** **Researcher MUST verificar compat exacta de Base UI con React 19.2.4 + Next 16.2.6 (App Router, React Compiler `reactCompiler: true`)** antes de planear: versión estable, peer deps, SSR/RSC behavior, y si juega bien con el React Compiler. Si hay incompatibilidad dura, escalar al dueño antes de cambiar de lib.

### Motion / animaciones

- **D-04:** Estrategia canónica de Fase 6 = **CSS-first**: keyframes/transitions disparados por los atributos `data-*` de estado que Base UI ya expone (open/closed/etc.). Base UI maneja el mount/unmount para animar la salida. Cero deps para el baseline.
- **D-05:** Las duraciones/easings viven como **motion tokens** en `globals.scss` `@theme inline` (ver D-23). Respetar `prefers-reduced-motion` (degradar a sin animación).
- **D-06:** **`motion`** (sucesor de framer-motion) queda **sancionado como dependencia disponible** para interacciones ricas puntuales (gestures, swipe, drag-and-drop), siempre envuelto detrás de componentes. La baseline de overlay/toast **NO depende de `motion`** — se anima con CSS. (El dueño lo usa hoy en una galería con drag-and-drop fuera de scope de esta fase.)

### Sistema de variantes (styling layer)

- **D-07:** Variantes con **CVA** (`class-variance-authority`) + helper **`cn`** (`clsx` + `tailwind-merge`). Estándar de facto, diminuto, auditable. Cada primitive define su `xxxVariants = cva(...)`.
- **D-08:** **`cn` no existe aún** — crearlo. Ubicación a criterio del planner (`src/components/_lib/cn.ts` o `src/services/`), pero debe ser un único helper compartido por todos los primitives.
- **D-09:** **Cruce variant × color resuelto vía CSS vars, no compoundVariants.** El prop `color` (primary/secondary/success/warning/danger) mapea a un set chico de CSS custom props semánticas (ej. `--ui-bg`, `--ui-fg`, `--ui-border`, `--ui-ring`) apuntando al token oklch correcto; el prop `variant` (solid/outline/soft/text) consume esas vars. Resultado: ~4 variants + ~5 colors definidos linealmente en vez de 20 combos. Escala lineal a cualquier color/variant nuevo. Aprovecha los tokens oklch existentes (Fase 4).
- **D-10:** Dos ejes son **props separadas** (`variant` y `color`), no fusionadas en un solo prop — así lo pide UI-01 explícitamente.

### Toast (UI-06)

- **D-11:** Módulo `src/modules/toast/` (5to módulo de infra; agregar a la lista `infra` en `eslint.config.mjs` `boundaries/elements` ANTES del catch-all domain). Estructura mirror de `theme`/`session`/`intl`: `components/`, `hooks/`, `constants/`, `types/`, barrel `index.ts`.
- **D-12:** **Context + Provider estándar** (NO singleton vanilla-store). `<ToastProvider>` (mirror de `<ThemeProvider>`/`<Session>`) montado en root layout, renderiza `<Toaster/>`; `useToast()` consume vía Context y valida non-null (`<useToast> must be used within <ToastProvider>`). El dueño priorizó **consistencia con la convención per-módulo** sobre el patrón imperativo. El requisito "sin que el consumidor monte provider" se cumple porque el root layout ya lo monta — el consumidor solo llama `useToast()`. Se resigna conscientemente disparar toasts desde código no-React (no es requisito).
- **D-13:** API de `useToast()`: objeto con **métodos por tipo + base + promise**: `toast.success(msg)`, `toast.error(msg)`, `toast.warning()`, `toast.info()`, base `toast({ type, title, description, action, duration })`, `toast.dismiss(id)`, y **`toast.promise(p, { loading, success, error })`** para flujos async. El `toast.promise` encaja con Fase 7 (forms) y Fase 8 (auth).
- **D-14:** Internamente el toast usa Zustand (createStore + Context, patrón del template). El estado mantiene la cola de toasts; cada toast tiene id, type, contenido, duración, action opcional.

### Toast UX defaults (Claude's discretion — todos configurables)

- **D-15:** Defaults a criterio del planner, todos overrideables en `<Toaster/>` y per-toast. Recomendación registrada: posición bottom-right en desktop / top full-width en mobile; máximo 3 visibles con apilado/colapso; auto-dismiss ~4s; los `error` quedan sticky hasta cerrar; botón de acción opcional + cerrar (X); pausa al hover; swipe-to-dismiss diferido (o vía `motion` si se materializa). Estilo sonner moderno.

### Estructura de componentes

- **D-16:** **Folder-per-primitive**: `src/components/button/` con `button.tsx` + `button.variants.ts` (CVA) + sub-partes co-locadas. Cada folder con su `index.ts` que re-exporta. Escala bien con multi-parte (Card, Table, Menu) y co-loca variantes.
- **D-17:** **Import por sub-path** (`@/components/button`), **sin barrel monolítico de `@/components`** — coincide con la notación `@/components/*` del roadmap, juega con tree-shaking y evita problemas de bundle/circular.
- **D-18:** **Compound components = flat exports** (`CardHeader`, `CardContent`, `CardFooter` como named exports separados), NO dot-notation (`<Card.Header>`). Juega con tree-shaking fino, con la convención named-exports-only de AGENTS, y con RSC (no objeto compartido cruzando el boundary client/server). Aplica a Card, Table, Menu, Tabs, Breadcrumb.
- **D-19:** **Polimorfismo via patrón `render`-prop de Base UI** donde aplique (ej. Button renderizado como otro elemento, triggers de Tooltip/Popover/Menu envolviendo children arbitrarios). `Button` y `Link` quedan como **componentes separados** (UI-02 los separa explícitamente).

### Contrato común de props (todos los primitives)

- **D-20:** **Passthrough completo**: props extienden las del elemento nativo (`ComponentProps<"button"> & { variant, size, color }`); **`ref` como prop** (React 19 — sin `forwardRef`); **`...props` se spreadean en el root** (aria/`data-*`/handlers pasan solos); **`className` se mergea con `cn(variants(...), className)`** para que el override del consumidor gane vía tailwind-merge; **focus-visible ring** parejo en todos vía token `--color-ring`.

### RSC vs client component

- **D-21:** **Solo interactivos llevan `"use client"`** (necesitan estado/eventos/Base UI): Button, Modal/Dialog/Sheet/Popover, Tooltip, Menu/Dropdown, Tabs, Pagination, Toast. **Presentacionales puros quedan Server Components**: Card, Badge, Skeleton, Spinner, Alert, EmptyState, Kbd, Avatar, Breadcrumb. Bundle más liviano (prioridad "siempre liviano").

### Button states (UI-01)

- **D-22:** Loading: **Spinner leading junto al label** (no lo reemplaza), `aria-busy=true`, `disabled` real durante la carga, **ancho preservado (sin layout shift)**. Disabled: atributo `disabled` nativo + estilos opacos, no focusable. Iconos opcionales **leading/trailing** vía prop.

### Tokens de diseño (familias nuevas)

- **D-23:** Fase 6 define las **4 familias completas** como tokens semánticos en `globals.scss` `@theme inline`, **placeholder-style** (misma filosofía que la paleta Fase 4: estructura locked, valores swappables por el consumidor):
  - **radii** (ej. `--radius-sm/md/lg/xl/full`)
  - **spacing** (escala propia)
  - **typography** (font-size/line-height/weight scale)
  - **motion** (durations + easings — los que consume D-05)
  - Comentarios one-line por sección (convención SCSS del proyecto). El rationale extenso va a AGENTS.md, no inline.

### Iconos

- **D-24:** **`lucide-react`** con **imports nombrados directos** (`import { X } from "lucide-react"`) — preserva tree-shaking, que es lo más ligero (prioridad del dueño). **Prohibido un registry dinámico `name→componente`** que rompe tree-shaking y mete los ~1500 iconos al bundle. Si se arma un `<Icon/>`, será un wrapper fino de estilo que **recibe el componente de icono** (sizing/`currentColor` consistente), nunca un lookup por string.

### Claude's Discretion

- Toast UX defaults concretos (posición, duración, stack, swipe) — D-15.
- Ubicación exacta del helper `cn` — D-08.
- Naming exacto de las CSS vars de color por-variant (`--ui-bg` etc.) — D-09 fija el approach, no los nombres.
- Valores placeholder concretos de radii/spacing/typography/motion — D-23 fija la estructura; el planner elige stubs sensatos y modernos.
- Estructura interna del showcase (rutas, agrupación, toggle theme) — siempre que rinda variant×estado en light/dark.
- Si los primitives presentacionales necesitan algún token de sombra/elevation, el planner puede sumarlo a las familias de D-23.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project-level (convenciones inviolables)

- `AGENTS.md` — convenciones globales; especialmente § Theming (tokens `@theme inline`, `oklch()`, naming `danger` no `destructive`, `[data-theme="dark"]`, comentarios one-line en `globals.scss`), § "Estado cliente con Zustand" (createStore + Context), named-exports-only, kebab-case files / camelCase identifiers, JSDoc en español.
- `CLAUDE.md` — Core Value "audit by inspection" + "vendor lock-in mínimo" (justifican: Base UI/motion/CVA/lucide SIEMPRE detrás de nuestra API; lock-in contenido).
- `src/modules/AGENTS.md` — estructura per-módulo obligatoria (para `src/modules/toast/`) + reglas de comunicación (infra vs domain).
- `.planning/PROJECT.md` — core value + restricciones de stack (Next 16.2.6, React 19.2.4, TS strict, Tailwind 4, Bun, versiones congeladas).
- `.planning/REQUIREMENTS.md` § UI Primitives (UI-01..09, líneas 44-54) — los reqs que esta fase cumple. Tabla de trazabilidad líneas 213-221.

### Roadmap

- `.planning/ROADMAP.md` § Phase 6 — Goal + 5 Success Criteria (focus-trap/ESC/click-outside en overlays; `useToast()` sin provider; Card+Table; feedback+navigation primitives). **UI hint: yes.**
- `.planning/ROADMAP.md` § "highest 'looks like the dueño wrote it' risk" — Phase 6+7 marcadas como el mayor riesgo de auditoría; el contrato común de props (D-20) y el variant system (D-07..D-10) son la mitigación.

### Phase 4 carry-forward (tokens / theming — fundamento directo)

- `.planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md` — taxonomía de tokens (D-01..D-09 de Fase 4: brand scale 50..950, feedback flat, surface flat, `oklch()`). Esta fase agrega radii/spacing/typography/motion en el mismo `@theme inline`.
- `.planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md` § deferred — "Typography / spacing / radii / motion tokens — Phase 6 territory" y "Theme transitions/animations — Phase 6 territory": esta fase los materializa.
- `src/app/globals.scss` — el `@theme inline` actual + `:root[data-theme]`; esta fase EXTIENDE (no reescribe) con las nuevas familias de tokens. `--color-ring` ya existe (líneas 75/115/137) → lo consume el focus-ring de D-20.

### Phase 3 carry-forward (i18n — labels de algunos primitives)

- `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md` — patrón i18n keys + `useTranslations()`. Primitives con texto (toast genéricos, EmptyState, aria-labels de cerrar/abrir) usan i18n keys, no strings finales.
- `src/types/intl.d.ts` — type-safety de `IntlMessages`; nuevas keys que agregue Fase 6 se reflejan automáticamente.
- `src/modules/intl/locales/en.json` + `es.json` — agregar keys nuevas si los primitives las necesitan (ej. labels de toast/close/aria), sin romper existentes.

### Patrón de módulo a espejar (toast)

- `src/modules/theme/` (todo el módulo) — modelo más cercano para `src/modules/toast/`: provider en `components/`/`client/`, hook en `hooks/`, constants, types, barrel `index.ts`, mount en root layout.
- `src/modules/session/components/session-provider.tsx` — patrón `useRef` + lazy init de store Zustand vía Context (modelo para `<ToastProvider>`).
- `src/modules/theme/hooks/use-theme.ts` — patrón hook que valida Context non-null y throw claro (modelo para `useToast()`).
- `eslint.config.mjs` — lista `boundaries/elements`; agregar `{ type: "infra", pattern: "src/modules/toast/**" }` ANTES del catch-all domain (first-match-wins).

### Integración en root layout

- `src/app/layout.tsx` — orden de providers actual (intl → theme → session → children). `<ToastProvider>`/`<Toaster/>` se monta acá (decidir orden con el planner; lo más externo sigue siendo i18n para que toda string sea traducible).

### Codebase intel

- `.planning/codebase/CONVENTIONS.md` — kebab-case files, camelCase identifiers, named exports, JSDoc en español.
- `.planning/codebase/STACK.md` — Tailwind 4 + `@tailwindcss/postcss`; Sass pipeline (globals es `.scss`).
- `.planning/codebase/STRUCTURE.md` — shape de módulos + capas (`app/` compone, `components/` UI compartida, `services/` transversal).

### External docs (verificar al planear)

- **Base UI** (`@base-ui-components/react`) docs — API de cada primitive (Dialog/Popover/Menu/Tooltip/Tabs), `render` prop / polimorfismo, atributos `data-*` de estado para animar, focus management, SSR. **VERIFICAR compat React 19.2.4 + Next 16.2.6 + React Compiler (D-03).**
- `node_modules/next/dist/docs/` — `next/link` + typed-routes (UI-02), Server vs Client Components boundary (D-21), `"use client"` semantics en Next 16, root layout composition.
- **Tailwind 4** — `@theme inline` para tokens custom (radii/spacing/typography/motion), cómo exponer tokens nuevos como utilities; `tailwind-merge` compat con Tailwind 4 (para `cn`).
- **CVA** (`class-variance-authority`) — API `cva()` + tipos; compat con el enfoque CSS-var de D-09.
- **lucide-react** — tree-shaking con named imports, props (`size`, `className`, `currentColor`).
- MDN — `prefers-reduced-motion` media query (D-05); `<dialog>` solo si el planner lo evalúa (decisión D-01 es Base UI, no nativo).

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- **`globals.scss` `@theme inline` + `:root[data-theme]`** (Fase 4) — base de tokens; los color tokens oklch ya existen, incluido `--color-ring`. Esta fase extiende con nuevas familias y agrega las CSS vars por-variant de D-09.
- **Patrón `createStore` + Context + Provider + hook** (session/theme) — modelo exacto para el módulo toast.
- **`<ThemeProvider>` initial-prop + mount en root layout** (Fase 4) — modelo para `<ToastProvider>`/`<Toaster/>`.
- **`useTheme()`/`useAuth()` shape** (valida Context, throw claro) — modelo para `useToast()`.
- **i18n `useTranslations()` + type-safe keys** (Fase 3) — para labels/aria de primitives.

### Established Patterns
- **kebab-case files** (`button.tsx`, `theme-toggle.tsx`); **camelCase identifiers**; **named exports only**.
- **Cross-infra imports permitidos** (infra→infra); domain→domain y infra→domain prohibidos (eslint-plugin-boundaries).
- **`@/*` alias** obligatorio; same-folder usa relativos.
- **Comentarios minimalistas; `globals.scss` one-line por sección** (rationale a AGENTS.md).
- **`safe()`/`Exception`/`Logger`/`validate`** — aplican a cualquier server action que toque el toast (no se prevé en Fase 6; el toast es client-side).

### Integration Points
- **`src/components/`** — hoy vacío; esta fase lo puebla con folder-per-primitive.
- **`src/app/layout.tsx`** — monta `<ToastProvider>`/`<Toaster/>` (nuevo provider en la cadena).
- **`src/app/globals.scss`** — EXTENDER con familias radii/spacing/typography/motion + CSS vars por-variant.
- **`eslint.config.mjs`** — agregar `toast` a la lista `infra`.
- **Showcase route** — nueva ruta dev-only bajo `src/app/` (grupo tipo `(dev)`/`/showcase`).
- **`package.json`** — nuevas deps: `@base-ui-components/react`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`, y `motion` (disponible, no en critical path). Instalar con Bun.

### Risks
- **Compat Base UI ↔ React 19.2.4 / Next 16.2.6 / React Compiler** — el mayor riesgo técnico (D-03). Verificar antes de planear.
- **"Looks like the dueño wrote it"** — Phase 6 es el mayor riesgo de auditoría del proyecto. El contrato común (D-20) + variant system uniforme (D-07..D-10) + tokens (D-23) son la mitigación; cada primitive DEBE seguir el mismo molde.
- **Tree-shaking** — D-17 (no barrel global), D-18 (flat exports), D-24 (no icon registry) están todos al servicio de "siempre liviano"; no romperlos.
- **RSC/client boundary** — D-21: no marcar `"use client"` de más; verificar que los presentacionales no arrastren imports client.
- **Tailwind 4 + tokens custom** — confirmar que radii/spacing/typography custom en `@theme inline` se exponen correctamente como utilities y que `tailwind-merge` reconoce las clases resultantes.

</code_context>

<specifics>
## Specific Ideas

- **Diseño moderno, no simple** — señal explícita del dueño. Sube la vara: motion, estados ricos, polish nivel sonner/Base UI styled. No es un set utilitario mínimo.
- **"Desarrollo siempre liviano"** — prioridad transversal del dueño que decidió lucide named-imports, flat exports, RSC para presentacionales, sin barrel global.
- **Consistencia de convención > patrón idiomático** — el dueño eligió Context+Provider para el toast (mirror de sus otros módulos) aunque el patrón idiomático de toast sea un singleton imperativo. La coherencia interna del template gana.
- **Lock-in contenido detrás de adapter** — el dueño aceptó deps (Base UI, motion, CVA, lucide) SIEMPRE que queden envueltas detrás de `@/components/*` y reemplazables en un solo lugar. Mismo principio que email/upload adapters.
- **`motion` ya en uso** — el dueño tiene una galería con drag-and-drop con `motion` que quiere mejorar; por eso `motion` queda sancionado aunque el baseline sea CSS-first.
- **Tokens placeholder-style** — igual que la paleta de Fase 4: estructura locked, valores swappables por proyecto consumidor.

</specifics>

<deferred>
## Deferred Ideas

- **Form fields + form composition** (`Input`/`Textarea`/`Select`/`Checkbox`/`Radio`, `FormField`/`FormLabel`/`FormError`/`FormHint`/`FormDescription`) — UI-03/UI-04 → **Fase 7**.
- **Swipe-to-dismiss del toast / sheet** vía gestures — diferido; se materializa con `motion` si se justifica.
- **Galería con drag-and-drop** del dueño (usa `motion`) — fuera de scope de los primitives; mejora aparte.
- **Montaje real de primitives** en topbar/dashboard/`/settings` — **Fase 9**.
- **Testing de primitives** (visual/a11y/interacción) — **Fase 10**.
- **`<ThemeToggle>` styled variants** (icon/inline, sun/moon) — diferido de Fase 4; se reabre cuando Button/Menu existan (puede ser parte de Fase 6 si el planner lo ve trivial, o Fase 9).
- **Paleta oklch concreta** — sigue placeholder; el consumidor define valores reales.
- **Shadow/elevation tokens** — si los primitives los necesitan, el planner puede sumarlos a D-23; si no, diferir.

None pendientes de scope creep — la discusión se mantuvo dentro del dominio de la fase.

</deferred>

<post_research_overrides>
## Post-Research Decision Overrides (2026-06-03)

Research (06-RESEARCH.md) surfaced two material facts that changed the basis of locked decisions. The owner resolved both before planning:

- **D-25 (supersedes D-14, adjusts D-12):** El toast se construye sobre el **Toast primitive de Base UI** (`@base-ui/react`), envuelto detrás de `@/modules/toast/` — mismo principio que D-01 (Base UI como motor headless de TODOS los overlays). **NO usa Zustand.** Base UI ya provee su propio sistema de contexto/manager (`createToastManager`, `toast.promise`, stacking, swipe, pause-on-hover), igual que Dropdown/Menu/etc. no usan Zustand. La prioridad es **coherencia con el resto de los componentes UI basados en Base UI**, no espejar el store de theme/session. Se mantiene de D-12: `<ToastProvider>`/`<Toaster/>` montado en root layout y `useToast()` consumido sin que el consumidor monte nada. El API de D-13 (métodos por tipo + base + `toast.promise`) se cumple mapeando sobre el toast manager de Base UI.
- **D-26 (refuerza UI-02):** Habilitar **`typedRoutes: true`** en `next.config.ts` para que el `href` tipado del `Link` primitive se enforce de verdad. Cambio de una línea en la config base.

</post_research_overrides>

---

*Phase: 6-UI Primitives & Toast*
*Context gathered: 2026-06-03*
