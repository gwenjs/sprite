/** What a player sees, read in pictures of the page: nothing here knows the renderer. */
import type { Page } from "@playwright/test";

/** The colour of the left half of each cell of `public/knight.png`. */
const HERO = {
  "#ff0000": "idle 0",
  "#ff8000": "idle 1",
  "#00ff00": "run 0",
  "#00ffff": "run 1",
  "#0000ff": "run 2",
  "#ff00ff": "run 3",
  "#ffff00": "jump",
  "#808080": "fall",
};
/** The coin, the floor and the crate have one colour in their whole cell or box. */
const COIN = { "#c00040": "coin 0", "#0040c0": "coin 1" };
/** The right half of the cells of the hero. */
const DARK = "#203040";
const FLOOR = "#8a5a2b";
const CRATE = "#00a060";

export interface Seen {
  /** The cells of the hero on the screen: one, or none before it is drawn. */
  readonly hero: readonly string[];
  /** The dark half of a cell is its front. */
  readonly facing: "left" | "right" | undefined;
  /** The middle of the hero, from the middle of the screen. */
  readonly x: number;
  /** How many pixels are between the feet of the hero and the floor. */
  readonly above: number;
  readonly coin: readonly string[];
  /** The middle of each thing, as `x`. */
  readonly at: Readonly<Record<"coin" | "crate" | "floor", number | undefined>>;
  readonly floor: boolean;
}

export async function look(page: Page): Promise<Seen> {
  const picture = (await page.screenshot()).toString("base64");
  const found = await page.evaluate(
    async ({ data, colors }) => {
      const blob = await (await fetch(`data:image/png;base64,${data}`)).blob();
      const bitmap = await createImageBitmap(blob);
      const { width, height } = bitmap;
      const context = new OffscreenCanvas(width, height).getContext("2d");
      if (context === null) throw new Error("no 2d context");
      context.drawImage(bitmap, 0, 0);
      const bytes = new DataView(context.getImageData(0, 0, width, height).data.buffer);
      const sums = new Map(
        colors.map((color) => [parseInt(color.slice(1), 16), { n: 0, x: 0, top: height, end: 0 }]),
      );
      for (let at = 0; at < width * height; at += 1) {
        const sum = sums.get(bytes.getUint32(at * 4) >>> 8);
        if (sum === undefined) continue;
        sum.n += 1;
        sum.x += (at % width) + 0.5 - width / 2;
        const row = Math.floor(at / width);
        sum.top = Math.min(sum.top, row);
        sum.end = Math.max(sum.end, row + 1);
      }
      // Less than 50 pixels are a blurred edge.
      return [...sums.values()].map(({ n, x, top, end }) =>
        n < 50 ? undefined : { x: x / n, top, end },
      );
    },
    { data: picture, colors: [...Object.keys(HERO), ...Object.keys(COIN), DARK, FLOOR, CRATE] },
  );
  const cells = Object.values(HERO).length;
  const [dark, floor, crate] = found.slice(-3);
  const color = found.slice(0, cells).find((part) => part !== undefined);
  const whole = color !== undefined && dark !== undefined;
  return {
    hero: Object.values(HERO).filter((_, i) => found[i] !== undefined),
    facing: whole ? (dark.x > color.x ? "right" : "left") : undefined,
    x: whole ? (dark.x + color.x) / 2 : NaN,
    above: color !== undefined && floor !== undefined ? floor.top - color.end : NaN,
    coin: Object.values(COIN).filter((_, i) => found[cells + i] !== undefined),
    at: {
      coin: found.slice(cells, -3).find((part) => part !== undefined)?.x,
      crate: crate?.x,
      floor: floor?.x,
    },
    floor: floor !== undefined,
  };
}

/**
 * Runs the clock of the page for `ms`, and looks every 32 ms: each time, at least one step was made.
 * The page makes a frame every 16 ms: with `every` 16, each frame is seen.
 */
export async function watch(page: Page, ms: number, every = 32): Promise<Seen[]> {
  const seen: Seen[] = [];
  for (let spent = 0; spent < ms; spent += every) {
    await page.clock.runFor(every);
    seen.push(await look(page));
  }
  return seen;
}

/** The cells of the hero in their order, each one once as long as it stays. */
export const clip = (seen: readonly Seen[]): string[] =>
  seen.map(({ hero }) => hero.join("+")).filter((cell, i, all) => cell !== all[i - 1]);
