"use client";
import { Button, ButtonColor, ButtonGroup, ButtonSize, ButtonVariant } from "@/components/button";
import { Link } from "@/components/link";
import { ExternalLink, Heart, Plus, Settings, Star } from "lucide-react";
import NextLink from "next/link";
import { useState } from "react";
import { Section, ThemePair } from "./common";

const VARIANTS: ButtonVariant[] = ["solid", "outline", "soft", "ghost", "glass"];
const COLORS: ButtonColor[] = ["neutral", "primary", "secondary", "success", "warning", "danger", "info"];
const SIZES: ButtonSize[] = ["xs", "sm", "md", "lg", "xl"];

export function ButtonSection() {
	const [loadingKey, setLoadingKey] = useState<string | null>(null);

	function handleLoadingClick(key: string) {
		setLoadingKey(key);
		setTimeout(() => setLoadingKey(null), 1500);
	}

	return (
		<Section title="Button — variant × color × size × state, iconOnly, fullWidth, as-link">
			<ThemePair>
				<div className="space-y-lg">
					{/* Variant × Color grid */}
					{VARIANTS.map((variant) => (
						<div key={variant} className="space-y-sm">
							<p className="text-label font-medium text-muted-foreground capitalize">{variant}</p>
							<div className="flex flex-wrap gap-sm">
								{COLORS.map((color) => (
									<Button key={color} variant={variant} color={color} size="md">
										{color}
									</Button>
								))}
							</div>
						</div>
					))}

					{/* Size axis */}
					<div className="space-y-sm">
						<p className="text-label font-medium text-muted-foreground">Sizes</p>
						<div className="flex flex-wrap items-end gap-sm">
							{SIZES.map((size) => (
								<Button key={size} size={size} color="primary">
									{size}
								</Button>
							))}
						</div>
					</div>

					{/* States: disabled + loading + icons */}
					<div className="space-y-sm">
						<p className="text-label font-medium text-muted-foreground">States</p>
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
						</div>
					</div>

					{/* Icon-only: cuadrado (aspect-square); aria-label requerido */}
					<div className="space-y-sm">
						<p className="text-label font-medium text-muted-foreground">Icon-only (aria-label requerido)</p>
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
					</div>

					{/* Full width */}
					<div className="space-y-sm">
						<p className="text-label font-medium text-muted-foreground">Full width</p>
						<Button fullWidth color="primary" startContent={<Plus className="size-4" aria-hidden />}>
							Full width button
						</Button>
					</div>

					{/* Polimorfismo: render-prop convierte el botón en un anchor (next/link) */}
					<div className="space-y-sm">
						<p className="text-label font-medium text-muted-foreground">As link (render-prop polymorphism)</p>
						<div className="flex flex-wrap gap-sm">
							<Button as={NextLink} href="/showcase" color="primary" endContent={<ExternalLink className="size-4" aria-hidden />}>
								Button as link
							</Button>
							<Button as={NextLink} href="/showcase" color="secondary" variant="outline">
								Outline link button
							</Button>
						</div>
					</div>
				</div>
			</ThemePair>
		</Section>
	);
}

export function ButtonGroupSection() {
	return (
		<Section title="ButtonGroup — contiguous bordered buttons">
			<ThemePair>
				<div className="space-y-lg">
					{VARIANTS.map((variant) => (
						<div key={variant} className="space-y-sm">
							<p className="text-label font-medium text-muted-foreground">{variant}:</p>
							<div className="flex flex-wrap items-end gap-sm">
								<ButtonGroup key={variant}>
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
			</ThemePair>
		</Section>
	);
}

export function LinksSection() {
	return (
		<Section title="Link — same variants as Button + next/link typed-routes">
			<ThemePair>
				<div className="space-y-md">
					{/* Anchor look (underline) — color axis */}
					<div className="flex flex-wrap gap-md">
						{COLORS.map((color) => (
							<Link key={color} href="/" color={color} size="md">
								{color}
							</Link>
						))}
					</div>
					{/* Size axis */}
					<div className="flex flex-wrap items-baseline gap-md">
						{SIZES.map((size) => (
							<Link key={size} href="/" color="primary" size={size}>
								{size} link
							</Link>
						))}
					</div>
				</div>
			</ThemePair>
		</Section>
	);
}
