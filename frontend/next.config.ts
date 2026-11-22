import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export", // static files for Firebase Hosting (no server needed)
  trailingSlash: true,
  /* config options here */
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
