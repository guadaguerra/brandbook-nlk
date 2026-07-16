"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Card, CardContent } from "@/components/card";
import { Fieldset } from "@/components/forms";
import { Input, useFormControl } from "@/modules/forms";
import { ColorUI, SizeUI, VariantUI } from "@/types/ui";
import { Mail, Search } from "lucide-react";
import { useEffect } from "react";
import { z } from "zod";

/**
 * Estilos de input LOCAL a esta demo (mismo patrón que control-section.tsx/forms-section.tsx):
 * los field primitives son headless a propósito (D-18, Phase 13 les da estética). Acá el input
 * es transparente porque el "box" visual ya lo da `Fieldset` — no se dupla el borde.
 */
const fieldClass = "w-full bg-transparent text-body text-foreground placeholder:text-foreground/40 focus-visible:outline-none";

const VARIANTS: VariantUI[] = ["solid", "soft", "outline", "glass"];
const BRAND_COLORS: Exclude<ColorUI, "success" | "warning" | "danger" | "info">[] = ["neutral", "primary", "secondary", "accent"];
const SIZES: Exclude<SizeUI, "xs" | "xl">[] = ["sm", "md", "lg"];

// "use client" (mismo patrón que el resto de secciones del showcase de forms): los Zod schemas
// pasados a `<Input schema={...}>` son instancias de clase, no serializables a través del boundary
// RSC Server→Client. Además `Fieldset` en sí ahora es Client Component (se suscribe con `useStore`
// para leer estado real de control) y esta sección crea dos controles reales via `useFormControl`
// para los demos de `infoTip`/`errorTip`.
export function FieldsetSection() {
	// Control real invalido -- alimenta el demo de errorTip con un ValidatorError resuelto de
	// verdad (no un string hardcodeado). `.default("ab")` falla min(3) desde la construcción
	// (la validación sync corre dentro de `createControl`); `markAsTouched()` solo habilita la
	// VISIBILIDAD del error (mismo gate on-any que `Fieldset`/`FieldError`).
	const errorControl = useFormControl(z.string().min(3, "forms.min_length").default("ab"));

	// Control real vacío -- alimenta el demo de infoTip función con un contador de caracteres
	// que se actualiza en vivo mientras se escribe (Fieldset y el Input comparten el MISMO store).
	const charCountControl = useFormControl(z.string().default(""));

	useEffect(() => {
		// Dependencia en `.store` (la referencia StoreApi, estable de por vida) y NO en
		// `errorControl` (snapshot que cambia con cada `set`) -- de lo contrario `markAsTouched`
		// produce un nuevo snapshot en cada render y el efecto reentra en loop infinito.
		errorControl.store.getState().markAsTouched();
	}, [errorControl.store]);

	return (
		<Section title="Fieldset (visual field wrapper — variant/color/size/label/tips)">
			<Card>
				<CardContent className="flex flex-col gap-2xl pt-lg">
					<p className="text-label text-foreground/70">
						<code>Fieldset</code> es la base UI headless sobre la que se van a montar los futuros field wrappers del módulo (ej. un futuro{" "}
						<code>TextField</code>). Se vincula a un control real via <code>name</code> (resuelto por contexto, igual que <code>Input</code>/
						<code>FieldError</code>) o <code>control</code> (store externo) — el color de feedback (<code>danger</code>) se deriva automáticamente
						del estado del control vinculado, nunca se selecciona a mano vía prop. Sin <code>errorTip</code>, <code>Fieldset</code> renderiza su
						propio <code>&lt;FieldError&gt;</code> (traducido) por defecto; <code>infoTip</code> y el error comparten el mismo slot afuera del box
						y son mutuamente excluyentes.
					</p>

					<div className="flex flex-col gap-sm">
						<p className="text-label font-medium text-muted-foreground">Variant</p>

						<p className="text-label text-foreground/50">labelPosition=&quot;outside&quot;</p>
						<div className="grid grid-cols-1 gap-md md:grid-cols-4">
							{VARIANTS.map((variant) => (
								<Fieldset key={`outside-${variant}`} label={variant} labelPosition="outside" variant={variant} color="primary">
									<Input schema={z.string().default("")} placeholder={variant} className={fieldClass} />
								</Fieldset>
							))}
						</div>

						<p className="text-label text-foreground/50">labelPosition=&quot;inside&quot;</p>
						<div className="grid grid-cols-1 gap-md md:grid-cols-4">
							{VARIANTS.map((variant) => (
								<Fieldset key={`inside-${variant}`} label={variant} labelPosition="inside" variant={variant} color="primary">
									<Input schema={z.string().default("")} placeholder={variant} className={fieldClass} />
								</Fieldset>
							))}
						</div>
					</div>

					<div className="flex flex-col gap-sm">
						<p className="text-label font-medium text-muted-foreground">Color (brand + neutral — feedback queda fuera de la selección)</p>
						<div className="grid grid-cols-1 gap-md md:grid-cols-4">
							{BRAND_COLORS.map((color) => (
								<Fieldset key={color} label={color} labelPosition="outside" variant="solid" color={color}>
									<Input schema={z.string().default("")} placeholder={color} className={fieldClass} />
								</Fieldset>
							))}
						</div>
					</div>

					<div className="flex flex-col gap-sm">
						<p className="text-label font-medium text-muted-foreground">Size</p>

						<p className="text-label text-foreground/50">labelPosition=&quot;outside&quot;</p>
						<div className="grid grid-cols-1 gap-md md:grid-cols-3">
							{SIZES.map((size) => (
								<Fieldset key={`outside-${size}`} label={size} labelPosition="outside" variant="solid" color="secondary" size={size}>
									<Input schema={z.string().default("")} placeholder={size} className={fieldClass} />
								</Fieldset>
							))}
						</div>

						<p className="text-label text-foreground/50">labelPosition=&quot;inside&quot;</p>
						<div className="grid grid-cols-1 gap-md md:grid-cols-3">
							{SIZES.map((size) => (
								<Fieldset key={`inside-${size}`} label={size} labelPosition="inside" variant="solid" color="secondary" size={size}>
									<Input schema={z.string().default("")} placeholder={size} className={fieldClass} />
								</Fieldset>
							))}
						</div>
					</div>

					<div className="flex flex-col gap-sm">
						<p className="text-label font-medium text-muted-foreground">infoTip / errorTip (control real vinculado)</p>
						<div className="grid grid-cols-1 gap-md md:grid-cols-3">
							<Fieldset
								label="Email"
								labelPosition="outside"
								variant="solid"
								color="primary"
								startContent={<Mail className="size-4" />}
								infoTip="We'll never share your email"
							>
								<Input schema={z.email("forms.required").default("")} placeholder="you@example.com" className={fieldClass} />
							</Fieldset>

							<Fieldset
								label="Search"
								labelPosition="inside"
								variant="outline"
								color="neutral"
								startContent={<Search className="size-4" />}
								control={charCountControl.store}
								infoTip={(control) => `${String(control.value ?? "").length} chars`}
							>
								<Input control={charCountControl.store} placeholder="Search..." className={fieldClass} />
							</Fieldset>

							<Fieldset label="Username" labelPosition="outside" variant="soft" color="secondary" control={errorControl.store}>
								<Input control={errorControl.store} placeholder="username" className={fieldClass} />
							</Fieldset>
						</div>
					</div>
				</CardContent>
			</Card>
		</Section>
	);
}
