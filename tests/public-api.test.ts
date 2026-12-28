import { checkSnapshot } from "@gwenjs/plugin-conformance";
import { expect, it } from "vitest";
import { root } from "./support/repo.js";

// Reads `dist`: run `pnpm build` first.
it("the built names match public-api.snap.json", async () => {
  const report = await checkSnapshot(root);
  expect(report.findings.map((finding) => `${finding.code} ${finding.message}`)).toEqual([]);
});
