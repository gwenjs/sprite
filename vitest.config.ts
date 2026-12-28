import { defineConfig } from "vitest/config";

export default defineConfig({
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
