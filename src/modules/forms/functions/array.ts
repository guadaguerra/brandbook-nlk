import { StoreApi } from "zustand"
import { createControl } from "../contexts/control"
import { AbstractState, AbstractStore } from "../interfaces/abstract"
import { FormArrayState } from "../interfaces/array"
import { DebounceFn, ValidatorError } from "../interfaces/common"
import { ControlSchema } from "../interfaces/schema"

export function getArrayControl(index: number, schema: ControlSchema | AbstractStore<any>, parent: StoreApi<any>, debounce?: DebounceFn): AbstractStore<any> {
	if ("getState" in schema) {
		const control = schema as StoreApi<any>
		control.setState({ name: index, parent })
		return control
	}

	const control = createControl(schema, { name: index, parent, debounce })
	return control
}

export function getArrayState(controls: Array<AbstractStore<any>>): Pick<FormArrayState, "value" | "error" | "status" | "isValid" | "isInvalid" | "isPending" | "isAllTouched" | "isDirty"> {
	const defaultState: AbstractState<any[]> = {
		value: [] as any,
		error: [] as Array<ValidatorError>,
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

	const isValid = states.status.every((status) => status === "valid")
	const isInvalid = states.status.some((status) => status === "invalid")
	const isPending = states.status.some((status) => status === "validating")
	const status = isInvalid ? "invalid" : isPending ? "validating" : "valid"
	const isAllTouched = states.touched.every((touched) => touched)
	const isDirty = states.dirty.some((dirty) => dirty)

	return { value: states.value, error: states.error, status, isValid, isInvalid, isPending, isAllTouched, isDirty }
}
