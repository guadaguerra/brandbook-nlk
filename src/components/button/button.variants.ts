import { cva, cx, type VariantProps } from "class-variance-authority";

// UiColor: the semantic color axis shared by Button, Link, Alert, Badge, and toast types.
export type UiColor = "neutral" | "primary" | "secondary" | "success" | "warning" | "danger" | "info";

export const buttonVariants = cva(
	cx(
		"inline-flex items-center justify-center gap-2xs rounded-md cursor-pointer select-none",
		"font-medium transition-all duration-(--duration-fast) ease-(--ease-standard)",
		"outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider) focus-visible:ring-offset-2 focus-visible:ring-offset-(--color-background)",
		"active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100",
		"disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed",
	),
	{
		variants: {
			variant: {
				// Color axis flows through --ui-* CSS vars; .color-{name} blocks re-point them.
				solid: "bg-(--ui-bg) text-(--ui-fg) shadow-sm hover:brightness-110 active:brightness-95",
				outline: "border-2 border-(--ui-bg) text-(--ui-bg) bg-transparent hover:bg-(--ui-bg)/10 active:bg-(--ui-bg)/20",
				soft: "bg-(--ui-bg)/15 text-(--ui-bg) backdrop-blur-md hover:bg-(--ui-bg)/25 active:bg-(--ui-bg)/30",
				text: "text-(--ui-bg) bg-transparent hover:bg-(--ui-bg)/10 active:bg-(--ui-bg)/15",
				glass: "bg-(--ui-bg)/15 text-(--ui-bg) backdrop-blur-md shadow-sm border border-(--ui-bg)/25 hover:bg-(--ui-bg)/25 active:bg-(--ui-bg)/30",
			},
			size: {
				// Fixed heights for clear differentiation. lg/xl meet the 44px WCAG touch target;
				// xs/sm are intentionally below it (compact controls, owner request).
				xs: "h-7 px-2.5 text-label",
				sm: "h-8 px-3 text-label",
				md: "h-10 px-4 text-label",
				lg: "h-11 px-5 text-body",
				xl: "h-12 px-6 text-body",
			},
			// Orthogonal toggles (not variant×color compounds). iconOnly = square (height = width).
			iconOnly: { true: "aspect-square px-0", false: "" },
			fullWidth: { true: "w-full", false: "" },
		},
		defaultVariants: { variant: "solid", size: "md", iconOnly: false, fullWidth: false },
	},
);

export type ButtonVariants = VariantProps<typeof buttonVariants>;
