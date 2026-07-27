"use client";
import { cn } from "@/helpers/cn";
import { ColorUI } from "@/types/ui";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import * as React from "react";
import { AlertDialogSize, AlertDialogVariant } from "./types";
import { alertDialogPopupVariants } from "./variants";

export interface AlertDialogContentProps extends Omit<React.ComponentProps<typeof AlertDialog.Popup>, "children"> {
	size?: AlertDialogSize;
	variant?: AlertDialogVariant;
	/** Contenedor del portal (default document.body). Portalear dentro de un subtree con data-theme tiñe el popup por tema. */
	container?: React.ComponentProps<typeof AlertDialog.Portal>["container"];
	/** Difumina el fondo detrás del backdrop (frosted overlay). Default false. Ortogonal a `color` (D-06). */
	backdropBlur?: boolean;
	/** Tiñe SOLO el backdrop/scrim (D-05) — el panel permanece neutro (D-03). Default sin color = scrim --color-dark actual. */
	color?: ColorUI;
	children?: React.ReactNode;
}

// AlertDialogContent absorbe Portal + Backdrop + Popup. A diferencia de DialogContent, NO
// incluye botón de cierre X ni el part Close de Base UI — el AlertDialog es intencionalmente
// no-descartable (D-14): la única salida es un botón de acción explícito dentro de AlertDialogFooter.
export function AlertDialogContent({ className, children, size = "md", variant = "solid", container, backdropBlur = false, color, ...props }: AlertDialogContentProps) {
	return (
		<AlertDialog.Portal container={container}>
			<AlertDialog.Backdrop
				className={cn(
					"fixed inset-0 z-40",
					color ? "bg-(--ui-bg)/60" : "bg-(--color-dark)/40",
					color && `color-${color}`,
					backdropBlur && "backdrop-blur-sm",
					"transition-opacity duration-(--duration-base) ease-standard",
					"data-starting-style:opacity-0 data-ending-style:opacity-0",
					"motion-reduce:transition-none",
				)}
			/>
			<AlertDialog.Popup className={cn(alertDialogPopupVariants({ variant, size }), className)} {...props}>
				{children}
			</AlertDialog.Popup>
		</AlertDialog.Portal>
	);
}
