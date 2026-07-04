import { Badge } from "@/components/badge";
import { Table, TableBody, TableColumn, TableHead, TableRow } from "@/components/table";
import { Section, ThemePair } from "./common";

const MOCK_USERS = [
	{ name: "Alice Smith", role: "Admin", status: "Active" },
	{ name: "Bob Wilson", role: "Editor", status: "Inactive" },
	{ name: "Carol Martinez", role: "Viewer", status: "Active" },
];

export type TableSectionProps = {};

export function TableSection({}: TableSectionProps) {
	return (
		<Section title="Table">
			<ThemePair>
				<Table>
					<TableHead>
						<TableRow>
							<TableColumn>Name</TableColumn>
							<TableColumn>Role</TableColumn>
							<TableColumn>Status</TableColumn>
						</TableRow>
					</TableHead>
					<TableBody>
						{MOCK_USERS.map((row) => (
							<TableRow key={row.name}>
								<TableColumn>{row.name}</TableColumn>
								<TableColumn>{row.role}</TableColumn>
								<TableColumn>
									<Badge color={row.status === "Active" ? "success" : "secondary"} variant="soft">
										{row.status}
									</Badge>
								</TableColumn>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</ThemePair>
		</Section>
	);
}
