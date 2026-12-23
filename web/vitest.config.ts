import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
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
