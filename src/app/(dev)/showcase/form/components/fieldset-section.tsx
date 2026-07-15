"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Card, CardContent } from "@/components/card";
import { Fieldset } from "@/components/forms";
import { Input } from "@/modules/forms";
import { Mail, Search } from "lucide-react";
import { z } from "zod";

/**
 * Estilos de input LOCAL a esta demo (mismo patrón que control-section.tsx/forms-section.tsx):
 * los field primitives son headless a propósito (D-18, Phase 13 les da estética). Acá el input
 * es transparente porque el "box" visual ya lo da `Fieldset` — no se dupla el borde.
 */
const fieldClass = "w-full bg-transparent text-body text-foreground placeholder:text-foreground/40 focus-visible:outline-none";

// `Fieldset` en sí es Server Component (sin "use client", D-21) — no maneja estado propio.
// Pero esta SECCIÓN necesita "use client" (deviation Rule 1 — bug real, no del plan original):
// los Zod schemas pasados a `<Input schema={...}>` son instancias de clase, no serializables a
// través del boundary RSC Server→Client. Todas las demás secciones del showcase de forms
// (ControlSection, FormsSection, ProfileSection, ExperienceSection, ArrayMethodsSection) son
// "use client" por la misma razón — se replica el patrón existente.
export function FieldsetSection() {
	return (
		<Section title="Fieldset (visual field wrapper — variant/color/size/label/tips)">
			<Card>
				<CardContent className="flex flex-col gap-lg pt-lg">
					<p className="text-label text-foreground/70">
						<code>Fieldset</code> es un contenedor visual, headless respecto a validación (los field primitives en sí siguen sin estilo, Phase 13). <code>infoTip</code>
						/<code>errorTip</code> aceptan <code>ReactNode</code> o <code>(control) =&gt; ReactNode</code>, pero <code>Fieldset</code> no tiene prop <code>name</code>{" "}
						ni se suscribe al contexto de forms: la rama función queda inerte hoy (ver JSDoc del componente) — solo se renderiza la rama <code>ReactNode</code>.
					</p>

					<div className="grid grid-cols-1 gap-md md:grid-cols-2">
						<Fieldset label="Email" labelPosition="outside" variant="solid" color="primary" startContent={<Mail className="size-4" />}>
							<Input schema={z.email("forms.required").default("")} placeholder="you@example.com" className={fieldClass} />
						</Fieldset>

						<Fieldset label="Search" labelPosition="inside" variant="outline" color="neutral" size="sm" startContent={<Search className="size-4" />}>
							<Input schema={z.string().default("")} placeholder="Search..." className={fieldClass} />
						</Fieldset>

						<Fieldset label="Username" labelPosition="outside" variant="soft" color="secondary" infoTip="Public, lowercase only">
							<Input schema={z.string().min(3, "forms.min_length").default("")} placeholder="username" className={fieldClass} />
						</Fieldset>

						<Fieldset label="API key" labelPosition="inside" variant="glass" color="accent" endContent={<span className="text-label">.env</span>}>
							<Input schema={z.string().default("")} placeholder="sk-..." className={fieldClass} />
						</Fieldset>

						<Fieldset label="Disabled field" labelPosition="outside" variant="solid" color="neutral" disabled>
							<Input schema={z.string().default("")} placeholder="Cannot edit" className={fieldClass} />
						</Fieldset>

						<Fieldset label="Danger state" labelPosition="inside" variant="outline" color="danger" size="lg" errorTip="This field is required">
							<Input schema={z.string().default("")} placeholder="Required" className={fieldClass} />
						</Fieldset>
					</div>
				</CardContent>
			</Card>
		</Section>
	);
}
