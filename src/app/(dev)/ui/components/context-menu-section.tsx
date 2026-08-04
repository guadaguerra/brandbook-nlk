"use client";
import {
	ContextMenu,
	ContextMenuCheckboxItem,
	ContextMenuContent,
	ContextMenuGroup,
	ContextMenuItem,
	ContextMenuLinkItem,
	ContextMenuRadioGroup,
	ContextMenuRadioItem,
	ContextMenuSeparator,
	ContextMenuSubmenu,
	ContextMenuSubmenuTrigger,
	ContextMenuTrigger,
} from "@/components/context-menu";
import { DropdownVariant } from "@/components/dropdown";
import { Copy, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Example, Section } from "./common";

// Área de demo -- right-click (o long-press en touch) dispara el menú en el punto del cursor
// (D-14). ContextMenuContent va como sibling del trigger (Portal se monta afuera igual), mismo
// patrón compositivo que Dropdown/DropdownContent.
function VariantExample({ variant }: { variant: DropdownVariant }) {
	const [bold, setBold] = useState(false);
	const [align, setAlign] = useState("left");

	return (
		<ContextMenu>
			<ContextMenuTrigger className="flex h-32 w-64 select-none items-center justify-center rounded-lg border border-dashed border-divider bg-surface text-label text-foreground/60">
				Click derecho acá ({variant})
			</ContextMenuTrigger>
			<ContextMenuContent variant={variant} showArrow>
				<ContextMenuGroup label="Editar">
					<ContextMenuItem>
						<Pencil className="size-4" aria-hidden />
						Renombrar
					</ContextMenuItem>
					<ContextMenuItem>
						<Copy className="size-4" aria-hidden />
						Duplicar
					</ContextMenuItem>
				</ContextMenuGroup>
				<ContextMenuSeparator />
				<ContextMenuCheckboxItem checked={bold} onCheckedChange={setBold}>
					Negrita
				</ContextMenuCheckboxItem>
				<ContextMenuRadioGroup value={align} onValueChange={setAlign}>
					<ContextMenuRadioItem value="left">Izquierda</ContextMenuRadioItem>
					<ContextMenuRadioItem value="center">Centro</ContextMenuRadioItem>
				</ContextMenuRadioGroup>
				<ContextMenuSeparator />
				<ContextMenuSubmenu>
					<ContextMenuSubmenuTrigger>
						<ExternalLink className="size-4" aria-hidden />
						Exportar como
					</ContextMenuSubmenuTrigger>
					<ContextMenuContent variant={variant} showArrow>
						<ContextMenuItem>PDF</ContextMenuItem>
						<ContextMenuItem>PNG</ContextMenuItem>
					</ContextMenuContent>
				</ContextMenuSubmenu>
				<ContextMenuLinkItem href="/ui">
					<ExternalLink className="size-4" aria-hidden />
					Ir a /ui
				</ContextMenuLinkItem>
				<ContextMenuSeparator />
				<ContextMenuItem color="danger">
					<Trash2 className="size-4" aria-hidden />
					Eliminar
				</ContextMenuItem>
			</ContextMenuContent>
		</ContextMenu>
	);
}

export function ContextMenuSection() {
	return (
		<Section title="ContextMenu">
			<Example
				title="Variantes"
				description="solid · outline · glass, mismo eje visual que Dropdown (D-14). Click derecho (o long-press en touch) sobre cada área para abrir el menú en el punto del cursor."
			>
				<div className="flex flex-wrap gap-md">
					<VariantExample variant="solid" />
					<VariantExample variant="outline" />
					<VariantExample variant="glass" />
				</div>
			</Example>
		</Section>
	);
}
