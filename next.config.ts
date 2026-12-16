import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // modelele, texturile si filmul se schimba rar: browserul le tine o saptamana, ca a doua runda sa porneasca imediat
  async headers() {
    const cache = [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }];
    return ["/models/:path*", "/textures/:path*", "/characters/:path*", "/film/:path*", "/locations/:path*", "/site/:path*"].map((source) => ({ source, headers: cache }));
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
