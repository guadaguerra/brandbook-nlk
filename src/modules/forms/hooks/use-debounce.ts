"use client"
import { useEffect, useRef } from "react"
import { DebounceFn, DebounceMapFn } from "../types/common"

/**
 * Hook de debounce simple. Devuelve una función que reprograma un timer único
 * en cada invocación, cancelando el anterior.
 *
 * El ref guarda solo el timer id (no se lee `.current` durante el render) -- uso
 * válido de `useRef` bajo React Compiler/react-hooks/refs, distinto del patrón
 * prohibido de crear-y-leer durante render (D-20, reemplazo de `@wolfden-ui/system`).
 */
export function useDebounce(delay: number): DebounceFn {
	const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

	useEffect(() => {
		return () => clearTimeout(timerRef.current)
	}, [])

	return (fn) => {
		clearTimeout(timerRef.current)
		timerRef.current = setTimeout(fn, delay)
	}
}

/**
 * Hook de debounce mapeado por clave (path). Mantiene un timer independiente
 * por cada path, permitiendo debounce simultáneo de múltiples campos.
 */
export function useDebounceMap(delay: number): DebounceMapFn {
	const timersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>())

	useEffect(() => {
		const timers = timersRef.current
		return () => timers.forEach((timer) => clearTimeout(timer))
	}, [])

	return (path, fn) => {
		const timers = timersRef.current
		clearTimeout(timers.get(path))
		timers.set(path, setTimeout(fn, delay))
	}
}
