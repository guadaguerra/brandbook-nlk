import { cva, cx } from "class-variance-authority";
import { DropdownVariant } from "./types";

const DEFAULT_VARIANT: DropdownVariant = "solid";

// Surface del popup (mismo eje que Dialog/Sheet/Popover): solid/outline/glass. glass /70 para que el frost se perciba.
export const dropdownSurfaceVariants = cva("", {
	variants: {
		variant: {
			solid: "bg-base text-foreground",
			outline: "bg-base text-foreground border-2 border-divider",
			glass: "bg-base/70 text-foreground backdrop-blur-md border border-divider/60",
		},
	},
	defaultVariants: { variant: DEFAULT_VARIANT },
});

// Item: texto y highlight derivan del color activo (--ui-bg lo re-apunta color-{name} del item).
// default → --ui-bg = foreground (texto normal, highlight gris tenue); danger/success/etc → texto y tint del color.
export const dropdownItemVariants = cva(
	cx(
		"relative flex cursor-default select-none items-center gap-xs",
		"px-md py-xs text-label rounded-md",
		"text-(--ui-bg) outline-none transition-colors duration-(--duration-fast)",
		"data-highlighted:bg-(--ui-bg)/10 data-highlighted:text-(--ui-bg)",
		"data-disabled:pointer-events-none data-disabled:opacity-50",
		"motion-reduce:transition-none",
	),
);

// Arrow: cuadrado rotado que reusa la surface para matchear siempre. Base UI lo centra en el eje transversal;
// el offset data-[side] lo empuja medio-afuera del borde y el popup (z-10) pinta la mitad interna.
export const dropdownArrowVariants = cva(
	cx("absolute size-2 rotate-45 rounded-[2px]", "data-[side=top]:-bottom-2xs data-[side=bottom]:-top-2xs data-[side=left]:-right-2xs data-[side=right]:-left-2xs"),
	{
		variants: {
			variant: {
				solid: "bg-base",
				outline: "bg-base border-2 border-divider",
				glass: "bg-base/70 border border-divider/60 backdrop-blur-md",
			},
		},
		defaultVariants: { variant: DEFAULT_VARIANT },
	},
);
