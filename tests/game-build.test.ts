// A real production build of a game that lists the module. It reads `dist`: run `pnpm build` first.
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gwen } from "@gwenjs/vite";
import { build } from "vite";
import { afterAll, beforeAll, expect, it } from "vitest";
import { root } from "./support/repo.js";

let games = "";
beforeAll(() => {
  // Inside the repository: the game finds the framework in its node_modules.
  games = mkdtempSync(path.join(root, ".games-"));
});
afterAll(() => {
  rmSync(games, { recursive: true, force: true });
});

/** The JavaScript of a game that lists `modules`, and whose actor runs `code`. */
async function bundle(name: string, code: string, modules = "sprite(), renderer"): Promise<string> {
  const dir = path.join(games, name);
  const files = {
    "package.json": `{ "name": "fixture-${name}", "private": true, "type": "module" }`,
    "index.html": `<script type="module" src="/@gwenjs/gwen-entry"></script>`,
    "gwen.config.ts": `import sprite from "@gwenjs/sprite/module";
import { defineGwenModule } from "@gwenjs/kit/module";
const renderer = defineGwenModule({ meta: { name: "fixture-renderer" }, implements: { visual: "/src/visual.ts" }, setup() {} });
export default { modules: [${modules}], engine: { variant: "light", maxEntities: 64 } };`,
    "src/visual.ts": `const view = (look) => ({ set: (change) => console.log("drawn-by-the-fixture", look, change) });
export { view as useBox, view as useImage };
export const preloadImage = async () => {};`,
    "src/plugins/game.ts": `import { definePlugin } from "@gwenjs/kit/plugin";
import { Hero } from "../actors/Hero";
export default definePlugin(() => ({ name: "fixture:game", setup: (engine) => engine.use(Hero.plugin) }));`,
    "src/actors/Hero.ts": `import { defineActor } from "@gwenjs/core/actor";
const knight = defineSheet({ image: "/hero-of-the-test.png", frame: [20, 20], columns: 4, clips: { idle: { frames: [0] } } });
export const look = sprite(knight);
export const crate = image("/crate-of-the-test.png");
export const door = box({ color: "#0d0d0e" });
export const Hero = defineActor("Hero", () => { ${code} return {}; });`,
  };
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    writeFileSync(path.join(dir, file), text);
  }
  mkdirSync(path.join(dir, "node_modules/@gwenjs"), { recursive: true });
  symlinkSync(root, path.join(dir, "node_modules/@gwenjs/sprite"), "dir");
  const result = await build({
    root: dir,
    configFile: false,
    logLevel: "silent",
    plugins: [gwen()],
    build: { write: false },
  });
  const outputs = Array.isArray(result) ? result : "output" in result ? [result] : [];
  return outputs
    .flatMap(({ output }) => output.map((file) => (file.type === "chunk" ? file.code : "")))
    .join("\n");
}

it("a game calls defineSheet with no import, once the module is listed", async () => {
  const code = await bundle("used", "console.log(knight.image.key);");
  // The sheet is in the game, and the call is linked to the package: no unknown name is left.
  expect({
    sheet: code.includes("/hero-of-the-test.png"),
    unknownName: code.includes("defineSheet"),
  }).toEqual({ sheet: true, unknownName: false });
}, 60_000);

it("the build links useSprite to the renderer that the game lists", async () => {
  const code = await bundle("drawn", 'useSprite(knight, "idle");');
  expect({
    renderer: code.includes("drawn-by-the-fixture"),
    unknownName: code.includes("useSprite"),
    entry: code.includes("#gwen/visual"),
  }).toEqual({ renderer: true, unknownName: false, entry: false });
}, 60_000);

it("a game that lists no renderer does not build: the error names #gwen/visual, and says what to do", async () => {
  await expect(bundle("alone", "console.log(knight.image.key);", "sprite()")).rejects.toMatchObject(
    {
      errors: [
        {
          pluginCode: "VITE:CONTRACT_ENTRY_MISSING",
          message: expect.stringMatching(
            /"#gwen\/visual"[^\n]* has no implementation\. List in "modules" of gwen\.config\.ts/,
          ),
        },
      ],
    },
  );
}, 60_000);

it("a game that calls preloadLooks keeps the preload of the scenes of core", async () => {
  const code = await bundle("preload", "globalThis.load = () => preloadLooks([look]);");
  // Core drops the preload when the build sees no call of it, and `onPreload` then throws.
  expect({
    unknownName: code.includes("preloadLooks"),
    registers: code.includes("onPreloadCbs.push("),
    featureOff: code.includes("scenePreload"),
  }).toEqual({ unknownName: false, registers: true, featureOff: false });
}, 60_000);

it("a sheet and the looks that nobody uses are not in the game", async () => {
  const code = await bundle("unused", "");
  expect({
    game: code.includes("fixture:game"),
    sheet: code.includes("/hero-of-the-test.png"),
    image: code.includes("/crate-of-the-test.png"),
    box: code.includes("#0d0d0e"),
  }).toEqual({ game: true, sheet: false, image: false, box: false });
}, 60_000);
