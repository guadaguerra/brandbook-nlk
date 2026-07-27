"use client";
import { cn } from "@/helpers/cn";
import { PolymorphicProps } from "@/types/global";
import { Menu } from "@base-ui/react/menu";
import * as React from "react";
import { DropdownColor } from "./types";
import { dropdownItemVariants } from "./variants";

export type DropdownItemProps<E extends React.ElementType = "div"> = PolymorphicProps<
	E,
	Pick<React.ComponentProps<typeof Menu.Item>, "disabled" | "closeOnClick" | "label" | "nativeButton"> & {
		// Re-apunta --ui-bg/fg/divider vía color-{name}; el item deriva texto y highlight de ahí. Default default.
		color?: DropdownColor;
	}
>;

// DropdownItem NUNCA expone el prop `render` de Base UI en su API pública -- solo `as`, traducido acá
// al `render` interno de Menu.Item (que ya soporta reemplazar el elemento renderizado). El resto de
// props (href, onClick, disabled, ...) viaja por Menu.Item y Base UI los reenvía al elemento final.
export function DropdownItem<E extends React.ElementType = "div">({ as, className, color = "default", ref, ...props }: DropdownItemProps<E>) {
	// El elemento se instancia sin props propias -- Menu.Item reenvía las suyas (href, onClick, ...)
	// al elemento final via su propio merge de `render` (ver useRenderElement de Base UI).
	const Element = as as React.ElementType | undefined;
	return (
		<Menu.Item
			ref={ref as React.ComponentProps<typeof Menu.Item>["ref"]}
			render={Element ? React.createElement(Element) : undefined}
			className={cn(dropdownItemVariants(), `color-${color}`, className)}
			{...props}
		/>
	);
}
