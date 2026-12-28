import { engineEntryAliases } from "@gwenjs/vite";
import { defineConfig } from "vitest/config";

/** The tests on a real engine, with the real WASM of core. */
export default defineConfig({
  // `#gwen/<x>` is an id of the build of a game: only Vite knows it.
  resolve: { alias: engineEntryAliases() },
  test: {
    environment: "node",
    include: ["tests/**/*.wasm.test.ts"],
  },
});
