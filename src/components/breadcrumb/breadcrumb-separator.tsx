import { cn } from "@/helpers/cn";

export function BreadcrumbSeparator({ className, ref, children, ...props }: React.ComponentProps<"span">) {
	return (
		<span ref={ref} role="presentation" aria-hidden="true" className={cn("text-muted-foreground", className)} {...props}>
			{children ?? "/"}
		</span>
	);
}
