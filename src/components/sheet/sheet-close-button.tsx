"use client";
import { cn } from "@/helpers/cn";
import { Drawer } from "@base-ui/react/drawer";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";

export function SheetCloseButton({ className, ...props }: Omit<React.ComponentProps<typeof Drawer.Close>, "children">) {
	const t = useTranslations("ui");
	return (
		<Drawer.Close
			aria-label={t("close")}
			className={cn(
				"absolute top-md right-md",
				"inline-flex items-center justify-center rounded-sm p-xs",
				"transition-opacity duration-(--duration-fast) opacity-70 hover:opacity-100",
				"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider)",
				"motion-reduce:transition-none",
				className,
			)}
			{...props}
		>
			<X className="size-4" aria-hidden />
		</Drawer.Close>
	);
}
