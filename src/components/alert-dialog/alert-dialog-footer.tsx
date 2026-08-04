import { cn } from "@/helpers/cn";

// AlertDialogFooter: fila de acciones alineada a la derecha. D-21 Server Component (solo layout),
// idéntico a DialogFooter — el único mecanismo de cierre válido es un botón de acción acá adentro
// que controle `open` en <AlertDialog> (D-14, no hay click-outside/ESC).
export function AlertDialogFooter({ className, ref, ...props }: React.ComponentProps<"footer">) {
	return <footer ref={ref} className={cn("flex items-center justify-end gap-sm p-lg pt-md", className)} {...props} />;
}
