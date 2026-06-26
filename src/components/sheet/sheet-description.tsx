"use client";
import { cn } from "@/helpers/cn";
import { Drawer } from "@base-ui/react/drawer";

export function SheetDescription({ className, ...props }: React.ComponentProps<typeof Drawer.Description>) {
	return <Drawer.Description className={cn("text-label text-muted-foreground leading-relaxed", className)} {...props} />;
}
