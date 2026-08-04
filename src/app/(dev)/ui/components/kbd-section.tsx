import { Kbd } from "@/components/kbd";
import { Example, Section } from "./common";

export type KbdSectionProps = {};

export function KbdSection({}: KbdSectionProps) {
	return (
		<Section title="Kbd">
			<Example title="Teclas" description="Labels de teclado para atajos y command palettes.">
				<div className="flex flex-wrap gap-sm items-center">
					<Kbd>⌘</Kbd>
					<Kbd>K</Kbd>
					<span className="text-label text-foreground/60">or</span>
					<Kbd>Ctrl</Kbd>
					<Kbd>P</Kbd>
					<span className="text-label text-foreground/60">to open palette</span>
				</div>
			</Example>
		</Section>
	);
}
