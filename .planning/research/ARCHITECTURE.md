# Architecture Research

**Domain:** Interactive multi-brand brandbook / brand asset management portal (DAM), built as a domain module on `template-next-wolfden`
**Researched:** 2026-07-21
**Confidence:** HIGH (every recommendation is derived directly from `AGENTS.md`, `src/modules/AGENTS.md`, and the *actual* current implementation of `src/modules/database/`, `src/modules/session/`, `src/modules/upload/` — not generic DAM architecture. Confidence is lower, and flagged inline, only where the template itself is incomplete, e.g. `session/server/queries.ts` is still a stub.)

## Critical Pre-Existing Gap (blocks everything admin-side)

`src/modules/session/server/queries.ts` (`authorization()`, `getSession()`) is **not implemented** — both bodies are literally `// Add logic get session` and `return null`. `signIn`/`signUp` in `server/actions.ts` work end-to-end (plaintext password compare against Mongo), but nothing currently issues or reads a real session token, and `DBUser` has no `role` field. **This must be finished before any brandbook admin-gate work can function**, and it belongs to a prerequisite phase, not to the brandbook module itself (it's infra, not domain code). See Build Order §1.

## Standard Architecture

### System Overview

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│  app/ (composer — routing + provider mounting ONLY, per AGENTS.md)           │
│                                                                                │
│  src/app/layout.tsx           (root: intl→theme→session→toast, unchanged)     │
│  src/app/[brand]/layout.tsx   (public: resolves brand, mounts <BrandNav>)     │
│  src/app/[brand]/[section]/page.tsx        (public read page)                │
│  src/app/admin/layout.tsx     (getSession() gate → redirect if not admin)    │
│  src/app/admin/brands/**/page.tsx          (admin CRUD pages)                │
│  src/app/api/brandbook/kit/[brandSlug]/route.ts   (ZIP stream, thin composer)│
└───────────────┬──────────────────────────────────┬───────────────────────────┘
                │ renders / calls                    │ calls
                ▼                                    ▼
┌───────────────────────────────┐   ┌──────────────────────────────────────────┐
│ modules/brandbook/  (DOMAIN)  │   │ modules/session/  (INFRA)                 │
│  server/{brands,colors,logos, │   │  authorization() / getSession()           │
│    typographies,assets}/      │◄──┤  → completed in prerequisite phase,       │
│    actions.ts queries.ts      │   │    DBUser gains `role: "admin"`           │
│    validator.ts               │   └──────────────────────────────────────────┘
│  server/shared/require-admin.ts│
│  store/all-{brands,colors,…}  │   ┌──────────────────────────────────────────┐
│  components/ hooks/ types/    │   │ modules/upload/  (INFRA, adapter)         │
│                                │◄──┤  getUploadService().put/getUrl/delete     │
└───────────────┬────────────────┘   └──────────────────────────────────────────┘
                │ db access only via
                ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│ modules/database/  (INFRA — sole data gateway)                               │
│  db.Brands · db.Colors · db.Logos · db.Typographies · db.Assets · db.Users   │
│  each = defineModel<T>(DBCollection.X, schema) + autoIncrement + softDelete  │
└──────────────────────────────────┬─────────────────────────────────────────────┘
                                   ▼
                              MongoDB (mongoose)
```

**Direction of every arrow above is one-way**: `app/` → `brandbook/` → (`session/` infra, `upload/` infra) → `database/` → Mongo. `brandbook/` never imports another domain module (there are none — this is the *only* domain module this project needs, see "One module vs. many" below), and no infra module ever imports `brandbook/`. This is `eslint-plugin-boundaries`-enforced today (`eslint.config.mjs`) — `brandbook` will fall into the `domain` catch-all pattern (`src/modules/*/**`) with zero config changes needed.

### Component Responsibilities

| Component | Responsibility | Boundary rule it must obey |
|-----------|----------------|------------------------------|
| `app/[brand]/layout.tsx` | Resolve brand by slug (`getBrand(slug)`), 404 if missing/disabled, mount `<BrandNav>` (all brands, for the switcher) + section tabs | `app/` composes only — zero business logic (`AGENTS.md`: "No poner lógica de negocio acá") |
| `app/[brand]/[section]/page.tsx` | Validate `section` param against the closed `BrandSection` union, call the matching public query, render | Same — thin composer |
| `app/admin/layout.tsx` | Call `getSession()`, redirect to `/admin/login` if absent/not-admin (UX gate only — NOT the real security boundary) | Real security boundary is `requireAdmin()` inside every action (below) |
| `app/api/brandbook/kit/[brandSlug]/route.ts` | Thin route handler: call a brandbook module function to get the file list + stream a ZIP response | Route handlers are still `app/` — "no business logic" applies to them too; the ZIP-building logic itself lives in `brandbook/server/` |
| `modules/brandbook/server/*/queries.ts` | Public reads (brand list, brand-by-slug, per-section content) — **no auth gate at all** | Domain → infra/services only |
| `modules/brandbook/server/*/actions.ts` | Admin mutations (CRUD) — **always** start with `requireAdmin()` | Domain → infra/services only; never imports a sibling domain module (there is none) |
| `modules/brandbook/server/shared/require-admin.ts` | Composes `getSession()` (session infra) + role check into one reusable gate | Domain code calling infra — legal; infra never calls back into domain |
| `modules/session/server/queries.ts` | `authorization()` / `getSession()` — generic auth gate, knows nothing about "admin" as a brandbook concept | Infra — must stay domain-agnostic; the word "admin" never appears here, only `role: string` on `DBUser` |
| `modules/upload/` | Typed `put`/`getUrl`/`delete` over a Buffer — brandbook never touches a storage SDK directly | Vendor lock-in stays behind this adapter (`AGENTS.md` "Vendor lock-in: minimizar") |
| `modules/database/` | Owns all 5 new Mongoose models (`Brands`, `Colors`, `Logos`, `Typographies`, `Assets`) alongside existing `Users` | Sole data-access gateway — brandbook never instantiates a connection |

## One module vs. several — decision and rationale

**Recommendation: one domain module, `src/modules/brandbook/`, covering Brand + all 4 content types.**

The five entities (Brand, Color, Logo, Typography, Asset) are not independent features — they have no meaning without a parent Brand, they are always read/written in the context of "this brand's page" or "this brand's admin editor," and a public brand page needs to render brand-header + one section's content together. Splitting them into five separate domain modules (`brands/`, `colors/`, `logos/`, `typographies/`, `assets/`) is *legal* under `src/modules/AGENTS.md` (data access always goes through `@/modules/database` directly, never through another domain module's queries, so technically none of the five would need to import another) but is over-fragmentation for what is a single bounded context, and it multiplies the `safe()`/`Logger`/`validate()` boilerplate five-fold for zero isolation benefit — nothing about this feature needs independent deploy/ownership boundaries between "colors" and "logos."

**The literal-fixed-name tension, and how this doc resolves it:** `src/modules/AGENTS.md` describes `server/actions.ts`, `server/queries.ts`, `server/validator.ts` as fixed names "per module convention," illustrated with `tasks` — a module with exactly *one* entity. Putting five entities' full CRUD into one 300+ line `actions.ts` would hurt the audit-by-inspection goal this template exists for. The template's own `database/` module already establishes the escape hatch for this exact situation: `users/model.ts` + `users/types.ts` (per-entity subfolder) instead of flat `models.ts`. This doc recommends applying the *same* per-entity-subfolder pattern **inside** `server/`, `store/`, `types/` (never adding a new top-level module folder — the "carpetas NO permitidas" rule is about top-level folders only, and per-entity subfolders inside the five allowed folders are not addressed by that rule either way). Each subfolder still contains exactly `actions.ts` + `queries.ts` + `validator.ts` with the identical mandatory internal shape — the convention is applied fractally, once per entity, rather than once per module. **Flag this explicitly for roadmap sign-off** — it is a defensible, minimal extension of stated convention, not an invention of new architecture, but it does deviate from the literal fixed-name illustration and should be ratified in the first brandbook phase since every subsequent phase copies whatever pattern is set there.

## Recommended Project Structure

```
src/modules/brandbook/
├── server/
│   ├── shared/
│   │   └── require-admin.ts        # getSession() + role check, reused by every actions.ts below
│   ├── brands/
│   │   ├── actions.ts              # createBrand, updateBrand, deleteBrand, reorderBrands
│   │   ├── queries.ts              # getAllBrands (public, nav), getBrand(slug) (public)
│   │   └── validator.ts            # CreateBrandBody / UpdateBrandBody (zod, i18n-key messages)
│   ├── colors/
│   │   ├── actions.ts               # createColor, updateColor, deleteColor, reorderColors
│   │   ├── queries.ts               # getBrandColors(brandSlug) (public)
│   │   └── validator.ts             # discriminated union: kind "solid" | "gradient"
│   ├── logos/
│   │   ├── actions.ts               # createLogoVariant, updateLogoVariant, deleteLogoVariant
│   │   ├── queries.ts               # getBrandLogos(brandSlug) (public)
│   │   └── validator.ts
│   ├── typographies/
│   │   ├── actions.ts
│   │   ├── queries.ts               # getBrandTypographies(brandSlug) (public)
│   │   └── validator.ts
│   ├── assets/
│   │   ├── actions.ts               # createAsset, updateAsset, deleteAsset (section: background|social)
│   │   ├── queries.ts               # getBrandAssets(brandSlug, section) (public)
│   │   └── validator.ts
│   └── kit/
│       └── build-kit-manifest.ts    # pure fn: (brandSlug, section?) → file list for ZIP route handler
├── store/
│   ├── all-brands.ts                # admin list store (table view, optimistic add/remove)
│   ├── all-colors.ts
│   ├── all-logos.ts
│   ├── all-typographies.ts
│   └── all-assets.ts
├── components/
│   ├── all-brands-provider.tsx      # + one provider per admin list store
│   ├── brand-nav.tsx                # SERVER component: getAllBrands() → switcher, mounted from app/[brand]/layout.tsx
│   ├── color-swatch.tsx             # public, client (copy-to-clipboard needs client state)
│   ├── logo-variant-card.tsx        # public
│   ├── typography-family.tsx        # public
│   ├── asset-grid.tsx               # public (backgrounds + social pieces)
│   ├── admin/                       # admin-only CRUD screens (forms built on @/modules/forms)
│   │   ├── brand-form.tsx
│   │   ├── color-form.tsx
│   │   ├── logo-form.tsx
│   │   ├── typography-form.tsx
│   │   └── asset-form.tsx
│   └── empty-state-section.tsx      # "Pendiente de cargar" per brand/section
├── hooks/
│   ├── use-all-brands.ts
│   ├── use-all-colors.ts
│   ├── use-all-logos.ts
│   ├── use-all-typographies.ts
│   ├── use-all-assets.ts
│   └── use-copy-to-clipboard.ts     # small domain hook backing color-swatch copy buttons
└── types/
    ├── brand.ts                     # Brand = Omit<DBBrand, "_id">
    ├── color.ts                     # Color = Omit<DBColor, "_id" | "brandId">
    ├── logo.ts
    ├── typography.ts
    ├── asset.ts
    └── file.ts                      # shared AssetFile client type (Omit<DBAssetFile, ...> — usually none stripped)

src/modules/database/
├── brands/{model.ts,types.ts}
├── colors/{model.ts,types.ts}
├── logos/{model.ts,types.ts}
├── typographies/{model.ts,types.ts}
├── assets/{model.ts,types.ts}
└── collection.ts                    # DBCollection enum += BRANDS, COLORS, LOGOS, TYPOGRAPHIES, ASSETS

src/app/
├── [brand]/
│   ├── layout.tsx                   # resolve brand, mount <BrandNav>, notFound() on bad slug
│   └── [section]/page.tsx           # validate section, render matching public query result
├── admin/
│   ├── layout.tsx                   # getSession() gate
│   ├── login/page.tsx               # reuses existing session signIn UI/action
│   └── brands/
│       ├── page.tsx                 # brand list + create
│       └── [brandSlug]/
│           ├── page.tsx             # brand edit
│           ├── colors/page.tsx
│           ├── logos/page.tsx
│           ├── typographies/page.tsx
│           └── assets/page.tsx
└── api/brandbook/kit/[brandSlug]/route.ts
```

### Structure Rationale

- **`server/shared/require-admin.ts` is the single security choke point.** Every one of the five `actions.ts` files imports it and calls it first, mirroring the mandatory skeleton (`AGENTS.md`: auth gate before `validate()`). One file to audit instead of five copy-pasted role checks.
- **`store/` holds LIST state only, not single-entity edit state.** The template already ships `@/modules/forms` (`useFormObject` + `<Form action=…>`) for individual create/edit flows — duplicating that as a second per-entity Zustand store (à la the `tasks`/`session` single-entity store pattern) would be redundant. Admin edit forms call the action directly via `<Form>`; on success they call the relevant `all-X` store's `update`/`remove` so the list view stays in sync. This is a deliberate, narrower use of the store pattern than the `tasks` example in `src/modules/AGENTS.md` — flag it as a decision, not silently deviate.
- **`brand-nav.tsx` is a Server Component, not a client provider.** It only needs a public read (`getAllBrands()`) + `<Link>`s — no client state, no store, no `"use client"`. It follows the same "server component fetches, is mounted from `app/`" shape as `src/modules/session/components/session.tsx`, just without a client provider underneath because there's nothing to hydrate into a store.
- **`kit/build-kit-manifest.ts` is a pure function, not a route handler**, precisely so the actual route handler (`app/api/brandbook/kit/[brandSlug]/route.ts`) stays a thin composer per the `app/` "no business logic" constraint — the route handler calls this function then pipes the result into a zip stream.

## Data Model

### Collections: one per top-level entity (not one giant embedded Brand doc, not a generic Mixed-type collection)

Rejected alternative 1 — **embed everything inside `Brand`** (colors/logos/fonts/assets as arrays on the Brand document): rejected because it forces every single content-item mutation (edit one color) through whole-document array-position updates, swells one document with four structurally unrelated shapes, and breaks the template's own `DB<Entity>` + `Omit/Pick` client-type convention (there'd be no separate `DBColor` to derive `Color` from).

Rejected alternative 2 — **one generic `content_items` collection** with a `type` discriminator and a `Mixed`/`unknown` `data` field: rejected because it directly contradicts this template's explicit philosophy of `Schema<T>` explicit typing over `InferSchemaType`/`Mixed` ("Audit-by-inspection wins" — see `database/users/model.ts` comment) and would need runtime narrowing everywhere the data is read.

**Recommended: five collections**, each following the exact `database/users/` precedent (`defineModel<T>(DBCollection.X, schema)`, `CommonID & CommonMetadata & CommonEnable` composition, `autoIncrement` + `softDelete` plugins, `toJSON.transform` stripping `_id`/`__v`):

```ts
// src/modules/database/collection.ts — extend the existing enum
export enum DBCollection {
    USERS = "users",
    BRANDS = "brands",
    COLORS = "colors",
    LOGOS = "logos",
    TYPOGRAPHIES = "typographies",
    ASSETS = "assets",
}
```

```ts
// src/modules/database/brands/types.ts
export type DBAssetFile = {
    format: "png" | "jpg" | "svg" | "pdf";
    /** Source of truth — always re-derive the download URL via getUploadService().getUrl(key) at read time. */
    key: string;
    /** Convenience cache only. NEVER trust this for a private-bucket adapter (signed URLs expire) — see Integration Points. */
    url?: string;
    size?: number;   // bytes
    width?: number;  // px, when known
    height?: number; // px, when known
};

export type DBBrand = DBCommonID & DBCommonMetadata & DBCommonEnable & {
    name: string;
    /** Unique, routing key for /[brand]/[section]. */
    slug: string;
    /** NLK Capital = true (the holding's primary brand); the 7 companies = false. */
    isPrimary: boolean;
    /** Nav sort order. */
    order: number;
    /** Small logo for the brand switcher — distinct from the full Logos section content. */
    icon: DBAssetFile | null;
    // isEnabled (from DBCommonEnable) IS the publish/unpublish flag — no separate `published` field needed.
};
```

```ts
// src/modules/database/colors/types.ts
export type DBColorValue = {
    hex: string;
    rgb: { r: number; g: number; b: number };
    cmyk: { c: number; m: number; y: number; k: number };
    pantone?: string;
};

export type DBColor = DBCommonID & DBCommonMetadata & DBCommonEnable & {
    brandId: Types.ObjectId; // internal join key — never exposed to client (see types/color.ts below)
    group: "corporate" | "secondary" | "neutral" | "gradient";
    name: string;
    order: number;
} & (
    | ({ kind: "solid" } & DBColorValue)
    | { kind: "gradient"; stops: DBColorValue[] } // 2+ stops; do not hardcode to exactly 2
);
```

```ts
// src/modules/database/logos/types.ts
export type DBLogo = DBCommonID & DBCommonMetadata & DBCommonEnable & {
    brandId: Types.ObjectId;
    kind: "logotype" | "isotype";
    orientation?: "horizontal" | "vertical"; // required for kind: "logotype"; irrelevant for isotype
    treatment: "positive" | "negative";
    size?: number; // px — isotype icon-size variants (16/32/48/64/128)
    label: string; // admin-facing display name for this variant
    order: number;
    files: DBAssetFile[]; // one entry per uploaded format
};
```

```ts
// src/modules/database/typographies/types.ts
export type DBTypography = DBCommonID & DBCommonMetadata & DBCommonEnable & {
    brandId: Types.ObjectId;
    role: "primary" | "backup";
    name: string;           // "CoFo Sans VF"
    vendor: "adobe" | "google" | "other";
    officialUrl: string;
    weights: string[];      // ["Light","Regular","Medium","Bold"]
    hasItalic: boolean;
    specimen?: DBAssetFile | null; // optional admin-uploaded preview image (default v1 path, see FEATURES.md licensing note)
    order: number;
};
```

```ts
// src/modules/database/assets/types.ts
export type DBAsset = DBCommonID & DBCommonMetadata & DBCommonEnable & {
    brandId: Types.ObjectId;
    /** Fondos/Recursos and Piezas RRSS share this exact shape — differentiated only by this field. */
    section: "background" | "social";
    name: string;
    description?: string;
    dimensions?: { width: number; height: number }; // e.g. 1080x1350 for social pieces
    files: DBAssetFile[];
    order: number;
};
```

**Embedded `DBAssetFile[]` (not its own collection):** files have no independent lifecycle — deleting a logo variant or asset deletes its files, they're never queried across parent boundaries. Give the subdoc schema `{ _id: false }`, same as the existing `preferences` subdoc precedent in `database/users/model.ts`.

**Client types drop the internal join key, exactly like the existing `password` precedent** (`export type User = Omit<DBUser, "password">` in `src/modules/session/types/user.ts`):

```ts
// src/modules/brandbook/types/color.ts
import type { DBColor } from "@/modules/database/colors/types";
export type Color = Omit<DBColor, "_id" | "brandId">; // brandId is redundant client-side — the route already knows the brand
```

The same `Omit<..., "_id" | "brandId">` pattern applies to `Logo`, `Typography`, `Asset`; `Brand` only drops `_id` (it has no parent to hide).

**Indexing:** each child collection needs a compound index on `{ brandId: 1, order: 1 }` (and `{ brandId: 1, group: 1, order: 1 }` for colors) since every public query is "all items for this brand, in display order." `Brand.slug` needs a unique index (routing key, same pattern as `DBUser.email`).

**Reused plugins, not reinvented:** `autoIncrement` and `softDelete` (`src/modules/database/plugins/`) apply to all five new schemas unchanged — no new plugin code needed. `softDelete`'s global `deletedAt: null` filter means brandbook queries never need to remember to add that clause manually (same guarantee `Users` gets today).

## Public Read Path vs. Admin Write Path

**Direction is explicit and asymmetric, and it is a `queries.ts` vs. `actions.ts` split, not a runtime flag:**

```
PUBLIC READ                                    ADMIN WRITE
────────────                                    ───────────
brandbook/server/*/queries.ts                    brandbook/server/*/actions.ts
  NO authorization() call                          requireAdmin() FIRST, always
  filters isEnabled: true (published only)         can read isEnabled: false too (admin sees drafts)
  called from Server Components (RSC)              called from client stores / <Form action=…>
  no session/store dependency at all               depends on session (role) + database + upload
```

**Where the role check lives — composing `requireAdmin()` on top of `authorization()`:**

`session/server/queries.ts` stays domain-agnostic (it doesn't know the word "admin" — that's a brandbook concern). The composition happens **in the domain module**, calling infra, which is exactly the legal direction (`src/modules/AGENTS.md`: "Cualquier módulo puede importar de un módulo de infraestructura"):

```ts
// src/modules/brandbook/server/shared/require-admin.ts
import { getSession } from "@/modules/session/server/queries";
import { Exception } from "@/services/exception";
import type { Auth } from "@/modules/session/types/auth";

/**
 * Auth gate for every brandbook mutation. Composes session's getSession()
 * (which already runs authorization() first internally — the mandatory
 * ordering rule is satisfied transitively) + an admin-role check.
 */
export async function requireAdmin(): Promise<Auth> {
    const [error, session] = await getSession();
    if (error) throw error;
    if (!session) throw new Exception("UNAUTHORIZED", 401, { message: "auth.unauthorized" });
    if (session.user.role !== "admin") throw new Exception("FORBIDDEN", 403, { message: "auth.forbidden" });
    return session;
}
```

```ts
// src/modules/brandbook/server/colors/actions.ts
"use server";
import { requireAdmin } from "../shared/require-admin";
import { validate } from "@/services/validate";
import { safe } from "@/services/safe";
import { Exception } from "@/services/exception";
import { db } from "@/modules/database";
import { CreateColorBody } from "./validator";

export const createColor = safe(async (body: CreateColorBody) => {
    try {
        await requireAdmin(); // 1. auth gate — FIRST, per mandatory skeleton
        const [error, data] = await validate(CreateColorBody, body); // 2. validation
        if (error) throw error;
        // 3. business logic
        return await db.Colors.create(data);
    } catch (error) {
        if (Exception.isException(error)) throw error;
        throw new Exception();
    }
});
```

```ts
// src/modules/brandbook/server/colors/queries.ts
"use server";
import { safe } from "@/services/safe";
import { db } from "@/modules/database";

// NO requireAdmin() call — this is the public path.
export const getBrandColors = safe(async (brandSlug: string) => {
    const brand = await db.Brands.findOne({ slug: brandSlug, isEnabled: true }).lean();
    if (!brand) return [];
    return db.Colors.find({ brandId: brand._id, isEnabled: true }).sort({ group: 1, order: 1 }).lean();
});
```

**No new `ExceptionCode` entries needed** — `UNAUTHORIZED` (401) and `FORBIDDEN` (403) already exist in `src/services/exception.ts` and map exactly to "not logged in" vs. "logged in but not admin," matching the documented status convention (401 unauthorized · 403 forbidden).

**`DBUser` needs one new field** (infra change, in a prerequisite phase, not brandbook's own scope): `role: "admin"` (string literal union, room to grow later but only one value populated in v1, since every seeded account in this product *is* an admin — there is no public-user role at all per `PROJECT.md`'s explicit "sin registro público").

## Asset Upload/Download Flow

### Admin upload (write path)

```
Admin form (FormData, multipart via <Form formData> — @/modules/forms)
    ↓
brandbook/server/logos/actions.ts: createLogoVariant(formData)
    ↓ requireAdmin() → validate() → Buffer.from(await file.arrayBuffer())
    ↓
getUploadService().put({ file, mime, name })   ← @/modules/upload, NEVER a vendor SDK directly
    ↓ returns { url, key }
    ↓
db.Logos.create({ ...fields, files: [{ format, key, url, size, width, height }] })
```

This is the exact pattern already documented in `AGENTS.md` "Adapters" section (`const { url, key } = await getUploadService().put(...)`) — brandbook adds zero new upload plumbing, it's a pure consumer of the existing adapter interface.

### Public download (read path)

**Store `key` as the source of truth; treat the persisted `url` as a convenience cache, not a guarantee.** The current dev mock (`src/modules/upload/server/adapters/mock.ts`) returns a stable, permanently-valid local URL (`/api/dev/uploads/<key>`), so persisting `url` and rendering `<a href={file.url} download>` works today. But `PROJECT.md`'s storage provider is explicitly "TBD" (Vercel Blob / S3 / R2) — if the eventual real adapter uses a *private* bucket with short-TTL signed URLs, a `url` persisted at upload time will expire and 403 on later downloads. The public query layer should therefore prefer re-deriving the URL at read time:

```ts
// public query, per-file, at render time
const url = await getUploadService().getUrl(file.key);
```

This is a one-line, adapter-agnostic call regardless of which vendor eventually gets registered in the consumer's `instrumentation.ts` — decide this now so no later migration is needed when the storage vendor is picked.

### Kit ZIP assembly — route handler, not a server action

**Route handler (`app/api/brandbook/kit/[brandSlug]/route.ts`), not a server action.** Server actions in this template flow through `safe()` → `serialize()` → a `[error, JSON-data]` tuple — that pipeline is built for typed, JSON-serializable business data, not for streaming an arbitrary-length binary blob with custom `Content-Type`/`Content-Disposition` headers back to the browser as a file download. Route Handlers are the correct Next.js primitive for exactly this (return a `Response` with a stream body + headers), and the template already has precedent for exactly this shape: `src/app/api/dev/uploads/[...key]/route.ts` serves binary content today for the same reason.

**But the route handler stays a thin composer**, per the `app/` "no business logic" constraint (which applies to route handlers, not just pages — `AGENTS.md`: "Routing y composición de UI... único lugar que monta providers/componentes"; "route handlers" are listed alongside pages under `app/`'s purpose). The actual logic — resolve brand, gather all content items + their `files[]` for the requested scope (whole brand or one section), fetch each file's bytes, stream them into a zip archive — lives in `brandbook/server/kit/build-kit-manifest.ts` + a small zip-streaming helper, and the route handler just calls it:

```ts
// src/app/api/brandbook/kit/[brandSlug]/route.ts
import { buildKitStream } from "@/modules/brandbook/server/kit/build-kit-manifest";

export async function GET(_request: Request, { params }: { params: Promise<{ brandSlug: string }> }) {
    const { brandSlug } = await params;
    const { stream, filename } = await buildKitStream(brandSlug); // optional ?section= handled inside
    return new Response(stream, {
        headers: {
            "Content-Type": "application/zip",
            "Content-Disposition": `attachment; filename="${filename}"`,
        },
    });
}
```

**New dependency required:** no zip-streaming library exists in `package.json` today (`archiver` or a lighter pure-JS streaming zip lib) — flag as a new install, not vendor lock-in (ZIP is an open format, no adapter needed around it, unlike storage/email). **Verify** Next 16's Route Handler `Response`/`ReadableStream` support against `node_modules/next/dist/docs/` before implementation, per the project's own stated constraint on unfamiliar Next APIs — this doc does not assert the exact streaming API shape as fact.

## Routing

```
src/app/
├── layout.tsx                        # UNCHANGED: intl → theme → session → toast
├── page.tsx                          # existing landing OR redirect to default/primary brand
├── [brand]/
│   ├── layout.tsx                    # getBrand(slug) → notFound() if missing/disabled
│   │                                 # mounts <BrandNav /> (brandbook component, server, public read)
│   │                                 # renders the 5-section tab nav (static, no DB call needed)
│   └── [section]/
│       └── page.tsx                  # section ∈ {logos, colores, tipografias, recursos, piezas}
│                                      # validates against a closed union; notFound() otherwise
│                                      # calls the ONE matching public query, renders content
├── admin/
│   ├── layout.tsx                    # getSession() → redirect("/admin/login") if !session || role !== "admin"
│   ├── login/page.tsx                # reuses existing session sign-in UI/action, public
│   └── brands/
│       ├── page.tsx                  # list + create (uses all-brands store + brand-form)
│       └── [brandSlug]/
│           ├── page.tsx              # brand edit (name/slug/order/isPrimary/icon/isEnabled)
│           ├── colors/page.tsx
│           ├── logos/page.tsx
│           ├── typographies/page.tsx
│           └── assets/page.tsx
└── api/
    └── brandbook/kit/[brandSlug]/route.ts   # ?section= optional query param
```

`src/app/[brand]/layout.tsx` is the **only** place that mounts `<BrandNav>` — it is scoped to public brand routes, not the root layout, so the admin subtree never renders the public brand switcher (admin has its own nav). This composition choice is exactly the "nested providers/components per route scope" pattern already used for `<Session>` at the root — just applied one level deeper.

`next.config.ts` already has `typedRoutes: true` — verify dynamic segment typing (`[brand]`, `[section]`) generates the expected `LayoutProps`/`PageProps` types against current Next 16 docs before relying on autocomplete for these routes; don't assume pre-16 typed-routes behavior.

## Seeding

**Extend, don't replace, the existing `scripts/seed.ts` pattern** (idempotent `exists()` check + `Model.create()` per document — never `bulkWrite`/`insertMany`, since the `autoIncrement` plugin's `id` assignment and `softDelete`'s implicit `deletedAt` rely on `pre("save")` hooks that batch APIs skip, per the documented Pitfall E in `plugins/auto-increment.ts`):

1. **Admin accounts.** Add `role: "admin"` to every seeded user (all v1 accounts are admins — no other role exists). Recommend moving away from the template's hardcoded example emails (`joe.doe@example.com`) toward env-driven `ADMIN_EMAIL` / `ADMIN_PASSWORD` constants (added to `src/constants/environments.ts`, never read as raw `process.env` elsewhere, per the single-source env rule), since this is a real production admin panel, not a template demo.
2. **Initial brand data (optional, recommended).** A second script, `scripts/seed-brands.ts`, mirroring `seed.ts`'s structure exactly: `await connect()` → `syncIndexes()` on each new model → `Model.create()` per document, idempotent via `exists({ slug })`. Seed the 8 brands (with slugs) and, for NLK Capital specifically, the reference data already captured in `PROJECT.md` (Azul Capital `#000B3C` etc., the 4 secondary colors, the 2-stop gradient, CoFo Sans VF / Inter typography entries, the logo variant definitions) — with empty `files: []` until an admin uploads the real assets through the panel. This unblocks building and demoing the **public read path** before any admin upload UI exists (see Build Order).

## Suggested Build Order (dependencies, not calendar phases)

```
1. Complete session infra (PREREQUISITE — currently a stub)
   └─ authorization()/getSession() real implementation + DBUser.role field
      Nothing admin-gated can function until this exists.

2. Database layer extension (infra, no auth dependency)
   └─ 5 new collections (Brand/Color/Logo/Typography/Asset), DBCollection enum,
      autoIncrement + softDelete wired, indexes.
      Can proceed in parallel with #1 — no dependency between them.

3. Seed script for brands (depends on #2 only)
   └─ Unlocks building/demoing the public read path against real data
      before any admin UI exists.

4. Public read path: brandbook/server/*/queries.ts (depends on #2)
   └─ No auth dependency at all — can be built and tested standalone.

5. Public routing + UI: /[brand]/[section], <BrandNav> (depends on #3, #4)
   └─ Ships visible product value early: a read-only, seed-data-backed
      brandbook, before admin CRUD exists.

6. Storage provider decision + adapter wiring (depends on nothing above;
   can run in parallel, but MUST land before #7 touches real files)
   └─ Vercel Blob / S3 / R2 behind existing UploadService interface,
      OR continue on the dev mock for early phases and defer the real
      vendor decision — public path (#5) works fine against seeded
      metadata with empty `files: []` in the meantime.

7. Admin write path: brandbook/server/*/actions.ts + validator.ts (depends on #1, #2)
   └─ requireAdmin() gate, per-entity CRUD, upload wiring (needs #6
      only when real file persistence — not just metadata CRUD — is tested).

8. Admin UI: forms (@/modules/forms) + all-X list stores (depends on #7)

9. Admin routing + layout gate: /admin/* (depends on #1, #8)

10. Individual per-format download (depends on #2, #4 — trivial once
    file refs + getUrl() exist; can ship alongside #5)

11. Kit ZIP route handler (depends on #4, #7 — needs real content +
    file data to be worth building; explicitly the last, highest-
    complexity item per FEATURES.md's own dependency analysis: "you
    cannot build 'download all files' until individual asset records
    with format files exist")
```

**Two independent tracks emerge naturally:** (1→2→3→4→5→10) delivers a working *public* brandbook against seeded data, and (1→2→7→8→9) delivers the *admin* panel — these can be parallelized across two phases/workstreams once #1 and #2 land, converging at #6 (real storage) and #11 (ZIP kits) as the final integration points.

## Scaling Considerations

| Scale | Approach |
|-------|----------|
| Current (8 brands, ~5-50 items/section) | A single MongoDB replica set + any storage adapter is massive overkill-proof already. No architecture change needed. |
| Catalog grows 5-10x (40-80 brands) | Add the `brandId` compound indexes now (they cost nothing at current scale) so this scaling step needs zero schema change — just verify query plans. |
| Public traffic grows significantly | Public reads (`queries.ts`, no auth) are the only high-traffic path and change rarely (admin-driven) — this is an ideal candidate for Next.js RSC caching / `revalidate` / CDN edge caching on the `[brand]/[section]` routes and the kit-ZIP route, rather than any database scaling work. |
| Storage bandwidth (large ZIP kits, many downloads) | The real bottleneck at any realistic scale for this product is storage egress bandwidth for ZIP assembly, not the database — a reason to keep ZIP assembly out of the hot request path where possible (e.g., consider pre-building kit ZIPs on publish/asset-change rather than on every download, if usage justifies it later — not needed for v1). |

## Anti-Patterns to Avoid

### Anti-Pattern 1: Embedding all section content inside the Brand document

**What people do:** Model `Brand` with `colors: [...]`, `logos: [...]`, `typographies: [...]`, `assets: [...]` as embedded arrays.
**Why it's wrong:** Every single-item admin mutation becomes an array-position update on one shared document; four structurally unrelated shapes bloat one collection; breaks the `DB<Entity>` + `Omit/Pick` client-type convention this template is built around.
**Do this instead:** Five collections, each referencing `brandId`, per the Data Model section above.

### Anti-Pattern 2: Splitting into five domain modules (`brands/`, `colors/`, `logos/`, `typographies/`, `assets/`)

**What people do:** One domain module per entity, reasoning that "each entity is its own feature."
**Why it's wrong:** These entities have no independent existence or ownership boundary from each other — they're facets of one bounded context (a brand's content) — and splitting multiplies `safe()`/`Logger`/`validate()` boilerplate 5x for zero isolation benefit.
**Do this instead:** One `brandbook/` domain module, per-entity subfolders inside `server/`/`store/`/`types/` (see "One module vs. several").

### Anti-Pattern 3: Persisting the upload adapter's `url` as the permanent download source

**What people do:** Store `file.url` once at upload time and always render `<a href={file.url}>`.
**Why it's wrong:** Works fine against the dev mock (permanent local URLs) but silently breaks the moment a real private-bucket adapter (signed, short-TTL URLs) is registered — a stored URL from last week 403s.
**Do this instead:** Treat `key` as the source of truth; re-derive the URL via `getUploadService().getUrl(key)` at read time in the public queries.

### Anti-Pattern 4: Building the kit-ZIP assembly as a `safe()`-wrapped server action

**What people do:** `export const downloadKit = safe(async (brandSlug) => { ...build zip...; return zipBuffer; })`, called from a client button.
**Why it's wrong:** `safe()`'s pipeline (`serialize()`, tuple return, JSON-oriented) is not designed for streaming an arbitrary-length binary response with custom headers (`Content-Disposition`) — forcing it through server actions means base64-encoding a whole ZIP into a JSON payload, or fighting the framework.
**Do this instead:** A Route Handler (`app/api/brandbook/kit/[brandSlug]/route.ts`) that stays thin and delegates the actual assembly logic to a plain function inside `brandbook/server/kit/`.

### Anti-Pattern 5: Gating admin routes only at the `app/admin/layout.tsx` redirect, and skipping `requireAdmin()` inside actions

**What people do:** Reason that "the layout already redirects non-admins, so the actions don't need to re-check."
**Why it's wrong:** A layout-level redirect is a UX nicety, not a security boundary — server actions are directly callable (e.g., from devtools, a replayed request, or a future public API surface) independent of which page rendered the button that triggered them.
**Do this instead:** `requireAdmin()` **inside every action**, unconditionally, exactly as the mandatory skeleton requires (auth gate before validate) — the layout gate is additive UX, never a substitute.

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| MongoDB (existing, via `mongoose`) | 5 new `defineModel<T>()` calls registered in `db` (`src/modules/database/index.ts`) | No new integration — same `connect()` singleton already in place |
| Storage provider (Vercel Blob / S3 / R2 — TBD per `PROJECT.md`) | Register a real driver in the consumer's `instrumentation.ts` via `registerUploadDriver(name, factory)`, behind the existing `UploadService` interface | Brandbook code never changes when the vendor is picked — it only ever calls `getUploadService()`. Confirm whether the chosen vendor returns public or signed URLs before finalizing whether `url` can ever be safely cached (see Anti-Pattern 3) |
| Zip-streaming library (new dependency, not yet in `package.json`) | Consumed only inside `brandbook/server/kit/` | Not a vendor-lock-in concern (open format) — no adapter needed around it, unlike storage/email |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| `app/` ↔ `brandbook/` | Server Component calls to `queries.ts` (public) / client `<Form action={...}>` + store calls to `actions.ts` (admin) | Standard `safe()` tuple contract both directions |
| `brandbook/` ↔ `session/` (infra) | `requireAdmin()` calls `getSession()` | One-directional; `session/` never imports `brandbook/` |
| `brandbook/` ↔ `upload/` (infra) | `getUploadService().put/getUrl/delete` | One-directional; `upload/` has zero brandbook-specific knowledge |
| `brandbook/` ↔ `database/` (infra) | `db.Brands/Colors/Logos/Typographies/Assets` after `await connect()` | Same pattern as every existing module |
| `brandbook/color-swatch.tsx` ↔ `theme/` module | **Do NOT reuse `theme/`'s CSS custom-property contrast tokens directly** — those are fixed, compile-time design tokens (`--color-light`/`--color-dark`) for the app's own palette, not a general-purpose function over arbitrary incoming hex data (brand colors are admin-entered runtime data). Recommend a small pure contrast-luminance helper (e.g. in the color-swatch component's own `helpers.ts`) computing WCAG relative luminance per swatch, inspired by the same light/dark-anchor *idea* documented in `AGENTS.md` Theming, but implemented as data-driven logic, not CSS-token lookup |

## Sources

- `AGENTS.md` (root) — mandatory server-action skeleton, adapter pattern (email/upload), `ExceptionCode`/status conventions, env/data-access single-source rules
- `src/modules/AGENTS.md` — module structure rules, folder allow-list, infra vs. domain boundary, `db`/`session` infra examples
- `.planning/codebase/ARCHITECTURE.md`, `.planning/codebase/STRUCTURE.md`, `.planning/codebase/CONVENTIONS.md` — current, post-brownfield state of the template (Mongoose already wired, `eslint-plugin-boundaries` config)
- `src/modules/database/{index.ts,collection.ts,users/model.ts,users/types.ts,helpers/define-model.ts,types/common.ts,plugins/*}` — live precedent for the exact Mongoose model/plugin/type pattern this doc extends
- `src/modules/session/{server/*,types/*}` — live precedent for `authorization()`/`getSession()` (currently stubbed — flagged as prerequisite work) and the `Omit`-derived client-type convention
- `src/modules/upload/{types/service.ts,server/factory.ts,server/adapters/mock.ts,helpers/key-generator.ts,constants/drivers.ts}` — live precedent for the adapter pattern reused verbatim for brandbook uploads
- `src/services/exception.ts` — confirms `UNAUTHORIZED`/`FORBIDDEN` already exist, no new `ExceptionCode` needed for the role gate
- `scripts/seed.ts` — live precedent for the idempotent, `Model.create()`-per-document seed pattern extended in this doc
- `eslint.config.mjs` — confirms `brandbook` needs zero config change (falls into the existing `domain` catch-all pattern)
- `.planning/PROJECT.md` — locked product decisions (public read/admin write, 8 brands, no auto-conversion, no hosted fonts, no public signup, storage provider TBD) that this architecture is scoped against
- `.planning/research/FEATURES.md` (sibling research doc) — cross-checked for consistency on publish/unpublish granularity (brand-level, confirmed mapped to existing `DBCommonEnable.isEnabled` rather than a new field), gradient N-stops, ZIP-after-CRUD phase-ordering signal, and the theme-module contrast-reuse suggestion (corrected here — see Integration Points)

---
*Architecture research for: interactive multi-brand brandbook / DAM portal, as a domain module on template-next-wolfden*
*Researched: 2026-07-21*
