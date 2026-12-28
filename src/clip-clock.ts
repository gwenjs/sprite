import type { SpriteClip } from "./sheet.js";

/** Inert: the tests fail on it. */
export function createClipClock(_clips: Readonly<Record<string, SpriteClip>>, first: string) {
  const clip: string = first;
  return {
    clip,
    cell: -1,
    done: clip !== "attack",
    advance(_dt: number): void {},
    play(_clip: string, _options?: { readonly restart?: boolean }): void {},
  };
}
