import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

const root = path.resolve(import.meta.dirname, "../..");
/** The same game and the same tests on each of them. This package does not know their names. */
const RENDERERS = ["html", "three"].map((name, i) => ({ name, port: 4210 + i }));

// Outside the repository: there, a package that the game does not install is really absent.
// The process that made the games removes them, even when one does not build.
const inWorker = process.env["TEST_WORKER_INDEX"] !== undefined;
const games = inWorker ? "" : mkdtempSync(path.join(tmpdir(), "sprite-games-"));
if (!inWorker) process.once("exit", () => rmSync(games, { recursive: true, force: true }));

export default defineConfig({
  testDir: ".",
  testMatch: "*.pw.ts",
  outputDir: path.join(root, "test-results"),
  forbidOnly: process.env["CI"] !== undefined,
  retries: 0,
  workers: 1,
  reporter: [["list"]],
  use: {
    ...devices["Desktop Chrome"],
    viewport: { width: 480, height: 320 },
    trace: "retain-on-failure",
  },
  projects: RENDERERS.map(({ name, port }) => ({
    name,
    use: { baseURL: `http://127.0.0.1:${port}` },
  })),
  webServer: RENDERERS.map(({ name, port }) => ({
    command: `node scripts/e2e-game.mjs ${name} ${path.join(games, name)} ${port}`,
    cwd: root,
    url: `http://127.0.0.1:${port}/`,
    timeout: 120_000,
    reuseExistingServer: false,
    stdout: "pipe" as const,
  })),
});
