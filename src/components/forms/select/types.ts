import type { ReactNode } from "react";

export type SelectOption = {
	value: string;
	label: ReactNode;
	disabled?: boolean;
};

/**
 * Eje de superficie del popup -- deliberadamente MAS ANGOSTO que `FieldVariant` (que tambien
 * incluye `soft`/`underline`): esas dos no tienen precedente de popup-surface en `dropdown/`/
 * `popover/`/`dialog/`/`sheet/`. `select.tsx` resuelve el `Fieldset.variant` activo a este eje
 * (fallback `solid` para `soft`/`underline`/sin variant).
 */
export type SelectPopupVariant = "solid" | "outline" | "glass";
