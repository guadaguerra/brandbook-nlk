import { cva, type VariantProps } from "class-variance-authority";

// Alert variants: color axis via --ui-* CSS vars, matching Button/Badge mold (D-09).
// Consumer sets color= which adds .color-{name} class to re-point --ui-* vars.
// No compoundVariants — the color axis is orthogonal and lineal (D-09 pattern).

export const alertVariants = cva(
	// Base: layout, radius, border, padding
	"relative flex w-full items-start gap-sm rounded-lg border px-md py-sm",
	{
		variants: {
			variant: {
				// Color axis flows through --ui-* CSS vars; .color-{name} blocks re-point them.
				solid: "border-(--ui-bg) bg-(--ui-bg) text-(--ui-fg)",
				soft: "border-(--ui-bg)/25 bg-(--ui-bg)/10 text-(--ui-text)",
				outline: "border-(--ui-border) bg-transparent text-(--ui-text)",
				// Glassmorphism: translucent color tint + backdrop blur + thin color border.
				glass: "border-(--ui-bg)/25 bg-(--ui-bg)/10 text-(--ui-text) backdrop-blur-md",
			},
		},
		defaultVariants: { variant: "soft" },
	},
);

export type AlertVariants = VariantProps<typeof alertVariants>;
