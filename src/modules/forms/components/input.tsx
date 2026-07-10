"use client"
import IMask, { Masked, type InputMask, type MaskedOptions } from "imask"
import React, { useLayoutEffect, useImperativeHandle, useRef } from "react"
import { useChangeValue } from "../hooks/use-change-value"
import { useFormControl } from "../hooks/use-form-control"
import { AsyncValidatorFn, ParseFn, ValidatorFn } from "../types/common"
import { ControlStore, FormControl } from "../types/control"

/**
 * Ref del componente Input que incluye el controlador.
 */
export type InputRef = HTMLInputElement & {
	/** Controlador del campo para acceso directo al estado */
	controller: FormControl
}

/**
 * Props para el componente Input.
 *
 * @template M - Tipo de máscara de iMask
 */
export type InputProps<M extends Masked = Masked<any>> = Omit<React.ComponentProps<"input">, "type" | "ref"> & {
	/** Tipo de input HTML */
	type?: "text" | "email" | "number" | "password" | "search" | "tel" | "url"
	/** Store de control externo (opcional, si no se proporciona busca en contexto) */
	control?: ControlStore
	/** Validadores síncronos del campo */
	validators?: ValidatorFn[]
	/** Validadores asíncronos del campo */
	asyncValidators?: AsyncValidatorFn[]
	/** Configuración de máscara usando iMask */
	mask?: MaskedOptions<M>
	/** Función de parseo del valor */
	parse?: ParseFn
	/** Ref que incluye tanto el elemento HTML como el controlador */
	ref?: React.Ref<InputRef>
}

/**
 * Componente Input controlado que se integra automáticamente con el sistema de formularios.
 * Soporta validación, máscaras de entrada y se conecta automáticamente al contexto del formulario.
 *
 * @param props - Props del componente Input, incluyendo ref opcional que incluye tanto el elemento HTML como el controlador
 * @returns Elemento input controlado
 *
 * @example
 * ```tsx
 * // Input independiente
 * const nameControl = useFormControl({
 *   value: '',
 *   validators: [Validators.required, Validators.minLength(2)]
 * })
 *
 * <Input
 *   control={nameControl.store}
 *   placeholder="Nombre completo"
 * />
 *
 * // Input con máscara para teléfono
 * <Input
 *   name="phone"
 *   mask={{ mask: '(000) 000-0000' }}
 *   placeholder="Teléfono"
 * />
 *
 * // Input dentro de formulario (automáticamente conectado)
 * <Form store={formStore}>
 *   <Input name="email" type="email" placeholder="Email" />
 * </Form>
 * ```
 */
export function Input(props: InputProps<any>) {
	const { name, control, defaultValue, value, disabled, readOnly, validators, asyncValidators, mask, parse, type, ref, ...restProps } = props
	const controller = useFormControl({ value: defaultValue ?? value, isDisabled: disabled, isReadonly: readOnly, validators, asyncValidators, parse }, { name, control })
	const inputRef = useRef<HTMLInputElement>(null)
	const maskRef = useRef<InputMask<any> | null>(null)

	useImperativeHandle<InputRef, InputRef>(
		ref,
		() => {
			const element = inputRef.current!
			return Object.assign(element, { controller }) as InputRef
		},
		[controller]
	)

	useLayoutEffect(() => {
		if (!mask || !inputRef.current) return

		maskRef.current = IMask(inputRef.current, {
			...mask,
		})

		maskRef.current.value = String(controller.value)
		maskRef.current.on("accept", () => {
			controller.setValue(maskRef.current?.value ?? null)
		})

		return () => maskRef.current?.destroy()
	}, [mask, controller])

	useChangeValue(controller.store, (state) => {
		if (!maskRef.current) return
		if (maskRef.current.value === String(state.value)) return

		maskRef.current.value = String(state.value)
	})

	return (
		<input
			ref={inputRef}
			type={type || "text"}
			name={name}
			value={mask ? undefined : controller.value ?? ""}
			disabled={controller.isDisabled}
			readOnly={controller.isReadonly}
			onChange={(e) => !mask && controller.setValue(e.currentTarget.value)}
			onBlur={() => !controller.isTouched && controller.markAsTouched()}
			{...restProps}
		/>
	)
}
