import { cva, type VariantProps } from "class-variance-authority";

// Badge variants: color axis via --ui-* CSS vars, matching Button mold (D-09).
// Consumer sets color= which adds .color-{name} class to re-point --ui-* vars.
// No compoundVariants — the color axis is orthogonal and lineal (D-09 pattern).

export const badgeVariants = cva(
	// Base: layout, font, radius, transition
	"inline-flex items-center justify-center gap-2xs rounded-full " +
		"font-medium text-label transition-colors duration-(--duration-fast) ease-(--ease-standard) " +
		"motion-reduce:transition-none",
	{
		variants: {
			variant: {
				// Color axis flows through --ui-* CSS vars; .color-{name} blocks re-point them.
				solid: "bg-(--ui-bg) text-(--ui-fg)",
				soft: "bg-(--ui-bg)/15 text-(--ui-text)",
				outline: "border border-(--ui-border) text-(--ui-text) bg-transparent",
				// Glassmorphism: translucent color tint + backdrop blur + thin color border.
				glass: "bg-(--ui-bg)/15 text-(--ui-text) backdrop-blur-md border border-(--ui-bg)/25",
				// dot: superficie suave; badge.tsx renderiza un punto indicador de estado antes del label.
				dot: "bg-(--ui-bg)/15 text-(--ui-text)",
			},
			size: {
				sm: "px-xs py-0.5",
				md: "px-sm py-1",
			},
		},
		defaultVariants: { variant: "solid", size: "md" },
	},
);

export type BadgeVariants = VariantProps<typeof badgeVariants>;
