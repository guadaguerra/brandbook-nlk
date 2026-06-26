import { cn } from "@/helpers/cn";
import * as React from "react";

export function TableHeaderCell({ className, ref, ...props }: React.ComponentProps<"th">) {
	return <th ref={ref} className={cn("h-11 px-md text-left align-middle text-label font-semibold text-muted-foreground [&:has([role=checkbox])]:pr-0", className)} {...props} />;
}
