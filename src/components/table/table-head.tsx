import { cn } from "@/helpers/cn";
import * as React from "react";
import { TableSectionProvider } from "./store";

export type TableHeadProps = React.ComponentProps<"thead"> & {
	/** Header pegado (`sticky top-0`) al scrollear una tabla larga dentro del wrapper `overflow-x-auto` de `Table`. Default `false`. */
	sticky?: boolean;
};

export function TableHead({ className, sticky = false, ref, children, ...props }: TableHeadProps) {
	return (
		<thead ref={ref} className={cn(sticky && "sticky top-0 z-10 bg-base", className)} {...props}>
			<TableSectionProvider value="head">{children}</TableSectionProvider>
		</thead>
	);
}
