import { cva, cx } from "class-variance-authority";
import { TabsAlign, TabsSize, TabsVariants } from "./types";

export const DEFAULT_VARIANT: TabsVariants = "underline";

export const DEFAULT_SIZE: TabsSize = "md";

export const DEFAULT_ALIGN: TabsAlign = "start";

export const tabListVariants = cva(cx("relative flex items-center"), {
	variants: {
		variant: {
			underline: "bg-base text-foreground border-b border-divider p-0!",
			solid: "bg-surface text-foreground rounded-lg",
			soft: "bg-surface text-foreground rounded-lg",
			outline: "bg-surface text-foreground border-2 border-divider rounded-lg",
			glass: "bg-surface/40 text-foreground border-2 border-divider backdrop-blur-sm rounded-lg",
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
	},
	defaultVariants: {
		variant: DEFAULT_VARIANT,
		size: DEFAULT_SIZE,
		align: DEFAULT_ALIGN,
	},
});

export const tabTriggerVariants = cva(
	cx(
		"relative z-10",
		"font-normal",
		"cursor-pointer select-none outline-none whitespace-nowrap",
		"transition-[colors] duration-(--duration-fast) ease-standard",
		"motion-reduce:transition-none",
		"focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-offset-base",
		"data-disabled:pointer-events-none data-disabled:opacity-50",
	),
	{
		variants: {
			variant: {
				solid: "hover:aria-[selected=false]:text-(--ui-bg) aria-selected:text-(--ui-fg) focus-visible:ring-(--ui-bg) rounded-sm",
				outline: "hover:aria-[selected=false]:text-(--ui-bg) aria-selected:text-(--ui-bg) focus-visible:ring-(--ui-bg) rounded-sm",
				soft: "hover:aria-[selected=false]:text-(--ui-bg) aria-selected:text-(--ui-bg) focus-visible:ring-(--ui-bg) rounded-sm",
				glass: "hover:aria-[selected=false]:text-(--ui-bg) aria-selected:text-(--ui-bg) focus-visible:ring-(--ui-bg) rounded-sm",
				underline: cx("rounded-t-sm hover:text-(--ui-bg)", "aria-selected:text-(--ui-bg)", "focus-visible:bg-surface/20 focus-visible:text-(--ui-bg) focus-visible:ring-0"),
			},
			size: {
				sm: "text-sm px-sm py-xs",
				md: "text-base px-sm py-xs",
				lg: "text-lg px-md py-xs",
			},
		},
		defaultVariants: {
			variant: DEFAULT_VARIANT,
			size: DEFAULT_SIZE,
		},
	},
);

export const tabIndicatorVariants = cva(cx("transition-[left,width] duration-(--duration-base) ease-emphasized", "motion-reduce:transition-none"), {
	variants: {
		variant: {
			solid: "bg-(--ui-bg) rounded-md",
			outline: "bg-(--ui-bg)/15 border-2 border-(--ui-bg) rounded-md",
			soft: "bg-(--ui-bg)/15 rounded-md",
			glass: "bg-(--ui-bg)/15 rounded-md",
			underline: "bg-surface border-b-2 border-(--ui-divider) rounded-t-md",
		},
	},
	defaultVariants: {
		variant: DEFAULT_VARIANT,
	},
});

export const tabPanelVariants = cva(cx("mt-md outline-none", "focus-visible:ring-2 focus-visible:ring-divider rounded-sm"), {
	variants: {
		variant: {
			solid: "",
			outline: "",
			soft: "",
			glass: "",
			underline: "",
		},
		size: {
			sm: "",
			md: "",
			lg: "",
		},
	},
	defaultVariants: {
		size: DEFAULT_SIZE,
		variant: DEFAULT_VARIANT,
	},
});
