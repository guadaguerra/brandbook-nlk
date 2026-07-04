"use client";
import { cn } from "@/helpers/cn";
import { Drawer } from "@base-ui/react/drawer";
import { useTranslations } from "next-intl";

export function SheetClose({ className, ...props }: React.ComponentProps<typeof Drawer.Close>) {
	const t = useTranslations("ui");
	return (
		<Drawer.Close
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
