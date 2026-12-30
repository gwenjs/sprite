import type { Look, LookSubject } from "@gwenjs/schema";
import { onReset } from "#gwen/actor";
import { onAfterUpdate } from "#gwen/system";
import type { SpriteSheet } from "./sheet.js";
import { useDrawnState } from "./use-drawn-state.js";
import { useSprite } from "./use-sprite.js";

/** The names that `Names` always has: no optional one, and none of a pattern. */
type NamesOf<Names> = {
  [K in keyof Names & string]-?: {} extends Pick<Names, K> ? never : K;
}[keyof Names & string];

/**
 * A look that plays the clip named like the state of the actor, and that flips the picture when the
 * actor faces left. `clips` gives a state another clip than the one of its name.
 */
export function sprite<Clip extends string>(sheet: SpriteSheet<Clip>): Look<Clip>;
export function sprite<Clip extends string, const Names extends Readonly<Record<string, Clip>>>(
  sheet: SpriteSheet<Clip>,
  clips: Names,
): Look<Clip | NamesOf<Names>>;
// On the body: the build drops the overloads, and a comment that is on them.
/* @__NO_SIDE_EFFECTS__ */
export function sprite(sheet: SpriteSheet, clips: Readonly<Record<string, string>> = {}): Look {
  const names = new Map(Object.entries(clips));
  const look = (subject: LookSubject): void => {
    const clip = (): string => names.get(subject.state) ?? subject.state;
    const view = useSprite({ ...sheet, order: sheet.order ?? subject.order ?? 0 }, clip());
    const drawn = useDrawnState(clip());
    const start = subject.facing;
    let facing: LookSubject["facing"] = 1;
    const face = (side: LookSubject["facing"]): void => {
      if (facing !== side) view.set({ flipX: (facing = side) < 0 });
    };
    face(start);
    // As the clip of `useSprite`: an actor that comes back from its pool starts again.
    onReset(() => face(start));
    // After `onUpdate`: the state of this step is there, in any order of the updates.
    onAfterUpdate((dt) => {
      view.play(drawn(clip(), dt));
      face(subject.facing);
    });
  };
  return Object.assign(look, { images: [sheet.image] });
}
