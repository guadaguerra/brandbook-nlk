import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { Session } from "@/modules/session/components/session";
import { getTheme, ThemeProvider } from "@/modules/theme";
import "./globals.scss";

/**
 * Root layout — async server component.
 *
 * Mount order, outer a inner. Ver D-42:
 *   NextIntlClientProvider, locale + messages para client components
 *     ThemeProvider, tema resuelto server-side hidratado en client context
 *       Session, auth context para client components
 *         children
 *
 * El <html lang={locale}> refleja el locale resuelto por getRequestConfig.
 * Ver D-27, D-50. NO hardcodear lang aquí — el server resuelve por request.
 *
 * Tema (D-13, D-14, D-29):
 *   - `getTheme()` resuelve la preferencia server-side. User.preferences.theme
 *     → cookie THEME_STORAGE → DEFAULT_THEME.
 *   - `<html data-theme={theme !== "system" ? theme : undefined}>` setea el
 *     attr solo cuando la preferencia es explícita. Cuando es "system" el
 *     attr se omite y el CSS `@media (prefers-color-scheme: dark)` en
 *     `globals.scss` resuelve el modo via preferencia del browser.
 *   - Cero JS pre-hidratación. Cero hydration mismatch. El client provider
 *     mantiene el sync con `matchMedia` para cambios de preferencia OS en
 *     vivo cuando theme === "system".
 */
export default async function RootLayout({ children }: LayoutProps<"/">) {
	const locale = await getLocale();
	const messages = await getMessages();
	const theme = await getTheme();

	return (
		<html lang={locale} data-theme={theme !== "system" ? theme : undefined}>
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
