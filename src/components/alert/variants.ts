import { cva } from "class-variance-authority";
import { AlertVariant } from "./types";

const DEFAULT_VARIANT: AlertVariant = "solid";

export const alertVariants = cva("relative flex w-full items-start gap-sm rounded-lg px-md py-sm", {
	variants: {
		variant: {
			solid: "bg-(--ui-bg) text-(--ui-fg) shadow-sm",
			outline: "bg-transparent text-(--ui-bg) border-2 border-(--ui-divider)",
			soft: "bg-(--ui-bg)/15 text-(--ui-bg) backdrop-blur-sm",
			glass: "bg-linear-to-tl from-(--ui-bg)/15 to-(--ui-bg)/35 text-(--ui-bg) border border-(--ui-divider) shadow-lg backdrop-blur-sm",
		},
	},
	defaultVariants: { variant: DEFAULT_VARIANT },
});
