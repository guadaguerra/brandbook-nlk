"use client";
import { Drawer } from "@base-ui/react/drawer";
import * as React from "react";
import { SheetSideContext } from "./store";
import { SheetSide } from "./types";

// Sheet = side-anchored overlay usando Base UI Drawer (D-01).
// Drawer provee focus-trap, ESC, click-outside, focus-restore, animación de slide y swipe-to-dismiss.
// Base UI importado SOLO acá (D-01) — consumidores importan @/components/sheet.

// El swipe-to-dismiss del Drawer se configura en el Root (default "down"); lo derivamos del side
// para que arrastrar cierre siempre hacia el borde anclado. side también baja por contexto al Content.
const SIDE_SWIPE: Record<SheetSide, "up" | "down" | "left" | "right"> = {
	left: "left",
	right: "right",
	top: "up",
	bottom: "down",
};

export type SheetProps = React.ComponentProps<typeof Drawer.Root> & {
	side?: SheetSide;
};

export function Sheet({ side = "right", ...props }: SheetProps) {
	return (
		<SheetSideContext.Provider value={side}>
			<Drawer.Root swipeDirection={SIDE_SWIPE[side]} {...props} />
		</SheetSideContext.Provider>
	);
}
