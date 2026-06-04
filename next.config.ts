import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/modules/intl/request.ts");

const nextConfig: NextConfig = {
	reactCompiler: true,
	typedRoutes: true,
};

export default withNextIntl(nextConfig);
