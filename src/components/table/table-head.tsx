"use client";
import { cn } from "@/helpers/cn";
import * as React from "react";
import { TableSectionContext } from "./store";

export function TableHead({ className, ref, children, ...props }: React.ComponentProps<"thead">) {
	return (
		<thead ref={ref} className={cn(className)} {...props} suppressHydrationWarning>
			<TableSectionContext.Provider value="head">{children}</TableSectionContext.Provider>
		</thead>
	);
}
