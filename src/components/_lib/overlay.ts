// Shared surface variants for overlay/popover primitives (Dialog, Modal, Sheet, Popover, Menu, Tooltip).
// Same axis as Button/Toast: solid (opaque), soft (muted surface), outline (opaque + marked border), glass (frosted translucent).

export type OverlayVariant = "solid" | "soft" | "outline" | "glass";

// Popover-style surfaces (Dialog, Modal, Sheet, Popover, Menu).
export const OVERLAY_SURFACE: Record<OverlayVariant, string> = {
	solid: "bg-popover text-popover-foreground border border-border",
	soft: "bg-muted text-foreground border border-border",
	outline: "bg-popover/95 text-popover-foreground border-2 border-border",
	glass: "bg-popover/90 text-popover-foreground backdrop-blur-xl border border-border/60",
};

// Tooltip keeps the classic inverted look for `solid`.
export const TOOLTIP_SURFACE: Record<OverlayVariant, string> = {
	solid: "bg-foreground text-background",
	soft: "bg-popover text-popover-foreground border border-border",
	outline: "bg-popover text-popover-foreground border border-border",
	glass: "bg-foreground/80 text-background backdrop-blur-md",
};
