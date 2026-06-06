import { cva, type VariantProps } from "class-variance-authority";

// Card variants: superficie por variant (solid/outline/soft/glass). Presentacional (D-21).
// No usa --ui-* color axis — Card es superficie neutra, no toma color semántico.

export const cardVariants = cva("rounded-lg text-card-foreground", {
	variants: {
		variant: {
			solid: "bg-card shadow-sm",
			outline: "bg-transparent border border-border",
			soft: "bg-muted",
			// Glassmorphism: superficie card translúcida + blur + borde tenue + shadow.
			glass: "bg-card/70 backdrop-blur-xl border border-border/60 shadow-md",
		},
	},
	defaultVariants: { variant: "solid" },
});

export type CardVariants = VariantProps<typeof cardVariants>;
