"use client";
import { Button } from "@/components/button";
import {
	Dropdown,
	DropdownCheckboxItem,
	DropdownContent,
	DropdownGroup,
	DropdownItem,
	DropdownLinkItem,
	DropdownRadioGroup,
	DropdownRadioItem,
	DropdownSeparator,
	DropdownSubmenu,
	DropdownSubmenuTrigger,
	DropdownTrigger,
	type DropdownVariant,
} from "@/components/dropdown";
import { ColorUI } from "@/types/ui";
import { Copy, ExternalLink, Pencil, Trash2 } from "lucide-react";
import NextLink from "next/link";
import { useState } from "react";
import { Example, Section } from "./common";

const BACKDROP_COLORS: ColorUI[] = ["primary", "danger", "success"];

type Side = React.ComponentProps<typeof DropdownContent>["side"];
type Align = React.ComponentProps<typeof DropdownContent>["align"];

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

// Scrim opt-in (D-07) -- misma mecánica color/backdropBlur que Dialog/Sheet/Popover (D-05/D-06).
function BackdropMenu({ label, color, backdropBlur }: { label: string; color?: ColorUI; backdropBlur?: boolean }) {
	return (
		<Dropdown>
			<DropdownTrigger>
				<Button variant="outline" color="secondary">
					{label}
				</Button>
			</DropdownTrigger>
			<DropdownContent backdrop color={color} backdropBlur={backdropBlur} showArrow>
				<DropdownItem>Item uno</DropdownItem>
				<DropdownItem>Item dos</DropdownItem>
			</DropdownContent>
		</Dropdown>
	);
}

// DropdownCheckboxItem + DropdownRadioGroup/DropdownRadioItem -- ambos controlados localmente.
function CheckboxRadioMenu() {
	const [bold, setBold] = useState(false);
	const [italic, setItalic] = useState(true);
	const [align, setAlign] = useState("left");

	return (
		<Dropdown>
			<DropdownTrigger>
				<Button variant="outline" color="secondary">
					Formato
				</Button>
			</DropdownTrigger>
			<DropdownContent showArrow>
				<DropdownGroup label="Estilo">
					<DropdownCheckboxItem checked={bold} onCheckedChange={setBold}>
						Negrita
					</DropdownCheckboxItem>
					<DropdownCheckboxItem checked={italic} onCheckedChange={setItalic}>
						Cursiva
					</DropdownCheckboxItem>
				</DropdownGroup>
				<DropdownSeparator />
				<DropdownGroup label="Alineación">
					<DropdownRadioGroup value={align} onValueChange={setAlign}>
						<DropdownRadioItem value="left">Izquierda</DropdownRadioItem>
						<DropdownRadioItem value="center">Centro</DropdownRadioItem>
						<DropdownRadioItem value="right">Derecha</DropdownRadioItem>
					</DropdownRadioGroup>
				</DropdownGroup>
			</DropdownContent>
		</Dropdown>
	);
}

// DropdownSubmenu (Root sin superficie propia) + DropdownSubmenuTrigger, DropdownLinkItem
// (Menu.LinkItem, navegación real) y DropdownItem polimórfico vía as={NextLink}.
function SubmenuAndLinkMenu() {
	return (
		<Dropdown>
			<DropdownTrigger>
				<Button variant="outline" color="secondary">
					Submenú + links
				</Button>
			</DropdownTrigger>
			<DropdownContent showArrow>
				<DropdownItem>
					<Pencil className="size-4" aria-hidden />
					Rename
				</DropdownItem>
				<DropdownSubmenu>
					<DropdownSubmenuTrigger>
						<Copy className="size-4" aria-hidden />
						Exportar como
					</DropdownSubmenuTrigger>
					<DropdownContent showArrow>
						<DropdownItem>PDF</DropdownItem>
						<DropdownItem>PNG</DropdownItem>
						<DropdownItem>SVG</DropdownItem>
					</DropdownContent>
				</DropdownSubmenu>
				<DropdownSeparator />
				<DropdownLinkItem href="/ui">
					<ExternalLink className="size-4" aria-hidden />
					Menu.LinkItem (navegación)
				</DropdownLinkItem>
				<DropdownItem as={NextLink} href="/ui">
					<ExternalLink className="size-4" aria-hidden />
					Item polimórfico (as)
				</DropdownItem>
			</DropdownContent>
		</Dropdown>
	);
}

export function DropdownSection() {
	return (
		<Section title="Dropdown">
			<Example title="Variantes" description="solid · outline · glass, fijado en el root Dropdown (baja por contexto al content).">
				<div className="flex flex-wrap gap-md">
					<VariantMenu variant="solid" />
					<VariantMenu variant="outline" />
					<VariantMenu variant="glass" />
				</div>
			</Example>

			<Example title="Placement" description="side + align heredados del Positioner.">
				<div className="flex flex-wrap gap-md">
					<PlacementMenu side="top" />
					<PlacementMenu side="right" />
					<PlacementMenu side="bottom" />
					<PlacementMenu side="left" />
					<PlacementMenu side="bottom" align="start" />
					<PlacementMenu side="bottom" align="end" />
				</div>
			</Example>

			<Example title="Item colors" description="Cada item define su propio color; el segundo menú overridea la variant directo en el content pese al default del root.">
				<div className="flex flex-wrap gap-md">
					<Dropdown>
						<DropdownTrigger>
							<Button variant="soft">Colored items</Button>
						</DropdownTrigger>
						<DropdownContent>
							<DropdownItem color="default">Default</DropdownItem>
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
			</Example>

			<Example title="Backdrop opt-in (D-07/D-05/D-06)" description="backdrop=false por default; al activarlo, color tiñe SOLO el scrim y backdropBlur es ortogonal.">
				<div className="flex flex-wrap gap-md">
					<BackdropMenu label="Sin backdrop" />
					{BACKDROP_COLORS.map((color) => (
						<BackdropMenu key={color} label={`backdrop color="${color}"`} color={color} />
					))}
					{BACKDROP_COLORS.map((color) => (
						<BackdropMenu key={`${color}-blur`} label={`color="${color}" + blur`} color={color} backdropBlur />
					))}
				</div>
			</Example>

			<Example title="Checkbox + Radio items" description="DropdownCheckboxItem (+Indicator) y DropdownRadioGroup/DropdownRadioItem (+Indicator) -- AUDIT §5.1.">
				<div className="flex flex-wrap gap-md">
					<CheckboxRadioMenu />
				</div>
			</Example>

			<Example title="Submenu + link items" description="DropdownSubmenu/DropdownSubmenuTrigger anidados, DropdownLinkItem (Menu.LinkItem) y DropdownItem polimórfico vía as (nunca render en la API pública).">
				<div className="flex flex-wrap gap-md">
					<SubmenuAndLinkMenu />
				</div>
			</Example>
		</Section>
	);
}
