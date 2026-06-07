// Dev-only showcase route — NOT linked in production navigation (T-06-18).
// Route group (dev) ensures this doesn't affect the URL path prefix.
// Renders the full variant × color × size × state matrix in light + dark.

import { Alert } from "@/components/alert";
import { Avatar, AvatarGroup } from "@/components/avatar";
import { Badge } from "@/components/badge";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/breadcrumb";
import { Button } from "@/components/button";
import { Card, CardContent, CardFooter, CardHeader, type CardVariants } from "@/components/card";
import { EmptyState } from "@/components/empty-state";
import { Kbd } from "@/components/kbd";
import { Skeleton } from "@/components/skeleton";
import { Spinner } from "@/components/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/table";
import { AlertCircle, Info, Package, Star } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ButtonGroupDemo, ButtonMatrix, LinkMatrix } from "./components/button-section";
import { ToastSection } from "./components/toast-section";
import {
	DialogDemo,
	DialogOutlineDemo,
	DropdownDemo,
	DropdownWithIconsDemo,
	PaginationDemo,
	PopoverDemo,
	PopoverOutlineDemo,
	SheetDemo,
	TabsDemo,
	TooltipDemo,
} from "./showcase-client";

// Section wrapper: renders content in both [data-theme="light"] and [data-theme="dark"].
function ThemePair({ children }: { children: React.ReactNode }) {
	return (
		<div className="grid grid-cols-2 gap-md">
			<div data-theme="light" className="rounded-lg border border-border bg-background p-lg">
				<p className="mb-md text-label font-medium text-muted-foreground">Light</p>
				{children}
			</div>
			<div data-theme="dark" className="rounded-lg border border-border bg-background p-lg">
				<p className="mb-md text-label font-medium text-muted-foreground">Dark</p>
				{children}
			</div>
		</div>
	);
}

function SectionTitle({ children }: { children: React.ReactNode }) {
	return <h2 className="text-heading font-semibold text-foreground mb-md">{children}</h2>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
	return (
		<section className="mb-3xl">
			<SectionTitle>{title}</SectionTitle>
			{children}
		</section>
	);
}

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
			<Section title="Toast (useToast — no consumer provider needed)">
				<Card>
					<CardContent className="pt-lg">
						<p className="text-label text-muted-foreground mb-md">ToastProvider is in root layout. useToast() works anywhere — click to fire each type.</p>
						<ToastSection />
					</CardContent>
				</Card>
			</Section>

			{/* ── Button ────────────────────────────────────────────────────────── */}
			<Section title="Button — variant × color × size × state, iconOnly, fullWidth, as-link">
				<ThemePair>
					<ButtonMatrix />
				</ThemePair>
			</Section>

			{/* ── ButtonGroup ───────────────────────────────────────────────────── */}
			<Section title="ButtonGroup — contiguous bordered buttons">
				<ThemePair>
					<ButtonGroupDemo />
				</ThemePair>
			</Section>

			{/* ── Link ──────────────────────────────────────────────────────────── */}
			<Section title="Link — same variants as Button + next/link typed-routes">
				<ThemePair>
					<LinkMatrix />
				</ThemePair>
			</Section>

			{/* ── Card ──────────────────────────────────────────────────────────── */}
			<Section title="Card — variants (solid / outline / soft / glass)">
				<ThemePair>
					<div className="grid grid-cols-2 gap-md">
						{(["solid", "outline", "soft", "glass"] as const satisfies readonly NonNullable<CardVariants["variant"]>[]).map((variant) => (
							<Card key={variant} variant={variant}>
								<CardHeader>
									<p className="text-heading font-semibold text-card-foreground capitalize">{variant}</p>
									<p className="text-label text-muted-foreground">Card description</p>
								</CardHeader>
								<CardContent>
									<p className="text-body text-card-foreground">Body text inside the {variant} card surface.</p>
								</CardContent>
								<CardFooter className="gap-sm">
									<Button color="primary" size="sm">
										Save
									</Button>
									<Button color="secondary" variant="outline" size="sm">
										Cancel
									</Button>
								</CardFooter>
							</Card>
						))}
					</div>
				</ThemePair>
			</Section>

			{/* ── Badge ─────────────────────────────────────────────────────────── */}
			<Section title="Badge — variants (solid / soft / outline / glass / dot)">
				<ThemePair>
					<div className="flex flex-col gap-md">
						{(["solid", "soft", "outline", "glass", "dot"] as const).map((variant) => (
							<div key={variant} className="flex flex-wrap items-center gap-sm">
								<span className="w-16 text-label text-muted-foreground capitalize">{variant}</span>
								{(["primary", "secondary", "success", "warning", "danger"] as const).map((color) => (
									<Badge key={`${variant}-${color}`} variant={variant} color={color}>
										{color}
									</Badge>
								))}
							</div>
						))}
					</div>
				</ThemePair>
			</Section>

			{/* ── Alert ─────────────────────────────────────────────────────────── */}
			<Section title="Alert — variants (solid / soft / outline / glass)">
				<ThemePair>
					<div className="flex flex-col gap-md">
						<Alert variant="solid" color="danger" icon={<AlertCircle className="size-4" aria-hidden />} title="Error (solid)">
							{t("error.generic")}
						</Alert>
						<Alert variant="soft" color="success" icon={<Star className="size-4" aria-hidden />} title="Success (soft)">
							Operation completed successfully.
						</Alert>
						<Alert variant="outline" color="warning" icon={<AlertCircle className="size-4" aria-hidden />} title="Warning (outline)">
							This action cannot be undone.
						</Alert>
						<Alert variant="glass" color="primary" icon={<Info className="size-4" aria-hidden />} title="Info (glass)">
							Here is some additional information.
						</Alert>
					</div>
				</ThemePair>
			</Section>

			{/* ── Spinner ───────────────────────────────────────────────────────── */}
			<Section title="Spinner">
				<ThemePair>
					<div className="flex flex-wrap items-end gap-md">
						<Spinner size="xs" className="text-primary" />
						<Spinner size="sm" className="text-primary" />
						<Spinner size="md" className="text-primary" />
						<Spinner size="lg" className="text-primary" />
						<Spinner size="xl" className="text-primary" />
						<Spinner size="2xl" className="text-primary" />
						<Spinner size="md" className="text-success" />
						<Spinner size="md" className="text-warning" />
						<Spinner size="md" className="text-danger" />
					</div>
				</ThemePair>
			</Section>

			{/* ── Skeleton ──────────────────────────────────────────────────────── */}
			<Section title="Skeleton — shimmer (motion-reduce: no animation)">
				<ThemePair>
					<div className="flex flex-col gap-sm">
						<Skeleton className="h-4 w-3/4" />
						<Skeleton className="h-4 w-1/2" />
						<Skeleton className="h-4 w-5/6" />
						<div className="flex gap-sm mt-sm">
							<Skeleton className="size-10 rounded-full" />
							<div className="flex flex-col gap-xs flex-1">
								<Skeleton className="h-3 w-1/3" />
								<Skeleton className="h-3 w-2/3" />
							</div>
						</div>
					</div>
				</ThemePair>
			</Section>

			{/* ── Kbd ───────────────────────────────────────────────────────────── */}
			<Section title="Kbd — keyboard key labels">
				<ThemePair>
					<div className="flex flex-wrap gap-sm items-center">
						<Kbd>⌘</Kbd>
						<Kbd>K</Kbd>
						<span className="text-label text-muted-foreground">or</span>
						<Kbd>Ctrl</Kbd>
						<Kbd>P</Kbd>
						<span className="text-label text-muted-foreground">to open palette</span>
					</div>
				</ThemePair>
			</Section>

			{/* ── EmptyState ────────────────────────────────────────────────────── */}
			<Section title="EmptyState — icon + heading + body + action">
				<ThemePair>
					<EmptyState
						icon={<Package className="size-12" aria-hidden />}
						heading={t("empty.title")}
						body={t("empty.body")}
						action={
							<Button color="primary" size="sm">
								Add item
							</Button>
						}
					/>
				</ThemePair>
			</Section>

			{/* ── Avatar ────────────────────────────────────────────────────────── */}
			<Section title="Avatar — sizes (xs..xl), image fallback, AvatarGroup">
				<ThemePair>
					<div className="flex flex-col gap-md">
						<div className="flex flex-wrap gap-md items-center">
							{/* Sizes with initials fallback */}
							<Avatar alt="Eve Adams" name="Eve Adams" size="xs" />
							<Avatar alt="John Doe" name="John Doe" size="sm" />
							<Avatar alt="Alice Smith" name="Alice Smith" size="md" />
							<Avatar alt="Bob Wilson" name="Bob Wilson" size="lg" />
							<Avatar alt="Carol Martinez" name="Carol Martinez" size="xl" />
							{/* Image source */}
							<Avatar src="https://i.pravatar.cc/150?img=1" alt="User avatar" size="md" />
							{/* Single-word name */}
							<Avatar alt="Admin" name="Admin" size="md" />
						</div>
						{/* AvatarGroup — overlapped stack */}
						<AvatarGroup>
							<Avatar alt="Alice Smith" name="Alice Smith" size="md" />
							<Avatar alt="Bob Wilson" name="Bob Wilson" size="md" />
							<Avatar alt="Carol Martinez" name="Carol Martinez" size="md" />
							<Avatar alt="Dan Lee" name="Dan Lee" size="md" />
						</AvatarGroup>
					</div>
				</ThemePair>
			</Section>

			{/* ── Breadcrumb ────────────────────────────────────────────────────── */}
			<Section title="Breadcrumb — aria landmark">
				<ThemePair>
					<Breadcrumb>
						<BreadcrumbList>
							<BreadcrumbItem>
								<BreadcrumbLink href="/">Home</BreadcrumbLink>
							</BreadcrumbItem>
							<BreadcrumbSeparator />
							<BreadcrumbItem>
								<BreadcrumbLink href="/settings">Settings</BreadcrumbLink>
							</BreadcrumbItem>
							<BreadcrumbSeparator />
							<BreadcrumbItem>
								<BreadcrumbPage>Showcase</BreadcrumbPage>
							</BreadcrumbItem>
						</BreadcrumbList>
					</Breadcrumb>
				</ThemePair>
			</Section>

			{/* ── Table ─────────────────────────────────────────────────────────── */}
			<Section title="Table">
				<ThemePair>
					<Table>
						<TableHead>
							<TableRow>
								<TableHeaderCell>Name</TableHeaderCell>
								<TableHeaderCell>Role</TableHeaderCell>
								<TableHeaderCell>Status</TableHeaderCell>
							</TableRow>
						</TableHead>
						<TableBody>
							{[
								{ name: "Alice Smith", role: "Admin", status: "Active" },
								{ name: "Bob Wilson", role: "Editor", status: "Inactive" },
								{ name: "Carol Martinez", role: "Viewer", status: "Active" },
							].map((row) => (
								<TableRow key={row.name}>
									<TableCell>{row.name}</TableCell>
									<TableCell>{row.role}</TableCell>
									<TableCell>
										<Badge color={row.status === "Active" ? "success" : "secondary"} variant="soft">
											{row.status}
										</Badge>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</ThemePair>
			</Section>

			{/* ── Tabs ──────────────────────────────────────────────────────────── */}
			<Section title="Tabs — roving focus + active indicator">
				<ThemePair>
					<TabsDemo />
				</ThemePair>
			</Section>

			{/* ── Pagination ────────────────────────────────────────────────────── */}
			<Section title="Pagination — current page accent">
				<ThemePair>
					<PaginationDemo />
				</ThemePair>
			</Section>

			{/* ── Overlays ──────────────────────────────────────────────────────── */}
			<Section title="Overlays — focus-trap, ESC, click-outside, focus-restore, variant outline">
				<div className="flex flex-wrap gap-md">
					<DialogDemo />
					<DialogOutlineDemo />
					<SheetDemo />
					<PopoverDemo />
					<PopoverOutlineDemo />
				</div>
				<p className="mt-md text-label text-muted-foreground">
					Each overlay: Tab cycles inside (focus-trapped), ESC closes, clicking backdrop closes, focus returns to trigger. Modal/Dialog demos carry long bodies and the
					Tooltip demo uses multi-word text to verify the width-collapse fix (Task 4).
				</p>
			</Section>

			{/* ── Tooltip ───────────────────────────────────────────────────────── */}
			<Section title="Tooltip — hover/focus + ESC">
				<TooltipDemo />
			</Section>

			{/* ── Menu ──────────────────────────────────────────────────────────── */}
			<Section title="Menu / Dropdown — arrow-key nav + focus-trap">
				<div className="flex flex-wrap gap-md">
					<DropdownDemo />
					<DropdownWithIconsDemo />
				</div>
			</Section>
		</main>
	);
}
