import { cn } from "@/helpers/cn";
import * as React from "react";
import type { AvatarProps } from "./avatar";
import { avatarVariants } from "./variants";

export type AvatarGroupProps = React.ComponentProps<"div"> & {
	/** Cuando está presente y `children` supera este número, colapsa el resto en un chip "+N". Sin default -- omitilo para el comportamiento actual sin recorte. */
	max?: number;
};

export function AvatarGroup({ children, className, max, ref, ...props }: AvatarGroupProps) {
	const items = React.Children.toArray(children);
	const hasOverflow = typeof max === "number" && items.length > max;
	const visibleItems = hasOverflow ? items.slice(0, max) : items;
	const overflowCount = hasOverflow ? items.length - max : 0;

	// Tomamos size/variant/color del primer child para que el chip +N combine visualmente con sus hermanos.
	const firstChild = items[0];
	const firstChildProps = React.isValidElement<AvatarProps>(firstChild) ? firstChild.props : undefined;

	return (
		<div
			ref={ref}
			className={cn(
				"inline-flex items-center",
				"[&>*:not(:first-child)]:-ml-sm",
				"*:data-[has-status='false']:ring-3 *:data-[has-status='false']:ring-background",
				className,
			)}
			{...props}
		>
			{visibleItems}
			{hasOverflow && (
				<span
					data-has-status="false"
					className={cn(
						avatarVariants({ size: firstChildProps?.size, variant: firstChildProps?.variant }),
						firstChildProps?.color && `color-${firstChildProps.color}`,
						"text-(--ui-fg) text-xs font-medium",
					)}
				>
					+{overflowCount}
				</span>
			)}
		</div>
	);
}
