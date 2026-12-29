/** The game of fixtures/hero: a built game, the real WASM, a real renderer, and the pixels of Chromium. */
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { clip, look, watch } from "./screen.js";

const RUN = ["run 0", "run 1", "run 2", "run 3"];
/** `n` cells of the run, from the one after `cell`. */
const after = (cell: string | undefined, n: number) =>
  Array.from({ length: n }, (_, i) => RUN[(RUN.indexOf(cell ?? "") + 1 + i) % 4]);

let problems: string[] = [];
let files: string[] = [];
test.beforeEach(async ({ page }) => {
  problems = [];
  files = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("request", (request) => files.push(new URL(request.url()).pathname));
  // The time of the page goes on in `watch` only.
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
});
test.afterEach(() => expect(problems).toEqual([]));

/** Opens the game, and runs it to the first picture of the hero. */
async function open(page: Page): Promise<void> {
  await page.goto("/");
  await expect.poll(async () => (await watch(page, 32))[0]?.hero).toEqual(["idle 0"]);
}
const timeScale = (page: Page, scale: number) =>
  page.evaluate((to) => window.timeScale?.(to), scale);
const hide = (page: Page, hidden: boolean) =>
  page.evaluate((now) => {
    const state = now ? "hidden" : "visible";
    Object.defineProperty(document, "visibilityState", { configurable: true, value: state });
    Object.defineProperty(document, "hidden", { configurable: true, value: now });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);

declare global {
  interface Window {
    timeScale?: (scale: number) => void;
  }
}

test("the hero runs left: the cells of the run play in order, and the picture is flipped", async ({
  page,
}) => {
  await open(page);
  expect(await look(page)).toMatchObject({ hero: ["idle 0"], facing: "right" });
  await page.keyboard.down("ArrowLeft");
  // The first two pictures can be the ones of before the key.
  const seen = (await watch(page, 900)).slice(2);
  const cells = clip(seen);
  expect(cells.length).toBeGreaterThan(4);
  expect(cells).toEqual([cells[0], ...after(cells[0], cells.length - 1)]);
  expect(new Set(seen.map(({ facing }) => facing))).toEqual(new Set(["left"]));
  // 60 pixels a second: a picture that a flip moves is 24 pixels away.
  for (const [i, { x }] of seen.entries()) expect(Math.abs(x + (i + 3) * 1.92)).toBeLessThan(6);
  await page.keyboard.up("ArrowLeft");
  const stopped = (await watch(page, 100)).at(-1);
  expect(stopped).toMatchObject({ hero: ["idle 0"], facing: "left" });
});

test("a jump shows the cell of the jump, then the one of the fall", async ({ page }) => {
  await open(page);
  await page.keyboard.down("Space");
  await page.clock.runFor(32);
  await page.keyboard.up("Space");
  expect(clip(await watch(page, 700)).slice(-3)).toEqual(["jump", "fall", "idle 0"]);
});

test("a clip follows the game time: 10 cells a second, 5 at time scale 0.5, none at 0", async ({
  page,
}) => {
  await open(page);
  await page.keyboard.down("ArrowRight");
  const cells = async () => clip(await watch(page, 1000)).length - 1;
  await watch(page, 96);
  expect(Math.abs((await cells()) - 10)).toBeLessThanOrEqual(1);
  await timeScale(page, 0.5);
  expect(Math.abs((await cells()) - 5)).toBeLessThanOrEqual(1);
  await timeScale(page, 0);
  await page.clock.runFor(64);
  const before = await page.screenshot();
  await page.clock.runFor(1000);
  // Every pixel of the page.
  expect((await page.screenshot()).equals(before)).toBe(true);
  const [still] = (await look(page)).hero;
  await timeScale(page, 1);
  expect(clip(await watch(page, 400)).filter((cell) => cell !== still)).toEqual(
    expect.arrayContaining(after(still, 3)),
  );
});

test("a hidden page stops the clip, and it goes on from the same cell", async ({ page }) => {
  await open(page);
  await page.keyboard.down("ArrowRight");
  await watch(page, 320);
  await hide(page, true);
  await page.clock.runFor(64);
  const [still] = (await look(page)).hero;
  expect(RUN).toContain(still);
  // 6.2 s in all, 62 cells: a clock that did not stop is then 2 or 3 cells away, not at the next one.
  await page.clock.fastForward(5140);
  await page.clock.runFor(1000);
  expect((await look(page)).hero).toEqual([still]);
  await hide(page, false);
  const cells = clip(await watch(page, 400)).filter((cell, i) => i > 0 || cell !== still);
  expect(cells.length).toBeGreaterThanOrEqual(3);
  expect(cells).toEqual(after(still, cells.length));
});

test("preloadLooks: with a slow picture, no frame shows the floor without the hero", async ({
  page,
}) => {
  let send = () => {};
  const sent = new Promise<void>((done) => (send = done));
  await page.route("**/knight.png", async (route) => {
    await sent;
    await route.continue();
  });
  await page.goto("/");
  await expect
    .poll(async () => {
      await page.clock.runFor(32);
      return files.includes("/knight.png");
    })
    .toBe(true);
  const waiting = await watch(page, 1000);
  expect(waiting.filter(({ floor, hero }) => floor || hero.length > 0)).toEqual([]);
  send();
  const seen = [];
  for (let i = 0; i < 300 && !seen.at(-1)?.floor; i += 1) seen.push(...(await watch(page, 16, 16)));
  expect(seen.filter(({ floor }) => floor).map(({ hero }) => hero)).toEqual([["idle 0"]]);
});

test("a state plays the clip that sprite() gives it, from a picture that is in the JavaScript", async ({
  page,
}) => {
  await open(page);
  // The clip `idle` of the coin has one cell only: its state `idle` plays `spin`.
  const coins = new Set((await watch(page, 400)).map(({ coin }) => coin.join("+")));
  expect(coins).toEqual(new Set(["coin 0", "coin 1"]));
  expect(files.filter((file) => file.endsWith(".png"))).toEqual(["/knight.png"]);
});

test("a file calls sprite, image and box with no import, and gives their names to its own variables", async ({
  page,
}) => {
  await open(page);
  // The looks come from the functions, and the places from the variables.
  expect(await look(page)).toMatchObject({ at: { coin: 120, crate: -120 }, floor: true });
});
