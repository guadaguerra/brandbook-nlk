import { cva } from "class-variance-authority";
import { DialogVariant } from "./types";

const DEFAULT_VARIANT: DialogVariant = "solid";

// Surface del popup (mismo eje que Dropdown/Popover/Sheet): solid/soft/outline/glass.
export const dialogSurfaceVariants = cva("", {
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
