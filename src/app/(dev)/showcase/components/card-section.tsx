import { Button } from "@/components/button";
import { Card, CardContent, CardFooter, CardHeader, type CardVariant } from "@/components/card";
import { Section } from "./common";

const CARD_VARIANTS: CardVariant[] = ["solid", "outline", "glass"];

export function ThemePair({ children }: { children: React.ReactNode }) {
	return (
		<div className="grid grid-cols-2 gap-md">
			<div data-theme="light" className="rounded-lg border border-divider bg-background text-foreground p-lg">
				<p className="mb-md text-label font-medium">Light</p>
				{children}
			</div>
			<div data-theme="dark" className="rounded-lg border border-divider bg-background text-foreground p-lg">
				<p className="mb-md text-label font-medium">Dark</p>
				{children}
			</div>
		</div>
	);
}

export type CardSectionProps = {};

export function CardSection({}: CardSectionProps) {
	return (
		<Section title="Card — variants (solid / outline / soft / glass)">
			<ThemePair>
				<div className="grid grid-cols-2 gap-md">
					{CARD_VARIANTS.map((variant) => (
						<Card key={variant} variant={variant}>
							<CardHeader>
								<p className="text-heading font-semibold capitalize">{variant}</p>
								<p className="text-label">Card description</p>
							</CardHeader>
							<CardContent>
								<p className="text-body">Body text inside the {variant} card surface.</p>
							</CardContent>
							<CardFooter className="gap-sm">
								<Button color="primary" size="sm">
									Save
								</Button>
								<Button color="secondary" variant="outline" size="sm">
									Cancel
								</Button>
							</CardFooter>
						</Card>
					))}
				</div>
			</ThemePair>
		</Section>
	);
}
