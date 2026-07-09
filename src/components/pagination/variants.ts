import { cva, cx, type VariantProps } from "class-variance-authority";
import { PaginationSize, PaginationVariant } from "./types";

const DEFAULT_VARIANT: PaginationVariant = "solid";

const DEFAULT_SIZE: PaginationSize = "md";

// Ítems de paginación (prev/next/page). Misma capa --ui-* que buttonVariants (D-09, D-20).
// El eje `variant` sólo pinta la página ACTIVA (como un Button de esa variante); las páginas
// inactivas y los controles prev/next quedan ghost/tint-on-hover para no competir con la activa.
// Cruce variant × active vía compoundVariants (legítimo); el color sigue por --ui-* CSS var, no acá.
export const paginationItemVariants = cva(
	cx(
		"inline-flex items-center justify-center rounded-md select-none cursor-pointer",
		"font-medium transition-colors duration-(--duration-fast) ease-standard",
		"outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider)",
		"disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed motion-reduce:transition-none",
	),
	{
		variants: {
			size: {
				xs: "h-8 min-w-8 px-1.5 text-label",
				sm: "h-9 min-w-9 px-2 text-label",
				md: "h-11 min-w-11 px-2.5 text-label",
				lg: "h-12 min-w-12 px-3 text-body",
				xl: "h-14 min-w-14 px-3.5 text-body",
			},
			variant: { solid: "", soft: "", outline: "", glass: "" },
			active: {
				true: "",
				false: "text-foreground hover:bg-(--ui-bg)/10 hover:text-(--ui-bg)",
			},
		},
		compoundVariants: [
			{ active: true, variant: "solid", class: "bg-(--ui-bg) text-(--ui-fg) shadow-sm" },
			{ active: true, variant: "soft", class: "bg-(--ui-bg)/15 text-(--ui-bg)" },
			{ active: true, variant: "outline", class: "border-2 border-(--ui-bg) text-(--ui-bg)" },
			{ active: true, variant: "glass", class: "bg-(--ui-bg)/15 text-(--ui-bg) backdrop-blur-md border border-(--ui-bg)/25 shadow-sm" },
		],
		defaultVariants: { variant: DEFAULT_VARIANT, size: DEFAULT_SIZE, active: false },
	},
);

export type PaginationItemVariants = VariantProps<typeof paginationItemVariants>;
