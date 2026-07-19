import { cva } from "class-variance-authority";

export const checkboxRootVariants = cva(
	"inline-flex items-center justify-center rounded-sm border border-divider data-[checked]:bg-(--ui-bg) data-[checked]:border-(--ui-bg) data-[indeterminate]:bg-(--ui-bg) data-[indeterminate]:border-(--ui-bg) data-disabled:opacity-50 data-disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider) transition-colors duration-(--duration-fast)",
	{
		variants: {
			size: {
				sm: "size-3.5",
				md: "size-4",
				lg: "size-5",
			},
		},
		defaultVariants: { size: "md" },
	},
);
