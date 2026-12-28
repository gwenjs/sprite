import type { AssetRef } from "@gwenjs/schema";

/** One animation of a sheet. */
export interface SpriteClip {
  /** The cells to show, in order. Cell 0 is at the top left; count to the right, then down. */
  readonly frames: readonly number[];
  /** Cells shown in one second of game time, more than 0. Default: 10. */
  readonly fps?: number;
  /** Plays once and stays on the last cell. Default: it starts again. */
  readonly once?: boolean;
}

/** A picture cut in equal cells, and its clips by name. Plain data. */
export interface SpriteSheet<Clip extends string = string> {
  readonly image: AssetRef<"image">;
  /** Width and height of one cell, in pixels of the picture. */
  readonly frame: readonly [w: number, h: number];
  /** Cells on one line of the picture. */
  readonly columns: number;
  /** Drawn width. Default: the width of a cell. */
  readonly w?: number;
  /** Drawn height. Default: the height of a cell. */
  readonly h?: number;
  /** Keeps the pixels sharp when the picture is drawn larger. Default: smooth. */
  readonly pixelated?: boolean;
  readonly clips: Readonly<Record<Clip, SpriteClip>>;
}

/**
 * Describes a sheet. `image` is the url of the picture, or the ref that `defineAsset("image", url)`
 * gives. It loads nothing, so a sheet that nobody uses leaves the build.
 */
/* @__NO_SIDE_EFFECTS__ */
export function defineSheet<Clip extends string>(
  sheet: Omit<SpriteSheet<Clip>, "image"> & { readonly image: string | AssetRef<"image"> },
): SpriteSheet<Clip> {
  const { image } = sheet;
  return {
    ...sheet,
    image: typeof image === "string" ? { kind: "image", url: image, key: `image:${image}` } : image,
  };
}
