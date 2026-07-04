// Shared surface variants for overlay/popover primitives (Dialog, Modal, Sheet, Popover, Menu, Tooltip).
// Same axis as Button/Toast: solid (opaque), soft (muted surface), outline (opaque + marked border), glass (frosted translucent).

export type OverlayVariant = "solid" | "soft" | "outline" | "glass";

// Popover-style surfaces (Dialog, Modal, Sheet, Popover, Menu).
export const OVERLAY_SURFACE: Record<OverlayVariant, string> = {
	solid: "bg-base text-foreground shadow-sm",
	soft: "bg-base/15 text-foreground",
	outline: "bg-base/95 text-foreground border-2 border-divider",
	glass: "bg-base/90 text-foreground backdrop-blur-xl border border-divider/60",
};

// Tooltip keeps the classic inverted look for `solid`.
export const TOOLTIP_SURFACE: Record<OverlayVariant, string> = {
	solid: "bg-foreground text-background",
	soft: "bg-popover text-popover-foreground",
	outline: "bg-popover text-popover-foreground border border-border",
	glass: "bg-foreground/80 text-background backdrop-blur-md",
};
