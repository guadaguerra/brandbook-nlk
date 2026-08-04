import { cva } from "class-variance-authority";
import { AVATAR_STATUSES, DEFAULT_SIZE, DEFAULT_VARIANT } from "./helpers";

export const avatarVariants = cva("group relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-medium", {
	variants: {
		variant: {
			solid: "bg-(--ui-bg) shadow-sm",
			soft: "bg-(--ui-bg)/15",
			outline: "bg-transparent",
			glass: "bg-linear-to-tr from-(--ui-bg)/10 to-(--ui-bg)/35 shadow-sm",
		},
		size: {
			xs: "size-6",
			sm: "size-8",
			md: "size-10",
			lg: "size-12",
			xl: "size-16",
		},
		status: AVATAR_STATUSES,
	},
	defaultVariants: {
		variant: DEFAULT_VARIANT,
		size: DEFAULT_SIZE,
	},
});

export const avatarFallbackStyle = cva("size-full rounded-full flex items-center justify-center select-none", {
	variants: {
		variant: {
			solid: "text-(--ui-fg) font-medium",
			soft: "text-(--ui-bg) font-medium",
			outline: "text-(--ui-bg) font-medium bg-transparent border-2 group-data-[has-status='false']:border-(--ui-bg) group-data-[has-status='true']:border-(--ui-bg)/20",
			glass: "text-(--ui-bg) font-medium bg-transparent border border-(--ui-bg)/35",
		},
		size: {
			xs: "text-[10px]",
			sm: "text-[11px]",
			md: "text-[13px]",
			lg: "text-[15px]",
			xl: "text-[18px]",
		},
	},
	defaultVariants: {
		variant: DEFAULT_VARIANT,
		size: DEFAULT_SIZE,
	},
});
