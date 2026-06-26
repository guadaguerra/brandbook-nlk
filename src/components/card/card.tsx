import { cn } from "@/helpers/cn";
import { VariantUI } from "@/types/ui";
import { cardVariants } from "./card.variants";

// Card: superficie del compound flat (D-18, D-21). Un archivo por componente.
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// No "use client" — purely presentational.

export type CardVariant = VariantUI;

export type CardProps = React.ComponentProps<"div"> & { variant?: CardVariant };

export function Card({ className, variant, ref, ...props }: CardProps) {
	return <div ref={ref} className={cn(cardVariants({ variant }), className)} {...props} />;
}
