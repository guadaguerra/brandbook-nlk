import { cva, cx } from "class-variance-authority";
import { CardPadding, CardVariant } from "./types";

const DEFAULT_VARIANT: CardVariant = "solid";
const DEFAULT_PADDING: CardPadding = "none";
const DEFAULT_SLOT_PADDING: CardPadding = "md";

export const cardVariants = cva(
	cx(
		"rounded-lg text-foreground transition-colors duration-(--duration-fast) ease-standard outline-none",
		// Hover/focus-visible sólo activos cuando `as` renderiza un elemento interactivo (card.tsx setea data-interactive).
		"data-[interactive=true]:hover:brightness-95 data-[interactive=true]:cursor-pointer",
		"data-[interactive=true]:focus-visible:ring-2 data-[interactive=true]:focus-visible:ring-(--ui-divider) data-[interactive=true]:focus-visible:ring-offset-2 data-[interactive=true]:focus-visible:ring-offset-(--color-background)",
	),
	{
		variants: {
			variant: {
				solid: "bg-base shadow-md",
				soft: "bg-element/35 backdrop-blur-xl",
				outline: "bg-background border-2 border-(--ui-divider)",
				glass: "bg-linear-to-tr from-(--ui-bg)/20 via-element/30 to-element/50  border border-(--ui-bg)/20 shadow-md backdrop-blur-xl",
			},
			padding: {
				none: "p-0",
				sm: "p-sm",
				md: "p-lg",
				lg: "p-xl",
			},
		},
		defaultVariants: { variant: DEFAULT_VARIANT, padding: DEFAULT_PADDING },
	},
);

// Header es el slot superior: padding en las 4 direcciones.
export const cardHeaderPaddingVariants = cva("", {
	variants: {
		padding: {
			none: "p-0",
			sm: "p-sm",
			md: "p-lg",
			lg: "p-xl",
		},
	},
	defaultVariants: { padding: DEFAULT_SLOT_PADDING },
});

// Content/Footer son slots inferiores: sin padding-top (el slot anterior ya cierra el espaciado vertical).
export const cardSlotPaddingVariants = cva("", {
	variants: {
		padding: {
			none: "px-0 pb-0",
			sm: "px-sm pb-sm",
			md: "px-lg pb-lg",
			lg: "px-xl pb-xl",
		},
	},
	defaultVariants: { padding: DEFAULT_SLOT_PADDING },
});
