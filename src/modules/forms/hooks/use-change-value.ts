"use client"
import { useEffect } from "react"
import { equals } from "../functions/equals"
import { AbstractControl, AbstractInternal, AbstractStore } from "../interfaces/abstract"

/**
 * Hook para reaccionar a cambios en el valor de un control de formulario.
 * Se ejecuta cada vez que el valor del control cambia.
 *
 * @template T - Tipo del valor del control
 * @param control - Store del control a observar
 * @param fn - Función callback que se ejecuta cuando cambia el valor
 * @param deps - Dependencias adicionales para el useEffect
 *
 * @example
 * ```typescript
 * const nameControl = useFormControl({ value: '' })
 *
 * useChangeValue(nameControl.store, (current, previous) => {
 *   console.log('Valor cambió de', previous.value, 'a', current.value)
 *   // Hacer algo cuando el nombre cambia
 * })
 * ```
 */
export function useChangeValue<T = any>(control: AbstractStore<T>, fn: (state: AbstractControl<T>, prevState: AbstractControl<T>) => void, deps: any[] = []): void {
	useEffect(() => {
		const unsubscribe = control.subscribe((state, prevState) => {
			const captureChange = (state as typeof state & AbstractInternal).captureChange
			if (captureChange === true || captureChange === "value") {
				if (!equals(state.value, prevState.value)) fn(state, prevState)
			}
		})

		return () => unsubscribe()
	}, [control, fn, ...deps])
}
