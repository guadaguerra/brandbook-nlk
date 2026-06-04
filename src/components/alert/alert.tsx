import { cn } from "@/components/_lib/cn";
import { type UiColor } from "@/components/button/button.variants";
import { alertVariants, type AlertVariants } from "./alert.variants";

// Alert: color axis Server Component (D-21, D-09, T-06-10, T-06-11).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// No "use client" — purely presentational.
// Renders as role="alert" for live region semantics. Pass role="status" for non-critical notices.
// Default color is "danger". Default body copy should be "ui.error.generic" i18n key resolved by caller.
// Children are rendered as React nodes (auto-escaped — T-06-10).

export type AlertProps = Omit<React.ComponentProps<"div">, "title"> &
	AlertVariants & {
		color?: UiColor;
		title?: React.ReactNode;
		icon?: React.ReactNode;
	};

export function Alert({ className, variant, color = "danger", title, icon, ref, children, ...props }: AlertProps) {
	return (
		<div
			ref={ref}
			role="alert"
			className={cn(alertVariants({ variant }), color && `color-${color}`, className)}
			{...props}
		>
			{/* Icon slot: receives a lucide component per D-24 */}
			{icon && <span className="mt-0.5 shrink-0">{icon}</span>}
			<div className="flex flex-col gap-[--spacing-xs]">
				{title && <p className="text-[--text-label] font-[--font-weight-semibold]">{title}</p>}
				{children && <p className="text-[--text-label] font-[--font-weight-regular]">{children}</p>}
			</div>
		</div>
	);
}
