import { Spinner } from "@/components/spinner";
import { Example, Section } from "./common";

export type SpinnerSectionProps = {};

export function SpinnerSection({}: SpinnerSectionProps) {
	return (
		<Section title="Spinner">
			<Example title="Tamaños y colores" description="Eje size (xs..xl) más color vía currentColor (text-primary / success / warning / danger).">
				<div className="flex flex-wrap items-end gap-md">
					<Spinner size="xs" className="text-primary" />
					<Spinner size="sm" className="text-primary" />
					<Spinner size="md" className="text-primary" />
					<Spinner size="lg" className="text-primary" />
					<Spinner size="xl" className="text-primary" />
					<Spinner size="md" className="text-success" />
					<Spinner size="md" className="text-warning" />
					<Spinner size="md" className="text-danger" />
				</div>
			</Example>
			<Example title="Standalone con label" description='label activa role="status" + <title> accesible — para uso fuera de Button (sin label, aria-hidden fijo).'>
				<div className="flex items-center gap-sm">
					<Spinner size="md" className="text-primary" label="Cargando" />
					<span className="text-label text-foreground/60">Inspeccioná el DOM: role=&quot;status&quot; + &lt;title&gt;Cargando&lt;/title&gt;</span>
				</div>
			</Example>
		</Section>
	);
}
