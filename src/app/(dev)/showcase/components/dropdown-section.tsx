import { Button } from "@/components/button";
import { Dropdown, DropdownContent, DropdownGroup, DropdownItem, DropdownSeparator, DropdownTrigger, type DropdownVariant } from "@/components/dropdown";
import { Menu } from "@base-ui/react/menu";
import { Copy, Pencil, Trash2 } from "lucide-react";
import { Section } from "./common";

type Side = React.ComponentProps<typeof Menu.Positioner>["side"];
type Align = React.ComponentProps<typeof Menu.Positioner>["align"];

function GroupLabel({ children }: { children: React.ReactNode }) {
	return <p className="mb-sm text-label font-medium text-muted-foreground">{children}</p>;
}

// Placement heredado del Positioner: side (top/right/bottom/left) + align (start/center/end).
function PlacementMenu({ side, align }: { side?: Side; align?: Align }) {
	return (
		<Dropdown>
			<DropdownTrigger>
				<Button variant="outline" color="secondary">
					{side ?? "bottom"}/{align ?? "center"}
				</Button>
			</DropdownTrigger>
			<DropdownContent side={side} align={align} showArrow>
				<DropdownItem>Item uno</DropdownItem>
				<DropdownItem>Item dos</DropdownItem>
				<DropdownItem>Item tres</DropdownItem>
			</DropdownContent>
		</Dropdown>
	);
}

// variant fijado en el root <Dropdown> (baja por contexto al content).
function VariantMenu({ variant }: { variant: DropdownVariant }) {
	return (
		<Dropdown variant={variant}>
			<DropdownTrigger>
				<Button variant="outline" color="secondary">
					{variant}
				</Button>
			</DropdownTrigger>
			<DropdownContent showArrow>
				<DropdownGroup label="Edit">
					<DropdownItem>
						<Pencil className="size-4" aria-hidden />
						Rename
					</DropdownItem>
					<DropdownItem>
						<Copy className="size-4" aria-hidden />
						Duplicate
					</DropdownItem>
				</DropdownGroup>
				<DropdownSeparator />
				<DropdownItem color="danger">
					<Trash2 className="size-4" aria-hidden />
					Delete
				</DropdownItem>
			</DropdownContent>
		</Dropdown>
	);
}

export function DropdownSection() {
	return (
		<Section title="Menu / Dropdown — variants (root/content) + item colors">
			<div className="flex flex-col gap-lg">
				<div>
					<GroupLabel>Variants — solid · outline · glass (fijado en el root Dropdown)</GroupLabel>
					<div className="flex flex-wrap gap-md">
						<VariantMenu variant="solid" />
						<VariantMenu variant="outline" />
						<VariantMenu variant="glass" />
					</div>
				</div>

				<div>
					<GroupLabel>Placement — side + align (heredados del Positioner)</GroupLabel>
					<div className="flex flex-wrap gap-md">
						<PlacementMenu side="top" />
						<PlacementMenu side="right" />
						<PlacementMenu side="bottom" />
						<PlacementMenu side="left" />
						<PlacementMenu side="bottom" align="start" />
						<PlacementMenu side="bottom" align="end" />
					</div>
				</div>

				<div>
					<GroupLabel>Item colors — cada item define su color</GroupLabel>
					<div className="flex flex-wrap gap-md">
						<Dropdown>
							<DropdownTrigger>
								<Button variant="soft">Colored items</Button>
							</DropdownTrigger>
							<DropdownContent>
								<DropdownItem color="neutral">Neutral</DropdownItem>
								<DropdownItem color="primary">Primary</DropdownItem>
								<DropdownItem color="success">Success</DropdownItem>
								<DropdownItem color="warning">Warning</DropdownItem>
								<DropdownItem color="info">Info</DropdownItem>
								<DropdownSeparator />
								<DropdownItem color="danger">
									<Trash2 className="size-4" aria-hidden />
									Delete
								</DropdownItem>
							</DropdownContent>
						</Dropdown>

						{/* variant override directo en el content, pese al default del root */}
						<Dropdown>
							<DropdownTrigger>
								<Button variant="soft" color="primary">
									Override en content
								</Button>
							</DropdownTrigger>
							<DropdownContent variant="glass">
								<DropdownItem>Item</DropdownItem>
								<DropdownItem color="success">Confirmar</DropdownItem>
								<DropdownItem color="danger">Eliminar</DropdownItem>
							</DropdownContent>
						</Dropdown>
					</div>
				</div>
			</div>
		</Section>
	);
}
