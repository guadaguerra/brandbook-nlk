# Phase 1: Admin Auth Hardening - Research

**Researched:** 2026-07-21
**Domain:** Server-side session auth (password hashing + signed session cookies) in Next.js 16 App Router / Bun / Mongoose
**Confidence:** HIGH

## Summary

This phase replaces three stubs (plaintext password compare, unsigned `crypto.randomUUID()` "token", `authorization()`/`getSession()` returning `null`) with real, verifiable auth. The template's own docs (`AGENTS.md` § proxy, `scripts/seed.ts` comments) already **name the intended package explicitly**: `@node-rs/argon2` (a NAPI-RS/Rust binding, not the node-gyp-based `argon2` package) for hashing, and `jose` for signed session tokens. Both were confirmed to exist and pass `slopcheck` legitimacy screening against the real npm registry, and `@node-rs/argon2`'s actual shipped `.d.ts` was inspected directly (not just its marketing docs).

The single most consequential architectural finding: **Next.js 16 forbids `cookies().set()` during Server Component rendering** (only inside a Server Function invocation or Route Handler), but `getSession()` — the function that hydrates the root-layout `<Session>` server component on every navigation — runs exactly in that forbidden context. This makes the "reissue on every valid request" sliding-expiration design (CONTEXT D-04) impossible to implement naively inside `authorization()`/`getSession()`. The correct Next.js-idiomatic solution — confirmed by the official proxy docs — is to perform the sliding-renewal rewrite in `src/proxy.ts` (which already runs unconditionally on every request and already rewrites headers via the identical `NextResponse` pattern used for `x-request-id`), using `request.cookies` / `response.cookies` (not `next/headers`'s `cookies()`, which is unavailable in proxy). `authorization()` then only ever *reads and verifies* — it never attempts a cookie write — which sidesteps the render-time restriction entirely. The official Next 16 proxy docs also state explicitly that Server Functions are not proxy-matched routes and that auth must additionally be re-verified inside every Server Function regardless of what the proxy already checked — validating the existing project pattern of gating each action with `authorization()` rather than trusting proxy alone.

A second load-bearing finding: the current `SessionState`/`Auth` client-facing types thread the raw session token string into client-side Zustand state and into the RSC→Client Component prop bridge (`<SessionProvider token={...}>`). Nothing in the codebase actually *uses* that client-held token value (no `fetch()` with `Authorization: Bearer`; every mutation goes through `"use server"` Server Actions which get the httpOnly cookie automatically). Continuing to return the raw JWT to the client provides no functional benefit and needlessly widens the secret's exposure surface. This is flagged as an Open Question / recommendation, not a locked decision, since CONTEXT.md's discretion list doesn't explicitly address it.

**Primary recommendation:** Hash with `@node-rs/argon2` (`Algorithm.Argon2id`, explicit OWASP-minimum params `memoryCost: 19456, timeCost: 2, parallelism: 1`) inside `signIn`; sign/verify sessions with `jose` (`SignJWT`/`jwtVerify`, `HS256`, `SESSION_SECRET`) via a new pure-crypto helper file (`src/modules/session/server/jwt.ts`) shared between `session/server/{actions,queries}.ts` (which use `cookies()` from `next/headers`) and `src/proxy.ts` (which uses `request.cookies`/`response.cookies` for the sliding-renewal rewrite); never expose the raw token string to client-side state.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Password hashing/verification | API / Backend (`session/server/actions.ts`) | — | Argon2 is CPU/memory-hard by design; must run server-side only, never in proxy (AGENTS.md explicit rule) |
| Session token sign/verify (crypto) | API / Backend (`session/server/jwt.ts`, pure functions) | Proxy (renewal) | Pure, portable jose calls; no Next-API dependency, safe to share with proxy |
| Session cookie read (per protected action) | API / Backend (`session/server/queries.ts` — `authorization()`) | — | Every mutation gate; must independently re-verify regardless of proxy (Next 16 official guidance) |
| Session cookie write (login) | API / Backend (`session/server/actions.ts` — `signIn`/`signOut`) | — | Only Server Functions/Route Handlers may `cookies().set()`/`.delete()` |
| Sliding-expiration cookie renewal | Proxy (`src/proxy.ts`) | — | Only layer that can rewrite a cookie unconditionally on every request without hitting the "no cookie writes during RSC render" restriction |
| Login form UI | Browser / Client (`/login` page, `<Form>` client component) | Frontend Server (SSR shell) | `@/modules/forms` engine is client-side reactive state; the page shell itself can be a server component that redirects if already authenticated |
| Protected `/admin` placeholder gate | Frontend Server (SSR) | — | Server Component calls `getSession()`/`redirect("/login")` before render — no client-side flash of protected content |
| Admin seed (provisioning) | Backend (script, `scripts/seed.ts`) | — | Out-of-band, `bun run seed`; not part of the request/response cycle |

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@node-rs/argon2` | `^2.0.2` | Password hashing (Argon2id) | `[VERIFIED: npm registry]` — Already named explicitly in the project's own `AGENTS.md` (§ proxy: "No importar nativos pesados: `@node-rs/argon2`, `bcrypt`, `sharp`...") and `scripts/seed.ts` comments ("Phase 8 introduce argon2id (@node-rs/argon2)"). Confirmed to exist on the npm registry (`npm view` → `2.0.2`), and its shipped `index.d.ts` was downloaded and inspected directly (not just docs). NAPI-RS binding (prebuilt per-platform binaries via `optionalDependencies`, no `postinstall` script) — this is a **different package family** from plain `argon2` (node-gyp, requires a C++ toolchain) and works correctly under Bun for normal `bun install`/`bun run` usage (confirmed via community reports on `oven-sh/bun` issue tracker; the only documented Bun caveat is `bun build --compile` single-executable bundling, which this project does not use — it ships via `next build`/`next start`). |
| `jose` | `^6.2.3` | Session token signing/verification (JWS/JWT) | `[VERIFIED: npm registry]` — confirmed via `npm view jose version` → `6.2.3`. Pure-JS/WebCrypto, zero native deps, portable across Node.js and Edge runtimes — the de-facto standard JWT library for Next.js Server Actions/Middleware/Proxy contexts (no equivalent first-party alternative; `jsonwebtoken` is Node-only and not Edge-safe). |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| *(none new)* | — | — | No additional packages required — cookie handling is native `next/headers`/`next/server`, hashing/signing cover the full surface. |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `@node-rs/argon2` | `argon2` (npm, node-gyp) | Requires a native build toolchain at install time (node-gyp), historically the package most cited as broken under Bun (`.node` addons compiled the traditional way, not N-API prebuild). `@node-rs/argon2` ships prebuilt binaries per platform and needs no compiler. |
| `@node-rs/argon2` | `Bun.password.hash()` (built-in, argon2id support) | `[ASSUMED]` Bun ships a built-in `Bun.password` API with argon2id. Rejected as primary: the app runs as a standard Next.js server (`next build`/`next start`) which is very likely deployed to Vercel's Node.js runtime (CLAUDE.md: "Vercel es el implicito deployment target"), where the `Bun` global does not exist — `Bun.password` would throw at runtime in production even though `bun run` works locally. `@node-rs/argon2` works identically under both Bun (dev) and Node.js (prod). |
| `jose` (HS256) | `jose` (EdDSA / asymmetric) | Asymmetric (Ed25519) buys nothing here — there is exactly one issuer and one verifier (this app itself), so a shared secret (`SESSION_SECRET`, already declared as a stub env var) is simpler and has one fewer moving part (no keypair generation/rotation story). HS256 is explicitly named as an option in CONTEXT.md's discretion list. |
| Sliding-renewal in `authorization()` | Sliding-renewal in `src/proxy.ts` | See Architecture Patterns — renewal-in-`authorization()` breaks the first time it's invoked from a Server Component render path (`getSession()` in the root layout), which is every single page load. Proxy is the only layer that can rewrite the cookie unconditionally. |

**Installation:**
```bash
bun add @node-rs/argon2 jose
```

**Version verification:** `npm view @node-rs/argon2 version` → `2.0.2` (checked 2026-07-21); `npm view jose version` → `6.2.3` (checked 2026-07-21). No `scripts.postinstall` on either package (checked via `npm view @node-rs/argon2 scripts` — empty; `jose` is pure JS with `"type": "module"`, no native step at all). Neither requires an entry in `package.json`'s `trustedDependencies`/`ignoreScripts` (those exist today only for `sharp`/`unrs-resolver`).

## Package Legitimacy Audit

`slopcheck` was installed (`pip install --user slopcheck`, v0.6.1) and run against the real npm registry: `slopcheck install jose @node-rs/argon2 --ecosystem npm`. **Caution for future research runs:** `slopcheck install` (without `--force` being the issue) actually performed `npm install jose @node-rs/argon2` as a side effect in this repo (it does a real install to verify installability), which transiently modified `package.json`/created an npm lockfile in this Bun-only project. This was reverted (`git checkout -- package.json`) before finishing research — the planner does not need to redo this, but should be aware `slopcheck install` is not side-effect-free and should ideally be run in a scratch directory, not the project root, in future phases.

| Package | Registry | Age | Downloads (last week) | Source Repo | slopcheck | Disposition |
|---------|----------|-----|-----------|-------------|-----------|-------------|
| `jose` | npm | ~12 years (first published 2014-02-27) | ~98.2M | `github.com/panva/jose` | `[OK]` | Approved |
| `@node-rs/argon2` | npm | ~4.5 years (first published 2021-12-29) | ~798K | `github.com/napi-rs/node-rs` | `[OK]` | Approved |

**Packages removed due to slopcheck [SLOP] verdict:** none.
**Packages flagged as suspicious [SUS]:** none.

## Architecture Patterns

### System Architecture Diagram

```text
┌───────────────────────────────────────────────────────────────────────────┐
│ EVERY REQUEST (no matcher — src/proxy.ts, Node.js runtime)                 │
│                                                                             │
│  request.cookies.get(SESSION_STORAGE) ──► jose.jwtVerify(secret) ──┐       │
│                                                                     │       │
│           valid & not expired?  ── yes ──► jose.SignJWT(new exp) ──┤       │
│                    │ no / missing                                  │       │
│                    ▼                                                │       │
│              (leave cookie untouched — do NOT force-clear)          │       │
│                                                                     ▼       │
│  response.cookies.set(SESSION_STORAGE, renewedToken, {...flags}) ◄─┘       │
│  (also still writes x-request-id, unchanged from Phase 5)                  │
└───────────────────────────────────────────────────┬───────────────────────┘
                                                      │
                    ┌─────────────────────────────────┴─────────────────────────────────┐
                    ▼                                                                     ▼
┌───────────────────────────────────────┐                       ┌───────────────────────────────────────────┐
│ SERVER COMPONENT RENDER (no writes)    │                       │ SERVER FUNCTION invocation (cookie writes OK)│
│ <Session> in root layout               │                       │ signIn / signOut / any protected action     │
│  → getSession()                        │                       │  → authorization() gate FIRST                │
│     → authorization()                  │                       │     → jwtVerify via session/server/jwt.ts    │
│        → cookies().get() [read-only]   │                       │     → cookies().get() [next/headers]         │
│        → jwtVerify via jwt.ts          │                       │  → signIn: argon2.verify(hash, password)     │
│     → db.Users.findOne({uid}) hydrate  │                       │     → cookies().set(SESSION_STORAGE, token)  │
│  → <SessionProvider user=... >         │                       │  → signOut: cookies().delete(SESSION_STORAGE)│
│     (client store: user only,          │                       │                                              │
│      NEVER the raw token — see         │                       └───────────────────────────────────────────┘
│      Common Pitfalls)                  │
└───────────────────────────────────────┘

/login (client <Form> + useFormObject(SignInBody))  ──action={signIn}──►  signIn Server Action
/admin (Server Component)  ── getSession() ──► null? redirect("/login") : render placeholder
```

### Recommended Project Structure

```
src/modules/session/
├── server/
│   ├── actions.ts         # signIn (hash-verify + cookie SET), signOut (cookie DELETE, stateless)
│   ├── queries.ts         # authorization() (verify-only, read cookie), getSession() (hydrate user)
│   ├── jwt.ts             # NEW — pure crypto: signSessionToken(payload), verifySessionToken(token)
│   ├── password.ts        # NEW — pure crypto: hashPassword(plain), verifyPassword(hash, plain)
│   └── validator.ts       # SignInBody stays; SignUpBody DELETED (D-02); ForgotPasswordBody/ResetPasswordBody stay as stubs (D-03)
├── store/session.ts        # SessionState drops `signUp`; consider dropping raw `token` field (see Pitfalls)
├── components/
│   ├── session.tsx         # unchanged shape, but hydration now real
│   └── session-provider.tsx
├── hooks/{use-auth,use-user}.ts
└── types/auth.ts            # Auth / AuthPayload — AuthPayload.userId sourced from JWT `sub` claim

src/app/
├── login/page.tsx           # NEW — server shell + client <Form> (useFormObject(SignInBody) + action={signIn})
└── admin/page.tsx            # NEW — server component placeholder, getSession() gate + redirect("/login")

src/proxy.ts                  # EXTENDED — adds sliding-renewal cookie rewrite alongside existing x-request-id logic

scripts/seed.ts                # EXTENDED — hash the two seeded passwords with hashPassword() instead of plaintext "12345"
```

### Pattern 1: Pure crypto helpers shared between Server Functions and proxy

**What:** `session/server/jwt.ts` and `session/server/password.ts` contain ONLY pure functions with no `next/headers` dependency (no `cookies()`, no `headers()`). This lets `src/proxy.ts` (which cannot use `next/headers`) import the *same* sign/verify logic used by `session/server/{actions,queries}.ts` (which use `next/headers`'s `cookies()`), eliminating drift between "what the proxy renews" and "what the gate accepts."

**When to use:** Any time a crypto/business primitive needs to be callable from both proxy (or a Route Handler) and a Server Function — keep the Next-API-specific I/O (`cookies()`/`request.cookies`) at the call site, not inside the shared helper.

**Example:**
```typescript
// src/modules/session/server/jwt.ts — pure, no "use server", no next/headers import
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

/** Never throws on a bad/expired token — an invalid session is "not authenticated", not a system error. */
export async function verifySessionToken(token: string): Promise<AuthPayload | null> {
	try {
		const { payload } = await jwtVerify(token, getSecretKey(), { algorithms: ["HS256"] });
		if (payload.type !== "auth" || typeof payload.sub !== "string") return null;
		return { type: "auth", userId: payload.sub };
	} catch (error) {
		if (error instanceof errors.JWTExpired || error instanceof errors.JWSSignatureVerificationFailed || error instanceof errors.JWTInvalid) {
			return null;
		}
		throw error; // genuinely unexpected — let the caller's safe()/try-catch handle it
	}
}
```
```typescript
// src/proxy.ts (extended) — Next-API surface is request.cookies / response.cookies, NOT next/headers
import { SESSION_STORAGE, SESSION_STORAGE_MAX_AGE } from "@/constants";
import { NODE_ENV } from "@/constants/environments";
import { signSessionToken, verifySessionToken } from "@/modules/session/server/jwt";

// ...inside proxy(), after the existing x-request-id logic, operating on the same `response`:
const sessionToken = request.cookies.get(SESSION_STORAGE)?.value;
if (sessionToken) {
	const payload = await verifySessionToken(sessionToken);
	if (payload) {
		const renewed = await signSessionToken(payload.userId);
		response.cookies.set(SESSION_STORAGE, renewed, {
			maxAge: SESSION_STORAGE_MAX_AGE,
			httpOnly: true,
			secure: NODE_ENV === "production",
			sameSite: "lax",
			path: "/",
		});
	}
	// invalid/expired: leave the cookie as-is; authorization() will reject it on read. Do not force-delete here.
}
```

### Pattern 2: Password hashing at the write boundary only

**What:** `hash()`/`verify()` from `@node-rs/argon2` called only inside `signIn` (verify) and `scripts/seed.ts` (hash at seed time) — never inside `src/proxy.ts` (AGENTS.md explicit rule against heavy natives there) and never inside a Zod schema/validator (validators must stay fast and side-effect-light; a slow Argon2 hash inside `.refine()` would run on every client-side blur/change if wired as a sync validator).

**Example:**
```typescript
// src/modules/session/server/password.ts
import { hash, verify, Algorithm } from "@node-rs/argon2";

// OWASP Password Storage Cheat Sheet minimum config for Argon2id (m=19456 KiB, t=2, p=1).
// The package's own defaults (memoryCost: 4096, timeCost: 3) sit BELOW the OWASP memory
// minimum — pass options explicitly, do not rely on library defaults.
const ARGON2_OPTIONS = { algorithm: Algorithm.Argon2id, memoryCost: 19_456, timeCost: 2, parallelism: 1 };

export const hashPassword = (plain: string): Promise<string> => hash(plain, ARGON2_OPTIONS);
export const verifyPassword = (hashed: string, plain: string): Promise<boolean> => verify(hashed, plain, ARGON2_OPTIONS);
```

```typescript
// src/modules/session/server/actions.ts (signIn, revised)
const user = await db.Users.findOne({ email }).lean<DBUser>();

// Pitfall: user-enumeration via timing. Always run a verify — against a constant dummy
// hash when no user exists — so "unknown email" and "wrong password" take the same time.
const DUMMY_HASH = "$argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHQ$c29tZWhhc2g"; // placeholder, any valid-shape PHC string
const isValid = user ? await verifyPassword(user.password, password) : await verifyPassword(DUMMY_HASH, password);
if (!user || !isValid) throw new Exception("WRONG_CREDENTIALS", 401, { message: "auth.wrong_credentials" });
if (!user.isEnabled) throw new Exception("USER_INACTIVE", 403, { message: "auth.user_inactive" }); // ExceptionCode.USER_INACTIVE already declared, unused today
```

### Pattern 3: `/login` page — reuse the existing forms engine end-to-end

**What:** The module's own `Form` component docstring (`src/modules/forms/components/form.tsx`) already documents this exact usage:
```tsx
const loginForm = useFormObject(SignInBody);
<Form store={loginForm.store} action={signIn} onSuccess={() => router.push("/")}>
  <Input name="username" placeholder="Usuario" />
  <Input name="password" type="password" placeholder="Contraseña" />
  <button type="submit">Iniciar Sesión</button>
</Form>
```
The real project components are `NativeInput`/`Fieldset`/`FieldError` from `@/modules/forms` + `@/components/forms`, exactly as used in `src/app/(dev)/showcase/form/components/forms-section.tsx`. `SignInBody` already exists in `session/server/validator.ts` and does not need to change.

**Example (adapted from the live showcase reference `forms-section.tsx`):**
```tsx
// src/app/login/page.tsx — server shell; redirect away if already authenticated
import { redirect } from "next/navigation";
import { getSession } from "@/modules/session/server/queries";
import { LoginForm } from "./login-form"; // client component

export default async function LoginPage() {
	const [error, session] = await getSession();
	if (!error && session) redirect("/admin");
	return <LoginForm />;
}
```
```tsx
// src/app/login/login-form.tsx
"use client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/button";
import { FieldError, Fieldset } from "@/components/forms";
import { Form, NativeInput, useFormObject } from "@/modules/forms";
import { useAuth } from "@/modules/session/hooks/use-auth";
import { signIn } from "@/modules/session/server/actions";
import { SignInBody } from "@/modules/session/server/validator";

export function LoginForm() {
	const router = useRouter();
	const form = useFormObject(SignInBody);
	const { signIn: storeSignIn } = useAuth(); // keeps the client store in sync (user only — see Pitfalls)

	return (
		<Form
			store={form.store}
			action={signIn}
			onSuccess={async (data) => { /* action already set the cookie server-side */ router.push("/admin"); router.refresh(); }}
		>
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

### Pattern 4: `/admin` placeholder — server-side gate, not client-side

**What:** Protect by redirecting server-side before any protected UI renders — never gate purely client-side (a client-only gate flashes protected content before the redirect fires).

```tsx
// src/app/admin/page.tsx
import { redirect } from "next/navigation";
import { getSession } from "@/modules/session/server/queries";

export default async function AdminPage() {
	const [error, session] = await getSession();
	if (error || !session) redirect("/login");
	return <main>Welcome, {session.user.name}. (Admin panel placeholder — Phase 5 builds the real CRUD.)</main>;
}
```

### Anti-Patterns to Avoid

- **Calling `cookies().set()` inside `authorization()`/`getSession()` to implement sliding expiration:** Next 16 throws when a cookie is mutated during Server Component rendering (`node_modules/next/dist/docs/.../cookies.md`: "Setting cookies is not supported during Server Component rendering"). `getSession()` is invoked from the `<Session>` Server Component on every navigation — this WILL throw the first time an authenticated user loads any page. Do the renewal in `src/proxy.ts` instead (Pattern 1).
- **Trusting proxy-only auth enforcement:** the official Next 16 proxy docs state plainly: *"Server Functions are not separate routes in this chain... a Proxy matcher that excludes a path will also skip Server Function calls... Always verify authentication and authorization inside each Server Function rather than relying on Proxy alone."* This project has no `matcher` today (proxy runs on every request), but the gate must still live in `authorization()` per-action (already the established `AGENTS.md` pattern) — proxy renewal is an optimization/UX layer, not the security boundary.
- **Reintroducing `role`/`requireAdmin()`:** explicitly rejected by CONTEXT D-06/D-07/D-09. Any authenticated session is an admin session; `authorization()` alone is the gate.
- **Using the `argon2` (node-gyp) package instead of `@node-rs/argon2`:** contradicts the template's own existing comments and risks a broken `bun install`/deploy story.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Password hashing | Custom PBKDF2/SHA-256+salt loop | `@node-rs/argon2` (`Algorithm.Argon2id`) | Argon2id is the current OWASP-recommended KDF; a hand-rolled scheme almost always under-provisions memory-hardness against GPU/ASIC cracking. |
| JWT signing/verification | Manual HMAC + base64url + JSON parsing | `jose` (`SignJWT`/`jwtVerify`) | Manual implementations routinely miss constant-time signature comparison, algorithm-confusion defenses, and clock-skew/expiry edge cases that `jose` already handles. |
| Timing-safe comparison for "user not found" vs "wrong password" | `if (user.password !== password)` (already how the stub does it — exactly the bug being fixed) | Always call `verifyPassword` (even against a dummy hash when no user exists) — see Pattern 2 | Prevents email-enumeration via response-time side channel; near-zero cost to add. |
| Cookie flags for a security-sensitive cookie | Ad-hoc `Set-Cookie` string | `cookies().set(name, value, { httpOnly, secure, sameSite, path, maxAge })` (Next 16 native, already the pattern used by `theme`/`intl` cookies in this codebase) | Mirrors an already-reviewed, already-in-repo pattern (`theme/server/actions.ts`) — no new conventions to invent. |

**Key insight:** every primitive this phase needs (hashing, signing, cookie I/O) already has either a project-internal precedent (theme cookie) or a widely-adopted library the project's own docs already anticipated (`@node-rs/argon2`, implied `jose` via the proxy comment). There is no part of this phase that legitimately needs new hand-rolled crypto.

## Common Pitfalls

### Pitfall 1: Sliding-expiration cookie write attempted from a Server Component render path
**What goes wrong:** `authorization()`/`getSession()` throws (or, if wrapped defensively in try/catch, silently no-ops) when it tries to `cookies().set(...)` because it was invoked from `<Session>` during root-layout rendering, not from a genuine Server Function call.
**Why it happens:** `authorization()` is called from BOTH contexts (protected Server Actions AND the render-time `<Session>` component) but Next 16 only allows cookie mutation in the former.
**How to avoid:** Do renewal exclusively in `src/proxy.ts` (Pattern 1); keep `authorization()`/`getSession()` strictly read+verify, no writes.
**Warning signs:** An error referencing "cookies can only be modified in a Server Action or Route Handler" surfacing on ordinary page navigation, not just on login.

### Pitfall 2: Raw JWT threaded into client-visible state
**What goes wrong:** The current `Auth`/`SessionState` types (`token: string`) and `<SessionProvider token={...}>` push the signed session token into the RSC→Client Component payload and into a Zustand store readable by any client JS. This partially defeats the purpose of `httpOnly` (the cookie itself stays safe from `document.cookie` reads, but the *same secret value* is separately exposed via props/store to any script running on the page, e.g. via XSS).
**Why it happens:** Pre-existing type shape from before real auth existed; nothing forced its removal.
**How to avoid:** Drop the raw token from what `signIn`/`getSession()` return to the client entirely. `SessionState` needs only `user: User | null` (and optionally `expiresAt: Date | null`, which is non-secret) to compute `isAuth`. This is a recommendation, not a locked CONTEXT decision — flagged in Open Questions for explicit confirmation, since it changes `types/auth.ts`, `store/session.ts`, `components/session-provider.tsx`, and both hooks.
**Warning signs:** Any code path that logs, serializes, or `console.log`s `useUser().token`/`useAuth()`'s data.

### Pitfall 3: Trusting the library's default Argon2 cost parameters
**What goes wrong:** `@node-rs/argon2`'s own defaults (`memoryCost: 4096` / 4 MiB, `timeCost: 3`) are BELOW the OWASP-recommended minimum memory cost (19 MiB) for Argon2id — verified directly from the package's shipped `index.d.ts`, not assumed from marketing copy.
**Why it happens:** Library defaults optimize for "fast enough to not annoy you in a demo," not for the current OWASP threat model.
**How to avoid:** Always pass explicit `{ algorithm: Algorithm.Argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 }` (Pattern 2) rather than calling `hash(password)` bare.
**Warning signs:** N/A — silent, since the code "works," it just hashes weaker than intended. Only caught by explicit review of the options object.

### Pitfall 4: `signIn` doesn't check `isEnabled` / relies on `softDelete` alone
**What goes wrong:** The `softDelete` Mongoose plugin already filters `deletedAt: null` transparently on `find`/`findOne`, so a soft-deleted user correctly can't be found by `signIn`'s `findOne({ email })`. But `isEnabled` (a separate flag, defaulting `true`) is NOT filtered by any plugin — a disabled-but-not-deleted admin account can still sign in unless explicitly checked.
**Why it happens:** Two different "off" states (`deletedAt` vs `isEnabled`) exist on `DBUser`; only one is enforced automatically.
**How to avoid:** Explicit `if (!user.isEnabled) throw new Exception("USER_INACTIVE", 403, ...)` in `signIn` (Pattern 2) — `ExceptionCode.USER_INACTIVE` already exists in the enum, unused today.
**Warning signs:** A disabled admin account can still authenticate.

### Pitfall 5: `SESSION_SECRET` missing or too weak, discovered only at first login attempt
**What goes wrong:** `src/constants/environments.ts` currently reads `SESSION_SECRET` with zero validation (documented in `CONCERNS.md` as an intentional Phase-1-deferred gap: "La fase consumidora decide si agregar default o throw"). Phase 1 is that consumer — if left unguarded, a missing secret surfaces as a confusing crash deep inside `jose.SignJWT(...).sign(undefinedKey)` on the FIRST login attempt in a fresh environment, rather than a clear boot-time or first-use error.
**Why it happens:** No env schema validation exists yet in this template (documented gap).
**How to avoid:** Throw a clear `Exception("SESSION_SECRET_REQUIRED", 500, {...})` (new `ExceptionCode` member) at the point of first use (mirrors `connect.ts`'s `DB_URI_REQUIRED` pattern exactly — same masking behavior since status ≥ 500 auto-masks via `safe.ts`). Add `SESSION_SECRET` to `.env.example` (currently absent — only `NEXT_PUBLIC_APP_NAME`/`MONGODB_URI` are listed).
**Warning signs:** `TypeError` deep in `jose` internals instead of a typed `Exception`.

### Pitfall 6: `next/headers`'s `cookies()` used inside `src/proxy.ts`
**What goes wrong:** `cookies()` from `next/headers` is for Server Components/Server Functions/Route Handlers — it is not the API surface available inside `proxy.ts`. Proxy uses `request.cookies` (read) and `response.cookies` (write) from the `NextRequest`/`NextResponse` objects (`next/server`).
**Why it happens:** Both APIs look similar (`.get(name)`, `.set(name, value, options)`) and it's easy to reach for the familiar one.
**How to avoid:** Import only `next/server` types in `src/proxy.ts`; keep `next/headers` imports confined to `session/server/{actions,queries}.ts`.
**Warning signs:** Import error / runtime error when `cookies` from `next/headers` is used in `proxy.ts`.

## Code Examples

### Argon2id hashing at seed time
```typescript
// scripts/seed.ts (relevant diff)
import { hashPassword } from "@/modules/session/server/password";
// ...
const users = [
	{ email: "joe.doe@example.com", name: "Joe Doe", password: await hashPassword("12345") },
	{ email: "jane.doe@example.com", name: "Jane Doe", password: await hashPassword("12345") },
];
```
Note: `db.Users.create(user)` is used per-user (already the pattern, documented as required to trigger `pre("validate")`/`pre("save")` hooks) — no schema change needed, `password` still stores a string, it's just a PHC-format Argon2 hash now instead of plaintext.

### `signOut` — stateless, cookie-only (D-05)
```typescript
// src/modules/session/server/actions.ts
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

### `authorization()` — verify-only, no cookie writes
```typescript
// src/modules/session/server/queries.ts
export const authorization = safe(async (): Promise<AuthPayload | null> => {
	try {
		const cookieStore = await cookies();
		const token = cookieStore.get(SESSION_STORAGE)?.value;
		if (!token) return null;

		return await verifySessionToken(token); // returns null on expired/tampered, never throws for that case
	} catch (error) {
		if (Exception.isException(error)) throw error;
		logger.error("unexpected error in authorization", error);
		throw new Exception();
	}
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|---------------|--------|
| bcrypt for password hashing | Argon2id | OWASP Password Storage Cheat Sheet has recommended Argon2id as the first choice for several years now | bcrypt is still acceptable per OWASP as a fallback, but Argon2id is the primary recommendation and is what the template already anticipates. |
| `middleware.ts` | `src/proxy.ts` (`proxy` named export) | Next.js 16.0.0 (per `node_modules/next/dist/docs` version history table) | Already fully migrated in this repo; documented here only because sliding-renewal logic is being ADDED to this already-migrated file. |

**Deprecated/outdated:** N/A for this phase's specific surface — no deprecated APIs are in play (cookies() async pattern, SignJWT/jwtVerify, proxy.ts are all current APIs verified against the installed `next@16.2.6`/`jose@6.2.3` docs, not training-data assumptions).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `Bun.password.hash()` (built-in Argon2id) is unavailable/unreliable under the app's actual Vercel Node.js production runtime, justifying rejecting it in favor of `@node-rs/argon2` | Alternatives Considered | If the project actually deploys with a Bun-native runtime (not confirmed — CLAUDE.md says Vercel is "implicit," `docker-compose`/deployment config is otherwise unconfirmed), `Bun.password` could have been a zero-dependency alternative. Low risk: `@node-rs/argon2` works under both runtimes, so this assumption only affects an "alternative not chosen," not the primary recommendation's correctness. |
| A2 | Dropping the raw JWT from client-visible `SessionState`/`Auth` types is a net-positive security hardening with no functional cost | Common Pitfalls #2 | If a not-yet-built feature genuinely needs the raw token client-side (e.g., a future client-side `fetch()` to an external service with `Authorization: Bearer`), removing it now would require re-threading it back later. No current code path uses it, per full-repo grep of `token` usage in `session/`. |
| A3 | `jwtVerify` should be called with an explicit `{ algorithms: ["HS256"] }` allow-list rather than relying on jose's default algorithm inference | Pattern 1 code example | This is a defense-in-depth best practice (avoids any theoretical "alg" header confusion), not something specific to this project's docs — low risk either way since `jose`'s default behavior with a raw `Uint8Array` HMAC key already restricts to symmetric algorithms, but being explicit costs nothing. |

## Open Questions (RESOLVED)

> **RESOLVED 2026-07-21** — both questions were surfaced to the owner and locked in CONTEXT.md:
> Q1 → **D-11** (drop the raw JWT from client state). Q2 → **D-10** (sliding renewal lives in `src/proxy.ts`, jose-only; `authorization()`/`getSession()` read-only). All four plans implement both resolutions.

1. **Should the raw JWT string be removed from client-facing `SessionState`/`Auth` types?** — RESOLVED: yes, see CONTEXT **D-11**.
   - What we know: Nothing in the current codebase consumes the client-held token value for anything functional (no `Authorization: Bearer` header usage anywhere in `src/`).
   - What's unclear: Whether the project owner has a near-future plan (e.g., a client-side integration, mobile app, or external API) that would need the raw token client-side.
   - Recommendation: Default to NOT exposing the raw token to the client (drop it from `SessionState`, keep `user` + optionally non-secret `expiresAt`); planner should surface this explicitly for a one-line confirmation rather than silently deciding either way, since it touches 4 files (`types/auth.ts`, `store/session.ts`, `components/session-provider.tsx`, `hooks/use-auth.ts`/`use-user.ts`) beyond the minimum "make auth real" diff.

2. **Where exactly should the sliding-expiration renewal write live if the planner prefers to avoid touching `src/proxy.ts` at all?**
   - What we know: Proxy is the only layer that can rewrite a cookie unconditionally on every request without hitting Next 16's "no cookie writes during Server Component render" restriction (Pitfall 1). Every genuine mutation *does* pass through a Server Action where `cookies().set()` is legal, so a narrower alternative — sliding only inside `authorization()` when it's provably called from a Server Function (not from `getSession()`/render) — is theoretically possible via a boolean discriminator parameter, but adds API surface (`authorization({ renew: boolean })`) that the current `src/modules/AGENTS.md` contract (`authorization(): Promise<AuthPayload | null>`, no params) doesn't have.
   - What's unclear: Whether the CONTEXT.md author's intent for D-04 ("cada request válido") means literally every HTTP request (→ proxy is required) or every mutation/action (→ a parameterized `authorization()` would suffice and avoid touching `proxy.ts`).
   - Recommendation: Proxy-based renewal (Pattern 1) is the interpretation that satisfies "cada request" literally and is the pattern this RESEARCH.md recommends; flag for discuss/planner sign-off since it means Phase 1 touches `src/proxy.ts` (not listed in CONTEXT.md's "Código a modificar" canonical refs list). — RESOLVED: proxy-based renewal chosen, see CONTEXT **D-10**.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| `SESSION_SECRET` env var | Signing/verifying every session token | ✗ (declared as unset stub in `.env.example`'s absence) | — | None — must be added to `.env.example` and set in every environment before this phase can function; recommend `Exception("SESSION_SECRET_REQUIRED", 500)` fail-loud at first use (Pitfall 5), mirroring `MONGODB_URI`'s existing `DB_URI_REQUIRED` pattern. |
| MongoDB (replica set) | `db.Users.findOne`/`create` in `signIn`/seed | ✓ (already required by Phase 2, `docker-compose.yml` provisions it) | mongo:7, replSet rs0 | — |
| `@node-rs/argon2` platform binary | Password hashing | ✓ (prebuilt binaries ship for darwin-arm64/x64, linux-x64-gnu/musl, win32 — covers local dev + typical Vercel/Docker Linux targets) | 2.0.2 | — |
| Bun (dev/build tooling) | `bun add`, `bun run seed`, `bun dev` | ✓ (already the project's package manager) | — | — |

**Missing dependencies with no fallback:**
- `SESSION_SECRET` must be generated and set (e.g., `openssl rand -base64 32`) in `.env` before `bun dev`/`bun run seed` can exercise the login flow; there is no safe default (a hardcoded fallback secret would defeat the entire point of signing).

**Missing dependencies with fallback:**
- None identified beyond the above.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | None (`jest`/`vitest`/`@testing-library`/`playwright` all absent — confirmed via `package.json` + zero `*.test.*`/`*.spec.*` files repo-wide). De facto regression suite: `scripts/check-foundations.ts`, a hand-rolled `assert()`-based script extended per phase (`bun run check:foundations`). |
| Config file | none — see Wave 0 |
| Quick run command | `bun run check:foundations` (extend with a new "Phase 1 (AUTH)" section, mirroring existing "Phase 2/3/5 (D-XX)" sections already in the file) |
| Full suite command | `bun run check:foundations` (same script — there is no separate "full" vs "quick" tier in this project) |

### Phase Requirements → Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AUTH-02 | `hashPassword`/`verifyPassword` round-trip; wrong password rejected | unit (script assert) | `bun run check:foundations` | ❌ Wave 0 — append to `scripts/check-foundations.ts` |
| AUTH-03 | `signSessionToken`/`verifySessionToken` round-trip; tampered token → `null`; expired token → `null` (use a manually-constructed already-expired JWT, not a real sleep) | unit (script assert) | `bun run check:foundations` | ❌ Wave 0 — append |
| AUTH-06 | `authorization()` returns `null` (→ 401 via a protected action) for missing/invalid/expired cookie | unit (script assert, mocking `next/headers` `cookies()` is NOT straightforward outside a request scope — see Wave 0 Gaps) | manual/checkpoint | N/A — cannot easily unit-test `cookies()`-dependent functions outside a real request; cover via browser checkpoint below |
| AUTH-01/AUTH-04/AUTH-05 | End-to-end: admin logs in with seeded credentials, session persists across refresh, `/admin` inaccessible unauthenticated, no public sign-up route exists | manual (`checkpoint:human-verify`) | Browser: (1) visit `/admin` unauth → redirected to `/login`; (2) log in with seeded email/password → land on `/admin`; (3) hard refresh → still authenticated; (4) inspect cookie in DevTools → `HttpOnly` flag set, value is an opaque JWT (not the password); (5) confirm no `/signup`-equivalent route exists | N/A — no Playwright/E2E framework installed in this project (documented, intentional v1 gap per `CONCERNS.md`) |

### Sampling Rate
- **Per task commit:** `bun run check:foundations` (covers the pure-crypto helpers)
- **Per wave merge:** `bun run check:foundations` (same command; no distinct "full suite" exists)
- **Phase gate:** `bun run check:foundations` green + the manual browser checkpoint above, both before `/gsd:verify-work`.

### Wave 0 Gaps
- [ ] `scripts/check-foundations.ts` — append a "Phase 1 (AUTH)" section asserting: `hashPassword`/`verifyPassword` round-trip + rejection of a wrong password; `signSessionToken`/`verifySessionToken` round-trip; `verifySessionToken` returns `null` for a garbage string and for a manually-signed-with-wrong-secret token; `verifySessionToken` returns `null` for a token with `setExpirationTime()` in the past.
- [ ] No new test framework install needed — the project's existing `assert()`-script convention is the correct extension point (confirmed by the file's own comment: "Phase 10 (Testing) migrará estos asserts a Vitest formal" — introducing Vitest now would be out of this phase's scope).
- [ ] `authorization()`/`getSession()`/proxy-level cookie behavior cannot be meaningfully unit-tested without a running request context or a browser — this is an accepted gap for v1 (mirrors the project's existing stance that `check-foundations.ts` + manual/showcase verification is the safety net until Phase 10).

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | `@node-rs/argon2` (Argon2id, OWASP-minimum params), constant-time-equivalent verify-always pattern (Pitfall 2/Pattern 2) to resist user-enumeration via timing |
| V3 Session Management | yes | `jose` signed JWT (HS256) in an `httpOnly`/`secure`(prod)/`sameSite=lax` cookie; server-side signature + expiration verification on every gated action (`authorization()`); stateless sign-out is an accepted v1 risk tradeoff already ratified in CONTEXT D-05 |
| V4 Access Control | yes | `authorization()` gate before `validate()` in every protected Server Action (existing `AGENTS.md`-mandated pattern); no separate role check per CONTEXT D-06/D-07 (single account class = admin) |
| V5 Input Validation | yes | `SignInBody` (Zod, i18n-keyed messages) — already exists, unchanged by this phase |
| V6 Cryptography | yes | Argon2id via `@node-rs/argon2` (never hand-rolled — see Don't Hand-Roll); HMAC-SHA256 via `jose` (never hand-rolled) |

### Known Threat Patterns for Next.js 16 + Mongoose + JWT-cookie sessions

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Plaintext/weak password storage | Information Disclosure | Argon2id hashing (this phase's core deliverable) |
| Forged/tampered session token accepted | Spoofing / Tampering | `jose.jwtVerify` with an explicit `algorithms: ["HS256"]` allow-list; reject on any `JWSSignatureVerificationFailed`/`JWTInvalid` |
| Expired token still accepted | Elevation of Privilege | `jose`'s built-in `exp` claim check (`JWTExpired` thrown automatically); `authorization()` treats this as `null` (unauthenticated), not a bypass |
| Session cookie stolen via XSS reading `document.cookie` | Information Disclosure | `httpOnly: true` (already the project's convention for the theme cookie; carried forward here) |
| Session cookie replayed cross-site (CSRF-adjacent) | Spoofing | `sameSite: "lax"` (matches existing theme-cookie convention; Next 16 Server Actions already add origin-verification on top per the theme cookie's own inline comment) |
| Session secret leaked via unmasked error | Information Disclosure | `SESSION_SECRET_REQUIRED` thrown at `status: 500` auto-masks to `INTERNAL_SERVER_ERROR` client-side via existing `safe.ts` masking (`status >= 500`); no new `SENSITIVE_PREFIXES` entry needed |
| User enumeration via login response-time difference | Information Disclosure | Always call `verifyPassword` even for a non-existent email, against a dummy hash (Pattern 2) |
| Public self-registration bypassing seed-only provisioning | Elevation of Privilege | `signUp`/`SignUpBody` deleted entirely per CONTEXT D-02 — no route exists to circumvent |

## Sources

### Primary (HIGH confidence)
- `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/cookies.md` — async `cookies()` API, "Setting cookies is not supported during Server Component rendering" constraint, `.delete()` scope rules.
- `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/redirect.md` — `redirect()` behavior/status codes.
- `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md` — proxy `request.cookies`/`response.cookies` API, "Server Functions are not separate routes... verify inside each Server Function" guidance, Node.js-by-default runtime, no-matcher = every request.
- `@node-rs/argon2@2.0.2` shipped `index.d.ts` (downloaded via `npm pack` and inspected directly) — actual `hash`/`verify`/`Options`/`Algorithm`/`Version` API surface and real default values.
- `npm view jose version` / `npm view @node-rs/argon2 version` / `npm view @node-rs/argon2 scripts` — registry-confirmed versions and absence of install scripts.
- `slopcheck install jose @node-rs/argon2 --ecosystem npm` — both `[OK]` against the live npm registry.
- Direct repo inspection: `src/modules/session/**`, `src/services/{safe,exception,validate,serialize}.ts`, `src/constants/**`, `src/modules/theme/server/{actions,queries}.ts` (cookie-flag precedent), `src/modules/forms/**`, `src/app/(dev)/showcase/form/components/forms-section.tsx`, `scripts/seed.ts`, `src/modules/database/{plugins/soft-delete.ts,types/common.ts,users/{model,types}.ts}`, `eslint.config.mjs` (module boundaries), `AGENTS.md`, `src/modules/AGENTS.md`, `CLAUDE.md`, `.planning/codebase/{ARCHITECTURE,CONVENTIONS,CONCERNS}.md`.

### Secondary (MEDIUM confidence)
- OWASP Password Storage Cheat Sheet (fetched directly) — Argon2id parameter recommendations (m=19456/t=2/p=1 among the five listed equal-strength options).
- `jose` GitHub docs (`panva/jose`, `docs/jwt/sign/classes/SignJWT.md`, `docs/jwt/verify/functions/jwtVerify.md`, `docs/util/errors/README.md`) — API shape and error class names (`JWTExpired`, `JWSSignatureVerificationFailed`, `JWTInvalid`).

### Tertiary (LOW confidence)
- WebSearch results on `@node-rs/argon2` + Bun compatibility (GitHub issue/discussion snippets, a benchmark comment on `oven-sh/bun#8409`) — corroborates that `@node-rs/argon2` works under normal Bun runtime usage with the caveat being `bun build --compile` bundling only, which this project doesn't use. Not independently re-verified by running the package under Bun in this session (would require the `MONGODB_URI`/`SESSION_SECRET` environment fully wired, out of scope for research).

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — both packages confirmed against the live registry, one inspected via its actual shipped type definitions, both explicitly pre-named in the project's own docs.
- Architecture (proxy-based sliding renewal): HIGH — grounded directly in the official Next 16 proxy/cookies docs shipped in `node_modules`, not training-data assumption.
- Pitfalls: HIGH for the Next.js-specific ones (doc-verified); MEDIUM for the "drop token from client state" recommendation (sound security reasoning, but not an externally-verifiable fact — flagged as Open Question, not asserted as settled).

**Research date:** 2026-07-21
**Valid until:** 30 days (stable APIs — Next 16/jose/argon2 are all pinned/recent releases, low churn risk over a typical single-phase execution window)
