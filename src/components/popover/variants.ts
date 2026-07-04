import { cva } from "class-variance-authority";
import { PopoverVariant } from "./types";

const DEFAULT_VARIANT: PopoverVariant = "solid";

// Surface del popup (mismo eje que Dialog/Dropdown/Sheet): solid/soft/outline/glass.
export const popoverSurfaceVariants = cva("", {
	variants: {
		variant: {
			solid: "bg-base text-foreground shadow-sm",
			soft: "bg-base/15 text-foreground",
			outline: "bg-base/95 text-foreground border-2 border-divider",
			glass: "bg-base/90 text-foreground backdrop-blur-xl border border-divider/60",
		},
	},
	defaultVariants: { variant: DEFAULT_VARIANT },
});
