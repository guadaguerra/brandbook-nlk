// Sheet expone las 4 variants canónicas (D-03): "soft" es una 4ta superficie neutra
// (mismo bg-base que solid) — el panel de un overlay grande NUNCA se tiñe por color, el color
// vive en el backdrop (ver SheetContentProps.color), mismo patrón que Dialog.
export type SheetVariant = "solid" | "soft" | "outline" | "glass";

export type SheetSide = "left" | "right" | "top" | "bottom";

export type SheetSize = "xs" | "sm" | "md" | "lg" | "xl" | "full";
