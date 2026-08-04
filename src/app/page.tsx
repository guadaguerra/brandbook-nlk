import { readdir } from "node:fs/promises";
import path from "node:path";
import { ThemeToggle } from "@/modules/theme";
import { BrandPortal } from "./brand-portal";

/**
 * Home del brandbook (pública). Server shell: navbar del holding + <BrandPortal /> (cliente).
 * Los logos se listan DINÁMICAMENTE (y recursivamente, soporta subcarpetas por formato) desde
 * public/ para cada marca — sumar una empresa = agregar su carpeta acá + su data en brand-portal.
 * Placeholder hasta el data model + storage real (fases 2/3/4).
 */
const BRAND_LOGO_DIRS: Record<string, string> = {
	nlk: "brands/nlk/logos/NLK Capital",
	crowdium: "brands/crowdium/logos",
	landium: "brands/landium/logos",
	pavetron: "brands/pavetron/logos",
	techfinance: "brands/techfinance/logos",
	"vaca-muerta": "brands/vaca-muerta/logos",
	"next-neuquen": "brands/next-neuquen/logos",
	next: "brands/next/logos",
};

/** Carpeta de imágenes de fondo por marca (relativa a public/). */
const BRAND_FONDO_DIRS: Record<string, string> = {
	pavetron: "brands/pavetron/fondos",
};

async function readLogos(relDir: string) {
	let files: string[] = [];
	try {
		files = (await readdir(path.join(process.cwd(), "public", relDir), { recursive: true })) as string[];
	} catch {
		return [];
	}
	return files
		.filter((file) => /\.(png|jpe?g|svg|pdf|ai|eps)$/i.test(file) && !path.basename(file).startsWith("."))
		.map((file) => {
			const name = path.basename(file);
			return {
				label: name.replace(/\.[^.]+$/, ""),
				ext: (name.split(".").pop() ?? "").toUpperCase(),
				href: `/${relDir}/${file}`,
				dark: /blanco|white|not-white|invertid|negativo/i.test(name),
			};
		})
		.sort((a, b) => (a.ext + a.label).localeCompare(b.ext + b.label));
}

export default async function Home() {
	const logosByBrand: Record<string, Awaited<ReturnType<typeof readLogos>>> = {};
	for (const [slug, dir] of Object.entries(BRAND_LOGO_DIRS)) {
		logosByBrand[slug] = await readLogos(dir);
	}

	const fondosByBrand: Record<string, Awaited<ReturnType<typeof readLogos>>> = {};
	for (const [slug, dir] of Object.entries(BRAND_FONDO_DIRS)) {
		fondosByBrand[slug] = await readLogos(dir);
	}

	return (
		<div className="min-h-dvh bg-background">
			{/* Navbar — siempre el holding (NLK Capital) */}
			<header className="border-b border-divider bg-base/40">
				<div className="mx-auto flex w-full max-w-[75rem] items-center justify-between px-lg py-md">
					<div className="flex items-center gap-md">
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img src="/brands/nlk/logo-color.png" alt="NLK Capital" className="h-7 w-auto" />
						<span className="text-label font-medium tracking-[0.2em] text-foreground/35">BRANDBOOK</span>
					</div>
					<ThemeToggle />
				</div>
			</header>

			<BrandPortal logosByBrand={logosByBrand} fondosByBrand={fondosByBrand} />
		</div>
	);
}
