import { cn } from "@/components/_lib/cn";

// Kbd: keyboard key label (D-21: Server Component).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// No "use client" — purely presentational.

export function Kbd({ className, ref, ...props }: React.ComponentProps<"kbd">) {
	return (
		<kbd
			ref={ref}
			className={cn(
				"inline-flex items-center justify-center rounded-[--radius-sm] border border-[--color-border] bg-[--color-muted] px-[--spacing-xs] py-0.5 font-mono text-[--text-label] font-[--font-weight-medium] text-[--color-muted-foreground]",
				className,
			)}
			{...props}
		/>
	);
}
