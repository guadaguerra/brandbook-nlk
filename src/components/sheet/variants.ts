import { cva } from "class-variance-authority";
import { SheetSide, SheetVariant } from "./types";

const DEFAULT_VARIANT: SheetVariant = "solid";

const DEFAULT_SIDE: SheetSide = "right";

// Popup del Sheet: surface (mismo eje que Dialog/Dropdown/Popover) + lado de anclaje con su animación de slide.
export const sheetContentVariants = cva("absolute overflow-auto p-lg shadow-xl transition-transform duration-(--duration-base) ease-emphasized motion-reduce:transition-none", {
	variants: {
		variant: {
			solid: "bg-base text-foreground shadow-sm",
			soft: "bg-base/15 text-foreground",
			outline: "bg-base/95 text-foreground border-2 border-divider",
			glass: "bg-base/90 text-foreground backdrop-blur-xl border border-divider/60",
		},
		side: {
			right: "right-0 top-0 h-full w-80 max-w-full data-[starting-style]:translate-x-full data-[ending-style]:translate-x-full",
			left: "left-0 top-0 h-full w-80 max-w-full data-[starting-style]:-translate-x-full data-[ending-style]:-translate-x-full",
			top: "top-0 left-0 h-80 max-h-full w-full data-[starting-style]:-translate-y-full data-[ending-style]:-translate-y-full",
			bottom: "bottom-0 left-0 h-80 max-h-full w-full data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full",
		},
	},
	defaultVariants: { variant: DEFAULT_VARIANT, side: DEFAULT_SIDE },
});
