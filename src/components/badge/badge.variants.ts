import { cva, cx, type VariantProps } from "class-variance-authority";

// Badge variants: color axis via --ui-* CSS vars, matching Button mold (D-09).
// Consumer sets color= which adds .color-{name} class to re-point --ui-* vars.
// No compoundVariants — the color axis is orthogonal and lineal (D-09 pattern).

export const badgeVariants = cva(
	cx(
		"inline-flex items-center justify-center gap-2xs rounded-full",
		"font-medium text-label transition-colors duration-(--duration-fast) ease-(--ease-standard)",
		"motion-reduce:transition-none",
	),
	{
		variants: {
			variant: {
				solid: "bg-(--ui-bg) text-(--ui-fg)",
				soft: "bg-(--ui-bg)/15 text-(--ui-bg)",
				outline: "border border-(--ui-divider) text-(--ui-bg) bg-transparent",
				glass: "bg-(--ui-bg)/15 text-(--ui-bg) backdrop-blur-md border border-(--ui-divider)/25",
				dot: "text-(--ui-foreground)",
			},
			size: {
				xs: "px-px py-px",
				sm: "px-xs py-0.5",
				md: "px-sm py-1",
				lg: "px-md py-1.5",
				xl: "px-lg py-2",
			},
		},
		defaultVariants: { variant: "solid", size: "md" },
	},
);

export type BadgeVariants = VariantProps<typeof badgeVariants>;
