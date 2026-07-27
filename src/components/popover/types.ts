// Popover completa las 4 variants canónicas con "soft" (D-03) — panel neutro, sin eje color
// en la superficie (consistente con Card/Dialog/Sheet). soft y solid comparten clase: el
// popup necesita una superficie opaca legible sobre cualquier fondo.
export type PopoverVariant = "solid" | "soft" | "outline" | "glass";

export type PopoverAnimation = "scale" | "zoom" | "fade" | "none";
