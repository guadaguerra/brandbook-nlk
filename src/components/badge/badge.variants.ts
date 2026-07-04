import { cva, cx, type VariantProps } from "class-variance-authority";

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
				outline: "bg-transparent text-(--ui-bg) border border-(--ui-divider)",
				glass: "bg-(--ui-bg)/25 text-(--ui-bg) backdrop-blur-md border border-(--ui-divider)/25",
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
