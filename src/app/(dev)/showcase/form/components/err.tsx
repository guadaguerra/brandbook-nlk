"use client";
import type { ControlStore } from "@/modules/forms";
import { useTranslations } from "next-intl";
import { useStore } from "zustand";

/** Error inline mínimo para el caso standalone (sin `<Form>`/`FieldError` de contexto). */
export function Err({ store }: { store: ControlStore }) {
	const t = useTranslations();
	const error = useStore(store, (s) => s.error);
	const touched = useStore(store, (s) => s.isTouched);
	if (!error || !touched) return null;
	return (
		<span role="alert" className="text-label text-danger">
			{t(error.key)}
		</span>
	);
}
