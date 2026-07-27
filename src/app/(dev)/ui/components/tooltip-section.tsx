import { Button } from "@/components/button";
import { Tooltip } from "@/components/tooltip";
import { Example, Section } from "./common";

const VARIANTS = ["solid", "outline", "glass"] as const;
const COLORS = ["default", "primary", "secondary", "success", "warning", "danger", "info"] as const;
const DIRECTIONS = ["top", "right", "bottom", "left"] as const;
const ALIGNS = ["start", "center", "end"] as const;

export function TooltipSection() {
	return (
		<Section title="Tooltip">
			<Example title="Variantes × colores" description="Una fila por variante (solid · outline · glass) cruzada con los colores semánticos; flecha activada.">
				<div className="flex flex-col gap-md">
					{VARIANTS.map((variant) => (
						<div key={variant} className="flex flex-col gap-sm">
							<p className="text-sm capitalize">{variant}</p>
							<div className="flex items-center flex-wrap gap-md">
								{COLORS.map((color) => (
									<Tooltip key={color} color={color} variant={variant} showArrow content={`${color} tooltip`}>
										<Button variant={variant} color={color as any} className="capitalize">
											{color}
										</Button>
									</Tooltip>
								))}
							</div>
						</div>
					))}
				</div>
			</Example>

			<Example
				title="Posiciones y alineación"
				description="Los cuatro lados (top · bottom · left · right) por los tres aligns (start · center · end), cada uno con su animación."
			>
				<div className="grid grid-cols-4 gap-md">
					<div className="col-span-4 flex flex-col gap-sm">
						<div className="grid grid-cols-4 gap-md py-2 border-b border-(--color-border)">
							<div />
							<p className="text-left">align-start</p>
							<p className="text-center">align-center</p>
							<p className="text-right">align-end</p>
						</div>
					</div>

					<p className="self-center">top</p>

					{DIRECTIONS.filter((s) => s === "top").map((side) =>
						ALIGNS.map((align, i) => (
							<Tooltip
								key={align}
								showArrow
								variant="solid"
								animate="none"
								side={side}
								align={align}
								content={`${side}-${align} tooltip lorem ipsum dolor sit amet consectetur adipisicing elit. Adipisci, tenetur. Quas velit quod laborum! Natus numquam temporibus molestias itaque delectus. Tempora voluptates blanditiis aspernatur officiis, et aperiam sed eius harum.`}
							>
								<Button variant="soft" size="sm" className="capitalize" fullWidth>
									{side}-{align}
								</Button>
							</Tooltip>
						)),
					)}

					<p className="self-center">bottom</p>

					{DIRECTIONS.filter((s) => s === "bottom").map((side) =>
						ALIGNS.map((align) => (
							<Tooltip key={align} variant="solid" animate="scale" showArrow={true} side={side} align={align} content={`${side}-${align} tooltip`}>
								<Button variant="soft" size="sm" className="capitalize" fullWidth>
									{side}-{align}
								</Button>
							</Tooltip>
						)),
					)}

					<p className="self-center">left</p>

					{DIRECTIONS.filter((s) => s === "left").map((side) =>
						ALIGNS.map((align) => (
							<Tooltip key={align} variant="solid" animate="fade" showArrow={true} side={side} align={align} content={`${side}-${align} tooltip`}>
								<Button variant="soft" size="sm" className="capitalize" fullWidth>
									{side}-{align}
								</Button>
							</Tooltip>
						)),
					)}

					<p className="self-center">right</p>

					{DIRECTIONS.filter((s) => s === "right").map((side) =>
						ALIGNS.map((align) => (
							<Tooltip key={align} variant="solid" animate="zoom" showArrow={true} side={side} align={align} content={`${side}-${align} tooltip`}>
								<Button variant="soft" size="sm" className="capitalize" fullWidth>
									{side}-{align}
								</Button>
							</Tooltip>
						)),
					)}
				</div>
			</Example>
		</Section>
	);
}
