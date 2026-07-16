"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Button } from "@/components/button";
import { Card, CardContent } from "@/components/card";
import { FieldError } from "@/components/forms";
import { Input, useFormArray } from "@/modules/forms";
import { useTranslations } from "next-intl";
import { z } from "zod";

/**
 * Estilos de campo LOCAL a esta demo. Mismo string usado en el resto de las secciones de forms
 * (forms-section.tsx/profile-section.tsx/experience-section.tsx/control-section.tsx).
 */
const fieldClass =
	"w-full rounded-md border border-divider bg-base px-md py-sm text-body text-foreground placeholder:text-foreground/40 focus-visible:outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary";

export function ArrayMethodsSection() {
	const t = useTranslations();
	// schema-only (SC1) -- prellenado runtime via .default() a nivel array (D-35), no opt.initial.
	// `.min(2)` a nivel array (07.2): la constraint raíz se refleja en `list.isValid`/`list.formError`
	// en vivo -- al bajar de 2 items (Remove/Clear) el form queda inválido sin necesidad de submit.
	const list = useFormArray(z.array(z.string().min(1, "forms.required").default("")).min(2, "forms.min").default(["alpha", "beta", "gamma"]));

	return (
		<Section title="FormArray — full method matrix (push/unshift/insert/replace/remove/clear/move/swap/setValue/reset/validate/markAllAsTouched)">
			<Card>
				<CardContent className="flex flex-col gap-md pt-lg">
					<p className="text-label text-foreground/70">
						Cada uno de los 12 metodos de <code>FormArrayAction</code> tiene un boton dedicado. Los botones ↑/↓/Remove viven por-item; el resto de los metodos operan
						sobre el array completo. Los readouts abajo confirman visualmente el efecto de cada click -- incluyendo <code>move</code>/<code>swap</code>, la prueba
						concreta del fix de reactividad de Plan 07.1-01.
					</p>

					<div className="flex flex-col gap-2xs">
						{list.controls.map((store, i) => (
							<div key={i} className="flex items-start gap-2xs">
								<div className="flex flex-1 flex-col gap-2xs">
									<Input control={store} className={fieldClass} />
									<FieldError store={store} className="text-label text-danger" />
								</div>
								<Button type="button" variant="soft" disabled={i === 0} onClick={() => list.move(i, i - 1)} aria-label="Move up">
									↑
								</Button>
								<Button type="button" variant="soft" disabled={i === list.length - 1} onClick={() => list.move(i, i + 1)} aria-label="Move down">
									↓
								</Button>
								<Button type="button" color="danger" variant="soft" onClick={() => list.remove(i)}>
									Remove
								</Button>
							</div>
						))}
					</div>

					<div className="flex flex-wrap gap-2xs">
						<Button type="button" onClick={() => list.push("new item")}>
							Push
						</Button>
						<Button type="button" onClick={() => list.unshift("first item")}>
							Unshift
						</Button>
						<Button type="button" onClick={() => list.insert(1, "inserted")}>
							Insert at 1
						</Button>
						<Button type="button" onClick={() => list.replace(0, "replaced")}>
							Replace #0
						</Button>
						<Button type="button" color="danger" variant="soft" onClick={() => list.clear()}>
							Clear
						</Button>
						<Button type="button" disabled={list.length < 2} onClick={() => list.swap(0, 1)}>
							Swap first two
						</Button>
						<Button type="button" onClick={() => list.setValue(["x", "y", "z"])}>
							Set values
						</Button>
						<Button type="button" variant="soft" onClick={() => list.reset()}>
							Reset
						</Button>
						<Button type="button" variant="soft" onClick={() => list.validate()}>
							Validate
						</Button>
						<Button type="button" variant="soft" onClick={() => list.markAllAsTouched()}>
							Mark all touched
						</Button>
					</div>

					<div className="flex flex-col gap-2xs rounded-md border border-divider p-md">
						<p className="text-label text-foreground/70">
							length: <code>{list.length}</code>
						</p>
						<p className="text-label text-foreground/70">
							isValid: <code>{String(list.isValid)}</code>
						</p>
						<p className="text-label text-foreground/70">
							isAllTouched: <code>{String(list.isAllTouched)}</code>
						</p>
						<p className="text-label text-foreground/70">
							formError (array <code>.min(2)</code>): <code>{list.formError ? t(list.formError.key, list.formError.params as Record<string, string | number | Date> | undefined) : "null"}</code>
						</p>
					</div>
				</CardContent>
			</Card>
		</Section>
	);
}
