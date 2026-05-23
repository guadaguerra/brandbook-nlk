/**
 * Duck-type para detectar `ObjectId` (u otros tipos BSON con representación string).
 *
 * Por qué NO `value instanceof mongoose.Types.ObjectId`:
 *   `src/services/` es transversal. `eslint-plugin-boundaries` (eslint.config.mjs:50)
 *   bloquea `services → modules`, y `mongoose` se importa solamente desde `@/modules/database`
 *   (AGENTS.md § "Acceso a datos"). Importar mongoose acá viola la convención.
 *
 * Heurística:
 *   - `toHexString()` es el accessor canónico del BSON spec — vive desde BSON 1.0 y
 *     sobrevive renames internos del driver bson.
 *   - `_bsontype === "ObjectId"` lo agrega bson 6.x; redundancia útil como signal extra.
 *
 * Cualquier objeto que pase este check se stringifica con `.toString()` (ObjectId imprime
 * 24 hex chars; mismo formato que `_id.toHexString()`).
 */
function looksLikeObjectId(value: object): boolean {
	return (
		typeof (value as { toHexString?: unknown }).toHexString === "function" ||
		(value as { _bsontype?: unknown })._bsontype === "ObjectId"
	);
}

/**
 * Detecta objetos que no son plain objects y deben convertirse a primitivos.
 * Ej: ObjectId, Date, Buffer, Decimal128, etc.
 */
function isPlainObject(value: object): boolean {
	const proto = Object.getPrototypeOf(value);
	return proto === Object.prototype || proto === null;
}

type SerializedOptions = {
	omitedKeys?: string[];
	/**
	 * Set interno para cycle-guard: tracking de objetos ya visitados durante el walk recursivo.
	 * Prefijado con `_` para señalar "no la pases vos; el serializer la mantiene".
	 * Cuando un objeto se encuentra dos veces (referencia cíclica), `serialize` devuelve `null`
	 * en vez de overflow del call stack.
	 */
	_visited?: WeakSet<object>;
};

export type Serialized<T> = T extends null ? null : T extends undefined ? undefined : T extends Array<infer U> ? Serialized<U>[] : T extends object ? Omit<T, "_id" | "__v"> : T;

export const serialize = <T extends object>(data: T, options: SerializedOptions = {}): Serialized<T> => {
	const { omitedKeys = ["_id", "__v", "password"], _visited = new WeakSet<object>() } = options;

	if (data === null) return null as unknown as Serialized<T>;
	if (data === undefined) return undefined as unknown as Serialized<T>;
	if (typeof data === "string") return data;
	if (typeof data === "number") return data;
	if (typeof data === "boolean") return data;
	if (typeof data === "bigint") return data;
	if (data instanceof Date) return data.toISOString() as unknown as Serialized<T>;

	// ObjectId / BSON primitive con representación string (duck-typed — sin import de mongoose).
	if (looksLikeObjectId(data)) {
		return (data as { toString(): string }).toString() as unknown as Serialized<T>;
	}

	// Cycle-guard: si el objeto ya está en el path actual del walk, devolvemos null
	// para romper el ciclo y preservar el call stack. RESEARCH § A3: graceful degradation > throw.
	//
	// CR-02 fix: _visited trackea el PATH ACTUAL (DFS), no all-time-visited. Al desempilar
	// removemos el objeto del set para que dos siblings que apunten al mismo target
	// (caso típico de populate: `post.author` + `post.lastEditor` = misma User) ambos
	// se serialicen correctamente. Sin el delete, el segundo sibling devolvía null.
	if (_visited.has(data)) {
		return null as unknown as Serialized<T>;
	}
	_visited.add(data);

	let result: Serialized<T>;

	if (Array.isArray(data)) {
		result = data.map((item) =>
			typeof item === "object" && item !== null ? serialize(item, { ...options, _visited }) : item,
		) as Serialized<T>;
	} else if (!isPlainObject(data) && "toString" in data && typeof data.toString === "function") {
		result = data.toString() as unknown as Serialized<T>;
	} else {
		const newData: Record<string, unknown> = {};
		for (const key in data) {
			if (omitedKeys.includes(key)) continue;

			const item = data[key];
			if (typeof item === "object" && item !== null) {
				newData[key] = serialize(item, { ...options, _visited });
				continue;
			}

			newData[key] = item;
		}
		result = newData as Serialized<T>;
	}

	_visited.delete(data);
	return result;
};
