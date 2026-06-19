import { Avatar, AvatarGroup } from "@/components/avatar";
import { AvatarColor } from "@/components/avatar/avatar";
import { Section, ThemePair } from "./common";

const AVATAR_COLORS: AvatarColor[] = ["neutral", "primary", "secondary", "accent", "success", "warning", "danger", "info"];

const AVATAR_VARIANTS = ["solid", "soft", "outline", "glass"] as const;

const AVATAR_SIZES = ["xs", "sm", "md", "lg", "xl"] as const;

const AVATAR_EXAMPLES = [
	["John Doe", "https://i.pravatar.cc/150?img=1"],
	["Jane Smith", "https://i.pravatar.cc/150?img=2"],
	["Alice Johnson", "https://i.pravatar.cc/150?img=3"],
	["Bob Brown", "https://i.pravatar.cc/150?img=4"],
	["Carol Davis", "https://i.pravatar.cc/150?img=5"],
] as const;

const NAMES = ["Alice Smith", "Bob Wilson", "Carol Martinez", "Dan Lee"] as const;

export function AvatarSection() {
	return (
		<Section title="Avatar — colors, variants, sizes (xs..xl), image fallback, AvatarGroup">
			<ThemePair>
				<div className="flex flex-col gap-md">
					{/* Colors and variants */}
					<div className="flex flex-col gap-sm">
						<span className="text-label text-xs capitalize">Colors and variants:</span>
						<table>
							<thead>
								<tr>
									<th className="text-left text-sm font-semibold capitalize">Colors/Variants</th>
									{AVATAR_VARIANTS.map((variant) => (
										<th className="text-center text-sm font-semibold capitalize" key={variant}>
											{variant}
										</th>
									))}
								</tr>
							</thead>
							<tbody>
								{AVATAR_COLORS.map((color) => (
									<tr key={color}>
										<td className="text-left text-sm font-semibold capitalize">{color}</td>
										{AVATAR_VARIANTS.map((variant) => (
											<td key={variant} className="text-center py-1">
												<Avatar alt={color} key={color} variant={variant} color={color} />
											</td>
										))}
									</tr>
								))}
							</tbody>
						</table>
					</div>

					<div className="flex flex-col gap-sm">
						<span className="text-label text-xs capitalize">Sizing:</span>

						<div className="flex items-end gap-md">
							{AVATAR_SIZES.map((size) => (
								<Avatar key={size} alt={size.split("").join(" ")} size={size} />
							))}
						</div>
					</div>

					<div className="flex flex-col gap-sm">
						<span className="text-label text-xs capitalize">Avatar group:</span>

						<AvatarGroup>
							{AVATAR_EXAMPLES.map((example) => (
								<Avatar alt={example[0]} name={example[0]} src={example[1]} size="md" />
							))}
						</AvatarGroup>
					</div>
				</div>
			</ThemePair>
		</Section>
	);
}
