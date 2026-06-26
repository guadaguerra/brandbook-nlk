"use client";
import { cn } from "@/helpers/cn";
import { Tabs } from "@base-ui/react/tabs";

export function TabsList({ className, ...props }: React.ComponentProps<typeof Tabs.List>) {
	return <Tabs.List className={cn("relative flex items-center gap-2xs", "border-b border-border", className)} {...props} />;
}
