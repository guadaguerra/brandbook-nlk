import { cn } from "@/helpers/cn";
import * as React from "react";

export function TableHead({ className, ref, ...props }: React.ComponentProps<"thead">) {
	return <thead ref={ref} className={cn("border-b border-border bg-muted", className)} {...props} />;
}
