import { cva, cx } from "class-variance-authority";
import { FieldSize, FieldVariant } from "./types";

const DEFAULT_VARIANT: FieldVariant = "solid";

const DEFAULT_SIZE: FieldSize = "md";

export const fieldsetVariants = cva(
	cx(
		"group relative flex flex-col rounded-xl transition-colors duration-(--duration-fast) ease-standard",
		"focus-within:ring-2 focus-within:ring-(--ui-divider) focus-within:ring-offset-2 focus-within:ring-offset-(--color-background)",
	),
	{
		variants: {
			variant: {
				solid: "border border-(--ui-bg)/20 bg-(--ui-bg)/10",
				soft: "border border-transparent bg-(--ui-bg)/12",
				outline: "border-2 border-divider bg-transparent",
				glass: "border border-(--ui-bg)/20 bg-(--ui-bg)/10 shadow-sm backdrop-blur-md",
			},
			size: {
				sm: "gap-2xs px-sm py-xs",
				md: "gap-xs px-md py-sm",
				lg: "gap-sm px-lg py-md",
			},
		},
		defaultVariants: { variant: DEFAULT_VARIANT, size: DEFAULT_SIZE },
	},
);
