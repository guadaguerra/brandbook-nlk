import { cva, type VariantProps } from "class-variance-authority";

// Badge variants: color axis via --ui-* CSS vars, matching Button mold (D-09).
// Consumer sets color= which adds .color-{name} class to re-point --ui-* vars.
// No compoundVariants — the color axis is orthogonal and lineal (D-09 pattern).

export const badgeVariants = cva(
	// Base: layout, font, radius, transition
	"inline-flex items-center justify-center gap-[--spacing-xs] rounded-[--radius-full] " +
		"font-[--font-weight-medium] text-[--text-label] transition-colors duration-[--duration-fast] ease-[--ease-standard] " +
		"motion-reduce:transition-none",
	{
		variants: {
			variant: {
				// Color axis flows through --ui-* CSS vars; .color-{name} blocks re-point them.
				solid: "bg-[--ui-bg] text-[--ui-fg]",
				soft: "bg-[--ui-bg]/15 text-[--ui-bg]",
				outline: "border border-[--ui-border] text-[--ui-bg] bg-transparent",
			},
			size: {
				sm: "px-[--spacing-xs] py-0.5",
				md: "px-[--spacing-sm] py-1",
			},
		},
		defaultVariants: { variant: "solid", size: "md" },
	},
);

export type BadgeVariants = VariantProps<typeof badgeVariants>;
