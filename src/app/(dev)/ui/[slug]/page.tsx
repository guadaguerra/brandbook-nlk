import { notFound } from "next/navigation";
import { DocPage } from "../doc-page";
import { COMPONENT_DOCS } from "../registry";

export function generateStaticParams() {
	return Object.keys(COMPONENT_DOCS).map((slug) => ({ slug }));
}

export default async function ComponentDocPage({ params }: PageProps<"/ui/[slug]">) {
	const { slug } = await params;
	const entry = COMPONENT_DOCS[slug];
	if (!entry) notFound();
	return <DocPage entry={entry} />;
}
