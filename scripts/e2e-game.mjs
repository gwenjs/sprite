/**
 * Installs this package, packed, in a copy of fixtures/hero outside the repository, builds the game with
 * one renderer and serves it: `<html | three> <folder> <port>`. Run `pnpm build` first.
 * pnpm reads the `.npmrc` of this repository: the stack harness writes the address of its registry there.
 */
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  cpSync,
  existsSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { preview } from "vite";

const [renderer, folder, port] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, "..");
const run = (command, args, cwd) => execFileSync(command, args, { cwd, stdio: "inherit" });
const read = (file) => JSON.parse(readFileSync(file, "utf8"));

cpSync(path.join(root, "fixtures/hero"), folder, { recursive: true });
writeFileSync(
  path.join(folder, "renderer.ts"),
  `export { default } from "@gwenjs/renderer-${renderer}/module";\n`,
);
if (existsSync(path.join(root, ".npmrc")))
  copyFileSync(path.join(root, ".npmrc"), path.join(folder, ".npmrc"));
run("pnpm", ["pack", "--pack-destination", folder], root);
const tarball = readdirSync(folder).find((file) => file.endsWith(".tgz"));

// What the author of the game installs, at the versions of this repository.
const { devDependencies } = read(path.join(root, "package.json"));
const names = ["app", "core", "kit", "schema", "vite"].map((name) => `@gwenjs/${name}`);
const own = read(path.join(folder, "package.json"));
const dependencies = {
  ...own.dependencies,
  "@gwenjs/sprite": `file:./${tarball}`,
  ...Object.fromEntries(
    [...names, "typescript", "vite"].map((name) => [name, devDependencies[name]]),
  ),
};
writeFileSync(path.join(folder, "package.json"), JSON.stringify({ ...own, dependencies }, null, 2));
run("pnpm", ["install", "--ignore-workspace", "--no-frozen-lockfile"], folder);
run("pnpm", ["build"], folder);
run("pnpm", ["typecheck"], folder);

const server = await preview({
  root: folder,
  configFile: false,
  preview: { host: "127.0.0.1", port: Number(port), strictPort: true },
});
server.printUrls();
