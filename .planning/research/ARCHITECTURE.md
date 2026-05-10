# Architecture Patterns

**Project:** template-next-wolfden (Opinionated Next.js 16 starter scaffold)
**Researched:** 2026-05-10
**Confidence:** HIGH on existing conventions; MEDIUM on next-intl 4 + Next 16 interplay (verified via official docs); MEDIUM-LOW on adapter/forms patterns (no canonical reference for this stack — recommendations are opinionated extrapolations of the existing module conventions).

This document does NOT re-litigate the architectural decisions already encoded in `AGENTS.md` and `src/modules/AGENTS.md`. Those are the foundation. What follows is **how to extend that foundation** for the v1 features without breaking conventions.

---

## Recommended Architecture

### High-level system view (v1)

```text
┌─────────────────────────────────────────────────────────────────────────────┐
│                         BROWSER / HTTP CLIENT                                │
│   Cookie: session=<jwt>   Cookie: NEXT_LOCALE=es   Cookie: theme=dark        │
└──────────────────────┬──────────────────────────────────────────────────────┘
                       │ HTTP request
                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                src/middleware.ts  (next-intl middleware)                     │
│  - Detects/negotiates locale → rewrites /:locale prefix                      │
│  - Pass-through for static assets                                            │
└──────────────────────┬──────────────────────────────────────────────────────┘
                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                src/app/[locale]/  (App Router with i18n routing)             │
│   ┌──────────────────────┐  ┌──────────────────────┐  ┌─────────────────┐   │
│   │ (public)/            │  │ (auth)/              │  │ (dashboard)/    │   │
│   │   landing, marketing │  │  sign-in, sign-up,   │  │  settings, …    │   │
│   │   layout.tsx (public)│  │  forgot/reset/verify │  │  layout.tsx →   │   │
│   │                      │  │  layout.tsx (auth)   │  │  auth gate      │   │
│   └──────────────────────┘  └──────────────────────┘  └─────────────────┘   │
│   Composes module providers / server components ONLY. No business logic.    │
└──────────────────────┬──────────────────────────────────────────────────────┘
                       ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                       src/modules/  (Feature islands)                        │
│ ┌─────────────────────────────────────┐  ┌─────────────────────────────┐    │
│ │ Infrastructure (importable anywhere)│  │ Domain modules               │    │
│ │  • database/  (Mongoose + DBColl)   │  │  (v1 has no domain modules — │    │
│ │  • session/   (cookie auth gate)    │  │   /settings is a thin route  │    │
│ │  • intl/      (next-intl bridge)    │  │   composing session+user)    │    │
│ │  • theme/     (cookie-based theme)  │  │                              │    │
│ │  • email/     (adapter + factory)   │  │                              │    │
│ │  • upload/    (adapter + factory)   │  │                              │    │
│ │  • forms/     (zustand-based forms) │  │                              │    │
│ └────────────┬────────────────────────┘  └─────────────────────────────┘    │
│              │ uses                                                          │
└──────────────┼──────────────────────────────────────────────────────────────┘
               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                       src/services/  (Primitives)                            │
│         safe • Exception • Logger • validate • serialize                     │
│         (no new services planned for v1 — fix existing exception.ts bug)     │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Component Boundaries

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| `src/middleware.ts` (new) | Locale negotiation only (next-intl middleware). No auth checks. | Next.js runtime |
| `src/app/[locale]/layout.tsx` | Root: mounts `<Session>`, `<Theme>`, `<IntlProvider>`, `<Toaster>` in fixed order. | Module root server components |
| `src/app/[locale]/(public)/` | Public marketing routes. Layout = nav + footer. No auth gate. | session (read-only for "logged in?" badge) |
| `src/app/[locale]/(auth)/` | Pre-auth routes (sign-in, sign-up, forgot/reset/verify). Layout = centered card. Redirect to dashboard if already authenticated. | session/components, session/hooks |
| `src/app/[locale]/(dashboard)/` | Authenticated routes (settings + future apps). Layout calls `authorization()` server-side; redirect to /sign-in if null. | session/server/queries, session/hooks |
| `modules/database/` | Mongoose connection lifecycle, models keyed by `DBCollection`. Owns ALL persistence. | services/exception (for connection errors); env consts |
| `modules/session/` | Cookie issuance (set/clear), password hashing, JWT sign/verify, auth gate, sign-in/up flows. | database (Users), email (verify/reset mail), constants (SESSION_*) |
| `modules/intl/` (new infra) | `getTranslations()` re-export with i18n-error-map for Zod, locale resolution, locale switcher store. | next-intl, constants |
| `modules/theme/` (new infra) | Theme cookie read/write, `<Theme>` server component, theme store. | cookies (read on server, write via server action) |
| `modules/email/` (new infra) | `EmailService` interface + factory; default mock that logs via `Logger`. | services/logger, env |
| `modules/upload/` (new infra) | `UploadService` interface + factory; default mock returning local URL. | services/logger, env |
| `modules/forms/` (new infra) | `createFormStore` + `FormProvider` + `useForm` + bridge `useFormField`. Zod schema in, server action out. | services/validate, intl (for error i18n) |

### Critical rule reaffirmed

**Only `src/app/[locale]/layout.tsx` and route segment layouts may mount providers.** Module roots like `<Session>`, `<Theme>`, `<IntlProvider>` are server components that the layout composes — they never auto-mount themselves.

---

## Data Flow

### 1. Request → Authenticated server action → Response

```text
1. Browser POSTs form to server action (Next.js wraps it as multipart/encoded RPC).
2. Next.js validates Origin === Host (built-in CSRF protection — no token needed).
3. Server action body runs inside `safe(...)`:
   3a. `authorization()` reads session cookie via `cookies()` (Next 16 async API),
       verifies JWT signature, looks up user in db.Users, returns AuthPayload | null.
   3b. If null → throw Exception("UNAUTHORIZED", 401, { message: "auth.unauthorized" }).
   3c. `validate(SchemaBody, body)` parses input; on failure → Exception (400) with i18n.key path.
   3d. Business logic talks to `db` only (Mongoose query).
   3e. Return value flows through serialize() (strips _id/__v/password, ISO-encodes Date).
4. safe() returns [null, serialized] tuple to client store.
5. Store updates state; UI re-renders via Zustand subscription.
```

Source of CSRF guarantee: Next.js Server Actions compare `Origin` to `Host` (or `X-Forwarded-Host`) and abort if they differ. ([Next.js Data Security guide](https://nextjs.org/docs/app/guides/data-security))

### 2. Login flow (cookie issuance)

```text
1. Client → signIn server action with { email, password }.
2. Action validates body (no auth gate — this IS the gate itself).
3. db.Users.findOne({ email }) → argon2.verify(hash, password).
4. On success: build JWT { sub: userId, iat, exp }.
5. (await cookies()).set(SESSION_STORAGE, jwt, {
       httpOnly: true,
       sameSite: "lax",      // "strict" breaks cross-site nav from email links
       secure: NODE_ENV === "production",
       path: "/",
       maxAge: SESSION_EXPIRES_IN,
   });
6. Return serialized User (no password). Store sets isAuth=true.
```

Why cookies set **inside the server action** (not middleware): Next.js explicitly disallows cookie mutation outside server actions / route handlers. ([cookies API](https://nextjs.org/docs/app/api-reference/functions/cookies))

### 3. Session hydration (every page load)

```text
1. Root layout renders <Session> (server component from session/components/session.tsx).
2. <Session> calls getSession():
   - getSession() reads cookie, verifies JWT, queries db.Users, returns { user, token } | null.
3. <Session> renders <SessionProvider initial={...}>{children}</SessionProvider>.
4. SessionProvider creates store via useRef once; all client components read via useUser()/useAuth().
```

### 4. Locale resolution

```text
1. Request hits src/middleware.ts → next-intl middleware:
   - Reads Accept-Language + NEXT_LOCALE cookie.
   - Rewrites / → /es (or /en, etc.) — adds locale segment.
2. App tree is rooted at src/app/[locale]/.
3. src/i18n/request.ts (getRequestConfig):
   - Reads requestLocale, falls back to defaultLocale via hasLocale().
   - Returns { locale, messages: (await import(`./messages/${locale}.json`)).default }.
4. In each page/layout under [locale]:
   - Call setRequestLocale(locale) BEFORE any next-intl API.
   - This unlocks static rendering (otherwise everything is dynamic).
5. Zod error i18n: validator imports `t` from intl module's server helper; or schemas keep i18n keys (`"auth.email.required"`) and client resolves via `useTranslations()` when displaying.
```

`setRequestLocale` is stable in next-intl 4.x — required for static rendering. ([next-intl 4.0 docs](https://next-intl.dev/blog/next-intl-4-0))

### 5. Theme resolution (no flicker)

```text
1. <Theme> (server component) reads `theme` cookie via cookies().
2. <Theme> renders <html data-theme="dark|light" suppressHydrationWarning>.
3. Tailwind 4 @theme directive defines tokens; [data-theme="dark"] overrides them.
4. ThemeProvider (client) instantiates theme store seeded with cookie value.
5. setTheme(next) action: optimistically updates store + calls server action that
   writes the cookie. No window.localStorage involved.
6. For SSR vs prefers-color-scheme: if cookie is absent, server emits data-theme="system"
   + inline blocking script at top of <head> that reads window.matchMedia and sets the
   attribute synchronously before first paint.
```

Cookie-based theme avoids the localStorage flicker because the server already knows the theme. ([Designcise flicker-free guide](https://www.designcise.com/web/tutorial/how-to-create-non-flickering-dark-or-light-mode-toggle-in-next-js-using-cookies))

### 6. Form submission

```text
1. Page renders <FormProvider schema={SignInBody} action={signIn}><SignInForm/></FormProvider>.
2. SignInForm uses useFormField("email") → returns { value, error, touched, onChange, onBlur }.
3. On submit:
   - Store's submit() runs schema.safeParseAsync(values) — same Zod schema as server.
   - On client error → set fieldErrors, return.
   - On client success → call wrapped server action: const [err, data] = await action(values).
   - On server error → if err.code === "INVALID_REQUEST_BODY", map err.details to fieldErrors;
     otherwise set formError = err.message (i18n key) and call toast.error(t(err.message)).
4. Component renders <Input error={t(fieldError)} /> when touched && error.
```

---

## Patterns to Follow

### Pattern 1: Mongoose connection inside `modules/database/`

**What:** Mongoose connection lifecycle managed with a `globalThis`-cached promise, hot-reload safe in dev. Lives entirely inside `src/modules/database/`. Consumers continue to do `import { db } from "@/modules/database"` — they NEVER see Mongoose primitives directly.

**When:** Replacing the in-memory mock with real Mongo.

**Why globalThis cache:** Next.js dev mode hot-reloads modules, which would otherwise create a new `mongoose.connect()` call per HMR cycle, exhausting connection pool. Production serverless cold starts also benefit because the connection persists across the same Lambda invocation.

**File layout** (extends current `database/` shape — no `server/`, `store/`, `components/`, `hooks/` folders, per `src/modules/AGENTS.md`):

```
src/modules/database/
├── index.ts                    # Re-exports `db = { Users: UserModel, ... }`
├── connect.ts                  # Connection lifecycle (NEW)
├── models/
│   └── user.ts                 # Mongoose Schema + Model
└── types/
    ├── common.ts               # CommonID, CommonMetadata, CommonEnable (unchanged)
    └── user.ts                 # DBUser (unchanged shape, derived now from Schema)
```

**Skeleton:**

```ts
// src/modules/database/connect.ts
import mongoose, { type Mongoose } from "mongoose";
import { Logger } from "@/services/logger";
import { MONGODB_URI, NODE_ENV } from "@/constants/enviroments";

const logger = new Logger("database/connect");

type Cached = { conn: Mongoose | null; promise: Promise<Mongoose> | null };

const globalForMongoose = globalThis as unknown as { __mongoose?: Cached };
const cached: Cached = globalForMongoose.__mongoose ?? { conn: null, promise: null };
if (NODE_ENV !== "production") globalForMongoose.__mongoose = cached;

export const connect = async (): Promise<Mongoose> => {
    if (cached.conn) return cached.conn;
    if (!cached.promise) {
        cached.promise = mongoose
            .connect(MONGODB_URI, { bufferCommands: false })
            .then((m) => {
                logger.info("mongoose connected");
                return m;
            });
    }
    cached.conn = await cached.promise;
    return cached.conn;
};
```

```ts
// src/modules/database/models/user.ts
import { Schema, model, models, type Model } from "mongoose";
import type { DBUser } from "../types/user";

const UserSchema = new Schema<DBUser>(
    {
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        password: { type: String, required: true },
        name: { type: String, required: true },
        emailVerifiedAt: { type: Date, default: null },
    },
    { timestamps: true, collection: "users" },
);

export const UserModel: Model<DBUser> = models.User ?? model<DBUser>("User", UserSchema);
```

```ts
// src/modules/database/index.ts
import { connect } from "./connect";
import { UserModel } from "./models/user";

// Lazy-connect on first read. Each model's static methods (findOne, etc.) work after `await connect()`.
await connect();

export const db = {
    [DBCollection.USERS]: UserModel,
} as const;
```

**Convention:** Use `DBCollection` enum keys (not string literals) when keying `db`. `DBCollection.USERS = "users"` already aligns with Mongoose's `collection` option. Adding a new collection: add enum entry → create model with `collection: DBCollection.X` → register in `db`.

**Discriminators (only if needed):** For polymorphic data (e.g. `Notification` with subtypes), use `Schema({...}, { discriminatorKey: "kind", collection: DBCollection.NOTIFICATIONS })` and `BaseModel.discriminator("EmailNotif", emailSchema)`. Default `__t` key changed to `kind` for readability. ([Mongoose Discriminators](https://mongoosejs.com/docs/discriminators.html))

### Pattern 2: Custom session auth (cookie + argon2 + JWT)

**What:** Session module evolves from mock to real. Cookie issuance happens **inside server actions**; auth gate `authorization()` reads + verifies on every protected call.

**Why no NextAuth/Lucia/Better-Auth:** Project decision — zero vendor lock-in. The existing public contract (`authorization()`, `getSession()`, `useAuth()`, `useUser()`) stays unchanged; only internals change.

**File layout** (existing folder structure preserved):

```
src/modules/session/
├── server/
│   ├── actions.ts        # signIn, signUp, signOut, forgotPassword, resetPassword, verifyEmail
│   ├── queries.ts        # authorization, getSession
│   ├── validator.ts      # Zod schemas (existing, expand with reset/verify bodies)
│   ├── jwt.ts            # signJwt / verifyJwt (NEW — uses jose; reads SESSION_SECRET from constants)
│   └── password.ts       # hash / verify (NEW — wraps argon2)
├── store/session.ts      # unchanged shape
├── components/           # session.tsx, session-provider.tsx (unchanged)
├── hooks/                # use-auth.ts, use-user.ts (unchanged)
└── types/                # User, Auth, AuthPayload (unchanged)
```

**Cookie write location decision:**
- **Server action** ✅ — supported, recommended. Single concern handled in one place.
- **Middleware** ❌ — Next.js disallows cookie writes from middleware in the same response-coupled way; also middleware runs on Edge runtime where argon2 isn't available.
- **Route handler** ⚠️ — works, but we don't need extra route handlers; server actions are the canonical mutation channel in this template.

```ts
// src/modules/session/server/actions.ts (sign-in skeleton)
"use server";
import { cookies } from "next/headers";
import { db } from "@/modules/database";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { validate } from "@/services/validate";
import { SESSION_STORAGE, SESSION_EXPIRES_IN } from "@/constants";
import { NODE_ENV } from "@/constants/enviroments";
import { SignInBody } from "./validator";
import { verifyPassword } from "./password";
import { signJwt } from "./jwt";

const logger = new Logger("session/actions");

export const signIn = safe(async (body: SignInBody) => {
    try {
        const [error, data] = await validate(SignInBody, body);
        if (error) throw error;

        const user = await db[DBCollection.USERS].findOne({ email: data.email });
        if (!user) throw new Exception("INVALID_CREDENTIALS", 401, { message: "auth.invalid_credentials" });

        const ok = await verifyPassword(user.password, data.password);
        if (!ok) throw new Exception("INVALID_CREDENTIALS", 401, { message: "auth.invalid_credentials" });

        const token = await signJwt({ sub: user._id.toString() });
        (await cookies()).set(SESSION_STORAGE, token, {
            httpOnly: true,
            sameSite: "lax",
            secure: NODE_ENV === "production",
            path: "/",
            maxAge: SESSION_EXPIRES_IN,
        });

        return { user }; // serialize() will strip _id, __v, password
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in sign-in", error);
        throw new Exception();
    }
});
```

**Session refresh strategy (recommendation):** Rolling expiration via `authorization()` — if token issued > 50% of lifetime ago, sign a new one and re-set the cookie in the same response. Simpler than refresh tokens; appropriate for a session cookie auth model. (Document this as an explicit Key Decision in PROJECT.md when implementing.)

**CSRF protection:** Provided by Next.js itself for server actions (Origin/Host match + POST-only). No token machinery needed inside the template. Document in `session/` README that any custom **route handler** must add its own CSRF check.

**New `ExceptionCode` entries needed** (add to `src/types/global.d.ts` first):
`INVALID_CREDENTIALS`, `EMAIL_NOT_VERIFIED`, `USER_ALREADY_EXISTS`, `INVALID_RESET_TOKEN`, `EXPIRED_RESET_TOKEN`, `WEAK_PASSWORD`.

### Pattern 3: next-intl 4 integration

**What:** Add `[locale]` dynamic segment at the root of `src/app/`. Add `src/middleware.ts` for locale negotiation. Add `modules/intl/` as infra module exposing a `t` server helper + Zod error map.

**File layout:**

```
src/
├── middleware.ts                              # NEW — next-intl middleware (locale only)
├── i18n/
│   ├── routing.ts                             # NEW — defineRouting({ locales, defaultLocale })
│   └── request.ts                             # NEW — getRequestConfig()
├── messages/                                  # NEW — i18n catalogs at repo level (not in app/)
│   ├── en.json
│   └── es.json
├── modules/intl/                              # NEW infra module
│   ├── server/translate.ts                    # getT(locale?) wrapper for server code
│   ├── server/zod-error-map.ts                # buildZodErrorMap(t) returning Zod errorMap
│   ├── store/locale.ts                        # tiny store: currentLocale + setLocale
│   ├── components/intl.tsx                    # Server: wraps NextIntlClientProvider
│   ├── components/locale-switcher.tsx         # UI to change locale (calls server action that re-sets NEXT_LOCALE cookie)
│   └── hooks/use-locale.ts                    # locale + setLocale
└── app/[locale]/
    ├── layout.tsx                             # setRequestLocale(locale) → <Intl><Session>{children}</Session></Intl>
    └── ...
```

**`getRequestConfig` pattern:**

```ts
// src/i18n/request.ts
import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
    const requested = await requestLocale;
    const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
    return {
        locale,
        messages: (await import(`@/messages/${locale}.json`)).default,
    };
});
```

**Static rendering:** Every page/layout under `[locale]` MUST call `setRequestLocale(locale)` before any `useTranslations()` / `getTranslations()` call. Without it, every page becomes dynamically rendered. ([next-intl docs — static rendering](https://next-intl.dev/docs/getting-started/app-router/with-i18n-routing))

**Zod error resolution:** Convention "messages are i18n keys" already in `AGENTS.md`. Two-layer strategy:
1. **Validator-level:** Schemas keep i18n keys as messages (existing convention preserved).
2. **Resolution-time:** Where errors surface (server returning a tuple, client rendering a field), resolve via `t(key)` from `useTranslations` (client) or `getTranslations` (server logs only — don't ship resolved strings down; client should translate to allow language switching without re-fetching).

If a project needs cross-field message context, install `makeZodI18nMap` from `zod-i18n-map` and adapt it to next-intl's API. ([Translating zod errors with next-intl](https://www.gcasc.io/blog/next-intl-zod))

### Pattern 4: Adapter pattern for EmailService / UploadService

**What:** Lightweight DI without a container. Each adapter is a small module exporting a singleton resolved at boot from an env-driven factory.

**Why this shape:** No DI framework dependency. Tests can re-import with `vi.mock()`. Production projects swap in their concrete adapter via a single edit to `factory.ts`.

**File layout:**

```
src/modules/email/
├── server/
│   ├── service.ts            # Public API: import { emailService } from "@/modules/email/server/service"
│   ├── factory.ts            # Reads EMAIL_DRIVER env → returns concrete adapter
│   ├── interface.ts          # type EmailService = { send: (msg: EmailMessage) => Promise<void> }
│   └── adapters/
│       ├── mock.ts           # Default — logs via Logger, no I/O
│       └── (resend.ts, sendgrid.ts, …)   # Added per-project as needed
└── types/email.ts            # EmailMessage, EmailTemplate
```

**Skeleton:**

```ts
// src/modules/email/server/interface.ts
import type { EmailMessage } from "../types/email";
export interface EmailService {
    send(message: EmailMessage): Promise<void>;
}
```

```ts
// src/modules/email/server/factory.ts
import { EMAIL_DRIVER } from "@/constants/enviroments";
import { mockEmailService } from "./adapters/mock";
import type { EmailService } from "./interface";

const drivers: Record<string, () => EmailService> = {
    mock: () => mockEmailService,
    // resend: () => createResendEmailService(),  // enabled when a project adds it
};

export const createEmailService = (): EmailService => {
    const factory = drivers[EMAIL_DRIVER] ?? drivers.mock;
    return factory();
};
```

```ts
// src/modules/email/server/service.ts
import { createEmailService } from "./factory";
export const emailService = createEmailService(); // singleton via module caching
```

**Singleton via module caching:** Node/Bun caches modules per process, so importing `emailService` anywhere returns the same instance. No global container needed. ([Singleton in Node.js](https://medium.com/@moali314/singleton-dependency-injection-ioc-and-service-locator-in-node-js-9a9c7a3326b7))

**Same shape for UploadService.**

**This module category:** "Infrastructure-adapter" — a sub-flavor of infra modules. Like `database/`, they have no `store/`, `components/`, `hooks/`, `types/` (client side). All consumption is server-side.

### Pattern 5: Theming with Tailwind 4 `@theme` + cookie

**What:** Design tokens defined in `globals.css` via `@theme`. Light/dark switched via `[data-theme]` attribute on `<html>`. Theme persisted in a cookie (not localStorage). Server reads cookie and renders correct attribute → no flicker.

**File layout:**

```
src/
├── app/
│   ├── globals.css                    # @theme tokens + [data-theme="dark"] overrides
│   └── [locale]/layout.tsx            # mounts <Theme>
└── modules/theme/
    ├── server/
    │   ├── queries.ts                 # getTheme() — reads cookie
    │   └── actions.ts                 # setTheme(theme) — writes cookie
    ├── store/theme.ts                 # createThemeStore({ theme })
    ├── components/
    │   ├── theme.tsx                  # Server: reads cookie, emits <html data-theme=...>
    │   ├── theme-provider.tsx         # Client provider
    │   └── theme-toggle.tsx           # UI control
    └── hooks/use-theme.ts             # theme + setTheme
```

**Token convention** (Tailwind 4):

```css
/* src/app/globals.css */
@import "tailwindcss";

@theme {
    --color-bg: oklch(98% 0 0);
    --color-fg: oklch(15% 0 0);
    --color-primary: oklch(60% 0.15 250);
    --color-muted: oklch(70% 0 0);
    --radius-md: 0.5rem;
    --font-sans: "Inter", system-ui, sans-serif;
}

[data-theme="dark"] {
    --color-bg: oklch(15% 0 0);
    --color-fg: oklch(98% 0 0);
    --color-primary: oklch(75% 0.15 250);
    --color-muted: oklch(40% 0 0);
}
```

Tailwind 4 generates utility classes from `@theme` tokens (`bg-bg`, `text-fg`, `bg-primary`). Components consume utilities, NOT raw CSS vars — that way you can rename tokens without touching component code. ([Tailwind v4 Theme](https://tailwindcss.com/docs/theme))

**No-flicker recipe:**

```tsx
// src/modules/theme/components/theme.tsx
import { cookies } from "next/headers";
import { ThemeProvider } from "./theme-provider";
import { THEME_STORAGE } from "@/constants";

export const Theme = async ({ children }: { children: React.ReactNode }) => {
    const theme = (await cookies()).get(THEME_STORAGE)?.value ?? "system";
    return (
        <ThemeProvider initial={{ theme }}>
            {/* data-theme is set on <html> via this server component's parent (root layout) */}
            {children}
        </ThemeProvider>
    );
};
```

```tsx
// src/app/[locale]/layout.tsx (skeleton)
import { cookies } from "next/headers";
import { setRequestLocale } from "next-intl/server";
import { Theme } from "@/modules/theme/components/theme";
import { Session } from "@/modules/session/components/session";
import { Intl } from "@/modules/intl/components/intl";
import { THEME_STORAGE } from "@/constants";

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
    const { locale } = await params;
    setRequestLocale(locale);
    const theme = (await cookies()).get(THEME_STORAGE)?.value ?? "system";

    return (
        <html lang={locale} data-theme={theme} suppressHydrationWarning>
            <head>{theme === "system" && <ThemeInlineScript />}</head>
            <body>
                <Intl locale={locale}>
                    <Theme>
                        <Session>{children}</Session>
                    </Theme>
                </Intl>
            </body>
        </html>
    );
}
```

`ThemeInlineScript` is rendered only when no theme cookie is present, and synchronously sets `data-theme` from `matchMedia("(prefers-color-scheme: dark)")` before paint.

### Pattern 6: Forms module (Zustand + Zod)

**What:** A reusable forms infrastructure module. Each form instantiates a tiny store (per-form, never global) bound to a Zod schema and a server action. Provides `useForm` (whole form) and `useFormField(name)` (one field). Bridges server `Exception` details back to per-field errors.

**File layout:**

```
src/modules/forms/
├── store/form.ts                  # createFormStore<Body>(schema, action, initial)
├── components/
│   ├── form-provider.tsx          # Generic provider
│   └── form.tsx                   # <form> element wrapper that calls submit on submit
├── hooks/
│   ├── use-form.ts                # values, errors, isSubmitting, submit
│   └── use-form-field.ts          # value, error, touched, onChange, onBlur for one field
└── types/form.ts                  # FormState, FormActions, FormError
```

**State shape (per-form store):**

```ts
type FormState<Body> = {
    values: Partial<Body>;
    fieldErrors: Partial<Record<keyof Body, string>>; // i18n key
    formError: string | null;                          // i18n key
    touched: Partial<Record<keyof Body, boolean>>;
    isSubmitting: boolean;
    submitCount: number;
};

type FormActions<Body, Result> = {
    setField: <K extends keyof Body>(name: K, value: Body[K]) => void;
    setTouched: (name: keyof Body) => void;
    submit: () => Promise<Result | null>;
    reset: () => void;
};
```

**Bridge to server-action errors:** When the server returns an `Exception` of code `INVALID_REQUEST_BODY`, its `details` contains the Zod `issues` array. Map each issue's `path[0]` → `fieldErrors[path[0]] = issue.message` (which is already an i18n key per our convention).

For other codes (e.g. `INVALID_CREDENTIALS`), set `formError = exception.message` and the UI shows a toast or inline form-level message.

**Component skeleton:**

```tsx
// src/modules/forms/components/form-provider.tsx
"use client";
import { useRef } from "react";
import { createFormStore, type FormStore } from "../store/form";
import { FormStoreContext } from "../store/form-context";
import type { ZodTypeAny } from "zod";

type Props<Body, Result> = {
    schema: ZodTypeAny;
    action: (body: Body) => Promise<[ExceptionPrimitive | null, Result]>;
    initial?: Partial<Body>;
    children: React.ReactNode;
};

export function FormProvider<Body, Result>({ schema, action, initial, children }: Props<Body, Result>) {
    const ref = useRef<FormStore<Body, Result>>(null);
    if (!ref.current) ref.current = createFormStore<Body, Result>(schema, action, initial ?? {});
    return <FormStoreContext.Provider value={ref.current}>{children}</FormStoreContext.Provider>;
}
```

**This module is the LARGEST risk for "looks like the dueño wrote it" promise.** Single most important review point at v1 implementation — get the API surface right (especially how field components plug in) before building UI primitives that depend on it.

### Pattern 7: Module-boundary enforcement (build-time)

**Recommendation:** Adopt `eslint-plugin-boundaries` configured in `eslint.config.mjs`. Two rules:

1. **Element types:** Classify each folder as `app`, `module-infra`, `module-domain`, `service`, `constant`, `type`.
2. **Allowed dependencies:**
   - `app` → anything
   - `module-domain` → `module-infra`, `service`, `constant`, `type` (NOT `module-domain` siblings)
   - `module-infra` → `service`, `constant`, `type`, other `module-infra` (NOT `module-domain`)
   - `service` → `constant`, `type` only
   - `constant`, `type` → none

Catches cross-domain imports at lint time → CI fails. ([eslint-plugin-boundaries](https://github.com/javierbrea/eslint-plugin-boundaries))

**Alternative considered:** `dependency-cruiser` is more powerful (circular deps, orphans, visualization) but is a separate command rather than inline ESLint feedback. ([Comparison](https://www.stefanos-lignos.dev/posts/nx-module-boundaries))

**Recommendation:** Start with `eslint-plugin-boundaries` (inline feedback, fewer commands). Add `dependency-cruiser` only if circular-dep issues emerge.

### Pattern 8: Route group layout

**Convention:**

```
src/app/[locale]/
├── layout.tsx                # Root: <Intl><Theme><Session></Session></Theme></Intl>
├── (public)/
│   ├── layout.tsx            # Public header/footer
│   └── page.tsx              # Landing
├── (auth)/
│   ├── layout.tsx            # Centered card; redirects if already authenticated
│   ├── sign-in/page.tsx
│   ├── sign-up/page.tsx
│   ├── forgot-password/page.tsx
│   ├── reset-password/[token]/page.tsx
│   └── verify-email/[token]/page.tsx
└── (dashboard)/
    ├── layout.tsx            # Auth gate (server: authorization()); sidebar + topbar
    └── settings/
        ├── page.tsx
        ├── profile/page.tsx
        ├── password/page.tsx
        └── language/page.tsx
```

Parentheses prevent the segment from appearing in the URL (`/(auth)/sign-in` → `/sign-in`). ([Next.js Route Groups](https://nextjs.org/docs/app/api-reference/file-conventions/route-groups))

**Naming:** lowercase, no abbreviations. `(public)`, `(auth)`, `(dashboard)`. Consistent with the kebab-case file convention already mandated by `AGENTS.md`.

**Auth gate in dashboard layout:**

```tsx
// src/app/[locale]/(dashboard)/layout.tsx
import { redirect } from "next/navigation";
import { authorization } from "@/modules/session/server/queries";

export default async function DashboardLayout({ children }: LayoutProps<"/[locale]/(dashboard)">) {
    const [error, auth] = await authorization();
    if (error || !auth) redirect("/sign-in");
    return <DashboardChrome>{children}</DashboardChrome>;
}
```

This is the single auth gate per layout. Individual pages don't re-check — the layout protects them all.

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Mongoose connection outside `database/`

**What:** Importing `mongoose` from anywhere except `src/modules/database/`.
**Why bad:** Breaks the single-data-access constraint. Multiple `mongoose.connect()` calls leak pools.
**Instead:** Always do `import { db } from "@/modules/database"`. If you need a Mongoose primitive (e.g. `ObjectId`), re-export it from `database/`.

### Anti-Pattern 2: Setting session cookies from middleware

**What:** `src/middleware.ts` calling `response.cookies.set(SESSION_STORAGE, ...)`.
**Why bad:** (a) Edge runtime lacks argon2/JWT-signing libs. (b) Mixes concerns — middleware should do locale only. (c) Hides auth state mutation from grep-ability.
**Instead:** All cookie writes for session happen inside `src/modules/session/server/actions.ts`. Middleware is locale-only.

### Anti-Pattern 3: Using `next-themes` (or similar lib) instead of the cookie-based theme module

**What:** Reaching for a vendor lib for theming.
**Why bad:** Couples the template to an external dep; `next-themes` uses localStorage by default which causes flicker without specific configuration; v1 wants control over the convention.
**Instead:** Roll the cookie-based theme module described above. ~100 LoC total.

### Anti-Pattern 4: Forms talking to server actions directly (bypassing the form store)

**What:** A `<SignInForm>` component calling `signIn(values)` directly from its `onSubmit`.
**Why bad:** Duplicates error-mapping logic in every form; the form store exists precisely to centralize this.
**Instead:** Always pass `action={signIn}` to `FormProvider`; component consumes `submit` from `useForm()`.

### Anti-Pattern 5: i18n key strings inside component JSX

**What:** `<p>{t("auth.email.required")}</p>` scattered everywhere.
**Why bad:** Hard to refactor key names; messages become coupled to component locations.
**Instead:** Build a small UI primitive `<T id="auth.email.required" />` if it improves grep-ability — or live with the convention. (Open question to revisit when first usage shows up.)

### Anti-Pattern 6: Mounting providers inside modules

**What:** `<Session>` rendering `<ThemeProvider>` internally because "they go together".
**Why bad:** Reaffirmed in `src/modules/AGENTS.md` — only `app/` mounts providers. Modules that auto-mount each other create double instances and tight coupling.
**Instead:** Compose all module roots in `src/app/[locale]/layout.tsx`. Document the required mount order there.

---

## Scalability Considerations

This is a scaffold — actual usage scaling depends on the consuming project. But some forward-thinking:

| Concern | At template (today) | At first consumer (3–10 users testing) | At consumer scale (10K+ users) |
|---------|---------------------|----------------------------------------|--------------------------------|
| DB connection | Single global `mongoose.connect()` cached on `globalThis` | Same. Mongoose pool default 100 connections works fine. | Tune pool size in `connect()` options; add read replica option in `factory.ts` if needed. |
| Session storage | Stateless JWT in cookie | Same. No server-side session table. | Add optional Redis-backed session store **behind the existing `authorization()` interface** — consumers never see the change. |
| i18n bundles | All messages eagerly imported per locale | Same. Dynamic `import()` already keeps tree shakable. | Code-split message namespaces; load per-route. next-intl supports this natively. |
| Theme storage | Cookie | Same | Same — cookies scale fine. |
| Email | Mock that logs | Project plugs in Resend/SendGrid via factory | Same factory; transport adapter swapped. |
| Forms | Zustand store per form (component-scope) | Same | Same — per-form stores have zero shared state, scale linearly. |

The architecture's main scalability property is that **all scaling concerns are absorbed by the infra modules behind stable interfaces**. Domain code never has to change for capacity.

---

## Build Order (v1)

Modules build in dependency order. Each line is one buildable unit; nothing on a line depends on anything below it.

### Phase A — Foundation hardening (everything else assumes this)
1. **Fix `services/exception.ts` `declare enum` bug** (existing CONCERN). Convert `ExceptionCode` from `declare enum` (which emits no runtime) to a runtime enum.
2. **Add new `ExceptionCode` entries** in `src/types/global.d.ts` for upcoming auth flows.
3. **Add new env vars** in `src/constants/enviroments.ts`: `MONGODB_URI`, `SESSION_SECRET`, `EMAIL_DRIVER`, `UPLOAD_DRIVER`.
4. **Add new derived constants** in `src/constants/index.ts`: `THEME_STORAGE`, `LOCALE_STORAGE` (cookie names).
5. **Adopt `eslint-plugin-boundaries`** before the codebase grows — cheap now, expensive later.

### Phase B — Internationalization first (locale tunnel must exist before any UI)
6. **i18n routing:** `src/middleware.ts`, `src/i18n/routing.ts`, `src/i18n/request.ts`, `src/messages/{en,es}.json`.
7. **Move `src/app/*` → `src/app/[locale]/*`**, add `setRequestLocale` to root layout.
8. **`modules/intl/`** — `<Intl>` server component, `<LocaleSwitcher>`, `use-locale`, zod-error helper.

### Phase C — Real database (replaces mock; no consumer changes)
9. **`modules/database/`** refactor — replace mock with Mongoose connection + UserModel. Keep `db` registry shape stable.

### Phase D — Theming (independent of session/database, blocks all UI work)
10. **`modules/theme/`** — server query, server action, store, provider, hook, `<ThemeToggle>`.
11. **`src/app/globals.css`** — token system via `@theme` + `[data-theme="dark"]` overrides.

### Phase E — UI primitives (depend on theming for tokens)
12. **`src/components/`** primitives in this order:
    - `Button`, `Link` (drive variant pattern)
    - `Input`, `Textarea`, `Select`, `Checkbox`, `Radio` (form fields — depend on forms module shape but can be drafted without it then wired)
    - `Card`, `Table`
    - `Modal`, `Dialog`, `Sheet`, `Popover` (later — needed only after forms work)
13. **Toast system:** `modules/toast/` (infra module) — provider in root layout, `useToast` hook.

### Phase F — Forms (depends on UI primitives' field components)
14. **`modules/forms/`** — store, provider, `useForm`, `useFormField`. Wire fields from Phase E to consume `useFormField`.

### Phase G — Real session auth (depends on database + forms + email)
15. **`modules/email/`** — interface + factory + mock adapter (must exist before reset-password flow can be written even with mock).
16. **`modules/session/`** refactor — argon2, JWT (jose), real `authorization()` and `getSession()`, all server actions writing cookies.
17. **Auth UI pages:** `(auth)/sign-in`, `(auth)/sign-up`, `(auth)/forgot-password`, `(auth)/reset-password/[token]`, `(auth)/verify-email/[token]`. Each uses `<FormProvider>` from Phase F.

### Phase H — Reference dashboard (depends on session + theme + forms + UI)
18. **`(dashboard)/layout.tsx`** with auth gate redirecting to `/sign-in`.
19. **`(dashboard)/settings/`** — profile, password, language. Reference example for CRUD + i18n + toast.
20. **`(public)/`** — landing page with header/footer.
21. **Templates:** `error.tsx`, `loading.tsx`, `not-found.tsx` per route group.

### Phase I — Upload adapter (independent of auth flow but useful for profile avatar)
22. **`modules/upload/`** — interface + factory + mock adapter. Can be parallel with Phase H.

### Phase J — Testing & DevX (parallelizable after Phase A)
23. **Vitest setup** + example tests on `safe`, `validate`, `Exception`, session password hashing.
24. **Playwright setup** + sign-in flow E2E.
25. **Husky + lint-staged + commitlint**.
26. **`.vscode/settings.json` + `extensions.json`**.

### Phase K — Observability hooks
27. **`Logger` transport hook** — accept optional remote transport via a setter; default no-op.
28. **`Exception` reporting hook** — same shape. Allow downstream projects to wire Sentry/Axiom without modifying the template.

### Dependency graph (compressed)

```
A (foundation)
 ├─ B (i18n)
 │   └─ E (UI primitives — need translations for labels)
 │       └─ F (forms)
 │           └─ G (session) — also needs C (DB) and email part of G
 │               └─ H (pages)
 ├─ C (DB) ───────┘
 ├─ D (theming) ──┘  (E also needs D for tokens)
 └─ J (testing) — parallel after A
 K (observability) — parallel after A
 I (upload) — parallel after F
```

**Critical path:** A → B → D → E → F → G → H. Everything else can be parallelized once their dependency lands.

---

## Sources

- [Mongoose: Using Mongoose with Next.js](https://mongoosejs.com/docs/nextjs.html) — HIGH confidence (official)
- [Mongoose: Discriminators](https://mongoosejs.com/docs/discriminators.html) — HIGH confidence (official)
- [Next.js: cookies API](https://nextjs.org/docs/app/api-reference/functions/cookies) — HIGH confidence (official)
- [Next.js: Data Security guide (CSRF in server actions)](https://nextjs.org/docs/app/guides/data-security) — HIGH confidence (official)
- [Next.js: Route Groups](https://nextjs.org/docs/app/api-reference/file-conventions/route-groups) — HIGH confidence (official)
- [next-intl 4.0 release notes](https://next-intl.dev/blog/next-intl-4-0) — HIGH confidence (official)
- [next-intl: Request configuration](https://next-intl.dev/docs/usage/configuration) — HIGH confidence (official)
- [next-intl: App Router with i18n routing](https://next-intl.dev/docs/getting-started/app-router/with-i18n-routing) — HIGH confidence (official)
- [Translating zod errors with next-intl (gcasc)](https://www.gcasc.io/blog/next-intl-zod) — MEDIUM confidence (community, single source, verified pattern is consistent with next-intl + Zod APIs)
- [Tailwind CSS v4 Theme variables](https://tailwindcss.com/docs/theme) — HIGH confidence (official)
- [Tailwind CSS v4 Dark mode](https://tailwindcss.com/docs/dark-mode) — HIGH confidence (official)
- [Non-flickering dark mode toggle with cookies (Designcise)](https://www.designcise.com/web/tutorial/how-to-create-non-flickering-dark-or-light-mode-toggle-in-next-js-using-cookies) — MEDIUM confidence (community, verified pattern)
- [next-themes README (reference for inline-script pattern)](https://github.com/pacocoursey/next-themes) — HIGH confidence (widely adopted)
- [eslint-plugin-boundaries](https://github.com/javierbrea/eslint-plugin-boundaries) — HIGH confidence (official)
- [Comparison of module-boundary tools (Stefanos Lignos)](https://www.stefanos-lignos.dev/posts/nx-module-boundaries) — MEDIUM confidence (community comparison)
- [Singleton & DI in Node.js (Medium)](https://medium.com/@moali314/singleton-dependency-injection-ioc-and-service-locator-in-node-js-9a9c7a3326b7) — LOW-MEDIUM confidence (community; pattern is standard)
- [React-Z-Form (Zustand + Zod form library, reference shape only)](https://dev.to/devanath/introducing-react-z-form-a-lightweight-zero-re-render-form-library-powered-by-zustand-3el4) — LOW confidence (community lib, used only as inspiration for state shape — we build our own per project decision)
