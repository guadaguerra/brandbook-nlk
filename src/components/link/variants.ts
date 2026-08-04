import { cva, cx } from "class-variance-authority";

export const linkVariants = cva(
	cx(
		"inline-flex items-center gap-2xs font-medium",
		"transition-colors duration-(--duration-fast) ease-standard motion-reduce:transition-none",
		"outline-none rounded-sm focus-visible:ring-2 focus-visible:ring-(--ui-divider) focus-visible:ring-offset-2 focus-visible:ring-offset-(--color-background)",
	),
	{
		variants: {
			size: {
				xs: "text-label",
				sm: "text-label",
				md: "text-body",
				lg: "text-heading",
				xl: "text-display",
			},
			underline: {
				always: "text-(--ui-bg) underline underline-offset-2 decoration-1 hover:decoration-2",
				hover: "text-(--ui-bg) underline-offset-2 decoration-1 hover:underline hover:decoration-2",
				none: "text-(--ui-bg)/80 hover:text-(--ui-bg)",
			},
		},
		defaultVariants: { size: "md", underline: "none" },
	},
);
