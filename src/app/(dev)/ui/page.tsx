import { Button } from "@/components/button";
import { ArrowRight, FileText } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { NAV } from "./nav";
import { CatalogGrid, Conventions, Hero, StatRow } from "./overview";

const components = NAV.find((s) => s.id === "components")!;
const forms = NAV.find((s) => s.id === "forms")!;

const countItems = (section: (typeof NAV)[number]) => section.groups.reduce((n, g) => n + g.items.length, 0);

export default function UIOverviewPage() {
	return (
		<div className="mx-auto max-w-6xl space-y-3xl">
			<Hero
				eyebrow="v1 · Next 16.2.6 · React 19 · Tailwind 4"
				title="Wolfden UI"
				description="Design system opinado de la plantilla. Primitivos headless sobre Base UI, tokens oklch en @theme y un motor de formularios reactivo Zod-native. Cada componente documentado con su import, sus props y ejemplos vivos en claro y oscuro."
				actions={
					<>
						<Button as={Link} href={"/ui/button" as Route} color="primary" endContent={<ArrowRight className="size-4" aria-hidden />}>
							Explorar componentes
						</Button>
						<Button as={Link} href="/ui/form" variant="outline" color="default" startContent={<FileText className="size-4" aria-hidden />}>
							Ver formularios
						</Button>
					</>
				}
			/>

			<StatRow
				stats={[
					{ value: String(countItems(components)), label: "Componentes" },
					{ value: String(countItems(forms)), label: "Módulos de forms" },
					{ value: "2", label: "Temas (claro/oscuro)" },
					{ value: "8", label: "Colores semánticos" },
				]}
			/>

			<Conventions />

			<CatalogGrid section={components} />

			<CatalogGrid section={forms} />
		</div>
	);
}
