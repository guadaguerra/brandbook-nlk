import { cn } from "@/helpers/cn";
import * as React from "react";

export function TableBody({ className, ref, ...props }: React.ComponentProps<"tbody">) {
	return <tbody ref={ref} className={cn("[&_tr:last-child]:border-0", className)} {...props} />;
}
