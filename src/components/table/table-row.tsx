import { cn } from "@/helpers/cn";
import * as React from "react";

export function TableRow({ className, ref, ...props }: React.ComponentProps<"tr">) {
	return <tr ref={ref} className={cn("border-b border-border transition-colors even:bg-muted/50 hover:bg-muted", className)} {...props} />;
}
