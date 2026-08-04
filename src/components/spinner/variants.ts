import { cva, type VariantProps } from "class-variance-authority";

export const spinnerVariants = cva(
	// Base: animate-spin with reduced-motion safety, currentColor so it inherits parent text
	"animate-spin motion-reduce:animate-none",
	{
		variants: {
			size: {
				xs: "size-4",
				sm: "size-5",
				md: "size-6",
				lg: "size-8",
				xl: "size-12",
			},
		},
		defaultVariants: { size: "md" },
	},
);

export type SpinnerVariants = VariantProps<typeof spinnerVariants>;
