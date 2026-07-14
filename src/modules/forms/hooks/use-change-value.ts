"use client"
import { useEffect } from "react"
import { equals, EqualTypes } from "../functions/equals"
import { AbstractControl, AbstractInternal, AbstractStore } from "../types/abstract"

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
 * const nameControl = useFormControl(z.string().min(1, "forms.required").default(""));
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
				// `control.subscribe`'s callback infers `state`/`prevState` as the union of the 3
				// `AbstractStore<T>` branches (`FormArray<unknown> | FormObjectControl<T> | FormControl<T>`)
				// because `AbstractControl<T>` is a distributive conditional type over a naked generic
				// `T` that TS can't resolve at this call site. At runtime `state`/`prevState` always
				// match the single concrete kind produced by the `control` the caller passed in --
				// these casts only satisfy the type checker, zero runtime behavior change (same
				// pattern as commit 9d20d4a). `.value` is likewise widened to `unknown[] | T | T | null`
				// by the same distribution, and every one of those is structurally an `EqualTypes`
				// member (primitive, array, or plain object) at runtime, so the cast there is safe too.
				if (!equals(state.value as EqualTypes, prevState.value as EqualTypes)) fn(state as AbstractControl<T>, prevState as AbstractControl<T>)
			}
		})

		return () => unsubscribe()
	}, [control, fn, ...deps])
}
