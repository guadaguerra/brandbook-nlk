import { cva, type VariantProps } from "class-variance-authority";

// UiColor: the semantic color axis shared by Button, Link, Alert, Badge, and toast types.
export type UiColor = "primary" | "secondary" | "success" | "warning" | "danger";

export const buttonVariants = cva(
	// Base: layout, font, focus ring, transitions, disabled, reduced-motion
	"inline-flex items-center justify-center gap-[--spacing-xs] rounded-[--radius-md] " +
		"font-[--font-weight-medium] transition-colors duration-[--duration-fast] ease-[--ease-standard] " +
		"outline-none focus-visible:ring-2 focus-visible:ring-[--color-ring] " +
		"disabled:opacity-50 disabled:pointer-events-none motion-reduce:transition-none",
	{
		variants: {
			variant: {
				// Color axis flows through --ui-* CSS vars; .color-{name} blocks re-point them.
				solid: "bg-[--ui-bg] text-[--ui-fg]",
				outline: "border border-[--ui-border] text-[--ui-bg] bg-transparent",
				soft: "bg-[--ui-bg]/15 text-[--ui-bg]",
				text: "text-[--ui-bg] bg-transparent",
			},
			size: {
				// min-h enforces 44px WCAG 2.5.8 touch target for sm/md; lg steps to 48px.
				sm: "min-h-[44px] px-[--spacing-sm] text-[--text-label]",
				md: "min-h-[44px] px-[--spacing-md] text-[--text-label]",
				lg: "min-h-[48px] px-[--spacing-lg] text-[--text-body]",
			},
		},
		defaultVariants: { variant: "solid", size: "md" },
	},
);

export type ButtonVariants = VariantProps<typeof buttonVariants>;
