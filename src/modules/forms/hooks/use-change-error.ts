"use client"
import { useEffect } from "react"
import { equals } from "../functions/equals"
import { AbstractControl, AbstractInternal, AbstractStore } from "../interfaces/abstract"

/**
 * Hook para reaccionar a cambios en los errores de un control de formulario.
 * Se ejecuta cada vez que el estado de error del control cambia.
 *
 * @template T - Tipo del valor del control
 * @param control - Store del control a observar
 * @param fn - Función callback que se ejecuta cuando cambian los errores
 * @param deps - Dependencias adicionales para el useEffect
 *
 * @example
 * ```typescript
 * const emailControl = useFormControl({
 *   value: '',
 *   validators: [Validators.required, Validators.email]
 * })
 *
 * useChangeError(emailControl.store, (current, previous) => {
 *   if (current.error) {
 *     console.log('Errores de validación:', current.error)
 *   } else {
 *     console.log('Campo válido')
 *   }
 * })
 * ```
 */
export function useChangeError<T = any>(control: AbstractStore<T>, fn: (current: AbstractControl<T>, previous: AbstractControl<T>) => void, deps: any[] = []): void {
	useEffect(() => {
		const unsubscribe = control.subscribe((state, prevState) => {
			const captureChange = (state as typeof state & AbstractInternal).captureChange
			if (captureChange === true || captureChange === "error") {
				if (!equals(state.error, prevState.error)) fn(state, prevState)
			}
		})

		return () => unsubscribe()
	}, [control, fn, ...deps])
}
