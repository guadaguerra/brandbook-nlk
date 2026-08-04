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
		"relative inline-flex items-center justify-center rounded-md select-none cursor-pointer",
		"font-medium transition-colors duration-(--duration-fast) ease-standard",
		"outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider)",
		"after:absolute after:content-['']",
		"disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed motion-reduce:transition-none",
		// Modo as-link: prev/next deshabilitados son <span data-disabled> (no soportan :disabled nativo).
		"data-disabled:opacity-50 data-disabled:pointer-events-none data-disabled:cursor-not-allowed",
	),
	{
		variants: {
			// Alturas ancladas a buttonVariants.size (D-c del Goal). md pasa de h-11 (44px) a h-10 (40px);
			// el hit-area ≥44px (D-11) se preserva vía el pseudo-elemento `after` invisible (mismo mecanismo
			// que Chip removable en 14-11) -- `lg`/`xl` ya superan 44px visualmente y no lo necesitan.
			size: {
				xs: "h-7 min-w-7 px-1.5 text-label after:-inset-2",
				sm: "h-8 min-w-8 px-2 text-label after:-inset-1.5",
				md: "h-10 min-w-10 px-2.5 text-label after:-inset-0.5",
				lg: "h-11 min-w-11 px-3 text-body",
				xl: "h-12 min-w-12 px-3.5 text-body",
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
