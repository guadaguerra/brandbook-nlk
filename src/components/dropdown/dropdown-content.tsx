"use client";
import { cn } from "@/helpers/cn";
import { ColorUI } from "@/types/ui";
import { Menu } from "@base-ui/react/menu";
import { useDropdownVariant } from "./store";
import { DropdownVariant } from "./types";
import { dropdownArrowVariants, dropdownSurfaceVariants } from "./variants";

type DropdownContentProps = React.ComponentProps<typeof Menu.Positioner> & {
	variant?: DropdownVariant;
	/** Flecha apuntando al ancla. Default false. */
	showArrow?: boolean;
	/** Scrim opcional detrás del menú, misma mecánica que Dialog/Sheet/Popover (D-07). Default false. */
	backdrop?: boolean;
	/** Tiñe SOLO el backdrop/scrim (D-05) — el panel permanece neutro (D-03). Default sin color = scrim --color-dark actual. */
	color?: ColorUI;
	/** Difumina el fondo detrás del backdrop (frosted overlay). Default false. Ortogonal a `color` (D-06). */
	backdropBlur?: boolean;
	/** Foco al cerrar. Default (Base UI): el trigger. A diferencia de Popover, Menu NO expone una prop de foco al abrir -- el foco inicial lo gestiona Base UI internamente. */
	finalFocus?: React.ComponentProps<typeof Menu.Popup>["finalFocus"];
};

export function DropdownContent({ className, children, variant, showArrow = false, backdrop = false, color, backdropBlur = false, finalFocus, sideOffset, arrowPadding = 12, ...props }: DropdownContentProps) {
	// La prop directa gana; si no, hereda el variant del <Dropdown>; default solid.
	const contextVariant = useDropdownVariant();
	const resolvedVariant = variant ?? contextVariant ?? "solid";
	const resolvedOffset = sideOffset ?? (showArrow ? 10 : 6);

	return (
		<Menu.Portal>
			{backdrop && (
				<Menu.Backdrop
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
			<Menu.Positioner className="z-50" sideOffset={resolvedOffset} arrowPadding={arrowPadding} {...props}>
				{showArrow && <Menu.Arrow className={cn(dropdownArrowVariants({ variant: resolvedVariant }))} />}
				<Menu.Popup
					finalFocus={finalFocus}
					className={cn(
						"relative z-10 min-w-32 overflow-hidden rounded-md p-xs shadow-lg origin-(--transform-origin)",
						dropdownSurfaceVariants({ variant: resolvedVariant }),
						// Animación enter/exit (scale nace del ancla)
						"transition-[opacity,transform] duration-(--duration-base) ease-emphasized",
						"data-starting-style:opacity-0 data-starting-style:scale-95",
						"data-ending-style:opacity-0 data-ending-style:scale-95",
						// Degrade reduced-motion
						"motion-reduce:transition-none motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
						className,
					)}
				>
					{children}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	);
}
