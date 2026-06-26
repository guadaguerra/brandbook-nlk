"use client";
import { cn } from "@/helpers/cn";
import { Tabs } from "@base-ui/react/tabs";

export function TabsIndicator({ className, ...props }: React.ComponentProps<typeof Tabs.Indicator>) {
	return (
		<Tabs.Indicator
			className={cn(
				"absolute bottom-0 left-0 h-0.5 bg-primary",
				// Transición suave en el indicador activo
				"transition-[left,width] duration-(--duration-base) ease-(--ease-emphasized)",
				"motion-reduce:transition-none",
				className,
			)}
			{...props}
		/>
	);
}
