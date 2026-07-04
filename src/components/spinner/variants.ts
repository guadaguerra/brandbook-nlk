import { cva, type VariantProps } from "class-variance-authority";

export const spinnerVariants = cva(
	// Base: animate-spin with reduced-motion safety, currentColor so it inherits parent text
	"animate-spin motion-reduce:animate-none",
	{
		variants: {
			size: {
				xs: "size-3",
				sm: "size-4",
				md: "size-5",
				lg: "size-6",
				xl: "size-8",
				"2xl": "size-12",
			},
		},
		defaultVariants: { size: "md" },
	},
);

export type SpinnerVariants = VariantProps<typeof spinnerVariants>;
