import { Button } from "@/components/button";
import { Card, CardContent, CardFooter, CardHeader, type CardVariant } from "@/components/card";
import { Section, ThemePair } from "./common";

const CARD_VARIANTS = ["solid", "outline", "soft", "glass"] as const satisfies readonly CardVariant[];

export type CardSectionProps = {};

export function CardSection({}: CardSectionProps) {
	return (
		<Section title="Card — variants (solid / outline / soft / glass)">
			<ThemePair>
				<div className="grid grid-cols-2 gap-md">
					{CARD_VARIANTS.map((variant) => (
						<Card key={variant} variant={variant}>
							<CardHeader>
								<p className="text-heading font-semibold text-base capitalize">{variant}</p>
								<p className="text-label text-muted-foreground">Card description</p>
							</CardHeader>
							<CardContent>
								<p className="text-body text-foreground">Body text inside the {variant} card surface.</p>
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
