import { cn } from "@/helpers/cn";
import * as React from "react";
import { TableSectionProvider } from "./store";

export function TableBody({ className, ref, children, ...props }: React.ComponentProps<"tbody">) {
	return (
		<tbody ref={ref} className={cn("whitespace-nowrap", className)} {...props}>
			<TableSectionProvider value="body">{children}</TableSectionProvider>
		</tbody>
	);
}
