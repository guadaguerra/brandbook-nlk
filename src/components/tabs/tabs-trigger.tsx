"use client";
import { cn } from "@/helpers/cn";
import { Tabs } from "@base-ui/react/tabs";
import { useTabsStore } from "./store";
import { tabTriggerVariants } from "./variants";

export function TabsTrigger({ className, ...props }: React.ComponentProps<typeof Tabs.Tab>) {
	const { variant, color, size } = useTabsStore();

	return <Tabs.Tab className={cn(tabTriggerVariants({ variant, size }), color && `color-${color}`, className)} {...props} />;
}
