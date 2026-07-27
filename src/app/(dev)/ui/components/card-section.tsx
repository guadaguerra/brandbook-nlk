import { Button } from "@/components/button";
import { Card, CardContent, CardFooter, CardHeader, type CardPadding, type CardVariant } from "@/components/card";
import { Link } from "@/components/link";
import { Example, Section } from "./common";

const CARD_VARIANTS: CardVariant[] = ["solid", "soft", "outline", "glass"];
const CARD_PADDINGS: CardPadding[] = ["sm", "md", "lg"];

export type CardSectionProps = {};

export function CardSection({}: CardSectionProps) {
	return (
		<Section title="Card">
			<Example title="Variantes" omitContainer description="Superficies solid / soft / outline / glass con header, content y footer.">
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
			</Example>

			<Example title="Modo interactivo (as)" omitContainer description="Card polimórfica vía as={Link} — gana hover/focus-visible ring; sigue sin eje color (D-01).">
				<Card as={Link} href="/ui" underline="none" className="block max-w-modal-sm" variant="outline">
					<CardHeader>
						<p className="text-heading font-semibold">Card interactiva</p>
						<p className="text-label">
							Renderizada como {"<a>"} vía as={"{Link}"}
						</p>
					</CardHeader>
					<CardContent>
						<p className="text-body">Tab hasta acá para ver el ring de foco; hover muestra el estado interactivo.</p>
					</CardContent>
				</Card>
			</Example>

			<Example title="Padding sincronizado" omitContainer description="Card/CardHeader/CardContent/CardFooter comparten el mismo token de padding (sm / md / lg).">
				<div className="grid grid-cols-3 gap-md">
					{CARD_PADDINGS.map((padding) => (
						<Card key={padding} variant="solid">
							<CardHeader padding={padding}>
								<p className="text-heading font-semibold uppercase">{padding}</p>
							</CardHeader>
							<CardContent padding={padding}>
								<p className="text-body">Padding {padding} en los 3 slots.</p>
							</CardContent>
							<CardFooter padding={padding} className="gap-sm">
								<Button color="primary" size="sm">
									OK
								</Button>
							</CardFooter>
						</Card>
					))}
				</div>
			</Example>
		</Section>
	);
}
