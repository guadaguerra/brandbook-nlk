// Popover restringe el eje surface a solid/outline/glass (sin "soft"): un popup necesita
// una superficie opaca legible sobre cualquier fondo, por eso no expone VariantUI completo.
export type PopoverVariant = "solid" | "outline" | "glass";

export type PopoverAnimation = "scale" | "zoom" | "fade" | "none";
