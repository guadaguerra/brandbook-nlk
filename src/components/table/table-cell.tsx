import { cn } from "@/helpers/cn";
import * as React from "react";

export function TableCell({ className, ref, ...props }: React.ComponentProps<"td">) {
	return <td ref={ref} className={cn("px-md py-sm align-middle font-regular [&:has([role=checkbox])]:pr-0", className)} {...props} />;
}
