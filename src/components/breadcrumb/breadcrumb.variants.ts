import { cva, cx, type VariantProps } from "class-variance-authority";

// Breadcrumb item navegable: eje de color via --ui-* CSS vars (D-09), igual molde que Button/Link.
// El consumidor (o el contenedor <Breadcrumb>) setea color= → agrega .color-{name} que re-apunta las --ui-*.
// La página actual (último ítem) y los ítems sin destino NO usan estas variantes: se renderizan con
// estilo fijo (foreground / muted) y sin interacción — ver breadcrumb-item.tsx.

export const breadcrumbItemVariants = cva(
	cx(
		"inline-flex items-center gap-2xs rounded-sm px-xs py-0.5 text-(--ui-bg)",
		"transition-colors duration-(--duration-fast) ease-(--ease-standard) motion-reduce:transition-none",
		"outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-(--color-background)",
	),
	{
		variants: {
			variant: {
				solid: "hover:bg-(--ui-bg) hover:text-(--ui-fg)",
				soft: "hover:bg-(--ui-bg)/15",
				outline: "border border-(--ui-divider) hover:bg-(--ui-bg)/10",
				glass: "backdrop-blur-md hover:bg-(--ui-bg)/15",
			},
		},
		defaultVariants: { variant: "soft" },
	},
);

export type BreadcrumbItemVariants = VariantProps<typeof breadcrumbItemVariants>;
