import { cva, cx, type VariantProps } from "class-variance-authority";

// Link variants: anchor look (underline) con color/size propios — NO reusa buttonVariants.
// El color del anchor viene de --ui-text (legible on-surface); .color-{name} re-apunta las --ui-* vars (D-09).
// Sin variant fill — es un anchor, no un botón. Botón-como-link = <Button render={<NextLink/>} />.

export const linkVariants = cva(
	cx(
		"inline-flex items-center gap-2xs text-(--ui-bg) hover:underline underline-offset-2 decoration-1",
		"font-medium transition-colors duration-(--duration-fast) ease-(--ease-standard)",
		"outline-none rounded-sm focus-visible:ring-2 focus-visible:ring-(--ui-divider) focus-visible:ring-offset-2 focus-visible:ring-offset-(--color-background)",
		"hover:decoration-2 motion-reduce:transition-none",
	),
	{
		variants: {
			size: {
				xs: "text-xs",
				sm: "text-sm",
				md: "text-base",
				lg: "text-lg",
				xl: "text-xl",
			},
		},
		defaultVariants: { size: "md" },
	},
);

export type LinkVariants = VariantProps<typeof linkVariants>;
