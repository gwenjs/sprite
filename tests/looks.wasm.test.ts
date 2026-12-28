import { defineActor, useActor } from "#gwen/actor";
import { GwenContextError } from "#gwen/core";
import { defineScene, onEnter } from "#gwen/scene";
import { startScenes } from "@gwenjs/core/testing";
import { afterEach, expect, it } from "vitest";
import { box, defineSheet, image, preloadLooks, sprite } from "../src/index.js";
import type { Look } from "../src/index.js";
import { closeGames, openGame } from "./support/game.js";
import { drawn, loads, resetVisual } from "./support/visual.js";

afterEach(async () => {
  resetVisual();
  await closeGames();
});

const crate = { kind: "image", url: "/crate.png", key: "image:/crate.png" };
const subject = { state: "idle", facing: 1, w: 30, h: 40, order: 7 } as const;
const knight = defineSheet({
  image: "/hero.png",
  frame: [20, 20],
  columns: 1,
  clips: { idle: { frames: [0] } },
});

/** What is drawn by an actor that says `subject`. */
async function draw(...looks: Look[]): Promise<readonly object[]> {
  const { spawn } = await openGame();
  for (const look of looks) await spawn(() => look(subject));
  return drawn;
}

it("image() draws a picture of the size and the order of the actor", async () => {
  expect(await draw(image("/crate.png"))).toEqual([{ image: crate, w: 30, h: 40, order: 7 }]);
});

it("image() with only w or only h leaves the other to the renderer, and its order wins", async () => {
  const looks = [
    image("/crate.png", { w: 60, order: 1, flipX: true }),
    image("/crate.png", { h: 5 }),
    image("/crate.png", { w: 60, h: undefined, order: 0 }),
  ];
  // Strict: a side with the value `undefined` is not a side that is left out.
  expect(await draw(...looks)).toStrictEqual([
    { image: crate, w: 60, order: 1, flipX: true },
    { image: crate, h: 5, order: 7 },
    { image: crate, w: 60, order: 0 },
  ]);
});

it("box() draws a box of the size and the order of the actor, or its own", async () => {
  const looks = [box({ color: "#c81e5a" }), box({ color: "#fff", h: 5, order: 0, round: true })];
  expect(await draw(...looks)).toEqual([
    { color: "#c81e5a", w: 30, h: 40, order: 7 },
    { color: "#fff", w: 30, h: 5, order: 0, round: true },
  ]);
});

it("a picture and a box have the order 0 when neither the look nor the actor gives one", async () => {
  const { spawn } = await openGame();
  const free = { state: "idle", facing: 1, w: 30, h: 40 } as const;
  for (const look of [image("/crate.png"), box({ color: "#fff" })]) await spawn(() => look(free));
  expect(drawn).toEqual([
    { image: crate, w: 30, h: 40, order: 0 },
    { color: "#fff", w: 30, h: 40, order: 0 },
  ]);
});

it("a size or an order that is undefined is one that is not given", async () => {
  const none = { w: undefined, h: undefined, order: undefined };
  expect(await draw(box({ color: "#fff", ...none }), image("/crate.png", none))).toEqual([
    { color: "#fff", w: 30, h: 40, order: 7 },
    { image: crate, w: 30, h: 40, order: 7 },
  ]);
});

it("preloadLooks: no frame shows the level without the hero, even with a slow picture", async () => {
  const { engine, advance } = await openGame();
  const Hero = defineActor("test:hero", () => {
    sprite(knight)(subject);
    box({ color: "#fff" })(subject);
    return {};
  });
  await engine.use(Hero.plugin);
  const Level = defineScene("Level", () => {
    preloadLooks([
      sprite(knight),
      image("/hero.png"),
      image("/crate.png"),
      box({ color: "#fff" }),
      undefined,
    ]);
    const heroes = useActor(Hero);
    onEnter(() => void heroes.spawn());
  });
  const start = startScenes(engine, (scenes) => scenes.register(Level), "Level");
  await advance(5);
  // The picture is still loading: the level does not show. `/hero.png` is in two looks: it loads once.
  expect([loads.map(({ url }) => url), drawn]).toEqual([["/hero.png", "/crate.png"], []]);
  loads[0]?.finish();
  await advance(5);
  expect(drawn).toEqual([]);
  loads[1]?.finish();
  await start;
  expect(drawn).toHaveLength(2);
});

it("preloadLooks: a picture that does not load stops the scene, with the error of the picture", async () => {
  const { engine, advance } = await openGame();
  const Level = defineScene("Level", () => preloadLooks([image("/gone.png")]));
  const why = new Error("404 /gone.png");
  const stopped = expect(
    startScenes(engine, (scenes) => scenes.register(Level), "Level"),
  ).rejects.toMatchObject({ code: "CORE:SCENE_PRELOAD_FAILED", cause: why });
  await advance(1);
  loads[0]?.fail(why);
  await stopped;
});

it("preloadLooks outside a scene throws, even with no picture to load", () => {
  expect(() => preloadLooks([sprite(knight)])).toThrow(GwenContextError);
  expect(() => preloadLooks([box({ color: "#fff" }), undefined])).toThrow(GwenContextError);
});
