import { notFound } from "next/navigation";
import { DocPage } from "../../doc-page";
import { FORM_DOCS } from "../../registry";

export function generateStaticParams() {
	return Object.keys(FORM_DOCS).map((slug) => ({ slug }));
}

export default async function FormDocPage({ params }: PageProps<"/ui/form/[slug]">) {
	const { slug } = await params;
	const entry = FORM_DOCS[slug];
	if (!entry) notFound();
	return <DocPage entry={entry} />;
}
