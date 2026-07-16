"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Button } from "@/components/button";
import { Card, CardContent } from "@/components/card";
import { FieldError } from "@/components/forms";
import { Input, useFormArray, type FormArrayStore, type FormObjectStore } from "@/modules/forms";
import { z } from "zod";
import { useStore } from "zustand";
import { ExperienceItem, ExperienceList } from "./experience-demo.validator";

// Valor runtime (output de Zod, campos resueltos) que consumen `.default()`/`push` del array.
type ExperienceValue = z.infer<typeof ExperienceItem>;

const fieldClass =
	"w-full rounded-md border border-divider bg-base px-md py-sm text-body text-foreground placeholder:text-foreground/40 focus-visible:outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary";

const INITIAL: ExperienceValue[] = [
	{ company: "Acme Corp", role: "Frontend Dev", period: { from: "2020", to: "2022" }, skills: ["typescript", "react"] },
	{ company: "Globex", role: "Tech Lead", period: { from: "2022", to: "2024" }, skills: ["node"] },
];

const EMPTY_ITEM: ExperienceValue = { company: "", role: "", period: { from: "", to: "" }, skills: [] };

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

			<Input control={item.controls.company} placeholder="Company" className={fieldClass} />
			<FieldError store={item.controls.company} className="text-label text-danger" />
			<Input control={item.controls.role} placeholder="Role" className={fieldClass} />
			<FieldError store={item.controls.role} className="text-label text-danger" />

			<div className="flex gap-2xs">
				<div className="flex flex-1 flex-col gap-2xs">
					<Input control={period.controls.from} placeholder="From (nested object)" className={fieldClass} />
					<FieldError store={period.controls.from} className="text-label text-danger" />
				</div>
				<div className="flex flex-1 flex-col gap-2xl">
					<Input control={period.controls.to} placeholder="To" className={fieldClass} />
				</div>
			</div>

			<span className="text-label text-foreground/70">Skills (nested array)</span>
			{skills.controls.map((skillStore, j) => (
				<div key={j} className="flex items-start gap-2xs">
					<div className="flex flex-1 flex-col gap-2xs">
						<Input control={skillStore} placeholder={`skill ${j + 1}`} className={fieldClass} />
						<FieldError store={skillStore} className="text-label text-danger" />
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
	const list = useFormArray(ExperienceList.default(INITIAL));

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
