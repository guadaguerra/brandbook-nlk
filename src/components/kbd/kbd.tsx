import { cn } from "@/components/_lib/cn";

// Kbd: keyboard key label (D-21: Server Component).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// No "use client" — purely presentational.

export function Kbd({ className, ref, ...props }: React.ComponentProps<"kbd">) {
	return (
		<kbd
			ref={ref}
			className={cn(
				"inline-flex items-center justify-center rounded-sm border border-border bg-muted px-xs py-0.5 font-mono text-label font-medium text-muted-foreground",
				className,
			)}
			{...props}
		/>
	);
}
