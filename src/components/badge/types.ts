import { ColorUI, SizeUI, VariantUI } from "@/types/ui";

export type BadgeColor = ColorUI;

// `dot` es un variant propio del Badge (indicador de estado con punto previo al label).
export type BadgeVariant = VariantUI | "dot";

export type BadgeSize = SizeUI;
