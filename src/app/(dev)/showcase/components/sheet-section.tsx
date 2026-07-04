"use client";
import { Button } from "@/components/button";
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTrigger, type SheetSide, type SheetSize, type SheetVariant } from "@/components/sheet";
import { useState } from "react";
import { Section } from "./common";

const SAMPLE_BODY =
	"El cuerpo scrollea dentro del Body mientras el Header y el Footer quedan fijos. Este texto ocupa varias líneas para evidenciar el ancho/alto real del panel según el lado, tamaño y variante elegidos.";

function GroupLabel({ children }: { children: React.ReactNode }) {
	return <p className="mb-sm text-label font-medium text-muted-foreground">{children}</p>;
}

// Sheet con trigger (uncontrolled abre, controlled cierra desde el footer).
function TriggerSheet({ label, variant, size, side, backdropBlur }: { label: string; variant?: SheetVariant; size?: SheetSize; side?: SheetSide; backdropBlur?: boolean }) {
	const [open, setOpen] = useState(false);
	return (
		<Sheet open={open} onOpenChange={setOpen} side={side}>
			<SheetTrigger>
				<Button variant="outline" color="secondary">
					{label}
				</Button>
			</SheetTrigger>
			<SheetContent variant={variant} size={size} backdropBlur={backdropBlur}>
				<SheetHeader title={`Sheet · ${label}`} description={`variant="${variant ?? "solid"}" · size="${size ?? "md"}" · side="${side ?? "right"}"`} />
				<SheetBody>
					<p className="text-body leading-relaxed text-foreground/80">{SAMPLE_BODY}</p>
				</SheetBody>
				<SheetFooter>
					<Button variant="outline" color="secondary" onClick={() => setOpen(false)}>
						Cancel
					</Button>
					<Button color="primary" onClick={() => setOpen(false)}>
						Confirm
					</Button>
				</SheetFooter>
			</SheetContent>
		</Sheet>
	);
}

// Sheet sin trigger: abierto/cerrado por completo vía open + onOpenChange (lógica externa).
function ControlledSheet() {
	const [open, setOpen] = useState(false);
	return (
		<>
			<Button color="primary" variant="soft" onClick={() => setOpen(true)}>
				Open sin trigger (controlled)
			</Button>
			<Sheet open={open} onOpenChange={setOpen} side="right">
				<SheetContent variant="glass" size="md">
					<SheetHeader
						title="Controlled sheet"
						description="Sin SheetTrigger — se abre desde open/onOpenChange. Útil para disparar el panel desde efectos, respuestas de red o cualquier estado externo."
					/>
					<SheetBody>
						<p className="text-body leading-relaxed text-foreground/80">{SAMPLE_BODY}</p>
					</SheetBody>
					<SheetFooter>
						<Button variant="outline" color="secondary" onClick={() => setOpen(false)}>
							Close
						</Button>
					</SheetFooter>
				</SheetContent>
			</Sheet>
		</>
	);
}

// Celda temada: el portal apunta a este subtree (data-theme), así el popup hereda los tokens del tema.
function ThemedSheetCell({ theme }: { theme: "light" | "dark" }) {
	const [open, setOpen] = useState(false);
	const [container, setContainer] = useState<HTMLElement | null>(null);
	return (
		<div ref={setContainer} data-theme={theme} className="rounded-lg border border-divider bg-base p-lg text-foreground">
			<p className="mb-md text-label font-medium capitalize text-muted-foreground">{theme}</p>
			<Sheet open={open} onOpenChange={setOpen}>
				<SheetTrigger>
					<Button variant="outline" color="secondary">
						Open sheet ({theme})
					</Button>
				</SheetTrigger>
				<SheetContent container={container} variant="glass" size="sm">
					<SheetHeader title={`Theme · ${theme}`} description="El popup se portalea a esta celda con data-theme y hereda sus tokens de color." />
					<SheetBody>
						<p className="text-body leading-relaxed text-foreground/80">{SAMPLE_BODY}</p>
					</SheetBody>
					<SheetFooter>
						<Button variant="outline" color="secondary" onClick={() => setOpen(false)}>
							Cancel
						</Button>
						<Button color="primary" onClick={() => setOpen(false)}>
							Confirm
						</Button>
					</SheetFooter>
				</SheetContent>
			</Sheet>
		</div>
	);
}

export function SheetSection() {
	return (
		<Section title="Sheet — variants, sizes, sides, trigger vs controlled">
			<div className="flex flex-col gap-lg">
				<div>
					<GroupLabel>Variants — solid · outline · glass</GroupLabel>
					<div className="flex flex-wrap gap-md">
						<TriggerSheet label="Solid" variant="solid" />
						<TriggerSheet label="Outline" variant="outline" />
						<TriggerSheet label="Glass" variant="glass" backdropBlur />
					</div>
				</div>

				<div>
					<GroupLabel>Sizes — xs · sm · md · lg · xl · full (eje transversal al lado)</GroupLabel>
					<div className="flex flex-wrap gap-md">
						<TriggerSheet label="xs" size="xs" />
						<TriggerSheet label="sm" size="sm" />
						<TriggerSheet label="md" size="md" />
						<TriggerSheet label="lg" size="lg" />
						<TriggerSheet label="xl" size="xl" />
						<TriggerSheet label="full" size="full" />
					</div>
				</div>

				<div>
					<GroupLabel>Sides — left · right · top · bottom</GroupLabel>
					<div className="flex flex-wrap gap-md">
						<TriggerSheet label="left" side="left" />
						<TriggerSheet label="right" side="right" />
						<TriggerSheet label="top" side="top" />
						<TriggerSheet label="bottom" side="bottom" />
					</div>
				</div>

				<div>
					<GroupLabel>Trigger vs controlled (open / onOpenChange)</GroupLabel>
					<div className="flex flex-wrap items-center gap-md">
						<TriggerSheet label="Con trigger" />
						<ControlledSheet />
					</div>
				</div>

				<div>
					<GroupLabel>Theme — light vs dark (portal teñido)</GroupLabel>
					<div className="grid grid-cols-2 gap-md">
						<ThemedSheetCell theme="light" />
						<ThemedSheetCell theme="dark" />
					</div>
				</div>
			</div>
			<p className="mt-md text-label text-muted-foreground">
				Cada sheet: Tab cicla adentro (focus-trap), ESC cierra, click en el backdrop cierra, el foco vuelve al disparador. El botón X vive en SheetContent; el footer cierra
				vía estado controlado.
			</p>
		</Section>
	);
}
