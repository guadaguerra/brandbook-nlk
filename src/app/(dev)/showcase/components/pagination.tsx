"use client";
import { Pagination } from "@/components/pagination";
import { useState } from "react";
import { Section, ThemePair } from "./common";

export type PaginationSectionProps = {};

export function PaginationSection({}: PaginationSectionProps) {
	const [page, setPage] = useState(3);

	return (
		<Section title="Pagination — current page accent">
			<ThemePair>
				<div className="flex flex-col gap-sm">
					<p className="text-label text-muted-foreground">Current page: {page} / 10</p>
					<Pagination page={page} totalPages={10} onPageChange={setPage} />
				</div>
			</ThemePair>
		</Section>
	);
}
