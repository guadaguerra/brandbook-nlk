"use client";
import { Menu } from "@base-ui/react/menu";
import * as React from "react";
import { DropdownVariantContext } from "./store";
import { DropdownVariant } from "./types";

export type DropdownProps = React.ComponentProps<typeof Menu.Root> & {
	// Surface del popup. Se puede fijar acá (baja a DropdownContent) o directo en DropdownContent.
	variant?: DropdownVariant;
};

export function Dropdown({ variant, ...props }: DropdownProps) {
	return (
		<DropdownVariantContext.Provider value={variant}>
			<Menu.Root {...props} />
		</DropdownVariantContext.Provider>
	);
}
