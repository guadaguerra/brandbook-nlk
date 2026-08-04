import { Chip } from "@/components/chip";
import { cn } from "@/helpers/cn";
import type { ComponentType, ReactNode } from "react";

export type PropRow = {
	name: string;
	type: string;
	default?: string;
	description?: string;
};

export type DocEntry = {
	label: string;
	summary: string;
	family: "Components" | "Forms";
	status?: "new";
	/** Línea de import canónica (sub-path, nunca barrel monolítico). */
	importLine: string;
	/** Carpeta fuente relativa al repo. */
	source: string;
	/** Named exports públicos del barrel. */
	exports: string[];
	props?: PropRow[];
	/** Notas de uso o convenciones (bullets). */
	notes?: ReactNode[];
	/** Demos vivas: los section components del showcase. */
	demos: ComponentType[];
};

function Code({ children, className }: { children: ReactNode; className?: string }) {
	return <code className={cn("rounded-xs bg-muted px-2xs py-px font-mono text-[0.8125rem] text-foreground/90", className)}>{children}</code>;
}

function CodeBlock({ children }: { children: string }) {
	return (
		<pre className="overflow-x-auto rounded-lg border border-divider bg-muted px-md py-sm font-mono text-[0.8125rem] leading-relaxed text-foreground/90">
			<code>{children}</code>
		</pre>
	);
}

function PropsTable({ rows }: { rows: PropRow[] }) {
	return (
		<div className="overflow-x-auto rounded-lg border border-divider">
			<table className="w-full border-collapse text-left text-label">
				<thead>
					<tr className="border-b border-divider bg-base">
						<th className="px-md py-sm font-semibold text-foreground">Prop</th>
						<th className="px-md py-sm font-semibold text-foreground">Tipo</th>
						<th className="px-md py-sm font-semibold text-foreground">Default</th>
						<th className="px-md py-sm font-semibold text-foreground">Descripción</th>
					</tr>
				</thead>
				<tbody className="divide-y divide-divider">
					{rows.map((row) => (
						<tr key={row.name} className="align-top">
							<td className="whitespace-nowrap px-md py-sm">
								<Code className="text-primary">{row.name}</Code>
							</td>
							<td className="px-md py-sm">
								<span className="font-mono text-[0.8125rem] text-foreground/70">{row.type}</span>
							</td>
							<td className="whitespace-nowrap px-md py-sm">{row.default ? <Code>{row.default}</Code> : <span className="text-foreground/40">—</span>}</td>
							<td className="px-md py-sm text-foreground/70">{row.description ?? ""}</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}

function DocHeading({ id, children }: { id: string; children: ReactNode }) {
	return (
		<h2 id={id} className="mb-md scroll-mt-24 text-heading font-semibold text-foreground">
			{children}
		</h2>
	);
}

function Toc({ items }: { items: { id: string; label: string }[] }) {
	return (
		<aside className="hidden w-56 shrink-0 xl:block">
			<nav className="sticky top-24 space-y-2xs border-l border-divider pl-md">
				<p className="mb-xs text-[0.7rem] font-semibold uppercase tracking-wider text-foreground/40">En esta página</p>
				{items.map((item) => (
					<a
						key={item.id}
						href={`#${item.id}`}
						className="block rounded-md px-xs py-2xs text-label text-foreground/60 transition-colors hover:bg-muted hover:text-foreground"
					>
						{item.label}
					</a>
				))}
			</nav>
		</aside>
	);
}

export function DocPage({ entry }: { entry: DocEntry }) {
	const hasProps = Boolean(entry.props && entry.props.length > 0);
	const hasNotes = Boolean(entry.notes && entry.notes.length > 0);

	const toc = [
		{ id: "exports", label: "Exports" },
		...(hasProps ? [{ id: "props", label: "Props" }] : []),
		...(hasNotes ? [{ id: "notas", label: "Notas de uso" }] : []),
		{ id: "ejemplos", label: "Ejemplos" },
	];

	return (
		<div className="flex gap-2xl">
			<article className="min-w-0 flex-1 space-y-2xl">
				{/* ── Encabezado ─────────────────────────────────────────────── */}
				<header className="space-y-md border-b border-divider pb-xl">
					<div className="flex items-center gap-sm">
						<Chip size="sm" variant="soft" color="primary">
							{entry.family}
						</Chip>
						{entry.status === "new" && (
							<Chip size="sm" variant="soft" color="accent">
								New
							</Chip>
						)}
					</div>
					<h1 className="text-display font-semibold text-foreground">{entry.label}</h1>
					<p className="max-w-[52rem] text-body text-foreground/70">{entry.summary}</p>

					<div className="grid gap-sm pt-xs sm:grid-cols-[auto_1fr] sm:items-center">
						<span className="text-label font-medium text-foreground/60">Import</span>
						<CodeBlock>{entry.importLine}</CodeBlock>
						<span className="text-label font-medium text-foreground/60">Fuente</span>
						<Code>{entry.source}</Code>
					</div>
				</header>

				{/* ── Exports ────────────────────────────────────────────────── */}
				<section>
					<DocHeading id="exports">Exports</DocHeading>
					<div className="flex flex-wrap gap-2xs">
						{entry.exports.map((name) => (
							<Chip key={name} size="sm" variant="outline" color="default">
								{name}
							</Chip>
						))}
					</div>
				</section>

				{/* ── Props ──────────────────────────────────────────────────── */}
				{hasProps && (
					<section>
						<DocHeading id="props">Props</DocHeading>
						<PropsTable rows={entry.props!} />
					</section>
				)}

				{/* ── Notas ──────────────────────────────────────────────────── */}
				{hasNotes && (
					<section>
						<DocHeading id="notas">Notas de uso</DocHeading>
						<ul className="space-y-xs">
							{entry.notes!.map((note, i) => (
								<li key={i} className="flex gap-sm text-label text-foreground/70">
									<span aria-hidden className="mt-[0.45rem] size-1.5 shrink-0 rounded-full bg-primary" />
									<span>{note}</span>
								</li>
							))}
						</ul>
					</section>
				)}

				{/* ── Ejemplos vivos ─────────────────────────────────────────── */}
				<section>
					<DocHeading id="ejemplos">Ejemplos</DocHeading>
					<div className="space-y-xl">
						{entry.demos.map((Demo, i) => (
							<Demo key={i} />
						))}
					</div>
				</section>
			</article>

			<Toc items={toc} />
		</div>
	);
}
