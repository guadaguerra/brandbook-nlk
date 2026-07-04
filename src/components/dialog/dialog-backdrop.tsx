"use client";
import { cn } from "@/helpers/cn";
import { Dialog } from "@base-ui/react/dialog";
import * as React from "react";

export function DialogBackdrop({ className, ...props }: React.ComponentProps<typeof Dialog.Backdrop>) {
	return (
		<Dialog.Backdrop
			className={cn(
				"fixed inset-0 bg-(--color-dark)/40",
				"transition-opacity duration-(--duration-base) ease-standard",
				"data-starting-style:opacity-0 data-ending-style:opacity-0",
				"motion-reduce:transition-none",
				className,
			)}
			{...props}
		/>
	);
}
