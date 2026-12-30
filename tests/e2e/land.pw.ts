/** A landing on screens of 60, 120 and 144 frames a second, each frame read. The game makes 60 steps a second. */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { look } from "./screen.js";
import type { Seen } from "./screen.js";

declare global {
  interface Window {
    /** Draws one frame, `ms` after the one before. */
    frame?: (ms: number) => void;
  }
}

/** Opens the game on a page whose time is the one of `frame`, up to the first picture of the hero. */
async function open(page: Page, ms: number): Promise<void> {
  await page.addInitScript(() => {
    let now = 1000;
    let waiting = new Map<number, FrameRequestCallback>();
    let count = 0;
    performance.now = () => now;
    window.requestAnimationFrame = (callback) => {
      waiting.set((count += 1), callback);
      return count;
    };
    window.cancelAnimationFrame = (id) => void waiting.delete(id);
    window.frame = (ms) => {
      now += ms;
      const ready = waiting;
      waiting = new Map();
      for (const callback of ready.values()) callback(now);
    };
  });
  await page.goto("/");
  await expect.poll(async () => (await frame(page, ms)).hero).toEqual(["idle 0"]);
}
async function frame(page: Page, ms: number): Promise<Seen> {
  await page.evaluate((time) => window.frame?.(time), ms);
  return look(page);
}

for (const rate of [60, 120, 144]) {
  test(`at ${rate} frames a second, the hero stands on the floor only, and it jumps at once`, async ({
    page,
  }) => {
    await open(page, 1000 / rate);
    await page.keyboard.down("Space");
    const seen: Seen[] = [];
    // Two jumps of half a second, and the time on the floor after them.
    for (let i = 0; i < rate * 1.3; i += 1) {
      if (i === Math.round(rate * 0.6)) await page.keyboard.up("Space");
      seen.push(await frame(page, 1000 / rate));
    }
    const standing = seen.filter(({ hero }) => hero.some((cell) => cell.startsWith("idle")));
    expect(seen.filter(({ hero }) => hero.includes("fall")).length).toBeGreaterThan(5);
    expect(standing.length).toBeGreaterThan(5);
    expect(Math.max(...standing.map(({ above }) => above))).toBeLessThanOrEqual(1);
    // The first picture of the jump is there before the hero leaves the floor.
    expect(seen.find(({ hero }) => hero.includes("jump"))?.above).toBe(0);
    // Two landings. The falling picture stays for one step, and the feet are drawn on a whole pixel.
    const late = seen.filter(({ hero, above }) => hero.includes("fall") && above === 0);
    expect(late.length).toBeLessThanOrEqual(2 * (Math.ceil(rate / 60) + 1));
    expect(seen.at(-1)).toMatchObject({ hero: [expect.stringContaining("idle")], above: 0 });
  });
}
