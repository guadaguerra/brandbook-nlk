import { cn } from "@/components/_lib/cn";
import { cardVariants, type CardVariants } from "./card.variants";

// Card: flat compound Server Component (D-18, D-21).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// No "use client" — purely presentational.

export type CardProps = React.ComponentProps<"div"> & CardVariants;

export function Card({ className, variant, ref, ...props }: CardProps) {
	return (
		<div
			ref={ref}
			className={cn(cardVariants({ variant }), className)}
			{...props}
		/>
	);
}

export function CardHeader({ className, ref, ...props }: React.ComponentProps<"div">) {
	return <div ref={ref} className={cn("flex flex-col gap-xs p-lg", className)} {...props} />;
}

export function CardContent({ className, ref, ...props }: React.ComponentProps<"div">) {
	return <div ref={ref} className={cn("px-lg pb-lg", className)} {...props} />;
}

export function CardFooter({ className, ref, ...props }: React.ComponentProps<"div">) {
	return <div ref={ref} className={cn("flex items-center px-lg pb-lg", className)} {...props} />;
}
