import { cn } from "@/components/_lib/cn";

// ButtonGroup: agrupa botones contiguos con bordes compartidos (D-18 flat export, D-21 Server Component).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// No "use client" — presentacional; los hijos Button traen su propio "use client".

export function ButtonGroup({ className, ref, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			ref={ref}
			className={cn(
				"inline-flex items-center",
				"[&>*]:rounded-none [&>*:first-child]:rounded-l-md [&>*:last-child]:rounded-r-md [&>*:not(:first-child)]:-ml-px",
				className,
			)}
			{...props}
		/>
	);
}
