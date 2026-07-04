import { cva, cx } from "class-variance-authority";

export const breadcrumbVariants = cva(cx("flex flex-wrap items-center gap-2xs text-label px-0.5 py-0.5 rounded-md"), {
	variants: {
		variant: {
			link: "bg-transparent text-(--ui-bg)",
			solid: "bg-(--ui-bg)/80 text-(--ui-fg)",
			soft: "bg-(--ui-bg)/15 text-(--ui-bg)",
			outline: "bg-transparent text-(--ui-bg) border border-(--ui-bg)",
			glass: "bg-(--ui-bg)/25 text-(--ui-bg) backdrop-blur-sm border border-(--ui-bg)",
		},
	},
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
				link: "text-(--ui-bg) hover:underline underline-offset-4 aria-[current=page]:underline",
				solid: "hover:bg-(--ui-bg) hover:text-(--ui-fg) aria-[current=page]:bg-(--ui-bg) aria-[current=page]:text-(--ui-fg)",
				soft: "hover:bg-(--ui-bg)/15 aria-[current=page]:bg-(--ui-bg)/15",
				outline: "hover:bg-(--ui-bg)/15 aria-[current=page]:bg-(--ui-bg)/15",
				glass: "hover:bg-(--ui-bg)/15 aria-[current=page]:bg-(--ui-bg)/15",
			},
		},
		defaultVariants: { variant: "soft" },
	},
);
