# NLK Brandbook

## What This Is

Un **brandbook interactivo multi-marca** (portal de gestión de assets de marca / DAM) para el holding **NLK Capital** y sus empresas. NLK Capital es la marca principal; un navbar permite cambiar entre las demás compañías del holding (Crowdium, TechFinance, Landium Real Estate, Vaca Muerta Services, Pavetron, Next, Next Neuquén). Cada marca expone cinco secciones — **Logos · Colores · Tipografías · Fondos/Recursos · Piezas RRSS** — donde cualquiera puede navegar, copiar códigos de color y descargar assets en múltiples formatos. Un rol **admin** (con login) es el único que puede subir, editar o borrar contenido; el resto del público accede en modo lectura sin autenticarse.

## Core Value

**Que cualquier persona (equipo interno, agencia, prensa) encuentre y descargue el asset de marca correcto, en el formato correcto, en segundos — y que los admins mantengan ese contenido siempre actualizado sin tocar código.** Si eso falla, el portal no cumple su función.

## Requirements

### Validated

<!-- Capacidades de infraestructura ya provistas por el template (brownfield). Base sobre la que se construye, no re-implementar. -->

- ✓ Scaffold Next.js 16 + React 19 + TS strict + Tailwind 4 con convenciones estrictas — existing
- ✓ Módulo `session/` (auth email/password, gate `authorization()`) — existing, PERO `authorization()`/`getSession()` son stubs (`return null`), sin campo `role`, password en texto plano → **requiere hardening antes de gatear admin** (ver research)
- ✓ Módulo `database/` como única puerta de acceso a datos — existing con **Mongoose 8.24 real** (conexión cacheada, no mock). El brandbook solo suma colecciones siguiendo el patrón `database/users/`
- ✓ Adapter `upload/` para binarios detrás de interfaz tipada — existing (mock filesystem, proveedor real a definir)
- ✓ Módulo `intl/` (es/en, cookie-based) — existing
- ✓ Módulo `theme/` (light/dark/system, CSS vars) — existing
- ✓ Motor de forms reactivo Zod-native (`@/modules/forms`) — existing
- ✓ UI primitives (`@/components/*`) + módulo `toast/` — existing
- ✓ Patrón server `safe() + Exception + Logger + validate` + observabilidad + correlation-id — existing

### Active

<!-- Alcance v1 del brandbook. Hipótesis hasta shippear y validar. -->

- [ ] Navegación multi-marca: NLK Capital como marca principal + navbar con las 7 empresas del holding
- [ ] Vista de marca con las 5 secciones: Logos, Colores, Tipografías, Fondos/Recursos, Piezas RRSS
- [ ] Sección **Colores**: mostrar HEX/RGB/CMYK/Pantone por color, agrupados (corporativo / secundarios / neutros / degradado); tap copia HEX + botones para copiar los otros formatos
- [ ] Degradado corporativo como color especial (2+ stops con sus códigos)
- [ ] Sección **Logos**: matriz de variantes (orientación horizontal/vertical × tratamiento positivo/negativo + isotipo/símbolo suelto); descarga por variante en PNG/JPG/SVG/PDF
- [ ] Sección **Tipografías**: familias con rol (principal/respaldo), pesos, specimen y link oficial (Adobe/Google) — sin alojar archivos de fuente
- [ ] Sección **Fondos/Recursos**: biblioteca de imágenes descargables por formato
- [ ] Sección **Piezas RRSS**: avatares + piezas de comunicación con sus medidas; descargables por formato
- [ ] Descarga individual de cada asset (por formato) y **descarga en kit ZIP** (por marca y por sección)
- [ ] Acceso público en modo lectura sin login para navegar y descargar
- [ ] Login de admin (email/password, cuentas sembradas — sin registro público)
- [ ] Panel admin: CRUD completo de marcas y de todo el contenido de cada sección (gate solo-admin en todas las mutaciones)
- [ ] Persistencia real: MongoDB detrás de `@/modules/database` (respalda el mock del template)
- [ ] Storage real de binarios detrás del adapter `upload` (proveedor a definir: Vercel Blob / S3 / R2)

### Out of Scope

<!-- Límites explícitos con su razón, para no re-agregarlos. -->

- Páginas de normas/guías de uso (márgenes de seguridad, usos correctos/incorrectos, uso tipográfico) — el portal v1 es un repositorio descargable, no un manual con guías. Puede sumarse en v2.
- Auto-conversión de formatos (subir SVG y generar PNG/JPG/PDF) — el admin sube cada formato por separado en v1; evita pipeline de conversión server-side.
- Alojar/servir archivos de fuente tipográfica — se linkea a Adobe/Google por licencia (CoFo Sans VF es licenciada).
- Registro público de usuarios / self-service de cuentas — admins sembrados por invitación; menos superficie de ataque.
- Funciones de CRM real (contactos, leads, pipeline de ventas) — "CRM" en la conversación significó el panel admin de gestión de contenido, no un CRM comercial.
- Búsqueda global de assets — con 8 marcas alcanza navegar marca → sección en v1. Reevaluar si crece el catálogo.
- Versionado/historial de assets, aprobaciones/workflow editorial — no requerido en v1.

## Context

- **Brownfield sobre template propio.** El proyecto se construye sobre `template-next-wolfden`, un scaffold Next.js 16 opinado y estricto (ver `AGENTS.md` y `src/modules/AGENTS.md`). Toda feature nueva DEBE respetar sus convenciones: módulos per-feature, patrón `safe()`, Zod con mensajes = claves i18n, `Exception`/`ExceptionCode`, `Logger`, acceso a env solo vía `@/constants`, acceso a datos solo vía `@/modules/database`, adapters para vendor lock-in. Existe un mapa del codebase en `.planning/codebase/`.
- **El módulo de marcas es de dominio.** El brandbook (marcas, secciones, assets) es un módulo de dominio; `database`/`session`/`upload` son infraestructura consumible. No cruzar imports entre módulos de dominio.
- **Assets reales por cargar.** Los manuales de marca de cada empresa se cargarán vía el panel admin cuando el portal esté listo. Se recibió el **manual de NLK Capital (v1.0, marzo 2026)** como referencia para validar el modelo de contenido. Datos NLK ya conocidos:
  - Color corporativo "Azul Capital": HEX `#000B3C`, RGB `0,11,60`, CMYK `100,92,43,59`, Pantone 2768 C / 296 U.
  - Secundarios: Verde `#0AC688`, Naranja `#F94F21`, Celeste `#4A7AFF`, Azul `#061B98`. Neutros: Blanco, Negro. Degradado: `#061B98` → `#000823`.
  - Tipografías: principal **CoFo Sans VF** (Adobe, pesos Light/Regular/Medium/Bold, sin italic), respaldo **Inter** (Google Fonts).
  - Logos: horizontal/vertical, positivo/negativo, isotipo (símbolo "play" triangular) en 16/32/48/64/128.
  - Piezas RRSS: avatares + piezas 1080×1350 / 1080×1440 / 1080×1920.
- **Deploy implícito: Vercel** (heredado del template). Influye en la elección de storage.

## Constraints

- **Tech stack**: Next.js 16.2.6 / React 19.2.4 / TS strict / Tailwind 4 / Bun — versiones congeladas. Verificar APIs nuevas contra `node_modules/next/dist/docs/` antes de asumir patrones.
- **Convenciones**: `AGENTS.md` y `src/modules/AGENTS.md` son inviolables — cualquier código nuevo debe ser indistinguible del que escribiría el dueño (auditoría rápida).
- **Datos**: acceso únicamente vía `@/modules/database`; ninguna conexión instanciada fuera de ahí.
- **Env**: acceso a `process.env` únicamente vía `src/constants/enviroments.ts`.
- **Errores/validación**: solo `Exception` (no `Error`), códigos en `ExceptionCode`; Zod con mensajes = claves i18n.
- **Vendor lock-in**: minimizar y esconder detrás de adapters (storage de binarios detrás de `upload`).
- **Seguridad**: todas las mutaciones del brandbook pasan por `authorization()` + chequeo de rol admin antes de validar input. Descarga/lectura pública; escritura solo admin.
- **Storage**: proveedor de binarios sin definir aún — arrancar contra la interfaz del adapter `upload` para no acoplar.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Portal público en lectura + admin para editar | Cualquiera descarga assets; solo admins mantienen contenido | — Pending |
| Admins sembrados (sin registro público) | Panel interno chico; menor superficie de ataque | — Pending |
| Persistencia real (MongoDB) desde v1 | Los assets deben persistir y ser confiables | — Pending |
| Storage de binarios detrás del adapter `upload`, proveedor TBD | Evitar lock-in; decidir Vercel Blob/S3/R2 en fase propia | — Pending |
| Admin sube cada formato (sin auto-conversión) | Simple y confiable en v1; sin pipeline de conversión | — Pending |
| Marcas y contenido 100% gestionables por admin | Escalar a nuevas empresas del holding sin tocar código | — Pending |
| Colores con HEX/RGB/CMYK/Pantone (no solo hex) | El manual los trae; útiles para imprenta | — Pending |
| Solo assets (sin páginas de guías de uso) en v1 | Repositorio descargable liviano; guías a v2 | — Pending |
| Tipografías: specimen + link oficial (sin alojar fuentes) | Licencia (CoFo/Adobe no redistribuible) | — Pending |
| Descarga individual + kit ZIP por marca/sección | Comodidad para prensa/agencias | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-07-21 after initialization*
