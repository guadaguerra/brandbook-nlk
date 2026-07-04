"use client";
import { Button } from "@/components/button";
import { DialogClose, DialogCloseButton, DialogContent, DialogDescription, DialogRoot, DialogTitle, DialogTrigger } from "@/components/dialog";
import { Dropdown, DropdownContent, DropdownGroup, DropdownItem, DropdownSeparator, DropdownTrigger } from "@/components/dropdown";
import { PopoverClose, PopoverContent, PopoverDescription, PopoverRoot, PopoverTitle, PopoverTrigger } from "@/components/popover";
import { Sheet, SheetCloseButton, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/sheet";
import { Layers, Navigation2 } from "lucide-react";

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
