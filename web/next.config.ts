import path from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  // Pixel art must reach the screen exactly as drawn.
  images: { unoptimized: true },
  turbopack: { root: path.join(import.meta.dirname) },
};

export default config;
