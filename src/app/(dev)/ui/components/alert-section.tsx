"use client";
import { Alert } from "@/components/alert";
import { AlertCircle, Info, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Example, Section } from "./common";

export type AlertSectionProps = {};

export function AlertSection({}: AlertSectionProps) {
	const t = useTranslations("ui");
	const [dismissed, setDismissed] = useState(false);

	return (
		<Section title="Alert">
			<Example title="Variantes" description="Las cuatro superficies: solid · soft · outline · glass, cada una con su color semántico.">
				<div className="flex flex-col gap-md">
					<Alert variant="solid" color="danger" icon={<AlertCircle className="size-4" aria-hidden />} title="Error (solid)">
						{t("error.generic")}
					</Alert>
					<Alert variant="outline" color="warning" icon={<AlertCircle className="size-4" aria-hidden />} title="Warning (outline)">
						This action cannot be undone.
					</Alert>
					<Alert variant="soft" color="success" icon={<Star className="size-4" aria-hidden />} title="Success (soft)">
						Operation completed successfully.
					</Alert>
					<Alert variant="glass" color="primary" icon={<Info className="size-4" aria-hidden />} title="Info (glass)">
						Here is some additional information.
					</Alert>
				</div>
			</Example>
			<Example title="Dismissible" description="Botón de cierre (X) con aria-label propio; onDismiss recibe el click.">
				<div className="flex flex-col gap-md">
					{!dismissed && (
						<Alert variant="soft" color="info" icon={<Info className="size-4" aria-hidden />} title="Info (dismissible)" dismissible dismissLabel={t("dismiss")} onDismiss={() => setDismissed(true)}>
							Cerrame con el botón X.
						</Alert>
					)}
					{dismissed && (
						<button type="button" className="text-label text-foreground/60 underline" onClick={() => setDismissed(false)}>
							Restaurar alert
						</button>
					)}
				</div>
			</Example>
			<Example title="status opcional" description='role="status" aria-live="polite" en vez del role="alert" fijo, para mensajes informativos no urgentes.'>
				<Alert variant="soft" color="default" status icon={<Info className="size-4" aria-hidden />} title="Guardado automático">
					Tus cambios se guardan cada 30 segundos.
				</Alert>
			</Example>
		</Section>
	);
}
