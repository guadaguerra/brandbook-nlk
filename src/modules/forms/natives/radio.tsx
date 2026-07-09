"use client"
import { ComponentProps, forwardRef, useImperativeHandle, useRef } from "react"
import { useFormControl } from "../hooks/use-form-control"
import { AsyncValidatorFn, ParseFn, ValidatorFn } from "../interfaces/common"
import { ControlStore, FormControl } from "../interfaces/control"

export type RadioRef = HTMLInputElement & {
	controller: FormControl
}

export type RadioProps = Omit<ComponentProps<"input">, "type"> & {
	control?: ControlStore

	validators?: ValidatorFn[]

	asyncValidators?: AsyncValidatorFn[]

	parse?: ParseFn
}

export const Radio = forwardRef<RadioRef, RadioProps>((props, ref) => {
	const { name, control, value, checked, defaultChecked, disabled, readOnly, validators, asyncValidators, parse, ...restProps } = props
	const controller = useFormControl({ value: checked || defaultChecked ? value : undefined, isDisabled: disabled, isReadonly: readOnly, validators, asyncValidators, parse }, { name, control })
	const inputRef = useRef<HTMLInputElement>(null)

	useImperativeHandle<RadioRef, RadioRef>(
		ref,
		() => {
			const element = inputRef.current!
			return Object.assign(element, { controller }) as RadioRef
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
})

Radio.displayName = "Radio"
