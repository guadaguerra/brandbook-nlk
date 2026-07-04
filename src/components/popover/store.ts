"use client";
import { createContext, RefObject, use } from "react";

// Compartido entre PopoverTrigger (setea triggerRef) y PopoverContent (lee scopedTheme).
// El popup se portalea a <body>, escapando cualquier subtree [data-theme] del trigger; al abrir,
// el root espeja el data-theme más cercano del trigger sobre el positioner portaleado (patrón Tooltip).
export type PopoverState = {
	triggerRef: RefObject<HTMLButtonElement | null>;

	scopedTheme: string | null;
};

export const PopoverStore = createContext<PopoverState | null>(null);

export const usePopoverStore = () => {
	const ctx = use(PopoverStore);
	if (!ctx) throw new Error("usePopoverStore must be used within a Popover");

	return ctx;
};
