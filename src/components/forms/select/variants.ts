import { cva, cx } from "class-variance-authority";
import { SelectPopupVariant } from "./types";

const DEFAULT_POPUP_VARIANT: SelectPopupVariant = "solid";

// Trigger: superficie transparente/bare -- el box (border/bg/padding/radio/focus-ring) ya lo aporta
// el `Fieldset` que envuelve el `Select` (mismo tratamiento que `textFieldVariants` en
// `src/components/forms/variants.ts`). No duplicar un segundo box visible aca. `min-w-0` (G-03):
// sin esto un flex child rehusa achicarse debajo del ancho intrinseco de su contenido, por lo que
// el Trigger (incluido el chevron final) desbordaba el box con borde del Fieldset en vez de quedar
// contenido por el.
export const selectTriggerVariants = cva("flex min-w-0 w-full items-center justify-between gap-sm bg-transparent text-body text-foreground focus-visible:outline-none");

// Popup: duplicado deliberado (D-16, "NO existe src/components/_lib/") del shape de
// `dropdownSurfaceVariants` (src/components/dropdown/variants.ts) -- mismo eje solid/outline/glass.
export const selectPopupVariants = cva("", {
	variants: {
		variant: {
			solid: "bg-base text-foreground",
			outline: "bg-base text-foreground border-2 border-divider",
			glass: "bg-base/70 text-foreground backdrop-blur-md border border-divider/60",
		},
	},
	defaultVariants: { variant: DEFAULT_POPUP_VARIANT },
});

// Item: duplicado deliberado del shape de `dropdownItemVariants` -- Base UI's `Select.Item` expone
// los mismos `data-highlighted`/`data-disabled` que `Menu.Item` (verificado contra
// node_modules/@base-ui/react/select/item/SelectItemDataAttributes.d.ts). `text-(--ui-bg)` lee la
// var seteada por la clase `color-{name}` aplicada al MISMO elemento (mismo mecanismo que
// `DropdownItem`) -- necesario porque el popup vive portaleado fuera del subarbol DOM del
// `Fieldset`, asi que no puede heredar `--ui-bg` de la clase `color-*` del `<fieldset>`.
export const selectItemVariants = cva(
	cx(
		"relative flex cursor-default select-none items-center gap-xs",
		"px-md py-xs text-label rounded-md",
		"text-(--ui-bg) outline-none transition-colors duration-(--duration-fast)",
		"data-highlighted:bg-(--ui-bg)/10 data-highlighted:text-(--ui-bg)",
		"data-disabled:pointer-events-none data-disabled:opacity-50",
		"motion-reduce:transition-none",
	),
);
