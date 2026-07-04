"use client";
import { cn } from "@/helpers/cn";
import { Dialog } from "@base-ui/react/dialog";
import { useTranslations } from "next-intl";
import * as React from "react";

export function DialogClose({ className, ...props }: React.ComponentProps<typeof Dialog.Close>) {
	const t = useTranslations("ui");
	return (
		<Dialog.Close
			aria-label={props["aria-label"] ?? t("close")}
			className={cn(
				"inline-flex items-center justify-center rounded-sm p-xs",
				"transition-opacity duration-(--duration-fast) opacity-70 hover:opacity-100",
				"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider)",
				"motion-reduce:transition-none",
				className,
			)}
			{...props}
		/>
	);
}
