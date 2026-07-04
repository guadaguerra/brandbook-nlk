"use client";
import { cn } from "@/helpers/cn";
import * as React from "react";

export type TableProps = React.ComponentProps<"table"> & {};

export function Table({ className, ref, ...props }: TableProps) {
	return (
		<div className="w-full overflow-x-auto">
			<table ref={ref} className={cn("w-full bg-base", className)} {...props} />
		</div>
	);
}
