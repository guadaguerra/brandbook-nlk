"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Card, CardContent } from "@/components/card";
import { Checkbox, Radio, RadioGroup, RadioOption, Switch } from "@/components/forms";
import { useChangeValue, useFormControl } from "@/modules/forms";
import { useEffect } from "react";
import { z } from "zod";

const roleOptions: RadioOption[] = [
	{ value: "admin", label: "Admin" },
	{ value: "member", label: "Member" },
	{ value: "guest", label: "Guest", disabled: true },
];

/**
 * `Switch`/`Checkbox`/`Radio` (estilados) -- último trío de field primitives del phase. Standalone,
 * sin `Fieldset` (D-01). El segundo `Checkbox` fuerza `isIndeterminate: true` a mano
 * (`control.store.getState().indeterminate()`, mismo patrón que `fieldset-section.tsx`'s
 * `errorControl.store.getState().markAsTouched()`) para probar visualmente el dash real, no un
 * checkmark, sin introducir ningún estado nuevo del motor.
 */
export function TogglesSection() {
	const switchControl = useFormControl(z.boolean().default(false));
	const checkboxControl = useFormControl(
		z
			.boolean()
			.refine((value) => value === true, { message: "forms.required" })
			.default(false),
	);
	const indeterminateControl = useFormControl(z.boolean().default(false));
	const radioControl = useFormControl(z.string().default("member"));
	const radioVerticalControl = useFormControl(z.string().default("member"));

	useEffect(() => {
		// Dependencia en `.store` (referencia estable) y no en `indeterminateControl` (snapshot que
		// cambia con cada `set`) -- mismo cuidado anti-loop que `fieldset-section.tsx`.
		indeterminateControl.store.getState().indeterminate();
	}, [indeterminateControl.store]);

	// G-01: ninguno de estos tres demos submitea via <Form> -- loguean cada cambio via useChangeValue
	// (mismo patron que `select-section.tsx`'s standalone demo).
	useChangeValue(switchControl.store, (state) => console.log("[toggles-demo] switch value changed", state.value));
	useChangeValue(checkboxControl.store, (state) => console.log("[toggles-demo] checkbox value changed", state.value));
	useChangeValue(radioControl.store, (state) => console.log("[toggles-demo] radio value changed", state.value));

	return (
		<Section title="Switch / Checkbox / Radio (Base UI estilado — sin Fieldset, D-01)">
			<Card>
				<CardContent className="flex flex-col gap-2xl pt-lg">
					<div className="flex flex-col gap-sm">
						<p className="text-label font-medium text-muted-foreground">Switch</p>
						<div className="flex flex-wrap gap-lg">
							<Switch control={switchControl.store} label="Notifications" color="primary" size="sm" />
							<Switch control={switchControl.store} label="Notifications" color="primary" size="md" />
							<Switch control={switchControl.store} label="Notifications" color="primary" size="lg" />
						</div>
					</div>

					<div className="flex flex-col gap-sm">
						<p className="text-label font-medium text-muted-foreground">Checkbox (incluye estado indeterminate real)</p>
						<div className="flex flex-wrap gap-lg">
							<Checkbox control={checkboxControl.store} label="Accept terms" color="primary" />
							<Checkbox control={indeterminateControl.store} label="Select all (indeterminate)" color="secondary" />
						</div>
					</div>

					<div className="flex flex-col gap-sm">
						<p className="text-label font-medium text-muted-foreground">Radio — horizontal (items)</p>
						<RadioGroup control={radioControl.store} items={roleOptions} orientation="horizontal" color="accent" />
					</div>

					<div className="flex flex-col gap-sm">
						<p className="text-label font-medium text-muted-foreground">Radio — vertical (items)</p>
						<RadioGroup control={radioVerticalControl.store} items={roleOptions} orientation="vertical" color="accent" />
					</div>

					<div className="flex flex-col gap-sm">
						<p className="text-label font-medium text-muted-foreground">Radio — static children (sin items, G-04)</p>
						<RadioGroup control={radioControl.store} orientation="horizontal" color="accent">
							<Radio value="admin">Admin</Radio>
							<Radio value="member">Member</Radio>
						</RadioGroup>
					</div>
				</CardContent>
			</Card>
		</Section>
	);
}
