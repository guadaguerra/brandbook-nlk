import { cva, cx } from "class-variance-authority";
import { BreadcrumbVariant } from "./types";

const DEFAULT_VARIANT: BreadcrumbVariant = "ghost";

export const breadcrumbVariants = cva(cx("flex flex-wrap items-center gap-2xs text-label p-1 rounded-md"), {
	variants: {
		variant: {
			ghost: "bg-transparent border-transparent",
			outline: "bg-transparent text-(--ui-bg) border border-(--ui-bg) ring-1 ring-(--ui-bg)",
			solid: "bg-element border border-transparent",
			soft: "bg-(--ui-bg)/15 text-(--ui-bg) border border-transparent",
			glass: "bg-linear-to-tr from-(--ui-bg)/15 to-(--ui-bg)/35 text-(--ui-bg) backdrop-blur-md border border-(--ui-divider)/25",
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
				ghost: "text-(--ui-bg)/70 hover:text-(--ui-bg) aria-[current=page]:text-(--ui-bg)",
				solid: "text-foreground hover:text-(--ui-divider) aria-[current=page]:bg-(--ui-bg) aria-[current=page]:text-(--ui-fg)",
				soft: "hover:bg-(--ui-bg)/10 aria-[current=page]:bg-(--ui-bg)/15",
				outline: "hover:bg-(--ui-bg)/10 aria-[current=page]:bg-(--ui-bg)/15",
				glass: "text-(--ui-bg) hover:bg-(--ui-bg)/15 aria-[current=page]:bg-(--ui-bg)/25",
			},
		},
		defaultVariants: { variant: DEFAULT_VARIANT },
	},
);
