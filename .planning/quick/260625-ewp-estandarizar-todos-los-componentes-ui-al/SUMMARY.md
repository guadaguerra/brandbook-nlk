---
quick_id: 260625-ewp
slug: estandarizar-todos-los-componentes-ui-al
date: 2026-06-25
status: complete
---

# Summary: Estandarizar componentes UI al molde de la referencia

## Resultado

Completado. `tsc --noEmit`: **0 errores**. `eslint src`: solo deuda pre-existente (no se introdujeron errores nuevos; se eliminó 1).

## Cambios

### breadcrumb (refactor a 2 componentes)
- `breadcrumb.tsx`: contenedor async Server Component. Acepta `items` o `children`, props `variant`/`color`/`separator`. Propaga variant/color (el ítem puede override) e inyecta `isLast` via `cloneElement`. Renderiza `<ol>` + separadores.
- `breadcrumb-item.tsx`: 3 estados — página actual (`isLast`/`current` → `<span aria-current="page">` deshabilitado), navegable (`href` → NextLink con eje color/variant), sin destino (texto plano).
- `breadcrumb.variants.ts`: `breadcrumbItemVariants` (eje `--ui-*`, variants solid/soft/outline/glass).
- Eliminados: `breadcrumb-link/list/page/separator.tsx`.

### card (file-per-component, arquitectura = button)
- Split en `card.tsx`, `card-header.tsx`, `card-content.tsx`, `card-footer.tsx`.
- `CardVariant = VariantUI` (alias, como `ButtonVariant`); **eliminado** `CardVariants` (VariantProps) por no ser necesario — misma arquitectura que button.

### Tipos centrales (continúa migración a @/types/ui)
- `button`: `ButtonVariant = VariantUI | "text"`; index re-exporta alias (`ButtonColor/Variant/Size`) y `buttonVariants` sin `ButtonVariants`/`UiColor`.
- `link`: `UiColor` → `ColorUI`.
- `tooltip`: `TooltipColor = ColorUI`.
- `pagination` + `paginated-table`: `color`/`paginationColor` → `ColorUI`, aplicado como `color-${color}`.

### File-per-component (mirror dropdown, split verbatim)
- `tabs`: tabs(Root) + tabs-list/trigger/indicator/panel.
- `dialog`: dialog(Root) + trigger/portal/backdrop/content(+DialogSize)/title/description/close/close-button. Fix: `<Dialog.Root children {...props}/>` → passthrough limpio.
- `popover`: popover(Root) + trigger/content/title/description/close.
- `sheet`: sheet(Root,+SheetProps) + trigger/content(+SheetSide,+SheetContentProps)/title/description/close/close-button.
- `table`: table(Root) + head/body/row/header-cell/cell/caption (paginated-table intacto).

### showcase
- Nueva API de breadcrumb (`<BreadcrumbItem href>`), tipos `CardVariant`, y fix de props stale `leadingIcon/trailingIcon` → `startContent/endContent`.

## Verificación
- `npx tsc --noEmit` → 0 errores.
- `npx eslint src` → 3 errores + 5 warnings, **todos pre-existentes** (showcase `any`/`jsx-key`, `global.d.ts {}`, `button disabled` sin usar, `DIALOG_SIZE/size` comentado por el dueño).

## Notas / deuda detectada (no tocada)
- **Bug latente en `button.tsx`**: `disabled` se destructura pero nunca se aplica al `Element` → la prop `disabled` se descarta silenciosamente. Pre-existente en la referencia; requiere decisión del dueño.
- `dialog-content.tsx`: `size`/`DIALOG_SIZE` quedan sin uso (capping de ancho comentado por el dueño, WIP).
