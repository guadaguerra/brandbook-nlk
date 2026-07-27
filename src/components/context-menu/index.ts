import { ContextMenu as BaseContextMenu } from "@base-ui/react/context-menu";
import * as React from "react";

export { ContextMenu, type ContextMenuProps } from "./context-menu";
export { ContextMenuContent } from "./context-menu-content";
export { ContextMenuItem, type ContextMenuItemProps } from "./context-menu-item";

// Trigger es simplemente un área <div> que dispara con right-click/long-press -- a diferencia de
// DropdownTrigger (que targetea mergear su render sobre un <button>), no hace falta wrapper propio:
// se re-exporta el part de Base UI directo.
export const ContextMenuTrigger = BaseContextMenu.Trigger;
export type ContextMenuTriggerProps = React.ComponentProps<typeof BaseContextMenu.Trigger>;

// Separator/CheckboxItem/RadioGroup/RadioItem/Submenu/Group/LinkItem: ContextMenu.* re-exporta
// LITERALMENTE los mismos componentes de @base-ui/react/menu que Dropdown ya envuelve (verificado
// en node_modules/@base-ui/react/context-menu/index.parts.d.ts -- ej. `MenuItem as Item`,
// `MenuCheckboxItem as CheckboxItem`, `MenuSubmenuRoot as SubmenuRoot`, `Separator` del propio
// @base-ui/react/separator). ContextMenuRoot renderiza un Menu.Root interno, así que estos
// wrappers de Dropdown (que sólo dependen de Menu.* y no de nada específico de <Dropdown> root)
// funcionan sin cambios bajo un árbol ContextMenu -- se re-exportan 1:1 en vez de duplicar
// CSS/lógica (D-14 explícito: "reutiliza variants de Dropdown").
export {
	DropdownCheckboxItem as ContextMenuCheckboxItem,
	DropdownGroup as ContextMenuGroup,
	DropdownLinkItem as ContextMenuLinkItem,
	DropdownRadioGroup as ContextMenuRadioGroup,
	DropdownRadioItem as ContextMenuRadioItem,
	DropdownSeparator as ContextMenuSeparator,
	DropdownSubmenu as ContextMenuSubmenu,
	DropdownSubmenuTrigger as ContextMenuSubmenuTrigger,
} from "@/components/dropdown";
export type {
	DropdownCheckboxItemProps as ContextMenuCheckboxItemProps,
	DropdownLinkItemProps as ContextMenuLinkItemProps,
	DropdownRadioGroupProps as ContextMenuRadioGroupProps,
	DropdownRadioItemProps as ContextMenuRadioItemProps,
	DropdownSubmenuProps as ContextMenuSubmenuProps,
	DropdownSubmenuTriggerProps as ContextMenuSubmenuTriggerProps,
} from "@/components/dropdown";
