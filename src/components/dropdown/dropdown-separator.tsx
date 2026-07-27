"use client";
import { cn } from "@/helpers/cn";
import { Separator } from "@base-ui/react/separator";

export function DropdownSeparator({ className, ...props }: React.ComponentProps<typeof Separator>) {
	return <Separator orientation="horizontal" className={cn("-mx-xs my-xs h-px bg-divider", className)} {...props} />;
}
