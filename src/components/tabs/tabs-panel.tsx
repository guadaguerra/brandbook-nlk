"use client";
import { cn } from "@/helpers/cn";
import { Tabs } from "@base-ui/react/tabs";

export type TabsPanelProps = React.ComponentProps<typeof Tabs.Panel> & {
	/** Base UI: mantiene el panel en el DOM (oculto) cuando su tab no está activo. Default `false`. */
	keepMounted?: boolean;
};

export function TabsPanel({ className, ...props }: TabsPanelProps) {
	return <Tabs.Panel className={cn("mt-md outline-none", "focus-visible:ring-2 focus-visible:ring-divider rounded-sm", className)} {...props} />;
}
