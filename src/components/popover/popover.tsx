"use client";
import { Popover as BasePopover } from "@base-ui/react/popover";
import * as React from "react";
import { PopoverStore } from "./store";

// Popover anclado con click-outside + ESC via Base UI (D-01). Base UI importado SOLO acá.
// El popup se portalea a <body>; al abrir espejamos el data-theme más cercano del trigger sobre el
// positioner portaleado para que los colores matcheen su contexto (patrón Tooltip). `system` (sin ancestro
// con data-theme) → queda sin setear y lo resuelve el root/@media.

export type PopoverProps = React.ComponentProps<typeof BasePopover.Root>;

export function Popover({ onOpenChange, ...props }: PopoverProps) {
	const triggerRef = React.useRef<HTMLButtonElement>(null);
	const [scopedTheme, setScopedTheme] = React.useState<string | null>(null);

	const handleOpenChange: NonNullable<PopoverProps["onOpenChange"]> = (open, details) => {
		onOpenChange?.(open, details);

		if (open) {
			const triggerTheme = triggerRef.current?.closest("[data-theme]")?.getAttribute("data-theme") ?? null;
			setScopedTheme(triggerTheme);
		}
	};

	return (
		<PopoverStore.Provider value={{ triggerRef, scopedTheme }}>
			<BasePopover.Root onOpenChange={handleOpenChange} {...props} />
		</PopoverStore.Provider>
	);
}
