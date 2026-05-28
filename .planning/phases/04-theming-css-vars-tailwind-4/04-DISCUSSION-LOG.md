# Phase 4: Theming (CSS vars + Tailwind 4) - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-28
**Phase:** 4-Theming (CSS vars + Tailwind 4)
**Areas discussed:** Token taxonomy & palette v1; System resolution + inline script; Switcher UX + useTheme contract; Live OS-theme reaction + DBUser.theme

---

## Area 1 — Token taxonomy & palette v1

### Q1: ¿Qué set de tokens semánticos ship en @theme para v1?

| Option | Description | Selected |
|--------|-------------|----------|
| Mínimo (bg, fg, border) | Solo --color-background, --color-foreground, --color-border. Phase 6 extiende cuando aparezcan necesidades reales | |
| Set semántico completo v1 | background, foreground, muted, muted-foreground, border, primary, primary-foreground, secondary, secondary-foreground, accent, accent-foreground, destructive, destructive-foreground, ring, card, card-foreground, popover, popover-foreground | |
| Semántico + success/warning/info | El set completo + success, warning, info (cada uno con foreground) | |
| Scale numérica (50..950) | primary-50, primary-100..primary-950 + semantic aliases | |

**User's choice:** Other (free text): "Sería semántico + success/warning/danger/info + scale numérica. Me gusta el enfoque de tailwind de agregar variantes de un color. Por lo tanto también vamos a conservar scale numérico. Se va a hacer más pesado, pero mejor pensar el core desde el inicio. Eso nos va a permitir jugar con las variantes de los componentes que los resolveremos en las fases posteriores."

**Notes:** El dueño quiere el enfoque Tailwind-native (scale numérica) pero combinado con semantic aliases. Decisión clave: ship el core upfront aunque sea más volumen, así Phase 6/7/9 trabajan con variantes ricas sin tener que retrofittear scales después.

---

### Q2: ¿A qué colores se les aplica el scale 50..950, y cómo conviven con los foreground tokens?

| Option | Description | Selected |
|--------|-------------|----------|
| Scale solo a brand + feedback (7) | primary/secondary/accent/success/warning/danger/info → cada uno con 50..950. Surface flat. Pares *-foreground se conservan | |
| Scale a todo + foreground pairs | Los 11 + 4 feedback TODOS con 50..950 (165 vars) + pares *-foreground | |
| Scale a brand + feedback, sin foreground pairs | Mismo que opción 1 pero ELIMINAMOS *-foreground tokens | |
| Scale sólo a brand (3) + states flat | primary/secondary/accent con scale; success/warning/danger/info flat; surface flat. Pares *-foreground se conservan | ✓ |

**User's choice:** Scale sólo a brand (3) + states flat

**Notes:** Balance entre expresividad y volumen. Brand merece scale completa (composición creativa en components); feedback flat es suficiente para toast/alert variants.

---

### Q3: Naming: ¿danger o destructive?

| Option | Description | Selected |
|--------|-------------|----------|
| danger | --color-danger-* y bg-danger-*. Más natural en español/UI standard | ✓ |
| destructive | --color-destructive-* y bg-destructive-*. Convención shadcn/Radix | |
| Ambos (alias) | Definir scale en --color-danger-* y agregar --color-destructive como alias | |

**User's choice:** danger

**Notes:** Severidad sobre intent. Si Phase 6/7 quiere semantic alias `destructive` para un button variant específico, lo agrega como component-level convention, no en el theme system.

---

### Q4: ¿Formato de color en @theme + paleta inicial?

| Option | Description | Selected |
|--------|-------------|----------|
| oklch() + paleta curada v1 | Tailwind 4 idiomatic + ship paleta concreta | |
| hex + paleta curada v1 | Hex tradicional + paleta curada | |
| oklch() + TBD palette | Ship STRUCTURE, valores placeholder/comentarios | ✓ |

**User's choice:** oklch() + TBD palette

**Notes:** Phase 4 bloquea la **estructura** (tokens, scale, pares foreground); cada proyecto consumidor define los oklch reales antes de prod. Visual identity = decisión per project.

---

### Q5: ¿Cómo se transforma cada token light → dark?

| Option | Description | Selected |
|--------|-------------|----------|
| Invertir scale brand + remap surface | Scale igual en ambos themes (mismos oklch), pero --color-primary apunta a diferentes steps (light=600, dark=400). Surface diferentes per theme | ✓ |
| Misma scale, swap solo surface + feedback | La scale 50..950 idéntica light/dark. Solo surface + feedback cambian | |
| Dos paletas distintas (light + dark) | Cada scale step tiene valor diferente per theme | |

**User's choice:** Invertir scale brand + remap surface

**Notes:** Pragmatic middle ground. La scale visible (`primary-600` en light, `primary-400` en dark) cambia el aspecto del component sin duplicar paleta entera.

---

## Area 2 — System resolution + inline script

### Q1: ¿Qué valor guarda la cookie THEME_STORAGE?

| Option | Description | Selected |
|--------|-------------|----------|
| Solo preferencia: light \| dark \| system | Cookie guarda la pref raw. 'system' delega al inline script. next-themes pattern | ✓ |
| Compound: { pref, resolved } | JSON-encoded { pref: 'system', resolved: 'dark' }. Server lee 'resolved' | |
| Dos cookies separadas | ${APP_NAME}:theme + ${APP_NAME}:theme-resolved | |

**User's choice:** Solo preferencia: light | dark | system

**Notes:** Simplicidad sobre optimization. Aceptamos el inline script blocking pre-paint para evitar JSON-cookie overhead y cross-tab sync issues.

---

### Q2: Cuando pref es 'system' y NO hay cookie resolved, ¿qué hace el server?

| Option | Description | Selected |
|--------|-------------|----------|
| Render <html> sin data-theme; inline script lo setea | Server omite attribute. Inline script <head> blocking resuelve via matchMedia | ✓ |
| Render con DEFAULT_THEME ('light') | Server siempre renderiza light por default. Inline script swap a dark si aplica (flash light → dark) | |
| Sec-CH-Prefers-Color-Scheme header | Client-hint header. Pro: cero FOUC. Contra: Safari no lo soporta | |

**User's choice:** Render <html> sin data-theme; inline script lo setea

**Notes:** Técnica standard (next-themes pattern). Acepta milisegundos pre-paint a cambio de simplicidad y compat universal.

---

### Q3: ¿Dónde y cómo se inyecta el inline script?

| Option | Description | Selected |
|--------|-------------|----------|
| Raw <script> en <head> via dangerouslySetInnerHTML | <ThemeScript /> server component, montado en <head> root layout antes de cualquier recurso. Blocking pre-paint | ✓ |
| next/script con strategy=beforeInteractive | API oficial pero caveats en App Router | |
| Script externo cacheado | Bundle como .js servido cacheado. Pierde blocking pre-paint | |

**User's choice:** Raw <script> en <head> via dangerouslySetInnerHTML

**Notes:** Control directo sobre código y orden. Idiomatic en Next 16 App Router layouts.

---

### Q4: ¿Qué hace exactamente el inline script y sobre qué atributos?

| Option | Description | Selected |
|--------|-------------|----------|
| Lee cookie + matchMedia, setea data-theme + color-scheme | Try/catch silencioso, setea ambos atributos | ✓ |
| Solo data-theme (sin color-scheme) | No toca color-scheme. Components nativos quedan default light | |
| data-theme + color-scheme + class fallback | También agrega class 'dark' para compat shadcn. Viola THEME-01 | |

**User's choice:** Lee cookie + matchMedia, setea data-theme + color-scheme

**Notes:** color-scheme garantiza que scrollbar/date pickers nativos respeten el theme. Single source of truth: data-theme attribute (no class fallback).

---

## Area 3 — Switcher UX + useTheme contract

### Q1: ¿Qué entrega Phase 4 como componente de switcher?

| Option | Description | Selected |
|--------|-------------|----------|
| Un solo <ThemeToggle /> menu (3 opciones) | Componente único con 3 opciones explícitas. Props 'variant' para topbar vs settings | ✓ (refined) |
| Dos componentes: <ThemeToggle /> + <ThemeMenu /> | Toggle 2-state + Menu 3-state | |
| Tres-state cycle <ThemeToggle /> | Icon button que cicla light→dark→system | |
| Solo <ThemeMenu /> 3 opciones | Menu/select siempre visible | |

**User's choice:** Un solo <ThemeToggle /> menu — **refined later**: sin prop `variant` en v1, mirror exacto del `<LocaleSwitcher />` actual

**Notes:** Owner: "ThemeToggle de momento no es necesario con variant. Cuando creemos los componentes relacionados a la UI le damos más sentido. Por el momento puede funcionar como Switch de Intl". Ship el bloque funcional mínimo; styling polish viene en Phase 6/9.

---

### Q2: ¿Qué expone useTheme()?

| Option | Description | Selected |
|--------|-------------|----------|
| { theme, resolvedTheme, setTheme } | Pref + resolved (siempre concreto) + setter | |
| { theme, setTheme } | Solo pref + setter (minimal) | |
| { theme, resolvedTheme, systemTheme, setTheme } | Pref + resolved + systemTheme (lo que matchMedia dice ahora) + setter | ✓ |

**User's choice:** { theme, resolvedTheme, systemTheme, setTheme }

**Notes:** Full surface mirror de next-themes (impl propia). Útil para UX advanced ("Now showing: System (dark)") aunque pref activa no sea system.

---

## Area 4 — Live OS-theme reaction + DBUser.theme

### Q1: Si pref es 'system' y el OS cambia dark↔light con la tab abierta, ¿la UI reacciona en vivo?

| Option | Description | Selected |
|--------|-------------|----------|
| Sí: matchMedia listener live | ThemeProvider monta matchMedia listener. Swap data-theme en OS change | ✓ |
| No: solo refresh on next navigation | Lee matchMedia una vez en mount; no escucha cambios | |
| Sí pero solo si theme==='system' | Mismo que opción 1, conditional mount | |

**User's choice:** Sí: matchMedia listener live

**Notes:** UX pulido (matchea Mac autoswitch sunset). Inicialmente conditional pero refined later (Q3 abajo) → siempre montado.

---

### Q2: ¿Extender DBUser con user.theme?

| Option | Description | Selected |
|--------|-------------|----------|
| Sí, mirror exacto del user.locale | Agregar user.theme flat field | ✓ (refined) |
| No, solo cookie | Theme vive solo en cookie | |
| Sí pero diferido a Phase 8/9 | Phase 4 no toca DBUser | |

**User's choice:** Other (free text): "Sí, vamos agregarlo, pero creo que como estamos en mongo una estructura que me gusta más para cuando es compuesto es user.preferences: { locale, theme }"

**Notes:** **Major refactor decision**. Owner refactoriza Phase 3's flat `user.locale` field → `user.preferences.locale` subdoc + agrega `user.preferences.theme`. Mongo-idiomatic + extensible para futuras preferences (notifications, density, etc.). Phase 3 territory tocado pero costo simbólico (no production data yet).

---

### Q3: Shape exacto de DBUser.preferences

| Option | Description | Selected |
|--------|-------------|----------|
| Optional subdoc, fields optional | preferences?: { locale?, theme? }. Schema con default: () => ({}) | ✓ |
| Required subdoc, fields nullable | preferences: { locale: null, theme: null }. Siempre existe | |
| Flat top-level with namespace prefix | user.preferencesLocale + user.preferencesTheme (sin subdoc) | |

**User's choice:** Optional subdoc, fields optional

**Notes:** Subdoc auto-init via `default: () => ({})` evita undefined access. Dot-notation Mongo setters (`'preferences.locale': x`) garantizan atomicidad field-level (no clobber del sibling field).

---

### Q4: matchMedia listener: ¿siempre montado o solo cuando theme==='system'?

| Option | Description | Selected |
|--------|-------------|----------|
| Condicional (solo cuando theme==='system') | Monta/desmonta listener según pref activa. Canonical impl | |
| Siempre montado, lee systemTheme constante | Listener always-on para actualizar systemTheme en useTheme(). DOM update solo cuando theme==='system' | ✓ |

**User's choice:** Siempre montado, lee systemTheme constante

**Notes:** Permite que `useTheme()` siempre exponga `systemTheme` accurate. Útil para Phase 6+ UI que quiera mostrar "Currently following: System (dark)" aunque pref no sea system. Costo minor: un listener live durante toda la sesión.

---

## Claude's Discretion

- **Module file naming**: `provider.tsx` dentro de `client/` (mirror exacto session) o `theme-provider.tsx` plano. Locked to `client/provider.tsx` (consistent with session pattern).
- **Color stub values**: Phase 4 puede ship cualquier paleta funcional (Tailwind defaults o neutral grays) como placeholder visualmente diferenciado entre light/dark.
- **Helper `createThemeScript(options)`**: planner puede extraer string del inline script como helper. Acceptable, no requerido.
- **`getResolvedTheme()` server-side helper**: NO se entrega en Phase 4 (deferred). Si Phase 6+ lo necesita, abrir mini-task.
- **Migration de cookies con valor inválido**: ignoradas + warn (mirror Phase 3 D-08). No auto-delete.

## Deferred Ideas

- Sec-CH-Prefers-Color-Scheme client-hint header — Safari support pendiente
- Theme transitions/animations — Phase 6 si UI lo demanda
- High-contrast / sepia variants — v2
- Per-component theme overrides — diferido
- Typography / spacing / radii / motion tokens — Phase 6
- Paleta concreta (oklch reales) — owner define per project
- Theme switcher styled variants (icon button, dropdown polish) — Phase 6/9
- `/settings/theme` page UI completa — Phase 9
- CSS `light-dark()` function — v2 si compat mejora
- Class fallback `.dark` — rechazado por THEME-01
- `next-themes` library — rechazado por PROJECT.md vendor lock-in
- Helper `createThemeScript(options)` — opcional, planner decide
