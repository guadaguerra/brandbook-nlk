"use client";
import { Drawer } from "@base-ui/react/drawer";
import * as React from "react";

// Sheet = side-anchored overlay usando Base UI Drawer (D-01).
// Drawer provee focus-trap, ESC, click-outside, focus-restore y animación nativa de slide.
// Base UI importado SOLO acá (D-01) — consumidores importan @/components/sheet.

export type SheetProps = React.ComponentProps<typeof Drawer.Root>;

export function Sheet(props: SheetProps) {
	return <Drawer.Root {...props} />;
}
