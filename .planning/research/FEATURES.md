# Feature Research

**Domain:** Interactive multi-brand brandbook / brand asset management portal (public-read DAM)
**Researched:** 2026-07-21
**Confidence:** MEDIUM (public brand-portal UX patterns are well-established and cross-verified across multiple sources; enterprise-DAM feature claims — Frontify/Bynder/Brandfolder specifics — are WebSearch-verified but not Context7/official-doc level, so treat vendor-specific claims as directional, not contractual)

## Feature Landscape

This research is scoped tightly to the locked decisions in `PROJECT.md`: public read / admin write, 8 brands × 5 sections, no guideline pages, no auto-format-conversion, no hosted fonts, no public signup, no global search, no versioning/workflow. Every row below is evaluated against that scope — features that conflict with a locked Out-of-Scope item are marked as anti-features even if they're common in the wider DAM category.

### Table Stakes (Users Expect These)

Features a visitor (internal team, agency, press) or an admin assumes exist. Missing these makes the portal feel broken or untrustworthy.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Brand switcher (navbar, all 8 brands, current brand highlighted) | Every multi-brand DAM (Brandy, Bynder, Frontify multi-workspace) leads with "which brand am I looking at" — it's the primary nav axis | LOW | Static list is fine (8 brands, not hundreds) — no need for search/filter in the switcher itself |
| Per-section sub-navigation within a brand (Logos / Colores / Tipografías / Fondos-Recursos / Piezas RRSS) | Fixed content model per brand manual — sections are the second nav axis | LOW | Tabs or sidebar; same 5 sections for all 8 brands (even if some brands' sections are empty pending content) |
| Color swatch grid, grouped (corporate / secondary / neutral / gradient) | Matches how the NLK manual itself groups colors — users expect grouping, not a flat list | LOW-MED | Grouping is a data-model concern (color has a `group` field), not just UI |
| Click-to-copy HEX (at minimum) with visible confirmation feedback | Universal pattern across every color tool and DAM color block (Frontify Color Swatch, coolors.io, etc.) — copy without feedback reads as broken | LOW | Toast or inline "Copiado!" microcopy < 3 words, dismiss auto after ~2s. Feedback must be per-swatch (not a single global toast that could be ambiguous about which color was copied) |
| Copy buttons for RGB / CMYK / Pantone individually, not just HEX | Manual provides all 4 formats; press/print use-cases need CMYK+Pantone specifically, web use-cases need HEX/RGB | LOW-MED | One-tap-per-format is simpler and more auditable than a "format selector" — matches the already-locked decision ("all color formats copyable") |
| Foreground/contrast hint on each swatch (readable label color over the swatch fill) | Any grid of arbitrary background colors with text on it (color name, hex) needs a readable label — this is a correctness issue, not a nice-to-have | LOW | This project already has the exact primitive for this: the `theme` module's foreground-anchor pattern (`--color-light`/`--color-dark` chosen by contrast against the active fill, documented in AGENTS.md "Theming"). Reuse that logic for swatch labels — do not re-derive a new contrast algorithm |
| Logo variant matrix (orientation × treatment: horizontal/vertical × positive/negative + isotype) displayed as distinct downloadable cards, not one ambiguous "logo" | This is literally how every logo-usage page is structured (full-color/black/white/horizontal/stacked/icon-only is the industry-standard variant set) | MED | Matrix cells map to actual admin-created asset records — the UI is just a filtered grid over Logo assets grouped by orientation+treatment |
| Per-format download buttons on each asset (PNG/JPG/SVG/PDF, per variant) | Different consumers need different formats (web dev wants SVG/PNG, print wants PDF) — hiding format choice behind a single "Download" forces guesswork | LOW-MED | Requires the asset data model to store one file per format per logical asset (no auto-conversion, per locked decision) |
| Visual preview before download (thumbnail/card, not blind download links) | Users won't download blind — DAM and stock-asset sites universally show a preview first | LOW | For raster/SVG: render the file itself. For PDF: a rendered thumbnail (not "open PDF to see it") — flag as needing a thumbnail-generation step at upload time |
| Empty-state per section when no content exists yet ("Pendiente de cargar") | 8 brands ship on different timelines; sections without content must not look like a bug | LOW | Applies per-brand, per-section — not a single global empty state. Already named in PROJECT.md, just needs consistent implementation across all 5 section types |
| Public read access with zero auth friction (no login wall, no signup prompt) | Core value prop: "anyone finds and downloads the correct asset in seconds" — any login gate on read breaks this immediately | LOW | This is an architecture decision already locked (`authorization()` only gates mutations) |
| Admin login (email/password) gating all create/edit/delete | Baseline CMS expectation — content curators need a private door | LOW-MED | Already provided by template's `session/` module; brandbook just needs a role check (`auth.role === "admin"`) layered on `authorization()` |
| Admin CRUD for brands (create/edit/delete/reorder the 8 — extensible to a 9th) | "Scale to new holding companies without touching code" is an explicit Key Decision | MED | Brand = name, slug, logo-for-switcher, display order. Deleting a brand with existing assets needs a decision (soft-delete vs cascade) — flag for requirements phase |
| Admin CRUD for every section's content (colors, logo variants, type families, backgrounds, social pieces) | Same "no code changes to add content" requirement, applied per content type | HIGH | Five distinct content shapes (color has HEX/RGB/CMYK/Pantone/group; logo has orientation/treatment/formats; typography has family/role/weights/link; background is asset+format; social piece is asset+dimensions) — this is the single largest chunk of admin surface area |
| Multi-format upload per logical asset (one admin action creates PNG+JPG+SVG+PDF as siblings) | Locked decision: admin uploads each format manually, no auto-conversion | MED-HIGH | UX-wise this should be one upload flow per asset ("upload the horizontal-positive logo" → 4 file drop slots, one per format), not 4 disconnected uploads that the admin must remember to link |
| Basic upload validation (file type allow-list, size ceiling, image dimension sanity check) | Any file-upload feature without validation lets an admin corrupt the public-facing grid (wrong extension, giant file, 10px thumbnail mistaken for a hero asset) | LOW-MED | Client-side check for immediate feedback (already have `fileSchema` in `@/modules/forms`) + server-side re-check (never trust client) — content correctness (magic bytes) still deferred to the upload adapter per existing convention |
| Publish/unpublish (draft vs visible) per asset or per brand | Admins need to stage a brand's content before it goes live (e.g., loading NLK now, other 7 brands over following weeks) | MED | Simplest correct model: a brand-level `published: boolean` (whole brand hidden from public until ready) is sufficient for v1; per-asset publish adds complexity without a stated use case — start at brand-level, consider asset-level only if requirements demand partial rollout within a brand |
| Ordering/reordering of assets within a section (e.g., which logo variant shows first) | Manuals present variants in a deliberate order (primary lockup before alternates) — an unordered grid looks careless | LOW-MED | An `order: number` field + drag-reorder in admin, or simpler: numeric input + sort. Drag-and-drop is nicer UX but not required for correctness |
| Typography: weight list per family (Light/Regular/Medium/Bold) | Manual explicitly enumerates weights per family — this is core content, not decoration | LOW | Simple list/badge row per family |
| Typography: link to official source (Adobe Fonts / Google Fonts) instead of hosting files | Locked decision — CoFo Sans VF is licensed, cannot redistribute | LOW | Just a stored URL + external-link UI affordance (opens new tab) |
| Kit ZIP download per brand and per section | Explicitly locked decision ("comodidad para prensa/agencias") | MED-HIGH | Needs server-side ZIP assembly (stream files from storage adapter into an archive) — this is the highest-complexity download feature; naming inside the ZIP matters (see Differentiators) |

### Differentiators (Competitive Advantage)

Not required to be "not broken," but they're where this portal can feel meaningfully better than a shared Google Drive folder or a static PDF brand manual (the realistic alternative NLK is replacing).

| Feature | Value Proposition | Complexity | Notes |
|---------|--------------------|------------|-------|
| Consistent, predictable file-naming convention on every download (individual and ZIP contents) | This is the #1 complaint about ad-hoc brand folders — files named `Final_v2_USE THIS ONE.png`. A portal that emits `nlk-logo-horizontal-positive.svg` on every download is an immediate, visible quality signal vs. the status quo | LOW-MED | Convention suggestion: `{brand-slug}-{section}-{variant-descriptor}.{ext}` (e.g. `nlk-color-azul-capital.pdf` for a swatch reference, `crowdium-social-avatar-1080x1080.png`). Apply the same convention when naming files inside kit ZIPs, and namespace ZIP folders by section (`Logos/`, `Colores/`, ...) when downloading a whole-brand kit |
| Gradient rendered as an actual gradient swatch (not two separate flat colors) with both stop codes copyable | The manual defines a real 2-stop gradient (`#061B98 → #000823`) as its own color citizen — most simple brand-color pages only do flat swatches; rendering + copying the gradient correctly is a small differentiator that matches the source manual faithfully | LOW-MED | Needs a color-model that supports N stops (start at 2, but don't hardcode to exactly 2 — Vaca Muerta Services or a future brand's manual may define 3+) |
| One-tap "copy all formats" for a single color (HEX+RGB+CMYK+Pantone as one paste-ready block) | Saves a print-shop user 4 clicks when they need the full spec sheet for one color | LOW | Purely additive on top of the per-format copy buttons already in table stakes — cheap to add once those exist |
| Social-piece cards annotated with their exact pixel dimensions (1080×1350, 1080×1440, 1080×1920) directly on the card, not just in a tooltip/download filename | Agencies picking assets for a specific platform slot (IG story vs. feed vs. post) need the dimension visible at a glance, not after downloading | LOW | Small UI addition, high perceived usefulness for the exact stated audience (press/agencies) |
| Typography specimen rendered live in the actual family being described (where license/CDN permits preview-only loading) | Static "family name as plain text" tells you nothing about the typeface. A specimen block (`Aa Bb Cc 0123`) rendered in the real font is standard on every serious type-focused brand page and on Google Fonts/Adobe Fonts pages themselves | MED | IMPORTANT license nuance: "no hosted font files" (locked) means don't self-host the woff/ttf. But loading Adobe Fonts' or Google Fonts' own CDN `<link>` for **preview rendering only** (not redistribution) is a different thing and is exactly what Adobe/Google's own embed codes are designed for. Verify per-family licensing before doing this for CoFo Sans VF (Adobe project ID embed) — if the license doesn't permit even CDN preview embedding, fall back to a static specimen image the admin uploads, which is lower effort and zero license risk |
| "Italic not available" note/badge on typography entries that lack an italic cut | Manual explicitly states CoFo Sans VF has no italic — silently omitting italic from a weight list could read as a bug/omission rather than a deliberate brand constraint; an explicit note prevents a support question | LOW | One boolean flag + a small inline note per family |
| Admin "content completeness" indicator per brand (e.g. "3/5 sections have content") | Useful admin-only view for tracking rollout progress across 8 brands loaded at different times — turns "did we finish TechFinance?" into a glance instead of a manual check | LOW-MED | Purely a derived read from existing data (count non-empty sections) — no new data model needed |
| Bulk multi-file drop for social pieces / backgrounds section (drag N images at once, admin assigns metadata after) | These two sections are volume-heavy (many images) compared to Logos/Colors/Typography which are small closed sets — a one-at-a-time upload flow is disproportionately slow for this section specifically | MED | Only worth the complexity for Fondos/Recursos and Piezas RRSS; Logos/Colors/Typography are fine with single-item forms since they're small, structured sets |

### Anti-Features (Commonly Requested, Often Problematic — or Explicitly Out of Scope)

Features that appear in nearly every enterprise DAM (Frontify, Bynder, Brandfolder) and *look* like obvious additions, but conflict with this project's locked scope, its "internal portal, not enterprise SaaS" scale, or add complexity disproportionate to the value for 8 brands.

| Feature | Why Requested | Why Problematic (here) | Alternative |
|---------|----------------|------------------------|-------------|
| Auto-format conversion (upload one SVG, server-generates PNG/JPG/PDF) | Bynder's "Dynamic Asset Transformation" auto-resizes/converts on the fly — looks like it saves admin time | Explicitly out of scope (locked decision) — adds a rendering pipeline (rasterization engine, color-space handling for CMYK-accurate PDF, etc.) that is a project of its own and contradicts "admin uploads each format, simple and confiable" | Admin exports each format from their design tool (Figma/Illustrator) and uploads all four — slower per-asset but zero server complexity, and matches how the manual itself was likely produced |
| Usage-guideline pages (safe margins, correct/incorrect usage, don't-do examples) | Every "real" brand guideline site (HubSpot's 25-examples roundup, Frontify style guides) treats this as core content | Explicitly out of scope for v1 — this is a content-authoring and layout problem (rich text + annotated images), separate concern from "repository of downloadable assets," and was deliberately deferred to v2 | Note the deferral is time-based, not "never" — if v2 happens, this becomes its own content type, not a retrofit onto the asset grid |
| Global cross-brand asset search | Big DAMs (Brandfolder, Bynder) lead with search because they hold thousands of assets across many contributors | With 8 brands × 5 fixed sections, the total asset count is small and the nav path (brand → section) is already only 2 clicks — search adds an index/relevance-ranking problem for a scale where it provides negligible benefit | Revisit only if the catalog grows an order of magnitude (many more brands or a "search across all logos" real support ticket pattern emerges) |
| Version history / asset revision tracking | Frontify/Bynder both offer this as a headline enterprise feature — "how did the logo look in v3?" | No approval workflow or version requirement stated; admin CRUD already lets an admin replace an asset directly. Building version history means: storage of superseded files, a UI to browse/restore them, and probably retention policy — real cost for a feature nobody asked for in v1 | If accidental-overwrite recovery becomes a real pain point, the cheapest fix is periodic storage-provider backups (S3/Blob versioning turned on at the bucket level), not a bespoke in-app history feature |
| Approval / editorial workflow (draft → review → approved → published) | Enterprise brand teams often need sign-off before an asset goes live | Locked out of scope; also there is exactly one role (admin) in this project — a workflow needs at least two distinct roles (author vs. approver) to mean anything | The single publish/unpublish boolean (table stakes above) covers "is this visible to the public," which is the only staging need actually described |
| Fine-grained role/permission system (per-brand admin, per-section editor, viewer-with-comments, etc.) | Enterprise DAMs (Bynder, Frontify) sell workspace-level permission matrices as a premium feature | Explicitly minimal in this project: "admins sembrados... panel interno chico." A single flat `admin` role covering all brands and all sections is both sufficient and deliberately smaller attack surface (fewer permission-check code paths = fewer bugs) | If a specific brand ever needs an isolated editor (e.g., an external agency managing just one holding company's assets), add a single `brandId` scope to the admin record then — don't build the general permission matrix speculatively |
| Public self-registration / "request access" flow | Common on gated brand portals that don't want fully public access | Explicitly out of scope — "admins sembrados por invitación; menos superficie de ataque." There is no public account concept at all in this product — public = unauthenticated | Admin accounts are seeded directly (script/seed data), consistent with the template's existing session module being mock-backed today and real-backed later |
| Usage analytics / asset performance tracking (Brandfolder's stated differentiator: "not just where assets live, but how they perform") | Feels valuable — "which logo variant gets downloaded most?" | No stated requirement, and adds tracking infrastructure (event capture, a reporting UI) that has zero connection to the core value ("find and download the correct asset in seconds") | If download-count curiosity comes up later, a lightweight download-counter per asset (increment on download) is a much cheaper partial answer than a full analytics subsystem |
| Auto-generated brand guideline site from uploaded logo (à la Guidelines.online: "drop a logo, we build the whole style guide") | Sounds like it would save admin data-entry time | Wrong direction for this project — the content model here is *manual-defined* (grouped colors with specific press-relevant formats, an explicit typography role/weight/link model) that automatic logo-color-extraction cannot infer. It would produce a lower-fidelity result than what admins already have from the real brand manual | Admin manually enters structured data via the CRUD forms — slower per-brand but correct, and the whole point of the admin panel is precisely this manual control |
| Template/design-composition tools (Bynder's "reuse assets to build new marketing templates in-app") | Bynder positions this as a major value-add beyond storage | Totally outside this product's scope — this is a *repository*, not a design tool. Building even a basic template composer is an enormous feature relative to the stated Core Value | None needed — if agencies need to build new pieces from these assets, they do it in their own design tools using the downloaded assets |

## Feature Dependencies

```
Admin login (email/password, seeded) [existing session module]
    └──requires──> Admin-role check layered on authorization()
                       └──gates──> All brand/content CRUD (create/edit/delete/publish)

Brand CRUD (admin)
    └──requires──> Brand data model (name/slug/order/published)
                       └──enables──> Brand switcher (public nav)
                                        └──enables──> Per-section navigation (only shows sections that belong to a brand)

Multi-format upload per asset (admin)
    └──requires──> Upload adapter (existing @/modules/upload, storage provider TBD)
    └──enables──> Per-format download buttons (public)
    └──enables──> Kit ZIP download (public)
                       └──requires──> Server-side ZIP assembly reading from storage adapter
                       └──requires──> File-naming convention (applied consistently to both single downloads and ZIP contents)

Asset validation (client + server)
    └──enhances──> Multi-format upload (prevents bad data reaching the public grid)

Ordering field (admin)
    └──enhances──> Logo variant matrix display, Color group display, Social piece grid
                       (all public grids read this field to sort — no dependency the other way)

Publish/unpublish flag (brand-level)
    └──enhances──> Brand switcher (unpublished brands hidden from public nav)
    └──conflicts with──> Per-asset publish (choose ONE granularity for v1 — brand-level recommended, simpler)

Color model: HEX/RGB/CMYK/Pantone fields + group + is-gradient flag
    └──enables──> Click-to-copy per format
    └──enables──> Contrast/foreground hint (reads the HEX to compute readable label color)
    └──enables──> Gradient rendering (N stops, each with the same 4-format fields)

Typography model: family/role/weights[]/officialLink/hasItalic
    └──enables──> Weight list display
    └──enables──> "Italic not available" note
    └──enables──> Specimen rendering (OPTIONAL — depends on per-family CDN-embed license check; falls back to admin-uploaded static specimen image if license/CDN embedding isn't viable)

Content-completeness indicator (admin)
    └──requires──> Brand CRUD + per-section content existing (pure derived read, no new writes)
```

### Dependency Notes

- **Admin-role check requires the existing `session`/`authorization()` gate:** this project doesn't need a new auth system — it needs one additional check (role === admin) layered on top of the template's existing pattern, called before validation on every mutation, per `AGENTS.md`'s auth-gate ordering rule.
- **Kit ZIP download requires multi-format upload to exist first, in an earlier phase:** you cannot build "download all files for this brand/section" until individual asset records with their format files exist. This is the single clearest phase-ordering signal from this research — ZIP assembly work belongs after core CRUD + upload, not alongside it.
- **File-naming convention should be decided once, early, and applied everywhere:** it touches individual downloads AND ZIP contents AND (if built) the admin-facing asset list. Deciding it late means retrofitting names across every download path — cheaper to fix in a foundational phase.
- **Publish/unpublish conflicts at two possible granularities (brand-level vs asset-level):** pick brand-level for v1 (simpler, matches the stated "rolling out 8 brands over time" need) and treat asset-level as a deferred idea only if a concrete need for partial-brand staging appears later.
- **Typography specimen rendering has a licensing dependency that must be checked before committing to it as a v1 differentiator:** CoFo Sans VF is an Adobe-licensed variable font. If Adobe's embed terms don't permit CDN-preview loading in this context, the fallback (admin-uploaded static specimen image) has zero dependency risk and should be the default assumption until verified.
- **Contrast/foreground hint reuses existing infrastructure, not a new algorithm:** the `theme` module already solves "pick light or dark foreground for contrast" for its own tokens (`--color-light`/`--color-dark` picked by L-value of the active fill, documented in AGENTS.md). The color-swatch feature should reuse that same contrast logic rather than introducing a second, possibly inconsistent, contrast heuristic.

## MVP Definition

### Launch With (v1)

Minimum viable product per the already-locked Active requirements in PROJECT.md — this list is not new discovery, it's the subset of Table Stakes above required to fulfill the Core Value.

- [ ] Brand switcher (8 brands) + per-section nav (5 fixed sections) — the entire navigational skeleton
- [ ] Color section: grouped swatches, all 4 formats individually copyable, gradient as a first-class multi-stop color, contrast-safe labels
- [ ] Logo section: variant matrix (orientation × treatment + isotype), per-format download (PNG/JPG/SVG/PDF)
- [ ] Typography section: family/role/weights/official-link, italic-availability note (specimen rendering can ship as a static admin-uploaded image if live-CDN licensing isn't cleared in time — don't block launch on it)
- [ ] Fondos/Recursos + Piezas RRSS sections: asset grid with per-format download, dimension labels on social pieces
- [ ] Individual per-format download + kit ZIP download (per brand, per section)
- [ ] Public read access, zero login friction
- [ ] Admin login + role gate on all mutations
- [ ] Admin CRUD for brands and for every section's content, including multi-format upload per asset, ordering, and brand-level publish/unpublish
- [ ] Empty-state ("Pendiente de cargar") per brand/section with no content yet
- [ ] Basic upload validation (type/size/dimension) client + server

### Add After Validation (v1.x)

- [ ] Consistent file-naming convention enforcement audit across all download paths — do this early if possible, but it's fixable post-launch without a data migration if the underlying files are keyed by structured metadata rather than by their display filename
- [ ] "Copy all formats at once" convenience button per color
- [ ] Content-completeness indicator in admin (trivial once all 8 brands' data exists to look at)
- [ ] Bulk multi-file upload for Fondos/Recursos and Piezas RRSS specifically, if single-item upload proves too slow once real content-loading begins

### Future Consideration (v2+)

- [ ] Usage-guideline pages (safe margins, correct/incorrect usage) — explicitly deferred per PROJECT.md
- [ ] Per-asset (not just per-brand) publish/unpublish granularity — only if a concrete partial-rollout need appears
- [ ] Live typography specimen via Adobe/Google CDN embed — only after licensing is explicitly confirmed per family
- [ ] Global cross-brand search — only if the catalog grows well beyond 8 brands or a real support pattern emerges
- [ ] Asset versioning / revision history — only if accidental-overwrite becomes a repeated real problem, and even then prefer storage-provider bucket versioning over a bespoke feature

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|----------------------|----------|
| Brand switcher + section nav | HIGH | LOW | P1 |
| Color grid w/ multi-format copy + contrast labels | HIGH | LOW-MED | P1 |
| Logo variant matrix + per-format download | HIGH | MED | P1 |
| Typography family/weights/link + italic note | MEDIUM | LOW | P1 |
| Fondos/Recursos + Piezas RRSS grids | HIGH | MED | P1 |
| Kit ZIP download (brand + section) | HIGH | MED-HIGH | P1 |
| Admin CRUD (brands + all 5 content types) | HIGH | HIGH | P1 |
| Multi-format upload flow per asset | HIGH | MED-HIGH | P1 |
| Empty-state per brand/section | MEDIUM | LOW | P1 |
| Publish/unpublish (brand-level) | MEDIUM | LOW-MED | P1 |
| Consistent file-naming convention | MEDIUM-HIGH | LOW-MED | P1 (decide early, even if polish continues later) |
| Gradient multi-stop rendering | MEDIUM | LOW-MED | P1 (explicit manual content, not optional) |
| Content-completeness admin indicator | LOW-MEDIUM | LOW | P2 |
| "Copy all formats" convenience button | LOW-MEDIUM | LOW | P2 |
| Bulk multi-file upload (volume sections) | MEDIUM | MED | P2 |
| Live typography specimen (CDN-embedded) | MEDIUM | MED (+ licensing risk) | P2/P3 pending license check |
| Usage-guideline pages | MEDIUM | HIGH | P3 (deferred to v2 per PROJECT.md) |
| Global search | LOW (at current scale) | MED | P3 |
| Asset versioning | LOW (no stated need) | HIGH | P3 |
| Approval workflow | NONE (no multi-role need) | HIGH | Do not build |
| Auto-format conversion | NONE (locked out) | HIGH | Do not build |
| Fine-grained permission matrix | NONE (single admin role) | HIGH | Do not build |

## Competitor Feature Analysis

| Feature | Frontify (enterprise DAM) | Bynder (enterprise DAM) | Public brand pages (Google/IBM/Mailchimp style) | Our Approach |
|---------|---------------------------|--------------------------|--------------------------------------------------|--------------|
| Color display | HEX/RGB by default, CMYK opt-in per palette; "Color Swatch" smart block does one-click download of `.ase/.less/.scss` for devs | Similar palette blocks integrated into brand guideline pages | Usually just HEX + maybe RGB, simple swatch grid, no Pantone | Show all 4 formats always (HEX/RGB/CMYK/Pantone) since the manual defines them and press/print is a real audience — richer than typical public pages, simpler than dev-format export (no `.ase`/`.scss` bundle needed, out of scope) |
| Multi-brand support | Workspace-per-brand with distinct permissions | Similar workspace separation | N/A (single-brand sites) | 8 brands under one flat admin role, no per-brand permission isolation — matches "internal portal, not enterprise SaaS" scale |
| Format handling | Dynamic Asset Transformation — auto-resize/convert on demand | Same DAT capability | Usually pre-exported static files per format | Explicitly manual multi-format upload, no auto-conversion (locked decision) — simpler, more predictable, matches admin's existing export workflow |
| Kit download | Per-block "download" actions; less emphasis on whole-brand ZIP | Bundle downloads via templates/asset collections | Frequently just a single "Download brand kit ZIP" link at page top | Adopt the public-brand-page pattern (whole-kit ZIP) at both brand and per-section granularity — matches locked decision and press/agency use case better than either enterprise DAM's block-level download |
| Governance (workflow/versioning/analytics) | Full suite: approval workflows, version history, usage analytics | Same enterprise suite (DAT, templates, analytics) | None — public pages have zero governance UI | None of the above — explicitly out of scope; this is closest to the public-brand-page model, not the enterprise-DAM model |
| Guideline content (usage rules) | Rich guideline pages with do's/don'ts | Same | Often present (Google Material, IBM Design Language) as narrative pages | Deliberately excluded from v1 (locked) — this portal is "repository," not "manual" |

## Sources

- [Frontify Color Block Improvements](https://www.frontify.com/en/blog/improved-color-block/) — MEDIUM confidence, official vendor blog
- [Frontify Knowledge Base: CMYK color values in Colors block](https://help.frontify.com/en/articles/5431855-how-do-i-add-the-cmyk-color-values-to-the-colors-block) — MEDIUM confidence, official docs
- [Frontify Knowledge Base: Color Swatches](https://help.frontify.com/en/articles/1309828-color-swatches) — MEDIUM confidence, official docs (basis for the one-click dev-format-export pattern, noted as overkill for this project)
- [Bynder Brand Management solutions page](https://www.bynder.com/en/solutions/teams/brand-management/) — MEDIUM confidence, official vendor page (Dynamic Asset Transformation, template reuse — both flagged as anti-features here)
- [Brandfolder: What to Expect from Brand Asset Management](https://brandfolder.com/resources/what-to-expect-from-brand-asset-management/) — MEDIUM confidence, official vendor content (analytics differentiator, flagged as anti-feature)
- [Top 50 Brand Kit and Asset Management Platforms in 2026 — Webriy](https://webriy.com/top-50-brand-asset-management-platforms/) — LOW-MEDIUM confidence, third-party roundup, used only for cross-referencing multi-brand support patterns (Brandy)
- [HubSpot: 25 brand style guide examples](https://blog.hubspot.com/marketing/examples-brand-style-guides) — LOW-MEDIUM confidence, third-party, used for logo-variant-set conventions (full-color/black/white/horizontal/stacked/icon-only)
- [Guidelines.online](https://www.guidelines.online/) — LOW confidence, product marketing page, used only to identify and explicitly reject the "auto-generate guideline site from logo upload" anti-feature
- [Mobbin: Toast UI Design best practices](https://mobbin.com/glossary/toast) — MEDIUM confidence, cross-referenced UX pattern library, basis for copy-confirmation toast guidance
- Project-internal source: `.planning/PROJECT.md` (Active/Out-of-Scope requirements, NLK brand manual data model) and `AGENTS.md` (existing `theme` module contrast/foreground pattern, reused as recommendation rather than re-derived)

---
*Feature research for: interactive multi-brand brandbook / DAM portal*
*Researched: 2026-07-21*
