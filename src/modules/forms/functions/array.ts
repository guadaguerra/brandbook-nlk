import { StoreApi } from "zustand"
import { createControl } from "../contexts/control"
import { AbstractStore } from "../types/abstract"
import { FormArrayState } from "../types/array"
import { DebounceFn, ValidatorError, ValidatorStatus } from "../types/common"
import { ControlSchema } from "../types/schema"

/**
 * Shape real (heterogénea) del error de cada control agregado por `getArrayState` -- refleja los
 * 3 posibles kinds resueltos por `AbstractStore<any>` (`ControlStore`/`FormArrayStore`/`FormObjectStore`).
 * `AbstractError<T>`/`AbstractState<T>` (`types/abstract.ts`) no se usan acá porque su distribución
 * sobre `T = any` colapsa a una unión que no matchea el shape real de `FormObjectState.error`
 * (propiedades opcionales -> valores `| undefined`).
 */
type ArrayControlError = ValidatorError | Record<string, ValidatorError | undefined> | ValidatorError[]

export function getArrayControl(index: number, schema: ControlSchema | AbstractStore<any>, parent: StoreApi<any>, debounce?: DebounceFn): AbstractStore<any> {
	if ("getState" in schema) {
		const control = schema as StoreApi<any>
		const current = control.getState()
		if (current.parent && current.parent !== parent) {
			console.warn("[forms] reusing a control-store already attached to a different parent -- name/parent will be overwritten; create a new control instead of reusing store references across objects/arrays")
		}
		control.setState({ name: index, parent })
		return control
	}

	const control = createControl(schema, { name: index, parent, debounce })
	return control
}

export function getArrayState(controls: Array<AbstractStore<any>>): Pick<FormArrayState, "value" | "error" | "status" | "isValid" | "isInvalid" | "isPending" | "isAllTouched" | "isDirty"> {
	const defaultState: { value: any[]; error: ArrayControlError[]; status: ValidatorStatus[]; touched: boolean[]; dirty: boolean[] } = {
		value: [],
		error: [],
		status: [],
		touched: [],
		dirty: [],
	}

	const states = controls
		.map((c) => c.getState())
		.reduce((acc, state) => {
			acc.value.push(state.value)
			acc.error.push(state.error)
			acc.status.push(state.status)
			acc.touched.push("isTouched" in state ? state.isTouched : state.isAllTouched)
			acc.dirty.push(state.isDirty)
			return acc
		}, defaultState)

	const isValid = states.status.every((status: ValidatorStatus) => status === "valid")
	const isInvalid = states.status.some((status: ValidatorStatus) => status === "invalid")
	const isPending = states.status.some((status: ValidatorStatus) => status === "validating")
	const status = isInvalid ? "invalid" : isPending ? "validating" : "valid"
	const isAllTouched = states.touched.every((touched: boolean) => touched)
	const isDirty = states.dirty.some((dirty: boolean) => dirty)

	return { value: states.value, error: states.error as FormArrayState["error"], status, isValid, isInvalid, isPending, isAllTouched, isDirty }
}
