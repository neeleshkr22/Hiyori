import type { NextConfig } from "next";
const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  serverExternalPackages: ["express", "@prisma/adapter-pg", "pg", "web-push"],
  turbopack: { root: process.cwd() },
};
export default config;
