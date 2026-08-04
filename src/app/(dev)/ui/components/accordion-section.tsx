"use client";
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger, type AccordionColor, type AccordionSize, type AccordionVariant } from "@/components/accordion";
import { Example, Section } from "./common";

const VARIANTS: AccordionVariant[] = ["solid", "soft", "outline", "glass"];

const COLORS: AccordionColor[] = ["default", "primary", "secondary", "accent", "success", "warning", "danger", "info"];

const SIZES: AccordionSize[] = ["xs", "sm", "md", "lg", "xl"];

function SampleAccordion({ variant, color, size }: { variant?: AccordionVariant; color?: AccordionColor; size?: AccordionSize }) {
	return (
		<Accordion variant={variant} color={color} size={size} defaultValue={["item-1"]} className="w-full max-w-[28rem]">
			<AccordionItem value="item-1">
				<AccordionTrigger>¿Qué es este primitive?</AccordionTrigger>
				<AccordionPanel>
					<p className="text-body text-foreground/60">
						Wrapper sobre @base-ui/react/accordion con teclado (Enter/Space/flechas) y animación de altura (data-starting-style/data-ending-style, D-14).
					</p>
				</AccordionPanel>
			</AccordionItem>
			<AccordionItem value="item-2">
				<AccordionTrigger>¿Soporta múltiples ítems abiertos?</AccordionTrigger>
				<AccordionPanel>
					<p className="text-body text-foreground/60">Sí, vía la prop `multiple` de Accordion.Root (Base UI) — no expuesta con un wrapper propio, se reenvía directo.</p>
				</AccordionPanel>
			</AccordionItem>
			<AccordionItem value="item-3">
				<AccordionTrigger disabled>Item deshabilitado</AccordionTrigger>
				<AccordionPanel>
					<p className="text-body text-foreground/60">No debería poder expandirse ni recibir foco por teclado.</p>
				</AccordionPanel>
			</AccordionItem>
		</Accordion>
	);
}

export function AccordionSection() {
	return (
		<Section title="Accordion">
			<Example title="Variantes" description="Superficie del AccordionItem: solid · soft · outline · glass (D-09, mismo molde que Card).">
				<div className="flex flex-col gap-md">
					{VARIANTS.map((variant) => (
						<SampleAccordion key={variant} variant={variant} />
					))}
				</div>
			</Example>

			<Example title="Colores" description="El color re-apunta --ui-divider en el ring de foco del trigger (D-22) — probalo con Tab.">
				<div className="flex flex-col gap-md">
					{COLORS.map((color) => (
						<SampleAccordion key={color} color={color} />
					))}
				</div>
			</Example>

			<Example title="Tamaños" description="Padding y tipografía del trigger/panel: xs · sm · md · lg · xl.">
				<div className="flex flex-col gap-md">
					{SIZES.map((size) => (
						<SampleAccordion key={size} size={size} />
					))}
				</div>
			</Example>
		</Section>
	);
}
