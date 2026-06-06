import { cn } from "@/helpers/cn";

export function BreadcrumbItem({ className, ref, ...props }: React.ComponentProps<"li">) {
	return <li ref={ref} className={cn("inline-flex items-center gap-2xs", className)} {...props} />;
}
