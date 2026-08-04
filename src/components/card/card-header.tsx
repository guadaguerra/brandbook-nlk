import { cn } from "@/helpers/cn";
import { CardPadding } from "./types";
import { cardHeaderPaddingVariants } from "./variants";

export type CardHeaderProps = React.ComponentProps<"div"> & { padding?: CardPadding };

export function CardHeader({ className, padding, ref, ...props }: CardHeaderProps) {
	return <header ref={ref} className={cn("flex flex-col gap-xs text-foreground", cardHeaderPaddingVariants({ padding }), className)} {...props} />;
}
