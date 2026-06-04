// Dev-only showcase route — NOT linked in production navigation (T-06-18).
// Route group (dev) ensures this doesn't affect the URL path prefix.
// Renders the full variant × color × size × state matrix in light + dark.

import { getTranslations } from "next-intl/server";
import { Package, Star, AlertCircle, Info } from "lucide-react";
import { Button } from "@/components/button";
import { Card, CardHeader, CardContent, CardFooter } from "@/components/card";
import { Badge } from "@/components/badge";
import { Alert } from "@/components/alert";
import { Skeleton } from "@/components/skeleton";
import { Spinner } from "@/components/spinner";
import { Kbd } from "@/components/kbd";
import { EmptyState } from "@/components/empty-state";
import { Avatar } from "@/components/avatar";
import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbSeparator, BreadcrumbPage } from "@/components/breadcrumb";
import { Table, TableHead, TableBody, TableRow, TableHeaderCell, TableCell } from "@/components/table";
import {
	ToastSection,
	ButtonMatrix,
	LinkMatrix,
	ModalDemo,
	DialogDemo,
	SheetDemo,
	PopoverDemo,
	TooltipDemo,
	MenuDemo,
	MenuWithIconsDemo,
	TabsDemo,
	PaginationDemo,
} from "./showcase-client";

// Section wrapper: renders content in both [data-theme="light"] and [data-theme="dark"].
function ThemePair({ children }: { children: React.ReactNode }) {
	return (
		<div className="grid grid-cols-2 gap-[--spacing-md]">
			<div data-theme="light" className="rounded-[--radius-lg] border border-[--color-border] bg-[--color-background] p-[--spacing-lg]">
				<p className="mb-[--spacing-md] text-[--text-label] font-[--font-weight-medium] text-[--color-muted-foreground]">Light</p>
				{children}
			</div>
			<div data-theme="dark" className="rounded-[--radius-lg] border border-[--color-border] bg-[--color-background] p-[--spacing-lg]">
				<p className="mb-[--spacing-md] text-[--text-label] font-[--font-weight-medium] text-[--color-muted-foreground]">Dark</p>
				{children}
			</div>
		</div>
	);
}

function SectionTitle({ children }: { children: React.ReactNode }) {
	return <h2 className="text-[--text-heading] font-[--font-weight-semibold] text-[--color-foreground] mb-[--spacing-md]">{children}</h2>;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
	return (
		<section className="mb-[--spacing-3xl]">
			<SectionTitle>{title}</SectionTitle>
			{children}
		</section>
	);
}

export default async function ShowcasePage() {
	const t = await getTranslations("ui");

	return (
		<main className="max-w-7xl mx-auto px-[--spacing-xl] py-[--spacing-3xl]">
			<div className="mb-[--spacing-3xl]">
				<h1 className="text-[--text-display] font-[--font-weight-semibold] text-[--color-foreground] mb-[--spacing-sm]">UI Primitives Showcase</h1>
				<p className="text-[--text-body] text-[--color-muted-foreground]">
					Dev-only route — full variant × color × size × state matrix in light and dark. Not linked in production navigation.
				</p>
			</div>

			{/* ── Toast ─────────────────────────────────────────────────────────── */}
			<Section title="Toast (useToast — no consumer provider needed)">
				<Card>
					<CardContent className="pt-[--spacing-lg]">
						<p className="text-[--text-label] text-[--color-muted-foreground] mb-[--spacing-md]">
							ToastProvider is in root layout. useToast() works anywhere — click to fire each type.
						</p>
						<ToastSection />
					</CardContent>
				</Card>
			</Section>

			{/* ── Button ────────────────────────────────────────────────────────── */}
			<Section title="Button — variant × color × size × state">
				<ThemePair>
					<ButtonMatrix />
				</ThemePair>
			</Section>

			{/* ── Link ──────────────────────────────────────────────────────────── */}
			<Section title="Link — same variants as Button + next/link typed-routes">
				<ThemePair>
					<LinkMatrix />
				</ThemePair>
			</Section>

			{/* ── Card ──────────────────────────────────────────────────────────── */}
			<Section title="Card — header / content / footer">
				<ThemePair>
					<Card>
						<CardHeader>
							<p className="text-[--text-heading] font-[--font-weight-semibold] text-[--color-card-foreground]">Card title</p>
							<p className="text-[--text-label] text-[--color-muted-foreground]">Card description</p>
						</CardHeader>
						<CardContent>
							<p className="text-[--text-body] text-[--color-card-foreground]">Card content — body text inside the card surface.</p>
						</CardContent>
						<CardFooter className="gap-[--spacing-sm]">
							<Button color="primary" size="sm">Save</Button>
							<Button color="secondary" variant="outline" size="sm">Cancel</Button>
						</CardFooter>
					</Card>
				</ThemePair>
			</Section>

			{/* ── Badge ─────────────────────────────────────────────────────────── */}
			<Section title="Badge — color axis">
				<ThemePair>
					<div className="flex flex-wrap gap-[--spacing-sm]">
						{(["primary", "secondary", "success", "warning", "danger"] as const).map((color) => (
							<Badge key={color} color={color}>
								{color}
							</Badge>
						))}
						{(["primary", "secondary", "success", "warning", "danger"] as const).map((color) => (
							<Badge key={`outline-${color}`} variant="outline" color={color}>
								{color}
							</Badge>
						))}
					</div>
				</ThemePair>
			</Section>

			{/* ── Alert ─────────────────────────────────────────────────────────── */}
			<Section title="Alert — color axis">
				<ThemePair>
					<div className="flex flex-col gap-[--spacing-md]">
						<Alert color="danger" icon={<AlertCircle className="size-4" aria-hidden />} title="Error">
							{t("error.generic")}
						</Alert>
						<Alert color="success" icon={<Star className="size-4" aria-hidden />} title="Success">
							Operation completed successfully.
						</Alert>
						<Alert color="warning" icon={<AlertCircle className="size-4" aria-hidden />} title="Warning">
							This action cannot be undone.
						</Alert>
						<Alert color="primary" variant="soft" icon={<Info className="size-4" aria-hidden />} title="Info">
							Here is some additional information.
						</Alert>
					</div>
				</ThemePair>
			</Section>

			{/* ── Spinner ───────────────────────────────────────────────────────── */}
			<Section title="Spinner">
				<ThemePair>
					<div className="flex flex-wrap items-end gap-[--spacing-md]">
						<Spinner size="sm" className="text-[--color-primary]" />
						<Spinner size="md" className="text-[--color-primary]" />
						<Spinner size="lg" className="text-[--color-primary]" />
						<Spinner size="md" className="text-[--color-success]" />
						<Spinner size="md" className="text-[--color-warning]" />
						<Spinner size="md" className="text-[--color-danger]" />
					</div>
				</ThemePair>
			</Section>

			{/* ── Skeleton ──────────────────────────────────────────────────────── */}
			<Section title="Skeleton — shimmer (motion-reduce: no animation)">
				<ThemePair>
					<div className="flex flex-col gap-[--spacing-sm]">
						<Skeleton className="h-4 w-3/4" />
						<Skeleton className="h-4 w-1/2" />
						<Skeleton className="h-4 w-5/6" />
						<div className="flex gap-[--spacing-sm] mt-[--spacing-sm]">
							<Skeleton className="size-10 rounded-[--radius-full]" />
							<div className="flex flex-col gap-[--spacing-xs] flex-1">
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
					<div className="flex flex-wrap gap-[--spacing-sm] items-center">
						<Kbd>⌘</Kbd>
						<Kbd>K</Kbd>
						<span className="text-[--text-label] text-[--color-muted-foreground]">or</span>
						<Kbd>Ctrl</Kbd>
						<Kbd>P</Kbd>
						<span className="text-[--text-label] text-[--color-muted-foreground]">to open palette</span>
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
						action={<Button color="primary" size="sm">Add item</Button>}
					/>
				</ThemePair>
			</Section>

			{/* ── Avatar ────────────────────────────────────────────────────────── */}
			<Section title="Avatar — image + initials fallback">
				<ThemePair>
					<div className="flex flex-wrap gap-[--spacing-md] items-center">
						{/* Sizes with initials fallback */}
						<Avatar alt="John Doe" name="John Doe" size="sm" />
						<Avatar alt="Alice Smith" name="Alice Smith" size="md" />
						<Avatar alt="Bob Wilson" name="Bob Wilson" size="lg" />
						<Avatar alt="Carol Martinez" name="Carol Martinez" size="xl" />
						{/* Image source */}
						<Avatar src="https://i.pravatar.cc/150?img=1" alt="User avatar" size="md" />
						{/* Single-word name */}
						<Avatar alt="Admin" name="Admin" size="md" />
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
			<Section title="Overlays — focus-trap, ESC, click-outside, focus-restore">
				<div className="flex flex-wrap gap-[--spacing-md]">
					<ModalDemo />
					<DialogDemo />
					<SheetDemo />
					<PopoverDemo />
				</div>
				<p className="mt-[--spacing-md] text-[--text-label] text-[--color-muted-foreground]">
					Each overlay: Tab cycles inside (focus-trapped), ESC closes, clicking backdrop closes, focus returns to trigger.
				</p>
			</Section>

			{/* ── Tooltip ───────────────────────────────────────────────────────── */}
			<Section title="Tooltip — hover/focus + ESC">
				<TooltipDemo />
			</Section>

			{/* ── Menu ──────────────────────────────────────────────────────────── */}
			<Section title="Menu / Dropdown — arrow-key nav + focus-trap">
				<div className="flex flex-wrap gap-[--spacing-md]">
					<MenuDemo />
					<MenuWithIconsDemo />
				</div>
			</Section>
		</main>
	);
}
