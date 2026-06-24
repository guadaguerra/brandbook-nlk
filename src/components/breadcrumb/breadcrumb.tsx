import { cn } from "@/helpers/cn";
import { getTranslations } from "next-intl/server";

export type BreadcrumbProps = React.ComponentProps<"nav">;

export async function Breadcrumb({ className, ref, ...props }: BreadcrumbProps) {
	const t = await getTranslations("ui.breadcrumb");

	return <nav ref={ref} aria-label={t("label")} className={cn("flex", className)} {...props} />;
}
