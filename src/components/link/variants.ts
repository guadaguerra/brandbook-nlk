import { cva, cx } from "class-variance-authority";

export const linkVariants = cva(
	cx(
		"inline-flex items-center gap-2xs text-(--ui-bg) hover:underline underline-offset-2 decoration-1",
		"font-medium transition-colors duration-(--duration-fast) ease-standard",
		"outline-none rounded-sm focus-visible:ring-2 focus-visible:ring-(--ui-divider) focus-visible:ring-offset-2 focus-visible:ring-offset-(--color-background)",
		"hover:decoration-2 motion-reduce:transition-none",
	),
	{
		variants: {
			size: {
				xs: "text-xs",
				sm: "text-sm",
				md: "text-md",
				lg: "text-lg",
				xl: "text-xl",
			},
		},
		defaultVariants: { size: "md" },
	},
);
