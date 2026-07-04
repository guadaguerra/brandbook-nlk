"use client";
import { cn } from "@/helpers/cn";
import { Popover } from "@base-ui/react/popover";
import { PopoverVariant } from "./types";
import { popoverSurfaceVariants } from "./variants";

export function PopoverContent({
	className,
	children,
	variant = "solid",
	sideOffset = 6,
	...props
}: React.ComponentProps<typeof Popover.Positioner> & { variant?: PopoverVariant }) {
	return (
		<Popover.Portal>
			<Popover.Positioner className="z-50" sideOffset={sideOffset} {...props}>
				<Popover.Popup
					className={cn(
						// min-w piso (consistente con Menu) para evitar el shrink-to-fit del popup floating-ui
						"min-w-[12rem] rounded-md p-md shadow-lg",
						popoverSurfaceVariants({ variant }),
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
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	);
}
