import { cn } from "@/helpers/cn";
import { spinnerVariants, type SpinnerVariants } from "./variants";

type SpinnerProps = React.ComponentProps<"svg"> &
	SpinnerVariants & {
		/** Texto accesible para uso standalone (fuera de Button). Activa `role="status"` y agrega un `<title>` al svg. Sin `label`, el spinner queda `aria-hidden` (el padre aporta el accesible, ej. `aria-busy` en Button). */
		label?: string;
	};

// Server Component — no "use client" (D-21: presentational stays Server).
// Uses currentColor to inherit the parent's text color (e.g. --ui-fg in Button's loading slot).
// aria-hidden by default; the parent supplies the accessible label when needed (e.g. aria-busy on Button).
export function Spinner({ className, size, label, ref, ...props }: SpinnerProps) {
	return (
		<svg
			ref={ref}
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden={label ? undefined : "true"}
			role={label ? "status" : undefined}
			className={cn(spinnerVariants({ size }), className)}
			{...props}
		>
			{label && <title>{label}</title>}
			{/* Circle track */}
			<circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
			{/* Spinning arc */}
			<path d="M12 2a10 10 0 0 1 10 10" />
		</svg>
	);
}
