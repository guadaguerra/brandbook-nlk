"use client";
import { DropdownVariant, dropdownArrowVariants, dropdownSurfaceVariants } from "@/components/dropdown";
import { cn } from "@/helpers/cn";
import { ColorUI } from "@/types/ui";
import { ContextMenu } from "@base-ui/react/context-menu";
import * as React from "react";

// Reusa 1:1 el sistema visual de Dropdown (D-14) -- dropdownSurfaceVariants/dropdownArrowVariants
// vienen DIRECTO de @/components/dropdown, sin reimplementar CSS. ContextMenu.Portal/Positioner/
// Popup/Arrow/Backdrop son literalmente los mismos parts que Menu.* (ver context-menu/index.parts.d.ts:
// `MenuPortal as Portal`, `MenuPositioner as Positioner`, etc.) -- ContextMenuRoot renderiza un
// Menu.Root interno, así que comparten el mismo MenuRootContext.
type ContextMenuContentProps = React.ComponentProps<typeof ContextMenu.Positioner> & {
	// Superficie del popup, mismo eje que Dropdown: solid/outline/glass. Sin variant context propio
	// (D-14 discreción) -- se fija directo acá, default solid.
	variant?: DropdownVariant;
	/** Flecha apuntando al punto del click. Default false. */
	showArrow?: boolean;
	/** Scrim opcional detrás del menú, misma mecánica que Dropdown/Dialog/Sheet/Popover (D-07). Default false. */
	backdrop?: boolean;
	/** Tiñe SOLO el backdrop/scrim (D-05) -- el panel permanece neutro (D-03). Default sin color = scrim --color-dark actual. */
	color?: ColorUI;
	/** Difumina el fondo detrás del backdrop (frosted overlay). Default false. Ortogonal a `color` (D-06). */
	backdropBlur?: boolean;
	/** Foco al cerrar. Igual que Dropdown, ContextMenu no expone una prop de foco al abrir -- el foco inicial lo gestiona Base UI internamente (mismo Pitfall 1 de RESEARCH). */
	finalFocus?: React.ComponentProps<typeof ContextMenu.Popup>["finalFocus"];
};

export function ContextMenuContent({ className, children, variant = "solid", showArrow = false, backdrop = false, color, backdropBlur = false, finalFocus, sideOffset, arrowPadding = 12, ...props }: ContextMenuContentProps) {
	const resolvedOffset = sideOffset ?? (showArrow ? 10 : 6);

	return (
		<ContextMenu.Portal>
			{backdrop && (
				<ContextMenu.Backdrop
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
			<ContextMenu.Positioner className="z-50" sideOffset={resolvedOffset} arrowPadding={arrowPadding} {...props}>
				{showArrow && <ContextMenu.Arrow className={cn(dropdownArrowVariants({ variant }))} />}
				<ContextMenu.Popup
					finalFocus={finalFocus}
					className={cn(
						"relative z-10 min-w-32 overflow-hidden rounded-md p-xs shadow-lg origin-(--transform-origin)",
						dropdownSurfaceVariants({ variant }),
						// Animación enter/exit (scale nace del punto del click)
						"transition-[opacity,transform] duration-(--duration-base) ease-emphasized",
						"data-starting-style:opacity-0 data-starting-style:scale-95",
						"data-ending-style:opacity-0 data-ending-style:scale-95",
						// Degrade reduced-motion
						"motion-reduce:transition-none motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
						className,
					)}
				>
					{children}
				</ContextMenu.Popup>
			</ContextMenu.Positioner>
		</ContextMenu.Portal>
	);
}
