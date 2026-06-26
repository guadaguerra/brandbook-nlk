"use client";
import { cn } from "@/helpers/cn";
import { Tabs } from "@base-ui/react/tabs";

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
