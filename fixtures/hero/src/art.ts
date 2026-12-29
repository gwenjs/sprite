import coin from "./art/coin.png";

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

export const floorLook = box({ color: "#8a5a2b" });
