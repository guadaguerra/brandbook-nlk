// Shared surface variants for overlay/popover primitives (Dialog, Modal, Sheet, Popover, Menu, Tooltip).
// Same axis as Button/Toast: solid (opaque), glass (frosted translucent), soft (muted surface).

export type OverlayVariant = "solid" | "glass" | "soft";

// Popover-style surfaces (Dialog, Modal, Sheet, Popover, Menu).
export const OVERLAY_SURFACE: Record<OverlayVariant, string> = {
	solid: "bg-popover text-popover-foreground border border-border",
	glass: "bg-popover/75 text-popover-foreground backdrop-blur-xl border border-border/60",
	soft: "bg-muted text-foreground border border-border",
};

// Tooltip keeps the classic inverted look for `solid`.
export const TOOLTIP_SURFACE: Record<OverlayVariant, string> = {
	solid: "bg-foreground text-background",
	glass: "bg-foreground/80 text-background backdrop-blur-md",
	soft: "bg-popover text-popover-foreground border border-border",
};
