import { Kbd } from "@/components/kbd";
import { Section, ThemePair } from "./common";

export type KbdSectionProps = {};

export function KbdSection({}: KbdSectionProps) {
	return (
		<Section title="Kbd — keyboard key labels">
			<ThemePair>
				<div className="flex flex-wrap gap-sm items-center">
					<Kbd>⌘</Kbd>
					<Kbd>K</Kbd>
					<span className="text-label text-muted-foreground">or</span>
					<Kbd>Ctrl</Kbd>
					<Kbd>P</Kbd>
					<span className="text-label text-muted-foreground">to open palette</span>
				</div>
			</ThemePair>
		</Section>
	);
}
