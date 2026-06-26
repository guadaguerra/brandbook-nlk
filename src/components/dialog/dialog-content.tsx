"use client";
import { OVERLAY_SURFACE, type OverlayVariant } from "@/components/_lib/overlay";
import { cn } from "@/helpers/cn";
import { Dialog } from "@base-ui/react/dialog";
import * as React from "react";
import { DialogBackdrop } from "./dialog-backdrop";

export type DialogSize = "sm" | "md" | "lg" | "xl" | "full";

const DIALOG_SIZE: Record<DialogSize, string> = {
	sm: "w-sm",
	md: "w-2xl",
	lg: "w-4xl",
	xl: "w-5xl",
	full: "w-full",
};

export function DialogContent({
	className,
	children,
	size = "md",
	variant = "solid",
	...props
}: React.ComponentProps<typeof Dialog.Popup> & { size?: DialogSize; variant?: OverlayVariant }) {
	return (
		<Dialog.Portal>
			<DialogBackdrop />
			<Dialog.Popup
				className={cn(
					// Posición centrada
					"absolute inset-x-4 inset-y-0 m-auto z-50",
					// Ancho en vw (inmune al containing-block del portal) capeado por DIALOG_SIZE; nunca colapsa a min-content
					"w-full rounded-lg p-lg shadow-xl",
					/* DIALOG_SIZE[size], */
					OVERLAY_SURFACE[variant],
					// Animación enter/exit
					"transition-[opacity,transform] duration-(--duration-base) ease-(--ease-emphasized)",
					"data-starting-style:opacity-0 data-starting-style:scale-95",
					"data-ending-style:opacity-0 data-ending-style:scale-95",
					// Degrade reduced-motion
					"motion-reduce:transition-none motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
					className,
				)}
				{...props}
			>
				{children}
			</Dialog.Popup>
		</Dialog.Portal>
	);
}
