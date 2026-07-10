import { StoreApi } from "zustand"
import { createControl } from "../contexts/control"
import { AbstractStore } from "../types/abstract"
import { DebounceFn, ValidatorError, ValidatorStatus } from "../types/common"
import { FormObjectControl, FormObjectState } from "../types/object"
import { ControlSchema } from "../types/schema"

/**
 * Shape real (heterogénea) del error de cada control agregado por `getObjectState` -- refleja los
 * 3 posibles kinds resueltos por `AbstractStore<any>` (`ControlStore`/`FormArrayStore`/`FormObjectStore`).
 * Ver nota equivalente en `functions/array.ts`.
 */
type ObjectControlError = ValidatorError | Record<string, ValidatorError | undefined> | ValidatorError[]

type ObjectApi<T extends object = any> = {
	get: () => FormObjectControl<T>
	set: {
		(state: FormObjectControl<T>): void
		(state: Partial<FormObjectControl<T>>): void
		(state: (state: FormObjectControl<T>) => FormObjectControl<T>): void
		(state: (state: Partial<FormObjectControl<T>>) => FormObjectControl<T>): void
	}
	debounce?: DebounceFn
}

export function getObjectControl(path: string, schema: ControlSchema | AbstractStore<any>, parent: StoreApi<any>, debounce?: DebounceFn): AbstractStore<any> {
	if ("getState" in schema) {
		const control = schema as StoreApi<any>
		const current = control.getState()
		if (current.parent && current.parent !== parent) {
			console.warn("[forms] reusing a control-store already attached to a different parent -- name/parent will be overwritten; create a new control instead of reusing store references across objects/arrays")
		}
		control.setState({ name: path, parent })
		return control
	}

	const control = createControl(schema, { name: path, parent, debounce })
	return control
}

export function getObjectState(controls: Record<string, AbstractStore<any>>): Pick<FormObjectState, "value" | "error" | "status" | "isValid" | "isInvalid" | "isPending" | "isAllTouched" | "isDirty"> {
	const defaultState: { value: Record<string, any>; error: Record<string, ObjectControlError>; status: ValidatorStatus[]; touched: boolean[]; dirty: boolean[] } = {
		value: {},
		error: {},
		status: [],
		touched: [],
		dirty: [],
	}

	const states = Object.values(controls)
		.map((c) => c.getState())
		.reduce((acc, state) => {
			acc.value[state.name] = state.value
			acc.error[state.name] = state.error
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

	return {
		value: states.value,
		error: states.error as FormObjectState["error"],
		status,
		isValid,
		isInvalid,
		isPending,
		isAllTouched,
		isDirty,
	}
}
