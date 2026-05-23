/**
 * Enum de colecciones del proyecto. Vive en un archivo leaf (sin imports cruzados)
 * para evitar ciclos de carga entre `database/index.ts` (que importa los models)
 * y los models (que consumen `DBCollection.USERS` en su body de schema).
 *
 * Re-exportado desde `database/index.ts` para preservar la API pública
 * `import { DBCollection } from "@/modules/database"`.
 *
 * Punto de extensión documentado (DB-04): agregar una colección nueva = (a) sumar
 * entry acá, (b) crear `users/`-style folder con `model.ts` + `types.ts` +
 * `populates/`, (c) registrar el model en `db` en `index.ts`. Los consumidores
 * no se enteran (siguen usando `db.X` igual).
 */
export enum DBCollection {
	USERS = "users",
}
