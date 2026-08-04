"use client";
import { Table, TableBody, TableColumn, TableHead, TableRow } from "@/components/table";
import type { TableSortDirection } from "@/components/table";
import * as React from "react";

// TableSortDemo: sub-componente client-only para el showcase — mantiene el estado de sorting
// localmente (useState) porque Table es 100% controlled-only (D-17) y nunca gestiona datos.

const ROWS = [
	{ name: "Carol Martinez", role: "Viewer" },
	{ name: "Alice Smith", role: "Admin" },
	{ name: "Bob Wilson", role: "Editor" },
];

export function TableSortDemo() {
	const [sortDirection, setSortDirection] = React.useState<TableSortDirection>(null);

	const rows = React.useMemo(() => {
		if (!sortDirection) return ROWS;
		const sorted = [...ROWS].sort((a, b) => a.name.localeCompare(b.name));
		return sortDirection === "asc" ? sorted : sorted.toReversed();
	}, [sortDirection]);

	function handleSortChange() {
		setSortDirection((prev) => (prev === "asc" ? "desc" : prev === "desc" ? null : "asc"));
	}

	return (
		<Table>
			<TableHead>
				<TableRow>
					<TableColumn sortDirection={sortDirection} onSortChange={handleSortChange}>
						Name
					</TableColumn>
					<TableColumn>Role</TableColumn>
				</TableRow>
			</TableHead>
			<TableBody>
				{rows.map((row) => (
					<TableRow key={row.name}>
						<TableColumn>{row.name}</TableColumn>
						<TableColumn>{row.role}</TableColumn>
					</TableRow>
				))}
			</TableBody>
		</Table>
	);
}
