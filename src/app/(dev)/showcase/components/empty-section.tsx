import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Package } from "lucide-react";
import { useTranslations } from "next-intl";
import { Section, ThemePair } from "./common";

export type EmptySectionProps = {};

export function EmptySection({}: EmptySectionProps) {
	const t = useTranslations("ui");

	return (
		<Section title="EmptyState — icon + heading + body + action">
			<ThemePair>
				<EmptyState
					icon={<Package className="size-12" aria-hidden />}
					heading={t("empty.title")}
					body={t("empty.body")}
					action={
						<Button color="primary" size="sm">
							Add item
						</Button>
					}
				/>
			</ThemePair>
		</Section>
	);
}
