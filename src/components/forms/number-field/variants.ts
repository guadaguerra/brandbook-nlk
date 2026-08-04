import { cva, cx } from "class-variance-authority";

/**
 * Botones +/- del stepper (`NumberField.Increment`/`Decrement`) -- ícono fijo `size-3.5` (D-14),
 * NO escala con el `size` del Fieldset (mismo criterio que el botón toggle de password en
 * `textfield.tsx`, que tampoco escala). Hit-area invisible ≥44x44px (D-11) vía `after:-inset-4`,
 * mismo mecanismo que `sliderThumbVariants`/`checkboxRootVariants`. Sin eje `size` propio -- no
 * hace falta `cva` con variants, queda como string plano reusando `cx` para legibilidad.
 */
export const numberFieldButtonVariants = cx(
	"relative inline-flex items-center justify-center rounded-full text-(--ui-bg) outline-none",
	"hover:bg-(--ui-bg)/20 focus-visible:ring-2 focus-visible:ring-(--ui-divider)",
	"after:absolute after:-inset-4 after:content-['']",
	"data-disabled:opacity-50 data-disabled:pointer-events-none data-disabled:cursor-not-allowed",
);

/** Contenedor de Decrement+ScrubArea(Input)+Increment -- separado en su propio export (en vez de
 * una clase inline en `number-field.tsx`) para que quede junto al resto de las clases del
 * primitive, mismo criterio que el resto del módulo (`variants.ts` concentra TODO el CSS). */
export const numberFieldGroupVariants = cva("flex items-center gap-2xs w-full");
