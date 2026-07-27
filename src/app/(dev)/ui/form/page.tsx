import { Button } from "@/components/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { NAV } from "../nav";
import { CatalogGrid, Hero } from "../overview";

const forms = NAV.find((s) => s.id === "forms")!;

export default function FormsOverviewPage() {
	return (
		<div className="mx-auto max-w-6xl space-y-3xl">
			<Hero
				eyebrow="Motor de forms · Zod-native"
				title="Formularios reactivos"
				description="Motor estilo Angular Reactive Forms sobre Zustand vanilla: control / objeto / array derivados de un único schema Zod. Validación sync instantánea, async debounced dentro del schema, y bridge de error de negocio hacia el store. Cada capacidad con su propio ejemplo vivo."
				actions={
					<Button as={Link} href="/ui" variant="outline" color="default" startContent={<ArrowLeft className="size-4" aria-hidden />}>
						Volver al overview
					</Button>
				}
			/>

			<CatalogGrid section={forms} />
		</div>
	);
}
