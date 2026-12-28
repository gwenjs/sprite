import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect } from "vitest";

export const root = path.resolve(import.meta.dirname, "../..");

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Asserts the file exists first, so an absent file is an assertion failure, not an ENOENT. */
export function readText(file: string): string {
  expect(existsSync(path.join(root, file)), `${file} exists`).toBe(true);
  return readFileSync(path.join(root, file), "utf8");
}

/** The parsed JSON of a file of the repository, as a record. */
export function readJson(file: string): Record<string, unknown> {
  const parsed: unknown = JSON.parse(readText(file));
  expect(isRecord(parsed), `${file} is a JSON object`).toBe(true);
  return isRecord(parsed) ? parsed : {};
}

/** Every `.ts` file under `dir`, relative to the root of the repository. */
export function sources(dir: string): string[] {
  expect(existsSync(path.join(root, dir)), `${dir} exists`).toBe(true);
  return readdirSync(path.join(root, dir), { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".ts"))
    .map((file) => `${dir}/${file.split(path.sep).join("/")}`);
}
