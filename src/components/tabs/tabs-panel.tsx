"use client";
import { cn } from "@/helpers/cn";
import { Tabs } from "@base-ui/react/tabs";
import { useTabsStore } from "./store";

export function TabsPanel({ className, ...props }: React.ComponentProps<typeof Tabs.Panel>) {
	const { variant } = useTabsStore();

	return <Tabs.Panel className={cn("mt-md outline-none", "focus-visible:ring-2 focus-visible:ring-divider rounded-sm", className)} {...props} />;
}
