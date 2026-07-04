import { Spinner } from "@/components/spinner";
import { Section, ThemePair } from "./common";

export type SpinnerSectionProps = {};

export function SpinnerSection({}: SpinnerSectionProps) {
	return (
		<Section title="Spinner">
			<ThemePair>
				<div className="flex flex-wrap items-end gap-md">
					<Spinner size="xs" className="text-primary" />
					<Spinner size="sm" className="text-primary" />
					<Spinner size="md" className="text-primary" />
					<Spinner size="lg" className="text-primary" />
					<Spinner size="xl" className="text-primary" />
					<Spinner size="2xl" className="text-primary" />
					<Spinner size="md" className="text-success" />
					<Spinner size="md" className="text-warning" />
					<Spinner size="md" className="text-danger" />
				</div>
			</ThemePair>
		</Section>
	);
}
