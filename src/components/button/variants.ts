import { cva, cx } from "class-variance-authority";
import { ButtonSize, ButtonVariant } from "./types";

const DEFAULT_VARIANT: ButtonVariant = "solid";

const DEFAULT_SIZE: ButtonSize = "md";

const DEFAULT_ICON_ONLY = false;

const DEFAULT_FULL_WIDTH = false;

export const buttonVariants = cva(
	cx(
		"inline-flex items-center justify-center gap-2xs rounded-md cursor-pointer select-none",
		"font-medium outline-none",
		"active:scale-[0.98] focus-visible:z-10",
		"transition-all duration-300 ease-standard",
		"motion-reduce:transition-none motion-reduce:active:scale-100",
		"disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed",
		"data-disabled:opacity-50 data-disabled:pointer-events-none data-disabled:cursor-not-allowed",
	),
	{
		variants: {
			variant: {
				solid: cx(
					"shadow-sm",
					"bg-(--ui-bg) text-(--ui-fg)",
					"border border-transparent",
					"hover:bg-(--ui-bg)/90 active:bg-(--ui-bg)/85",
					"focus-visible:ring-2 focus-visible:ring-(--ui-divider) focus-visible:ring-offset-2 focus-visible:ring-offset-background",
				),
				soft: cx(
					"backdrop-blur-md",
					"bg-(--ui-bg)/15 text-(--ui-bg)",
					"border border-transparent",
					"hover:bg-(--ui-bg)/25 active:bg-(--ui-bg)/30",
					"focus-visible:ring-2 focus-visible:ring-(--ui-divider) focus-visible:ring-offset-2 focus-visible:ring-offset-background",
				),
				glass: cx(
					"backdrop-blur-md shadow-sm",
					"bg-linear-to-tr from-(--ui-bg)/15 to-(--ui-bg)/35 text-(--ui-bg)",
					"border border-(--ui-bg)/25",
					"hover:to-(--ui-bg)/45 active:to-(--ui-bg)/45",
					"focus-visible:ring-2 focus-visible:ring-(--ui-divider) focus-visible:ring-offset-2 focus-visible:ring-offset-background",
				),
				outline: cx("bg-transparent text-(--ui-bg)", "border-2 border-(--ui-divider)", "hover:bg-(--ui-bg)/10 active:bg-(--ui-bg)/20 focus-visible:bg-(--ui-bg)/30"),
				ghost: cx("bg-transparent text-(--ui-bg)", "border border-transparent", "hover:bg-(--ui-bg)/15 active:bg-(--ui-bg)/20 focus-visible:bg-(--ui-bg)/30"),
			},
			size: {
				xs: "h-7 px-2.5 text-label",
				sm: "h-8 px-3 text-label",
				md: "h-10 px-4 text-label",
				lg: "h-11 px-5 text-body",
				xl: "h-12 px-6 text-body",
			},
			iconOnly: { true: "aspect-square px-0", false: "" },
			fullWidth: { true: "w-full", false: "" },
		},
		defaultVariants: { variant: DEFAULT_VARIANT, size: DEFAULT_SIZE, iconOnly: DEFAULT_ICON_ONLY, fullWidth: DEFAULT_FULL_WIDTH },
	},
);
