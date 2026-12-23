// Starts the judge. Vite loads the app's TypeScript, so both share one set of checks.
import path from "node:path";
import { runnerImport } from "vite";

const root = import.meta.dirname;
const isChild = process.argv[2] === "--child";

const { module } = await runnerImport(
  // From the root and with forward slashes, so it also works on Windows.
  `/src/features/judge/${isChild ? "child" : "main"}.ts`,
  {
    root,
    configFile: false,
    logLevel: "error",
    resolve: {
      alias: {
        "@": path.join(root, "src"),
        // Only there to stop server code from reaching the browser.
        "server-only": path.join(root, "node_modules/server-only/empty.js"),
      },
    },
  },
);

if (!isChild) process.exitCode = await module.main(process.argv.slice(2));
