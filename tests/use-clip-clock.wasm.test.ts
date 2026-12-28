import { GwenContextError } from "#gwen/core";
import { defineSystem } from "#gwen/system";
import { afterEach, expect, it } from "vitest";
import { useClipClock } from "../src/use-clip-clock.js";
import { closeGames, openGame } from "./support/game.js";

afterEach(closeGames);

const clips = {
  run: { frames: [2, 3, 4, 5], fps: 6 },
  attack: { frames: [6, 7], fps: 6, once: true },
};

/** A game with one actor that plays `first`, and the cells it was told to draw. */
async function open(first: keyof typeof clips = "run") {
  const game = await openGame();
  const drawn: number[] = [];
  const actor = await game.spawn(() => useClipClock(clips, first, (cell) => drawn.push(cell)));
  return { ...game, ...actor, clock: actor.api, drawn };
}

it("a clip plays in game time: half speed at time scale 0.5, stopped at 0, then it goes on", async () => {
  const { engine, advance, drawn, clock } = await open();
  expect(clock.cell).toBe(2);
  await advance(9);
  expect(drawn).toEqual([]);
  await advance(1);
  expect(drawn).toEqual([3]);
  engine.timeScale = 0.5;
  await advance(19);
  expect(drawn).toEqual([3]);
  await advance(1);
  expect(drawn).toEqual([3, 4]);
  engine.timeScale = 0;
  await advance(60);
  expect(drawn).toEqual([3, 4]);
  engine.timeScale = 1;
  await advance(20);
  expect(drawn).toEqual([3, 4, 5, 2]);
});

it("a clip stops while the engine is held as for a hidden page, then it goes on", async () => {
  const { engine, advance, drawn } = await open();
  await advance(10);
  const release = engine.time.holdSimulation("hidden");
  await advance(60);
  expect(drawn).toEqual([3]);
  release();
  await advance(10);
  expect(drawn).toEqual([3, 4]);
});

it("once: true stops on the last cell, and done becomes true", async () => {
  const { advance, drawn, clock } = await open("attack");
  await advance(19);
  expect([clock.cell, clock.done, drawn]).toEqual([7, false, [7]]);
  await advance(60);
  expect([clock.cell, clock.done, drawn]).toEqual([7, true, [7]]);
});

it("play() with the clip that already plays goes on, unless restart: true", async () => {
  const { advance, drawn, clock } = await open();
  await advance(10);
  clock.play("run");
  expect([clock.cell, drawn]).toEqual([3, [3]]);
  clock.play("run", { restart: true });
  expect([clock.cell, drawn]).toEqual([2, [3, 2]]);
});

it("play() with another clip tells its first cell at once", async () => {
  const { drawn, clock } = await open();
  clock.play("attack");
  expect([clock.clip, drawn]).toEqual(["attack", [6]]);
});

it("two actors play the same clips, each at its own time", async () => {
  const { spawn, advance, clock } = await open();
  await advance(10);
  const other = await spawn(() => useClipClock(clips, "run", () => undefined));
  await advance(10);
  expect([clock.cell, other.api.cell]).toEqual([4, 3]);
});

it("an actor that comes back from its pool starts its first clip again, and tells its cell", async () => {
  const { pool, advance } = await openGame();
  const drawn: number[] = [];
  const heroes = await pool(() => useClipClock(clips, "run", (cell) => drawn.push(cell)));
  const clock = heroes.acquire();
  clock.play("attack");
  await advance(60);
  expect([clock.clip, clock.done, drawn]).toEqual(["attack", true, [6, 7]]);
  const comeBack = async () => {
    heroes.release();
    await advance(1);
    heroes.acquire();
  };
  await comeBack();
  expect([clock.clip, clock.done, drawn]).toEqual(["run", false, [6, 7, 2]]);
  await advance(10);
  expect(drawn).toEqual([6, 7, 2, 3]);
  // This time the first clip is the one that plays.
  await comeBack();
  expect(drawn).toEqual([6, 7, 2, 3, 2]);
});

it("the clock of an actor that is gone tells nothing more", async () => {
  const { advance, despawn, drawn } = await open();
  await advance(10);
  despawn();
  await advance(60);
  expect(drawn).toEqual([3]);
});

it("useClipClock outside an actor throws a GwenContextError, in a system too, and starts no clock", async () => {
  const drawn: number[] = [];
  const call = () => useClipClock(clips, "run", (cell) => drawn.push(cell));
  expect(call).toThrow(GwenContextError);
  const { engine, advance } = await openGame();
  let called = false;
  const System = defineSystem("test:system", () => {
    expect(call).toThrow(expect.objectContaining({ code: "CORE:OUTSIDE_ACTOR_CONTEXT" }));
    called = true;
  });
  await engine.use(System());
  await advance(10);
  expect([called, drawn]).toEqual([true, []]);
});
