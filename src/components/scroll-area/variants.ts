import { cva } from "class-variance-authority";

// ScrollArea: sin ejes color/variant -- es un scrollbar sintético, no un contenedor tinteable
// (D-14). El thumb usa el mismo token --color-divider que Separator/DropdownSeparator, con hover
// más opaco para affordance.
export const scrollAreaScrollbarVariants = cva("flex touch-none select-none p-0.5 transition-colors duration-(--duration-fast) ease-standard", {
	variants: {
		orientation: {
			vertical: "h-full w-2.5",
			horizontal: "h-2.5 w-full flex-col",
		},
	},
	defaultVariants: {
		orientation: "vertical",
	},
});

export const scrollAreaThumbVariants = cva("relative flex-1 rounded-full bg-divider hover:bg-foreground/30");
