import { cn } from "@/helpers/cn";
import type { ReactNode } from "react";

/**
 * Ejemplo aislado dentro de una sección: una card con título/descripción opcionales y su propio
 * marco. Cada variación conceptual (un eje, un estado, un modo) va en su propio `<Example>` en vez
 * de apilarse toda en una card única. El tema activo lo controla el toggle del navbar.
 */
export function Example({
	title,
	description,
	omitContainer,
	className,
	children,
}: {
	title?: string;
	description?: ReactNode;
	omitContainer?: boolean;
	className?: string;
	children: ReactNode;
}) {
	return (
		<div className="space-y-sm">
			{(title || description) && (
				<div className="space-y-2xs">
					{title && <h3 className="text-label font-semibold text-foreground">{title}</h3>}
					{description && <div className="max-w-[60rem] text-label leading-relaxed text-foreground/60">{description}</div>}
				</div>
			)}
			{omitContainer ? children : <div className={cn("rounded-lg p-lg text-foreground", "border border-divider bg-base", className)}>{children}</div>}
		</div>
	);
}

function SectionTitle({ children }: { children: ReactNode }) {
	return <h2 className="mb-lg text-heading font-semibold text-foreground">{children}</h2>;
}

/**
 * Grupo de ejemplos de un componente. El título actúa de encabezado del grupo; adentro se apilan
 * uno o más `<Example>` separados con `space-y-xl`.
 */
export function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<section>
			<SectionTitle>{title}</SectionTitle>
			<div className="space-y-xl">{children}</div>
		</section>
	);
}
