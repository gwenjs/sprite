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

/** The JavaScript of a game whose system file ends with `code`. */
async function bundle(name: string, code: string): Promise<string> {
  const dir = path.join(games, name);
  const files = {
    "package.json": `{ "name": "fixture-${name}", "private": true, "type": "module" }`,
    "index.html": `<script type="module" src="/@gwenjs/gwen-entry"></script>`,
    "gwen.config.ts": `import sprite from "@gwenjs/sprite/module";
export default { modules: [sprite()], engine: { variant: "light", maxEntities: 64 } };`,
    "src/plugins/game.ts": `import { definePlugin } from "@gwenjs/kit/plugin";
import { Game } from "../systems/Game";
export default definePlugin(() => ({ name: "fixture:game", setup: (engine) => engine.use(Game()) }));`,
    "src/systems/Game.ts": `import { defineSystem } from "@gwenjs/core/system";
const knight = defineSheet({ image: "/hero-of-the-test.png", frame: [20, 20], columns: 4, clips: { idle: { frames: [0] } } });
export const Game = defineSystem("Game", () => { ${code} });`,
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

it("a sheet that nobody uses is not in the game", async () => {
  const code = await bundle("unused", "");
  expect({
    game: code.includes("fixture:game"),
    sheet: code.includes("/hero-of-the-test.png"),
  }).toEqual({ game: true, sheet: false });
}, 60_000);
