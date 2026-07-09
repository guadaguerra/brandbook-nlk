"use client"
import { useEffect } from "react"
import { AbstractControl, AbstractInternal, AbstractStore } from "../interfaces/abstract"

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
 * const passwordControl = useFormControl({
 *   value: '',
 *   asyncValidators: [checkPasswordStrength]
 * })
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
				if (state.status !== prevState.status) fn(state, prevState)
			}
		})

		return () => unsubscribe()
	}, [control, fn, ...deps])
}
