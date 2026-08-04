"use client";
import { cn } from "@/helpers/cn";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { TabsStore } from "./store";
import { TabsColor, TabsOrientation, TabsSize, TabsVariant } from "./types";

export type TabsProps = React.ComponentProps<typeof BaseTabs.Root> & {
	variant?: TabsVariant;

	color?: TabsColor;

	size?: TabsSize;

	/** Layout flow (Base UI, default `horizontal`): `vertical` apila la lista en columna con el indicador lateral. */
	orientation?: TabsOrientation;

	children?: React.ReactNode;
};

export function Tabs({ className, variant, color, size, orientation, ...props }: TabsProps) {
	return (
		<TabsStore.Provider value={{ variant, color, size, orientation }}>
			<BaseTabs.Root className={cn(className)} orientation={orientation} {...props} />
		</TabsStore.Provider>
	);
}
