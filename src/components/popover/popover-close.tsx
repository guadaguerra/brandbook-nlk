"use client";
import { cn } from "@/helpers/cn";
import { Popover } from "@base-ui/react/popover";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";

export function PopoverClose({ className, ...props }: React.ComponentProps<typeof Popover.Close>) {
	const t = useTranslations("ui");
	return (
		<Popover.Close
			aria-label={props["aria-label"] ?? t("close")}
			className={cn(
				"inline-flex items-center justify-center rounded-sm p-xs",
				"transition-opacity duration-(--duration-fast) opacity-70 hover:opacity-100",
				"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider)",
				"motion-reduce:transition-none",
				className,
			)}
			{...props}
		>
			{props.children ?? <X className="size-4" aria-hidden />}
		</Popover.Close>
	);
}
