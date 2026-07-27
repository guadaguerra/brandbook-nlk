"use client";
import { cn } from "@/helpers/cn";
import { Accordion as BaseAccordion } from "@base-ui/react/accordion";
import { createContext, use } from "react";
import { AccordionColor, AccordionSize, AccordionVariant } from "./types";

export type AccordionState = {
	variant?: AccordionVariant;

	color?: AccordionColor;

	size?: AccordionSize;
};

// Context de axes — mismo molde que TabsStore (src/components/tabs/store.ts), inline acá porque
// el plan no lista un store.ts separado para Accordion.
const AccordionStore = createContext<AccordionState | null>(null);

export const useAccordionStore = () => {
	const ctx = use(AccordionStore);
	if (!ctx) throw new Error("useAccordionStore must be used within an Accordion");

	return ctx;
};

export type AccordionProps = React.ComponentProps<typeof BaseAccordion.Root> & {
	variant?: AccordionVariant;

	color?: AccordionColor;

	size?: AccordionSize;

	children?: React.ReactNode;
};

export function Accordion({ className, variant, color, size, ...props }: AccordionProps) {
	return (
		<AccordionStore.Provider value={{ variant, color, size }}>
			<BaseAccordion.Root className={cn("flex flex-col gap-sm", className)} {...props} />
		</AccordionStore.Provider>
	);
}
