"use client";
import { createContext, use } from "react";
import { TabsColor, TabsOrientation, TabsSize, TabsVariant } from "./types";

export type TabsState = {
	variant?: TabsVariant;

	color?: TabsColor;

	size?: TabsSize;

	orientation?: TabsOrientation;
};

export const TabsStore = createContext<TabsState | null>(null);

export const useTabsStore = () => {
	const ctx = use(TabsStore);
	if (!ctx) throw new Error("useTabsStore must be used within a TabsProvider");

	return ctx;
};
