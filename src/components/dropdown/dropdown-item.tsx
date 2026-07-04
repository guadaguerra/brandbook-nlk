"use client";
import { cn } from "@/helpers/cn";
import { Menu } from "@base-ui/react/menu";
import * as React from "react";
import { DropdownColor } from "./types";
import { dropdownItemVariants } from "./variants";

export interface DropdownItemProps extends React.ComponentProps<typeof Menu.Item> {
	// Re-apunta --ui-bg/fg/divider vía color-{name}; el item deriva texto y highlight de ahí. Default neutral.
	color?: DropdownColor;
}

export function DropdownItem({ className, color = "neutral", ...props }: DropdownItemProps) {
	return <Menu.Item className={cn(dropdownItemVariants(), `color-${color}`, className)} {...props} />;
}
