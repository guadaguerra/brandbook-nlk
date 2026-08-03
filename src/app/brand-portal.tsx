"use client";
import { Check, Copy, Download, ExternalLink, FileText, Image as ImageIcon, Layers, Palette, Play, Share2, Type } from "lucide-react";
import { CSSProperties, useState } from "react";
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/accordion";
import { Card } from "@/components/card";
import { Chip } from "@/components/chip";

/**
 * Portal de marcas (cliente) — selector de marca + contenido por categoría de la marca activa.
 *
 * Placeholder de arquitectura: la data está hardcodeada acá (el data model real + carga admin llegan
 * en fases 2/3/5). Reemplazable:
 *   - NLK Capital: cargada con datos OFICIALES del manual de marca v1.0 (colores, degradado, tipografías).
 *   - Resto de marcas: `color`/`description` son EJEMPLO — reemplazar por cada manual.
 * El color de marca se inyecta en los primitives vía las CSS vars `--ui-bg/fg/divider`.
 */
type BrandColor = { name: string; hex: string; role: string };
type BrandFont = { name: string; role: string; weights: string; note?: string; url?: string };
type LogoAsset = { label: string; ext: string; href: string; dark: boolean };
type Brand = {
	name: string;
	slug: string;
	color: string;
	gradient?: string;
	kind: string;
	description: string;
	symbol?: string;
	symbolWhite?: string;
	colors?: BrandColor[];
	fonts?: BrandFont[];
};

const BRANDS: Brand[] = [
	{
		name: "NLK Capital",
		slug: "nlk",
		color: "#000B3C", // Azul Capital (corporativo oficial, manual v1.0)
		gradient: "linear-gradient(135deg, #061B98 0%, #000823 100%)", // degradado corporativo oficial
		kind: "Holding · Real Estate & Finanzas",
		description: "Somos un holding compuesto por compañías que trabajan en sinergia para crear y potenciar negocios.",
		symbol: "/brands/nlk/isotipo-color.png",
		symbolWhite: "/brands/nlk/isotipo-blanco.png",
		colors: [
			{ name: "Azul Capital", hex: "#000B3C", role: "Corporativo" },
			{ name: "Verde", hex: "#0AC688", role: "Secundario" },
			{ name: "Naranja", hex: "#F94F21", role: "Secundario" },
			{ name: "Celeste", hex: "#4A7AFF", role: "Secundario" },
			{ name: "Azul", hex: "#061B98", role: "Secundario" },
		],
		fonts: [
			{ name: "CoFo Sans VF", role: "Principal", weights: "Light · Regular · Medium · Bold", note: "Adobe Fonts (licencia). Sin itálicas.", url: "https://fonts.adobe.com/fonts/cofo-sans-variable" },
			{ name: "Inter", role: "Respaldo", weights: "Light · Regular · Medium · Bold", note: "Google Fonts (libre). Sin itálicas.", url: "https://fonts.google.com/specimen/Inter" },
		],
	},
	{
		name: "Crowdium",
		slug: "crowdium",
		color: "#0D16C4", // Energy Blue (color principal oficial, brand book Crowdium)
		gradient: "linear-gradient(135deg, #083EFE 0%, #0D16C4 40%, #030B34 100%)", // degradado corporativo (tonos azules)
		kind: "Real Estate · Inversión inmobiliaria",
		description: "Un hub de oportunidades para invertir en el mercado inmobiliario de forma accesible, segura y transparente. Conectando inversiones.",
		symbol: "/brands/crowdium/logos/SELLO/sello_energy-blue.png",
		symbolWhite: "/brands/crowdium/logos/SELLO/sello_not-white.png",
		colors: [
			{ name: "Energy Blue", hex: "#0D16C4", role: "Principal" },
			{ name: "Royal Blue", hex: "#030B34", role: "Secundario" },
			{ name: "Not-Black", hex: "#101010", role: "Secundario" },
			{ name: "Cyan Accent", hex: "#00DFFD", role: "Acento" },
			{ name: "Not-White", hex: "#F9F9F9", role: "Base" },
		],
		fonts: [
			{ name: "Gilroy Black", role: "Display", weights: "Black", note: "Titulares display (mayúsculas). Fuente comercial." },
			{ name: "Unageo", role: "Principal", weights: "Light · Regular · Medium · Bold · Light Italic", note: "Titulares, bajadas y textos de párrafo. Fuente comercial." },
		],
	},
	{ name: "TechFinance", slug: "techfinance", color: "#2563eb", kind: "Fintech · Servicios financieros", description: "Soluciones financieras impulsadas por tecnología para empresas y personas. (texto de ejemplo)", symbol: "/brands/techfinance/logos/svg/tech-iso.svg" },
	{ name: "Pavetron", slug: "pavetron", color: "#dc2626", kind: "Construcción · Pavimentos", description: "Soluciones de pavimentación e infraestructura vial de alta durabilidad. (texto de ejemplo)", symbol: "/brands/pavetron/logos/PNG/icono-color.png", symbolWhite: "/brands/pavetron/logos/PNG/icono-blanco.png" },
	{
		name: "Landium",
		slug: "landium",
		color: "#192D49", // Navy primario (paleta institucional oficial, rebrand 2026)
		gradient: "linear-gradient(135deg, #1a344f 0%, #192D49 45%, #0e1727 100%)",
		kind: "Real Estate · Curaduría inmobiliaria",
		description: "Comunidad de negocios inmobiliarios de alta selección. Comercializamos únicamente los proyectos que seleccionamos y auditamos.",
		symbol: "/brands/landium/logos/isotipo-color.svg",
		symbolWhite: "/brands/landium/logos/isotipo-blanco.svg",
		colors: [
			{ name: "Navy", hex: "#192D49", role: "Primario" },
			{ name: "Rojo", hex: "#CA373A", role: "Secundario" },
			{ name: "Azul grisáceo", hex: "#A0AAC0", role: "Secundario" },
			{ name: "Crema", hex: "#F5F2EB", role: "Neutro" },
		],
		fonts: [
			{ name: "Cormorant Garamond", role: "Wordmark", weights: "Regular", note: "Uso exclusivo en el wordmark del logo.", url: "https://fonts.google.com/specimen/Cormorant+Garamond" },
			{ name: "Montserrat", role: "Textos", weights: "Regular · Medium · Semibold · Bold", note: "Tagline, párrafos y titulares.", url: "https://fonts.google.com/specimen/Montserrat" },
			{ name: "Lora", role: "Títulos", weights: "Italic · Regular · Medium · Semibold · Bold", note: "Títulos y destacados.", url: "https://fonts.google.com/specimen/Lora" },
		],
	},
	{ name: "Next", slug: "next", color: "#334155", kind: "Servicios · Innovación", description: "Servicios y soluciones para acompañar el crecimiento de las empresas. (texto de ejemplo)" },
	{ name: "Next Neuquén", slug: "next-neuquen", color: "#475569", kind: "Servicios · Neuquén", description: "La operación regional de Next en la provincia de Neuquén. (texto de ejemplo)" },
	{ name: "Vaca Muerta Services", slug: "vaca-muerta", color: "#15803D", kind: "Energía · Servicios", description: "Servicios especializados para la industria energética de Vaca Muerta. (texto de ejemplo)", symbol: "/brands/vaca-muerta/logos/SVG/ISO-verdeOSCURO.svg", symbolWhite: "/brands/vaca-muerta/logos/SVG/ISO-BLANCO.svg" },
];

type CategoryKey = "logos" | "colores" | "tipografias" | "fondos" | "rrss";
const CATEGORIES: { key: CategoryKey; icon: typeof ImageIcon; title: string; desc: string }[] = [
	{ key: "logos", icon: ImageIcon, title: "Logos", desc: "Versiones del logo, isotipo, monocromo y usos correctos." },
	{ key: "colores", icon: Palette, title: "Colores", desc: "Paleta principal, secundaria y degradado con códigos." },
	{ key: "tipografias", icon: Type, title: "Tipografías", desc: "Familias, pesos y jerarquías tipográficas." },
	{ key: "fondos", icon: Layers, title: "Fondos", desc: "Texturas, degradados e imágenes de fondo aprobadas." },
	{ key: "rrss", icon: Share2, title: "Piezas RRSS", desc: "Plantillas y piezas para redes sociales." },
];

/** Estado de carga de cada categoría según la data disponible de la marca. */
function categoryStatus(brand: Brand, key: CategoryKey): { label: string; ready: boolean } {
	if (key === "colores" && brand.colors) return { label: `${brand.colors.length} colores`, ready: true };
	if (key === "tipografias" && brand.fonts) return { label: `${brand.fonts.length} familias`, ready: true };
	if (key === "fondos" && brand.gradient) return { label: "Degradado", ready: true };
	return { label: "Pendiente de cargar", ready: false };
}

/** Inyecta el color de la empresa en las CSS vars que consumen los primitives del template. */
const brandVars = (color: string): CSSProperties => ({ "--ui-bg": color, "--ui-fg": "var(--color-light)", "--ui-divider": color }) as CSSProperties;

export function BrandPortal({ logosByBrand }: { logosByBrand: Record<string, LogoAsset[]> }) {
	const [selected, setSelected] = useState(0);
	const [openCategory, setOpenCategory] = useState<CategoryKey>("logos");
	const [copied, setCopied] = useState<string | null>(null);
	const brand = BRANDS[selected];
	const brandLogos = logosByBrand[brand.slug] ?? [];

	const copy = (value: string) => {
		navigator.clipboard?.writeText(value);
		setCopied(value);
		setTimeout(() => setCopied((current) => (current === value ? null : current)), 1200);
	};

	return (
		<>
			{/* Selector de marcas */}
			<nav className="border-b border-divider bg-background">
				<div className="mx-auto flex w-full max-w-[75rem] flex-wrap items-center gap-sm px-lg py-sm">
					{BRANDS.map((item, index) => (
						<Chip
							key={item.name}
							as="button"
							type="button"
							onClick={() => setSelected(index)}
							variant={index === selected ? "solid" : "dot"}
							size="md"
							style={brandVars(item.color)}
							aria-pressed={index === selected}
						>
							{item.name}
						</Chip>
					))}
				</div>
			</nav>

			{/* Contenido de la marca activa */}
			<main className="mx-auto flex w-full max-w-[75rem] flex-col gap-xl px-lg py-xl">
				<p className="text-label uppercase tracking-[0.15em] text-foreground/45">
					NLK Brandbook · <span className="font-semibold text-foreground/80">{brand.name}</span>
				</p>

				<div className="flex items-start gap-md">
					{brand.symbol ? (
						<span className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-divider bg-base p-2.5">
							{/* eslint-disable-next-line @next/next/no-img-element */}
							<img src={brand.symbol} alt={`${brand.name} isotipo`} className="size-full object-contain" />
						</span>
					) : (
						<span className="flex size-14 shrink-0 items-center justify-center rounded-lg text-light" style={{ backgroundColor: brand.color }}>
							<Play className="size-7 fill-current" aria-hidden />
						</span>
					)}
					<div className="flex flex-col gap-1">
						<h1 className="text-display font-semibold text-foreground">{brand.name}</h1>
						<p className="text-body text-foreground/55">{brand.kind}</p>
						<p className="max-w-[40rem] text-body text-foreground/70">{brand.description}</p>
					</div>
				</div>

				<section
					className="relative overflow-hidden rounded-xl px-xl py-2xl text-light"
					style={{ backgroundImage: brand.gradient ?? `linear-gradient(135deg, ${brand.color}, var(--color-dark))` }}
				>
					{brand.symbolWhite ? (
						// eslint-disable-next-line @next/next/no-img-element
						<img src={brand.symbolWhite} alt="" aria-hidden className="pointer-events-none absolute top-1/2 -right-8 size-80 -translate-y-1/2 object-contain opacity-[0.08]" />
					) : (
						<Play className="pointer-events-none absolute top-1/2 -right-10 size-72 -translate-y-1/2 fill-current text-light/[0.06]" aria-hidden />
					)}
					<div className="relative flex max-w-[40rem] flex-col gap-md">
						<p className="text-label uppercase tracking-[0.2em] text-light/55">{brand.kind}</p>
						<h2 className="text-[2.25rem] font-semibold leading-tight">{brand.name} · Brandbook</h2>
						<p className="text-body text-light/80">{brand.description}</p>
					</div>
				</section>

				{/* Categorías */}
				<section className="flex flex-col gap-md">
					<h3 className="text-label uppercase tracking-[0.15em] text-foreground/45">Categorías</h3>
					<div className="grid grid-cols-1 gap-md sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
						{CATEGORIES.map((category) => {
							const Icon = category.icon;
							const status =
								category.key === "logos"
									? brandLogos.length > 0
										? { label: `${brandLogos.length} archivos`, ready: true }
										: { label: "Pendiente de cargar", ready: false }
									: categoryStatus(brand, category.key);
							const isOpen = openCategory === category.key;
							return (
								<Card
									key={category.key}
									as="button"
									type="button"
									onClick={() => setOpenCategory(category.key)}
									variant="glass"
									padding="md"
									aria-pressed={isOpen}
									className="flex flex-col gap-sm text-left transition-colors"
									style={{ ...brandVars(brand.color), ...(isOpen ? { borderColor: brand.color } : {}) } as CSSProperties}
								>
									<span className="flex size-11 items-center justify-center rounded-md bg-muted text-foreground/70">
										<Icon className="size-5" aria-hidden />
									</span>
									<div className="flex flex-col gap-1">
										<h4 className="text-body font-semibold text-foreground">{category.title}</h4>
										<p className="text-label text-foreground/60">{category.desc}</p>
									</div>
									<span
										className={`mt-auto w-fit whitespace-nowrap rounded-full bg-surface px-sm py-1 text-label ${status.ready ? "font-medium" : "text-foreground/45"}`}
										style={status.ready ? { color: brand.color } : undefined}
									>
										{status.label}
									</span>
								</Card>
							);
						})}
					</div>

					{/* Detalle de la categoría seleccionada */}
					<CategoryDetail brand={brand} logos={brandLogos} category={openCategory} copied={copied} onCopy={copy} />
				</section>
			</main>
		</>
	);
}

function CategoryDetail({ brand, logos, category, copied, onCopy }: { brand: Brand; logos: LogoAsset[]; category: CategoryKey; copied: string | null; onCopy: (value: string) => void }) {
	if (category === "logos" && logos.length > 0) {
		const order = ["SVG", "PNG", "JPG", "JPEG", "PDF"];
		const groups = new Map<string, LogoAsset[]>();
		for (const asset of logos) {
			const list = groups.get(asset.ext) ?? [];
			list.push(asset);
			groups.set(asset.ext, list);
		}
		const formats = [...groups.keys()].sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));
		return (
			<Card variant="soft" padding="md">
				<Accordion multiple defaultValue={formats.slice(0, 1)}>
					{formats.map((format) => (
						<AccordionItem key={format} value={format}>
							<AccordionTrigger>
								<span className="flex items-baseline gap-sm">
									<span className="text-body font-semibold uppercase tracking-[0.1em] text-foreground">{format}</span>
									<span className="text-label text-foreground/40">{groups.get(format)?.length} archivos</span>
								</span>
							</AccordionTrigger>
							<AccordionPanel>
								<div className="grid grid-cols-2 gap-md pt-sm sm:grid-cols-3 lg:grid-cols-4">
									{groups.get(format)?.map((asset) => (
										<AssetCard key={asset.href} asset={asset} color={brand.color} />
									))}
								</div>
							</AccordionPanel>
						</AccordionItem>
					))}
				</Accordion>
			</Card>
		);
	}

	if (category === "colores" && brand.colors) {
		return (
			<Card variant="soft" padding="lg" className="flex flex-col gap-lg">
				<div className="grid grid-cols-2 gap-md sm:grid-cols-3 lg:grid-cols-5">
					{brand.colors.map((swatch) => (
						<button
							key={swatch.hex}
							type="button"
							onClick={() => onCopy(swatch.hex)}
							className="group flex flex-col overflow-hidden rounded-lg border border-divider text-left outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider)"
							style={brandVars(brand.color)}
						>
							<span className="h-20 w-full" style={{ backgroundColor: swatch.hex }} />
							<span className="flex flex-col gap-0.5 p-sm">
								<span className="text-label font-semibold text-foreground">{swatch.name}</span>
								<span className="flex items-center gap-1 text-label text-foreground/60">
									{copied === swatch.hex ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />}
									{copied === swatch.hex ? "¡Copiado!" : swatch.hex}
								</span>
								<span className="text-label text-foreground/40">{swatch.role}</span>
							</span>
						</button>
					))}
				</div>
				{brand.gradient && (
					<div className="flex flex-col gap-sm">
						<span className="text-label font-semibold text-foreground/70">Degradado corporativo</span>
						<div className="h-16 w-full rounded-lg" style={{ backgroundImage: brand.gradient }} />
					</div>
				)}
			</Card>
		);
	}

	if (category === "tipografias" && brand.fonts) {
		return (
			<Card variant="soft" padding="lg" className="flex flex-col gap-md">
				{brand.fonts.map((font) => (
					<div key={font.name} className="flex flex-col gap-1 border-b border-divider pb-md last:border-0 last:pb-0">
						<div className="flex flex-wrap items-baseline gap-sm">
							<span className="text-heading font-semibold text-foreground">{font.name}</span>
							<span className="rounded-full bg-surface px-sm py-0.5 text-label font-medium" style={{ color: brand.color }}>
								{font.role}
							</span>
						</div>
						<span className="text-label text-foreground/60">{font.weights}</span>
						{font.note && <span className="text-label text-foreground/40">{font.note}</span>}
						{font.url && (
							<a
								href={font.url}
								target="_blank"
								rel="noopener noreferrer"
								className="mt-2xs inline-flex w-fit items-center gap-sm rounded-lg border border-divider px-md py-sm text-label font-medium text-(--ui-bg) outline-none transition-colors hover:border-(--ui-bg) focus-visible:ring-2 focus-visible:ring-(--ui-divider)"
								style={brandVars(brand.color)}
							>
								<ExternalLink className="size-4" aria-hidden />
								Descargar la fuente
							</a>
						)}
					</div>
				))}
			</Card>
		);
	}

	if (category === "fondos" && brand.gradient) {
		return (
			<Card variant="soft" padding="lg" className="flex flex-col gap-sm">
				<span className="text-label font-semibold text-foreground/70">Degradado corporativo</span>
				<div className="h-40 w-full rounded-lg" style={{ backgroundImage: brand.gradient }} />
			</Card>
		);
	}

	return (
		<Card variant="soft" padding="lg" className="flex items-center justify-center text-center">
			<p className="max-w-[28rem] text-body text-foreground/55">Todavía no se cargaron los archivos de esta categoría. Cuando un admin los suba, van a aparecer acá.</p>
		</Card>
	);
}

/** Tarjeta de un archivo de logo: preview (o ícono PDF) + nombre + formato + descarga. */
function AssetCard({ asset, color }: { asset: LogoAsset; color: string }) {
	return (
		<a
			href={encodeURI(asset.href)}
			download
			title={`Descargar ${asset.label}.${asset.ext.toLowerCase()}`}
			className="group flex flex-col overflow-hidden rounded-lg border border-divider bg-background outline-none transition-colors hover:border-(--ui-divider) focus-visible:ring-2 focus-visible:ring-(--ui-divider)"
			style={brandVars(color)}
		>
			<span className={`flex h-28 items-center justify-center p-lg ${asset.ext !== "PDF" && asset.dark ? "bg-dark" : "bg-base"}`}>
				{asset.ext === "PDF" ? (
					<span className="flex flex-col items-center gap-1 text-foreground/40">
						<FileText className="size-8" aria-hidden />
						<span className="text-label">PDF</span>
					</span>
				) : (
					/* eslint-disable-next-line @next/next/no-img-element */
					<img src={encodeURI(asset.href)} alt={asset.label} className="max-h-full max-w-full object-contain" />
				)}
			</span>
			<span className="flex items-center justify-between gap-sm border-t border-divider px-sm py-xs">
				<span className="flex min-w-0 flex-col">
					<span className="truncate text-label text-foreground/70">{asset.label}</span>
					<span className="text-label text-foreground/35">{asset.ext}</span>
				</span>
				<Download className="size-4 shrink-0 text-foreground/40 transition-colors group-hover:text-(--ui-bg)" aria-hidden />
			</span>
		</a>
	);
}
