import type { AssetRef } from "@gwenjs/schema";
import { expectTypeOf, test } from "vitest";
import { defineSheet } from "../../src/index.js";
import type { SpriteSheet } from "../../src/index.js";

const base = { image: "/hero.png", frame: [20, 20], columns: 4 } as const;
const knight = defineSheet({ ...base, clips: { idle: { frames: [0, 1] }, run: { frames: [2] } } });

test("the names of the clips are read from the sheet, with no `as const`", () => {
  expectTypeOf(knight).toEqualTypeOf<SpriteSheet<"idle" | "run">>();
});

test("a clip name that does not exist is a type error", () => {
  expectTypeOf(knight.clips.run.frames).toEqualTypeOf<readonly number[]>();
  // @ts-expect-error the sheet has no clip `swim`.
  void knight.clips.swim;
});

test("a sheet that lacks a clip does not fit where that clip is needed; one with more clips does", () => {
  expectTypeOf(knight).toExtend<SpriteSheet<"idle">>();
  expectTypeOf(knight).not.toExtend<SpriteSheet<"idle" | "jump">>();
});

test("a wrong field is a type error", () => {
  const clips = { idle: { frames: [0] } };
  // @ts-expect-error `onse` is not a field of a clip.
  defineSheet({ ...base, clips: { idle: { frames: [0], onse: true } } });
  // @ts-expect-error a cell has a width and a height.
  defineSheet({ ...base, clips, frame: [20] });
  const sound: AssetRef<"audio"> = { kind: "audio", url: "/a.ogg", key: "a" };
  // @ts-expect-error a sound is not a picture.
  defineSheet({ ...base, clips, image: sound });
});
