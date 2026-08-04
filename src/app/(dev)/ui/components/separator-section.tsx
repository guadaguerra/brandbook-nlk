import { Separator } from "@/components/separator";
import { Example, Section } from "./common";

export type SeparatorSectionProps = {};

export function SeparatorSection({}: SeparatorSectionProps) {
	return (
		<Section title="Separator">
			<Example title="Horizontal" description="Divisor de bloques de contenido apilados verticalmente.">
				<div className="flex flex-col gap-md">
					<p className="text-label text-foreground/60">Sección A</p>
					<Separator />
					<p className="text-label text-foreground/60">Sección B</p>
				</div>
			</Example>
			<Example title="Vertical" description="Divisor entre elementos en fila -- requiere una altura explícita del contenedor.">
				<div className="flex h-8 items-center gap-md">
					<span className="text-label text-foreground/60">Item A</span>
					<Separator orientation="vertical" />
					<span className="text-label text-foreground/60">Item B</span>
					<Separator orientation="vertical" />
					<span className="text-label text-foreground/60">Item C</span>
				</div>
			</Example>
		</Section>
	);
}
