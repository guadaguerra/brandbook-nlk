"use client"
import { ComponentProps, useImperativeHandle, useRef, type Ref } from "react"
import { z, ZodType } from "zod"
import { useFormControl } from "../hooks/use-form-control"
import { ControlStore, FormControl } from "../types/control"

export type NativeTextareaRef = HTMLTextAreaElement & {
	controller: FormControl
}

export type NativeTextareaProps = Omit<ComponentProps<"textarea">, "ref"> & {
	control?: ControlStore

	schema?: ZodType<string>

	ref?: Ref<NativeTextareaRef>
}

export function NativeTextarea(props: NativeTextareaProps) {
	const { name, control, schema, value, disabled, readOnly, ref, ...restProps } = props
	const controller = useFormControl(schema ?? z.any(), { name, control })

	const textareaRef = useRef<HTMLTextAreaElement>(null)

	useImperativeHandle<NativeTextareaRef, NativeTextareaRef>(
		ref,
		() => {
			const element = textareaRef.current!
			return Object.assign(element, { controller }) as NativeTextareaRef
		},
		[controller]
	)

	return (
		<textarea
			ref={textareaRef}
			name={name}
			value={controller.value ?? ""}
			disabled={controller.isDisabled}
			readOnly={controller.isReadonly}
			onChange={(e) => controller.setValue(e.currentTarget.value)}
			onBlur={() => !controller.isTouched && controller.markAsTouched()}
			{...restProps}
		/>
	)
}
