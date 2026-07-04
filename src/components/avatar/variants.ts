import { cva } from "class-variance-authority";

export const avatarVariants = cva("relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-medium", {
	variants: {
		variant: {
			solid: "bg-(--ui-bg) text-(--ui-fg) shadow-sm",
			soft: "bg-(--ui-bg)/15 text-(--ui-bg)",
			outline: "bg-transparent text-(--ui-bg) ring-2 ring-offset-1 ring-offset-background ring-(--ui-bg)",
			glass: "bg-(--ui-bg)/25 text-(--ui-bg) ring-1 ring-offset-1 ring-offset-background ring-(--ui-bg) backdrop-blur-sm",
		},
		size: {
			xs: "size-6 text-[10px]",
			sm: "size-8 text-[11px]",
			md: "size-10 text-[13px]",
			lg: "size-12 text-[15px]",
			xl: "size-16 text-[18px]",
		},
	},
	defaultVariants: {
		variant: "solid",
		size: "md",
	},
});
