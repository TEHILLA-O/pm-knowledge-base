import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["unpdf", "mammoth", "pg"],
  poweredByHeader: false,
};

export default nextConfig;
