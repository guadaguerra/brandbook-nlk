"use client";
import { cn } from "@/helpers/cn";
import { Tabs } from "@base-ui/react/tabs";
import { useTabsStore } from "./store";
import { TabsAlign } from "./types";
import { tabListVariants } from "./variants";

export type TabsListProps = React.ComponentProps<typeof Tabs.List> & {
	className?: string;

	align?: TabsAlign;

	/** Base UI: activa el tab al enfocarlo con flechas (sin Enter/Space). Default `false`. */
	activateOnFocus?: boolean;

	children?: React.ReactNode;
};

export function TabsList({ className, align, ...props }: TabsListProps) {
	const { variant, color, size, orientation } = useTabsStore();

	return <Tabs.List className={cn(tabListVariants({ variant, size, align, orientation }), color && `color-${color}`, className)} {...props} />;
}
