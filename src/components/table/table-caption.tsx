"use client";
import { cn } from "@/helpers/cn";
import * as React from "react";

export function TableCaption({ className, ref, ...props }: React.ComponentProps<"caption">) {
	return <caption ref={ref} className={cn("mt-sm text-label text-muted-foreground", className)} {...props} />;
}
