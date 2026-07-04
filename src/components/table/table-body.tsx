"use client";
import { cn } from "@/helpers/cn";
import * as React from "react";
import { TableSectionContext } from "./store";

export function TableBody({ className, ref, children, ...props }: React.ComponentProps<"tbody">) {
	return (
		<tbody ref={ref} className={cn("whitespace-nowrap", className)} {...props} suppressHydrationWarning>
			<TableSectionContext.Provider value="body">{children}</TableSectionContext.Provider>
		</tbody>
	);
}
