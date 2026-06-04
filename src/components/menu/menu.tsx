"use client";
import * as React from "react";
import { Menu } from "@base-ui/react/menu";
import { cn } from "@/components/_lib/cn";

// Menu/Dropdown con arrow-key nav, focus-trap, typeahead via Base UI (D-01).
// Selected/active item tintado con --ui-bg (primario por defecto, sobrerideable con .color-*).
// Base UI importado SOLO acá — consumidores importan @/components/menu.

export function MenuRoot(props: React.ComponentProps<typeof Menu.Root>) {
	return <Menu.Root {...props} />;
}

export function MenuTrigger({ className, ...props }: React.ComponentProps<typeof Menu.Trigger>) {
	return <Menu.Trigger className={cn(className)} {...props} />;
}

export function MenuContent({ className, ...props }: React.ComponentProps<typeof Menu.Positioner>) {
	return (
		<Menu.Portal>
			<Menu.Positioner className="z-50" {...props}>
				<Menu.Popup
					className={cn(
						"min-w-[8rem] overflow-hidden rounded-[--radius-md]",
						"bg-[--color-popover] text-[--color-popover-foreground]",
						"border border-[--color-border] shadow-[--shadow-md]",
						"py-[--spacing-xs]",
						// Animación enter/exit
						"transition-[opacity,transform] duration-[--duration-base] ease-[--ease-emphasized]",
						"data-[starting-style]:opacity-0 data-[starting-style]:scale-95",
						"data-[ending-style]:opacity-0 data-[ending-style]:scale-95",
						// Degrade reduced-motion
						"motion-reduce:transition-none motion-reduce:data-[starting-style]:scale-100 motion-reduce:data-[ending-style]:scale-100",
						className,
					)}
				/>
			</Menu.Positioner>
		</Menu.Portal>
	);
}

export function MenuItem({ className, ...props }: React.ComponentProps<typeof Menu.Item>) {
	return (
		<Menu.Item
			className={cn(
				"relative flex cursor-default select-none items-center",
				"px-[--spacing-md] py-[--spacing-xs] text-[--text-label]",
				"outline-none transition-colors duration-[--duration-fast]",
				// Estado highlight usa el color del --ui-bg axis (accent = primary por default)
				"data-[highlighted]:bg-[--ui-bg]/10 data-[highlighted]:text-[--ui-bg]",
				"data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
				"motion-reduce:transition-none",
				className,
			)}
			{...props}
		/>
	);
}

export function MenuSeparator({ className, ...props }: React.ComponentProps<"div">) {
	return <div role="separator" aria-orientation="horizontal" className={cn("-mx-[--spacing-xs] my-[--spacing-xs] h-px bg-[--color-border]", className)} {...props} />;
}

export function MenuGroup({ className, ...props }: React.ComponentProps<typeof Menu.Group>) {
	return <Menu.Group className={cn(className)} {...props} />;
}

export function MenuGroupLabel({ className, ...props }: React.ComponentProps<typeof Menu.GroupLabel>) {
	return (
		<Menu.GroupLabel
			className={cn("px-[--spacing-md] py-[--spacing-xs] text-[--text-label] font-[--font-weight-medium] text-[--color-muted-foreground]", className)}
			{...props}
		/>
	);
}
