import type { GwenKit } from "@gwenjs/schema";
import { describe, expect, it } from "vitest";
import spriteModule from "../src/module.js";

/** What `setup` asked of the framework, as `<method> <argument>` lines. */
async function calls(): Promise<string[]> {
  const seen: string[] = [];
  const record =
    (method: string) =>
    (...args: unknown[]): void => {
      seen.push(`${method} ${JSON.stringify(args)}`);
    };
  const kit: GwenKit = {
    addPlugin: record("addPlugin"),
    addAutoImports: record("addAutoImports"),
    addVitePlugin: record("addVitePlugin"),
    addSourceTransform: record("addSourceTransform"),
    extendViteConfig: record("extendViteConfig"),
    hook: record("hook"),
    useFeature: record("useFeature"),
    options: {},
  };
  await spriteModule.setup({}, kit);
  return seen;
}

describe("module", () => {
  it("is named like the package and installs no engine plugin", async () => {
    expect(spriteModule.meta?.name).toBe("@gwenjs/sprite");
    expect((await calls()).filter((call) => !call.startsWith("addAutoImports"))).toEqual([]);
  });
});
