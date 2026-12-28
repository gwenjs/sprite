import type { AssetRef } from "@gwenjs/schema";
import { describe, expect, it } from "vitest";
import { defineSheet } from "../src/index.js";

const rest = {
  frame: [20, 20],
  columns: 4,
  w: 40,
  h: 40,
  pixelated: true,
  clips: { idle: { frames: [0, 1], fps: 2 }, hurt: { frames: [6], once: true } },
} as const;

describe("defineSheet", () => {
  it("keeps every field of the sheet and turns the url into an image ref", () => {
    // The same ref as `defineAsset("image", url)` of @gwenjs/assets: one picture, one key.
    const image = { kind: "image", url: "/art/hero.png", key: "image:/art/hero.png" };
    expect(defineSheet({ image: "/art/hero.png", ...rest })).toEqual({ ...rest, image });
  });

  it("keeps a ref as it is", () => {
    const image: AssetRef<"image"> = { kind: "image", url: "/hero.png", key: "my-hero" };
    expect(defineSheet({ image, ...rest }).image).toBe(image);
  });
});
