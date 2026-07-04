import { cn } from "@/helpers/cn";

// DialogFooter: fila de acciones alineada a la derecha. D-21 Server Component (solo layout).
// Para cerrar desde un botón de acción, controlar `open` en <Dialog> o usar el patrón render de Base UI.
export function DialogFooter({ className, ref, ...props }: React.ComponentProps<"footer">) {
	return <footer ref={ref} className={cn("flex items-center justify-end gap-sm p-lg pt-md", className)} {...props} />;
}
