"use client";
import { cn } from "@/helpers/cn";
import { Menu } from "@base-ui/react/menu";
import { DropdownVariant } from "./types";
import { dropdownSurfaceVariants } from "./variants";

type DropdownContentProps = React.ComponentProps<typeof Menu.Positioner> & { variant?: DropdownVariant };

export function DropdownContent({ className, children, variant = "solid", sideOffset = 6, ...props }: DropdownContentProps) {
	return (
		<Menu.Portal>
			<Menu.Positioner className="z-50" sideOffset={sideOffset} {...props}>
				<Menu.Popup
					className={cn(
						"min-w-32 overflow-hidden rounded-md shadow-lg",
						dropdownSurfaceVariants({ variant }),
						"py-xs px-2",
						// Animación enter/exit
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
