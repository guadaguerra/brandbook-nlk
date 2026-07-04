import { Badge } from "@/components/badge";
import { Section, ThemePair } from "./common";

const BADGE_VARIANTS = ["solid", "soft", "outline", "glass", "dot"] as const;
const BADGE_COLORS = ["primary", "secondary", "success", "warning", "danger"] as const;

export type BadgeSectionProps = {};

export function BadgeSection({}: BadgeSectionProps) {
	return (
		<Section title="Badge — variants (solid / soft / outline / glass / dot)">
			<ThemePair>
				<div className="flex flex-col gap-md">
					{BADGE_VARIANTS.map((variant) => (
						<div key={variant} className="flex flex-wrap items-center gap-sm">
							<span className="w-16 text-label text-muted-foreground capitalize">{variant}</span>
							{BADGE_COLORS.map((color) => (
								<Badge key={`${variant}-${color}`} variant={variant} color={color}>
									{color}
								</Badge>
							))}
						</div>
					))}
				</div>
			</ThemePair>
		</Section>
	);
}
