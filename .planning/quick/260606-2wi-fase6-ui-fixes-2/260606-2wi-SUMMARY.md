---
phase: quick-260606-2wi
plan: 01
subsystem: ui-primitives
tags: [ui, components, tailwind4, base-ui, showcase, bugfix]
requires: [Phase 6 UI primitives + toast module]
provides:
  - "Button render-prop polymorphism (useRender) + iconOnly/fullWidth"
  - "ButtonGroup, AvatarGroup"
  - "Card 4 variants (solid/outline/soft/glass)"
  - "Badge dot variant"
  - "Link anchor look (underline) con color/size propios"
  - "Overlay variant outline (Dialog/Modal/Sheet/Popover/Menu/Tooltip)"
  - "Toast variant outline"
  - "Fix width-collapse de Dialog/Modal/Tooltip/Popover"
  - "Spinner sizes xs/xl/2xl; Avatar size xs; Skeleton contrast token --color-skeleton"
affects:
  - src/app/(dev)/showcase
tech-stack:
  added: []
  patterns:
    - "Base UI useRender para polimorfismo render-prop (Button)"
    - "min-w floor en floating-ui popups para evitar shrink-to-fit"
key-files:
  created:
    - src/components/button/button-group.tsx
    - src/components/avatar/avatar-group.tsx
    - src/components/card/card.variants.ts
    - src/components/link/link.variants.ts
  modified:
    - src/app/globals.scss
    - src/components/_lib/overlay.ts
    - src/components/spinner/spinner.variants.ts
    - src/components/skeleton/skeleton.tsx
    - src/components/button/button.tsx
    - src/components/button/button.variants.ts
    - src/components/button/index.ts
    - src/components/link/link.tsx
    - src/components/link/index.ts
    - src/components/card/card.tsx
    - src/components/card/index.ts
    - src/components/badge/badge.tsx
    - src/components/badge/badge.variants.ts
    - src/components/avatar/avatar.tsx
    - src/components/avatar/index.ts
    - src/components/dialog/dialog.tsx
    - src/components/tooltip/tooltip.tsx
    - src/components/popover/popover.tsx
    - src/modules/toast/constants/toast.ts
    - src/modules/toast/components/toaster.tsx
    - src/app/(dev)/showcase/showcase-client.tsx
    - src/app/(dev)/showcase/page.tsx
decisions:
  - "Glass overlay bumped a bg-popover/90 (era /75) — polish independiente, no causa del width-collapse"
  - "Dialog width floor: w-full + min-w-[min(20rem,calc(100vw-2rem))], cap por DIALOG_SIZE"
  - "Tooltip: w-fit min-w-[2rem] max-w-xs (reemplaza w-max) + Positioner z-[60]"
  - "Toast layout/position documentados con TOAST_LAYOUTS/TOAST_POSITIONS en lugar de remontar un ToastProvider local"
metrics:
  duration: ~18min
  completed: 2026-06-06
---

# Phase quick-260606-2wi Plan 01: Fase 6 UI Fixes 2 Summary

Segunda ronda de polish de los UI primitives de Fase 6: corrige el bug bloqueante de width-collapse de los overlays (Modal/Dialog/Tooltip/Popover), habilita polimorfismo render-prop en Button vía `useRender` de Base UI, y extiende ~12 componentes + el módulo toast + globals.scss + el showcase, replicando los patrones existentes del template (D-09 CSS-var matrix, D-20 props contract, D-16 folder-per-primitive, React 19 ref-as-prop, Tailwind 4 var-class con paréntesis).

## What Was Built

- **Task 1 (CSS/tokens):** overlay `outline` variant en `OVERLAY_SURFACE` y `TOOLTIP_SURFACE` (orden solid/soft/outline/glass); spinner sizes `xs`/`xl`/`2xl`; skeleton pasa a `bg-(--color-skeleton)` con token `--color-skeleton` declarado en `@theme` + light + ambos bloques dark (mayor contraste vs background). Glass overlay subido a `/90`.
- **Task 2 (Button):** polimorfismo via `useRender` (render-prop → `<a>`/NextLink); toggles ortogonales `iconOnly` (aspect-square) y `fullWidth`; `disabled` omitido cuando hay render; nuevo `ButtonGroup` (Server Component, bordes contiguos). Paridad de texto solid=`--ui-fg` / resto=`--ui-text` confirmada idéntica a Badge (sin cambios necesarios).
- **Task 3 (presentacionales):** Link rediseñado a look de anchor (underline) con CVA propio `link.variants.ts` (color/size, ya no reusa buttonVariants); Card con `card.variants.ts` (solid/outline/soft/glass); Badge `dot` variant (renderiza punto indicador antes del label); Alert ya tenía las 4 variants (sin cambios, confirmado).
- **Task 4 (avatar + WIDTH-COLLAPSE):** Avatar size `xs`; `AvatarGroup` solapado. **Fix bloqueante:** Dialog.Popup gana `w-full min-w-[min(20rem,calc(100vw-2rem))]` (no colapsa a min-content → modal centrado con ancho real); Tooltip.Popup `w-fit min-w-[2rem] max-w-xs` (reemplaza `w-max`) + Positioner `z-[60]`; Popover.Popup `min-w-[12rem]` consistente con Menu. Sheet (`w-80`) y Menu (`min-w-[8rem]`) verificados sin colapso — sin cambios.
- **Task 5 (toast + showcase):** toast `outline` variant (constants + VARIANT_CLASS); showcase demuestra icon-only, fullWidth, button-as-link, ButtonGroup, AvatarGroup, card 4 variants, badge dot/glass/soft, alert 4 variants, spinner nuevos sizes, overlay outline demos, toast outline + docs de layout/position. Dialog/Modal con cuerpos largos y Tooltip multi-palabra para evidenciar visualmente el fix de ancho.
- **Task 6 (verificación):** `eslint src` y `bun run build` verdes; sin var-class v3.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Conflicto de max-w en Dialog.Popup**
- **Found during:** Task 4
- **Issue:** El plan sugería combinar `w-full max-w-[calc(100vw-2rem)]` + `DIALOG_SIZE[size]`. Ambos son utilidades `max-width` y tailwind-merge conserva solo la última (el cap por size), descartando el clamp de viewport y dejando intención ambigua.
- **Fix:** Se mantuvo el floor `min-w-[min(20rem,calc(100vw-2rem))]` (que ya clampea a viewport vía `min()`) + `w-full`, y se dejó `DIALOG_SIZE[size]` como único `max-w` cap. Resultado idéntico al objetivo (no colapsa, modal centrado), sin clases redundantes en conflicto.
- **Files modified:** src/components/dialog/dialog.tsx
- **Commit:** 6d785d2

**2. [Rule 2 - Decisión de plan] Glass overlay opacidad**
- **Found during:** Task 1 (punto 8 secundario del plan se anticipó)
- **Issue/Fix:** Glass overlay subido de `bg-popover/75` a `bg-popover/90` para legibilidad. Es polish independiente del width-collapse (que es de ancho, no de opacidad), explícitamente permitido por el plan.
- **Files modified:** src/components/_lib/overlay.ts
- **Commit:** 65b2af6

### Showcase layout/position decision

El `ToastProvider` global está montado en root layout con defaults fijos. Para demostrar `layout`/`position` sin remontar el provider global (que portalea al viewport único), se optó por documentar los valores soportados (`TOAST_LAYOUTS`, `TOAST_POSITIONS`) + demo viva de las 4 `variant` incluyendo `outline`. Montar un segundo Toaster acotado rompería el viewport global; la documentación + demo de variant compila limpio y es legible. Decisión registrada en comentario inline en `showcase-client.tsx`.

## Notes

- Alert ya contenía las 4 variants (solid/soft/outline/glass) con el patrón `--ui-*` — confirmado y dejado intacto (no tocar por tocar).
- Sheet (`w-80` fijo) y Menu (`min-w-[8rem]`) verificados: no colapsan, sin cambios.
- Modal es un preset semántico sobre Dialog — el fix de Dialog cubre Modal automáticamente.
- node_modules vive en el repo principal (compartido por el worktree); `@base-ui/react/use-render` resuelve correctamente.

## Self-Check: PASSED
