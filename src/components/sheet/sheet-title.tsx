"use client";
import { cn } from "@/helpers/cn";
import { Drawer } from "@base-ui/react/drawer";

export function SheetTitle({ className, ...props }: React.ComponentProps<typeof Drawer.Title>) {
	return <Drawer.Title className={cn("text-heading font-semibold leading-tight mb-sm", className)} {...props} />;
}
