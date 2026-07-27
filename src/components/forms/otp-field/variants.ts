import { cva, cx } from "class-variance-authority";

const DEFAULT_SIZE = "md";

/**
 * Cada slot (`OTPFieldPreview.Input`) es su propia caja -- alturas ancladas a Button (D-09, mismo
 * criterio que `fieldsetVariants`: sm=32px/h-8, md=40px/h-10, lg=44px/h-11), ancho = alto (slot
 * cuadrado). Foco vía `focus-visible:ring-(--ui-divider)` (D-22, ring canónico en todos los
 * focusables). El color vive en `--ui-bg`, heredado del `<fieldset>` ancestro -- `Fieldset` ya
 * aplica la clase `color-{name}` en su propio elemento (D-15/D-16), este slot sólo la consume.
 */
export const otpFieldInputVariants = cva(
	cx(
		"rounded-md border border-divider bg-transparent text-center text-body text-foreground outline-none",
		"transition-colors duration-(--duration-fast) ease-standard",
		"focus-visible:ring-2 focus-visible:ring-(--ui-divider) focus-visible:border-transparent",
		"data-filled:border-(--ui-bg) data-filled:text-(--ui-bg)",
		"data-disabled:opacity-50 data-disabled:pointer-events-none data-disabled:cursor-not-allowed",
	),
	{
		variants: {
			size: {
				sm: "size-8",
				md: "size-10",
				lg: "size-11 text-heading",
			},
		},
		defaultVariants: { size: DEFAULT_SIZE },
	},
);

/** Separador visual cada 3 slots (`123 456`) -- `OTPFieldPreview.Separator` es un re-export directo
 * de `@base-ui/react/separator`, orientación vertical, altura ligada al mismo `size` del slot. */
export const otpFieldSeparatorVariants = cva("w-px bg-divider", {
	variants: {
		size: {
			sm: "h-4",
			md: "h-5",
			lg: "h-6",
		},
	},
	defaultVariants: { size: DEFAULT_SIZE },
});
