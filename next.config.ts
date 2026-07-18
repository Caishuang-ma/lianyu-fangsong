import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // SQLite native module must be external — handled by standalone output
  serverExternalPackages: ["@prisma/client"],
};

export default nextConfig;
