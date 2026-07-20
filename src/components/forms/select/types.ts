import type { ReactNode } from "react";

export type SelectOptionData = {
	value: string;
	label: ReactNode;
	disabled?: boolean;
};

/**
 * Firma del render-prop `children` cuando `Select` recibe `items` (G-04). Espeja el callback de
 * `Array.prototype.map` -- `item`/`index`/`array` -- para que el caller pueda derivar contenido
 * custom por item sin perder acceso a los siblings.
 */
export type SelectItemRenderFn<T> = (item: T, index: number, array: T[]) => ReactNode;

/**
 * Eje de superficie del popup -- deliberadamente MAS ANGOSTO que `FieldVariant` (que tambien
 * incluye `soft`/`underline`): esas dos no tienen precedente de popup-surface en `dropdown/`/
 * `popover/`/`dialog/`/`sheet/`. `select.tsx` resuelve el `Fieldset.variant` activo a este eje
 * (fallback `solid` para `soft`/`underline`/sin variant).
 */
export type SelectPopupVariant = "solid" | "outline" | "glass";
