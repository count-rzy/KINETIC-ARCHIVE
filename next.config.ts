import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  reactStrictMode: true,
  experimental: { optimizePackageImports: ["@react-three/drei"], cpus: 4 },
};
export default nextConfig;
