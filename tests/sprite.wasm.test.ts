import { onReset } from "#gwen/actor";
import { onUpdate } from "#gwen/system";
import { afterEach, expect, it } from "vitest";
import { defineSheet, sprite } from "../src/index.js";
import type { Look, LookSubject, SpriteSheet } from "../src/index.js";
import { closeGames, openGame } from "./support/game.js";
import { drawn, resetVisual } from "./support/visual.js";

afterEach(async () => {
  resetVisual();
  await closeGames();
});

const knight = defineSheet({
  image: "/hero.png",
  frame: [20, 20],
  columns: 10,
  clips: {
    idle: { frames: [0, 1], fps: 6 },
    run: { frames: [2, 3], fps: 6 },
    jump: { frames: [4], fps: 6 },
  },
});
const loose: SpriteSheet = knight;
/** The part of the picture of a cell of `knight`. */
const cell = (n: number) => [n * 20, 0, 20, 20];

type Hero<State extends string> = {
  -readonly [K in keyof LookSubject<State>]: LookSubject<State>[K];
};

/** An actor drawn by `look`. It asks for a state with `next`: it changes in its own update. */
function hero<State extends string>(look: Look<State>, state: State, order?: number) {
  return () => {
    const self: Hero<State> = {
      state,
      facing: 1,
      w: 8,
      h: 8,
      ...(order === undefined ? {} : { order }),
    };
    const next: { state?: State; facing?: 1 | -1 } = {};
    look(self);
    onUpdate(() => void Object.assign(self, next));
    onReset(() => void Object.assign(self, { state, facing: 1 }));
    return next;
  };
}

it("the hero runs left: the run clip plays in the same step, and the picture is flipped", async () => {
  const { spawn, advance } = await openGame();
  const { api } = await spawn(hero(sprite(knight), "idle"));
  expect(drawn).toMatchObject([{ image: knight.image, frame: cell(0) }]);
  Object.assign(api, { state: "run", facing: -1 });
  await advance(1);
  expect(drawn).toMatchObject([{ frame: cell(2), flipX: true }]);
  await advance(10);
  expect(drawn).toMatchObject([{ frame: cell(3), flipX: true }]);
  api.facing = 1;
  await advance(1);
  expect(drawn).toMatchObject([{ frame: cell(3), flipX: false }]);
});

it("a hero that starts to the left is flipped before the first step", async () => {
  const { spawn } = await openGame();
  await spawn(() => sprite(knight)({ state: "idle", facing: -1, w: 8, h: 8 }));
  expect(drawn).toMatchObject([{ frame: cell(0), flipX: true }]);
});

it("sprite(sheet, { idle: ... }) gives another clip to a state, and a clip to a state with no clip", async () => {
  const { spawn, advance } = await openGame();
  const { api } = await spawn(
    hero<"idle" | "fall">(sprite(knight, { idle: "run", fall: "jump" }), "idle"),
  );
  expect(drawn).toMatchObject([{ frame: cell(2) }]);
  api.state = "fall";
  await advance(1);
  expect(drawn).toMatchObject([{ frame: cell(4) }]);
});

it("the order of the sheet wins, else the picture takes the order of the actor", async () => {
  const { spawn } = await openGame();
  await spawn(hero(sprite(knight), "idle"));
  await spawn(hero(sprite(knight), "idle", 5));
  await spawn(hero(sprite({ ...knight, order: 2 }), "idle", 5));
  expect(drawn.map(({ order }) => order)).toEqual([0, 5, 2]);
});

it("a hero that comes back from its pool shows its first state, not flipped", async () => {
  const { pool, advance } = await openGame();
  const heroes = await pool(hero(sprite(knight), "idle"));
  const next = heroes.acquire();
  Object.assign(next, { state: "run", facing: -1 });
  await advance(11);
  expect(drawn).toMatchObject([{ frame: cell(3), flipX: true }]);
  heroes.release();
  await advance(1);
  Object.assign(next, { state: "idle", facing: 1 });
  heroes.acquire();
  expect(drawn).toMatchObject([{ frame: cell(0), flipX: false }]);
  await advance(1);
  expect(drawn).toMatchObject([{ frame: cell(0), flipX: false }]);
});

it("a look tells its picture, so that a scene can load it", () => {
  expect(sprite(knight).images).toEqual([knight.image]);
});

it("a state with no clip, read when the game runs, is an error that names the clips", async () => {
  // `constructor` is a name of every object.
  for (const state of ["swim", "constructor"]) {
    const { spawn } = await openGame();
    await expect(spawn(hero(sprite(loose, { a: "idle" }), state))).rejects.toMatchObject({
      code: "SPRITE:CLIP_UNKNOWN",
      message: expect.stringMatching(new RegExp(`"${state}".*idle, run, jump`, "s")),
    });
  }
});

it("a state with no clip in the middle of a game is an error of the engine, and the picture stays", async () => {
  const { engine, spawn, advance } = await openGame();
  const errors: unknown[] = [];
  engine.hooks.hook("engine:error", (error) => void errors.push(error));
  const { api } = await spawn(hero<string>(sprite(loose), "run"));
  api.state = "swim";
  await advance(60);
  // One error, not one for each step: the engine stops an actor that throws.
  expect(errors).toMatchObject([{ cause: { code: "SPRITE:CLIP_UNKNOWN" } }]);
  expect(drawn).toMatchObject([{ frame: cell(2) }]);
});
