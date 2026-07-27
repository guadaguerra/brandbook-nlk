import { ScrollArea } from "@/components/scroll-area";
import { Example, Section } from "./common";

export type ScrollAreaSectionProps = {};

const ITEMS = Array.from({ length: 30 }, (_, index) => `Elemento ${index + 1}`);

export function ScrollAreaSection({}: ScrollAreaSectionProps) {
	return (
		<Section title="ScrollArea">
			<Example title="Vertical" description="Scrollbar sintético consistente entre navegadores -- scrolleá la lista para verlo aparecer.">
				<ScrollArea className="h-64 w-72 rounded-md border border-divider">
					<ul className="space-y-2xs p-md">
						{ITEMS.map((item) => (
							<li key={item} className="rounded-sm bg-surface px-sm py-xs text-label text-foreground">
								{item}
							</li>
						))}
					</ul>
				</ScrollArea>
			</Example>
			<Example title="Ambos ejes" description={'orientation="both" agrega scrollbar horizontal + corner cuando el contenido desborda en las dos direcciones.'}>

				<ScrollArea orientation="both" className="h-48 w-72 rounded-md border border-divider">
					<div className="w-[48rem] space-y-2xs p-md">
						{ITEMS.slice(0, 12).map((item) => (
							<p key={item} className="whitespace-nowrap rounded-sm bg-surface px-sm py-xs text-label text-foreground">
								{item} -- contenido ancho que fuerza el scroll horizontal también.
							</p>
						))}
					</div>
				</ScrollArea>
			</Example>
		</Section>
	);
}
