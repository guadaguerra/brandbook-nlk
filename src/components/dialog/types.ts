// Dialog restringe el eje surface a solid/outline/glass (sin "soft"): un modal necesita
// una superficie opaca legible sobre el backdrop, por eso no expone VariantUI completo.
export type DialogVariant = "solid" | "outline" | "glass";

export type DialogSize = "xs" | "sm" | "md" | "lg" | "xl" | "full";
