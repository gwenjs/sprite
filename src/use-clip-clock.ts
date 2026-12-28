import { onReset } from "#gwen/actor";
import { onUpdate } from "#gwen/system";
import { createClipClock, type ClipClock } from "./clip-clock.js";
import type { SpriteSheet } from "./sheet.js";

/**
 * A clock of clips on the game time of the actor that calls it. `onCell` hears each change of the
 * cell to draw. The first cell is no change: read `cell`. An actor that comes back from its pool
 * starts `first` again.
 */
export function useClipClock<Clip extends string>(
  clips: SpriteSheet<Clip>["clips"],
  first: NoInfer<Clip>,
  onCell: (cell: number) => void,
): Omit<ClipClock<Clip>, "advance"> {
  const clock = createClipClock(clips, first);
  let told = clock.cell;
  const tell = (): void => {
    const { cell } = clock;
    if (cell !== told) onCell((told = cell));
  };
  // First: it throws outside an actor, so a wrong call registers nothing.
  onReset(() => {
    clock.play(first, { restart: true });
    tell();
  });
  onUpdate((dt) => {
    clock.advance(dt);
    tell();
  });
  return {
    get clip() {
      return clock.clip;
    },
    get cell() {
      return clock.cell;
    },
    get done() {
      return clock.done;
    },
    play(next, options) {
      clock.play(next, options);
      tell();
    },
  };
}
