"use client";
import { ControlStore, useFormControl } from "@/modules/forms";
import { ZodType } from "zod";

export type UseBaseUiControlBridgeOptions = {
	/** Nombre del campo -- resuelve el control desde el contexto de forms, mismo mecanismo que `Field`/`Fieldset`. */
	name?: string;

	/** Store de control externo -- misma precedencia que `useFormControl` (`control > contexto > creado`). */
	control?: ControlStore;
};

/**
 * Bridging compartido hacia los controles Base UI boolean/string-valued de esta capa estilada
 * (`Checkbox`/`RadioGroup`/`Switch`) -- extrae el patrón que vivía copy-pasteado 5x: `useFormControl`
 * + `value ?? fallback` + `onCheckedChange`/`onValueChange` + `disabled` + `readOnly` +
 * `onBlur→markAsTouched` + el par `aria-invalid`/`aria-describedby` derivado (D-23). Hook interno de
 * `src/components/forms/` (NO del motor genérico `src/modules/forms/`): es específico del bridging
 * hacia Base UI, nunca de la máquina de estados reactiva en sí (D-06, sin cambios).
 *
 * `errorId` se calcula desde `opt.name` -- el MISMO valor que el consumidor reenvía como prop `name`
 * a `<Field>` -- para que el `id` que `<FieldError>` termina renderizando (`${name}-error`, ver
 * `field.tsx`/`field-error.tsx`) coincida siempre con el `aria-describedby` que el control hijo
 * declara, incluso en el caso borde de un `control` externo cuyo nombre interno difiera de `opt.name`.
 */
export function useBaseUiControlBridge<T>(schema: ZodType<T>, opt: UseBaseUiControlBridgeOptions = {}) {
	const controller = useFormControl(schema, opt);

	const isInvalid = controller.isTouched && !!controller.error;
	const errorId = opt.name ? `${opt.name}-error` : undefined;

	return {
		controller,
		value: controller.value,
		onValueChange: (value: T | null) => controller.setValue(value),
		disabled: controller.isDisabled,
		readOnly: controller.isReadonly,
		onBlur: () => {
			if (!controller.isTouched) controller.markAsTouched();
		},
		isInvalid,
		errorId,
	};
}
