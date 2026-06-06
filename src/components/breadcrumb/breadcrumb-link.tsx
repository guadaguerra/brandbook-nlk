import { cn } from "@/helpers/cn";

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
