import { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTrigger } from "@/components/tabs";
import { Example, Section } from "./common";

const TABS_VARIANTS = ["underline", "solid", "soft", "outline", "glass"] as const;

export type TabsSectionProps = {};

export function TabsSection({}: TabsSectionProps) {
	return (
		<Section title="Tabs">
			<Example title="Variantes" description="Roving focus + indicador activo. Una fila por variante: underline · solid · soft · outline · glass.">
				<div className="flex flex-col gap-2">
					{TABS_VARIANTS.map((variant) => (
						<div key={variant} className="flex flex-col gap-sm">
							<span className="text-label text-xs capitalize">{variant}:</span>

							<div className="flex flex-col gap-md ">
								<Tabs defaultValue="tab1" variant={variant}>
									<TabsList>
										<TabsTrigger value="tab1">Overview</TabsTrigger>
										<TabsTrigger value="tab2">Details</TabsTrigger>
										<TabsTrigger value="tab3" disabled>
											Disabled
										</TabsTrigger>
										<TabsIndicator />
									</TabsList>
									<TabsPanel value="tab1">
										<p className="text-body text-foreground/60">Tab 1 content — active indicator underline uses accent.</p>
									</TabsPanel>
									<TabsPanel value="tab2">
										<p className="text-body text-foreground/60">Tab 2 content — arrow keys navigate between tabs.</p>
									</TabsPanel>
									<TabsPanel value="tab3">
										<p className="text-body text-foreground/60">Tab 3 (unreachable — disabled).</p>
									</TabsPanel>
								</Tabs>
							</div>
						</div>
					))}
				</div>
			</Example>

			<Example title="Orientación vertical" description="orientation=&quot;vertical&quot; apila la lista en columna con el indicador lateral (no inferior).">
				<div className="flex flex-col gap-lg">
					{TABS_VARIANTS.map((variant) => (
						<div key={variant} className="flex flex-col gap-sm">
							<span className="text-label text-xs capitalize">{variant}:</span>

							<Tabs defaultValue="tab1" variant={variant} orientation="vertical" className="flex items-start gap-md">
								<TabsList>
									<TabsTrigger value="tab1">Overview</TabsTrigger>
									<TabsTrigger value="tab2">Details</TabsTrigger>
									<TabsTrigger value="tab3" disabled>
										Disabled
									</TabsTrigger>
									<TabsIndicator />
								</TabsList>
								<div className="flex-1">
									<TabsPanel value="tab1">
										<p className="text-body text-foreground/60">Tab 1 content — indicador lateral en vez de inferior.</p>
									</TabsPanel>
									<TabsPanel value="tab2">
										<p className="text-body text-foreground/60">Tab 2 content — arrow keys navegan verticalmente.</p>
									</TabsPanel>
									<TabsPanel value="tab3">
										<p className="text-body text-foreground/60">Tab 3 (unreachable — disabled).</p>
									</TabsPanel>
								</div>
							</Tabs>
						</div>
					))}
				</div>
			</Example>
		</Section>
	);
}
