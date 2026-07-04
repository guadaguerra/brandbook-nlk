import { cn } from "@/helpers/cn";

export function CardHeader({ className, ref, ...props }: React.ComponentProps<"div">) {
	return <header ref={ref} className={cn("flex flex-col gap-xs p-lg text-foreground", className)} {...props} />;
}
