"use client";
import { Button } from "@/components/button";
import { Card, CardContent } from "@/components/card";
import { Input, useFormArray, type ControlStore, type FormArrayStore, type FormObjectStore } from "@/modules/forms";
import { useTranslations } from "next-intl";
import { z } from "zod";
import { useStore } from "zustand";
import { Section } from "./common";
import { ExperienceItem, ExperienceList } from "./experience-demo.validator";

// Valor runtime (output de Zod, campos resueltos) que consumen `initial`/`push` del array.
type ExperienceValue = z.infer<typeof ExperienceItem>;

const fieldClass =
	"w-full rounded-md border border-divider bg-base px-md py-sm text-body text-foreground placeholder:text-foreground/40 focus-visible:outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary";

const INITIAL: ExperienceValue[] = [
	{ company: "Acme Corp", role: "Frontend Dev", period: { from: "2020", to: "2022" }, skills: ["typescript", "react"] },
	{ company: "Globex", role: "Tech Lead", period: { from: "2022", to: "2024" }, skills: ["node"] },
];

const EMPTY_ITEM: ExperienceValue = { company: "", role: "", period: { from: "", to: "" }, skills: [] };

/** Error inline mínimo para el caso standalone (sin `<Form>`/`FieldError` de contexto). */
function Err({ store }: { store: ControlStore }) {
	const t = useTranslations();
	const error = useStore(store, (s) => s.error);
	const touched = useStore(store, (s) => s.isTouched);
	if (!error || !touched) return null;
	return <span className="text-label text-danger">{t(error.key)}</span>;
}

function ExperienceRow({
	store,
	index,
	count,
	onMove,
	onRemove,
}: {
	store: FormObjectStore<ExperienceItem>;
	index: number;
	count: number;
	onMove: (from: number, to: number) => void;
	onRemove: (index: number) => void;
}) {
	const item = useStore(store);
	// Sub-stores anidados del item (D-36): un objeto (period) y un array (skills).
	const period = useStore(item.controls.period as FormObjectStore<ExperienceItem["period"]>);
	const skills = useStore(item.controls.skills as FormArrayStore<string>);

	return (
		<div className="flex flex-col gap-xs rounded-md border border-divider p-md">
			<div className="flex items-center justify-between">
				<span className="text-label text-foreground/70">#{index + 1}</span>
				<div className="flex gap-2xs">
					<Button type="button" variant="soft" disabled={index === 0} onClick={() => onMove(index, index - 1)} aria-label="Move up">
						↑
					</Button>
					<Button type="button" variant="soft" disabled={index === count - 1} onClick={() => onMove(index, index + 1)} aria-label="Move down">
						↓
					</Button>
					<Button type="button" color="danger" variant="soft" onClick={() => onRemove(index)}>
						Remove
					</Button>
				</div>
			</div>

			<Input control={item.controls.company as ControlStore} placeholder="Company" className={fieldClass} />
			<Err store={item.controls.company as ControlStore} />
			<Input control={item.controls.role as ControlStore} placeholder="Role" className={fieldClass} />
			<Err store={item.controls.role as ControlStore} />

			<div className="flex gap-2xs">
				<div className="flex flex-1 flex-col gap-2xs">
					<Input control={period.controls.from as ControlStore} placeholder="From (nested object)" className={fieldClass} />
					<Err store={period.controls.from as ControlStore} />
				</div>
				<div className="flex flex-1 flex-col gap-2xl">
					<Input control={period.controls.to as ControlStore} placeholder="To" className={fieldClass} />
				</div>
			</div>

			<span className="text-label text-foreground/70">Skills (nested array)</span>
			{skills.controls.map((skillStore, j) => (
				<div key={j} className="flex items-start gap-2xs">
					<div className="flex flex-1 flex-col gap-2xs">
						<Input control={skillStore as ControlStore} placeholder={`skill ${j + 1}`} className={fieldClass} />
						<Err store={skillStore as ControlStore} />
					</div>
					<Button type="button" color="danger" variant="soft" onClick={() => skills.remove(j)}>
						×
					</Button>
				</div>
			))}
			<Button type="button" variant="soft" onClick={() => skills.push("")}>
				+ skill
			</Button>
		</div>
	);
}

export function ExperienceSection() {
	const list = useFormArray(ExperienceList, { initial: INITIAL });

	return (
		<Section title="Array de objetos + ordenamiento + anidamiento (useFormArray — D-36)">
			<Card>
				<CardContent className="flex flex-col gap-md pt-lg">
					<p className="text-label text-foreground/70">
						<code>useFormArray(z.array(z.object(...)))</code>: cada item es un objeto que a su vez anida un objeto (<code>period</code>) y un array (<code>skills</code>
						) — 3 niveles. Los botones ↑/↓ reordenan via <code>list.move(from, to)</code>; cada item y skill se agrega/quita dinámicamente.
					</p>
					{list.controls.map((store, i) => (
						<ExperienceRow key={i} store={store as FormObjectStore<ExperienceItem>} index={i} count={list.length} onMove={list.move} onRemove={list.remove} />
					))}
					<Button type="button" onClick={() => list.push(EMPTY_ITEM)}>
						+ Add experience
					</Button>
				</CardContent>
			</Card>
		</Section>
	);
}
