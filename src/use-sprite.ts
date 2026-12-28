import type { HexColor, ImageLook, VisualStyle } from "@gwenjs/schema";
import { useImage } from "#gwen/visual";
import type { SpriteSheet } from "./sheet.js";
import { useClipClock } from "./use-clip-clock.js";

/** What `set` changes on a sprite. The part of the picture is not here: the clip chooses it. */
export interface SpriteChange<C extends HexColor = HexColor>
  extends Partial<VisualStyle>, Pick<Partial<ImageLook<C>>, "flipX" | "flipY" | "tint"> {}

/** A sprite that is drawn. */
export interface Sprite<Clip extends string = string> {
  /** The clip that plays. */
  readonly clip: Clip;
  /** True once a clip with `once` has shown its last cell for its whole time. */
  readonly done: boolean;
  /** Starts a clip. The clip that already plays goes on, unless `restart`. */
  play(clip: Clip, options?: { readonly restart?: boolean }): void;
  set<const C extends HexColor>(change: SpriteChange<C>): void;
}

/**
 * Draws a sheet on the actor, and plays its clips in game time: a pause of the game stops them.
 * Call it in the factory of an actor.
 */
export function useSprite<Clip extends string>(
  sheet: SpriteSheet<Clip>,
  first: NoInfer<Clip>,
): Sprite<Clip> {
  const { clips, columns, frame, ...look } = sheet;
  const [w, h] = frame;
  const part = (cell: number) =>
    [(cell % columns) * w, Math.floor(cell / columns) * h, w, h] as const;
  // The clock comes first: a wrong call throws there, before a picture is made.
  const clock = useClipClock(clips, first, (cell) => view.set({ frame: part(cell) }));
  const view = useImage({ ...look, frame: part(clock.cell) });
  // Through `view`: the handle of a renderer may be an object of a class.
  return Object.assign(clock, {
    set: <const C extends HexColor>(change: SpriteChange<C>): void => view.set(change),
  });
}
