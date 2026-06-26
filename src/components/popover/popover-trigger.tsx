"use client";
import { cn } from "@/helpers/cn";
import { Popover } from "@base-ui/react/popover";

export function PopoverTrigger({ className, ...props }: React.ComponentProps<typeof Popover.Trigger>) {
	return <Popover.Trigger className={cn(className)} {...props} />;
}
