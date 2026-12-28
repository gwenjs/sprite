import { describe, expect, it } from "vitest";
import { createClipClock } from "../src/clip-clock.js";
import { defineSheet } from "../src/index.js";

const STEP = 1 / 60;
const { clips } = defineSheet({
  image: "/hero.png",
  frame: [20, 20],
  columns: 4,
  clips: {
    idle: { frames: [0, 1], fps: 2 },
    run: { frames: [2, 3, 4, 5], fps: 6 },
    attack: { frames: [6, 7, 8], fps: 6, once: true },
  },
});

/** The cells shown after each of `steps` steps. */
function cells(clock: ReturnType<typeof createClipClock>, steps: number, dt = STEP): number[] {
  return Array.from({ length: steps }, () => {
    clock.advance(dt);
    return clock.cell;
  });
}
/** `cells` with each run of the same cell as `cell x count`. */
function runs(list: readonly number[]): string {
  const out: [cell: number, count: number][] = [];
  for (const cell of list) {
    const last = out.at(-1);
    if (last?.[0] === cell) last[1] += 1;
    else out.push([cell, 1]);
  }
  return out.map(([cell, count]) => `${cell}x${count}`).join(" ");
}

describe("the clock of the clips", () => {
  it("shows the first cell at time 0 and starts again after the last one", () => {
    const clock = createClipClock(clips, "idle");
    expect([clock.clip, clock.cell]).toEqual(["idle", 0]);
    expect(cells(clock, 5, 0.25)).toEqual([0, 1, 1, 0, 0]);
  });

  it("ten steps of 1/60 s are exactly one cell at 6 cells a second", () => {
    expect(runs(cells(createClipClock(clips, "run"), 60))).toBe("2x9 3x10 4x10 5x10 2x10 3x10 4x1");
  });

  it("the steps still fall on the cells after three hours of play", () => {
    const eight = { frames: [0, 1, 2, 3, 4, 5, 6, 7], fps: 24 };
    const clock = createClipClock({ eight }, "eight");
    const steps = 3 * 3600 * 60;
    for (let step = 0; step < steps; step += 1) clock.advance(STEP);
    // Two steps and a half for one cell.
    expect(runs(cells(clock, 20))).toBe("0x2 1x2 2x3 3x2 4x3 5x2 6x3 7x2 0x1");
  });

  it("a clip with no fps shows 10 cells a second", () => {
    const clock = createClipClock({ plain: { frames: [4, 5] } }, "plain");
    expect(runs(cells(clock, 21, 0.01))).toBe("4x9 5x10 4x2");
  });

  it("the time left over at the end of a clip counts for its next turn", () => {
    // One turn is seven steps and a half.
    const clock = createClipClock({ fast: { frames: [0, 1, 2], fps: 24 } }, "fast");
    expect(runs(cells(clock, 15))).toBe("0x2 1x2 2x3 0x2 1x3 2x2 0x1");
  });

  it("a cell comes at most a millionth of a cell early", () => {
    const second = { frames: [0, 1], fps: 1 };
    const [inside, outside] = [0.5e-6, 2e-6].map((early) => {
      const clock = createClipClock({ second }, "second");
      clock.advance(1 - early);
      return clock.cell;
    });
    expect([inside, outside]).toEqual([1, 0]);
  });

  it("half the game time gives half the speed, and no game time stops the clip", () => {
    const clock = createClipClock(clips, "run");
    expect(runs(cells(clock, 40, STEP / 2))).toBe("2x19 3x20 4x1");
    expect(runs(cells(clock, 60, 0))).toBe("4x60");
    expect(runs(cells(clock, 11))).toBe("4x9 5x2");
  });

  it("once: stops on the last cell, and done becomes true after that cell had its time", () => {
    const clock = createClipClock(clips, "attack");
    expect(runs(cells(clock, 29))).toBe("6x9 7x10 8x10");
    expect(clock.done).toBe(false);
    clock.advance(STEP);
    expect([clock.cell, clock.done]).toEqual([8, true]);
    clock.advance(60);
    expect([clock.cell, clock.done]).toEqual([8, true]);
  });

  it("a clip that starts again is never done, not even on the step where it starts again", () => {
    // After 30 steps the sum is just short of the half second of this clip.
    const clock = createClipClock({ three: { frames: [0, 1, 2], fps: 6 } }, "three");
    const done = Array.from({ length: 60 }, () => {
      clock.advance(STEP);
      return clock.done;
    });
    expect(done.indexOf(true)).toBe(-1);
  });

  it("play() with the clip that already plays goes on, even when it is done", () => {
    const clock = createClipClock(clips, "attack");
    clock.advance(0.2);
    clock.play("attack");
    expect([clock.cell, clock.done]).toEqual([7, false]);
    clock.play("attack", { restart: false });
    expect([clock.cell, clock.done]).toEqual([7, false]);
    clock.advance(1);
    clock.play("attack");
    expect([clock.cell, clock.done]).toEqual([8, true]);
  });

  it("play() with restart: true starts the same clip again", () => {
    const clock = createClipClock(clips, "attack");
    clock.advance(1);
    clock.play("attack", { restart: true });
    expect([clock.cell, clock.done]).toEqual([6, false]);
    clock.advance(0.2);
    expect(clock.cell).toBe(7);
  });

  it("play() with another clip shows its first cell at once and forgets the time of the first one", () => {
    const clock = createClipClock(clips, "run");
    clock.advance(0.16);
    clock.play("idle");
    expect([clock.clip, clock.cell]).toEqual(["idle", 0]);
    expect(cells(clock, 2, 0.4)).toEqual([0, 1]);
  });

  it("two clocks on one sheet do not share their time", () => {
    const first = createClipClock(clips, "run");
    const second = createClipClock(clips, "run");
    first.advance(0.2);
    expect([first.cell, second.cell]).toEqual([3, 2]);
  });

  it("a clip with no frame shows cell 0, then another clip plays as usual", () => {
    const clock = createClipClock({ none: { frames: [] }, run: clips.run }, "none");
    clock.advance(1);
    expect(clock.cell).toBe(0);
    clock.play("run");
    expect(runs(cells(clock, 10))).toBe("2x9 3x1");
  });
});
