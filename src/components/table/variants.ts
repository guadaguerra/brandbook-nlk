import { cva, cx } from "class-variance-authority";

export const tableColumnVariants = cva(cx("px-md align-middle", "first:rounded-l-lg last:rounded-r-lg", "[&:has([role=checkbox])]:pr-0"), {
	variants: {
		column: {
			th: "py-xs font-medium text-label bg-element",
			td: "py-sm group-even/row:bg-element/70 group-hover/row:bg-element font-regular",
		},
		align: {
			start: "text-start",
			center: "text-center",
			end: "text-end",
		},
	},
	defaultVariants: { column: "td", align: "start" },
});
