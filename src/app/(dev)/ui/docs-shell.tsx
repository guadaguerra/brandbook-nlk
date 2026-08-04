"use client";

import { Button } from "@/components/button";
import { Chip } from "@/components/chip";
import { cn } from "@/helpers/cn";
import { setLocale } from "@/modules/intl";
import { useTheme } from "@/modules/theme";
import { Boxes, Menu, Monitor, Moon, Sun, X } from "lucide-react";
import type { Route } from "next";
import { useLocale } from "next-intl";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { NAV, type NavSection } from "./nav";

const THEME_OPTIONS = [
	{ mode: "light", label: "Claro", Icon: Sun },
	{ mode: "system", label: "Sistema", Icon: Monitor },
	{ mode: "dark", label: "Oscuro", Icon: Moon },
] as const;

const LOCALES = ["es", "en"] as const;

function ThemeControl() {
	const { theme, setTheme } = useTheme();

	return (
		<div className="flex items-center gap-2xs rounded-lg border border-divider bg-base p-2xs" role="group" aria-label="Tema">
			{THEME_OPTIONS.map(({ mode, label, Icon }) => (
				<Button
					key={mode}
					iconOnly
					size="sm"
					aria-label={label}
					aria-pressed={theme === mode}
					variant={theme === mode ? "solid" : "ghost"}
					color={theme === mode ? "primary" : "default"}
					onClick={() => void setTheme(mode).catch(() => undefined)}
				>
					<Icon className="size-4" aria-hidden />
				</Button>
			))}
		</div>
	);
}

function LocaleControl() {
	const active = useLocale();
	const [isPending, startTransition] = useTransition();

	return (
		<div className="flex items-center gap-2xs rounded-lg border border-divider bg-base p-2xs" role="group" aria-label="Idioma">
			{LOCALES.map((locale) => (
				<Button
					key={locale}
					size="sm"
					disabled={isPending}
					variant={active === locale ? "solid" : "ghost"}
					color={active === locale ? "primary" : "default"}
					aria-pressed={active === locale}
					onClick={() => startTransition(() => void setLocale({ locale }))}
					className="min-w-[2.25rem] uppercase"
				>
					{locale}
				</Button>
			))}
		</div>
	);
}

function NavTree({ section, pathname, onNavigate }: { section: NavSection; pathname: string; onNavigate?: () => void }) {
	return (
		<div className="space-y-sm">
			<Link
				href={section.overview}
				onClick={onNavigate}
				className={cn(
					"flex items-center justify-between rounded-md px-sm py-2xs text-label font-semibold transition-colors",
					pathname === section.overview ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted",
				)}
			>
				{section.title}
				<span className="text-foreground/40">Overview</span>
			</Link>

			{section.groups.map((group) => (
				<div key={group.title} className="space-y-2xs">
					<p className="px-sm pt-xs text-[0.7rem] font-semibold uppercase tracking-wider text-foreground/40">{group.title}</p>
					<ul className="space-y-px">
						{group.items.map((item) => {
							const path = `${section.base}/${item.slug}`;
							const active = pathname === path;
							return (
								<li key={item.slug}>
									<Link
										href={path as Route}
										onClick={onNavigate}
										aria-current={active ? "page" : undefined}
										className={cn(
											"flex items-center gap-xs rounded-md px-sm py-[0.4rem] text-label transition-colors",
											active ? "bg-primary text-primary-foreground font-medium shadow-sm" : "text-foreground/70 hover:bg-muted hover:text-foreground",
										)}
									>
										<span className="flex-1 truncate">{item.label}</span>
										{item.status === "new" && (
											<Chip size="sm" color={active ? "default" : "accent"} variant="soft">
												New
											</Chip>
										)}
									</Link>
								</li>
							);
						})}
					</ul>
				</div>
			))}
		</div>
	);
}

function Brand({ onNavigate }: { onNavigate?: () => void }) {
	return (
		<Link href="/ui" onClick={onNavigate} className="flex items-center gap-sm">
			<span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
				<Boxes className="size-5" aria-hidden />
			</span>
			<span className="flex flex-col leading-tight">
				<span className="text-label font-semibold text-foreground">Wolfden UI</span>
				<span className="text-[0.7rem] text-foreground/50">Design system</span>
			</span>
		</Link>
	);
}

export function DocsShell({ children }: { children: React.ReactNode }) {
	const pathname = usePathname();
	const [mobileOpen, setMobileOpen] = useState(false);

	return (
		<div className="min-h-screen bg-background text-foreground">
			{/* ── Header ─────────────────────────────────────────────────────── */}
			<header className="sticky top-0 z-30 border-b border-divider bg-background/80 backdrop-blur">
				<div className="mx-auto flex h-16 max-w-[92rem] items-center gap-md px-lg">
					<div className="flex items-center gap-md lg:hidden">
						<Button iconOnly size="sm" variant="ghost" color="default" aria-label="Abrir menú" onClick={() => setMobileOpen(true)}>
							<Menu className="size-5" aria-hidden />
						</Button>
					</div>

					<div className="hidden lg:flex lg:w-[16rem] lg:shrink-0">
						<Brand />
					</div>

					<div className="flex flex-1 items-center gap-sm lg:hidden">
						<Brand />
					</div>

					<div className="ml-auto flex items-center gap-sm">
						<Chip size="sm" variant="outline" color="default" className="hidden sm:inline-flex">
							v1 · Next 16
						</Chip>
						<LocaleControl />
						<ThemeControl />
					</div>
				</div>
			</header>

			<div className="mx-auto flex max-w-[92rem] px-lg">
				{/* ── Sidebar desktop ────────────────────────────────────────── */}
				<aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-[16rem] shrink-0 overflow-y-auto py-xl pr-md lg:block">
					<nav className="space-y-xl">
						{NAV.map((section) => (
							<NavTree key={section.id} section={section} pathname={pathname} />
						))}
					</nav>
				</aside>

				{/* ── Content ────────────────────────────────────────────────── */}
				<main className="min-w-0 flex-1 py-xl lg:pl-2xl">{children}</main>
			</div>

			{/* ── Drawer mobile ──────────────────────────────────────────────── */}
			{mobileOpen && (
				<div className="fixed inset-0 z-50 lg:hidden">
					<button type="button" aria-label="Cerrar menú" className="absolute inset-0 bg-dark/50 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
					<div className="absolute inset-y-0 left-0 flex w-[18rem] max-w-[85vw] flex-col bg-background shadow-xl">
						<div className="flex h-16 items-center justify-between border-b border-divider px-lg">
							<Brand onNavigate={() => setMobileOpen(false)} />
							<Button iconOnly size="sm" variant="ghost" color="default" aria-label="Cerrar menú" onClick={() => setMobileOpen(false)}>
								<X className="size-5" aria-hidden />
							</Button>
						</div>
						<nav className="flex-1 space-y-xl overflow-y-auto p-lg">
							{NAV.map((section) => (
								<NavTree key={section.id} section={section} pathname={pathname} onNavigate={() => setMobileOpen(false)} />
							))}
						</nav>
					</div>
				</div>
			)}
		</div>
	);
}
