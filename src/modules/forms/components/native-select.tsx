"use client"
import { ComponentProps, useImperativeHandle, useRef, type Ref } from "react"
import { z, ZodType } from "zod"
import { useFormControl } from "../hooks/use-form-control"
import { ControlStore, FormControl } from "../types/control"

export type NativeSelectRef = HTMLSelectElement & {
	controller: FormControl
}

export type NativeSelectProps = Omit<ComponentProps<"select">, "ref"> & {
	control?: ControlStore

	schema?: ZodType<string | string[]>

	ref?: Ref<NativeSelectRef>
}

export function NativeSelect(props: NativeSelectProps) {
	const { name, control, schema, value, disabled, ref, ...restProps } = props
	const controller = useFormControl(schema ?? z.any(), { name, control })
	const selectRef = useRef<HTMLSelectElement>(null)

	useImperativeHandle<NativeSelectRef, NativeSelectRef>(
		ref,
		() => {
			const element = selectRef.current!
			return Object.assign(element, { controller }) as NativeSelectRef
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
