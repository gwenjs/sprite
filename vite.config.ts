import { resolve } from "node:path";
import { engineEntryAliases } from "@gwenjs/vite";
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";

export default defineConfig({
  plugins: [dts({ include: ["src"], entryRoot: "src" })],
  resolve: { alias: engineEntryAliases() },
  build: {
    lib: {
      entry: {
        index: resolve(import.meta.dirname, "src/index.ts"),
        module: resolve(import.meta.dirname, "src/module.ts"),
      },
      formats: ["es"],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
    rollupOptions: {
      // `#gwen/visual` stays an import: the build of the game links it to its renderer.
      external: [/^@gwenjs\//, "#gwen/visual"],
    },
  },
});
