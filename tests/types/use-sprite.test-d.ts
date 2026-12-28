import { expectTypeOf, test } from "vitest";
import { defineSheet, useSprite } from "../../src/index.js";

const clips = { idle: { frames: [0, 1] }, run: { frames: [2] } };
const knight = defineSheet({ image: "/hero.png", frame: [20, 20], columns: 4, clips });

test("a clip name that does not exist is a type error, first or later", () => {
  const hero = useSprite(knight, "idle");
  expectTypeOf(hero.clip).toEqualTypeOf<"idle" | "run">();
  hero.play("run", { restart: true });
  // @ts-expect-error the sheet has no clip `swim`.
  useSprite(knight, "swim");
  // @ts-expect-error the sheet has no clip `swim`.
  hero.play("swim");
});

test("set() takes the style of the picture, not the cell: the clip chooses it", () => {
  const hero = useSprite(knight, "idle");
  hero.set({ flipX: true, tint: "#ff0000", visible: false });
  hero.set({ tint: undefined });
  // @ts-expect-error the clip chooses the part of the picture.
  hero.set({ frame: [0, 0, 20, 20] });
  // @ts-expect-error `#ff00` is not a colour.
  hero.set({ tint: "#ff00" });
});

test("a sheet takes the style of a picture, but not `visible`: a sheet is shared", () => {
  const base = { image: "/hero.png", frame: [20, 20], columns: 4, clips } as const;
  defineSheet({ ...base, anchor: [0.5, 1], order: 2, opacity: 0.5 });
  // @ts-expect-error a sheet hides nothing.
  defineSheet({ ...base, visible: false });
});
