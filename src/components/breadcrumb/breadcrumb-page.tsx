import { cn } from "@/helpers/cn";

export function BreadcrumbPage({ className, ref, ...props }: React.ComponentProps<"span">) {
	return <span ref={ref} aria-current="page" className={cn("font-medium text-foreground", className)} {...props} />;
}
