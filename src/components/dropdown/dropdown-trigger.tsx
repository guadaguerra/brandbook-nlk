"use client";
import { cn } from "@/helpers/cn";
import { Menu } from "@base-ui/react/menu";

export function DropdownTrigger({ className, ...props }: React.ComponentProps<typeof Menu.Trigger>) {
	return <Menu.Trigger className={cn(className)} {...props} />;
}
