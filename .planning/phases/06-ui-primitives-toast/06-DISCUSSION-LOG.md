# Phase 6: UI Primitives & Toast - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-06-03
**Phase:** 6-UI Primitives & Toast
**Areas discussed:** Fundación de overlays, Motion, Sistema de variantes, Color×variant, Toast store, Toast API, Toast UX, Estructura de archivos, Showcase, Iconos, Tokens de diseño, Contrato de props, RSC vs client, Naming de compounds, UX de Button

**Cross-cutting signal:** el dueño pidió un diseño **moderno** (no simple) + prioridad **"desarrollo siempre liviano"**.

---

## Fundación de overlays

| Option | Description | Selected |
|--------|-------------|----------|
| Lib headless detrás de nuestra API | Base UI/Radix envuelta tras `@/components/*`, lock-in contenido | ✓ |
| 100% hand-rolled | Cero deps UI, focus-trap/ARIA propios | |
| Híbrido | `<dialog>` nativo para lo simple + lib para lo espinoso | |

**User's choice:** Lib headless detrás de nuestra API.
**Notes:** Consistente con el patrón adapter (email/upload). Lock-in en un solo lugar reemplazable.

## Lib headless

| Option | Description | Selected |
|--------|-------------|----------|
| Base UI | Equipos Radix+MUI, sucesor moderno, React 19 first-class | ✓ |
| Radix Primitives | De facto, batalla-probado, ritmo desacelerado | |
| react-aria-components | A11y más rigurosa, más pesada/opinada | |
| Ark UI | State-machines (Zag), menos adopción Next | |

**User's choice:** Base UI.
**Notes:** Researcher debe verificar compat exacta con React 19.2.4 / Next 16.2.6 + React Compiler.

## Motion

| Option | Description | Selected |
|--------|-------------|----------|
| CSS-first + motion tokens | Keyframes via data-state de Base UI, tokens en globals.scss | ✓ (parcial) |
| Lib de motion (`motion`) | Spring physics, gestures | ✓ (parcial) |
| CSS-first ahora, lib después | Empezar CSS, sumar motion solo si se justifica | |

**User's choice:** Free-text — "CSS-first, motion lo usaremos en casos como una galería con drag-and-drop que ya tengo, pero que podemos mejorar."
**Notes:** CSS-first = estrategia canónica de los primitives. `motion` queda sancionado como dep disponible para gestures/drag puntuales, siempre envuelto. Baseline overlay/toast NO depende de motion.

## Sistema de variantes

| Option | Description | Selected |
|--------|-------------|----------|
| CVA + cn | class-variance-authority + clsx/tailwind-merge | ✓ |
| tailwind-variants (tv) | Slots first-class, API más grande | |
| Hand-rolled + cn | Lookup maps propios | |

**User's choice:** CVA + cn.

## Color × variant

| Option | Description | Selected |
|--------|-------------|----------|
| Color via CSS vars, variant consume | `color` setea CSS props semánticas, `variant` las usa; lineal | ✓ |
| CVA compoundVariants | 20 entradas explícitas por componente | |
| Vos decidís | Planner elige | |

**User's choice:** Color via CSS vars, variant consume.

## Toast store

| Option | Description | Selected |
|--------|-------------|----------|
| Singleton vanilla-zustand (sin Context) | Importable directo, imperativo, idiomático | |
| Context+Provider estándar | Mirror theme/session, consistencia de convención | ✓ |

**User's choice:** Context+Provider estándar.
**Notes:** Priorizó consistencia con la convención per-módulo sobre el patrón imperativo. Se resigna disparar toasts desde código no-React (no es requisito).

## Toast API

| Option | Description | Selected |
|--------|-------------|----------|
| Objeto con métodos por tipo + base | toast.success/error/... + toast({...}) + dismiss | |
| Solo función base | toast({type,...}) único entrypoint | |
| Métodos por tipo + toast.promise | Lo anterior + toast.promise para async | ✓ |

**User's choice:** Métodos por tipo + `toast.promise`.
**Notes:** El async-flow encaja con Fase 7 (forms) y Fase 8 (auth).

## Toast UX

| Option | Description | Selected |
|--------|-------------|----------|
| Moderno (bottom-right, stack 3, ~4s) | Sonner-like, errores sticky, pausa hover | |
| Clásico (top-right, stack 3, ~5s) | Sobrio, sin colapso | |
| Vos decidís los defaults | Planner elige, todos configurables | ✓ |

**User's choice:** Vos decidís los defaults.
**Notes:** Recomendación registrada (defaults modernos) en CONTEXT D-15.

## Estructura de archivos

| Option | Description | Selected |
|--------|-------------|----------|
| Folder-per-primitive | `button/` con button.tsx + button.variants.ts + index.ts | ✓ |
| Flat | un archivo por primitive | |
| Agrupado por categoría | feedback/overlay/navigation/ | |

**User's choice:** Folder-per-primitive.
**Notes:** Import por sub-path, sin barrel global (decisión derivada confirmada).

## Showcase

| Option | Description | Selected |
|--------|-------------|----------|
| Sí, ruta showcase dev-only en Fase 6 | Renderiza variant×estado en light/dark | ✓ |
| Sí, pero como MDX/doc liviano | Docs en vez de ruta real | |
| No, diferir showcase a Fase 9 | Validación ad-hoc | |

**User's choice:** Sí, ruta showcase dev-only en Fase 6.

## Iconos

| Option | Description | Selected |
|--------|-------------|----------|
| lucide-react | Named imports, tree-shakeable | ✓ (parcial) |
| SVGs propios hand-rolled | Cero dep, dibujar a mano | |
| lucide envuelto en `<Icon/>` | Wrapper adapter | ✓ (parcial) |

**User's choice:** Free-text — "lucide envuelto en <Icon/> o lucide-react. Dependiendo qué es lo más ligero. La idea que el desarrollo siempre sea ligero."
**Notes:** Resuelto a favor de named imports directos (lo más liviano). Wrapper `<Icon/>` solo si es un wrapper fino de estilo que recibe el componente, nunca un registry dinámico (rompería tree-shaking).

## Tokens de diseño

| Option | Description | Selected |
|--------|-------------|----------|
| Definir radii + motion, resto Tailwind | Solo lo que más impacta el look | |
| Definir las 4 familias completas | radii+spacing+typography+motion, placeholder-style | ✓ |
| Solo Tailwind defaults | No agregar familias | |

**User's choice:** Definir las 4 familias completas.

## Contrato de props

| Option | Description | Selected |
|--------|-------------|----------|
| Passthrough completo | extends native props, ref-as-prop, ...props spread, cn merge, focus-ring | ✓ |
| Contrato mínimo explícito | sin ...props spread | |
| Vos decidís | Planner fija | |

**User's choice:** Passthrough completo.

## RSC vs client

| Option | Description | Selected |
|--------|-------------|----------|
| Solo interactivos son client | presentacionales quedan RSC | ✓ |
| Todos client | uniformidad | |
| Vos decidís caso por caso | clasificación del planner | |

**User's choice:** Solo interactivos son client.

## Naming de compounds

| Option | Description | Selected |
|--------|-------------|----------|
| Flat exports | CardHeader, CardContent como named exports | ✓ |
| Dot-notation | `<Card.Header>` | |

**User's choice:** Flat exports.

## UX de Button loading/disabled

| Option | Description | Selected |
|--------|-------------|----------|
| Spinner + label, ancho preservado | Spinner leading + label, aria-busy, sin layout shift | ✓ |
| Spinner reemplaza label | Más compacto, pierde contexto | |
| Vos decidís | Planner fija | |

**User's choice:** Spinner + label, ancho preservado.

---

## Claude's Discretion

- Toast UX defaults concretos (posición, duración, stack, swipe).
- Ubicación del helper `cn`.
- Nombres de las CSS vars por-variant.
- Valores placeholder de radii/spacing/typography/motion.
- Estructura interna del showcase.
- Posible suma de shadow/elevation tokens.

## Deferred Ideas

- Form fields + composition (UI-03/04) → Fase 7.
- Swipe-to-dismiss del toast/sheet vía gestures → diferido (motion).
- Galería drag-and-drop del dueño → fuera de scope.
- Montaje real de primitives → Fase 9.
- Testing de primitives → Fase 10.
- `<ThemeToggle>` styled variants → diferido de Fase 4.
- Paleta oklch concreta → placeholder.
- Shadow/elevation tokens → opcional según necesidad.
