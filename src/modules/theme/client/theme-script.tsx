import { THEME_STORAGE } from "@/constants";

/**
 * Inline `<script>` server component que resuelve el tema antes del primer paint.
 *
 * Vive en `client/` aunque NO lleva la directiva `"use client"` (D-14): el directorio
 * agrupa todo lo relacionado con el runtime cliente, incluyendo este server component
 * que solo emite markup ejecutado por el browser. La función corre en el server, el
 * `<script>` corre en el cliente — colocarlo acá deja todo el surface client-side
 * dentro de la misma carpeta para el lector.
 *
 * Por qué inline `<script dangerouslySetInnerHTML>` en lugar de `next/script`
 * `strategy="beforeInteractive"`: el inline script es parseado y ejecutado por el
 * HTML parser de forma síncrona en `<head>`, ANTES del primer paint. `beforeInteractive`
 * solo garantiza orden de carga y no bloquea hydration — insuficiente para evitar FOUC
 * (verified at `node_modules/next/dist/docs/01-app/03-api-reference/02-components/script.md:67-77`).
 *
 * Seguridad (T-04-02, T-04-04):
 *   - El nombre del cookie viene de `THEME_STORAGE` (`APP_NAME`-derived, controlado por
 *     el dueño del proyecto, no input de usuario).
 *   - El valor del cookie se parsea con regex + decodeURIComponent y solo alcanza DOM API
 *     (`setAttribute`, `style.colorScheme`) — NUNCA `innerHTML`, `eval`, `new Function`.
 *   - El strict check `(p === "light" || p === "dark")` enforza el enum antes del set;
 *     cualquier valor manipulado cae al branch de `matchMedia`.
 *   - Todo el cuerpo está envuelto en `try/catch` silencioso (D-18) para que cookies
 *     deshabilitadas o `matchMedia` ausente no rompan el render.
 */
export function ThemeScript() {
	const script = `
(function(){try{
  var n="${THEME_STORAGE}";
  var m=document.cookie.match(new RegExp("(?:^|;\\\\s*)"+n.replace(/[.*+?^${"$"}{}()|[\\]\\\\]/g,"\\\\$&")+"=([^;]+)"));
  var p=m?decodeURIComponent(m[1]):"system";
  var r=(p==="light"||p==="dark")?p:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");
  var h=document.documentElement;
  h.setAttribute("data-theme",r);
  h.style.colorScheme=r;
}catch(_){/* fail silent */}})();`.trim();

	return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
