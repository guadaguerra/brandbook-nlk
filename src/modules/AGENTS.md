# Módulos

Esta carpeta contiene los módulos de dominio de la aplicación. Cada módulo es una **isla autocontenida**: toda su lógica (servidor, estado, UI, tipos) vive adentro y sólo se comunica hacia afuera a través de `app/` que lo consume.

> Antes de crear un módulo nuevo, leé este documento completo. La estructura no es opcional: cualquier LLM que trabaje acá debe seguir exactamente las convenciones descritas, no inventar.

---

## Categorías de módulos

Existen dos tipos:

- **Módulos de infraestructura**: proveen primitivas que cruzan dominios y están diseñados para ser consumidos por otros módulos. Hoy: [`database/`](./database/) y [`session/`](./session/).
- **Módulos de dominio**: encapsulan una feature (tasks, projects, posts, etc.). No se importan entre sí.

## Reglas de comunicación

- **`app/` consume módulos.** Es el único lugar donde se compone la UI con providers/componentes de los módulos.
- **Módulos de dominio NO se importan entre sí.** Si dos features necesitan compartir lógica, subila a `src/services/` o resolvela desde `app/`. Nada de imports tipo `@/modules/tasks/...` desde `@/modules/projects/...`.
- **Cualquier módulo puede importar de un módulo de infraestructura.** Ejemplos válidos:
    - `tasks/server/queries.ts` llama a `authorization()` de `@/modules/session/server/queries` para validar que el usuario está autenticado antes de leer.
    - `tasks/server/actions.ts` lee/escribe en `db` de `@/modules/database`.
    - Un componente cliente de `tasks` usa `useUser()` de `@/modules/session/hooks/use-user` si necesita el usuario actual.
- **Los módulos de infraestructura pueden importarse entre sí.** Ej: `session/` ya importa `db` de `database/`.
- **Nunca al revés.** Un módulo de infraestructura no puede importar de un módulo de dominio (rompería su rol de primitiva reutilizable).

---

## Estructura estándar de un módulo

Tomemos `tasks` como ejemplo (no existe, es ilustrativo):

```
src/modules/tasks/
├── server/
│   ├── actions.ts        # Mutaciones server-side (createTask, updateTask, deleteTask)
│   ├── queries.ts        # Lecturas server-side (getAllTasks, getTask)
│   └── validator.ts      # Schemas de zod + tipos inferidos
├── store/
│   ├── all-tasks.ts      # Store zustand de la colección (filtros, paginación, lista)
│   └── tasks.ts          # Store zustand de una entidad individual
├── components/
│   ├── all-tasks-provider.tsx   # Conecta el store de colección con el árbol
│   ├── tasks-provider.tsx       # Conecta el store individual con el árbol
│   ├── create-task.tsx          # UI conectada al store all-tasks
│   └── update-task.tsx          # UI que puede usar cualquiera de los dos stores
├── hooks/
│   ├── use-all-tasks.ts  # Hook para consumir el store de colección
│   └── use-tasks.ts      # Hook para consumir el store individual
└── types/
    └── task.ts           # Tipo del cliente (derivado de database/types con Omit/Pick)
```

No todos los módulos necesitan colección **e** individual. Si sólo manejás una entidad (como `session`), tendrás un solo store, un provider, y los hooks que correspondan a sus slices (ej: `use-auth`, `use-user`).

### Carpetas NO permitidas

La lista canónica anterior es exhaustiva: las únicas carpetas permitidas dentro de un módulo son `server/`, `store/`, `components/`, `hooks/`, `types/`, y carpetas leaf específicas que ya usa la infra existente como `constants/` y `locales/`. Cualquier otra carpeta es violación de convención.

Casos específicos prohibidos:

- **`client/`** — NO usar. Cualquier component cliente (con `"use client"`) vive en `components/`. El mirror canónico es `src/modules/intl/components/locale-switcher.tsx`. NO usar `client/` aunque el archivo sea exclusivamente client-side — la carpeta indica rol semántico (UI component), no runtime.
- **`interfaces/`** — NO usar. La convención del template para tipos es `types/`. Tener `interfaces/` y `types/` en paralelo crea dos sources of truth para el mismo concepto y rompe la promesa de auditoría por inspección.

Contexto histórico: el módulo `theme` shipped en Phase 4 creó por error ambas carpetas (`client/` y `interfaces/`). La regla se aplicó retroactivamente vía gap-closure (Phase 4 Plan 04-09) para evitar drift; este documento la deja explícita para que el mismo feedback del dueño no recurra en futuros módulos.

---

## Convenciones por carpeta

### `server/`

Todo archivo arranca con `"use server";` y usa los servicios compartidos.

**`actions.ts`** — mutaciones:

```ts
"use server";
import { db } from "@/modules/database";
import { authorization } from "@/modules/session/server/queries";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { validate } from "@/services/validate";
import { CreateTaskBody } from "./validator";

const logger = new Logger("tasks/actions");

export const createTask = safe(async (body: CreateTaskBody) => {
    try {
        // 1. Auth gate (si la action requiere usuario autenticado)
        const [authError, auth] = await authorization();
        if (authError) throw authError;
        if (!auth) throw new Exception("UNAUTHORIZED", 401, { message: "auth.unauthorized" });

        // 2. Validación del body
        const [error, data] = await validate(CreateTaskBody, body);
        if (error) throw error;

        // 3. Lógica de negocio (acceso a db, etc.)

        return data;
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in create task", error);
        throw new Exception();
    }
});
```

Reglas:
- Toda función va envuelta en `safe(...)` → devuelve tupla `[error, data]` al consumidor.
- **Auth gate primero**: si la action/query requiere usuario autenticado, llamá a `authorization()` antes que cualquier otra cosa. Si devuelve `null`, lanzá `Exception("UNAUTHORIZED", 401, ...)`.
- Validación con `validate(Schema, body)` después del auth gate; si hay error, `throw error`.
- Logger por archivo: `new Logger("modulo/archivo")`.
- Errores de negocio se lanzan con `new Exception(code, status, { message: "i18n.key" })`.
- El `catch` final re-lanza `Exception` conocidas y envuelve cualquier otra en una `Exception()` genérica tras loguear.

> Las actions/queries del propio módulo `session/` (sign in, sign up, forgot password, etc.) son la excepción natural: no llaman a `authorization()` porque su trabajo **es** establecer la sesión.

**`queries.ts`** — lecturas: misma estructura que `actions.ts` pero sin mutaciones. Funciones tipo `getX`, `getAllX`, `authorization`.

**`validator.ts`** — schemas zod. Convención: el schema y el tipo se exportan con **el mismo nombre**, el tipo usa `z.input`:

```ts
import z from "zod";

export const CreateTaskBody = z.object({
    title: z.string().min(1, "tasks.title.required"),
});
export type CreateTaskBody = z.input<typeof CreateTaskBody>;
```

Los mensajes de error son **claves de i18n**, no strings finales.

### `store/`

Un archivo por store. Patrón: `createXStore` + `XStoreContext` + tipos `XState` / `XActions`.

```ts
"use client";
import { createContext } from "react";
import { createStore } from "zustand";

export type TasksState = { /* ... */ };
export type TasksActions = { /* ... */ };

export const createTasksStore = (initial: TasksState) => {
    return createStore<TasksState & TasksActions>()((set, get) => ({
        ...initial,
        // acciones que invocan server actions y actualizan el estado:
        // const [error, data] = await serverAction(body);
        // if (error) throw error;
        // set({ ... });
    }));
};

export type TasksStore = ReturnType<typeof createTasksStore>;
export const TasksStoreContext = createContext<TasksStore | null>(null);
```

Reglas:
- El store consume las server actions/queries y mapea su resultado al estado.
- Las acciones del store re-lanzan el error de la tupla (`if (error) throw error`) para que la UI lo capture.
- El contexto se inicializa en `null` y el provider lo rellena.

### `components/`

**Provider** (`*-provider.tsx`): client component, instancia el store una sola vez con `useState` (lazy initializer) y lo expone vía contexto.

```tsx
"use client";
import { useState } from "react";
import { createTasksStore, TasksStoreContext } from "../store/tasks";

export const TasksProvider = ({ children, ...initial }: Props) => {
    const [tasks] = useState(() => createTasksStore(initial));

    return <TasksStoreContext.Provider value={tasks}>{children}</TasksStoreContext.Provider>;
};
```

> **Por qué `useState` y no `useRef`:** React 19 + React Compiler marcan como error (`react-hooks/refs`) cualquier acceso a `ref.current` durante render. El idiom histórico `useRef + if (!ref.current) ref.current = createStore()` lee `.current` dentro de la fase de render. `useState(() => createStore(...))` da las mismas semánticas — el store se crea una sola vez por provider — sin tocar refs en render.

**Componente raíz opcional** (server): si el módulo necesita hidratar datos antes de montar el provider (caso `session/components/session.tsx`), creá un server component que llama a la query y le pasa el resultado al provider.

**UI** (`create-task.tsx`, `update-task.tsx`, etc.): client components que usan los hooks del módulo. No tocan server actions directamente — siempre vía store.

### `hooks/`

Un hook por slice lógico del store. Cada hook valida que se use dentro del provider y selecciona sólo lo que consume.

```ts
"use client";
import { use } from "react";
import { useStore } from "zustand";
import { TasksStoreContext } from "../store/tasks";

export const useAllTasks = () => {
    const store = use(TasksStoreContext);
    if (!store) throw new Error("useAllTasks must be used within a TasksProvider");

    const tasks = useStore(store, (s) => s.tasks);
    const create = useStore(store, (s) => s.create);

    return { tasks, create };
};
```

Si un hook requiere precondiciones (ej: usuario autenticado), validalas y tirá error claro como hace `use-user.ts`.

### `types/`

Tipos del **cliente**. Se derivan de `@/modules/database/types/*` con `Omit` / `Pick` para excluir campos sensibles o irrelevantes en cliente:

```ts
import { DBUser } from "@/modules/database/types/user";

export type User = Omit<DBUser, "password">;
```

Tipos compuestos (ej: `Auth = { user, token, expiresAt }`) también van acá.

---

## Convenciones de naming

| Elemento     | Patrón                                    | Ejemplo                          |
| ------------ | ----------------------------------------- | -------------------------------- |
| Carpeta      | kebab-case singular o plural según dominio | `session`, `tasks`               |
| Hook archivo | `use-*.ts`                                | `use-auth.ts`, `use-all-tasks.ts` |
| Hook export  | `useX` camelCase                          | `useAuth`, `useAllTasks`         |
| Store        | nombre de la entidad                      | `session.ts`, `all-tasks.ts`     |
| Provider     | `*-provider.tsx` + export `XProvider`     | `TasksProvider`                  |
| Validator    | schema y tipo con el **mismo nombre**     | `SignInBody` (schema + type)     |
| Logger tag   | `"modulo/archivo"`                        | `"tasks/actions"`                |

---

## Módulos de infraestructura

Algunos módulos no son features de dominio sino primitivas reutilizables. Tienen reglas y formas distintas a las de un módulo de dominio.

### `database/`

Sólo expone datos. No tiene cliente, UI ni hooks.

```
src/modules/database/
├── index.ts          # Export agrupado: export const db = { Users: UserModel, ... }
├── models/           # Datos crudos (mock actual; reemplazable por conexión real)
│   └── user.ts
└── types/            # Tipos de DB (DBUser, CommonID, CommonMetadata, etc.)
    ├── common.ts
    └── user.ts
```

Reglas específicas:
- Cada modelo nuevo se agrega en `models/` y se registra en `db` dentro de `index.ts`.
- Los tipos compartidos (`CommonID`, `CommonMetadata`, `CommonEnable`) se componen vía intersección en cada tipo de entidad.
- No agregar `server/`, `store/`, `components/` ni `hooks/`.
- Lo importan tanto módulos de dominio (para leer/escribir entidades) como `session/` (para resolver el usuario autenticado).

### `session/`

Sigue la estructura estándar de un módulo (server/store/components/hooks/types) pero está pensado como infraestructura: cualquier otro módulo puede consumirlo.

Lo que exporta para ser consumido por terceros:

| Símbolo                                     | Dónde vive                          | Para qué sirve                                                                 |
| ------------------------------------------- | ----------------------------------- | ------------------------------------------------------------------------------ |
| `authorization()`                           | `session/server/queries.ts`         | Auth gate en server actions/queries de cualquier módulo. Devuelve `AuthPayload \| null`. |
| `getSession()`                              | `session/server/queries.ts`         | Hidratar sesión completa en server components (caso `Session` en el layout).   |
| `useUser()`                                 | `session/hooks/use-user.ts`         | Acceder al `user` actual desde UI cliente que asume autenticado.                |
| `useAuth()`                                 | `session/hooks/use-auth.ts`         | Saber si está autenticado y disparar `signIn` / `signUp` / `signOut` desde UI. |
| `User`, `Auth`, `AuthPayload`               | `session/types/*`                   | Tipos del usuario/sesión a usar en cliente.                                    |

Reglas específicas:
- Las actions/queries internas del propio `session/` (sign in, sign up, etc.) **no** llaman a `authorization()` — su trabajo es crear la sesión.
- No importar de módulos de dominio (sería invertir la dependencia y romper su rol de primitiva).
- Los hooks asumen que el `<Session>` provider ya está montado en `app/layout.tsx`. Si no, tiran error claro.

---

## Consumo desde `app/`

Sólo `app/` puede:
- Renderizar el componente raíz/provider del módulo en el layout o página correspondiente.
- Componer múltiples módulos (anidando providers).

Ejemplo actual en `src/app/layout.tsx`:

```tsx
import { Session } from "@/modules/session/components/session";

export default function RootLayout({ children }: LayoutProps<"/">) {
    return (
        <html>
            <body>
                <Session>{children}</Session>
            </body>
        </html>
    );
}
```

---

## Checklist al crear un módulo nuevo

- [ ] Carpeta en `src/modules/<nombre>/` con las subcarpetas que apliquen (`server/`, `store/`, `components/`, `hooks/`, `types/`).
- [ ] `server/actions.ts` y/o `server/queries.ts` con `"use server"`, `safe()`, `Logger`, `Exception`.
- [ ] `server/validator.ts` con schemas zod (mensajes en claves i18n) si hay inputs.
- [ ] `types/*.ts` derivados de `database/types/*` cuando corresponda.
- [ ] `store/*.ts` con `createXStore`, `XStoreContext`, tipos `XState` + `XActions`.
- [ ] `components/*-provider.tsx` con `useState(() => createXStore(...))` para instanciar el store una sola vez (NO `useRef` — viola `react-hooks/refs` en React 19).
- [ ] `hooks/use-*.ts` que validan el contexto y exponen sólo los slices necesarios.
- [ ] Toda action/query que requiera usuario autenticado llama a `authorization()` **antes** de validar el body.
- [ ] Cero imports a otros módulos de dominio. Imports a módulos de infraestructura (`database/`, `session/`) sí están permitidos.
- [ ] Integrado en `app/` (layout o página) — nunca auto-montado desde otro módulo.
- [ ] Cero carpetas `client/` o `interfaces/` — components viven en `components/` (con o sin `"use client"`); tipos viven en `types/`.
