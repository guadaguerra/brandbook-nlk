import { redirect } from "next/navigation";
import { getSession } from "@/modules/session/server/queries";
import { LoginForm } from "./login-form";

/**
 * Server shell de /login (D-01). Si ya hay sesión válida, redirige a /admin sin renderizar
 * el form — mismo espíritu del gate de /admin (getSession() server-side, cero flash de UI).
 */
export default async function LoginPage() {
	const [error, session] = await getSession();
	if (!error && session) redirect("/admin");

	return (
		<div className="flex min-h-dvh items-center justify-center p-lg">
			<LoginForm />
		</div>
	);
}
