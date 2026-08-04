import { cva, cx } from "class-variance-authority";
import { ToggleGroupVariant, ToggleSize } from "./types";

export const DEFAULT_VARIANT: ToggleGroupVariant = "solid";

export const DEFAULT_SIZE: ToggleSize = "md";

// Contenedor del grupo — mismo molde que tabListVariants (D-09): superficie que envuelve los
// items, sin eje color (el color vive por-Toggle vía --ui-*, ver toggleItemVariants). Roving
// tabindex y type single/multiple los gestiona Base UI (prop `multiple`); acá sólo estilo.
export const toggleGroupVariants = cva(cx("relative inline-flex text-foreground"), {
	variants: {
		variant: {
			solid: "bg-element rounded-lg",
			soft: "bg-element/35 backdrop-blur-xl rounded-lg",
			outline: "bg-element border-2 border-divider rounded-lg",
			glass: "bg-linear-to-tr from-element/20 to-element/50 border border-divider/50 backdrop-blur-md shadow-md rounded-lg",
		},
		size: {
			xs: "gap-2xs p-0.5",
			sm: "gap-2xs p-0.5",
			md: "gap-2xs p-1",
			lg: "gap-2xs p-1.5",
			xl: "gap-2xs p-1.5",
		},
		orientation: {
			horizontal: "flex-row items-center",
			vertical: "flex-col items-stretch",
		},
	},
	defaultVariants: {
		variant: DEFAULT_VARIANT,
		size: DEFAULT_SIZE,
		orientation: "horizontal",
	},
});

// Cada Toggle — mismo molde que tabTriggerVariants: hit-area invisible ≥44px (D-11), ring
// canónico ring-(--ui-divider) (D-22), estado data-pressed estilizado igual que aria-selected en
// Tabs (ToggleDataAttributes.d.ts verificado: sólo "pressed" existe, ausente cuando no está
// presionado — por eso `hover:not-data-pressed:*` en vez de `aria-[selected=false]:*`). Cruce
// variant × color vía --ui-* + .color-{name} (D-09), nunca compoundVariants.
export const toggleItemVariants = cva(
	cx(
		"relative inline-flex items-center justify-center rounded-md",
		"font-medium select-none cursor-pointer outline-none whitespace-nowrap",
		"transition-colors duration-(--duration-fast) ease-standard",
		"motion-reduce:transition-none",
		"focus-visible:ring-2 focus-visible:ring-(--ui-divider) focus-visible:ring-offset-1 focus-visible:ring-offset-base",
		"disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed",
		// Hit-area invisible ≥44px sin agrandar el texto/ícono visual (D-11) — mismo mecanismo que Chip/Pagination/Tabs.
		"after:absolute after:content-['']",
	),
	{
		variants: {
			variant: {
				solid: cx(
					"hover:not-data-pressed:text-(--ui-bg)",
					"data-pressed:bg-(--ui-bg) data-pressed:text-(--ui-fg) data-pressed:shadow-sm",
					"data-pressed:hover:bg-(--ui-bg)/90",
				),
				soft: cx("hover:not-data-pressed:text-(--ui-bg)", "data-pressed:bg-(--ui-bg)/15 data-pressed:text-(--ui-bg)", "data-pressed:hover:bg-(--ui-bg)/25"),
				outline: cx("hover:not-data-pressed:text-(--ui-bg)", "data-pressed:border-2 data-pressed:border-(--ui-bg) data-pressed:text-(--ui-bg)"),
				glass: cx(
					"hover:not-data-pressed:text-(--ui-bg)",
					"data-pressed:bg-(--ui-bg)/15 data-pressed:text-(--ui-bg) data-pressed:backdrop-blur-md data-pressed:border data-pressed:border-(--ui-bg)/25",
				),
			},
			size: {
				xs: "h-7 min-w-7 px-2 text-label after:-inset-2",
				sm: "h-8 min-w-8 px-2.5 text-label after:-inset-1.5",
				md: "h-10 min-w-10 px-3 text-label after:-inset-0.5",
				lg: "h-11 min-w-11 px-3.5 text-body",
				xl: "h-12 min-w-12 px-4 text-body",
			},
		},
		defaultVariants: {
			variant: DEFAULT_VARIANT,
			size: DEFAULT_SIZE,
		},
	},
);
