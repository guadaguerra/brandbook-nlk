import { cn } from "@/helpers/cn";

// CardFooter: pie del Card (D-18 flat export, D-21 Server Component).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.

export function CardFooter({ className, ref, ...props }: React.ComponentProps<"div">) {
	return <footer ref={ref} className={cn("flex items-center px-lg pb-lg", className)} {...props} />;
}
