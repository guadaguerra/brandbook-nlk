"use client";
import { cn } from "@/helpers/cn";
import { Accordion } from "@base-ui/react/accordion";
import { ChevronDown } from "lucide-react";
import { useAccordionStore } from "./accordion";
import { accordionChevronVariants, accordionTriggerVariants } from "./variants";

// Header semántico (h3) + Trigger clickeable — mismo split que Base UI recomienda (Header aporta
// el heading accesible, Trigger el botón). El chevron rota 180° cuando el panel asociado está
// abierto vía data-panel-open (AccordionTriggerDataAttributes.d.ts, verificado contra el .d.ts).
export function AccordionTrigger({ className, children, ...props }: React.ComponentProps<typeof Accordion.Trigger>) {
	const { color, size } = useAccordionStore();

	return (
		<Accordion.Header>
			<Accordion.Trigger className={cn(accordionTriggerVariants({ size }), color && `color-${color}`, className)} {...props}>
				<span className="min-w-0 flex-1">{children}</span>
				<ChevronDown className={accordionChevronVariants({ size })} />
			</Accordion.Trigger>
		</Accordion.Header>
	);
}
