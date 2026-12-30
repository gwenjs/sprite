/** Which picture is shown at which drawn place: the engine makes 60 steps a second, the screen more frames. */
import { onReset, useEntityId, useTransform } from "#gwen/actor";
import type { GwenEngine } from "#gwen/core";
import { onRender, onUpdate, useService } from "#gwen/system";
import type { LookSubject } from "@gwenjs/schema";
import { afterEach, describe, expect, it } from "vitest";
import { defineSheet, sprite } from "../src/index.js";
import { closeGames, openGame } from "./support/game.js";
import { drawn, resetVisual } from "./support/visual.js";

afterEach(async () => {
  resetVisual();
  await closeGames();
});

type State = "idle" | "run" | "jump" | "fall";
type Mutable = { -readonly [K in keyof LookSubject<State>]: LookSubject<State>[K] };
const NAMES: readonly State[] = ["idle", "run", "jump", "fall"];
const knight = defineSheet({
  image: "/hero.png",
  frame: [20, 20],
  columns: 4,
  clips: {
    idle: { frames: [0] },
    run: { frames: [1] },
    jump: { frames: [2] },
    fall: { frames: [3] },
  },
});
/** The state that the picture on the screen shows. */
function shown(): State | undefined {
  const [look] = drawn;
  return look && "frame" in look ? NAMES[(look.frame?.[0] ?? 0) / 20] : undefined;
}

interface Step {
  readonly x?: number;
  readonly y: number;
  readonly state: State;
  readonly teleport?: true;
  /** Called in the update that sets this place and this state. */
  readonly also?: (engine: GwenEngine) => void;
}
/** What one frame shows: the drawn place, and the picture. */
interface Frame {
  readonly y: number;
  readonly state: State | undefined;
}

/**
 * An actor that makes `steps`, one for each step of the engine, on a screen of `rate` frames a second.
 * With `after`, it knows that it landed one step after its place, as a body of the physics.
 */
async function screen(steps: readonly Step[], rate: number, after = false, physicsHz = 60) {
  const { advance, engine, spawn } = await openGame(physicsHz);
  const at = { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 };
  const frames: Frame[] = [];
  let once: (() => void) | undefined;
  await spawn(() => {
    const self: Mutable = {
      state: steps[0]?.state ?? "idle",
      facing: 1,
      w: 20,
      h: 20,
    };
    const transform = useTransform();
    const poses = useService("transform:2d");
    const ref = poses.track(useEntityId("screen"));
    transform.setPosition(steps[0]?.x ?? 0, steps[0]?.y ?? 0);
    sprite(knight)(self);
    let n = 0;
    onUpdate((dt) => {
      once?.();
      once = undefined;
      // A pause makes no step.
      if (dt === 0) return;
      const step = steps[Math.min(n, steps.length - 1)];
      const before = steps[Math.min(n, steps.length) - 1];
      n += 1;
      if (step === undefined) return;
      if (n <= steps.length) step.also?.(engine);
      transform[step.teleport ? "teleport" : "setPosition"](step.x ?? 0, step.y);
      self.state = after && before?.state === "fall" ? before.state : step.state;
    });
    onRender(() => void poses.read(ref, at));
  });
  return {
    engine,
    /** What each frame showed. */
    frames,
    /** Calls `run` in the next update. */
    onStep: (run: () => void) => void (once = run),
    async advance(count: number) {
      for (let i = 0; i < count; i += 1) {
        await advance(1, 1 / rate);
        frames.push({ y: at.y, state: shown() });
      }
    },
  };
}
/** Plays all of `steps`, and gives what each frame shows. */
async function play(steps: readonly Step[], rate: number, after = false, physicsHz = 60) {
  const { advance, frames } = await screen(steps, rate, after, physicsHz);
  await advance(Math.ceil(((steps.length + 4) * rate) / 60));
  return frames;
}

const rest = (y: number, state: State = "idle"): Step[] =>
  Array.from({ length: 4 }, () => ({ y, state }));
const FLOOR = 0;
/** The last step of a fall is as long as the floor lets it: a whole one, or a part. */
const fallTo = (last: number): Step[] => [
  ...[-19 * 4 - last, -19 * 3 - last, -19 * 2 - last, -19 - last, -last].map(
    (y): Step => ({ y, state: "fall" }),
  ),
  ...rest(FLOOR),
];
const JUMP: Step[] = [...rest(FLOOR), ...[-10, -19, -27].map((y): Step => ({ y, state: "jump" }))];

describe.each([
  ["an actor that moves itself", false],
  ["a body of the physics, that lands before it knows it", true],
])("%s", (_, after) => {
  it.each([60, 120, 144])(
    "at %i frames a second, the standing picture comes when the drawn hero is on the floor",
    async (rate) => {
      for (const last of [19, 12, 3]) {
        const frames = await play(fallTo(last), rate, after);
        const standing = frames.filter(({ state }) => state === "idle");
        expect(standing.length).toBeGreaterThan(0);
        expect(Math.max(...standing.map(({ y }) => Math.abs(y)))).toBeLessThanOrEqual(1);
        // Nor does the fall stay on the floor: one step at most.
        const late = frames.filter(({ state, y }) => state === "fall" && y === FLOOR);
        expect(late.length).toBeLessThanOrEqual(Math.ceil(rate / 60));
        resetVisual();
      }
    },
  );

  it("a jump, from a stop or from a run, never shows the picture of before in the air", async () => {
    const run = JUMP.map(
      (step, i): Step => ({
        ...step,
        x: i * 5,
        state: step.state === "idle" ? "run" : step.state,
      }),
    );
    for (const steps of [JUMP, run]) {
      const frames = await play(steps, 144, after);
      expect(frames.find(({ state }) => state === "jump")?.y).toBeCloseTo(FLOOR);
      expect(frames.filter(({ state, y }) => y < -1 && state !== "jump")).toEqual([]);
      resetVisual();
    }
  });
});

/** How many frames show `state` with the hero at `y`. */
const still = (frames: readonly Frame[], state: State, y: number) =>
  frames.filter((frame) => frame.state === state && frame.y === y).length;

it("after a teleport, the picture of before does not stay", async () => {
  const fall = [-300, -290, -280].map((y): Step => ({ y, state: "fall" }));
  for (const y of [0, -400]) {
    const frames = await play([...fall, { y, state: "idle", teleport: true }, ...rest(y)], 120);
    expect(still(frames, "fall", y)).toBe(0);
    expect(still(frames, "idle", y)).toBeGreaterThan(5);
    resetVisual();
  }
});

it("in a pause just before the floor, the falling picture stays with the hero", async () => {
  const { advance, frames, engine } = await screen(fallTo(19), 240, true);
  while ((frames.at(-1)?.y ?? -99) < -15) await advance(1);
  const before = frames.at(-1);
  expect(before?.state).toBe("fall");
  const release = engine.time.holdSimulation();
  await advance(5);
  expect(frames.slice(-5)).toEqual(Array.from({ length: 5 }, () => before));
  release();
  await advance(20);
  expect(frames.at(-1)).toEqual({ y: FLOOR, state: "idle" });
});

it("an actor that goes left or right changes its picture in the same step", async () => {
  const steps = [0, 1, 2, 3, 4, 5].map(
    (n): Step => ({ x: n * 9, y: 0, state: n < 3 ? "idle" : "run" }),
  );
  const frames = await play(steps, 60);
  // The frame of a step shows the state of that step.
  const first = frames.findIndex(({ state }) => state === "run");
  expect(first).toBeGreaterThanOrEqual(2);
  expect(first).toBeLessThanOrEqual(4);
});

it("in the air, another picture waits two steps at most", async () => {
  const fall = Array.from(
    { length: 12 },
    (_, n): Step => ({
      y: n * 10,
      state: n < 5 ? "fall" : "run",
    }),
  );
  const frames = await play(fall, 60);
  // The step 5 sets the place 50. Two steps later, the hero is drawn between 50 and 60.
  expect(frames.find(({ state }) => state === "run")?.y).toBeLessThanOrEqual(60);
});

it("a jump in the air shows its picture as soon as the drawn hero goes up", async () => {
  const steps = [-90, -70, -50, -30, -50, -70, -90, -110].map(
    (y, n): Step => ({ y, state: n < 4 ? "fall" : "jump" }),
  );
  const frames = await play(steps, 240);
  const up = frames.filter(({ y }, i) => i > 0 && y < (frames[i - 1]?.y ?? y));
  expect(up.length).toBeGreaterThan(5);
  expect(up.filter(({ state }) => state !== "jump")).toEqual([]);
});

it("an actor at rest, but for a tremor, changes its picture in the same step", async () => {
  const steps = Array.from(
    { length: 12 },
    (_, n): Step => ({
      y: n * 0.05,
      state: n < 5 ? "idle" : "run",
    }),
  );
  const frames = await play(steps, 60);
  // The step 5 sets the place 0.25: it is drawn at the next one.
  expect(frames.find(({ state }) => state === "run")?.y).toBeLessThanOrEqual(0.2);
});

/** How high the standing picture is seen above the floor, at the most. */
const highest = (frames: readonly Frame[]) =>
  Math.max(...frames.filter(({ state }) => state === "idle").map(({ y }) => Math.abs(y)));

it("a hero that steps down from a ledge of 3 units is on the floor when it stands", async () => {
  const ledge = [-3, -3, -2.7, -2, -1, 0].map(
    (y, n): Step => ({ y, state: n < 2 ? "run" : n < 5 ? "fall" : "idle" }),
  );
  expect(highest(await play([...ledge, ...rest(FLOOR)], 144))).toBeLessThanOrEqual(1);
});

it.each([1, 2])(
  "another picture %i steps before the floor does not bring the standing one",
  async (n) => {
    for (const after of [false, true]) {
      const fall = fallTo(19).map(
        (step, i): Step => (i < 5 && i >= 5 - n ? { ...step, state: "run" } : step),
      );
      expect(highest(await play(fall, 144, after))).toBeLessThanOrEqual(1);
      resetVisual();
    }
  },
);

it("a pause taken in the step of the landing keeps the falling picture with the hero", async () => {
  let release = () => {};
  const fall = fallTo(19);
  const steps = fall.map(
    (step, n): Step =>
      // The update that says `idle`, for an actor that moves itself.
      n === 5 ? { ...step, also: (engine) => void (release = engine.time.holdSimulation()) } : step,
  );
  const { advance, frames } = await screen(steps, 60);
  await advance(12);
  expect(highest(frames)).toBe(-Infinity);
  release();
  await advance(6);
  expect(highest(frames)).toBeLessThanOrEqual(1);
});

it("a pause that ends in an update keeps the falling picture with the hero", async () => {
  const { advance, frames, engine, onStep } = await screen(fallTo(19), 144);
  while ((frames.at(-1)?.y ?? -99) < -30) await advance(1);
  const release = engine.time.holdSimulation();
  await advance(3);
  onStep(release);
  await advance(20);
  expect(highest(frames)).toBeLessThanOrEqual(1);
});

it("at time scale 0, the steps go on: the hero is drawn on the floor, and it stands", async () => {
  const { advance, frames, engine } = await screen(fallTo(19), 144, true);
  while ((frames.at(-1)?.y ?? -99) < -15) await advance(1);
  expect(frames.at(-1)?.state).toBe("fall");
  engine.timeScale = 0;
  await advance(4);
  expect(frames.at(-1)).toEqual({ y: FLOOR, state: "idle" });
});

it("a pause at time scale 0 keeps the falling picture with the hero", async () => {
  const { advance, frames, engine } = await screen(fallTo(19), 144, true);
  while ((frames.at(-1)?.y ?? -99) < -15) await advance(1);
  const before = frames.at(-1);
  expect(before?.state).toBe("fall");
  engine.timeScale = 0;
  engine.time.holdSimulation();
  await advance(4);
  expect(frames.slice(-4)).toEqual(Array.from({ length: 4 }, () => before));
});

it("a jump from a lift that goes up shows its picture when the hero leaves the lift", async () => {
  // 5 units a step on the lift, then 10.
  const steps = Array.from(
    { length: 14 },
    (_, n): Step => ({
      y: n < 7 ? n * -5 : -30 - (n - 6) * 10,
      state: n < 7 ? "idle" : "jump",
    }),
  );
  expect(highest(await play(steps, 144))).toBeLessThanOrEqual(30);
});

it("with no fixed steps, an actor that moves itself stands when it is on the floor", async () => {
  const frames = await play(fallTo(19), 60, false, 0);
  expect(highest(frames)).toBeLessThanOrEqual(1);
  expect(still(frames, "fall", FLOOR)).toBe(0);
});

it("an actor that comes back from its pool forgets how it moved before", async () => {
  const { pool, advance } = await openGame(60);
  const heroes = await pool(() => {
    const self: Mutable = { state: "idle", facing: 1, w: 20, h: 20 };
    const transform = useTransform();
    let y = 0;
    onReset(() => void (y = 60));
    sprite(knight)(self);
    onUpdate(() => transform.setPosition(0, (y -= 10)));
    return self;
  });
  // It comes back at 0: for one of these lives, the way there looks like one more step of the life before.
  for (const steps of [4, 5, 6, 7]) {
    const self = heroes.acquire();
    self.state = "jump";
    await advance(steps);
    expect(shown()).toBe("jump");
    heroes.release();
    // Its place in the pool is free at the next frame.
    await advance(1);
    self.state = "run";
    heroes.acquire();
    await advance(1);
    expect(shown()).toBe("run");
    heroes.release();
    await advance(1);
  }
});
