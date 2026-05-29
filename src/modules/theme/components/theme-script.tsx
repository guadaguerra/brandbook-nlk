import { THEME_STORAGE } from "@/constants";

/**
 * Inline `<script>` server component que resuelve el tema antes del primer paint.
 *
 * Vive en `components/` aunque NO lleva la directiva `"use client"` (D-14): la carpeta
 * canónica para todo el surface UI del módulo es `components/` (per `src/modules/AGENTS.md`)
 * independientemente del runtime. Esta función corre en el server y emite markup que el
 * browser ejecuta — el wrapper sigue siendo un server component.
 *
 * Por qué inline `<script dangerouslySetInnerHTML>` en lugar de `next/script`
 * `strategy="beforeInteractive"`: el inline script es parseado y ejecutado por el
 * HTML parser de forma síncrona en `<head>`, ANTES del primer paint. `beforeInteractive`
 * solo garantiza orden de carga y no bloquea hydration — insuficiente para evitar FOUC
 * (verified at `node_modules/next/dist/docs/01-app/03-api-reference/02-components/script.md:67-77`).
 *
 * Seguridad (T-04-02, T-04-04 + CR-01 defense-in-depth):
 *   - El nombre del cookie viene de `THEME_STORAGE` (`APP_NAME`-derived). Aunque el dueño
 *     controla `APP_NAME` (no es input de usuario), aplicamos defense-in-depth porque la
 *     ingestion de env vars cruza CI, secrets managers y runtimes — el threat model "env
 *     trusted" es frágil.
 *   - Capa 1 — JS literal encoding: `JSON.stringify(THEME_STORAGE)` produce un literal JS
 *     seguro (escapa `"`, `\`, control chars y unicode) que se sustituye sin las comillas
 *     externas (las provee `JSON.stringify`). Un `APP_NAME` con `"` ya no rompe el parse.
 *   - Capa 2 — HTML envelope encoding: `.replace(/<\/script/gi, "<\\/script")` evita que
 *     un valor con `</script>` termine el `<script>` host mid-string. Pattern documentado
 *     en Next.js docs para `dangerouslySetInnerHTML`. Case-insensitive (`</Script` también).
 *   - El valor del cookie se parsea con regex + decodeURIComponent y solo alcanza DOM API
 *     (`setAttribute`, `style.colorScheme`) — NUNCA `innerHTML`, `eval`, `new Function`.
 *   - El strict check `(p === "light" || p === "dark")` enforza el enum antes del set;
 *     cualquier valor manipulado cae al branch de `matchMedia`.
 *   - Todo el cuerpo está envuelto en `try/catch` silencioso (D-18) para que cookies
 *     deshabilitadas o `matchMedia` ausente no rompan el render.
 */
export function ThemeScript() {
	const name = JSON.stringify(THEME_STORAGE);
	const script = `
(function(){try{
  var n=${name};
  var m=document.cookie.match(new RegExp("(?:^|;\\\\s*)"+n.replace(/[.*+?^${"$"}{}()|[\\]\\\\]/g,"\\\\$&")+"=([^;]+)"));
  var p=m?decodeURIComponent(m[1]):"system";
  var r=(p==="light"||p==="dark")?p:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");
  var h=document.documentElement;
  h.setAttribute("data-theme",r);
  h.style.colorScheme=r;
}catch(_){/* fail silent */}})();`
		.trim()
		.replace(/<\/script/gi, "<\\/script");

	return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
