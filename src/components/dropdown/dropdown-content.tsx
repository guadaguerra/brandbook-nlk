"use client";
import { OVERLAY_SURFACE, type OverlayVariant } from "@/components/_lib/overlay";
import { cn } from "@/helpers/cn";
import { Menu } from "@base-ui/react/menu";

type DropdownContentProps = React.ComponentProps<typeof Menu.Positioner> & { variant?: OverlayVariant };

export function DropdownContent({ className, children, variant = "solid", sideOffset = 6, ...props }: DropdownContentProps) {
	return (
		<Menu.Portal>
			<Menu.Positioner className="z-50" sideOffset={sideOffset} {...props}>
				<Menu.Popup
					className={cn(
						"min-w-[8rem] overflow-hidden rounded-md shadow-lg",
						OVERLAY_SURFACE[variant],
						"py-xs px-2",
						// Animación enter/exit
						"transition-[opacity,transform] duration-(--duration-base) ease-(--ease-emphasized)",
						"data-[starting-style]:opacity-0 data-[starting-style]:scale-95",
						"data-[ending-style]:opacity-0 data-[ending-style]:scale-95",
						// Degrade reduced-motion
						"motion-reduce:transition-none motion-reduce:data-[starting-style]:scale-100 motion-reduce:data-[ending-style]:scale-100",
						className,
					)}
				>
					{children}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	);
}
