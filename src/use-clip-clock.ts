import { createClipClock, type ClipClock } from "./clip-clock.js";
import type { SpriteSheet } from "./sheet.js";

/** Inert: the tests fail on it. */
export function useClipClock<Clip extends string>(
  clips: SpriteSheet<Clip>["clips"],
  first: NoInfer<Clip>,
  _onCell: (cell: number) => void,
): Omit<ClipClock<Clip>, "advance"> {
  return createClipClock(clips, first);
}
