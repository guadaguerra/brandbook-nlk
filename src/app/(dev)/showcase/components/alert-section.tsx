import { Alert } from "@/components/alert";
import { AlertCircle, Info, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { Section, ThemePair } from "./common";

export type AlertSectionProps = {};

export function AlertSection({}: AlertSectionProps) {
	const t = useTranslations("ui");

	return (
		<Section title="Alert — variants (solid / soft / outline / glass)">
			<ThemePair>
				<div className="flex flex-col gap-md">
					<Alert variant="solid" color="danger" icon={<AlertCircle className="size-4" aria-hidden />} title="Error (solid)">
						{t("error.generic")}
					</Alert>
					<Alert variant="soft" color="success" icon={<Star className="size-4" aria-hidden />} title="Success (soft)">
						Operation completed successfully.
					</Alert>
					<Alert variant="outline" color="warning" icon={<AlertCircle className="size-4" aria-hidden />} title="Warning (outline)">
						This action cannot be undone.
					</Alert>
					<Alert variant="glass" color="primary" icon={<Info className="size-4" aria-hidden />} title="Info (glass)">
						Here is some additional information.
					</Alert>
				</div>
			</ThemePair>
		</Section>
	);
}
