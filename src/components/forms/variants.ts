import { cva } from "class-variance-authority";

export const fieldsetVariants = cva("relative group rounded-xl", {
	variants: {
		variant: {
			solid: "",
			soft: "",
			outline: "",
			glass: "",
		},
	},
	defaultVariants: {
		variant: "solid",
	},
});
