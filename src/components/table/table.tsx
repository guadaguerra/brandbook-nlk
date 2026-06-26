import { cn } from "@/helpers/cn";
import * as React from "react";

// Table: flat compound Server Components (D-18, D-21).
// D-20: ComponentProps extension, ref-as-prop, ...props spread, cn() merge.
// No "use client" — static table markup is purely presentational.
// Zebra striping via --color-muted on even rows (bg-muted/60).
// Borders via --color-border. Header: 14px/600, body: 14px/400 (UI-SPEC typography).
// Threat T-06-17: children rendered as React nodes (auto-escaped), NO dangerouslySetInnerHTML.

export function Table({ className, ref, ...props }: React.ComponentProps<"table">) {
	return (
		<div className="w-full overflow-x-auto rounded-lg border border-border">
			<table ref={ref} className={cn("w-full border-collapse text-label", className)} {...props} />
		</div>
	);
}
