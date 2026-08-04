"use client";
import { cn } from "@/helpers/cn";
import { ColorUI } from "@/types/ui";
import { Drawer } from "@base-ui/react/drawer";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { useSheetSide } from "./store";
import { SheetSize, SheetVariant } from "./types";
import { sheetContentVariants } from "./variants";

export interface SheetContentProps extends Omit<React.ComponentProps<typeof Drawer.Popup>, "children"> {
	variant?: SheetVariant;
	size?: SheetSize;
	/** Botón X de cierre en la esquina. Default true. */
	showClose?: boolean;
	/** Contenedor del portal (default document.body). Portalear dentro de un subtree con data-theme tiñe el popup por tema. */
	container?: React.ComponentProps<typeof Drawer.Portal>["container"];
	/** Difumina el fondo detrás del backdrop (frosted overlay). Default false. Ortogonal a `color` (D-06). */
	backdropBlur?: boolean;
	/** Tiñe SOLO el backdrop/scrim (D-05) — el panel permanece neutro (D-03). Default sin color = scrim --color-dark actual. */
	color?: ColorUI;
	children?: React.ReactNode;
}

// SheetContent absorbe Portal + Backdrop + Viewport + Popup + botón de cierre. Es la única superficie
// que el consumidor monta; adentro anida Header/Body/Footer. El side lo toma del contexto (lo fija <Sheet side>).
export function SheetContent({ className, children, variant = "solid", size = "md", showClose = true, container, backdropBlur = false, color, ...props }: SheetContentProps) {
	const t = useTranslations("ui");
	const side = useSheetSide();
	return (
		<Drawer.Portal container={container}>
			<Drawer.Backdrop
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
			<Drawer.Viewport className="fixed inset-0 z-50">
				<Drawer.Popup className={cn(sheetContentVariants({ variant, side, size }), className)} {...props}>
					{children}
					{showClose && (
						<Drawer.Close
							aria-label={t("close")}
							className={cn(
								"absolute right-md top-md inline-flex items-center justify-center rounded-sm p-xs",
								"opacity-70 transition-opacity duration-(--duration-fast) hover:opacity-100",
								"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider)",
								"motion-reduce:transition-none",
							)}
						>
							<X className="size-4" aria-hidden />
						</Drawer.Close>
					)}
				</Drawer.Popup>
			</Drawer.Viewport>
		</Drawer.Portal>
	);
}
