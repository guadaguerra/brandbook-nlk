import type { ReactNode } from "react";

export type ComboboxOption = {
	value: string;
	label: ReactNode;
	disabled?: boolean;
};

/**
 * Eje de superficie del popup -- mismo axis angosto que `SelectPopupVariant` (`select/types.ts`):
 * deliberadamente MAS ANGOSTO que `FieldVariant` (que tambien incluye `soft`/`underline`), esas dos
 * no tienen precedente de popup-surface en `dropdown/`/`popover/`/`dialog/`/`sheet/`. `combobox.tsx`
 * resuelve el `Fieldset.variant` activo a este eje (fallback `solid` para `soft`/`underline`/sin variant).
 */
export type ComboboxPopupVariant = "solid" | "outline" | "glass";
