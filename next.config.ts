import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // upload de e-books pelo painel do produtor
    serverActions: { bodySizeLimit: "50mb" },
  },
};

export default nextConfig;
