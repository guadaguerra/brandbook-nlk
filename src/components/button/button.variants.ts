import { cva, type VariantProps } from "class-variance-authority";

// UiColor: the semantic color axis shared by Button, Link, Alert, Badge, and toast types.
export type UiColor = "primary" | "secondary" | "success" | "warning" | "danger" | "info";

export const buttonVariants = cva(
	// Base: layout, font, cursor, focus ring (offset), tactile active press, disabled, reduced-motion.
	// `transition` (no suffix) animates color/bg/border/shadow/transform/filter — covers hover + active scale.
	"inline-flex items-center justify-center gap-2xs rounded-md cursor-pointer select-none " +
		"font-medium transition duration-(--duration-fast) ease-(--ease-standard) " +
		"outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-(--color-background) " +
		"active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 " +
		"disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed",
	{
		variants: {
			variant: {
				// Color axis flows through --ui-* CSS vars; .color-{name} blocks re-point them.
				solid: "bg-(--ui-bg) text-(--ui-fg) shadow-sm hover:brightness-110 active:brightness-95",
				outline: "border-2 border-(--ui-border) text-(--ui-text) bg-transparent hover:bg-(--ui-bg)/10 active:bg-(--ui-bg)/20",
				soft: "bg-(--ui-bg)/15 text-(--ui-text) hover:bg-(--ui-bg)/25 active:bg-(--ui-bg)/30",
				text: "text-(--ui-text) bg-transparent hover:bg-(--ui-bg)/10 active:bg-(--ui-bg)/15",
				// Glassmorphism: translucent color tint + backdrop blur + thin color border.
				glass: "bg-(--ui-bg)/15 text-(--ui-text) backdrop-blur-md border border-(--ui-bg)/25 shadow-sm hover:bg-(--ui-bg)/25 active:bg-(--ui-bg)/30",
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
