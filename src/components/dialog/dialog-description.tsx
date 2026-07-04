"use client";
import { cn } from "@/helpers/cn";
import { Dialog } from "@base-ui/react/dialog";
import * as React from "react";

export function DialogDescription({ className, ...props }: React.ComponentProps<typeof Dialog.Description>) {
	return <Dialog.Description className={cn("text-label text-foreground/70 leading-relaxed", className)} {...props} />;
}
