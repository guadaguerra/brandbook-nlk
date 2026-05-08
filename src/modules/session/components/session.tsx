import { getSession } from "../server/queries";
import { SessionProvider } from "./session-provider";

type SessionProps = {
	children: React.ReactNode;
};

export async function Session({ children }: SessionProps) {
	const [error, session] = await getSession();
	if (error) return children;

	return (
		<SessionProvider user={session?.user || null} token={session?.token || null}>
			{children}
		</SessionProvider>
	);
}
