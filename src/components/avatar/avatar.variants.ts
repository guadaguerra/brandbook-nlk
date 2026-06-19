import { cva } from "class-variance-authority";

export const avatarVariants = cva("relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-medium", {
	variants: {
		variant: {
			solid: "bg-(--ui-bg) text-(--ui-fg)",
			soft: "bg-(--ui-bg)/15 text-(--ui-bg) backdrop-blur-md",
			outline: "ring-1 ring-(--ui-divider) text-(--ui-bg) bg-transparent",
			glass: "bg-(--ui-bg)/15 text-(--ui-bg) backdrop-blur-md border border-(--ui-divider)/25",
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
