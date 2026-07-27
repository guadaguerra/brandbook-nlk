"use client";
import { cn } from "@/helpers/cn";
import { Accordion } from "@base-ui/react/accordion";
import { useAccordionStore } from "./accordion";
import { accordionItemVariants } from "./variants";

export function AccordionItem({ className, ...props }: React.ComponentProps<typeof Accordion.Item>) {
	const { variant } = useAccordionStore();

	return <Accordion.Item className={cn(accordionItemVariants({ variant }), className)} {...props} />;
}
