"use client";
import { cn } from "@/helpers/cn";
import { ColorUI } from "@/types/ui";
import { Popover as BasePopover } from "@base-ui/react/popover";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { usePopoverStore } from "./store";
import { PopoverAnimation, PopoverVariant } from "./types";
import { popoverArrowVariants, popoverPopupVariants } from "./variants";

// Hereda side/align/sideOffset/alignOffset/arrowPadding de Popover.Positioner (posicionamiento estilo Tooltip).
export interface PopoverContentProps extends Omit<React.ComponentProps<typeof BasePopover.Positioner>, "children" | "title"> {
	variant?: PopoverVariant;
	animate?: PopoverAnimation;
	title?: React.ReactNode;
	description?: React.ReactNode;
	/** Botón X de cierre en la esquina. Default false. */
	showClose?: boolean;
	/** Flecha apuntando al ancla. Default false. */
	showArrow?: boolean;
	/** Scrim opcional detrás del popup, misma mecánica que Dialog/Sheet (D-07). Default false. */
	backdrop?: boolean;
	/** Tiñe SOLO el backdrop/scrim (D-05) — el panel permanece neutro (D-03). Default sin color = scrim --color-dark actual. */
	color?: ColorUI;
	/** Difumina el fondo detrás del backdrop (frosted overlay). Default false. Ortogonal a `color` (D-06). */
	backdropBlur?: boolean;
	/** Foco al abrir. Default (Base UI): primer elemento tabbable o el popup. */
	initialFocus?: React.ComponentProps<typeof BasePopover.Popup>["initialFocus"];
	/** Foco al cerrar. Default (Base UI): el trigger. */
	finalFocus?: React.ComponentProps<typeof BasePopover.Popup>["finalFocus"];
	children?: React.ReactNode;
}

// PopoverContent absorbe Portal + Positioner + Arrow + Popup + Title/Description/Close. Es la única superficie
// que el consumidor monta; adentro pasa title/description por props y el cuerpo por children.
export function PopoverContent({
	className,
	children,
	variant = "solid",
	animate = "scale",
	title,
	description,
	showClose = false,
	showArrow = false,
	backdrop = false,
	color,
	backdropBlur = false,
	initialFocus,
	finalFocus,
	sideOffset,
	arrowPadding = 12,
	...props
}: PopoverContentProps) {
	const t = useTranslations("ui");
	const { scopedTheme } = usePopoverStore();
	const resolvedOffset = sideOffset ?? (showArrow ? 10 : 6);

	return (
		<BasePopover.Portal>
			{backdrop && (
				<BasePopover.Backdrop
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
			)}
			<BasePopover.Positioner data-theme={scopedTheme ?? undefined} className="z-50" sideOffset={resolvedOffset} arrowPadding={arrowPadding} {...props}>
				{showArrow && <BasePopover.Arrow className={cn(popoverArrowVariants({ variant }))} />}
				<BasePopover.Popup initialFocus={initialFocus} finalFocus={finalFocus} className={cn(popoverPopupVariants({ variant, animate }), className)}>
					{showClose && (
						<BasePopover.Close
							aria-label={t("close")}
							className={cn(
								"absolute right-sm top-sm inline-flex items-center justify-center rounded-sm p-2xs",
								"opacity-70 transition-opacity duration-(--duration-fast) hover:opacity-100",
								"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider)",
								"motion-reduce:transition-none",
							)}
						>
							<X className="size-4" aria-hidden />
						</BasePopover.Close>
					)}
					{(title || description) && (
						<div className={cn("mb-sm flex flex-col gap-2xs", showClose && "pr-lg")}>
							{title && <BasePopover.Title className="text-label font-semibold leading-snug">{title}</BasePopover.Title>}
							{description && <BasePopover.Description className="text-label text-foreground/70 leading-relaxed">{description}</BasePopover.Description>}
						</div>
					)}
					{children}
				</BasePopover.Popup>
			</BasePopover.Positioner>
		</BasePopover.Portal>
	);
}
