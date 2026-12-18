import type { NextConfig } from "next";

// GitHub Pages serves project sites under /<repo-name>. The deploy
// workflow sets NEXT_PUBLIC_BASE_PATH (e.g. "/newspulse"); locally it's "".
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  poweredByHeader: false,
};

export default nextConfig;
