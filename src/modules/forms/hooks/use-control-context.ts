"use client"
import { useContext, useMemo } from "react"
import { StoreApi, useStore } from "zustand"
import { useShallow } from "zustand/shallow"
import { FormObjectContext } from "../contexts/object"
import { AbstractStore } from "../types/abstract"
import { FormObjectState } from "../types/object"

export const getControlByPath = (state: FormObjectState, path: string): any => {
	if (!path) return null

	if (path.includes(".")) {
		const pathParts = path.split(".")
		let currentStore: any = state

		for (let i = 0; i < pathParts.length; i++) {
			const part = pathParts[i]

			// Si estamos en un ObjectState, accedemos a los controls
			if ("controls" in currentStore && currentStore.controls[part]) {
				const store = currentStore.controls[part]

				// Si no es el último elemento del path, obtenemos el estado del store
				if (i < pathParts.length - 1) {
					currentStore = store.getState()
				} else {
					// Si es el último elemento, devolvemos el store
					return store
				}
			} else {
				return null
			}
		}

		return currentStore
	}

	// Para paths simples (sin puntos), devolver el control directamente
	return state.controls[path] || null
}

export function useControlContext<A = AbstractStore<any>>(name: string): A | null {
	const context = useContext(FormObjectContext)
	const object = useMemo(() => {
		if (!context || !name) {
			return {
				getState: () => null,
				subscribe: () => () => {},
				getInitialState: () => null,
				setState: () => {},
			} as StoreApi<null>
		}

		return context
	}, [context, name])

	return useStore(
		object,
		useShallow((state) => {
			if (!state || !name) return null

			return getControlByPath(state, name) as A
		})
	)
}
