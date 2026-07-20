import { cva, cx } from "class-variance-authority";

export const checkboxRootVariants = cva(
	cx(
		"inline-flex items-center justify-center border border-divider",
		"data-disabled:opacity-50 data-disabled:pointer-events-none",
		"transition-colors duration-(--duration-fast)",
		"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider)",
		"data-checked:bg-(--ui-bg) data-checked:border-(--ui-bg) data-indeterminate:bg-(--ui-bg) data-indeterminate:border-(--ui-bg)",
	),
	{
		variants: {
			variant: {
				solid: "bg-surface",
			},
			size: {
				sm: "size-4 rounded-xs",
				md: "size-5 rounded-sm",
				lg: "size-6 rounded-sm",
			},
		},
		defaultVariants: { size: "sm", variant: "solid" },
	},
);
