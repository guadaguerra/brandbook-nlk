import { cn } from "@/helpers/cn";

// SheetFooter: fila de acciones alineada a la derecha. D-21 Server Component (solo layout).
// Para cerrar desde un botón de acción, controlar `open` en <Sheet> o usar el patrón render de Base UI.
export function SheetFooter({ className, ref, ...props }: React.ComponentProps<"footer">) {
	return <footer ref={ref} className={cn("flex items-center justify-end gap-sm p-lg pt-md", className)} {...props} />;
}
