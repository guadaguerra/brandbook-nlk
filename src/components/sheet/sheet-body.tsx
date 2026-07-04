import { cn } from "@/helpers/cn";

// SheetBody: región scrolleable del popup (flex-1 + overflow-y-auto mantiene Header/Footer fijos).
// D-21 Server Component: no toca Base UI, solo layout.
export function SheetBody({ className, ref, ...props }: React.ComponentProps<"div">) {
	return <div ref={ref} className={cn("flex-1 overflow-y-auto px-lg py-xs", className)} {...props} />;
}
