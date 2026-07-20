import type { ReactNode } from "react";

export type ComboboxOptionData = {
	value: string;
	label: ReactNode;
	disabled?: boolean;
};

/**
 * Firma del render-prop `children` cuando `Combobox` recibe `items` (G-04). Espeja el callback de
 * `Array.prototype.map` -- `item`/`index`/`array` -- mismo contrato que `SelectItemRenderFn`
 * (`select/types.ts`), adaptado al value shape de `Combobox`.
 */
export type ComboboxItemRenderFn<T> = (item: T, index: number, array: T[]) => ReactNode;

/**
 * Eje de superficie del popup -- mismo axis angosto que `SelectPopupVariant` (`select/types.ts`):
 * deliberadamente MAS ANGOSTO que `FieldVariant` (que tambien incluye `soft`/`underline`), esas dos
 * no tienen precedente de popup-surface en `dropdown/`/`popover/`/`dialog/`/`sheet/`. `combobox.tsx`
 * resuelve el `Fieldset.variant` activo a este eje (fallback `solid` para `soft`/`underline`/sin variant).
 */
export type ComboboxPopupVariant = "solid" | "outline" | "glass";
