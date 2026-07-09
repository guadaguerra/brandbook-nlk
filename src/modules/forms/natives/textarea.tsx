"use client"
import { ComponentProps, forwardRef, useImperativeHandle, useRef } from "react"
import { useFormControl } from "../hooks/use-form-control"
import { AsyncValidatorFn, ParseFn, ValidatorFn } from "../interfaces/common"
import { ControlStore, FormControl } from "../interfaces/control"

export type TextareaRef = HTMLTextAreaElement & {
	controller: FormControl
}

export type TextareaProps = ComponentProps<"textarea"> & {
	control?: ControlStore

	validators?: ValidatorFn[]

	asyncValidators?: AsyncValidatorFn[]

	parse?: ParseFn
}

export const Textarea = forwardRef<TextareaRef, TextareaProps>((props, ref) => {
	const { name, control, value, disabled, readOnly, validators, asyncValidators, parse, ...restProps } = props
	const controller = useFormControl({ value, isDisabled: disabled, isReadonly: readOnly, validators, asyncValidators, parse }, { name, control })

	const textareaRef = useRef<HTMLTextAreaElement>(null)

	useImperativeHandle<TextareaRef, TextareaRef>(
		ref,
		() => {
			const element = textareaRef.current!
			return Object.assign(element, { controller }) as TextareaRef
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
})

Textarea.displayName = "Textarea"
