# Requirements: NLK Brandbook

**Defined:** 2026-07-21
**Core Value:** Que cualquier persona encuentre y descargue el asset de marca correcto, en el formato correcto, en segundos — y que los admins mantengan ese contenido siempre actualizado sin tocar código.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Authentication & Roles

- [x] **AUTH-01**: Existe un rol `admin` en el modelo de usuario (`DBUser.role`) y `getSession()`/`authorization()` están implementados de verdad (no stubs)
- [x] **AUTH-02**: Las contraseñas se almacenan hasheadas (argon2), nunca en texto plano
- [x] **AUTH-03**: El token de sesión es firmado y verificable (jose), con expiración
- [x] **AUTH-04**: Un admin puede iniciar sesión con email/password y la sesión persiste entre refresh
- [x] **AUTH-05**: Las cuentas admin se crean por seed/invitación (no hay registro público)
- [x] **AUTH-06**: Toda mutación del brandbook pasa por un gate `requireAdmin()` (session + rol) antes de validar input; un no-admin recibe 401/403

### Brands (marcas)

- [ ] **BRAND-01**: Las marcas son una colección en base de datos (no hardcodeadas); el público las lista desde ahí
- [ ] **BRAND-02**: El público ve NLK Capital como marca principal y un navbar para cambiar entre las 8 marcas del holding
- [ ] **BRAND-03**: Un admin puede crear, editar y borrar marcas (nombre, slug, descripción, logo/color de nav, orden)
- [ ] **BRAND-04**: Un admin puede publicar/despublicar una marca (brand-level); las despublicadas no aparecen en el público
- [ ] **BRAND-05**: Cada marca expone las 5 secciones: Logos, Colores, Tipografías, Fondos/Recursos, Piezas RRSS

### Public Browsing (navegación pública)

- [ ] **PUB-01**: Cualquiera navega marca → sección sin iniciar sesión
- [ ] **PUB-02**: La ruta pública sigue `/[brand]/[section]` y solo muestra contenido publicado
- [ ] **PUB-03**: Cada sección muestra un empty-state ("Pendiente de cargar") cuando no tiene contenido
- [ ] **PUB-04**: Las lecturas públicas nunca filtran campos internos de Mongo (`_id`/`__v`); pasan por `serialize()`

### Colores

- [ ] **COLOR-01**: Cada color muestra HEX, RGB, CMYK y Pantone, agrupado en corporativo / secundarios / neutros / degradado
- [ ] **COLOR-02**: Tocar el color copia el HEX al portapapeles con feedback visible; hay botones para copiar RGB/CMYK/Pantone
- [ ] **COLOR-03**: El degradado se modela como color especial con 2+ stops (cada uno con sus códigos) y se renderiza como gradiente
- [ ] **COLOR-04**: La etiqueta del swatch mantiene contraste legible sobre el color (reusar la lógica de contraste del módulo `theme`)
- [ ] **COLOR-05**: Un admin puede crear/editar/borrar/ordenar colores por marca

### Logos

- [ ] **LOGO-01**: Los logos se modelan como matriz de variantes: orientación (horizontal/vertical) × tratamiento (positivo/negativo) + isotipo/símbolo suelto
- [ ] **LOGO-02**: Cada variante ofrece descarga en PNG, JPG, SVG y PDF (los formatos disponibles se muestran; los faltantes se indican)
- [ ] **LOGO-03**: Los SVG nunca se renderizan inline; se muestran con `<img>` y se sirven como descarga (`Content-Disposition: attachment`, `nosniff`)
- [ ] **LOGO-04**: Un admin puede crear/editar/borrar variantes de logo y subir cada formato por separado

### Tipografías

- [ ] **TYPE-01**: Cada familia muestra rol (principal/respaldo), lista de pesos y nota "sin itálicas"
- [ ] **TYPE-02**: Cada familia enlaza a su fuente oficial (Adobe Fonts / Google Fonts); no se alojan archivos de fuente
- [ ] **TYPE-03**: Se muestra un specimen de la familia (imagen subida por admin como default; preview en vivo solo si la licencia lo permite)
- [ ] **TYPE-04**: Un admin puede crear/editar/borrar/ordenar familias tipográficas por marca

### Fondos / Recursos

- [ ] **BG-01**: La sección lista imágenes/recursos descargables por formato, con su(s) dimensión(es)
- [ ] **BG-02**: Un admin puede subir/editar/borrar/ordenar recursos (subida múltiple para volumen)

### Piezas RRSS

- [ ] **RRSS-01**: La sección lista avatares y piezas de comunicación con sus medidas (ej. 1080×1350, 1080×1440, 1080×1920)
- [ ] **RRSS-02**: Cada pieza se descarga por formato
- [ ] **RRSS-03**: Un admin puede subir/editar/borrar/ordenar piezas (subida múltiple para volumen)

### Downloads

- [ ] **DL-01**: Cada asset se descarga individualmente por formato con nombre de archivo consistente y predecible
- [ ] **DL-02**: Existe descarga en kit ZIP por marca y por sección
- [ ] **DL-03**: El ZIP se genera vía Route Handler con streaming (no server action); soporta nombres con acentos (UTF-8, RFC 6266)
- [ ] **DL-04**: La generación del ZIP respeta los límites de Vercel (no bufferea todo en memoria)

### Storage & Uploads (infra)

- [ ] **STOR-01**: Los binarios se guardan detrás del adapter `upload`; existe `instrumentation.ts` que registra un driver real y un guard contra el mock en producción
- [ ] **STOR-02**: Las keys de storage se generan server-side (nunca se confía en keys provistas por el cliente — anti path-traversal)
- [ ] **STOR-03**: La validación de archivos (tipo/tamaño/magic-bytes) ocurre server-side, además del feedback client-side
- [ ] **STOR-04**: Assets medianos (10-50MB) suben sin chocar con el límite de body de server actions (subida direct-to-storage / presigned según proveedor)
- [ ] **STOR-05**: La URL pública de descarga se deriva del `key` en tiempo de lectura (no se cachea una URL potencialmente vencida)

### Admin Panel

- [ ] **ADMIN-01**: Existe un panel admin (rutas protegidas) para gestionar marcas y el contenido de las 5 secciones
- [ ] **ADMIN-02**: Los formularios del panel usan el motor `@/modules/forms` con validación Zod (mensajes = claves i18n)
- [ ] **ADMIN-03**: El admin ve un indicador de completitud por marca (ej. "3/5 secciones con contenido")

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Content

- **CONT-V2-01**: Páginas de normas/guías de uso (márgenes de seguridad, usos correctos/incorrectos, uso tipográfico)
- **CONT-V2-02**: Contenido bilingüe (es/en) de las marcas, no solo de la UI

### Assets

- **ASSET-V2-01**: Auto-conversión de formatos (subir SVG → generar PNG/JPG/PDF)
- **ASSET-V2-02**: Publish/unpublish por asset individual (no solo por marca)
- **ASSET-V2-03**: Versionado / historial de assets

### Discovery

- **DISC-V2-01**: Búsqueda global de assets cross-marca

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Registro público de usuarios / self-service de cuentas | Admins sembrados por invitación; menor superficie de ataque |
| CRM real (contactos, leads, pipeline de ventas) | "CRM" significó el panel admin de contenido, no un CRM comercial |
| Alojar/servir archivos de fuente tipográfica | Licencia (CoFo Sans VF es de Adobe, no redistribuible) — solo link oficial |
| Auto-conversión de formatos en v1 | Admin sube cada formato; evita pipeline de conversión server-side |
| Páginas de guías de uso en v1 | Portal v1 = repositorio descargable, no manual con normas (diferido a v2) |
| Búsqueda global en v1 | Con 8 marcas alcanza navegar marca → sección |
| Workflow de aprobación / permisos granulares | Un solo rol `admin`; sin aprobaciones al scale de v1 |
| Analytics de uso de assets | No requerido en v1 |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | Phase 1 | Complete |
| AUTH-02 | Phase 1 | Complete |
| AUTH-03 | Phase 1 | Complete |
| AUTH-04 | Phase 1 | Complete |
| AUTH-05 | Phase 1 | Complete |
| AUTH-06 | Phase 1 | Complete |
| BRAND-01 | Phase 2 | Pending |
| BRAND-05 | Phase 2 | Pending |
| BRAND-02 | Phase 3 | Pending |
| PUB-01 | Phase 3 | Pending |
| PUB-02 | Phase 3 | Pending |
| PUB-03 | Phase 3 | Pending |
| PUB-04 | Phase 3 | Pending |
| COLOR-01 | Phase 3 | Pending |
| COLOR-02 | Phase 3 | Pending |
| COLOR-03 | Phase 3 | Pending |
| COLOR-04 | Phase 3 | Pending |
| LOGO-01 | Phase 3 | Pending |
| LOGO-02 | Phase 3 | Pending |
| LOGO-03 | Phase 3 | Pending |
| TYPE-01 | Phase 3 | Pending |
| TYPE-02 | Phase 3 | Pending |
| TYPE-03 | Phase 3 | Pending |
| BG-01 | Phase 3 | Pending |
| RRSS-01 | Phase 3 | Pending |
| RRSS-02 | Phase 3 | Pending |
| DL-01 | Phase 3 | Pending |
| STOR-01 | Phase 4 | Pending |
| STOR-04 | Phase 4 | Pending |
| STOR-05 | Phase 4 | Pending |
| BRAND-03 | Phase 5 | Pending |
| BRAND-04 | Phase 5 | Pending |
| COLOR-05 | Phase 5 | Pending |
| LOGO-04 | Phase 5 | Pending |
| TYPE-04 | Phase 5 | Pending |
| BG-02 | Phase 5 | Pending |
| RRSS-03 | Phase 5 | Pending |
| STOR-02 | Phase 5 | Pending |
| STOR-03 | Phase 5 | Pending |
| ADMIN-01 | Phase 5 | Pending |
| ADMIN-02 | Phase 5 | Pending |
| DL-02 | Phase 6 | Pending |
| DL-03 | Phase 6 | Pending |
| DL-04 | Phase 6 | Pending |
| ADMIN-03 | Phase 7 | Pending |

**Coverage:**

- v1 requirements: 45 total (11 categories; corrects the earlier "41 total" placeholder count recorded at requirements-definition time)
- Mapped to phases: 45/45 ✓
- Unmapped: 0

---
*Requirements defined: 2026-07-21*
*Last updated: 2026-07-21 after roadmap creation*
