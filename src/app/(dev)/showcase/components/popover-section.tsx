"use client";
import { Button } from "@/components/button";
import { Popover, PopoverContent, PopoverTrigger, type PopoverVariant } from "@/components/popover";
import { useState } from "react";
import { Section } from "./common";

type Side = "top" | "right" | "bottom" | "left";

function GroupLabel({ children }: { children: React.ReactNode }) {
	return <p className="mb-sm text-label font-medium text-muted-foreground">{children}</p>;
}

// Popover con trigger; posicionamiento estilo Tooltip (side/align/offset heredados del Positioner).
function TriggerPopover({ label, variant, side, showArrow = true, showClose }: { label: string; variant?: PopoverVariant; side?: Side; showArrow?: boolean; showClose?: boolean }) {
	return (
		<Popover>
			<PopoverTrigger>
				<Button variant="outline" color="secondary">
					{label}
				</Button>
			</PopoverTrigger>
			<PopoverContent variant={variant} side={side} showArrow={showArrow} showClose={showClose} title="Popover title" description="Anclado al trigger. ESC y click-outside lo cierran.">
				<p className="text-label leading-relaxed text-foreground/80">Cuerpo libre del popover: cualquier contenido va como children debajo del título y la descripción.</p>
			</PopoverContent>
		</Popover>
	);
}

// Popover sin trigger: abierto/cerrado por completo vía open + onOpenChange (lógica externa).
function ControlledPopover() {
	const [open, setOpen] = useState(false);
	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger>
				<Button color="primary" variant="soft">
					Controlled ({open ? "open" : "closed"})
				</Button>
			</PopoverTrigger>
			<PopoverContent variant="glass" showArrow showClose title="Controlled popover" description="open/onOpenChange gobernado por el consumidor.">
				<Button color="primary" onClick={() => setOpen(false)}>
					Cerrar desde el cuerpo
				</Button>
			</PopoverContent>
		</Popover>
	);
}

// Celda temada: el popup se portalea a <body> pero el root espeja el data-theme del trigger (auto).
function ThemedPopoverCell({ theme }: { theme: "light" | "dark" }) {
	return (
		<div data-theme={theme} className="rounded-lg border border-divider bg-base p-lg text-foreground">
			<p className="mb-md text-label font-medium capitalize text-muted-foreground">{theme}</p>
			<TriggerPopover label={`Open (${theme})`} variant="glass" />
		</div>
	);
}

export function PopoverSection() {
	return (
		<Section title="Popover — variants, sides, arrow, trigger vs controlled">
			<div className="flex flex-col gap-lg">
				<div>
					<GroupLabel>Variants — solid · outline · glass</GroupLabel>
					<div className="flex flex-wrap gap-md">
						<TriggerPopover label="Solid" variant="solid" />
						<TriggerPopover label="Outline" variant="outline" />
						<TriggerPopover label="Glass" variant="glass" />
					</div>
				</div>

				<div>
					<GroupLabel>Sides — top · right · bottom · left</GroupLabel>
					<div className="flex flex-wrap gap-md">
						<TriggerPopover label="top" side="top" />
						<TriggerPopover label="right" side="right" />
						<TriggerPopover label="bottom" side="bottom" />
						<TriggerPopover label="left" side="left" />
					</div>
				</div>

				<div>
					<GroupLabel>Arrow + close — showArrow · showClose</GroupLabel>
					<div className="flex flex-wrap gap-md">
						<TriggerPopover label="Sin arrow" showArrow={false} />
						<TriggerPopover label="Con arrow" showArrow />
						<TriggerPopover label="Con close" showArrow showClose />
					</div>
				</div>

				<div>
					<GroupLabel>Trigger vs controlled (open / onOpenChange)</GroupLabel>
					<div className="flex flex-wrap items-center gap-md">
						<TriggerPopover label="Con trigger" />
						<ControlledPopover />
					</div>
				</div>

				<div>
					<GroupLabel>Theme — light vs dark (portal auto-teñido)</GroupLabel>
					<div className="grid grid-cols-2 gap-md">
						<ThemedPopoverCell theme="light" />
						<ThemedPopoverCell theme="dark" />
					</div>
				</div>
			</div>
			<p className="mt-md text-label text-muted-foreground">
				Anclado al trigger vía Positioner (side/align/offset), con flecha opcional. ESC y click-outside lo cierran, el foco vuelve al disparador. El popup se portalea a body y
				hereda el tema del trigger automáticamente.
			</p>
		</Section>
	);
}
