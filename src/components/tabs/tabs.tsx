"use client";
import { cn } from "@/helpers/cn";
import { Tabs } from "@base-ui/react/tabs";

// Tabs con roving focus + panel association via Base UI (D-01).
// Active indicator underline usa --color-primary (accent del sistema).
// Base UI importado SOLO acá — consumidores importan @/components/tabs.

export function TabsRoot({ className, ...props }: React.ComponentProps<typeof Tabs.Root>) {
	return <Tabs.Root className={cn("flex flex-col", className)} {...props} />;
}
