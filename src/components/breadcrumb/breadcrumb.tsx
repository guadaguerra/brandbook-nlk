import { cn } from "@/helpers/cn";
import { getTranslations } from "next-intl/server";

export async function Breadcrumb({ className, ref, ...props }: React.ComponentProps<"nav">) {
	const t = await getTranslations("ui.breadcrumb");
	return <nav ref={ref} aria-label={t("label")} className={cn("flex", className)} {...props} />;
}
