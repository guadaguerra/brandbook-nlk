"use client";
import { cn } from "@/helpers/cn";
import { Menu } from "@base-ui/react/menu";
import { useDropdownVariant } from "./store";
import { DropdownVariant } from "./types";
import { dropdownArrowVariants, dropdownSurfaceVariants } from "./variants";

type DropdownContentProps = React.ComponentProps<typeof Menu.Positioner> & {
	variant?: DropdownVariant;
	/** Flecha apuntando al ancla. Default false. */
	showArrow?: boolean;
};

export function DropdownContent({ className, children, variant, showArrow = false, sideOffset, arrowPadding = 12, ...props }: DropdownContentProps) {
	// La prop directa gana; si no, hereda el variant del <Dropdown>; default solid.
	const contextVariant = useDropdownVariant();
	const resolvedVariant = variant ?? contextVariant ?? "solid";
	const resolvedOffset = sideOffset ?? (showArrow ? 10 : 6);

	return (
		<Menu.Portal>
			<Menu.Positioner className="z-50" sideOffset={resolvedOffset} arrowPadding={arrowPadding} {...props}>
				{showArrow && <Menu.Arrow className={cn(dropdownArrowVariants({ variant: resolvedVariant }))} />}
				<Menu.Popup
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
