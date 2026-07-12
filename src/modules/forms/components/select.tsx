"use client"
import { ComponentProps, useImperativeHandle, useRef, type Ref } from "react"
import { z, ZodType } from "zod"
import { useFormControl } from "../hooks/use-form-control"
import { ControlStore, FormControl } from "../types/control"

export type SelectRef = HTMLSelectElement & {
	controller: FormControl
}

export type SelectProps = Omit<ComponentProps<"select">, "ref"> & {
	control?: ControlStore

	schema?: ZodType<string | string[]>

	ref?: Ref<SelectRef>
}

export function Select(props: SelectProps) {
	const { name, control, schema, value, disabled, ref, ...restProps } = props
	const controller = useFormControl(schema ?? z.any(), { name, control })
	const selectRef = useRef<HTMLSelectElement>(null)

	useImperativeHandle<SelectRef, SelectRef>(
		ref,
		() => {
			const element = selectRef.current!
			return Object.assign(element, { controller }) as SelectRef
		},
		[controller]
	)

	return (
		<select
			ref={selectRef}
			name={name}
			value={controller.value ?? ""}
			aria-readonly={controller.isReadonly}
			disabled={controller.isDisabled}
			onChange={(e) => {
				if (restProps.multiple) {
					const values = Array.from(e.currentTarget.selectedOptions).map((option) => option.value)
					return controller.setValue(values)
				}
				controller.setValue(e.currentTarget.value)
			}}
			onBlur={() => !controller.isTouched && controller.markAsTouched()}
			{...restProps}
		/>
	)
}
