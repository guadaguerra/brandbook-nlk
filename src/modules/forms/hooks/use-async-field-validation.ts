"use client"
import { useEffect, useMemo, useRef } from "react"
import { StoreApi, useStore } from "zustand"
import { Logger } from "@/services/logger"
import { ValidatorError } from "../types/common"
import { ControlStore, FormControl } from "../types/control"
import { useControlContext } from "./use-control-context"

const logger = new Logger("forms/hooks/use-async-field-validation")

/**
 * Validador async server-backed (D-09). Recibe el valor actual del control y un
 * `AbortSignal` para propagar cancelación a la request (fetch, etc).
 */
export type AsyncFieldValidatorFn<T = unknown> = (value: T, signal: AbortSignal) => Promise<ValidatorError | null>

/**
 * Orquesta validación async server-backed para un campo (D-09, FORM-04): dispara `fn`
 * solo cuando el shape-sync del campo ya pasó, con debounce opcional, cancelación via
 * `AbortController`, y proteccion last-wins via un contador de generación -- evitando
 * las race conditions del path async nativo del motor (Audit Finding 3).
 *
 * No lanza si el control no existe todavía (a diferencia de `useToast`) -- simplemente
 * no hace nada, ya que el control puede legítimamente no estar montado en el primer render.
 */
export function useAsyncFieldValidation<T = unknown>(name: string, fn: AsyncFieldValidatorFn<T>, opt: { debounce?: number } = {}): void {
	const control = useControlContext<ControlStore<T>>(name)

	// Selector tolerante a control null -- mismo patrón fake-store que use-control-context.ts.
	const store = useMemo(() => {
		if (!control) {
			return {
				getState: () => null,
				subscribe: () => () => {},
				getInitialState: () => null,
				setState: () => {},
			} as StoreApi<FormControl<T> | null>
		}

		return control as StoreApi<FormControl<T> | null>
	}, [control])

	const value = useStore(store, (state) => state?.value ?? null)
	const isShapeValid = useStore(store, (state) => state?.status !== "invalid")

	const generationRef = useRef(0)

	useEffect(() => {
		// D-09: el async solo dispara si el shape-sync ya paso (status distinto de invalid)
		if (!control || !isShapeValid) return

		const gen = ++generationRef.current
		const controller = new AbortController()

		control.setState({ status: "validating" })

		const timer = setTimeout(() => {
			fn(value as T, controller.signal)
				.then((result) => {
					// last-wins: descarta si otra generación arrancó o si esta fue abortada
					if (gen !== generationRef.current || controller.signal.aborted) return
					control.getState().setError(result)
				})
				.catch((error) => {
					// Audit Finding 4: un error de fn NUNCA llega al state del control
					logger.error("async field validation threw", error)
				})
		}, opt.debounce ?? 0)

		return () => {
			clearTimeout(timer)
			controller.abort()
		}
	}, [control, value, isShapeValid, fn, opt.debounce])
}
