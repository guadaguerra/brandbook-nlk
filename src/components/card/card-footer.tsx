import { cn } from "@/helpers/cn";

export function CardFooter({ className, ref, ...props }: React.ComponentProps<"div">) {
	return <footer ref={ref} className={cn("flex items-center px-lg pb-lg text-foreground", className)} {...props} />;
}
