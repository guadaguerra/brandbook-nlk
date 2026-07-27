"use client";
import { cn } from "@/helpers/cn";
import { Tabs } from "@base-ui/react/tabs";
import { useTabsStore } from "./store";
import { tabIndicatorVariants } from "./variants";

export function TabsIndicator({ className, ...props }: React.ComponentProps<typeof Tabs.Indicator>) {
	const { variant, color, orientation } = useTabsStore();

	return (
		<Tabs.Indicator
			className={cn(
				"absolute w-(--active-tab-width) h-(--active-tab-height)",
				orientation === "vertical" ? "left-0 top-(--active-tab-top)" : "left-(--active-tab-left) bottom-(--active-tab-bottom)",
				color && `color-${color}`,
				tabIndicatorVariants({ variant, orientation }),
				className,
			)}
			{...props}
		/>
	);
}
