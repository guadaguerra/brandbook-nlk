"use client";
import { cn } from "@/helpers/cn";

export function DropdownSeparator({ className, ...props }: React.ComponentProps<"div">) {
	return <div role="separator" aria-orientation="horizontal" className={cn("-mx-xs my-xs h-px bg-divider", className)} {...props} />;
}
