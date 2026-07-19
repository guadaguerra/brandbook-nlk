"use client"
import { ComponentProps, useImperativeHandle, useRef, type Ref } from "react"
import { z, ZodType } from "zod"
import { useFormControl } from "../hooks/use-form-control"
import { ControlStore, FormControl } from "../types/control"

export type NativeRadioRef = HTMLInputElement & {
	controller: FormControl
}

export type NativeRadioProps = Omit<ComponentProps<"input">, "type" | "ref"> & {
	control?: ControlStore

	schema?: ZodType<string>

	ref?: Ref<NativeRadioRef>
}

export function NativeRadio(props: NativeRadioProps) {
	const { name, control, schema, value, checked, defaultChecked, disabled, readOnly, ref, ...restProps } = props
	const controller = useFormControl(schema ?? z.any(), { name, control })
	const inputRef = useRef<HTMLInputElement>(null)

	useImperativeHandle<NativeRadioRef, NativeRadioRef>(
		ref,
		() => {
			const element = inputRef.current!
			return Object.assign(element, { controller }) as NativeRadioRef
		},
		[controller]
	)

	return (
		<input
			ref={inputRef}
			type="radio"
			name={name}
			value={value}
			checked={controller.value === value}
			disabled={controller.isDisabled}
			readOnly={controller.isReadonly}
			onChange={(e) => controller.setValue(e.currentTarget.value)}
			onBlur={() => !controller.isTouched && controller.markAsTouched()}
			{...restProps}
		/>
	)
}
