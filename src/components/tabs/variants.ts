import { cva, cx } from "class-variance-authority";
import { TabsAlign, TabsOrientation, TabsSize, TabsVariant } from "./types";

export const DEFAULT_VARIANT: TabsVariant = "underline";

export const DEFAULT_SIZE: TabsSize = "md";

export const DEFAULT_ALIGN: TabsAlign = "start";

export const DEFAULT_ORIENTATION: TabsOrientation = "horizontal";

export const tabListVariants = cva(cx("relative flex"), {
	variants: {
		variant: {
			underline: "bg-base text-foreground border-b border-divider p-0!",
			solid: "bg-element text-foreground rounded-lg",
			soft: "bg-element text-foreground rounded-lg",
			outline: "bg-element text-foreground border-2 border-divider rounded-lg",
			glass: "bg-linear-to-tr from-element/20 to-element/50 text-foreground border border-divider/50 backdrop-blur-md shadow-md rounded-lg",
		},
		align: {
			start: "justify-start",
			center: "justify-center",
			end: "justify-end",
		},
		size: {
			sm: "gap-2xs p-0.5",
			md: "gap-2xs p-1",
			lg: "gap-2xs p-1.5",
		},
		orientation: {
			horizontal: "flex-row items-center",
			vertical: "flex-col items-stretch",
		},
	},
	compoundVariants: [
		// vertical: la lista queda al costado del panel, el divisor pasa de inferior a lateral.
		{ variant: "underline", orientation: "vertical", class: "border-b-0 border-r border-divider" },
	],
	defaultVariants: {
		variant: DEFAULT_VARIANT,
		size: DEFAULT_SIZE,
		align: DEFAULT_ALIGN,
		orientation: DEFAULT_ORIENTATION,
	},
});

export const tabTriggerVariants = cva(
	cx(
		"relative z-10",
		"font-medium",
		"cursor-pointer select-none outline-none whitespace-nowrap",
		"transition-[colors] duration-(--duration-fast) ease-standard",
		"motion-reduce:transition-none",
		"focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-offset-base",
		"data-disabled:pointer-events-none data-disabled:opacity-50",
		// Hit-area invisible ≥44px sin agrandar el texto visual (D-11) — mismo mecanismo que Chip/Pagination.
		"after:absolute after:content-['']",
	),
	{
		variants: {
			variant: {
				solid: "hover:aria-[selected=false]:text-(--ui-bg) aria-selected:text-(--ui-fg) focus-visible:ring-(--ui-divider) rounded-sm",
				outline: "hover:aria-[selected=false]:text-(--ui-bg) aria-selected:text-(--ui-bg) focus-visible:ring-(--ui-divider) rounded-sm",
				soft: "hover:aria-[selected=false]:text-(--ui-bg) aria-selected:text-(--ui-bg) focus-visible:ring-(--ui-divider) rounded-sm",
				glass: "hover:aria-[selected=false]:text-(--ui-bg) aria-selected:text-(--ui-bg) focus-visible:ring-(--ui-divider) rounded-sm",
				underline: cx("rounded-t-sm hover:text-(--ui-bg)", "aria-selected:text-(--ui-bg)", "focus-visible:bg-element/20 focus-visible:text-(--ui-bg) focus-visible:ring-0"),
			},
			size: {
				sm: "text-label px-sm py-xs after:-inset-2",
				md: "text-label px-sm py-xs after:-inset-1.5",
				lg: "text-body px-md py-xs after:-inset-1",
			},
		},
		defaultVariants: {
			variant: DEFAULT_VARIANT,
			size: DEFAULT_SIZE,
		},
	},
);

export const tabIndicatorVariants = cva(cx("transition-[left,top,width,height] duration-(--duration-base) ease-emphasized", "motion-reduce:transition-none"), {
	variants: {
		variant: {
			solid: "bg-(--ui-bg) rounded-md",
			outline: "bg-(--ui-bg)/15 border-2 border-(--ui-bg) rounded-md",
			soft: "bg-(--ui-bg)/15 rounded-md",
			glass: "bg-(--ui-bg)/15 rounded-md",
			underline: "bg-element border-b-2 border-(--ui-divider) rounded-t-md",
		},
		orientation: {
			horizontal: "",
			vertical: "",
		},
	},
	compoundVariants: [
		// vertical: el borde de la variant underline pasa de inferior a lateral (izquierda).
		{ variant: "underline", orientation: "vertical", class: "border-b-0 rounded-t-none border-l-2 rounded-r-md" },
	],
	defaultVariants: {
		variant: DEFAULT_VARIANT,
		orientation: DEFAULT_ORIENTATION,
	},
});
