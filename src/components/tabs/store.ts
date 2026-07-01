"use client";
import { createContext, use } from "react";
import { TabsColor, TabsSize, TabsVariants } from "./types";

export type TabsState = {
	variant?: TabsVariants;

	color?: TabsColor;

	size?: TabsSize;
};

export const TabsStore = createContext<TabsState | null>(null);

export const useTabsStore = () => {
	const ctx = use(TabsStore);
	if (!ctx) throw new Error("useTabsStore must be used within a TabsProvider");

	return ctx;
};
