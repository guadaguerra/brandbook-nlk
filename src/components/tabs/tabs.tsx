"use client";
import { cn } from "@/helpers/cn";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { TabsStore } from "./store";
import { TabsColor, TabsSize, TabsVariants } from "./types";

export type TabsProps = React.ComponentProps<typeof BaseTabs.Root> & {
	variant?: TabsVariants;

	color?: TabsColor;

	size?: TabsSize;

	children?: React.ReactNode;
};

export function Tabs({ className, variant, color, size, ...props }: TabsProps) {
	return (
		<TabsStore.Provider value={{ variant, color, size }}>
			<BaseTabs.Root className={cn(className)} {...props} />
		</TabsStore.Provider>
	);
}
