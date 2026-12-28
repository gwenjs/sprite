import { defineConfig } from "vitest/config";
import { entryAliases } from "./tests/support/aliases.js";

/** The tests on a real engine, with the real WASM of core. */
export default defineConfig({
  // `#gwen/<x>` is an id of the build of a game: only Vite knows it.
  resolve: { alias: entryAliases },
  define: { __GWEN_DEV__: "true" },
  test: {
    environment: "node",
    include: ["tests/**/*.wasm.test.ts"],
  },
});
