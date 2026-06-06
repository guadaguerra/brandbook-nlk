import { cn } from "@/components/_lib/cn";

// AvatarGroup: stack solapado de avatares (D-18 flat export, D-21 Server Component).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// El ring del color background separa visualmente los avatares; el orden DOM define el apilado.
// No "use client" — presentacional.

export function AvatarGroup({ className, ref, ...props }: React.ComponentProps<"div">) {
	return (
		<div
			ref={ref}
			className={cn(
				"inline-flex items-center",
				"[&>*]:ring-2 [&>*]:ring-background [&>*:not(:first-child)]:-ml-sm",
				className,
			)}
			{...props}
		/>
	);
}
