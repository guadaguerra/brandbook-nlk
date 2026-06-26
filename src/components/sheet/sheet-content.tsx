"use client";
import { OVERLAY_SURFACE, type OverlayVariant } from "@/components/_lib/overlay";
import { cn } from "@/helpers/cn";
import { Drawer } from "@base-ui/react/drawer";
import * as React from "react";

export type SheetSide = "left" | "right" | "top" | "bottom";

export interface SheetContentProps extends Omit<React.ComponentProps<typeof Drawer.Popup>, "children"> {
	side?: SheetSide;
	variant?: OverlayVariant;
	children?: React.ReactNode;
}

export function SheetContent({ className, side = "right", variant = "solid", children, ...props }: SheetContentProps) {
	const sideClasses: Record<SheetSide, string> = {
		right: "right-0 top-0 h-full w-80 max-w-full data-[starting-style]:translate-x-full data-[ending-style]:translate-x-full",
		left: "left-0 top-0 h-full w-80 max-w-full data-[starting-style]:-translate-x-full data-[ending-style]:-translate-x-full",
		top: "top-0 left-0 w-full h-80 max-h-full data-[starting-style]:-translate-y-full data-[ending-style]:-translate-y-full",
		bottom: "bottom-0 left-0 w-full h-80 max-h-full data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full",
	};

	return (
		<Drawer.Portal>
			<Drawer.Backdrop
				className={cn(
					"fixed inset-0 bg-black/40",
					"transition-opacity duration-(--duration-base) ease-standard",
					"data-starting-style:opacity-0 data-ending-style:opacity-0",
					"motion-reduce:transition-none",
				)}
			/>
			<Drawer.Viewport className="fixed inset-0 z-50">
				<Drawer.Popup
					className={cn(
						"absolute shadow-xl",
						OVERLAY_SURFACE[variant],
						"overflow-auto p-lg",
						// Animación de slide — data-[starting-style]/data-[ending-style] applica el translate inicial/final
						"transition-transform duration-(--duration-base) ease-emphasized",
						// Degrade reduced-motion
						"motion-reduce:transition-none",
						// Variante lateral
						sideClasses[side],
						className,
					)}
					{...props}
				>
					{children}
				</Drawer.Popup>
			</Drawer.Viewport>
		</Drawer.Portal>
	);
}
