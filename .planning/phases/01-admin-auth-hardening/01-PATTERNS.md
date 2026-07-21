# Phase 1: Admin Auth Hardening - Pattern Map

**Mapped:** 2026-07-21
**Files analyzed:** 15 (new + modified)
**Analogs found:** 15 / 15

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|--------------------|------|-----------|-----------------|---------------|
| `src/modules/session/server/jwt.ts` (NEW) | utility (pure crypto) | transform | `src/modules/database/connect.ts` (fail-loud env pattern) | role-match |
| `src/modules/session/server/password.ts` (NEW) | utility (pure crypto) | transform | `src/modules/database/connect.ts` (fail-loud env pattern) | role-match |
| `src/modules/session/server/queries.ts` | query | request-response | `src/modules/theme/server/queries.ts` | exact |
| `src/modules/session/server/actions.ts` | action | CRUD (auth write) | `src/modules/theme/server/actions.ts` (cookie write) + itself (existing skeleton) | exact |
| `src/modules/session/server/validator.ts` | validator | transform | itself (existing `SignInBody`/`emailField`) | exact |
| `src/modules/session/store/session.ts` | store | event-driven (client state) | itself (existing store) | exact |
| `src/modules/session/components/session-provider.tsx` | provider | request-response (RSC→client bridge) | itself + `src/modules/theme/components/provider.tsx` pattern | exact |
| `src/modules/session/components/session.tsx` | component (RSC) | request-response | itself (existing) | exact |
| `src/modules/session/hooks/use-auth.ts` | hook | event-driven | itself (existing) | exact |
| `src/modules/session/types/auth.ts` | types | transform | itself (existing) | exact |
| `src/modules/database/users/model.ts` + `types.ts` | model | CRUD | itself (existing, password field comment update only) | exact |
| `src/constants/environments.ts` | config | transform | itself (`MONGODB_URI` stub → load-bearing precedent) | exact |
| `src/constants/index.ts` | config | transform | itself (existing `SESSION_STORAGE`/`SESSION_EXPIRES_IN`) | exact |
| `src/proxy.ts` | middleware | request-response | itself (existing correlation-id logic) | exact |
| `src/app/login/page.tsx` + `login-form.tsx` (NEW) | route + component | request-response | `src/app/(dev)/showcase/form/components/forms-section.tsx` + `forms-demo.actions.ts` | exact |
| `src/app/admin/page.tsx` (NEW) | route (RSC gate) | request-response | pattern documented in RESEARCH.md Pattern 4 (no live analog — first protected route) | role-match |
| `scripts/seed.ts` | script | batch | itself (existing seed script) | exact |

## Pattern Assignments

### `src/modules/session/server/password.ts` (NEW — utility, pure crypto)

**Analog:** No direct precedent in codebase (first crypto helper). Structural analog for the "fail-loud on missing config" + "pure function, no Next-API import" shape: `src/modules/database/connect.ts`.

**Imports pattern** (mirrors `database/connect.ts` lines 1-6 — no `"use server"`, no `next/headers`, safe to import from `src/proxy.ts` later if ever needed, though `password.ts` never is per AGENTS.md rule):
```typescript
import { hash, verify, Algorithm } from "@node-rs/argon2";
```

**Core pattern** — explicit OWASP-minimum options object, never bare defaults (RESEARCH Pitfall 3):
```typescript
const ARGON2_OPTIONS = { algorithm: Algorithm.Argon2id, memoryCost: 19_456, timeCost: 2, parallelism: 1 };

export const hashPassword = (plain: string): Promise<string> => hash(plain, ARGON2_OPTIONS);
export const verifyPassword = (hashed: string, plain: string): Promise<boolean> => verify(hashed, plain, ARGON2_OPTIONS);
```

**No `Logger`/`Exception`/`safe()` here** — this is a pure helper (like `src/helpers/cn.ts`, `src/helpers/omit.ts`), not a server action/query. Errors from `hash`/`verify` (malformed hash string) propagate to the caller (`signIn` in `actions.ts`), which is already inside a `try/catch` + `Exception` wrap per the standard skeleton.

---

### `src/modules/session/server/jwt.ts` (NEW — utility, pure crypto)

**Analog:** Same rationale as `password.ts` — pure, framework-agnostic, importable from both `session/server/{actions,queries}.ts` (which use `next/headers`) and `src/proxy.ts` (which uses `next/server`'s `NextRequest`/`NextResponse`). Fail-loud pattern copied verbatim in spirit from `src/modules/database/connect.ts` lines 42-48 (`DB_URI_REQUIRED`).

**Fail-loud env pattern to copy** (`src/modules/database/connect.ts:45-48`):
```typescript
if (!MONGODB_URI) {
    throw new Exception("DB_URI_REQUIRED", 500, { message: "db.uri.required" });
}
```
Mirror exactly for `SESSION_SECRET` — new `ExceptionCode` member `SESSION_SECRET_REQUIRED`, i18n key `"auth.session_secret_required"`, `status: 500` (auto-masks via `safe.ts`'s `status >= 500` rule — no new `SENSITIVE_PREFIXES` entry needed since 500 already covers it).

**Core pattern:**
```typescript
import { SignJWT, jwtVerify, errors } from "jose";
import { SESSION_EXPIRES_IN } from "@/constants";
import { SESSION_SECRET } from "@/constants/environments";
import { Exception } from "@/services/exception";
import { AuthPayload } from "../types/auth";

function getSecretKey(): Uint8Array {
    if (!SESSION_SECRET) throw new Exception("SESSION_SECRET_REQUIRED", 500, { message: "auth.session_secret_required" });
    return new TextEncoder().encode(SESSION_SECRET);
}

export async function signSessionToken(userId: string): Promise<string> {
    return new SignJWT({ type: "auth" satisfies AuthPayload["type"] })
        .setProtectedHeader({ alg: "HS256" })
        .setSubject(userId)
        .setIssuedAt()
        .setExpirationTime(Math.floor((Date.now() + SESSION_EXPIRES_IN) / 1000))
        .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<AuthPayload | null> {
    try {
        const { payload } = await jwtVerify(token, getSecretKey(), { algorithms: ["HS256"] });
        if (payload.type !== "auth" || typeof payload.sub !== "string") return null;
        return { type: "auth", userId: payload.sub };
    } catch (error) {
        if (error instanceof errors.JWTExpired || error instanceof errors.JWSSignatureVerificationFailed || error instanceof errors.JWTInvalid) {
            return null;
        }
        throw error; // genuinely unexpected — caller's safe()/try-catch handles it
    }
}
```

**ExceptionCode addition required BEFORE use** (`src/services/exception.ts` — add to the enum near the existing auth codes, e.g. after `WRONG_CREDENTIALS`):
```typescript
SESSION_SECRET_REQUIRED = "SESSION_SECRET_REQUIRED",
```

---

### `src/modules/session/server/queries.ts` (authorization/getSession — read-only)

**Analog:** `src/modules/theme/server/queries.ts` (cookie-read pattern, `safe()`-wrapped query, no writes) — same file already exists as the stub target.

**Imports pattern** (existing file, keep as-is, add `jwt.ts` + `db`):
```typescript
"use server";
import { SESSION_STORAGE } from "@/constants";
import { db } from "@/modules/database";
import { connect } from "@/modules/database/connect";
import type { DBUser } from "@/modules/database/users/types";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { cookies } from "next/headers";
import { verifySessionToken } from "./jwt";
import { Auth, AuthPayload } from "../types/auth";

const logger = new Logger("session/query");
```

**Read-only cookie pattern** (copy structure from `theme/server/queries.ts:26-40`'s `getRequestTheme` — read cookie, normalize, return typed value or `null`, NEVER `.set()`/`.delete()`):
```typescript
export const authorization = safe(async (): Promise<AuthPayload | null> => {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get(SESSION_STORAGE)?.value;
        if (!token) return null;

        return await verifySessionToken(token); // null on missing/invalid/expired — never throws for that case
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in authorization", error);
        throw new Exception();
    }
});

export const getSession = safe(async (): Promise<Auth | null> => {
    const [authError, authPayload] = await authorization();
    try {
        if (authError || !authPayload) return null;

        await connect();
        const user = await db.Users.findOne({ uid: authPayload.userId }).lean<DBUser>();
        if (!user) return null;

        return { user, expiresAt: /* derive from payload if surfaced, else omit per D-11 */ undefined };
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in get session", error);
        throw new Exception();
    }
});
```
Note: `authorization()` is itself `safe()`-wrapped so callers get `[error, payload]`; `getSession()` calling it internally must destructure the tuple (mirrors how `theme/server/actions.ts:54` calls `await authorization()` and destructures `[authError, auth]`).

**Cross-reference — how other modules already call `authorization()`** (`src/modules/theme/server/actions.ts:54-61`):
```typescript
const [authError, auth] = await authorization();
if (!authError && auth) {
    await connect();
    await db.Users.findOneAndUpdate({ uid: auth.userId }, { "preferences.theme": data.theme });
}
```
This is the exact `authorization()`-then-`db` gate pattern every future protected mutation in this codebase should replicate (D-07: no separate `requireAdmin()`).

---

### `src/modules/session/server/actions.ts` (signIn/signOut/forgot/reset stubs)

**Analog:** `src/modules/theme/server/actions.ts` for the cookie-write + flags block (lines 18-51); existing `session/server/actions.ts` for the overall skeleton (already `safe()`-wrapped, already has the try/catch/Exception shape).

**Cookie-set flags to replicate exactly** (`src/modules/theme/server/actions.ts:44-50`, same rigor required for the session cookie per CONTEXT discretion):
```typescript
cookieStore.set(SESSION_STORAGE, token, {
    maxAge: SESSION_EXPIRES_IN / 1000, // maxAge is SECONDS; SESSION_EXPIRES_IN is currently MILLISECONDS — convert
    httpOnly: true,
    secure: NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
});
```

**Core `signIn` pattern** (RESEARCH Pattern 2, timing-safe verify-always + `isEnabled` check — replaces the existing plaintext compare at `session/server/actions.ts:23-28`):
```typescript
const user = await db.Users.findOne({ email }).lean<DBUser>();

const DUMMY_HASH = "$argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHQ$c29tZWhhc2g";
const isValid = user ? await verifyPassword(user.password, password) : await verifyPassword(DUMMY_HASH, password);
if (!user || !isValid) throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });
if (!user.isEnabled) throw new Exception("USER_INACTIVE", 403, { message: "auth.user_inactive" });

const token = await signSessionToken(user.uid);
const cookieStore = await cookies();
cookieStore.set(SESSION_STORAGE, token, { /* flags above */ });

return { user }; // D-11: no raw token returned to client state
```

**`signOut` pattern** (stateless, cookie-delete only — RESEARCH Code Examples section, D-05):
```typescript
export const signOut = safe(async () => {
    try {
        const cookieStore = await cookies();
        cookieStore.delete(SESSION_STORAGE);
        return null;
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in sign out", error);
        throw new Exception();
    }
});
```

**`forgotPassword`/`resetPassword`** — keep existing stub shape verbatim (session/server/actions.ts:76-104), just annotate with `// TODO(EMAIL_DRIVER phase): ...` comment per D-03. No behavior change this phase.

**DELETE entirely:** `signUp` function (lines 36-64 of the current file) — D-02.

---

### `src/modules/session/server/validator.ts`

**Analog:** itself — `SignInBody` (lines 16-20) and the shared `emailField` helper (lines 11-14) are unchanged and reused as-is by `/login`'s `useFormObject(SignInBody)`.

**DELETE:** `SignUpBody` (lines 22-27) — D-02. Keep `ForgotPasswordBody`/`ResetPasswordBody` untouched (D-03 stubs).

---

### `src/modules/session/store/session.ts` (client Zustand store)

**Analog:** itself (existing `createStore` + Context pattern — matches `AGENTS.md` § "Estado cliente con Zustand" exactly, no other module needs changing shape).

**Drop per D-11 (raw token) and D-02 (signUp):**
```typescript
export type SessionState = {
    user: User | null;
    // token: string | null;  ← REMOVE (D-11)
};

export type SessionActions = {
    signIn: (body: SignInBody) => Promise<void>;
    // signUp REMOVED (D-02)
    signOut: () => Promise<void>;
    updateUser: (user: Partial<User>) => Promise<void>;
};

export const createSessionStore = ({ user }: SessionState) => {
    return createStore<SessionState & SessionActions>()((set, get) => ({
        user,
        signIn: async (body: SignInBody) => {
            const [error, data] = await signIn(body);
            if (error) throw error;
            set({ user: data.user }); // no token in payload
        },
        signOut: async () => {
            const [error] = await signOut();
            if (error) throw error;
            set({ user: null });
        },
        updateUser: async (updateData: Partial<User>) => {
            const { user } = get();
            if (!user) throw new Exception("USER_NOT_FOUND", 404);
            set({ user: { ...user, ...updateData } });
        },
    }));
};
```
Import line 5 drops `signUp` and `SignUpBody`.

---

### `src/modules/session/components/session-provider.tsx` + `session.tsx`

**Analog:** itself (existing files) — the `useState(() => createStore())` lazy-init pattern (lines 12-19 of `session-provider.tsx`) is already the canonical D-XX pattern documented in AGENTS.md § "Module Design" and must NOT change; only the `token` prop is dropped.

```typescript
export type SessionProviderProps = {
    user: User | null;
    // token: string | null;  ← REMOVE (D-11)
    children: React.ReactNode;
};

export const SessionProvider = ({ user, children }: SessionProviderProps) => {
    const [session] = useState(() => createSessionStore({ user }));
    return <SessionStoreContext.Provider value={session}>{children}</SessionStoreContext.Provider>;
};
```

`session.tsx` (RSC) drops the `token` prop pass-through (`session.tsx:13`):
```tsx
export async function Session({ children }: SessionProps) {
    const [error, session] = await getSession();
    if (error) return children;

    return <SessionProvider user={session?.user || null}>{children}</SessionProvider>;
}
```

**`hooks/use-auth.ts` and `hooks/use-user.ts` also need the `token` selector removed** (both currently do `useStore(session, (state) => state.token)` — this is implied cleanup from D-11, not explicitly listed in CONTEXT's file list but required for the store's type to compile). Pattern for the null-guard stays identical (`src/modules/session/hooks/use-auth.ts:8`, throws plain `Error` today — leave as-is, it's pre-existing and out of this phase's explicit scope per CONTEXT; do not silently "fix" to `Exception` unless the planner decides to).

---

### `src/modules/session/types/auth.ts`

**Analog:** itself.

```typescript
import { User } from "./user";

export type Auth = {
    user: User;
    // token: string;      ← REMOVE (D-11)
    // expiresAt: Date;    ← evaluate: non-secret, may keep if useful; RESEARCH suggests optional
};

export type AuthPayload = {
    type: "auth";
    userId: string; // sourced from JWT `sub` claim
};
```

---

### `src/modules/database/users/model.ts` + `types.ts`

**Analog:** itself — no structural change, only the doc comment on `password` (`types.ts:27`, currently `"Password hasheada. v1 plaintext ("12345"); Phase 8 introduce argon2id."`) needs updating to reflect this phase landing. `model.ts`'s `toJSON.transform` already strips `password`/`_id`/`__v` (lines 55-62) — no change needed, this is the existing two-layer defense `getSession()` relies on.

**No `role` field is added** — D-06/D-09 explicit. Do not touch the schema shape beyond the comment.

---

### `src/constants/environments.ts`

**Analog:** itself — `MONGODB_URI` (line 7) is the sibling stub that stays a bare `process.env.X` read here; the fail-loud throw happens at the point of use (`connect.ts`), NOT in `environments.ts` itself. Mirror that exact placement for `SESSION_SECRET`: leave `environments.ts` unchanged (`export const SESSION_SECRET = process.env.SESSION_SECRET;`) and add the throw inside `session/server/jwt.ts`'s `getSecretKey()` — do NOT add validation logic to `environments.ts`, which per `AGENTS.md` and existing precedent stays a pure read-through file.

---

### `src/constants/index.ts`

**Analog:** itself — `SESSION_STORAGE`/`SESSION_EXPIRES_IN` (lines 3-4) already exist and need no renaming. Caution: `SESSION_EXPIRES_IN` is in **milliseconds** (comment: "7 días en milisegundos") but `jose`'s `setExpirationTime` wants seconds (handled via `Math.floor((Date.now() + SESSION_EXPIRES_IN) / 1000)` per RESEARCH Pattern 1) and Next's `cookies().set({ maxAge })` also wants **seconds** — divide by 1000 at each call site, do not change the constant's unit (other code may depend on the millisecond value, e.g. any future absolute-expiry display).

---

### `src/proxy.ts` (sliding-renewal — D-10)

**Analog:** itself — existing correlation-id block (lines 37-51) is the exact structural template: read from `request`, compute, write to `response`, return `response`. Sliding renewal is ADDED after the existing logic, operating on the same `response` object (do not create a second `NextResponse`).

**Pattern to append** (RESEARCH Pattern 1, `src/proxy.ts` extended example) — uses `request.cookies`/`response.cookies`, NEVER `next/headers`'s `cookies()` (Pitfall 6), NEVER imports `@node-rs/argon2` (AGENTS.md explicit rule, only `jose` via `verifySessionToken`/`signSessionToken` from `jwt.ts`):
```typescript
import { SESSION_STORAGE } from "@/constants";
import { NODE_ENV } from "@/constants/environments";
import { signSessionToken, verifySessionToken } from "@/modules/session/server/jwt";

// ...inside proxy(), after the existing x-request-id block, before `return response;`:
const sessionToken = request.cookies.get(SESSION_STORAGE)?.value;
if (sessionToken) {
    const payload = await verifySessionToken(sessionToken);
    if (payload) {
        const renewed = await signSessionToken(payload.userId);
        response.cookies.set(SESSION_STORAGE, renewed, {
            maxAge: SESSION_EXPIRES_IN / 1000,
            httpOnly: true,
            secure: NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
        });
    }
    // invalid/expired: leave cookie untouched — authorization() rejects it on read, do not force-delete
}

return response;
```
Note: `proxy(request: NextRequest)` becomes `async function proxy(...)` since `verifySessionToken`/`signSessionToken` are async — verify against `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md` that an async `proxy` export is supported (RESEARCH treats this as established but the planner should confirm the exact async signature is accepted, not just that Node runtime supports async functions generally).

---

### `src/app/login/page.tsx` + `login-form.tsx` (NEW)

**Analog:** `src/app/(dev)/showcase/form/components/forms-section.tsx` (client `<Form>` composition) + `src/app/(dev)/showcase/form/components/forms-demo.actions.ts` (server action shape, already matches `signIn`'s existing skeleton) + RESEARCH Pattern 3/4 worked examples.

**Server shell** (redirect-if-authenticated, mirrors `/admin`'s inverse gate):
```tsx
import { redirect } from "next/navigation";
import { getSession } from "@/modules/session/server/queries";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
    const [error, session] = await getSession();
    if (!error && session) redirect("/admin");
    return <LoginForm />;
}
```

**Client form** — copy the `<Form>` + `Fieldset`/`NativeInput`/`FieldError` composition style verbatim from `forms-section.tsx` lines 35-98, trimmed to two fields (email/password), reusing `SignInBody` (no new validator needed):
```tsx
"use client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/button";
import { Fieldset } from "@/components/forms";
import { Form, NativeInput, useFormObject } from "@/modules/forms";
import { signIn } from "@/modules/session/server/actions";
import { SignInBody } from "@/modules/session/server/validator";

export function LoginForm() {
    const router = useRouter();
    const form = useFormObject(SignInBody);

    return (
        <Form store={form.store} action={signIn} onSuccess={() => { router.push("/admin"); router.refresh(); }}>
            {({ isSubmitting, formError }) => (
                <>
                    <Fieldset name="email" label="Email" variant="solid">
                        <NativeInput name="email" type="email" />
                    </Fieldset>
                    <Fieldset name="password" label="Password" variant="solid">
                        <NativeInput name="password" type="password" />
                    </Fieldset>
                    <Button type="submit" disabled={isSubmitting} color="primary">
                        {isSubmitting ? "..." : "Sign in"}
                    </Button>
                    {formError && <p role="alert">{String(formError.code)}</p>}
                </>
            )}
        </Form>
    );
}
```
Note: `signIn` returns `{ user }` (D-11, no token) — `<Form>`'s `action` typing (`FormAction<T, FD, R>`) infers `R` from the tuple's second element automatically (D-37), no cast needed. The cookie is already set server-side inside `signIn` before `onSuccess` fires client-side; `router.refresh()` re-runs the root layout's `getSession()` so `<Session>` picks up the new user.

---

### `src/app/admin/page.tsx` (NEW)

**Analog:** No live precedent (first protected route) — pattern fully specified in RESEARCH.md Pattern 4, itself mirroring the `authorization()`-gate convention documented in `AGENTS.md` § "Server actions y queries" (auth gate before anything else), applied here to an RSC instead of a Server Action.

```tsx
import { redirect } from "next/navigation";
import { getSession } from "@/modules/session/server/queries";

export default async function AdminPage() {
    const [error, session] = await getSession();
    if (error || !session) redirect("/login");
    return <main>Welcome, {session.user.name}. (Admin panel placeholder — Phase 5 builds the real CRUD.)</main>;
}
```
Server-side gate only — no client-side flash of protected content (Next 16 idiom, matches how `Session` RSC in `layout.tsx` already gates provider mounting).

---

### `scripts/seed.ts`

**Analog:** itself — structure (idempotent `exists()` check, `db.Users.create()` per-user to trigger hooks, `syncIndexes()` first, `mongoose.disconnect()` + `process.exit()` cleanup) is unchanged. Only the password values change from plaintext to hashed.

```typescript
import { hashPassword } from "@/modules/session/server/password";
// ...
const users = [
    { email: "joe.doe@example.com", name: "Joe Doe", password: await hashPassword("12345") },
    { email: "jane.doe@example.com", name: "Jane Doe", password: await hashPassword("12345") },
];
```
Update the header comment (lines 23-25) that currently says "Passwords PLAIN TEXT... Phase 8 introduce argon2id" — that phase has now landed as Phase 1.

---

## Shared Patterns

### Server action/query skeleton (`safe() + Exception + Logger + validate`)
**Source:** `AGENTS.md` § "Patrones obligatorios"; live examples `src/modules/theme/server/{actions,queries}.ts`, `src/modules/session/server/{actions,queries}.ts` (existing stub shape)
**Apply to:** `session/server/queries.ts`, `session/server/actions.ts` (every exported function keeps the exact try/catch/Exception-rethrow tail)
```typescript
export const fn = safe(async (body: SomeBody) => {
    try {
        const [error, data] = await validate(SomeBody, body);
        if (error) throw error;
        // ...logic
        return data;
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in ...", error);
        throw new Exception();
    }
});
```

### Cookie-write security flags
**Source:** `src/modules/theme/server/actions.ts:44-50`
**Apply to:** `session/server/actions.ts` (`signIn`), `src/proxy.ts` (sliding renewal)
```typescript
cookieStore.set(NAME, value, {
    maxAge: MAX_AGE_SECONDS,
    httpOnly: true,
    secure: NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
});
```

### `authorization()`-first gate (D-07, no `requireAdmin()`)
**Source:** `AGENTS.md` § "Server actions y queries"; live example `src/modules/theme/server/actions.ts:54-61`
**Apply to:** Any future protected server action outside this phase's scope (this phase itself only guards `/admin` RSC and does not yet add new mutations beyond auth)
```typescript
const [authError, auth] = await authorization();
if (authError) throw authError;
if (!auth) throw new Exception("UNAUTHORIZED", 401, { message: "auth.unauthorized" });
```

### `ExceptionCode` closed-enum discipline
**Source:** `src/services/exception.ts:1-36`
**Apply to:** `session/server/jwt.ts` (`SESSION_SECRET_REQUIRED`, new member, add BEFORE use); existing `WRONG_CREDENTIALS`/`USER_INACTIVE` already present and reused as-is.

### Fail-loud env access at point-of-use, not in `environments.ts`
**Source:** `src/modules/database/connect.ts:45-48` (`DB_URI_REQUIRED`)
**Apply to:** `session/server/jwt.ts`'s `getSecretKey()` (`SESSION_SECRET_REQUIRED`) — `environments.ts` itself stays a bare read-through file for both `MONGODB_URI` and `SESSION_SECRET`.

### `<Form>` + Zod-native forms engine
**Source:** `src/app/(dev)/showcase/form/components/forms-section.tsx`, `src/modules/forms/components/form.tsx` docstring
**Apply to:** `src/app/login/login-form.tsx`
```tsx
const form = useFormObject(SignInBody);
<Form store={form.store} action={signIn} onSuccess={...}>
  {({ isSubmitting, formError }) => (/* Fieldset + NativeInput + FieldError */)}
</Form>
```

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `src/app/admin/page.tsx` | route (RSC gate) | request-response | First protected route in the codebase — no prior `redirect()`-on-missing-session RSC exists. Fully specified in RESEARCH.md Pattern 4; low risk, simple 4-line pattern. |
| `src/modules/session/server/jwt.ts` | pure crypto utility | transform | First jose-based signing helper — no prior JWT code exists. RESEARCH.md Pattern 1 is the concrete, doc-verified template (cites official Next 16 + jose docs directly). |
| `src/modules/session/server/password.ts` | pure crypto utility | transform | First argon2 hashing helper — no prior password-hashing code exists (current code does plaintext compare). RESEARCH.md Pattern 2 is the concrete template. |

## Metadata

**Analog search scope:** `src/modules/session/**`, `src/modules/theme/**`, `src/modules/database/**`, `src/services/**`, `src/constants/**`, `src/proxy.ts`, `src/app/(dev)/showcase/form/**`, `src/components/{forms,button}/**`, `scripts/**`
**Files scanned:** ~35 (full session module, theme module server layer, database users model/types/connect, all services primitives, both constants files, proxy.ts, forms showcase page + 2 sub-components, check-foundations.ts)
**Pattern extraction date:** 2026-07-21
