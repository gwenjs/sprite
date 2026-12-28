import { expectTypeOf, test } from "vitest";
import { box, defineSheet, image, preloadLooks, sprite } from "../../src/index.js";
import type { Look } from "../../src/index.js";

test("box() and image() fit an actor of any state, and check their colour", () => {
  expectTypeOf(box({ color: "#c81e5a" })).toEqualTypeOf<Look>();
  expectTypeOf(image("/crate.png", { tint: "#fff" })).toEqualTypeOf<Look>();
  // @ts-expect-error `#ff00` is not a colour.
  box({ color: "#ff00" });
  // @ts-expect-error `#ff00` is not a colour.
  image("/crate.png", { tint: "#ff00" });
  // @ts-expect-error the picture is the first argument.
  image("/crate.png", { image: { kind: "image", url: "/other.png", key: "image:/other.png" } });
});

test("preloadLooks takes the look of any actor", () => {
  const sheet = {
    image: "/hero.png",
    frame: [20, 20],
    columns: 1,
    clips: { idle: { frames: [0] } },
  } as const;
  preloadLooks([sprite(defineSheet(sheet)), box({ color: "#fff" }), undefined]);
});
