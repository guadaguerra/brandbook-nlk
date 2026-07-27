"use client";
import {
	AlertDialog,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogTitle,
	AlertDialogTrigger,
	type AlertDialogSize,
	type AlertDialogVariant,
} from "@/components/alert-dialog";
import { Button } from "@/components/button";
import { ColorUI } from "@/types/ui";
import { useState } from "react";
import { Example, Section } from "./common";

const SAMPLE_DESCRIPTION = "Esta acción no se puede deshacer. Confirmá o cancelá explícitamente — click-outside y ESC están bloqueados (D-14).";

const BACKDROP_COLORS: ColorUI[] = ["primary", "danger", "success"];

// AlertDialog con trigger — no-descartable: la única salida es un botón de acción del footer.
function TriggerAlertDialog({
	label,
	variant,
	size,
	backdropBlur,
	color,
}: {
	label: string;
	variant?: AlertDialogVariant;
	size?: AlertDialogSize;
	backdropBlur?: boolean;
	color?: ColorUI;
}) {
	const [open, setOpen] = useState(false);
	return (
		<AlertDialog open={open} onOpenChange={setOpen}>
			<AlertDialogTrigger>
				<Button variant="outline" color="secondary">
					{label}
				</Button>
			</AlertDialogTrigger>
			<AlertDialogContent variant={variant} size={size} backdropBlur={backdropBlur} color={color}>
				<div className="flex flex-col gap-xs p-lg">
					<AlertDialogTitle>{`AlertDialog · ${label}`}</AlertDialogTitle>
					<AlertDialogDescription>{SAMPLE_DESCRIPTION}</AlertDialogDescription>
				</div>
				<AlertDialogFooter>
					<Button variant="outline" color="secondary" onClick={() => setOpen(false)}>
						Cancel
					</Button>
					<Button color="danger" onClick={() => setOpen(false)}>
						Delete
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}

export function AlertDialogSection() {
	return (
		<Section title="AlertDialog">
			<Example title="Variantes" description="Superficie del AlertDialogContent: solid · soft · outline · glass (con backdropBlur). El panel permanece neutro en las 4 (D-03).">
				<div className="flex flex-wrap gap-md">
					<TriggerAlertDialog label="Solid" variant="solid" />
					<TriggerAlertDialog label="Soft" variant="soft" />
					<TriggerAlertDialog label="Outline" variant="outline" />
					<TriggerAlertDialog label="Glass" variant="glass" backdropBlur />
				</div>
			</Example>

			<Example
				title="Backdrop tinteado + backdropBlur (D-05/D-06)"
				description="La prop color tiñe SOLO el scrim; backdropBlur es ortogonal — el panel siempre queda neutro. Misma mecánica que Dialog."
			>
				<div className="flex flex-wrap gap-md">
					{BACKDROP_COLORS.map((color) => (
						<TriggerAlertDialog key={color} label={`color="${color}"`} color={color} />
					))}
					{BACKDROP_COLORS.map((color) => (
						<TriggerAlertDialog key={`${color}-blur`} label={`color="${color}" + blur`} color={color} backdropBlur />
					))}
				</div>
			</Example>

			<Example title="Tamaños" description="Ancho del contenedor: xs · sm · md · lg · xl · full — mismos tokens --container-modal-* que Dialog/Sheet (D-12).">
				<div className="flex flex-wrap gap-md">
					<TriggerAlertDialog label="xs" size="xs" />
					<TriggerAlertDialog label="sm" size="sm" />
					<TriggerAlertDialog label="md" size="md" />
					<TriggerAlertDialog label="lg" size="lg" />
					<TriggerAlertDialog label="xl" size="xl" />
					<TriggerAlertDialog label="full" size="full" />
				</div>
			</Example>

			<p className="text-label text-foreground/60">
				A diferencia de Dialog: sin botón X, sin click-outside, sin ESC (D-14). Base UI bloquea el dismiss no intencional internamente — la única salida es un botón
				de acción explícito en AlertDialogFooter.
			</p>
		</Section>
	);
}
