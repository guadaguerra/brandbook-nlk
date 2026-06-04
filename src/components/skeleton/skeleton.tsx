import { cn } from "@/components/_lib/cn";

// Skeleton: shimmer loading placeholder (D-21: Server Component, D-05: reduced-motion).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// No "use client" — purely presentational.

export function Skeleton({ className, ref, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			ref={ref}
			className={cn(
				"animate-pulse rounded-[--radius-md] bg-[--color-muted] motion-reduce:animate-none",
				className,
			)}
			{...props}
		/>
	);
}
