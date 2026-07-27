"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/button";
import { useAuth } from "@/modules/session/hooks/use-auth";

/**
 * Botón de cierre de sesión de /admin. Client component aislado (D-21) — la página /admin
 * queda como Server Component y solo esta isla interactiva lleva "use client".
 *
 * Dispara signOut vía useAuth() (patrón sancionado en src/modules/AGENTS.md: useAuth() es la
 * superficie para signIn/signUp/signOut desde UI). El store method borra la cookie server-side
 * y setea user=null; luego router.push("/login") + router.refresh() re-ejecuta el gate
 * server-side de /admin (getSession()) — espejo del post-login de login-form.tsx.
 */
export function LogoutButton() {
	const router = useRouter();
	const { signOut } = useAuth();
	const [loading, setLoading] = useState(false);

	async function handleSignOut() {
		setLoading(true);
		try {
			await signOut();
			router.push("/login");
			router.refresh();
		} catch {
			setLoading(false);
		}
	}

	return (
		<Button variant="outline" color="neutral" loading={loading} onClick={handleSignOut}>
			Sign out
		</Button>
	);
}
