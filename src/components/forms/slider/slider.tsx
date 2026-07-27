"use client";
import { ControlStore, useFormControl } from "@/modules/forms";
import { Slider as BaseSlider } from "@base-ui/react/slider";
import { z, ZodType } from "zod";
import { Fieldset, FieldsetProps } from "../fieldset";
import { isSchemaRequired } from "../helper";
import { sliderIndicatorVariants, sliderThumbVariants, sliderTrackVariants } from "./variants";
import { SliderColor, SliderSize, SliderValue } from "./types";

type ControlProps = {
	name?: string;
	// `ControlStore` sin type param (= `ControlStore<any>`) -- mismo criterio que `Select.control`
	// (`select.tsx`): `T` es union (`number | number[]`), `ControlStore<T>` es invariante en `T` vía
	// `ValidatorFn<T>` (contravariante), así que un `ControlStore<number>`/`ControlStore<number[]>`
	// concreto (creado por `useFormControl(z.number()...)`/`useFormControl(z.array(z.number())...)`)
	// no sería asignable a `ControlStore<SliderValue>` sin ensanchar a `any` en el límite de la prop.
	control?: ControlStore;
	schema?: ZodType<SliderValue>;
};

type FieldsetUtilsProps = Omit<FieldsetProps, "name" | "control" | "children" | "color">;

export type SliderProps = ControlProps &
	FieldsetUtilsProps & {
		/** Reenviado directo a `Slider.Root` -- default `0` (mismo default nativo de Base UI). */
		min?: number;
		/** Reenviado directo a `Slider.Root` -- default `100` (mismo default nativo de Base UI). */
		max?: number;
		/** Reenviado directo a `Slider.Root` -- default `1` (mismo default nativo de Base UI). */
		step?: number;
		color?: SliderColor;
		size?: SliderSize;
	};

/**
 * `Slider` (D-14, materializa el `RangeSlider` diferido de Fase 13) compone `Fieldset` a la cabeza
 * (D-15, mismo patrón que `TextField`/`Select`: box + label + error + required aportados por el
 * head) con `@base-ui/react/slider`, bindeado al motor de forms vía `useFormControl(schema ??
 * z.any(), { name, control })`. Soporta un thumb simple (`value: number`) o rango (`value:
 * number[]`, típico 2 thumbs) -- Base UI resuelve la colisión entre thumbs nativamente
 * (`thumbCollisionBehavior`, default `"push"`), sin reimplementarla a mano. Cada `Slider.Thumb`
 * recibe su `index` explícito (requerido por Base UI para SSR en sliders de rango, ver
 * `SliderThumb.d.ts`).
 *
 * `Slider.Control` es el único ancestro `relative` (Base UI setea `position:absolute` + `translate`
 * inline en cada Thumb, `SliderThumb.js`) -- las variants de Track/Indicator/Thumb nunca tocan
 * posición/transform, sólo tamaño visual + color (heredado de `--ui-bg`, seteado por la clase
 * `color-{name}` que YA aplica `Fieldset` en su propio `<fieldset>` ancestro).
 */
export function Slider({ name, control, schema, min = 0, max = 100, step = 1, variant = "outline", color = "default", size = "md", required, ...props }: SliderProps) {
	const resolvedSchema = schema ?? z.any();
	const controller = useFormControl(resolvedSchema, { name, control });

	const isRequired = required ?? isSchemaRequired(resolvedSchema);

	const rawValue = controller.value as SliderValue | null;
	const isRange = Array.isArray(rawValue);
	const resolvedValue: SliderValue = rawValue ?? min;
	const thumbCount = isRange ? (resolvedValue as number[]).length : 1;

	return (
		<Fieldset name={controller.name.toString()} control={controller.store} variant={variant} color={color} required={isRequired} {...props}>
			<BaseSlider.Root
				value={resolvedValue}
				onValueChange={(next) => controller.setValue(next as SliderValue)}
				onValueCommitted={() => {
					if (!controller.isTouched) controller.markAsTouched();
				}}
				min={min}
				max={max}
				step={step}
				disabled={controller.isDisabled}
				className="w-full"
			>
				<BaseSlider.Control className="relative flex w-full items-center py-xs">
					<BaseSlider.Track className={sliderTrackVariants({ size })}>
						<BaseSlider.Indicator className={sliderIndicatorVariants({ size })} />
						{Array.from({ length: thumbCount }, (_, index) => (
							<BaseSlider.Thumb key={index} index={index} className={sliderThumbVariants({ size })} />
						))}
					</BaseSlider.Track>
				</BaseSlider.Control>
			</BaseSlider.Root>
		</Fieldset>
	);
}
