"use client"
import { useEffect } from "react"
import { AbstractControl, AbstractInternal, AbstractStore } from "../types/abstract"

/**
 * Hook para reaccionar a cambios en el estado de validación de un control de formulario.
 * Se ejecuta cada vez que el estado cambia entre "valid", "invalid" o "validating".
 *
 * @template T - Tipo del valor del control
 * @param control - Store del control a observar
 * @param fn - Función callback que se ejecuta cuando cambia el estado
 * @param deps - Dependencias adicionales para el useEffect
 *
 * @example
 * ```typescript
 * const passwordControl = useFormControl(
 *   z
 *     .string()
 *     .min(8, "forms.min_length")
 *     .and(z.string().refine(async (v) => await checkPasswordStrength(v), "forms.async_error").meta({ async: true }))
 *     .default(""),
 * );
 *
 * useChangeStatus(passwordControl.store, (current, previous) => {
 *   switch (current.status) {
 *     case 'validating':
 *       console.log('Validando contraseña...')
 *       break
 *     case 'valid':
 *       console.log('Contraseña válida')
 *       break
 *     case 'invalid':
 *       console.log('Contraseña inválida')
 *       break
 *   }
 * })
 * ```
 */
export function useChangeStatus<T = any>(control: AbstractStore<T>, fn: (state: AbstractControl<T>, prevState: AbstractControl<T>) => void, deps: any[] = []): void {
	useEffect(() => {
		const unsubscribe = control.subscribe((state, prevState) => {
			const captureChange = (state as typeof state & AbstractInternal).captureChange
			if (captureChange === true || captureChange === "status") {
				// `control.subscribe`'s callback infers `state`/`prevState` as the union of the 3
				// `AbstractStore<T>` branches (`FormArray<unknown> | FormObjectControl<T> | FormControl<T>`)
				// because `AbstractControl<T>` is a distributive conditional type over a naked generic
				// `T` that TS can't resolve at this call site. At runtime `state`/`prevState` always
				// match the single concrete kind produced by the `control` the caller passed in --
				// this cast only satisfies the type checker, zero runtime behavior change (same
				// pattern as commit 9d20d4a).
				if (state.status !== prevState.status) fn(state as AbstractControl<T>, prevState as AbstractControl<T>)
			}
		})

		return () => unsubscribe()
	}, [control, fn, ...deps])
}
