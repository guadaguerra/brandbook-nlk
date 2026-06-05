import { cn } from "@/components/_lib/cn";

// EmptyState: icon + heading + body + action slot (D-21: Server Component, D-24: icon as component).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// No "use client" — purely presentational.
// Default copy (ui.empty.title / ui.empty.body) should be passed by the caller via getTranslations.
// Children are auto-escaped React nodes (T-06-10).

export type EmptyStateProps = React.ComponentProps<"div"> & {
	icon?: React.ReactNode;
	heading?: React.ReactNode;
	body?: React.ReactNode;
	action?: React.ReactNode;
};

export function EmptyState({ className, icon, heading, body, action, ref, children, ...props }: EmptyStateProps) {
	return (
		<div ref={ref} className={cn("flex flex-col items-center justify-center gap-md py-2xl text-center", className)} {...props}>
			{/* Icon slot: receives a lucide component per D-24, with muted foreground coloring */}
			{icon && <span className="text-muted-foreground [&>svg]:size-12">{icon}</span>}
			<div className="flex flex-col gap-xs">
				{heading && <p className="text-heading font-semibold text-foreground">{heading}</p>}
				{body && <p className="text-body font-regular text-muted-foreground">{body}</p>}
				{/* Fallback children for custom layouts */}
				{!heading && !body && children}
			</div>
			{/* Action slot: renders a Button/Link composed by the caller */}
			{action && <div className="mt-xs">{action}</div>}
		</div>
	);
}
