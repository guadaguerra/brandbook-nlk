"use client";
import { cn } from "@/helpers/cn";
import { Menu } from "@base-ui/react/menu";
import { ChevronRight } from "lucide-react";
import * as React from "react";
import { DropdownColor } from "./types";
import { dropdownItemVariants } from "./variants";

// Agrupa un submenú (Root + su propio Positioner/Popup, montados por un DropdownContent anidado).
// Sin superficie propia -- doesn't render its own HTML element (mirror de Menu.SubmenuRoot).
export type DropdownSubmenuProps = React.ComponentProps<typeof Menu.SubmenuRoot>;

export function DropdownSubmenu(props: DropdownSubmenuProps) {
	return <Menu.SubmenuRoot {...props} />;
}

export interface DropdownSubmenuTriggerProps extends React.ComponentProps<typeof Menu.SubmenuTrigger> {
	// Mismo eje que DropdownItem -- re-apunta --ui-bg/fg/divider vía color-{name}. Default default.
	color?: DropdownColor;
}

// Mismo dropdownItemVariants que DropdownItem + un ChevronRight al final indicando submenú.
export function DropdownSubmenuTrigger({ className, color = "default", children, ...props }: DropdownSubmenuTriggerProps) {
	return (
		<Menu.SubmenuTrigger className={cn(dropdownItemVariants(), `color-${color}`, className)} {...props}>
			{children}
			<ChevronRight className="ml-auto size-3.5 shrink-0" aria-hidden />
		</Menu.SubmenuTrigger>
	);
}
