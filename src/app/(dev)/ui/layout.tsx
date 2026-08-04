import { DocsShell } from "./docs-shell";

export default function UILayout({ children }: LayoutProps<"/ui">) {
	return <DocsShell>{children}</DocsShell>;
}
