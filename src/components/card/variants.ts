import { cva } from "class-variance-authority";

// Card variants: superficie por variant (solid/outline/soft/glass). Presentacional (D-21).
// No usa --ui-* color axis — Card es superficie neutra, no toma color semántico.

export const cardVariants = cva("rounded-lg text-foreground", {
	variants: {
		variant: {
			solid: "bg-base shadow-sm",
			outline: "bg-transparent border border-divider",
			soft: "bg-base/70 backdrop-blur-xl",
			glass: "bg-base/70 backdrop-blur-xl border border-divider/60 shadow-md",
		},
	},
	defaultVariants: { variant: "solid" },
});
