/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ["pg", "exceljs", "bcryptjs"],
  experimental: {
    serverActions: { bodySizeLimit: "10mb" },
    staleTimes: { dynamic: 30, static: 180 },
  },
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: false },
};
export default nextConfig;
