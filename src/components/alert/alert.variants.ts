import { cva } from "class-variance-authority";

// Alert variants: color axis via --ui-* CSS vars, matching Button/Badge mold (D-09).
// Consumer sets color= which adds .color-{name} class to re-point --ui-* vars.
// No compoundVariants — the color axis is orthogonal and lineal (D-09 pattern).

export const alertVariants = cva("relative flex w-full items-start gap-sm rounded-lg px-md py-sm", {
	variants: {
		variant: {
			solid: "bg-(--ui-bg) text-(--ui-fg) shadow-sm",
			soft: "bg-(--ui-bg)/15 text-(--ui-bg) backdrop-blur-md",
			outline: "bg-transparent text-(--ui-bg) border border-(--ui-divider)",
			glass: "bg-(--ui-bg)/25 text-(--ui-bg) border border-(--ui-divider) backdrop-blur-md",
		},
	},
	defaultVariants: { variant: "soft" },
});
