"use client";
import { cn } from "@/helpers/cn";
import { Drawer } from "@base-ui/react/drawer";

export function SheetTrigger({ className, ...props }: React.ComponentProps<typeof Drawer.Trigger>) {
	return <Drawer.Trigger className={cn(className)} {...props} />;
}
