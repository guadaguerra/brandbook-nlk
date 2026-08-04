import { cva, cx } from "class-variance-authority";
import { AccordionSize, AccordionVariant } from "./types";

export const DEFAULT_VARIANT: AccordionVariant = "solid";

export const DEFAULT_SIZE: AccordionSize = "md";

// Superficie del AccordionItem — mismo molde que cardVariants (D-09, sin eje color: el color
// del componente sólo alimenta el ring de foco del trigger, ver accordionTriggerVariants).
export const accordionItemVariants = cva(cx("overflow-hidden rounded-lg text-foreground transition-colors duration-(--duration-fast) ease-standard"), {
	variants: {
		variant: {
			solid: "bg-base shadow-sm",
			soft: "bg-element/35 backdrop-blur-xl",
			outline: "bg-background border-2 border-divider",
			glass: "bg-linear-to-tr from-element/20 to-element/50 border border-divider/50 shadow-md backdrop-blur-xl",
		},
	},
	defaultVariants: { variant: DEFAULT_VARIANT },
});

// Header semántico + trigger clickeable, roving focus vía teclado (Base UI). Ring canónico
// ring-(--ui-divider) (D-22) — el color del Accordion re-apunta --ui-divider vía `color-{name}`.
export const accordionTriggerVariants = cva(
	cx(
		"flex w-full cursor-pointer items-center justify-between gap-sm text-left font-medium select-none outline-none",
		"transition-colors duration-(--duration-fast) ease-standard",
		"hover:text-(--ui-bg) focus-visible:ring-2 focus-visible:ring-(--ui-divider) focus-visible:ring-offset-1 focus-visible:ring-offset-base",
		"data-disabled:pointer-events-none data-disabled:opacity-50 data-disabled:cursor-not-allowed",
	),
	{
		variants: {
			size: {
				xs: "px-sm py-xs text-label",
				sm: "px-sm py-sm text-label",
				md: "px-md py-sm text-body",
				lg: "px-lg py-md text-body",
				xl: "px-xl py-lg text-heading",
			},
		},
		defaultVariants: { size: DEFAULT_SIZE },
	},
);

// Chevron que rota 180° cuando el panel asociado está abierto. Base UI setea data-panel-open en el
// Trigger (AccordionTriggerDataAttributes.d.ts — verificado contra el .d.ts, no asumido), NO en el
// svg: la variante de ancestro `in-data-panel-open:` (Tailwind v4) matchea el atributo del Trigger.
export const accordionChevronVariants = cva(
	cx("shrink-0 transition-transform duration-(--duration-base) ease-standard motion-reduce:transition-none", "in-data-panel-open:rotate-180"),
	{
		variants: {
			size: {
				xs: "size-4",
				sm: "size-4",
				md: "size-5",
				lg: "size-5",
				xl: "size-6",
			},
		},
		defaultVariants: { size: DEFAULT_SIZE },
	},
);

// Panel: sólo padding/tipografía por size. La animación de altura (--accordion-panel-height +
// data-starting-style/data-ending-style, Categoria C de PATTERNS) vive inline en accordion-panel.tsx
// — es mecánica de layout de una sola parte, no un cruce de ejes reusable vía cva.
export const accordionPanelVariants = cva("text-foreground/80", {
	variants: {
		size: {
			xs: "px-sm pb-xs text-label",
			sm: "px-sm pb-sm text-label",
			md: "px-md pb-sm text-body",
			lg: "px-lg pb-md text-body",
			xl: "px-xl pb-lg text-body",
		},
	},
	defaultVariants: { size: DEFAULT_SIZE },
});
