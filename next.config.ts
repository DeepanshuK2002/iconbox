import type { NextConfig } from "next";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  // Fully static: `next build` emits `out/`, deployable on any static host
  // (GitHub Pages, Netlify, Vercel, a bucket).
  output: "export",
  images: { unoptimized: true },
  // Project pages live under https://<user>.github.io/<repo>/, set at build
  // time by the deploy workflow. Empty locally and on custom domains.
  basePath: basePath || undefined,
  // /install/ exports as install/index.html, which GitHub Pages serves at both
  // /install and /install/.
  trailingSlash: true,
};

export default nextConfig;
