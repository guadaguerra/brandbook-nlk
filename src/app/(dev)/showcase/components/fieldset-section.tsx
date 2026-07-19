"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Card, CardContent } from "@/components/card";
import { Fieldset, type FieldVariant } from "@/components/forms";
import { TextField } from "@/components/forms/textfield";
import { NativeInput, useFormControl } from "@/modules/forms";
import { ColorUI, SizeUI } from "@/types/ui";
import { Mail, Search } from "lucide-react";
import { useEffect } from "react";
import { z } from "zod";

/**
 * Estilos de input LOCAL a esta demo (mismo patrón que control-section.tsx/forms-section.tsx):
 * los field primitives son headless a propósito (D-18, Phase 13 les da estética). Acá el input
 * es transparente porque el "box" visual ya lo da `Fieldset` — no se dupla el borde.
 */
const fieldClass = "w-full bg-transparent text-body text-foreground placeholder:text-foreground/40 focus-visible:outline-none";

const VARIANTS: FieldVariant[] = ["solid", "underline", "outline", "glass", "soft"];
const BRAND_COLORS: Exclude<ColorUI, "success" | "warning" | "danger" | "info">[] = ["neutral", "primary", "secondary", "accent"];
const SIZES: Exclude<SizeUI, "xs" | "xl">[] = ["sm", "md", "lg"];

// "use client" (mismo patrón que el resto de secciones del showcase de forms): los Zod schemas
// pasados a `<NativeInput schema={...}>` son instancias de clase, no serializables a través del boundary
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
	// que se actualiza en vivo mientras se escribe (Fieldset y el NativeInput comparten el MISMO store).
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
						<code>Fieldset</code> es la base UI headless sobre la que se van a montar los futuros field wrappers del módulo (ej. un futuro <code>TextField</code>). Se
						vincula a un control real via <code>name</code> (resuelto por contexto, igual que <code>NativeInput</code>/<code>FieldError</code>) o <code>control</code> (store
						externo) — el color de feedback (<code>danger</code>) se deriva automáticamente del estado del control vinculado, nunca se selecciona a mano vía prop.{" "}
						<code>Fieldset</code> ya no decide el contenido del error -- reenvía <code>errorTip</code> tal cual a <code>&lt;FieldError&gt;</code>, que lo resuelve solo:
						sin <code>errorTip</code> renderiza el mensaje traducido por defecto; con una función, la invoca con ese mismo mensaje ya traducido (extensión); con un
						nodo/string literal, lo reemplaza entero (override). <code>infoTip</code> y el error comparten el mismo slot afuera del box y son mutuamente excluyentes. La
						variant <code>underline</code> suma un quinto tratamiento geométrico (borde inferior, sin relleno) alineado a <code>src/components/tabs/variants.ts</code>.
						En <code>labelPosition=&quot;inside&quot;</code>, en reposo el label ocupa la banda donde arrancaría el texto del input y el contenido (
						<code>startContent</code>+<code>children</code>+<code>endContent</code>) queda oculto ahí (opacidad + traslado, nunca superpuesto) -- al enfocar, tener
						valor, o forzarlo con <code>blockedLabel</code>, el label encoge y sube mientras el contenido se revela. En <code>size=&quot;sm&quot;</code> (con una
						variant que tiene borde superior) el label queda montado sobre el borde dentro de un recorte REAL abierto por un <code>&lt;legend&gt;</code> nativo (técnica{" "}
						<code>NotchedOutline</code>, sin máscara de fondo -- correcto sobre <code>Card</code>/<code>glass</code>/cualquier superficie) y se pinta como chip del
						color activo del componente (<code>--ui-bg</code>/<code>--ui-fg</code>, siguiendo también al <code>danger</code> derivado del error); en <code>md</code>/
						<code>lg</code> (y en <code>sm</code> + <code>underline</code>, que no tiene borde superior) el label flota dentro del padding del box, sin chip.
					</p>

					<div className="flex flex-col gap-sm">
						<p className="text-label font-medium text-muted-foreground">Variant</p>

						<p className="text-label text-foreground/50">labelPosition=&quot;outside&quot;</p>
						<div className="grid grid-cols-1 gap-md md:grid-cols-5">
							{VARIANTS.map((variant) => (
								<TextField
									key={`outside-${variant}`}
									schema={z.string().default("")}
									variant={variant}
									label={variant}
									labelPosition="outside"
									placeholder="Placeholder"
								/>
							))}
						</div>

						<p className="text-label text-foreground/50">labelPosition=&quot;inside&quot;</p>
						<div className="grid grid-cols-1 gap-md md:grid-cols-5">
							{VARIANTS.map((variant) => (
								<TextField
									key={`inside-${variant}`}
									schema={z.string().default("")}
									variant={variant}
									label={variant}
									labelPosition="inside"
									placeholder="Placeholder"
								/>
							))}
						</div>
					</div>

					<div className="flex flex-col gap-sm">
						<p className="text-label font-medium text-muted-foreground">Color (brand + neutral — feedback queda fuera de la selección)</p>
						<div className="grid grid-cols-1 gap-md md:grid-cols-5">
							{VARIANTS.map((variant) => (
								<div key={variant} className="flex flex-col gap-lg">
									{BRAND_COLORS.map((color) => (
										<TextField
											key={`${variant}-${color}`}
											schema={z.string().min(2, "forms.min_length").default("")}
											variant={variant}
											label={`${variant}-${color}`}
											labelPosition="inside"
											size="sm"
											placeholder={variant}
											color={color}
										/>
									))}
								</div>
							))}
						</div>
					</div>

					<div className="flex flex-col gap-sm">
						<p className="text-label font-medium text-muted-foreground">Size</p>

						<p className="text-label text-foreground/50">labelPosition=&quot;outside&quot;</p>
						<div className="grid grid-cols-1 gap-md md:grid-cols-5">
							{VARIANTS.map((variant) => (
								<div key={variant} className="flex flex-col gap-4">
									{SIZES.map((size) => (
										<TextField
											key={`${size}-${variant}`}
											schema={z.string().default("")}
											placeholder={size}
											label={`${size}-${variant}`}
											labelPosition="outside"
											variant={variant}
											size={size}
										/>
									))}
								</div>
							))}
						</div>

						<p className="text-label text-foreground/50">labelPosition=&quot;inside&quot;</p>
						<div className="grid grid-cols-1 gap-md md:grid-cols-5">
							{VARIANTS.map((variant) => (
								<div key={variant} className="flex flex-col gap-4">
									{SIZES.map((size) => (
										<TextField
											key={`${size}-${variant}`}
											schema={z.string().default("")}
											placeholder={size}
											label={`${size}-${variant}`}
											labelPosition="inside"
											variant={variant}
											size={size}
										/>
									))}
								</div>
							))}
						</div>
					</div>

					<div className="flex flex-col gap-sm">
						<p className="text-label font-medium text-muted-foreground">infoTip / errorTip (control real vinculado)</p>
						<div className="grid grid-cols-1 gap-md md:grid-cols-3">
							<TextField
								label="Email"
								labelPosition="outside"
								variant="solid"
								color="primary"
								startContent={<Mail className="size-4" />}
								infoTip="We'll never share your email"
								schema={z.email("forms.required").default("")}
								placeholder="you@example.com"
							/>

							<TextField
								label="Search"
								labelPosition="inside"
								variant="outline"
								color="neutral"
								startContent={<Search className="size-4" />}
								control={charCountControl.store}
								infoTip={(control) => `${String(control.value ?? "").length} chars`}
								placeholder="Search..."
							/>

							<TextField label="Username" labelPosition="outside" variant="soft" color="secondary" control={errorControl.store} placeholder="username" />
						</div>
					</div>

					<div className="flex flex-col gap-sm">
						<p className="text-label font-medium text-muted-foreground">type=&quot;textarea&quot; (NativeTextarea dentro del mismo box de Fieldset)</p>
						<div className="grid grid-cols-1 gap-md md:grid-cols-3">
							<TextField
								type="textarea"
								label="Bio"
								labelPosition="outside"
								variant="solid"
								schema={z.string().max(200, "forms.max_length").default("")}
								placeholder="Tell us about yourself..."
							/>
						</div>
					</div>

					<div className="flex flex-col gap-sm">
						<p className="text-label font-medium text-muted-foreground">blockedLabel (fuerza el label flotante sin foco ni valor)</p>
						<p className="text-label text-foreground/50">
							Cubre el caso <code>startContent</code> (deliberadamente NO implementado como disparador automático) -- el consumidor fuerza el label a mano cuando lo
							necesita.
						</p>
						<div className="grid grid-cols-1 gap-md md:grid-cols-3">
							<Fieldset label="Amount" labelPosition="inside" variant="outline" color="primary" startContent={<Mail className="size-4" />} blockedLabel>
								<NativeInput schema={z.string().default("")} placeholder="" className={fieldClass} />
							</Fieldset>
						</div>
					</div>
				</CardContent>
			</Card>
		</Section>
	);
}
