import { cn } from "@/helpers/cn";

export function CardContent({ className, ref, ...props }: React.ComponentProps<"div">) {
	return <div ref={ref} className={cn("px-lg pb-lg text-foreground", className)} {...props} />;
}
