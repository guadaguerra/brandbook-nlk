"use client";
import { cn } from "@/helpers/cn";
import { Accordion } from "@base-ui/react/accordion";
import { useAccordionStore } from "./accordion";
import { accordionPanelVariants } from "./variants";

// Altura animada vía la CSS var --accordion-panel-height que Base UI ya calcula e inyecta inline
// (AccordionPanelCssVars.d.ts) — no se reimplementa el cálculo a mano. data-starting-style/
// data-ending-style colapsan a 0 en los extremos de la transición (Categoria C de PATTERNS,
// mismo mecanismo que popover/dialog aplicado acá a height en vez de opacity/scale).
export function AccordionPanel({ className, ...props }: React.ComponentProps<typeof Accordion.Panel>) {
	const { size } = useAccordionStore();

	return (
		<Accordion.Panel
			className={cn(
				"h-(--accordion-panel-height) overflow-hidden transition-[height] duration-(--duration-base) ease-standard",
				"data-starting-style:h-0 data-ending-style:h-0",
				"motion-reduce:transition-none",
				accordionPanelVariants({ size }),
				className,
			)}
			{...props}
		/>
	);
}
