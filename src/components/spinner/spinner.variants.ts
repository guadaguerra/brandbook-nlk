import { cva, type VariantProps } from "class-variance-authority";

export const spinnerVariants = cva(
	// Base: animate-spin with reduced-motion safety, currentColor so it inherits parent text
	"animate-spin motion-reduce:animate-none",
	{
		variants: {
			size: {
				sm: "size-4",
				md: "size-5",
				lg: "size-6",
			},
		},
		defaultVariants: { size: "md" },
	},
);

export type SpinnerVariants = VariantProps<typeof spinnerVariants>;
