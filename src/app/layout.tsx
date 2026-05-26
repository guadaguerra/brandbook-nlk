import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { Session } from "@/modules/session/components/session";
import "./globals.css";

/**
 * Root layout — async server component.
 *
 * Mount order (outer → inner):
 *   NextIntlClientProvider (locale + messages para client components)
 *     → Session (auth context para client components)
 *       → children
 *
 * El <html lang={locale}> refleja el locale resuelto por getRequestConfig
 * (D-27, D-50). NO hardcodear lang aquí — el server resuelve por request.
 */
export default async function RootLayout({ children }: LayoutProps<"/">) {
	const locale = await getLocale();
	const messages = await getMessages();

	return (
		<html lang={locale}>
			<body>
				<NextIntlClientProvider locale={locale} messages={messages}>
					<Session>{children}</Session>
				</NextIntlClientProvider>
			</body>
		</html>
	);
}
