import { defineConfig } from "vitest/config";
import { entryAliases } from "./tests/support/aliases.js";

export default defineConfig({
  resolve: { alias: entryAliases },
  define: { __GWEN_DEV__: "true" },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // The `*.wasm.test.ts` files have their own config: `pnpm test:wasm`.
    exclude: ["tests/**/*.wasm.test.ts"],
    typecheck: {
      enabled: true,
      include: ["tests/types/**/*.test-d.ts"],
      tsconfig: "tsconfig.test.json",
    },
  },
});
