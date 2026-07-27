import { Breadcrumb, BreadcrumbColor, BreadcrumbItem, BreadcrumbVariant } from "@/components/breadcrumb";
import { Example, Section } from "./common";

const BREADCRUMB_VARIANTS: BreadcrumbVariant[] = ["ghost", "solid", "soft", "outline", "glass"];

const BREADCRUMB_COLORS: BreadcrumbColor[] = ["default", "primary", "secondary", "accent", "success", "warning", "danger", "info"];

export type BreadcrumbSectionProps = {};

export function BreadcrumbSection({}: BreadcrumbSectionProps) {
	return (
		<Section title="Breadcrumb">
			<Example title="Variantes × colores" description="Landmark aria de navegación; cada variante cruzada por los colores semánticos.">
				<div className="grid grid-cols-2 gap-2">
					{BREADCRUMB_VARIANTS.map((variant) => (
						<div key={variant} className="flex flex-col gap-sm">
							<span className="text-label text-xs capitalize">{variant}:</span>

							<div className="flex flex-col gap-md ">
								{BREADCRUMB_COLORS.map((color) => (
									<Breadcrumb key={color} variant={variant} color={color}>
										<BreadcrumbItem href="/">Home</BreadcrumbItem>
										<BreadcrumbItem href="/ui">Showcase</BreadcrumbItem>
										<BreadcrumbItem>Detail</BreadcrumbItem>
									</Breadcrumb>
								))}
							</div>
						</div>
					))}
				</div>
			</Example>

			<Example title="Polimorfismo as" description="BreadcrumbItem acepta `as` para renderizar un elemento distinto de NextLink -- ej. una <a> nativa para un link externo no ruteado por Next.">
				<Breadcrumb variant="ghost" color="primary">
					<BreadcrumbItem href="/">Home</BreadcrumbItem>
					<BreadcrumbItem as="a" href="https://nextjs.org" target="_blank" rel="noopener noreferrer">
						Docs (externo, {"<a>"} nativa)
					</BreadcrumbItem>
					<BreadcrumbItem>Detail</BreadcrumbItem>
				</Breadcrumb>
			</Example>
		</Section>
	);
}
