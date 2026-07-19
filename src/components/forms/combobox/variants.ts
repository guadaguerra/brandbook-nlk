import { cva, cx } from "class-variance-authority";
import { ComboboxPopupVariant } from "./types";

const DEFAULT_POPUP_VARIANT: ComboboxPopupVariant = "solid";

// Input: superficie transparente/bare -- el box (border/bg/padding/radio/focus-ring) ya lo aporta el
// `Fieldset` que envuelve el `Combobox` (mismo tratamiento que `textFieldVariants` en
// `src/components/forms/variants.ts`, del cual este cva es un mirror reducido al axis solid/outline/
// glass/soft usado por el input de texto -- `underline` cae al tratamiento de `solid` porque el
// input en si no dibuja el borde).
export const comboboxInputVariants = cva("w-full bg-transparent text-body focus-visible:outline-none", {
	variants: {
		variant: {
			solid: "text-foreground placeholder:text-foreground/40",
			underline: "text-foreground placeholder:text-foreground/40",
			outline: "text-foreground placeholder:text-foreground/40",
			soft: "text-(--ui-bg) placeholder:text-(--ui-bg)/60",
			glass: "text-(--ui-bg) placeholder:text-(--ui-bg)/60",
		},
	},
});

// Popup: duplicado deliberado (D-16, "NO existe src/components/_lib/") del shape de
// `selectPopupVariants` (src/components/forms/select/variants.ts), a su vez duplicado de
// `dropdownSurfaceVariants` -- mismo eje solid/outline/glass.
export const comboboxPopupVariants = cva("", {
	variants: {
		variant: {
			solid: "bg-base text-foreground",
			outline: "bg-base text-foreground border-2 border-divider",
			glass: "bg-base/70 text-foreground backdrop-blur-md border border-divider/60",
		},
	},
	defaultVariants: { variant: DEFAULT_POPUP_VARIANT },
});

// Item: duplicado deliberado del shape de `selectItemVariants` -- Base UI's `Combobox.Item` expone
// los mismos `data-highlighted`/`data-disabled` que `Select.Item`/`Menu.Item`. `text-(--ui-bg)` lee
// la var seteada por la clase `color-{name}` aplicada al MISMO elemento (mismo mecanismo que
// `DropdownItem`/`SelectItem`) -- necesario porque el popup vive portaleado fuera del subarbol DOM
// del `Fieldset`.
export const comboboxItemVariants = cva(
	cx(
		"relative flex cursor-default select-none items-center gap-xs",
		"px-md py-xs text-label rounded-md",
		"text-(--ui-bg) outline-none transition-colors duration-(--duration-fast)",
		"data-highlighted:bg-(--ui-bg)/10 data-highlighted:text-(--ui-bg)",
		"data-disabled:pointer-events-none data-disabled:opacity-50",
		"motion-reduce:transition-none",
	),
);

// Chip (multi-value, D-10 -- Combobox-exclusive, `select/` no tiene modulo chip): pill compacta,
// mismo tratamiento tonal `soft` que `badgeVariants` (src/components/badge/variants.ts) --
// `bg-(--ui-bg)/15 text-(--ui-bg)` -- pero con la escala de spacing/radius propia de un chip
// removible (gap para separar el label del boton de remove).
export const comboboxChipVariants = cva(
	cx(
		"inline-flex items-center gap-2xs",
		"px-xs py-2xs text-label rounded-full",
		"bg-(--ui-bg)/15 text-(--ui-bg)",
		"data-disabled:pointer-events-none data-disabled:opacity-50",
	),
);
