import { Inter } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { Session } from "@/modules/session/components/session";
import { getTheme, ThemeProvider } from "@/modules/theme";
import { ToastProvider } from "@/modules/toast";
import "./globals.scss";

/**
 * Root layout — async server component.
 *
 * Mount order, outer a inner. Ver D-42:
 *   NextIntlClientProvider, locale + messages para client components
 *     ThemeProvider, tema resuelto server-side hidratado en client context
 *       Session, auth context para client components
 *         ToastProvider, toasts accesibles desde cualquier client component (D-12, D-25)
 *           children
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
 *
 * Toast (D-12, D-25):
 *   - ToastProvider monta el Toaster internamente — el consumidor solo llama
 *     useToast() sin montar nada. Se ubica dentro de Session para que la
 *     sesión esté disponible en acciones de toast; intl queda más externo para
 *     que los strings de toast sean traducibles via useTranslations().
 */
// Tipografía de respaldo oficial del manual de marca NLK (Inter, libre + self-hosted por next/font).
// La principal (CoFo Sans VF) es de Adobe Fonts con licencia — se evalúa aparte si se embebe.
const inter = Inter({ subsets: ["latin"], display: "swap" });

export default async function RootLayout({ children }: LayoutProps<"/">) {
	const locale = await getLocale();
	const messages = await getMessages();
	const theme = await getTheme();

	return (
		<html lang={locale} data-theme={theme !== "system" ? theme : undefined}>
			<body className={inter.className}>
				<NextIntlClientProvider locale={locale} messages={messages}>
					<ThemeProvider theme={theme}>
						<Session>
							<ToastProvider>{children}</ToastProvider>
						</Session>
					</ThemeProvider>
				</NextIntlClientProvider>
			</body>
		</html>
	);
}
