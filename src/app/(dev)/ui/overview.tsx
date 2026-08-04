import { Card } from "@/components/card";
import { Chip } from "@/components/chip";
import { ArrowUpRight } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import type { NavSection } from "./nav";

export function Hero({ eyebrow, title, description, actions }: { eyebrow: string; title: string; description: string; actions?: ReactNode }) {
	return (
		<header className="space-y-lg border-b border-divider pb-2xl">
			<Chip size="sm" variant="soft" color="primary">
				{eyebrow}
			</Chip>
			<div className="space-y-md">
				<h1 className="text-display font-semibold tracking-tight text-foreground">{title}</h1>
				<p className="max-w-[46rem] text-body text-foreground/70">{description}</p>
			</div>
			{actions && <div className="flex flex-wrap gap-sm pt-xs">{actions}</div>}
		</header>
	);
}

export function StatRow({ stats }: { stats: { value: string; label: string }[] }) {
	return (
		<div className="grid grid-cols-2 gap-md sm:grid-cols-4">
			{stats.map((s) => (
				<Card key={s.label} variant="soft" className="p-lg">
					<p className="text-display font-semibold text-primary">{s.value}</p>
					<p className="text-label text-foreground/60">{s.label}</p>
				</Card>
			))}
		</div>
	);
}

export function Conventions() {
	const items: { title: string; body: string }[] = [
		{ title: "Cruce lineal variant × color", body: "El color establece --ui-bg/fg/divider vía clase color-{name}; la variant las consume. Sin compoundVariants." },
		{ title: "ref como prop (React 19)", body: "Sin forwardRef. El React Compiler memoiza; no hay useMemo/useCallback manual." },
		{ title: "RSC-first", body: 'Solo los primitivos interactivos llevan "use client". Los presentacionales son Server Components.' },
		{ title: "Tokens oklch en @theme", body: "Tailwind 4 CSS-first, sin tailwind.config. Dark mode vía [data-theme] + @media, cero JS pre-paint." },
		{ title: "Import por sub-path", body: 'import { Button } from "@/components/button". Sin barrel monolítico: preserva el tree-shaking.' },
		{ title: "i18n keys de punta a punta", body: "Los mensajes de validación viajan como claves i18n; el cliente los resuelve con useTranslations." },
	];
	return (
		<section className="space-y-lg">
			<div className="space-y-xs">
				<h2 className="text-heading font-semibold text-foreground">Convenciones del sistema</h2>
				<p className="text-label text-foreground/60">Decisiones que todo componente replica. Fuente de verdad: AGENTS.md.</p>
			</div>
			<div className="grid gap-md sm:grid-cols-2 lg:grid-cols-3">
				{items.map((item) => (
					<Card key={item.title} variant="outline" className="space-y-2xs p-lg">
						<h3 className="text-label font-semibold text-foreground">{item.title}</h3>
						<p className="text-label leading-relaxed text-foreground/60">{item.body}</p>
					</Card>
				))}
			</div>
		</section>
	);
}

export function CatalogGrid({ section }: { section: NavSection }) {
	return (
		<section className="space-y-lg">
			<div className="space-y-xs">
				<h2 className="text-heading font-semibold text-foreground">{section.title}</h2>
				<p className="text-label text-foreground/60">{section.groups.reduce((n, g) => n + g.items.length, 0)} componentes documentados.</p>
			</div>

			<div className="space-y-xl">
				{section.groups.map((group) => (
					<div key={group.title} className="space-y-md">
						<p className="text-label font-semibold uppercase tracking-wider text-foreground/40">{group.title}</p>
						<div className="grid gap-md sm:grid-cols-2 lg:grid-cols-3">
							{group.items.map((item) => (
								<Link key={item.slug} href={`${section.base}/${item.slug}` as Route} className="group block focus-visible:outline-none">
									<Card
										variant="outline"
										className="flex h-full flex-col gap-2xs p-lg transition-all duration-200 group-hover:border-primary group-hover:shadow-md group-focus-visible:ring-2 group-focus-visible:ring-primary"
									>
										<div className="flex items-center justify-between gap-sm">
											<h3 className="text-label font-semibold text-foreground">{item.label}</h3>
											{item.status === "new" ? (
												<Chip size="sm" variant="soft" color="accent">
													New
												</Chip>
											) : (
												<ArrowUpRight className="size-4 text-foreground/30 transition-colors group-hover:text-primary" aria-hidden />
											)}
										</div>
										<p className="text-label leading-relaxed text-foreground/60">{item.summary}</p>
									</Card>
								</Link>
							))}
						</div>
					</div>
				))}
			</div>
		</section>
	);
}
