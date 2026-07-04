// Sheet restringe el eje surface a solid/outline/glass (sin "soft"): un overlay necesita
// una superficie opaca legible sobre el backdrop, por eso no expone VariantUI completo.
export type SheetVariant = "solid" | "outline" | "glass";

export type SheetSide = "left" | "right" | "top" | "bottom";

export type SheetSize = "xs" | "sm" | "md" | "lg" | "xl" | "full";
