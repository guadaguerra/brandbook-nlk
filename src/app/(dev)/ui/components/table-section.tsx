import { Chip } from "@/components/chip";
import { Table, TableBody, TableColumn, TableEmpty, TableHead, TableRow } from "@/components/table";
import { Example, Section } from "./common";
import { TableSortDemo } from "./table-sort-demo";

const MOCK_USERS = [
	{ name: "Alice Smith", role: "Admin", status: "Active" },
	{ name: "Bob Wilson", role: "Editor", status: "Inactive" },
	{ name: "Carol Martinez", role: "Viewer", status: "Active" },
];

const STICKY_ROWS = Array.from({ length: 12 }, (_, index) => ({ name: `Row ${index + 1}`, role: index % 2 === 0 ? "Admin" : "Viewer" }));

export type TableSectionProps = {};

export function TableSection({}: TableSectionProps) {
	return (
		<Section title="Table">
			<Example title="Theme — light vs dark" description="La misma tabla renderizada lado a lado bajo data-theme light y dark para comparar sus tokens de superficie.">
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
									<Chip color={row.status === "Active" ? "success" : "secondary"} variant="soft">
										{row.status}
									</Chip>
								</TableColumn>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</Example>

			<Example title="Sorting (D-17 controlled-only)" description="TableColumn expone sortDirection/onSortChange/aria-sort/scope=col; el estado vive 100% en el consumidor (click en el th de Name para ciclar asc → desc → sin orden).">
				<TableSortDemo />
			</Example>

			<Example title="TableEmpty — vacío y loading" description="Fila dedicada para el estado vacío/loading de TableBody, activada condicionalmente por el consumidor según su dataset.">
				<div className="space-y-md">
					<Table>
						<TableHead>
							<TableRow>
								<TableColumn>Name</TableColumn>
								<TableColumn>Role</TableColumn>
							</TableRow>
						</TableHead>
						<TableBody>
							<TableEmpty>No hay resultados.</TableEmpty>
						</TableBody>
					</Table>
					<Table>
						<TableHead>
							<TableRow>
								<TableColumn>Name</TableColumn>
								<TableColumn>Role</TableColumn>
							</TableRow>
						</TableHead>
						<TableBody>
							<TableEmpty loading />
						</TableBody>
					</Table>
				</div>
			</Example>

			<Example title="Sticky header" description="TableHead sticky=true queda fijo al scrollear una tabla larga dentro del contenedor overflow-x-auto de Table.">
				<div className="max-h-64 overflow-y-auto">
					<Table>
						<TableHead sticky>
							<TableRow>
								<TableColumn>Name</TableColumn>
								<TableColumn>Role</TableColumn>
							</TableRow>
						</TableHead>
						<TableBody>
							{STICKY_ROWS.map((row) => (
								<TableRow key={row.name}>
									<TableColumn>{row.name}</TableColumn>
									<TableColumn>{row.role}</TableColumn>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</div>
			</Example>
		</Section>
	);
}
