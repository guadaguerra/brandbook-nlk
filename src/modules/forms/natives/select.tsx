"use client"
import { ComponentProps, forwardRef, useImperativeHandle, useRef } from "react"
import { useFormControl } from "../hooks/use-form-control"
import { AsyncValidatorFn, ParseFn, ValidatorFn } from "../interfaces/common"
import { ControlStore, FormControl } from "../interfaces/control"

export type SelectRef = HTMLSelectElement & {
	controller: FormControl
}

export type SelectProps = ComponentProps<"select"> & {
	control?: ControlStore

	validators?: ValidatorFn[]

	asyncValidators?: AsyncValidatorFn[]

	parse?: ParseFn
}

export const Select = forwardRef<SelectRef, SelectProps>((props, ref) => {
	const { name, control, value, disabled, validators, asyncValidators, parse, ...restProps } = props
	const controller = useFormControl({ value, isDisabled: disabled, validators, asyncValidators, parse }, { name, control })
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
})

Select.displayName = "Select"
