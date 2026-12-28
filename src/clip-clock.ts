import { GwenSpriteError } from "./errors.js";
import type { SpriteClip, SpriteSheet } from "./sheet.js";

/**
 * A sum of steps can fall just short of a whole: thirty times 1/60 s is 0.49999999999999994 s, and
 * that must be three cells at 6 cells a second. A millionth of a cell makes up for it.
 */
const MARGIN = 1e-6;

/** Cells per second of a clip with no `fps`. */
const FPS = 10;

/** Cells passed since the start of the clip. It does not stop at the last one. */
function cellsPassed({ fps = FPS }: SpriteClip, time: number): number {
  return Math.floor(time * fps + MARGIN);
}

/** The cell that `clip` shows `time` seconds after its start. A clip with no frame shows cell 0. */
function cellAt(clip: SpriteClip, time: number): number {
  const { frames, once = false } = clip;
  const passed = cellsPassed(clip, time);
  return frames[once ? Math.min(passed, frames.length - 1) : passed % frames.length] ?? 0;
}

/** Plays the clips of one sprite. It reads no clock of its own: the caller gives the game time. */
export interface ClipClock<Clip extends string> {
  readonly clip: Clip;
  /** The cell of the sheet to draw now. */
  readonly cell: number;
  /** True once a clip with `once` has shown its last cell for its whole time. */
  readonly done: boolean;
  /** Goes on by `dt` seconds of game time, 0 or more. */
  advance(dt: number): void;
  /** Starts a clip. The clip that already plays goes on, unless `restart`. */
  play(clip: Clip, options?: { readonly restart?: boolean }): void;
}

/** It does not check `fps`: more than 0. */
export function createClipClock<Clip extends string>(
  clips: SpriteSheet<Clip>["clips"],
  first: NoInfer<Clip>,
): ClipClock<Clip> {
  /** `name`, when it is a clip. A sheet typed with plain `string` names accepts every name. */
  const known = (name: Clip): Clip => {
    if (Object.hasOwn(clips, name)) return name;
    throw new GwenSpriteError(
      "SPRITE:CLIP_UNKNOWN",
      `The sheet has no clip "${name}".`,
      __GWEN_DEV__ ? `Use one of its clips: ${Object.keys(clips).join(", ")}.` : undefined,
    );
  };
  let clip: Clip = known(first);
  let time = 0;
  return {
    get clip() {
      return clip;
    },
    get cell() {
      return cellAt(clips[clip], time);
    },
    get done() {
      const { once = false, frames } = clips[clip];
      return once && cellsPassed(clips[clip], time) >= frames.length;
    },
    advance(dt) {
      time += dt;
      const { once = false, frames, fps = FPS } = clips[clip];
      // The error of a small time stays under the margin. In one long sum, it ends up larger.
      if (!once) time %= frames.length / fps;
    },
    play(next, options) {
      if (next === clip && options?.restart !== true) return;
      clip = known(next);
      time = 0;
    },
  };
}
