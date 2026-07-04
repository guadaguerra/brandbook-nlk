import { cva, type VariantProps } from "class-variance-authority";

// Variantes para los ítems de paginación (prev/next/page).
// Misma capa --ui-* que buttonVariants (D-09, D-20).
export const paginationItemVariants = cva(
	// Base: 44px min touch target (WCAG 2.5.8), focus ring, transitions
	"inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-md " +
		"text-label font-medium " +
		"transition-colors duration-(--duration-fast) ease-(--ease-standard) " +
		"outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider) " +
		"disabled:opacity-50 disabled:pointer-events-none motion-reduce:transition-none",
	{
		variants: {
			variant: {
				// Página activa: sólido con --ui-bg (primario por default, sobrerideable con .color-*)
				active: "bg-(--ui-bg) text-(--ui-fg)",
				// Página inactiva: ghost sutil
				ghost: "bg-transparent text-foreground hover:bg-muted",
				// Prev/next: ghost con borde
				outline: "border border-divider bg-transparent text-foreground hover:bg-muted",
			},
		},
		defaultVariants: { variant: "ghost" },
	},
);

export type PaginationItemVariants = VariantProps<typeof paginationItemVariants>;
