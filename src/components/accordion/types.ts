import { ColorUI, SizeUI, VariantUI } from "@/types/ui";

// Accordion expone las 4 variants canónicas (D-03) aplicadas al AccordionItem (superficie del
// item, mismo tratamiento que Card) — sin eje color en el panel, el color sólo tiñe el ring de
// foco del trigger vía --ui-divider (D-22).
export type AccordionVariant = VariantUI;

export type AccordionColor = ColorUI;

export type AccordionSize = SizeUI;
