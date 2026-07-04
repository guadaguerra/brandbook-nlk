import { cn } from "@/helpers/cn";

// Skeleton: shimmer loading placeholder (D-21: Server Component, D-05: reduced-motion).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// No "use client" — purely presentational.

export function Skeleton({ className, ref, ...props }: React.ComponentProps<"div">) {
	return <div ref={ref} className={cn("bg-surface rounded-md animate-pulse motion-reduce:animate-none", className)} {...props} />;
}
