import { readdir } from "node:fs/promises";
import path from "node:path";
import { ThemeToggle } from "@/modules/theme";
import { BrandPortal } from "./brand-portal";

/**
 * Home del brandbook (pública). Server shell: navbar del holding + <BrandPortal /> (cliente).
 * Los archivos de logo se listan DINÁMICAMENTE desde public/ para que ninguno quede afuera —
 * sumar/quitar un archivo en la carpeta se refleja solo. Placeholder hasta el data model + storage
 * real (fases 2/3/4): ahí la lista vendrá de la DB/adapter de upload, no del filesystem.
 */
const NLK_LOGOS_DIR = "brands/nlk/logos/NLK Capital";

async function getNlkLogos() {
	let files: string[] = [];
	try {
		files = await readdir(path.join(process.cwd(), "public", NLK_LOGOS_DIR));
	} catch {
		files = [];
	}
	return files
		.filter((file) => /\.(png|jpe?g|svg|pdf)$/i.test(file) && !file.startsWith("."))
		.sort((a, b) => a.localeCompare(b))
		.map((file) => ({
			label: file.replace(/\.[^.]+$/, ""),
			ext: (file.split(".").pop() ?? "").toUpperCase(),
			href: `/${NLK_LOGOS_DIR}/${file}`,
			dark: /blanco|white|acromatic|invertid|negativo/i.test(file),
		}));
}

export default async function Home() {
	const nlkLogos = await getNlkLogos();

	return (
		<div className="min-h-dvh bg-background">
			{/* Navbar */}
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

			<BrandPortal logos={nlkLogos} />
		</div>
	);
}
