"use client";
import { Button, ButtonColor, ButtonGroup, ButtonSize, ButtonVariant } from "@/components/button";
import { Link } from "@/components/link";
import { ExternalLink, Heart, Plus, Settings, Star } from "lucide-react";
import NextLink from "next/link";
import { useState } from "react";
import { Example, Section } from "./common";

const VARIANTS: ButtonVariant[] = ["solid", "outline", "soft", "ghost", "glass"];
const COLORS: ButtonColor[] = ["default", "primary", "secondary", "accent", "success", "warning", "danger", "info"];
const SIZES: ButtonSize[] = ["xs", "sm", "md", "lg", "xl"];

export function ButtonSection() {
	const [loadingKey, setLoadingKey] = useState<string | null>(null);

	function handleLoadingClick(key: string) {
		setLoadingKey(key);
		setTimeout(() => setLoadingKey(null), 1500);
	}

	return (
		<Section title="Button">
			<Example title="Variantes × colores" description="El cruce lineal variant × color vía CSS vars: 5 variantes por los 7 colores semánticos.">
				<div className="space-y-lg">
					{VARIANTS.map((variant) => (
						<div key={variant} className="space-y-sm">
							<p className="text-label font-medium capitalize text-foreground/60">{variant}</p>
							<div className="flex flex-wrap gap-sm">
								{COLORS.map((color) => (
									<Button key={color} variant={variant} color={color} size="md">
										{color}
									</Button>
								))}
							</div>
						</div>
					))}
				</div>
			</Example>

			<Example title="Tamaños" description="Eje size: xs · sm · md · lg · xl.">
				<div className="flex flex-wrap items-end gap-sm">
					{SIZES.map((size) => (
						<Button key={size} size={size} color="primary">
							{size}
						</Button>
					))}
				</div>
			</Example>

			<Example title="Estados" description="Disabled y loading (spinner + click bloqueado; disabled real en el DOM + aria-busy).">
				<div className="flex flex-wrap gap-sm">
					<Button disabled color="primary">
						Disabled
					</Button>
					<Button loading={loadingKey === "primary-loading"} color="primary" onClick={() => handleLoadingClick("primary-loading")}>
						{loadingKey === "primary-loading" ? "Loading..." : "Click to load"}
					</Button>
					<Button loading={loadingKey === "danger-loading"} color="danger" variant="outline" onClick={() => handleLoadingClick("danger-loading")}>
						{loadingKey === "danger-loading" ? "Loading..." : "Danger load"}
					</Button>
					<Button
						loading={loadingKey === "loadingcontent-text"}
						color="secondary"
						loadingContent="Guardando…"
						onClick={() => handleLoadingClick("loadingcontent-text")}
					>
						Guardar
					</Button>
					<Button
						loading={loadingKey === "loadingcontent-node"}
						color="secondary"
						variant="soft"
						loadingContent={
							<span className="inline-flex items-center gap-2xs">
								<Star className="size-4" aria-hidden />
								Guardando…
							</span>
						}
						onClick={() => handleLoadingClick("loadingcontent-node")}
					>
						Guardar con ícono
					</Button>
				</div>
			</Example>

			<Example title="Icon-only" description="Botón cuadrado (aspect-square); aria-label requerido.">
				<div className="flex flex-wrap items-end gap-sm">
					<Button iconOnly size="sm" color="primary" aria-label="Favorite">
						<Star className="size-4" aria-hidden />
					</Button>
					<Button iconOnly size="md" color="danger" variant="soft" aria-label="Like">
						<Heart className="size-4" aria-hidden />
					</Button>
					<Button iconOnly size="lg" color="secondary" variant="outline" aria-label="Settings">
						<Settings className="size-5" aria-hidden />
					</Button>
				</div>
			</Example>

			<Example title="Full width" description="fullWidth ocupa el ancho del contenedor; startContent como slot de icono.">
				<Button fullWidth color="primary" startContent={<Plus className="size-4" aria-hidden />}>
					Full width button
				</Button>
			</Example>

			<Example title="As link" description="Render-prop polimórfico: el botón se convierte en un anchor (next/link).">
				<div className="flex flex-wrap gap-sm">
					<Button as={NextLink} href="/ui" color="primary" endContent={<ExternalLink className="size-4" aria-hidden />}>
						Button as link
					</Button>
					<Button as={NextLink} href="/ui" color="secondary" variant="outline">
						Outline link button
					</Button>
				</div>
			</Example>
		</Section>
	);
}

export function ButtonGroupSection() {
	return (
		<Section title="ButtonGroup">
			<Example title="Botones contiguos con borde" description="Un ButtonGroup por variante; los bordes internos se colapsan.">
				<div className="space-y-lg">
					{VARIANTS.map((variant) => (
						<div key={variant} className="space-y-sm">
							<p className="text-label font-medium capitalize text-foreground/60">{variant}</p>
							<div className="flex flex-wrap items-end gap-sm">
								<ButtonGroup>
									<Button color="primary" variant={variant}>
										Left
									</Button>
									<Button color="primary" variant={variant}>
										Center
									</Button>
									<Button color="primary" variant={variant}>
										Right
									</Button>
								</ButtonGroup>
							</div>
						</div>
					))}
				</div>
			</Example>
		</Section>
	);
}

export function LinksSection() {
	return (
		<Section title="Link">
			<Example title="Colores" description="Estética de ancla (underline) sobre next/link, mismo eje de color que Button. Link NUNCA gana un eje variant de superficie (D-02) — el color tinta texto/underline.">
				<div className="flex flex-wrap gap-md">
					{COLORS.map((color) => (
						<Link key={color} href="/" color={color} size="md">
							{color}
						</Link>
					))}
				</div>
			</Example>

			<Example title="Tamaños" description="Eje size compartido con Button.">
				<div className="flex flex-wrap items-baseline gap-md">
					{SIZES.map((size) => (
						<Link key={size} href="/" color="primary" size={size}>
							{size} link
						</Link>
					))}
				</div>
			</Example>

			<Example title="Underline" description="Eje underline: always (subrayado permanente) · hover (default) · none.">
				<div className="flex flex-wrap gap-md">
					<Link href="/" color="primary" underline="always">
						Always
					</Link>
					<Link href="/" color="primary" underline="hover">
						Hover (default)
					</Link>
					<Link href="/" color="primary" underline="none">
						None
					</Link>
				</div>
			</Example>

			<Example title="Slots start/end" description="startContent/endContent, mismo naming que Button.">
				<div className="flex flex-wrap gap-md">
					<Link href="/" color="secondary" startContent={<Star className="size-4" aria-hidden />}>
						Favoritos
					</Link>
					<Link href="/" color="danger" endContent={<Heart className="size-4" aria-hidden />}>
						Me gusta
					</Link>
				</div>
			</Example>

			<Example title="Link externo" description='target="_blank" agrega automáticamente rel="noopener noreferrer" y un ícono indicador — sin necesidad de pasar endContent.'>
				<div className="flex flex-wrap gap-md">
					<Link href="https://nextjs.org" target="_blank" color="info">
						Documentación de Next.js
					</Link>
					<Link href="/" color="info" external>
						Forzado con `external` (sin target)
					</Link>
				</div>
			</Example>

			<Example title="Look de botón: Button as={Link}" description="Para que un Link se vea como botón, se compone Button polimórfico con as={Link} — Link nunca recibe un prop variant.">
				<div className="flex flex-wrap gap-sm">
					<Button as={Link} href="/ui" color="primary">
						Botón sólido
					</Button>
					<Button as={Link} href="/ui" color="secondary" variant="outline" endContent={<ExternalLink className="size-4" aria-hidden />}>
						Botón outline
					</Button>
				</div>
			</Example>
		</Section>
	);
}
