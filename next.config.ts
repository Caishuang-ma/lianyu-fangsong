import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // SQLite native module must be external in edge/serverless — not an issue for nodejs runtime
};

export default nextConfig;
