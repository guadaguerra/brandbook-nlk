import { cn } from "@/helpers/cn";
import { CardPadding } from "./types";
import { cardSlotPaddingVariants } from "./variants";

export type CardFooterProps = React.ComponentProps<"div"> & { padding?: CardPadding };

export function CardFooter({ className, padding, ref, ...props }: CardFooterProps) {
	return <footer ref={ref} className={cn("flex items-center", cardSlotPaddingVariants({ padding }), className)} {...props} />;
}
