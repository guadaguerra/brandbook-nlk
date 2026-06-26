"use client";
import { cn } from "@/helpers/cn";
import { Popover } from "@base-ui/react/popover";

export function PopoverDescription({ className, ...props }: React.ComponentProps<typeof Popover.Description>) {
	return <Popover.Description className={cn("text-label text-muted-foreground leading-relaxed", className)} {...props} />;
}
