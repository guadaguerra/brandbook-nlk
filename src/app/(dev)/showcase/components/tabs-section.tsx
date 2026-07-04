import { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTrigger } from "@/components/tabs";
import { Section, ThemePair } from "./common";

const TABS_VARIANTS = ["underline", "solid", "soft", "outline", "glass"] as const;

export type TabsSectionProps = {};

export function TabsSection({}: TabsSectionProps) {
	return (
		<Section title="Tabs — roving focus + active indicator">
			<ThemePair>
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
										<p className="text-body text-muted-foreground">Tab 1 content — active indicator underline uses accent.</p>
									</TabsPanel>
									<TabsPanel value="tab2">
										<p className="text-body text-muted-foreground">Tab 2 content — arrow keys navigate between tabs.</p>
									</TabsPanel>
									<TabsPanel value="tab3">
										<p className="text-body text-muted-foreground">Tab 3 (unreachable — disabled).</p>
									</TabsPanel>
								</Tabs>
							</div>
						</div>
					))}
				</div>
			</ThemePair>
		</Section>
	);
}
