import coin from "./art/coin.png";
import crate from "./art/crate.png";

/** The left half of each cell has a colour of its own, the right half is dark: `tests/e2e/hero.pw.ts` reads them. */
const knight = defineSheet({
  image: "/knight.png",
  frame: [16, 16],
  columns: 4,
  w: 48,
  pixelated: true,
  clips: {
    idle: { frames: [0, 1], fps: 2 },
    run: { frames: [2, 3, 4, 5] },
    jump: { frames: [6] },
    fall: { frames: [7] },
  },
});
export const heroLook = sprite(knight);

// Vite writes this small file in the JavaScript of the game.
const gold = defineSheet({
  image: coin,
  frame: [16, 16],
  columns: 2,
  w: 32,
  pixelated: true,
  clips: { idle: { frames: [0] }, spin: { frames: [0, 1] } },
});
export const coinLook = sprite(gold, { idle: "spin" });

export const crateLook = image(crate);

export const floorLook = box({ color: "#8a5a2b" });

/** Its variables have the names of the functions that this file calls above, with no import. */
export function places() {
  const sprite = { x: 120, y: -60, w: 32, h: 32 };
  const image = { x: -120, y: -60, w: 32, h: 32 };
  const box = { x: 0, y: 34, w: 400, h: 20 };
  return { coin: sprite, crate: image, floor: box };
}
