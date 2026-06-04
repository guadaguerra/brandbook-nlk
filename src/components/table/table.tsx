import * as React from "react";
import { cn } from "@/components/_lib/cn";

// Table: flat compound Server Components (D-18, D-21).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// No "use client" — static table markup is purely presentational.
// Zebra striping via --color-muted on even rows (bg-[--color-muted]/60).
// Borders via --color-border. Header: 14px/600, body: 14px/400 (UI-SPEC typography).
// Threat T-06-17: children rendered as React nodes (auto-escaped), NO dangerouslySetInnerHTML.

export function Table({ className, ref, ...props }: React.ComponentProps<"table">) {
	return (
		<div className="w-full overflow-x-auto rounded-[--radius-lg] border border-[--color-border]">
			<table ref={ref} className={cn("w-full border-collapse text-[length:--text-label]", className)} {...props} />
		</div>
	);
}

export function TableHead({ className, ref, ...props }: React.ComponentProps<"thead">) {
	return <thead ref={ref} className={cn("border-b border-[--color-border] bg-[--color-muted]", className)} {...props} />;
}

export function TableBody({ className, ref, ...props }: React.ComponentProps<"tbody">) {
	return <tbody ref={ref} className={cn("[&_tr:last-child]:border-0", className)} {...props} />;
}

export function TableRow({ className, ref, ...props }: React.ComponentProps<"tr">) {
	return (
		<tr
			ref={ref}
			className={cn("border-b border-[--color-border] transition-colors even:bg-[--color-muted]/50 hover:bg-[--color-muted]", className)}
			{...props}
		/>
	);
}

export function TableHeaderCell({ className, ref, ...props }: React.ComponentProps<"th">) {
	return (
		<th
			ref={ref}
			className={cn(
				"h-11 px-[--spacing-md] text-left align-middle text-[length:--text-label] font-[--font-weight-semibold] text-[--color-muted-foreground] [&:has([role=checkbox])]:pr-0",
				className,
			)}
			{...props}
		/>
	);
}

export function TableCell({ className, ref, ...props }: React.ComponentProps<"td">) {
	return (
		<td
			ref={ref}
			className={cn("px-[--spacing-md] py-[--spacing-sm] align-middle font-[--font-weight-regular] [&:has([role=checkbox])]:pr-0", className)}
			{...props}
		/>
	);
}

export function TableCaption({ className, ref, ...props }: React.ComponentProps<"caption">) {
	return <caption ref={ref} className={cn("mt-[--spacing-sm] text-[length:--text-label] text-[--color-muted-foreground]", className)} {...props} />;
}
