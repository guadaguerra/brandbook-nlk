"use client";
import { Button } from "@/components/button";
import { Popover, PopoverContent, PopoverTrigger, type PopoverVariant } from "@/components/popover";
import { ColorUI } from "@/types/ui";
import { useState } from "react";
import { Example, Section } from "./common";

type Side = "top" | "right" | "bottom" | "left";

const BACKDROP_COLORS: ColorUI[] = ["primary", "danger", "success"];

// Popover con trigger; posicionamiento estilo Tooltip (side/align/offset heredados del Positioner).
function TriggerPopover({
	label,
	variant,
	side,
	showArrow = true,
	showClose,
	backdrop,
	color,
	backdropBlur,
}: {
	label: string;
	variant?: PopoverVariant;
	side?: Side;
	showArrow?: boolean;
	showClose?: boolean;
	backdrop?: boolean;
	color?: ColorUI;
	backdropBlur?: boolean;
}) {
	return (
		<Popover>
			<PopoverTrigger>
				<Button variant="outline" color="secondary">
					{label}
				</Button>
			</PopoverTrigger>
			<PopoverContent
				variant={variant}
				side={side}
				showArrow={showArrow}
				showClose={showClose}
				backdrop={backdrop}
				color={color}
				backdropBlur={backdropBlur}
				title="Popover title"
				description="Anclado al trigger. ESC y click-outside lo cierran."
			>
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
			<p className="mb-md text-label font-medium capitalize text-foreground/60">{theme}</p>
			<TriggerPopover label={`Open (${theme})`} variant="glass" />
		</div>
	);
}

export function PopoverSection() {
	return (
		<Section title="Popover">
			<Example title="Variantes" description="solid · soft · outline · glass. El panel nunca gana color (D-03), soft completa la matriz de 4.">
				<div className="flex flex-wrap gap-md">
					<TriggerPopover label="Solid" variant="solid" />
					<TriggerPopover label="Soft" variant="soft" />
					<TriggerPopover label="Outline" variant="outline" />
					<TriggerPopover label="Glass" variant="glass" />
				</div>
			</Example>

			<Example title="Backdrop opt-in + backdropBlur (D-07/D-05/D-06)" description="backdrop=false por default; al activarlo, color tiñe SOLO el scrim y backdropBlur es ortogonal.">
				<div className="flex flex-wrap gap-md">
					<TriggerPopover label="Sin backdrop" showClose />
					{BACKDROP_COLORS.map((color) => (
						<TriggerPopover key={color} label={`backdrop color="${color}"`} backdrop color={color} showClose />
					))}
					{BACKDROP_COLORS.map((color) => (
						<TriggerPopover key={`${color}-blur`} label={`color="${color}" + blur`} backdrop color={color} backdropBlur showClose />
					))}
				</div>
			</Example>

			<Example title="Sides" description="top · right · bottom · left (heredados del Positioner).">
				<div className="flex flex-wrap gap-md">
					<TriggerPopover label="top" side="top" />
					<TriggerPopover label="right" side="right" />
					<TriggerPopover label="bottom" side="bottom" />
					<TriggerPopover label="left" side="left" />
				</div>
			</Example>

			<Example title="Arrow + close" description="showArrow · showClose.">
				<div className="flex flex-wrap gap-md">
					<TriggerPopover label="Sin arrow" showArrow={false} />
					<TriggerPopover label="Con arrow" showArrow />
					<TriggerPopover label="Con close" showArrow showClose />
				</div>
			</Example>

			<Example title="Trigger vs controlled" description="Abierto por PopoverTrigger (uncontrolled) o por open / onOpenChange (controlado desde estado externo).">
				<div className="flex flex-wrap items-center gap-md">
					<TriggerPopover label="Con trigger" />
					<ControlledPopover />
				</div>
			</Example>

			<Example
				title="Theme — light vs dark (portal auto-teñido)"
				description="El popup se portalea a body y hereda el tema del trigger automáticamente pese a renderizarse fixed sobre el viewport."
			>
				<div className="grid grid-cols-2 gap-md">
					<ThemedPopoverCell theme="light" />
					<ThemedPopoverCell theme="dark" />
				</div>
			</Example>

			<p className="text-label text-foreground/60">
				Anclado al trigger vía Positioner (side/align/offset), con flecha opcional. ESC y click-outside lo cierran, el foco vuelve al disparador.
			</p>
		</Section>
	);
}
