"use client";
import { Button } from "@/components/button";
import { DialogClose, DialogCloseButton, DialogContent, DialogDescription, DialogRoot, DialogTitle, DialogTrigger } from "@/components/dialog";
import { Dropdown, DropdownContent, DropdownGroup, DropdownItem, DropdownSeparator, DropdownTrigger } from "@/components/dropdown";
import { Pagination } from "@/components/pagination";
import { PopoverClose, PopoverContent, PopoverDescription, PopoverRoot, PopoverTitle, PopoverTrigger } from "@/components/popover";
import { Sheet, SheetCloseButton, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/sheet";
import { TabsIndicator, TabsList, TabsPanel, TabsRoot, TabsTrigger } from "@/components/tabs";
import { TooltipContent, TooltipProvider, TooltipRoot, TooltipTrigger } from "@/components/tooltip";
import { Layers, Navigation2 } from "lucide-react";
import * as React from "react";

// El cuerpo largo evidencia el ancho real del panel: renderiza con ancho horizontal,
// NO colapsado a una columna vertical de min-content.
export function DialogDemo() {
	return (
		<DialogRoot>
			<DialogTrigger
				render={
					<Button color="secondary" variant="outline">
						Open Dialog
					</Button>
				}
			/>
			<DialogContent>
				<DialogCloseButton />
				<DialogTitle>Dialog title</DialogTitle>
				<DialogDescription>
					Confirm/cancel layout. Focus is trapped, ESC closes, the backdrop closes, and focus is restored on close. The body text spans multiple lines to demonstrate the
					panel keeps its horizontal width — the width-collapse bug is fixed.
				</DialogDescription>
				<div className="mt-md flex justify-end gap-sm">
					<DialogClose
						render={
							<Button variant="outline" color="secondary">
								Cancel
							</Button>
						}
					/>
					<DialogClose render={<Button color="danger">Delete</Button>} />
				</div>
			</DialogContent>
		</DialogRoot>
	);
}

// Outline overlay variant demo (Task 1/4): superficie opaca con borde marcado.
export function DialogOutlineDemo() {
	return (
		<DialogRoot>
			<DialogTrigger
				render={
					<Button color="secondary" variant="text">
						Dialog (outline variant)
					</Button>
				}
			/>
			<DialogContent variant="outline">
				<DialogCloseButton />
				<DialogTitle>Outline dialog</DialogTitle>
				<DialogDescription>
					This dialog uses the outline overlay variant: an opaque popover surface with a marked border, readable in both light and dark themes.
				</DialogDescription>
				<div className="mt-md flex justify-end gap-sm">
					<DialogClose render={<Button color="primary">Got it</Button>} />
				</div>
			</DialogContent>
		</DialogRoot>
	);
}

export function SheetDemo() {
	return (
		<Sheet>
			<SheetTrigger
				render={
					<Button color="secondary" variant="soft">
						Open Sheet (right)
					</Button>
				}
			/>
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
			<PopoverTrigger
				render={
					<Button color="secondary" variant="outline">
						Open Popover
					</Button>
				}
			/>
			<PopoverContent variant="glass">
				<PopoverClose className="absolute top-xs right-xs" />
				<PopoverTitle>Popover title</PopoverTitle>
				<PopoverDescription>Anchored to the trigger. ESC and click-outside close it.</PopoverDescription>
			</PopoverContent>
		</PopoverRoot>
	);
}

export function PopoverOutlineDemo() {
	return (
		<PopoverRoot>
			<PopoverTrigger
				render={
					<Button color="secondary" variant="text">
						Popover (outline)
					</Button>
				}
			/>
			<PopoverContent variant="outline">
				<PopoverClose className="absolute top-xs right-xs" />
				<PopoverTitle>Outline popover</PopoverTitle>
				<PopoverDescription>Outline overlay variant — opaque surface with a marked border.</PopoverDescription>
			</PopoverContent>
		</PopoverRoot>
	);
}

// El texto multi-palabra confirma el fix de width-collapse: la burbuja renderiza horizontal con su contenido legible.
export function TooltipDemo() {
	return (
		<TooltipProvider>
			<div className="flex flex-wrap gap-md">
				<TooltipRoot>
					<TooltipTrigger
						render={
							<Button color="primary" variant="text">
								Hover/focus me
							</Button>
						}
					/>
					<TooltipContent>This is a tooltip with several words so it renders as a horizontal bubble. ESC closes it.</TooltipContent>
				</TooltipRoot>
				<TooltipRoot>
					<TooltipTrigger
						render={
							<Button color="secondary" variant="text">
								Soft tooltip
							</Button>
						}
					/>
					<TooltipContent variant="soft">Tooltip with shared delay group from TooltipProvider.</TooltipContent>
				</TooltipRoot>
				<TooltipRoot>
					<TooltipTrigger
						render={
							<Button color="secondary" variant="text">
								Outline tooltip
							</Button>
						}
					/>
					<TooltipContent arrowPadding={4} variant="outline">
						Outline tooltip surface — opaque popover with a border.
					</TooltipContent>
				</TooltipRoot>
			</div>
		</TooltipProvider>
	);
}

export function DropdownDemo() {
	return (
		<Dropdown>
			<DropdownTrigger
				render={
					<Button color="secondary" variant="outline">
						Open Menu
					</Button>
				}
			/>
			<DropdownContent>
				<DropdownGroup label="Actions">
					<DropdownItem>Edit</DropdownItem>
					<DropdownItem>Duplicate</DropdownItem>
				</DropdownGroup>
				<DropdownSeparator />
				<DropdownGroup>
					<DropdownItem className="color-danger text-(--ui-text)">Delete</DropdownItem>
				</DropdownGroup>
			</DropdownContent>
		</Dropdown>
	);
}

export function DropdownWithIconsDemo() {
	return (
		<Dropdown>
			<DropdownTrigger
				render={
					<Button color="primary" variant="soft">
						Menu with icons
					</Button>
				}
			/>
			<DropdownContent variant="glass">
				<DropdownGroup label="File">
					<DropdownItem>
						<Layers className="size-4 mr-2xs" aria-hidden />
						New project
					</DropdownItem>
					<DropdownItem>
						<Navigation2 className="size-4 mr-2xs" aria-hidden />
						Open recent
					</DropdownItem>
				</DropdownGroup>
				<DropdownSeparator />
				<DropdownItem className="color-danger text-(--ui-text)">Delete project</DropdownItem>
			</DropdownContent>
		</Dropdown>
	);
}

// ─── Tabs demo ────────────────────────────────────────────────────────────────

export function TabsDemo() {
	return (
		<TabsRoot defaultValue="tab1">
			<TabsList>
				<TabsTrigger value="tab1">Overview</TabsTrigger>
				<TabsTrigger value="tab2">Details</TabsTrigger>
				<TabsTrigger value="tab3" disabled>
					Disabled
				</TabsTrigger>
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
