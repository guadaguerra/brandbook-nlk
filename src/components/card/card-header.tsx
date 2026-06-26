import { cn } from "@/helpers/cn";

// CardHeader: encabezado del Card (D-18 flat export, D-21 Server Component).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.

export function CardHeader({ className, ref, ...props }: React.ComponentProps<"div">) {
	return <header ref={ref} className={cn("flex flex-col gap-xs p-lg", className)} {...props} />;
}
