import { Skeleton } from "@/components/skeleton";
import { cn } from "@/helpers/cn";
import * as React from "react";

// TableEmpty: fila única para el estado vacío/loading de TableBody. Table no gestiona datos (D-17)
// — el consumidor la renderiza condicionalmente como children de TableBody según su propio dataset.

export type TableEmptyProps = React.ComponentProps<"tr"> & {
	/** Cambia el contenido a un skeleton de texto (estado de carga en vez de vacío). */
	loading?: boolean;
};

export function TableEmpty({ className, loading, ref, children, ...props }: TableEmptyProps) {
	return (
		<tr ref={ref} className={cn(className)} {...props}>
			<td colSpan={999} className="py-xl text-center text-foreground/60">
				{loading ? <Skeleton preset="text" count={3} /> : children}
			</td>
		</tr>
	);
}
