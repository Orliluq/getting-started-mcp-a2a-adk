import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: [
    "3000-cs-a17315e7-2b0f-4db2-b0d7-385456b6dcac.cs-us-east1-vpcf.cloudshell.dev",
  ],
  output: "standalone",
};

export default nextConfig;
