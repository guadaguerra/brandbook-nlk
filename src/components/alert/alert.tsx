import { cn } from "@/helpers/cn";
import { ColorUI, VariantUI } from "@/types/ui";
import { alertVariants } from "./alert.variants";

export type AlertColor = ColorUI;

export type AlertVariants = VariantUI;

export type AlertProps = Omit<React.ComponentProps<"div">, "title"> & {
	variant?: AlertVariants;

	color?: AlertColor;

	title?: React.ReactNode;

	icon?: React.ReactNode;
};

export function Alert({ className, variant, color = "danger", title, icon, ref, children, ...props }: AlertProps) {
	return (
		<div ref={ref} role="alert" className={cn(alertVariants({ variant }), color && `color-${color}`, className)} {...props}>
			{/* Icon slot: receives a lucide component per D-24 */}
			{icon && <span className="mt-0.5 shrink-0">{icon}</span>}
			<div className="flex flex-col gap-xs">
				{title && <p className="text-label font-semibold">{title}</p>}
				{children && <p className="text-label font-regular">{children}</p>}
			</div>
		</div>
	);
}
