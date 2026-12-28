import type { ClipClock } from "./clip-clock.js";
import type { SpriteSheet } from "./sheet.js";

/** Inert: the tests fail on it. */
export function useSprite<Clip extends string>(
  _sheet: SpriteSheet<Clip>,
  first: string,
): Omit<ClipClock<string>, "advance" | "cell"> & { set(change: object): void } {
  return { clip: first, done: false, play: () => undefined, set: () => undefined };
}
