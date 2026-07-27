import { cn } from "@/helpers/cn";
import { CardPadding } from "./types";
import { cardSlotPaddingVariants } from "./variants";

export type CardContentProps = React.ComponentProps<"div"> & { padding?: CardPadding };

export function CardContent({ className, padding, ref, ...props }: CardContentProps) {
	return <div ref={ref} className={cn("text-foreground", cardSlotPaddingVariants({ padding }), className)} {...props} />;
}
