"use client";
import { cn } from "@/helpers/cn";
import * as React from "react";

export function TableRow({ className, ref, ...props }: React.ComponentProps<"tr">) {
	return <tr ref={ref} className={cn("group/row", className)} {...props} />;
}
