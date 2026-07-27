import { redirect } from "next/navigation";
import { getSession } from "@/modules/session/server/queries";
import { LogoutButton } from "./logout-button";

/**
 * Placeholder protegido de /admin (D-01). Gate server-side puro via getSession() — sin un
 * helper de rol dedicado separado (D-06/D-07/D-09: un solo tipo de cuenta, autenticado ⟺ autorizado).
 * Al ser un Server Component el redirect ocurre antes de cualquier render de contenido
 * protegido — cero flash para el usuario no autenticado (T-04-01/T-04-02).
 */
export default async function AdminPage() {
	const [error, session] = await getSession();
	if (error || !session) redirect("/login");

	return (
		<main className="flex min-h-dvh flex-col items-center justify-center gap-sm p-lg">
			<h1 className="text-heading text-foreground">Welcome, {session.user.name}</h1>
			<p className="text-body text-foreground/70">Admin panel placeholder — Phase 5 builds the real CRUD.</p>
			<LogoutButton />
		</main>
	);
}
