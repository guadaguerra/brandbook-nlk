"use client";
import { Button } from "@/components/button";
import { Dropdown, DropdownContent, DropdownGroup, DropdownItem, DropdownSeparator, DropdownTrigger } from "@/components/dropdown";
import { PopoverClose, PopoverContent, PopoverDescription, PopoverRoot, PopoverTitle, PopoverTrigger } from "@/components/popover";
import { Sheet, SheetCloseButton, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/sheet";
import { Layers, Navigation2 } from "lucide-react";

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
