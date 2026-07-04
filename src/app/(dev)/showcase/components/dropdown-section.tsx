import { Button } from "@/components/button";
import { Dropdown, DropdownContent, DropdownGroup, DropdownItem, DropdownTrigger } from "@/components/dropdown";
import { Section } from "./common";

export type DropdownSectionProps = {};

export function DropdownSection({}: DropdownSectionProps) {
	return (
		<Section title="Menu / Dropdown — arrow-key nav + focus-trap">
			<div className="flex flex-wrap gap-md">
				<Dropdown>
					<DropdownTrigger>
						<Button variant="soft">Primary Menu</Button>
					</DropdownTrigger>
					<DropdownContent>
						<DropdownGroup label="Project">
							<DropdownItem>New Project</DropdownItem>
							<DropdownItem>New Template</DropdownItem>
						</DropdownGroup>
						<DropdownGroup label="Edit">
							<DropdownItem>Edit</DropdownItem>
							<DropdownItem>Cut</DropdownItem>
							<DropdownItem>Paste</DropdownItem>
						</DropdownGroup>
						<DropdownItem>Delete</DropdownItem>
					</DropdownContent>
				</Dropdown>
			</div>
		</Section>
	);
}
