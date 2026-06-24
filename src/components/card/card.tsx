import { cn } from "@/helpers/cn";
import { VariantUI } from "@/types/ui";
import { cardVariants } from "./card.variants";

// Card: flat compound Server Component (D-18, D-21).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// No "use client" — purely presentational.

export type CardVariant = VariantUI;

export type CardProps = React.ComponentProps<"div"> & { variant?: CardVariant };

export function Card({ className, variant, ref, ...props }: CardProps) {
	return <div ref={ref} className={cn(cardVariants({ variant }), className)} {...props} />;
}

export function CardHeader({ className, ref, ...props }: React.ComponentProps<"div">) {
	return <header ref={ref} className={cn("flex flex-col gap-xs p-lg", className)} {...props} />;
}

export function CardContent({ className, ref, ...props }: React.ComponentProps<"div">) {
	return <div ref={ref} className={cn("px-lg pb-lg", className)} {...props} />;
}

export function CardFooter({ className, ref, ...props }: React.ComponentProps<"div">) {
	return <footer ref={ref} className={cn("flex items-center px-lg pb-lg", className)} {...props} />;
}
