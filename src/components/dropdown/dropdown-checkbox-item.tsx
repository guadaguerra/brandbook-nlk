"use client";
import { cn } from "@/helpers/cn";
import { Menu } from "@base-ui/react/menu";
import { Check } from "lucide-react";
import * as React from "react";
import { DropdownColor } from "./types";
import { dropdownItemVariants } from "./variants";

export interface DropdownCheckboxItemProps extends React.ComponentProps<typeof Menu.CheckboxItem> {
	// Mismo eje que DropdownItem -- re-apunta --ui-bg/fg/divider vía color-{name}. Default default.
	color?: DropdownColor;
}

// El slot del indicator queda siempre montado (size fijo) para que el label no salte cuando el
// item pasa de unchecked a checked -- el Check solo aparece/desaparece adentro.
export function DropdownCheckboxItem({ className, color = "default", children, ...props }: DropdownCheckboxItemProps) {
	return (
		<Menu.CheckboxItem className={cn(dropdownItemVariants(), `color-${color}`, className)} {...props}>
			<span className="flex size-3.5 shrink-0 items-center justify-center">
				<Menu.CheckboxItemIndicator className="flex items-center justify-center">
					<Check className="size-3" aria-hidden />
				</Menu.CheckboxItemIndicator>
			</span>
			{children}
		</Menu.CheckboxItem>
	);
}
