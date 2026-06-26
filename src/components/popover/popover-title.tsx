"use client";
import { cn } from "@/helpers/cn";
import { Popover } from "@base-ui/react/popover";

export function PopoverTitle({ className, ...props }: React.ComponentProps<typeof Popover.Title>) {
	return <Popover.Title className={cn("text-label font-semibold leading-snug mb-xs", className)} {...props} />;
}
