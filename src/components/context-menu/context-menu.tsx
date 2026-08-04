"use client";
import { ContextMenu as BaseContextMenu } from "@base-ui/react/context-menu";
import * as React from "react";

export type ContextMenuProps = React.ComponentProps<typeof BaseContextMenu.Root>;

// Passthrough puro sobre ContextMenu.Root -- a diferencia de Dropdown, un ContextMenu casi siempre
// monta un único ContextMenuContent por trigger, así que no hace falta un DropdownVariantContext
// propio acá: el variant se fija directo en ContextMenuContent (default "solid", D-14).
export function ContextMenu(props: ContextMenuProps) {
	return <BaseContextMenu.Root {...props} />;
}
