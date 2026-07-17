---
quick_id: 260717-rzx
slug: fieldset-consolidar-todas-las-clases-des
date: 2026-07-17
files_modified:
  - src/components/forms/variants.ts
  - src/components/forms/fieldset.tsx
autonomous: true
---

# Quick Task 260717-rzx: Fieldset — consolidar todas las clases dispersas en `variants.ts` (CVA) + fix focus ring + fix `transition-[colors,background]`

## Objetivo

Refactor **puramente organizacional** (comportamiento/render byte-identical salvo dos bugs explícitamente mandatados a corregir y una simplificación justificada) de `src/components/forms/fieldset.tsx`: toda expresión de clases hand-built que hoy vive como ternaria/`cn()` inline en el `.tsx` se muda a `src/components/forms/variants.ts` como funciones `cva` nombradas, una por parte visual, espejando el mold de `src/components/tabs/variants.ts` (múltiples `cva` exportados, ejes con `defaultVariants`, `compoundVariants` para cruces legítimos no-`variant×color`). `helper.ts` no se toca — sigue siendo el home de lógica derivada NO-clases (`resolveShowError`/`resolveColor`); `variants.ts` pasa a ser el home de TODAS las clases.

De paso, corrige dos bugs preexistentes en el `variants.ts` no commiteado del dueño (focus ring perdido en 4/5 variants; `transition-[colors,background]` inválido) y resuelve — con justificación explícita, no preservación ciega — si `restingLabelColor` (el swap `text-(--ui-fg)` para `solid`) sigue siendo necesario ahora que `solid` es translúcido (`bg-(--ui-bg)/20`) en vez de opaco.

## Decisiones de planning (documentadas para el ejecutor, no reabrir)

**D-1. Los 4 slots SIN eje real (`fieldRootVariants`, `fieldLabelWrapVariants`, `fieldOutsideLabelVariants`, `fieldSideContentVariants`) SÍ se mudan a `variants.ts` como `cva(...)` sin `variants` config**, aunque no varíen por variant/size/labelPosition/notch. Precedente directo: `tabPanelVariants` (`src/components/tabs/variants.ts`) ya modela un slot sin variación real usando la firma `cva` completa. Esto es lo que efectivamente mata el "clases desperdigadas por todos lados" que el dueño reportó — dejar 4 strings fijos inline en el `.tsx` mientras el resto vive en `variants.ts` dejaría el problema a medias. `fieldset.tsx` NO debe importar `cx`/`cn` para construir NINGÚN literal de clase estático propio de una parte visual — sólo para combinar el resultado de una `xVariants()` con `className`/`color-*` dinámicos.

**D-2. `compoundVariants` es la herramienta correcta acá (NO el anti-pattern D-09).** D-09 de AGENTS.md prohíbe `compoundVariants` sólo para el cruce `variant × color` (reemplazado por `--ui-bg/fg/divider` + `.color-*`). Los cruces de este refactor son `size × labelPosition × notch` (padding-top reservado) y `size × notch` (posición/target del label flotante) — ninguno es `variant × color`. Precedente directo ya en el repo: `paginationItemVariants` (`src/components/pagination/variants.ts`) usa exactamente este patrón — ejes `variant`/`active` declarados con valores **vacíos** (`""`) y el contenido real vive 100% en `compoundVariants`. Replicar ese patrón evita el hazard real: si un eje tuviera contenido real Y hubiera `compoundVariants` adicionales para el mismo eje, `cva` concatena AMBOS strings (nunca los reemplaza — confirmado leyendo `node_modules/class-variance-authority/dist/index.js`: `cx(base, getVariantClassNames, getCompoundVariantClassNames, ...)`), lo que produciría tokens de Tailwind en conflicto (ej. `top-lg` Y `top-xs` simultáneamente) sin garantía de cuál gana. Por eso, en `fieldsetVariants` los ejes `labelPosition`/`notch` van vacíos (todo el `pt-*` sale de `compoundVariants`), y en `fieldFloatingLabelVariants` los ejes `size`/`notch` van vacíos (todo el posicionamiento sale de `compoundVariants`).

**D-3. `restingLabelColor` (el swap `text-(--ui-fg)` sólo para `solid`) SE ELIMINA — no se preserva.** El bug que lo originó (260716-1jp) era que `solid` estaba **100% opaco** (`bg-(--ui-bg)` sin alpha) y por lo tanto un label `text-(--ui-bg)` (mismo color, texto sobre fondo idéntico) era invisible. El edit no commiteado del dueño en `variants.ts` ya redujo `solid` a `bg-(--ui-bg)/20` (20% de opacidad) — el MISMO rango que `soft` (`/12`) y `glass` (`/10`), ambos de los cuales YA usan `text-(--ui-bg)` sin ningún swap especial y son legibles. A 20% de opacidad, `solid` es visualmente equivalente a un tinte `soft`/`glass` (más oscuro, pero mismo mecanismo), no a un fondo sólido — el caso que rompía el contraste ya no existe. `fieldFloatingLabelVariants` pasa a usar `text-(--ui-bg)` fijo en el base string para TODOS los variants (el chip opaco del notch, que SÍ usa `text-(--ui-fg)` sobre `bg-(--ui-bg)` opaco a propósito, es un target aparte sin cambios). **Task 3 DEBE re-confirmar visualmente que el label de `solid` sigue siendo legible en reposo y flotando** — es una simplificación justificada, no una preservación ciega, y su corrección se valida con Playwright, no se asume.

**D-4. Bug 1 (focus ring perdido en soft/outline/glass/underline):** el fragmento `focus-within:ring-2 focus-within:ring-(--ui-divider) focus-within:ring-offset-2 focus-within:ring-offset-background` vive HOY sólo dentro de la const `SOLID` (edit no commiteado del dueño lo movió ahí desde el base string compartido en el commit `d03cceb`). Se restaura al base string compartido de `fieldsetVariants` (afecta a los 5 variants). Se conserva el literal `ring-offset-background` (utilidad nombrada, ya escrito por el dueño en su edit no commiteado) — NO `ring-offset-(--color-background)` (la forma arbitrary-value que usan `button`/`link`/`breadcrumb`, un linaje de focus-ring distinto sin requisito de consistencia cruzada acá). Ambas formas son funcionalmente idénticas (`--color-background` vive en un `@theme` PLANO, no `inline` — Tailwind v4 genera la utilidad nombrada desde el mismo custom property), así que no hay pérdida de corrección, sólo se prioriza el literal más reciente del dueño.

**D-5. Bug 2 (`transition-[colors,background]` inválido):** `colors` (plural) no es una `transition-property` de CSS válida — el navegador descarta ese valor completo. Se reemplaza por la utilidad nombrada `transition-colors` (shorthand de Tailwind que cubre `color`/`background-color`/`border-color`/`text-decoration-color`/`fill`/`stroke` — exactamente lo que se necesitaba), consistente con `paginationItemVariants`/`breadcrumbItemVariants`/`avatarVariants` que ya usan esta forma en el repo.

**D-6. `min-w-0` se funde al base string de `fieldsetVariants`** (hoy se aplica vía un cuarto argumento de `cn()` en el `.tsx`, `"min-w-0"`, siempre presente sin condición) — es incondicional, nunca varía, así que vivir en el base string de la cva es la ubicación correcta y elimina un argumento más de clases sueltas en el `.tsx`. `color-${resolvedColor}` se mantiene 100% fuera de cualquier `cva` (mecanismo D-09, nunca entra a `variants.ts`).

## Contexto

@AGENTS.md
@CLAUDE.md
@src/components/forms/fieldset.tsx
@src/components/forms/variants.ts
@src/components/forms/helper.ts
@src/components/forms/types.ts
@src/components/forms/index.ts
@src/components/tabs/variants.ts
@src/components/pagination/variants.ts
@src/app/(dev)/showcase/components/fieldset-section.tsx
@src/app/globals.scss
@.planning/quick/260715-wu1-fieldset-ui-mover-fieldset-section-a-sho/260715-wu1-SUMMARY.md
@.planning/quick/260716-1jp-fieldset-span-como-unico-nombre-accesibl/260716-1jp-SUMMARY.md

### Estado actual en disco (referencia exacta para el ejecutor)

`src/components/forms/fieldset.tsx` líneas 150-206 contienen los 4 bloques a eliminar: `insidePtClass` (150-157), `restingLabelColor` (163), `floatingLabelClasses` (176-196), `contentRevealClasses` (202-206). Líneas 209-233 son el JSX que hoy referencia esos 4 bloques más 5 strings de clase fijos inline (root `<fieldset>` 209, wrapper `<label>` 210, outside `<span>` 211, notch `<legend>` 217-220, side-content `<span>` 229/231).

`src/components/forms/variants.ts` hoy sólo exporta `fieldsetVariants` (una sola `cva`, ejes `variant`/`size`, sin `labelPosition`/`notch`/`compoundVariants`). El base string y la const `SOLID` tienen los 2 bugs de D-4/D-5.

## Tareas

<task type="auto">
  <name>Task 1: Reconstruir `variants.ts` — 8 exports `cva` (uno por parte) + fix focus ring + fix transition-colors</name>
  <files>src/components/forms/variants.ts</files>
  <action>
Reemplazar el contenido completo de `src/components/forms/variants.ts`.

**Imports:** `cva`, `cx` desde `class-variance-authority`; `FieldLabelPosition`, `FieldSize`, `FieldVariant` desde `./types` (se suma `FieldLabelPosition` al import existente).

**Constantes de default:** mantener `DEFAULT_VARIANT: FieldVariant = "solid"` y `DEFAULT_SIZE: FieldSize = "md"`; agregar `DEFAULT_LABEL_POSITION: FieldLabelPosition = "outside"`.

**Const `SOLID` (simplificada, D-4):** ya no necesita el fragmento del ring (se muda al base string compartido) — queda como un único string `"rounded-xl bg-(--ui-bg)/20 hover:bg-(--ui-bg)/30"` (conserva el `/20`+`/30` del edit no commiteado del dueño, sólo se le quita el ring). Puede quedar como string plano o seguir envuelta en `cx(...)`, a preferencia — el contenido es lo que importa.

**Export 1 — `fieldRootVariants`:** `cva("flex flex-col gap-2xs border-0 p-0 disabled:pointer-events-none disabled:opacity-60")`, sin `variants` config (slot fijo, D-1). Comentario Spanish de una línea: qué parte estiliza (el `<fieldset>` raíz — layout vertical + reset nativo + estado disabled).

**Export 2 — `fieldLabelWrapVariants`:** `cva("flex flex-col gap-2xs")`, sin `variants` config. Comentario: el `<label>` wrapper que asocia implícitamente el span visible con el control interno (cualquier `labelPosition`).

**Export 3 — `fieldOutsideLabelVariants`:** `cva("px-2xs text-label text-foreground/70")`, sin `variants` config. Comentario: label visible cuando `labelPosition="outside"`.

**Export 4 — `fieldsetVariants` (el box — mantener este nombre EXACTO, es API pública vía el barrel `src/components/forms/index.ts`):**
- Base (D-4/D-5/D-6 aplicados): `cx("group relative flex flex-col min-w-0 transition-colors duration-(--duration-fast) ease-standard", "focus-within:ring-2 focus-within:ring-(--ui-divider) focus-within:ring-offset-2 focus-within:ring-offset-background")`.
- `variants.variant`: idéntico al actual — `solid: SOLID`, `soft: "rounded-xl border border-transparent bg-(--ui-bg)/12"`, `outline: "rounded-xl border-2 border-divider bg-transparent"`, `glass: "rounded-xl border border-(--ui-bg)/20 bg-(--ui-bg)/10 shadow-sm backdrop-blur-md"`, `underline: "rounded-t-sm border-0 border-b-2 border-(--ui-divider) bg-transparent group-focus-within:border-(--ui-bg)"` — conservar el comentario Spanish existente sobre por qué cada variant declara su propio `rounded-*` (mismo patrón que `tabListVariants`).
- `variants.size`: idéntico al actual — `sm: "gap-2xs px-sm py-xs"`, `md: "gap-xs px-md py-sm"`, `lg: "gap-sm px-lg py-md"`.
- `variants.labelPosition`: `{ outside: "", inside: "" }` (D-2, vacío — el contenido real va en `compoundVariants`).
- `variants.notch`: `{ true: "", false: "" }` (D-2, vacío).
- `compoundVariants` (relocar acá la rationale de las líneas 143-149 del `fieldset.tsx` actual sobre por qué se reserva una banda `pt-*` — trimeada, sin referencias a la variable `insidePtClass` que desaparece): 3 entradas, `labelPosition: "inside"` + `notch: false` + `size: "sm"` → `class: "pt-lg"`; mismo con `size: "md"` → `"pt-xl"`; mismo con `size: "lg"` → `"pt-2xl"`. Cuando `notch: true` (sólo ocurre con `size: "sm"` + variant≠underline) ninguna entrada matchea — sin override de padding, igual que el comportamiento actual donde `insidePtClass` queda `undefined` en ese caso.
- `defaultVariants`: `{ variant: DEFAULT_VARIANT, size: DEFAULT_SIZE, labelPosition: DEFAULT_LABEL_POSITION, notch: false }`.

**Export 5 — `fieldLegendVariants`:** `cva(cx("float-none h-0 w-auto max-w-[0.01px] overflow-hidden p-0 transition-[max-width] duration-(--duration-fast) ease-standard", "group-focus-within:max-w-full group-data-[floating=true]:max-w-full"))`, sin `variants` config (D-1 — sólo se renderiza cuando `hasNotch`, pero el string en sí no varía). Relocar acá (trimeado) el comentario Spanish actual sobre la técnica `NotchedOutline` (líneas ~215-223 de `fieldset.tsx`: por qué `h-0`, por qué `float-none`, por qué `overflow-hidden`).

**Export 6 — `fieldFloatingLabelVariants` (el más grande — D-3 aplicado):**
- Base: `"pointer-events-none absolute left-4 rounded-sm bg-transparent text-body text-(--ui-bg) transition-[top,font-size,background-color,color,padding-inline] duration-(--duration-fast) ease-standard"` — nótese `text-(--ui-bg)` YA fijo acá (no hay eje `variant`, D-3).
- `variants.size`: `{ sm: "", md: "", lg: "" }` (D-2, vacío).
- `variants.notch`: `{ true: "", false: "" }` (D-2, vacío).
- `compoundVariants` (4 entradas, contenido idéntico al `floatingLabelClasses` actual — SÓLO se elimina la rama `restingLabelColor`, D-3):
  1. `{ size: "sm", notch: false, class: "top-lg group-focus-within:top-2xs group-focus-within:text-label group-data-[floating=true]:top-2xs group-data-[floating=true]:text-label" }`
  2. `{ size: "md", notch: false, class: "top-xl group-focus-within:top-xs group-focus-within:text-label group-data-[floating=true]:top-xs group-data-[floating=true]:text-label" }`
  3. `{ size: "lg", notch: false, class: "top-2xl group-focus-within:top-sm group-focus-within:text-label group-data-[floating=true]:top-sm group-data-[floating=true]:text-label" }`
  4. `{ size: "sm", notch: true, class: "top-xs group-focus-within:top-0 group-focus-within:-translate-y-1/2 group-focus-within:text-label group-focus-within:px-2xs group-focus-within:bg-(--ui-bg) group-focus-within:text-(--ui-fg) group-data-[floating=true]:top-0 group-data-[floating=true]:-translate-y-1/2 group-data-[floating=true]:text-label group-data-[floating=true]:px-2xs group-data-[floating=true]:bg-(--ui-bg) group-data-[floating=true]:text-(--ui-fg)" }`
- `defaultVariants`: `{ size: DEFAULT_SIZE, notch: false }`.
- Comentario: relocar (trimeado, sin `restingLabelColor`/`insidePtClass`) la rationale actual sobre por qué resting y floating apuntan al mismo destino visual, por qué el caso notch usa `top-xs`/chip en vez de `pt-*`. SUMAR la justificación D-3 completa (por qué ya no hay swap de color por variant) como comentario nuevo, explícito, citando el `/20` de `solid` vs `/12`/`/10` de `soft`/`glass`.

**Export 7 — `fieldContentRevealVariants`:**
- Base: `cx("transition-[opacity,transform] duration-(--duration-fast) ease-standard opacity-0", "group-focus-within:opacity-100 group-focus-within:translate-y-0 group-data-[floating=true]:opacity-100 group-data-[floating=true]:translate-y-0")`.
- `variants.size`: `{ sm: "translate-y-2xs", md: "translate-y-xs", lg: "translate-y-sm" }` — eje directo, SIN `compoundVariants` (es el único eje de esta cva, no hay riesgo de conflicto de tokens).
- `defaultVariants`: `{ size: DEFAULT_SIZE }`.
- Relocar el comentario actual (líneas 198-201) sobre por qué revela el contenido recién cuando el label flota y por qué el `translate-y-*` reusa el token del `gap-*` de `fieldsetVariants`.

**Export 8 — `fieldSideContentVariants`:** `cva("shrink-0 text-(--ui-bg)")`, sin `variants` config. Comentario: reusado tanto para `startContent` como `endContent`.

**Orden de declaración en el archivo:** constantes de default → `SOLID` → los 8 exports en el orden listado arriba (root, labelWrap, outsideLabel, fieldset/box, legend, floatingLabel, contentReveal, sideContent) — mismo orden en que aparecen en el JSX de `fieldset.tsx`, de afuera hacia adentro.
  </action>
  <verify>
    <automated>bunx tsc --noEmit</automated>
    <automated>bunx eslint src/components/forms/variants.ts</automated>
    <automated>grep -c "transition-\[colors,background\]" src/components/forms/variants.ts | grep -qx "0"</automated>
    <automated>grep -c "transition-colors" src/components/forms/variants.ts | grep -vqx "0"</automated>
    <automated>grep -B3 "focus-within:ring-2 focus-within:ring-(--ui-divider)" src/components/forms/variants.ts | grep -q "group relative flex flex-col"</automated>
    <automated>for name in fieldRootVariants fieldLabelWrapVariants fieldOutsideLabelVariants fieldsetVariants fieldLegendVariants fieldFloatingLabelVariants fieldContentRevealVariants fieldSideContentVariants; do grep -q "export const $name" src/components/forms/variants.ts || { echo "MISSING $name"; exit 1; }; done; echo "all 8 exports present"</automated>
  </verify>
  <done>Los 8 `cva` exports existen con los ejes/compoundVariants/defaultVariants especificados; `fieldsetVariants` conserva su nombre y sigue aceptando `{variant, size}` como antes (nuevos ejes `labelPosition`/`notch` opcionales, con default). El focus ring vive en el base string compartido (los 5 variants lo heredan). `transition-[colors,background]` ya no existe; `transition-colors` sí. `bunx tsc --noEmit` limpio (repo-wide) — el `fieldset.tsx` actual (aún sin tocar hasta Task 2) sigue compilando contra la nueva firma porque los ejes nuevos son opcionales. `bunx eslint` limpio en el archivo.</done>
</task>

<task type="auto" tdd="false">
  <name>Task 2: Rewire `fieldset.tsx` — consumir los 8 `cva`, eliminar las 4 ternarias hand-built</name>
  <files>src/components/forms/fieldset.tsx</files>
  <action>
Editar `src/components/forms/fieldset.tsx` (NO reescribir de cero — es un diff quirúrgico sobre el archivo actual).

**Import:** reemplazar `import { fieldsetVariants } from "./variants";` por un import con los 8 nombres: `fieldContentRevealVariants`, `fieldFloatingLabelVariants`, `fieldLabelWrapVariants`, `fieldLegendVariants`, `fieldOutsideLabelVariants`, `fieldRootVariants`, `fieldSideContentVariants`, `fieldsetVariants` (orden alfabético, como ya hace el import de `./types`).

**Eliminar 4 bloques completos** (con sus comentarios Spanish extensos): `insidePtClass` (líneas 150-157 + el comentario 143-149 que lo precede), `restingLabelColor` (línea 163 + comentario 159-162 — este comentario NO se relocaliza, queda obsoleto porque la lógica que explicaba ya no existe; D-3 ya documenta el reemplazo en `variants.ts`), `floatingLabelClasses` (líneas 176-196 + comentario 165-175), `contentRevealClasses` (líneas 202-206 + comentario 198-201). El contenido explicativo de esos comentarios (por qué se reserva la banda, por qué resting/floating apuntan al mismo destino, por qué el `translate-y-*` reusa el `gap-*`) ya se relocalizó a `variants.ts` en Task 1 — NO duplicarlo acá.

**Mantener sin cambios:** todo el bloque de `state`/`showError`/`hasVisibleError`/`resolvedColor`/`infoContent`/`hasValue`/`isLabelFloating`/`resolvedSize`/`resolvedVariant`/`hasNotch` (líneas 112-141, con sus comentarios) — son booleanos/enums derivados en JS, no clases, quedan en el `.tsx` per el brief.

**Reemplazar el JSX (líneas 208-243)** para que cada elemento use su `cva` correspondiente en vez del string/ternaria inline:
- `<fieldset>` raíz: `className={cn(fieldRootVariants(), className)}` (el `className` del consumidor sigue ganando al final, mismo orden que hoy).
- `<label>` wrapper: `className={fieldLabelWrapVariants()}` (sin `cn()`, no hay nada más que combinar acá).
- `<span>` outside label: `className={fieldOutsideLabelVariants()}`.
- `<fieldset>` box interno: `className={cn(fieldsetVariants({ variant, size, labelPosition, notch: hasNotch }), \`color-${resolvedColor}\`)}` — YA NO pasar `"min-w-0"` (fundido al base string en Task 1) ni `insidePtClass` (eliminado, ahora vive como `compoundVariants` dentro de la propia `fieldsetVariants`). `data-floating={isLabelFloating || undefined}` sin cambios.
- `<legend>` del notch: `className={fieldLegendVariants()}`. El `<span>` ghost interno (`"inline-block px-2xs text-label opacity-0"`) queda inline SIN cambios — no está en el inventario de partes a mudar.
- `<span>` floating label (`labelPosition === "inside"`): `className={fieldFloatingLabelVariants({ size: resolvedSize, notch: hasNotch })}`.
- `<div>` de contenido (`flex items-center gap-sm`): `className={cn("flex items-center gap-sm", labelPosition === "inside" && fieldContentRevealVariants({ size: resolvedSize }))}` — el string base `"flex items-center gap-sm"` queda inline (es la estructura del contenedor flex, no una "matriz de clases" del inventario; no se agregó a la lista de 8 exports a propósito, mantiene el diff acotado al inventario dado).
- `<span>` startContent y `<span>` endContent: ambos `className={fieldSideContentVariants()}`.

El resto del JSX (el `<FieldError>`/`<p>` de info fuera del box) queda exactamente igual — no está en el inventario de clases a mudar.
  </action>
  <verify>
    <automated>bunx tsc --noEmit</automated>
    <automated>bunx eslint src/components/forms/fieldset.tsx</automated>
    <automated>bunx prettier --check src/components/forms/fieldset.tsx src/components/forms/variants.ts</automated>
    <automated>grep -Ec "insidePtClass|restingLabelColor|floatingLabelClasses|contentRevealClasses" src/components/forms/fieldset.tsx | grep -qx "0"</automated>
    <automated>for name in fieldRootVariants fieldLabelWrapVariants fieldOutsideLabelVariants "fieldsetVariants(" fieldLegendVariants fieldFloatingLabelVariants fieldContentRevealVariants fieldSideContentVariants; do grep -q -- "$name" src/components/forms/fieldset.tsx || { echo "MISSING call: $name"; exit 1; }; done; echo "all 8 cva calls wired"</automated>
  </verify>
  <done>Cero ocurrencias de `insidePtClass`/`restingLabelColor`/`floatingLabelClasses`/`contentRevealClasses` en el archivo (las 4 ternarias hand-built desaparecieron). Los 8 `cva` de `variants.ts` se consumen desde el JSX en los puntos exactos listados arriba. `bunx tsc --noEmit`/`bunx eslint`/`bunx prettier --check` limpios en ambos archivos tocados.</done>
</task>

<task type="auto">
  <name>Task 3: Verificación visual de paridad (Playwright, dev server fresco, before/after)</name>
  <files></files>
  <action>
Verificación pura — no modifica `variants.ts` ni `fieldset.tsx` (ya quedaron correctos en Tasks 1-2).

1. Matar cualquier instancia de `bun dev` corriendo en el puerto que se vaya a usar (gotcha conocido de 260716-1jp: un dev server viejo sirve bundle stale). Arrancar una instancia FRESCA (`bun dev -p 3001` o similar, con `.next` limpio si hay dudas de cache) SOLO con el estado post-Task-2 (working tree actual, ya con los cambios aplicados).
2. Con Playwright + Chromium (instalar si no está disponible), navegar a `/showcase`, localizar la sección "Fieldset" y capturar:
   - Grid completo de Variant × `labelPosition="outside"` (5 variants) y × `labelPosition="inside"` (5 variants), en reposo.
   - Foco en al menos una instancia de CADA variant en `labelPosition="inside"` (Tab o `.focus()`) — confirmar que el label encoge/sube y el contenido se revela sin overlap, en los 5 variants.
   - Grid de Size (`sm`/`md`/`lg`) × outside/inside, en reposo y con foco en la fila inside.
   - Cierre (zoom) del caso `size="sm"` + `labelPosition="inside"` con una variant CON borde (usar `outline`, como hizo 260716-1jp — `solid` no tiene borde visible para confirmar el corte) enfocado, para confirmar que el notch sigue siendo un corte real de borde vía `<legend>` (no una máscara).
3. **Chequeo específico D-3 (obligatorio, no opcional):** capturar `variant="solid"` + `labelPosition="inside"` en reposo Y enfocado — confirmar visualmente que el label (`text-(--ui-bg)` sobre `bg-(--ui-bg)/20`) es LEGIBLE en ambos estados. Si no lo es, es un blocker — no commitear Task 2 sin resolverlo (documentar cualquier ajuste como desviación).
4. **Chequeo específico D-4 (bug fix, obligatorio):** enfocar una instancia de CADA variant que NO sea `solid` (`soft`/`outline`/`glass`/`underline`) y confirmar que el anillo de foco (`ring-2` + `ring-(--ui-divider)` + offset) ahora es visible — antes de este refactor sólo `solid` lo tenía.
5. Confirmar `getBoundingClientRect()` del box `size="sm"`+`inside`+notch sigue teniendo la misma altura que `size="sm"`+`outside` (paridad ya establecida en 260716-1jp — no debe haber regresado el bug de la "anonymous fieldset content box").
6. `bunx tsc --noEmit` y `bunx eslint src` (repo-wide) en verde como cierre final.

Nota: las diferencias visuales esperadas y CORRECTAS (no reportar como regresión) son exactamente las de D-3 (color del label en `solid`, ahora `--ui-bg` en vez de `--ui-fg`) y D-4 (ring de foco ahora visible en soft/outline/glass/underline). Cualquier OTRA diferencia visual es una regresión real a corregir antes de dar la tarea por completa.
  </action>
  <verify>
    <automated>curl -s -o /dev/null -w "%{http_code}" http://localhost:3001/showcase | grep -q 200</automated>
    <automated>bunx tsc --noEmit</automated>
    <automated>bunx eslint src</automated>
  </verify>
  <done>Playwright confirma: cero overlap de texto en las 10 celdas (5 variants × outside/inside) en reposo y enfocadas; label de `solid` legible en reposo y flotando (D-3); anillo de foco visible en soft/outline/glass/underline (D-4, antes ausente); notch de `size="sm"`+`inside` sigue siendo un corte real de borde con altura idéntica a `size="sm"`+`outside` (40px = 40px, paridad con 260716-1jp). `/showcase` responde 200. `bunx tsc --noEmit`/`bunx eslint src` limpios repo-wide (los ~192 errores preexistentes en `src/modules/forms/**` y otras showcase sections, ajenos a esta pasada, no cuentan).</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

Ninguna — este refactor no toca inputs de usuario, red, auth, ni acceso a datos. Es una reorganización de clases CSS/Tailwind (presentacional/markup) entre dos archivos client-side (`fieldset.tsx`, `variants.ts`), sin cambios de comportamiento funcional salvo dos bug fixes visuales (D-4/D-5) y una simplificación de color justificada (D-3).

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-260717-01 | Information Disclosure | `fieldFloatingLabelVariants` (label legibility) | accept | No es un threat de seguridad — es un riesgo de UX (label ilegible) mitigado por verificación visual explícita en Task 3 (D-3), no por controles de seguridad. |

No hay superficie nueva de ataque: cero nuevos endpoints, cero cambios de auth, cero acceso a datos, cero parsing de input no confiable. Fuera de alcance de STRIDE real.
</threat_model>

<verification>
- `bunx tsc --noEmit` limpio (repo-wide) tras cada task.
- `bunx eslint` limpio en los archivos tocados (`variants.ts`, `fieldset.tsx`) tras cada task; `bunx eslint src` (repo-wide) limpio al cierre de Task 3, sin contar los ~192 errores preexistentes documentados en 260715-wu1/260716-1jp.
- `bunx prettier --check` limpio en ambos archivos.
- Cero ocurrencias de `insidePtClass`/`restingLabelColor`/`floatingLabelClasses`/`contentRevealClasses` en `fieldset.tsx` tras Task 2.
- Los 8 exports `cva` existen en `variants.ts` y se consumen desde `fieldset.tsx` en los 8 puntos exactos del JSX.
- Verificación visual Playwright (Task 3) confirma cero regresiones fuera de las 2 diferencias explícitamente sancionadas (D-3, D-4).
</verification>

<success_criteria>
- Cero clases hand-built que varíen por `variant`/`size`/`labelPosition`/`notch` quedan inline en `fieldset.tsx` — todas viven en `variants.ts` como `cva`.
- `fieldset.tsx` sólo invoca `xVariants(...)` + `cn()` para combinar con `className`/`color-*` dinámicos — nunca construye una ternaria de clases a mano.
- El mecanismo `--ui-bg/fg/divider` + `color-${resolvedColor}` permanece 100% fuera de cualquier `cva` (sin cambios).
- Los 2 bugs preexistentes (focus ring perdido en 4/5 variants; `transition-[colors,background]` inválido) quedan corregidos.
- El render de `/showcase` (sección Fieldset) es idéntico al estado previo, salvo las 2 diferencias explícitamente sancionadas (D-3 color del label en `solid`; D-4 ring de foco restaurado en 4 variants) — confirmado con Playwright, no asumido.
</success_criteria>

<output>
Al terminar, crear `.planning/quick/260717-rzx-fieldset-consolidar-todas-las-clases-des/260717-rzx-SUMMARY.md` (formato estándar de SUMMARY del executor).
</output>
