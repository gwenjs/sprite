import { expectTypeOf, test } from "vitest";
import { createClipClock } from "../../src/clip-clock.js";
import { defineSheet } from "../../src/index.js";

const clips = { idle: { frames: [0, 1] }, run: { frames: [2, 3] } };
const knight = defineSheet({ image: "/hero.png", frame: [20, 20], columns: 4, clips });
const clock = createClipClock(knight.clips, "idle");

test("a clip name that does not exist is a type error, first or later", () => {
  clock.play("run", { restart: true });
  // @ts-expect-error the sheet has no clip `swim`.
  createClipClock(knight.clips, "swim");
  // @ts-expect-error the sheet has no clip `swim`.
  clock.play("swim");
});

test("the clip that plays is one of the names of the sheet", () => {
  expectTypeOf(clock.clip).toEqualTypeOf<"idle" | "run">();
});
