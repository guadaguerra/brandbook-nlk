"use client";
import { Button } from "@/components/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTrigger, type DialogSize, type DialogVariant } from "@/components/dialog";
import { ColorUI } from "@/types/ui";
import { useState } from "react";
import { Example, Section } from "./common";

const SAMPLE_BODY =
	"El cuerpo scrollea dentro del Body mientras el Header y el Footer quedan fijos. Este texto ocupa varias líneas para evidenciar el ancho real del panel según el tamaño y variante elegidos.";

const BACKDROP_COLORS: ColorUI[] = ["primary", "danger", "success"];

// Dialog con trigger (uncontrolled abre, controlled cierra desde el footer).
function TriggerDialog({
	label,
	variant,
	size,
	backdropBlur,
	color,
}: {
	label: string;
	variant?: DialogVariant;
	size?: DialogSize;
	backdropBlur?: boolean;
	color?: ColorUI;
}) {
	const [open, setOpen] = useState(false);
	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger>
				<Button variant="outline" color="secondary">
					{label}
				</Button>
			</DialogTrigger>
			<DialogContent variant={variant} size={size} backdropBlur={backdropBlur} color={color}>
				<DialogHeader title={`Dialog · ${label}`} description={`variant="${variant ?? "solid"}" · size="${size ?? "md"}"${color ? ` · backdrop color="${color}"` : ""}`} />
				<DialogBody>
					<p className="text-body leading-relaxed text-foreground/80">{SAMPLE_BODY}</p>
				</DialogBody>
				<DialogFooter>
					<Button variant="outline" color="secondary" onClick={() => setOpen(false)}>
						Cancel
					</Button>
					<Button color="primary" onClick={() => setOpen(false)}>
						Confirm
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

// Celda temada: el portal apunta a este subtree (data-theme), así el popup hereda los tokens
// del tema pese a renderizarse fixed sobre el viewport.
function ThemedDialogCell({ theme }: { theme: "light" | "dark" }) {
	const [open, setOpen] = useState(false);
	const [container, setContainer] = useState<HTMLElement | null>(null);
	return (
		<div ref={setContainer} data-theme={theme} className="rounded-lg border border-divider bg-base p-lg text-foreground">
			<p className="mb-md text-label font-medium capitalize text-foreground/60">{theme}</p>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogTrigger>
					<Button variant="outline" color="secondary">
						Open dialog ({theme})
					</Button>
				</DialogTrigger>
				<DialogContent container={container} variant="glass" size="sm">
					<DialogHeader title={`Theme · ${theme}`} description="El popup se portalea a esta celda con data-theme y hereda sus tokens de color." />
					<DialogBody>
						<p className="text-body leading-relaxed text-foreground/80">{SAMPLE_BODY}</p>
					</DialogBody>
					<DialogFooter>
						<Button variant="outline" color="secondary" onClick={() => setOpen(false)}>
							Cancel
						</Button>
						<Button color="primary" onClick={() => setOpen(false)}>
							Confirm
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}

// Dialog sin trigger: abierto/cerrado por completo vía open + onOpenChange (lógica externa).
function ControlledDialog() {
	const [open, setOpen] = useState(false);
	return (
		<>
			<Button color="primary" variant="soft" onClick={() => setOpen(true)}>
				Open sin trigger (controlled)
			</Button>
			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent variant="glass" size="md">
					<DialogHeader
						title="Controlled dialog"
						description="Sin DialogTrigger — se abre desde open/onOpenChange. Útil para disparar el modal desde efectos, respuestas de red o cualquier estado externo."
					/>
					<DialogBody>
						<p className="text-body leading-relaxed text-foreground/80">{SAMPLE_BODY}</p>
					</DialogBody>
					<DialogFooter>
						<Button variant="outline" color="secondary" onClick={() => setOpen(false)}>
							Close
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}

export function DialogSection() {
	return (
		<Section title="Dialog">
			<Example title="Variantes" description="Superficie del DialogContent: solid · soft · outline · glass (con backdropBlur). El panel permanece neutro en las 4 (D-03).">
				<div className="flex flex-wrap gap-md">
					<TriggerDialog label="Solid" variant="solid" />
					<TriggerDialog label="Soft" variant="soft" />
					<TriggerDialog label="Outline" variant="outline" />
					<TriggerDialog label="Glass" variant="glass" backdropBlur />
				</div>
			</Example>

			<Example
				title="Backdrop tinteado + backdropBlur (D-05/D-06)"
				description="La prop color tiñe SOLO el scrim; backdropBlur es ortogonal — el panel siempre queda neutro."
			>
				<div className="flex flex-wrap gap-md">
					{BACKDROP_COLORS.map((color) => (
						<TriggerDialog key={color} label={`color="${color}"`} color={color} />
					))}
					{BACKDROP_COLORS.map((color) => (
						<TriggerDialog key={`${color}-blur`} label={`color="${color}" + blur`} color={color} backdropBlur />
					))}
				</div>
			</Example>

			<Example title="Tamaños" description="Ancho del contenedor: xs · sm · md · lg · xl · full.">
				<div className="flex flex-wrap gap-md">
					<TriggerDialog label="xs" size="xs" />
					<TriggerDialog label="sm" size="sm" />
					<TriggerDialog label="md" size="md" />
					<TriggerDialog label="lg" size="lg" />
					<TriggerDialog label="xl" size="xl" />
					<TriggerDialog label="full" size="full" />
				</div>
			</Example>

			<Example title="Trigger vs controlled" description="Abierto por DialogTrigger (uncontrolled) o por open / onOpenChange (controlado desde estado externo).">
				<div className="flex flex-wrap items-center gap-md">
					<TriggerDialog label="Con trigger" />
					<ControlledDialog />
				</div>
			</Example>

			<Example
				title="Theme — light vs dark (portal teñido)"
				description="El popup se portalea a la celda con data-theme y hereda sus tokens pese a renderizarse fixed sobre el viewport."
			>
				<div className="grid gap-md sm:grid-cols-2">
					<ThemedDialogCell theme="light" />
					<ThemedDialogCell theme="dark" />
				</div>
			</Example>

			<p className="text-label text-foreground/60">
				Cada dialog: Tab cicla adentro (focus-trap), ESC cierra, click en el backdrop cierra, el foco vuelve al disparador. El botón X vive en DialogContent; el footer
				cierra vía estado controlado.
			</p>
		</Section>
	);
}
