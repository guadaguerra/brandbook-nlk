import { cn } from "@/helpers/cn";

export function BreadcrumbList({ className, ref, ...props }: React.ComponentProps<"ol">) {
	return <ol ref={ref} className={cn("flex flex-wrap items-center gap-2xs text-label text-muted-foreground", className)} {...props} />;
}
