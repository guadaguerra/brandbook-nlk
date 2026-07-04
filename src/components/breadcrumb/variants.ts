import { cva, cx } from "class-variance-authority";
import { BreadcrumbVariant } from "./types";

const DEFAULT_VARIANT: BreadcrumbVariant = "ghost";

export const breadcrumbVariants = cva(cx("flex flex-wrap items-center gap-2xs text-label px-0.5 py-0.5 rounded-md"), {
	variants: {
		variant: {
			ghost: "bg-transparent text-(--ui-bg)",
			solid: "bg-(--ui-bg)/80 text-(--ui-fg)",
			soft: "bg-(--ui-bg)/15 text-(--ui-bg)",
			outline: "bg-transparent text-(--ui-bg) border border-(--ui-bg)",
			glass: "bg-(--ui-bg)/25 text-(--ui-bg) backdrop-blur-sm border border-(--ui-bg)",
		},
	},
	defaultVariants: { variant: DEFAULT_VARIANT },
});

export const breadcrumbItemVariants = cva(
	cx(
		"inline-flex items-center gap-2xs rounded-sm px-xs py-0.5",
		"transition-[colors,padding,margin] duration-(--duration-fast) ease-standard motion-reduce:transition-none",
		"outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider) focus-visible:ring-offset-2 focus-visible:ring-offset-(--color-background)",
	),
	{
		variants: {
			variant: {
				ghost: "text-foreground/80 hover:text-foreground aria-[current=page]:text-(--ui-bg)",
				solid: "hover:bg-(--ui-bg) hover:text-(--ui-fg) aria-[current=page]:bg-(--ui-bg) aria-[current=page]:text-(--ui-fg)",
				soft: "hover:bg-(--ui-bg)/15 aria-[current=page]:bg-(--ui-bg)/15",
				outline: "hover:bg-(--ui-bg)/15 aria-[current=page]:bg-(--ui-bg)/15",
				glass: "hover:bg-(--ui-bg)/15 aria-[current=page]:bg-(--ui-bg)/15",
			},
		},
		defaultVariants: { variant: DEFAULT_VARIANT },
	},
);
