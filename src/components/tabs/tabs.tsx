"use client";
import * as React from "react";
import { Tabs } from "@base-ui/react/tabs";
import { cn } from "@/components/_lib/cn";

// Tabs con roving focus + panel association via Base UI (D-01).
// Active indicator underline usa --color-primary (accent del sistema).
// Base UI importado SOLO acá — consumidores importan @/components/tabs.

export function TabsRoot({ className, ...props }: React.ComponentProps<typeof Tabs.Root>) {
	return <Tabs.Root className={cn("flex flex-col", className)} {...props} />;
}

export function TabsList({ className, ...props }: React.ComponentProps<typeof Tabs.List>) {
	return (
		<Tabs.List
			className={cn(
				"relative flex items-center gap-2xs",
				"border-b border-border",
				className,
			)}
			{...props}
		/>
	);
}

export function TabsTrigger({ className, ...props }: React.ComponentProps<typeof Tabs.Tab>) {
	return (
		<Tabs.Tab
			className={cn(
				"relative px-md py-sm -mb-px",
				"text-label font-medium text-muted-foreground",
				"cursor-pointer select-none outline-none whitespace-nowrap",
				"transition-colors duration-(--duration-fast) ease-(--ease-standard)",
				// Estado activo: color primario (active indicator se coloca debajo via TabsIndicator)
				"data-[selected]:text-primary",
				// Hover: aclarar el texto
				"hover:text-foreground",
				// Focus visible ring
				"focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 rounded-sm",
				"data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
				"motion-reduce:transition-none",
				className,
			)}
			{...props}
		/>
	);
}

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

export function TabsPanel({ className, ...props }: React.ComponentProps<typeof Tabs.Panel>) {
	return (
		<Tabs.Panel
			className={cn(
				"mt-md outline-none",
				"focus-visible:ring-2 focus-visible:ring-ring rounded-sm",
				className,
			)}
			{...props}
		/>
	);
}
