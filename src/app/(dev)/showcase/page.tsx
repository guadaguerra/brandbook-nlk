import { getTranslations } from "next-intl/server";
import { AlertSection } from "./components/alert-section";
import { AvatarSection } from "./components/avatar-section";
import { BadgeSection } from "./components/badge-section";
import { BreadcrumbSection } from "./components/breadcrumb-section";
import { ButtonGroupSection, ButtonSection, LinksSection } from "./components/button-section";
import { CardSection } from "./components/card-section";
import { Section } from "./components/common";
import { DialogSection } from "./components/dialog-section";
import { DropdownSection } from "./components/dropdown-section";
import { EmptySection } from "./components/empty-section";
import { KbdSection } from "./components/kbd-section";
import { PaginationSection } from "./components/pagination";
import { SheetSection } from "./components/sheet-section";
import { SkeletonSection } from "./components/skeleton-section";
import { SpinnerSection } from "./components/spinner-section";
import { TableSection } from "./components/table-section";
import { TabsSection } from "./components/tabs-section";
import { ToastSection } from "./components/toast-section";
import { TooltipSection } from "./components/tooltip-section";
import { PopoverDemo, PopoverOutlineDemo } from "./showcase-client";

export default async function ShowcasePage() {
	const t = await getTranslations("ui");

	return (
		<main className="max-w-7xl mx-auto px-xl py-3xl">
			<div className="mb-3xl">
				<h1 className="text-display font-semibold text-foreground mb-sm">UI Primitives Showcase</h1>
				<p className="text-body text-muted-foreground">
					Dev-only route — full variant × color × size × state matrix in light and dark. Not linked in production navigation.
				</p>
			</div>

			{/* ── Toast ─────────────────────────────────────────────────────────── */}
			<ToastSection />

			{/* ── Button ────────────────────────────────────────────────────────── */}
			<ButtonSection />

			{/* ── ButtonGroup ───────────────────────────────────────────────────── */}
			<ButtonGroupSection />

			{/* ── Link ──────────────────────────────────────────────────────────── */}
			<LinksSection />

			{/* ── Card ──────────────────────────────────────────────────────────── */}
			<CardSection />

			{/* ── Badge ─────────────────────────────────────────────────────────── */}
			<BadgeSection />

			{/* ── Alert ─────────────────────────────────────────────────────────── */}
			<AlertSection />

			{/* ── Spinner ───────────────────────────────────────────────────────── */}
			<SpinnerSection />

			{/* ── Skeleton ──────────────────────────────────────────────────────── */}
			<SkeletonSection />

			{/* ── Kbd ───────────────────────────────────────────────────────────── */}
			<KbdSection />

			{/* ── EmptyState ────────────────────────────────────────────────────── */}
			<EmptySection />

			{/* ── Avatar ────────────────────────────────────────────────────────── */}
			<AvatarSection />

			{/* ── Breadcrumb ────────────────────────────────────────────────────── */}
			<BreadcrumbSection />

			{/* ── Table ─────────────────────────────────────────────────────────── */}
			<TableSection />

			{/* ── Tabs ──────────────────────────────────────────────────────────── */}
			<TabsSection />

			{/* ── Pagination ────────────────────────────────────────────────────── */}
			<PaginationSection />

			{/* ── Tooltip ───────────────────────────────────────────────────────── */}
			<TooltipSection />

			{/* ── Dropdown ──────────────────────────────────────────────────────── */}
			<DropdownSection />

			{/* ── Dialog ────────────────────────────────────────────────────────── */}
			<DialogSection />

			{/* ── Sheet ─────────────────────────────────────────────────────────── */}
			<SheetSection />

			{/* ── Overlays ──────────────────────────────────────────────────────── */}
			<Section title="Overlays — focus-trap, ESC, click-outside, focus-restore, variant outline">
				<div className="flex flex-wrap gap-md">
					<PopoverDemo />
					<PopoverOutlineDemo />
				</div>
				<p className="mt-md text-label text-muted-foreground">
					Each overlay: Tab cycles inside (focus-trapped), ESC closes, clicking backdrop closes, focus returns to trigger. The Tooltip demo uses multi-word text to verify
					the width-collapse fix (Task 4).
				</p>
			</Section>
		</main>
	);
}
