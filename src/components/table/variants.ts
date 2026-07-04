import { cva, cx } from "class-variance-authority";

export const tableVariants = cva("", {
	variants: {
		variant: {
			default: "",
		},
	},
});

export const tableColumnVariants = cva(cx("px-md align-middle", "first:rounded-l-lg last:rounded-r-lg", "[&:has([role=checkbox])]:pr-0"), {
	variants: {
		column: {
			th: "py-xs font-medium text-label bg-surface",
			td: "py-sm group-even/row:bg-surface/70 group-hover/row:bg-surface font-regular",
		},
		align: {
			start: "text-start",
			center: "text-center",
			end: "text-end",
		},
	},
	defaultVariants: { column: "td", align: "start" },
});
