"use client";
import { Popover } from "@base-ui/react/popover";
import * as React from "react";

// Popover anclado con click-outside + ESC via Base UI (D-01).
// Base UI importado SOLO acá — consumidores importan @/components/popover.

export function PopoverRoot(props: React.ComponentProps<typeof Popover.Root>) {
	return <Popover.Root {...props} />;
}
