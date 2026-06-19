import { Button } from "@/components/button";
import { Tooltip } from "@/components/tooltip";
import { Section, ThemePair } from "./common";

const VARIANTS = ["solid", "soft", "outline", "glass"] as const;
const COLORS = ["neutral", "primary", "secondary", "success", "warning", "danger", "info"] as const;
const DIRECTIONS = ["top", "right", "bottom", "left"] as const;
const ALIGNS = ["start", "center", "end"] as const;

export function TooltipSection() {
	return (
		<Section title="Tooltip — variants · colors · arrow · positioning">
			<ThemePair>
				<div className="flex flex-col gap-md mb-4">
					<p className="text-sm">Tooltip variants</p>

					{VARIANTS.map((variant) => (
						<div key={variant} className="flex flex-wrap items-center gap-md">
							<p className="text-sm uppercase">{variant}</p>
							{COLORS.map((color) => (
								<Tooltip key={color} color={color} variant={variant} showArrow content={`${color} tooltip`}>
									<Button variant={variant} color={color as any} className="capitalize">
										{color}
									</Button>
								</Tooltip>
							))}
						</div>
					))}
				</div>
			</ThemePair>
			{/* Position/align grid with arrow + various offsets (solid surface) */}
			<div className="grid grid-cols-4 gap-md">
				<div className="col-span-4 flex flex-col gap-sm">
					<div className="flex items-center justify-between">
						<p className="text-sm">Tooltip positions & alignment</p>
						<p className="text-sm">side / align — with arrow</p>
					</div>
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
		</Section>
	);
}
