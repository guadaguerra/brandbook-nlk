import { getTranslations } from "next-intl/server";
import { cn } from "@/components/_lib/cn";

// Breadcrumb: flat compound Server Component (D-18, D-21, D-20).
// Async to resolve aria-label via getTranslations (ui.breadcrumb.label) server-side.
// No "use client" — purely presentational.
// T-06-10: children are React nodes (auto-escaped).
// T-06-12: aria-current on BreadcrumbPage for screen readers.

// nav wrapper — async to resolve the aria-label i18n key server-side
export async function Breadcrumb({ className, ref, ...props }: React.ComponentProps<"nav">) {
	const t = await getTranslations("ui.breadcrumb");
	return (
		<nav
			ref={ref}
			aria-label={t("label")}
			className={cn("flex", className)}
			{...props}
		/>
	);
}

export function BreadcrumbList({ className, ref, ...props }: React.ComponentProps<"ol">) {
	return (
		<ol
			ref={ref}
			className={cn("flex flex-wrap items-center gap-2xs text-label text-muted-foreground", className)}
			{...props}
		/>
	);
}

export function BreadcrumbItem({ className, ref, ...props }: React.ComponentProps<"li">) {
	return <li ref={ref} className={cn("inline-flex items-center gap-2xs", className)} {...props} />;
}

export function BreadcrumbLink({ className, ref, ...props }: React.ComponentProps<"a">) {
	return (
		<a
			ref={ref}
			className={cn(
				"transition-colors duration-(--duration-fast) hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm motion-reduce:transition-none",
				className,
			)}
			{...props}
		/>
	);
}

export function BreadcrumbSeparator({ className, ref, children, ...props }: React.ComponentProps<"span">) {
	return (
		<span ref={ref} role="presentation" aria-hidden="true" className={cn("text-muted-foreground", className)} {...props}>
			{children ?? "/"}
		</span>
	);
}

// BreadcrumbPage: represents the current page — --color-foreground, aria-current="page"
export function BreadcrumbPage({ className, ref, ...props }: React.ComponentProps<"span">) {
	return (
		<span
			ref={ref}
			aria-current="page"
			className={cn("font-medium text-foreground", className)}
			{...props}
		/>
	);
}
