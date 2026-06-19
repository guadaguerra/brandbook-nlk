import { cn } from "@/helpers/cn";

// AvatarGroup: stack solapado de avatares (D-18 flat export, D-21 Server Component).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// El ring del color background separa visualmente los avatares; el orden DOM define el apilado.
// No "use client" — presentacional.

export type AvatarGroupProps = React.ComponentProps<"div">;

export function AvatarGroup({ children, className, ref, ...props }: AvatarGroupProps) {
	return (
		<div ref={ref} className={cn("inline-flex items-center", "*:ring-2 *:ring-background [&>*:not(:first-child)]:-ml-sm", className)} {...props}>
			{children}
		</div>
	);
}
