import { cn } from "@/helpers/cn";

export type AvatarGroupProps = React.ComponentProps<"div">;

export function AvatarGroup({ children, className, ref, ...props }: AvatarGroupProps) {
	return (
		<div ref={ref} className={cn("inline-flex items-center", "*:ring-2 *:ring-background [&>*:not(:first-child)]:-ml-sm", className)} {...props}>
			{children}
		</div>
	);
}
