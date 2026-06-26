"use client";
import { cn } from "@/helpers/cn";
import { Dialog } from "@base-ui/react/dialog";
import * as React from "react";

export function DialogTitle({ className, ...props }: React.ComponentProps<typeof Dialog.Title>) {
	return <Dialog.Title className={cn("text-heading font-semibold leading-tight mb-sm", className)} {...props} />;
}
