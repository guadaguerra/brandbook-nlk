"use client";
import { cn } from "@/helpers/cn";
import { Menu } from "@base-ui/react/menu";
import * as React from "react";
import { DropdownColor } from "./types";
import { dropdownItemVariants } from "./variants";

export interface DropdownRadioItemProps extends React.ComponentProps<typeof Menu.RadioItem> {
	// Mismo eje que DropdownItem -- re-apunta --ui-bg/fg/divider vía color-{name}. Default default.
	color?: DropdownColor;
}

// Dot relleno (mismo criterio visual que radio/radio.tsx), no un ícono lucide -- el slot queda
// siempre montado (size fijo) para que el label no salte al seleccionar.
export function DropdownRadioItem({ className, color = "default", children, ...props }: DropdownRadioItemProps) {
	return (
		<Menu.RadioItem className={cn(dropdownItemVariants(), `color-${color}`, className)} {...props}>
			<span className="flex size-3.5 shrink-0 items-center justify-center">
				<Menu.RadioItemIndicator className="flex items-center justify-center">
					<span className="size-1.5 rounded-full bg-(--ui-bg)" aria-hidden />
				</Menu.RadioItemIndicator>
			</span>
			{children}
		</Menu.RadioItem>
	);
}
