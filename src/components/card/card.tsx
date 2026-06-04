import { cn } from "@/components/_lib/cn";

// Card: flat compound Server Component (D-18, D-21).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// No "use client" — purely presentational.

export function Card({ className, ref, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			ref={ref}
			className={cn("rounded-[--radius-lg] border border-[--color-border] bg-[--color-card] text-[--color-card-foreground] shadow-[--shadow-sm]", className)}
			{...props}
		/>
	);
}

export function CardHeader({ className, ref, ...props }: React.ComponentProps<"div">) {
	return <div ref={ref} className={cn("flex flex-col gap-[--spacing-xs] p-[--spacing-lg]", className)} {...props} />;
}

export function CardContent({ className, ref, ...props }: React.ComponentProps<"div">) {
	return <div ref={ref} className={cn("px-[--spacing-lg] pb-[--spacing-lg]", className)} {...props} />;
}

export function CardFooter({ className, ref, ...props }: React.ComponentProps<"div">) {
	return <div ref={ref} className={cn("flex items-center px-[--spacing-lg] pb-[--spacing-lg]", className)} {...props} />;
}
