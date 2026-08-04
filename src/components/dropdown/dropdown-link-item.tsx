"use client";
import { cn } from "@/helpers/cn";
import { Menu } from "@base-ui/react/menu";
import * as React from "react";
import { DropdownColor } from "./types";
import { dropdownItemVariants } from "./variants";

export interface DropdownLinkItemProps extends React.ComponentProps<typeof Menu.LinkItem> {
	// Mismo eje que DropdownItem -- re-apunta --ui-bg/fg/divider vía color-{name}. Default default.
	color?: DropdownColor;
}

// Wrapper de Menu.LinkItem -- renderiza <a> (navegación real), a diferencia de DropdownItem (acción).
// closeOnClick default false en Base UI (RESEARCH); consumidor lo overridea si quiere cerrar el menú al navegar.
export function DropdownLinkItem({ className, color = "default", ...props }: DropdownLinkItemProps) {
	return <Menu.LinkItem className={cn(dropdownItemVariants(), `color-${color}`, className)} {...props} />;
}
