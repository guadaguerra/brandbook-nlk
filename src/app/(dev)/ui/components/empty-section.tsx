import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { Package } from "lucide-react";
import { useTranslations } from "next-intl";
import { Example, Section } from "./common";

export type EmptySectionProps = {};

export function EmptySection({}: EmptySectionProps) {
	const t = useTranslations("ui");

	return (
		<Section title="EmptyState">
			<Example title="Icon + heading + body + action" description="Estado vacío centrado con icono, título, cuerpo y una acción opcional.">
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
			</Example>
		</Section>
	);
}
