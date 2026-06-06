"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { CheckCircle, AlertCircle, AlertTriangle, Info, Loader2, Layers, Navigation2 } from "lucide-react";
import { useToast } from "@/modules/toast";
import { Button } from "@/components/button";
import { Link } from "@/components/link";
import { TabsRoot, TabsList, TabsTrigger, TabsIndicator, TabsPanel } from "@/components/tabs";
import { Pagination } from "@/components/pagination";
import { Modal, ModalTrigger, ModalContent, ModalTitle, ModalDescription } from "@/components/modal";
import { DialogRoot, DialogTrigger, DialogContent, DialogTitle, DialogDescription, DialogCloseButton, DialogClose } from "@/components/dialog";
import { Sheet, SheetTrigger, SheetContent, SheetTitle, SheetDescription, SheetCloseButton } from "@/components/sheet";
import { PopoverRoot, PopoverTrigger, PopoverContent, PopoverTitle, PopoverDescription, PopoverClose } from "@/components/popover";
import { TooltipProvider, TooltipRoot, TooltipTrigger, TooltipContent } from "@/components/tooltip";
import { MenuRoot, MenuTrigger, MenuContent, MenuItem, MenuSeparator, MenuGroup, MenuGroupLabel } from "@/components/menu";

// ─── Toast demos ──────────────────────────────────────────────────────────────

export function ToastSection() {
	const t = useTranslations("ui");
	const toast = useToast();

	function fireSuccess() {
		toast.success(t("toast.success"));
	}

	function fireError() {
		toast.error(t("toast.error"));
	}

	function fireWarning() {
		toast.warning(t("toast.warning"));
	}

	function fireInfo() {
		toast.info(t("toast.info"));
	}

	async function firePromise() {
		const fakeAsync = new Promise<string>((resolve) => setTimeout(() => resolve("done"), 2000));
		await toast.promise(fakeAsync, {
			loading: t("loading"),
			success: t("toast.success"),
			error: t("toast.error"),
		});
	}

	// Dispara 3 toasts seguidos para ver el apilado (stacked) y el expand-on-hover.
	function fireStack() {
		toast.info(t("toast.info"), { description: "Hover the stack to expand." });
		toast.success(t("toast.success"), { description: "Newest sits in front." });
		toast.warning(t("toast.warning"), { description: "Older ones peek behind." });
	}

	return (
		<div className="flex flex-col gap-sm">
			<div className="flex flex-wrap gap-sm">
				<Button onClick={fireSuccess} color="success" size="md" leadingIcon={<CheckCircle className="size-4" aria-hidden />}>
					Success
				</Button>
				<Button onClick={fireError} color="danger" size="md" leadingIcon={<AlertCircle className="size-4" aria-hidden />}>
					Error (sticky)
				</Button>
				<Button onClick={fireWarning} color="warning" size="md" leadingIcon={<AlertTriangle className="size-4" aria-hidden />}>
					Warning
				</Button>
				<Button onClick={fireInfo} color="primary" variant="outline" size="md" leadingIcon={<Info className="size-4" aria-hidden />}>
					Info
				</Button>
				<Button onClick={firePromise} color="secondary" variant="soft" size="md" leadingIcon={<Loader2 className="size-4" aria-hidden />}>
					Promise (2s)
				</Button>
				<Button onClick={fireStack} color="primary" variant="soft" size="md" leadingIcon={<Layers className="size-4" aria-hidden />}>
					Fire 3 (stack)
				</Button>
			</div>
			{/* Per-toast variant override: glass (default) / soft / solid */}
			<div className="flex flex-wrap items-center gap-sm">
				<span className="text-label text-muted-foreground">Variant:</span>
				<Button onClick={() => toast.success("Glass toast", { variant: "glass" })} color="success" variant="glass" size="sm">
					glass
				</Button>
				<Button onClick={() => toast.success("Soft toast", { variant: "soft" })} color="success" variant="soft" size="sm">
					soft
				</Button>
				<Button onClick={() => toast.success("Solid toast", { variant: "solid" })} color="success" variant="solid" size="sm">
					solid
				</Button>
			</div>
		</div>
	);
}

// ─── Button matrix ────────────────────────────────────────────────────────────

const VARIANTS = ["solid", "outline", "soft", "text", "glass"] as const;
const COLORS = ["primary", "secondary", "success", "warning", "danger", "info"] as const;
const SIZES = ["xs", "sm", "md", "lg", "xl"] as const;

export function ButtonMatrix() {
	const [loadingKey, setLoadingKey] = React.useState<string | null>(null);

	function handleLoadingClick(key: string) {
		setLoadingKey(key);
		setTimeout(() => setLoadingKey(null), 1500);
	}

	return (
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
					<Button
						loading={loadingKey === "primary-loading"}
						color="primary"
						onClick={() => handleLoadingClick("primary-loading")}
					>
						{loadingKey === "primary-loading" ? "Loading..." : "Click to load"}
					</Button>
					<Button
						loading={loadingKey === "danger-loading"}
						color="danger"
						variant="outline"
						onClick={() => handleLoadingClick("danger-loading")}
					>
						{loadingKey === "danger-loading" ? "Loading..." : "Danger load"}
					</Button>
				</div>
			</div>
		</div>
	);
}

// ─── Link matrix ──────────────────────────────────────────────────────────────

export function LinkMatrix() {
	return (
		<div className="space-y-md">
			{VARIANTS.map((variant) => (
				<div key={variant} className="flex flex-wrap gap-sm">
					{COLORS.map((color) => (
						<Link key={color} href="/" variant={variant} color={color} size="md">
							{color}
						</Link>
					))}
				</div>
			))}
		</div>
	);
}

// ─── Overlay demos ────────────────────────────────────────────────────────────

export function ModalDemo() {
	return (
		<Modal>
			<ModalTrigger render={<Button color="primary">Open Modal</Button>} />
			<ModalContent variant="glass">
				<ModalTitle>Modal title</ModalTitle>
				<ModalDescription>Focus is trapped. Tab cycles inside. ESC closes. Clicking backdrop closes. Focus restores to trigger on close.</ModalDescription>
				<div className="mt-md flex justify-end gap-sm">
					<DialogClose render={<Button variant="outline" color="secondary">Cancel</Button>} />
					<DialogClose render={<Button color="primary">Confirm</Button>} />
				</div>
			</ModalContent>
		</Modal>
	);
}

export function DialogDemo() {
	return (
		<DialogRoot>
			<DialogTrigger render={<Button color="secondary" variant="outline">Open Dialog</Button>} />
			<DialogContent>
				<DialogCloseButton />
				<DialogTitle>Dialog title</DialogTitle>
				<DialogDescription>Confirm/cancel layout. Focus trapped, ESC closes, backdrop closes, focus restored.</DialogDescription>
				<div className="mt-md flex justify-end gap-sm">
					<DialogClose render={<Button variant="outline" color="secondary">Cancel</Button>} />
					<DialogClose render={<Button color="danger">Delete</Button>} />
				</div>
			</DialogContent>
		</DialogRoot>
	);
}

export function SheetDemo() {
	return (
		<Sheet>
			<SheetTrigger render={<Button color="secondary" variant="soft">Open Sheet (right)</Button>} />
			<SheetContent side="right" variant="soft">
				<SheetCloseButton />
				<SheetTitle>Sheet title</SheetTitle>
				<SheetDescription>Edge-anchored panel. Focus trapped. ESC and backdrop close it. Focus restored on close.</SheetDescription>
			</SheetContent>
		</Sheet>
	);
}

export function PopoverDemo() {
	return (
		<PopoverRoot>
			<PopoverTrigger render={<Button color="secondary" variant="outline">Open Popover</Button>} />
			<PopoverContent variant="glass">
				<PopoverClose className="absolute top-xs right-xs" />
				<PopoverTitle>Popover title</PopoverTitle>
				<PopoverDescription>Anchored to the trigger. ESC and click-outside close it.</PopoverDescription>
			</PopoverContent>
		</PopoverRoot>
	);
}

export function TooltipDemo() {
	return (
		<TooltipProvider>
			<div className="flex flex-wrap gap-md">
				<TooltipRoot>
					<TooltipTrigger render={<Button color="primary" variant="text">Hover/focus me</Button>} />
					<TooltipContent>This is a tooltip. ESC closes it.</TooltipContent>
				</TooltipRoot>
				<TooltipRoot>
					<TooltipTrigger render={<Button color="secondary" variant="text">Another tooltip</Button>} />
					<TooltipContent variant="soft">Tooltip with shared delay group from TooltipProvider.</TooltipContent>
				</TooltipRoot>
			</div>
		</TooltipProvider>
	);
}

export function MenuDemo() {
	return (
		<MenuRoot>
			<MenuTrigger render={<Button color="secondary" variant="outline">Open Menu</Button>} />
			<MenuContent>
				<MenuGroup>
					<MenuGroupLabel>Actions</MenuGroupLabel>
					<MenuItem>Edit</MenuItem>
					<MenuItem>Duplicate</MenuItem>
				</MenuGroup>
				<MenuSeparator />
				<MenuGroup>
					<MenuItem className="color-danger text-(--ui-text)">Delete</MenuItem>
				</MenuGroup>
			</MenuContent>
		</MenuRoot>
	);
}

export function MenuWithIconsDemo() {
	return (
		<MenuRoot>
			<MenuTrigger render={<Button color="primary" variant="soft">Menu with icons</Button>} />
			<MenuContent variant="glass">
				<MenuGroup>
					<MenuGroupLabel>File</MenuGroupLabel>
					<MenuItem>
						<Layers className="size-4 mr-2xs" aria-hidden />
						New project
					</MenuItem>
					<MenuItem>
						<Navigation2 className="size-4 mr-2xs" aria-hidden />
						Open recent
					</MenuItem>
				</MenuGroup>
				<MenuSeparator />
				<MenuItem className="color-danger text-(--ui-text)">Delete project</MenuItem>
			</MenuContent>
		</MenuRoot>
	);
}

// ─── Tabs demo ────────────────────────────────────────────────────────────────

export function TabsDemo() {
	return (
		<TabsRoot defaultValue="tab1">
			<TabsList>
				<TabsTrigger value="tab1">Overview</TabsTrigger>
				<TabsTrigger value="tab2">Details</TabsTrigger>
				<TabsTrigger value="tab3" disabled>Disabled</TabsTrigger>
				<TabsIndicator />
			</TabsList>
			<TabsPanel value="tab1">
				<p className="text-body text-muted-foreground">Tab 1 content — active indicator underline uses accent.</p>
			</TabsPanel>
			<TabsPanel value="tab2">
				<p className="text-body text-muted-foreground">Tab 2 content — arrow keys navigate between tabs.</p>
			</TabsPanel>
			<TabsPanel value="tab3">
				<p className="text-body text-muted-foreground">Tab 3 (unreachable — disabled).</p>
			</TabsPanel>
		</TabsRoot>
	);
}

// ─── Pagination demo ──────────────────────────────────────────────────────────

export function PaginationDemo() {
	const [page, setPage] = React.useState(3);
	return (
		<div className="flex flex-col gap-sm">
			<p className="text-label text-muted-foreground">Current page: {page} / 10</p>
			<Pagination page={page} totalPages={10} onPageChange={setPage} />
		</div>
	);
}
