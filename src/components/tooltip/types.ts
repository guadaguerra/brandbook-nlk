import { ColorUI, VariantUI } from "@/types/ui";

// Tooltip no expone `soft` (superficie sólida/legible por defecto sobre cualquier fondo).
export type TooltipVariant = Exclude<VariantUI, "soft">;

export type TooltipColor = ColorUI;

export type TooltipAnimation = "scale" | "zoom" | "fade" | "none";
