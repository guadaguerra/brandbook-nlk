import { cn } from "@/helpers/cn";
import { CardVariant } from "./types";
import { cardVariants } from "./variants";

export type CardProps = React.ComponentProps<"div"> & { variant?: CardVariant };

export function Card({ className, variant, ref, ...props }: CardProps) {
	return <div ref={ref} className={cn(cardVariants({ variant }), className)} {...props} />;
}
