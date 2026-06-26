import { cn } from "@/helpers/cn";

// CardContent: cuerpo del Card (D-18 flat export, D-21 Server Component).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.

export function CardContent({ className, ref, ...props }: React.ComponentProps<"div">) {
	return <div ref={ref} className={cn("px-lg pb-lg", className)} {...props} />;
}
