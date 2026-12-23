import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  // The Docker image runs a self-contained server. `pnpm start` can't use one.
  output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
  // Pixel art must reach the screen exactly as drawn.
  images: { unoptimized: true },
  turbopack: { root: path.join(import.meta.dirname) },
};

export default config;
