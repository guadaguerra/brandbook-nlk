---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 11
type: execute
wave: 5
depends_on: [02]
files_modified:
  - messages/en.json
  - messages/es.json
autonomous: true
requirements: [I18N-04]

must_haves:
  truths:
    - "messages/en.json existe en repo root con 5 namespaces top-level: auth, db, errors, ui, settings (D-36)"
    - "messages/es.json tiene IDENTICAL structure que en.json — solo cambian los values"
    - "auth namespace incluye los 15 keys identificados en D-36 + D-37 (email.required, password.required, token.required, unauthorized, user_exists, wrong_credentials + 9 codes nuevos)"
    - "errors.internal está presente en ambos catalogs (Phase 2 D-39 masking hardcodea esa key, D-38)"
    - "errors.locale_invalid está presente (consumed por SetLocaleBody en plan 03-09, D-49)"
    - "db.uri.required está presente (Phase 2 D-26 anotó esta key)"
    - "ui y settings tienen placeholders mínimos (Phase 6+ / Phase 9 los extienden) — D-36"
    - "Structure es nested (NO flat dot keys) — useTranslations(\"auth.email\").t(\"required\") debe funcionar (D-36)"
  artifacts:
    - path: "messages/en.json"
      provides: "English catalog — source of truth for IntlMessages shape (D-48)"
      contains: "\"required\""
    - path: "messages/es.json"
      provides: "Spanish catalog — mismas keys que en.json"
      contains: "\"required\""
  invariants:
    - "Las keys de en.json y es.json son IDENTICAL (smoke-check verifica)"
    - "Ningún value contiene secrets / PII (catalogs son public)"
    - "JSON parseable por Bun + Node sin warnings"

<threat_model>
ASVS L1, severity low.

- **Threat**: catálogos contienen UI strings que se mandan al cliente — risk de leak de secrets/PII si alguien escribe accidentalmente data sensible.
- **Mitigation**: convención documentada en AGENTS.md i18n section (plan 03-12): "messages/*.json son public — NUNCA poner secrets/PII/internal codes". Code review gate posterior catchea.
- **Threat**: parser error si JSON malformado (missing comma, etc.) — bloquearía build.
- **Mitigation**: JSON.parse durante build de Next 16 fail-fasts. Acceptance criteria incluye `node -e "JSON.parse(...)"` smoke per archivo.
- **Threat**: keys mismatch entre en.json y es.json (typo en uno) — runtime fallback de next-intl muestra la key cruda al usuario.
- **Mitigation**: plan 03-12 extiende check-foundations.ts con assertion `Object.keys` deep-equality entre ambos catalogs. Convención: agregar key en ambos en el mismo commit.
</threat_model>

<tasks>
  <task>
    <name>Create messages/en.json with 5 namespaces nested</name>
    <description>Write the English catalog as the source-of-truth for IntlMessages shape (D-48). Structure follows D-36: 5 top-level namespaces (auth, db, errors, ui, settings) with nested keys. The auth namespace consolidates all keys consumed in Phase 1/2 + the 9 new ExceptionCode entries from Phase 1 FOUND-02.</description>
    <read_first>
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md (D-36 catalog structure + D-37 auth keys consolidation + D-38 errors.internal + D-49 errors.locale_invalid)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/session/server/validator.ts (zod messages — sources of auth.*.required keys)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/session/server/actions.ts (Exception messages — sources of auth.unauthorized/user_exists/wrong_credentials)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/services/safe.ts (Phase 2 D-39 — errors.internal masking default)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/services/exception.ts (ExceptionCode enum — 9 new Phase 1 codes that need auth.* keys)
    </read_first>
    <action>Create `messages/en.json` (at repo ROOT, not under src/) with exactly:

```json
{
  "auth": {
    "email": {
      "required": "Email is required"
    },
    "password": {
      "required": "Password is required"
    },
    "token": {
      "required": "Token is required"
    },
    "name": {
      "required": "Name is required"
    },
    "unauthorized": "Unauthorized",
    "wrong_credentials": "Wrong credentials",
    "user_exists": "User already exists",
    "invalid_credentials": "Invalid credentials",
    "email_not_verified": "Email not verified",
    "user_already_exists": "An account with this email already exists",
    "invalid_reset_token": "Invalid reset token",
    "expired_reset_token": "Reset token expired",
    "weak_password": "Password is too weak",
    "token_invalid": "Token is invalid",
    "rate_limited": "Too many requests, try again later",
    "email_taken": "Email is already in use"
  },
  "db": {
    "uri": {
      "required": "Database connection is not configured"
    }
  },
  "errors": {
    "internal": "Something went wrong, please try again",
    "locale_invalid": "Invalid locale"
  },
  "ui": {
    "button": {
      "loading": "Loading..."
    }
  },
  "settings": {
    "language": {
      "title": "Language"
    }
  }
}
```

Verify the file is at the repo root (`/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/messages/en.json`), the directory `messages/` is created if it doesn't exist.</action>
    <verify>
      - test -f messages/en.json
      - node -e "JSON.parse(require('fs').readFileSync('messages/en.json', 'utf8'))"  # no error = valid JSON
      - node -e "const m = require('./messages/en.json'); console.assert(m.auth?.email?.required, 'auth.email.required missing')"
      - node -e "const m = require('./messages/en.json'); console.assert(m.db?.uri?.required, 'db.uri.required missing')"
      - node -e "const m = require('./messages/en.json'); console.assert(m.errors?.internal, 'errors.internal missing')"
      - node -e "const m = require('./messages/en.json'); console.assert(m.errors?.locale_invalid, 'errors.locale_invalid missing')"
      - node -e "const m = require('./messages/en.json'); console.assert(m.ui?.button?.loading, 'ui.button.loading missing')"
      - node -e "const m = require('./messages/en.json'); console.assert(m.settings?.language?.title, 'settings.language.title missing')"
      - npx tsc --noEmit  # exit 0 (IntlMessages augmentation in plan 03-10 reads this file)
    </verify>
    <done>messages/en.json exists at repo root with 5 top-level namespaces (auth, db, errors, ui, settings) and all required keys per D-36.</done>
    <acceptance_criteria>
      - File `messages/en.json` exists at repo root
      - Valid JSON (parses without error)
      - Contains 5 top-level keys: `auth`, `db`, `errors`, `ui`, `settings`
      - `auth` namespace contains at least: email.required, password.required, token.required, name.required, unauthorized, wrong_credentials, user_exists, invalid_credentials, email_not_verified, user_already_exists, invalid_reset_token, expired_reset_token, weak_password, token_invalid, rate_limited, email_taken
      - `db.uri.required`, `errors.internal`, `errors.locale_invalid` present
      - `ui.button.loading` and `settings.language.title` placeholders present
      - No secrets/PII/internal codes leaked
    </acceptance_criteria>
  </task>

  <task>
    <name>Create messages/es.json with identical structure</name>
    <description>Write the Spanish catalog with the SAME shape as en.json — only values differ. This is the second supported locale per CONTEXT D-09 (SUPPORTED_LOCALES = ["en", "es"]).</description>
    <read_first>
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/messages/en.json (just created — shape source-of-truth)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md (D-36)
    </read_first>
    <action>Create `messages/es.json` (at repo root) with IDENTICAL key structure to en.json but Spanish values:

```json
{
  "auth": {
    "email": {
      "required": "El email es requerido"
    },
    "password": {
      "required": "La contraseña es requerida"
    },
    "token": {
      "required": "El token es requerido"
    },
    "name": {
      "required": "El nombre es requerido"
    },
    "unauthorized": "No autorizado",
    "wrong_credentials": "Credenciales incorrectas",
    "user_exists": "El usuario ya existe",
    "invalid_credentials": "Credenciales inválidas",
    "email_not_verified": "Email no verificado",
    "user_already_exists": "Ya existe una cuenta con este email",
    "invalid_reset_token": "Token de reset inválido",
    "expired_reset_token": "El token de reset expiró",
    "weak_password": "La contraseña es muy débil",
    "token_invalid": "El token es inválido",
    "rate_limited": "Demasiados intentos, intentá más tarde",
    "email_taken": "El email ya está en uso"
  },
  "db": {
    "uri": {
      "required": "La conexión a la base de datos no está configurada"
    }
  },
  "errors": {
    "internal": "Algo salió mal, intentá de nuevo",
    "locale_invalid": "Idioma inválido"
  },
  "ui": {
    "button": {
      "loading": "Cargando..."
    }
  },
  "settings": {
    "language": {
      "title": "Idioma"
    }
  }
}
```

Keys MUST match en.json exactly — only the values change. Smoke check (plan 03-12) verifies deep key equality.</action>
    <verify>
      - test -f messages/es.json
      - node -e "JSON.parse(require('fs').readFileSync('messages/es.json', 'utf8'))"  # valid JSON
      - node -e "const en = require('./messages/en.json'); const es = require('./messages/es.json'); const flatten = (o, p='') => Object.entries(o).flatMap(([k,v]) => typeof v === 'object' ? flatten(v, p+k+'.') : [p+k]); const enK = flatten(en).sort(); const esK = flatten(es).sort(); console.assert(JSON.stringify(enK) === JSON.stringify(esK), 'key mismatch')"
      - npx tsc --noEmit  # exit 0
    </verify>
    <done>messages/es.json exists with identical key shape as en.json, Spanish values throughout.</done>
    <acceptance_criteria>
      - File `messages/es.json` exists at repo root
      - Valid JSON
      - Flat key paths of es.json === flat key paths of en.json (deep equality of structure)
      - All values are Spanish translations (no leftover English strings)
      - `npx tsc --noEmit` exits 0
    </acceptance_criteria>
  </task>
</tasks>

<canonical_references>
- CONTEXT D-36 — nested catalog structure + 5 namespaces
- CONTEXT D-37 — auth.* keys consolidation from session module
- CONTEXT D-38 — errors.internal mandatory (Phase 2 D-39 masking default)
- CONTEXT D-49 — errors.locale_invalid (not intl.locale.invalid)
- CONTEXT D-09 — SUPPORTED_LOCALES = ["en", "es"]
- RESEARCH § next-intl 4 catalog loading (dynamic import via getRequestConfig)
- PATTERNS § JSON catalog (no in-repo analog — RESEARCH verified shape)
- src/services/safe.ts (Phase 2) — errors.internal is the default masking message
- src/services/exception.ts (Phase 1) — ExceptionCode enum lists the 9 new codes that need auth.* translations
</canonical_references>

<sequence>
Task 1 (en.json) MUST complete first because plan 03-10's IntlMessages augmentation reads it as the type source. Task 2 (es.json) follows immediately.

After both tasks:
- `npx tsc --noEmit` clean (augmentation in plan 03-10 doesn't fail at import time)
- `bun run build` clean (Next 16 + next-intl 4 can dynamic-import either catalog)
- Plan 03-12 (smoke-check extension) will add a runtime assertion that deep key equality holds
</sequence>
</content>
