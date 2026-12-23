import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Some tests load 200,000 rows into Postgres, which can take a few seconds.
  test: { testTimeout: 30_000, hookTimeout: 30_000 },
  resolve: {
    alias: {
      "@": path.join(import.meta.dirname, "src"),
      // Only there to stop server code from reaching the browser.
      "server-only": path.join(
        import.meta.dirname,
        "node_modules/server-only/empty.js",
      ),
    },
  },
});
