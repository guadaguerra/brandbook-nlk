"use client"
import { ComponentProps, forwardRef, useImperativeHandle, useRef } from "react"
import { useFormControl } from "../hooks/use-form-control"
import { AsyncValidatorFn, ParseFn, ValidatorFn } from "../interfaces/common"
import { ControlStore, FormControl } from "../interfaces/control"

export type CheckboxRef = HTMLInputElement & {
	controller: FormControl<boolean>
}

export type CheckboxProps = Omit<ComponentProps<"input">, "type"> & {
	control?: ControlStore<boolean>

	validators?: ValidatorFn[]

	asyncValidators?: AsyncValidatorFn[]

	parse?: ParseFn
}

export const Checkbox = forwardRef<CheckboxRef, CheckboxProps>((props, ref) => {
	const { name, control, checked, defaultChecked, disabled, readOnly, validators, asyncValidators, parse, ...restProps } = props
	const controller = useFormControl({ value: defaultChecked || checked, isDisabled: disabled, isReadonly: readOnly, validators, asyncValidators, parse }, { name, control })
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
})

Checkbox.displayName = "Checkbox"
