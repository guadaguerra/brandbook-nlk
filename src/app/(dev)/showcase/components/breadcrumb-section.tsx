import { Breadcrumb, BreadcrumbColor, BreadcrumbItem, BreadcrumbVariant } from "@/components/breadcrumb";
import { Section, ThemePair } from "./common";

const BREADCRUMB_VARIANTS: BreadcrumbVariant[] = ["ghost", "solid", "soft", "outline", "glass"];

const BREADCRUMB_COLORS: BreadcrumbColor[] = ["neutral", "primary", "secondary", "accent", "success", "warning", "danger", "info"];

export type BreadcrumbSectionProps = {};

export function BreadcrumbSection({}: BreadcrumbSectionProps) {
	return (
		<Section title="Breadcrumb — aria landmark">
			<ThemePair>
				<div className="flex flex-col gap-2">
					{BREADCRUMB_VARIANTS.map((variant) => (
						<div key={variant} className="flex flex-col gap-sm">
							<span className="text-label text-xs capitalize">{variant}:</span>

							<div className="flex flex-col gap-md ">
								{BREADCRUMB_COLORS.map((color) => (
									<Breadcrumb key={color} variant={variant} color={color}>
										<BreadcrumbItem href="/">Home</BreadcrumbItem>
										<BreadcrumbItem href="/showcase">Showcase</BreadcrumbItem>
										<BreadcrumbItem>Detail</BreadcrumbItem>
									</Breadcrumb>
								))}
							</div>
						</div>
					))}
				</div>
			</ThemePair>
		</Section>
	);
}
