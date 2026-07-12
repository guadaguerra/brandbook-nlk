"use client"
import { ComponentProps, useImperativeHandle, useRef, type Ref } from "react"
import { z, ZodType } from "zod"
import { useFormControl } from "../hooks/use-form-control"
import { ControlStore, FormControl } from "../types/control"

export type CheckboxRef = HTMLInputElement & {
	controller: FormControl<boolean>
}

export type CheckboxProps = Omit<ComponentProps<"input">, "type" | "ref"> & {
	control?: ControlStore<boolean>

	schema?: ZodType<boolean>

	ref?: Ref<CheckboxRef>
}

export function Checkbox(props: CheckboxProps) {
	const { name, control, schema, checked, defaultChecked, disabled, readOnly, ref, ...restProps } = props
	const controller = useFormControl(schema ?? z.any(), { name, control })
	const inputRef = useRef<HTMLInputElement>(null)

	useImperativeHandle<CheckboxRef, CheckboxRef>(
		ref,
		() => {
			const element = inputRef.current!
			return Object.assign(element, { controller }) as CheckboxRef
		},
		[controller]
	)

	return (
		<input
			ref={inputRef}
			type="checkbox"
			name={name}
			checked={controller.value ?? false}
			disabled={controller.isDisabled}
			readOnly={controller.isReadonly}
			onChange={(e) => controller.setValue(e.currentTarget.checked)}
			onBlur={() => !controller.isTouched && controller.markAsTouched()}
			{...restProps}
		/>
	)
}
