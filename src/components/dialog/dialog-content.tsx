"use client";
import { cn } from "@/helpers/cn";
import { ColorUI } from "@/types/ui";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { DialogSize, DialogVariant } from "./types";
import { dialogPopupVariants } from "./variants";

export interface DialogContentProps extends Omit<React.ComponentProps<typeof Dialog.Popup>, "children"> {
	size?: DialogSize;
	variant?: DialogVariant;
	/** Botón X de cierre en la esquina. Default true. */
	showClose?: boolean;
	/** Contenedor del portal (default document.body). Portalear dentro de un subtree con data-theme tiñe el popup por tema. */
	container?: React.ComponentProps<typeof Dialog.Portal>["container"];
	/** Difumina el fondo detrás del backdrop (frosted overlay). Default false. Ortogonal a `color` (D-06). */
	backdropBlur?: boolean;
	/** Tiñe SOLO el backdrop/scrim (D-05) — el panel permanece neutro (D-03). Default sin color = scrim --color-dark actual. */
	color?: ColorUI;
	children?: React.ReactNode;
}

// DialogContent absorbe Portal + Backdrop + Popup + botón de cierre. Es la única superficie
// que el consumidor monta; adentro anida Header/Body/Footer.
export function DialogContent({ className, children, size = "md", variant = "solid", showClose = true, container, backdropBlur = false, color, ...props }: DialogContentProps) {
	const t = useTranslations("ui");
	return (
		<Dialog.Portal container={container}>
			<Dialog.Backdrop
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
			<Dialog.Popup className={cn(dialogPopupVariants({ variant, size }), className)} {...props}>
				{children}
				{showClose && (
					<Dialog.Close
						aria-label={t("close")}
						className={cn(
							"absolute right-md top-md inline-flex items-center justify-center rounded-sm p-xs",
							"opacity-70 transition-opacity duration-(--duration-fast) hover:opacity-100",
							"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider)",
							"motion-reduce:transition-none",
						)}
					>
						<X className="size-4" aria-hidden />
					</Dialog.Close>
				)}
			</Dialog.Popup>
		</Dialog.Portal>
	);
}
