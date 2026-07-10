export type EqualTypes = string | number | boolean | null | undefined | Date | File | FileList | Set<any> | Map<any, any> | object | Array<EqualTypes>

export function equals<T extends EqualTypes>(a: T, b: T): boolean {
	if (Array.isArray(a)) {
		if (!Array.isArray(b)) return false
		if (a.length !== b.length) return false

		return a.every((v, i) => equals(v, b[i]))
	}

	if (a instanceof Date) {
		if (!(b instanceof Date)) return false
		return a.getTime() === b.getTime()
	}

	if (a instanceof File) {
		if (!(b instanceof File)) return false
		return a.name === b.name && a.size === b.size && a.lastModified === b.lastModified
	}

	if (a instanceof FileList) {
		if (!(b instanceof FileList)) return false
		const aFiles = Array.from(a)
		const bFiles = Array.from(b)
		if (aFiles.length !== bFiles.length) return false
		return aFiles.every((file, i) => equals(file, bFiles[i]))
	}

	if (a instanceof Set) {
		if (!(b instanceof Set)) return false
		if (a.size !== b.size) return false
		return Array.from(a).every((v) => b.has(v))
	}

	if (a instanceof Map) {
		if (!(b instanceof Map)) return false
		if (a.size !== b.size) return false
		return Array.from(a.entries()).every(([k, v]) => b.has(k) && equals(v, b.get(k)))
	}

	if (typeof a === "object") {
		if (typeof b !== "object") return false
		if (!a && !b) return true
		if (!a || !b) return false
		if (Object.keys(a).length !== Object.keys(b).length) return false

		return Object.keys(a).every((k) => equals((a as any)[k], (b as any)[k]))
	}

	return a === b
}
