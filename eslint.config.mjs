import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import boundaries from "eslint-plugin-boundaries";

const eslintConfig = defineConfig([
	...nextVitals,
	...nextTs,
	{
		// Wolfden module-boundary enforcement. Codifica las reglas de
		// `src/modules/AGENTS.md` § "Reglas de comunicación" para que
		// dejen de ser solo convención humana y se enforcen machine-side.
		// Plugin docs: https://github.com/javierbrea/eslint-plugin-boundaries
		plugins: { boundaries },
		settings: {
			"boundaries/elements": [
				// Infra modules: importables desde cualquier módulo. NO pueden importar domain.
				// CRITICAL: deben ir ANTES del domain catch-all (first-match-wins en globs).
				{ type: "infra", pattern: "src/modules/database/**" },
				{ type: "infra", pattern: "src/modules/session/**" },
				{ type: "infra", pattern: "src/modules/intl/**" },
				{ type: "infra", pattern: "src/modules/theme/**" },
				{ type: "infra", pattern: "src/modules/toast/**" },
				{ type: "infra", pattern: "src/modules/email/**" },
				{ type: "infra", pattern: "src/modules/upload/**" },
				{ type: "infra", pattern: "src/modules/forms/**" },
				// Domain modules: cualquier otra cosa bajo src/modules/. NO importan siblings.
				{ type: "domain", pattern: "src/modules/*/**" },
				// Capas transversales.
				{ type: "services", pattern: "src/services/**" },
				{ type: "constants", pattern: "src/constants/**" },
				{ type: "types", pattern: "src/types/**" },
				// App composer + Next 16 file conventions (proxy.ts es un entry point).
				{ type: "app", pattern: "src/app/**" },
				{ type: "app", pattern: "src/proxy.ts" },
			],
		},
		rules: {
			"boundaries/element-types": [
				"error",
				{
					default: "disallow",
					rules: [
						// app/ y proxy.ts componen todo.
						{ from: "app", allow: ["app", "infra", "domain", "services", "constants", "types"] },
						// domain → infra/services/constants/types (NO siblings de domain).
						{ from: "domain", allow: ["infra", "services", "constants", "types"] },
						// infra → infra/services/constants/types (NO domain — invierte la dependencia).
						{ from: "infra", allow: ["infra", "services", "constants", "types"] },
						// services son transversales — no conocen modules.
						{ from: "services", allow: ["services", "constants", "types"] },
						// constants/types son leaves.
						{ from: "constants", allow: ["constants", "types"] },
						// types puede importar infra para augmentar tipos globales (ej. IntlMessages de en.json).
						{ from: "types", allow: ["types", "infra"] },
					],
				},
			],
		},
	},
	{
		// Honra la convención `_prefix` para args/vars intencionalmente no usadas.
		// `eslint-config-next/typescript` configura `no-unused-vars: 'warn'` sin
		// `argsIgnorePattern`, así que el patrón estándar de TS (`_request`,
		// `_unused`, etc.) no se respeta por default. Acá lo activamos para
		// todo el repo. Resuelve el warning de `src/proxy.ts:20` (`_request`).
		rules: {
			"@typescript-eslint/no-unused-vars": [
				"warn",
				{
					argsIgnorePattern: "^_",
					varsIgnorePattern: "^_",
					caughtErrorsIgnorePattern: "^_",
					destructuredArrayIgnorePattern: "^_",
				},
			],
		},
	},
	// Override default ignores of eslint-config-next + ignorar dev scripts.
	globalIgnores([
		// Default ignores of eslint-config-next:
		".next/**",
		"out/**",
		"build/**",
		"next-env.d.ts",
		// Smoke check / tooling de Plan 08 — fuera del scope de boundaries.
		"scripts/**",
	]),
]);

export default eslintConfig;
