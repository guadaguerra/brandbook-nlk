---
quick_id: 260625-ewp
slug: estandarizar-todos-los-componentes-ui-al
date: 2026-06-25
---

# Quick Task: Estandarizar componentes UI al molde de la referencia

## Objetivo

Llevar todos los componentes de `src/components/` al molde de la referencia (`alert`, `avatar`, `badge`, `button`): file-per-component (D-16/D-18), contrato de props D-20, eje de color `--ui-*` + `color-${color}`, y tipos centrales `@/types/ui` (`ColorUI`/`SizeUI`/`VariantUI`).

## Alcance

1. **breadcrumb** → 2 componentes:
   - `Breadcrumb` (contenedor): soporta `items` (data-driven) o `children`, `variant`, `color`, `separator`. Propaga variant/color a cada ítem e inyecta `isLast`.
   - `BreadcrumbItem`: hereda variant/color; último ítem (o `current`) → página actual deshabilitada (`aria-current="page"`); con `href` → navegable (NextLink); sin destino → texto plano. Es link o page según props.
   - Se eliminan `breadcrumb-link/list/page/separator`.

2. **card** → un archivo por componente (`card`, `card-header`, `card-content`, `card-footer`). Arquitectura de tipos igual a button: alias `CardVariant = VariantUI`, sin tipo `CardVariants` (VariantProps) redundante.

3. **Tipos centrales** en `button`, `link`, `tooltip`, `pagination` (continúa la migración a `@/types/ui`):
   - `button`: `ButtonVariant = VariantUI | "text"` (igual que badge extiende con `dot`); se elimina export `ButtonVariants`/`UiColor` (no consumidos).
   - `link`: `UiColor` → `ColorUI`.
   - `tooltip`: `TooltipColor` → `ColorUI` (faltaba `accent`).
   - `pagination` + `paginated-table`: `color: string` → `ColorUI` aplicado como `color-${color}`.

4. **File-per-component** (mirror de `dropdown/`) en `tabs`, `dialog`, `popover`, `sheet`, `table` — split verbatim, sin cambiar clases/props/exports.

## Criterio de aceptación

- `npx tsc --noEmit` sin errores nuevos (objetivo: 0).
- `npx eslint src` sin errores nuevos respecto al baseline.
- Exports públicos preservados; showcase compila con la nueva API de breadcrumb.

## Fuera de alcance

- Agregar ejes de color nuevos a componentes que no los tienen (tabs/table) — se preserva su comportamiento.
- Deuda de lint pre-existente del template (showcase `any`/`jsx-key`, `global.d.ts {}`, `button disabled` sin usar).
