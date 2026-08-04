"use client";
import { DropdownColor, dropdownItemVariants } from "@/components/dropdown";
import { cn } from "@/helpers/cn";
import { PolymorphicProps } from "@/types/global";
import { ContextMenu } from "@base-ui/react/context-menu";
import * as React from "react";

export type ContextMenuItemProps<E extends React.ElementType = "div"> = PolymorphicProps<
	E,
	Pick<React.ComponentProps<typeof ContextMenu.Item>, "disabled" | "closeOnClick" | "label" | "nativeButton"> & {
		// Re-apunta --ui-bg/fg/divider vía color-{name}; el item deriva texto y highlight de ahí. Default default.
		color?: DropdownColor;
	}
>;

// ContextMenuItem NUNCA expone el prop `render` de Base UI en su API pública -- solo `as`, traducido
// acá al `render` interno de ContextMenu.Item (mismo patrón que DropdownItem, D-14). Reusa
// dropdownItemVariants DIRECTO de @/components/dropdown: el item de ContextMenu es visualmente
// idéntico al de Dropdown, sólo cambia el trigger (right-click en vez de click).
export function ContextMenuItem<E extends React.ElementType = "div">({ as, className, color = "default", ref, ...props }: ContextMenuItemProps<E>) {
	const Element = as as React.ElementType | undefined;
	return (
		<ContextMenu.Item
			ref={ref as React.ComponentProps<typeof ContextMenu.Item>["ref"]}
			render={Element ? React.createElement(Element) : undefined}
			className={cn(dropdownItemVariants(), `color-${color}`, className)}
			{...props}
		/>
	);
}
