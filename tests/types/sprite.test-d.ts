import { expectTypeOf, test } from "vitest";
import { defineSheet, sprite } from "../../src/index.js";
import type { Look } from "../../src/index.js";

const data = {
  image: "/hero.png",
  frame: [20, 20],
  columns: 4,
  clips: { idle: { frames: [0, 1] }, run: { frames: [2] } },
} as const;
const knight = defineSheet(data);

test("a state with no clip is a type error", () => {
  expectTypeOf(sprite(knight)).toEqualTypeOf<Look<"idle" | "run">>();
  const fits: Look<"idle"> = sprite(knight);
  // @ts-expect-error the sheet has no clip `jump`.
  const misses: Look<"idle" | "jump"> = sprite(knight);
  // @ts-expect-error the sheet written in place has no clip `jump` either.
  const inPlace: Look<"idle" | "jump"> = sprite(defineSheet(data));
  expectTypeOf([misses, inPlace]).toEqualTypeOf<Look<"idle" | "jump">[]>();
  expectTypeOf(fits).toEqualTypeOf<Look<"idle">>();
});

test("a state of the second argument is known, and its clip must exist", () => {
  const mapped: Look<"idle" | "jump"> = sprite(knight, { jump: "run" });
  expectTypeOf(mapped).toEqualTypeOf<Look<"idle" | "jump">>();
  // @ts-expect-error the sheet has no clip `swim`.
  sprite(knight, { jump: "swim" });
  // @ts-expect-error `fall` has no clip and no name.
  const misses: Look<"fall"> = sprite(knight, { jump: "run" });
  expectTypeOf(misses).toEqualTypeOf<Look<"fall">>();
});

test("a name that the second argument may not have is not known", () => {
  const maybe: { readonly jump?: "run" } = {};
  const any: Readonly<Record<string, "run">> = {};
  // @ts-expect-error `jump` may have no clip.
  const optional: Look<"idle" | "jump"> = sprite(knight, maybe);
  // @ts-expect-error nothing says that `jump` is one of the names.
  const open: Look<"idle" | "jump"> = sprite(knight, any);
  expectTypeOf([optional, open]).toEqualTypeOf<Look<"idle" | "jump">[]>();
  const walks: Readonly<Record<`walk-${string}`, "run">> = {};
  // @ts-expect-error nothing says that `walk-left` is one of the names.
  const pattern: Look<"idle" | "walk-left"> = sprite(knight, walks);
  expectTypeOf(pattern).toEqualTypeOf<Look<"idle" | "walk-left">>();
  const fits: Look<"idle" | "run"> = sprite(knight, any);
  expectTypeOf(fits).toEqualTypeOf<Look<"idle" | "run">>();
});
