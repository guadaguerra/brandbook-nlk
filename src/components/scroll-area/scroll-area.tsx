"use client";
import { cn } from "@/helpers/cn";
import { ScrollArea as BaseScrollArea } from "@base-ui/react/scroll-area";
import { scrollAreaScrollbarVariants, scrollAreaThumbVariants } from "./variants";

// ScrollArea: scrollbar sintético accesible, consistente entre Chrome/Firefox/Safari (D-14).
// "use client" obligatorio -- Base UI gestiona el drag del thumb con estado interno.

export type ScrollAreaProps = React.ComponentProps<typeof BaseScrollArea.Root> & {
	/** Qué scrollbar(s) renderiza por default. "both" agrega también el Corner. @default "vertical" */
	orientation?: "vertical" | "horizontal" | "both";
};

export function ScrollArea({ className, children, orientation = "vertical", ...props }: ScrollAreaProps) {
	return (
		<BaseScrollArea.Root className={cn("relative overflow-hidden", className)} {...props}>
			<BaseScrollArea.Viewport className="size-full rounded-[inherit]">
				<BaseScrollArea.Content>{children}</BaseScrollArea.Content>
			</BaseScrollArea.Viewport>
			{(orientation === "vertical" || orientation === "both") && <ScrollAreaScrollbar orientation="vertical" />}
			{(orientation === "horizontal" || orientation === "both") && <ScrollAreaScrollbar orientation="horizontal" />}
			{orientation === "both" && <ScrollAreaCorner />}
		</BaseScrollArea.Root>
	);
}

export type ScrollAreaScrollbarProps = React.ComponentProps<typeof BaseScrollArea.Scrollbar>;

// Exportado aparte (además de usado internamente por ScrollArea) para composiciones manuales
// donde el consumidor arma su propio Root -- mismo molde compound de Dropdown/Dialog (D-16).
export function ScrollAreaScrollbar({ className, orientation = "vertical", ...props }: ScrollAreaScrollbarProps) {
	return (
		<BaseScrollArea.Scrollbar orientation={orientation} className={cn(scrollAreaScrollbarVariants({ orientation }), className)} {...props}>
			<BaseScrollArea.Thumb className={cn(scrollAreaThumbVariants())} />
		</BaseScrollArea.Scrollbar>
	);
}

export type ScrollAreaCornerProps = React.ComponentProps<typeof BaseScrollArea.Corner>;

export function ScrollAreaCorner({ className, ...props }: ScrollAreaCornerProps) {
	return <BaseScrollArea.Corner className={cn("bg-divider", className)} {...props} />;
}
