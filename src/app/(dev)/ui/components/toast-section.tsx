"use client";
import { Button } from "@/components/button";
import { TOAST_LAYOUTS, TOAST_POSITIONS, useToast } from "@/modules/toast";
import { AlertCircle, AlertTriangle, CheckCircle, Info, Layers, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Example, Section } from "./common";

export function ToastSection() {
	const t = useTranslations("ui");
	const toast = useToast();

	function fireSuccess() {
		toast.success(t("toast.success"));
	}

	function fireError() {
		toast.error(t("toast.error"));
	}

	function fireWarning() {
		toast.warning(t("toast.warning"));
	}

	function fireInfo() {
		toast.info(t("toast.info"));
	}

	async function firePromise() {
		const fakeAsync = new Promise<string>((resolve) => setTimeout(() => resolve("done"), 2000));
		await toast.promise(fakeAsync, {
			loading: t("loading"),
			success: t("toast.success"),
			error: t("toast.error"),
		});
	}

	// Dispara 3 toasts seguidos para ver el apilado (stacked) y el expand-on-hover.
	function fireStack() {
		toast.info(t("toast.info"), { description: "Hover the stack to expand." });
		toast.success(t("toast.success"), { description: "Newest sits in front." });
		toast.warning(t("toast.warning"), { description: "Older ones peek behind." });
	}

	return (
		<Section title="Toast">
			<Example title="Tipos" description="ToastProvider vive en el root layout — useToast() funciona en cualquier lado. Click para disparar cada tipo.">
				<div className="flex flex-wrap gap-sm">
					<Button onClick={fireSuccess} color="success" size="md" startContent={<CheckCircle className="size-4" aria-hidden />}>
						Success
					</Button>
					<Button onClick={fireError} color="danger" size="md" startContent={<AlertCircle className="size-4" aria-hidden />}>
						Error (sticky)
					</Button>
					<Button onClick={fireWarning} color="warning" size="md" startContent={<AlertTriangle className="size-4" aria-hidden />}>
						Warning
					</Button>
					<Button onClick={fireInfo} color="primary" variant="outline" size="md" startContent={<Info className="size-4" aria-hidden />}>
						Info
					</Button>
					<Button onClick={firePromise} color="secondary" variant="soft" size="md" startContent={<Loader2 className="size-4" aria-hidden />}>
						Promise (2s)
					</Button>
					<Button onClick={fireStack} color="primary" variant="soft" size="md" startContent={<Layers className="size-4" aria-hidden />}>
						Fire 3 (stack)
					</Button>
				</div>
			</Example>

			<Example title="Variant por-toast" description="Override de superficie por toast: glass (default) · soft · solid · outline.">
				<div className="flex flex-wrap items-center gap-sm">
					<Button onClick={() => toast.success("Glass toast", { variant: "glass" })} color="success" variant="glass" size="sm">
						glass
					</Button>
					<Button onClick={() => toast.success("Soft toast", { variant: "soft" })} color="success" variant="soft" size="sm">
						soft
					</Button>
					<Button onClick={() => toast.success("Solid toast", { variant: "solid" })} color="success" variant="solid" size="sm">
						solid
					</Button>
					<Button onClick={() => toast.success("Outline toast", { variant: "outline" })} color="success" variant="outline" size="sm">
						outline
					</Button>
				</div>
			</Example>

			<Example
				title="Layout + position"
				description="Se configuran en <ToastProvider layout=... position=... /> (root layout). El viewport global ya está montado con sus defaults; acá listamos los valores soportados."
			>
				<div className="flex flex-col gap-2xs text-label text-foreground/60">
					<p>
						Layout (ToastProvider prop): <code>{TOAST_LAYOUTS.join(" · ")}</code>
					</p>
					<p>
						Position (ToastProvider prop): <code>{TOAST_POSITIONS.join(" · ")}</code>
					</p>
				</div>
			</Example>
		</Section>
	);
}
