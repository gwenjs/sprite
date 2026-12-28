import { GwenContextError } from "#gwen/core";
import { afterEach, expect, it } from "vitest";
import { defineSheet, useSprite } from "../src/index.js";
import type { SpriteSheet } from "../src/index.js";
import { closeGames, openGame } from "./support/game.js";
import { drawn, resetVisual } from "./support/visual.js";

afterEach(async () => {
  resetVisual();
  await closeGames();
});

/** A game with one actor made by `setup`. */
async function open<Api>(setup: () => Api) {
  const game = await openGame();
  return { ...game, ...(await game.spawn(setup)) };
}

const knight = defineSheet({
  image: "/hero.png",
  frame: [20, 30],
  columns: 4,
  w: 40,
  order: 3,
  pixelated: true,
  clips: {
    run: { frames: [3, 4], fps: 6 },
    attack: { frames: [5, 9], fps: 6, once: true },
  },
});
/** The same sheet, for a game that read the names of its clips in a file. */
const loose: SpriteSheet = knight;

it("a sprite draws the cell of its clip: one part of the picture, in pixels of the file", async () => {
  const { advance } = await open(() => useSprite(knight, "run"));
  const look = { image: knight.image, w: 40, order: 3, pixelated: true };
  // Cell 3 ends the first line, cell 4 starts the second one. The renderer finds the height.
  expect(drawn).toEqual([{ ...look, frame: [60, 0, 20, 30] }]);
  await advance(10);
  expect(drawn).toEqual([{ ...look, frame: [0, 30, 20, 30] }]);
});

it("play() draws the new clip at once, and done tells the end of a clip that plays once", async () => {
  const { api, advance } = await open(() => useSprite(knight, "run"));
  api.play("attack");
  expect([api.clip, api.done, drawn[0]]).toMatchObject([
    "attack",
    false,
    { frame: [20, 30, 20, 30] },
  ]);
  await advance(60);
  expect([api.clip, api.done, drawn[0]]).toMatchObject([
    "attack",
    true,
    { frame: [20, 60, 20, 30] },
  ]);
});

it("set() changes the look, and the clip goes on", async () => {
  const { api, advance } = await open(() => useSprite(knight, "run"));
  api.set({ flipX: true, opacity: 0.5 });
  await advance(10);
  expect(drawn).toMatchObject([{ flipX: true, opacity: 0.5, frame: [0, 30, 20, 30] }]);
});

it("a sprite that comes back from its pool draws its first clip again, and does not undo set()", async () => {
  const { pool, advance } = await openGame();
  const knights = await pool(() => useSprite(knight, "run"));
  const sprite = knights.acquire();
  sprite.play("attack");
  sprite.set({ flipX: true });
  await advance(60);
  expect(drawn).toMatchObject([{ flipX: true, frame: [20, 60, 20, 30] }]);
  knights.release();
  await advance(1);
  knights.acquire();
  expect(drawn).toMatchObject([{ flipX: true, frame: [60, 0, 20, 30] }]);
});

it("a clip that is not in the sheet is an error that names the clips, and the clip that plays goes on", async () => {
  const { api, advance } = await open(() => useSprite(loose, "run"));
  const unknown = { code: "SPRITE:CLIP_UNKNOWN", message: expect.stringContaining("run, attack") };
  await advance(9);
  // `toString` is a name of every object.
  for (const name of ["swim", "toString"]) {
    expect(() => api.play(name)).toThrow(expect.objectContaining(unknown));
  }
  // The time of the clip is kept too: the next cell comes at the 10th step.
  await advance(1);
  expect([api.clip, drawn[0]]).toMatchObject(["run", { frame: [0, 30, 20, 30] }]);
});

it("useSprite with a first clip that is not in the sheet throws, and draws nothing", async () => {
  let thrown: unknown;
  await open(() => {
    try {
      useSprite(loose, "swim");
    } catch (error) {
      thrown = error;
    }
  });
  expect(thrown).toMatchObject({ code: "SPRITE:CLIP_UNKNOWN" });
  expect(drawn).toEqual([]);
});

it("useSprite outside an actor throws a GwenContextError, and draws nothing", () => {
  expect(() => useSprite(knight, "run")).toThrow(GwenContextError);
  expect(drawn).toEqual([]);
});
