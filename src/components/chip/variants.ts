import { cva, cx } from "class-variance-authority";

export const chipVariants = cva(
	cx(
		"inline-flex items-center justify-center gap-2xs rounded-full outline-none",
		"font-medium text-label transition-all duration-300 ease-standard",
		"motion-reduce:transition-none",
		"data-[interactive=true]:cursor-pointer",
	),
	{
		variants: {
			variant: {
				solid: cx(
					"shadow-sm",
					"bg-(--ui-bg) text-(--ui-fg)",
					"border border-transparent",
					"data-[interactive=true]:hover:bg-(--ui-bg)/90 data-[interactive=true]:active:bg-(--ui-bg)/85",
					"data-[interactive=true]:focus-visible:ring-2 data-[interactive=true]:focus-visible:ring-(--ui-divider) data-[interactive=true]:focus-visible:ring-offset-2 data-[interactive=true]:focus-visible:ring-offset-background",
				),
				outline: cx(
					"bg-transparent text-(--ui-bg)",
					"border-2 border-(--ui-divider)",
					"data-[interactive=true]:hover:bg-(--ui-bg)/10 data-[interactive=true]:active:bg-(--ui-bg)/20 data-[interactive=true]:focus-visible:bg-(--ui-bg)/30",
				),
				soft: cx(
					"backdrop-blur-md",
					"bg-(--ui-bg)/15 text-(--ui-bg)",
					"border border-transparent",
					"data-[interactive=true]:hover:bg-(--ui-bg)/25 data-[interactive=true]:active:bg-(--ui-bg)/30",
					"data-[interactive=true]:focus-visible:ring-2 data-[interactive=true]:focus-visible:ring-(--ui-divider) data-[interactive=true]:focus-visible:ring-offset-2 data-[interactive=true]:focus-visible:ring-offset-background",
				),
				glass: cx(
					"backdrop-blur-md shadow-sm",
					"bg-linear-to-tr from-(--ui-bg)/15 to-(--ui-bg)/35 text-(--ui-bg)",
					"border border-(--ui-bg)/25",
					"data-[interactive=true]:hover:to-(--ui-bg)/45 data-[interactive=true]:active:to-(--ui-bg)/45",
					"data-[interactive=true]:focus-visible:ring-2 data-[interactive=true]:focus-visible:ring-(--ui-divider) data-[interactive=true]:focus-visible:ring-offset-2 data-[interactive=true]:focus-visible:ring-offset-background",
				),
				dot: cx(
					"text-foreground",
					"data-[interactive=true]:hover:bg-(--ui-bg)/15 data-[interactive=true]:active:bg-(--ui-bg)/20 data-[interactive=true]:focus-visible:bg-(--ui-bg)/30",
				),
			},
			size: {
				xs: "h-5 px-xs",
				sm: "h-6 px-sm",
				md: "h-7 px-sm",
				lg: "h-8 px-md",
				xl: "h-9 px-md",
			},
		},
		defaultVariants: { variant: "solid", size: "md" },
	},
);
