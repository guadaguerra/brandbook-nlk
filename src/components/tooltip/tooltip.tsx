"use client";
import { cn } from "@/components/_lib/cn";
import { TOOLTIP_SURFACE, type OverlayVariant } from "@/components/_lib/overlay";
import { Tooltip } from "@base-ui/react/tooltip";
import * as React from "react";

// Tooltip hover/focus con delay, ESC close, CSS fade + reduced-motion via Base UI (D-01).
// Base UI importado SOLO acá — consumidores importan @/components/tooltip.

// Provider de delay de grupo — envolver la app (o sección) para compartir delay entre tooltips.
export function TooltipProvider(props: React.ComponentProps<typeof Tooltip.Provider>) {
	return <Tooltip.Provider {...props} />;
}

export function TooltipRoot(props: React.ComponentProps<typeof Tooltip.Root>) {
	return <Tooltip.Root {...props} />;
}

export function TooltipTrigger({ className, ...props }: React.ComponentProps<typeof Tooltip.Trigger>) {
	return <Tooltip.Trigger className={cn(className)} {...props} />;
}

export function TooltipContent({
	className,
	children,
	variant = "solid",
	sideOffset = 6,
	...props
}: React.ComponentProps<typeof Tooltip.Positioner> & { variant?: OverlayVariant }) {
	return (
		<Tooltip.Portal>
			{/* z-[60]: el tooltip debe quedar sobre popovers/menus (z-50) */}
			<Tooltip.Positioner className="z-[60]" sideOffset={sideOffset} {...props}>
				<Tooltip.Popup
					className={cn(
						"rounded-md shadow-md",
						TOOLTIP_SURFACE[variant],
						"px-sm py-xs text-label",
						// Ancho horizontal con piso para que no colapse a una tira vertical (no w-max)
						"inline-block w-full min-w-max max-w-sm leading-snug",
						// Animación enter/exit
						"transition-[opacity,transform] duration-(--duration-fast) ease-(--ease-standard)",
						"data-[starting-style]:opacity-0 data-[starting-style]:scale-95",
						"data-[ending-style]:opacity-0 data-[ending-style]:scale-95",
						// Degrade reduced-motion
						"motion-reduce:transition-none motion-reduce:data-[starting-style]:scale-100 motion-reduce:data-[ending-style]:scale-100",
						className,
					)}
				>
					{children}
				</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	);
}
