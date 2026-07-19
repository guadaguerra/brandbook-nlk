"use client"
import IMask, { Masked, type InputMask, type MaskedOptions } from "imask"
import React, { useLayoutEffect, useImperativeHandle, useRef } from "react"
import { z, ZodType } from "zod"
import { useChangeValue } from "../hooks/use-change-value"
import { useFormControl } from "../hooks/use-form-control"
import { ControlStore, FormControl } from "../types/control"

/**
 * Ref del componente NativeInput que incluye el controlador.
 */
export type NativeInputRef = HTMLInputElement & {
	/** Controlador del campo para acceso directo al estado */
	controller: FormControl
}

/**
 * Props para el componente NativeInput.
 *
 * @template M - Tipo de máscara de iMask
 */
export type NativeInputProps<M extends Masked = Masked<any>> = Omit<React.ComponentProps<"input">, "type" | "ref"> & {
	/** Tipo de input HTML */
	type?: "text" | "email" | "number" | "password" | "search" | "tel" | "url"
	/** Store de control externo (opcional, si no se proporciona busca en contexto) */
	control?: ControlStore
	/** Zod schema del campo para el caso standalone (sin <Form> circundante) */
	schema?: ZodType<string | number | readonly string[]>
	/** Configuración de máscara usando iMask */
	mask?: MaskedOptions<M>
	/** Ref que incluye tanto el elemento HTML como el controlador */
	ref?: React.Ref<NativeInputRef>
}

/**
 * Componente NativeInput controlado que se integra automáticamente con el sistema de formularios.
 * Soporta validación, máscaras de entrada y se conecta automáticamente al contexto del formulario.
 *
 * @param props - Props del componente NativeInput, incluyendo ref opcional que incluye tanto el elemento HTML como el controlador
 * @returns Elemento input controlado
 *
 * @example
 * ```tsx
 * // NativeInput independiente (standalone) con schema propio
 * <NativeInput
 *   schema={z.string().min(2, "forms.min_length")}
 *   placeholder="Nombre completo"
 * />
 *
 * // NativeInput con máscara para teléfono
 * <NativeInput
 *   name="phone"
 *   mask={{ mask: '(000) 000-0000' }}
 *   placeholder="Teléfono"
 * />
 *
 * // NativeInput dentro de formulario (automáticamente conectado)
 * <Form store={formStore}>
 *   <NativeInput name="email" type="email" placeholder="Email" />
 * </Form>
 * ```
 */
export function NativeInput(props: NativeInputProps<any>) {
	const { name, control, schema, defaultValue, value, disabled, readOnly, mask, type, ref, ...restProps } = props
	const controller = useFormControl(schema ?? z.any(), { name, control })
	const inputRef = useRef<HTMLInputElement>(null)
	const maskRef = useRef<InputMask<any> | null>(null)

	useImperativeHandle<NativeInputRef, NativeInputRef>(
		ref,
		() => {
			const element = inputRef.current!
			return Object.assign(element, { controller }) as NativeInputRef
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
