import { cn } from "@/components/_lib/cn";
import { spinnerVariants, type SpinnerVariants } from "./spinner.variants";

type SpinnerProps = React.ComponentProps<"svg"> & SpinnerVariants;

// Server Component — no "use client" (D-21: presentational stays Server).
// Uses currentColor to inherit the parent's text color (e.g. --ui-fg in Button's loading slot).
// aria-hidden by default; the parent supplies the accessible label when needed (e.g. aria-busy on Button).
export function Spinner({ className, size, ref, ...props }: SpinnerProps) {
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
			aria-hidden="true"
			className={cn(spinnerVariants({ size }), className)}
			{...props}
		>
			{/* Circle track */}
			<circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
			{/* Spinning arc */}
			<path d="M12 2a10 10 0 0 1 10 10" />
		</svg>
	);
}
