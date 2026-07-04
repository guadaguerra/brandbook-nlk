import { cva } from "class-variance-authority";
import { CardVariant } from "./types";

const DEFAULT_VARIANT: CardVariant = "solid";

export const cardVariants = cva("rounded-lg text-foreground", {
	variants: {
		variant: {
			solid: "bg-base shadow-sm",
			outline: "bg-background border-2 border-divider",
			glass: "bg-base/70 border border-divider/60 shadow-md backdrop-blur-xl",
		},
	},
	defaultVariants: { variant: DEFAULT_VARIANT },
});
