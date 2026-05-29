import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { Session } from "@/modules/session/components/session";
import { getTheme, ThemeProvider, ThemeScript } from "@/modules/theme";
import "./globals.scss";

/**
 * Root layout — async server component.
 *
 * Mount order (outer → inner, D-42):
 *   NextIntlClientProvider (locale + messages para client components)
 *     → ThemeProvider (tema resuelto server-side hidratado en client context)
 *       → Session (auth context para client components)
 *         → children
 *
 * El <html lang={locale}> refleja el locale resuelto por getRequestConfig
 * (D-27, D-50). NO hardcodear lang aquí — el server resuelve por request.
 *
 * Tema (D-13, D-14, D-29):
 *   - `getTheme()` resuelve la preferencia server-side (user.preferences.theme →
 *     cookie THEME_STORAGE → DEFAULT_THEME).
 *   - `<html data-theme={theme !== "system" ? theme : undefined}>` setea el
 *     atributo solo cuando la preferencia es explícita. Cuando es `"system"`,
 *     React omite el atributo (D-29) y el inline `<ThemeScript />` lo resuelve
 *     vía `matchMedia` antes del primer paint.
 *   - `<ThemeScript />` se monta como primer child de `<head>` para que el
 *     parser HTML lo ejecute síncrono antes de cualquier stylesheet (D-14).
 *   - `suppressHydrationWarning` en `<html>` es deliberado: el script pre-paint
 *     muta `data-theme` y `style.colorScheme` antes de que React hidrate, por
 *     diseño. Sin la flag, React reporta los diffs introducidos por el script
 *     como hydration mismatch. La supresión es scope-limitada a las props
 *     directas de `<html>` (no propaga a children). Patrón industria
 *     (next-themes, shadcn) para inline-script-pre-paint.
 */
export default async function RootLayout({ children }: LayoutProps<"/">) {
	const locale = await getLocale();
	const messages = await getMessages();
	const theme = await getTheme();

	return (
		<html lang={locale} data-theme={theme !== "system" ? theme : undefined} suppressHydrationWarning>
			<head>
				<ThemeScript />
			</head>
			<body>
				<NextIntlClientProvider locale={locale} messages={messages}>
					<ThemeProvider theme={theme}>
						<Session>{children}</Session>
					</ThemeProvider>
				</NextIntlClientProvider>
			</body>
		</html>
	);
}
