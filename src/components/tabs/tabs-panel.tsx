"use client";
import { cn } from "@/helpers/cn";
import { Tabs } from "@base-ui/react/tabs";

export function TabsPanel({ className, ...props }: React.ComponentProps<typeof Tabs.Panel>) {
	return <Tabs.Panel className={cn("mt-md outline-none", "focus-visible:ring-2 focus-visible:ring-ring rounded-sm", className)} {...props} />;
}
