"use client";
import { cn } from "@/helpers/cn";
import { Dialog } from "@base-ui/react/dialog";
import * as React from "react";

export function DialogTrigger({ className, ...props }: React.ComponentProps<typeof Dialog.Trigger>) {
	return <Dialog.Trigger className={cn(className)} {...props} />;
}
